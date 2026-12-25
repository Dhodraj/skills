// Checks a rendered HTML page against the house rules, in headless Chromium through playwright.
// Usage: node check.mjs PAGE.html [--shots DIR] [--pages N] [--glossary FILE] [--pair OTHER.html] [--text]
// Prints one line per check, "ok NAME" or "FAIL NAME: reason", and exits 1 on any FAIL, 2 when it cannot run.
// --shots DIR saves full-page screenshots at 1280 and 390 px in both themes, and the PDF, to look at.
// --pages N fails the print check when the PDF has more than N pages.
// --glossary FILE: one line per word, "use: avoid1, avoid2". --pair OTHER.html: facts both pages state must agree.
// --text prints the visible text, one block per line, for read-check.md, and runs no checks.
// Needs only the playwright package and its Chromium.
import { createRequire } from "module";
import { existsSync, readFileSync, mkdirSync } from "fs";
import { resolve, join } from "path";
import { pathToFileURL } from "url";

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; };
const glossaryFile = opt("--glossary"), pairFile = opt("--pair"), shotsDir = opt("--shots"), maxPages = opt("--pages");
const textOnly = argv.includes("--text") && argv.splice(argv.indexOf("--text"), 1);
const file = argv[0] && resolve(argv[0]);
if (!file || !existsSync(file) || (maxPages !== null && !(+maxPages >= 1))) { console.error("usage: node check.mjs PAGE.html [--shots DIR] [--pages N] [--glossary FILE] [--pair OTHER.html] [--text]"); process.exit(2); }

let chromium;
for (const base of [join(process.cwd(), "x.js"), import.meta.url]) { try { ({ chromium } = createRequire(base)("playwright")); break; } catch {} }
if (!chromium) {
  console.error("NOT CHECKED: playwright not found. Set NODE_PATH to a node_modules folder that has playwright and its Chromium. Install them only with the user's yes: pnpm add -D playwright && pnpm exec playwright install chromium.");
  process.exit(2);
}
let browser;
try { browser = await chromium.launch(); }
catch (e) { console.error(`NOT CHECKED: playwright has no Chromium to start. Run: pnpm exec playwright install chromium\n${e.message.split("\n")[0]}`); process.exit(2); }

// Runs inside the page. Everything the checks need from the rendered DOM.
function LIB() {
  const W = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) || []).length;
  const vis = (e) => e && e.checkVisibility && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getClientRects().length > 0;
  const cs = (e, p) => getComputedStyle(e, p);
  const sel = (e) => {
    const p = [];
    for (let n = e; n && n.nodeType === 1 && p.length < 3 && n !== document.body; n = n.parentElement) {
      let s = n.tagName.toLowerCase();
      if (n.id) { p.unshift(s + "#" + n.id); break; }
      if (n.classList.length) s += "." + [...n.classList].slice(0, 2).join(".");
      p.unshift(s);
    }
    return p.join(">");
  };
  const snip = (s, n = 60) => JSON.stringify(s.replace(/\s+/g, " ").trim().slice(0, n));
  const textNodes = (root = document.body) => {
    const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) {
      const p = t.parentElement;
      if (!t.data.trim() || !p || p.closest("script,style,noscript,template") || !vis(p)) continue;
      out.push(t);
    }
    return out;
  };
  const lineRects = (t) => { const r = document.createRange(); r.selectNodeContents(t); return [...r.getClientRects()].filter((x) => x.width > 0.5 && x.height > 0.5); };
  const blockOf = (e) => { for (let n = e; n; n = n.parentElement) { const d = cs(n).display; if (!d.startsWith("inline") && d !== "contents") return n; } return document.body; };
  // Visible text grouped by its block: one entry per paragraph, cell, item or label.
  // With whole, a small box of short lines (a number tile, a callout) is one block, so its lines read together.
  const wholeBox = (e) => {
    for (let n = e; n && n !== document.body; n = n.parentElement) {
      if (n.matches("td,th,li,dt,dd,p,h1,h2,h3,h4")) return null;
      if (isBox(n) && W(n.innerText) <= 30 && !n.querySelector("table,ul,ol,dl,p,h1,h2,h3,h4")) return n;
    }
    return null;
  };
  const blocks = (whole = false) => {
    const m = new Map();
    for (const t of textNodes()) {
      const b = blockOf(t.parentElement), w = whole && wholeBox(b);
      if (whole && t.parentElement.closest("button")) continue;
      if (w) m.set(w, w.innerText); else m.set(b, (m.get(b) || "") + t.data);
    }
    return [...m].map(([el, s]) => ({ el, text: s.replace(/\s+/g, " ").trim() })).filter((b) => b.text);
  };
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const isBox = (e) => {
    if (e.closest("svg")) return false;
    const s = cs(e);
    const bg = rgba(s.backgroundColor)[3] > 0.05;
    const bd = ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s["border" + k + "Width"]) > 0 && s["border" + k + "Style"] !== "none" && rgba(s["border" + k + "Color"])[3] > 0.05);
    return bg || bd;
  };
  const h2s = () => [...document.querySelectorAll("h2")].filter(vis);
  // The heading, widened to a wrapper that holds only the heading line (a heading with a key beside it).
  const headBlock = (h) => {
    let b = h;
    while (b.parentElement && !/^(SECTION|MAIN|BODY|ARTICLE)$/.test(b.parentElement.tagName) && b.parentElement.getBoundingClientRect().height < h.getBoundingClientRect().height * 2.2) b = b.parentElement;
    return b;
  };
  const run = (h) => { const out = []; for (let n = headBlock(h).nextElementSibling; n && !(n.matches("h2") || n.querySelector("h2")); n = n.nextElementSibling) if (vis(n)) out.push(n); return out; };
  const sectionOf = (e) => { let s = null; for (const h of h2s()) if (h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) s = h; return s; };
  const tops = (rects) => { const t = []; for (const r of rects) if (!t.some((y) => Math.abs(y - r.top) < 3)) t.push(r.top); return t; };
  const elLines = (e) => tops(textNodes(e).flatMap(lineRects));

  return {
    blocks: (whole) => blocks(whole).filter((b) => !b.el.closest("pre,code")).map((b) => ({ sel: sel(b.el), text: b.text, inCell: !!b.el.closest("td,th") })),

    // A colour in a key stands for one thing on the whole page: each swatch colour has one label.
    keyMeanings() {
      const m = new Map();
      for (const e of document.body.querySelectorAll("*")) {
        if (!vis(e) || e.closest("svg") || e.textContent.trim() || !e.parentElement) continue;
        const r = e.getBoundingClientRect(), c = cs(e).backgroundColor;
        if (r.width < 4 || r.width > 24 || r.height < 4 || r.height > 24 || rgba(c)[3] < 0.5) continue;
        const label = e.parentElement.textContent.replace(/\s+/g, " ").trim();
        if (!label || W(label) > 8) continue;
        (m.get(c) || m.set(c, new Set()).get(c)).add(label);
      }
      return [...m].filter(([, s]) => s.size > 1).map(([c, s]) => `the swatch ${c} stands for ${[...s].map((x) => JSON.stringify(x)).join(" and ")}`);
    },

    // Two markers per box that can split across pages; the PDF's link annotations tell on which page each one lands.
    markBoxes(maxH) {
      const out = [];
      for (const e of [...document.body.querySelectorAll("*")]) {
        if (!vis(e) || e.closest("svg") || e.matches("td,th,table,thead,tbody,a") || !(isBox(e) || e.matches("tr,figure")) || cs(e).display.startsWith("inline")) continue;
        const h = e.getBoundingClientRect().height, host = e.matches("tr") ? e.cells[0] : e;
        if (h < 30 || h >= maxH || !host) continue;
        if (cs(host).position === "static") host.style.position = "relative";
        for (const [k, at] of [["s", "top:0"], ["e", "bottom:0"]]) {
          const a = document.createElement("a");
          a.href = `https://split.invalid/${k}${out.length}`;
          a.style.cssText = `position:absolute;left:0;${at};width:2px;height:2px`;
          host.appendChild(a);
        }
        out.push(sel(e));
      }
      return out;
    },

    // Item 1: no long paragraphs; each section opens with its visual: a drawing, a table or a card grid, never a paragraph.
    visuals() {
      const f = [];
      for (const b of blocks()) { if (b.el.closest("pre,code")) continue; const n = W(b.text); if (n > 60) f.push(`${n}-word paragraph at ${sel(b.el)} ${snip(b.text, 40)}`); }
      const visual = (e) => {
        for (let n = e, i = 0; n && i < 4; i++) {
          if (n.matches("figure,table,svg,img,canvas,picture,video,dl")) return true;
          const kids = [...n.children].filter(vis);
          if (kids.filter(isBox).length >= 2 && /grid|flex/.test(cs(n).display)) return true;
          if ([...n.querySelectorAll("*")].filter((d) => vis(d) && rgba(cs(d).backgroundColor)[3] > 0.05).length >= 6) return true; // a drawing made of filled boxes
          if ([...n.querySelectorAll("*")].filter((d) => vis(d) && !cs(d).display.startsWith("inline") && !d.closest("table") && isBox(d)).length >= 3) return true; // boxes inside boxes
          const own = [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim());
          if (kids.length !== 1 || own) break;
          n = kids[0];
        }
        return isBox(e) && e.nextElementSibling && isBox(e.nextElementSibling);
      };
      for (const h of h2s()) {
        const r = run(h).filter((e) => !e.matches("h3,h4,h5,h6,input,button,select,nav,form"));
        const first = r[0]; // a section never opens with a paragraph; a table that carries its point is its visual
        if (first && !visual(first)) f.push(`section ${snip(h.textContent, 40)} opens with ${sel(first)} ${snip(first.innerText, 40)}, not a figure, table or card grid`);
      }
      return f;
    },

    // Item 10: one left and right edge per section, equal repeated columns, one alignment per column, short labels on one line.
    alignment() {
      const f = [];
      for (const h of h2s()) {
        const els = run(h).filter((e) => !/absolute|fixed/.test(cs(e).position) && cs(e).float === "none");
        if (els.length < 2) continue;
        const mode = (k) => { const c = {}; for (const e of els) { const v = Math.round(e.getBoundingClientRect()[k]); c[v] = (c[v] || 0) + 1; } return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
        const L = mode("left"), R = mode("right");
        for (const e of els) { const r = e.getBoundingClientRect(); if (Math.abs(r.left - L) > 2 || Math.abs(r.right - R) > 2) f.push(`edge: ${sel(e)} spans ${Math.round(r.left)}-${Math.round(r.right)} px, its section ${snip(h.textContent, 30)} spans ${L}-${R} px`); }
      }
      for (const t of [...document.querySelectorAll("table")].filter(vis)) {
        const first = t.rows[0]; if (!first) continue;
        const g = {};
        for (const c of first.cells) { const k = c.textContent.trim(); if (/\d/.test(k)) (g[k.replace(/\d+/g, "#")] ||= []).push(c.getBoundingClientRect().width); }
        for (const [k, ws] of Object.entries(g)) if (ws.length >= 3 && Math.max(...ws) - Math.min(...ws) > 2) f.push(`columns ${snip(k, 20)} in ${sel(t)} have widths ${Math.round(Math.min(...ws))} to ${Math.round(Math.max(...ws))} px`);
        const al = {};
        for (const r of t.rows) { if ([...r.cells].some((c) => c.colSpan > 1)) continue; [...r.cells].forEach((c, i) => { if (!c.textContent.trim()) return; const a = cs(c).textAlign.replace("start", "left").replace("end", "right"); (al[i] ||= new Set()).add(a); }); }
        for (const [i, s] of Object.entries(al)) if (s.size > 1) f.push(`column ${+i + 1} of ${sel(t)} mixes alignments ${[...s].join(", ")}`);
      }
      const labels = [...document.querySelectorAll("h1,h2,h3,h4,th,dt,td:first-child,span,b,i,em,strong,a,small,div")].filter((e) => {
        if (!vis(e) || e.closest("svg")) return false;
        const n = W(e.textContent);
        if (e.matches("h1,h2,h3,h4")) return n <= 10;
        if (e.matches("th,dt,td:first-child")) return n <= 6;
        return n <= 4 && n > 0 && cs(e).display.startsWith("inline") && isBox(e);
      });
      for (const e of labels) if (elLines(e).length > 1) f.push(`label wraps: ${sel(e)} ${snip(e.textContent, 40)}`);
      return f;
    },

    // Item 31: list items have a marker, wrapped lines hang under the text, items sit further apart than lines.
    lists() {
      const f = [];
      for (const ul of [...document.querySelectorAll("ul,ol")].filter(vis)) {
        if (ul.closest("nav") || ul.closest("svg")) continue;
        const lis = [...ul.children].filter((e) => e.matches("li") && vis(e) && e.textContent.trim());
        if (lis.length < 2) continue;
        let noMark = 0, hang = 0, tight = 0, ex = "";
        for (const li of lis) {
          const s = cs(li), b = cs(li, "::before");
          const mark = (s.listStyleType !== "none" && s.display === "list-item") || (b.content !== "none" && b.content !== "normal" && (b.content !== '""' || isBox(li) || rgba(b.backgroundColor)[3] > 0.05 || parseFloat(b.borderLeftWidth) > 0)) || (li.firstElementChild && isBox(li.firstElementChild) && W(li.firstElementChild.textContent) <= 2);
          if (!mark) { noMark++; ex ||= li.textContent; }
          const rs = textNodes(li).flatMap(lineRects);
          const t = tops(rs);
          if (t.length > 1) {
            const lefts = t.map((y) => Math.min(...rs.filter((r) => Math.abs(r.top - y) < 3).map((r) => r.left)));
            const firstText = lefts[0];
            if (lefts.slice(1).some((x) => x < firstText - 2)) { hang++; ex ||= li.textContent; }
          }
        }
        for (let i = 1; i < lis.length; i++) {
          const a = textNodes(lis[i - 1]).flatMap(lineRects), b = textNodes(lis[i]).flatMap(lineRects);
          if (!a.length || !b.length) continue;
          const aLast = a.reduce((m, r) => (r.bottom > m.bottom ? r : m)), bFirst = b.reduce((m, r) => (r.top < m.top ? r : m));
          if (Math.abs(aLast.left - bFirst.left) > 40) continue; // items side by side in columns
          const lh = parseFloat(cs(lis[i]).lineHeight) || parseFloat(cs(lis[i]).fontSize) * 1.2;
          const lineGap = lh - bFirst.height;
          if (bFirst.top - aLast.bottom <= lineGap + 1) { tight++; ex ||= lis[i].textContent; }
        }
        if (noMark) f.push(`${sel(ul)}: ${noMark} of ${lis.length} items have no marker, e.g. ${snip(ex, 40)}`);
        else if (hang) f.push(`${sel(ul)}: ${hang} items wrap under the marker, e.g. ${snip(ex, 40)}`);
        if (tight) f.push(`${sel(ul)}: ${tight} item gaps are no larger than the line gap`);
      }
      return f;
    },

    // Item 38: colours that tell siblings apart have a key on their section heading's line.
    colourKey() {
      const f = [], seen = new Set();
      const accent = (e) => {
        const s = cs(e);
        for (const k of ["Left", "Top"]) if (parseFloat(s["border" + k + "Width"]) >= 4) return s["border" + k + "Color"];
        return rgba(s.backgroundColor)[3] > 0.05 ? s.backgroundColor : null;
      };
      for (const p of document.querySelectorAll("*")) {
        if (p.closest("svg")) continue;
        const g = {};
        for (const c of p.children) if (vis(c) && c.classList.length && !cs(c).display.startsWith("inline") && isBox(c)) (g[c.tagName + "." + c.classList[0]] ||= []).push(c);
        for (const [k, els] of Object.entries(g)) {
          const cols = [...new Set(els.map(accent).filter(Boolean))];
          if (els.length < 2 || cols.length < 2) continue;
          // A colour named in place, by a label in that colour inside each box, needs no key.
          if (els.every((e) => { const c = accent(e); return [...e.querySelectorAll("*")].some((d) => vis(d) && d.textContent.trim() && cs(d).color === c); })) continue;
          const h = sectionOf(els[0]); const key = k + "@" + (h ? h.textContent : "");
          if (seen.has(key)) continue; seen.add(key);
          if (!h) { f.push(`${k} uses ${cols.length} colours and has no section heading`); continue; }
          const hr = headBlock(h).getBoundingClientRect();
          const band = [...headBlock(h).parentElement.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return vis(e) && r.bottom > hr.top && r.top < hr.bottom; });
          const shown = new Set(band.flatMap((e) => { const s = cs(e); return [s.backgroundColor, s.borderLeftColor, s.borderTopColor, s.color, cs(e, "::before").backgroundColor]; }));
          const miss = cols.filter((c) => !shown.has(c));
          if (miss.length) f.push(`${sel(els[0])} and ${els.length - 1} siblings are told apart by ${cols.length} colours; the heading line of ${snip(h.textContent, 40)} has no key for ${miss.join(", ")}`);
        }
      }
      return f;
    },

    // Text or a box that runs past the window, or text cut by a clipping ancestor. In print, scroll boxes clip too.
    overflow(print) {
      const f = [], W0 = print ? window.__pageWidth : innerWidth;
      const clipper = (e) => { for (let n = e.parentElement; n && n !== document.documentElement; n = n.parentElement) { const o = cs(n).overflowX; if (o !== "visible") return [n, o]; } return [null, null]; };
      const hit = new Set();
      for (const t of textNodes()) {
        const p = t.parentElement; if (hit.has(p) || p.closest("svg")) continue;
        for (const r of lineRects(t)) {
          const [c, o] = clipper(p);
          if (c) {
            const cr = c.getBoundingClientRect(), bl = parseFloat(cs(c).borderLeftWidth), br = parseFloat(cs(c).borderRightWidth);
            if (r.right > cr.right - br + 1 || r.left < cr.left + bl - 1) { if (print || !/auto|scroll/.test(o)) { f.push(`text cut by ${sel(c)} (overflow ${o}): ${snip(t.data, 40)}`); hit.add(p); break; } continue; }
            if (/auto|scroll/.test(o) && !print) continue;
          }
          if (r.right > W0 + 1 || r.left < -1) { f.push(`text past the ${print ? "paper" : "window"} edge at ${Math.round(r.right)} px > ${W0}: ${sel(p)} ${snip(t.data, 40)}`); hit.add(p); break; }
        }
      }
      for (const e of document.body.querySelectorAll("*")) {
        if (!vis(e) || e.closest("svg") || !isBox(e) || [...hit].some((h) => e.contains(h) || h.contains(e))) continue;
        const r = e.getBoundingClientRect(), [c, o] = clipper(e);
        if (r.right <= W0 + 1 || (c && (print ? false : /auto|scroll/.test(o)))) continue;
        if (e.parentElement && isBox(e.parentElement) && e.parentElement.getBoundingClientRect().right > W0 + 1) continue; // report the outer box only
        f.push(`box past the ${print ? "paper" : "window"} edge at ${Math.round(r.right)} px > ${W0}: ${sel(e)}`); hit.add(e);
      }
      if (!print && document.documentElement.scrollWidth > innerWidth + 1) f.push(`page scrolls sideways: ${document.documentElement.scrollWidth} px wide in a ${innerWidth} px window`);
      return f;
    },

    // Text that runs into other text or into a box that is not its own container.
    overlap() {
      const f = [], items = [];
      const fixed = (e) => { for (let n = e; n; n = n.parentElement) if (/fixed|sticky/.test(cs(n).position)) return true; return false; };
      for (const t of textNodes()) { const p = t.parentElement; if (p.closest("svg") || fixed(p)) continue; for (const r of lineRects(t)) items.push({ el: p, r, text: t.data }); }
      const boxes = [...document.body.querySelectorAll("*")].filter((e) => vis(e) && !e.closest("svg") && !fixed(e) && isBox(e)).map((el) => ({ el, r: el.getBoundingClientRect(), box: true }));
      const all = items.concat(boxes), grid = new Map(), B = 64;
      all.forEach((o, i) => { for (let y = Math.floor((o.r.top + scrollY) / B); y <= Math.floor((o.r.bottom + scrollY) / B); y++) (grid.get(y) || grid.set(y, []).get(y)).push(i); });
      const done = new Set();
      for (const a of items) {
        const c = a.el.closest("td,th") || (() => { for (let n = a.el; n && n !== document.body; n = n.parentElement) if (isBox(n)) return n; })();
        if (!c || done.has(c)) continue;
        const cr = c.getBoundingClientRect();
        if (a.r.right > cr.right + 1 || a.r.left < cr.left - 1) { done.add(c); f.push(`${snip(a.text, 30)} runs out of its ${c.matches("td,th") ? "cell" : "box"} ${sel(c)} by ${Math.round(Math.max(a.r.right - cr.right, cr.left - a.r.left))} px`); }
      }
      items.forEach((a, i) => {
        const cand = new Set(); for (let y = Math.floor((a.r.top + scrollY) / B); y <= Math.floor((a.r.bottom + scrollY) / B); y++) for (const j of grid.get(y) || []) if (j > i || all[j].box) cand.add(j);
        for (const j of cand) {
          const b = all[j]; if (b === a || b.el === a.el || b.el.contains(a.el) || a.el.contains(b.el)) continue;
          const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (w < 4 || h < 4) continue;
          const key = sel(a.el) + "|" + sel(b.el); if (done.has(key)) continue; done.add(key);
          f.push(`${snip(a.text, 30)} (${sel(a.el)}) runs into ${b.box ? "box" : "text"} ${sel(b.el)} ${b.box ? "" : snip(b.text, 30)} by ${Math.round(w)}x${Math.round(h)} px`);
        }
      });
      return f;
    },

    // WCAG contrast of each text line against what is painted under it. SVG text and text on images are not measured.
    contrast(min) {
      const f = [], lum = ([r, g, b]) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
      const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1); };
      let skipped = 0, n = 0; const seen = new Set();
      for (const t of textNodes()) {
        const p = t.parentElement; if (p.closest("svg") || seen.has(p)) continue; seen.add(p);
        const r0 = lineRects(t)[0]; if (!r0) continue;
        scrollTo(0, Math.max(0, r0.top + scrollY - 200));
        const r = lineRects(t)[0], x = r.left + Math.min(r.width / 2, 8), y = r.top + r.height / 2;
        if (x < 0 || x >= innerWidth) { skipped++; continue; }
        const stack = document.elementsFromPoint(x, y), at = stack.indexOf(p);
        if (at < 0) { skipped++; continue; }
        let bg = [255, 255, 255, 1], unknown = false;
        for (const e of stack.slice(at).reverse()) {
          const s = cs(e);
          if (s.backgroundImage !== "none" || e.matches("img,video,canvas")) { unknown = true; break; }
          const c = e instanceof SVGElement ? rgba(s.fill === "none" ? "transparent" : s.fill) : rgba(s.backgroundColor);
          if (c[3] > 0) bg = over(c, bg);
        }
        if (unknown) { skipped++; continue; }
        let op = 1; for (let e = p; e; e = e.parentElement) op *= +cs(e).opacity;
        const fg = rgba(cs(p).color); fg[3] *= op;
        const fgc = over(fg, bg), L1 = lum(fgc), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        n++;
        if (ratio < min) f.push(`${ratio.toFixed(2)}:1 at ${sel(p)} ${snip(t.data, 30)}`);
      }
      scrollTo(0, 0);
      return { f, n, skipped };
    },

    // Font weights asked for by visible text that no declared face of that family provides.
    weights() {
      const faces = [...document.fonts].filter((x) => x.status !== "error");
      const fam = (s) => s.split(",")[0].trim().replace(/^["']|["']$/g, "");
      const has = new Map();
      for (const x of faces) { const k = fam(x.family).toLowerCase(); const [a, b = a] = x.weight.split(/\s+/).map((v) => (v === "normal" ? 400 : v === "bold" ? 700 : +v)); (has.get(k) || has.set(k, []).get(k)).push([a, b]); }
      const ask = new Map();
      // Hidden text counts too: a closed card or dialog shows it later.
      const w0 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t; (t = w0.nextNode());) {
        const p = t.parentElement; if (!t.data.trim() || !p || p.closest("script,style,noscript,template")) continue;
        const s = cs(p), k = fam(s.fontFamily).toLowerCase(), w = +s.fontWeight;
        if (!has.has(k) || has.get(k).some(([a, b]) => w >= a && w <= b)) continue;
        const key = fam(s.fontFamily) + " " + w; const v = ask.get(key) || ask.set(key, { n: 0, hidden: 0, ex: sel(p), faces: has.get(k).map(([a, b]) => (a === b ? a : a + "-" + b)).join(", ") }).get(key); v.n++; if (!vis(p)) v.hidden++;
      }
      return [...ask].map(([k, v]) => `${k} asked by ${v.n} text runs, ${v.hidden} of them hidden until opened (e.g. ${v.ex}); the faces give ${v.faces}`);
    },

    links() {
      const f = [], ext = [];
      for (const a of document.querySelectorAll("a[href]")) {
        const h = a.getAttribute("href");
        if (h.startsWith("#")) { const id = decodeURIComponent(h.slice(1)); if (id && !document.getElementById(id) && !document.getElementsByName(id).length) f.push(`anchor ${h} has no target (${snip(a.textContent, 30)})`); }
        else if (!/^(mailto|tel|javascript|data):/i.test(h)) ext.push(new URL(h, location.href).href);
      }
      return { f, ext: [...new Set(ext)] };
    },

    pageBox() {
      // @page size and margin, in px; A4 portrait and no margin when the page sets none.
      const mm = (v) => (v.endsWith("mm") ? parseFloat(v) * 96 / 25.4 : v.endsWith("cm") ? parseFloat(v) * 96 / 2.54 : v.endsWith("in") ? parseFloat(v) * 96 : parseFloat(v) || 0);
      let w = 793.7, h = 1122.5, m = 0;
      for (const s of document.styleSheets) { let rules; try { rules = s.cssRules; } catch { continue; } for (const r of rules) if (r instanceof CSSPageRule) {
        const z = r.style.getPropertyValue("size").trim().split(/\s+/);
        if (z.includes("landscape")) [w, h] = [1122.5, 793.7];
        if (z[0] && /^[\d.]/.test(z[0])) { w = mm(z[0]); h = mm(z[1] || z[0]); }
        const mg = r.style.getPropertyValue("margin"); if (mg) m = mm(mg.split(/\s+/)[0]);
      } }
      return { w, h, m, contentW: w - 2 * m, contentH: h - 2 * m };
    },

  };
}


const t0 = Date.now();
const open = async (path, width) => {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  await p.goto(pathToFileURL(path).href, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(`window.dc = (${LIB.toString()})()`);
  return p;
};
// Switch to the dark theme as a reader does, with the page's own theme button. Returns why it failed, or null.
const toDark = async (p) => {
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await bg(), button = p.locator("button:visible").filter({ hasText: /dark|light|theme/i }).first();
  if (!(await button.count())) return "no visible button that switches between light and dark";
  await button.click();
  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))); // let theme transitions finish before reading colours
  const after = await bg();
  return after === before ? `the theme button leaves the page colour at ${before}` : null;
};
const openAll = (p) => p.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));

const results = [];
const report = (name, fails, note = "") => results.push(fails.length ? `FAIL ${name}: ${fails.length} found; ${fails.slice(0, 3).join("; ")}${fails.length > 3 ? "; ..." : ""}` : `ok ${name}${note}`);

const page = await open(file, 1280);
if (textOnly) {
  await openAll(page);
  (await page.evaluate(() => dc.blocks(true))).forEach((b, i) => console.log(`${i + 1}\t${b.text}`));
  await browser.close(); process.exit(0);
}

report("visuals", await page.evaluate(() => dc.visuals()));
report("alignment-1280", await page.evaluate(() => dc.alignment()));
report("lists", await page.evaluate(() => dc.lists()));
report("colour-key", await page.evaluate(() => dc.colourKey()));
report("key-meanings", await page.evaluate(() => dc.keyMeanings()));
report("font-weights", await page.evaluate(() => dc.weights()));
{
  const c = await page.evaluate(() => dc.contrast(4.5));
  report("contrast", c.f, ` (${c.n} text runs; ${c.skipped} on images, SVG or covered not measured)`);
  const p = await open(file, 1280), why = await toDark(p);
  if (why) results.push(`FAIL contrast-dark: ${why}`);
  else { const d = await p.evaluate(() => dc.contrast(4.5)); report("contrast-dark", d.f, ` (${d.n} text runs; ${d.skipped} not measured)`); }
  await p.close();
}
const lk = await page.evaluate(() => dc.links());
for (const u of lk.ext) {
  if (u.startsWith("file:")) { const f = decodeURIComponent(new URL(u).pathname); if (!existsSync(f)) lk.f.push(`link to missing file ${f}`); continue; }
  try { let r = await fetch(u, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(8000) }); if (r.status >= 400) r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(8000) }); if (r.status >= 400) lk.f.push(`${u} answers ${r.status}`); }
  catch (e) { lk.f.push(`${u} unreachable (${e.cause?.code || e.name})`); }
}
report("links", lk.f, ` (${lk.ext.length} outside links)`);

// Word checks read every block, with closed <details> opened.
await openAll(page);
const blocks = await page.evaluate(() => dc.blocks());
const grep = (re, skipCells = false) => blocks.filter((b) => !(skipCells && b.inCell)).flatMap((b) => { const m = b.text.match(re); return m ? [`${JSON.stringify(m[0])} in ${b.sel}`] : []; });
const MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

// Lines about the document or the progress of the work.
report("meta", grep(new RegExp(`\\bthis (document|page)\\b|\\b(is|are) (finished|done)(?=[.,;:]|$)|\\bwas made\\b|\\bwe built\\b|\\bversion \\d+(\\.\\d+)*|\\bv\\d+\\.\\d+|\\bconfirm\\w* [^.]{0,60}\\bby \\d{1,2} ${MON}\\b|\\b(?:review|decide|agree)\\w* [^.]{0,60}\\bby \\d{1,2} ${MON}\\b`, "i")));
// No comparison with an earlier plan.
report("no-comparison", grep(/\b(earlier|previous|last|old|first|original) (estimate|plan|version|draft|sizing|figures?)\b|\bpreviously\b|\bcompared (with|to) (the )?(last|old|earlier)\b|\bused to be\b|\bthan before\b|\bwas\b[^.]{0,60}\bnow\b/i));

// One range per unit for the whole, and no calendar dates beside a duration.
const UNIT = "(weeks?|months?|days?|iterations?|sprints?|people|developers?)";
const ranges = (bs) => { const u = {}; for (const b of bs) for (const m of b.text.matchAll(new RegExp(`\\b(\\d+(?:\\.\\d+)?) to (\\d+(?:\\.\\d+)?) ${UNIT}\\b`, "gi"))) (u[m[3].toLowerCase().replace(/s$/, "").replace(/^person$/, "people")] ||= new Set()).add(`${m[1]} to ${m[2]}`); return u; };
{
  const f = [], u = ranges(blocks.filter((b) => !b.inCell));
  for (const [k, s] of Object.entries(u)) if (s.size > 1) f.push(`${s.size} ranges in ${k}s: ${[...s].map((x) => x + " " + k + "s").join(", ")}`);
  const dates = new Set(blocks.flatMap((b) => [...b.text.matchAll(new RegExp(`\\b\\d{1,2} ${MON}\\.?(?: \\d{4})?\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b`, "gi"))].map((m) => m[0])));
  const dur = blocks.some((b) => new RegExp(`\\b\\d+(?: to \\d+)? ${UNIT}|\\b(iterations?|sprints?) \\d+`, "i").test(b.text));
  if (dates.size >= 3 && dur) f.push(`${dates.size} calendar dates beside durations, e.g. ${[...dates].slice(0, 3).join(", ")}`);
  report("one-figure", f);
}

// Words the glossary says to avoid. A word right after a number is a count ("3.5 people"), not a name, and is not flagged.
if (glossaryFile) {
  const f = [];
  for (const line of readFileSync(glossaryFile, "utf8").split("\n")) {
    const [use, avoid] = line.replace(/#.*/, "").split(":"); if (!avoid) continue;
    for (const w of avoid.split(",").map((s) => s.trim()).filter(Boolean)) {
      const re = new RegExp(`(?<!\\d\\s)\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      const hits = blocks.filter((b) => re.test(b.text));
      if (hits.length) f.push(`"${w}" (use "${use.trim()}") in ${hits.length} blocks, e.g. ${hits[0].sel} ${JSON.stringify(hits[0].text.slice(0, 50))}`);
    }
  }
  report("glossary", f);
} else results.push("skip glossary: no --glossary file");

// Facts both pages state must agree: the range per unit, and the numbers given beside each numbered name.
if (pairFile) {
  const facts = (p) => p.evaluate(() => {
    const out = {}, named = /^(?:[A-Z][a-z]+ )?(\d+)[.:]\s+(\S.{2,80})$/, val = /^(?:[A-Za-z][A-Za-z ]{0,24}\s)?(\d+(?: to \d+)?)$/;
    for (const e of document.body.querySelectorAll("*")) {
      if (e.children.length > 3 || !e.checkVisibility()) continue;
      const m = e.textContent.replace(/\s+/g, " ").trim().match(named); if (!m || [...e.children].some((c) => named.test(c.textContent.trim()))) continue;
      const vals = new Set(), row = e.closest("tr");
      if (row) { for (const c of row.cells) if (!c.contains(e)) { const v = c.textContent.trim().match(/^\d+(?: to \d+)?$/); if (v) vals.add(v[0]); } }
      else for (let n = e.nextElementSibling, i = 0; n && i < 4 && !named.test(n.textContent.trim()); n = n.nextElementSibling, i++) {
        const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
        for (let t; (t = w.nextNode());) { const v = t.data.replace(/\s+/g, " ").trim().match(val); if (v) vals.add(v[1]); }
      }
      if (vals.size) out[m[2].toLowerCase()] = [...vals].sort().join(" / ");
    }
    return out;
  });
  const other = await open(resolve(pairFile), 1280); await openAll(other);
  const ob = await other.evaluate(() => dc.blocks());
  const [fa, fb] = [await facts(page), await facts(other)];
  const f = [];
  for (const k of Object.keys(fa)) if (k in fb && fa[k] !== fb[k]) f.push(`${JSON.stringify(k)}: ${fa[k]} here, ${fb[k]} there`);
  const [ra, rb] = [ranges(blocks.filter((b) => !b.inCell)), ranges(ob.filter((b) => !b.inCell))];
  for (const k of Object.keys(ra)) if (k in rb && [...ra[k]].sort().join() !== [...rb[k]].sort().join()) f.push(`${k}s: ${[...ra[k]].join(", ")} here, ${[...rb[k]].join(", ")} there`);
  const shared = Object.keys(fa).filter((k) => k in fb).length;
  report("pair", f, ` (${shared} named items and ${Object.keys(ra).filter((k) => k in rb).length} units in both)`);
  if (!shared && !Object.keys(ra).some((k) => k in rb)) results[results.length - 1] = `FAIL pair: no fact found in both pages, so nothing was compared`;
  await other.close();
}

// Overflow and overlap at phone and laptop width.
for (const w of [390, 1280]) {
  const p = await open(file, w);
  report(`overflow-${w}`, await p.evaluate(() => dc.overflow(false)));
  report(`overlap-${w}`, await p.evaluate(() => dc.overlap()));
  await p.close();
}

// The PDF's pages, each with the link targets it holds. Chromium writes links as plain annotation objects.
const pdfPages = (buf) => {
  const s = buf.toString("latin1"), obj = new Map();
  for (const m of s.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) obj.set(m[1], m[2]);
  const pages = [], walk = (k) => {
    const o = obj.get(k) || "";
    if (/\/Type\s*\/Pages\b/.test(o)) for (const m of (o.match(/\/Kids\s*\[([^\]]*)\]/) || ["", ""])[1].matchAll(/(\d+) 0 R/g)) walk(m[1]);
    else pages.push([...((o.match(/\/Annots\s*\[([^\]]*)\]/) || ["", ""])[1].matchAll(/(\d+) 0 R/g))].map((m) => ((obj.get(m[1]) || "").match(/\/URI\s*\(([^)]*)\)/) || [])[1]).filter(Boolean));
  };
  const root = [...obj.values()].find((o) => /\/Type\s*\/Catalog\b/.test(o));
  if (root) walk((root.match(/\/Pages\s+(\d+) 0 R/) || [])[1]);
  return pages;
};

// Print: the paper margin, text cut at the paper edge or by a clipping box, boxes split across pages, and the page count.
{
  const f = [], p = await open(file, 1280);
  const box = await p.evaluate(() => dc.pageBox());
  if (box.m < 37.7) f.push(`the @page margin is ${(box.m * 25.4 / 96).toFixed(1)} mm; give it at least 10 mm so a printer does not cut the text`);
  await p.emulateMedia({ media: "print" });
  await p.setViewportSize({ width: Math.round(box.contentW), height: Math.round(box.contentH) });
  await p.evaluate((w) => (window.__pageWidth = w), Math.round(box.contentW));
  f.push(...(await p.evaluate(() => dc.overflow(true))));
  const pdfOpts = { preferCSSPageSize: true, printBackground: true, format: "A4" };
  if (shotsDir) { mkdirSync(shotsDir, { recursive: true }); await p.pdf({ ...pdfOpts, path: join(shotsDir, "page.pdf") }); }
  const marked = await p.evaluate((h) => dc.markBoxes(h), box.contentH * 0.9);
  const pages = pdfPages(await p.pdf(pdfOpts)), at = {};
  pages.forEach((links, i) => links.forEach((u) => { const m = u.match(/^https:\/\/split\.invalid\/([se])(\d+)$/); if (m) (at[m[2]] ||= {})[m[1]] = i; }));
  const split = marked.filter((_, i) => at[i] && at[i].s !== undefined && at[i].e !== undefined && at[i].s !== at[i].e);
  const lost = marked.filter((_, i) => !at[i] || at[i].s === undefined || at[i].e === undefined).length;
  if (split.length) f.push(`${split.length} boxes split across pages, e.g. ${split.slice(0, 3).join(", ")}`);
  if (!pages.length) f.push("the PDF could not be read, so pages and splits were not checked");
  if (maxPages !== null && pages.length > +maxPages) f.push(`the PDF has ${pages.length} pages; the brief allows ${maxPages}`);
  report("print", f, ` (${pages.length} pages; ${marked.length - lost} of ${marked.length} boxes traced)`);
  await p.close();
}

// Pictures to look at: both themes at both widths. The PDF was saved with the print check.
if (shotsDir) {
  const saved = ["page.pdf"];
  for (const theme of ["light", "dark"]) for (const w of [1280, 390]) {
    const p = await open(file, w);
    if (theme === "dark" && (await toDark(p))) { await p.close(); continue; }
    await p.screenshot({ path: join(shotsDir, `${theme}-${w}.png`), fullPage: true });
    saved.push(`${theme}-${w}.png`); await p.close();
  }
  results.push(`saved in ${shotsDir}: ${saved.join(", ")}`);
}

await browser.close();
results.forEach((r) => console.log(r));
console.log(`time ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
