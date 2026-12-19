(() => {
"use strict";
const $ = id => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");

// name, price, colour
const VEHICLES = [["Skateboard",0,"#ff8a5c"],["Scooter",80,"#5ff5d0"],["Bicycle",180,"#ffd45c"],["Go-kart",320,"#ff5c7a"],
  ["Motorbike",500,"#7aa2ff"],["Hoverboard",750,"#c77dff"],["Rocket",1100,"#eeeeee"],["UFO",1600,"#8dff6a"]];
const SKINS = [["Shadow",0,"#05030d"],["Crimson",60,"#8c1230"],["Ocean",120,"#0b5d86"],["Forest",200,"#1d6b43"],["Gold",400,"#b8860b"]];
const UPGRADES = [["armor","Armor: extra hits"],["magnet","Magnet: pulls coins"],["spring","Spring: higher jump"]];
// name, sky top, sky bottom, hills, weather, obstacle types
const LEVELS = [
  ["Twilight Hills","#1b1147","#ff8a70","#3b1d55","",["spike","rocks"]],
  ["Neon City","#050a2a","#1f7a8c","#14213d","city",["spike","bar","mace"]],
  ["Desert Heat","#d9793f","#ffd89c","#a3522f","",["spike","tall","zap","train"]],
  ["Deep Forest","#0f3d33","#9fd8a0","#14523a","leaf",["bar","spike","tall","turret","train"]],
  ["Snow Peaks","#4a6fa5","#e8f4ff","#8aa9c9","snow",["spike","saw","laser","train"]],
  ["Rainy Docks","#1c2733","#607489","#22303f","rain",["bar","saw","tall","mace","zap","train"]],
  ["Coral Coast","#0077a8","#ffc2a1","#00587a","",["drone","spike","saw","mace","zap","train"]],
  ["Volcano","#2b0504","#e8542f","#4a0f0a","ember",["tall","saw","drone","rocks","laser","train"]],
  ["Candy Sky","#8e5bd6","#ffc1e3","#b06ac9","snow",["bar","drone","saw","spike","mace","turret","zap","train"]],
  ["Outer Space","#000008","#2a1b5e","#17103a","stars",["spike","bar","tall","saw","drone","rocks","mace","zap","laser","turret","train"]]];

let save = { coins:0, unlocked:1, owned:[0], vehicle:0, skins:[0], skin:0, up:{} };
try { Object.assign(save, JSON.parse(localStorage.getItem("shadowRunnerSave"))); } catch (e) {}
const store = () => { try { localStorage.setItem("shadowRunnerSave", JSON.stringify(save)); } catch (e) {} };
const upg = (v = save.vehicle) => save.up[v] || (save.up[v] = { armor:0, magnet:0, spring:0 });

let W = 800, H = 450, ground = 360, state = "loading", level = 0, last = 0, time = 0, scroll = 0, audio, touchY = 0;
let p = { x:110, y:360, vy:0, jumps:0, slide:0, safe:0, armor:0 };
let things = [], sparks = [], pops = [], speed = 0, distance = 0, coins = 0, gap = 0;
const goal = () => 4000 + level * 900;

function resize() {
  const cw = innerWidth, ch = innerHeight, r = Math.min(devicePixelRatio || 1, 2), k = Math.min(cw / 640, ch / 400), old = ground;
  W = cw / k; H = ch / k; ground = H * (ch > cw ? 0.68 : 0.8);
  canvas.width = cw * r; canvas.height = ch * r; ctx.setTransform(k * r, 0, 0, k * r, 0, 0);
  p.y += ground - old; things.forEach(t => t.y += ground - old);
}
function beep(a, b, len) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
}
function burst(x, y, color, n = 8) {
  while (n--) sparks.push({ x, y, color, vx:Math.random() * 260 - 130, vy:-Math.random() * 230, life:0.5 });
}

/* ---------- screens ---------- */
const btn = (a, text, i = 0, extra = "") => `<button data-a="${a}" data-i="${i}" ${extra}>${text}</button>`;
function show(title, body) {
  $("panel").innerHTML = `<h1>${title}</h1>${body}`; $("panel").hidden = false;
  $("hud").hidden = $("pad").hidden = true;
}
function menu() {
  state = "menu"; things = [];
  show("Shadow Runner", `<p>Coins: ${save.coins}</p><div class="menu">${btn("levels","Play",0,'class="main"')}
    ${btn("shop","Vehicle shop")}${btn("skins","Characters")}</div>
    <p>Jump: Space, Up or tap. Slide: Down or swipe down.</p><p><small>Version 9 - train fully safe</small></p>`);
}
function levels() {
  show("Levels", `<div class="grid">${LEVELS.map((l, i) => btn("start", `${i + 1}. ${l[0]}<small>${i < save.unlocked ? "Play" : "Locked"}</small>`, i,
    i < save.unlocked ? "" : "disabled")).join("")}</div><div class="menu">${btn("menu","Back")}</div>`);
}
function card(action, list, i, owned, selected) {
  const [name, price] = list[i], has = owned.includes(i);
  return btn(action, `<canvas width="140" height="90" data-v="${action === "vehicle" ? i : save.vehicle}" data-s="${action === "skin" ? i : save.skin}"></canvas>
    ${name}<small>${selected === i ? "Selected" : has ? "Select" : price + " coins"}</small>`, i,
    `class="${selected === i ? "on" : ""}" ${!has && save.coins < price ? "disabled" : ""}`);
}
function previews() {
  $("panel").querySelectorAll("canvas").forEach(c => rider(c.getContext("2d"), 70, 80, +c.dataset.v, +c.dataset.s));
}
function shop() {
  const u = upg();
  show("Vehicle shop", `<p>Coins: ${save.coins}</p><div class="grid">${VEHICLES.map((v, i) => card("vehicle", VEHICLES, i, save.owned, save.vehicle)).join("")}</div>
    <p>Upgrades for your ${VEHICLES[save.vehicle][0]}</p><div class="grid">${UPGRADES.map(([key, label]) => {
      const n = u[key], price = 100 * (n + 1);
      return btn("upgrade", `${label}<small>Level ${n}/3 ${n < 3 ? "- " + price + " coins" : "(max)"}</small>`, key, n > 2 || save.coins < price ? "disabled" : "");
    }).join("")}</div><div class="menu">${btn("menu","Back")}</div>`);
  previews();
}
function skins() {
  show("Characters", `<p>Coins: ${save.coins}</p><div class="grid">${SKINS.map((s, i) => card("skin", SKINS, i, save.skins, save.skin)).join("")}</div>
    <div class="menu">${btn("menu","Back")}</div>`);
  previews();
}
function buy(list, owned, key, i) {
  if (!owned.includes(i)) {
    if (save.coins < list[i][1]) return;
    save.coins -= list[i][1]; owned.push(i); beep(600, 1200, 0.2);
  }
  save[key] = i; store();
}

/* ---------- gameplay ---------- */
function resume() { state = "run"; $("panel").hidden = true; $("hud").hidden = $("pad").hidden = false; }
function start(i) {
  level = i; things = []; sparks = []; pops = []; distance = coins = 0; gap = 400; speed = 300 + i * 36;
  p = { x:110, y:ground, vy:0, jumps:0, slide:0, safe:0, armor:upg().armor };
  resume(); beep(440, 660, 0.1);
}
function pause() {
  if (state !== "run") return;
  state = "pause";
  show("Paused", `<div class="menu">${btn("resume","Resume",0,'class="main"')}${btn("start","Restart",level)}${btn("menu","Main menu")}</div>`);
}
const NAMES = { spike:"a spike", tall:"a tall spike", bar:"the hanging box", saw:"a saw", drone:"a drone", rocks:"spiky rocks", mace:"the spiked ball", zap:"the electric beam", laser:"the laser", turret:"a turret" };
function end(won, cause = "") {
  state = "end";
  const bonus = won ? 30 + level * 15 : 0;
  save.coins += coins + bonus;
  if (won) save.unlocked = Math.max(save.unlocked, Math.min(10, level + 2));
  store(); beep(won ? 500 : 300, won ? 1400 : 50, 0.5);
  show(won ? "Level completed" : "Game over", `<p>${cause ? "You hit " + NAMES[cause] + ". " : ""}Coins collected: ${coins}. Level bonus: ${bonus}. Balance: ${save.coins}.</p><div class="menu">
    ${won && level < 9 ? btn("start","Next level",level + 1,'class="main"') : ""}${btn("start",won ? "Replay" : "Restart",level)}
    ${btn("shop","Vehicle shop")}${btn("menu","Main menu")}</div>`);
}
function jump() {
  if (state !== "run" || p.jumps >= 2) return;
  p.vy = -(690 + upg().spring * 35); p.jumps++; p.slide = 0; beep(280, 620, 0.12); burst(p.x, p.y, "#fff");
}
function slide() {
  if (state !== "run") return;
  if (p.y < ground) p.vy = 900;
  p.slide = 0.6; beep(200, 120, 0.1);
}
function spawn() {
  const types = LEVELS[level][5], type = types[Math.random() * types.length | 0], x = W + 40;
  let [w, h, lift] = { spike:[34,40,0], tall:[30,85,0], bar:[70,50,38], saw:[40,40,0], drone:[46,26,40], rocks:[60,46,0], mace:[46,46,40], zap:[92,20,20], laser:[92,14,44], turret:[42,42,0], train:[230,60,0] }[type];
  if (level === 1 && type === "bar") [w, h] = [46, 30]; // smaller boxes in level 2
  things.push({ type, x, y:ground - lift - h, w, h });
  if (type === "train") {   // safe to ride over; the roof holds double-value coins
    things.push({ type:"coin", v:2, x:x + 150, y:ground - 100, w:0, h:0 });   // one x2 coin
    gap = speed * (1.1 + Math.random() * 0.4) + 520; return;
  }
  const high = Math.random() < 0.5 ? 30 : 120;
  for (let i = 0; i < 3; i++) things.push({ type:"coin", x:x + 170 + i * 36, y:ground - high, w:0, h:0 });
  gap = speed * (1.25 - level * 0.03 + Math.random() * 0.4);
}
function update(dt) {
  if (state === "pause" || state === "end") return;
  time += dt; scroll += (state === "run" ? speed : 60) * dt;
  sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 600 * dt; s.life -= dt; });
  sparks = sparks.filter(s => s.life > 0);
  pops.forEach(q => { q.y -= 45 * dt; q.life -= dt; }); pops = pops.filter(q => q.life > 0);
  if (state !== "run") return;
  speed += (3 + level * 0.5) * dt; distance += speed * dt; gap -= speed * dt; p.slide -= dt; p.safe -= dt;
  p.vy += 2000 * dt; p.y += p.vy * dt;
  let floor = ground;   // trains are platforms: the front ramp rises to a flat roof
  things.forEach(t => { if (t.type === "train" && p.x > t.x && p.x < t.x + t.w)
    floor = Math.min(floor, ground - (p.x < t.x + 70 ? (p.x - t.x) / 70 * t.h : t.h)); });
  if (p.y >= floor) { p.y = floor; p.vy = 0; p.jumps = 0; }
  if (gap <= 0 && distance < goal() - W) spawn();
  const top = p.y - (p.slide > 0 ? 34 : 78), pull = upg().magnet * 55;
  // no damage at all while on, or just before/after, a train
  const nearTrain = things.some(r => r.type === "train" && p.x > r.x - 30 && p.x < r.x + r.w + 90);
  let hit = "";
  things = things.filter(t => {
    t.x -= speed * dt * (t.type === "saw" ? 1.15 : 1);
    if (t.type === "coin") {
      const dx = p.x - t.x, dy = p.y - 35 - t.y, d = Math.hypot(dx, dy);
      if (d < pull) { t.x += dx * dt * 12; t.y += dy * dt * 12; }
      if (Math.abs(dx) < 34 && t.y > top - 10 && t.y < p.y + 10) { coins += t.v || 1; beep(t.v ? 1200 : 900, 1700, 0.08); burst(t.x, t.y, "#ffd45c", t.v ? 16 : 8); if (t.v) pops.push({ x:t.x, y:t.y, life:0.9 }); return false; }
    } else if (t.type !== "train" && !nearTrain && p.safe <= 0 && p.x + 18 > t.x + 6 && p.x - 18 < t.x + t.w - 6 && p.y > t.y + 8 && top < t.y + t.h - 4) hit = t.type;
    return t.x + t.w > -30;
  });
  if (hit) {
    burst(p.x, p.y - 30, "#ff5c7a", 20);
    if (p.armor > 0) { p.armor--; p.safe = 1.2; beep(180, 90, 0.2); } else return end(false, hit);
  }
  if (distance >= goal()) end(true);
}

/* ---------- drawing ---------- */
function shape(c, color, ...pts) {
  c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill();
}
function line(c, color, width, ...pts) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = "round";
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
}
function dot(c, x, y, rx, color, ry = rx) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, Math.max(0.5, rx), ry, 0, 0, 7); c.fill();
}
function wheel(c, x, y, r) {
  dot(c, x, y, r, "#111"); dot(c, x, y, r * 0.55, "#ccc");
  line(c, "#333", 2, [x - Math.cos(scroll / 12) * r * .5, y - Math.sin(scroll / 12) * r * .5], [x + Math.cos(scroll / 12) * r * .5, y + Math.sin(scroll / 12) * r * .5]);
}
// Draws vehicle v with skin s; (x, y) is the point touching the ground.
function rider(c, x, y, v, s, sliding) {
  const col = VEHICLES[v][2], ink = SKINS[s][2], wave = Math.sin(time * 14) * 4;
  const seat = y - [10, 12, 30, 16, 26, 18, 30, 24][v], head = seat - (sliding ? 16 : 40), lean = sliding ? -12 : 7;
  line(c, "#ff5c7a", 5, [x + lean, head + 11], [x - 25, head + 8 + wave], [x - 45, head + 16 - wave]);
  line(c, ink, 7, [x + 12, seat], [x + 6, seat - 14], [x, seat - 8]);
  line(c, ink, 13, [x, seat - 9], [x + lean, head + 13]);
  dot(c, x + lean + 2, head, 11, ink); dot(c, x + lean + 8, head - 2, 2.5, "#5ff5d0");
  line(c, ink, 5, [x + lean, head + 15], [x + 24, seat - 12]);
  if (v === 0) { line(c, col, 6, [x - 28, y - 14], [x - 22, y - 9], [x + 22, y - 9], [x + 28, y - 14]); wheel(c, x - 16, y - 4, 4); wheel(c, x + 16, y - 4, 4); }
  if (v === 1) { line(c, col, 6, [x - 24, y - 10], [x + 20, y - 10], [x + 26, seat - 22], [x + 18, seat - 22]); wheel(c, x - 22, y - 7, 7); wheel(c, x + 24, y - 7, 7); }
  if (v === 2) { wheel(c, x - 24, y - 15, 15); wheel(c, x + 26, y - 15, 15); line(c, col, 4, [x - 24, y - 15], [x, seat], [x + 20, seat], [x, y - 15], [x - 24, y - 15]); line(c, col, 4, [x + 26, y - 15], [x + 18, seat - 14]); }
  if (v === 3) { shape(c, col, [x - 34, y - 8], [x - 30, y - 30], [x - 14, y - 16], [x + 20, y - 24], [x + 38, y - 8]); wheel(c, x - 22, y - 8, 9); wheel(c, x + 24, y - 8, 9); }
  if (v === 4) { wheel(c, x - 26, y - 12, 12); wheel(c, x + 28, y - 12, 12); shape(c, col, [x - 34, seat - 2], [x + 8, seat], [x + 30, seat - 16], [x + 34, y - 20], [x + 6, y - 10], [x - 14, y - 14]); line(c, "#aaa", 4, [x - 12, y - 14], [x - 40, y - 16]); }
  if (v === 5) { dot(c, x, y - 14, 32, col, 6); dot(c, x - 16, y - 5, 9, "#5ff5d088", 3 + wave / 4); dot(c, x + 16, y - 5, 9, "#5ff5d088", 3 - wave / 4); }
  if (v === 6) { shape(c, "#ff9b3d", [x - 34, y - 24], [x - 58 - wave * 3, y - 18], [x - 34, y - 12]); dot(c, x, y - 18, 36, col, 12); shape(c, "#ff5c7a", [x - 34, y - 36], [x - 10, y - 26], [x - 34, y - 20]); shape(c, "#ff5c7a", [x + 26, y - 28], [x + 46, y - 18], [x + 26, y - 8]); dot(c, x + 12, y - 18, 6, "#3b7bd6"); }
  if (v === 7) { dot(c, x, y - 30, 20, "#bdf4ff55", 18); dot(c, x, y - 18, 42, col, 11); for (let i = -2; i < 3; i++) dot(c, x + i * 15, y - 17, 3, (time * 6 + i | 0) % 2 ? "#fff" : "#ff5c7a"); shape(c, "#8dff6a44", [x - 14, y - 9], [x + 14, y - 9], [x + 26, y], [x - 26, y]); }
}
function draw() {
  const [, top, bottom, hill, weather] = LEVELS[state === "menu" || state === "loading" ? 0 : level];
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, top); sky.addColorStop(1, bottom); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  dot(ctx, W * 0.78, ground - 210, 45, "#ffe4b8cc");
  const parallax = (f, step, fn) => { for (let i = -(scroll * f % step) - step; i < W + step; i += step) fn(i, Math.round((i + scroll * f) / step)); };
  if (weather !== "stars") { ctx.globalAlpha = 0.25; parallax(0.04, 230, (i, n) => { dot(ctx, i + 60, 60 + n % 3 * 28, 46, "#fff", 14); dot(ctx, i + 100, 52 + n % 3 * 28, 30, "#fff", 12); }); ctx.globalAlpha = 1; }
  if (weather !== "city") { ctx.globalAlpha = 0.5; parallax(0.1, 40, (i, n) => { const bh = 50 + Math.abs(n * 53) % 70; ctx.fillStyle = hill; ctx.fillRect(i, ground - bh - 60, 30, bh); }); ctx.globalAlpha = 1; }
  ctx.globalAlpha = 0.3;   // far-away train crossing the scene
  const tx = W - (time * 90 % (W + 520)) + 40;
  for (let c = 0; c < 4; c++) { ctx.fillStyle = "#2f6fd6"; ctx.fillRect(tx + c * 130, ground - 190, 124, 30); ctx.fillStyle = "#ffd45c"; ctx.fillRect(tx + c * 130, ground - 168, 124, 4); for (let w = 0; w < 5; w++) { ctx.fillStyle = "#cfeaff"; ctx.fillRect(tx + c * 130 + 10 + w * 22, ground - 184, 12, 9); } }
  ctx.globalAlpha = 0.3; line(ctx, "#000", 2, [0, ground - 160], [W, ground - 160]);
  ctx.globalAlpha = 1;
  line(ctx, "#00000066", 2, [0, ground - 32], [W, ground - 32]);
  parallax(0.8, 260, i => { line(ctx, "#1a1a2e", 4, [i, ground], [i, ground - 100]); line(ctx, "#1a1a2e", 3, [i - 18, ground - 100], [i + 18, ground - 100]); });
  if (weather === "city") for (let i = -(scroll * .2 % 70); i < W; i += 70) {
    const h = 90 + Math.abs(Math.round((i + scroll * .2) / 70)) * 37 % 100;
    ctx.fillStyle = hill; ctx.fillRect(i, ground - h, 55, h);
    for (let y = ground - h + 10; y < ground - 10; y += 22) { ctx.fillStyle = "#ffd45c99"; ctx.fillRect(i + 12, y, 7, 8); }
  } else {
    const pts = [[0, ground]];
    for (let x = 0; x <= W + 16; x += 16) pts.push([x, ground - 55 - Math.sin((x + scroll * .25) / 80) * 35 - Math.sin((x + scroll * .25) / 31) * 10]);
    shape(ctx, hill, ...pts, [W, ground]);
  }
  if (weather && weather !== "city") for (let i = 0; i < 45; i++) {
    const dir = weather === "ember" ? -1 : 1, fall = { stars:0, rain:600, snow:60, leaf:80, ember:70 }[weather];
    const x = ((i * 137 - scroll * .3) % W + W) % W, y = ((i * 71 + dir * time * fall) % ground + ground) % ground;
    if (weather === "rain") line(ctx, "#cfe6ff88", 1.5, [x, y], [x - 4, y + 14]);
    else dot(ctx, x, y, weather === "stars" ? 1 + Math.sin(time * 3 + i) / 2 : 3, { stars:"#fff", snow:"#fff", leaf:"#b7e36a", ember:"#ffb13d" }[weather]);
  }
  ctx.fillStyle = "#120b2e"; ctx.fillRect(0, ground, W, H - ground); line(ctx, "#5ff5d0", 4, [0, ground], [W, ground]);
  for (let x = -(scroll % 90); x < W; x += 90) line(ctx, "#3b2a66", 4, [x, ground + 26], [x + 40, ground + 26]);
  things.forEach(t => {
    const { type, x, y, w, h } = t;
    const mx = x + w / 2, my = y + h / 2;
    if (type === "coin") {
      const sq = Math.abs(Math.cos(time * 4 + x / 50));
      if (t.v) {   // two stacked coins with an x2 badge
        [8, -2].forEach(dy => { dot(ctx, x, y + dy + 3, 4 + 15 * sq, "#b8860b", 11); dot(ctx, x, y + dy, 4 + 15 * sq, "#ffd45c", 11); });
        dot(ctx, x + 14, y - 14, 12, "#ff3d66"); ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("x2", x + 14, y - 10); }
      else dot(ctx, x, y, 10 * sq, "#ffd45c", 11);
      return; }
    if (type === "spike" || type === "tall") shape(ctx, "#ff3d66", [x, y + h], [mx, y], [x + w, y + h]);
    if (type === "train") {
      ctx.fillStyle = "#2f6fd6"; ctx.fillRect(x + 70, y, w - 70, h);
      ctx.fillStyle = "#ffd45c"; ctx.fillRect(x + 70, y + h - 16, w - 70, 6); ctx.fillStyle = "#1d4a96"; ctx.fillRect(x + 70, y, w - 70, 8);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = "#cfeaff"; ctx.fillRect(x + 86 + i * 36, y + 16, 24, 16); }
      shape(ctx, "#4b8cf0", [x, ground], [x + 70, y], [x + 70, ground]);          // ramp
      for (let i = 1; i < 4; i++) line(ctx, "#ffd45c", 4, [x + i * 17, ground - i * h / 4 + 3], [x + i * 17 + 4, ground - 3]);
      [x + 95, x + w - 30].forEach(wx => dot(ctx, wx, ground - 6, 7, "#222"));
    }
    if (type === "bar") { line(ctx, "#222", 4, [mx, 0], [mx, y]); ctx.fillStyle = "#ff3d66"; ctx.fillRect(x, y, w, h); line(ctx, "#ffd45c", 6, [x + 6, y + h - 8], [x + w - 6, y + h - 8]); }
    if (type === "saw") { for (let a = 0; a < 6.2; a += .78) line(ctx, "#ddd", 6, [mx, my], [mx + Math.cos(a + time * 9) * 23, my + Math.sin(a + time * 9) * 23]); dot(ctx, mx, my, 15, "#ff3d66"); }
    if (type === "rocks") [[0, 26, 30], [14, 32, 46], [38, 22, 34]].forEach(([dx, bw, bh]) => {
      shape(ctx, "#565b78", [x + dx, ground], [x + dx + bw / 2, ground - bh], [x + dx + bw, ground]);
      shape(ctx, "#9aa0c3", [x + dx + bw / 2, ground - bh], [x + dx + bw, ground], [x + dx + bw * .6, ground]); });
    if (type === "mace") { line(ctx, "#222", 3, [mx, 0], [mx, y]);
      for (let a = 0; a < 6.2; a += .785) shape(ctx, "#ffd45c", [mx + Math.cos(a - .3) * 17, my + Math.sin(a - .3) * 17], [mx + Math.cos(a) * 27, my + Math.sin(a) * 27], [mx + Math.cos(a + .3) * 17, my + Math.sin(a + .3) * 17]);
      dot(ctx, mx, my, 19, "#b3213f"); dot(ctx, mx - 6, my - 6, 5, "#ff7c93"); }
    if (type === "zap" || type === "laser") {
      const zap = type === "zap", pts = [];
      for (let i = 0; i <= 8; i++) pts.push([x + i * w / 8, my + (zap && i % 8 ? Math.sin(time * 40 + i * 9) * 9 : 0)]);
      line(ctx, zap ? "#ff8a2a88" : "#35d9ff88", 12, ...pts); line(ctx, zap ? "#fff3a0" : "#e8fdff", 4, ...pts);
      [x, x + w].forEach(ex => { if (zap) line(ctx, "#444", 5, [ex, ground], [ex, my]); else line(ctx, "#444", 3, [ex, 0], [ex, my]);
        dot(ctx, ex, my, 9, "#3a3f55"); dot(ctx, ex, my, 4, zap ? "#ff3d66" : "#35d9ff"); }); }
    if (type === "turret") { shape(ctx, "#3a3f55", [x, ground], [x + 9, ground - 20], [x + w - 9, ground - 20], [x + w, ground]);
      dot(ctx, mx, ground - 27, 15, "#b3213f"); line(ctx, "#222", 9, [mx, ground - 30], [x - 2, ground - 36]); dot(ctx, mx + 4, ground - 30, 4, (time * 5 | 0) % 2 ? "#ffd45c" : "#fff"); }
    if (type === "drone") { dot(ctx, mx, my, 23, "#222", 13); dot(ctx, mx, my, 5, "#ff3d66"); line(ctx, "#ddd", 3, [x - 4, y], [x + 16, y]); line(ctx, "#ddd", 3, [x + w - 16, y], [x + w + 4, y]); }
  });
  if (p.safe <= 0 || (time * 10 | 0) % 2) rider(ctx, p.x, state === "run" || state === "pause" || state === "end" ? p.y : ground, save.vehicle, save.skin, p.slide > 0);
  sparks.forEach(s => dot(ctx, s.x, s.y, s.life * 7, s.color));
  pops.forEach(q => { ctx.globalAlpha = Math.min(1, q.life * 2); ctx.fillStyle = "#ffd45c"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.fillText("+2", q.x, q.y); ctx.globalAlpha = 1; });
  if (state === "run") {
    $("stats").textContent = `Level ${level + 1} | Score ${Math.floor(distance / 20) + coins * 25} | Coins ${coins} | Armor ${p.armor}`;
    $("bar").style.width = Math.min(100, distance / goal() * 100) + "%";
  }
}
function frame(now) {
  const dt = Math.min((now - last) / 1000 || 0, 0.033); last = now;
  update(dt); draw(); requestAnimationFrame(frame);
}

/* ---------- input ---------- */
const actions = { menu, levels, shop, skins, resume, start:i => start(+i),
  vehicle:i => { buy(VEHICLES, save.owned, "vehicle", +i); shop(); },
  skin:i => { buy(SKINS, save.skins, "skin", +i); skins(); },
  upgrade:key => { const u = upg(), price = 100 * (u[key] + 1); if (u[key] < 3 && save.coins >= price) { save.coins -= price; u[key]++; store(); beep(600, 1200, .2); } shop(); } };
$("panel").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) actions[b.dataset.a](b.dataset.i); });
$("pause").addEventListener("click", pause);
$("jump").addEventListener("pointerdown", jump);
$("slide").addEventListener("pointerdown", slide);
canvas.addEventListener("pointerdown", e => { touchY = e.clientY; });
canvas.addEventListener("pointerup", e => e.clientY - touchY > 40 ? slide() : jump());
addEventListener("keydown", e => {
  if (e.code === "Escape" || e.code === "KeyP") return state === "pause" ? resume() : pause();
  if (state !== "run" || !["Space", "ArrowUp", "ArrowDown"].includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) e.code === "ArrowDown" ? slide() : jump();
});
addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
resize(); p.y = ground; requestAnimationFrame(frame); setTimeout(menu, 1100);
})();