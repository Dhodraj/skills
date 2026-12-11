"""Build the review page from a findings file, so the layout never depends on hand-written HTML.

Usage: python3 -I build_page.py FINDINGS.json BASE HEAD --repo REPO > page.html
       python3 -I build_page.py --self-test

FINDINGS.json: {"title", "meta", "what", "header": [..], "not_checked": [..],
  "cards": [{"n": 1..12, "state": "hit|none|nc", "note": "text for none and nc",
             "picture": {"before": SPEC, "after": SPEC} | {"single": SPEC} | {"marked": SPEC, "before": SPEC} | null,
             "findings": [{"mark": "proven|read|open", "title", "why", "src", "at"?}]}]}
title, meta, what, header, notes, titles and why are page text; write `x` for code.
src: "path:line", then " · command" for a Proven finding. The path is checked at HEAD,
or at BASE when "at" is "base" (cite removed lines that way).
SPEC is a draw.py picture spec. Card names and questions come from references/cards.md.
Exits 2 on a bad findings file or an unfilled placeholder.
"""
import collections, html, json, os, re, subprocess, sys, tempfile
sys.dont_write_bytecode = True

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import draw

EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"
MARKS = ["proven", "read", "open"]


def fail(msg):
    print(f"build_page: {msg}", file=sys.stderr)
    sys.exit(2)


def E(s):
    return html.escape(str(s)).replace("{", "&#123;")


def T(s):
    """Escape, then turn `x` into <code>x</code>."""
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", E(s))


def load_cards():
    rows = {}
    for line in open(os.path.join(HERE, "..", "references", "cards.md"), encoding="utf-8"):
        c = [x.strip() for x in line.split("|")]
        if len(c) > 3 and c[1].isdigit():
            rows[int(c[1])] = (c[2], c[3])
    return rows


def validate(data, names):
    seen = {}
    for c in data.get("cards", []):
        seen[c.get("n")] = c
    missing = [n for n in names if n not in seen]
    if missing:
        fail(f"missing card number {missing}")
    for n, c in seen.items():
        f = c.get("findings") or []
        if c.get("state") not in ("hit", "none", "nc"):
            fail(f"card {n}: unknown state {c.get('state')!r}")
        if len(f) > 5:
            fail(f"card {n}: {len(f)} findings, at most 5")
        if c["state"] == "hit" and not f:
            fail(f"card {n}: hit card with no finding")
        if c["state"] != "hit" and f:
            fail(f"card {n}: state {c['state']} but has findings")
        for x in f:
            if x.get("mark") not in MARKS:
                fail(f"card {n}: unknown mark {x.get('mark')!r}")
    return seen


def finding(x):
    return (f'<div class="find"><b><span class="mk {x["mark"]}">{x["mark"]}</span>{T(x["title"])}</b>'
            f'<p class="why">{T(x["why"])}</p><span class="src">{E(x["src"])}</span></div>')


def figure(pic):
    """Return (html, layout) for a picture, or ("", "wide")."""
    if not pic:
        return "", "wide"
    if "before" in pic and "after" in pic:
        return ('<div class="ba"><div class="fig"><span class="lbl">Before</span>' + draw.render(pic["before"], 600) +
                '</div><div class="fig after"><span class="lbl">After</span>' + draw.render(pic["after"], 600) + '</div></div>'), "stack"
    if "marked" in pic:
        return ('<div class="fig">' + draw.render(pic["marked"], 960) + '<details class="was"><summary>Show before</summary>' +
                draw.render(pic["before"], 960) + '</details></div>'), "stack"
    return '<div class="fig">' + draw.render(pic["single"], 960) + '</div>', "stack"  # full width keeps picture text readable


def git(repo, *a):
    return subprocess.run(["git", "-C", repo, "-c", "core.quotePath=false", *a], capture_output=True, encoding="utf-8",
                          errors="replace", check=True).stdout


# A value after a secret-looking name, a URL password, a Bearer token, or a long quoted literal mixing letters and digits.
# shortcut: one line at a time, so PEM blocks and positional arguments (new PDO($dsn, "root", "pw")) are not caught; add stateful masking if those appear.
NAME = r"[\w.-]*(?:pass(?:wd|word)?|pwd|secret|token|api[_-]?key|private[_-]?key|access[_-]?key|auth[_-]?key|signing[_-]?key|creds?|credentials?|dsn)(?:[_-]?key)?"
SECRET_RE = re.compile(r"""(?ix)
    (\b""" + NAME + r"""\b(?:["']\]?\s*(?:,|=>|[:=](?!=))|\s*(?:=>|[:=](?!=)))\s*)
    ((["'])[^"'\n]+\3|[\[{].*$|[^\s"'(),;]+(?=\s*[,;]?\s*(?:\#.*|//.*)?$))""")
URL_RE = re.compile(r"(\b[a-z][\w+.-]*://[^\s/:@]+:)[^\s/@]+(@)", re.I)
BEARER_RE = re.compile(r"(\b(?:Bearer|Basic)\s+)[\w+/=.-]{8,}", re.I)
LONG_RE = re.compile(r"""(["'])(?![0-9a-fA-F-]+\1)(?![\w.-]+/[\w./-]+\1)(?=[^"'\s]*\d)(?=[^"'\s]*[A-Za-z])([^"'\s]{24,})\1""")


def mask(line):
    """Replace secret values in one diff line with <redacted>; the page must never carry them."""
    line = SECRET_RE.sub(lambda m: m[1] + (m[3] + "<redacted>" + m[3] if m[3] else "<redacted>"), line)
    line = URL_RE.sub(r"\1<redacted>\2", line)
    line = BEARER_RE.sub(r"\1<redacted>", line)
    return LONG_RE.sub(lambda m: m[1] + "<redacted>" + m[1], line)


def code_section(repo, base, head, proven_src):
    base = EMPTY_TREE if base == "ROOT" else base
    chunks = re.split(r"(?m)^diff --git ", git(repo, "diff", "-M", "--no-color", base, head))[1:]
    files, moves = [], collections.Counter()
    for ch in chunks:
        lines = ch.splitlines()
        head_lines = [l for l in lines if l.startswith(("rename from ", "rename to ", "similarity index ", "new file", "deleted file", "index ", "old mode", "new mode", "Binary", "GIT binary"))]
        m = re.match(r"a/(.*) b/(.*)$", lines[0])
        old, new = (m[1], m[2]) if m else (lines[0], lines[0])
        for l in head_lines:
            if l.startswith("rename from "): old = l[12:]
            if l.startswith("rename to "): new = l[10:]
        hunks = lines[next((i for i, l in enumerate(lines) if l.startswith("@@")), len(lines)):]
        add = sum(1 for l in hunks if l.startswith("+")); dele = sum(1 for l in hunks if l.startswith("-"))
        sub = any(re.match(r"(index \S+ 160000|new file mode 160000|deleted file mode 160000)", l) or (l.startswith("index ") and l.endswith(" 160000")) for l in head_lines)
        binary = any(l.startswith(("Binary", "GIT binary")) for l in head_lines)
        pure = "similarity index 100%" in head_lines
        if pure:
            top = lambda p: p.split("/")[0] + "/" if "/" in p else p
            moves[(top(old), top(new))] += 1
            continue
        if any(l.startswith("new file") for l in head_lines): tag = '<span class="tag add">+ Added</span>'
        elif any(l.startswith("deleted file") for l in head_lines): tag = '<span class="tag del">− Removed</span>'
        elif old != new: tag = '<span class="tag mv">→ Moved</span>'
        else: tag = '<span class="tag mod">~ Modified</span>'
        label = E(new if old == new else f"{old} → {new}")
        if sub or binary:
            what = "Submodule pointer changed" if sub else "Binary file changed"
            body = f'<p class="fold" style="padding:8px 14px">{what}; no lines shown.</p>'
            st = "submodule" if sub else "binary"
        else:
            shown = hunks[:300]
            spans = "".join(f'<span class="{"a" if l.startswith("+") else "d" if l.startswith("-") else "h" if l.startswith("@@") else ""}">{E(mask(l))}</span>' for l in shown)
            if len(hunks) > 300: spans += f'<span class="h">… {len(hunks) - 300} more lines</span>'
            body, st = f"<pre>{spans}</pre>", f"+{add} −{dele}"
        first = 0 if (new in proven_src or old in proven_src) else 1
        files.append((first, -(add + dele), new, f'<details class="file"><summary>{tag} {label} <span class="st">{st}</span></summary>{body}</details>'))
    out = "".join(f'<div class="mass"><span class="tag mv">→ Moved</span> {n} files moved with no change: {E(a)} → {E(b)}</div>'
                  for (a, b), n in sorted(moves.items(), key=lambda kv: -kv[1]))
    return out + "".join(f[3] for f in sorted(files, key=lambda f: f[:3]))


def build(data, base, head, repo):
    names = load_cards()
    seen = validate(data, names)
    bar, body = [], []
    for i, (name, q) in names.items():
        c = seen[i]; state = c["state"]
        finds = sorted(c.get("findings") or [], key=lambda x: MARKS.index(x["mark"]))
        if state == "hit":
            fig, layout = figure(c.get("picture"))
            cls = " ".join(x for x in ("body", layout) if x)
            inner = f'<div class="{cls}">{fig}<div class="finds">{"".join(finding(x) for x in finds)}</div></div>'
            label, count = f"{len(finds)} to look at", str(len(finds))
        else:
            inner = f'<div class="body wide"><p class="fold">{T(c.get("note") or "Not checked.")}</p></div>'
            label, count = {"none": "nothing found", "nc": "not checked"}[state], "–"
        bar.append(f'<a class="chip {state}" href="#c{i}">{E(name)} <b>{count}</b></a>')
        body.append(f'<details class="card" id="c{i}"{" open" if state == "hit" else ""}><summary><span class="n">{i:02d}</span>'
                    f'<div><h2>{E(name)}</h2><div class="q">{E(q)}</div></div><span class="state {state}">{label}</span></summary>{inner}</details>')
    proven = " ".join(x["src"] for c in seen.values() for x in c.get("findings") or [] if x["mark"] == "proven")
    vals = {"TITLE": E(data["title"]), "META": E(data["meta"]), "WHAT": T(data["what"]),
            "HEADER": "".join(f"<span>{T(h)}</span>" for h in data.get("header", [])), "BAR": "".join(bar), "CARDS": "".join(body),
            "NOT_CHECKED": " · ".join(T(x) for x in data.get("not_checked", [])) or "Nothing noted.",
            "CODE": code_section(repo, base, head, proven)}
    tpl = open(os.path.join(HERE, "..", "assets", "page.html"), encoding="utf-8").read()
    out = re.sub(r"\{\{(\w+)\}\}", lambda m: vals[m[1]], tpl)
    if "{{" in out:
        fail("unfilled placeholder {{ left in the page")
    return out


def self_test():
    with tempfile.TemporaryDirectory() as d:
        run = lambda *a: subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", *a], check=True, capture_output=True)
        run("init", "-q"); open(f"{d}/a.txt", "w").write("one\n"); run("add", "."); run("commit", "-qm", "1")
        open(f"{d}/a.txt", "w").write("one\ntwo {{x}}\n"); run("commit", "-qam", "2")
        pic = {"kind": "listing", "label": "l", "items": [["same", "a", ""]]}
        f = lambda n, st="none": {"n": n, "state": st, "note": "ok {{x}}"}
        data = {"title": "T {{", "meta": "m", "what": "w `c`", "header": ["h"], "not_checked": ["n"],
                "cards": [f(n) for n in range(1, 13)]}
        data["cards"][0] = {"n": 1, "state": "hit", "picture": {"before": pic, "after": pic},
                            "findings": [{"mark": "read", "title": "r", "why": "w", "src": "a.txt:1"}, {"mark": "proven", "title": "p", "why": "w", "src": "a.txt:2"}]}
        out = build(data, "HEAD~1", "HEAD", d)
        out = re.sub(r"<!--.*?-->", "", out, flags=re.S)
        assert "{{" not in out and out.count('<details class="card"') == 12 and out.count('class="file"') == 1
        assert out.index("mk proven") < out.index("mk read")
        for bad in (lambda: data["cards"][0].update(findings=[data["cards"][0]["findings"][0]] * 6),
                    lambda: data["cards"].pop(), lambda: data["cards"][0]["findings"][0].update(mark="x")):
            try: bad(); build(data, "HEAD~1", "HEAD", d); assert False, "no exit"
            except SystemExit as e: assert e.code == 2
    assert "s3cretValue" not in mask("+DB_PASSWORD=s3cretValue")
    assert "abc123" not in mask("+  'api_key' => 'abc123xyz',")
    assert "Zx9" not in mask('+$k = "Zx9aQ2mN7pL4kR8tW1yV6bC3";')
    assert mask("+is_deleted = false") == "+is_deleted = false"
    assert "hunter2" not in mask('+CREDS_KEY=[["u", "hunter2_A"]]')
    assert mask("+if user.password == h:") == "+if user.password == h:"
    assert "hunter2" not in mask("+u=postgres://a:hunter2@h/db")
    assert "hunter2" not in mask('+define("DB_PASSWORD", "hunter2");')
    print("build_page.py self-test ok")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--self-test" in a:
        self_test()
    elif not a or a[0] in ("-h", "--help"):
        print(__doc__)
    else:
        repo = a[a.index("--repo") + 1] if "--repo" in a else "."
        pos = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i - 1] != "--repo")]
        sys.stdout.write(build(json.load(open(pos[0], encoding="utf-8")), pos[1], pos[2], repo))
