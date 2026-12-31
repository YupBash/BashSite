/* BASH Addiction, the simulator. Drops are rigged through window.SIM, which only exists on 127.0.0.1. */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { site, PHONE } = require("./helper.cjs");
const s = site();
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h);
const rich = (o = {}) => ({ storage: { cs2sim_balance: "5000", ...o } });
const skin = (n, r = "Mil-Spec Grade", color = "#4b69ff") => ({ name: "P250 | Sand Dune " + n, rarity: r, color, kind: "case", wear: "Field-Tested", float: .2, seed: n, image: "/assets/icon-512.png" });
const cents = (v) => Math.round(v * 100);

test("someone who played before finds money, skins and awards again", async () => {
  const inv = JSON.stringify([skin(1), skin(2)]);
  const p = await s.open("/cases/", { storage: { cs2sim_balance: "123.45", cs2sim_inventory: inv, cs2sim_achievements: '["first-blood"]' } });
  assert.equal(await p.textContent("#wallet"), "$123.45");
  await go(p, "inventory");
  await p.waitForSelector("#file .tiles button:nth-child(2)");
  assert.match(await p.textContent("#file"), /^~\/addiction\/inventory2 items/);
  assert.deepEqual(await p.problems(), []);
});

test("the eight places open and the arrow leads back, to the menu then to the site", async () => {
  const p = await s.open("/cases/", rich());
  assert.equal(await p.locator("#files button").count(), 8);
  for (const v of ["cases", "daily", "battle", "tradeup", "mines", "inventory", "money", "awards"]) {
    await go(p, v);
    await p.waitForSelector("#file:not([hidden]) .body > *");
    await p.click("#back");
    await p.waitForSelector("#files:not([hidden]) button");
  }
  await go(p, "case/crate-4001");
  await p.waitForSelector("#file .go");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => location.hash === "#cases");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !location.hash);
  await p.click("#back");
  await p.waitForURL("**/#slot2");
  assert.deepEqual(await p.problems(), []);
});

test("opening a case costs its price, gives the drop, and selling pays its price", async () => {
  const p = await s.open("/cases/#case/crate-4818", rich());
  await p.waitForSelector("#file .go");
  const cost = parseFloat((await p.textContent("#file .go")).match(/\$([\d.]+)/)[1]);
  await p.click("#file .go");
  assert.equal(cents(await p.evaluate(() => SIM.balance())), cents(5000 - cost));
  await p.mouse.click(640, 150);
  await p.waitForSelector("#stage .item");
  assert.equal(await p.evaluate(() => SIM.inv().length), 1);
  const sell = p.locator("#stage button", { hasText: "Sell for" }), m = parseFloat((await sell.textContent()).match(/\$([\d.]+)/)[1]);
  await sell.click();
  assert.equal(await p.evaluate(() => SIM.inv().length), 0);
  assert.equal(cents(await p.evaluate(() => SIM.balance())), cents(5000 - cost + m));
  assert.deepEqual(await p.problems(), []);
});

test("leaving in the middle of a spin still gives what was paid for, once", async () => {
  const p = await s.open("/cases/#case/crate-4818", rich());
  await p.click("#file .tabs button:nth-child(4)");
  await p.click("#file .go");
  await p.waitForTimeout(300);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => SIM.inv().length), 10);
  await p.waitForTimeout(6000);
  assert.equal(await p.evaluate(() => SIM.inv().length), 10);
  assert.deepEqual(await p.problems(), []);
});

test("no money, no opening", async () => {
  const p = await s.open("/cases/#case/crate-4818", { storage: { cs2sim_balance: "0.5" } });
  await p.waitForSelector("#file .go");
  assert.ok(await p.locator("#file .go").isDisabled());
  assert.match(await p.textContent("#file"), /can't afford/);
});

test("the daily case is free, once", async () => {
  const p = await s.open("/cases/#daily", { storage: { cs2sim_balance: "0.5" } });
  await p.click("#file .go");
  await p.mouse.click(640, 150);
  await p.waitForSelector("#stage .item");
  assert.equal(await p.evaluate(() => SIM.balance()), .5);
  await p.click("text=See the inventory");
  await go(p, "daily");
  await p.waitForSelector("#file .odds");
  assert.ok(await p.locator("#file .go").isDisabled());
  assert.match(await p.textContent("#file"), /Streak: 1 day\./);
});

test("ten skins of one rarity become one of the next", async () => {
  const p = await s.open("/cases/#tradeup", rich({ cs2sim_inventory: JSON.stringify([...Array(11).keys()].map((i) => skin(i))) }));
  await p.click("text=Fill it for me");
  await p.click("#stage .go");
  await p.waitForSelector("#stage.center .item");
  const v = await p.evaluate(() => SIM.inv());
  assert.equal(v.length, 2);
  assert.equal(v.filter((i) => i.rarity === "Restricted").length, 1);
  assert.deepEqual(await p.problems(), []);
});

test("a battle gives both sides to the winner and nothing to the loser", async () => {
  const p = await s.open("/cases/#battle", rich());
  await p.waitForSelector("#file .blocks");
  for (const win of [true, false]) {
    await p.evaluate((win) => {
      let n = 0;
      SIM.rig((c, roll) => { const o = c.contains.map((i) => roll(i)), v = o.sort((a, b) => ["Covert", "Classified", "Restricted", "Mil-Spec Grade"].indexOf(a.rarity) - ["Covert", "Classified", "Restricted", "Mil-Spec Grade"].indexOf(b.rarity)); return n++ % 2 === (win ? 0 : 1) ? v[0] : v[v.length - 1]; });
    }, win);
    const had = await p.evaluate(() => SIM.inv().length);
    await p.click("#file .go");
    await p.mouse.click(640, 150);
    await p.waitForSelector("#file.mid .sides");
    assert.match(await p.textContent("#file h2"), win ? /you-win/ : /you-lose/);
    assert.equal(await p.evaluate(() => SIM.inv().length), had + (win ? 2 : 0));
  }
  assert.deepEqual(await p.problems(), []);
});

test("mines: taking the money pays, a bomb doesn't", async () => {
  const p = await s.open("/cases/#mines", rich());
  const dig = (bomb) => p.evaluate((bomb) => { const B = SIM.pit().B; document.querySelectorAll(".pit")[[0, 1, 2, 3].find((i) => B.has(i) === bomb)].click(); }, bomb);
  await p.click("text=Place the bet");
  assert.equal(await p.evaluate(() => SIM.balance()), 4999);
  await dig(false);
  await p.click("text=Take $1.90");
  assert.equal(cents(await p.evaluate(() => SIM.balance())), 500090);
  await p.click("text=Again");
  await p.click("text=Place the bet");
  await dig(true);
  await p.waitForSelector("text=Boom.");
  assert.equal(cents(await p.evaluate(() => SIM.balance())), 499990);
  assert.deepEqual(await p.problems(), []);
});

test("money: the coin pays, the shop sells, and it is all still there after a reload", async () => {
  const p = await s.open("/cases/#money", { storage: { cs2sim_balance: "3" } });
  await p.click(".coinbtn");
  assert.ok(await p.evaluate(() => SIM.balance()) > 3);
  await p.locator(".shop button", { hasText: "Skin Trading Bot" }).click();
  assert.match(await p.textContent(".shop"), /Skin Trading Bot, 1 of 10/);
  await p.reload();
  await p.waitForSelector(".shop");
  assert.match(await p.textContent(".shop"), /Skin Trading Bot, 1 of 10/);
  assert.deepEqual(await p.problems(), []);
});

test("a tampered save can't inject anything", async () => {
  const bad = skin(1);
  bad.name = '<img src=x onerror="window.pwned=1">';
  bad.color = 'red;background:url(//evil.test)"><b>';
  const p = await s.open("/cases/#inventory", rich({ cs2sim_inventory: JSON.stringify([bad]) }));
  await p.waitForSelector("#stage .item");
  assert.equal(await p.evaluate(() => window.pwned), undefined);
  assert.equal(await p.locator("#stage h3 img, #file .body b").count(), 0);
});

test("phone: every place fits and has no sideways scroll", async () => {
  const p = await s.open("/cases/", { ...PHONE, ...rich({ cs2sim_inventory: JSON.stringify([skin(1), skin(2)]) }) });
  for (const v of ["", "cases", "case/crate-4818", "daily", "battle", "tradeup", "mines", "inventory", "money", "awards"]) {
    await go(p, v);
    await p.waitForTimeout(250);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), v);
    const r = await p.evaluate(() => { const f = document.querySelector("#file .panel").getBoundingClientRect(); return [f.left, f.right, f.bottom]; });
    if (v) assert.ok(r[0] >= 0 && r[1] <= 390 && r[2] <= 844, v + " " + r);
  }
  assert.deepEqual(await p.problems(), []);
});

test("the page runs no inline script and never leaves its own folder for code", () => {
  const h = fs.readFileSync(path.join(__dirname, "../cases/index.html"), "utf8");
  assert.doesNotMatch(h, /script-src[^;"]*unsafe-inline/);
  assert.doesNotMatch(h, /<script(?![^>]*src="\/assets)/);
});

test("the whole thing works with the keyboard alone", async () => {
  const p = await s.open("/cases/", rich());
  const K = async (...k) => { for (const x of k) { await p.keyboard.press(x); await p.waitForTimeout(60); } };
  await p.waitForTimeout(500);
  await K("ArrowRight", "ArrowLeft", "Enter");
  await p.waitForSelector("#file .blocks");
  await K("ArrowRight", "ArrowDown", "Enter");
  await p.waitForSelector("#file .odds");
  await K("Enter");
  await p.waitForTimeout(500);
  await K("Enter");
  await p.waitForSelector("#stage .item");
  await p.waitForTimeout(100);
  assert.match(await p.evaluate(() => document.activeElement.textContent), /^Again/);
  assert.deepEqual(await p.problems(), []);
});

test("the shop doesn't redraw itself under a click", async () => {
  const p = await s.open("/cases/#money", { storage: { cs2sim_balance: "3" } });
  await p.waitForSelector(".shop");
  await p.evaluate(() => document.querySelector(".shop").dataset.same = 1);
  await p.waitForTimeout(2300);
  assert.equal(await p.getAttribute(".shop", "data-same"), "1");
});

test("without WebGL the page says so and leads back", async () => {
  const p = await s.open("/cases/", { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } });
  assert.ok(await p.isVisible(".need a"));
  assert.deepEqual(await p.problems(), []);
});
