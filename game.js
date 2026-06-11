/* ============================================================
   PASAPASA GUARDIANS — game engine
   wave-survival action / canvas 2d / no libraries
   ============================================================ */
"use strict";

/* ---------------- helpers ---------------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angDiff = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const fmt = (n) => Math.round(n).toLocaleString("ja-JP");

/* ---------------- canvas ---------------- */
const cv = $("game");
const ctx = cv.getContext("2d");
let VW = 0, VH = 0, DPR = 1;
let bgCanvas = null, vigCanvas = null;
let grassAnim = [];   // animated tufts
let fireflies = [];

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = VW * DPR; cv.height = VH * DPR;
  buildBackground();
  if (P) { P.x = clamp(P.x, 30, VW - 30); P.y = clamp(P.y, 30, VH - 30); }
}
window.addEventListener("resize", resize);

function buildBackground() {
  // ----- static layer -----
  bgCanvas = document.createElement("canvas");
  bgCanvas.width = VW * DPR; bgCanvas.height = VH * DPR;
  const c = bgCanvas.getContext("2d");
  c.scale(DPR, DPR);

  const sky = c.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, "#0a1024");
  sky.addColorStop(0.45, "#0e1830");
  sky.addColorStop(0.75, "#11203a");
  sky.addColorStop(1, "#0c1626");
  c.fillStyle = sky;
  c.fillRect(0, 0, VW, VH);

  // stars
  for (let i = 0; i < 90; i++) {
    const x = rnd(VW), y = rnd(VH * 0.55), r = rnd(0.4, 1.4);
    c.globalAlpha = rnd(0.25, 0.85);
    c.fillStyle = "#cfe2ff";
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;

  // moon
  const mx = VW * 0.82, my = VH * 0.16;
  const mg = c.createRadialGradient(mx, my, 8, mx, my, 90);
  mg.addColorStop(0, "rgba(235,243,255,0.5)");
  mg.addColorStop(0.3, "rgba(190,215,255,0.12)");
  mg.addColorStop(1, "rgba(190,215,255,0)");
  c.fillStyle = mg;
  c.beginPath(); c.arc(mx, my, 90, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#e8f0ff";
  c.beginPath(); c.arc(mx, my, 26, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#0e1830";
  c.beginPath(); c.arc(mx - 11, my - 7, 22, 0, Math.PI * 2); c.fill();

  // far hills
  for (const [h, col] of [[0.30, "#0d1730"], [0.22, "#101d38"]]) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, VH);
    const base = VH * (1 - h);
    for (let x = 0; x <= VW + 40; x += 40) {
      const y = base + Math.sin(x * 0.008 + h * 50) * 26 + Math.sin(x * 0.02 + h * 9) * 12;
      c.lineTo(x, y);
    }
    c.lineTo(VW, VH); c.closePath(); c.fill();
  }

  // ground glow patches
  for (let i = 0; i < 14; i++) {
    const x = rnd(VW), y = rnd(VH * 0.45, VH), r = rnd(40, 130);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(48,84,120,0.10)");
    g.addColorStop(1, "rgba(48,84,120,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }

  // static grass silhouettes
  c.strokeStyle = "#142239";
  c.lineCap = "round";
  for (let i = 0; i < 160; i++) {
    const x = rnd(VW), y = rnd(VH * 0.5, VH), h = rnd(6, 18);
    c.lineWidth = rnd(1, 2.2);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + rnd(-5, 5), y - h * 0.6, x + rnd(-8, 8), y - h);
    c.stroke();
  }

  // ----- vignette layer -----
  vigCanvas = document.createElement("canvas");
  vigCanvas.width = VW * DPR; vigCanvas.height = VH * DPR;
  const v = vigCanvas.getContext("2d");
  v.scale(DPR, DPR);
  const vg = v.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.42, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
  vg.addColorStop(0, "rgba(4,7,16,0)");
  vg.addColorStop(1, "rgba(4,7,16,0.55)");
  v.fillStyle = vg;
  v.fillRect(0, 0, VW, VH);

  // ----- animated bits -----
  grassAnim = [];
  for (let i = 0; i < 26; i++) {
    grassAnim.push({ x: rnd(VW), y: rnd(VH * 0.55, VH), h: rnd(10, 24), ph: rnd(Math.PI * 2), w: rnd(1.2, 2.4) });
  }
  fireflies = [];
  for (let i = 0; i < 22; i++) {
    fireflies.push({ x: rnd(VW), y: rnd(VH * 0.3, VH * 0.95), ph: rnd(Math.PI * 2), sp: rnd(4, 14), r: rnd(1.2, 2.4) });
  }
}

/* ---------------- input ---------------- */
const keys = {};
let joy = null;          // {id, ox, oy, dx, dy}
const JOY_R = 52;
let isTouch = false;

window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (G.scene === "play") {
    if (e.code === "Space" || e.code === "KeyJ") trySkill();
    if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyK") tryDash();
    if (e.code === "KeyP" || e.code === "Escape") togglePause();
    if (e.code === "KeyM") toggleMuteAll();
    if (G.levelup) {
      const i = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
      if (i >= 0) pickUpgrade(i);
    }
  }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });

cv.addEventListener("pointerdown", (e) => {
  SFX.init();
  if (e.pointerType === "touch" && !isTouch) { isTouch = true; document.body.classList.add("touch"); }
  if (G.scene !== "play" || G.paused || G.levelup || G.over) return;
  if (e.pointerType !== "touch") return;
  if (joy) return;
  joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
});
window.addEventListener("pointermove", (e) => {
  if (joy && e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > JOY_R) { dx = dx / d * JOY_R; dy = dy / d * JOY_R; }
    joy.dx = dx; joy.dy = dy;
  }
});
const endJoy = (e) => { if (joy && e.pointerId === joy.id) joy = null; };
window.addEventListener("pointerup", endJoy);
window.addEventListener("pointercancel", endJoy);

function inputDir() {
  let x = 0, y = 0;
  if (keys["KeyW"] || keys["ArrowUp"]) y -= 1;
  if (keys["KeyS"] || keys["ArrowDown"]) y += 1;
  if (keys["KeyA"] || keys["ArrowLeft"]) x -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) x += 1;
  if (joy && (joy.dx || joy.dy)) {
    const d = Math.hypot(joy.dx, joy.dy);
    if (d > 6) { x = joy.dx / JOY_R; y = joy.dy / JOY_R; }
  }
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  return { x, y, m: Math.min(1, m) };
}

/* ---------------- game state ---------------- */
const G = {
  scene: "title",      // title | select | play
  time: 0,
  paused: false,
  levelup: false,
  over: false,
  shake: 0,
  flash: 0,
  slowmo: 1,
  field: null,
  decoy: null,
  hintT: 0,
};
const W = { n: 0, t: 0, dur: 20, phase: "fight", bannerT: 0, spawnT: 0, isBoss: false, boss: null, clearT: 0 };

let P = null;
let enemies = [], bullets = [], ebullets = [], pickups = [], parts = [], rings = [], floats = [], slashes = [], trails = [];
let cameos = [];
let selectedChar = localStorage.getItem("guardians_char") || "hinoarashi";
if (!CHAR_BY_ID[selectedChar]) selectedChar = "hinoarashi";

/* ---------------- fx helpers ---------------- */
function addParts(x, y, n, color, spd = 120, life = 0.5, r = 3, grav = 0) {
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 2), s = rnd(spd * 0.3, spd);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(life * 0.5, life), max: life, r: rnd(r * 0.5, r), color, grav });
  }
}
function addRing(x, y, maxR, dur, color, lw = 3) {
  rings.push({ x, y, maxR, t: 0, dur, color, lw });
}
function addFloat(x, y, txt, color = "#ffffff", big = false) {
  if (floats.length > 40) floats.shift();
  floats.push({ x: x + rnd(-8, 8), y, txt, color, t: 0, big });
}
function shake(n) { G.shake = Math.min(14, G.shake + n); }

/* ---------------- screens ---------------- */
const SCREENS = { title: $("screen-title"), select: $("screen-select") };
function showScene(name) {
  G.scene = name;
  SCREENS.title.classList.toggle("hidden", name !== "title");
  SCREENS.select.classList.toggle("hidden", name !== "select");
  $("hud").classList.toggle("hidden", name !== "play");
  if (name === "title") { refreshBest(); buildCameos(); }
  if (name === "select") buildCameos();
}

function refreshBest() {
  const b = loadBest();
  $("title-best").textContent = b
    ? `BEST SCORE ${fmt(b.score)} ／ WAVE ${b.wave} ／ ${CHAR_BY_ID[b.charId] ? CHAR_BY_ID[b.charId].name : "?"}`
    : "";
}
function loadBest() {
  try { return JSON.parse(localStorage.getItem("guardians_best")); } catch (e) { return null; }
}

function buildCameos() {
  cameos = [];
  const pool = [...CHARACTERS].sort(() => Math.random() - 0.5).slice(0, 5);
  for (const ch of pool) {
    cameos.push({
      id: ch.id,
      x: rnd(VW * 0.1, VW * 0.9),
      y: rnd(VH * 0.62, VH * 0.9),
      dir: rnd() < 0.5 ? -1 : 1,
      sp: rnd(8, 22),
      turnT: rnd(2, 6),
      ph: rnd(Math.PI * 2),
    });
  }
}

/* ---------------- character select ---------------- */
function buildSelect() {
  const grid = $("select-grid");
  grid.innerHTML = "";
  for (const ch of CHARACTERS) {
    const card = document.createElement("div");
    card.className = "chr-card";
    card.dataset.id = ch.id;
    card.style.setProperty("--cc", TYPE_INFO[ch.type].color);
    const cnv = document.createElement("canvas");
    cnv.width = 64; cnv.height = 64;
    card.appendChild(cnv);
    const nm = document.createElement("div");
    nm.className = "cname"; nm.textContent = ch.name;
    card.appendChild(nm);
    const tp = document.createElement("div");
    tp.className = "ctype"; tp.textContent = TYPE_INFO[ch.type].label;
    tp.style.color = TYPE_INFO[ch.type].color;
    card.appendChild(tp);
    card.addEventListener("click", () => { SFX.init(); SFX.play("click"); selectChar(ch.id); });
    grid.appendChild(card);
    drawSpriteInto(cnv, ch.id);
  }
  selectChar(selectedChar);
}

function selectChar(id) {
  selectedChar = id;
  localStorage.setItem("guardians_char", id);
  const ch = CHAR_BY_ID[id];
  document.querySelectorAll(".chr-card").forEach((el) => el.classList.toggle("sel", el.dataset.id === id));
  drawSpriteInto($("d-portrait"), id);
  $("d-name").textContent = ch.name;
  const t = TYPE_INFO[ch.type];
  const chip = $("d-type");
  chip.textContent = t.label + "タイプ";
  chip.style.background = t.color + "33";
  chip.style.color = t.color;
  $("d-desc").textContent = ch.desc;
  const dps = ch.atk.dmg / ch.atk.interval * (ch.atk.bullet && ch.atk.bullet.count ? 1 + (ch.atk.bullet.count - 1) * 0.6 : 1);
  $("bar-hp").style.width = clamp((ch.hp - 70) / 110, 0.12, 1) * 100 + "%";
  $("bar-atk").style.width = clamp((dps - 16) / 32, 0.12, 1) * 100 + "%";
  $("bar-spd").style.width = clamp((ch.spd - 150) / 105, 0.12, 1) * 100 + "%";
  $("d-atk-label").textContent = ch.atk.label + (ch.atk.melee ? "（きんせつ）" : "");
  $("d-skill-name").textContent = SKILL_GLYPH[ch.skill.kind] + " " + ch.skill.name;
  $("d-skill-cd").textContent = "CT " + ch.skill.cd + "s";
  $("d-skill-desc").textContent = ch.skill.desc;
}

/* ---------------- game start ---------------- */
function startGame() {
  const ch = CHAR_BY_ID[selectedChar];
  P = {
    chr: ch,
    x: VW / 2, y: VH / 2,
    r: 16,
    hp: ch.hp, maxhp: ch.hp,
    lvl: 1, xp: 0, xpNeed: 8,
    dmgMul: 1, rateMul: 1, spdMul: 1, cdMul: 1, dashCdMul: 1,
    magnet: 110, extraShots: 0, crit: 0,
    meleeRangeMul: 1, meleeArcMul: 1,
    upCount: {},
    atkT: 0.4, skillT: 0, dashT: 0, iT: 0,
    move: null, shield: 0, guard: null, haste: null,
    lastDir: { x: 1, y: 0 }, aim: { x: 1, y: 0 },
    kills: 0, seeds: 0, score: 0, timeAlive: 0,
    hurtAnim: 0, trailT: 0,
  };
  enemies = []; bullets = []; ebullets = []; pickups = []; parts = []; rings = []; floats = []; slashes = []; trails = [];
  G.field = null; G.decoy = null;
  G.paused = false; G.levelup = false; G.over = false;
  G.slowmo = 1; G.shake = 0; G.flash = 0; G.hintT = 9;
  $("modal-over").classList.add("hidden");
  $("modal-pause").classList.add("hidden");
  $("modal-levelup").classList.add("hidden");
  $("hint").classList.remove("fade");
  $("skill-glyph").textContent = SKILL_GLYPH[ch.skill.kind];
  drawSpriteInto($("hud-portrait"), ch.id);
  showScene("play");
  startWave(1);
}

/* ---------------- waves ---------------- */
const WAVE_SUBS = [
  "カゲが ちかづいてくる…",
  "こうやに かぜが ふきあれる",
  "つきあかりが みちを てらす",
  "タネを あつめて つよくなろう",
  "なかまの ちからを しんじて",
];
function startWave(n) {
  W.n = n; W.t = 0;
  W.dur = 20 + Math.min(10, n);
  W.isBoss = n % 5 === 0;
  W.boss = null;
  W.bossDead = false;
  W.phase = "banner";
  W.bannerT = 2.2;
  W.spawnT = 0.8;
  if (W.isBoss) {
    showBanner("BOSS", "いばらのぬし が あらわれた！", true);
    SFX.play("boss");
  } else {
    showBanner("WAVE " + n, WAVE_SUBS[(n - 1) % WAVE_SUBS.length], false);
    SFX.play("wave");
  }
}

const ENEMY_TYPES = {
  wisp:    { hp: 26, spd: 82, r: 16, dmg: 9, score: 10, xp: 1, c1: "#3a2f68", c2: "#9a6cff" },
  fast:    { hp: 15, spd: 158, r: 12, dmg: 7, score: 12, xp: 1, c1: "#532a4e", c2: "#ff5cd0" },
  shooter: { hp: 44, spd: 70, r: 15, dmg: 10, score: 25, xp: 2, c1: "#2c3c6a", c2: "#5c9dff" },
  tank:    { hp: 120, spd: 46, r: 27, dmg: 16, score: 40, xp: 3, c1: "#352b5e", c2: "#c490ff" },
  boss:    { hp: 600, spd: 56, r: 48, dmg: 22, score: 600, xp: 0, c1: "#46204e", c2: "#ff4d88" },
};

function hpMul()  { return 1 + (W.n - 1) * 0.22; }
function dmgMulW() { return 1 + (W.n - 1) * 0.07; }

function spawnEnemy(type, x, y) {
  const d = ENEMY_TYPES[type];
  if (x === undefined) {
    const side = (Math.random() * 4) | 0;
    const m = 36;
    if (side === 0) { x = rnd(VW); y = -m; }
    else if (side === 1) { x = rnd(VW); y = VH + m; }
    else if (side === 2) { x = -m; y = rnd(VH); }
    else { x = VW + m; y = rnd(VH); }
  }
  const isBoss = type === "boss";
  const bossIdx = isBoss ? W.n / 5 : 0;
  const e = {
    type, x, y,
    r: d.r,
    hp: isBoss ? 520 * bossIdx * (0.7 + 0.3 * bossIdx) : d.hp * hpMul(),
    spd: d.spd * (1 + Math.min(0.4, (W.n - 1) * 0.025)) * rnd(0.9, 1.1),
    dmg: d.dmg * dmgMulW(),
    score: d.score, xp: d.xp,
    c1: d.c1, c2: d.c2,
    wob: rnd(Math.PI * 2),
    kbx: 0, kby: 0,
    flash: 0, slowT: 0, slowMul: 1, frozenT: 0, burn: null,
    shootT: rnd(1.4, 2.6),
    ringT: 4, summonT: 6.5,
    isBoss,
  };
  e.maxhp = e.hp;
  if (isBoss) W.boss = e;
  enemies.push(e);
  return e;
}

function updateWave(dt) {
  if (W.phase === "banner") {
    W.bannerT -= dt;
    if (W.bannerT <= 0) {
      W.phase = "fight";
      if (W.isBoss) spawnEnemy("boss");
    }
    return;
  }
  if (W.phase === "clear") {
    W.clearT -= dt;
    if (W.clearT <= 0) startWave(W.n + 1);
    return;
  }
  // fight
  W.t += dt;
  const aliveCap = W.isBoss ? 10 : Math.min(10 + W.n * 2, 42);
  const interval = Math.max(0.38, (W.isBoss ? 2.6 : 1.35) - W.n * 0.06);
  W.spawnT -= dt;
  if (W.spawnT <= 0 && enemies.length < aliveCap && (W.isBoss || W.t < W.dur)) {
    W.spawnT = interval;
    const burst = W.isBoss ? 1 : Math.min(3, 1 + ((W.n / 4) | 0));
    for (let i = 0; i < burst && enemies.length < aliveCap; i++) {
      spawnEnemy(pickEnemyType());
    }
  }
  const done = W.isBoss ? W.bossDead : W.t >= W.dur;
  if (done) {
    W.phase = "clear";
    W.clearT = 2.8;
    const bonus = 80 * W.n;
    P.score += bonus;
    P.hp = Math.min(P.maxhp, P.hp + 10);
    for (const pk of pickups) pk.vacuum = true;
    showBanner("WAVE CLEAR", "ボーナス +" + fmt(bonus), false);
    SFX.play("clear");
  }
}

function pickEnemyType() {
  const n = W.n;
  const pool = [["wisp", 50]];
  if (n >= 2) pool.push(["fast", 22 + n]);
  if (n >= 3) pool.push(["shooter", 14 + n]);
  if (n >= 4) pool.push(["tank", 10 + n]);
  let total = 0;
  for (const p of pool) total += p[1];
  let r = rnd(total);
  for (const p of pool) { r -= p[1]; if (r <= 0) return p[0]; }
  return "wisp";
}

/* ---------------- banner ---------------- */
let bannerTimer = null;
function showBanner(txt, sub, boss) {
  const b = $("banner");
  b.classList.remove("hidden");
  b.classList.toggle("boss", !!boss);
  const h = $("banner-text"), s = $("banner-sub");
  h.textContent = txt; s.textContent = sub || "";
  for (const el of [h, s]) {
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  }
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add("hidden"), 2450);
}

/* ---------------- combat ---------------- */
function nearestEnemy(x, y, maxD = Infinity) {
  let best = null, bd = maxD;
  for (const e of enemies) {
    const d = dist(x, y, e.x, e.y) - e.r;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function dealDamage(e, dmg, opt = {}) {
  if (e.hp <= 0) return;
  let d = dmg;
  if (e.frozenT > 0) d *= 1.5;
  if (opt.crit) d *= 2;
  e.hp -= d;
  e.flash = 0.09;
  if (opt.knock && opt.fx !== false) {
    const a = Math.atan2(e.y - (opt.fromY ?? P.y), e.x - (opt.fromX ?? P.x));
    e.kbx += Math.cos(a) * opt.knock;
    e.kby += Math.sin(a) * opt.knock;
  }
  if (opt.silent !== true) {
    addFloat(e.x, e.y - e.r - 6, String(Math.round(d)), opt.crit ? "#ffd166" : "#ffffff", opt.crit);
    SFX.play("hit");
  }
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  P.kills++;
  P.score += e.score;
  addParts(e.x, e.y, e.isBoss ? 60 : 14, e.c2, e.isBoss ? 300 : 150, 0.7, e.isBoss ? 6 : 4);
  addRing(e.x, e.y, e.r * 2.6, 0.4, e.c2, 2.5);
  SFX.play("kill");
  if (e.isBoss) {
    shake(12);
    G.flash = 0.35;
    for (let i = 0; i < 12; i++) dropPickup(e.x + rnd(-60, 60), e.y + rnd(-60, 60), "seed");
    for (let i = 0; i < 3; i++) dropPickup(e.x + rnd(-50, 50), e.y + rnd(-50, 50), "bigseed");
    dropPickup(e.x, e.y, "heart");
    W.boss = null;
    W.bossDead = true;
  } else {
    const seedN = e.type === "tank" ? 3 : e.type === "shooter" ? 2 : 1;
    for (let i = 0; i < seedN; i++) dropPickup(e.x + rnd(-14, 14), e.y + rnd(-14, 14), "seed");
    if (e.type === "tank" && rnd() < 0.6) dropPickup(e.x, e.y, "bigseed");
    const heartC = (e.type === "tank" || e.type === "shooter") ? 0.13 : 0.06;
    if (rnd() < heartC && P.hp < P.maxhp * 0.9) dropPickup(e.x, e.y, "heart");
  }
}

function dropPickup(x, y, kind) {
  pickups.push({
    kind, x: clamp(x, 16, VW - 16), y: clamp(y, 16, VH - 16),
    vx: rnd(-40, 40), vy: rnd(-60, -10),
    t: 0, life: 18, vacuum: false,
    ph: rnd(Math.PI * 2),
  });
}

function doBurst(x, y, r, dmg, knock, opt = {}) {
  addRing(x, y, r, 0.45, opt.color || "#cfe2ff", 4);
  addRing(x, y, r * 0.6, 0.3, "#ffffff", 2);
  addParts(x, y, 26, opt.color || "#cfe2ff", r * 1.6, 0.55, 4);
  shake(5);
  SFX.play("burstS");
  for (const e of enemies) {
    if (dist(x, y, e.x, e.y) < r + e.r) {
      dealDamage(e, dmg * P.dmgMul, { knock, fromX: x, fromY: y });
      if (opt.burn) e.burn = { dps: opt.burn.dps, t: opt.burn.dur };
    }
  }
}

/* ---------------- skills ---------------- */
function trySkill() {
  if (!P || P.skillT > 0 || G.paused || G.levelup || G.over) return;
  const sk = P.chr.skill;
  P.skillT = sk.cd * P.cdMul;
  SFX.play("skill");
  const dir = (P.lastDir.x || P.lastDir.y) ? P.lastDir : { x: 1, y: 0 };

  switch (sk.kind) {
    case "gust": {
      doBurst(P.x, P.y, sk.r, sk.dmg, sk.knock, { color: "#a8e6a8" });
      for (const pk of pickups) pk.vacuum = true;
      P.haste = { mul: sk.haste.mul, t: sk.haste.dur };
      break;
    }
    case "heal": {
      P.hp = Math.min(P.maxhp, P.hp + P.maxhp * sk.healPct);
      P.shield = sk.shieldDur;
      addParts(P.x, P.y, 24, "#ffd9ec", 90, 0.9, 4, -60);
      addRing(P.x, P.y, 70, 0.6, "#ffd9ec", 3);
      SFX.play("heal");
      break;
    }
    case "blink": {
      addParts(P.x, P.y, 18, "#cfe2ff", 140, 0.5, 4);
      P.x = clamp(P.x + dir.x * sk.dist, 26, VW - 26);
      P.y = clamp(P.y + dir.y * sk.dist, 26, VH - 26);
      P.iT = Math.max(P.iT, 0.35);
      doBurst(P.x, P.y, sk.burst.r, sk.burst.dmg, sk.burst.knock, { color: "#cfe2ff" });
      break;
    }
    case "burst": {
      doBurst(P.x, P.y, sk.r, sk.dmg, sk.knock, { color: sk.color, burn: sk.burn });
      break;
    }
    case "dash": {
      P.move = {
        kind: "skilldash", t: sk.dur, dur: sk.dur,
        dx: dir.x, dy: dir.y,
        speed: P.chr.spd * P.spdMul * sk.mul,
        dmg: sk.dmg, knock: sk.knock,
        trail: sk.trail || null,
        roll: !!sk.roll,
        hitId: "sd" + G.time,
      };
      if (sk.dr) P.move.dr = sk.dr;
      else P.iT = Math.max(P.iT, sk.dur);
      SFX.play("dash");
      break;
    }
    case "field": {
      G.field = { t: sk.dur, r: sk.r, slow: sk.slow };
      addRing(P.x, P.y, sk.r, 0.6, "#9cc3f7", 3);
      break;
    }
    case "freeze": {
      addRing(P.x, P.y, sk.r, 0.5, "#bfeaff", 4);
      addParts(P.x, P.y, 30, "#bfeaff", sk.r * 1.4, 0.6, 3);
      SFX.play("freeze");
      for (const e of enemies) {
        if (dist(P.x, P.y, e.x, e.y) < sk.r + e.r) e.frozenT = e.isBoss ? sk.dur * 0.4 : sk.dur;
      }
      break;
    }
    case "guard": {
      P.guard = { t: sk.dur, dr: sk.dr, thornsDps: sk.thornsDps || 0, thornsR: sk.thornsR || 0, pulse: sk.pulse || null, pulseT: sk.pulse ? sk.pulse.every : 0 };
      SFX.play("shield");
      addRing(P.x, P.y, 60, 0.4, sk.dr >= 1 ? "#dcb06a" : "#7ddb7f", 3);
      break;
    }
    case "decoy": {
      G.decoy = { x: P.x, y: P.y, t: sk.dur, dur: sk.dur, explode: sk.explode };
      addParts(P.x, P.y, 20, "#e2c98f", 110, 0.6, 4);
      break;
    }
    case "leap": {
      const tx = clamp(P.x + dir.x * sk.dist, 26, VW - 26);
      const ty = clamp(P.y + dir.y * sk.dist, 26, VH - 26);
      P.move = { kind: "leap", t: 0.5, dur: 0.5, fx: P.x, fy: P.y, tx, ty, burst: sk.burst };
      P.iT = Math.max(P.iT, 0.55);
      SFX.play("dash");
      break;
    }
  }
}

function tryDash() {
  if (!P || P.dashT > 0 || P.move || G.paused || G.levelup || G.over) return;
  const dir = (P.lastDir.x || P.lastDir.y) ? P.lastDir : { x: 1, y: 0 };
  P.move = {
    kind: "basicdash", t: 0.22, dur: 0.22,
    dx: dir.x, dy: dir.y,
    speed: Math.max(500, P.chr.spd * P.spdMul * 2.7),
  };
  P.iT = Math.max(P.iT, 0.24);
  P.dashT = 1.9 * P.dashCdMul;
  SFX.play("dash");
  addParts(P.x, P.y, 8, "#cfe2ff", 80, 0.35, 3);
}

/* ---------------- player update ---------------- */
function updatePlayer(dt) {
  P.timeAlive += dt;
  P.score += dt * 2;
  P.atkT -= dt;
  P.skillT = Math.max(0, P.skillT - dt);
  P.dashT = Math.max(0, P.dashT - dt);
  P.iT = Math.max(0, P.iT - dt);
  P.hurtAnim = Math.max(0, P.hurtAnim - dt);
  P.shield = Math.max(0, P.shield - dt);
  if (P.haste) { P.haste.t -= dt; if (P.haste.t <= 0) P.haste = null; }

  const inp = inputDir();
  if (inp.x || inp.y) {
    const m = Math.hypot(inp.x, inp.y);
    P.lastDir = { x: inp.x / m, y: inp.y / m };
  }

  // movement
  if (P.move) {
    const mv = P.move;
    mv.t -= dt;
    if (mv.kind === "leap") {
      const k = clamp(1 - mv.t / mv.dur, 0, 1);
      P.x = lerp(mv.fx, mv.tx, k);
      P.y = lerp(mv.fy, mv.ty, k);
      if (mv.t <= 0) {
        P.move = null;
        doBurst(P.x, P.y, mv.burst.r, mv.burst.dmg, mv.burst.knock, { color: "#f3e6cf" });
      }
    } else {
      P.x += mv.dx * mv.speed * dt;
      P.y += mv.dy * mv.speed * dt;
      // contact damage during skill dash
      if (mv.dmg) {
        for (const e of enemies) {
          if (e["hit_" + mv.hitId]) continue;
          if (dist(P.x, P.y, e.x, e.y) < e.r + P.r + 10) {
            e["hit_" + mv.hitId] = true;
            dealDamage(e, mv.dmg * P.dmgMul, { knock: mv.knock, fromX: P.x, fromY: P.y });
          }
        }
      }
      if (mv.trail) {
        P.trailT -= dt;
        if (P.trailT <= 0) {
          P.trailT = 0.035;
          trails.push({ x: P.x, y: P.y, t: mv.trail.dur, max: mv.trail.dur, w: mv.trail.w, dps: mv.trail.dps });
        }
      }
      if (rnd() < 0.6) addParts(P.x, P.y, 1, "#cfe2ff", 30, 0.3, 2.5);
      if (mv.t <= 0) P.move = null;
    }
  } else {
    const spd = P.chr.spd * P.spdMul;
    P.x += inp.x * spd * dt;
    P.y += inp.y * spd * dt;
  }
  P.x = clamp(P.x, 22, VW - 22);
  P.y = clamp(P.y, 22, VH - 22);

  // guard
  if (P.guard) {
    const g = P.guard;
    g.t -= dt;
    if (g.thornsDps) {
      for (const e of enemies) {
        if (dist(P.x, P.y, e.x, e.y) < g.thornsR + e.r) dealDamage(e, g.thornsDps * dt, { silent: true });
      }
    }
    if (g.pulse) {
      g.pulseT -= dt;
      if (g.pulseT <= 0) {
        g.pulseT = g.pulse.every;
        addRing(P.x, P.y, g.pulse.r, 0.3, "#dcb06a", 3);
        for (const e of enemies) {
          if (dist(P.x, P.y, e.x, e.y) < g.pulse.r + e.r) dealDamage(e, g.pulse.dmg * P.dmgMul, { knock: g.pulse.knock });
        }
      }
    }
    if (g.t <= 0) P.guard = null;
  }

  // field follows player
  if (G.field) {
    G.field.t -= dt;
    if (G.field.t <= 0) G.field = null;
  }

  // auto attack
  const atk = P.chr.atk;
  const interval = atk.interval * P.rateMul / (P.haste ? P.haste.mul : 1);
  const range = atk.melee ? atk.range * P.meleeRangeMul : atk.range;
  const target = nearestEnemy(P.x, P.y, range * 1.05);
  if (target) {
    const a = Math.atan2(target.y - P.y, target.x - P.x);
    P.aim = { x: Math.cos(a), y: Math.sin(a) };
  }
  if (target && P.atkT <= 0 && !G.over) {
    P.atkT = interval;
    const a = Math.atan2(target.y - P.y, target.x - P.x);
    if (atk.melee) {
      const arc = atk.arc * P.meleeArcMul;
      slashes.push({ x: P.x, y: P.y, ang: a, r: range, arc, t: 0.18 });
      SFX.play("melee");
      for (const e of enemies) {
        const d = dist(P.x, P.y, e.x, e.y);
        if (d < range + e.r && Math.abs(angDiff(a, Math.atan2(e.y - P.y, e.x - P.x))) < arc / 2 + 0.2) {
          const crit = rnd() < P.crit;
          dealDamage(e, atk.dmg * P.dmgMul, { crit, knock: 120 });
        }
      }
    } else {
      const b = atk.bullet;
      const baseCount = b.count || 1;
      const count = baseCount + P.extraShots;
      const spread = b.spread || 0.16;
      SFX.play("shoot");
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
        const aa = a + off;
        bullets.push({
          x: P.x + Math.cos(aa) * 18, y: P.y + Math.sin(aa) * 18,
          vx: Math.cos(aa) * b.speed, vy: Math.sin(aa) * b.speed,
          dmg: atk.dmg * P.dmgMul,
          crit: rnd() < P.crit,
          size: b.size, kind: b.kind,
          pierce: b.pierce || 0,
          splash: b.splash || 0,
          slow: b.slow || null,
          burn: b.burn || null,
          homing: b.homing || 0,
          hit: new Set(),
          traveled: 0, range: range * 1.2,
          rot: rnd(Math.PI * 2),
        });
      }
    }
  }
}

/* ---------------- bullets ---------------- */
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (b.homing) {
      const t = nearestEnemy(b.x, b.y, 260);
      if (t) {
        const cur = Math.atan2(b.vy, b.vx);
        const want = Math.atan2(t.y - b.y, t.x - b.x);
        const na = cur + clamp(angDiff(cur, want), -b.homing * dt, b.homing * dt);
        const sp = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.traveled += Math.hypot(b.vx, b.vy) * dt;
    b.rot += dt * 12;
    let dead = b.traveled > b.range || b.x < -30 || b.x > VW + 30 || b.y < -30 || b.y > VH + 30;
    if (!dead) {
      for (const e of enemies) {
        if (b.hit.has(e)) continue;
        if (dist(b.x, b.y, e.x, e.y) < e.r + b.size) {
          b.hit.add(e);
          dealDamage(e, b.dmg, { crit: b.crit, knock: 60, fromX: b.x - b.vx * 0.01, fromY: b.y - b.vy * 0.01 });
          if (b.slow) { e.slowT = Math.max(e.slowT, b.slow.dur); e.slowMul = b.slow.mul; }
          if (b.burn) e.burn = { dps: b.burn.dps, t: b.burn.dur };
          if (b.splash) {
            addRing(b.x, b.y, b.splash, 0.3, "#cfe2ff", 2);
            for (const e2 of enemies) {
              if (e2 !== e && dist(b.x, b.y, e2.x, e2.y) < b.splash + e2.r) {
                dealDamage(e2, b.dmg * 0.6, { silent: true });
              }
            }
          }
          addParts(b.x, b.y, 5, "#ffffff", 90, 0.3, 2.5);
          if (b.pierce > 0) b.pierce--;
          else { dead = true; break; }
        }
      }
    }
    if (dead) bullets.splice(i, 1);
  }

  for (let i = ebullets.length - 1; i >= 0; i--) {
    const b = ebullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < -30 || b.x > VW + 30 || b.y < -30 || b.y > VH + 30) { ebullets.splice(i, 1); continue; }
    if (dist(b.x, b.y, P.x, P.y) < P.r + 7) {
      ebullets.splice(i, 1);
      damagePlayer(b.dmg);
    }
  }
}

/* ---------------- enemies ---------------- */
function updateEnemies(dt) {
  const tgt = G.decoy || P;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.hp <= 0) { enemies.splice(i, 1); continue; }
    e.flash = Math.max(0, e.flash - dt);

    // status
    if (e.burn) {
      e.burn.t -= dt;
      dealDamage(e, e.burn.dps * dt, { silent: true });
      if (rnd() < dt * 8) addParts(e.x + rnd(-e.r, e.r) * 0.6, e.y + rnd(-e.r, e.r) * 0.6, 1, "#f78f63", 40, 0.4, 2.5, -80);
      if (e.burn && e.burn.t <= 0) e.burn = null;
      if (e.hp <= 0) { enemies.splice(i, 1); continue; }
    }
    if (e.frozenT > 0) {
      e.frozenT -= dt;
    } else {
      e.slowT = Math.max(0, e.slowT - dt);
      let slow = e.slowT > 0 ? e.slowMul : 1;
      if (G.field && dist(P.x, P.y, e.x, e.y) < G.field.r + e.r) slow = Math.min(slow, G.field.slow);

      const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      let mx = Math.cos(a), my = Math.sin(a);

      if (e.type === "shooter" && !G.decoy) {
        const d = dist(e.x, e.y, P.x, P.y);
        if (d < 230) { mx = -mx; my = -my; }
        else if (d < 300) { mx = -my * 0.7; my = mx * 0.7; }
        e.shootT -= dt;
        if (e.shootT <= 0 && d < 460) {
          e.shootT = Math.max(1.6, 2.6 - W.n * 0.05);
          const sa = Math.atan2(P.y - e.y, P.x - e.x);
          ebullets.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 200, vy: Math.sin(sa) * 200, dmg: e.dmg * 1.1 });
          SFX.play("thorn");
        }
      }

      if (e.isBoss) {
        e.ringT -= dt;
        e.summonT -= dt;
        const enrage = e.hp < e.maxhp * 0.3;
        if (e.ringT <= 0) {
          e.ringT = enrage ? 2.6 : 4;
          const n = enrage ? 14 : 10;
          for (let k = 0; k < n; k++) {
            const sa = (k / n) * Math.PI * 2 + rnd(0.3);
            ebullets.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 190, vy: Math.sin(sa) * 190, dmg: e.dmg * 0.6 });
          }
          addRing(e.x, e.y, e.r * 1.8, 0.4, e.c2, 3);
          SFX.play("thorn");
        }
        if (e.summonT <= 0 && enemies.length < 14) {
          e.summonT = 7;
          for (let k = 0; k < 3; k++) spawnEnemy("wisp", e.x + rnd(-70, 70), e.y + rnd(-70, 70));
          addRing(e.x, e.y, e.r * 2.2, 0.5, "#9a6cff", 3);
        }
        if (enrage) { mx *= 1.35; my *= 1.35; }
      }

      e.x += (mx * e.spd * slow + e.kbx) * dt;
      e.y += (my * e.spd * slow + e.kby) * dt;
    }

    // knockback decay (applies even frozen)
    if (e.frozenT > 0) { e.x += e.kbx * dt; e.y += e.kby * dt; }
    e.kbx *= Math.pow(0.0015, dt);
    e.kby *= Math.pow(0.0015, dt);

    // light separation
    for (let j = i + 1; j < enemies.length; j++) {
      const o = enemies[j];
      const d = dist(e.x, e.y, o.x, o.y);
      const min = (e.r + o.r) * 0.8;
      if (d > 0.01 && d < min) {
        const push = (min - d) / d * 0.5;
        const px = (e.x - o.x) * push, py = (e.y - o.y) * push;
        e.x += px * 0.5; e.y += py * 0.5;
        o.x -= px * 0.5; o.y -= py * 0.5;
      }
    }

    // decoy contact
    if (G.decoy && dist(e.x, e.y, G.decoy.x, G.decoy.y) < e.r + 24) {
      G.decoy.t -= dt * 2.5; // mobbed decoy breaks faster
    }

    // player contact
    if (e.frozenT <= 0 && dist(e.x, e.y, P.x, P.y) < e.r + P.r - 2) {
      damagePlayer(e.dmg);
      const a = Math.atan2(P.y - e.y, P.x - e.x);
      P.x += Math.cos(a) * 14; P.y += Math.sin(a) * 14;
    }
  }
}

function damagePlayer(dmg) {
  if (G.over || P.iT > 0) return;
  if (P.move && P.move.dr) dmg *= (1 - P.move.dr);
  if (P.guard) dmg *= (1 - P.guard.dr);
  if (dmg <= 0.5) return;
  if (P.shield > 0) {
    P.shield = 0;
    addRing(P.x, P.y, 56, 0.4, "#ffd9ec", 4);
    SFX.play("shield");
    P.iT = 0.6;
    return;
  }
  P.hp -= dmg;
  P.iT = 0.85;
  P.hurtAnim = 0.3;
  G.flash = 0.22;
  shake(7);
  SFX.play("hurt");
  addParts(P.x, P.y, 12, "#ff5d7a", 160, 0.5, 3.5);
  if (P.hp <= 0) {
    P.hp = 0;
    gameOver();
  }
}

/* ---------------- pickups / fields / decoy ---------------- */
function updatePickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pk = pickups[i];
    pk.t += dt;
    pk.life -= dt;
    if (pk.life <= 0) { pickups.splice(i, 1); continue; }
    // scatter physics
    pk.x += pk.vx * dt; pk.y += pk.vy * dt;
    pk.vx *= Math.pow(0.01, dt); pk.vy *= Math.pow(0.01, dt);
    const d = dist(pk.x, pk.y, P.x, P.y);
    if (pk.vacuum || d < P.magnet) {
      const a = Math.atan2(P.y - pk.y, P.x - pk.x);
      const sp = pk.vacuum ? 620 : lerp(420, 120, d / P.magnet);
      pk.x += Math.cos(a) * sp * dt;
      pk.y += Math.sin(a) * sp * dt;
    }
    if (d < 26) {
      pickups.splice(i, 1);
      if (pk.kind === "seed") { gainXP(1); P.seeds++; P.score += 3; SFX.play("seed"); }
      else if (pk.kind === "bigseed") { gainXP(5); P.seeds += 5; P.score += 15; SFX.play("seed"); }
      else { P.hp = Math.min(P.maxhp, P.hp + 25); SFX.play("heart"); addParts(P.x, P.y, 10, "#ff9eb5", 90, 0.6, 3, -50); }
    }
  }

  for (let i = trails.length - 1; i >= 0; i--) {
    const tr = trails[i];
    tr.t -= dt;
    if (tr.t <= 0) { trails.splice(i, 1); continue; }
    for (const e of enemies) {
      if (dist(tr.x, tr.y, e.x, e.y) < tr.w / 2 + e.r) dealDamage(e, tr.dps * dt, { silent: true });
    }
  }

  if (G.decoy) {
    const dc = G.decoy;
    dc.t -= dt;
    if (rnd() < dt * 6) addParts(dc.x + rnd(-14, 14), dc.y + rnd(-14, 14), 1, "#e2c98f", 30, 0.5, 2);
    if (dc.t <= 0) {
      G.decoy = null;
      doBurst(dc.x, dc.y, dc.explode.r, dc.explode.dmg, dc.explode.knock, { color: "#e2c98f" });
    }
  }
}

function gainXP(v) {
  P.xp += v;
  if (P.xp >= P.xpNeed && !G.levelup && !G.over) {
    P.xp -= P.xpNeed;
    P.lvl++;
    P.xpNeed = Math.round(6 + P.lvl * 3.8);
    openLevelUp();
  }
}

/* ---------------- upgrades ---------------- */
const UPGRADES = [
  { id: "atk",   icon: "⚔",  name: "こうげき ＋15%",   desc: "すべての こうげきの いりょくが あがる", max: 99,
    apply: () => { P.dmgMul *= 1.15; } },
  { id: "rate",  icon: "⚡", name: "れんしゃ ＋13%",   desc: "こうげきの テンポが はやくなる", max: 6,
    apply: () => { P.rateMul *= 0.87; } },
  { id: "spd",   icon: "»",  name: "いどう ＋8%",      desc: "はしるのが はやくなる", max: 5,
    apply: () => { P.spdMul *= 1.08; } },
  { id: "hp",    icon: "♥",  name: "さいだいHP ＋25",  desc: "HPのさいだいちが ふえて、25 かいふくする", max: 99,
    apply: () => { P.maxhp += 25; P.hp = Math.min(P.maxhp, P.hp + 25); } },
  { id: "magnet", icon: "◎", name: "かいしゅう ＋40%", desc: "タネを ひろえる はんいが ひろがる", max: 4,
    apply: () => { P.magnet *= 1.4; } },
  { id: "cd",    icon: "✦",  name: "とくぎCT −12%",    desc: "とくぎが はやく つかえるようになる", max: 5,
    apply: () => { P.cdMul *= 0.88; } },
  { id: "multi", icon: "✚",  name: "たまのかず ＋1",   desc: "いちどに うてる たまが 1つ ふえる", max: 2,
    cond: () => !P.chr.atk.melee,
    apply: () => { P.extraShots += 1; } },
  { id: "reach", icon: "✺",  name: "ふりまわし きょうか", desc: "きんせつこうげきの はんいが ひろがる", max: 3,
    cond: () => !!P.chr.atk.melee,
    apply: () => { P.meleeRangeMul *= 1.18; P.meleeArcMul *= 1.15; } },
  { id: "crit",  icon: "✸",  name: "クリティカル ＋10%", desc: "2ばいダメージの たまが でやすくなる", max: 5,
    apply: () => { P.crit += 0.1; } },
  { id: "dashcd", icon: "≫", name: "ダッシュCT −20%",  desc: "ダッシュの クールタイムが みじかくなる", max: 3,
    apply: () => { P.dashCdMul *= 0.8; } },
  { id: "mend",  icon: "✿",  name: "おうきゅうしょち",  desc: "いますぐ HPを 50% かいふくする", max: 99,
    cond: () => P.hp < P.maxhp * 0.7,
    apply: () => { P.hp = Math.min(P.maxhp, P.hp + P.maxhp * 0.5); SFX.play("heal"); } },
];

let lvCurrent = [];
function openLevelUp() {
  G.levelup = true;
  SFX.play("level");
  const avail = UPGRADES.filter((u) =>
    (P.upCount[u.id] || 0) < u.max && (!u.cond || u.cond())
  );
  lvCurrent = [];
  const pool = [...avail];
  while (lvCurrent.length < 3 && pool.length) {
    const i = (rnd(pool.length)) | 0;
    lvCurrent.push(pool.splice(i, 1)[0]);
  }
  const box = $("lv-cards");
  box.innerHTML = "";
  lvCurrent.forEach((u, i) => {
    const card = document.createElement("div");
    card.className = "lv-card";
    const cnt = P.upCount[u.id] || 0;
    card.innerHTML =
      `<div class="lv-icon">${u.icon}</div>` +
      `<div><div class="lv-name">${u.name}${u.max < 90 ? ` <small style="color:var(--ink-dim)">(${cnt}/${u.max})</small>` : ""}</div>` +
      `<div class="lv-desc">${u.desc}</div>` +
      `<div class="lv-key">PRESS ${i + 1}</div></div>`;
    card.addEventListener("click", () => pickUpgrade(i));
    box.appendChild(card);
  });
  $("modal-levelup").classList.remove("hidden");
}
function pickUpgrade(i) {
  const u = lvCurrent[i];
  if (!u) return;
  u.apply();
  P.upCount[u.id] = (P.upCount[u.id] || 0) + 1;
  SFX.play("pick");
  $("modal-levelup").classList.add("hidden");
  G.levelup = false;
  // chain pending level-ups
  if (P.xp >= P.xpNeed) {
    P.xp -= P.xpNeed;
    P.lvl++;
    P.xpNeed = Math.round(6 + P.lvl * 3.8);
    setTimeout(openLevelUp, 180);
  }
}

/* ---------------- pause / over ---------------- */
function togglePause() {
  if (G.over || G.levelup || G.scene !== "play") return;
  G.paused = !G.paused;
  $("modal-pause").classList.toggle("hidden", !G.paused);
  SFX.play("click");
}

function gameOver() {
  G.over = true;
  G.slowmo = 0.25;
  shake(12);
  G.flash = 0.5;
  addParts(P.x, P.y, 40, "#ffffff", 240, 0.9, 5);
  SFX.play("over");
  setTimeout(() => {
    G.slowmo = 1;
    const sc = Math.round(P.score);
    const mm = (P.timeAlive / 60) | 0, ss = (P.timeAlive % 60) | 0;
    $("ov-stats").innerHTML =
      `<div class="ov-stat main"><div class="k">SCORE</div><div class="v">${fmt(sc)}</div></div>` +
      `<div class="ov-stat"><div class="k">WAVE</div><div class="v">${W.n}</div></div>` +
      `<div class="ov-stat"><div class="k">いきのびた じかん</div><div class="v">${mm}:${String(ss).padStart(2, "0")}</div></div>` +
      `<div class="ov-stat"><div class="k">たおしたカゲ</div><div class="v">${P.kills}</div></div>` +
      `<div class="ov-stat"><div class="k">レベル</div><div class="v">${P.lvl}</div></div>`;
    const prev = loadBest();
    if (!prev || sc > prev.score) {
      localStorage.setItem("guardians_best", JSON.stringify({ score: sc, wave: W.n, charId: P.chr.id }));
      $("ov-best").innerHTML = `<span class="new">★ NEW RECORD ★</span>`;
    } else {
      $("ov-best").textContent = `BEST ${fmt(prev.score)} ／ WAVE ${prev.wave}`;
    }
    $("modal-over").classList.remove("hidden");
  }, 1100);
}

/* ---------------- HUD ---------------- */
const hud = {
  hpfill: $("hud-hpfill"), hptext: $("hud-hptext"), hpbar: null,
  lvl: $("hud-lvl"), xpfill: $("hud-xpfill"),
  wave: $("hud-wave"), timer: $("hud-timer"), score: $("hud-score"),
  skillBtn: $("skill-btn"), skillCd: $("skill-cd"),
  dashBtn: $("dash-btn"), dashCd: $("dash-cd"),
  bossbar: $("bossbar"), bossfill: $("bossfill"),
};
hud.hpbar = document.querySelector(".hp-bar");

function updateHUD() {
  const hpPct = clamp(P.hp / P.maxhp, 0, 1);
  hud.hpfill.style.width = hpPct * 100 + "%";
  hud.hptext.textContent = Math.ceil(P.hp) + " / " + P.maxhp;
  hud.hpbar.classList.toggle("low", hpPct < 0.3);
  hud.lvl.textContent = "Lv." + P.lvl;
  hud.xpfill.style.width = clamp(P.xp / P.xpNeed, 0, 1) * 100 + "%";
  hud.wave.textContent = W.isBoss ? "BOSS" : "WAVE " + W.n;
  if (W.phase === "fight" && !W.isBoss) {
    hud.timer.textContent = "のこり " + Math.max(0, Math.ceil(W.dur - W.t)) + "s";
  } else if (W.phase === "clear") {
    hud.timer.textContent = "つぎのウェーブ…";
  } else {
    hud.timer.textContent = "";
  }
  hud.score.textContent = fmt(P.score);

  const skPct = P.chr.skill.cd * P.cdMul > 0 ? P.skillT / (P.chr.skill.cd * P.cdMul) : 0;
  hud.skillCd.style.setProperty("--p", skPct * 100);
  hud.skillBtn.classList.toggle("ready", skPct <= 0);
  const dsPct = P.dashT / (1.9 * P.dashCdMul);
  hud.dashCd.style.setProperty("--p", dsPct * 100);

  if (W.isBoss && W.boss) {
    hud.bossbar.classList.remove("hidden");
    hud.bossfill.style.width = clamp(W.boss.hp / W.boss.maxhp, 0, 1) * 100 + "%";
  } else {
    hud.bossbar.classList.add("hidden");
  }

  if (G.hintT > 0) {
    G.hintT -= 1 / 60;
    if (G.hintT <= 0) $("hint").classList.add("fade");
  }
}

/* ---------------- render ---------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // shake
  if (G.shake > 0.1) {
    ctx.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
  }

  ctx.drawImage(bgCanvas, 0, 0, VW, VH);

  // animated grass
  ctx.strokeStyle = "#1a2c48";
  ctx.lineCap = "round";
  for (const g of grassAnim) {
    const sway = Math.sin(G.time * 1.4 + g.ph) * 4;
    ctx.lineWidth = g.w;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.quadraticCurveTo(g.x + sway * 0.4, g.y - g.h * 0.6, g.x + sway, g.y - g.h);
    ctx.stroke();
  }

  // fireflies
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const f of fireflies) {
    const fx = f.x + Math.sin(G.time * 0.4 + f.ph) * f.sp * 2;
    const fy = f.y + Math.cos(G.time * 0.3 + f.ph * 1.7) * f.sp;
    const al = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(G.time * 1.8 + f.ph * 3));
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.r * 4);
    g.addColorStop(0, `rgba(190,235,170,${al})`);
    g.addColorStop(1, "rgba(190,235,170,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(fx, fy, f.r * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  if (G.scene !== "play") {
    renderCameos();
    ctx.drawImage(vigCanvas, 0, 0, VW, VH);
    return;
  }

  /* ---- world layers ---- */
  // field
  if (G.field) {
    const al = clamp(G.field.t / 0.6, 0, 1) * 0.85;
    ctx.save();
    ctx.globalAlpha = al;
    const g = ctx.createRadialGradient(P.x, P.y, G.field.r * 0.3, P.x, P.y, G.field.r);
    g.addColorStop(0, "rgba(156,195,247,0.05)");
    g.addColorStop(0.85, "rgba(156,195,247,0.13)");
    g.addColorStop(1, "rgba(156,195,247,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(P.x, P.y, G.field.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(156,195,247,0.5)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 14]);
    ctx.lineDashOffset = -G.time * 30;
    ctx.beginPath(); ctx.arc(P.x, P.y, G.field.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // notes
    ctx.fillStyle = "rgba(220,236,255,0.85)";
    ctx.font = "16px sans-serif";
    for (let k = 0; k < 5; k++) {
      const a = G.time * 0.8 + (k / 5) * Math.PI * 2;
      const rr = G.field.r * (0.55 + 0.18 * Math.sin(G.time * 2 + k * 2));
      ctx.fillText("♪", P.x + Math.cos(a) * rr, P.y + Math.sin(a) * rr);
    }
    ctx.restore();
  }

  // water trails
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const tr of trails) {
    const al = clamp(tr.t / tr.max, 0, 1);
    const g = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, tr.w / 2);
    g.addColorStop(0, `rgba(111,192,242,${0.25 * al})`);
    g.addColorStop(1, "rgba(111,192,242,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.w / 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // pickups
  for (const pk of pickups) {
    const blink = pk.life < 3 && Math.sin(G.time * 14) > 0;
    if (blink) continue;
    const bob = Math.sin(G.time * 3.5 + pk.ph) * 3;
    if (pk.kind === "heart") {
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.fillStyle = "#ff7d9b";
      ctx.shadowColor = "#ff7d9b"; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-9, -4, -5, -11, 0, -6);
      ctx.bezierCurveTo(5, -11, 9, -4, 0, 4);
      ctx.fill();
      ctx.restore();
    } else {
      const big = pk.kind === "bigseed";
      const r = big ? 8 : 5;
      const col = big ? "#ffd166" : "#9be8c8";
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.7, r, Math.PI * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // decoy
  if (G.decoy) {
    const dc = G.decoy;
    const sp = makeSprite("hoshisuna", 96);
    const wob = Math.sin(G.time * 10) * 0.04;
    ctx.save();
    ctx.translate(dc.x, dc.y);
    ctx.rotate(wob);
    ctx.globalAlpha = 0.85;
    ctx.filter = "sepia(0.6)";
    ctx.drawImage(sp.canvas, -26, -26, 52, 52);
    ctx.restore();
    // fuse ring
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(dc.x, dc.y, 34, -Math.PI / 2, -Math.PI / 2 + (dc.t / dc.dur) * Math.PI * 2);
    ctx.stroke();
  }

  // enemies
  for (const e of enemies) drawEnemy(e);

  // player
  drawPlayer();

  // bullets
  for (const b of bullets) drawBullet(b);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const b of ebullets) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 10);
    g.addColorStop(0, "rgba(255,93,150,0.9)");
    g.addColorStop(0.5, "rgba(200,60,160,0.4)");
    g.addColorStop(1, "rgba(200,60,160,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd2e0";
    ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // slashes
  for (const s of slashes) {
    const k = 1 - s.t / 0.18;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.ang);
    ctx.globalAlpha = 1 - k;
    const grad = ctx.createRadialGradient(0, 0, s.r * 0.3, 0, 0, s.r);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.8, "rgba(255,255,255,0.5)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * (0.7 + 0.3 * k), -s.arc / 2, s.arc / 2);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // particles
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of parts) {
    const al = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = al * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + al * 0.5), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // rings
  for (const r of rings) {
    const k = r.t / r.dur;
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lw * (1 - k * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.maxR * (0.2 + 0.8 * k), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // damage floats
  for (const f of floats) {
    const k = f.t / 0.7;
    ctx.save();
    ctx.globalAlpha = 1 - k * k;
    ctx.font = `900 ${f.big ? 20 : 14}px Orbitron, monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = f.color;
    ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 4;
    ctx.fillText(f.txt, f.x, f.y - k * 30);
    ctx.restore();
  }

  // joystick
  if (joy) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = "#cfe2ff";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(joy.ox, joy.oy, JOY_R, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(207,226,255,0.5)";
    ctx.beginPath(); ctx.arc(joy.ox + joy.dx, joy.oy + joy.dy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  ctx.drawImage(vigCanvas, 0, 0, VW, VH);

  // hurt flash
  if (G.flash > 0) {
    ctx.fillStyle = `rgba(255,80,110,${G.flash * 0.4})`;
    ctx.fillRect(-20, -20, VW + 40, VH + 40);
  }
}

function renderCameos() {
  for (const cm of cameos) {
    const bob = Math.abs(Math.sin(G.time * 4 + cm.ph)) * 4;
    const sp = makeSprite(cm.id, 96);
    ctx.save();
    ctx.translate(cm.x, cm.y - bob);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(0, 24 + bob, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(cm.dir, 1);
    ctx.drawImage(sp.canvas, -24, -24, 48, 48);
    ctx.restore();
  }
}

function drawPlayer() {
  const t = G.time;
  const moving = !!(inputDir().x || inputDir().y) || !!P.move;
  const blink = P.iT > 0 && !P.move && Math.sin(t * 30) > 0;
  const bob = moving ? Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2.2) * 1.5;
  const ch = P.chr;
  const tc = TYPE_INFO[ch.type].color;

  // type-colored aura ring on ground
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const ag = ctx.createRadialGradient(P.x, P.y + 14, 4, P.x, P.y + 14, 34);
  ag.addColorStop(0, tc + "44");
  ag.addColorStop(1, tc + "00");
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.ellipse(P.x, P.y + 14, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(P.x, P.y + 20, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

  if (blink) return;

  const sp = makeSprite(ch.id, 128);
  ctx.save();
  ctx.translate(P.x, P.y - bob);
  // leap arc
  if (P.move && P.move.kind === "leap") {
    const k = 1 - P.move.t / P.move.dur;
    const h = Math.sin(k * Math.PI) * 60;
    ctx.translate(0, -h);
    ctx.rotate(Math.sin(k * Math.PI * 2) * 0.3);
  }
  if (P.move && P.move.roll) {
    ctx.rotate(t * 16);
  } else if (moving) {
    ctx.rotate(Math.sin(t * 9) * 0.07);
  }
  if (P.hurtAnim > 0) {
    ctx.filter = "brightness(1.8) saturate(0.4)";
  }
  const flip = ch.id === "hirari" ? (P.aim.x > 0 ? -1 : 1) : 1;
  ctx.scale(flip, 1);
  ctx.drawImage(sp.canvas, -36, -36, 72, 72);
  ctx.restore();

  // shield bubble
  if (P.shield > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6);
    ctx.strokeStyle = "#ffd9ec";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(P.x, P.y, 32, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = "#ffd9ec";
    ctx.fill();
    ctx.restore();
  }

  // guard visual
  if (P.guard) {
    const g = P.guard;
    ctx.save();
    if (g.dr >= 1) {
      // stone shell
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#dcb06a";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(P.x, P.y, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = "#dcb06a";
      ctx.fill();
    } else {
      // thorn ring
      ctx.translate(P.x, P.y);
      ctx.rotate(t * 1.5);
      ctx.globalAlpha = 0.8;
      for (let k = 0; k < 8; k++) {
        ctx.rotate(Math.PI / 4);
        leaf(ctx, g.thornsR - 14, 0, 0.4, 16, "#7ddb7f");
      }
    }
    ctx.restore();
  }

  // haste streaks
  if (P.haste) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#a8e6a8";
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = t * 5 + k * 2.1;
      ctx.beginPath();
      ctx.arc(P.x, P.y, 28 + k * 4, a, a + 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawEnemy(e) {
  const t = G.time * 3 + e.wob;
  ctx.save();
  ctx.translate(e.x, e.y);

  // glow
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const gg = ctx.createRadialGradient(0, 0, e.r * 0.3, 0, 0, e.r * 1.7);
  gg.addColorStop(0, e.c2 + "26");
  gg.addColorStop(1, e.c2 + "00");
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(0, 0, e.r * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // wobbly blob
  const n = 8;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = e.r * (1 + 0.12 * Math.sin(t + i * 2.3));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const bg = ctx.createRadialGradient(0, -e.r * 0.3, e.r * 0.2, 0, 0, e.r * 1.2);
  bg.addColorStop(0, e.c1);
  bg.addColorStop(1, "#16122e");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = e.c2 + "cc";
  ctx.lineWidth = e.isBoss ? 3.5 : 2;
  ctx.stroke();

  // spikes for heavier types
  if (e.type === "tank" || e.type === "shooter" || e.isBoss) {
    const sn = e.isBoss ? 10 : 6;
    ctx.fillStyle = e.c2 + "bb";
    for (let i = 0; i < sn; i++) {
      const a = (i / sn) * Math.PI * 2 + t * 0.1;
      const r1 = e.r * 1.02, r2 = e.r * (e.isBoss ? 1.45 : 1.3);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.12) * r1, Math.sin(a - 0.12) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // eyes look at player
  const pa = Math.atan2(P.y - e.y, P.x - e.x);
  const ex = Math.cos(pa) * e.r * 0.18, ey = Math.sin(pa) * e.r * 0.18;
  const er = e.isBoss ? 6 : e.r * 0.16 + 1.2;
  for (const s of [-1, 1]) {
    const ox = ex + s * e.r * 0.34 * Math.cos(pa + Math.PI / 2);
    const oy = ey + s * e.r * 0.34 * Math.sin(pa + Math.PI / 2) - e.r * 0.1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const eg = ctx.createRadialGradient(ox, oy, 0, ox, oy, er * 1.5);
    eg.addColorStop(0, e.c2 + "66");
    eg.addColorStop(1, e.c2 + "00");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(ox, oy, er * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = e.c2;
    ctx.beginPath(); ctx.arc(ox, oy, er * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(ox, oy, er * 0.26, 0, Math.PI * 2); ctx.fill();
  }

  // frozen overlay
  if (e.frozenT > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#bfeaff";
    ctx.beginPath(); ctx.arc(0, 0, e.r * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#e8f8ff";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + e.wob;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * e.r * 0.2, Math.sin(a) * e.r * 0.2);
      ctx.lineTo(Math.cos(a) * e.r * 0.9, Math.sin(a) * e.r * 0.9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // hit flash
  if (e.flash > 0) {
    ctx.globalAlpha = e.flash / 0.09 * 0.7;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(0, 0, e.r * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // boss small hp pips handled by HUD bar
  ctx.restore();
}

const BULLET_STYLE = {
  leaf:   { c: "#9be87f", glow: "#7ddb7f" },
  cotton: { c: "#fff4fb", glow: "#f3a8d8" },
  wind:   { c: "#d8ecff", glow: "#9cc3f7" },
  bubble: { c: "#bfe6ff", glow: "#6fc0f2" },
  jet:    { c: "#9fdcf7", glow: "#6fc0f2" },
  note:   { c: "#e6f2ff", glow: "#9cc3f7" },
  ember:  { c: "#ffd27f", glow: "#f78f63" },
  ice:    { c: "#e0f6ff", glow: "#9adcf7" },
  razor:  { c: "#b7f08f", glow: "#7ddb7f" },
  rock:   { c: "#e0c089", glow: "#dcb06a" },
  sand:   { c: "#ecd8a8", glow: "#dcb06a" },
  petal:  { c: "#ffe1ef", glow: "#f3a8d8" },
};

function drawBullet(b) {
  const st = BULLET_STYLE[b.kind] || BULLET_STYLE.jet;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.size * 2.4);
  g.addColorStop(0, st.glow + "aa");
  g.addColorStop(1, st.glow + "00");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, b.size * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  if (b.kind === "leaf" || b.kind === "razor" || b.kind === "petal") {
    ctx.rotate(b.rot);
    leaf(ctx, -b.size * 0.8, 0, 0, b.size * 1.7, st.c);
  } else if (b.kind === "note") {
    ctx.fillStyle = st.c;
    ctx.font = `700 ${b.size * 2.2}px sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("♪", 0, 0);
  } else if (b.kind === "wind") {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.strokeStyle = st.c;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(-b.size, 0, b.size, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(-b.size * 0.2, 0, b.size * 0.8, -1.1, 1.1); ctx.stroke();
  } else if (b.kind === "ice") {
    ctx.rotate(b.rot * 0.5);
    ctx.fillStyle = st.c;
    ctx.beginPath();
    ctx.moveTo(0, -b.size * 1.3); ctx.lineTo(b.size * 0.8, 0);
    ctx.lineTo(0, b.size * 1.3); ctx.lineTo(-b.size * 0.8, 0);
    ctx.closePath(); ctx.fill();
  } else if (b.kind === "bubble") {
    ctx.strokeStyle = st.c;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, b.size, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = st.c + "44";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-b.size * 0.3, -b.size * 0.3, b.size * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (b.kind === "jet") {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = st.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.size * 1.8, b.size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = st.c;
    ctx.beginPath(); ctx.arc(0, 0, b.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* ---------------- fx update ---------------- */
function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.grav || 0) * dt;
    p.vx *= Math.pow(0.05, dt); p.vy *= Math.pow(0.05, dt);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    rings[i].t += dt;
    if (rings[i].t >= rings[i].dur) rings.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    floats[i].t += dt;
    if (floats[i].t >= 0.7) floats.splice(i, 1);
  }
  for (let i = slashes.length - 1; i >= 0; i--) {
    slashes[i].t -= dt;
    if (slashes[i].t <= 0) slashes.splice(i, 1);
  }
  G.shake = Math.max(0, G.shake - dt * 30);
  G.flash = Math.max(0, G.flash - dt * 1.6);
}

function updateCameos(dt) {
  for (const cm of cameos) {
    cm.turnT -= dt;
    if (cm.turnT <= 0) { cm.turnT = rnd(2, 6); cm.dir *= rnd() < 0.6 ? -1 : 1; }
    cm.x += cm.dir * cm.sp * dt;
    if (cm.x < 40) { cm.x = 40; cm.dir = 1; }
    if (cm.x > VW - 40) { cm.x = VW - 40; cm.dir = -1; }
  }
}

/* ---------------- main loop ---------------- */
let lastT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  const dt = rawDt * G.slowmo;
  G.time += rawDt;

  if (G.scene === "play") {
    if (!G.paused && !G.levelup) {
      if (!G.over) {
        updatePlayer(dt);
        updateWave(dt);
      }
      updateEnemies(dt);
      updateBullets(dt);
      updatePickups(dt);
      updateFx(dt);
    }
    updateHUD();
  } else {
    updateCameos(rawDt);
    updateFx(rawDt);
  }
  render();
}

/* ---------------- mute ---------------- */
function toggleMuteAll() {
  SFX.init();
  const m = SFX.toggleMute();
  for (const id of ["btn-mute-title", "btn-mute"]) {
    $(id).classList.toggle("muted", m);
  }
  return m;
}
function syncMuteButtons() {
  for (const id of ["btn-mute-title", "btn-mute"]) {
    $(id).classList.toggle("muted", SFX.muted);
  }
}

/* ---------------- wiring ---------------- */
function wire() {
  $("btn-start").addEventListener("click", () => { SFX.init(); SFX.play("click"); showScene("select"); });
  $("btn-back").addEventListener("click", () => { SFX.play("click"); showScene("title"); });
  $("btn-go").addEventListener("click", () => { SFX.init(); SFX.play("pick"); startGame(); });

  $("btn-pause").addEventListener("click", togglePause);
  $("btn-resume").addEventListener("click", togglePause);
  $("btn-retry").addEventListener("click", () => { SFX.play("click"); startGame(); });
  $("btn-change").addEventListener("click", () => { SFX.play("click"); G.paused = false; $("modal-pause").classList.add("hidden"); showScene("select"); });
  $("btn-title").addEventListener("click", () => { SFX.play("click"); G.paused = false; $("modal-pause").classList.add("hidden"); showScene("title"); });
  $("btn-mute-pause").addEventListener("click", toggleMuteAll);

  $("btn-again").addEventListener("click", () => { SFX.play("click"); startGame(); });
  $("btn-change2").addEventListener("click", () => { SFX.play("click"); $("modal-over").classList.add("hidden"); showScene("select"); });
  $("btn-title2").addEventListener("click", () => { SFX.play("click"); $("modal-over").classList.add("hidden"); showScene("title"); });

  $("btn-mute-title").addEventListener("click", toggleMuteAll);
  $("btn-mute").addEventListener("click", toggleMuteAll);

  // action buttons (touch & click)
  $("skill-btn").addEventListener("pointerdown", (e) => { e.preventDefault(); SFX.init(); trySkill(); });
  $("dash-btn").addEventListener("pointerdown", (e) => { e.preventDefault(); SFX.init(); tryDash(); });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && G.scene === "play" && !G.paused && !G.over && !G.levelup) togglePause();
  });
}

/* ---------------- boot ---------------- */
resize();
buildSelect();
buildCameos();
wire();
syncMuteButtons();
refreshBest();
showScene("title");
requestAnimationFrame((t) => { lastT = t; loop(t); });
