/* Touchdown-Album – Sammel-Logik ohne DOM: Serien, Boxen, versiegelte Packs, Album, Sets, Level, Chips, Aufgaben, Kalender */
"use strict";
const SAVE_KEY = "touchdown-album-v3", OLD_KEY = "touchdown-album-v2";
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
  return {v:3, fav:null, taler:20000, cards:{}, album:{}, freeN:FREE_MAX, freeAt:0, packs:{}, sealed:[], sid:0, offers:null,
    chips:0, luck:0, lvl:1, xp:0, show:[], gift:{day:"", streak:0, best:0}, mis:null, adv:{y:0, o:{}},
    ach:{}, sets:{}, st:{packs:0, boxes:0, cards:0, spent:0, sold:0, crafted:0, traded:0, best:0, bestK:""},
    snd:true, vib:true, tut:0, mig:0, created:now(), t:now()};
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  S = d && d.v === 3 ? Object.assign(fresh(), d) : fresh();
  const f = fresh();
  for (const k in f.st) if (S.st[k] == null) S.st[k] = f.st[k];
  for (const k in f.gift) if (S.gift[k] == null) S.gift[k] = f.gift[k];
  for (const k in PACKS) if (!S.packs[k]) S.packs[k] = 0;
  if (!S.fav) migrateV2();
  // Karten, deren Variante es nicht mehr gibt, entfernen
  for (const k in S.cards) if (!ED[ced(k)] || !PLAYERS[cpi(k)]) delete S.cards[k];
  if (S.fav) { freeUpdate(); dailyMis(); }
  return S;
}
function save() { S.t = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
function resetGame() { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); S = fresh(); for (const k in PACKS) S.packs[k] = 0; }
const exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function importSave(txt) {
  const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
  if (!d || d.v !== 3 || !d.cards) throw new Error("Das ist kein Spielstand dieser Version");
  localStorage.setItem(SAVE_KEY, JSON.stringify(d)); load();
}
// Spielstand der Vorversion übernehmen: Karten werden umbenannt, ungeöffnete Packs als Taler erstattet
function migrateV2() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(OLD_KEY) || "null"); } catch (e) { d = null; }
  if (!d || !d.fav || !d.cards) return;
  const MAP = {b:"s", g:"sr", n:"sg", x:"xs", a:"sa", e:"sj", r:"sja", i:"sp"};
  const OLDP = {rookie:1000, std:5000, pro:7000, off:12500, def:10000, team:12500, gold:15000, prime:27500, elite:60000, legend:150000, icon:225000, mythos:1000000, xmas:4000};
  let n = 0, refund = 0;
  for (const k in d.cards) {
    const pi = cpi(k), v = MAP[ced(k)]; if (!v || !PLAYERS[pi]) continue;
    const old = d.cards[k], nk = ckey(pi, v), E = ED[v];
    const c = S.cards[nk] || (S.cards[nk] = {n:-1, ts:old.ts || now(), ss:[]});
    c.n += 1 + (old.n || 0); n += 1 + (old.n || 0);
    if (E.run) (old.ss || []).forEach(x => c.ss.push(Math.min(x, E.run)));
    while (E.run && c.ss.length < 1 + c.n) c.ss.push(ri(1, E.run));
    S.album[pi] = 1;
  }
  for (const t in d.packs || {}) refund += (OLDP[t] || 0) * (d.packs[t] || 0);
  S.fav = d.fav; S.taler = (d.taler || 0) + refund; S.chips = d.chips || 0;
  S.lvl = d.lvl || 1; S.xp = d.xp || 0; S.gift = d.gift || S.gift; S.adv = d.adv || S.adv;
  S.snd = d.snd !== false; S.vib = d.vib !== false; S.freeN = d.freeN != null ? d.freeN : FREE_MAX; S.freeAt = d.freeAt || 0;
  S.show = (d.show || []).map(k => ckey(cpi(k), MAP[ced(k)] || "s")).filter(k => S.cards[k]);
  if (d.st) for (const k in S.st) if (d.st[k] != null && k !== "bestK") S.st[k] = d.st[k];
  for (const a of ACH) if (d.ach && d.ach[a.k]) S.ach[a.k] = d.ach[a.k];
  S.tut = 2; S.mig = {n, refund};
  checkSets(true); for (const a of ACH) if (!S.ach[a.k] && a.ok(S)) S.ach[a.k] = now();
}

/* ---------- Karten ---------- */
const ckey = (pi, v) => pi + "|" + v;
const cpi = k => +k.split("|")[0];
const ced = k => k.split("|")[1];
const favTeam = () => TEAM[S.fav];
const cardOvr = k => PLAYERS[cpi(k)].ovr + ED[ced(k)].plus;
const copies = k => S.cards[k] ? 1 + S.cards[k].n : 0;
// Besondere Seriennummer: die 1 oder die letzte Nummer der Auflage (Wert × 1,5)
const isSpecialSn = (v, sn) => ED[v].run > 1 && (sn === 1 || sn === ED[v].run);
const specialSerial = k => { const c = S.cards[k]; return !!(c && c.ss && c.ss.some(x => isSpecialSn(ced(k), x))); };
const bestSerial = k => { const c = S.cards[k], E = ED[ced(k)]; if (!E.run) return 0; if (!c || !c.ss || !c.ss.length) return hashN(k) % E.run + 1; return c.ss.find(x => isSpecialSn(ced(k), x)) || Math.min(...c.ss); };
const cardWorth = k => { const v = varValue(cpi(k), ced(k)); return specialSerial(k) ? Math.round(v * 1.5 / 10) * 10 : v; };
const sellPrice = k => Math.max(1, Math.round(cardWorth(k) * SELL_RATE));
const collValue = () => Object.keys(S.cards).reduce((a, k) => a + cardWorth(k) * copies(k), 0);
const ownedKeys = pi => Object.keys(S.cards).filter(k => cpi(k) === pi);
const bestKey = pi => ownedKeys(pi).sort((a, b) => cardWorth(b) - cardWorth(a))[0] || null;

function addCard(pi, v, o = {}) {
  const k = ckey(pi, v), E = ED[v], newP = !S.album[pi];
  let c = S.cards[k]; const dup = !!c;
  if (!c) c = S.cards[k] = {n:-1, ts:now(), ss:[]};
  c.n++;
  let sn = 0;
  if (E.run) { sn = o.sn || ri(1, E.run); c.ss.push(sn); }
  S.album[pi] = 1; S.st.cards++;
  const xp = (newP ? XP_CARD.newP : dup ? XP_CARD.dup : XP_CARD.newE) + XP_O[E.o];
  if (xp) gainXP(xp);
  const val = varValue(pi, v) * (isSpecialSn(v, sn) ? 1.5 : 1);
  if (val > S.st.best) { S.st.best = val; S.st.bestK = k; }
  if (newP) misEv("newP");
  if (E.o >= 1) misEv("glanz");
  if (E.run) misEv("num");
  if (PLAYERS[pi].t === S.fav) misEv("fav");
  misEv("val", val);
  return {k, pi, ed:v, dup, newP, sn, xp, special:isSpecialSn(v, sn)};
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

/* ---------- Packs und Boxen ---------- */
const ALL_PL = PLAYERS.map((p, i) => i);
const TEAM_PL = {}; PLAYERS.forEach((p, i) => { (TEAM_PL[p.t] = TEAM_PL[p.t] || []).push(i); });
// Spielerauswahl je Variante (mit Gewichten), vorberechnet
const PICK = {};
function pickP(v) {
  let P = PICK[v];
  if (!P) {
    const E = ED[v], pool = ELIG[v] || ALL_PL, W = E.set === "e" ? W_EDEL : E.kind === "hit" ? W_HIT : null;
    let s = 0; const cum = pool.map(i => (s += W ? W[PLAYERS[i].ti] : 1));
    P = PICK[v] = {pool, cum, s};
  }
  const x = R() * P.s; let lo = 0, hi = P.cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (P.cum[m] < x) lo = m + 1; else hi = m; }
  return P.pool[lo];
}
// Ein Pack auswürfeln: [[Spieler, Variante], …] – Basis zuerst, die Treffer am Ende (wie im echten Pack)
function rollPT(ptk) {
  const P = PT[ptk], hits = [];
  if (P.team) { const pl = TEAM_PL[S.fav] || TEAM_PL.KC, j = ri(0, pl.length - 1); return pl.map((pi, i) => [pi, i === j ? "sr" : "s"]); }
  if (P.fixed) { const v = wpick(P.fixed); return [[pickP(v), v]]; }
  for (const v in P.odds) { const p = P.odds[v]; let n = Math.floor(p) + (R() < p % 1 ? 1 : 0); while (n-- > 0) hits.push([pickP(v), v]); }
  const bv = P.set === "c" ? "c" : "s", out = [];
  while (out.length + hits.length < P.cnt) out.push([pickP(bv), bv]);
  hits.sort((a, b) => ED[a[1]].o - ED[b[1]].o);
  return out.concat(hits);
}
// Eine ganze Box auswürfeln, Garantien wie auf der Verpackung
function rollBox(bk) {
  const B = PACKS[bk], P = PT[B.pt], packs = [], g = B.g || {};
  for (let i = 0; i < B.np; i++) packs.push(rollPT(B.pt));
  const count = f => packs.reduce((a, p) => a + p.filter(c => f(ED[c[1]], c[1])).length, 0);
  const inject = v => {
    const p = packs[ri(0, packs.length - 1)], j = p.findIndex(c => ED[c[1]].kind === "base");
    const c = [pickP(v), v]; if (j >= 0) { p.splice(j, 1); p.push(c); } else p.push(c);
  };
  const numW = {}; for (const v in P.odds || {}) if (ED[v].run && ED[v].kind === "par") numW[v] = P.odds[v];
  const autoW = B.s === "c" ? {ca:90, cag:8, car:1.6, cas:.4} : {sa:96, sja:4};
  let guard = 0;
  if (g.hit) while (count(E => E.kind === "hit") < g.hit && guard++ < 50) inject(R() < .55 ? "sj" : "sa");
  if (g.auto) while (count(E => E.auto) < g.auto && guard++ < 80) inject(wpick(autoW));
  if (g.relic) while (count(E => E.relic) < g.relic && guard++ < 50) inject("sj");
  if (g.num) while (count(E => !!E.run) < g.num && guard++ < 50) inject(wpick(numW));
  if (g.ct) while (count((E, v) => v === "ct") < g.ct && guard++ < 50) inject("ct");
  if (g.xs) while (count((E, v) => v === "xs") < g.xs && guard++ < 50) inject("xs");
  return packs;
}
// Box-Statistik per Simulation (für die Infos im Laden)
function packStats(bk, n) {
  const B = PACKS[bk]; n = n || (B.np >= 200 ? 6 : B.np >= 10 ? 120 : 400);
  let val = 0, cards = 0, autos = 0, nums = 0, hits = 0, top = 0, topK = null;
  const vt = [0, 0, 0, 0, 0];
  for (let k = 0; k < n; k++) {
    let mx = 0;
    rollBox(bk).forEach(p => p.forEach(([pi, v]) => { const x = varValue(pi, v), E = ED[v]; val += x; cards++; if (E.auto) autos++; if (E.run) nums++; if (E.kind === "hit") hits++; if (x > mx) mx = x; if (x > top) { top = x; topK = ckey(pi, v); } }));
    for (let i = 1; i <= vtier(mx); i++) vt[i]++;
  }
  return {val:val / n, cards:cards / n, autos:autos / n, nums:nums / n, hits:hits / n, vt:vt.map(v => v / n), top, topK};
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
const packAvail = bk => (S.packs[bk] || 0) + (bk === FREE_PK ? S.freeN : 0);
const packTotal = () => Object.keys(PACKS).reduce((a, k) => a + packAvail(k), 0) + S.sealed.length;
const sealedOf = id => S.sealed.filter(p => p.id === id);
// Box aufreißen: ihre Packs liegen danach versiegelt bereit
function openBox(bk) {
  freeUpdate();
  if (bk === FREE_PK && S.freeN > 0 && !(S.packs[bk] > 0)) { if (S.freeN >= FREE_MAX) S.freeAt = now() + FREE_PACK_H * H; S.freeN--; }
  else if (S.packs[bk] > 0) S.packs[bk]--;
  else return null;
  const B = PACKS[bk], id = ++S.sid;
  rollBox(bk).forEach(c => S.sealed.push({id, b:bk, pt:B.pt, c}));
  if (B.np > 1) { S.st.boxes++; misEv("bigpack"); }
  return id;
}
// Ein versiegeltes Pack öffnen: erst jetzt kommen die Karten in die Sammlung
function openSealed(id) {
  dailyMis();
  const i = S.sealed.findIndex(p => p.id === id); if (i < 0) return null;
  const P = S.sealed.splice(i, 1)[0], T = PT[P.pt], lvl0 = S.lvl;
  const cards = P.c.slice(); let pity = false;
  if (T.lp && S.luck >= 100 && !cards.some(c => ED[c[1]].auto)) {
    const v = LUCK_AUTO[T.set], j = cards.findIndex(c => ED[c[1]].kind === "base");
    if (j >= 0) cards.splice(j, 1); cards.push([pickP(v), v]); pity = true;
  }
  const res = cards.map(([pi, v]) => addCard(pi, v));
  res.pity = pity; res.b = P.b; res.pt = P.pt; res.id = id;
  res.xp = res.reduce((a, c) => a + c.xp, 0); res.lvlUp = S.lvl > lvl0;
  if (T.lp) { if (res.some(c => ED[c.ed].auto)) S.luck = 0; else S.luck = Math.min(100, S.luck + T.lp); }
  S.st.packs++;
  misEv("pack");
  if (S.tut === 1) S.tut = 2;
  checkAll();
  return res;
}
// Alle restlichen Packs einer Box auf einmal
function openAllSealed(id) {
  const all = []; let pity = false, xp = 0, n = 0;
  while (S.sealed.some(p => p.id === id)) { const r = openSealed(id); if (!r) break; all.push(...r); pity = pity || r.pity; xp += r.xp; n++; }
  all.pity = pity; all.xp = xp; all.n = n; return all;
}
function buyPack(bk) {
  const c = PACKS[bk].cost;
  if (!c || S.taler < c) return false;
  S.taler -= c; S.packs[bk] = (S.packs[bk] || 0) + 1; S.st.spent += c; return true;
}
const shopOpen = bk => !PACKS[bk].season || advInfo().on;

/* ---------- Album & Sets ---------- */
// Welche Varianten besitzt man von jedem Spieler?
function ownIndex() {
  const o = {};
  for (const k in S.cards) (o[cpi(k)] = o[cpi(k)] || []).push(ced(k));
  return o;
}
const albumCount = () => Object.keys(ownIndex()).length;
const setKey = (t, tk) => t + ":" + tk;
const setCount = tk => Object.keys(S.sets).filter(k => k.endsWith(":" + tk) && !k.startsWith("base") && !k.startsWith("ins")).length;
function setProgress(t, tier, own = ownIndex()) { return TEAM_PL[t].filter(pi => own[pi] && own[pi].some(tier.ok)).length; }
const baseCount = v => PLAYERS.reduce((a, p, i) => a + (S.cards[ckey(i, v)] ? 1 : 0), 0);
const insCount = k => INS_SETS[k].pl.filter(pi => S.cards[ckey(pi, k)]).length;
function rainbowOf(pi) { return RAINBOW.filter(v => S.cards[ckey(pi, v)]).length; }
function checkSets(silent) {
  const own = ownIndex(), pay = (key, tal, pk, o) => {
    S.sets[key] = now(); if (silent) return;
    S.taler += tal; if (pk) S.packs[pk]++; fx("set", Object.assign({tal, pk}, o));
  };
  TEAMS.forEach(T => SET_TIERS.forEach(tier => {
    const key = setKey(T.k, tier.k);
    if (S.sets[key] || setProgress(T.k, tier, own) < TEAM_PL[T.k].length) return;
    pay(key, T.k === S.fav ? tier.rf : tier.r, tier.pk, {team:T.k, tier});
  }));
  for (const s in BASE_SETS) { const B = BASE_SETS[s]; if (!S.sets["base:" + s] && baseCount(B.v) >= PLAYERS.length) pay("base:" + s, B.r, null, {name:B.n, ico:SERIES[s].ico}); }
  for (const k in INS_SETS) { const I = INS_SETS[k]; if (!S.sets["ins:" + k] && insCount(k) >= I.pl.length) pay("ins:" + k, I.r, null, {name:"Insert-Set " + I.n, ico:I.ico}); }
}
function checkAch() {
  ACH.forEach(a => { if (!S.ach[a.k] && a.ok(S)) { S.ach[a.k] = now(); S.taler += a.r; fx("ach", {a}); } });
}
function checkAll() { checkSets(); checkAch(); }

/* ---------- Doppelte: Chips, Verkauf, Wunschkarten ---------- */
// Seriennummern beim Abgeben: die besondere oder kleinste behalten
function trimSerials(k, keep) {
  const c = S.cards[k]; if (!c || !c.ss || !c.ss.length) return;
  const v = ced(k), best = c.ss.find(x => isSpecialSn(v, x)) || Math.min(...c.ss);
  const rest = c.ss.filter((x, i) => i !== c.ss.indexOf(best)).sort((a, b) => a - b);
  c.ss = [best].concat(rest).slice(0, keep);
}
function tradeDups(k) {
  const c = S.cards[k], v = ced(k); if (!c || c.n <= 0 || !chipsPer(v)) return 0;
  const n = c.n, chips = chipsPer(v) * n;
  S.chips += chips; c.n = 0; trimSerials(k, 1); S.st.traded += n;
  misEv("dup", n);
  return chips;
}
const bulkDupKeys = () => Object.keys(S.cards).filter(k => S.cards[k].n > 0 && ED[ced(k)].o <= 1);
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
const canCraft = (pi, v) => CRAFT_EDS.includes(v) && !S.cards[ckey(pi, v)] && S.chips >= craftCost(pi, v);
function craft(pi, v) {
  if (!canCraft(pi, v)) return null;
  S.chips -= craftCost(pi, v); S.st.crafted++;
  const r = addCard(pi, v); checkAll(); return r;
}

/* ---------- Vitrine ---------- */
function toggleShow(k) {
  if (S.show.includes(k)) { S.show = S.show.filter(x => x !== k); return false; }
  if (S.show.length >= 6) S.show.shift();
  S.show.push(k); return true;
}

/* ---------- Händler: 6 Einzelkarten pro Tag, vor allem Spieler, die dir noch fehlen ---------- */
function offers() {
  const d = dayKey();
  if (!S.offers || S.offers.day !== d || !S.offers.list.every(o => ED[o.ed])) {
    const own = ownIndex(), missing = ALL_PL.filter(i => !own[i]);
    const mk = (pi, v) => pi == null ? null : {pi, ed:v, price:Math.max(50, Math.round(varValue(pi, v) * BUY_RATE / 10) * 10), sold:0};
    const list = [];
    shuffle(missing.slice()).slice(0, 3).forEach(pi => list.push(mk(pi, R() < .3 ? "c" : "s")));
    // Album voll? Dann Spieler, die noch keine Chrom-Karte haben, danach Parallels
    const noC = shuffle(ALL_PL.filter(i => own[i] && !own[i].some(v => ED[v].set === "c")));
    while (list.length < 2 && noC.length) list.push(mk(noC.pop(), "c"));
    while (list.length < 3) { const v = pick(["sr", "cp"]); list.push(mk(pickP(v), v)); }
    // Platz 4: eine Karte, die deinem Lieblingsteam für die nächste Set-Stufe fehlt
    const tier = SET_TIERS.find(x => !S.sets[setKey(S.fav, x.k)]), need = tier ? TEAM_PL[S.fav].filter(i => !(own[i] || []).some(tier.ok)) : [];
    const TV = {b:"s", s:"c", g:"sg", d:"sa"};
    list.push(need.length ? mk(pick(need), TV[tier.k]) : mk(pick(TEAM_PL[S.fav]), pick(["cgo", "sor", "ca"])));
    // Platz 5: das Team, dem für seine nächste Stufe am wenigsten fehlt
    const near = TEAMS.map(T => T.k).filter(t => t !== S.fav).map(t => { const tr = SET_TIERS.find(x => !S.sets[setKey(t, x.k)]); return tr && {tr, nd:TEAM_PL[t].filter(i => !(own[i] || []).some(tr.ok))}; })
      .filter(x => x && x.nd.length).sort((a, b) => a.nd.length - b.nd.length || SET_TIERS.indexOf(a.tr) - SET_TIERS.indexOf(b.tr))[0];
    if (near) list.push(mk(pick(near.nd), TV[near.tr.k]));
    const v = wpick({sg:3, so:2, caq:3, cbl:2, cgr:2, ca:1}); list.push(mk(pickP(v), v));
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
  if (S.mis && S.mis.day === d && S.mis.l.every(x => MISSIONS.find(y => y.k === x.k))) return S.mis;
  let h = hashN(d + S.fav); const pool = MISSIONS.slice(), l = [];
  while (l.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const m = pool.splice(h % pool.length, 1)[0]; if (!l.some(x => MISSIONS.find(y => y.k === x.k).ev === m.ev)) l.push({k:m.k, p:0, done:0}); }
  S.mis = {day:d, l, bonus:0};
  return S.mis;
}
function misEv(ev, amt = 1) {
  if (!S.mis || S.mis.day !== dayKey()) return;
  S.mis.l.forEach(x => {
    const m = MISSIONS.find(y => y.k === x.k);
    if (!m || m.ev !== ev || x.done) return;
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
  if (D.star === "x") out.cards.push(addCard(favStar(), "xs"));
  if (D.star === "x24") { const top = TEAM_PL[S.fav].slice().sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr)[0]; out.cards.push(addCard(top, "xs", {sn:24})); }
  checkAll();
  return out;
}

/* ---------- Start ---------- */
function chooseTeam(t) {
  S.fav = t; S.packs.team = (S.packs.team || 0) + 1; S.tut = 1;
  dailyMis(); offers();
}
