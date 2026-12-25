#!/usr/bin/env python3
"""build.py SOURCE_DIR OUT.html: joins page.json, scenes.js and any flat SVG into one offline page."""
import base64, html, json, pathlib, re, sys

ASSETS = pathlib.Path(__file__).resolve().parent.parent / "assets"
esc = lambda t: html.escape(str(t), quote=True)


def check(page):
    bad, ids = [], set()
    for f in ("title", "kicker", "answer", "sections"):
        if not page.get(f):
            bad.append(f'page.json needs "{f}"')
    for s in page.get("sections", []):
        i = str(s.get("id", "?"))
        if not re.fullmatch(r"[a-z][a-z0-9-]*", i) or i == "gl":
            bad.append(f'{i}: an id starts with a small letter and has only small letters, digits and "-"')
        if i in ids:
            bad.append(f"{i}: this id is used twice")
        ids.add(i)
        bad += [f'{i}: needs "{f}"' for f in ("nav", "title", "say") if not s.get(f)]
        views = s.get("views", [])
        if views and not s.get("picture"):
            bad.append(f'{i}: "views" needs a "picture" to change')
        for v in views:
            if not v.get("id") or not v.get("label"):
                bad.append(f'{i}: each view needs "id" and "label"')
            if not v.get("table") and not s.get("table"):
                bad.append(f'{i}: view "{v.get("label")}" has no table, and the section has none')
        tables = [t for t in [s.get("table"), *(v.get("table") for v in views)] if t]
        if not tables:
            bad.append(f"{i}: needs a table; a reader without 3D sees only the table")
        for t in tables:
            if not t.get("head") or not t.get("rows") or not all(r.get("cells") for r in t["rows"]):
                bad.append(f'{i}: each table needs "head" and "rows", and each row needs "cells"')
                continue
            for r in t["rows"]:
                name = r["cells"][0]
                if len(r["cells"]) != len(t["head"]):
                    bad.append(f'{i}: row "{name}" has {len(r["cells"])} cells for {len(t["head"])} headings')
                bad += [f'{i}: cell over 120 characters: "{c[:50]}..."' for c in map(str, r["cells"]) if len(c) > 120]
                if ("from" in r) != ("to" in r):
                    bad.append(f'{i}: step "{name}" needs both "from" and "to"')
                if "value" in r and (type(r["value"]) not in (int, float) or r["value"] < 0):
                    bad.append(f'{i}: the "value" of row "{name}" must be a number from 0 up, without a unit')
            if s.get("picture") and len(t["rows"]) > 10:
                bad.append(f"{i}: a table beside a picture has at most 10 rows")
            if s.get("picture") and len(t["head"]) > 4:
                bad.append(f"{i}: a table beside a picture has at most 4 columns")
        if s.get("picture"):
            if not s.get("sizes"):
                bad.append(f'{i}: needs "sizes", one line that says what size and colour mean')
            if not any(r.get("key") for t in tables for r in t.get("rows", [])):
                bad.append(f'{i}: no row has a "key", so nothing in the table points at the picture')
    return bad


def tables_of(s):
    """(view, table) pairs; view is None when one table serves the whole section."""
    views = s.get("views", [])
    if any(v.get("table") for v in views):
        return [(v, v.get("table") or s["table"]) for v in views]
    return [(None, s["table"])]


def table(t, caption=""):
    def row(r):
        attrs = "".join(f' data-{k}="{esc(r[k])}"' for k in ("key", "from", "to", "value") if r.get(k) not in (None, ""))
        cells = [str(c) for c in r["cells"]]
        rest = "".join(f'<td{" class=unknown" if c.lower().startswith("not confirmed") else ""}>{esc(c)}</td>' for c in cells[1:])
        return f'<tr{attrs}><th scope="row">{esc(cells[0])}</th>{rest}</tr>'

    head = "".join(f'<th scope="col">{esc(h)}</th>' for h in t["head"])
    cap = f"<caption>{esc(caption)}</caption>" if caption else ""
    return f'<table>{cap}<thead><tr>{head}</tr></thead><tbody>{"".join(map(row, t["rows"]))}</tbody></table>'


def section(s, n, src):
    views, picture = s.get("views", []), s.get("picture")
    buttons = "".join(
        f'<button type="button" data-v="{esc(v["id"])}" aria-pressed="{"false" if k else "true"}">{esc(v["label"])}</button>' for k, v in enumerate(views)
    )
    first = views[0]["id"] if views else None
    tables = "".join(
        f'<div data-view="{esc(v["id"])}"{"" if v["id"] == first else " hidden"}>{table(t, v["label"])}</div>' if v else table(t)
        for v, t in tables_of(s)
    )
    if any("from" in r for _, t in tables_of(s) for r in t["rows"]) and picture:
        tables += '<button type="button" class="play">Play the steps</button>'
    out = f'<section id="{esc(s["id"])}"><div class="head"><p class="n">{n:02d}</p><h2>{esc(s["title"])}</h2><p class="say">{esc(s["say"])}</p>'
    out += (f'<div class="views" role="group" aria-label="Choose what the picture shows">{buttons}</div>' if views else "") + "</div>"
    if picture:
        out += f'<div><div class="stage" role="group" tabindex="0" aria-label="{esc(picture)}"></div><p class="sizes">{esc(s["sizes"])}</p></div>'
    if s.get("svg"):
        out += f'<div class="flat">{(src / s["svg"]).read_text()}</div>'
    out += f'<div class="{"side" if picture else "plain"}">{tables}</div>'
    if s.get("notes"):
        out += '<ul class="notes">' + "".join(f"<li>{esc(x)}</li>" for x in s["notes"]) + "</ul>"
    return out + "</section>"


def main(src, out):
    src, out = pathlib.Path(src), pathlib.Path(out)
    page = json.loads((src / "page.json").read_text())
    bad = check(page)
    if bad:
        sys.exit("NOT BUILT\n" + "\n".join(bad))
    # design.css (fonts, colours, themes, shared by every page skill) then page.css (this skill's layout), fonts inlined
    style = re.sub(r"url\((fonts/[^)]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((ASSETS / m[1]).read_bytes()).decode() + ")",
                   (ASSETS / "design.css").read_text() + (ASSETS / "page.css").read_text())
    data = {"sections": [
        {"id": s["id"], "picture": bool(s.get("picture")), "views": [v["id"] for v in s.get("views", [])], "rows": [{**r, "view": v["id"]} if v else r for v, t in tables_of(s) for r in t["rows"]]}
        for s in page["sections"]
    ]}
    top = "".join(f'<a href="{esc(p["href"])}"{" aria-current=page" if p["href"] == out.name else ""}>{esc(p["label"])}</a>' for p in page.get("pages", []))
    rail = "".join(f'<a href="#{esc(s["id"])}"><span>{esc(s["nav"])}</span></a>' for s in page["sections"])
    # separate scripts, so a mistake in scenes.js leaves the tables and the engine working
    safe = lambda code: "<script>" + code.replace("</script", "<\\/script") + "</script>"
    scripts = "".join(map(safe, (
        "const PAGE=" + json.dumps(data, ensure_ascii=False).replace("</", "<\\/") + ";",
        (ASSETS / "three.js").read_text(), (ASSETS / "engine.js").read_text(),
        "{const {scene,shape,at}=Show;\n" + (src / "scenes.js").read_text() + "\n}", "Show.start();",
    )))
    # light by default; the button switches the theme and the browser remembers the choice
    theme = ('<script>(function(){var r=document.documentElement,b=document.querySelector(".theme"),'
             'set=function(t){r.dataset.theme=t;b.textContent=t=="dark"?"Light theme":"Dark theme";'
             'b.setAttribute("aria-pressed",t=="dark")};try{set(localStorage.getItem("theme")||"light")}catch(e){set("light")}'
             'b.onclick=function(){var t=r.dataset.theme=="dark"?"light":"dark";set(t);try{localStorage.setItem("theme",t)}catch(e){}}})()</script>')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        f'<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(page["title"])}</title>'
        f'<style>{style}</style></head><body><canvas id="gl" aria-hidden="true"></canvas>'
        + (f'<nav class="top" aria-label="Pages">{top}</nav>' if top else "")
        + '<div class="bar"><button class="theme" type="button">Dark theme</button></div>' + theme
        + f'<nav class="rail" aria-label="On this page">{rail}</nav><main><header class="hero"><p class="kicker">{esc(page["kicker"])}</p><h1>{esc(page["title"])}</h1>'
        f'<p class="answer">{esc(page["answer"])}</p><p class="how">Drag a picture to turn it. Click a table row to find its part, or click a part to find its row.</p></header>'
        + "".join(section(s, n, src) for n, s in enumerate(page["sections"], 1))
        + f'</main>{scripts}</body></html>'
    )
    print(f"built {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
