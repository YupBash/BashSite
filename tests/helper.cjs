/* A small static server (404.html for unknown pages, like GitHub Pages) and a real Chrome.
   Run:  NODE_PATH="$(npm root -g)" node --test "tests/*.test.cjs"      (needs playwright-core and Chrome) */
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { before, after } = require("node:test");
const { chromium } = require("playwright-core");

const ROOT = path.resolve(__dirname, "..");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".xml": "text/xml", ".txt": "text/plain",
};
function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    const found = fs.existsSync(file);
    if (!found) file = path.join(ROOT, "404.html");
    res.writeHead(found ? 200 : 404, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

/* site(): one server and one Chrome for a test file; open() gives a fresh visitor */
function site() {
  const s = {};
  before(async () => {
    s.server = await serve();
    s.url = s.server.url;
    s.browser = await chromium.launch({ channel: "chrome", args: process.platform === "darwin" ? ["--use-angle=metal"] : [] });
  });
  after(async () => {
    await s.browser.close();
    s.server.close();
  });
  s.open = async (where = "/", o = {}) => {
    const { boot, init, storage, ...ctx } = o;
    const c = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, ...ctx });
    await c.addInitScript(() => {
      window.__bad = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__bad.push("CSP " + e.violatedDirective + " " + e.blockedURI));
    });
    if (!boot) await c.addInitScript(() => { try { sessionStorage.setItem("bash_boot", 1); } catch (e) {} });
    if (storage) await c.addInitScript((v) => { for (const k in v) if (localStorage.getItem(k) === null) localStorage.setItem(k, v[k]); }, storage);
    if (init) await c.addInitScript(init);
    const p = await c.newPage();
    p.errors = [];
    p.on("pageerror", (e) => p.errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && p.errors.push(m.text() + " " + (m.location().url || "")));
    await p.goto(s.url + where);
    await p.waitForTimeout(400);
    /* every problem the page met, except the 404 status itself */
    p.problems = async () => p.errors.filter((e) => !/status of 404/.test(e)).concat(await p.evaluate(() => window.__bad));
    return p;
  };
  return s;
}
const hash = (p) => new URL(p.url()).hash;
module.exports = { site, hash, PHONE, ROOT };
