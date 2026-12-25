"""Build the review page from a findings file, check it, and write it only when every check passes.

Commands:
  python3 -I page.py build FINDINGS.json BASE HEAD --repo REPO -o PAGE
      Build the page, run the checks, write PAGE. A failed check prints FAIL lines, writes nothing, exits 1.
  python3 -I page.py check PAGE FINDINGS.json --repo REPO --base BASE --head HEAD
      Re-check an existing page. Prints "ok <check>" or "FAIL <reason>" per check. Exit 1 on any FAIL.
  python3 -I page.py --self-test

FINDINGS.json: {"title", "meta", "what", "header": [..], "not_checked": [..],
  "cards": [{"n": 1..N, "state": "hit|none|nc", "note": "text for none and nc",
             "picture": {"before": SPEC, "after": SPEC} | {"single": SPEC} | {"marked": SPEC, "before": SPEC} | null,
             "findings": [{"mark": "proven|read|open", "title", "why", "src", "at"?}]}]}
Every Open finding is also listed at the top under "Settle before merging".
title, meta, what, header, notes, titles and why are page text; write `x` for code.
src: "path:line", then " · command" for a Proven finding. The path is checked at HEAD,
or at BASE when "at" is "base" (cite removed lines that way).
SPEC is a draw.py picture spec. Card names, questions and the card count (N) come from references/cards.md.
Exits 2 on a bad findings file or an unfilled placeholder.
"""
import argparse, base64, collections, html, json, os, re, subprocess, sys, tempfile
sys.dont_write_bytecode = True

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import draw

EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"
MARKS = ["proven", "read", "open"]
LABEL = {"proven": "Shown by a run", "read": "Seen in code only", "open": "Unconfirmed"}  # what a reader sees for each mark
HEX = re.compile(r"(?<!&)#[0-9a-fA-F]{3,8}\b")


def fail(msg):
    print(f"page: {msg}", file=sys.stderr)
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


def check_src(data, repo, base, head):
    """Return the failures for findings whose src path is missing at HEAD (or at BASE when "at" is "base")."""
    bad = []
    for c in data["cards"]:
        for f in c.get("findings") or []:
            m = re.match(r"([\w./@+-]+):\d+", f["src"])
            if not m:
                continue
            gone = f.get("at") == "base"
            rev = base if gone else head
            if rev == "ROOT" or subprocess.run(["git", "-C", repo, "cat-file", "-e", f"{rev}:{m[1]}"], capture_output=True).returncode != 0:
                bad.append(f"card {c['n']}: {m[1]} not found at {'BASE' if gone else 'HEAD'}")
    return bad


def finding(x, fid):
    return (f'<div class="find" id="{fid}"><b><span class="mk {x["mark"]}">{LABEL[x["mark"]]}</span>{T(x["title"])}</b>'
            f'<p class="why">{T(x["why"])}</p><details class="proof"><summary>Source</summary><span class="src">{E(x["src"])}</span></details></div>')


def figure(pic):
    """Return (html, layout) for a picture, or ("", "wide")."""
    if not pic:
        return "", "wide"
    if "before" in pic and "after" in pic:
        # the pane label already says Before or After; a heading that repeats it would print twice
        bare = lambda spec, lbl: {k: v for k, v in spec.items() if not (k == "heading" and str(v).strip().lower() == lbl)}
        return ('<div class="ba"><div class="fig"><span class="lbl">Before</span>' + draw.render(bare(pic["before"], "before"), 600) +
                '</div><div class="fig after"><span class="lbl">After</span>' + draw.render(bare(pic["after"], "after"), 600) + '</div></div>'), "stack"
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


def design():
    """The shared design.css (fonts, colours, themes) with its fonts inlined, so the page is one file."""
    assets = os.path.join(HERE, "..", "assets")
    font = lambda m: "url(data:font/woff2;base64," + base64.b64encode(open(os.path.join(assets, m[1]), "rb").read()).decode() + ")"
    return re.sub(r"url\((fonts/[^)]+)\)", font, open(os.path.join(assets, "design.css"), encoding="utf-8").read())


def build(data, base, head, repo):
    names = load_cards()
    seen = validate(data, names)
    bar, body, first = [], [], []
    for i, (name, q) in names.items():
        c = seen[i]; state = c["state"]
        finds = sorted(c.get("findings") or [], key=lambda x: MARKS.index(x["mark"]))
        if state == "hit":
            fig, layout = figure(c.get("picture"))
            cls = " ".join(x for x in ("body", layout) if x)
            first += [(f"c{i}-{k}", name, x) for k, x in enumerate(finds, 1) if x["mark"] == "open"]
            inner = f'<div class="{cls}">{fig}<div class="finds">{"".join(finding(x, f"c{i}-{k}") for k, x in enumerate(finds, 1))}</div></div>'
            label, count = f"{len(finds)} to look at", str(len(finds))
        else:
            inner = f'<div class="body wide"><p class="fold">{T(c.get("note") or "Not checked.")}</p></div>'
            label, count = {"none": "nothing found", "nc": "not checked"}[state], "–"
        bar.append(f'<a class="chip {state}" href="#c{i}">{E(name)} <b>{count}</b></a>')
        body.append(f'<details class="card" id="c{i}"{" open" if state == "hit" else ""}><summary><span class="n">{i:02d}</span>'
                    f'<div><h2>{E(name)}</h2><div class="q">{E(q)}</div></div><span class="state {state}">{label}</span></summary>{inner}</details>')
    proven = " ".join(x["src"] for c in seen.values() for x in c.get("findings") or [] if x["mark"] == "proven")
    vals = {"TITLE": E(data["title"]), "META": E(data["meta"]), "WHAT": T(data["what"]),
            "HEADER": "".join(f"<span>{T(h)}</span>" for h in data.get("header", [])), "BAR": "".join(bar),
            "FIRST": ('<h3 class="sec">Settle before merging</h3><ol class="first">' + "".join(
                f'<li><a href="#{fid}">{T(x["title"])}</a> <span class="q">{E(name)} · {LABEL[x["mark"]]}</span></li>' for fid, name, x in first) + "</ol>") if first else "",
            "CARDS": "".join(body),
            "NOT_CHECKED": " · ".join(T(x) for x in data.get("not_checked", [])) or "Nothing noted.",
            "CODE": code_section(repo, base, head, proven), "DESIGN": design()}
    tpl = open(os.path.join(HERE, "..", "assets", "page.html"), encoding="utf-8").read()
    out = re.sub(r"\{\{(\w+)\}\}", lambda m: vals[m[1]], tpl)
    if "{{" in out:
        fail("unfilled placeholder {{ left in the page")
    return out


def read_page(page):
    """Read back what build() wrote: card ids in order, chip text by card, findings shown by card."""
    page = re.sub(r"<!--.*?-->", "", page, flags=re.S)  # the template's help comment shows sample markup
    ids = [int(x) for x in re.findall(r'<details class="card" id="c(\d+)"', page)]
    chips = {int(n): b for n, b in re.findall(r'<a class="chip \w+" href="#c(\d+)">.*?<b>(.*?)</b></a>', page)}
    bodies = re.split(r'<details class="card" id="c\d+"', page)[1:]
    shown = {n: b.split("</details>\n<details class=\"card\"")[0].count('class="find"') for n, b in zip(ids, bodies)}
    return page, ids, chips, shown


def check(page, data, repo, base, head):
    """Return a list of (name, [failure reasons])."""
    page, ids, chips, shown = read_page(page)
    names = load_cards()
    res = [("no {{ left", ["{{ found"] if "{{" in page else []),
           (f"{len(names)} cards in order", [] if ids == list(names) else [f"card ids {ids}"])]
    cards = {c["n"]: c for c in data["cards"]}
    bad = []
    for n in names:
        want = len(cards.get(n, {}).get("findings") or [])
        got = chips.get(n)
        if got is None or (int(got) if got.isdigit() else 0) != want:
            bad.append(f"card {n}: chip {got!r}, findings {want}")
    for n, k in shown.items():
        if k != len(cards.get(n, {}).get("findings") or []):
            bad.append(f"card {n}: page shows {k} findings")
    res.append(("chip counts equal finding counts", bad))
    res.append(("src paths exist", check_src(data, repo, base, head)))
    bad = []
    for s in re.findall(r"<svg\b.*?</svg>", page, flags=re.S):
        if "viewBox=" not in s.split(">", 1)[0]:
            bad.append("svg without viewBox")
        if HEX.search(s):
            bad.append(f"svg has fixed colour {HEX.search(s)[0]}")
    res.append(("svg viewBox and no fixed colour", bad))
    text = html.unescape(re.sub(r"<[^>]+>", "\n", page))
    leaks = [f"text line {i}" for i, l in enumerate(text.splitlines(), 1) if mask(l) != l]
    res.append(("no unmasked secret value", [f"value after {x!r}" for x in leaks[:5]]))
    return res


def report(results):
    """Print ok/FAIL lines; return 1 when any check failed."""
    code = 0
    for name, bad in results:
        print("ok " + name if not bad else "".join(f"FAIL {name}: {b}\n" for b in bad).rstrip())
        code |= bool(bad)
    return code


def load_findings(path):
    try:
        data = json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError) as e:
        fail(f"cannot read findings file {path}: {e}")
    if not isinstance(data, dict) or not isinstance(data.get("cards"), list):
        fail(f"findings file {path}: no cards list")
    return data


def cmd_build(a):
    data = load_findings(a.findings)
    out = build(data, a.base, a.head, a.repo)
    res = check(out, data, a.repo, a.base, a.head)
    if any(bad for _, bad in res):
        for name, bad in res:
            for b in bad:
                print(f"FAIL {name}: {b}")
        sys.exit(1)
    tmp = a.o + ".tmp"
    open(tmp, "w", encoding="utf-8").write(out)
    os.replace(tmp, a.o)  # a killed build leaves no half-written page


def cmd_check(a):
    sys.exit(report(check(open(a.page, encoding="utf-8").read(), load_findings(a.findings), a.repo, a.base, a.head)))


def self_test():
    with tempfile.TemporaryDirectory() as d:
        run = lambda *a: subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", *a], check=True, capture_output=True)
        run("init", "-q"); open(f"{d}/a.txt", "w").write("one\n"); run("add", "."); run("commit", "-qm", "1")
        open(f"{d}/a.txt", "w").write("one\ntwo {{x}}\n"); run("commit", "-qam", "2")
        names = load_cards()
        pic = {"kind": "listing", "label": "l", "items": [["same", "a", ""]]}
        f = lambda n, st="none": {"n": n, "state": st, "note": "ok {{x}}"}
        data = {"title": "T {{", "meta": "m", "what": "w `c`", "header": ["h"], "not_checked": ["n"],
                "cards": [f(n) for n in names]}
        data["cards"][0] = {"n": 1, "state": "hit", "picture": {"before": pic, "after": pic},
                            "findings": [{"mark": "read", "title": "r", "why": "w", "src": "a.txt:1"}, {"mark": "proven", "title": "p", "why": "w", "src": "a.txt:2"}]}
        out = build(data, "HEAD~1", "HEAD", d)
        out = re.sub(r"<!--.*?-->", "", out, flags=re.S)
        assert "{{" not in out and out.count('<details class="card"') == len(names) and out.count('class="file"') == 1
        assert out.index("mk proven") < out.index("mk read")
        assert "--page:" in out and "data:font/woff2;base64," in out, "the shared design.css and its fonts are inlined"
        assert "Settle before merging" not in out and ">Shown by a run<" in out and '<details class="proof">' in out
        data["cards"][0]["findings"][0]["mark"] = "open"
        out = build(data, "HEAD~1", "HEAD", d)
        assert re.search(r'Settle before merging</h3><ol class="first"><li><a href="#c1-2">r</a>', out) and 'id="c1-2"' in out
        data["cards"][0]["findings"][0]["mark"] = "read"
        for bad in (lambda: data["cards"][0].update(findings=[data["cards"][0]["findings"][0]] * 6),
                    lambda: data["cards"].pop(), lambda: data["cards"][0]["findings"][0].update(mark="x")):
            try: bad(); build(data, "HEAD~1", "HEAD", d); assert False, "no exit"
            except SystemExit as e: assert e.code == 2
        data["cards"][0] = {"n": 1, "state": "hit", "picture": {"before": pic, "after": pic},
                            "findings": [{"mark": "read", "title": "r", "why": "w", "src": "a.txt:1"}, {"mark": "proven", "title": "p", "why": "w", "src": "a.txt:2"}]}
        data["cards"] = [data["cards"][0]] + [f(n) for n in list(names)[1:]]
        ok = lambda p, dd=None: all(not bad for _, bad in check(p, dd or data, d, "HEAD~1", "HEAD"))
        page = build(data, "HEAD~1", "HEAD", d)
        assert ok(page)
        last = f'id="c{list(names)[-1]}"'
        assert not ok(re.sub(r'<details class="card" ' + last + r'.*?</details>', "", page, count=1, flags=re.S))
        assert not ok(page + "<pre><span>+DB_PASSWORD=hunter22</span></pre>")
        assert not ok(page.replace("<b>2</b>", "<b>3</b>", 1))
        assert not ok(page + "{{X}}")
        assert not ok(page + '<svg viewBox="0 0 1 1"><rect fill="#ff0000"/></svg>')
        assert not ok(page + '<svg><rect/></svg>')
        assert not ok(page.replace('id="c2"', 'id="c3"', 1))
        bad_src = json.loads(json.dumps(data)); bad_src["cards"][0]["findings"][0]["src"] = "no/such/file.py:3"
        assert not ok(page, bad_src)
    assert "s3cretValue" not in mask("+DB_PASSWORD=s3cretValue")
    assert "abc123" not in mask("+  'api_key' => 'abc123xyz',")
    assert "Zx9" not in mask('+$k = "Zx9aQ2mN7pL4kR8tW1yV6bC3";')
    assert mask("+is_deleted = false") == "+is_deleted = false"
    assert "hunter2" not in mask('+CREDS_KEY=[["u", "hunter2_A"]]')
    assert mask("+if user.password == h:") == "+if user.password == h:"
    assert "hunter2" not in mask("+u=postgres://a:hunter2@h/db")
    assert "hunter2" not in mask('+define("DB_PASSWORD", "hunter2");')
    print("page.py self-test ok")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(prog="page.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--self-test", action="store_true")
    sub = ap.add_subparsers(dest="cmd")
    b = sub.add_parser("build"); b.set_defaults(run=cmd_build)
    b.add_argument("findings"); b.add_argument("base"); b.add_argument("head")
    b.add_argument("--repo", default="."); b.add_argument("-o", required=True)
    c = sub.add_parser("check"); c.set_defaults(run=cmd_check)
    c.add_argument("page"); c.add_argument("findings"); c.add_argument("--repo", default=".")
    c.add_argument("--base", required=True); c.add_argument("--head", required=True)
    a = ap.parse_args()
    if a.self_test:
        self_test()
    elif a.cmd:
        a.run(a)
    else:
        ap.print_help()
