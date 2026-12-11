// Runs scripts/measure.js in headless Chromium, the way the skill does, and
// checks the JSON it returns for each fixture and for small inline pages.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const script = process.env.MEASURE_JS || join(here, "..", "scripts", "measure.js");
const source = readFileSync(script, "utf8");
const fixture = (name) => pathToFileURL(join(here, "fixtures", `${name}.html`)).href;

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

async function run(page) {
  return page.evaluate(`(${source}\n)()`);
}
async function measureUrl(name, width) {
  const page = await browser.newPage({ viewport: { width, height: width < 500 ? 812 : 900 } });
  await page.goto(fixture(name));
  const result = await run(page);
  await page.close();
  return result;
}
async function measureHtml(html, width = 1440) {
  const page = await browser.newPage({ viewport: { width, height: width < 500 ? 812 : 900 } });
  await page.setContent(`<!doctype html><html lang="en"><body style="margin:0">${html}</body></html>`);
  const result = await run(page);
  await page.close();
  return result;
}

test("geometry fixture: each of the five faults is reported", async () => {
  const r = await measureUrl("geometry-faults", 1440);
  assert.equal(r.counts.clipped, 1);
  assert.equal(r.clipped[0].selector, "div.avatar");
  assert.equal(r.clipped[0].clippedBy, "section#clip.card");
  assert.deepEqual(r.clipped[0].sides, ["left"]);
  assert.equal(r.counts.tightInsets, 1);
  assert.equal(r.tightInsets[0].surface, "section#inset.card");
  assert.equal(r.tightInsets[0].gap, 3);
  assert.equal(r.counts.unevenPadding, 1);
  assert.equal(r.unevenPadding[0].selector, "section#padding.card");
  assert.deepEqual(r.unevenPadding[0].reasons, ["top against bottom", "vertical against sides"]);
  assert.equal(r.counts.nearTangents, 2);
  assert.deepEqual(r.nearTangents.map((t) => t.kind).sort(), ["gap across", "left edges miss"]);
  assert.equal(r.counts.wrappedUnits, 2);
  assert.deepEqual(r.wrappedUnits.map((w) => w.text).sort(), ["128 km", "64 km"]);
});

test("geometry fixture: the sound panel and the wrapping prose are not reported", async () => {
  const r = await measureUrl("geometry-faults", 1440);
  const named = JSON.stringify([r.clipped, r.tightInsets, r.unevenPadding, r.nearTangents, r.wrappedUnits]);
  assert.ok(!named.includes("sound"), "section#sound reported");
  assert.ok(!r.wrappedUnits.some((w) => w.selector.includes("prose")), "prose reported as a wrapped unit");
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(fixture("geometry-faults"));
  assert.equal(await page.locator("p.prose, .prose").count() > 0, true, "the wrapping prose is gone");
  assert.equal(await page.locator("#sound").count(), 1, "the sound panel is gone");
  await page.close();
});

test("dashboard before at 375: planted faults are reported and the page scrolls sideways", async () => {
  const r = await measureUrl("dashboard-before", 375);
  assert.equal(r.overflow.scrollsSideways, true);
  assert.equal(r.overflow.documentWidth, 780);
  assert.equal(r.thumbExpected, true);
  assert.equal(r.targetFloor, 44);
  assert.equal(r.counts.contrastFailures, 37);
  assert.equal(r.counts.smallTargets, 10);
  assert.equal(r.counts.unnamedControls, 3);
  assert.equal(r.counts.placeholderOnlyFields, 1);
  assert.equal(r.counts.headingSkips, 1);
  assert.equal(r.counts.unsizedMedia, 1);
  assert.equal(r.counts.imagesWithoutAlt, 1);
  assert.equal(r.counts.textBelow12px, 13);
});

test("dashboard after at 375: faults are gone, the page fits, controls keep their names", async () => {
  const r = await measureUrl("dashboard-after", 375);
  assert.equal(r.overflow.scrollsSideways, false);
  for (const key of ["contrastFailures", "unnamedControls", "placeholderOnlyFields", "headingSkips",
    "unsizedMedia", "imagesWithoutAlt", "textBelow12px", "clipped", "wrappedUnits"]) {
    assert.equal(r.counts[key], 0, key);
  }
});

test("dashboard after at 1440: no fault is reported", async () => {
  const r = await measureUrl("dashboard-after", 1440);
  assert.equal(r.targetFloor, 24);
  for (const key of ["contrastFailures", "smallTargets", "unnamedControls", "placeholderOnlyFields",
    "headingSkips", "unsizedMedia", "imagesWithoutAlt", "textBelow12px", "clipped", "tightInsets",
    "unevenPadding", "wrappedUnits"]) {
    assert.equal(r.counts[key], 0, key);
  }
});

test("dashboard after keeps a named row control for every station", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(fixture("dashboard-after"));
  for (const id of ["000418-GLA", "000419-EDI", "000420-ABD", "000421-INV", "000422-GLA"]) {
    assert.equal(await page.locator(`[aria-label^="Actions for station STN-2026-10-27-${id}"]`).count(), 1, id);
  }
  await page.close();
});

test("dashboard before at 1440: sideways scroll is off and the floor is 24", async () => {
  const r = await measureUrl("dashboard-before", 1440);
  assert.equal(r.overflow.scrollsSideways, false);
  assert.equal(r.targetFloor, 24);
  assert.equal(r.counts.smallTargets, 7);
});

test("landing: nothing is reported at 375", async () => {
  const r = await measureUrl("landing", 375);
  for (const key of ["contrastFailures", "smallTargets", "unnamedControls", "clipped", "tightInsets",
    "unevenPadding", "nearTangents", "wrappedUnits"]) {
    assert.equal(r.counts[key], 0, key);
  }
});

test("a translucent ink is measured after it composites over its background", async () => {
  const r = await measureHtml(`<p style="color: rgba(0,0,0,0.3); background: #fff; font-size: 16px">Faint words here</p>`);
  assert.equal(r.counts.contrastFailures, 1);
  assert.equal(r.contrastFailures[0].text, "Faint words here");
  const solid = await measureHtml(`<p style="color: #000; background: #fff; font-size: 16px">Solid words here</p>`);
  assert.equal(solid.counts.contrastFailures, 0);
});

test("a value attribute names a submit button but not a text field", async () => {
  const r = await measureHtml(`<input type="submit" value="Go" style="width:100px;height:40px"><input type="text" value="Typed" style="width:100px;height:40px">`);
  assert.equal(r.counts.unnamedControls, 1);
  assert.match(r.unnamedControls[0].selector, /input/);
});

test("the target floor is 44 where a thumb is expected and 24 elsewhere", async () => {
  const html = `<button style="width:30px;height:30px">A</button>`;
  const narrow = await measureHtml(html, 375);
  assert.equal(narrow.targetFloor, 44);
  assert.equal(narrow.counts.smallTargets, 1);
  const wide = await measureHtml(html, 1440);
  assert.equal(wide.targetFloor, 24);
  assert.equal(wide.counts.smallTargets, 0);
});

test("a visually hidden control is not a small target", async () => {
  const r = await measureHtml(`<button style="position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden">Skip</button>`, 375);
  assert.equal(r.counts.smallTargets, 0);
});

const wide = `<span style="display:inline-block;width:300px;height:20px;background:#ccc">Wide mark</span>`;
test("a mark sliced by an overflow-hidden container is clipped", async () => {
  const r = await measureHtml(`<div style="width:100px;height:30px;overflow:hidden">${wide}</div>`);
  assert.equal(r.counts.clipped, 1);
});

test("data-crop exempts a container from the clipping check", async () => {
  const r = await measureHtml(`<div data-crop style="width:100px;height:30px;overflow:hidden">${wide}</div>`);
  assert.equal(r.counts.clipped, 0);
});

test("a container that hides its content from the screen is not a clip", async () => {
  const r = await measureHtml(`<div style="position:absolute;width:1px;height:1px;overflow:hidden">${wide}</div>`);
  assert.equal(r.counts.clipped, 0);
});
