/* Snowballs on the title, the avalanche behind the run, and the board you paint yourself. */
const { test } = require("node:test"), assert = require("node:assert/strict");
const { site, PHONE } = require("./helper.cjs");
const s = site();
const clear = (p, d) => p.evaluate((d) => Object.assign(BASH.run(), { d, next: 1e9, obs: [] }), d);

test("three snowballs knock a letter down, and it gets back up", async () => {
  const p = await s.open("/", { viewport: { width: 1360, height: 800 } });
  await p.waitForTimeout(700);
  await p.mouse.click(400, 380);
  assert.equal(await p.evaluate(() => BASH.balls.length), 1);
  await p.waitForTimeout(900);
  assert.equal(await p.evaluate(() => BASH.letters.reduce((a, l) => a + l.sp.length, 0)), 1);
  assert.ok(await p.evaluate(() => document.body.classList.contains("title")), "a throw must not enter the card");
  for (const x of [395, 420]) { await p.mouse.click(x, 385); await p.waitForTimeout(120); }
  await p.waitForFunction(() => BASH.letters.filter((l) => l.f > 1.4).length === 1);
  await p.waitForFunction(() => BASH.letters.every((l) => Math.abs(l.f) < .1), null, { timeout: 12000 });
  await p.click("#start");
  await p.waitForFunction(() => location.hash === "#card");
  assert.deepEqual(await p.problems(), []);
});

test("all four letters can be down together, then stand up again by themselves", async () => {
  const p = await s.open("/", { viewport: { width: 1360, height: 800 } });
  await p.waitForTimeout(500);
  await p.evaluate(() => BASH.letters.forEach((l, i) => l.hits = i ? 3 : 2));
  await p.waitForFunction(() => BASH.letters.filter((l) => l.f > 1.4).length === 3);
  await p.mouse.click(400, 380);
  await p.waitForFunction(() => BASH.letters.every((l) => l.f > 1.4));
  assert.equal(await p.textContent("#title p"), "ok, rude.");
  await p.waitForTimeout(4000);
  assert.ok(await p.evaluate(() => BASH.letters.every((l) => l.f > 1.4)), "they stay down for a while");
  await p.waitForFunction(() => BASH.letters.every((l) => !l.hits && Math.abs(l.f) < .1), null, { timeout: 12000 });
  assert.match(await p.textContent("#title p"), /random guy/);
  assert.deepEqual(await p.problems(), []);
});

const mountain = async (p, x = 880, y = 110) => {
  for (let i = 0; i < 24 && !await p.evaluate(() => !!BASH.slide()); i++) { await p.mouse.click(x, y); await p.waitForTimeout(350); }
  assert.ok(await p.evaluate(() => !!BASH.slide()), "ten snowballs on the mountain");
};
test("ten snowballs on a mountain bring it down on the camera, then everything comes back", async () => {
  const p = await s.open("/");
  await mountain(p);
  await p.waitForFunction(() => BASH.letters.every((l) => l.hits > 2));
  await p.waitForFunction(() => BASH.slide().T > 220);
  assert.ok(await p.evaluate(() => {
    const c = document.querySelector("#bury"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return false;
    return true;
  }), "the snow leaves no hole");
  await p.waitForFunction(() => !BASH.slide(), null, { timeout: 12000 });
  await p.waitForFunction(() => BASH.letters.every((l) => !l.hits && l.y === 0 && Math.abs(l.f) < .1));
  assert.ok(await p.isHidden("#bury"));
  assert.equal(await p.evaluate(() => BASH.lamp()), 1);
  await p.click("#start");
  await p.waitForFunction(() => location.hash === "#card");
  assert.deepEqual(await p.problems(), []);
});

test("leaving during the avalanche, or asking for less motion, breaks nothing", async () => {
  const [a, b] = await Promise.all([s.open("/"), s.open("/", { reducedMotion: "reduce" })]);
  await Promise.all([mountain(a), mountain(b)]);
  await a.keyboard.press("Enter");
  await a.waitForFunction(() => location.hash === "#card");
  await a.waitForFunction(() => !BASH.slide());
  assert.ok(await a.isHidden("#bury"));
  await b.waitForFunction(() => !BASH.slide(), null, { timeout: 12000 });
  assert.ok(await b.evaluate(() => BASH.letters.every((l) => l.y === 0 && !l.hits)));
  assert.ok(await b.isHidden("#bury"));
  for (const p of [a, b]) assert.deepEqual(await p.problems(), []);
});

test("the avalanche starts at 150 m and buries whoever does no trick", async () => {
  const p = await s.open("/#drop-in");
  await clear(p, 149);
  await p.waitForFunction(() => /Avalanche \d+ m/.test(document.querySelector("#av").textContent));
  await p.evaluate(() => BASH.run().gap = 3);
  await p.waitForFunction(() => BASH.run().dead, null, { timeout: 9000 });
  await p.waitForSelector("#over:not([hidden])");
  assert.match(await p.textContent("#res"), /avalanche got you/);
  assert.deepEqual(await p.problems(), []);
});

test("a painted board is kept, comes along on the run, and designs unlock with tricks", async () => {
  const p = await s.open("/#my-board", { storage: { bash_tricks: "Indy|Mute|180|360" } });
  assert.equal(await p.locator(".decks button:disabled").count(), 5);
  assert.doesNotMatch(await p.textContent(".decks"), /belg/i);
  const r = await p.locator(".paint").boundingBox();
  await p.click('.inks [aria-label="yellow"]');
  await p.mouse.move(r.x + 40, r.y + r.height * .3);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width - 60, r.y + r.height * .7, { steps: 6 });
  await p.mouse.up();
  const v = await p.evaluate(() => localStorage.getItem("bash_board"));
  assert.match(v, /^[0-9a-f]{576}$/);
  await p.focus(".paint");
  await p.keyboard.press("ArrowLeft");
  assert.match(p.url(), /#my-board$/, "arrows move the brush, they don't leave the window");
  await p.click("text=Ride it");
  await p.waitForFunction(() => location.hash === "#drop-in");
  await p.goto(s.url + "/#my-board");
  assert.equal(await p.evaluate(() => localStorage.getItem("bash_board").length), 576);
  assert.deepEqual(await p.problems(), []);
});

test("a broken saved board falls back to a normal one", async () => {
  const p = await s.open("/#my-board", { ...PHONE, storage: { bash_board: "<b>nope" } });
  assert.equal(await p.locator(".decks button").count(), 10);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(await p.problems(), []);
});
