/* The memory card: title, files, windows, back. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site, hash, PHONE } = require("./helper.cjs");
const s = site(), name = (p) => p.textContent("#info h2"), wait = (p, ms = 250) => p.waitForTimeout(ms);

describe("memory card", { concurrency: 6 }, () => {
  it("start-up plays once per visit and any key skips it", async () => {
    const p = await s.open("/", { boot: true });
    assert.ok(await p.isVisible("#boot"));
    await p.keyboard.press("x");
    await p.waitForSelector("#boot", { state: "hidden" });
    assert.ok(await p.isVisible("#start"));
    await p.reload();
    await wait(p);
    assert.ok(!await p.isVisible("#boot"));
    assert.deepEqual(await p.problems(), []);
  });

  it("works from the keyboard", async () => {
    const p = await s.open("/");
    await p.keyboard.press("Enter");
    await wait(p);
    assert.equal(hash(p), "#card");
    await p.keyboard.press("ArrowRight");
    assert.equal(await name(p), "Setup");
    await p.keyboard.press("ArrowDown");
    assert.equal(await name(p), "Instagram");
    await p.keyboard.press("ArrowUp");
    await p.keyboard.press("Enter");
    await wait(p);
    assert.equal(hash(p), "#setup");
    await p.keyboard.press("Escape");
    await wait(p);
    assert.equal(hash(p), "#card");
    await p.goBack();
    await wait(p);
    assert.equal(hash(p), "#setup");
    await p.click("#home");
    await wait(p);
    assert.ok(await p.isVisible("#start"));
    assert.deepEqual(await p.problems(), []);
  });

  it("a mouse that does not move never changes the selection", async () => {
    const p = await s.open("/#card"), r = await p.locator("#files button").nth(1).boundingBox();
    await p.mouse.move(r.x + 60, r.y + 60);
    await wait(p);
    assert.equal(await name(p), "Setup");
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("Enter");
    await wait(p, 600);
    assert.equal(hash(p), "#about");
    await p.keyboard.press("Backspace");
    await wait(p, 600);
    assert.equal(await name(p), "About me");
    await p.keyboard.press("Enter");
    await wait(p, 400);
    assert.equal(hash(p), "#about");
    await p.keyboard.press("Backspace");
    await wait(p, 400);
    await p.mouse.move(r.x + 75, r.y + 70, { steps: 3 });
    await wait(p);
    assert.equal(await name(p), "Setup");
  });

  it("the big arrow goes back, one step at a time", async () => {
    const p = await s.open("/#about");
    await p.click("#back");
    await wait(p);
    assert.equal(hash(p), "#card");
    await p.click("#back");
    await wait(p);
    assert.ok(await p.isVisible("#start") && !await p.isVisible("#back"));
  });

  it("every window shows the text of the page", async () => {
    const p = await s.open("/#card");
    for (const id of ["about", "setup", "github", "videos", "tiktok", "instagram", "discord", "email"]) {
      await p.evaluate((h) => { location.hash = h; }, id);
      await wait(p, 900);
      const [shown, written] = await p.evaluate((h) => {
        const flat = (n) => n.textContent.replace(/\s+/g, ""), q = document.querySelector(`#plain [data-file="${h}"]`).cloneNode(true);
        q.firstElementChild.remove();
        return [flat(document.querySelector("#file .body")), flat(q)];
      }, id);
      assert.equal(shown, written, id);
    }
    assert.deepEqual(await p.problems(), []);
  });

  it("Setup lights the part, Email copies the address", async () => {
    const p = await s.open("/#setup");
    await p.hover('[data-part="gpu"]');
    assert.equal(await p.locator(".body .on").textContent(), "GraphicsRX 9070 XT");
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await p.evaluate(() => { location.hash = "email"; });
    await wait(p);
    await p.click(".body .copy");
    await wait(p);
    assert.equal(await p.textContent(".body .copy"), "Copied");
  });

  it("Videos lists the real ones, and only TikTok links", async () => {
    const p = await s.open("/");
    await p.route("**/videos.json", (r) => r.fulfill({ json: [
      { url: "https://www.tiktok.com/@yupbash/video/1", title: "<b>First</b>" }, { url: "javascript:alert(1)", title: "no" }] }));
    await p.evaluate(() => { location.hash = "videos"; });
    await p.waitForSelector(".links a");
    assert.deepEqual(await p.locator(".links a").allTextContents(), ["<b>First</b>"]);
  });

  it("old addresses still lead somewhere", async () => {
    for (const [from, to] of [["/#socials", "#files"], ["/#faq", "#file"], ["/#geng-fi", "#file"], ["/#nothing", "#files"]]) {
      const p = await s.open(from);
      assert.ok(await p.isVisible(to === "#file" ? "#file .panel" : "#files button"), from);
    }
  });

  it("the TV look is off, and remembered once on", async () => {
    const p = await s.open("/"), on = () => p.evaluate(() => document.body.classList.contains("tv"));
    assert.equal(await on(), false);
    await p.click("#tvb");
    await p.reload();
    await wait(p);
    assert.equal(await on(), true);
  });

  it("sound is on, starts with the first key or tap, and stays off once turned off", async () => {
    for (const o of [{}, PHONE]) {
      const p = await s.open("/", o), snd = () => p.textContent("#snd"), state = () => p.evaluate(() => BASH.sound());
      assert.equal(await snd(), "Sound on");
      assert.equal(await p.getAttribute("#snd", "aria-pressed"), "true");
      assert.equal(await state(), null, "nothing before the first gesture");
      if (o === PHONE) await p.touchscreen.tap(195, 300);
      else await p.keyboard.press("ArrowUp");
      await p.waitForFunction(() => BASH.sound() === "running");
      await p.click("#snd");
      assert.equal(await snd(), "Sound off");
      await p.reload();
      await wait(p);
      assert.equal(await snd(), "Sound off");
      await p.click("#start");
      assert.equal(await state(), null, "off is off");
      await p.click("#snd");
      assert.equal(await snd(), "Sound on");
      await p.waitForFunction(() => BASH.sound() === "running");
      assert.deepEqual(await p.problems(), []);
    }
  });

  it("phone: tap to open, arrow to go back, nothing sticks out", async () => {
    const p = await s.open("/", PHONE);
    await p.tap("#start");
    await wait(p, 600);
    await p.tap("#files button:nth-child(3)");
    await wait(p, 600);
    assert.equal(hash(p), "#github");
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    await p.tap("#back");
    await wait(p);
    assert.equal(hash(p), "#card");
    assert.deepEqual(await p.problems(), []);
  });

  it("windows fit on every screen size", async () => {
    for (const [width, height] of [[1920, 1080], [1280, 720], [820, 1180], [844, 390], [360, 640]]) {
      const p = await s.open("/#setup", { viewport: { width, height } });
      for (const h of ["setup", "about", "mines"]) {
        await p.evaluate((x) => { location.hash = x; }, h);
        await wait(p, 500);
        assert.ok(await p.evaluate(() => {
          const r = document.querySelector("#file .panel").getBoundingClientRect();
          return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
        }), `${h} at ${width}x${height}`);
      }
      await p.context().close();
    }
  });

  it("reduced motion: the picture is still", async () => {
    const p = await s.open("/#card", { reducedMotion: "reduce" });
    await wait(p, 500);
    const a = await p.screenshot();
    await wait(p, 500);
    assert.ok(a.equals(await p.screenshot()));
  });

  it("the valley follows the hour", async () => {
    const p = await s.open("/"), bright = () => p.evaluate(() => document.body.classList.contains("bright"));
    await p.evaluate(() => BASH.hour(23));
    await wait(p, 1200);
    assert.equal(await bright(), false);
    await p.evaluate(() => BASH.hour(12));
    await wait(p, 1200);
    assert.equal(await bright(), true);
  });

  it("every 3D shape is complete", async () => {
    const p = await s.open("/");
    assert.equal(await p.evaluate(() => (K3.bad || []).length), 0);
  });
});
