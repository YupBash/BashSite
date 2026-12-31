/* The rest of the site: 404, old addresses, simulator, weight, contrast, fallbacks. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { site, hash, PHONE, ROOT } = require("./helper.cjs");
const s = site();

describe("site", { concurrency: 5 }, () => {
  it("404 names the missing page and leads home", async () => {
    const p = await s.open("/no/<b>such</b>-page");
    assert.match(await p.textContent("main"), /this page doesn't exist/);
    assert.equal(await p.locator("main b b").count(), 0);
    await p.click(".back");
    await p.waitForSelector("#start");
    assert.deepEqual(await p.problems(), []);
  });

  it("the old pages redirect", async () => {
    const a = await s.open("/faq/");
    await a.waitForURL(/#about$/);
    const b = await s.open("/socials/");
    await b.waitForURL(/#card$/);
    assert.equal(hash(b), "#card");
  });

  it("without WebGL or without script, the text is there", async () => {
    const off = () => { HTMLCanvasElement.prototype.getContext = () => null; };
    for (const o of [{ init: off }, { javaScriptEnabled: false }]) {
      const c = await s.browser.newContext({ javaScriptEnabled: o.javaScriptEnabled });
      if (o.init) await c.addInitScript(o.init);
      const p = await c.newPage();
      await p.goto(s.url + "/#email");
      assert.ok(await p.isVisible("text=Ryzen 7 5800X"));
      assert.ok(await p.isVisible('a[href="mailto:yupbash@gmail.com"]'));
      assert.ok(!await p.isVisible("#start"));
    }
  });

  it("blocked storage breaks nothing", async () => {
    const p = await s.open("/#drop-in", { init: () => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("no", "SecurityError"); } }) });
    await p.click("#tvb");
    assert.ok(await p.isVisible("#score"));
    assert.deepEqual(await p.problems(), []);
  });

  it("the first load is light", async () => {
    const p = await s.open("/");
    await p.waitForLoadState("networkidle");
    const kb = await p.evaluate(() => performance.getEntriesByType("resource").reduce((t, r) => t + (r.encodedBodySize || 0), 0) / 1024);
    assert.ok(kb < 250, Math.round(kb) + " KB");
  });

  it("every local file a page asks for exists, and nothing old is left", async () => {
    for (const f of ["index.html", "404.html", "faq/index.html", "socials/index.html", "cases/index.html", "site.webmanifest", "assets/css/cases.css", "assets/css/404.css"]) {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      for (const m of t.matchAll(/(?:href|src|url)[=(:]\s*["']?(\/[\w./-]*)|"src": "(\/[^"]+)"/g)) {
        const u = (m[1] || m[2]).split("#")[0];
        const x = path.join(ROOT, u);
        assert.ok(fs.existsSync(x), `${f}: ${u}`);
      }
      assert.doesNotMatch(t, /character\.webp|mercure|chrome\.js|ascii-windows|Permanent Marker|Chakra Petch|Martian Mono|Anybody/, f);
    }
  });

  it("text is easy to read", async () => {
    const lum = (c) => c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
    const css = fs.readFileSync(path.join(ROOT, "assets/css/base.css"), "utf8"), hex = (n) => css.match(new RegExp(`--${n}: #(\\w{6})`))[1].match(/../g).map((h) => parseInt(h, 16));
    for (const n of ["ink", "dim", "ice"]) assert.ok((lum(hex(n)) + .05) / (lum(hex("bg")) + .05) >= 4.5, n);
  });

  it("simulator: cases, every tab, and the way back", async () => {
    for (const o of [{}, PHONE]) {
      const p = await s.open("/cases/", o);
      await p.waitForSelector("#caseGrid .case-card");
      for (const t of ["Battle", "Tradeup", "Mines", "Inventory", "Cases"]) {
        await p.click("#tab" + t);
        assert.ok(await p.isVisible("#view-" + t.toLowerCase()), t);
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + " sticks out");
      }
      assert.deepEqual((await p.problems()).filter((e) => !/steamstatic|wsrv/.test(e)), []);
      await p.click(".home-link");
      await p.waitForSelector("#files button", { state: "attached" });
      assert.equal(hash(p), "#slot2");
    }
  });

  it("simulator: open a case, keep the skin", async () => {
    const p = await s.open("/cases/");
    await p.click("#caseGrid .case-card");
    await p.click("#openBtn");
    await p.waitForSelector("#resultCard:not(.hidden)", { timeout: 20000 });
    const close = p.locator('[data-act="close"]');
    if (await close.count()) await close.first().click().catch(() => {});
    await p.click("#tabInventory");
    assert.equal(await p.locator("#invGrid .inv-item").count(), 1);
  });
});
