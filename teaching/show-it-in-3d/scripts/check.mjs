#!/usr/bin/env node
// check.mjs PAGE.html SHOTS_DIR: opens the page as a reader would, tries every control and saves pictures to look at.
// Needs Node 22 or later and a Chromium browser; set CHROME to its path when none is found.
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';

const [page, shots] = process.argv.slice(2); if (!page || !shots) { console.error('usage: check.mjs PAGE.html SHOTS_DIR'); process.exit(2); }
const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright'), found = () => {
  const list = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  if (fs.existsSync(cache)) for (const d of fs.readdirSync(cache).filter(x => /^chromium-\d+$/.test(x)).sort().reverse()) for (const a of fs.readdirSync(path.join(cache, d)))
    list.push(...['Google Chrome for Testing', 'Chromium'].map(n => path.join(cache, d, a, `${n}.app/Contents/MacOS/${n}`)));
  return list.find(f => fs.existsSync(f));
};
const chrome = process.env.CHROME || found(); if (!chrome) { console.error('NOT CHECKED: no Chromium browser found; set CHROME to its path'); process.exit(2); }
const url = pathToFileURL(path.resolve(page)).href, wait = ms => new Promise(r => setTimeout(r, ms));
let ran = 0; const failed = []; const ok = (what, pass, detail = '') => { ran++; if (!pass) failed.push(`${what}${detail ? ': ' + detail : ''}`); };
fs.mkdirSync(shots, { recursive: true });

async function open(flags, use) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'show-it-in-3d-')), child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--use-mock-keychain', '--password-store=basic', '--hide-scrollbars', ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const address = await new Promise((yes, no) => { let text = ''; const late = setTimeout(() => no(new Error('the browser did not start')), 20000); child.on('error', no); child.stderr.on('data', d => { text += d; const m = text.match(/ws:\/\/\S+/); if (m) { clearTimeout(late); yes(m[0]); } }); });
    const list = await (await fetch(`http://${new URL(address).host}/json`)).json(), ws = new WebSocket(list.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise((yes, no) => { ws.onopen = yes; ws.onerror = no; });
    let id = 0; const waiting = new Map(), errors = [], requests = [];
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [yes, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : yes(m.result); }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Network.requestWillBeSent' && /^(https?|wss?):/.test(m.params.request.url)) requests.push(m.params.request.url); };
    const send = (method, params = {}) => new Promise((yes, no) => { waiting.set(++id, [yes, no]); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
    const picture = async clip => (await send('Page.captureScreenshot', { format: 'png', ...(clip && { clip: { ...clip, scale: 1 } }) })).data;
    const click = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); };
    const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const d of ['Page', 'Runtime', 'Network']) await send(d + '.enable');
    await use({ send, run, picture, click, size, errors, requests });
  } finally { child.kill('SIGKILL'); await wait(200); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); }
}

// labels that touch each other, leave the picture or sit under the zoom buttons; table text that is cut
const crowded = id => {
  const stage = document.querySelector(`#${id} .stage`), box = stage.getBoundingClientRect(), out = [];
  const L = [...stage.querySelectorAll('.label')].filter(e => e.offsetWidth).map(e => ({ t: e.textContent, r: e.getBoundingClientRect() })), zoom = { t: 'the zoom buttons', r: stage.querySelector('.zoom').getBoundingClientRect() };
  const touch = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  L.forEach((a, i) => { if (a.r.left < box.left || a.r.right > box.right || a.r.top < box.top || a.r.bottom > box.bottom) out.push(`"${a.t}" is cut off`); [...L.slice(i + 1), zoom].forEach(b => touch(a.r, b.r) && out.push(`"${a.t}" touches "${b.t}"`)); });
  return out;
};
const cells = () => [...document.querySelectorAll('td,th')].filter(e => e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)).map(e => e.textContent.slice(0, 40));
const stageBox = id => { const b = document.querySelector(`#${id} .stage`).getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; };

// Reduced motion holds the camera and every part still, so a changed picture comes only from the control.
const at = (name, w, h) => open(['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'], async b => {
  const files = []; await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  {
    await b.size(w, h); await b.send('Page.navigate', { url }); await wait(900);
    ok(`${name}: the browser draws 3D`, await b.run(() => !document.documentElement.classList.contains('no3d')));
    const sections = await b.run(() => [...document.querySelectorAll('section')].map(s => ({ id: s.id, stage: !!s.querySelector('.stage'), views: [...s.querySelectorAll('.views button')].map(x => x.textContent) })));
    for (const s of sections) {
      const look = async tag => { const f = `${name}-${s.id}${tag}.png`; fs.writeFileSync(path.join(shots, f), Buffer.from(await b.picture(), 'base64')); files.push(f); };
      await b.run((id, stage) => { const s = document.getElementById(id), e = (stage && s.querySelector('.stage')) || s; const r = e.getBoundingClientRect(), top = s.getBoundingClientRect().top; scrollBy({ top: r.bottom - top <= innerHeight ? top : r.top - 12, behavior: 'instant' }); }, s.id, s.stage); await wait(450);
      const rest = async () => { if (name === 'desktop') return; for (let k = 2; k < 5 && await b.run((id, h) => { if (document.getElementById(id).getBoundingClientRect().bottom <= h + 1) return false; scrollBy({ top: h * .85, behavior: 'instant' }); return true; }, s.id, h); k++) { await wait(300); await look(`-more${k}`); } };
      if (!s.stage) { await look(''); await rest(); continue; }
      const still = await b.picture(await b.run(stageBox, s.id)); await wait(150);
      ok(`${name} ${s.id}: the picture holds still, so the control checks count`, still === await b.picture(await b.run(stageBox, s.id)));
      for (let v = 0; v < Math.max(1, s.views.length); v++) {
        const tag = s.views.length ? ` "${s.views[v]}"` : '';
        if (v) { const before = await b.picture(await b.run(stageBox, s.id)); await b.run((id, v) => document.querySelectorAll(`#${id} .views button`)[v].click(), s.id, v); await wait(250); ok(`${name} ${s.id}${tag}: the button changes the picture`, before !== await b.picture(await b.run(stageBox, s.id))); }
        const messy = await b.run(crowded, s.id); ok(`${name} ${s.id}${tag}: labels are clear`, !messy.length, messy.join('; ')); await look(s.views.length ? '-' + (v + 1) : '');
        if (name !== 'desktop') continue;
        const rows = await b.run(id => [...document.querySelectorAll(`#${id} tr[data-key], #${id} tr[data-from]`)].filter(r => r.offsetHeight).map(r => ({ key: r.dataset.key, step: !!r.dataset.from, text: r.cells[0].textContent })), s.id);
        for (const [k, r] of rows.entries()) {
          await b.run(id => Show.clear(id), s.id); await wait(60);
          const before = await b.picture(await b.run(stageBox, s.id)); const on = await b.run((id, k) => { const r = [...document.querySelectorAll(`#${id} tr[data-key], #${id} tr[data-from]`)].filter(r => r.offsetHeight)[k]; r.click(); return r.hasAttribute('data-on'); }, s.id, k); await wait(120);
          if (!r.step && await b.run((id, key) => Show.none(id, key), s.id, r.key)) { ok(`${s.id}${tag} row "${r.text}": is marked`, on); continue; }
          ok(`${s.id}${tag} row "${r.text}": points at its part`, on && before !== await b.picture(await b.run(stageBox, s.id)));
          if (r.step) continue;
          const spot = await b.run((id, key) => Show.spot(id, key), s.id, r.key); ok(`${s.id}${tag} part "${r.text}": can be seen`, spot); if (!spot) continue;
          await b.run(id => document.querySelectorAll(`#${id} tr[data-on]`).forEach(r => r.removeAttribute('data-on')), s.id); await b.click(...spot); ok(`${s.id}${tag} part "${r.text}": a click finds its row`, await b.run((id, key) => document.querySelector(`#${id} tr[data-on]`)?.dataset.key === key, s.id, r.key));
          ok(`${s.id}${tag} part "${r.text}": its tooltip says what the row says`, await b.run(id => { const c = document.querySelector(`#${id} tr[data-on]`)?.cells; return !!c && document.querySelector(`#${id} .tip`).textContent === c[0].textContent + ': ' + [...c].slice(1).map(x => x.textContent).join(' · '); }, s.id));
        }
      }
      await rest();
    }
    if (name === 'desktop') fs.writeFileSync(path.join(shots, 'text.txt'), await b.run(() => [...document.querySelectorAll('.hero p, h1, h2, .say, .sizes, td, th, .notes li')].map(e => e.textContent.trim()).filter(Boolean).map(t => /[.?!]$/.test(t) ? t : t + '.').join('\n\n')));
    const problems = await b.run(() => Show.problems); ok(`${name}: scenes and tables match`, !problems.length, problems.join('; '));
    const cut = await b.run(cells); ok(`${name}: no table text is cut`, !cut.length, cut.join('; '));
    ok(`${name}: no sideways scroll`, await b.run(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  if (name === 'desktop') for (const href of await b.run(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !/^(#|[a-z]+:)/i.test(h)))) ok(`link ${href} opens`, fs.existsSync(path.resolve(path.dirname(page), decodeURIComponent(href.split('#')[0]))));
  ok(`${name}: no script errors`, !b.errors.length, b.errors.join('; ')); ok(`${name}: nothing comes from the web`, !b.requests.length, b.requests[0]);
  for (let i = 0, n = 1; i < files.length; i += 6, n++) {
    const tile = w > 1000 ? 720 : 360, across = w > 1000 ? 2 : 3, group = files.slice(i, i + 6), high = Math.ceil(group.length / across) * (tile * h / w + 34);
    const f = path.join(shots, `.sheet-${name}.html`); fs.writeFileSync(f, `<body style="margin:0;display:grid;grid-template-columns:repeat(${across},${tile}px);font:14px sans-serif">` + group.map(x => `<div style="padding:4px;box-sizing:border-box"><b>${x}</b><img src="${x}" style="width:100%;display:block;outline:1px solid #999"></div>`).join(''));
    await b.size(tile * across, Math.ceil(high)); await b.send('Page.navigate', { url: pathToFileURL(path.resolve(f)).href }); await wait(700); fs.writeFileSync(path.join(shots, `sheet-${name}-${n}.png`), Buffer.from(await b.picture(), 'base64')); fs.rmSync(f);
  }
});
const plain = () => open(['--disable-gpu', '--disable-3d-apis'], async b => {
  await b.size(1440, 900); await b.send('Page.navigate', { url }); await wait(700);
  ok('without 3D: the page says so', await b.run(() => document.documentElement.classList.contains('no3d')));
  const lost = await b.run(() => [...document.querySelectorAll('tbody tr')].filter(r => r.offsetHeight < 10).map(r => r.textContent.slice(0, 40))); ok('without 3D: every table row can be read', !lost.length, lost.join('; '));
});
// Without reduced motion, as most readers have it: the scenes' own motion and the step player run.
const moving = () => open(['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'], async b => {
  await b.size(1440, 900); await b.send('Page.navigate', { url }); await wait(900);
  for (const id of await b.run(() => [...document.querySelectorAll('section')].filter(s => s.querySelector('.stage')).map(s => s.id))) {
    await b.run(id => { document.getElementById(id).scrollIntoView({ behavior: 'instant' }); document.querySelector(`#${id} .play`)?.click(); }, id); await wait(700);
    ok(`with motion: ${id} draws`, await b.run(id => [...document.querySelectorAll(`#${id} .label`)].some(e => e.style.transform) || !document.querySelector(`#${id} .label`), id));
  }
  ok('with motion: no script errors', !b.errors.length, [...new Set(b.errors)].join('; '));
});
const runs = await Promise.allSettled([at('desktop', 1440, 900), at('tablet', 820, 1100), at('phone', 390, 844), moving(), plain()]);
const crashed = runs.filter(r => r.status === 'rejected');

failed.forEach(f => console.log('FAIL', f)); crashed.forEach(r => console.log('NOT CHECKED: a run stopped early:', r.reason.message)); console.log(`${ran - failed.length} of ${ran} passed. Now look at every sheet in ${shots}`); process.exit(crashed.length ? 2 : failed.length ? 1 : 0);
