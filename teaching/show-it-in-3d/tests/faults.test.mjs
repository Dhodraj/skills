// Breaks a copy of the worked example in one way at a time; the build or the check must name that fault.
import { describe, test } from 'node:test'; import assert from 'node:assert'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const skill = path.resolve(import.meta.dirname, '..');
const run = (cmd, ...args) => new Promise(done => { let out = ''; const p = spawn(cmd, args); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({ code, out })); });
async function result(change) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'show-fault-'));
  try {
    const src = path.join(dir, 'src'), out = path.join(dir, 'index.html'); fs.cpSync(path.join(skill, 'assets/example'), src, { recursive: true });
    const page = JSON.parse(fs.readFileSync(path.join(src, 'page.json'))), scenes = { text: fs.readFileSync(path.join(src, 'scenes.js'), 'utf8'), swap(a, b) { assert(this.text.includes(a), `the example no longer has: ${a}`); this.text = this.text.replace(a, b); } };
    fs.writeFileSync(path.join(dir, 'net.svg'), '<svg viewBox="0 0 9 9"><image href="http://127.0.0.1:9/x.png" width="9" height="9"/></svg>'); change?.(page, scenes); fs.writeFileSync(path.join(src, 'page.json'), JSON.stringify(page)); fs.writeFileSync(path.join(src, 'scenes.js'), scenes.text);
    const built = await run('python3', '-I', path.join(skill, 'scripts/build.py'), src, out); if (built.code) return built;
    return await run('node', path.join(skill, 'scripts/check.mjs'), out, path.join(dir, 'shots'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const faults = {
  'labels run into each other': [(p, s) => { s.swap('market: [0,', 'market: [-3.9,'); p.sections[0].views[0].table.rows[1].value = 30; }, /"Hill" touches "Market"/],
  'a row has no part': [(p, s) => s.swap("s.part('depot', ", 's.add('), /row "Depot" needs part "depot"/],
  'a part has no row': [p => p.sections[1].table.rows.splice(1, 1), /part "harbour" has no table row/],
  'a part is hidden behind another': [(p, s) => s.swap("  s.part('hill',", "  s.add(at(shape.box(7, 6, .4, 'grey'), 0, 3, -.8));\n  s.part('hill',"), /part "Hill": can be seen/],
  'a button changes nothing': [(p, s) => s.swap('i < r.value', 'i < 9'), /"12:00": the button changes the picture/],
  'the picture drifts': [(p, s) => s.swap('  s.floor(12, 8);', "  const loose = s.add(at(shape.ball(.5, 'red'), 0, 1, 0)); setInterval(() => { loose.position.x += .02; }, 30);\n  s.floor(12, 8);"), /van: the picture holds still/],
  'something loads from the web': [p => { p.sections[2].svg = '../net.svg'; }, /nothing comes from the web/],
  'size and colour are not explained': [p => delete p.sections[0].sizes, /stations: needs "sizes"/],
  'a table cell is an essay': [p => { p.sections[0].views[0].table.rows[0].cells[2] = 'long '.repeat(30); }, /cell over 120 characters/],
  'motion that throws': [(p, s) => s.swap('  s.floor(12, 8);', '  s.floor(12, 8); s.onFrame(() => missing());'), /with motion: no script errors.*missing/],
  'scenes.js does not parse': [(p, s) => s.swap('s.floor(12, 8);', 's.floor(12, 8;'), /no script errors.*SyntaxError/],
  'an id that no selector accepts': [p => { p.sections[2].id = '1-limits'; }, /1-limits: an id starts/],
  'a view without any table': [p => delete p.sections[0].views[1].table, /view "12:00" has no table/],
  'buttons without a picture': [p => { p.sections[2].views = [{ id: 'a', label: 'A' }]; }, /"views" needs a "picture"/],
  'a value with a unit': [p => { p.sections[0].views[0].table.rows[0].value = '30%'; }, /must be a number/],
};
// Changes that are fine and must pass.
const fine = {
  'an amount of zero and a renamed row': p => { const r = p.sections[0].views[1].table.rows[2]; r.cells[0] = 'Harbour, full'; p.sections[0].views[0].table.rows[2].value = 0; },
  'two steps that end at the same part': p => { p.sections[1].table.rows[4].from = 'depot'; p.sections[1].table.rows[4].to = 'harbour'; },
};
describe('one fault at a time', { concurrency: 3 }, () => {
test('the worked example passes', async () => { const r = await result(); assert.equal(r.code, 0, r.out); });
for (const [name, [change, message]] of Object.entries(faults)) test(`caught: ${name}`, async () => {
  const r = await result(change);
  assert.notEqual(r.code, 0, r.out); assert.match(r.out, message);
});
for (const [name, change] of Object.entries(fine)) test(`accepted: ${name}`, async () => { const r = await result(change); assert.equal(r.code, 0, r.out); });
});
