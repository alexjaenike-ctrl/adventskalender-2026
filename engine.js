/* Touchdown-Album – Sammel-Logik ohne DOM: Packs, Album, Sets, Level, Chips, Glücksbalken, Aufgaben, Kalender */
"use strict";
const SAVE_KEY = "touchdown-album-v1", OLD_KEY = "dynasty26-v1";
const now = () => Date.now();
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = o => { let s = 0; for (const k in o) s += o[k]; let x = R() * s; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; };
const dayKey = (d = new Date()) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
const NF = new Intl.NumberFormat("de-DE");
const fmtN = x => NF.format(Math.round(x));
const fmtT = sec => { sec = Math.max(0, Math.ceil(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${String(m).padStart(2, "0")} Std.` : `${m}:${String(s).padStart(2, "0")}`; };
const H = 3600e3;

let S = null;
const FX = [];   // Ereignisse für die Oberfläche (Level, Set, Erfolg, Aufgabe)
const fx = (t, o = {}) => { o.t = t; FX.push(o); if (FX.length > 80) FX.shift(); };

/* ---------- Spielstand ---------- */
function fresh() {
  return {v:1, fav:null, taler:20000, cards:{}, album:{}, freeN:FREE_MAX, freeAt:0, packs:{}, offers:null,
    chips:0, luck:0, lvl:1, xp:0, show:[], gift:{day:"", streak:0, best:0}, mis:null, adv:{y:0, o:{}},
    ach:{}, sets:{}, st:{packs:0, cards:0, spent:0, sold:0, crafted:0, traded:0, best:0, bestK:""},
    snd:true, vib:true, tut:0, imp:0, created:now(), t:now()};
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  S = d && d.v === 1 ? Object.assign(fresh(), d) : fresh();
  const f = fresh();
  for (const k in f.st) if (S.st[k] == null) S.st[k] = f.st[k];
  for (const k in f.gift) if (S.gift[k] == null) S.gift[k] = f.gift[k];
  for (const k in PACKS) if (!S.packs[k]) S.packs[k] = 0;
  if (!S.fav) importDynasty();
  if (S.fav) { freeUpdate(); dailyMis(); }
  return S;
}
function save() { S.t = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
function resetGame() { localStorage.removeItem(SAVE_KEY); S = fresh(); for (const k in PACKS) S.packs[k] = 0; }
const exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function importSave(txt) {
  const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
  if (!d || d.v !== 1 || !d.cards) throw new Error("Das ist kein Touchdown-Album-Spielstand");
  localStorage.setItem(SAVE_KEY, JSON.stringify(d)); load();
}
// Karten aus dem alten Dynasty 26 übernehmen (einmalig beim ersten Start)
function importDynasty() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(OLD_KEY) || "null"); } catch (e) { d = null; }
  if (!d || !d.fav || !d.cards) return;
  const MAP = (d.eco || 0) < 3 ? {e:"n", i:"a"} : {};
  let n = 0;
  for (const k in d.cards) {
    const pi = cpi(k); let ed = ced(k); ed = MAP[ed] || ed;
    if (!PLAYERS[pi] || !ED[ed]) continue;
    const old = d.cards[k], nk = ckey(pi, ed), copies = 1 + (old.n || 0), E = ED[ed];
    const c = S.cards[nk] || (S.cards[nk] = {n:-1, ts:old.ts || now(), ss:[]});
    c.n += copies; n += copies;
    if (E.run) for (let i = 0; i < copies; i++) c.ss.push(i === 0 && old.sn ? old.sn : ri(1, E.run));
    S.album[pi] = 1;
  }
  S.fav = d.fav; S.taler = Math.max(S.taler, d.taler || 0); S.imp = n; S.tut = 0;
  for (const k in PACKS) S.packs[k] = (d.packs && d.packs[k]) || 0;
  S.lvl = 1 + Math.floor(Math.sqrt(n) / 2);
}

/* ---------- Karten ---------- */
const ckey = (pi, ed) => pi + "|" + ed;
const cpi = k => +k.split("|")[0];
const ced = k => k.split("|")[1];
const favTeam = () => TEAM[S.fav];
const cardOvr = k => PLAYERS[cpi(k)].ovr + ED[ced(k)].plus;
const rawOvr = c => PLAYERS[c.pi].ovr + ED[c.ed].plus;
const copies = k => S.cards[k] ? 1 + S.cards[k].n : 0;
// Besondere Seriennummer: die 1 oder die letzte Nummer der Auflage (Wert × 1,5)
const isSpecialSn = (ed, sn) => ED[ed].run > 1 && (sn === 1 || sn === ED[ed].run);
const specialSerial = k => { const c = S.cards[k]; return !!(c && c.ss && c.ss.some(x => isSpecialSn(ced(k), x))); };
const bestSerial = k => { const c = S.cards[k], E = ED[ced(k)]; if (!E.run) return 0; if (!c || !c.ss || !c.ss.length) return hashN(k) % E.run + 1; return c.ss.find(x => isSpecialSn(ced(k), x)) || Math.min(...c.ss); };
const cardWorth = k => { const v = cardValue(cardOvr(k)); return specialSerial(k) ? Math.round(v * 1.5 / 10) * 10 : v; };
const sellPrice = k => Math.max(10, Math.round(cardWorth(k) * SELL_RATE / 10) * 10);
const collValue = () => Object.keys(S.cards).reduce((a, k) => a + cardWorth(k) * copies(k), 0);
const hasEd = e => Object.keys(S.cards).some(k => ced(k) === e);
const ownedKeys = pi => Object.keys(S.cards).filter(k => cpi(k) === pi);
const bestKey = pi => ownedKeys(pi).sort((a, b) => cardWorth(b) - cardWorth(a))[0] || null;

function addCard(pi, ed, o = {}) {
  const k = ckey(pi, ed), E = ED[ed], newP = !S.album[pi];
  let c = S.cards[k]; const dup = !!c;
  if (!c) c = S.cards[k] = {n:-1, ts:now(), ss:[]};
  c.n++;
  let sn = 0;
  if (E.run) { sn = o.sn || ri(1, E.run); c.ss.push(sn); }
  S.album[pi] = 1; S.st.cards++;
  const xp = (newP ? XP_CARD.newP : dup ? XP_CARD.dup : XP_CARD.newE) + XP_ED[ed];
  gainXP(xp);
  const v = cardWorth(k);
  if (v > S.st.best) { S.st.best = v; S.st.bestK = k; }
  if (newP) misEv("newP");
  if (E.o >= 1) misEv("glanz");
  if (E.o >= 2) misEv("num");
  if (PLAYERS[pi].t === S.fav) misEv("fav");
  misEv("val", cardValue(rawOvr({pi, ed})));
  return {k, pi, ed, dup, newP, sn, xp, special:isSpecialSn(ed, sn)};
}
function gainXP(x) {
  S.xp += x;
  while (S.xp >= xpNeed(S.lvl)) {
    S.xp -= xpNeed(S.lvl); S.lvl++;
    const r = lvlReward(S.lvl);
    S.taler += r.tal; if (r.pk) S.packs[r.pk]++;
    fx("lvl", {l:S.lvl, r});
  }
}

/* ---------- Packs ---------- */
// Karte ziehen: Edition auswürfeln, dann einen Spieler, dessen Rating (mit Edition) mindestens lo ist.
// Höhere Ratings werden mit dec^(Rating − lo) seltener. minE = garantierte Mindest-Edition (Rang ED.o)
function drawCard(P, fav, minO, minE) {
  const lo = Math.max(P.lo, minO || 0), hi = P.hi || 999, pos = P.pos ? POS_SETS[P.pos] : null;
  const favOnly = R() < P.fav;
  let ew = P.ew;
  if (minE) { ew = {}; for (const e in P.ew) if (ED[e].o >= minE) ew[e] = P.ew[e]; if (!Object.keys(ew).length) ew = {a:1}; }
  for (let a = 0; a < 30; a++) {
    const ed = wpick(ew), plus = ED[ed].plus, onlyFav = favOnly && a < 20;
    const cand = []; let sw = 0;
    for (let i = 0; i < PLAYERS.length; i++) {
      const p = PLAYERS[i], o = p.ovr + plus;
      if (o < lo || o > hi || (onlyFav && p.t !== fav) || (pos && !pos.includes(p.sl))) continue;
      const w = Math.pow(P.dec, o - lo); cand.push([i, w]); sw += w;
    }
    if (!cand.length) continue;
    let x = R() * sw;
    for (const [i, w] of cand) { x -= w; if (x <= 0) return {pi:i, ed}; }
    return {pi:cand[cand.length - 1][0], ed};
  }
  return {pi:PLAYERS.map((p, i) => i).sort((x, y) => PLAYERS[y].ovr - PLAYERS[x].ovr)[ri(0, 30)], ed:"g"};
}
function rollPack(type, fav, pity) {
  const P = PACKS[type], out = [], g0 = P.cnt - P.g.length, ge = P.ge || [], e0 = P.cnt - ge.length;
  for (let i = 0; i < P.cnt; i++) out.push(drawCard(P, fav, i >= g0 ? P.g[i - g0] : 0, i >= e0 ? ED[ge[i - e0]].o : 0));
  // Glücksbalken voll: eine Karte wird durch ein garantiertes Autogramm (oder besser) ersetzt
  if (pity) out[0] = drawCard(Object.assign({}, P, {ew:LUCK_EW, lo:50, hi:999, pos:null}), fav, 0, 0);
  return out;
}
// Pack-Statistik per Simulation (für die Pack-Info); Editionen exakt ausgerechnet
function packStats(type, n = 300) {
  let sum = 0, cnt = 0, top = 0, val = 0;
  const vt = [0, 0, 0, 0, 0];
  for (let k = 0; k < n; k++) { let mx = 0; rollPack(type, S.fav).forEach(c => { const o = rawOvr(c); sum += o; cnt++; top = Math.max(top, o); const v = cardValue(o); val += v; mx = Math.max(mx, v); }); for (let i = 1; i <= vtier(mx); i++) vt[i]++; }
  const P = PACKS[type], ge = P.ge || [], x = {num:0, aut:0, ic:0};
  for (let i = 0; i < P.cnt; i++) {
    const m = i >= P.cnt - ge.length ? ED[ge[i - P.cnt + ge.length]].o : 0; let sw = 0;
    for (const e in P.ew) if (ED[e].o >= m) sw += P.ew[e];
    for (const e in P.ew) if (ED[e].o >= m) { const w = P.ew[e] / (sw || 1); if (ED[e].o >= 2) x.num += w; if (ED[e].o >= 3) x.aut += w; if (e === "i") x.ic += w; }
  }
  return {avg:sum / cnt, top, pic:x.ic, pnum:x.num, paut:x.aut, val:val / n, vt:vt.map(v => v / n)};
}
function freeUpdate() {
  if (S.freeN >= FREE_MAX) { S.freeAt = 0; return; }
  if (!S.freeAt) S.freeAt = now() + FREE_PACK_H * H;
  if (now() >= S.freeAt) {
    const k = Math.floor((now() - S.freeAt) / (FREE_PACK_H * H)) + 1;
    S.freeN = Math.min(FREE_MAX, S.freeN + k);
    S.freeAt = S.freeN >= FREE_MAX ? 0 : S.freeAt + k * FREE_PACK_H * H;
  }
}
function packAvail(type) { return type === "std" ? (S.packs.std || 0) + S.freeN : S.packs[type] || 0; }
const packTotal = () => Object.keys(PACKS).reduce((a, k) => a + packAvail(k), 0);
function openPack(type) {
  freeUpdate();
  if (type === "std" && S.freeN > 0) { if (S.freeN >= FREE_MAX) S.freeAt = now() + FREE_PACK_H * H; S.freeN--; }
  else if (S.packs[type] > 0) S.packs[type]--;
  else return null;
  dailyMis();
  const pity = S.luck >= 100, lvl0 = S.lvl;
  const res = rollPack(type, S.fav, pity).map(c => addCard(c.pi, c.ed));
  res.pity = pity; res.xp = res.reduce((a, c) => a + c.xp, 0); res.lvlUp = S.lvl > lvl0;
  res.luck0 = S.luck;
  if (res.some(c => ED[c.ed].o >= 3)) S.luck = 0; else S.luck = Math.min(100, S.luck + luckPts(type));
  S.st.packs++;
  misEv("pack");
  if (PACKS[type].cost >= 12000) misEv("bigpack");
  if (S.tut === 1) S.tut = 2;
  checkAll();
  return res;
}
function buyPack(type) {
  const c = PACKS[type].cost;
  if (!c || S.taler < c) return false;
  S.taler -= c; S.packs[type] = (S.packs[type] || 0) + 1; S.st.spent += c; return true;
}

/* ---------- Album & Sets ---------- */
const TEAM_PL = {}; PLAYERS.forEach((p, i) => { (TEAM_PL[p.t] = TEAM_PL[p.t] || []).push(i); });
// Höchste Edition (Rang), die man von jedem Spieler gerade besitzt; −1 = fehlt
function ownIndex() {
  const o = {};
  for (const k in S.cards) { const pi = cpi(k), r = ED[ced(k)].o; if (o[pi] == null || r > o[pi]) o[pi] = r; }
  return o;
}
const albumCount = () => Object.keys(ownIndex()).length;
const setKey = (t, tk) => t + ":" + tk;
const setCount = tk => Object.keys(S.sets).filter(k => k.endsWith(":" + tk)).length;
function setProgress(t, tier, own = ownIndex()) { return TEAM_PL[t].filter(pi => own[pi] != null && own[pi] >= tier.min).length; }
function rainbowOf(pi) { return RAINBOW.filter(e => S.cards[ckey(pi, e)]).length; }
function checkSets() {
  const own = ownIndex();
  TEAMS.forEach(T => SET_TIERS.forEach(tier => {
    const key = setKey(T.k, tier.k);
    if (S.sets[key] || setProgress(T.k, tier, own) < TEAM_PL[T.k].length) return;
    S.sets[key] = now();
    const tal = T.k === S.fav ? tier.rf : tier.r;
    S.taler += tal; if (tier.pk) S.packs[tier.pk]++;
    fx("set", {team:T.k, tier, tal});
  }));
}
function checkAch() {
  ACH.forEach(a => { if (!S.ach[a.k] && a.ok(S)) { S.ach[a.k] = now(); S.taler += a.r; fx("ach", {a}); } });
}
function checkAll() { checkSets(); checkAch(); }

/* ---------- Doppelte: Chips, Verkauf, Wunschkarten ---------- */
// Seriennummern beim Abgeben: die besondere oder kleinste behalten
function trimSerials(k, keep) {
  const c = S.cards[k]; if (!c || !c.ss || !c.ss.length) return;
  const ed = ced(k), best = c.ss.find(x => isSpecialSn(ed, x)) || Math.min(...c.ss);
  const rest = c.ss.filter((x, i) => i !== c.ss.indexOf(best)).sort((a, b) => a - b);
  c.ss = [best].concat(rest).slice(0, keep);
}
function tradeDups(k) {
  const c = S.cards[k], ed = ced(k); if (!c || c.n <= 0 || !CHIPS_PER[ed]) return 0;
  const n = c.n, chips = CHIPS_PER[ed] * n;
  S.chips += chips; c.n = 0; trimSerials(k, 1); S.st.traded += n;
  misEv("dup", n);
  return chips;
}
const bulkDupKeys = () => Object.keys(S.cards).filter(k => S.cards[k].n > 0 && (ced(k) === "b" || ced(k) === "g"));
function tradeAllDups() { let ch = 0, n = 0; bulkDupKeys().forEach(k => { n += S.cards[k].n; ch += tradeDups(k); }); return {ch, n}; }
function sellDups(k) {
  const c = S.cards[k]; if (!c || c.n <= 0) return 0;
  const v = sellPrice(k) * c.n; S.taler += v; S.st.sold += c.n; c.n = 0; trimSerials(k, 1); return v;
}
function sellCard(k) {
  const c = S.cards[k]; if (!c) return 0;
  const v = sellPrice(k) * (1 + c.n);
  delete S.cards[k]; S.taler += v; S.st.sold += 1 + c.n;
  S.show = S.show.filter(x => x !== k);
  return v;
}
const canCraft = (pi, ed) => CRAFT_EDS.includes(ed) && !S.cards[ckey(pi, ed)] && S.chips >= craftCost(pi, ed);
function craft(pi, ed) {
  if (!canCraft(pi, ed)) return null;
  S.chips -= craftCost(pi, ed); S.st.crafted++;
  const r = addCard(pi, ed); checkAll(); return r;
}

/* ---------- Vitrine ---------- */
function toggleShow(k) {
  if (S.show.includes(k)) { S.show = S.show.filter(x => x !== k); return false; }
  if (S.show.length >= 6) S.show.shift();
  S.show.push(k); return true;
}

/* ---------- Händler: 5 Karten pro Tag, vor allem Spieler, die dir noch fehlen ---------- */
function offers() {
  const d = dayKey();
  if (!S.offers || S.offers.day !== d) {
    const own = ownIndex(), missing = PLAYERS.map((p, i) => i).filter(i => own[i] == null);
    const mk = (pi, ed) => pi == null ? null : {pi, ed, price:Math.max(500, Math.round(cardValue(PLAYERS[pi].ovr + ED[ed].plus) * BUY_RATE / 100) * 100), sold:0};
    const favMiss = missing.filter(i => PLAYERS[i].t === S.fav);
    const list = [];
    shuffle(missing.slice()).slice(0, 3).forEach(pi => list.push(mk(pi, R() < .25 ? "g" : "b")));
    list.push(mk(favMiss.length ? pick(favMiss) : pick(TEAM_PL[S.fav]), favMiss.length ? "b" : "g"));
    const c = drawCard({lo:68, hi:88, dec:.96, ew:{n:6, a:1}, fav:0, g:[]}, S.fav, 68); list.push(mk(c.pi, c.ed));
    S.offers = {day:d, list:list.filter(Boolean)};
  }
  return S.offers.list;
}
function buyOffer(i) {
  const o = offers()[i]; if (!o || o.sold || S.taler < o.price) return null;
  S.taler -= o.price; S.st.spent += o.price; o.sold = 1; const r = addCard(o.pi, o.ed); checkAll(); return r;
}

/* ---------- Tagesgeschenk ---------- */
const giftReady = () => S.gift.day !== dayKey();
function claimGift() {
  if (!giftReady()) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.gift.streak = S.gift.day === dayKey(y) ? S.gift.streak + 1 : 1;
  S.gift.day = dayKey(); S.gift.best = Math.max(S.gift.best, S.gift.streak);
  const r = GIFT[(S.gift.streak - 1) % GIFT.length];
  if (r.tal) S.taler += r.tal; if (r.pk) S.packs[r.pk]++;
  checkAch();
  return {streak:S.gift.streak, r};
}

/* ---------- Tagesaufgaben ---------- */
function dailyMis() {
  const d = dayKey();
  if (S.mis && S.mis.day === d) return S.mis;
  let h = hashN(d + S.fav); const pool = MISSIONS.slice(), l = [];
  while (l.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const m = pool.splice(h % pool.length, 1)[0]; if (!l.some(x => MISSIONS.find(y => y.k === x.k).ev === m.ev)) l.push({k:m.k, p:0, done:0}); }
  S.mis = {day:d, l, bonus:0};
  return S.mis;
}
function misEv(ev, amt = 1) {
  if (!S.mis || S.mis.day !== dayKey()) return;
  S.mis.l.forEach(x => {
    const m = MISSIONS.find(y => y.k === x.k);
    if (m.ev !== ev || x.done) return;
    x.p = Math.min(m.goal, x.p + amt);
    if (x.p >= m.goal) { x.done = 1; S.taler += m.r; fx("mis", {m}); }
  });
  if (!S.mis.bonus && S.mis.l.every(x => x.done)) { S.mis.bonus = 1; S.packs[MISSION_BONUS]++; fx("misall"); }
}

/* ---------- Adventskalender (1.–24. Dezember, Nachholen bis 6. Januar) ---------- */
function advInfo(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if (m === 11) return {on:true, y:d.getFullYear(), day};
  if (m === 0 && day <= 6) return {on:true, y:d.getFullYear() - 1, day:24};
  return {on:false};
}
function advState() { const a = advInfo(); if (a.on && S.adv.y !== a.y) S.adv = {y:a.y, o:{}}; return a; }
const doorOpenable = n => { const a = advState(); return a.on && !S.adv.o[n] && n <= a.day; };
const doorsReady = () => { const a = advState(); return a.on ? DOOR_ORDER.filter(doorOpenable) : []; };
const favStar = (minTi = 4) => { const c = TEAM_PL[S.fav].filter(i => PLAYERS[i].ti >= minTi); return c.length ? pick(c) : TEAM_PL[S.fav].slice().sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr)[0]; };
function openDoor(n) {
  if (!doorOpenable(n)) return null;
  const D = DOORS[n], out = {tal:0, packs:[], cards:[]};
  S.adv.o[n] = now();
  if (D.tal) { S.taler += D.tal; out.tal = D.tal; }
  if (D.pk) for (const t in D.pk) { S.packs[t] += D.pk[t]; out.packs.push([t, D.pk[t]]); }
  if (D.star === "x") out.cards.push(addCard(favStar(), "x"));
  if (D.star === "x24") { const top = TEAM_PL[S.fav].slice().sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr)[0]; out.cards.push(addCard(top, "x", {sn:24})); }
  checkAll();
  return out;
}

/* ---------- Start ---------- */
function chooseTeam(t) {
  S.fav = t; S.packs.team = (S.packs.team || 0) + 1; S.tut = 1;
  dailyMis(); offers();
}
