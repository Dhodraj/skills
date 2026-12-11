// plan.js refusal of a remote page, and capture.js first() and settled() in headless Chromium.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawnSync } = require("child_process");

const plan = path.join(__dirname, "../scripts/plan.js");
const captureSource = fs.readFileSync(path.join(__dirname, "../scripts/capture.js"), "utf8");

test("plan.js refuses a remote page and writes no plan and no frames folder", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "capture-plan-"));
  const pairs = path.join(dir, "pairs.json");
  fs.writeFileSync(pairs, JSON.stringify({ origin: "http://localhost:3/", widths: [1280],
    pairs: [{ state: "s", address: "https://example.com/", elements: [{ name: "t", selector: "h1" }] }] }));
  const frames = path.join(dir, "frames");
  const r = spawnSync("node", [plan, pairs, frames], { encoding: "utf8" });
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stderr, /must resolve to localhost.*example\.com/);
  assert.strictEqual(r.stdout, "");
  assert.strictEqual(fs.existsSync(frames), false);
  fs.rmSync(dir, { recursive: true, force: true });
});

const pages = {
  "/": "<h1>Title</h1><p>body</p>",
  "/late": "<h1>Title</h1><script>setTimeout(() => { const d = document.createElement('div'); d.id = 'late'; d.textContent = 'loaded later'; document.body.appendChild(d); }, 800)</script>",
};

test("capture.js in headless Chromium", async (t) => {
  const { chromium } = await import("playwright");
  const server = http.createServer((req, res) => {
    const body = pages[req.url];
    res.writeHead(body ? 200 : 404, { "content-type": "text/html" });
    res.end(body || "");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());

  const open = async (url) => {
    const page = await browser.newPage();
    await page.goto(base + url);
    assert.strictEqual(await page.evaluate(`(${captureSource})()`), "ready");
    return page;
  };
  const spec = (extra) => ({ state: "s", side: "product", elements: [{ name: "title", selector: "h1" }, { name: "late", selector: "#late" }], ...extra });

  await t.test("first() measures the named element on a page that has it", async () => {
    const page = await open("/");
    const r = await page.evaluate((s) => window.mtpCapture.first(s), spec({ firstFrameMs: 100 }));
    assert.strictEqual(r.frame, "first");
    assert.strictEqual(r.elements[0].kind, "drawn");
    assert.strictEqual(r.elements[0].text, "Title");
    assert.ok(r.elements[0].box.w > 0);
  });

  await t.test("first() reports an element the page lacks as absent", async () => {
    const page = await open("/");
    const r = await page.evaluate((s) => window.mtpCapture.first(s), spec({ firstFrameMs: 100 }));
    assert.deepStrictEqual(r.elements[1], { kind: "absent", name: "late" });
  });

  await t.test("settled() waits for content added after load and shows the final state", async () => {
    const page = await open("/late");
    const r = await page.evaluate((s) => window.mtpCapture.settled(s), spec({ settled: "#late" }));
    assert.strictEqual(r.frame, "settled");
    assert.strictEqual(r.elements[1].kind, "drawn");
    assert.strictEqual(r.elements[1].text, "loaded later");
    assert.match(r.text, /loaded later/);
  });

  await t.test("first() on the same page shows the early state, so the wait is what settled() adds", async () => {
    const page = await open("/late");
    const r = await page.evaluate((s) => window.mtpCapture.first(s), spec({ firstFrameMs: 100 }));
    assert.strictEqual(r.elements[1].kind, "absent");
  });

  await t.test("settled() returns an error for a step that matches nothing", async () => {
    const page = await open("/");
    const r = await page.evaluate((s) => window.mtpCapture.settled(s), spec({ steps: [{ click: "#nope" }] }));
    assert.match(r.error, /nothing matches "#nope"/);
  });
});
