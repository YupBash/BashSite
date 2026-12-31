/* Renders the site's still pictures from its own 3D scene (run by hand):

     NODE_PATH="$(npm root -g)" node tools/render-assets.cjs            (needs playwright-core and Chrome)

   assets/og-image.jpg   1200x630, shown when the link is shared
   assets/valley.webp    the empty valley at night, behind the simulator
   assets/lost*.webp     a board stuck in the snow, behind the 404 page (wide and phone)
   assets/*.png          back arrow (two sizes), BASH logo and coin, for the pages without WebGL */
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { chromium } = require("playwright-core");
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(ROOT, "assets");
const save = (name, data) => {
  fs.writeFileSync(path.join(OUT, name), Buffer.isBuffer(data) ? data : Buffer.from(data.split(",")[1], "base64"));
  console.log(name, Math.round(fs.statSync(path.join(OUT, name)).size / 1024) + " KB");
};

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html"));
    fs.existsSync(f) ? r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }).end(fs.readFileSync(f)) : r.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ channel: "chrome" });
  const open = async (where, width, height) => {
    const p = await browser.newPage({ viewport: { width, height } });
    await p.addInitScript(() => sessionStorage.setItem("bash_boot", 1));
    await p.goto(url + where);
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  const picture = (p) => p.evaluate(() => document.querySelector("#gl").toDataURL("image/webp", 1));

  await Promise.all([
    (async () => {
      const p = await open("", 1200, 630);
      await p.addStyleTag({ content: "#title #start,#keys{display:none!important}#title{bottom:42px!important}#title p{font-size:30px}" });
      await p.evaluate(() => BASH.hour(22));
      await p.waitForTimeout(3000);
      save("og-image.jpg", await p.screenshot({ type: "jpeg", quality: 90 }));
    })(),
    (async () => {
      const p = await open("", 1440, 810);
      await p.evaluate(() => { BASH.hour(22); BASH.letters.length = 0; });
      await p.waitForTimeout(3000);
      save("valley.webp", await picture(p));
    })(),
    ...[["lost.webp", 1440, 810, 1.9, -.55], ["lost-phone.webp", 420, 900, .2, -1.75]].map(async ([name, w, h, X, CY]) => {
      const p = await open("#drop-in", w, h);
      await p.evaluate(([X, CY]) => {
        BASH.hour(22);
        BASH.arrow.n = 0;
        const R = BASH.run();
        R.obs = R.obs.filter((o) => Math.abs(o.x) > 9);
        R.next = 1e9;
        R.dead = 1;
        R.v = 0;
        R.spray.length = 0;
        setInterval(() => { R.air = 0; R.x = X; R.h = .62; R.flip = -2.05; R.spin = .5; R.yaw = .35; R.roll = 0; R.cx = 0; R.cy = CY; R.cz = -1.4; }, 5);
        R.obs.push({ k: "rock", x: X - .15, s: R.d - .1, y: -1.55, z: 2.5, r: .4, b: 0 }, { k: "gate0", x: 5, s: R.d + 9, y: -.3, z: 1, r: 0, b: 0 }, { k: "tree", x: -6, s: R.d + 7, y: 0, z: 1.3, r: 0, b: 0 });
      }, [X, CY]);
      await p.addStyleTag({ content: "#hud,#over,#back,#keys,#top{display:none!important}" });
      await p.waitForTimeout(1500);
      save(name, await picture(p));
    }),
    (async () => {
      const p = await open("", 400, 400);
      /* a small software renderer: same light and 15-bit colours as the page */
      await p.evaluate(() => {
        window.sprite = (d, N, zoom, a, b) => {
          const c = document.createElement("canvas"), x = c.getContext("2d"), z = new Float32Array(N * N).fill(-1e9), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
          c.width = c.height = N;
          const im = x.createImageData(N, N);
          const turn = (v) => { const X = v[0] * Math.cos(a) + v[2] * Math.sin(a), Z = -v[0] * Math.sin(a) + v[2] * Math.cos(a); return [X, v[1] * Math.cos(b) - Z * Math.sin(b), v[1] * Math.sin(b) + Z * Math.cos(b)]; };
          const unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
          const L1 = unit([-.5, .8, .75]), L2 = unit([.9, -.2, .3]), e = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
          for (let i = 0; i < d.length; i += 27) {
            const P = [0, 9, 18].map((o) => turn([d[i + o], d[i + o + 1], d[i + o + 2]])), S = P.map((v) => [N / 2 + v[0] * N * zoom, N / 2 - v[1] * N * zoom]);
            const n = unit(turn([d[i + 6], d[i + 7], d[i + 8]])), l = Math.max(dot(n, L1), 0) * .85 + Math.max(dot(n, L2), 0) * .22 + .25, A = e(...S);
            if (Math.abs(A) < 1e-6) continue;
            for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
              const q = [X + .5, Y + .5], w = [e(S[1], S[2], q) / A, e(S[2], S[0], q) / A, e(S[0], S[1], q) / A];
              if (w.some((v) => v < 0)) continue;
              const Z = w[0] * P[0][2] + w[1] * P[1][2] + w[2] * P[2][2], at = Y * N + X;
              if (Z <= z[at]) continue;
              z[at] = Z;
              const t = Math.min(1, Math.max(0, (l - .22) / .63)), cool = [.66, .9, 1.22], dth = (B[(Y % 4) * 4 + X % 4] + .5) / 16 - .5;
              for (let k = 0; k < 3; k++) {
                const v = (w[0] * d[i + 3 + k] + w[1] * d[i + 12 + k] + w[2] * d[i + 21 + k]) * l * 1.05 * (cool[k] + (1 - cool[k]) * t * t * (3 - 2 * t));
                im.data[at * 4 + k] = Math.round(Math.min(1, Math.max(0, v + dth / 31)) * 31) * 255 / 31;
              }
              im.data[at * 4 + 3] = 255;
            }
          }
          x.putImageData(im, 0, 0);
          return c.toDataURL();
        };
      });
      save("arrow.png", await p.evaluate(() => sprite(K3.arrow.d, 37, .88, .34, .2)));
      save("arrow-s.png", await p.evaluate(() => sprite(K3.arrow.d, 28, .88, .34, .2)));
      save("logo.png", await p.evaluate(() => K3.logo().toDataURL()));
      save("coin.png", await p.evaluate(() => {
        const m = K3.Mo().drum(0, 0, .5, -.09, .05, 20, "#a8741c", "#e4ae39").drum(0, 0, .4, .05, .09, 20, "#c98f28", "#ffd873"), k = "#8a5a12";
        for (const [x, y, w, h] of [[0, .17, .3, .07], [0, 0, .3, .07], [0, -.17, .3, .07], [-.12, .085, .07, .12], [.12, -.085, .07, .12], [0, 0, .06, .52]]) m.box(x, y, .11, w, h, .05, k);
        return sprite(m.d, 42, .92, -.3, .16);
      }));
    })(),
  ]);
  await browser.close();
  server.close();
})();
