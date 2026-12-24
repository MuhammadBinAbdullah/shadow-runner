(() => {
"use strict";
const $ = id => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");

// name, price, colour
const RAR = [["Common","#b8c0cc",50],["Uncommon","#5fd35f",28],["Rare","#4aa3ff",15],["Legendary","#ffb02e",6],["Mythic","#ff3df0",1],["Premium","#ffd700",0]];
const VEHICLES = [["Santa Sleigh",0,"#d62828",0],["Scooter",0,"#5ff5d0",150],["Bicycle",1,"#ffd45c",300],["Go-kart",1,"#ff5c7a",450],["Motorbike",2,"#7aa2ff",1000],
  ["Hoverboard",2,"#c77dff",1600],["Rocket",3,"#eeeeee",null],["UFO",3,"#8dff6a",null],["Magic Carpet",2,"#c04ad9",null],["Dragon",4,"#2fbf5a",null],
  ["Taxi",1,"#ffd23f",600],["Police Car",2,"#3a6fd8",1300],["Jeep",1,"#4f8f3a",800],["Sports Car",3,"#e8283c",2000],["Monster Truck",3,"#ff7a1a",null],["Hypercar",4,"#19e6ff",null],
  ["Bavaro Sport",5,"#1c69d4",null],["Bugato Veyra",5,"#2a4fb0",null],["Toro Aventus",5,"#b6ff00",null],["Ferro Scuderia",5,"#d8141c",null],["Stern GT",5,"#c9ced6",null],["Royal Phantom",5,"#15151c",null]];
// indexes 0-15: ten can be bought with coins (price), the rest come from rolls; 16-21 are premium cars
const SKINS = [["Santa",0,"#c1121f",26,0],["Crimson Tongue",0,"#8c1230",1,100],["Cross-eyed Ocean",1,"#0b5d86",2,150],["Mustache Forest",1,"#1d6b43",4,200],
  ["Cool Gold",2,"#b8860b",6,null],["Derpy",2,"#7a4bd0",5,null],["Cyclops",3,"#d6542a",3,null],["Zombie",3,"#5a8a4a",7,null],["Alien",3,"#4fe0a0",8,null],["King",4,"#ffcc33",9,null],
  ["Rockstar Rex",5,"#7a1fa2",10,null],["Pop Queen Luna",5,"#e0457b",11,null],["Captain Thunder",5,"#1d4fd8",12,null],["Wizard Merlo",5,"#5b3ca8",13,null],
  ["Buck Teeth Bob",0,"#8a5a2b",14,250],["Dizzy Dan",0,"#3d7cc9",15,300],["Shocked Sam",1,"#c9a227",16,null],["Wink Willy",1,"#c94f7c",17,350],["Sleepy Sid",2,"#4a6b8a",18,400],["Big Nose Ned",2,"#a05a2c",19,450],
  ["Stern Steve",0,"#2b2f3a",20,500],["Angry Andy",1,"#8c1c1c",21,600],["Calm Monk",2,"#b8742a",22,null],["Cold Eyes",3,"#2c4a6b",23,null],["Determined Dave",3,"#1f6b4a",24,null],["Grim Gus",4,"#3a1f4a",25,null]];
// 11 common (coins), 11 rare (roll), 4 premium (JazzCash, rarity 5)
// key, name, seconds, price, description
const ABIL = [["shield","Forcefield",8,150,"8s immunity"],["slow","Slow Motion",8,120,"game 2x slower, 8s"],["magnet","Coin Puller",8,150,"pulls coins, 8s"],
  ["boost","Speed Boost",8,100,"run faster, 8s"],["grav","Gravity Switch",8,250,"upside down, dodge all, 8s"],["clone","Shadow Clone",15,250,"a runner collects coins, 15s"],
  ["revive","Revive",0,300,"revives you once"],["dash","Air Dash",0.7,200,"premium: dash forward, immune"]];
const PREMIUM_ABIL = ["revive", "clone", "dash"];   // paid premium abilities
const PREMIUM_INFO = "Pay with JazzCash, then enter the code the owner sends you.";
// Premium character codes work the same way: ROCKSTAR-REX-XXXX unlocks Rockstar Rex only (test codes: ROCKSTAR-REX-TEST, WIZARD-MERLO-TEST).
// Vehicle codes unlock ONE vehicle: the code must start with that vehicle's key, e.g. TAXI-8F3K or BAVARO-SPORT-9XQ2 (test codes: TAXI-TEST, BAVARO-SPORT-TEST).
// Separate premium codes for each kind. Test codes: SHADOW-CARS, SHADOW-HEROES, SHADOW-POWERS (delete them before you publish).
// To make your own: in the browser console run shadowHash("YOURCODE") and paste the number into the right list.
const CODE_HASHES = { vehicle:[2579690701887735, 7407135547326282], skin:[4789332966589782, 1678965078653506], ability:[4257020437404323] };
const hashCode = str => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); };
window.shadowHash = hashCode;
const PREMIUM_URL = "";   // paste your JazzCash payment link here
const UPGRADES = [["armor","Armor: extra hits"],["magnet","Magnet: pulls coins"],["spring","Spring: higher jump"]];
// name, sky top, sky bottom, hills, weather, obstacle types
const BASE_LEVELS = [
  ["Snowy Village","#0f2350","#a9d0ff","#e9f3ff","snow",["spike","rocks"]],
  ["Candy Cane Forest","#1b2d5a","#ffc2d1","#2f7d57","snow",["spike","bar","mace"]],
  ["North Pole","#050b24","#7fb2e5","#d6e8fa","snow",["spike","tall","zap","train"]],
  ["Deep Forest","#0f3d33","#9fd8a0","#14523a","leaf",["bar","spike","tall","turret","train","fbar"]],
  ["Snow Peaks","#4a6fa5","#e8f4ff","#8aa9c9","snow",["spike","saw","laser","train","fbar"]],
  ["Rainy Docks","#1c2733","#607489","#22303f","rain",["bar","saw","tall","mace","zap","train","fbar"]],
  ["Coral Coast","#0077a8","#ffc2a1","#00587a","",["drone","spike","saw","mace","zap","train","fbar"]],
  ["Volcano","#2b0504","#e8542f","#4a0f0a","ember",["tall","saw","drone","rocks","laser","train","fbar"]],
  ["Candy Sky","#8e5bd6","#ffc1e3","#b06ac9","snow",["bar","drone","saw","spike","mace","turret","zap","train","fbar"]],
  ["Outer Space","#000008","#2a1b5e","#17103a","stars",["spike","bar","tall","saw","drone","rocks","mace","zap","laser","turret","train","fbar"]]];

const ALL_OBS = ["spike","bar","tall","saw","drone","rocks","mace","zap","laser","turret","train","fbar"];
const LEVELS = Array.from({ length:20 }, (_, i) => { const b = BASE_LEVELS[i % 10]; return i < 10 ? b : [b[0] + " II", b[1], b[2], b[3], b[4], ALL_OBS]; });
const fresh = () => ({ coins:0, unlocked:1, owned:[0], vehicle:0, skins:[0], skin:0, up:{}, ab:{}, reach:{}, premium:false, prem:{}, abOwned:[], abEquip:"", gift:false, unlockedM:1, unlockedH:1 });
let save = fresh();
try { Object.assign(save, JSON.parse(localStorage.getItem("shadowRunnerSave"))); } catch (e) {}
const store = () => { try { localStorage.setItem("shadowRunnerSave", JSON.stringify(save)); } catch (e) {} };
const unlocked = cat => !!(save.prem && save.prem[cat]);
const syncPremium = () => {   // gives premium items only for sections that were unlocked with their own code
  save.premium = false;       // older builds unlocked everything with one code: that is cancelled
  ABIL.forEach((a, n) => { if (!PREMIUM_ABIL.includes(a[0]) && !save.abOwned.includes(n)) save.abOwned.push(n); });   // the 5 free abilities are always yours
  const pa = PREMIUM_ABIL.map(k => ABIL.findIndex(a => a[0] === k));
  if (unlocked("ability")) pa.forEach(n => { if (!save.abOwned.includes(n)) save.abOwned.push(n); });
  else { save.abOwned = save.abOwned.filter(n => !pa.includes(n)); if (PREMIUM_ABIL.includes(save.abEquip)) save.abEquip = ""; }
};
syncPremium(); store();
const upg = (v = save.vehicle) => save.up[v] || (save.up[v] = { armor:0, magnet:0, spring:0 });

let W = 800, H = 450, ground = 360, state = "loading", level = 0, last = 0, time = 0, scroll = 0, audio, touchY = 0;
let p = { x:110, y:360, vy:0, jumps:0, slide:0, safe:0, armor:0, djCd:0 };
let things = [], sparks = [], pops = [], speed = 0, distance = 0, coins = 0, gap = 0;
// difficulty modes: levels, starting speed, speed per level, speed cap, acceleration, gap between obstacles (seconds), level length, coin bonus
const MODES = {
  easy:   { name:"Easy",   color:"#2ecc71", text:"#10131f", n:20, v0:260, dv:10, cap:560, a0:2, a1:0.12, gap0:1.45, gap1:0.02, gapMin:1.1,  g0:3200, g1:300, bonus:1 },
  medium: { name:"Medium", color:"#f1c40f", text:"#10131f", n:15, v0:340, dv:24, cap:760, a0:3, a1:0.25, gap0:1.25, gap1:0.02, gapMin:0.95, g0:10000, g1:1200, bonus:1.5 },
  hard:   { name:"Hard",   color:"#e74c3c", text:"#ffffff", n:10, v0:450, dv:38, cap:900, a0:4, a1:0.45, gap0:1.1,  gap1:0.03, gapMin:0.8,  g0:16000, g1:2000, bonus:2 } };
let mode = "easy";
const goal = () => MODES[mode].g0 + level * MODES[mode].g1;
const unlFor = m => m === "easy" ? save.unlocked : m === "medium" ? save.unlockedM : save.unlockedH;
const getUnl = () => unlFor(mode);
const setUnl = v => { if (mode === "easy") save.unlocked = v; else if (mode === "medium") save.unlockedM = v; else save.unlockedH = v; };
const rkey = i => mode === "easy" ? i : mode[0] + i;   // best-reached % is kept separately for each mode
const getReach = i => save.reach[rkey(i)] || 0;
const setReach = (i, v) => { save.reach[rkey(i)] = Math.max(getReach(i), v); };
const obsFor = i => mode === "easy" ? LEVELS[i][5] : mode === "medium" ? LEVELS[Math.min(i + 5, 19)][5] : ALL_OBS;
let musicOn = !save.musicOff;
let abUsed = false, activeKey = "";   // activeKey = the ability running right now (its seconds show on the Abilities button)
let fx = {}, reach = 0, shown = [], trayOpen = false, abNote = "";

function resize() {
  const cw = innerWidth, ch = innerHeight, r = Math.min(devicePixelRatio || 1, 2), k = Math.min(cw / 640, ch / 400), old = ground;
  W = cw / k; H = ch / k; ground = H * (ch > cw ? 0.68 : 0.8);
  canvas.width = cw * r; canvas.height = ch * r; ctx.setTransform(k * r, 0, 0, k * r, 0, 0);
  p.y += ground - old; things.forEach(t => t.y += ground - old);
  const ab = $("abil");   // upright phone: sit just under the ground line (empty snow area), never over the character; landscape: CSS default (left, middle)
  if (ab && ab.style) { const up = ch > cw, top = Math.round(ground * k + 12), sc = Math.max(0.6, Math.min(1, (ch - 92 - top - 4) / 112));   // 112 = height of the block, 92 = Slide/Jump row
    ab.style.top = up ? top + "px" : ""; ab.style.bottom = up ? "auto" : ""; ab.style.transform = up ? (sc < 1 ? "scale(" + sc.toFixed(2) + ")" : "none") : ""; ab.style.transformOrigin = up ? "left top" : ""; }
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
  $("hud").hidden = $("pad").hidden = $("abil").hidden = true;
}
function menu() {
  state = "menu"; things = [];
  show("Shadow Runner", `<p>Coins: ${save.coins}</p><div class="menu">${btn("difficulty","Play",0,'class="main"')}
    ${btn("shop","Vehicles")}${btn("skins","Characters")}${btn("music", "Music: " + (musicOn ? "On" : "Off"))}${btn("resetAsk","Reset progress")}</div>
    <p>Jump: W, Space, Up or tap. Slide: S, Down or swipe down. Abilities are inside a run: tap the Abilities button to roll or equip, then tap your ability (or press Q). Press jump twice for a double jump (10 s cooldown).</p><p><small>Version 41 - ability block placed under the ground line on phones, longer Medium/Hard</small></p>`);
}
function resetAsk() {
  show("Reset progress?", `<p>This deletes your coins, levels, vehicles, characters, upgrades, abilities and premium unlocks. It cannot be undone.</p>
    <div class="menu">${btn("resetDo","Yes, reset everything",0,'class="main"')}${btn("menu","Cancel")}</div>`);
}
function resetDo() {
  const off = save.musicOff;
  save = fresh(); save.musicOff = off; fx = {}; trayOpen = false;
  try { localStorage.removeItem("shadowRunnerSave"); } catch (e) {}
  syncPremium(); store(); beep(300, 120, 0.3); startScreen();
}
/* ---------- Christmas welcome gift: shown once, on the first launch ---------- */
const GIFT = { coins:500, vehicle:6, skin:9 };   // 500 coins + the Rocket (special vehicle) + King (special character)
let giftT0 = 0, giftPanel = false;
function startScreen() { save.gift ? menu() : giftScreen(); }
function giftScreen() {
  state = "gift"; things = [];
  show("Merry Christmas!", `<p>Santa left a special gift for you.</p><div class="menu">${btn("giftopen","Open gift",0,'class="main"')}</div>`);
}
function giftOpen() {
  if (state !== "gift") return;
  state = "giftopen"; giftT0 = time; giftPanel = false; $("panel").hidden = true;
  save.coins += GIFT.coins; if (!save.owned.includes(GIFT.vehicle)) save.owned.push(GIFT.vehicle); if (!save.skins.includes(GIFT.skin)) save.skins.push(GIFT.skin);
  save.gift = true; store();   // claimed straight away, so closing the page cannot lose it
  for (let i = 0; i < 6; i++) burst(W / 2, ground - 80, ["#ff5c7a", "#ffd45c", "#5ff5d0", "#fff", "#8dff6a"][i % 5], 14);
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f * 1.02, 0.25), i * 160));
}
function drawGift() {
  const t = state === "giftopen" ? time - giftT0 : 0, cx = W / 2, by = ground - 6, open = t > 0.7;
  const shake = open ? 0 : state === "gift" ? Math.sin(time * 12) * 0.05 : Math.sin(time * 45) * 0.12;
  ctx.save(); ctx.translate(cx, by); ctx.rotate(shake); ctx.fillStyle = "#d62828"; ctx.fillRect(-46, -72, 92, 72); ctx.fillStyle = "#ffd45c"; ctx.fillRect(-8, -72, 16, 72); ctx.restore();
  const lid = (ox, oy, rot) => { ctx.save(); ctx.translate(cx + ox, by - 72 + oy); ctx.rotate(rot); ctx.fillStyle = "#b01e1e"; ctx.fillRect(-52, -22, 104, 22); ctx.fillStyle = "#ffd45c"; ctx.fillRect(-8, -22, 16, 22);
    dot(ctx, -14, -28, 11, "#ffd45c", 8); dot(ctx, 14, -28, 11, "#ffd45c", 8); ctx.restore(); };
  if (!open) lid(0, 0, shake); else { const lt = t - 0.7; lid(lt * 140, -lt * 300 + lt * lt * 380, lt * 7); }
  if (open && t < 1.6) { ctx.globalAlpha = Math.max(0, 1 - (t - 0.7) / 0.9); dot(ctx, cx, by - 70, 30 + (t - 0.7) * 380, "#fff7c4"); ctx.globalAlpha = 1; }
  const item = (t0, x, art, label, sub) => {   // rewards pop out one after another
    if (t < t0) return; const k = Math.min(1, (t - t0) * 3), sc = k * (1 + 0.14 * Math.sin(k * Math.PI));
    ctx.save(); ctx.translate(x, ground - 135); ctx.scale(sc, sc); art(); ctx.restore();
    ctx.globalAlpha = k; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#000"; ctx.font = "bold 18px sans-serif"; ctx.fillStyle = "#fff";
    ctx.strokeText(label, x, ground - 112); ctx.fillText(label, x, ground - 112); ctx.font = "bold 13px sans-serif"; ctx.fillStyle = "#ffd45c"; ctx.strokeText(sub, x, ground - 96); ctx.fillText(sub, x, ground - 96); ctx.globalAlpha = 1;
  };
  item(1.0, cx - 150, () => { const q = Math.abs(Math.cos(time * 4)); dot(ctx, 0, -45, 6 + 30 * q, "#b8860b", 34); dot(ctx, 0, -47, 4 + 26 * q, "#ffd45c", 31); }, "+" + GIFT.coins + " coins", "Christmas bonus");
  item(1.7, cx, () => { ctx.scale(1.25, 1.25); rider(ctx, 0, 0, GIFT.vehicle, save.skin); }, VEHICLES[GIFT.vehicle][0], "Special vehicle unlocked");
  item(2.4, cx + 150, () => { ctx.scale(1.5, 1.5); rider(ctx, 0, 0, -1, GIFT.skin); }, SKINS[GIFT.skin][0], "Special character unlocked");
}
function difficulty() {   // Play opens three big boxes: Easy (green), Medium (yellow), Hard (red)
  show("Choose difficulty", `<div class="menu">${Object.keys(MODES).map(m => { const c = MODES[m];
    return btn("mode", `<b>${c.name.toUpperCase()}</b><span>${c.n} levels</span><small>${Math.min(unlFor(m), c.n)} / ${c.n} unlocked</small>`, m, `class="diff" style="--c:${c.color};--t:${c.text}"`); }).join("")}
    ${btn("menu","Back")}</div>`);
}
function levels() {
  const c = MODES[mode];
  show(c.name + " levels", `<div class="grid">${Array.from({ length:c.n }, (_, i) => btn("start", `${i + 1}. ${LEVELS[i][0]}<small>${i < getUnl() ? "Best " + Math.round(getReach(i) * 100) + "%" : "Locked"}</small>`, i,
    `style="border-color:${c.color}" ${i < getUnl() ? "" : "disabled"}`)).join("")}</div><div class="menu">${btn("difficulty","Back")}</div>`);
  $("panel").querySelector("h1").style.color = c.color;
}
function card(kind, list, i, owned, sel) {
  const has = owned.includes(i), r = RAR[list[i][1]], price = kind === "vehicle" ? list[i][3] : list[i][4], prem = list[i][1] === 5;
  const buyable = !has && typeof price === "number", poor = buyable && save.coins < price;
  const label = sel === i ? "Selected" : has ? "Select" : buyable ? price + " coins" : prem ? "Unlock - JazzCash" : "Locked";
  return btn(kind, `<canvas width="140" height="90" ${has ? "" : 'style="filter:brightness(0)"'} data-v="${kind === "vehicle" ? i : save.vehicle}" data-s="${kind === "skin" ? i : save.skin}"></canvas>
    <b>${list[i][0]}</b>${prem ? "<br><small>Premium</small>" : ""}<small>${label}</small>`, i,
    `class="${sel === i ? "on" : ""}" style="border-color:${r[1]}" ${has || prem || (buyable && !poor) ? "" : "disabled"}`);   // common: coins, rare/special: roll, premium: JazzCash
}
function previews() {
  $("panel").querySelectorAll("canvas").forEach(c => c.dataset.i ? icon(c.getContext("2d"), c.dataset.i) : rider(c.getContext("2d"), 70, 80, +c.dataset.v, +c.dataset.s));
}
const ODDS = `<p><small>Every roll gives a random item. Better ones are harder to get. Duplicates give 40% of the cost back.</small></p>`;
function shop(note = "") {
  const u = upg(), pick = f => VEHICLES.map((_, i) => i).filter(f).map(i => card("vehicle", VEHICLES, i, save.owned, save.vehicle)).join("");
  show("Vehicles", `<p>Coins: ${save.coins}</p>${note ? `<p>${note}</p>` : ""}<p><small>Common: buy with coins. Special: roll for 500 coins. Premium cars: unlock forever with JazzCash.</small></p>
    <h2>Common vehicles</h2><div class="grid">${pick(i => typeof VEHICLES[i][3] === "number")}</div>
    <h2>Special vehicles</h2><div class="menu">${btn("roll","Roll a special vehicle - 500 coins","vehicle",'class="main"')}</div>${ODDS}
    <div class="grid">${pick(i => VEHICLES[i][3] === null && VEHICLES[i][1] < 5)}</div>
    <h2>Premium cars</h2><div class="grid">${pick(i => VEHICLES[i][1] === 5)}</div>
    <h2>Upgrades</h2><p>For your ${VEHICLES[save.vehicle][0]}</p><div class="grid">${UPGRADES.map(([key, label]) => {
      const n = u[key], price = 100 * (n + 1);
      return btn("upgrade", `${label}<small>Level ${n}/3 ${n < 3 ? "- " + price + " coins" : "(max)"}</small>`, key, n > 2 || save.coins < price ? "disabled" : "");
    }).join("")}</div><div class="menu">${btn("menu","Back")}</div>`);
  previews();
}
const vkey = i => VEHICLES[i][0].toUpperCase().replace(/[^A-Z0-9]+/g, "-");
function premiumVehicle(i, note = "") {
  show(VEHICLES[i][0], `<canvas width="140" height="90" data-v="${i}" data-s="${save.skin}"></canvas><p>Premium car</p>${note ? `<p>${note}</p>` : ""}<div class="menu">${btn("shop","Back")}</div>`);
  previews();
}
function redeemVehicle(i) {
  const code = (window.prompt("Enter your code for " + VEHICLES[i][0] + ":") || "").trim().toUpperCase();
  if (!code) return premiumVehicle(i);
  if (!code.startsWith(vkey(i) + "-") || !CODE_HASHES.vehicle.includes(hashCode(code))) return premiumVehicle(i, "That code is not valid for this vehicle.");
  if (!save.owned.includes(i)) save.owned.push(i);
  save.vehicle = i; store(); beep(500, 1600, 0.4); shop(VEHICLES[i][0] + " unlocked forever!");
}
function skins(note = "") {
  const pick = f => SKINS.map((_, i) => i).filter(f).map(i => card("skin", SKINS, i, save.skins, save.skin)).join("");
  show("Characters", `<p>Coins: ${save.coins}</p>${note ? `<p>${note}</p>` : ""}<p><small>Common: buy with coins. Rare: roll for 500 coins. Premium: unlock forever with JazzCash.</small></p>
    <h2>Common characters</h2><div class="grid">${pick(i => typeof SKINS[i][4] === "number")}</div>
    <h2>Rare characters</h2><div class="menu">${btn("roll","Roll a rare character - 500 coins","skin",'class="main"')}</div>${ODDS}
    <div class="grid">${pick(i => SKINS[i][4] === null && SKINS[i][1] < 5)}</div>
    <h2>Premium characters</h2><div class="grid">${pick(i => SKINS[i][1] === 5)}</div>
    <div class="menu">${btn("menu","Back")}</div>`);
  previews();
}
const skey = i => SKINS[i][0].toUpperCase().replace(/[^A-Z0-9]+/g, "-");
function premiumSkin(i, note = "") {
  show(SKINS[i][0], `<canvas width="140" height="90" data-v="${save.vehicle}" data-s="${i}"></canvas><p>Premium character</p>${note ? `<p>${note}</p>` : ""}<div class="menu">${btn("skins","Back")}</div>`);
  previews();
}
function redeemSkin(i) {
  const code = (window.prompt("Enter your code for " + SKINS[i][0] + ":") || "").trim().toUpperCase();
  if (!code) return premiumSkin(i);
  if (!code.startsWith(skey(i) + "-") || !CODE_HASHES.skin.includes(hashCode(code))) return premiumSkin(i, "That code is not valid for this character.");
  if (!save.skins.includes(i)) save.skins.push(i);
  save.skin = i; store(); beep(500, 1600, 0.4); skins(SKINS[i][0] + " unlocked forever!");
}
const ACOL = { shield:"#5ff5d0", slow:"#9ad7ff", magnet:"#ff8a9a", boost:"#ffd45c", grav:"#ffffff", revive:"#ff6b9a", clone:"#cfd8ff", dash:"#ffffff" };
let lastTot = -1, pulseUntil = 0, lastAb = -1;
const abLabel = () => { const k = save.abEquip, t = fx[k] > 0 ? Math.ceil(fx[k]) : 0;   // button text: seconds left while active
  return t ? t + "s left" : k === "revive" ? (abUsed ? "USED" : "(PASSIVE)") : abUsed ? "USED" : PREMIUM_ABIL.includes(k) ? "Tap or Q" : "Tap - " + ABILITY_PRICE; };
const ABILITY_PRICE = 100;   // simple abilities cost this many coins every time you use one; premium ones are permanent
const ROLL_COST = { vehicle:500, common:300, skin:500, ability:1000 };
function roll(kind) {
  const cost = ROLL_COST[kind], back = { vehicle:shop, common:shop, skin:skins, ability:abilities }[kind];
  if (save.coins < cost) return back("Not enough coins. This roll costs " + cost + ".");
  const list = kind === "skin" ? SKINS : kind === "ability" ? ABIL : VEHICLES, owned = kind === "skin" ? save.skins : kind === "ability" ? save.abOwned : save.owned;
  const can = list.map((_, i) => i).filter(i => kind === "common" ? typeof list[i][3] === "number" : kind === "vehicle" ? list[i][1] < 5 && list[i][3] === null
    : kind === "skin" ? list[i][1] < 5 && list[i][4] === null : !PREMIUM_ABIL.includes(list[i][0]));
  let pick;
  if (kind === "vehicle" || kind === "skin") {   // rarer items are harder to get
    let r = Math.random() * 100, ri = 0; for (; ri < 4 && (r -= RAR[ri][2]) >= 0; ri++);
    const same = can.filter(i => list[i][1] === ri), items = same.length ? same : can; pick = items[Math.random() * items.length | 0];
  } else pick = can[Math.random() * can.length | 0];
  save.coins -= cost;
  const dup = owned.includes(pick), refund = Math.round(cost * 0.4); if (dup) save.coins += refund; else owned.push(pick);
  store();
  const draw = (c, i) => { c.clearRect(0, 0, 140, 90); if (kind === "ability") { c.save(); c.translate(46, 21); icon(c, ABIL[i][0]); c.restore(); } else if (kind === "skin") rider(c, 70, 80, save.vehicle, i); else rider(c, 70, 80, i, save.skin); };
  show("Rolling...", `<canvas id="rc" width="140" height="90"></canvas>`);
  let n = 0, iv; iv = setInterval(() => { draw($("rc").getContext("2d"), can[Math.random() * can.length | 0]); beep(300 + n * 60, 400 + n * 60, 0.05); if (++n > 10) { clearInterval(iv); result(); } }, 90);
  function result() {
    const name = kind === "ability" ? ABIL[pick][1] : list[pick][0];
    const attr = kind === "ability" ? `width="48" height="48" data-i="${ABIL[pick][0]}"` : `width="140" height="90" data-v="${kind === "skin" ? save.vehicle : pick}" data-s="${kind === "skin" ? pick : save.skin}"`;
    const use = kind === "skin" ? btn("skin", "Use it", pick, 'class="main"') : kind === "ability" ? btn("equip", "Equip it", ABIL[pick][0], 'class="main"') : btn("vehicle", "Use it", pick, 'class="main"');
    show(name + "!", `<canvas ${attr}></canvas><p>${dup ? "Duplicate: " + refund + " coins back." : "New!"} Coins: ${save.coins}</p>
      <div class="menu">${use}${btn("roll", "Roll again - " + cost + " coins", kind)}${btn(back === shop ? "shop" : back === skins ? "skins" : "abilities", "Back")}</div>`);
    $("panel").querySelector("h1").style.color = kind === "ability" ? "#5ff5d0" : RAR[list[pick][1]][1]; previews(); beep(500, 1500, 0.4);
  }
}
function abilities(note = "") {
  const idx = k => ABIL.findIndex(a => a[0] === k);
  const tile = k => { const a = ABIL[idx(k)], prem = PREMIUM_ABIL.includes(k), lock = prem && !unlocked("ability"), eq = save.abEquip === k;
    return btn("equip", `<canvas width="48" height="48" data-i="${k}"></canvas><b class="an" style="color:${ACOL[k]}">${a[1]}</b><small>${eq ? "EQUIPPED" : lock ? "PREMIUM - tap to unlock" : prem ? "Permanent - tap to equip" : ABILITY_PRICE + " coins per use"}</small><small>${a[4]}</small>`, k,
      `class="atile own ${eq ? "on" : ""} ${lock ? "lock" : ""}"`); };
  const free = ABIL.map(a => a[0]).filter(k => !PREMIUM_ABIL.includes(k));
  show("Abilities", `<p>Coins: ${save.coins}</p>${note ? `<p>${note}</p>` : ""}<p><small>Tap an ability to equip it. It works once per run. Simple abilities cost ${ABILITY_PRICE} coins each time. Premium abilities are permanent.</small></p>
    <h2 class="sec">Simple abilities</h2><div class="grid agrid">${free.map(tile).join("")}</div>
    <h2 class="sec">Premium abilities</h2><div class="grid agrid">${PREMIUM_ABIL.map(tile).join("")}</div>
    <div class="menu">${btn("resume","Back to game",0,'class="main"')}</div>`);
  previews();
}
function premiumAbility(k, note = "") {   // premium item info screen: no payment or code buttons
  const a = ABIL.find(x => x[0] === k);
  show(a[1], `<canvas width="48" height="48" data-i="${k}" class="big"></canvas><p><b>${a[4]}</b></p><p>Premium ability</p>${note ? `<p>${note}</p>` : ""}<div class="menu">${btn("abilities","Back")}</div>`);
  previews();
}
function openAbilities() {   // abilities are managed inside a run: the game pauses while you roll or equip
  if (state !== "run") return;
  state = "pause"; trayOpen = false; abilities();
}
function premium(from) {
  if (PREMIUM_URL) window.open(PREMIUM_URL, "_blank");
  const note = PREMIUM_URL ? PREMIUM_INFO : "Payment link is not set up yet. " + PREMIUM_INFO;
  from === "vehicle" ? shop(note) : from === "ability" ? abilities(note) : skins(note);
}
function redeem(from) {
  const back = from === "vehicle" ? shop : from === "ability" ? abilities : skins;
  const code = (window.prompt("Enter your premium code:") || "").trim().toUpperCase();
  if (!code) return back();
  const cat = from === "vehicle" || from === "ability" ? from : "skin";   // each kind of premium has its own codes
  if (!CODE_HASHES[cat].includes(hashCode(code))) return back("That code is not valid for this section.");
  save.prem = save.prem || {}; save.prem[cat] = true; syncPremium(); store(); beep(500, 1600, 0.4);
  back({ vehicle:"Premium cars unlocked!", skin:"Premium characters unlocked!", ability:"Premium abilities unlocked: Revive, Shadow Clone and Air Dash." }[cat]);
}
function icon(c, k) {   // small drawn logos for the ability panel
  const R = "#ff4d6d", Wh = "#fff", B = "#5ff5d0", Y = "#ffd45c", N = "#0e2a6b";
  c.clearRect(0, 0, 48, 48); dot(c, 24, 24, 22, N); dot(c, 24, 24, 20, "#1c4bb5");
  if (k === "main") shape(c, Y, [28, 5], [11, 27], [22, 27], [19, 43], [37, 19], [26, 19]);
  if (k === "shield") { shape(c, B, [24, 7], [39, 13], [37, 28], [24, 42], [11, 28], [9, 13]); shape(c, N, [24, 14], [32, 17], [31, 27], [24, 34], [17, 27], [16, 17]); }
  if (k === "slow") { dot(c, 24, 24, 15, Wh); dot(c, 24, 24, 12, N); line(c, Wh, 3, [24, 24], [24, 15]); line(c, Wh, 3, [24, 24], [31, 28]); line(c, Y, 3, [10, 8], [14, 12]); }
  if (k === "magnet") { line(c, R, 9, [14, 12], [14, 27], [24, 37], [34, 27], [34, 12]); line(c, Wh, 9, [14, 9], [14, 15]); line(c, Wh, 9, [34, 9], [34, 15]); }
  if (k === "boost") { shape(c, Y, [29, 6], [13, 26], [22, 26], [18, 42], [35, 20], [26, 20]); line(c, "#ff8a3d", 3, [6, 16], [14, 16]); line(c, "#ff8a3d", 3, [4, 28], [12, 28]); }
  if (k === "grav") { line(c, Wh, 4, [16, 38], [16, 12]); shape(c, Wh, [16, 7], [9, 16], [23, 16]); line(c, Y, 4, [32, 10], [32, 36]); shape(c, Y, [32, 41], [25, 32], [39, 32]); }
  if (k === "revive") { dot(c, 17, 19, 8, R); dot(c, 31, 19, 8, R); shape(c, R, [9, 23], [39, 23], [24, 40]); line(c, Wh, 4, [24, 17], [24, 31]); line(c, Wh, 4, [17, 24], [31, 24]); }
  if (k === "clone") { c.globalAlpha = 0.5; dot(c, 17, 13, 5, Wh); line(c, Wh, 5, [17, 18], [17, 30], [11, 40]); line(c, Wh, 5, [17, 30], [23, 40]); c.globalAlpha = 1;
    dot(c, 31, 13, 5, Wh); line(c, Wh, 5, [31, 18], [31, 30], [25, 40]); line(c, Wh, 5, [31, 30], [37, 40]); }
  if (k === "dash") { shape(c, Wh, [7, 11], [20, 24], [7, 37], [14, 37], [27, 24], [14, 11]); shape(c, Wh, [22, 11], [35, 24], [22, 37], [29, 37], [42, 24], [29, 11]); }
}
function buildAbil() {   // bottom-left: coin counter, your equipped ability (until used) and the Abilities button, both with logos
  const a = ABIL.find(x => x[0] === save.abEquip), passive = a && a[0] === "revive"; lastTot = -1; lastAb = -1;
  $("abil").innerHTML = `<div id="abcoins"><i class="cn"></i><b id="abnum">${save.coins + coins}</b></div><div id="abrow">`
    + (a && !abUsed ? `<button id="abtn"><span>${a[1]}</span><canvas width="48" height="48" data-i="${a[0]}"></canvas><small>${passive ? "(PASSIVE)" : PREMIUM_ABIL.includes(a[0]) ? "Tap or Q" : "Tap - " + ABILITY_PRICE}</small></button>` : "")
    + `<button id="abmenu"><canvas width="48" height="48" data-i="main"></canvas><span>Abilities</span></button></div>`;
  $("abil").querySelectorAll("canvas").forEach(c => icon(c.getContext("2d"), c.dataset.i));
}
function retireAbility() {   // a used ability's button flies into the Abilities button and disappears
  const b = $("abtn"), m = $("abmenu");
  if (!b || !m || !b.getBoundingClientRect) return buildAbil();
  const r1 = b.getBoundingClientRect(), r2 = m.getBoundingClientRect();
  b.disabled = true; b.style.pointerEvents = "none"; b.style.transition = "transform .55s cubic-bezier(.5,0,.8,.4), opacity .55s";
  b.style.transform = `translate(${r2.left + r2.width / 2 - r1.left - r1.width / 2}px, ${r2.top + r2.height / 2 - r1.top - r1.height / 2}px) scale(.25)`; b.style.opacity = "0";
  setTimeout(buildAbil, 560);
}
function useAbility() {
  const a = ABIL.find(x => x[0] === save.abEquip);
  if (state !== "run" || !a || a[0] === "revive" || abUsed) return;
  if (!PREMIUM_ABIL.includes(a[0])) {   // simple abilities are paid with coins each time
    if (save.coins + coins < ABILITY_PRICE) { pops.push({ x:p.x + 60, y:p.y - 90, life:1.2, txt:"Need " + ABILITY_PRICE + " coins" }); return beep(150, 100, 0.15); }
    const bank = Math.min(save.coins, ABILITY_PRICE); save.coins -= bank; coins -= ABILITY_PRICE - bank; store();
  }
  abUsed = true; activeKey = a[0]; save.abEquip = ""; store(); fx[a[0]] = a[2]; beep(500, 1400, 0.2); burst(p.x, p.y - 30, "#5ff5d0", 14); retireAbility();
}
function face(c, x, y, f) {
  const eye = (ex, ey, r = 4, px = 0) => { dot(c, ex, ey, r, "#fff"); dot(c, ex + px, ey, r / 2, "#111"); };
  if (f === 0) dot(c, x + 6, y - 2, 2.5, "#5ff5d0");
  if (f === 1) { eye(x - 3, y - 3); eye(x + 6, y - 3); dot(c, x + 2, y + 5, 5, "#222", 3); dot(c, x + 4, y + 9, 3, "#ff6b9a", 5); }
  if (f === 2) { eye(x - 3, y - 3, 4, 2); eye(x + 6, y - 3, 4, -2); line(c, "#fff", 2, [x - 3, y + 6], [x + 7, y + 6]); }
  if (f === 3) { eye(x + 1, y - 2, 7); dot(c, x + 2, y + 7, 3, "#222"); }
  if (f === 4) { eye(x - 3, y - 4, 3); eye(x + 6, y - 4, 3); line(c, "#ffd45c", 4, [x - 5, y + 2], [x + 9, y + 2]); line(c, "#fff", 2, [x - 2, y + 7], [x + 6, y + 7]); }
  if (f === 5) { eye(x - 3, y - 3, 5, 1); eye(x + 7, y - 1, 2.5); dot(c, x + 3, y + 7, 3, "#222"); line(c, "#9ee7ff", 2, [x + 5, y + 8], [x + 5, y + 14]); }
  if (f === 6) { c.fillStyle = "#000"; c.fillRect(x - 8, y - 5, 18, 6); line(c, "#fff", 1.5, [x - 6, y - 4], [x - 2, y - 3]); line(c, "#fff", 2, [x - 1, y + 6], [x + 7, y + 6]); }
  if (f === 7) { line(c, "#e33", 2, [x - 6, y - 6], [x - 1, y - 1]); line(c, "#e33", 2, [x - 1, y - 6], [x - 6, y - 1]); eye(x + 6, y - 3, 3);
    line(c, "#ccc", 2, [x - 4, y + 5], [x + 8, y + 5]); line(c, "#ccc", 1.5, [x, y + 3], [x, y + 8]); line(c, "#ccc", 1.5, [x + 4, y + 3], [x + 4, y + 8]); }
  if (f === 8) { dot(c, x - 2, y - 2, 5, "#111", 8); dot(c, x + 7, y - 2, 5, "#111", 8); line(c, "#fff", 2, [x - 4, y - 8], [x - 2, y - 14]); dot(c, x - 2, y - 15, 2.5, "#8dff6a"); }
  if (f === 9) { eye(x - 3, y - 2, 3); eye(x + 6, y - 2, 3); line(c, "#fff", 2, [x - 4, y + 4], [x + 8, y + 4]);
    shape(c, "#ffd45c", [x - 8, y - 9], [x - 6, y - 17], [x - 2, y - 11], [x + 2, y - 19], [x + 6, y - 11], [x + 10, y - 17], [x + 12, y - 9]); }
  if (f === 10) { shape(c, "#ffb02e", [x - 12, y - 2], [x - 14, y - 17], [x - 6, y - 10], [x - 2, y - 21], [x + 4, y - 11], [x + 10, y - 19], [x + 12, y - 4]);   // Rockstar Rex: spiky hair, shades, grin
    c.fillStyle = "#000"; c.fillRect(x - 9, y - 6, 22, 7); line(c, "#6cf", 1.5, [x - 7, y - 5], [x - 3, y - 3]); line(c, "#fff", 2.5, [x - 5, y + 5], [x, y + 8], [x + 8, y + 5]); }
  if (f === 11) { dot(c, x - 8, y - 13, 6, "#ff7ac8"); shape(c, "#ff7ac8", [x - 11, y - 3], [x - 8, y - 12], [x + 12, y - 8], [x + 12, y - 3]);   // Pop Queen Luna: bun, star eyes, red lips
    [[x - 2, y - 2], [x + 8, y - 2]].forEach(([sx, sy]) => shape(c, "#fff", [sx, sy - 5], [sx + 1.5, sy - 1.5], [sx + 5, sy], [sx + 1.5, sy + 1.5], [sx, sy + 5], [sx - 1.5, sy + 1.5], [sx - 5, sy], [sx - 1.5, sy - 1.5]));
    dot(c, x + 3, y + 7, 4, "#ff2d55", 2.5); }
  if (f === 12) { c.fillStyle = "#e02446"; c.fillRect(x - 10, y - 7, 23, 9); eye(x - 3, y - 2, 3); eye(x + 7, y - 2, 3);   // Captain Thunder: red mask, lightning badge, strong smile
    shape(c, "#ffd45c", [x + 3, y - 20], [x - 3, y - 11], [x + 1, y - 11], [x - 2, y - 8], [x + 7, y - 14], [x + 3, y - 14]); line(c, "#fff", 2, [x - 3, y + 6], [x + 8, y + 6]); }
  if (f === 13) { shape(c, "#3b2a8c", [x - 12, y - 6], [x + 2, y - 31], [x + 15, y - 6]); dot(c, x + 2, y - 20, 2.5, "#ffd45c"); line(c, "#ffd45c", 2.5, [x - 13, y - 6], [x + 16, y - 6]);   // Wizard Merlo: star hat, round glasses, long white beard
    dot(c, x - 2, y - 1, 5, "#fff"); dot(c, x + 8, y - 1, 5, "#fff"); dot(c, x - 2, y - 1, 2, "#111"); dot(c, x + 8, y - 1, 2, "#111");
    shape(c, "#f2f2f2", [x - 10, y + 3], [x + 14, y + 3], [x + 10, y + 12], [x + 2, y + 26], [x - 7, y + 12]); }
  if (f === 26) { dot(c, x, y + 1, 9.5, "#f2c9a0");   // Santa: peach face, white beard and moustache, red hat with pom-pom
    dot(c, x - 3.5, y - 1, 1.8, "#111"); dot(c, x + 3.5, y - 1, 1.8, "#111");
    shape(c, "#fff", [x - 9, y + 1], [x + 9, y + 1], [x + 7, y + 11], [x, y + 21], [x - 7, y + 11]); line(c, "#fff", 4, [x - 6, y + 5], [x, y + 3], [x + 6, y + 5]); dot(c, x, y + 2, 2.6, "#ff8a8a");
    shape(c, "#d62828", [x - 12, y - 5], [x, y - 28], [x + 12, y - 5]); c.fillStyle = "#fff"; c.fillRect(x - 13, y - 8, 26, 5); dot(c, x, y - 28, 4, "#fff"); }
  if (f === 14) { eye(x - 3, y - 3, 3.5); eye(x + 6, y - 3, 3.5); line(c, "#fff", 2, [x - 4, y + 4], [x + 9, y + 4]); c.fillStyle = "#fff"; c.fillRect(x - 1, y + 4, 4, 6); c.fillRect(x + 4, y + 4, 4, 6); }
  if (f === 15) { [x - 3, x + 7].forEach(ex => { dot(c, ex, y - 3, 4.5, "#fff"); dot(c, ex, y - 3, 3, "#111"); dot(c, ex, y - 3, 1.5, "#fff"); }); line(c, "#fff", 2, [x - 4, y + 6], [x - 1, y + 4], [x + 2, y + 7], [x + 5, y + 4], [x + 8, y + 6]); dot(c, x + 6, y + 10, 2.5, "#ff6b9a", 3); }
  if (f === 16) { eye(x - 3, y - 3, 5.5); eye(x + 7, y - 3, 5.5); dot(c, x + 2, y + 8, 3.5, "#111", 4.5); line(c, "#fff", 2, [x - 8, y - 11], [x - 1, y - 12]); line(c, "#fff", 2, [x + 4, y - 12], [x + 12, y - 11]); }
  if (f === 17) { eye(x - 3, y - 3, 4); line(c, "#fff", 2.5, [x + 3, y - 3], [x + 10, y - 3]); line(c, "#fff", 2, [x - 4, y + 5], [x + 8, y + 5]); dot(c, x + 8, y + 8, 3, "#ff6b9a", 4); }
  if (f === 18) { line(c, "#fff", 2.5, [x - 7, y - 3], [x - 3, y - 1], [x + 1, y - 3]); line(c, "#fff", 2.5, [x + 4, y - 3], [x + 8, y - 1], [x + 12, y - 3]); dot(c, x + 2, y + 6, 3, "#111"); line(c, "#9ee7ff", 2.5, [x + 2, y + 8], [x + 2, y + 15]); line(c, "#fff", 1.5, [x + 11, y - 15], [x + 16, y - 15], [x + 11, y - 10], [x + 16, y - 10]); }
  if (f === 19) { dot(c, x + 4, y + 2, 6.5, "#f0a070"); dot(c, x + 2, y, 2, "#ffffff66"); dot(c, x - 4, y - 5, 2.2, "#fff"); dot(c, x + 9, y - 5, 2.2, "#fff"); line(c, "#fff", 1.5, [x - 2, y + 10], [x + 6, y + 10]); }
  if (f === 20) { dot(c, x - 3, y - 2, 2.2, "#fff"); dot(c, x + 7, y - 2, 2.2, "#fff"); line(c, "#fff", 2.5, [x - 8, y - 6], [x, y - 6]); line(c, "#fff", 2.5, [x + 3, y - 6], [x + 11, y - 6]); line(c, "#ddd", 2, [x - 3, y + 6], [x + 8, y + 6]); }
  if (f === 21) { line(c, "#fff", 3, [x - 9, y - 9], [x - 1, y - 4]); line(c, "#fff", 3, [x + 12, y - 9], [x + 4, y - 4]); dot(c, x - 3, y - 1, 2.5, "#ff4d4d"); dot(c, x + 7, y - 1, 2.5, "#ff4d4d"); c.fillStyle = "#fff"; c.fillRect(x - 4, y + 4, 13, 5); line(c, "#111", 1, [x - 4, y + 6.5], [x + 9, y + 6.5]); line(c, "#111", 1, [x, y + 4], [x, y + 9]); line(c, "#111", 1, [x + 5, y + 4], [x + 5, y + 9]); }
  if (f === 22) { line(c, "#fff", 2, [x - 7, y - 2], [x - 3, y - 4], [x + 1, y - 2]); line(c, "#fff", 2, [x + 4, y - 2], [x + 8, y - 4], [x + 12, y - 2]); line(c, "#ddd", 2, [x - 2, y + 5], [x + 2, y + 7], [x + 7, y + 5]); dot(c, x + 3, y - 9, 2, "#ffd45c"); }
  if (f === 23) { [x - 3, x + 7].forEach(ex => { dot(c, ex, y - 2, 3.5, "#fff"); dot(c, ex, y - 1, 1.5, "#111"); line(c, "#000", 3, [ex - 4, y - 4], [ex + 4, y - 4]); }); line(c, "#e33", 1.5, [x + 10, y - 8], [x + 3, y + 6]); line(c, "#ddd", 2, [x - 2, y + 7], [x + 7, y + 7]); }
  if (f === 24) { c.fillStyle = "#e0243c"; c.fillRect(x - 11, y - 9, 24, 5); line(c, "#e0243c", 3, [x - 11, y - 7], [x - 19, y - 3]); dot(c, x - 3, y - 1, 2.5, "#fff"); dot(c, x + 7, y - 1, 2.5, "#fff"); line(c, "#fff", 2, [x - 7, y - 3], [x, y - 2]); line(c, "#fff", 2, [x + 4, y - 2], [x + 11, y - 3]); line(c, "#ddd", 2.5, [x - 3, y + 6], [x + 8, y + 6]); }
  if (f === 25) { dot(c, x - 3, y - 2, 4, "#000"); dot(c, x + 7, y - 2, 4, "#000"); dot(c, x - 3, y - 2, 1.5, "#ff3d66"); dot(c, x + 7, y - 2, 1.5, "#ff3d66"); line(c, "#ddd", 2, [x - 3, y + 8], [x + 2, y + 5], [x + 8, y + 8]); line(c, "#fff", 2, [x - 8, y - 8], [x - 1, y - 6]); }
}
function car(c, x, y, col, o) {
  const r = o.wr || 9, h = o.h || 24, top = y - r - h;
  if (o.wedge) shape(c, col, [x - 40, y - r], [x - 40, y - r - h * .7], [x - 4, top], [x + 14, top], [x + 46, y - r - 2], [x + 46, y - r]);
  else shape(c, col, [x - 40, y - r], [x - 40, y - r - h * .55], [x - 16, y - r - h * .6], [x - 6, top], [x + 18, top], [x + 28, y - r - h * .55], [x + 42, y - r - h * .5], [x + 42, y - r]);
  if (o.two) shape(c, o.two, [x - 40, y - r], [x - 40, y - r - h * .3], [x + 42, y - r - h * .25], [x + 42, y - r]);
  if (o.stripe) line(c, o.stripe, 3, [x - 38, y - r - h * .35], [x + 40, y - r - h * .35]);
  if (o.badge) dot(c, x + 6, y - r - h * .45, 3.5, o.badge);
  if (o.chrome) line(c, "#ddd", 3, [x - 42, y - r - 3], [x + 44, y - r - 3]);
  if (o.grille === "kidney") { dot(c, x + 37, y - r - 6, 2.5, "#111", 4); dot(c, x + 42, y - r - 6, 2.5, "#111", 4); }
  if (o.grille === "horseshoe") { dot(c, x + 40, y - r - 6, 4, "#d8d8d8", 5.5); dot(c, x + 40, y - r - 6, 2, "#111", 3.5); }
  if (o.grille === "ring") { dot(c, x + 40, y - r - 6, 5, "#eee"); dot(c, x + 40, y - r - 6, 3, "#222"); }
  shape(c, "#bfe9ff", [x - 3, top + 3], [x + 16, top + 3], [x + 22, y - r - h * .6], [x - 9, y - r - h * .6]);
  if (o.sign) { c.fillStyle = "#fff"; c.fillRect(x, top - 6, 12, 6); }
  if (o.light) dot(c, x + 6, top - 4, 5, (time * 6 | 0) % 2 ? "#ff3344" : "#3399ff");
  if (o.wing) { line(c, "#222", 3, [x - 34, y - r - h * .5], [x - 34, y - r - h - 6]); line(c, "#222", 5, [x - 42, y - r - h - 6], [x - 26, y - r - h - 6]); }
  if (o.glow) dot(c, x, y - 2, 40, "#19e6ff55", 4);
  line(c, "#fff", 3, [x + 38, y - r - 6], [x + 42, y - r - 6]);
  wheel(c, x - 24, y - r, r); wheel(c, x + 26, y - r, r);
}
/* ---------- gameplay ---------- */
function resume() { state = "run"; $("panel").hidden = true; $("hud").hidden = $("pad").hidden = $("abil").hidden = false; buildAbil(); }
function start(i) {
  level = i; things = []; sparks = []; pops = []; distance = coins = 0; gap = 400; speed = MODES[mode].v0 + i * MODES[mode].dv; fx = {}; reach = 0; trayOpen = false; abNote = ""; abUsed = false; activeKey = ""; $("mark").style.left = Math.round(getReach(i) * 100) + "%";
  p = { x:110, y:ground, vy:0, jumps:0, slide:0, safe:0, armor:upg().armor, djCd:0 };
  resume(); beep(440, 660, 0.1);
}
function pause() {
  if (state !== "run") return;
  state = "pause"; trayOpen = false; setReach(level, reach); store();
  pauseScreen();
}
function pauseScreen() {
  show("Paused", `<div class="menu">${btn("resume","Resume",0,'class="main"')}${btn("start","Restart",level)}${btn("music", "Music: " + (musicOn ? "On" : "Off"))}${btn("menu","Main menu")}</div>`);
}
const NAMES = { spike:"a spike", tall:"a tall spike", bar:"the hanging box", saw:"a saw", drone:"a drone", rocks:"spiky rocks", mace:"the spiked ball", zap:"the electric beam", laser:"the laser", turret:"a turret" };
function end(won, cause = "") {
  state = "end"; if (won) reach = 1; setReach(level, reach);
  const bonus = won ? Math.round((30 + level * 15) * MODES[mode].bonus) : 0;
  save.coins += coins + bonus;
  if (won) setUnl(Math.max(getUnl(), Math.min(MODES[mode].n, level + 2)));
  store(); beep(won ? 500 : 300, won ? 1400 : 50, 0.5);
  show(won ? "Level completed" : "Game over", `<p>${cause ? "You hit " + NAMES[cause] + ". " : ""}Reached ${Math.round(reach * 100)}% (best ${Math.round(getReach(level) * 100)}%). Coins collected: ${coins}. Level bonus: ${bonus}. Balance: ${save.coins}.</p><div class="menu">
    ${won && level < MODES[mode].n - 1 ? btn("start","Next level",level + 1,'class="main"') : ""}${btn("start",won ? "Replay" : "Restart",level)}
    ${btn("shop","Vehicle shop")}${btn("menu","Main menu")}</div>`);
}
function jump() {   // first press = jump, second press in the air = double jump (10 second cooldown)
  if (state !== "run" || trayOpen || p.jumps >= 2 || (p.jumps === 1 && p.djCd > 0)) return;
  if (p.jumps === 1) { p.djCd = 10; burst(p.x, p.y, "#5ff5d0", 12); }
  p.vy = -(690 + upg().spring * 35); p.jumps++; p.slide = 0; beep(280, 620, 0.12); burst(p.x, p.y, "#fff");
}
function slide() {
  if (state !== "run" || trayOpen) return;
  if (p.y < ground) p.vy = 900;
  p.slide = 0.6; beep(200, 120, 0.1);
}
function spawn() {
  const types = obsFor(level), type = types[Math.random() * types.length | 0], x = W + 40;
  let [w, h, lift] = { spike:[34,40,0], tall:[30,85,0], bar:[70,50,38], saw:[40,40,0], drone:[46,26,40], rocks:[60,46,0], mace:[46,46,40], zap:[92,20,20], laser:[92,14,44], turret:[42,42,0], train:[230,60,0], fbar:[54,130,40] }[type];
  if (level === 1 && type === "bar") [w, h] = [46, 30]; // smaller boxes in level 2
  things.push({ type, x, y:ground - lift - h, w, h });
  if (type === "train") {   // safe to ride over; the roof holds double-value coins
    things.push({ type:"coin", v:2, x:x + 150, y:ground - 100, w:0, h:0 });   // one x2 coin
    gap = speed * (1.1 + Math.random() * 0.4) + 520; return;
  }
  const high = Math.random() < 0.5 ? 30 : 120;
  for (let i = 0; i < 3; i++) things.push({ type:"coin", x:x + 170 + i * 36, y:ground - high, w:0, h:0 });
  gap = speed * (Math.max(MODES[mode].gapMin, MODES[mode].gap0 - level * MODES[mode].gap1) + Math.random() * 0.4);
}
function update(dt) {
  if (state === "giftopen") {   // confetti while the gift opens, then the summary panel
    if (time - giftT0 < 3 && Math.random() < 0.3) burst(W * (0.15 + 0.7 * Math.random()), 30, ["#ff5c7a", "#ffd45c", "#5ff5d0", "#fff", "#8dff6a"][Math.random() * 5 | 0], 3);
    if (!giftPanel && time - giftT0 > 3.3) { giftPanel = true; show("Enjoy your gifts!", `<p>You got ${GIFT.coins} coins, the ${VEHICLES[GIFT.vehicle][0]} and ${SKINS[GIFT.skin][0]}. Find them in Vehicles and Characters.</p><div class="menu">${btn("giftdone","Awesome!",0,'class="main"')}</div>`); }
  }
  if (state === "pause" || state === "end" || trayOpen) return;   // the ability panel pauses the game
  const real = dt; if (fx.slow > 0) dt *= 0.5;
  for (const k in fx) fx[k] = Math.max(0, fx[k] - real);
  p.djCd = Math.max(0, p.djCd - real);
  time += dt; scroll += (state === "run" ? speed : 60) * dt;
  sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 600 * dt; s.life -= dt; });
  sparks = sparks.filter(s => s.life > 0);
  pops.forEach(q => { q.y -= 45 * dt; q.life -= dt; }); pops = pops.filter(q => q.life > 0);
  if (state !== "run") return;
  speed = Math.min(MODES[mode].cap, speed + (MODES[mode].a0 + level * MODES[mode].a1) * dt);
  const sp = speed * (fx.dash > 0 ? 2.4 : fx.boost > 0 ? 1.35 : 1);
  distance += sp * dt; gap -= sp * dt; p.slide -= dt; p.safe -= dt;
  p.vy += 2000 * dt; p.y += p.vy * dt;
  let floor = ground;   // trains are platforms: the front ramp rises to a flat roof
  things.forEach(t => { if (t.type === "train" && p.x > t.x && p.x < t.x + t.w)
    floor = Math.min(floor, ground - (p.x < t.x + 70 ? (p.x - t.x) / 70 * t.h : t.h)); });
  if (p.y >= floor) { p.y = floor; p.vy = 0; p.jumps = 0; }
  if (gap <= 0 && distance < goal() - W) spawn();
  const top = p.y - (p.slide > 0 ? 34 : 78), pull = upg().magnet * 55 + (fx.magnet > 0 ? 260 : 0);
  // no damage at all while on, or just before/after, a train
  const nearTrain = things.some(r => r.type === "train" && p.x > r.x - 30 && p.x < r.x + r.w + 90);
  let hit = "";
  things = things.filter(t => {
    t.x -= sp * dt * (t.type === "saw" ? 1.15 : 1);
    if (t.type === "coin") {
      const dx = p.x - t.x, dy = p.y - 35 - t.y, d = Math.hypot(dx, dy);
      if (d < pull) { t.x += dx * dt * 12; t.y += dy * dt * 12; }
      if ((Math.abs(dx) < 34 && t.y > top - 10 && t.y < p.y + 10) || (fx.clone > 0 && Math.abs(dx + 70) < 28)) { coins += t.v || 1; beep(t.v ? 1200 : 900, 1700, 0.08); burst(t.x, t.y, "#ffd45c", t.v ? 16 : 8); pops.push({ x:t.x, y:t.y, life:0.9, v:t.v || 1 }); pulseUntil = time + 0.25; return false; }
    } else if (t.type !== "train" && !nearTrain && !(fx.shield > 0 || fx.grav > 0 || fx.dash > 0) && p.safe <= 0 && p.x + 18 > t.x + 6 && p.x - 18 < t.x + t.w - 6 && p.y > t.y + 8 && top < t.y + t.h - 4) hit = t.type;
    return t.x + t.w > -30;
  });
  if (hit) {
    burst(p.x, p.y - 30, "#ff5c7a", 20);
    if (p.armor > 0) { p.armor--; p.safe = 1.2; beep(180, 90, 0.2); } else if (save.abEquip === "revive" && !abUsed) { abUsed = true; save.abEquip = ""; store(); p.safe = 2; fx.shield = 2; beep(500, 1500, 0.3); retireAbility(); } else return end(false, hit);
  }
  reach = Math.max(reach, Math.min(1, distance / goal()));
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
  const col = v < 0 ? "#fff" : VEHICLES[v][2], ink = SKINS[s][2], wave = Math.sin(time * 14) * 4;
  const seat = y - (v < 0 ? 28 : [26, 12, 30, 16, 26, 18, 30, 24, 22, 38, 34, 34, 40, 28, 56, 26, 32, 30, 24, 25, 32, 40][v]), head = seat - (sliding ? 16 : 40), lean = sliding ? -12 : 7;
  line(c, "#ff5c7a", 5, [x + lean, head + 11], [x - 25, head + 8 + wave], [x - 45, head + 16 - wave]);
  line(c, ink, 7, [x + 12, seat], [x + 6, seat - 14], [x, seat - 8]);
  line(c, ink, 13, [x, seat - 9], [x + lean, head + 13]);
  dot(c, x + lean + 2, head, 11, ink); face(c, x + lean + 2, head, SKINS[s][3]);
  line(c, ink, 5, [x + lean, head + 15], [x + 24, seat - 12]);
  if (v === 0) {   // Santa's sleigh: red body, gold trim and runners, sack of gifts
    shape(c, col, [x - 34, y - 12], [x - 30, y - 30], [x + 14, y - 30], [x + 26, y - 40], [x + 36, y - 38], [x + 30, y - 24], [x + 24, y - 12]);
    line(c, "#ffd45c", 3, [x - 33, y - 22], [x + 29, y - 22]); line(c, "#ffd45c", 4, [x - 36, y - 4], [x + 30, y - 4], [x + 38, y - 14]);
    line(c, "#ffd45c", 3, [x - 20, y - 12], [x - 20, y - 4]); line(c, "#ffd45c", 3, [x + 12, y - 12], [x + 12, y - 4]);
    dot(c, x - 26, y - 40, 10, "#8d5524", 11); dot(c, x - 26, y - 52, 3.5, "#c58b4a"); dot(c, x - 22, y - 38, 3, "#ff5c7a"); }
  if (v === 1) { line(c, col, 6, [x - 24, y - 10], [x + 20, y - 10], [x + 26, seat - 22], [x + 18, seat - 22]); wheel(c, x - 22, y - 7, 7); wheel(c, x + 24, y - 7, 7); }
  if (v === 2) { wheel(c, x - 24, y - 15, 15); wheel(c, x + 26, y - 15, 15); line(c, col, 4, [x - 24, y - 15], [x, seat], [x + 20, seat], [x, y - 15], [x - 24, y - 15]); line(c, col, 4, [x + 26, y - 15], [x + 18, seat - 14]); }
  if (v === 3) { shape(c, col, [x - 34, y - 8], [x - 30, y - 30], [x - 14, y - 16], [x + 20, y - 24], [x + 38, y - 8]); wheel(c, x - 22, y - 8, 9); wheel(c, x + 24, y - 8, 9); }
  if (v === 4) { wheel(c, x - 26, y - 12, 12); wheel(c, x + 28, y - 12, 12); shape(c, col, [x - 34, seat - 2], [x + 8, seat], [x + 30, seat - 16], [x + 34, y - 20], [x + 6, y - 10], [x - 14, y - 14]); line(c, "#aaa", 4, [x - 12, y - 14], [x - 40, y - 16]); }
  if (v === 5) { dot(c, x, y - 14, 32, col, 6); dot(c, x - 16, y - 5, 9, "#5ff5d088", 3 + wave / 4); dot(c, x + 16, y - 5, 9, "#5ff5d088", 3 - wave / 4); }
  if (v === 6) { shape(c, "#ff9b3d", [x - 34, y - 24], [x - 58 - wave * 3, y - 18], [x - 34, y - 12]); dot(c, x, y - 18, 36, col, 12); shape(c, "#ff5c7a", [x - 34, y - 36], [x - 10, y - 26], [x - 34, y - 20]); shape(c, "#ff5c7a", [x + 26, y - 28], [x + 46, y - 18], [x + 26, y - 8]); dot(c, x + 12, y - 18, 6, "#3b7bd6"); }
  if (v === 7) { dot(c, x, y - 30, 20, "#bdf4ff55", 18); dot(c, x, y - 18, 42, col, 11); for (let i = -2; i < 3; i++) dot(c, x + i * 15, y - 17, 3, (time * 6 + i | 0) % 2 ? "#fff" : "#ff5c7a"); shape(c, "#8dff6a44", [x - 14, y - 9], [x + 14, y - 9], [x + 26, y], [x - 26, y]); }
  if (v === 8) { shape(c, col, [x - 36, y - 18], [x + 36, y - 24], [x + 30, y - 12], [x - 30, y - 8]); for (let i = -3; i < 4; i++) line(c, "#ffd45c", 2, [x + i * 10, y - 10], [x + i * 10 + wave / 4, y - 2]); }
  if (v === 9) { line(c, col, 9, [x - 30, y - 22], [x - 52, y - 12 + wave], [x - 66, y - 28]); dot(c, x, y - 26, 34, col, 16); dot(c, x + 36, y - 36, 14, col, 11); dot(c, x + 40, y - 40, 2.5, "#fff");
    shape(c, "#ffb02e", [x - 8, y - 38], [x + 10, y - 62 - wave * 1.5], [x + 26, y - 38]); dot(c, x + 54, y - 34, 5 + Math.abs(wave), "#ff7a1a"); }
  if (v >= 10) car(c, x, y, col, [{ sign:1 }, { light:1 }, { wr:11, h:26 }, { h:18, wing:1 }, { wr:17, h:30 }, { h:16, glow:1 },
    { h:22, stripe:"#fff", grille:"kidney" }, { h:20, two:"#0c1230", grille:"horseshoe" }, { h:13, wedge:1 }, { h:14, wing:1, badge:"#ffd400" }, { h:22, grille:"ring" }, { h:30, stripe:"#d8d8d8", chrome:1 }][v - 10]);
  if (v < 0) { const k = Math.sin(scroll / 25) * 16; line(c, ink, 7, [x, y - 28], [x + k, y]); line(c, ink, 7, [x, y - 28], [x - k, y]); }
}
function draw() {
  const lvNow = ["menu", "loading", "gift", "giftopen"].includes(state) ? 0 : level, xmas = lvNow < 3;   // levels 1-3 are Christmas levels
  const [, top, bottom, hill, weather] = LEVELS[lvNow];
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, top); sky.addColorStop(1, bottom); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  dot(ctx, W * 0.78, ground - 210, 45, xmas ? "#f4f8ffdd" : "#ffe4b8cc");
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
  if (xmas) parallax(0.55, 170, (i, n) => { const h = 70 + Math.abs(n * 37) % 40, bx = i + 40;   // Christmas trees with lights and snow
    shape(ctx, "#1b5e3b", [bx - 28, ground], [bx, ground - h], [bx + 28, ground]); shape(ctx, "#2f8f57", [bx - 20, ground - h * .45], [bx, ground - h], [bx + 20, ground - h * .45]);
    shape(ctx, "#fff", [bx - 8, ground - h * .8], [bx, ground - h], [bx + 8, ground - h * .8]); dot(ctx, bx, ground - h - 3, 3, "#ffd45c");
    [[-9, .3, "#ff5c7a"], [10, .45, "#ffd45c"], [-4, .62, "#5ff5d0"]].forEach(([dx, f, col]) => dot(ctx, bx + dx, ground - h * f, 3, col)); });
  ctx.fillStyle = xmas ? "#dbe9f7" : "#120b2e"; ctx.fillRect(0, ground, W, H - ground); line(ctx, xmas ? "#ffffff" : "#5ff5d0", 4, [0, ground], [W, ground]);
  for (let x = -(scroll % 90); x < W; x += 90) line(ctx, xmas ? "#b9cfe6" : "#3b2a66", 4, [x, ground + 26], [x + 40, ground + 26]);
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
    if (type === "fbar") {   // floating barrier: too high for one jump, with a gap underneath to slide through
      ctx.fillStyle = "#4b1fa8"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#8a5cff"; ctx.fillRect(x + 5, y + 5, w - 10, h - 10); ctx.fillStyle = "#d9c8ff55"; ctx.fillRect(x + 10, y + 12, 7, h - 24);
      for (let i = 0; i < 5; i++) shape(ctx, i % 2 ? "#111" : "#ffd45c", [x + i * w / 5, y + h], [x + (i + 1) * w / 5, y + h], [x + (i + .5) * w / 5, y + h - 12]);
      [x + 12, x + w - 12].forEach(fx2 => { shape(ctx, "#ff9b3d", [fx2 - 5, y + h], [fx2 + 5, y + h], [fx2, y + h + 14 + Math.sin(time * 30) * 4]); });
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
  ctx.save(); if (fx.grav > 0) { ctx.translate(0, 2 * (ground - 110)); ctx.scale(1, -1); }
  if (p.safe <= 0 || (time * 10 | 0) % 2) rider(ctx, p.x, state === "run" || state === "pause" || state === "end" ? p.y : ground, save.vehicle, save.skin, p.slide > 0);
  ctx.restore();
  if (fx.clone > 0) { ctx.globalAlpha = 0.6; rider(ctx, p.x + 70, ground, -1, save.skin); ctx.globalAlpha = 1; }
  if (fx.shield > 0) { ctx.globalAlpha = 0.35; dot(ctx, p.x, p.y - 35, 52, "#5ff5d0"); ctx.globalAlpha = 1; }
  if (fx.slow > 0) { ctx.fillStyle = "#4a3cff26"; ctx.fillRect(0, 0, W, H); }
  sparks.forEach(s => dot(ctx, s.x, s.y, s.life * 7, s.color));
  if (state === "gift" || state === "giftopen") drawGift();
  pops.forEach(q => { ctx.globalAlpha = Math.min(1, q.life * 2); if (q.txt) { ctx.fillStyle = "#ff8a9a"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.fillText(q.txt, q.x, q.y); ctx.globalAlpha = 1; return; } const sq = Math.abs(Math.cos(q.life * 14));   // spinning coin + amount, rising from where the coin was
    dot(ctx, q.x - 14, q.y - 6, 3 + 8 * sq, "#b8860b", 10); dot(ctx, q.x - 14, q.y - 7, 2 + 7 * sq, "#ffd45c", 9);
    ctx.fillStyle = "#ffd45c"; ctx.font = "bold " + (q.v > 1 ? 26 : 20) + "px sans-serif"; ctx.textAlign = "center"; ctx.fillText("+" + q.v, q.x + 8, q.y); ctx.globalAlpha = 1; });
  if (fx.magnet > 0) { ctx.globalAlpha = 0.1; dot(ctx, p.x, p.y - 35, 260, "#ff8a9a"); ctx.globalAlpha = 1; }   // Coin Puller range
  if (fx.boost > 0) for (let i = 0; i < 6; i++) line(ctx, "#ffd45c99", 3, [p.x - 30 - i * 14, p.y - 70 + i * 12], [p.x - 90 - i * 14, p.y - 70 + i * 12]);
  const am = $("abmenu");   // while an ability is active, the Abilities button shows its logo, name and seconds left
  if (am && am.classList && activeKey) { const t = fx[activeKey] > 0 ? Math.ceil(fx[activeKey]) : 0;
    if (t !== lastAb) { lastAb = t; am.classList.toggle("active", t > 0); const sp = am.querySelector("span"), cv = am.querySelector("canvas");
      if (sp) sp.textContent = t > 0 ? ABIL.find(a => a[0] === activeKey)[1] + " " + t + "s" : "Abilities"; if (cv && cv.getContext) icon(cv.getContext("2d"), t > 0 ? activeKey : "main"); } }
  if (state === "run" || state === "pause") { const tot = save.coins + coins, el = $("abnum");   // live coin counter with a little pulse
    if (el && tot !== lastTot) { lastTot = tot; el.textContent = tot; } const k = Math.max(0, pulseUntil - time) / 0.25, box = $("abcoins"); if (box) box.style.transform = "scale(" + (1 + 0.35 * k) + ")"; }
  if (state === "run") {
    $("stats").textContent = `${MODES[mode].name} ${level + 1} | Score ${Math.floor(distance / 20) + coins * 25} | Coins ${coins} (bank ${save.coins}) | Armor ${p.armor} | Double jump ${p.djCd > 0 ? Math.ceil(p.djCd) + "s" : "ready"}` + ABIL.filter(a => fx[a[0]] > 0).map(a => " | " + a[1] + " " + Math.ceil(fx[a[0]])).join("");
    $("bar").style.width = Math.min(100, distance / goal() * 100) + "%";
  }
}
function frame(now) {
  const dt = Math.min((now - last) / 1000 || 0, 0.033); last = now;
  if (MUSIC.master) { const t = state === "run" && !trayOpen ? 0.3 : 0.12; if (MUSIC.lvl !== t) { MUSIC.lvl = t; MUSIC.master.gain.setTargetAtTime(t, audio.currentTime, 0.15); } }   // quieter in menus and pauses
  update(dt); draw(); requestAnimationFrame(frame);
}

/* ---------- input ---------- */
/* ---------- background music: generated live with Web Audio, so no audio files or licences are needed ---------- */
const MUSIC = { step:0, next:0, timer:0, master:null, lvl:-1, noise:null };
const CHORDS = [[110, [440, 523.25, 659.25]], [87.31, [349.23, 440, 523.25]], [130.81, [523.25, 659.25, 783.99]], [98, [392, 493.88, 587.33]]];   // Am F C G
function note1(freq, t, dur, type, vol) {
  const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(MUSIC.master); o.start(t); o.stop(t + dur + 0.02);
}
function drum(t, kick) {
  if (kick) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); g.connect(MUSIC.master); o.start(t); o.stop(t + 0.18);
  } else {
    if (!MUSIC.noise) { const n = audio.sampleRate * 0.04 | 0, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); MUSIC.noise = b; }
    const sr = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    sr.buffer = MUSIC.noise; f.type = "highpass"; f.frequency.value = 7000; g.gain.value = 0.25; sr.connect(f); f.connect(g); g.connect(MUSIC.master); sr.start(t);
  }
}
function schedule() {   // queue notes a little ahead of time so the beat stays steady
  while (MUSIC.next < audio.currentTime + 0.3) {
    const st = MUSIC.step % 64, k = st & 15, [root, tones] = CHORDS[st >> 4], t = MUSIC.next, high = MUSIC.step % 128 >= 64 ? 2 : 1;
    if (k % 2 === 0) note1(k % 4 === 2 ? root * 2 : root, t, 0.2, "triangle", 0.25);
    note1(tones[[0, 1, 2, 1][k % 4]] * high, t, 0.1, "square", 0.045);
    if (k % 4 === 0) drum(t, true); else if (k % 4 === 2) drum(t, false);
    MUSIC.next += 0.115; MUSIC.step++;
  }
}
function startMusic() {   // browsers only allow sound after a tap or key press, so this runs on the first one
  if (!musicOn || MUSIC.timer) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    if (!MUSIC.master) { MUSIC.master = audio.createGain(); MUSIC.master.gain.value = 0.3; MUSIC.master.connect(audio.destination); }
    MUSIC.next = audio.currentTime + 0.1; MUSIC.timer = setInterval(schedule, 100);
  } catch (e) {}
}
function stopMusic() { clearInterval(MUSIC.timer); MUSIC.timer = 0; }
const actions = { difficulty:() => difficulty(), mode:m => { mode = m; levels(); }, giftopen:giftOpen, giftdone:menu, resetAsk, resetDo,   music:() => { musicOn = !musicOn; save.musicOff = !musicOn; store(); musicOn ? startMusic() : stopMusic(); state === "pause" ? pauseScreen() : menu(); },
  menu, levels, shop:() => shop(), skins:() => skins(), abilities:() => abilities(), equip:k => { if (PREMIUM_ABIL.includes(k) && !unlocked("ability")) return premiumAbility(k); save.abEquip = k; store(); abilities(); },
  pay:k => { if (PREMIUM_URL) window.open(PREMIUM_URL, "_blank"); premiumAbility(k, PREMIUM_URL ? PREMIUM_INFO : "Payment link is not set up yet. " + PREMIUM_INFO); }, premium:f => premium(f), redeem:f => redeem(f), roll,
  resume, start:i => start(+i),
  vehicle:i => { i = +i; const v = VEHICLES[i];
    if (!save.owned.includes(i)) {
      if (v[1] === 5) return premiumVehicle(i);   // premium cars: JazzCash only
      if (typeof v[3] !== "number") return shop("Special vehicles come from the roll.");
      if (save.coins < v[3]) return shop("Not enough coins for " + v[0] + ".");
      save.coins -= v[3]; save.owned.push(i); beep(600, 1200, 0.2);
    }
    save.vehicle = i; store(); shop(); },
  payv:i => { i = +i; if (PREMIUM_URL) window.open(PREMIUM_URL, "_blank"); premiumVehicle(i, PREMIUM_URL ? PREMIUM_INFO : "Payment link is not set up yet. " + PREMIUM_INFO); },
  redeemv:i => redeemVehicle(+i),
  skin:i => { i = +i; const k = SKINS[i];
    if (!save.skins.includes(i)) {
      if (k[1] === 5) return premiumSkin(i);   // premium characters: JazzCash only
      if (typeof k[4] !== "number") return skins("Rare characters come from the roll.");
      if (save.coins < k[4]) return skins("Not enough coins for " + k[0] + ".");
      save.coins -= k[4]; save.skins.push(i); beep(600, 1200, 0.2);
    }
    save.skin = i; store(); skins(); },
  pays:i => { i = +i; if (PREMIUM_URL) window.open(PREMIUM_URL, "_blank"); premiumSkin(i, PREMIUM_URL ? PREMIUM_INFO : "Payment link is not set up yet. " + PREMIUM_INFO); },
  redeems:i => redeemSkin(+i),
  upgrade:key => { const u = upg(), price = 100 * (u[key] + 1); if (u[key] < 3 && save.coins >= price) { save.coins -= price; u[key]++; store(); beep(600, 1200, .2); } shop(); } };
$("panel").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) actions[b.dataset.a](b.dataset.i); });
$("pause").addEventListener("click", pause);
$("jump").addEventListener("pointerdown", jump);
$("abil").addEventListener("pointerdown", e => { if (e.target.closest("#abtn")) useAbility(); else if (e.target.closest("#abmenu")) openAbilities(); });
$("slide").addEventListener("pointerdown", slide);
canvas.addEventListener("pointerdown", e => { touchY = e.clientY; });
canvas.addEventListener("pointerup", e => e.clientY - touchY > 40 ? slide() : jump());
addEventListener("keydown", e => {
  if (e.code === "Escape" || e.code === "KeyP") return state === "pause" ? resume() : pause();
  if (state === "run" && e.code === "KeyQ") return useAbility();
  if (state !== "run" || !["Space", "ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) e.code === "ArrowDown" || e.code === "KeyS" ? slide() : jump();
});
addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); if (audio) document.hidden ? audio.suspend() : audio.resume(); });
["pointerdown", "keydown"].forEach(ev => addEventListener(ev, startMusic));
resize(); p.y = ground; requestAnimationFrame(frame); setTimeout(startScreen, 1100);
})();