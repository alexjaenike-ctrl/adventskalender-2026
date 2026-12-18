/* Touchdown-Album – Sammel-Logik ohne DOM: Boxen mit echten Quoten, versiegelte Packs, Sets, Level, Aufgaben, Kalender */
"use strict";
const SAVE_KEY = "touchdown-album-v4", OLD_KEY = "touchdown-album-v3";
const now = () => Date.now();
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
  return {v:4, fav:null, taler:20000, cards:{}, one:{}, freeN:FREE_MAX, freeAt:0, packs:{}, sealed:[], sid:0, offers:null,
    lvl:1, xp:0, show:[], gift:{day:"", streak:0, best:0}, mis:null, adv:{y:0, o:{}},
    ach:{}, sets:{}, st:{packs:0, boxes:0, cards:0, spent:0, sold:0, bought:0, best:0, bestK:""},
    snd:true, vib:true, tut:0, mig:0, created:now(), t:now()};
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  S = d && d.v === 4 ? Object.assign(fresh(), d) : fresh();
  const f = fresh();
  for (const k in f.st) if (S.st[k] == null) S.st[k] = f.st[k];
  for (const k in f.gift) if (S.gift[k] == null) S.gift[k] = f.gift[k];
  for (const k in BOX) if (!S.packs[k]) S.packs[k] = 0;
  for (const k in S.packs) if (!BOX[k]) delete S.packs[k];
  if (!S.fav) migrateV3();
  for (const k in S.cards) if (!kinfo(k)) delete S.cards[k];
  S.sealed = S.sealed.filter(p => BOX[p.b] && p.c.every(c => SETS[BOX[p.b].p][c[0]] && SETS[BOX[p.b].p][c[0]].cards[c[1]]));
  OWN = null;
  if (S.fav) { freeUpdate(); dailyMis(); }
  return S;
}
function save() { S.t = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
function resetGame() { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); localStorage.removeItem("touchdown-album-v2"); S = fresh(); for (const k in BOX) S.packs[k] = 0; OWN = null; }
const exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function importSave(txt) {
  const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
  if (!d || d.v !== 4 || !d.cards) throw new Error("Das ist kein Spielstand dieser Version");
  localStorage.setItem(SAVE_KEY, JSON.stringify(d)); load();
}

/* ---------- Übernahme des Spielstands der Vorversion (v3) ----------
   Basis- und Chrom-Karten werden zu den echten Karten desselben Spielers (wenn er auf der Checkliste steht),
   alles andere wird zum alten Kartenwert in Talern ausgezahlt, ungeöffnete Boxen und Packs zum Kaufpreis. */
const OLD_MULT = {s:1, sr:4, sg:30, so:50, sor:100, sb:250, sd:500, sp:2000, si:3, sj:50, sa:150, sja:600, c:2, cp:6, caq:16, cbl:22, cgr:35, cli:45, cgo:80, cor:180, csw:500, crt:1200, csf:8000, ci:5, ct:1500, ca:400, cag:1200, car:4000, cas:20000, ep:3000, ep5:5000, ep1:15000, xs:100};
const OLD_COST = {spk:600, sval:2500, smeg:5000, shob:13000, sjum:28000, team:1000, chan:2000, cmeg:8000, chob:45000, cjum:80000, ccase:400000, edel:100000, xbox:4000};
const OLD_NP = {shob:20, sjum:10, smeg:12, sval:6, cmeg:10, chob:20, cjum:12, ccase:240, xbox:6};
const normName = n => n.replace(/\b(Jr|Sr|II|III|IV|V)\.?$/, "").replace(/[.']/g, "").trim().toLowerCase().replace(/\s+/g, " ");
function migrateV3() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(OLD_KEY) || "null"); } catch (e) { d = null; }
  if (!d || !d.fav || !d.cards) return;
  const find = (p, si, name) => { const nn = normName(name); return SETS[p][si].cards.findIndex(c => normName(PL[c.pid][0]) === nn); };
  const MAP = {s:[["f", 0]], c:[["c", 0], ["c", 1]]};
  let kept = 0, paid = 0, refund = 0;
  for (const k in d.cards) {
    const [pi, v] = k.split("|"), P = OLD_PL[+pi], c = d.cards[k], n = 1 + (c.n || 0);
    if (!P || !OLD_MULT[v]) continue;
    const f = Math.round(OLD_TV[P.ti] * (1 + .15 * (P.ovr - TIER_OVR[P.ti])));
    let done = false;
    for (const [p, si] of MAP[v] || []) {
      const ci = find(p, si, P.n);
      if (ci >= 0) { for (let i = 0; i < n; i++) addCard(p, si, ci, 0, {quiet:true}); kept += n; done = true; break; }
    }
    if (!done) paid += f * OLD_MULT[v] * n;
  }
  for (const t in d.packs || {}) refund += (OLD_COST[t] || 0) * (d.packs[t] || 0);
  const ob = {}; (d.sealed || []).forEach(p => { (ob[p.id] = ob[p.id] || {b:p.b, n:0}).n++; });
  for (const id in ob) refund += Math.round((OLD_COST[ob[id].b] || 0) * ob[id].n / (OLD_NP[ob[id].b] || 1));
  refund += (d.chips || 0) * 3;
  S.fav = d.fav; S.taler = (d.taler || 0) + paid + refund;
  S.lvl = d.lvl || 1; S.xp = d.xp || 0; S.gift = d.gift || S.gift; S.adv = d.adv || S.adv;
  S.snd = d.snd !== false; S.vib = d.vib !== false; S.freeN = d.freeN != null ? d.freeN : FREE_MAX; S.freeAt = d.freeAt || 0;
  if (d.st) for (const k of ["packs", "boxes", "cards", "spent", "sold"]) if (d.st[k] != null) S.st[k] = d.st[k];
  for (const a of ACH) if (d.ach && d.ach[a.k]) S.ach[a.k] = d.ach[a.k];
  S.tut = 2; S.mig = {kept, paid, refund};
  checkSets(true); for (const a of ACH) if (!S.ach[a.k] && a.ok(S)) S.ach[a.k] = now();
}
const OLD_TV = [0, 1, 2, 4, 12, 60];

/* ---------- Karten ---------- */
// Schlüssel einer Karte: Produkt + Teilset . Platz in der Checkliste . Version (0 = Basis, 1… = Parallel)
const ckey = (p, si, ci, vi) => p + si + "." + ci + "." + vi;
const KI = new Map();
function kinfo(k) {
  let i = KI.get(k);
  if (i === undefined) {
    const m = /^([a-z])(\d+)\.(\d+)\.(\d+)$/.exec(k), s = m && SETS[m[1]] && SETS[m[1]][+m[2]];
    if (!s || !s.cards[+m[3]] || +m[4] > s.par.length) i = null;
    else { const p = m[1], si = +m[2], ci = +m[3], vi = +m[4], c = s.cards[ci]; i = {k, p, si, ci, vi, s, c, pl:PL[c.pid], run:verRun(s, vi), t:c.t}; }
    KI.set(k, i);
  }
  return i;
}
const setId = (p, si, vi) => p + si + "." + vi;
const setInfo = id => { const m = /^([a-z])(\d+)\.(\d+)$/.exec(id); if (!m || !SETS[m[1]] || !SETS[m[1]][+m[2]]) return null; return {p:m[1], si:+m[2], vi:+m[3], s:SETS[m[1]][+m[2]]}; };
const favIdx = () => TEAMS.findIndex(t => t.k === S.fav);
const favTeam = () => TEAM[S.fav];
const copies = k => S.cards[k] ? 1 + S.cards[k].n : 0;
// Marktwert in Talern (Dollar × 100)
function keyValue(k) {
  let v = VAL.get(k);
  if (v === undefined) { const i = kinfo(k); v = i ? niceT(cardUSD(i.p, i.si, i.ci, i.vi) * 100) : 0; VAL.set(k, v); }
  return v;
}
// Besondere Seriennummer: die 1 oder die letzte Nummer der Auflage (Wert × 1,5)
const isSpecialSn = (run, sn) => run > 1 && (sn === 1 || sn === run);
const specialSerial = k => { const c = S.cards[k], i = kinfo(k); return !!(c && c.ss && i && c.ss.some(x => isSpecialSn(i.run, x))); };
const bestSerial = k => { const c = S.cards[k], i = kinfo(k); if (!i.run) return 0; if (!c || !c.ss || !c.ss.length) return hashN(k) % i.run + 1; return c.ss.find(x => isSpecialSn(i.run, x)) || Math.min(...c.ss); };
const cardWorth = k => { const v = keyValue(k); return specialSerial(k) ? niceT(v * 1.5) : v; };
const sellOne = v => v >= SELL_LIM ? niceT(v * SELL_HI) : Math.max(1, Math.round(v * SELL_LO));
const sellPrice = k => sellOne(cardWorth(k));
const collValue = () => Object.keys(S.cards).reduce((a, k) => a + cardWorth(k) * copies(k), 0);
// Case-Hit: Insert oder Variante, die seltener als 1:2.000 Hobby-Packs fällt
const caseHit = i => (i.s.g === "ins" || i.s.g === "var") && !i.vi && ((i.s.o.hob || 0) >= 2000 || (!i.s.o.hob && (i.s.o.meg || i.s.o.blb || 0) >= 4000));

/* ---------- Besitz-Übersicht für Sets (wird bei Änderungen neu gebaut) ---------- */
let OWN = null;
function own() {
  if (OWN) return OWN;
  OWN = {set:{}, team:{}};
  for (const k in S.cards) {
    const i = kinfo(k); if (!i) continue;
    const id = setId(i.p, i.si, i.vi);
    (OWN.set[id] = OWN.set[id] || new Set()).add(i.ci);
    if (i.vi === 0 && i.s.g === "base" && i.t >= 0) { const tk = i.p + ":" + i.t; (OWN.team[tk] = OWN.team[tk] || new Set()).add(i.si + "." + i.ci); }
  }
  return OWN;
}
const setCount = (p, si, vi) => { const o = own().set[setId(p, si, vi)]; return o ? o.size : 0; };
const setDone = (p, si, vi) => !!S.sets[setId(p, si, vi)];
// Team-Set: alle Basiskarten eines Teams in einem Produkt (Basis + Basis Rookies)
const TEAMCARDS = {};
function teamCards(p, t) {
  const k = p + ":" + t;
  if (!TEAMCARDS[k]) { const L = []; SETS[p].forEach(s => { if (s.g === "base") s.cards.forEach((c, ci) => { if (c.t === t) L.push([s.si, ci]); }); }); TEAMCARDS[k] = L; }
  return TEAMCARDS[k];
}
const teamCount = (p, t) => { const o = own().team[p + ":" + t]; return o ? o.size : 0; };
function setValue(p, si, vi) { let v = 0; SETS[p][si].cards.forEach((c, ci) => { v += keyValue(ckey(p, si, ci, vi)); }); return v; }
const setReward = (p, si, vi) => clamp(niceT(setValue(p, si, vi) * SET_R_RATE), SET_R_MIN, SET_R_MAX);

function addCard(p, si, ci, vi, o = {}) {
  const k = ckey(p, si, ci, vi), i = kinfo(k), isNew = !S.cards[k];
  let c = S.cards[k];
  if (!c) c = S.cards[k] = {n:-1, ts:now(), ss:[]};
  c.n++;
  let sn = 0;
  if (i.run) { sn = o.sn || ri(1, i.run); c.ss.push(sn); }
  if (i.run === 1) S.one[k] = 1;
  OWN = null;
  if (o.quiet) return {k, isNew, sn};
  S.st.cards++;
  const val = keyValue(k) * (isSpecialSn(i.run, sn) ? 1.5 : 1), xp = (isNew ? XP_NEW : 0) + XP_VT[vtier(val)];
  if (xp) gainXP(xp);
  if (val > S.st.best) { S.st.best = val; S.st.bestK = k; }
  if (isNew) misEv("newC");
  if (vi > 0 || i.s.g !== "base") misEv("glanz");
  if (i.run) misEv("num");
  if (i.t === favIdx()) misEv("fav");
  if (i.c.rc) misEv("rc");
  misEv("val", val);
  return {k, isNew, sn, xp, val, special:isSpecialSn(i.run, sn)};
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

/* ---------- Packs und Boxen nach den echten Quoten ---------- */
// Pro Produkt und Format: alle Einträge [Teilset, Version, Chance pro Pack] und die Füllkarten
const ODDS = {};
function oddsOf(p, f) {
  const k = p + f;
  if (!ODDS[k]) {
    const L = [], fill = [];
    SETS[p].forEach(s => {
      if (s.o[f]) L.push([s.si, 0, 1 / s.o[f]]);
      s.par.forEach((x, j) => { if (x.o[f]) L.push([s.si, j + 1, 1 / x.o[f]]); });
      if (s.fill.includes(f) || (f !== "slv" && s.fill.includes("*"))) fill.push(s.si);
    });
    const fw = fill.map(si => SETS[p][si].cards.length), ft = fw.reduce((a, b) => a + b, 0);
    ODDS[k] = {L, fill, fw, ft};
  }
  return ODDS[k];
}
// Zufällige Karte eines Teilsets; 1/1-Karten gibt es nur einmal auf der Welt
function rollCi(p, si, vi, real) {
  const s = SETS[p][si], n = s.cards.length;
  if (verRun(s, vi) !== 1) return ri(0, n - 1);
  for (let t = 0; t < 30; t++) { const ci = ri(0, n - 1), k = ckey(p, si, ci, vi); if (!real || !S.one[k]) { if (real) S.one[k] = 1; return ci; } }
  return -1;
}
function rollPack(p, f, cnt, real) {
  const O = oddsOf(p, f), hits = [];
  for (const [si, vi, r] of O.L) {
    let n = Math.floor(r) + (R() < r % 1 ? 1 : 0);
    while (n-- > 0) { const ci = rollCi(p, si, vi, real); hits.push(ci >= 0 ? [si, ci, vi] : [si, ri(0, SETS[p][si].cards.length - 1), 0]); }
  }
  const out = [];
  while (out.length + hits.length < cnt && O.ft) {
    let x = R() * O.ft, j = 0; while (x > O.fw[j]) x -= O.fw[j++];
    const si = O.fill[j]; out.push([si, ri(0, SETS[p][si].cards.length - 1), 0]);
  }
  // Wie im echten Pack: erst die Basiskarten, die Treffer am Ende (der beste ganz hinten)
  hits.sort((a, b) => keyValue(ckey(p, a[0], a[1], a[2])) - keyValue(ckey(p, b[0], b[1], b[2])));
  return out.concat(hits);
}
// Eine ganze Box auswürfeln, Garantien wie auf der Verpackung
function rollBox(bk, real) {
  const B = BOX[bk], packs = [];
  if (B.f === "team") {
    const t = favIdx();
    return [{f:"team", c:teamCards("f", t >= 0 ? t : 13).map(([si, ci]) => [si, ci, 0])}];
  }
  for (let i = 0; i < B.np; i++) packs.push({f:B.f, c:rollPack(B.p, B.f, B.cnt, real)});
  if (B.slv) packs.push({f:"slv", c:rollPack(B.p, "slv", SLV.cnt, real)});
  const g = B.g || {}, O = oddsOf(B.p, B.f);
  const count = f => packs.reduce((a, pk) => a + pk.c.filter(c => f(SETS[B.p][c[0]])).length, 0);
  const inject = test => {
    const pool = O.L.filter(e => test(SETS[B.p][e[0]])), tot = pool.reduce((a, e) => a + e[2], 0);
    if (!pool.length) return;
    let x = R() * tot, e = pool[0]; for (const q of pool) { x -= q[2]; if (x <= 0) { e = q; break; } }
    const ci = rollCi(B.p, e[0], e[1], real); if (ci < 0) return;
    const pk = packs[ri(0, B.np - 1)], j = pk.c.findIndex(c => SETS[B.p][c[0]].fill.length && c[2] === 0);
    if (j >= 0) pk.c.splice(j, 1);
    pk.c.push([e[0], ci, e[1]]);
  };
  let guard = 0;
  if (g.hit) while (count(isHit) < g.hit && guard++ < 20) inject(isHit);
  if (g.auto) while (count(isAuto) < g.auto && guard++ < 20) inject(isAuto);
  if (g.relic) while (count(s => s.g === "rel") < g.relic && guard++ < 20) inject(s => s.g === "rel");
  return packs;
}
// Box-Statistik per Simulation (für die Infos im Laden)
function packStats(bk, n) {
  const B = BOX[bk]; n = n || (B.np * B.cnt >= 200 ? 150 : 400);
  let val = 0, cards = 0, autos = 0, nums = 0, hits = 0, top = 0, topK = null;
  const vt = [0, 0, 0, 0, 0];
  for (let k = 0; k < n; k++) {
    let mx = 0;
    rollBox(bk, false).forEach(pk => pk.c.forEach(([si, ci, vi]) => {
      const key = ckey(B.p, si, ci, vi), x = keyValue(key), s = SETS[B.p][si];
      val += x; cards++; if (isAuto(s)) autos++; if (verRun(s, vi)) nums++; if (isHit(s)) hits++;
      if (x > mx) mx = x; if (x > top) { top = x; topK = key; }
    }));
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
const packTotal = () => Object.keys(BOX).reduce((a, k) => a + packAvail(k), 0) + S.sealed.length;
const sealedOf = id => S.sealed.filter(p => p.id === id);
// Box aufreißen: ihre Packs liegen danach versiegelt bereit
function openBox(bk) {
  freeUpdate();
  if (bk === FREE_PK && S.freeN > 0 && !(S.packs[bk] > 0)) { if (S.freeN >= FREE_MAX) S.freeAt = now() + FREE_PACK_H * H; S.freeN--; }
  else if (S.packs[bk] > 0) S.packs[bk]--;
  else return null;
  const B = BOX[bk], id = ++S.sid;
  rollBox(bk, true).forEach(pk => S.sealed.push({id, b:bk, f:pk.f, c:pk.c}));
  if (B.np > 1 || B.cnt >= 36) { S.st.boxes++; misEv("bigpack"); }
  return id;
}
// Ein versiegeltes Pack öffnen: erst jetzt kommen die Karten in die Sammlung (Silberpack zuletzt)
function openSealed(id) {
  dailyMis();
  const L = sealedOf(id); if (!L.length) return null;
  const P = L.find(p => p.f !== "slv") || L[0];
  S.sealed.splice(S.sealed.indexOf(P), 1);
  const B = BOX[P.b], lvl0 = S.lvl;
  const res = P.c.map(([si, ci, vi]) => Object.assign(addCard(B.p, si, ci, vi), {si, ci, vi}));
  res.b = P.b; res.f = P.f; res.id = id;
  res.xp = res.reduce((a, c) => a + c.xp, 0); res.lvlUp = S.lvl > lvl0;
  S.st.packs++;
  misEv("pack");
  if (S.tut === 1) S.tut = 2;
  checkAll();
  return res;
}
// Alle restlichen Packs einer Box auf einmal
function openAllSealed(id) {
  const all = []; let xp = 0, n = 0;
  while (S.sealed.some(p => p.id === id)) { const r = openSealed(id); if (!r) break; all.push(...r); xp += r.xp; n++; }
  all.xp = xp; all.n = n; return all;
}
function buyPack(bk) {
  const c = BOX[bk].cost;
  if (!c || S.taler < c) return false;
  S.taler -= c; S.packs[bk] = (S.packs[bk] || 0) + 1; S.st.spent += c; return true;
}

/* ---------- Sets prüfen ---------- */
function checkSets(silent) {
  const pay = (id, tal, o) => { S.sets[id] = now(); if (silent) return; S.taler += tal; fx("set", Object.assign({tal}, o)); };
  const o = own();
  for (const id in o.set) {
    if (S.sets[id]) continue;
    const I = setInfo(id); if (!I) continue;
    if (o.set[id].size >= I.s.cards.length && verObtainable(I.s, I.vi)) {
      pay(id, setReward(I.p, I.si, I.vi), {kind:"set", p:I.p, si:I.si, vi:I.vi});
      const m = "m:" + I.p + I.si, V = versions(I.s);
      if (!S.sets[m] && V.length > 1 && V.every(vi => S.sets[setId(I.p, I.si, vi)])) pay(m, MASTER_R, {kind:"master", p:I.p, si:I.si});
    }
  }
  for (const tk in o.team) {
    const [p, t] = tk.split(":"), id = "t:" + tk;
    if (S.sets[id]) continue;
    if (o.team[tk].size >= teamCards(p, +t).length) pay(id, TEAMS[+t].k === S.fav ? TEAM_R_FAV : TEAM_R, {kind:"team", p, team:TEAMS[+t].k});
  }
}
function checkAch() {
  ACH.forEach(a => { if (!S.ach[a.k] && a.ok(S)) { S.ach[a.k] = now(); S.taler += a.r; fx("ach", {a}); } });
}
function checkAll() { checkSets(); checkAch(); }

/* ---------- Verkaufen ---------- */
// Seriennummern beim Abgeben: die besondere oder kleinste behalten
function trimSerials(k, keep) {
  const c = S.cards[k], i = kinfo(k); if (!c || !c.ss || !c.ss.length) return;
  const best = c.ss.find(x => isSpecialSn(i.run, x)) || Math.min(...c.ss);
  const rest = c.ss.filter((x, j) => j !== c.ss.indexOf(best)).sort((a, b) => a - b);
  c.ss = [best].concat(rest).slice(0, keep);
}
function sellDups(k) {
  const c = S.cards[k]; if (!c || c.n <= 0) return 0;
  const v = sellOne(keyValue(k)) * c.n; S.taler += v; S.st.sold += c.n; c.n = 0; trimSerials(k, 1); return v;
}
const bulkDupKeys = () => Object.keys(S.cards).filter(k => S.cards[k].n > 0 && keyValue(k) < SELL_LIM);
function sellAllDups() { let v = 0, n = 0; bulkDupKeys().forEach(k => { n += S.cards[k].n; v += sellDups(k); }); return {v, n}; }
function sellCard(k) {
  const c = S.cards[k]; if (!c) return 0;
  const v = sellPrice(k) * (1 + c.n);
  delete S.cards[k]; S.taler += v; S.st.sold += 1 + c.n; OWN = null;
  S.show = S.show.filter(x => x !== k);
  return v;
}

/* ---------- Vitrine ---------- */
function toggleShow(k) {
  if (S.show.includes(k)) { S.show = S.show.filter(x => x !== k); return false; }
  if (S.show.length >= 6) S.show.shift();
  S.show.push(k); return true;
}

/* ---------- Händler: 6 Einzelkarten pro Tag (wie Einzelkarten online kaufen) ---------- */
function offers() {
  const d = dayKey();
  if (!S.offers || S.offers.day !== d || !S.offers.list.every(o => kinfo(o.k))) {
    const fi = favIdx(), list = [], used = new Set();
    const mk = k => { if (!k || used.has(k) || !kinfo(k) || kinfo(k).run === 1) return; used.add(k); list.push({k, price:Math.max(BUY_MIN, niceT(keyValue(k) * BUY_RATE)), sold:0}); };
    // 1–3: fehlende Basiskarten, zuerst vom Lieblingsteam
    const miss = (p, t) => teamCards(p, t).filter(([si, ci]) => !S.cards[ckey(p, si, ci, 0)]).map(([si, ci]) => ckey(p, si, ci, 0));
    const L = shuffle(miss("f", fi).concat(miss("c", fi)));
    if (L.length < 3) shuffle(SETS.f[0].cards.map((c, ci) => ci).filter(ci => !S.cards[ckey("f", 0, ci, 0)])).slice(0, 3).forEach(ci => L.push(ckey("f", 0, ci, 0)));
    L.forEach(k => { if (list.length < 3) mk(k); });
    // 4: eine Karte aus dem angefangenen Set, dem am wenigsten fehlt
    const o = own(); let best = null;
    for (const id in o.set) {
      if (S.sets[id]) continue; const I = setInfo(id); if (!I || verRun(I.s, I.vi) === 1 || !verObtainable(I.s, I.vi)) continue;
      const m = I.s.cards.length - o.set[id].size; if (m > 0 && (!best || m < best.m)) best = {I, m, have:o.set[id]};
    }
    if (best) mk(ckey(best.I.p, best.I.si, pick(best.I.s.cards.map((c, ci) => ci).filter(ci => !best.have.has(ci))), best.I.vi));
    // 5: eine nummerierte Basiskarte deines Teams, 6: ein Autogramm deines Teams
    const favAny = (test, verTest) => { const C = []; P_ORDER.forEach(p => SETS[p].forEach(s => { if (!test(s)) return; s.cards.forEach((c, ci) => { if (c.t === fi) versions(s).forEach(vi => { if (verTest(verRun(s, vi))) C.push(ckey(p, s.si, ci, vi)); }); }); })); return C.length ? pick(C) : null; };
    mk(favAny(s => s.g === "base", r => r >= 25));
    mk(favAny(isAuto, r => r === 0 || r >= 25));
    for (let t = 0; list.length < 6 && t < 50; t++) { const p = pick(["f", "c"]), s = pick(SETS[p].filter(x => x.g === "ins" && Object.keys(x.o).length)); mk(ckey(p, s.si, ri(0, s.cards.length - 1), 0)); }
    S.offers = {day:d, list};
  }
  return S.offers.list;
}
function buyOffer(i) {
  const o = offers()[i]; if (!o || o.sold || S.taler < o.price) return null;
  const I = kinfo(o.k);
  S.taler -= o.price; S.st.spent += o.price; S.st.bought++; o.sold = 1;
  const r = addCard(I.p, I.si, I.ci, I.vi); checkAll(); return r;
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
// Eine Holiday-Karte deines Teams: Türchen 15 ein Insert, Türchen 24 das beste Autogramm
function favHoliday(g) {
  const fi = favIdx(), C = [], A = [];
  SETS.h.forEach(s => { if (s.g !== g) return; s.cards.forEach((c, ci) => { A.push([s.si, ci]); if (c.t === fi) C.push([s.si, ci]); }); });
  const L = (C.length ? C : A).slice().sort((a, b) => PL[SETS.h[b[0]].cards[b[1]].pid][1] - PL[SETS.h[a[0]].cards[a[1]].pid][1]);
  return L.length ? L[g === "auto" ? 0 : ri(0, L.length - 1)] : null;
}
function openDoor(n) {
  if (!doorOpenable(n)) return null;
  const D = DOORS[n], out = {tal:0, packs:[], cards:[]};
  S.adv.o[n] = now();
  if (D.tal) { S.taler += D.tal; out.tal = D.tal; }
  if (D.pk) for (const t in D.pk) { S.packs[t] += D.pk[t]; out.packs.push([t, D.pk[t]]); }
  const c = D.star === "x" ? favHoliday("ins") : D.star === "x24" ? favHoliday("auto") : null;
  if (c) out.cards.push(addCard("h", c[0], c[1], 0));
  checkAll();
  return out;
}

/* ---------- Start ---------- */
function chooseTeam(t) {
  S.fav = t; S.packs.team = (S.packs.team || 0) + 1; S.tut = 1;
  dailyMis(); offers();
}
