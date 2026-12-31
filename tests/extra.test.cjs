/* The ghost of the best run, a board sent in a link, and the cheat codes. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site, hash, PHONE } = require("./helper.cjs");
const s = site();
const KEYS = { u: "ArrowUp", d: "ArrowDown", l: "ArrowLeft", r: "ArrowRight" };
const type = async (p, code) => { for (const c of code) await p.keyboard.press(KEYS[c]); };
const wall = (p) => p.evaluate(() => { const R = BASH.run(); R.obs.push({ k: "tree", x: R.x, s: R.d + 2, y: 0, z: 1.5, r: 0, b: 0 }); });
const over = (p) => p.waitForSelector("#over:not([hidden])");

describe("extras", { concurrency: 5 }, () => {
  it("ghost: the best run is kept and comes back on the same slope", async () => {
    const p = await s.open("/#drop-in");
    assert.ok(!await p.isVisible("#race"));
    await p.waitForTimeout(2600);
    await wall(p);
    await over(p);
    const best = await p.evaluate(() => JSON.parse(localStorage.getItem("bash_ghost")));
    assert.equal(String(best.p), await p.textContent("#score"));
    await p.click("#race");
    assert.equal(await p.evaluate(() => BASH.run().seed), best.s);
    await p.waitForFunction(() => /Ghost \d+/.test(document.querySelector("#gh").textContent));
    await wall(p);
    await over(p);
    assert.match(await p.textContent("#res"), new RegExp("Your ghost had " + best.p));
    assert.equal(await p.evaluate(() => BASH.ghost().p), best.p, "a worse run must not replace it");
    await p.click("#again");
    assert.notEqual(await p.evaluate(() => BASH.run().seed), best.s);
    assert.deepEqual(await p.problems(), []);
  });

  it("ghost: a broken save is ignored", async () => {
    for (const bash_ghost of ["{", "null", '{"s":1,"p":5,"r":["x"]}']) {
      const p = await s.open("/#race", { storage: { bash_ghost } });
      assert.equal(await p.evaluate(() => BASH.ghost()), null);
      assert.ok(await p.evaluate(() => !BASH.run().vs));
      assert.deepEqual(await p.problems(), []);
    }
  });

  it("a board goes through a link, whatever is painted on it", async () => {
    const p = await s.open("/#my-board", { permissions: ["clipboard-read", "clipboard-write"] });
    const wrong = await p.evaluate(() => {
      const bad = [];
      [(i) => i, () => 5, (i) => i / 36, (i) => i * 7919, (i) => (i % 12) / 2, (i) => (i / 12 | 0) % 4].forEach((f, n) => {
        const a = Array.from({ length: 576 }, (_, i) => (f(i) | 0) % 16);
        if (String(BASH.unpack(BASH.pack(a))) !== String(a)) bad.push(n);
      });
      ["", "a", "zz", "a!!", "aAAAA", "d99", "d-1", "<b>", "c" + "A".repeat(700)].forEach((t) => BASH.unpack(t) && bad.push(t));
      return bad;
    });
    assert.deepEqual(wrong, []);
    const r = await p.locator(".paint").boundingBox();
    await p.click('.inks [aria-label="yellow"]');
    await p.mouse.move(r.x + 60, r.y + r.height / 2);
    await p.mouse.down();
    await p.mouse.move(r.x + r.width - 60, r.y + r.height / 2, { steps: 5 });
    await p.mouse.up();
    await p.click("text=Share");
    await p.waitForSelector("text=Copied");
    const link = await p.evaluate(() => navigator.clipboard.readText()), theirs = await p.evaluate(() => localStorage.getItem("bash_board")), mine = "8".repeat(576);
    const q = await s.open("/" + new URL(link).hash, { storage: { bash_board: mine } });
    await q.click("text=Ride it");
    await q.waitForFunction(() => BASH.run());
    assert.equal(await q.evaluate(() => localStorage.getItem("bash_board")), mine, "riding it must not replace mine");
    await q.goto(link);
    await q.click("text=Keep it");
    assert.equal(await q.evaluate(() => localStorage.getItem("bash_board")), theirs);
    assert.equal(hash(q), "#my-board");
    assert.deepEqual((await p.problems()).concat(await q.problems()), []);
    const w = await s.open("/#board=zzz");
    assert.equal(await w.locator("#files button").count(), 7);
  });

  it("cheat codes: hidden at first, each one is taught by a block of the save file", async () => {
    const p = await s.open("/#cheats"), text = () => p.innerText("#file .body");
    assert.equal(await p.locator(".codes button").count(), 0);
    assert.equal(await p.locator(".codes .lock").count(), 6);
    await p.waitForTimeout(900);
    assert.doesNotMatch(await text(), /[\u2190-\u2193]/, "no arrow is given away");
    await p.goto(s.url + "/#save");
    assert.equal(await p.locator(".blocks .teach").count(), 5);
    for (const b of await p.locator(".blocks button").all()) { await b.focus(); assert.doesNotMatch(await p.textContent(".what"), /[\u2190-\u2193]/); }
    /* the ski lift teaches Blizzard, and says so at once */
    await p.evaluate(() => BASH.credit("chair"));
    assert.match(await p.innerText("#toast"), /Hit the ski lift/);
    assert.match(await p.innerText("#toast"), /Cheat code: Blizzard \u2193\u2193\u2193\u2193/);
    await p.goto(s.url + "/#cheats");
    assert.equal(await p.locator(".codes button").count(), 1);
    assert.match(await p.textContent(".codes button"), /^Blizzard\u2193\u2193\u2193\u2193off$/);
    await p.goto(s.url + "/#save");
    await p.waitForTimeout(400);
    await p.focus('.blocks [aria-label="Hit the ski lift"]');
    assert.match(await p.textContent(".what"), /Blizzard, \u2193\u2193\u2193\u2193/);
    assert.match(await p.textContent('#file a[href="#cheats"]'), /1\/6/);
    /* kept on the next visit, without a second message */
    await p.reload();
    await p.waitForTimeout(400);
    assert.ok(await p.isHidden("#toast"));
    await p.goto(s.url + "/#cheats");
    assert.equal(await p.locator(".codes button").count(), 1);
    assert.deepEqual(await p.problems(), []);
  });

  it("cheat codes: every one can be earned, Everything at half of the save file", async () => {
    const p = await s.open("/#cheats", { storage: { bash_tricks: "Backflip", bash_save: JSON.stringify(["letter", "chair", "mines", "board"]) } });
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".codes button span:first-child")].map((e) => e.textContent)), ["Blizzard", "Moon gravity", "Time warp", "Dancing letters", "Big board"]);
    assert.match(await p.textContent(".codes .lock"), /Everything.*25 blocks/);
    const q = await s.open("/#cheats");
    await q.evaluate(() => BASH.save(25));
    await q.goto(s.url + "/#slot2");
    await q.goto(s.url + "/#cheats");
    assert.ok((await q.locator(".codes button").allTextContents()).some((t) => /^Everything/.test(t)));
  });

  it("cheat codes: a trick landed in the run teaches one too", async () => {
    const p = await s.open("/#drop-in");
    await p.waitForFunction(() => BASH.run());
    await p.evaluate(() => BASH.learn("Backflip"));
    assert.match(await p.innerText("#toast"), /Cheat code: Moon gravity/);
  });

  it("cheat codes: typed on the title, listed in Slot 2, no score with moon gravity", async () => {
    const p = await s.open("/", { storage: { bash_tricks: "Backflip", bash_save: JSON.stringify(["letter", "chair", "mines", "board", "code:all"]) } });
    await type(p, "uuuu");
    assert.equal(await p.textContent("#cheat"), "Moon gravity on");
    await p.goto(s.url + "/#cheats");
    assert.equal(await p.locator(".codes button").count(), 6);
    assert.match(await p.textContent(".codes .on"), /^Moon gravity/);
    await p.click(".codes li:last-child button");
    assert.equal(await p.locator(".codes .on").count(), 6);
    await p.click(".codes li:last-child button");
    assert.equal(await p.locator(".codes .on").count(), 0);
    await p.click(".codes li:nth-child(2) button");
    await p.goto(s.url + "/#drop-in");
    await p.waitForTimeout(1500);
    await wall(p);
    await over(p);
    assert.match(await p.textContent("#res"), /score not kept/);
    assert.deepEqual(await p.evaluate(() => [localStorage.getItem("bash_run_best"), localStorage.getItem("bash_ghost")]), [null, null]);
    assert.deepEqual(await p.problems(), []);
  });

  it("cheat codes: on a phone a swipe is an arrow, a tap is still a snowball", async () => {
    const p = await s.open("/", PHONE), cdp = await p.context().newCDPSession(p);
    const touch = (kind, y) => cdp.send("Input.dispatchTouchEvent", { type: kind, touchPoints: kind === "touchEnd" ? [] : [{ x: 195, y }] });
    for (let i = 0; i < 4; i++) {
      await touch("touchStart", 300);
      await touch("touchMove", 340);
      await touch("touchMove", 390);
      await touch("touchEnd");
      await p.waitForTimeout(50);
    }
    assert.equal(await p.textContent("#cheat"), "Blizzard on");
    assert.equal(await p.evaluate(() => BASH.balls.length), 0);
    await p.touchscreen.tap(195, 330);
    await p.waitForFunction(() => BASH.balls.length === 1);
    assert.deepEqual(await p.problems(), []);
  });
});
