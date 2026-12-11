"""Check a built review page against its findings file and the repo.

Usage: python3 -I check_page.py page.html FINDINGS.json --repo REPO --base BASE --head HEAD
       python3 -I check_page.py --self-test

Prints "ok <check>" or "FAIL <reason>" per check. Exit 1 on any FAIL.
"""
import html, json, re, subprocess, sys
sys.dont_write_bytecode = True
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from build_page import mask

HEX = re.compile(r"(?<!&)#[0-9a-fA-F]{3,8}\b")


def exists(repo, rev, path):
    return subprocess.run(["git", "-C", repo, "cat-file", "-e", f"{rev}:{path}"], capture_output=True).returncode == 0


def check(page, data, repo, base, head):
    """Return a list of (name, [failure reasons])."""
    page = re.sub(r"<!--.*?-->", "", page, flags=re.S)  # the template's help comment shows sample markup
    res = []
    res.append(("no {{ left", ["{{ found"] if "{{" in page else []))
    ids = [int(x) for x in re.findall(r'<details class="card" id="c(\d+)"', page)]
    res.append(("12 cards in order", [] if ids == list(range(1, 13)) else [f"card ids {ids}"]))
    cards = {c["n"]: c for c in data["cards"]}
    chips = {int(n): b for n, b in re.findall(r'<a class="chip \w+" href="#c(\d+)">.*?<b>(.*?)</b></a>', page)}
    bad = []
    for n in range(1, 13):
        want = len(cards.get(n, {}).get("findings") or [])
        got = chips.get(n)
        if got is None or (int(got) if got.isdigit() else 0) != want:
            bad.append(f"card {n}: chip {got!r}, findings {want}")
    bodies = re.split(r'<details class="card" id="c\d+"', page)[1:]
    for n, b in zip(ids, bodies):
        shown = b.split("</details>\n<details class=\"card\"")[0].count('class="find"')
        if shown != len(cards.get(n, {}).get("findings") or []):
            bad.append(f"card {n}: page shows {shown} findings")
    res.append(("chip counts equal finding counts", bad))
    bad = []
    for n, c in cards.items():
        for f in c.get("findings") or []:
            m = re.match(r"([\w./@+-]+):\d+", f["src"])
            if not m:
                continue
            gone = f.get("at") == "base"
            rev = base if gone else head
            if rev == "ROOT" or not exists(repo, rev, m[1]):
                bad.append(f"card {n}: {m[1]} not found at {'BASE' if gone else 'HEAD'}")
    res.append(("src paths exist", bad))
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


def main(argv):
    page = open(argv[0], encoding="utf-8").read()
    data = json.load(open(argv[1], encoding="utf-8"))
    opt = lambda k: argv[argv.index(k) + 1]
    code = 0
    for name, bad in check(page, data, opt("--repo"), opt("--base"), opt("--head")):
        print("ok " + name if not bad else "".join(f"FAIL {name}: {b}\n" for b in bad).rstrip())
        code |= bool(bad)
    sys.exit(code)


def self_test():
    cards = "".join(f'<a class="chip hit" href="#c{n}">N <b>1</b></a>' for n in range(1, 13))
    body = "".join(f'<details class="card" id="c{n}"><div class="find"></div></details>\n' for n in range(1, 13))
    page = cards + body + '<svg viewBox="0 0 600 9"><path fill="url(#ar)"/></svg>'
    data = {"cards": [{"n": n, "findings": [{"mark": "read", "title": "t", "why": "w", "src": "cmd"}]} for n in range(1, 13)]}
    ok = lambda p: all(not bad for _, bad in check(p, data, ".", "HEAD", "HEAD"))
    assert ok(page)
    assert not ok(page + "{{X}}")
    assert not ok(page.replace('<b>1</b>', '<b>2</b>', 1))
    assert not ok(page + '<svg viewBox="0 0 1 1"><rect fill="#ff0000"/></svg>')
    assert not ok(page + '<svg><rect/></svg>')
    assert not ok(page.replace('id="c2"', 'id="c3"', 1))
    assert not ok(page + "<pre><span>+DB_PASSWORD=hunter22</span></pre>")
    data["cards"][0]["findings"][0]["src"] = "no/such/file.py:3"
    assert not ok(page)
    print("check_page.py self-test ok")


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        self_test()
    elif not sys.argv[1:] or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
    else:
        main(sys.argv[1:])
