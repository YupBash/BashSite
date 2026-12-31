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
    for (const f of ["index.html", "404.html", "about/index.html", "faq/index.html", "socials/index.html", "cases/index.html", "site.webmanifest", "assets/css/cases.css", "assets/css/404.css"]) {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      for (const m of t.matchAll(/(?:href|src|url)[=(:]\s*["']?(\/[\w./-]*)|"src": "(\/[^"]+)"/g)) {
        const u = (m[1] || m[2]).split("#")[0];
        const x = path.join(ROOT, u);
        assert.ok(fs.existsSync(x), `${f}: ${u}`);
      }
      assert.doesNotMatch(t, /character\.webp|mercure|chrome\.js|ascii-windows|Permanent Marker|Chakra Petch|Martian Mono|Anybody/, f);
    }
  });

  it("a search engine finds who this is, and his accounts", async () => {
    const p = await s.open("/"), ld = JSON.parse(await p.textContent('script[type="application/ld+json"]'));
    const one = (k) => ld["@graph"].find((o) => o["@type"] === k), web = one("WebSite"), who = one("ProfilePage").mainEntity;
    assert.equal(web.name, "BASH");
    assert.ok(web.alternateName.includes("yupbash"));
    assert.equal(web.url, "https://yupbash.vip/");
    assert.equal(who["@type"], "Person");
    assert.equal(who.name, "BASH");
    assert.ok(who.alternateName.includes("yupbash"));
    assert.ok(fs.existsSync(path.join(ROOT, new URL(who.image).pathname)));
    /* the accounts told to search engines are the ones the page links to */
    const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('#plain a[href^="https:"]')].map((a) => a.getAttribute("href")))]);
    assert.deepEqual([...who.sameAs].sort(), links.sort());
    const d = await p.getAttribute('meta[name="description"]', "content");
    for (const w of ["BASH", "yupbash", "TikTok", "Instagram"]) assert.ok(d.includes(w), w);
    assert.ok(d.length <= 160, d.length + " characters");
    for (const o of [{}, PHONE]) {
      const q = await s.open("/", o), at = q.locator("#title .at");
      assert.equal(await at.innerText(), "@yupbash on TikTok and Instagram");
      const r = await at.boundingBox(), v = q.viewportSize();
      assert.ok(r.x >= 0 && r.x + r.width <= v.width && r.y + r.height <= v.height);
    }
  });

  it("a page of plain text says that BASH and YupBash are the same person", async () => {
    const home = await s.open("/"), ld = async (p) => JSON.parse(await p.textContent('script[type="application/ld+json"]'))["@graph"];
    const who = (g) => g.find((o) => o["@type"] === "ProfilePage").mainEntity, accounts = who(await ld(home)).sameAs;
    assert.match(await home.textContent("h1"), /BASH.*YupBash/);
    for (const o of [{}, PHONE, { javaScriptEnabled: false }]) {
      const p = await s.open("/about/", o);
      assert.match(await p.title(), /YupBash.*BASH/);
      assert.match(await p.innerText("h1"), /BASH.*YupBash/);
      assert.equal(await p.getAttribute('link[rel="canonical"]', "href"), "https://yupbash.vip/about/");
      assert.equal(await p.locator('meta[name="robots"]').count(), 0);
      const me = await p.locator('main a[rel~="me"][href^="https:"]').evaluateAll((l) => l.map((a) => a.getAttribute("href")));
      assert.deepEqual(me.sort(), [...accounts].sort(), "the same accounts as the home page");
      assert.ok(await p.isVisible('main a[href="https://yupbash.github.io/geng-fi/"]'));
      if (o.javaScriptEnabled !== false) {
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(await p.problems(), []);
      }
    }
    const a = who(await ld(await s.open("/about/")));
    assert.equal(a["@id"], who(await ld(home))["@id"], "one person, not two");
    assert.deepEqual([...a.sameAs].sort(), [...accounts].sort());
    assert.match(fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8"), /yupbash\.vip\/about\//);
    await home.goto(s.url + "/#about");
    await home.click('#file a[href="/about/"]');
    await home.waitForURL(/\/about\/$/);
    await home.click(".back");
    await home.waitForURL(/#card$/);
  });

  it("the tab says BASH (@yupbash), with a blue star", async () => {
    const p = await s.open("/");
    assert.equal(await p.title(), "BASH (@yupbash)");
    const seen = await p.evaluate(async () => {
      const js = await (await fetch("/assets/favicon-anim.js")).text();
      const all = ["/assets/favicon-16.png", "/assets/favicon-32.png", "/assets/favicon-180.png", "/assets/icon-192.png", "/assets/icon-512.png", ...js.match(/data:image[^"]+/g)];
      return Promise.all(all.map(async (u) => {
        const i = new Image();
        i.src = u;
        await i.decode();
        const c = document.createElement("canvas"), x = c.getContext("2d");
        c.width = i.width;
        c.height = i.height;
        x.drawImage(i, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        let n = 0, purple = 0;
        for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 120) { n++; if (d[k] > d[k + 1] + 8) purple++; }
        return [n > 20, purple];
      }));
    });
    assert.equal(seen.length, 17);
    for (const q of seen) assert.deepEqual(q, [true, 0]);
  });

  it("text is easy to read", async () => {
    const lum = (c) => c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
    const css = fs.readFileSync(path.join(ROOT, "assets/css/base.css"), "utf8"), hex = (n) => css.match(new RegExp(`--${n}: #(\\w{6})`))[1].match(/../g).map((h) => parseInt(h, 16));
    for (const n of ["ink", "dim", "ice"]) assert.ok((lum(hex(n)) + .05) / (lum(hex("bg")) + .05) >= 4.5, n);
  });
});
