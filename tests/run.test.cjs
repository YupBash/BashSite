/* Drop in: tricks from the keyboard and by touch, rails, crash, scores. */
const { describe, it } = require("node:test"), assert = require("node:assert/strict");
const { site, hash, PHONE } = require("./helper.cjs");
const s = site();

/* In the page: K() sends a key, jump() takes off with a given strength and plays steps [condition, action]. */
const TOOLS = () => {
  window.K = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { key: code === "Space" ? " " : code, code, bubbles: true, cancelable: true }));
  window.empty = () => { const R = BASH.run(); R.obs.length = 0; R.next = R.e = 1e9; return R; };
  window.say = () => document.querySelector("#say").innerText.replace(/\n+/g, " ");
  window.jump = (power, steps) => new Promise((done) => {
    const R = empty(), before = R.pts;
    K("keydown", "Space");
    K("keyup", "Space");
    R.vy = power;
    let i = 0;
    const id = setInterval(() => {
      if (steps[i] && steps[i][0](R)) steps[i++][1]();
      if (R.air && !R.dead) return;
      clearInterval(id);
      setTimeout(() => done({ say: say(), points: R.pts - before, dead: !!R.dead }), 60);
    }, 8);
  });
};
const now = "()=>1", down = (k) => `[${now},()=>K("keydown","${k}")]`, up = (k, when = now) => `[${when},()=>K("keyup","${k}")]`;
const spin = (n) => `R=>Math.abs(R.spin)>${n}`, held = (g) => `R=>(R.held["${g}"]||0)>25`;
const TRICKS = [
  [/^Backside 360/, .24, [down("ArrowRight"), up("ArrowRight", spin(5.7))]],
  [/^Frontside 720/, .3, [down("ArrowLeft"), up("ArrowLeft", spin(12))]],
  [/^Backflip/, .24, [down("ArrowDown"), up("ArrowDown", "R=>R.flip>5.7")]],
  [/^Double frontflip/, .32, [down("ArrowUp"), up("ArrowUp", "R=>R.flip<-12")]],
  [/^Cork 540/, .3, [down("ArrowDown"), down("ArrowRight"), up("ArrowRight", spin(5.6)), up("ArrowDown", "R=>R.flip>5.7")]],
  [/^Indy/, .22, [down("Space"), up("Space", held("Indy"))]],
  [/^Method/, .26, [down("Space"), down("ArrowDown"), down("ArrowLeft"), up("Space", held("Method"))]],
];
const ride = async (o) => { const p = await s.open("/#drop-in", o); await p.evaluate(TOOLS); return p; };
const jump = (p, power, steps) => p.evaluate(`jump(${power},[${steps}])`);

describe("drop in", { concurrency: 5 }, () => {
  for (const [name, power, steps] of TRICKS) {
    it("trick " + name.source, async () => {
      const p = await ride(), r = await jump(p, power, steps);
      assert.match(r.say, name);
      assert.ok(r.points > 0 && !r.dead);
      assert.deepEqual(await p.problems(), []);
    });
  }

  it("landing upside down is a crash", async () => {
    const r = await jump(await ride(), .2, [down("ArrowDown")]);
    assert.ok(r.dead);
  });

  it("tricks in a row multiply", async () => {
    const p = await ride();
    await jump(p, .24, [down("ArrowRight"), up("ArrowRight", spin(5.7))]);
    assert.match((await jump(p, .24, [down("ArrowDown"), up("ArrowDown", "R=>R.flip>5.7")])).say, /x2/);
  });

  it("rail: ride on, turn, come off clean", async () => {
    const p = await ride();
    /* in the page, so that a slow computer cannot press the key after the end of the rail */
    await p.evaluate(() => new Promise((done) => {
      const R = empty();
      let on = false;
      R.obs.push({ k: "rail0", x: R.x, s: R.d + 7, y: 1, top: 1, z: 1, r: 0, b: 0, len: 10 });
      const id = setInterval(() => {
        if (!on && R.rail && R.rd > 1.5) { on = true; K("keydown", "ArrowRight"); }
        if (!on || R.rail || R.air) return;
        clearInterval(id);
        K("keyup", "ArrowRight");
        done();
      }, 8);
    }));
    assert.match(await p.evaluate(() => say()), /Boardslide/);
  });

  it("crash: result, best score, trick book, ride again", async () => {
    const p = await ride();
    await jump(p, .24, [down("ArrowRight"), up("ArrowRight", spin(5.7))]);
    await p.evaluate(() => { const R = BASH.run(); R.obs.push({ k: "tree", x: R.x, s: R.d + 3, y: 0, z: 1.5, r: 0, b: 0 }); });
    await p.waitForSelector("#over:not([hidden])");
    const score = await p.textContent("#score");
    assert.equal(await p.evaluate(() => localStorage.getItem("bash_run_best")), score);
    assert.ok((await p.textContent("#res")).startsWith(score + " points"));
    await p.keyboard.press("ArrowRight"); // Race my ghost
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    assert.equal(await p.textContent("#book .got"), "360");
    await p.click("#again");
    assert.ok(!await p.evaluate(() => BASH.run().dead));
    await p.keyboard.press("Backspace");
    await p.waitForTimeout(300);
    assert.equal(hash(p), "#slot2");
    assert.equal(await p.textContent("#info h2"), "Drop in");
  });

  it("the slope can be ridden: a simple robot goes far", async () => {
    const p = await ride();
    const d = await p.evaluate(() => new Promise((done) => {
      const press = { l: 0, r: 0 }, set = (k, code, v) => { if (press[k] !== v) { press[k] = v; K(v ? "keydown" : "keyup", code); } }, t0 = performance.now();
      const id = setInterval(() => {
        const R = BASH.run();
        if (R.dead || performance.now() - t0 > 24000) { clearInterval(id); return done(R.d); }
        let best = 0, cost = 1e9;
        for (let x = -9; x <= 9; x += .6) {
          let c = Math.abs(x - R.x) * .5 + Math.abs(x) * .05;
          for (const o of R.obs) {
            const ds = o.s - R.d;
            if (/tree|rock/.test(o.k) && ds > -.5 && ds < 20) c += Math.max(0, 2.1 - Math.abs(o.x - x)) * 30 / (2 + ds);
          }
          if (c < cost) { cost = c; best = x; }
        }
        set("l", "ArrowLeft", !R.air && best < R.x - .35 ? 1 : 0);
        set("r", "ArrowRight", !R.air && best > R.x + .35 ? 1 : 0);
      }, 16);
    }));
    assert.ok(d > 200, "only " + Math.round(d) + " m");
  });
});

describe("drop in, by touch", { concurrency: 5 }, () => {
  const phone = async () => {
    const p = await ride(PHONE), cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => empty());
    p.touch = (type, ...pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y, id = 0]) => ({ x, y, id })) });
    p.swipe = async (dy) => {
      await p.touch("touchStart", [200, 480]);
      await p.touch("touchMove", [200, 480 + dy / 2]);
      await p.touch("touchMove", [200, 480 + dy]);
      await p.touch("touchEnd");
    };
    p.takeOff = async (power) => { await p.swipe(-90); await p.evaluate((v) => { BASH.run().vy = v; }, power); };
    p.landed = async () => { await p.waitForFunction(() => !BASH.run().air); await p.waitForTimeout(80); return p.evaluate(() => say()); };
    return p;
  };
  it("one swipe is one flip", async () => {
    const p = await phone();
    await p.takeOff(.24);
    await p.swipe(90);
    assert.match(await p.landed(), /^Backflip/);
  });
  it("holding a side spins", async () => {
    const p = await phone();
    await p.takeOff(.24);
    await p.touch("touchStart", [330, 500]);
    await p.waitForFunction(() => Math.abs(BASH.run().spin) > 5.6);
    await p.touch("touchEnd");
    assert.match(await p.landed(), /^Backside 360/);
  });
  it("a second finger grabs", async () => {
    const p = await phone();
    await p.takeOff(.24);
    await p.touch("touchStart", [80, 500, 0]);
    await p.touch("touchStart", [80, 500, 0], [300, 500, 1]);
    await p.touch("touchMove", [80, 500, 0], [300, 440, 1]);
    await p.waitForTimeout(650);
    await p.touch("touchEnd");
    assert.match(await p.landed(), /Nose grab/);
  });
  /* a thumb with exact timing, made in the page: down at x, resting, then a flick of n pixels up; it stays down or lifts */
  const thumb = (p, o) => p.evaluate(({ x, rest = 0, flick = 0, stay, ms }) => new Promise((done) => {
    const c = document.querySelector("#gl"), R = empty(), out = { off: 0, spin: 0 }, t0 = performance.now();
    const send = (type, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "touch", clientX: x, clientY: y, bubbles: true, cancelable: true }));
    Object.assign(R, { x: 0, vx: 0, cx: 0, v: .4 });
    send("pointerdown", 600);
    let ended = !flick;
    (function f() {
      const t = performance.now() - t0;
      if (t > rest && !ended) {
        const k = Math.min(1, (t - rest) / 120);
        send("pointermove", 600 - flick * k);
        if (k === 1) { ended = true; if (!stay) send("pointerup", 600 - flick); }
      }
      if (R.air) out.jumped = 1;
      if (t > 300 && out.x300 === undefined) out.x300 = R.x;
      /* where the board is on the screen: 0 the middle, 1 the edge */
      out.off = Math.max(out.off, Math.abs(BASH.boardAt()));
      out.spin = Math.max(out.spin, Math.abs(R.spin));
      if (t < ms) return requestAnimationFrame(f);
      send("pointerup", 600);
      done({ ...out, x: R.x });
    })();
  }), o);
  it("a held thumb steers gently, more so near the middle, and the board stays on the screen", async () => {
    const [a, b, c] = await Promise.all([phone(), phone(), phone()]);
    const [edge, middle, tap] = await Promise.all([thumb(a, { x: 370, ms: 2500 }), thumb(b, { x: 220, ms: 700 }), thumb(c, { x: 370, flick: 1, ms: 700 })]);
    assert.ok(edge.off < .75, "the board went to " + edge.off.toFixed(2));
    assert.ok(edge.x300 > .3 && edge.x300 < 1.5, "after 0.3 s: " + edge.x300.toFixed(2));
    assert.ok(edge.x > 6, "one can still cross the slope: " + edge.x.toFixed(2));
    assert.ok(middle.x300 < edge.x300 * .6, middle.x300.toFixed(2) + " against " + edge.x300.toFixed(2));
    assert.ok(tap.x < .8, "a short tap moved it by " + tap.x.toFixed(2));
  });
  it("a flick up jumps straight, and a thumb left on the glass does not spin the board", async () => {
    const [a, b] = await Promise.all([phone(), phone()]);
    const [lift, stay] = await Promise.all([thumb(a, { x: 300, flick: 90, ms: 800 }), thumb(b, { x: 300, flick: 90, stay: 1, ms: 800 })]);
    for (const r of [lift, stay]) {
      assert.ok(r.jumped, "it jumps");
      assert.ok(Math.abs(r.x) < .6, "it drifted by " + r.x.toFixed(2));
      assert.ok(r.spin < .3, "it spun by " + r.spin.toFixed(2));
    }
  });
  it("after a jump, sliding the same thumb sideways spins", async () => {
    const p = await phone();
    await p.touch("touchStart", [200, 560]);
    for (const y of [520, 480, 440]) await p.touch("touchMove", [200, y]);
    await p.waitForFunction(() => BASH.run().air);
    await p.evaluate(() => { BASH.run().vy = .24; });
    for (const x of [230, 260, 300]) await p.touch("touchMove", [x, 440]);
    await p.waitForFunction(() => BASH.run().spin < -2);
    /* from the same place, back to the left: the other way round, wherever the thumb is on the screen */
    await p.waitForFunction(() => !BASH.run().air);
    await p.evaluate(() => { BASH.run().vx = 0; });
    for (const y of [400, 360, 320]) await p.touch("touchMove", [300, y]);
    await p.waitForFunction(() => BASH.run().air);
    await p.evaluate(() => { BASH.run().vy = .24; });
    for (const x of [270, 250, 240]) await p.touch("touchMove", [x, 320]);
    await p.waitForFunction(() => BASH.run().spin > 1.5);
    await p.touch("touchEnd");
  });
  it("a long press selects nothing, in every part of the game", async () => {
    const p = await phone();
    const r = await p.evaluate(() => {
      const css = ["#gl", "#hud", "#score", "#tip", "#keys", "#snd", "#back", "#say"].map((q) => getComputedStyle(document.querySelector(q)).userSelect);
      const e = new Event("touchstart", { bubbles: true, cancelable: true });
      document.querySelector("#gl").dispatchEvent(e);
      return { css, stopped: e.defaultPrevented };
    });
    assert.deepEqual([...new Set(r.css)], ["none"]);
    assert.ok(r.stopped, "the browser must not start its own long press");
    await p.goto(s.url + "/#about");
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector("#file .body p:last-of-type")).userSelect), "text", "the files can still be copied");
  });
  it("hold to turn, flick to jump, but a drifting thumb does not jump", async () => {
    const p = await phone();
    await p.touch("touchStart", [330, 600]);
    await p.waitForTimeout(400);
    assert.ok(await p.evaluate(() => BASH.run().x) > .5);
    for (let i = 1; i < 12; i++) { await p.touch("touchMove", [330, 600 - i * 6]); await p.waitForTimeout(70); }
    assert.ok(!await p.evaluate(() => BASH.run().air));
    await p.waitForTimeout(300);
    await p.touch("touchMove", [330, 450]);
    await p.waitForTimeout(100);
    assert.ok(await p.evaluate(() => BASH.run().air));
  });
});
