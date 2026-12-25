// Breaks a copy of the worked example in one way at a time; the build or the named check must FAIL.
import { describe, test } from 'node:test'; import assert from 'node:assert'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const skill = path.resolve(import.meta.dirname, '..');
const run = (cmd, ...args) => new Promise(done => { let out = ''; const p = spawn(cmd, args); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({ code, out })); });
const add = (html) => (page) => page.replace('\n</main>', `\n${html}\n</main>`);
const section = (title, body) => add(`<h2>${title}</h2><table class="matrix"><thead><tr><th>Item</th></tr></thead><tbody><tr><td>One row</td></tr></tbody></table>${body}`);
// json changes the content before the build; html changes the built page; files are written beside the page and passed as flags.
async function result({ json, html, files = {}, flags = [] } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-fault-'));
  try {
    const doc = JSON.parse(fs.readFileSync(path.join(skill, 'example-hiring-plan.json'))); json?.(doc);
    const src = path.join(dir, 'content.json'), out = path.join(dir, 'page.html'); fs.writeFileSync(src, JSON.stringify(doc));
    const built = await run('python3', '-I', path.join(skill, 'build.py'), src, out); if (built.code) return built;
    if (html) fs.writeFileSync(out, html(fs.readFileSync(out, 'utf8')));
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), typeof text === 'function' ? text(fs.readFileSync(out, 'utf8')) : text);
    return await run('node', path.join(skill, 'check.mjs'), out, ...flags.map(f => f.startsWith('@') ? path.join(dir, f.slice(1)) : f));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const faults = {
  'an unknown fact': [{ json: d => { d.title = 'Plan for {nobody}'; } }, /unknown fact \{nobody\}/],
  'a literal brace': [{ json: d => { d.lead = 'Set {'; } }, /a brace in 'Set \{' names no fact/],
  'a colour outside the palette': [{ json: d => { d.colours[Object.keys(d.colours)[0]] = 'pink'; } }, /unknown colour/],
  'a section opens with a paragraph': [{ html: add('<h2>Words first</h2><p>A short lead comes before the table.</p><table class="matrix"><tbody><tr><td>One row</td></tr></tbody></table>') }, /FAIL visuals: .*Words first/],
  'a paragraph over 60 words': [{ html: section('Long', `<p>${'word '.repeat(70)}</p>`) }, /FAIL visuals: .*70-word paragraph/],
  'a block off the section edge': [{ html: section('Edges', '<p style="margin-left:120px">Pushed in.</p>') }, /FAIL alignment-1280: .*edge/],
  'list items without a marker': [{ html: section('Lists', '<ul style="list-style:none;padding:0"><li>First item</li><li>Second item</li></ul>') }, /FAIL lists:/],
  'colours with no key': [{ html: section('Colours', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="box" style="background:#c33;padding:20px">A</div><div class="box" style="background:#36c;padding:20px">B</div></div>') }, /FAIL colour-key:/],
  'one swatch colour for two labels': [{ html: section('Swatches', '<p class="key"><span><i style="display:inline-block;width:10px;height:10px;background:#c33"></i>Open</span> <span><i style="display:inline-block;width:10px;height:10px;background:#c33"></i>Closed</span></p>') }, /FAIL key-meanings:/],
  'a range the paired page states otherwise': [{ html: section('Pair', '<p>It takes 2 to 3 weeks.</p>'), files: { 'other.html': p => p.replace('It takes 2 to 3 weeks', 'It takes 4 to 5 weeks') }, flags: ['--pair', '@other.html'] }, /FAIL pair: .*weeks/],
  'a thin font weight': [{ html: section('Weights', '<p style="font-weight:200">Thin words.</p>') }, /FAIL font-weights:/],
  'pale text': [{ html: section('Pale', '<p style="color:#ddd">Hard to read.</p>') }, /FAIL contrast:/],
  'dark text on the dark theme': [{ html: section('Dark', '<p style="color:#333">Fine on white only.</p>') }, /FAIL contrast-dark:/],
  'a link to nowhere': [{ html: section('Links', '<p><a href="#nowhere">Go there</a>.</p>') }, /FAIL links:/],
  'a line about the document': [{ html: section('Meta', '<p>This document is finished.</p>') }, /FAIL meta:/],
  'a comparison with an earlier plan': [{ html: section('Before', '<p>The previous estimate was lower.</p>') }, /FAIL no-comparison:/],
  'two ranges for one unit': [{ html: section('Ranges', '<p>It takes 2 to 3 weeks.</p><p>It takes 4 to 5 weeks.</p>') }, /FAIL one-figure:/],
  'a word the glossary avoids': [{ files: { 'glossary.txt': 'person: candidate' }, flags: ['--glossary', '@glossary.txt'], html: section('Glossary', '<p>Each candidate gets a call.</p>') }, /FAIL glossary:/],
  'a box wider than the phone': [{ html: section('Wide', '<div style="width:900px">Too wide.</div>') }, /FAIL overflow-390:/],
  'text drawn over text': [{ html: section('Overlap', '<p>Under here.</p><p style="margin-top:-1.4em">Over it.</p>') }, /FAIL overlap-1280:/],
  'more printed pages than asked': [{ flags: ['--pages', '1'] }, /FAIL print:/],
};
const fine = {
  'a section opens with a table that carries its point': { html: section('Table first', '<p>One short line after the table.</p>') },
  'a 200 ms theme transition': { html: p => p.replace('</head>', '<style>*{transition:color .2s,background-color .2s,border-color .2s}</style></head>') },
};
describe('one fault at a time', { concurrency: 3 }, () => {
  test('the worked example passes', async () => { const r = await result(); assert.equal(r.code, 0, r.out); });
  for (const [name, [change, message]] of Object.entries(faults)) test(`caught: ${name}`, async () => {
    const r = await result(change);
    assert.notEqual(r.code, 0, r.out); assert.match(r.out, message);
  });
  for (const [name, change] of Object.entries(fine)) test(`accepted: ${name}`, async () => { const r = await result(change); assert.equal(r.code, 0, r.out); });
});
