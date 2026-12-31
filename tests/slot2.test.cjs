/* Slot 2: the damaged file and the mines. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site } = require("./helper.cjs");
const s = site();

describe("slot 2", { concurrency: 4 }, () => {
  it("nothing gives the secret away before the repair", async () => {
    const p = await s.open("/#slot2");
    assert.doesNotMatch(await p.evaluate(() => document.documentElement.outerHTML), /cases|addiction|gambl/i);
  });

  it("repairing the file reveals the simulator, for good", async () => {
    const p = await s.open("/#corrupted");
    await p.click("#file .go");
    await p.waitForSelector("text=Open it", { timeout: 15000 });
    assert.equal(await p.getAttribute("#file .go", "href"), "/cases/");
    await p.reload();
    await p.waitForSelector("text=Open it");
    await p.click("#file .go");
    await p.waitForSelector("#files:not([hidden]) button");
    assert.deepEqual(await p.problems(), []);
  });

  it("mines: the first click is safe and the game ends", async () => {
    const p = await s.open("/#mines"), msg = () => p.textContent("#file .bar p"), cells = p.locator(".mines button");
    await cells.nth(27).click();
    assert.equal(await p.locator(".mines .m").count(), 0);
    assert.ok(await p.locator(".mines .r").count() >= 9);
    await p.locator(".mines button:not(.r)").first().click({ button: "right" });
    assert.match(await msg(), /^9 mines/);
    for (let i = 0; i < 64 && !/boom|gg/.test(await msg()); i++) await cells.nth(i).click({ force: true });
    assert.match(await msg(), /boom|gg/);
  });

  it("mines: arrows move, F puts a flag", async () => {
    const p = await s.open("/#mines");
    await p.locator(".mines button").nth(9).focus();
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("ArrowDown");
    assert.equal(await p.evaluate(() => [...document.querySelectorAll(".mines button")].indexOf(document.activeElement)), 18);
    await p.keyboard.press("f");
    assert.match(await p.textContent("#file .bar p"), /^9 mines/);
  });
});
