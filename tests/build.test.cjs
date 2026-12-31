/* My slope: the workshop, the link, and a robot that rides what was built down to the finish. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site, hash, PHONE } = require("./helper.cjs");
const s = site();
const count = (p) => p.evaluate(() => BASH.slope().length);
const over = (p, timeout = 5000) => p.waitForSelector("#over:not([hidden])", { timeout });
/* steers around trees and rocks, nothing else */
const robot = (p) => p.evaluate(() => {
  const press = {}, set = (code, v) => { if (!!press[code] !== v) { press[code] = v; document.dispatchEvent(new KeyboardEvent(v ? "keydown" : "keyup", { key: code, code, bubbles: true })); } };
  window.robot = setInterval(() => {
    const R = BASH.run();
    if (!R || R.dead) return clearInterval(window.robot);
    let best = 0, cost = 1e9;
    for (let x = -9; x <= 9; x += .6) {
      let c = Math.abs(x - R.x) * .5 + Math.abs(x) * .05;
      for (const o of R.obs) {
        const ds = o.s - R.d;
        if (/tree|rock/.test(o.k) && ds > -.5 && ds < 20) c += Math.max(0, 2.1 - Math.abs(o.x - x)) * 30 / (2 + ds);
      }
      if (c < cost) { cost = c; best = x; }
    }
    set("ArrowLeft", !R.air && best < R.x - .35);
    set("ArrowRight", !R.air && best > R.x + .35);
  }, 16);
});

describe("my slope", { concurrency: 5 }, () => {
  it("a click places, a click on an object removes, and the slope is kept", async () => {
    const p = await s.open("/#my-slope"), n = await count(p);
    await p.click('#kit [aria-label="Rock"]');
    await p.mouse.click(700, 330);
    assert.equal(await count(p), n + 1);
    const o = await p.evaluate(() => BASH.slope().at(-1));
    assert.equal(o.k, 1);
    await p.waitForTimeout(500);
    await p.mouse.click(700, 326);
    assert.equal(await count(p), n, "the same spot takes it away");
    await p.mouse.click(700, 330);
    await p.reload();
    await p.waitForTimeout(400);
    assert.equal(await count(p), n + 1);
    assert.deepEqual(await p.problems(), []);
  });

  it("dragging and the wheel travel along the slope without placing anything", async () => {
    const p = await s.open("/#my-slope"), n = await count(p), at = () => p.evaluate(() => BASH.workshop().go);
    const a = await at();
    await p.mouse.move(640, 200);
    await p.mouse.down();
    await p.mouse.move(640, 420, { steps: 5 });
    await p.mouse.up();
    const b = await at();
    assert.ok(b > a + 4, a + " to " + b);
    await p.mouse.wheel(0, -400);
    await p.waitForTimeout(100);
    assert.ok(await at() > b);
    await p.locator("#map").click({ position: { x: 400, y: 20 } });
    assert.ok(await at() > 120);
    assert.equal(await count(p), n);
  });

  it("Clear and Random can be undone, and the keyboard is enough", async () => {
    const p = await s.open("/#my-slope"), n = await count(p);
    for (const b of ["#wipe", "#mix"]) {
      await p.click(b);
      assert.equal(await p.textContent(b), "Undo");
      await p.click(b);
      assert.equal(await count(p), n);
      assert.notEqual(await p.textContent(b), "Undo");
    }
    await p.click("#wipe");
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press("5");
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    assert.deepEqual(await p.evaluate(() => BASH.slope().map((o) => [o.k, o.x])), [[4, 1]]);
    await p.keyboard.press("Delete");
    assert.equal(await count(p), 0);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(100);
    assert.equal(hash(p), "#slot2");
  });

  it("the link carries the slope and the score; a bad one is ignored", async () => {
    const p = await s.open("/#my-slope", { permissions: ["clipboard-read", "clipboard-write"] });
    const want = await p.evaluate(() => BASH.slope().map((o) => [o.k, o.x, o.s].join()).sort());
    await p.click("#send");
    await p.waitForFunction(() => document.querySelector("#send").textContent === "Copied");
    const link = await p.evaluate(() => navigator.clipboard.readText()), code = new URL(link).hash.slice(7);
    assert.ok(link.length < 200, link);
    const q = await s.open("/#slope=" + code.replace(/^0\./, "zz."), { storage: { bash_slope: "5.QA4" } });
    assert.match(await q.innerText("#file .body"), /built you a slope\. Their score to beat: 1295\./);
    assert.match(await q.innerText("#file .body"), /replaces the one you built/);
    assert.equal(await count(q), 1, "nothing is replaced before Keep it");
    await q.click("text=Ride it");
    await q.waitForFunction(() => window.BASH.run());
    assert.match(await q.textContent("#best"), /To beat 1295/);
    await q.keyboard.press("Escape");
    await q.waitForTimeout(150);
    assert.equal(hash(q), "#slope=zz." + code.slice(2), "back goes to the gift");
    await q.click("text=Keep it");
    await q.waitForTimeout(150);
    assert.deepEqual(await q.evaluate(() => BASH.slope().map((o) => [o.k, o.x, o.s].join()).sort()), want);
    for (const bad of ["", "0.", "0.A", "x", "0.____", "0.QA4QA", "0." + "QA4".repeat(200), "zzzzzzz.QA4a", "<img src=x>", "0.AAAA"]) {
      assert.equal(await q.evaluate((t) => BASH.unslope(t), bad), null, bad);
    }
    const r = await s.open("/#slope=0.____");
    assert.ok(await r.isVisible("#files button") && await r.isHidden("#build") && await r.isHidden("#file"));
    assert.deepEqual((await p.problems()).concat(await q.problems(), await r.problems()), []);
  });

  it("on a phone: a tap places, a slide travels, everything fits", async () => {
    const p = await s.open("/#my-slope", PHONE), n = await count(p);
    await p.touchscreen.tap(195, 330);
    assert.equal(await count(p), n + 1);
    const cdp = await p.context().newCDPSession(p), a = await p.evaluate(() => BASH.workshop().go);
    const touch = (type, ...pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
    await touch("touchStart", [200, 250]);
    for (let y = 280; y <= 420; y += 35) await touch("touchMove", [200, y]);
    await touch("touchEnd");
    assert.ok(await p.evaluate(() => BASH.workshop().go) > a + 5);
    assert.equal(await count(p), n + 1);
    for (const b of ["#map", "#kit button:last-child", "#ride", "#wipe", "#back"]) {
      const r = await p.locator(b).boundingBox();
      assert.ok(r.x >= 0 && r.x + r.width <= 390 && r.y >= 0 && r.y + r.height <= 844, b);
    }
    assert.deepEqual(await p.problems(), []);
  });
});

describe("riding a built slope", { concurrency: 5 }, () => {
  for (const kind of ["first", "random", "random", "random"]) {
    it("a robot reaches the finish: " + kind, async () => {
      const p = await s.open("/#my-slope"), record = await p.evaluate(() => localStorage.getItem("bash_run_best"));
      if (kind === "random") await p.click("#mix");
      const code = await p.evaluate(() => BASH.slopeCode(BASH.slope(), 0));
      await p.click("#ride");
      await p.waitForFunction(() => window.BASH.run());
      await robot(p);
      await over(p, 40000);
      const title = await p.textContent("#over h2"), d = await p.evaluate(() => BASH.run().d);
      assert.equal(title, "Finished", Math.round(d) + " m on " + code);
      assert.match(await p.textContent("#res"), /all the way down/);
      assert.equal(await p.evaluate(() => localStorage.getItem("bash_run_best")), record, "the record of Drop in is another one");
      assert.ok(+(await p.textContent("#score")) >= 300);
      assert.ok(await p.isHidden("#race"));
      await p.click("#edit");
      await p.waitForTimeout(150);
      assert.ok(await p.isVisible("#kit"));
      assert.match(await p.evaluate(() => localStorage.getItem("bash_slope")), /^[1-9a-z][0-9a-z]*\./, "the score to beat goes with the slope");
      assert.deepEqual(await p.problems(), []);
    });
  }
});
