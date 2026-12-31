/* Save file: fifty blocks, and what happens when the last one is found. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site, hash, PHONE } = require("./helper.cjs");
const s = site();
const has = (p) => p.evaluate(() => document.querySelectorAll(".blocks .has").length);

describe("save file", { concurrency: 5 }, () => {
  it("fifty blocks, a hint for each empty one, and no word about the simulator", async () => {
    const p = await s.open("/#save");
    assert.equal(await p.locator(".blocks button").count(), 50);
    const all = await p.evaluate(() => [...document.querySelectorAll(".blocks button")].map((b) => { b.focus(); return document.querySelector(".what").textContent; }));
    assert.equal(new Set(all).size, 50);
    assert.ok(all.every((t) => t.length > 5 && !/case|gambl|addiction|simulator/i.test(t)));
    await p.focus(".blocks button");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.evaluate(() => [...document.querySelectorAll(".blocks button")].indexOf(document.activeElement)), 11);
    assert.deepEqual(await p.problems(), []);
  });

  it("opening files, codes and the hour fill blocks, and they stay", async () => {
    const p = await s.open("/#about");
    await p.goto(s.url + "/#email");
    await p.waitForTimeout(150);
    await p.goto(s.url + "/#");
    await p.waitForTimeout(300);
    for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowDown");
    await p.waitForTimeout(200);
    await p.goto(s.url + "/#save");
    await p.waitForTimeout(200);
    const names = await p.evaluate(() => [...document.querySelectorAll(".blocks .has")].map((b) => b.getAttribute("aria-label")));
    assert.ok(names.includes("Opened About me") && names.includes("Opened Email") && names.includes("Cheat code: Blizzard"), names.join());
    assert.ok(names.some((n) => /over the valley/.test(n)));
    const n = await has(p);
    assert.equal(await p.textContent(".pct b"), n * 2 + "%");
    await p.reload();
    await p.waitForTimeout(400);
    assert.equal(await has(p), n);
  });

  it("what was done before the save file existed counts too", async () => {
    const p = await s.open("/#save", { storage: { bash_found: "1", bash_board: "1".repeat(576), bash_tricks: "Method|Indy" } });
    const names = await p.evaluate(() => [...document.querySelectorAll(".blocks .has")].map((b) => b.getAttribute("aria-label")));
    for (const n of ["Repaired the damaged file", "Painted a board", "Method", "Indy"]) assert.ok(names.includes(n), n + " in " + names);
  });

  it("a secret says so once: a letter knocked down", async () => {
    const p = await s.open("/");
    await p.evaluate(() => { BASH.letters.forEach((l) => l.hits = 2); });
    assert.ok(await p.isHidden("#toast"));
    for (let x = 340; x < 960 && await p.isHidden("#toast"); x += 70) { await p.mouse.click(x, 370); await p.waitForTimeout(450); }
    assert.match(await p.innerText("#toast"), /Knocked a letter down/);
    assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem("bash_save")).includes("letter")));
    await p.waitForSelector("#toast", { state: "hidden" });
    assert.deepEqual(await p.problems(), []);
  });

  it("at 100% the letters turn gold", async () => {
    const p = await s.open("/#save"), blue = () => p.evaluate(() => { const c = document.querySelector("#home canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i + 2] > d[i] + 20) n++; return n; });
    assert.ok(await blue() > 50);
    await p.evaluate(() => BASH.save(49));
    assert.ok(await blue() > 50, "not before the last block");
    await p.evaluate(() => BASH.save(50));
    assert.equal(await blue(), 0);
    await p.goto(s.url + "/#slot2");
    await p.goto(s.url + "/#save");
    await p.waitForTimeout(200);
    assert.equal(await p.textContent(".pct b"), "100%");
    assert.match(await p.textContent(".what"), /gold/);
    assert.deepEqual(await p.problems(), []);
  });

  it("and they are still gold on the next visit", async () => {
    const p = await s.open("/#save");
    await p.evaluate(() => {
      const tricks = [...document.querySelectorAll(".blocks button")].slice(0, 24).map((b) => b.getAttribute("aria-label").replace(/^.*Drop in: |\.$/g, ""));
      const files = ["about", "setup", "github", "videos", "tiktok", "instagram", "discord", "email"], codes = ["blizzard", "moon", "time", "dance", "big", "all"];
      localStorage.setItem("bash_tricks", tricks.join("|"));
      localStorage.setItem("bash_save", JSON.stringify(files.map((f) => "file:" + f).concat(codes.map((c) => "code:" + c), ["dawn", "day", "dusk", "night"].map((k) => "sky:" + k), ["letter", "lamp", "chair", "mines", "fixed", "board", "slope", "ghost"])));
    });
    await p.reload();
    await p.waitForTimeout(500);
    assert.equal(await p.textContent(".pct b"), "100%");
    assert.equal(await p.evaluate(() => { const c = document.querySelector("#home canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i + 2] > d[i] + 20) return "blue"; return "gold"; }), "gold");
    assert.deepEqual(await p.problems(), []);
  });

  it("a broken save is ignored, and the window fits a phone", async () => {
    for (const bad of ["{", "null", "7", '{"a":1}']) {
      const p = await s.open("/#save", { ...PHONE, storage: { bash_save: bad } });
      assert.equal(await p.locator(".blocks button").count(), 50, bad);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
      assert.deepEqual(await p.problems(), []);
      await p.context().close();
    }
  });
});
