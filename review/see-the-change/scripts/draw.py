"""Draw one picture spec (JSON) as SVG coloured only by CSS classes, so one drawing serves light and dark.

Usage: python3 -I draw.py SPEC.json [--width 600|960]    prints SVG
       python3 -I draw.py --self-test

SPEC: {"kind": "flow|listing|compare|matrix|timeline|boundary|stack", "label": "...", ...}. A null slot
leaves its place empty, so the Before and After panels keep every part in the same place.
  flow      cols [[[id, state, kind, title, sub] | null]], edges [[from, to, state]], heading, rows
  listing   items [[state, title, sub] | null], heading, n
  compare   left, right [[state, text] | null], lt, rt, link
  matrix    rows [name], cols [name], cells [[[state, text]]]
  timeline  events [[x 0..1, state, title, sub]], end
  boundary  inside, outside [[id, state, kind, title, sub] | null], crossings [[from, to, text]], in_label, out_label
  stack     parts [[n, state, name]], total_label
States: same add del mod mv open bad (boxes); pass fail none open (matrix cells); ok bad open (timeline dots).
"""
import html, json, re, sys, textwrap

W = 960


def E(s):
    return html.escape(str(s)).replace("{", "&#123;")


def svg(h, body, label):
    return (f'<svg viewBox="0 0 {W} {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{E(label)}">'
            '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
            '<path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>' + body + "</svg>")


def fit(text, px, char, most=3):
    """Wrap text to the box width; SVG text never wraps itself. char is the average glyph width in px."""
    n = max(int(px / char), 4)
    lines = textwrap.wrap(str(text), n, break_long_words=False) or [""]  # never split a word across lines
    if len(lines) > most:
        lines = lines[:most]; lines[-1] += "…"
    return [l if len(l) <= n else l[: n - 1] + "…" for l in lines]


def tlines(x, y, lines, cls, lh=18):
    return f'<text x="{x}" y="{y}" class="{cls}">' + "".join(f'<tspan x="{x}" dy="{0 if i == 0 else lh}">{E(l)}</tspan>' for i, l in enumerate(lines)) + "</text>"


SANS, MONO, SMALL = 8.2, 8.3, 6.9  # average glyph widths at the page's .t, .mono and .t3 sizes


def node(x, y, w, h, state, kind, title, sub="", most=(2, 1)):
    """most: the largest number of title and sub lines."""
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" class="nd {E(state)}"/>'
    s += f'<text x="{x+14}" y="{y+20}" class="k {E(state)}">{E(kind)}</text>'
    t = fit(title, w - 28, SANS, most[0])
    s += tlines(x + 14, y + 40, t, f"t {E(state)}")
    if sub: s += tlines(x + 14, y + 40 + 18 * len(t) + 2, fit(sub, w - 28, SMALL, most[1]), "t3", 16)
    return s


def node_h(w, title, sub, most):
    """Height a node needs to show its title and sub lines without clipping."""
    t, b = len(fit(title, w - 28, SANS, most[0])), len(fit(sub, w - 28, SMALL, most[1])) if sub else 0
    return 40 + 18 * (t - 1) + (16 * b + 4 if b else 0) + 16


def edge(x1, y1, x2, y2, state=""):
    mx = (x1 + x2) / 2
    return f'<path d="M{x1} {y1}C{mx} {y1} {mx} {y2} {x2} {y2}" class="eg {E(state)}" marker-end="url(#ar)"/>'


def flow(s, nh=92, gap=22, top=40, most=(3, 3)):
    cols = s["cols"]; ncol = len(cols)
    ag = min(70, max(30, (W - 40) / ncol * 0.25))  # room for the arrow between columns; narrow pictures get less
    bw = (W - 40 - (ncol - 1) * ag) / ncol; cw = bw + ag
    nodes = [(list(nd) + [""])[:5] for col in cols for nd in col if nd is not None]
    nh = max([nh] + [node_h(bw, t, sub, most) for _, _, _, t, sub in nodes])
    pos, body = {}, []
    rows = max(s.get("rows", 0), max(len(c) for c in cols))
    h = top + rows * (nh + gap) + 10
    if s.get("heading"): body.append(f'<text x="20" y="24" class="k">{E(s["heading"])}</text>')
    for ci, col in enumerate(cols):
        total = len(col) * nh + (len(col) - 1) * gap
        y0 = top + ((rows * (nh + gap) - gap) - total) / 2
        for ri, nd in enumerate(col):
            if nd is None: continue
            nid, st, kind, title, sub = (list(nd) + [""])[:5]
            x = 20 + ci * cw; y = y0 + ri * (nh + gap)
            pos[nid] = (x, y, bw); body.append(node(x, y, bw, nh, st, kind, title, sub, most))
    edges = []  # drawn first, so boxes sit on top of any line that passes behind them
    for a, b, st in s.get("edges", []):
        if a in pos and b in pos:
            (xa, ya, wa), (xb, yb, wb) = pos[a], pos[b]
            ma, mb = ya + nh / 2, yb + nh / 2
            if xb > xa:    # forward: right side of a to left side of b
                edges.append(edge(xa + wa + 2, ma, xb - 4, mb, st))
            elif xb < xa:  # backward: left side of a to right side of b
                edges.append(edge(xa - 2, ma, xb + wb + 4, mb, st))
            else:          # same column: loop out on the right
                r = xa + wa + 30
                edges.append(f'<path d="M{xa + wa + 2} {ma}C{r} {ma} {r} {mb} {xb + wb + 4} {mb}" class="eg {E(st)}" marker-end="url(#ar)"/>')
    body[1 if s.get("heading") else 0:0] = edges
    return svg(h, "".join(body), s["label"]), h


def compare(s):
    left, right = s["left"], s["right"]
    top, gap = 54, 8
    n = max(len(left), len(right))
    bw = (W - 40 - 60) / 2; xr = W - 20 - bw
    cell = lambda rows, i: fit(rows[i][1], bw - 28, MONO) if i < len(rows) and rows[i] else []
    hs = [22 + 18 * max(len(cell(left, i)), len(cell(right, i)), 1) for i in range(n)]
    b = [f'<text x="20" y="26" class="k">{E(s.get("lt", "Before"))}</text><text x="{xr}" y="26" class="k">{E(s.get("rt", "After"))}</text>']
    for x, rows in ((20, left), (xr, right)):
        y = top
        for i in range(n):
            r = rows[i] if i < len(rows) else None
            if r is not None:
                b.append(f'<rect x="{x}" y="{y}" width="{bw}" height="{hs[i]}" rx="6" class="nd {E(r[0])}"/>' + tlines(x + 14, y + 25, cell(rows, i), "t mono"))
            y += hs[i] + gap
    h = top + sum(hs) + gap * n + 12
    my = top + (sum(hs) + gap * (n - 1)) / 2
    b.append(edge(20 + bw + 8, my, xr - 8, my))
    if s.get("link"): b.append(f'<text x="{W/2}" y="{my-12}" text-anchor="middle" class="t3">{E(s["link"])}</text>')
    return svg(h, "".join(b), s["label"]), h


def matrix(s, lw=None):
    rows, cols, cells = s["rows"], s["cols"], s["cells"]
    lw = lw or W * 0.44
    ch, top = 40, 46
    cw = (W - 20 - lw - 20) / len(cols); h = top + len(rows) * (ch + 6) + 10
    b = [f'<text x="{lw + 20 + i*cw + cw/2}" y="28" text-anchor="middle" class="k">{E(c)}</text>' for i, c in enumerate(cols)]
    for r, name in enumerate(rows):
        y = top + r * (ch + 6)
        b.append(f'<text x="20" y="{y+25}" class="t">{E(name)}</text>')
        for c in range(len(cols)):
            if cells[r][c] is None: continue
            st, t = cells[r][c]; x = lw + 20 + c * cw
            b.append(f'<rect x="{x+4}" y="{y}" width="{cw-8}" height="{ch}" rx="6" class="cell {E(st)}"/><text x="{x+cw/2}" y="{y+25}" text-anchor="middle" class="t cellt {E(st)}">{E(t)}</text>')
    return svg(h, "".join(b), s["label"]), h


def timeline(s):
    h = 170; y = 92; x0, x1 = 40, W - 40
    b = [f'<line x1="{x0}" y1="{y}" x2="{x1}" y2="{y}" class="axis" marker-end="url(#ar)"/>']
    if s.get("end"): b.append(f'<text x="{x1}" y="{y+26}" text-anchor="end" class="t3">{E(s["end"])}</text>')
    for i, ev in enumerate(s["events"]):
        if ev is None: continue
        f, st, t, sub = ev
        x = x0 + f * (x1 - x0); ty = y - 46 if i % 2 == 0 else y + 40
        b.append(f'<circle cx="{x}" cy="{y}" r="8" class="dot {E(st)}"/>')
        b.append(f'<text x="{x}" y="{ty}" text-anchor="middle" class="t">{E(t)}</text><text x="{x}" y="{ty+18}" text-anchor="middle" class="t3">{E(sub)}</text>')
    return svg(h, "".join(b), s["label"]), h


def boundary(s):
    inside, outside = s["inside"], s["outside"]
    nh, gap, top, lane = 70, 18, 54, 150  # lane: open strip between the zones for arrows and their labels
    n = max(len(inside), len(outside)); h = top + n * (nh + gap) + 24
    zw = (W - 20 - lane) / 2; xo = W - 10 - zw
    b = [f'<rect x="10" y="10" width="{zw}" height="{h-20}" rx="12" class="zone in"/><text x="26" y="36" class="k">{E(s.get("in_label", "Trusted"))}</text>',
         f'<rect x="{xo}" y="10" width="{zw}" height="{h-20}" rx="12" class="zone out"/><text x="{xo+16}" y="36" class="k">{E(s.get("out_label", "Outside"))}</text>']
    pos, nw = {}, zw - 24
    for x, col in ((22, inside), (xo + 12, outside)):
        for i, nd in enumerate(col):
            if nd is None: continue
            nid, st, k, t, sub = (list(nd) + [""])[:5]
            y = top + i * (nh + gap); pos[nid] = (x, y); b.append(node(x, y, nw, nh, st, k, t, sub))
    for a, c, t in s.get("crossings", []):
        (xa, ya), (xc, yc) = pos[a], pos[c]
        x1, x2 = (xa + nw, xc - 4) if xa < xc else (xa, xc + nw + 4)  # leave by the side that faces the target
        y1, y2 = ya + nh / 2, yc + nh / 2
        b.append(edge(x1, y1, x2, y2, "bad"))
        ls = fit(t, lane - 16, SMALL, 2)
        lx, anchor = (x2 + 10, "start") if x2 < x1 else (x2 - 10, "end")  # beside the arrowhead, so each label names one arrow
        ly = y2 + 20 if y1 < y2 else y2 - 8 - 14 * (len(ls) - 1)  # on the side the curve does not arrive from
        b.append(tlines(lx, ly, ls, "t3", 14).replace("<text ", f'<text text-anchor="{anchor}" ', 1))
    return svg(h, "".join(b), s["label"]), h


def stack(s):
    parts = s["parts"]
    h = 150; x0, x1, y = 20, W - 20, 50
    tot = sum(p[0] for p in parts); x = x0; b = []
    if s.get("total_label"): b.append(f'<text x="20" y="30" class="k">{E(s["total_label"])}</text>')
    for i, (n, st, name) in enumerate(parts):
        w = max((x1 - x0) * n / tot, 6)
        b.append(f'<rect x="{x}" y="{y}" width="{w}" height="34" class="bar {E(st)}"/>')
        lx = x0 + i * (x1 - x0) / len(parts)
        b.append(f'<line x1="{x + w/2}" y1="{y+36}" x2="{lx+10}" y2="{y+60}" class="lead"/>')
        b.append(f'<text x="{lx+10}" y="{y+78}" class="t">{E(n)} {E(name)}</text>')
        x += w
    return svg(h, "".join(b), s["label"]), h


def listing(s):
    items = s["items"]
    top, gap = (40 if s.get("heading") else 14), 10
    rows = []
    for it in items:
        if it is None:
            rows.append(None); continue
        st, t, sub = (list(it) + [""])[:3]
        rows.append((st, fit(t, W - 72, SANS, 2), fit(sub, W - 72, SMALL, 2) if sub else []))
    hs = [max(54, 22 + 18 * len(r[1]) + 16 * len(r[2])) if r else 54 for r in rows]
    hs += [54] * (s.get("n", 0) - len(hs))
    h = top + sum(hs) + gap * len(hs) + 6
    b = [f'<text x="20" y="24" class="k">{E(s["heading"])}</text>'] if s.get("heading") else []
    y = top
    for i, r in enumerate(rows):
        if r:
            st, t, sub = r
            b.append(f'<rect x="20" y="{y}" width="{W-40}" height="{hs[i]}" rx="8" class="nd {E(st)}"/>' + tlines(36, y + 23, t, f"t {E(st)}"))
            if sub: b.append(tlines(36, y + 23 + 18 * len(t), sub, "t3", 16))
        y += hs[i] + gap
    return svg(h, "".join(b), s["label"]), h


KINDS = {"flow": flow, "listing": listing, "compare": compare, "matrix": matrix, "timeline": timeline, "boundary": boundary, "stack": stack}


def render(spec, width=960):
    """Return SVG text for one spec at the given width."""
    global W
    W = width
    return KINDS[spec["kind"]](spec)[0]


def self_test():
    cases = [
        {"kind": "flow", "label": "a<b", "cols": [[["a", "same", "K", "x {y} <z>", ""]], [["b", "add", "K", "t", "s"], None]], "edges": [["a", "b", ""]]},
        {"kind": "listing", "label": "l", "items": [["same", "t", "s"], None, ["add", "u", ""]], "heading": "H"},
        {"kind": "compare", "label": "c", "left": [["same", "a"], None], "right": [["same", "a"], ["add", "b"]], "link": "x"},
        {"kind": "matrix", "label": "m", "rows": ["r"], "cols": ["Before", "After"], "cells": [[["pass", "ok"], ["fail", "no"]]]},
        {"kind": "timeline", "label": "t", "events": [[0.1, "ok", "A", "s"], [0.9, "bad", "B", "s"]]},
        {"kind": "boundary", "label": "b", "inside": [["i", "same", "K", "t", "s"]], "outside": [["o", "bad", "K", "t", "s"]], "crossings": [["i", "o", "x"]]},
        {"kind": "stack", "label": "s", "parts": [[3, "mv", "moved"], [1, "add", "added"]]},
    ]
    for c in cases:
        for w in (600, 960):
            out = render(c, w)
            assert f'viewBox="0 0 {w} ' in out and not re.search(r"(?<!&)#[0-9a-fA-F]{3,8}\b", out) and "{" not in out, c["kind"]
    out = render(cases[0], 960)
    assert "&lt;z&gt;" in out and "&#123;y}" in out
    # a None slot keeps the other panel's rows in place: same height with and without the extra row
    a = render({"kind": "listing", "label": "l", "items": [["same", "t", ""], None]}, 600)
    b = render({"kind": "listing", "label": "l", "items": [["same", "t", ""], ["add", "u", ""]]}, 600)
    assert a.split('viewBox="0 0 600 ')[1].split('"')[0] == b.split('viewBox="0 0 600 ')[1].split('"')[0]
    long = "PostgreSQL service speaks the same SOAP contract, numbers and dates"
    out = render({"kind": "compare", "label": "c", "left": [["add", long]], "right": [["open", "x"]]}, 960)
    assert out.count("<tspan") >= 2, "long compare text must wrap"
    back = render({"kind": "flow", "label": "b", "cols": [[["a", "same", "k", "A", ""]], [["b", "same", "k", "B", ""]]], "edges": [["b", "a", ""]]}, 960)
    m = re.search(r'<path d="M([\d.]+) [\d.]+C[^"]* ([\d.]+) [\d.]+" class="eg', back)
    (ax, aw), (bx, _) = [(float(x), float(w)) for x, w in re.findall(r'<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"', back)]
    assert m and float(m[1]) == bx - 2 and float(m[2]) == ax + aw + 4, "a backward edge runs from B's left side to A's right side"
    assert back.index('class="eg') < back.index('class="nd'), "edges sit under boxes"
    four = render({"kind": "flow", "label": "f", "cols": [[[c, "same", "UI", "Reconnect", "lost-ack own message comes back"]] for c in "abcd"]}, 600)
    assert "Recon<" not in four and ">nect<" not in four, "a narrow flow box keeps words whole"
    assert "message" in four, "a narrow flow box shows a second sub line"
    cross = render({"kind": "boundary", "label": "b", "inside": [["i", "same", "K", "t", "s"], ["j", "same", "K", "t", "s"]],
                    "outside": [["o", "bad", "K", "t", "s"]], "crossings": [["o", "j", "in"], ["i", "o", "out"]]}, 960)
    for m in re.finditer(r'd="M([\d.]+) [\d.]+C[\d.]+ [\d.]+ [\d.]+ [\d.]+ ([\d.]+) ', cross):
        assert all(abs(float(v) - 480) < 100 for v in m.groups()), "a crossing runs only in the strip between the zones"
    print("draw.py self-test ok")


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        self_test()
    elif len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
    else:
        print(render(json.load(open(sys.argv[1])), int(sys.argv[sys.argv.index("--width") + 1]) if "--width" in sys.argv else 960))
