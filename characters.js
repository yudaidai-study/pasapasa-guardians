/* ============================================================
   PASAPASA GUARDIANS — characters: combat data & canvas art
   All drawings are centered at (0,0) in a ~130x130 design box.
   (Art shared with the PASAPASA series)
   ============================================================ */
"use strict";

const TYPE_INFO = {
  kusa:   { label: "くさ",     color: "#7ddb7f" },
  fairy:  { label: "フェアリー", color: "#f3a8d8" },
  hikou:  { label: "ひこう",   color: "#9cc3f7" },
  mizu:   { label: "みず",     color: "#6fc0f2" },
  honoo:  { label: "ほのお",   color: "#f78f63" },
  normal: { label: "ノーマル",  color: "#d6c5b2" },
  jimen:  { label: "じめん",   color: "#dcb06a" },
};

const SKILL_GLYPH = {
  gust: "❋", heal: "♥", blink: "✦", burst: "✺", dash: "»",
  field: "♪", freeze: "❆", guard: "⬡", decoy: "≋", leap: "⌃",
};

/*
  atk: auto attack.
    ranged: bullet {kind, speed, size, pierce, homing, splash, slow:{mul,dur}, burn:{dps,dur}, count, spread}
    melee:  melee:true, range, arc(rad)
  skill kinds:
    gust   {r, dmg, knock, haste:{mul,dur}}        — knockback + pull pickups + atk speed up
    heal   {healPct, shieldDur}                    — heal + 1-hit shield
    blink  {dist, burst:{r,dmg,knock}}             — teleport + arrival burst
    burst  {r, dmg, knock, burn?}                  — radial nova
    dash   {dur, mul, dmg, knock, trail?:{dur,dps,w}, dr?, roll?}
    field  {dur, r, slow}                          — slow aura following player
    freeze {r, dur}                                — freeze (frozen take +50% dmg)
    guard  {dur, dr, thornsDps?, thornsR?, pulse?:{every,r,dmg,knock}}
    decoy  {dur, explode:{r,dmg,knock}}            — taunt then explode
    leap   {dist, burst:{r,dmg,knock}}             — jump + landing burst
*/
const CHARACTERS = [
  { id: "pasako", name: "パサパサココ", type: "kusa",
    desc: "風にのって タネをはこぶ、こうやの あんないやく。",
    hp: 100, spd: 230,
    atk: { label: "リーフカッター", dmg: 13, interval: 0.45, range: 340,
           bullet: { kind: "leaf", speed: 480, size: 9 } },
    skill: { kind: "gust", name: "かぜのタネ", cd: 9,
             desc: "つむじかぜで カゲをふきとばし、タネをひきよせて しばらく れんしゃが はやくなる",
             r: 250, dmg: 8, knock: 320, haste: { mul: 1.4, dur: 4 } } },

  { id: "mofuwafun", name: "モフワフン", type: "fairy",
    desc: "いやしのわたぐもで なかまを つつみこむ。",
    hp: 95, spd: 195,
    atk: { label: "わたまりショット", dmg: 12, interval: 0.55, range: 330,
           bullet: { kind: "cotton", speed: 280, size: 11, homing: 3.2 } },
    skill: { kind: "heal", name: "いやしのわたぐも", cd: 16,
             desc: "HPを 35% かいふくして、いちどだけ こうげきをふせぐ わたのシールドをはる",
             healPct: 0.35, shieldDur: 10 } },

  { id: "mowafuwan", name: "モワフワン", type: "hikou",
    desc: "くもにのって そらをまう。あめも にじも おてのもの。",
    hp: 90, spd: 225,
    atk: { label: "かぜのやいば", dmg: 12, interval: 0.42, range: 360,
           bullet: { kind: "wind", speed: 540, size: 9, pierce: 1 } },
    skill: { kind: "blink", name: "おおぞらワープ", cd: 7,
             desc: "くもにのって すすむほうこうへ ひとっとび。とうちゃくと同時に かぜが はじける",
             dist: 240, burst: { r: 110, dmg: 22, knock: 200 } } },

  { id: "lapurun", name: "ラプルン", type: "mizu",
    desc: "きれいな かわにすむ。まるい しっぽで しぶきをあげる。",
    hp: 115, spd: 200,
    atk: { label: "バブルボム", dmg: 14, interval: 0.55, range: 320,
           bullet: { kind: "bubble", speed: 380, size: 11, splash: 60 } },
    skill: { kind: "burst", name: "おおなみ", cd: 10,
             desc: "おおきな みずのわを よびおこし、ひろいはんいの カゲを なぎはらう",
             r: 290, dmg: 34, knock: 330, color: "#6fc0f2" } },

  { id: "mizugorou", name: "ミズゴロウ", type: "mizu",
    desc: "みずのなかを すいすいおよぐ げんきもの。",
    hp: 105, spd: 235,
    atk: { label: "ウォータージェット", dmg: 11, interval: 0.38, range: 350,
           bullet: { kind: "jet", speed: 580, size: 8 } },
    skill: { kind: "dash", name: "すいすいダッシュ", cd: 6,
             desc: "みずのように かけぬける。とおったあとに カゲをやく みずのみちが のこる",
             dur: 0.45, mul: 2.9, dmg: 18, knock: 160,
             trail: { dur: 2.2, dps: 22, w: 46 } } },

  { id: "chirutto", name: "チルット", type: "hikou",
    desc: "きれいな こえで うたう、わたぐもの ことり。",
    hp: 85, spd: 240,
    atk: { label: "おんぷビーム", dmg: 8, interval: 0.3, range: 360,
           bullet: { kind: "note", speed: 500, size: 9, pierce: 2 } },
    skill: { kind: "field", name: "こもりうた", cd: 12,
             desc: "うたごえの フィールドをはる。なかにいる カゲは うごきが とても おそくなる",
             dur: 5, r: 270, slow: 0.45 } },

  { id: "hinoarashi", name: "ヒノアラシ", type: "honoo",
    desc: "おとなしいけど、なかまのピンチには せなかの ほのおが もえあがる。",
    hp: 100, spd: 215,
    atk: { label: "ひのこショット", dmg: 12, interval: 0.42, range: 330,
           bullet: { kind: "ember", speed: 460, size: 9, burn: { dps: 5, dur: 2 } } },
    skill: { kind: "burst", name: "ひのこバースト", cd: 9,
             desc: "ほのおを ふきあげて まわりのカゲを けちらし、もえつづける やけどを あたえる",
             r: 230, dmg: 40, knock: 250, burn: { dps: 8, dur: 3 }, color: "#f78f63" } },

  { id: "pochama", name: "ポッチャマ", type: "mizu",
    desc: "きれいずきで まじめ。つめたい いぶきを あやつる。",
    hp: 105, spd: 210,
    atk: { label: "アイスシャード", dmg: 12, interval: 0.46, range: 340,
           bullet: { kind: "ice", speed: 480, size: 9, slow: { mul: 0.6, dur: 1.2 } } },
    skill: { kind: "freeze", name: "こおりのいぶき", cd: 13,
             desc: "まわりのカゲを こおらせる。こおったカゲは うけるダメージが おおきくなる",
             r: 270, dur: 2.5 } },

  { id: "naetoru", name: "ナエトル", type: "kusa",
    desc: "せなかのタネと どっしりかまえる、がまんづよいこ。",
    hp: 145, spd: 175,
    atk: { label: "ハッパカッター", dmg: 19, interval: 0.68, range: 310,
           bullet: { kind: "razor", speed: 420, size: 13 } },
    skill: { kind: "guard", name: "いばらのまもり", cd: 12,
             desc: "みどりの いばらをまとう。うけるダメージが へり、ちかづくカゲに トゲがささる",
             dur: 5, dr: 0.7, thornsDps: 26, thornsR: 85 } },

  { id: "gonbe", name: "ゴンベ", type: "normal",
    desc: "なんでもよくたべる ちからもち。ころがれば だれにも とめられない。",
    hp: 175, spd: 165,
    atk: { label: "がぶりとかみつく", dmg: 24, interval: 0.6, range: 125, melee: true, arc: 1.6 },
    skill: { kind: "dash", name: "ころがりプレス", cd: 9,
             desc: "ごろんところがって つきすすむ。ぶつかったカゲを おおきく はねとばす",
             dur: 1.1, mul: 2.2, dmg: 30, knock: 340, dr: 0.6, roll: true } },

  { id: "karappai", name: "カラッパイ", type: "jimen",
    desc: "じぶんでつくった いわのおうちが じまん。まもりは てっぺき。",
    hp: 135, spd: 185,
    atk: { label: "いわなげ", dmg: 16, interval: 0.62, range: 320,
           bullet: { kind: "rock", speed: 400, size: 10, splash: 70 } },
    skill: { kind: "guard", name: "こうらガード", cd: 11,
             desc: "おうちにこもって むてきになる。こもっているあいだ、いわのかけらが まわりにとびちる",
             dur: 2.5, dr: 1.0, pulse: { every: 0.5, r: 150, dmg: 10, knock: 160 } } },

  { id: "hoshisuna", name: "ホシスナ", type: "jimen",
    desc: "すなにまぎれるのが とくい。ふしぎな すなで ばける。",
    hp: 95, spd: 220,
    atk: { label: "さんれんすなだま", dmg: 8, interval: 0.5, range: 260,
           bullet: { kind: "sand", speed: 430, size: 8, count: 3, spread: 0.42 } },
    skill: { kind: "decoy", name: "すなのみがわり", cd: 11,
             desc: "すなのぶんしんをおく。カゲは ぶんしんに むらがり、さいごに 大ばくはつする",
             dur: 4, explode: { r: 190, dmg: 50, knock: 280 } } },

  { id: "hirari", name: "ヒラリパ", type: "hikou",
    desc: "はなびらと いっしょに まいおどる スピードスター。",
    hp: 85, spd: 250,
    atk: { label: "はなびらのまい", dmg: 9, interval: 0.38, range: 340,
           bullet: { kind: "petal", speed: 540, size: 8, count: 2, spread: 0.16 } },
    skill: { kind: "dash", name: "ひらりターン", cd: 6,
             desc: "はねをひるがえし いっしゅんで かけぬけ、すれちがった カゲを きりさく",
             dur: 0.32, mul: 4.2, dmg: 28, knock: 140 } },

  { id: "mimiroru", name: "ミミロル", type: "normal",
    desc: "ながいみみが ぶき。みみのパンチは いがいと つよい。",
    hp: 100, spd: 225,
    atk: { label: "みみアタック", dmg: 16, interval: 0.4, range: 135, melee: true, arc: 1.5 },
    skill: { kind: "leap", name: "ぴょんとプレス", cd: 8,
             desc: "おおきくジャンプして ちゃくち！ じめんを ゆらして まわりのカゲを はねとばす",
             dist: 210, burst: { r: 170, dmg: 38, knock: 310 } } },
];

const CHAR_BY_ID = {};
for (const ch of CHARACTERS) CHAR_BY_ID[ch.id] = ch;

/* ---------- drawing helpers ---------- */
function ci(c, x, y, r, fill, stroke, lw = 3.5) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function el(c, x, y, rx, ry, rot, fill, stroke, lw = 3.5) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function eyes(c, dx, y, r = 5, col = "#383028") {
  for (const s of [-1, 1]) {
    ci(c, s * dx, y, r, col);
    ci(c, s * dx - r * 0.32, y - r * 0.32, r * 0.34, "#ffffff");
  }
}
function blush(c, dx, y, r = 6) {
  for (const s of [-1, 1]) ci(c, s * dx, y, r, "rgba(247,148,165,0.5)");
}
function smile(c, x, y, w, col = "#5a4a38") {
  c.beginPath(); c.arc(x, y, w, 0.15 * Math.PI, 0.85 * Math.PI);
  c.strokeStyle = col; c.lineWidth = 3; c.lineCap = "round"; c.stroke();
}
function earPointy(c, x, y, rot, len, w, fill, stroke) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(-w, 6);
  c.quadraticCurveTo(-w * 0.6, -len * 0.7, 0, -len);
  c.quadraticCurveTo(w * 0.6, -len * 0.7, w, 6);
  c.quadraticCurveTo(0, 14, -w, 6);
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3.5; c.lineJoin = "round"; c.stroke(); }
  c.restore();
}
function leaf(c, x, y, rot, len, fill, stroke) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.55, -len * 0.45, len, 0);
  c.quadraticCurveTo(len * 0.55, len * 0.45, 0, 0);
  c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2.5; c.stroke(); }
  c.restore();
}
function flame(c, x, y, s, c1, c2) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 12);
  c.bezierCurveTo(-11, 5, -8, -8, 0, -17);
  c.bezierCurveTo(8, -8, 11, 5, 0, 12);
  c.closePath(); c.fillStyle = c1; c.fill();
  c.beginPath(); c.moveTo(0, 9);
  c.bezierCurveTo(-6, 4, -4, -3, 0, -8);
  c.bezierCurveTo(4, -3, 6, 4, 0, 9);
  c.closePath(); c.fillStyle = c2; c.fill();
  c.restore();
}
function cloudBlob(c, x, y, r, fill, stroke) {
  c.beginPath();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const br = r * 0.42;
    c.moveTo(x + Math.cos(a) * r + br, y + Math.sin(a) * r);
    c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, br, 0, Math.PI * 2);
  }
  c.fillStyle = stroke; c.fill();
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const br = r * 0.42 - 3;
    c.moveTo(x + Math.cos(a) * r + br, y + Math.sin(a) * r);
    c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, br, 0, Math.PI * 2);
  }
  ci(c, x, y, r + 2, null);
  c.fillStyle = fill; c.fill();
  ci(c, x, y, r * 1.05, fill);
}

/* ---------- per-character art ---------- */
const ART = {
  pasako(c) { // たれ目の子犬・くさ
    earPointy(c, -24, -28, -0.5, 30, 11, "#cda66f", "#94713f");
    earPointy(c, 24, -28, 0.5, 30, 11, "#cda66f", "#94713f");
    leaf(c, 30, 22, 0.5, 26, "#7dbb56", "#4f7f37");
    ci(c, 0, 2, 38, "#e3bf8b", "#94713f");
    leaf(c, -4, -38, -1.9, 16, "#cda66f");
    leaf(c, 2, -40, -1.3, 16, "#cda66f");
    el(c, 0, 16, 16, 12, 0, "#f4e4c3");
    eyes(c, 15, -5, 5.2);
    blush(c, 26, 8, 5.5);
    ci(c, 0, 9, 3.4, "#6b5236");
    smile(c, 0, 13, 6);
  },
  mofuwafun(c) { // ひつじ・フェアリー
    cloudBlob(c, 0, 0, 30, "#fdfaf3", "#cabfae");
    el(c, -20, -14, 9, 6, -0.5, "#e8d9c0", "#b7a283");
    el(c, 20, -14, 9, 6, 0.5, "#e8d9c0", "#b7a283");
    el(c, 0, 6, 16, 18, 0, "#8f6a4a", "#6e4e33");
    eyes(c, 7, 2, 4.6, "#2e2419");
    blush(c, 11, 12, 4);
    smile(c, 0, 12, 4.5, "#3f2f1f");
    el(c, -12, 38, 5, 7, 0, "#8f6a4a");
    el(c, 12, 38, 5, 7, 0, "#8f6a4a");
  },
  mowafuwan(c) { // わたぐも・ひこう
    ci(c, -20, 14, 16, "#ffffff", "#b9c8dd");
    ci(c, 20, 14, 16, "#ffffff", "#b9c8dd");
    ci(c, 0, 18, 19, "#ffffff", "#b9c8dd");
    ci(c, -20, 14, 14, "#ffffff");
    ci(c, 20, 14, 14, "#ffffff");
    ci(c, 0, 18, 17, "#ffffff");
    el(c, -36, 0, 12, 7, -0.6, "#ffffff", "#b9c8dd");
    el(c, 36, 0, 12, 7, 0.6, "#ffffff", "#b9c8dd");
    ci(c, 0, -16, 22, "#c4e2f6", "#7fa9cc");
    ci(c, 0, -34, 7, "#ffffff", "#b9c8dd");
    eyes(c, 9, -18, 4.8, "#33455c");
    blush(c, 16, -8, 4.5);
    smile(c, 0, -10, 4, "#4a6076");
  },
  lapurun(c) { // みずのこ
    earPointy(c, 0, -32, 0, 26, 9, "#5aa7d8", "#39759f");
    ci(c, 0, 4, 37, "#7cc4ef", "#3f7fb0");
    el(c, 0, 20, 19, 13, 0, "#dbeffc");
    c.beginPath(); c.arc(-14, -10, 14, Math.PI * 0.9, Math.PI * 1.5);
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 4; c.lineCap = "round"; c.stroke();
    eyes(c, 14, -3, 5.4, "#26425c");
    blush(c, 25, 9, 5);
    smile(c, 0, 9, 5.5, "#2e5d80");
  },
  mizugorou(c) { // みずタイプのこ
    earPointy(c, 0, -30, 0, 26, 12, "#b9e2f0", "#5f93ad");
    ci(c, 0, 4, 36, "#8fd0e8", "#4c8cab");
    el(c, 0, 22, 18, 11, 0, "#d6f0f8");
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 31, 8);
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        const a2 = a + Math.PI / 5;
        c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
        c.lineTo(Math.cos(a2) * 4.5, Math.sin(a2) * 4.5);
      }
      c.closePath(); c.fillStyle = "#f4a259"; c.fill();
      c.strokeStyle = "#c97c35"; c.lineWidth = 2; c.lineJoin = "round"; c.stroke();
      c.restore();
    }
    eyes(c, 14, -4, 5.6, "#26425c");
    smile(c, 0, 10, 6, "#2e5d80");
  },
  chirutto(c) { // あおいことり・わたぐものはね
    for (const s of [-1, 1]) {
      ci(c, s * 30, 6, 11, "#ffffff", "#b9c8dd");
      ci(c, s * 40, -2, 9, "#ffffff", "#b9c8dd");
      ci(c, s * 36, 12, 8, "#ffffff", "#b9c8dd");
    }
    ci(c, 0, 0, 30, "#79b9ed", "#477fb5");
    c.strokeStyle = "#477fb5"; c.lineWidth = 3.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(-4, -28); c.quadraticCurveTo(-8, -42, 2, -42); c.stroke();
    c.beginPath(); c.moveTo(6, -27); c.quadraticCurveTo(10, -38, 18, -34); c.stroke();
    el(c, 0, 16, 15, 10, 0, "#eaf4fc");
    c.beginPath(); c.moveTo(-5, 2); c.lineTo(5, 2); c.lineTo(0, 9); c.closePath();
    c.fillStyle = "#f0c33c"; c.fill(); c.strokeStyle = "#bd9220"; c.lineWidth = 2; c.stroke();
    eyes(c, 13, -6, 5, "#2e3f55");
    blush(c, 22, 6, 4.5);
  },
  hinoarashi(c) { // ほのおのこ
    flame(c, -20, -34, 1.0, "#f26d3d", "#fcd05a");
    flame(c, 0, -42, 1.25, "#f26d3d", "#fcd05a");
    flame(c, 20, -34, 1.0, "#f26d3d", "#fcd05a");
    el(c, 0, 4, 32, 36, 0, "#f2e3c4", "#9c7f57");
    c.save();
    c.beginPath(); c.ellipse(0, 4, 32, 36, 0, 0, Math.PI * 2); c.clip();
    el(c, 0, -14, 34, 26, 0, "#3d5a6e");
    c.restore();
    el(c, 0, 4, 32, 36, 0, null, "#3a4a55", 3.5);
    eyes(c, 13, -12, 5, "#1f2c35");
    ci(c, 0, 2, 3, "#6b5236");
    blush(c, 22, 10, 5);
    smile(c, 0, 10, 5);
  },
  pochama(c) { // ペンギンのこ
    el(c, 0, 18, 25, 22, 0, "#bcd9f2", "#5f88b5");
    ci(c, 0, -12, 28, "#69a8e8", "#3a6fae");
    el(c, -11, -10, 10.5, 13, 0, "#ffffff");
    el(c, 11, -10, 10.5, 13, 0, "#ffffff");
    c.beginPath(); c.arc(0, 16, 24, Math.PI * 1.05, Math.PI * 1.95);
    c.strokeStyle = "#3a6fae"; c.lineWidth = 4; c.lineCap = "round"; c.stroke();
    eyes(c, 11, -9, 5, "#22344e");
    el(c, 0, 1, 6.5, 4.5, 0, "#f5c542", "#bd9220", 2);
    blush(c, 21, -1, 4.5);
    el(c, -10, 40, 7, 4, 0, "#f5c542", "#bd9220", 2);
    el(c, 10, 40, 7, 4, 0, "#f5c542", "#bd9220", 2);
  },
  naetoru(c) { // こうらとめのこ
    el(c, 0, 28, 27, 15, 0, "#8a5a3b", "#5f3c25");
    el(c, 0, 25, 22, 10, 0, "#a6713f");
    c.strokeStyle = "#5f3c25"; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, -34); c.lineTo(0, -46); c.stroke();
    leaf(c, 0, -46, -0.6, 18, "#7dbb56", "#4f7f37");
    leaf(c, 0, -46, Math.PI - 2.5, 18, "#7dbb56", "#4f7f37");
    ci(c, 0, -6, 31, "#9ed86b", "#5b8f3e");
    c.save();
    c.beginPath(); c.arc(0, -6, 31, 0, Math.PI * 2); c.clip();
    el(c, 0, 16, 30, 14, 0, "#f5e388");
    c.restore();
    eyes(c, 13, -8, 5.2, "#3d3520");
    blush(c, 23, 2, 4.5);
    smile(c, 0, 8, 5, "#6e6230");
  },
  gonbe(c) { // おおきくてまるいこ
    earPointy(c, -22, -32, -0.4, 18, 10, "#3f7d8c", "#2a5560");
    earPointy(c, 22, -32, 0.4, 18, 10, "#3f7d8c", "#2a5560");
    el(c, 0, 4, 36, 39, 0, "#4b8a99", "#2a5560");
    c.save();
    c.beginPath(); c.ellipse(0, 4, 36, 39, 0, 0, Math.PI * 2); c.clip();
    el(c, 0, 32, 30, 24, 0, "#f1e3c0");
    c.restore();
    el(c, -33, 16, 8, 12, 0.4, "#4b8a99", "#2a5560");
    el(c, 33, 16, 8, 12, -0.4, "#4b8a99", "#2a5560");
    eyes(c, 13, -10, 5, "#1e333a");
    c.beginPath(); c.arc(0, 4, 9, 0, Math.PI);
    c.fillStyle = "#7a3b46"; c.fill();
    c.beginPath(); c.moveTo(-6, 4); c.lineTo(-2, 4); c.lineTo(-4, 9); c.closePath();
    c.fillStyle = "#ffffff"; c.fill();
    blush(c, 24, 2, 5.5);
  },
  karappai(c) { // いわのおうちのこ
    c.beginPath();
    c.moveTo(-34, 30);
    c.quadraticCurveTo(-38, -8, -18, -26);
    c.quadraticCurveTo(0, -40, 18, -26);
    c.quadraticCurveTo(38, -8, 34, 30);
    c.quadraticCurveTo(0, 38, -34, 30);
    c.closePath();
    c.fillStyle = "#a8a29a"; c.fill();
    c.strokeStyle = "#6e6962"; c.lineWidth = 3.5; c.lineJoin = "round"; c.stroke();
    ci(c, -16, -12, 6, "#8f8a83");
    ci(c, 12, -20, 5, "#8f8a83");
    ci(c, 20, 2, 7, "#8f8a83");
    ci(c, -4, 4, 4, "#8f8a83");
    c.beginPath();
    c.moveTo(-15, 31); c.quadraticCurveTo(-15, 8, 0, 8);
    c.quadraticCurveTo(15, 8, 15, 31); c.closePath();
    c.fillStyle = "#332d28"; c.fill();
    eyes(c, 6, 22, 4.4, "#f5e8c8");
    ci(c, -6, 22, 2, "#332d28"); ci(c, 6, 22, 2, "#332d28");
    el(c, -24, 34, 8, 5, 0.2, "#d2a45f", "#9c7536", 2.5);
    el(c, 24, 34, 8, 5, -0.2, "#d2a45f", "#9c7536", 2.5);
  },
  hoshisuna(c) { // すなのこ
    c.beginPath();
    c.moveTo(-36, 36);
    c.quadraticCurveTo(-20, 30, -16, 6);
    c.quadraticCurveTo(-12, -26, 0, -42);
    c.quadraticCurveTo(12, -26, 16, 6);
    c.quadraticCurveTo(20, 30, 36, 36);
    c.quadraticCurveTo(12, 42, 0, 41);
    c.quadraticCurveTo(-12, 42, -36, 36);
    c.closePath();
    c.fillStyle = "#e2c98f"; c.fill();
    c.strokeStyle = "#ad8c52"; c.lineWidth = 3.5; c.lineJoin = "round"; c.stroke();
    ci(c, -8, -14, 1.8, "#c2a463");
    ci(c, 9, -4, 1.8, "#c2a463");
    ci(c, -14, 14, 1.8, "#c2a463");
    ci(c, 14, 18, 1.8, "#c2a463");
    eyes(c, 9, 0, 4.6, "#54421f");
    blush(c, 17, 10, 4);
    smile(c, 0, 8, 4.5, "#7a5e2c");
  },
  hirari(c) { // ことり
    el(c, 26, 22, 14, 5, 0.5, "#6aa6e0", "#3f6fa3");
    el(c, 30, 18, 14, 5, 0.3, "#6aa6e0", "#3f6fa3");
    el(c, 0, 12, 26, 22, 0, "#efe0c2", "#a08550");
    ci(c, -4, -16, 21, "#6aa6e0", "#3f6fa3");
    el(c, 10, 10, 16, 9, 0.5, "#6aa6e0", "#3f6fa3");
    c.beginPath(); c.moveTo(-24, -14); c.lineTo(-33, -10); c.lineTo(-24, -7); c.closePath();
    c.fillStyle = "#f0c33c"; c.fill(); c.strokeStyle = "#bd9220"; c.lineWidth = 2; c.stroke();
    eyes(c, 0, -17, 4.6, "#243a52");
    blush(c, 8, -8, 4);
  },
  mimiroru(c) { // ながいみみのこ
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 13, -26); c.rotate(s * 0.18);
      el(c, 0, -18, 8.5, 24, 0, "#b4845c", "#7d5536");
      ci(c, 0, -38, 11, "#f3e6cf", "#bda988");
      c.restore();
    }
    ci(c, 0, 4, 32, "#b4845c", "#7d5536");
    for (let i = -2; i <= 2; i++) ci(c, i * 12, 30, 8, "#f3e6cf", "#bda988", 2.5);
    el(c, 0, 14, 14, 10, 0, "#e8d4b8");
    eyes(c, 12, -4, 5.2, "#4a3220");
    blush(c, 22, 6, 5);
    smile(c, 0, 10, 5, "#6e4e33");
  },
};

/* ---------- sprite factory ---------- */
const _spriteCache = {};
function makeSprite(id, size) {
  const key = id + "_" + size;
  if (_spriteCache[key]) return _spriteCache[key];
  const cv = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = size * dpr; cv.height = size * dpr;
  const c = cv.getContext("2d");
  c.scale((size * dpr) / 130, (size * dpr) / 130);
  c.translate(65, 65);
  c.lineJoin = "round"; c.lineCap = "round";
  ART[id](c);
  _spriteCache[key] = { canvas: cv, size };
  return _spriteCache[key];
}
function drawSpriteInto(canvasEl, id) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvasEl.clientWidth || parseInt(canvasEl.getAttribute("width")) || 76;
  canvasEl.width = w * dpr; canvasEl.height = w * dpr;
  const c = canvasEl.getContext("2d");
  const sp = makeSprite(id, 128);
  c.drawImage(sp.canvas, 0, 0, canvasEl.width, canvasEl.height);
}
