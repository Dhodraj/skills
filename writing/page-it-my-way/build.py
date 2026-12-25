#!/usr/bin/env python3
"""Turn a content JSON into one HTML page that uses design.css and layout.css.

Usage: python3 -I build.py CONTENT.json OUT.html
       python3 -I build.py --selftest

Every string may name a fact as {name}; the value comes from "facts", so a number
used in several places changes in one place. A section's colour key is built from
the colours its items use, so a colour never appears without its key.
"""
import base64, html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
COLOURS = {"group-1", "group-2", "group-3", "group-4", "warn", "hold"}
# Light by default; the button switches the theme and the browser remembers the choice.
THEME = ('<script>(function(){var r=document.documentElement,b=document.querySelector(".theme"),'
         'set=function(t){r.dataset.theme=t;b.textContent=t=="dark"?"Light theme":"Dark theme";'
         'b.setAttribute("aria-pressed",t=="dark")};try{set(localStorage.getItem("theme")||"light")}catch(e){set("light")}'
         'b.onclick=function(){var t=r.dataset.theme=="dark"?"light":"dark";set(t);try{localStorage.setItem("theme",t)}catch(e){}}})()</script>')

def css():
    """design.css (fonts, colours, themes) and layout.css, with the fonts inlined, so the page is one file."""
    text = "".join(open(os.path.join(HERE, f)).read() for f in ("design.css", "layout.css"))
    font = lambda m: "url(data:font/woff2;base64," + base64.b64encode(open(os.path.join(HERE, m[1]), "rb").read()).decode() + ")"
    return re.sub(r"url\((fonts/[^)]+)\)", font, text)

def build(doc):
    facts = doc.get("facts", {})
    colours = doc["colours"]  # label -> one of COLOURS
    bad = {l: c for l, c in colours.items() if c not in COLOURS}
    if bad:
        raise SystemExit(f"unknown colour for {bad}; use one of {sorted(COLOURS)}")
    shared = {c for c in colours.values() if list(colours.values()).count(c) > 1}
    if shared:
        raise SystemExit(f"one colour stands for two things: {sorted(l for l, c in colours.items() if c in shared)}")

    def t(s):
        try:
            return html.escape(str(s).format(**facts))
        except KeyError as e:
            raise SystemExit(f"unknown fact {{{e.args[0]}}} in {str(s)!r}; add {e.args[0]!r} to \"facts\"")
        except (ValueError, IndexError, AttributeError):
            raise SystemExit(f"a brace in {str(s)!r} names no fact; write a literal brace as {{{{ or }}}}")

    def key(labels):
        return '<p class="key">' + "".join(
            f'<span><i class="{colours[l]}"></i>{t(l)}</span>' for l in labels) + "</p>"

    def heading(sec, used):
        h = f"<h2>{t(sec['title'])}</h2>"
        if not used:
            return h
        return f'<div class="hd">{h}{key(dict.fromkeys(used))}</div>'

    out = ['<div class="bar"><button class="theme" type="button">Dark theme</button></div>',
           f'<h1 id="top">{t(doc["title"])}</h1>', f'<p class="lead">{t(doc["lead"])}</p>', '<div class="stats">']
    for i, s in enumerate(doc["stats"]):
        out.append(f'<div{" class=\"strong\"" if i == 0 else ""}><small>{t(s[0])}</small><b>{t(s[1])}</b>{t(s[2])}</div>')
    out.append("</div>")
    out.append(f'<div class="callout"><b>{t(doc["callout"][0])}</b> {t(doc["callout"][1])}</div>')

    for sec in doc["sections"]:
        kind = sec["kind"]
        if kind == "terms":
            out.append(heading(sec, []))
            out.append('<dl class="def">' + "".join(f"<dt>{t(a)}</dt><dd>{t(b)}</dd>" for a, b in sec["terms"]) + "</dl>")
        elif kind == "timeline":
            used = [r[1] for r in sec["rows"]]
            out.append(heading(sec, used))
            # periods: [label, length]; each is drawn as wide as its length, so 5 weeks is wider than 3
            if not all(isinstance(p, list) and len(p) == 2 and p[1] > 0 for p in sec["periods"]):
                raise SystemExit(f"timeline {sec['title']!r}: write each period as [label, length], for example [\"July\", 31]")
            lengths = [p[1] for p in sec["periods"]]
            start = [sum(lengths[:i]) for i in range(len(lengths) + 1)]
            total = start[-1]
            rows = ['<div class="r head"><span class="n"></span><span class="t">' + "".join(
                f'<span style="flex:{n} 1 0">{t(p)}</span>' for p, n in sec["periods"]) + "</span></div>"]
            for name, colour, first, last in sec["rows"]:  # first and last period, counted from 1
                left, width = start[first - 1] / total * 100, (start[last] - start[first - 1]) / total * 100
                rows.append(f'<div class="r"><span class="n">{t(name)}</span><span class="t"><i class="{colours[colour]}" style="left:{left:.1f}%;width:{width:.1f}%"></i></span></div>')
            out.append('<div class="timeline">' + "".join(rows) + "</div>")
        elif kind == "cards":
            col = sec.get("chip_column")
            used = [c["group"] for c in sec["cards"]] + ([row[col] for c in sec["cards"] for row in c["rows"]] if col is not None else [])
            out.append(heading(sec, used))
            for c in sec["cards"]:
                head = "".join(f'<th{" class=\"w60\"" if i == 0 else ""}>{t(h)}</th>' for i, h in enumerate(sec["columns"]))
                body = []
                for n, row in enumerate(c["rows"], 1):
                    badge = f'<span class="no">{n}</span>' if len(c["rows"]) > 1 else ""
                    cells = [badge + t(row[0])] + [
                        f'<span class="st {colours[v]}">{t(v)}</span>' if i == col else t(v) for i, v in enumerate(row) if i]
                    body.append("<tr>" + "".join(f"<td>{c_}</td>" for c_ in cells) + "</tr>")
                out.append(f'<section class="card {colours[c["group"]]}"><h3>{t(c["name"])}</h3><p>{t(c["about"])}</p>'
                           f'<table><thead><tr>{head}</tr></thead><tbody>{"".join(body)}</tbody></table></section>')
        elif kind == "table":
            out.append(heading(sec, []))
            head = "".join(f"<th>{t(h)}</th>" for h in sec["columns"])
            body = "".join("<tr>" + "".join(f'<td data-label="{t(h)}">{t(v)}</td>' for h, v in zip(sec["columns"], r)) + "</tr>" for r in sec["rows"])
            out.append(f'<table class="matrix"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>')
        else:
            raise SystemExit(f"unknown section kind: {kind}")
        if sec.get("intro"):  # after the visual: each section opens with a table, timeline or cards
            out.append(f"<p>{t(sec['intro'])}</p>")
        if sec.get("note"):
            out.append(f'<p class="note">{t(sec["note"])} <a href="#top">Back to the top</a>.</p>')

    return ('<!doctype html>\n<html lang="en" data-theme="light"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{t(doc["title"])}</title><style>{css()}</style></head>\n'
            "<body><main>\n" + "\n".join(out) + "\n</main>" + THEME + "</body></html>\n")

if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        doc = {"facts": {"n": "5 < 6"}, "colours": {"A": "group-1"}, "title": "T {n}", "lead": "L",
               "stats": [["a", "b", "c"]], "callout": ["x", "y"],
               "sections": [{"kind": "timeline", "title": "S", "periods": [["p1", 3], ["p2", 1]], "rows": [["r", "A", 2, 2]]}]}
        page = build(doc)
        assert "T 5 &lt; 6" in page and "data:font/woff2;base64," in page and '<i class="group-1"></i>A' in page
        assert "left:75.0%;width:25.0%" in page and "flex:3 1 0" in page, "periods drawn in proportion to their length"
        try:
            build({**doc, "colours": {"A": "group-1", "B": "group-1"}})
            raise AssertionError("two labels with one colour were accepted")
        except SystemExit as e:
            assert "two things" in str(e)
        for bad, says in (("T {missing}", "unknown fact {missing}"), ("T {", "literal brace")):
            try:
                build({**doc, "title": bad})
                raise AssertionError(f"{bad!r} was accepted")
            except SystemExit as e:
                assert says in str(e), e
        print("ok")
    elif len(sys.argv) == 3 and not any(a.startswith("-") for a in sys.argv[1:]):
        open(sys.argv[2], "w").write(build(json.load(open(sys.argv[1]))))
    else:
        sys.exit(__doc__)
