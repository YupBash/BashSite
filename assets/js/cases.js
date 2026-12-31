/* BASH Addiction, the simulator behind the damaged file.
   First the rules (odds, prices, saves), then the screens. Everything stays in the visitor's browser. */
(function () {
  "use strict";
  if (!document.createElement("canvas").getContext("webgl")) {
    document.body.classList.add("nogl");
    return;
  }
  const CASE_RARITY_ORDER = ["Mil-Spec Grade", "Restricted", "Classified", "Covert", "Extraordinary"];
  const CASE_RARITY_WEIGHTS = {
    "Mil-Spec Grade": 79.92,
    "Restricted": 15.98,
    "Classified": 3.2,
    "Covert": 0.64,
    "Extraordinary": 0.26,
  };
  const CAPSULE_RARITY_ORDER = ["High Grade", "Remarkable", "Exotic", "Extraordinary"];
  const CAPSULE_RARITY_WEIGHTS = {
    "High Grade": 80,
    "Remarkable": 16,
    "Exotic": 3.2,
    "Extraordinary": 0.8,
  };
  const WEARS = ["Factory New", "Minimal Wear", "Field-Tested", "Well-Worn", "Battle-Scarred"];
  const WEAR_RANGES = {
    "Factory New": [0.00, 0.07],
    "Minimal Wear": [0.07, 0.15],
    "Field-Tested": [0.15, 0.38],
    "Well-Worn": [0.38, 0.45],
    "Battle-Scarred": [0.45, 1.00],
  };
  const INV_KEY = "cs2sim_inventory";
  const BAL_KEY = "cs2sim_balance";
  const STARTER_BALANCE = 10;

  // ==================================================================
  // sound effects — synthesized with Web Audio API, no audio files
  // ==================================================================
  const SFX_KEY = "cs2sim_sfx_muted";
  let sfxMuted = localStorage.getItem(SFX_KEY) === "1";
  let audioCtx = null;

  function getAudioCtx() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(ctx, { freq, start = 0, dur, type = "sine", peak = 0.15, freqEnd = null }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const t0 = ctx.currentTime + start;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd != null) osc.frequency.linearRampToValueAtTime(freqEnd, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playSpinStart() {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 220, freqEnd: 520, dur: 0.18, type: "triangle", peak: 0.12 });
  }

  function playLand(isRareDrop) {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 160, dur: 0.14, type: "sine", peak: 0.22 });
    tone(ctx, { freq: 900, start: 0.02, dur: 0.05, type: "square", peak: 0.06 });
    if (isRareDrop) {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((f, i) => {
        tone(ctx, { freq: f, start: 0.1 + i * 0.09, dur: 0.16, type: "sine", peak: 0.16 });
      });
    }
  }

  // Big moment sound: low boom, rising sweep, then a chord (tier 2 = ★, tier 1 = Covert).
  function playLegendary(tier) {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 90, freqEnd: 40, dur: 0.6, type: "sine", peak: 0.35 });
    tone(ctx, { freq: 300, freqEnd: tier === 2 ? 1400 : 900, dur: 0.45, type: "sawtooth", peak: 0.05 });
    const chord = tier === 2 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25];
    chord.forEach((f, i) => {
      tone(ctx, { freq: f, start: 0.35 + i * 0.07, dur: 1.1, type: "triangle", peak: 0.09 });
    });
  }

  function playClickCoin() {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 1000, freqEnd: 1400, dur: 0.05, type: "square", peak: 0.07 });
  }

  function playTick() {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 700, dur: 0.028, type: "square", peak: 0.05 });
  }

  function playSell() {
    if (sfxMuted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    tone(ctx, { freq: 700, dur: 0.08, type: "triangle", peak: 0.15 });
    tone(ctx, { freq: 1050, start: 0.07, dur: 0.12, type: "triangle", peak: 0.15 });
  }

  // stats + achievements
  // ==================================================================
  const STATS_KEY = "cs2sim_stats";
  const ACH_KEY = "cs2sim_achievements";

  let stats = {
    casesOpened: 0,
    knivesFound: 0,
    highestDropValue: 0,
    itemsSold: 0,
    battlesWon: 0,
    battlesPlayed: 0,
    tradeUpsDone: 0,
    minesPlayed: 0,
    minesWon: 0,
  };
  function loadStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY));
      if (raw) stats = Object.assign({}, stats, raw);
    } catch (e) {}
  }
  function saveStats() {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
  }

  let unlockedAchievements = [];
  function loadAchievements() {
    try {
      const raw = JSON.parse(localStorage.getItem(ACH_KEY));
      if (Array.isArray(raw)) unlockedAchievements = raw;
    } catch (e) {}
  }
  function saveAchievements() {
    try {
      localStorage.setItem(ACH_KEY, JSON.stringify(unlockedAchievements));
    } catch (e) {}
  }

  const ACHIEVEMENTS = [
    { id: "first-blood", name: "First Blood", desc: "Open your first case.", check: (s) => s.casesOpened >= 1 },
    { id: "getting-lucky", name: "Getting Lucky", desc: "Pull your first knife or glove.", check: (s) => s.knivesFound >= 1 },
    { id: "high-roller", name: "High Roller", desc: "Pull a single item worth $1,000+.", check: (s) => s.highestDropValue >= 1000 },
    { id: "whale", name: "Whale", desc: "Pull a single item worth $5,000+.", check: (s) => s.highestDropValue >= 5000 },
    { id: "cant-stop", name: "Can't Stop", desc: "Open 50 cases.", check: (s) => s.casesOpened >= 50 },
    { id: "degenerate", name: "Degenerate", desc: "Open 250 cases.", check: (s) => s.casesOpened >= 250 },
    { id: "rock-bottom", name: "Rock Bottom", desc: "Sell 100 items.", check: (s) => s.itemsSold >= 100 },
    { id: "warlord", name: "Warlord", desc: "Win 10 case battles.", check: (s) => s.battlesWon >= 10 },
    { id: "upgrade-complete", name: "Upgrade Complete", desc: "Complete your first trade-up contract.", check: (s) => s.tradeUpsDone >= 1 },
    { id: "loyal-customer", name: "Loyal Customer", desc: "Reach a 7-day daily case streak.", check: (s, d) => (d ? d.streak : 0) >= 7 },
    { id: "calculated-risk", name: "Calculated Risk", desc: "Cash out your first Mines round.", check: (s) => s.minesWon >= 1 },
    { id: "bomb-proof", name: "Bomb Proof", desc: "Win 25 Mines rounds.", check: (s) => s.minesWon >= 25 },
  ];

  function checkAchievements() {
    const daily = getDailyState();
    ACHIEVEMENTS.forEach((a) => {
      if (unlockedAchievements.includes(a.id)) return;
      if (a.check(stats, daily)) {
        unlockedAchievements.push(a.id);
        showToast("Award unlocked: " + a.name);
      }
    });
    saveAchievements();
  }

  function recordObtainedItem(item) {
    if (isRare(item)) stats.knivesFound++;
    const price = dropPrice(item);
    if (price != null && price > stats.highestDropValue) stats.highestDropValue = price;
    saveStats();
    checkAchievements();
  }

  const DAILY_KEY = "cs2sim_daily";
  let dailyState = { lastClaim: 0, streak: 0 };
  function loadDailyState() {
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_KEY));
      if (raw) dailyState = Object.assign({ lastClaim: 0, streak: 0 }, raw);
    } catch (e) {}
  }
  function saveDailyState() {
    try {
      localStorage.setItem(DAILY_KEY, JSON.stringify(dailyState));
    } catch (e) {}
  }
  function getDailyState() {
    return dailyState;
  }
  function isSameDay(a, b) {
    const da = new Date(a), db = new Date(b);
    return da.toDateString() === db.toDateString();
  }
  function canClaimDaily() {
    if (!dailyState.lastClaim) return true;
    return !isSameDay(dailyState.lastClaim, Date.now());
  }
  function claimDailyStreak() {
    const now = Date.now();
    const oneDayAgo = now - 26 * 3600 * 1000; // generous grace window so "every 24h" doesn't punish being a bit late
    if (dailyState.lastClaim && dailyState.lastClaim >= oneDayAgo) {
      dailyState.streak += 1;
    } else {
      dailyState.streak = 1;
    }
    dailyState.lastClaim = now;
    saveDailyState();
    checkAchievements();
  }

  let dailyCase = null;
  function ensureDailyCase() {
    if (dailyCase || !CASES.length) return dailyCase;
    const real = CASES.filter((c) => c.kind === "case");
    const base = real.slice().sort((a, b) => (casePrice(a) || 0) - (casePrice(b) || 0))[0];
    if (!base) return null;
    dailyCase = {
      id: "daily-free-case",
      name: "Daily Free Case",
      image: base.image,
      kind: "case",
      date: "2026/01/01",
      contains: base.contains,
      rare: base.rare,
    };
    return dailyCase;
  }
  function isDailyCase(c) {
    return !!c && c.id === "daily-free-case";
  }

  function fmtCountdown(ms) {
    ms = Math.max(0, ms);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function nextClaimAt() {
    if (!dailyState.lastClaim) return Date.now();
    const d = new Date(dailyState.lastClaim);
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }

  let CASES = [];
  let PRICES = { cases: {}, items: {}, stickers: {} };
  let currentCase = null;
  let spinning = false;

  function rarityOrderFor(c) {
    return c.kind === "capsule" ? CAPSULE_RARITY_ORDER : CASE_RARITY_ORDER;
  }
  function rarityWeightsFor(c) {
    if (c.rarityWeights) return c.rarityWeights;
    return c.kind === "capsule" ? CAPSULE_RARITY_WEIGHTS : CASE_RARITY_WEIGHTS;
  }

  function fmtPrice(v) {
    return (v == null) ? null : "$" + v.toFixed(2);
  }
  function fmtCompact(n) {
    const sign = n < 0 ? "-" : "";
    n = Math.abs(n);
    if (n < 1000) return sign + n.toFixed(2);
    const units = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    let u = -1, v = n;
    while (v >= 1000 && u < units.length - 1) {
      v /= 1000;
      u++;
    }
    return sign + v.toFixed(2) + units[u];
  }
  function casePrice(c) {
    const p = PRICES.cases[c.id];
    return typeof p === "number" ? p : null;
  }
  // real CS2 requires a separate $2.50 key to open a case - that key fee is most of
  // Valve's actual house edge, and it was missing from this sim entirely (every case
  // was priced as just the box, which made most of them a mathematically good bet).
  const KEY_COST = 2.50;
  function keyRequired(c) {
    return c.kind === "case" && !isDailyCase(c);
  }
  function totalOpenCost(c) {
    const p = casePrice(c);
    if (p == null) return null;
    return p + (keyRequired(c) ? KEY_COST : 0);
  }
  function itemWearPrices(name) {
    return PRICES.items[name] || null;
  }
  function itemPriceRange(name) {
    const wp = itemWearPrices(name);
    if (!wp) return null;
    const vals = Object.values(wp);
    if (!vals.length) return null;
    return [Math.min(...vals), Math.max(...vals)];
  }
  function itemPrice(name, wear) {
    const wp = itemWearPrices(name);
    if (!wp) return null;
    if (wear in wp) return wp[wear];
    // this exact wear isn't traded for this finish (or the item was rolled before
    // pickDrop started respecting available wears) - fall back to the closest wear we do have
    const idx = WEARS.indexOf(wear);
    const available = Object.keys(wp);
    if (!available.length) return null;
    available.sort((a, b) => Math.abs(WEARS.indexOf(a) - idx) - Math.abs(WEARS.indexOf(b) - idx));
    return wp[available[0]];
  }
  function priceRangeLabel(name) {
    const r = itemPriceRange(name);
    if (!r) return "";
    if (r[0] === r[1]) return fmtPrice(r[0]);
    return fmtPrice(r[0]) + " – " + fmtPrice(r[1]);
  }
  function stickerPrice(name) {
    const p = PRICES.stickers[name];
    return (typeof p === "number") ? p : null;
  }
  // price of a specific pool item, given the container kind it belongs to
  function poolItemPriceLabel(it, kind) {
    if (kind === "capsule") {
      const p = stickerPrice(it.name);
      return p != null ? fmtPrice(p) : "";
    }
    return priceRangeLabel(it.name);
  }
  // numeric price for sorting a pool item, cheapest wear first for skins
  function poolItemSortPrice(it, kind) {
    if (kind === "capsule") {
      const p = stickerPrice(it.name);
      return p != null ? p : 0;
    }
    const r = itemPriceRange(it.name);
    return r ? r[0] : 0;
  }
  // price of an actual drop (has .kind set by pickDrop)
  function dropPrice(it) {
    if (it.kind === "capsule") return stickerPrice(it.name);
    return itemPrice(it.name, it.wear);
  }

  function getBalance() {
    let b = parseFloat(localStorage.getItem(BAL_KEY));
    if (isNaN(b)) b = STARTER_BALANCE;
    return b;
  }
  function setBalance(v) {
    v = Math.max(0, v);
    try {
      localStorage.setItem(BAL_KEY, String(v));
    } catch (e) {}
    updateWalletUI();
  }
  function addBalance(delta) {
    setBalance(getBalance() + delta);
  }

  function isRare(it) {
    return it.rarity === "Extraordinary";
  }

  function itemsByRarity(c) {
    const order = rarityOrderFor(c);
    const map = {};
    order.forEach((r) => map[r] = []);
    (c.contains || []).forEach((it) => {
      if (map[it.rarity]) map[it.rarity].push(it);
    });
    (c.rare || []).forEach((it) => {
      if (map["Extraordinary"]) map["Extraordinary"].push(it);
    });
    return map;
  }

  function weightedPickRarity(c) {
    const order = rarityOrderFor(c);
    const weights = rarityWeightsFor(c);
    const total = order.reduce((s, r) => s + weights[r], 0);
    let roll = Math.random() * total;
    for (const r of order) {
      if (roll < weights[r]) return r;
      roll -= weights[r];
    }
    return order[0];
  }

  // uniform pick, unless every item in the pool carries a dropWeight (used by Big Cases,
  // where the item pool IS the whole tier and needs its own internal odds - cheap finishes
  // common, expensive ones rare - instead of every item being equally likely)
  function pickFromPool(pool) {
    const hasWeights = pool.length && pool.every((it) => typeof it.dropWeight === "number");
    if (!hasWeights) return pool[Math.floor(Math.random() * pool.length)];
    const total = pool.reduce((s, it) => s + it.dropWeight, 0);
    let roll = Math.random() * total;
    for (const it of pool) {
      if (roll < it.dropWeight) return it;
      roll -= it.dropWeight;
    }
    return pool[pool.length - 1];
  }

  let pickDropWas = null;
  function pickDrop(c) {
    if (pickDropWas) return pickDropWas(c, rollItemDrop);
    const map = itemsByRarity(c);
    let rarity = weightedPickRarity(c);
    let pool = map[rarity];
    if (!pool || !pool.length) {
      // fall back to whichever tier actually has items, not just the first one in the
      // list - a container (like Big Cases) can have every non-Extraordinary tier empty
      const order = rarityOrderFor(c);
      rarity = order.find((r) => map[r] && map[r].length) || order[0];
      pool = map[rarity];
    }
    const item = pickFromPool(pool);
    if (c.kind === "capsule") {
      return { ...item, kind: "capsule" };
    }
    const wp = itemWearPrices(item.name);
    const availableWears = (wp && Object.keys(wp).length) ? WEARS.filter((w) => w in wp) : WEARS;
    const wear = availableWears[Math.floor(Math.random() * availableWears.length)];
    const range = WEAR_RANGES[wear];
    const float = range[0] + Math.random() * (range[1] - range[0]);
    const seed = Math.floor(Math.random() * 1000) + 1;
    return { ...item, wear, float, seed, kind: "case" };
  }

  function pushInventoryItem(item, meta) {
    let inv = [];
    try {
      inv = JSON.parse(localStorage.getItem(INV_KEY)) || [];
    } catch (e) {}
    inv.unshift({ ...item, ...meta, ts: Date.now() });
    try {
      localStorage.setItem(INV_KEY, JSON.stringify(inv));
    } catch (e) {}
  }
  function saveToInventory(item) {
    pushInventoryItem(item, { caseId: currentCase.id, caseName: currentCase.name });
    stats.casesOpened++;
    recordObtainedItem(item);
  }

  function getInventory() {
    try {
      return JSON.parse(localStorage.getItem(INV_KEY)) || [];
    } catch (e) {
      return [];
    }
  }
  function setInventory(inv) {
    try {
      localStorage.setItem(INV_KEY, JSON.stringify(inv));
    } catch (e) {}
  }

  function tradeupEligible(it) {
    return it.kind !== "capsule" && it.rarity && it.rarity !== "Extraordinary";
  }

  function nextRarityTier(rarity) {
    const idx = CASE_RARITY_ORDER.indexOf(rarity);
    if (idx < 0 || idx >= CASE_RARITY_ORDER.length - 1) return null;
    return CASE_RARITY_ORDER[idx + 1];
  }

  function collectPoolByRarity(rarity) {
    const seen = {};
    CASES.forEach((c) => {
      if (c.kind === "capsule" || isDailyCase(c)) return;
      (c.contains || []).concat(c.rare || []).forEach((it) => {
        if (it.rarity === rarity && !(it.name in seen) && itemWearPrices(it.name)) seen[it.name] = it;
      });
    });
    return Object.values(seen);
  }

  function rollItemDrop(item) {
    const wp = itemWearPrices(item.name);
    const availableWears = (wp && Object.keys(wp).length) ? WEARS.filter((w) => w in wp) : WEARS;
    const wear = availableWears[Math.floor(Math.random() * availableWears.length)];
    const range = WEAR_RANGES[wear];
    const float = range[0] + Math.random() * (range[1] - range[0]);
    const seed = Math.floor(Math.random() * 1000) + 1;
    return { ...item, wear, float, seed, kind: "case" };
  }

  const MINES_SIZE = 4;
  const MINES_BOMBS = 2;
  const MINES_EDGE = 0.95;

  function minesFairMultiplier(safeCount) {
    let m = 1;
    for (let i = 0; i < safeCount; i++) {
      m *= (MINES_SIZE - i) / (MINES_SIZE - i - MINES_BOMBS);
    }
    return m;
  }
  function minesPayoutMultiplier(safeCount) {
    return minesFairMultiplier(safeCount) * MINES_EDGE;
  }

  const CK_KEY = "cs2sim_clicker_v1";

  // cps values intentionally tiny - the clicker is a side trickle, not a way to get rich.
  // Case gambling (with real stakes/odds) is meant to be the actual way to make real money.
  // cps values are tuned so buying every building alone gets you ~1/3 of the way to
  // MAX_CPS - the rest only comes from also buying every global upgrade. Before this,
  // buildings alone already blew past the cap, making every upgrade pointless dead weight.
  // costs tuned so a realistic play session (~6 clicks/sec average + buying buildings as
  // you go) finishes the whole tree in about 20 minutes. Income/caps are untouched, so the
  // clicker still can't outpace gambling - it's just fast to actually finish now.
  const BUILDINGS = [
    { id: "mom-card", name: "Mom's Credit Card", flavor: "She'll never notice.", baseCost: 0.005, cps: 0.00007, color: "#9fb2c9", maxOwned: 10 },
    {
      id: "trading-bot",
      name: "Skin Trading Bot",
      flavor: "Flips knives while you sleep.",
      baseCost: 0.02,
      cps: 0.0014,
      color: "#4b69ff",
      maxOwned: 10,
    },
    {
      id: "case-farm",
      name: "Case Farm",
      flavor: "A warehouse. Just cases. So many cases.",
      baseCost: 0.1,
      cps: 0.011,
      color: "#d32ce6",
      maxOwned: 10,
    },
    {
      id: "gambling-sponsor",
      name: "Gambling Sponsorship",
      flavor: "“It's skins, not gambling.”",
      baseCost: 1.2,
      cps: 0.07,
      color: "#e4ae39",
      maxOwned: 5,
    },
    {
      id: "offshore-ring",
      name: "Offshore Trading Ring",
      flavor: "Definitely legal. Probably.",
      baseCost: 12,
      cps: 0.35,
      color: "#ff5555",
      maxOwned: 5,
    },
    {
      id: "whale-investor",
      name: "Whale Investor",
      flavor: "One guy. Unlimited funds. No questions.",
      baseCost: 33,
      cps: 0.45,
      color: "#ffe066",
      maxOwned: 5,
    },
  ];

  const CLICK_UPGRADES = [
    { id: "better-mouse", name: "Better Mouse", flavor: "+$0.001 per click.", cost: 0.02, type: "click-add", value: 0.001 },
    { id: "rgb-everything", name: "RGB Everything", flavor: "Click value x1.4. It's just faster.", cost: 0.05, type: "click-mult", value: 1.4 },
    { id: "macro-script", name: "“Totally Legit” Macro", flavor: "+$0.01 per click.", cost: 0.15, type: "click-add", value: 0.01 },
    { id: "golden-mouse", name: "Golden Mouse", flavor: "+$0.03 per click.", cost: 1.5, type: "click-add", value: 0.03 },
    { id: "copium-supply", name: "Copium Supply", flavor: "Click value x1.6.", cost: 4, type: "click-mult", value: 1.6 },
  ];

  // global upgrades only affect passive income (cps) now, not click value - they used to
  // multiply both, compounding up to ~2300x and blowing straight through every cap
  const GLOBAL_UPGRADES = [
    { id: "faster-bots", name: "Faster Bots", flavor: "All passive income x1.15.", cost: 0.1, type: "global-mult", value: 1.15 },
    { id: "sponsored-ad", name: "Sponsored by a Shady Site", flavor: "All passive income x1.2.", cost: 2.6, type: "global-mult", value: 1.2 },
    { id: "offshore-account", name: "Offshore Account", flavor: "All passive income x1.25.", cost: 20, type: "global-mult", value: 1.25 },
    { id: "whale-status", name: "Achieve Whale Status", flavor: "All passive income x1.3.", cost: 44, type: "global-mult", value: 1.3 },
  ];

  const ALL_UPGRADES = CLICK_UPGRADES.concat(GLOBAL_UPGRADES);

  let ckState = { owned: {}, upgrades: {}, lifetime: 0, lastTick: Date.now() };

  function loadClickerState() {
    try {
      const raw = JSON.parse(localStorage.getItem(CK_KEY));
      if (raw) ckState = Object.assign({ owned: {}, upgrades: {}, lifetime: 0, lastTick: Date.now() }, raw);
    } catch (e) {}
    BUILDINGS.forEach((b) => {
      if (!(b.id in ckState.owned)) ckState.owned[b.id] = 0;
    });
  }
  function saveClickerState() {
    ckState.lastTick = Date.now();
    try {
      localStorage.setItem(CK_KEY, JSON.stringify(ckState));
    } catch (e) {}
  }

  function fmtBig(n) {
    const sign = n < 0 ? "-" : "";
    n = Math.abs(n);
    // small clicker values (building cps, click upgrades) now go well under a cent -
    // show more decimals there instead of everything rounding down to "$0.00" / "$0.0000"
    if (n > 0 && n < 0.001) return sign + "$" + n.toFixed(6);
    if (n > 0 && n < 1) return sign + "$" + n.toFixed(4);
    if (n < 1000) return sign + "$" + n.toFixed(2);
    const units = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    let u = -1, v = n;
    while (v >= 1000 && u < units.length - 1) {
      v /= 1000;
      u++;
    }
    return sign + "$" + v.toFixed(2) + units[u];
  }

  const MAX_CPS = 10; // idle income hard cap - buildings scaled so full completion lands right at this
  const MAX_CLICK_VALUE = 0.10; // manual clicking was completely uncapped before (could hit ~$3000/click fully upgraded)

  function buildingCost(b, n) {
    return Math.ceil(b.baseCost * Math.pow(1.15, n));
  }
  function roomLeft(b) {
    return Math.max(0, (b.maxOwned || Infinity) - (ckState.owned[b.id] || 0));
  }
  function buildingCostForAmount(b, amount) {
    const owned = ckState.owned[b.id] || 0;
    amount = Math.min(amount, roomLeft(b));
    let total = 0;
    for (let i = 0; i < amount; i++) total += buildingCost(b, owned + i);
    return total;
  }
  function maxAffordable(b) {
    const owned = ckState.owned[b.id] || 0;
    const bal = getBalance();
    const cap = roomLeft(b);
    let n = 0, cost = 0;
    while (n < cap) {
      const next = buildingCost(b, owned + n);
      if (cost + next > bal) break;
      cost += next;
      n++;
    }
    return { n, cost };
  }

  function currentCps() {
    let base = 0;
    BUILDINGS.forEach((b) => {
      base += (ckState.owned[b.id] || 0) * b.cps;
    });
    let mult = 1;
    GLOBAL_UPGRADES.forEach((u) => {
      if (ckState.upgrades[u.id]) mult *= u.value;
    });
    return Math.min(base * mult, MAX_CPS);
  }
  function currentClickValue() {
    // global upgrades no longer apply here - click value is governed only by CLICK_UPGRADES,
    // so its own full-completion point lands at MAX_CLICK_VALUE instead of blowing past it
    let add = 0.001, mult = 1;
    CLICK_UPGRADES.forEach((u) => {
      if (!ckState.upgrades[u.id]) return;
      if (u.type === "click-add") add += u.value;
      if (u.type === "click-mult") mult *= u.value;
    });
    return Math.min(add * mult, MAX_CLICK_VALUE);
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    const lines = [];
    words.forEach((word) => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    const startY = y - (lines.length - 1) * lineHeight / 2;
    lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
    return lines.length;
  }

  // Steam's CDN doesn't send CORS headers, so its images would taint the canvas. We load them
  // through wsrv.nl (public image proxy that adds CORS) and fall back to a rarity medallion
  // if that fails or is slow.
  function loadImage(src, cors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (cors) img.crossOrigin = "anonymous";
      const timer = setTimeout(() => reject(new Error("timeout")), 5000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error("load failed"));
      };
      img.src = src;
    });
  }
  function proxiedImageUrl(src) {
    return "https://wsrv.nl/?url=" + encodeURIComponent(src) + "&w=900&output=png";
  }

  async function buildShareCanvas(item) {
    const w = 1080, h = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const color = item.color || "#4b69ff";
    const tier = legendTier(item);
    try {
      await document.fonts.load("64px DotGothic16", "BASH ★");
    } catch (e) {}
    const [skin, valley, logo] = await Promise.all([
      item.image ? loadImage(proxiedImageUrl(item.image), true).catch(() => null) : null,
      loadImage("/assets/valley.webp", false).catch(() => null),
      loadImage("/assets/logo.png", false).catch(() => null),
    ]);
    const text = (s, size, y, fill) => {
      ctx.font = size + "px DotGothic16, monospace";
      ctx.fillStyle = "#0b0d10";
      ctx.fillText(s, w / 2 + size / 12, y + size / 12);
      ctx.fillStyle = fill;
      ctx.fillText(s, w / 2, y);
    };

    // the valley, in big pixels, with the sky filled above it
    ctx.fillStyle = "#0b0d10";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    if (valley) {
      const k = Math.max(w / valley.width, h * .62 / valley.height);
      ctx.drawImage(valley, w / 2 - valley.width * k / 2, h - valley.height * k, valley.width * k, valley.height * k);
      const sky = ctx.getImageData(4, Math.max(0, Math.round(h - valley.height * k)) + 4, 1, 1).data;
      ctx.fillStyle = `rgb(${sky[0]},${sky[1]},${sky[2]})`;
      ctx.fillRect(0, 0, w, h - valley.height * k);
    }
    if (tier > 0) {
      ctx.save();
      ctx.translate(w / 2, 820);
      ctx.globalAlpha = tier === 2 ? .2 : .12;
      ctx.fillStyle = color;
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI * 2 / 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-100, -1500);
        ctx.lineTo(100, -1500);
        ctx.fill();
      }
      ctx.restore();
    }

    // header
    ctx.textAlign = "center";
    if (logo) ctx.drawImage(logo, w / 2 - logo.width * 4.5, 110, logo.width * 9, logo.height * 9);
    text("Addiction", 76, 390, "#8fd3ff");
    if (tier > 0) text(tier === 2 ? "Legendary drop" : "Covert drop", 96, 520, color);

    // the skin, in a window
    ctx.fillStyle = "#0b0d10";
    ctx.fillRect(90, 570, 900, 560);
    ctx.fillStyle = color + "40";
    ctx.fillRect(90, 570, 900, 560);
    ctx.strokeStyle = "#6b7480";
    ctx.lineWidth = 8;
    ctx.strokeRect(74, 554, 932, 592);
    ctx.strokeRect(94, 574, 892, 552);
    ctx.fillStyle = color;
    ctx.fillRect(98, 1100, 884, 22);
    if (skin) {
      const k = Math.min(800 / skin.width, 470 / skin.height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(skin, w / 2 - skin.width * k / 2, 838 - skin.height * k / 2, skin.width * k, skin.height * k);
    } else text(isRare(item) ? "★" : "◆", 240, 920, color);

    // text
    ctx.font = "64px DotGothic16, monospace";
    ctx.fillStyle = "#ffffff";
    const nameLines = wrapCanvasText(ctx, item.name, w / 2, 1250, 940, 74);
    let y = 1250 + (nameLines - 1) * 74 + 72;
    text((isRare(item) ? "★ Rare special item" : item.rarity || "") + (item.wear ? ", " + item.wear : ""), 44, y, color);
    if (typeof item.float === "number") {
      y += 58;
      text("Float " + item.float.toFixed(6), 40, y, "#d9dde3");
    }
    const price = dropPrice(item);
    if (price != null) {
      y += 112;
      text(fmtPrice(price), 100, y, "#8ee08e");
    }
    text("yupbash.vip/cases", 48, h - 100, "#8fd3ff");
    return canvas;
  }

  // Share sheet on phones (straight to TikTok / Instagram stories), download elsewhere.
  async function shareItemImage(item, btn) {
    if (btn) btn.disabled = true;
    try {
      const canvas = await buildShareCanvas(item);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      if (!blob) throw new Error("toBlob failed");
      const file = new File([blob], "bash-addiction-drop.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "BASH Addiction", text: "Look what I pulled on yupbash.vip/cases" });
        } catch (e) {
          if (e.name !== "AbortError") throw e;
        }
      } else {
        const a = document.createElement("a");
        a.download = file.name;
        a.href = URL.createObjectURL(blob);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    } catch (e) {
      console.error("Share failed:", e);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ===== Legendary drop: 2 = knife/glove (★), 1 = Covert, 0 = nothing special =====
  function legendTier(it) {
    if (!it) return 0;
    if (isRare(it)) return 2;
    return it.rarity === "Covert" ? 1 : 0;
  }

  /* ================================================================ the screens */
  const $ = (q) => document.querySelector(q), body = document.body, S = SCENE($("#gl"));
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  const btn = (x, c, f) => {
    const b = el("button", c, x);
    b.onclick = f;
    return b;
  };
  const sum = (L) => L.reduce((a, it) => a + (dropPrice(it) || 0), 0);
  const TINT = JSON.parse(
    '{"crate-4001":"2f3232b2742b","crate-4003":"303232b13c26","crate-4004":"2f3232b1742b","crate-4010":"2f3232b67428","crate-4009":"b58930b58930","crate-4017":"b58930b58930","crate-4018":"b48a31b48a31","crate-4002":"ad4b30ad4b30","crate-4005":"376eb5376eb5","crate-4019":"a8d756a8d756","crate-4029":"b58930b58930","crate-4011":"b58930b58930","crate-4186":"b58930b58930","crate-4061":"b58930b58930","crate-4089":"b58930b58930","crate-4091":"b58930b58930","crate-4138":"b58930b58930","crate-4187":"b58930b58930","crate-4233":"b58930b58930","crate-4236":"b58930b58930","crate-4281":"b58930b58930","crate-4288":"b58930b58930","crate-4351":"b58931b58931","crate-4352":"b58930b58930","crate-4403":"b58931b58931","crate-4471":"b58930b58930","crate-4482":"b58930b58930","crate-4548":"b58930b58930","crate-4598":"b58930b58930","crate-4620":"b58930b58930","crate-4669":"6c54118c7017","crate-4695":"b58930b58930","crate-4698":"b58930b58930","crate-4717":"b48930b48930","crate-4747":"b58930b58930","crate-4790":"b58930b58930","crate-4818":"d2b1acc8968e","crate-4846":"b58930b58930","crate-4880":"b58930b58930","crate-4904":"fccd6fea6b29","crate-7003":"d0652fea6c2a","crate-7007":"d0662fea6c2a","crate-4007":"5433178e5628","crate-4012":"71480febb211","crate-4016":"8f362b8f362b","crate-4020":"b3cbd14c8bad","crate-4021":"b3cbd14c8bad","crate-4090":"b3cad2344c8e","crate-4156":"502d0fd38805","crate-4157":"4f2d0fd38805","crate-4183":"ac7252ac7252","crate-4184":"b2cad1317090","crate-4185":"d4cfcf73a8ca","crate-4109":"b1cad14b8cad","crate-4110":"b1cad14b8cad","crate-4282":"30302d563492","crate-4283":"2e3330b26c0b","crate-4404":"cab2b0ad352b","crate-4405":"c9b0afe94c55","crate-4470":"6a534eb34f33","crate-4547":"d4d3cc0f8a0f","crate-4599":"d2d5ccd09804","crate-4477":"d2cecd904a15","crate-4670":"b19012b19012","crate-4597":"cc9324cc9324","crate-4694":"d0eeedcc772f","crate-4616":"6b522f6c6e0f","crate-4743":"4c152dd52574","crate-4744":"d2cfcccf2973","crate-4745":"d2cfcdce2973","crate-4803":"2b0a0db2ac00","crate-4804":"2b0b0ded0d00","crate-4805":"2c0a0d6b0c14","crate-4746":"caf8f5d26a23","crate-4782":"cad6d8b1902e","crate-4789":"2b332dcd714e","crate-4784":"b3cbd1546795","crate-4879":"b2c9cece4952","crate-4905":"d6d0ceac8e74","crate-7011":"34302bea8d19","crate-7013":"ced4d7ad986e","crate-7015":"aeb2af696c52","crate-7017":"cdd0d50e6f0e","crate-7041":"302d2bf52bac","big-tiger-tooth-family":"2f3232b2742b","big-riptide-knives":"2f3232b2742b","big-premium-knives":"2f3232b2742b","big-shiny-knives":"2f3232b2742b","big-nomad-knives":"2f3232b2742b","big-stiletto":"2f3232b2742b","big-talon-knives":"2f3232b2742b","big-skeleton-knives":"2f3232b2742b","big-m9-bayonet":"2f3232b2742b","big-butterfly":"2f3232b2742b"}',
  );
  /* Steam's pictures, asked small and shown big, so the pixels match the scene */
  const px = (u, w, h) => /\/economy\/image\/[^/]+$/.test(u) ? `${u}/${w}fx${h}f` : u;
  function pic(it, w, h, k) {
    const i = el("img", "px");
    i.alt = "";
    i.loading = "lazy";
    i.width = w * k;
    i.height = h * k;
    i.src = px(it.image, w, h);
    return i;
  }
  const eager = (i) => {
    i.loading = "eager";
    return i;
  };
  const rareName = (it) => it.rarity === "Extraordinary" ? (it.kind === "capsule" ? "Extraordinary sticker" : "Rare special item") : it.rarity;
  const store = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  };

  /* a tile: picture, rarity line, and its name read out below the grid */
  function tile(it, o = {}) {
    const b = btn(null, "tile" + (isRare(it) ? " rare" : ""), o.click);
    b.style.setProperty("--c", it.color || "#4b69ff");
    b.append(pic(it, 60, 45, 1));
    if (o.price) b.append(el("span", "", o.price));
    b.setAttribute("aria-label", it.name + (o.price ? ", " + o.price : ""));
    if (o.say) b.onpointerenter = b.onfocus = () => o.say(it);
    return b;
  }

  /* ---------------------------------------------------------------- places */
  const win = $("#file"), stage = $("#stage"), reels = $("#reels"), info = $("#info");
  let view = "", arg = "", token = 0, held = null, cam = null, sel = 0, bigTier = 0, rayC = "#ffc04d";
  const MENU = [
    ["cases", "Cases", () => `${CASES.length || 94} containers, real odds.`],
    [
      "daily",
      "Daily case",
      () => canClaimDaily() ? "Free, once a day. Today's is waiting." : "Next one in " + fmtCountdown(nextClaimAt() - Date.now()) + ".",
    ],
    ["battle", "Battle", () => "You against a bot. Winner takes everything."],
    ["tradeup", "Trade-up", () => "Ten skins in, a better one out."],
    ["mines", "Mines", () => "Four crates, two bombs."],
    ["inventory", "Inventory", () => {
      const v = getInventory();
      return v.length ? `${v.length} item${v.length > 1 ? "s" : ""}, worth ${fmtPrice(sum(v))}.` : "Empty. Go open something.";
    }],
    ["money", "Money", () => "Broke? Click the coin."],
    ["awards", "Awards", () => `${unlockedAchievements.length} of ${ACHIEVEMENTS.length} unlocked.`],
  ];
  let opened = "";
  function show(title, ...nodes) {
    win.hidden = false;
    const h = $("#file h2"), b = $("#file .body"), p = $("#file .panel");
    h.textContent = "";
    const d = el("i", "", "~/");
    d.append(el("span", "", "addiction/"));
    h.append(d, title);
    b.textContent = "";
    b.append(...nodes);
    b.scrollTop = 0;
    if (opened !== title) {
      opened = title;
      p.style.animation = "none";
      void p.offsetWidth;
      p.style.animation = "";
    }
    setTimeout(refocus);
    return b;
  }
  const put = (q, x) => {
    const e = $(q);
    if (e.textContent !== x) e.textContent = x;
  };
  const say = (n, t) => {
    put("#info h2", n);
    put("#info p", t);
  };
  const clear = () => {
    stage.textContent = "";
    stage.className = "";
    reels.textContent = "";
    reels.hidden = true;
    win.hidden = true;
    win.className = "";
    bigTier = 0;
  };
  let at = null, keyed = false;
  const go = (h) => {
    if (location.hash.slice(1) !== h) location.hash = h;
    route();
  };
  /* with the keyboard, the next thing to press is always at hand */
  function refocus() {
    if (keyed && document.activeElement === body) {
      const b = $("#stage .go:not(:disabled)") || $("#file .block.on") || $("#file .go:not(:disabled)") || $("#file button:not(:disabled)");
      if (b) b.focus({ preventScroll: true });
    }
  }
  function back() {
    if (!view) location.href = "/#slot2";
    else go(view === "case" && arg !== "daily" ? "cases" : "");
  }
  function route() {
    at = location.hash;
    settle();
    token++;
    const was = view;
    [view, arg] = location.hash.slice(1).split("/");
    if (view === "daily") {
      view = "case";
      arg = "daily";
    }
    if (!VIEW[view]) view = arg = "";
    clear();
    body.className = "v-" + (view || "menu") + (body.classList.contains("bright") ? " bright" : "");
    $("#files").hidden = !!view;
    held = null;
    ground = [];
    opened = "";
    $(".hint").textContent = "";
    if (CASES.length || !view) VIEW[view]();
    if (was !== view) playTick();
  }

  /* ---------------------------------------------------------------- 3D things */
  const kits = {}, ID = S.sc(1);
  function lift(h) {
    const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), m = Math.max(...v), k = m < 90 ? 1.2 : Math.min(1.4, 245 / m);
    return "#" + v.map((q) => Math.round(q * k).toString(16).padStart(2, "0")).join("");
  }
  function kit(c) {
    const id = c.id;
    if (kits[id]) return kits[id];
    let t = TINT[c.id] || "b5893016263a", n = 0;
    if (id === "daily-free-case") t = "d8f2ffe8505b";
    for (const k of id) n = n * 31 + k.charCodeAt(0) | 0;
    let a = lift(t.slice(6)), b = lift(t.slice(0, 6));
    if (a === b) a = parseInt(t.slice(2, 4), 16) > 110 ? "#16263a" : "#d8f2ff";
    const m = K3.crate(b, a, c.kind, Math.abs(n));
    return kits[id] = { body: S.buf(m.body.d), lid: S.buf(m.lid.d), hinge: m.hinge, h: m.h, kind: c.kind };
  }
  const OBJ = {},
    COIN = S.buf(K3.coin().d),
    BOMB = S.buf(K3.mineBall.d),
    ARROW = S.buf(K3.arrow.d),
    WORLD = S.buf(K3.world().d),
    LINES = S.buf(K3.lines().d);
  const DISC = S.buf(K3.Mo().drum(0, 0, .5, 0, .01, 10, "#33455f").d);
  MENU.forEach((m) => OBJ[m[0]] = { g: S.buf(K3.sim[m[0]].d), x: 0, y: -4, k: 0, a: Math.random() * 6 });
  function drawCrate(k, m, lid, g) {
    S.mesh(k.body, m, g, .7);
    const h = k.hinge;
    S.mesh(
      k.lid,
      S.mul(
        m,
        S.mul(
          S.tr(h[0], h[1] + (k.kind === "capsule" ? lid * .25 : 0), h[2]),
          S.mul(S.rx(-lid * 1.9), k.kind === "capsule" ? S.tr(0, 0, -h[2]) : ID),
        ),
      ),
      g,
      .9,
    );
  }
  /* crates standing in the snow: {c, x, y, z, s, ry, lid, open, vy, shake, prize} */
  let ground = [];
  function drop(c, x, z, s, ry, wait) {
    const g = { k: kit(c), x, z, s, ry, y: S.reduced ? 0 : 7, vy: 0, lid: 0, open: 0, shake: 0, wait: wait || 0, gx: x, gs: s, up: 0 };
    ground.push(g);
    return g;
  }
  /* coloured snow */
  const bits = [];
  function spray(x, y, z, n, v, col, up, life) {
    if (S.reduced) return;
    for (let i = 0; i < n && bits.length < 900; i++) {
      const a = Math.random() * 6.2832, q = Math.random() * v;
      bits.push({
        x,
        y,
        z,
        u: Math.cos(a) * q,
        v: (up || 0) * (.6 + Math.random() * .7) + Math.random() * v,
        w: Math.sin(a) * q * .5 - .012,
        s: 1 + Math.random() * 2,
        c: col || SNOW,
        l: life || 200,
      });
    }
  }
  const SNOW = "#e8f4ff";
  const rgb = {};
  const col = (h) => rgb[h] = rgb[h] || [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  let quake = 0;

  /* ---------------------------------------------------------------- the menu */
  const VIEW = {};
  function spot(i) {
    const k = S.small ? 2 : 4, h = S.half(), R = 8 / k;
    return [
      (i % k - (k - 1) / 2) * Math.min(S.small ? 2.3 : 2.7, h[0] * 2 / (k + .35)) + (S.small ? 0 : .32),
      ((R - 1) / 2 - Math.floor(i / k)) * (S.small ? 1.4 : 2.45) + (S.small ? .14 : .5),
    ];
  }
  function pick(i) {
    sel = i;
    say(MENU[i][1], MENU[i][2]());
  }
  let mx = -1, my = -1, ptx = 0, pty = 0;
  function layout() {
    const h = S.half(), f = $("#files");
    f.textContent = "";
    MENU.forEach((m, i) => {
      const b = btn(null, "", () => {
          pick(i);
          go(m[0]);
        }),
        p = spot(i);
      b.setAttribute("aria-label", m[1]);
      b.style.cssText = `left:${(p[0] / h[0] * .5 + .5) * S.cw}px;top:${(.5 - p[1] / h[1] * .5) * S.ch}px;width:${S.small ? 40 : 20}vw;height:${
        S.small ? 19 : 33
      }vh`;
      b.onpointermove = (e) => {
        if (e.pointerType === "mouse" && (e.clientX !== mx || e.clientY !== my) && document.activeElement !== b) b.focus({ preventScroll: true });
      };
      b.onfocus = () => {
        if (sel !== i) playTick();
        pick(i);
      };
      f.append(b);
    });
    const A = arrowAt();
    $("#back").style.cssText = `left:${A.l}px;top:${A.t}px;width:${A.p}px;height:${A.p}px`;
  }
  VIEW[""] = () => {
    pick(sel);
    $(".hint").textContent = "Arrows to move, Enter to open";
    if (!S.small && document.activeElement !== body) $("#files").children[sel].focus({ preventScroll: true });
  };

  /* ---------------------------------------------------------------- cases: the memory card manager, one block each */
  let kind = "case", sort = "date-desc", chosen = null;
  const KIND = { case: "Cases", capsule: "Capsules", big: "Big cases" };
  const costLine = (c) => {
    const p = totalOpenCost(c);
    return p == null ? "" : fmtPrice(p) + (keyRequired(c) ? ", key included" : "");
  };
  function sorted(k) {
    const p = (c) => totalOpenCost(c) || 0;
    return CASES.filter((c) => c.kind === k).sort(
      {
        "price-desc": (a, b) => p(b) - p(a),
        "price-asc": (a, b) => p(a) - p(b),
        "name-asc": (a, b) => a.name.localeCompare(b.name),
        "date-asc": (a, b) => (a.date || "").localeCompare(b.date || ""),
        "date-desc": (a, b) => (b.date || "").localeCompare(a.date || ""),
      }[sort],
    );
  }
  function hold(c) {
    if (held && held.c === c) return;
    chosen = c;
    held = { c, k: kit(c), s: 0, ry: -.5, lid: 0 };
    say(c.name, costLine(c));
    playTick();
  }
  function blocks(list, onpick, onopen, now) {
    const g = el("div", "blocks");
    let touch = false;
    list.forEach((c) => {
      const b = btn(null, "block"), i = pic(c, 62, 62, 1);
      b.append(i);
      b.setAttribute("aria-label", c.name + ", " + costLine(c));
      const on = () => {
        g.querySelectorAll(".on").forEach((o) => o.classList.remove("on"));
        b.classList.add("on");
        onpick(c);
      };
      b.onpointerdown = (e) => {
        touch = e.pointerType !== "mouse" && !b.classList.contains("on");
      };
      b.onpointerenter = (e) => {
        if (e.pointerType === "mouse") on();
      };
      b.onfocus = () => {
        if (!touch) on();
      };
      b.onclick = () => {
        if (touch) {
          on();
          touch = false;
        } else {
          on();
          onopen(c);
        }
      };
      if (c === now) b.classList.add("on");
      g.append(b);
    });
    g.onkeydown = (e) => {
      const n = Math.round(g.clientWidth / (g.children[1] ? g.children[1].offsetLeft - g.children[0].offsetLeft || 70 : 70)),
        d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      const t = g.children[[].indexOf.call(g.children, e.target) + d];
      if (t) t.focus();
    };
    return g;
  }
  const tabs = (all, now, f) => {
    const t = el("div", "tabs");
    Object.keys(all).forEach((k) => {
      const b = btn(all[k], "", () => {
        f(k);
      });
      b.setAttribute("aria-pressed", String(k) === String(now));
      t.append(b);
    });
    return t;
  };
  VIEW.cases = () => {
    const list = sorted(kind), s = el("select");
    [["date-desc", "Newest first"], ["date-asc", "Oldest first"], ["price-asc", "Cheapest first"], ["price-desc", "Priciest first"], [
      "name-asc",
      "A to Z",
    ]].forEach(([v, n]) => {
      const o = el("option", "", n);
      o.value = v;
      o.selected = v === sort;
      s.append(o);
    });
    s.setAttribute("aria-label", "Sort");
    s.onchange = () => {
      sort = s.value;
      VIEW.cases();
    };
    const bar = el("div", "line");
    bar.append(
      tabs(KIND, kind, (k) => {
        kind = k;
        chosen = null;
        VIEW.cases();
      }),
      s,
    );
    if (!chosen || chosen.kind !== kind) chosen = list[0];
    const c = chosen;
    held = null;
    hold(c);
    const open = btn("Open this one", "go", () => go("case/" + chosen.id));
    show("cases", bar, blocks(list, hold, (c) => go("case/" + c.id), c), open);
    const on = $(".block.on");
    if (on) on.scrollIntoView({ block: "nearest" });
  };

  /* ---------------------------------------------------------------- one case, standing in the snow */
  let amount = 1;
  const inHalf = () => S.small ? [0, 0, .95] : [-2.25, .2, 1.32];
  function find(id) {
    return id === "daily" ? ensureDailyCase() : CASES.find((c) => c.id === id);
  }
  VIEW.case = () => {
    const c = find(arg);
    if (!c) return go("cases");
    currentCase = c;
    warm(c);
    if (c.kind !== "capsule" && KIND[c.kind] && !isDailyCase(c)) kind = c.kind;
    if (!isDailyCase(c)) chosen = c;
    const p = inHalf();
    drop(c, p[0], p[1], p[2], S.small ? .45 : .55);
    caseWin(c);
  };
  function caseWin(c) {
    const day = isDailyCase(c),
      map = itemsByRarity(c),
      W = rarityWeightsFor(c),
      order = rarityOrderFor(c),
      tot = order.reduce((a, r) => a + (map[r].length ? W[r] : 0), 0);
    const odds = el("div", "odds"), grid = el("div", "tiles"), name = el("p", "said"), act = el("div", "acts2");
    order.forEach((r) => {
      if (!map[r].length) return;
      const s = el("span", "", (W[r] / tot * 100).toFixed(W[r] / tot > .1 ? 1 : 2) + "%");
      s.style.setProperty("--c", map[r][0].color);
      s.title = r;
      s.setAttribute("aria-label", `${r}: ${s.textContent}`);
      s.setAttribute("role", "img");
      odds.append(s);
    });
    const label = (it) => {
      const q = c.kind === "capsule" ? fmtPrice(stickerPrice(it.name)) : priceRangeLabel(it.name).replace(" – ", " to ");
      name.textContent = it.name + (q ? ", " + q : "");
    };
    order.slice(0, -1).reverse().concat(order.slice(-1)).forEach((r) =>
      map[r].slice().sort((a, b) => poolItemSortPrice(b, c.kind) - poolItemSortPrice(a, c.kind)).forEach((it) =>
        grid.append(tile(it, { say: label, click: () => label(it) }))
      )
    );
    name.textContent = c.contains.length + (c.rare || []).length + " things can come out of it.";
    const open = btn("", "go", () => openIt(c));
    const refresh = () => {
      if (day) {
        open.disabled = !canClaimDaily();
        open.textContent = open.disabled ? "Next one in " + fmtCountdown(nextClaimAt() - Date.now()) : "Open it, it's free";
        return;
      }
      const u = totalOpenCost(c), t = u == null ? null : u * amount;
      open.disabled = t != null && getBalance() < t;
      open.textContent = (amount > 1 ? "Open " + amount : "Open it") + (t != null ? " for " + fmtPrice(t) : "");
    };
    refresh();
    act.append(open);
    if (!day) {
      act.append(tabs({ 1: "x1", 3: "x3", 5: "x5", 10: "x10" }, amount, (k) => {
        amount = +k;
        caseWin(c);
      }));
    }
    const note = el(
      "p",
      "note",
      day
        ? `Streak: ${dailyState.streak} day${dailyState.streak === 1 ? "" : "s"}.`
        : getBalance() < (totalOpenCost(c) || 0)
        ? "You can't afford it. Sell something, or go click the coin."
        : keyRequired(c)
        ? "The $2.50 key is in the price, like in the real thing."
        : "",
    );
    show(c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), act, note, odds, name, grid);
    onWallet = refresh;
  }

  /* ---------------------------------------------------------------- the reel */
  let run = null;
  /* what rolls past follows the real odds too: no shower of knives to make you believe */
  function passing(c, map, any) {
    const p = map[weightedPickRarity(c)];
    return pickFromPool(p && p.length ? p : any);
  }
  /* ask for the pictures before the reel needs them */
  function warm(c) {
    c.contains.forEach((it) => new Image().src = px(it.image, 60, 45));
  }
  function row(c, prize, w) {
    const r = el("div", "reel"), t = el("div", "track"), map = itemsByRarity(c), any = c.contains.concat(c.rare || []);
    for (let i = 0; i < 60; i++) {
      const it = i === 48 ? prize : passing(c, map, any), d = el("div", "tile" + (isRare(it) ? " rare" : ""));
      d.style.setProperty("--c", it.color || "#4b69ff");
      d.append(eager(pic(it, 60, 45, w)));
      t.append(d);
    }
    r.append(t);
    return { r, t, s: -1 };
  }
  function spin(rows, end) {
    const my = ++token, T = S.reduced ? 500 : 5600;
    spinning = true;
    rows.forEach((q) => {
      const a = q.t.children;
      q.w = a[1].offsetLeft - a[0].offsetLeft;
      q.to = 48 * q.w + a[0].offsetWidth / 2 - q.r.clientWidth / 2 + (Math.random() - .5) * q.w * .7;
      q.half = q.r.clientWidth / 2;
    });
    playSpinStart();
    let last = performance.now(), u = 0;
    run = { fast: 1, end };
    (function step(n) {
      if (my !== token) return;
      u = Math.min(1, u + (n - last) / T * run.fast);
      last = n;
      const e = 1 - Math.pow(1 - u, 4.2);
      let tick = 0;
      rows.forEach((q) => {
        const x = q.to * e, s = Math.floor((x + q.half) / q.w);
        q.t.style.transform = `translateX(${-Math.round(x / 3) * 3}px)`;
        if (s !== q.s) {
          q.s = s;
          tick = 1;
        }
      });
      if (tick) playTick();
      if (u < 1) return requestAnimationFrame(step);
      const f = run.end;
      run = null;
      spinning = false;
      f(true);
    })(last);
  }
  /* leaving in the middle of a spin still gives you what you paid for */
  function settle() {
    if (run) {
      const f = run.end;
      run = null;
      spinning = false;
      f(false);
    }
  }
  const hurry = () => {
    if (run) run.fast = 9;
  };

  function openIt(c) {
    if (spinning) return;
    const day = isDailyCase(c), n = day ? 1 : amount;
    if (day && !canClaimDaily()) return;
    const u = day ? null : totalOpenCost(c), cost = u == null ? 0 : u * n;
    if (getBalance() < cost) return;
    onWallet = null;
    if (cost) addBalance(-cost);
    const drops = Array.from({ length: n }, () => pickDrop(c));
    clear();
    currentCase = c;
    let g = ground[0];
    if (!g) g = drop(c, 0, 0, 1, .45);
    g.gx = 0;
    g.gz = S.small ? 0 : -.4;
    g.lid = 0;
    g.open = 0;
    g.shake = 1;
    g.col = null;
    const best = drops.reduce((a, d) => legendTier(d) > legendTier(a) ? d : a, drops[0]);
    setTimeout(() => {
      if (ground[0] === g) {
        g.shake = 0;
        g.open = 1;
        spray(g.x, 1.1 * g.s, g.z, 60, .06, SNOW, .06);
      }
    }, S.reduced ? 0 : 420);
    reels.hidden = false;
    reels.className = n > 5 ? "ten" : n > 1 ? "many" : "";
    const rows = drops.map((d) => row(c, d, n > 1 ? 1 : 2));
    rows.forEach((q) => reels.append(q.r));
    $(".hint").textContent = "Click to hurry up";
    spin(rows, (seen) => {
      drops.forEach((d) => saveToInventory(d));
      if (day) claimDailyStreak();
      if (!seen) return;
      playLand(drops.some(isRare));
      reels.hidden = true;
      $(".hint").textContent = "";
      g.col = best.color;
      spray(g.x, 1.1 * g.s, g.z, 130, .09, best.color, .12);
      if (n > 1) many(c, drops, cost);
      else one(c, drops[0]);
      if (legendTier(best)) legend(best);
    });
  }
  function legend(it) {
    bigTier = legendTier(it);
    rayC = bigTier === 2 ? "#ffc04d" : it.color;
    if (!S.reduced) {
      quake = 1;
      for (let i = 0; i < 4; i++) {
        setTimeout(() => spray((Math.random() - .5) * 6, 1 + Math.random() * 2.5, 0, 60, .09, i % 2 ? SNOW : rayC, .05), i * 260);
      }
    }
    playLegendary(bigTier);
  }
  /* an item up close, with what you can do with it */
  function itemCard(it, o) {
    const c = el("div", "item"), p = el("div", "text"), m = dropPrice(it);
    c.style.setProperty("--c", it.color || "#4b69ff");
    const art = el("div", "art");
    art.append(pic(it, 128, 96, 3));
    c.append(art);
    if (o.over) p.append(el("p", "over", o.over));
    p.append(el("h3", "", it.name), el("p", "rarity", rareName(it) + (it.wear && it.kind !== "capsule" ? ", " + it.wear : "")));
    if (it.kind !== "capsule" && typeof it.float === "number") {
      const w = el("div", "wear"), i = el("i");
      i.style.left = Math.min(100, it.float * 100) + "%";
      w.append(i);
      w.setAttribute("role", "img");
      w.setAttribute("aria-label", "Float " + it.float.toFixed(6));
      p.append(
        w,
        el(
          "p",
          "note",
          `Float ${it.float.toFixed(6)}` + (o.more && it.seed ? `, seed ${it.seed}` : "") + (o.more && it.caseName ? `, from ${it.caseName}` : ""),
        ),
      );
    }
    p.append(el("p", "price", m == null ? "No price" : fmtPrice(m)));
    const a = el("div", "acts2");
    a.append(...o.acts);
    p.append(a);
    c.append(p);
    return c;
  }
  const share = (it) => {
    const b = btn("Share", "go two", () => shareItemImage(it, b));
    return b;
  };
  const affordable = (c) => {
    const u = totalOpenCost(c);
    return u == null || getBalance() >= u * amount;
  };
  function again(c) {
    const u = totalOpenCost(c), b = btn("Again" + (u != null ? " for " + fmtPrice(u * amount) : ""), "go", () => openIt(c));
    b.disabled = !affordable(c);
    return b;
  }
  function closeCase(c) {
    go("case/" + (isDailyCase(c) ? "daily" : c.id));
  }
  function one(c, it) {
    stage.className = "center";
    const m = dropPrice(it),
      sell = btn("Sell for " + fmtPrice(m), "go two", () => {
        const v = getInventory(), i = v.findIndex((q) => q.name === it.name && q.seed === it.seed && q.float === it.float);
        if (i >= 0) sellAt([i]);
        stageDone();
      }),
      done = btn("Back to the case", "go two", () => closeCase(c));
    const stageDone = () => {
      sell.disabled = true;
      sell.textContent = "Sold";
    };
    stage.append(
      itemCard(it, {
        over: legendTier(it) === 2 ? "Legendary drop" : legendTier(it) ? "Covert drop" : "",
        acts: [
          isDailyCase(c) ? btn("See the inventory", "go", () => go("inventory")) : again(c),
        ].concat(m == null ? [] : [sell], [share(it), done]),
      }),
    );
    setTimeout(refocus);
  }
  function many(c, drops, cost) {
    const g = el("div", "tiles wide"), n = el("p", "said"), t = sum(drops);
    drops.slice().sort((a, b) => (dropPrice(b) || 0) - (dropPrice(a) || 0)).forEach((d) => {
      const f = () => {
        n.textContent = d.name + (d.wear ? ", " + d.wear : "");
      };
      g.append(tile(d, { price: fmtPrice(dropPrice(d)) || "-", say: f, click: f }));
    });
    n.textContent = `${fmtPrice(t)} in total, ${t >= cost ? "up" : "down"} ${fmtPrice(Math.abs(t - cost))}.`;
    const a = el("div", "acts2");
    a.append(again(c), btn("See the inventory", "go two", () => go("inventory")), btn("Back to the case", "go two", () => closeCase(c)));
    show(drops.length + "-drops", g, n, a);
    win.className = "mid";
  }

  /* ---------------------------------------------------------------- inventory */
  function sellAt(ix) {
    const v = getInventory(), out = ix.map((i) => v[i]).filter((it) => it && dropPrice(it) != null);
    if (!out.length) return;
    setInventory(v.filter((it) => !out.includes(it)));
    addBalance(sum(out));
    playSell();
    stats.itemsSold += out.length;
    saveStats();
    checkAchievements();
  }
  VIEW.inventory = () => {
    const v = getInventory(),
      n = el(
        "p",
        "",
        v.length ? `${v.length} item${v.length > 1 ? "s" : ""}, worth ${fmtPrice(sum(v))}. Kept in this browser only.` : "Nothing here yet.",
      );
    if (!v.length) return show("inventory", n, btn("Open a case", "go", () => go("cases")));
    const g = el("div", "tiles"),
      top = el("div", "line"),
      all = btn("Sell everything", "go two", () => {
        if (all.dataset.sure) {
          sellAt(v.map((_, i) => i));
          VIEW.inventory();
        } else {
          all.dataset.sure = 1;
          all.textContent = "Sure? Sell all";
        }
      });
    top.append(n, all);
    const see = (i) => {
      const it = v[i], m = dropPrice(it);
      [].forEach.call(g.children, (b, j) => b.classList.toggle("on", j === i));
      stage.textContent = "";
      stage.className = "side";
      stage.append(itemCard(it, {
        more: 1,
        acts: (m == null ? [] : [btn("Sell for " + fmtPrice(m), "go", () => {
          sellAt([i]);
          VIEW.inventory();
        })]).concat(share(it)),
      }));
    };
    v.forEach((it, i) => g.append(tile(it, { price: fmtPrice(dropPrice(it)) || "-", click: () => see(i) })));
    clear();
    show("inventory", top, g);
    see(0);
  };

  /* ---------------------------------------------------------------- trade-up */
  let slots = [];
  VIEW.tradeup = () => {
    const v = getInventory(), ok = v.map((it, i) => i).filter((i) => tradeupEligible(v[i]));
    slots = slots.filter((i) => ok.includes(i));
    const rar = slots.length ? v[slots[0]].rarity : null,
      g = el("div", "tiles"),
      top = el("div", "line"),
      n = el("p", "said", "Pick ten skins of the same rarity. Knives and gloves can't go in.");
    const by = {};
    ok.forEach((i) => (by[v[i].rarity] = by[v[i].rarity] || []).push(i));
    const full = Object.keys(by).filter((r) => by[r].length > 9 && (!rar || r === rar))[0];
    const fill = btn("Fill it for me", "go two", () => {
      slots = by[full].slice().sort((a, b) => (dropPrice(v[a]) || 0) - (dropPrice(v[b]) || 0)).slice(0, 10);
      VIEW.tradeup();
    });
    fill.disabled = !full || slots.length === 10;
    top.append(
      el("p", "", ok.length ? `${ok.length} skin${ok.length > 1 ? "s" : ""} can be traded.` : "No skins to trade yet."),
      ok.length ? fill : btn("Open a case", "go", () => go("cases")),
    );
    ok.forEach((i) => {
      const b = tile(v[i], {
        price: fmtPrice(dropPrice(v[i])) || "-",
        say: (it) => {
          n.textContent = `${it.name}, ${it.wear || ""}, ${it.rarity}`;
        },
        click: () => {
          const p = slots.indexOf(i);
          if (p >= 0) slots.splice(p, 1);
          else if (slots.length < 10) slots.push(i);
          playTick();
          const y = $("#file .body").scrollTop;
          VIEW.tradeup();
          $("#file .body").scrollTop = y;
          if (keyed) $("#file .tiles").children[ok.indexOf(i)].focus();
        },
      });
      b.classList.toggle("on", slots.includes(i));
      b.disabled = !!rar && v[i].rarity !== rar || slots.length === 10 && !slots.includes(i);
      g.append(b);
    });
    clear();
    show("trade-up", top, n, g);
    const c = el("div", "item"), s = el("div", "ten"), p = el("div", "text");
    for (let i = 0; i < 10; i++) {
      const it = v[slots[i]], d = el("div", "tile" + (it ? "" : " void"));
      if (it) {
        d.style.setProperty("--c", it.color);
        d.append(pic(it, 60, 45, 1));
      }
      s.append(d);
    }
    const next = rar && nextRarityTier(rar), b = btn("Trade up", "go", () => trade(v));
    b.disabled = slots.length !== 10;
    p.append(
      el(
        "p",
        "",
        slots.length
          ? `${slots.length} of 10, ${rar}. One ${next === "Extraordinary" ? "rare special item" : next} comes out.`
          : "The contract is empty.",
      ),
      b,
    );
    c.append(s, p);
    stage.className = "side low";
    stage.append(c);
  };
  function trade(v) {
    const next = nextRarityTier(v[slots[0]].rarity), pool = next ? collectPoolByRarity(next) : [];
    if (slots.length !== 10 || !pool.length) return;
    const out = rollItemDrop(pool[Math.floor(Math.random() * pool.length)]);
    setInventory(v.filter((_, i) => !slots.includes(i)));
    pushInventoryItem(out, { caseId: "tradeup", caseName: "Trade-Up Contract" });
    stats.tradeUpsDone++;
    recordObtainedItem(out);
    slots = [];
    playLand(isRare(out));
    clear();
    stage.className = "center";
    stage.append(
      itemCard(out, {
        over: "Contract signed",
        acts: [
          btn("Another one", "go", () => go("tradeup")),
          share(out),
          btn("See the inventory", "go two", () => go("inventory")),
        ],
      }),
    );
    spray(0, 3.4, 4, 120, .07, out.color, .05);
    setTimeout(refocus);
    if (legendTier(out)) legend(out);
  }

  /* ---------------------------------------------------------------- battle */
  let foe = null, rounds = 1;
  VIEW.battle = () => {
    const list = CASES.filter((c) => c.kind !== "capsule").sort((a, b) => (totalOpenCost(a) || 0) - (totalOpenCost(b) || 0));
    foe = foe || list[0];
    const act = el("div", "acts2"), n = el("p", "said"), b = btn("", "go", () => fight());
    const refresh = () => {
      const u = totalOpenCost(foe);
      b.textContent = "Fight for " + fmtPrice((u || 0) * rounds);
      b.disabled = (u || 0) * rounds > getBalance();
      n.textContent = foe.name + ", " + costLine(foe);
    };
    const set = (c) => {
      if (c === foe && ground.length) return;
      foe = c;
      warm(c);
      warm(c);
      ground = [];
      const s = S.small ? .5 : .8, x = S.small ? [-.9, .9] : [-3.5, -1.1];
      drop(c, x[0], .2, s, .5);
      drop(c, x[1], .2, s, -.3, 8);
      refresh();
    };
    act.append(
      b,
      tabs({ 1: "1 round", 3: "3 rounds", 5: "5 rounds" }, rounds, (k) => {
        rounds = +k;
        VIEW.battle();
      }),
    );
    show("battle", el("p", "", "You and a bot open the same case. The bigger total takes both sides."), act, n, blocks(list, set, set, foe));
    ground = [];
    const f = foe;
    foe = null;
    set(f);
    onWallet = refresh;
  };
  function fight() {
    const c = foe, u = totalOpenCost(c), cost = (u || 0) * rounds;
    if (spinning || getBalance() < cost) return;
    onWallet = null;
    if (cost) addBalance(-cost);
    const you = [], bot = [];
    for (let i = 0; i < rounds; i++) {
      you.push(pickDrop(c));
      bot.push(pickDrop(c));
    }
    clear();
    ground.forEach((g, i) => {
      g.gx = (S.small ? .9 : 2.6) * (i ? 1 : -1);
      g.gz = -.6;
      g.shake = 1;
      setTimeout(() => {
        g.shake = 0;
        g.open = 1;
      }, 420);
    });
    reels.hidden = false;
    reels.className = "versus" + (rounds > 3 ? " five" : "");
    const rows = [];
    [["You", you], ["Bot", bot]].forEach(([n, L]) => {
      const s = el("div");
      s.append(el("h3", "", n));
      L.forEach((d) => {
        const r = row(c, d, 1);
        rows.push(r);
        s.append(r.r);
      });
      reels.append(s);
    });
    $(".hint").textContent = "Click to hurry up";
    spin(rows, (seen) => {
      const a = sum(you), b = sum(bot), won = a >= b;
      stats.battlesPlayed++;
      if (won) {
        stats.battlesWon++;
        you.concat(bot).forEach((it) => {
          pushInventoryItem(it, { caseId: c.id, caseName: c.name + " (battle)" });
          recordObtainedItem(it);
        });
      }
      saveStats();
      checkAchievements();
      if (!seen) return;
      playLand(won && you.concat(bot).some(isRare));
      clear();
      $(".hint").textContent = "";
      ground.forEach((g, i) => {
        if (i === (won ? 0 : 1)) spray(g.x, 1, g.z, 160, .09, "#ffc04d", .13);
      });
      const side = (n, L, t, w) => {
        const s = el("div", w ? "won" : "");
        const q = el("div", "tiles");
        L.forEach((d) => q.append(tile(d, { price: fmtPrice(dropPrice(d)) || "-" })));
        s.append(el("h3", "", `${n}, ${fmtPrice(t)}`), q);
        return s;
      };
      const vs = el("div", "sides"), act = el("div", "acts2"), re = btn("Fight again", "go", () => fight());
      vs.append(side("You", you, a, won), side("Bot", bot, b, !won));
      re.disabled = getBalance() < cost;
      act.append(re, btn("Change case", "go two", () => go("battle")), won ? btn("See the inventory", "go two", () => go("inventory")) : "");
      show(
        won ? "you-win" : "you-lose",
        el(
          "p",
          "",
          won
            ? `Everything is yours. ${a + b >= cost ? "Up" : "Down"} ${fmtPrice(Math.abs(a + b - cost))} on this one.`
            : `The bot takes it all. Down ${fmtPrice(cost)}.`,
        ),
        vs,
        act,
      );
      win.className = "mid";
    });
  }

  /* ---------------------------------------------------------------- mines: four crates in the snow */
  let bet = 1, pit = null;
  const plain = (i) => ({ id: "mine" + i, kind: "case" });
  VIEW.mines = () => {
    pit = null;
    ground = [];
    const s = .78, w = 2.15;
    for (let i = 0; i < 4; i++) {
      S.small
        ? drop(plain(i), i % 2 ? .85 : -.85, i < 2 ? -1.3 : 1.2, .56, i % 2 ? -.25 : .25, i * 5)
        : drop(plain(i), (i - 1.5) * w, .5, s, .3 - i * .2, i * 5);
    }
    mineWin();
  };
  function mineWin(end) {
    const act = el("div", "acts2"), t = el("p");
    if (!pit) {
      const f = el("input"),
        go1 = btn("Place the bet", "go", () => {
          const v = Math.round(parseFloat(f.value) * 100) / 100;
          if (!(v > 0) || v > getBalance() + .005) return;
          bet = v;
          addBalance(-v);
          const B = new Set();
          while (B.size < MINES_BOMBS) B.add(Math.random() * MINES_SIZE | 0);
          pit = { B, ok: 0, seen: {} };
          mineWin();
        });
      f.type = "number";
      f.min = f.step = ".1";
      f.value = bet.toFixed(2);
      f.setAttribute("aria-label", "Bet in dollars");
      const refresh = () => {
        const v = parseFloat(f.value);
        go1.disabled = !(v > 0) || v > getBalance() + .005;
      };
      f.oninput = refresh;
      refresh();
      t.textContent = "Two of these crates hide a bomb. Every good one pays more. Take the money before you find a bad one.";
      act.append(
        go1,
        f,
        ...[1, 5, 25].map((v) =>
          btn("$" + v, "chip", () => {
            f.value = v.toFixed(2);
            refresh();
          })
        ),
        btn("All in", "chip", () => {
          f.value = (Math.floor(getBalance() * 100) / 100).toFixed(2);
          refresh();
        }),
      );
    } else if (end === undefined) {
      const m = minesPayoutMultiplier(pit.ok), b = btn(pit.ok ? `Take ${fmtPrice(bet * m)}` : "Pick a crate", "go", () => cash(true));
      b.disabled = !pit.ok;
      t.textContent = pit.ok
        ? `${m.toFixed(2)}x so far. The next one would pay ${fmtPrice(bet * minesPayoutMultiplier(pit.ok + 1))}.`
        : `${fmtPrice(bet)} on the table. Pick a crate.`;
      act.append(b);
    } else {
      t.textContent = end ? `You leave with ${fmtPrice(end)}, ${(end / bet).toFixed(2)}x your bet.` : `Boom. ${fmtPrice(bet)} gone.`;
      act.append(btn("Again", "go", () => VIEW.mines()));
    }
    show("mines", t, act);
    win.className = "foot";
    stage.className = "pits";
    stage.textContent = "";
    for (let i = 0; i < 4; i++) {
      const b = btn(null, "pit", () => dig(i));
      b.setAttribute("aria-label", "Crate " + (i + 1));
      b.disabled = !pit || end !== undefined || pit.seen[i];
      stage.append(b);
    }
  }
  function dig(i) {
    if (!pit || pit.seen[i]) return;
    pit.seen[i] = 1;
    const g = ground[i], bomb = pit.B.has(i);
    g.open = 1;
    g.prize = bomb ? "bomb" : "coin";
    spray(g.x, .9 * g.s, g.z, 50, .06, bomb ? "#e8505b" : "#ffc04d", .09);
    if (bomb) {
      quake = 1;
      spray(g.x, .8, g.z, 160, .13, "#f08a3c", .08);
      return cash(false);
    }
    pit.ok++;
    playSell();
    if (pit.ok >= MINES_SIZE - MINES_BOMBS) cash(true);
    else mineWin();
  }
  function cash(won) {
    const pay = won ? bet * minesPayoutMultiplier(pit.ok) : 0;
    ground.forEach((g, i) => {
      if (!g.open) {
        setTimeout(() => {
          g.open = .55;
          g.prize = pit && pit.B.has(i) ? "bomb" : "coin";
          g.dim = 1;
        }, 350);
      }
    });
    if (won) {
      addBalance(pay);
      playLand(true);
    } else playLand(false);
    stats.minesPlayed++;
    if (won) stats.minesWon++;
    saveStats();
    checkAchievements();
    mineWin(pay);
  }

  /* ---------------------------------------------------------------- money */
  let buyN = 1, flip = 0, squash = 0, lastHit = 0;
  loadClickerState();
  VIEW.money = () => {
    stage.className = "coin";
    const c = btn(null, "coinbtn", (e) => {
      const n = performance.now();
      if (n - lastHit < 100) return;
      lastHit = n;
      const v = currentClickValue();
      addBalance(v);
      ckState.lifetime += v;
      playClickCoin();
      flip += .5;
      squash = 1;
      const p = el("span", "plus", "+" + fmtBig(v)), r = c.getBoundingClientRect();
      p.style.left = (e.clientX ? e.clientX - r.left : r.width / 2) + "px";
      p.style.top = (e.clientY ? e.clientY - r.top : r.height / 2) + "px";
      c.append(p);
      setTimeout(() => p.remove(), 700);
      moneyLine();
    });
    c.setAttribute("aria-label", "Click for money");
    stage.append(c);
    shop();
  };
  const moneyLine = () => {
    const p = $("#rate");
    if (p) {
      p.textContent = `${fmtBig(currentClickValue())} a click, ${fmtBig(currentCps())} a second${currentCps() >= MAX_CPS ? ", the maximum" : ""}. ${
        fmtBig(ckState.lifetime)
      } earned so far.`;
    }
  };
  function shop() {
    const y = view === "money" && !win.hidden ? $("#file .body").scrollTop : 0, l = el("div", "shop"), n = el("p");
    n.id = "rate";
    const line = (name, sub, right, can, f, done) => {
      const b = btn(null, done ? "done" : "", f);
      b.disabled = !can;
      b.append(el("b", "", name), el("span", "", right), el("small", "", sub));
      return b;
    };
    BUILDINGS.forEach((b) => {
      const own = ckState.owned[b.id] || 0,
        room = roomLeft(b),
        m = maxAffordable(b),
        k = room ? (buyN === "max" ? Math.max(1, m.n) : Math.min(+buyN, room)) : 0,
        cost = buyN === "max" && m.n ? m.cost : buildingCostForAmount(b, k);
      l.append(
        line(
          `${b.name}, ${own} of ${b.maxOwned}`,
          `${b.flavor.replace(/[“”]/g, '"')} ${fmtBig(b.cps)} a second each.`,
          room ? fmtBig(cost) : "Full",
          room && getBalance() >= cost,
          () => {
            if (getBalance() < cost) return;
            addBalance(-cost);
            ckState.owned[b.id] = own + k;
            saveClickerState();
            playSell();
            shop();
          },
          !room,
        ),
      );
    });
    ALL_UPGRADES.forEach((u) => {
      const got = ckState.upgrades[u.id];
      l.append(line(u.name.replace(/[“”]/g, '"'), u.flavor, got ? "Got it" : fmtBig(u.cost), !got && getBalance() >= u.cost, () => {
        if (getBalance() < u.cost) return;
        addBalance(-u.cost);
        ckState.upgrades[u.id] = true;
        saveClickerState();
        playSell();
        shop();
      }, got));
    });
    const wipe = btn("Erase my save", "chip", () => {
      if (!wipe.dataset.sure) {
        wipe.dataset.sure = 1;
        wipe.textContent = "Sure? Money, skins and awards all go";
        return;
      }
      gone = true;
      [INV_KEY, BAL_KEY, CK_KEY, STATS_KEY, ACH_KEY, DAILY_KEY].forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch (e) {}
      });
      location.reload();
    });
    if (win.hidden || !$(".shop")) {
      show(
        "money",
        n,
        tabs({ 1: "Buy 1", 10: "Buy 10", max: "Buy max" }, buyN, (k) => {
          buyN = k;
          win.hidden = true;
          shop();
        }),
        l,
        wipe,
      );
    } else if ($(".shop").innerHTML !== l.innerHTML) {
      const f = [].indexOf.call($(".shop").children, document.activeElement);
      $(".shop").replaceWith(l);
      if (f >= 0) l.children[f].focus({ preventScroll: true });
    }
    $("#file .body").scrollTop = y;
    moneyLine();
  }

  /* ---------------------------------------------------------------- awards */
  VIEW.awards = () => {
    const u = el("ul", "awards");
    ACHIEVEMENTS.forEach((a) => {
      const l = el("li", unlockedAchievements.includes(a.id) ? "got" : "");
      l.append(el("b", "", a.name), el("span", "", a.desc));
      u.append(l);
    });
    show(
      "awards",
      el(
        "p",
        "",
        `${unlockedAchievements.length} of ${ACHIEVEMENTS.length} unlocked. ${stats.casesOpened} case${
          stats.casesOpened === 1 ? "" : "s"
        } opened, best drop ${fmtPrice(stats.highestDropValue)}.`,
      ),
      u,
    );
  };

  /* ---------------------------------------------------------------- wallet, sound, notes */
  let onWallet = null, gone = false, shown = null;
  function updateWalletUI() {
    const b = getBalance(), w = $("#wallet");
    w.textContent = "$" + fmtCompact(b);
    if (shown !== null && Math.abs(b - shown) >= 1) {
      w.classList.remove("up", "down");
      void w.offsetWidth;
      w.classList.add(b > shown ? "up" : "down");
    }
    shown = b;
    if (onWallet && !win.hidden) onWallet();
  }
  function showToast(t) {
    const d = el("div", "", t);
    $("#toasts").append(d);
    setTimeout(() => d.remove(), 4000);
  }
  const sfxUI = () => {
    $("#snd").textContent = "Sound " + (sfxMuted ? "off" : "on");
    $("#snd").setAttribute("aria-pressed", !sfxMuted);
  };
  $("#snd").onclick = () => {
    sfxMuted = !sfxMuted;
    store(SFX_KEY, sfxMuted ? "1" : "0");
    sfxUI();
    playSell();
  };
  $("#wallet").onclick = () => go("money");
  $("#home").prepend(K3.logo());
  $("#home").onclick = () => go("");
  $("#back").onclick = back;
  addEventListener("pointerdown", (e) => {
    if (!e.target.closest("button")) hurry();
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      mx = e.clientX;
      my = e.clientY;
    }
    ptx = e.clientX / S.cw - .5;
    pty = e.clientY / S.ch - .5;
  });
  addEventListener("keydown", () => {
    keyed = true;
  }, true);
  addEventListener("pointerdown", () => {
    keyed = false;
  }, true);
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
    if (e.key === "Escape" || e.key === "Backspace") {
      e.preventDefault();
      return back();
    }
    if (run && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      return hurry();
    }
    if (view) return;
    const k = S.small ? 2 : 4, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: k, ArrowUp: -k }[e.key];
    if (d) {
      e.preventDefault();
      const i = Math.abs(d) === 1 ? (sel + d + 8) % 8 : sel + d;
      if (i >= 0 && i < 8) $("#files").children[i].focus({ preventScroll: true });
    } else if (e.key === "Enter" && document.activeElement === body) go(MENU[sel][0]);
  });
  const AK = { h: 0, s: 0, k: 0 }, B = $("#back");
  B.onpointerenter = B.onfocus = () => {
    AK.h = 1;
  };
  B.onpointerleave = B.onblur = () => {
    AK.h = 0;
  };
  B.onpointerdown = () => {
    AK.s = 1;
  };
  addEventListener("hashchange", () => {
    if (location.hash !== at) route();
  });
  addEventListener("resize", () => {
    S.size();
    layout();
  });
  addEventListener("pagehide", () => {
    settle();
    if (!gone) saveClickerState();
  });
  let tick = performance.now();
  setInterval(() => {
    const n = performance.now(), d = (n - tick) / 1000, c = currentCps();
    tick = n;
    if (c > 0) {
      addBalance(c * d);
      ckState.lifetime += c * d;
      if (view === "money") moneyLine();
    }
  }, 250);
  setInterval(() => {
    if (view === "money" && !win.hidden) shop();
    if (view === "case" && arg === "daily" && onWallet) onWallet();
    if (!view && CASES.length) pick(sel);
    if (!gone) saveClickerState();
  }, 1000);

  /* ---------------------------------------------------------------- one frame */
  function arrowAt() {
    const h = S.half(),
      u = h[1] * 2 / S.ch,
      s = S.small ? 66 : S.ch < 520 ? 54 : 112,
      l = S.small ? 16 : S.ch < 520 ? 16 : 30,
      low = parseFloat(getComputedStyle($("#keys")).paddingBottom) || 0;
    const y = S.small ? -h[1] + (14 + low + s / 2) * u : .5;
    return { x: -h[0] + (l + s / 2) * u, y, s: s * u, l, t: (.5 - y / h[1] * .5) * S.ch - s / 2, p: s };
  }
  const fl = Array.from(
    { length: 420 },
    () => [(Math.random() - .5) * 22, Math.random() * 13 - 6.5, -Math.random() * 15 - 1.5, .6 + Math.random() * 1.3, Math.random() * 6],
  );
  const RAY = S.buf(
    Array.from({ length: 12 }).reduce((o, _, i) => {
      const a = i / 12 * 6.2832, b = a + .2, q = (t, r) => [Math.cos(t) * r, Math.sin(t) * r, 0];
      return o.tri(q(a, .6), q(a - .02, 16), q(b + .02, 16), "#ffffff");
    }, K3.Mo()).d,
  );
  const tone3 = {};
  function rayMesh(h) {
    if (!tone3[h]) {
      const d = [], c = col(h), o = K3.Mo();
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * 6.2832, b = a + .2;
        o.tri([0, 0, 0], [Math.cos(a) * 16, Math.sin(a) * 16, 0], [Math.cos(b) * 16, Math.sin(b) * 16, 0], c);
      }
      tone3[h] = S.buf(o.d);
    }
    return tone3[h];
  }
  let last = 0;
  const { mul, tr, rx, ry, rz, sc } = S, gl = S.gl;
  function frame(now) {
    const dt = Math.min(3, (now - last) / 16.7 || 1), t = now / 1000;
    last = now;
    S.palette(dt);
    const e = S.reduced ? 1 : 1 - Math.pow(.925, dt), q = S.reduced ? 1 : 1 - Math.pow(.84, dt), sm = S.small, still = S.reduced;
    const near = view === "case" || view === "battle" || view === "mines", fit = Math.max(8.2, 4.4 * S.FO / (S.W / S.H));
    const T = near
      ? sm
        ? {
          x: ptx * .3,
          y: view === "mines" ? 3.3 : 2.1,
          z: 8.6,
          p: view === "mines" ? -.33 : win.hidden && stage.className !== "center" ? -.27 : -.42,
          w: 0,
        }
        : {
          x: ptx * .7,
          y: 1.9 - pty * .3,
          z: fit - (reels.hidden && win.hidden && view === "case" ? 1.6 : 0),
          p: S.ch < 520 && (view === "mines" || win.className === "mid")
            ? -.4
            : view === "mines"
            ? -.17
            : win.hidden || win.className === "mid"
            ? -.13
            : -.08,
          w: ptx * .05,
        }
      : view
      ? { x: -2, y: 4, z: 7, p: .27, w: 1.17 }
      : { x: ptx * .8, y: 5.2, z: 9, p: .36 - pty * .03, w: ptx * .05 + .75 };
    if (!cam) cam = Object.assign({}, T);
    for (const k in T) cam[k] += (T[k] - cam[k]) * e * .9;
    quake *= Math.pow(.92, dt);
    const j = still ? 0 : quake * .12,
      v = mul(mul(S.proj, rx(-cam.p)), mul(ry(-cam.w), tr(-cam.x + (Math.random() - .5) * j, -cam.y + (Math.random() - .5) * j, -cam.z)));
    S.drawSky(cam.w, cam.p, t);
    S.begin(v, t, Math.max(7, cam.z - 1.5));
    S.mesh(WORLD, ID, .8, 0);
    S.mesh(LINES, ID, .8, 0, gl.LINES);
    /* crates in the snow */
    gl.uniform1f(S.M.u("fg"), .25);
    ground.forEach((g, i) => {
      if (g.wait > 0) {
        g.wait -= dt;
        return;
      }
      if (g.y > 0 || g.vy) {
        g.vy -= .012 * dt;
        g.y += g.vy * dt;
        if (g.y <= 0) {
          g.y = 0;
          if (g.vy < -.06) {
            spray(g.x, .05, g.z, 46, .07, SNOW, .015);
            quake = Math.max(quake, .35);
            g.vy *= -.22;
          } else g.vy = 0;
        }
      }
      g.x += (g.gx - g.x) * e;
      if (g.gz !== undefined) g.z += (g.gz - g.z) * e;
      g.lid += ((g.open || 0) - g.lid) * (still ? 1 : .14 * dt);
      const sh = g.shake && !still ? Math.sin(t * 60) * .05 : 0, base = -.14;
      if (g.y > 0 && g.y < 3) S.mesh(DISC, mul(tr(g.x, base + .05, g.z), mul(rx(-1.5708), sc(g.s * 2.3 * (1 - g.y * .25)))), .7, 0);
      drawCrate(
        g.k,
        mul(tr(g.x + sh, base + g.y, g.z), mul(mul(ry(g.ry + (still ? 0 : Math.sin(t * .6 + i) * .05)), rz(sh * .6)), sc(g.s))),
        g.lid,
        g.dim ? .8 : 1.05,
      );
      if (g.prize) {
        g.up += (1 - g.up) * .1 * dt;
        S.mesh(
          g.prize === "bomb" ? BOMB : COIN,
          mul(tr(g.x, base + g.s * (.7 + g.up * 1.15), g.z), mul(ry(still ? .4 : t * 2 + i), sc(g.s * .55 * g.up))),
          g.dim ? .75 : 1.2,
          0,
        );
      }
      if (g.col && win.hidden === false | stage.className === "center" && Math.random() < .5 * dt) spray(g.x, g.s, g.z, 1, .03, g.col, .09);
    });
    /* flying snow and sparks, one colour at a time */
    const by = {};
    for (let i = bits.length; i--;) {
      const b = bits[i];
      b.v -= .0042 * dt;
      b.x += b.u * dt;
      b.y += b.v * dt;
      b.z += b.w * dt;
      b.l -= dt;
      if (b.y < -.2 && near || b.l < 0) {
        bits.splice(i, 1);
        continue;
      }
      (by[b.c] = by[b.c] || []).push(b.x, b.y, b.z, b.s);
    }
    for (const c in by) S.points(by[c], v, S.H * .055, col(c));
    /* things floating in front: the menu, the case you hold, the coin */
    gl.useProgram(S.M.p);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const iv = mul(S.proj, tr(0, 0, -S.Dz)), h = S.half();
    gl.uniformMatrix4fv(S.M.u("v"), false, iv);
    gl.uniform1f(S.M.u("fg"), 0);
    if (bigTier && !stage.className.indexOf("center")) {
      const a = $(".art"), q = a && a.getBoundingClientRect(), z = (S.Dz + 4) / S.Dz;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (q) {
        S.mesh(
          rayMesh(rayC),
          mul(
            tr(((q.left + q.width / 2) / S.cw * 2 - 1) * h[0] * z, (1 - (q.top + q.height / 2) / S.ch * 2) * h[1] * z, -4),
            rz(still ? 0 : t * .25),
          ),
          .4,
          0,
        );
      }
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    MENU.forEach((m, i) => {
      const o = OBJ[m[0]],
        p = spot(i),
        on = !view && i === sel,
        hero = view === "money" && m[0] === "money" || view === "awards" && m[0] === "awards";
      let x = p[0], y = view ? -5 : p[1], k = view ? 0 : (on ? 1.24 : .92) * (sm ? .62 : 1);
      if (hero) {
        x = sm ? 0 : -h[0] * .41;
        y = sm ? h[1] * .5 : .1;
        k = sm ? 1.25 : 2.1;
      }
      o.x += (x - o.x) * q;
      o.y += (y - o.y) * q;
      o.k += (k - o.k) * q;
      o.a += .016 * dt;
      if (o.k < .02) return;
      let Y = still ? -.35 : on ? Math.sin(o.a * 1.7) * .95 : -.28 + Math.sin(o.a * .7) * .22, z = 1;
      if (hero) {
        o.f = (o.f || 0) + (flip * 6.2832 - (o.f || 0)) * .16 * dt;
        Y = m[0] === "money" ? o.f + (still ? 0 : Math.sin(t) * .3) : still ? .4 : t * .5;
        squash *= Math.pow(.86, dt);
        z = 1 - squash * .12;
      }
      S.mesh(
        o.g,
        mul(mul(tr(o.x, o.y + (on && !still ? Math.sin(t * 2.2) * .04 : 0), 0), mul(rx(.3), ry(Y))), sc(o.k * z)),
        on ? 1.32 : hero ? 1.25 : .86,
        0,
      );
    });
    if (held) {
      held.s += (1 - held.s) * (still ? 1 : .2 * dt);
      held.ry += still ? 0 : .009 * dt;
      const k = (sm ? 1 : 1.55) * held.s, x = sm ? 0 : -h[0] * .4, y = (sm ? h[1] * .5 : .35) - held.k.h * .5 * k;
      drawCrate(held.k, mul(tr(x, y, 0), mul(mul(rx(.32), ry(held.ry)), sc(k))), 0, 1.12);
    }
    /* the arrow */
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const A = arrowAt();
    AK.k += (AK.h - AK.k) * (still ? 1 : Math.min(1, .25 * dt));
    AK.s *= Math.pow(.8, dt);
    S.mesh(
      ARROW,
      mul(
        tr(A.x - AK.k * .1 * A.s, A.y, 0),
        mul(
          mul(mul(ry(Math.atan(-A.x / S.Dz)), rx(Math.atan(A.y / S.Dz))), mul(rx(.2), ry(.34 - AK.k * .6))),
          sc(A.s * (1 + AK.k * .08 - AK.s * .2)),
        ),
      ),
      1.05 + AK.k * .3,
      0,
    );
    /* the snow that falls in front of everything */
    if (!still) {
      const P = [];
      fl.forEach((f) => {
        f[1] -= (.018 + f[3] * .012) * dt;
        f[0] += (Math.sin(t * .7 + f[4]) * .008 + .006) * dt;
        if (f[1] < -6.5) f[1] += 13;
        if (f[0] > 11) f[0] -= 22;
        const x = ((f[0] + cam.w * 8 + 11) % 22 + 22) % 22 - 11, y = ((f[1] - cam.p * 8 + 6.5) % 13 + 13) % 13 - 6.5;
        P.push(x, y, f[2], f[3]);
      });
      gl.disable(gl.DEPTH_TEST);
      S.points(P, new Float32Array(S.proj), S.H * .026);
    }
    if (stage.className === "pits") {
      [].forEach.call(stage.children, (b, i) => {
        const g = ground[i];
        if (!g) return;
        const a = S.pj(v, g.x - g.s * .95, g.s * 1.25, g.z + .3), c = S.pj(v, g.x + g.s * .95, -.2, g.z + .3);
        b.style.cssText = `left:${a[0]}px;top:${a[1]}px;width:${c[0] - a[0]}px;height:${c[1] - a[1]}px`;
      });
    }
    requestAnimationFrame(frame);
  }

  if (location.hostname === "127.0.0.1") {
    window.SIM = {
      hour: S.hour,
      ground: () => ground,
      bits,
      pit: () => pit,
      rig: (f) => {
        pickDropWas = f;
      },
      inv: getInventory,
      balance: getBalance,
    };
  }
  loadStats();
  loadAchievements();
  loadDailyState();
  updateWalletUI();
  sfxUI();
  layout();
  route();
  requestAnimationFrame(frame);
  Promise.all([
    fetch("/cases/cases-data.json").then((r) => r.json()),
    fetch("/cases/prices-data.json").then((r) => r.json()).catch(() => ({ cases: {}, items: {}, stickers: {} })),
  ]).then(([d, p]) => {
    CASES = d;
    PRICES = p;
    checkAchievements();
    route();
  }).catch(() => {
    show("error", el("p", "", "The cases didn't load. Check your connection and reload the page."), btn("Reload", "go", () => location.reload()));
  });
})();
