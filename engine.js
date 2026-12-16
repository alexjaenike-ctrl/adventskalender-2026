/* Dynasty 26 – Spiellogik ohne DOM: Packs, Team, Spiel-Engine, lernende KI, Saison, NOVA, Kalender */
"use strict";
const SAVE_KEY = "dynasty26-v1";
const now = () => Date.now();
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = o => { let s = 0; for (const k in o) s += o[k]; let x = R() * s; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; };
const gauss = () => (R() + R() + R() + R() - 2) / .58;
const dayKey = (d = new Date()) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
const NF = new Intl.NumberFormat("de-DE");
const fmtN = x => NF.format(Math.round(x));
const fmtT = sec => { sec = Math.max(0, Math.ceil(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${String(m).padStart(2, "0")} Std.` : `${m}:${String(s).padStart(2, "0")}`; };
const H = 3600e3;

let S = null;
const FX = [];
const fx = (t, o = {}) => { o.t = t; FX.push(o); if (FX.length > 60) FX.shift(); };

/* ---------- Spielstand ---------- */
function fresh() {
  return {v:1, fav:null, taler:20000, eco:3, cards:{}, lineup:{}, freeN:2, freeAt:now() + FREE_PACK_H * H, packs:{}, offers:null,
    sea:null, ai:{m:{}, n:0, d:[1, 1, 1, 1]}, nova:null, doors:{}, doorGames:{}, cos:{}, buffs:{}, gift:{day:"", streak:0},
    album:{}, st:{games:0, wins:0, losses:0, ties:0, tds:0, packs:0, sb:0, po:0, seasons:0, bigPlays:0}, trophies:[], ach:{},
    snd:true, vib:true, tut:0, tv:{speed:2, style:"bal", auto:1, autoPk:1, autoSea:0, away:0}, created:now(), t:now()};
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  S = d && d.v === 1 ? Object.assign(fresh(), d) : fresh();
  const f = fresh(); for (const k in f.st) if (S.st[k] == null) S.st[k] = f.st[k];
  for (const k in PACKS) if (!S.packs[k]) S.packs[k] = 0;
  S.tv = Object.assign({speed:2, style:"bal", auto:1, autoPk:1, autoSea:0, away:0}, S.tv || {});
  if (!S.eco) { S.taler *= 10; S.eco = 2; S.offers = null; }   // Umstellung auf die neue Währung (×10)
  if (S.eco < 3) migrateEditions();
  if (S.fav) { freeUpdate(); novaTick(); }
  return S;
}
// Neue Editionen: alte Elite-Karten werden Numbered, alte Ikonen werden Autogramme (Rating bleibt fast gleich)
function migrateEditions() {
  const MAP = {e:"n", i:"a"}, mv = k => { const e = ced(k); return MAP[e] ? cpi(k) + "|" + MAP[e] : k; };
  const cards = {};
  for (const k in S.cards) {
    const nk = mv(k), c = S.cards[k];
    if (cards[nk]) { cards[nk].n += c.n + 1; cards[nk].lvl = Math.max(cards[nk].lvl, c.lvl); } else cards[nk] = c;
  }
  S.cards = cards;
  for (const s in S.lineup) if (S.lineup[s]) S.lineup[s] = mv(S.lineup[s]);
  if (S.nova && S.nova.c) { const c = {}; for (const k in S.nova.c) { const nk = mv(k); c[nk] = (c[nk] || 0) + S.nova.c[k]; } S.nova.c = c; }
  S.offers = null; S.eco = 3;
}
function save() { S.t = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
function resetGame() { localStorage.removeItem(SAVE_KEY); S = fresh(); }
function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function importSave(txt) { const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); if (!d || d.v !== 1) throw new Error("Kein Dynasty-Spielstand"); localStorage.setItem(SAVE_KEY, JSON.stringify(d)); load(); }

/* ---------- Karten & Aufstellung ---------- */
const ckey = (pi, ed) => pi + "|" + ed;
const cpi = k => +k.split("|")[0];
const ced = k => k.split("|")[1];
const favTeam = () => TEAM[S.fav];
function cardOvr(k, chem = true) {
  const c = S.cards[k], p = PLAYERS[cpi(k)];
  return p.ovr + ED[ced(k)].plus + LVL_PLUS[c ? c.lvl : 1] + (chem && p.t === S.fav ? CHEM : 0);
}
function addCard(pi, ed) {
  const k = ckey(pi, ed), c = S.cards[k];
  S.album[pi] = 1;
  if (c) { c.n++; return {k, pi, ed, dup:true}; }
  S.cards[k] = {n:0, lvl:1, ts:now()};
  if (ED[ed].run) S.cards[k].sn = ri(1, ED[ed].run);
  return {k, pi, ed, dup:false};
}
const slotOf = k => SLOTS.find(s => s.k === k);
function eligible(slotK) { const p = slotOf(slotK).p; return Object.keys(S.cards).filter(k => PLAYERS[cpi(k)].sl === p); }
function setLineup(slotK, k) {
  // eine Karte (gleicher Spieler) nicht doppelt aufstellen
  for (const s in S.lineup) if (S.lineup[s] && cpi(S.lineup[s]) === cpi(k) && s !== slotK) S.lineup[s] = S.lineup[slotK] && PLAYERS[cpi(S.lineup[slotK])].sl === PLAYERS[cpi(k)].sl ? S.lineup[slotK] : null;
  S.lineup[slotK] = k;
}
function bestLineup() {
  const used = new Set(); S.lineup = {};
  SLOTS.forEach(s => {
    const c = eligible(s.k).filter(k => !used.has(cpi(k))).sort((a, b) => cardOvr(b) - cardOvr(a))[0];
    if (c) { S.lineup[s.k] = c; used.add(cpi(c)); }
  });
}
const FILL = 48;   // leerer Platz
function slotOvr(sk) { const k = S.lineup[sk]; return k && S.cards[k] ? cardOvr(k) : FILL; }
function myUnits() {
  const u = {}; SLOTS.forEach(s => { u[s.k] = slotOvr(s.k); });
  u.WR = (u.WR1 + u.WR2) / 2;
  return u;
}
function myNames() {
  const n = {}; SLOTS.forEach(s => { const k = S.lineup[s.k]; n[s.k] = k ? lastName(PLAYERS[cpi(k)].n) : "Ersatzspieler"; });
  return n;
}
const teamOvr = u => Math.round((u.QB * 2 + u.RB + u.WR1 + u.WR2 + u.TE + u.OL * 1.5 + u.DL * 1.5 + u.LB + u.CB + u.S + u.K * .5) / 13.5);
const offOvr = u => Math.round((u.QB * 2 + u.RB + u.WR1 + u.WR2 + u.TE + u.OL * 1.5) / 7.5);
const defOvr = u => Math.round((u.DL * 1.5 + u.LB + u.CB + u.S) / 4.5);
function canUpgrade(k) { const c = S.cards[k]; return c && c.lvl < 5 && c.n >= LVL_COPIES[c.lvl + 1] && S.taler >= LVL_COST[c.lvl + 1]; }
function upgrade(k) {
  if (!canUpgrade(k)) return false;
  const c = S.cards[k]; c.n -= LVL_COPIES[c.lvl + 1]; S.taler -= LVL_COST[c.lvl + 1]; c.lvl++;
  return true;
}

/* ---------- KI-Teams ---------- */
function teamBase(t) {
  const T = TEAM[t], u = {}, nm = {};
  const avgT = T.pl.reduce((a, p) => a + p.t, 0) / T.pl.length;
  const fb = 56 + (avgT - 3) * 4;
  const byPos = {};
  T.pl.forEach(p => { const sl = SLOT_POS[p.p]; (byPos[sl] = byPos[sl] || []).push(PLAYERS.find(x => x.t === t && x.n === p.n)); });
  for (const k in byPos) byPos[k].sort((a, b) => b.ovr - a.ovr);
  SLOTS.forEach(s => {
    const list = byPos[s.p] || [], idx = s.k === "WR2" ? 1 : 0;
    const pl = list[idx];
    u[s.k] = pl ? pl.ovr : fb; nm[s.k] = pl ? lastName(pl.n) : "Backup";
  });
  return {u, nm};
}
function teamUnits(t) {
  const b = teamBase(t), u = Object.assign({}, b.u), nm = Object.assign({}, b.nm);
  const grow = S.sea ? Math.round(9 * (1 - Math.pow(.8, S.sea.n - 1))) : 0;   // Liga wird stärker, aber nicht endlos
  if (S.nova && S.nova.t === t) {
    for (const k in S.nova.c) {
      const pl = PLAYERS[cpi(k)], o = pl.ovr + ED[ced(k)].plus;
      SLOTS.forEach(s => { if (s.p === pl.sl && o > u[s.k] && !(s.k === "WR2" && nm.WR1 === lastName(pl.n))) { u[s.k] = o; nm[s.k] = lastName(pl.n); } });
    }
  }
  SLOTS.forEach(s => { u[s.k] += grow; });
  u.WR = (u.WR1 + u.WR2) / 2;
  return {u, nm};
}
const teamPower = t => t === S.fav ? teamOvr(myUnits()) : teamOvr(teamUnits(t).u);

/* ---------- Packs ---------- */
function freeUpdate() {
  if (S.freeN >= 2) return;
  const t = now();
  if (t >= S.freeAt) { const k = Math.floor((t - S.freeAt) / (FREE_PACK_H * H)) + 1; S.freeN = Math.min(2, S.freeN + k); S.freeAt += k * FREE_PACK_H * H; }
}
// Karte ziehen: Edition auswürfeln, dann einen Spieler, dessen Rating (mit Edition) mindestens lo ist.
// Höhere Ratings werden mit dec^(Rating − lo) seltener.
// minE = garantierte Mindest-Edition (Rang aus ED.o), z. B. „mindestens Auto“
function drawCard(P, fav, minO, minE) {
  const lo = Math.max(P.lo, minO || 0), hi = P.hi || 999, pos = P.pos ? POS_SETS[P.pos] : null;
  const favOnly = R() < P.fav;
  let ew = P.ew;
  if (minE) { ew = {}; for (const e in P.ew) if (ED[e].o >= minE) ew[e] = P.ew[e]; if (!Object.keys(ew).length) ew = {i:1}; }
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
  const best = PLAYERS.map((p, i) => i).sort((x, y) => PLAYERS[y].ovr - PLAYERS[x].ovr)[ri(0, 20)];
  return {pi:best, ed:"i"};
}
function rollPack(type, fav) {
  const P = PACKS[type], out = [], g0 = P.cnt - P.g.length, ge = P.ge || [], e0 = P.cnt - ge.length;
  for (let i = 0; i < P.cnt; i++) out.push(drawCard(P, fav, i >= g0 ? P.g[i - g0] : 0, i >= e0 ? ED[ge[i - e0]].o : 0));
  return out;
}
const rawOvr = c => PLAYERS[c.pi].ovr + ED[c.ed].plus;
// Pack-Statistik per Simulation (für die Pack-Info)
function packStats(type, n = 300) {
  let sum = 0, cnt = 0, top = 0, c85 = 0, c90 = 0, ic = 0, val = 0, num = 0, aut = 0;
  const vt = [0, 0, 0, 0, 0];   // Anteil Packs, deren beste Karte mindestens diese Wert-Grenze erreicht
  for (let k = 0; k < n; k++) { let mx = 0; rollPack(type, S.fav).forEach(c => { const o = rawOvr(c); sum += o; cnt++; top = Math.max(top, o); if (o >= 85) c85++; if (o >= 90) c90++; if (c.ed === "i") ic++; if (ED[c.ed].o >= 2) num++; if (ED[c.ed].o >= 3) aut++; const v = cardValue(o); val += v; mx = Math.max(mx, v); }); for (let i = 1; i <= vtier(mx); i++) vt[i]++; }
  // Editionen exakt ausrechnen (Simulation wäre bei seltenen Karten zu ungenau)
  const P = PACKS[type], ge = P.ge || [], edP = minO => { let x = {num:0, aut:0, ic:0}; for (let i = 0; i < P.cnt; i++) { const m = i >= P.cnt - ge.length ? ED[ge[i - P.cnt + ge.length]].o : 0; let sw = 0; for (const e in P.ew) if (ED[e].o >= m) sw += P.ew[e]; for (const e in P.ew) if (ED[e].o >= m) { const w = P.ew[e] / (sw || 1); if (ED[e].o >= 2) x.num += w; if (ED[e].o >= 3) x.aut += w; if (e === "i") x.ic += w; } } return x; };
  const ex = edP();
  return {avg:sum / cnt, top, p85:c85 / n, p90:c90 / n, pic:ex.ic, pnum:ex.num, paut:ex.aut, val:val / n, vt:vt.map(x => x / n)};
}
function packAvail(type) { return type === "std" ? (S.packs.std || 0) + S.freeN : S.packs[type] || 0; }
const packTotal = () => Object.keys(PACKS).reduce((a, k) => a + packAvail(k), 0);
function openPack(type) {
  freeUpdate();
  if (type === "std" && S.freeN > 0) { if (S.freeN === 2) S.freeAt = now() + FREE_PACK_H * H; S.freeN--; }
  else if (S.packs[type] > 0) S.packs[type]--;
  else return null;
  const res = rollPack(type, S.fav).map(c => addCard(c.pi, c.ed));
  S.st.packs++;
  res.sort((a, b) => (cardOvr(a.k) - cardOvr(b.k)));
  if (S.tut === 1) S.tut = 2;
  checkAch();
  return res;
}
function buyPack(type) {
  const c = PACKS[type].cost;
  if (!c || S.taler < c) return false;
  S.taler -= c; S.packs[type] = (S.packs[type] || 0) + 1; S.st.spent = (S.st.spent || 0) + c; return true;
}
/* ---------- Spielerwert, Schnellverkauf, Scout-Angebote ---------- */
const cardBase = k => cardOvr(k, false);
const cardWorth = k => cardValue(cardBase(k));
const sellPrice = k => Math.round(cardWorth(k) * SELL_RATE / 10) * 10;
const cardTier = k => vtier(cardWorth(k));
const inLineup = k => Object.values(S.lineup).includes(k);
function sellCard(k) {
  const c = S.cards[k]; if (!c || inLineup(k)) return 0;
  const v = sellPrice(k) * (1 + c.n);   // Doppelte werden mitverkauft
  delete S.cards[k]; S.taler += v; S.st.sold = (S.st.sold || 0) + 1; return v;
}
// alle Karten unter einem Rating, die nicht in der Aufstellung stehen und keine Sonder-Edition sind
const junkCards = (max = 70) => Object.keys(S.cards).filter(k => !inLineup(k) && ced(k) === "b" && cardBase(k) < max);
function sellJunk(max) { let v = 0; junkCards(max).forEach(k => { v += sellCard(k); }); return v; }
// Tagesangebote: 4 Spieler zum Direktkauf. Preis = doppelter Wert, also je teurer, desto höher das Rating.
function offers() {
  const d = dayKey();
  if (!S.offers || S.offers.day !== d) {
    const mk = (lo, hi, favOnly, ew) => {
      for (let a = 0; a < 40; a++) { const c = drawCard({lo, hi, dec:.95, ew, fav:favOnly ? 1 : 0, g:[]}, S.fav, lo); const o = rawOvr(c); if (o >= lo && o <= hi) return {pi:c.pi, ed:c.ed, o, price:Math.round(cardValue(o) * BUY_RATE / 100) * 100, sold:0}; }
      return null;
    };
    S.offers = {day:d, list:[mk(66, 74, 0, {b:3, g:1}), mk(75, 81, 0, {b:2, g:2, n:1}), mk(82, 88, 0, {g:2, n:2, a:1}), mk(89, 95, 0, {n:2, a:2, e:1}), mk(76, 90, 1, {g:2, n:2, a:1})].filter(Boolean)};
  }
  return S.offers.list;
}
function buyOffer(i) {
  const o = offers()[i]; if (!o || o.sold || S.taler < o.price) return null;
  S.taler -= o.price; o.sold = 1; const r = addCard(o.pi, o.ed); checkAch(); return r;
}

/* ---------- Lernende KI ---------- */
function bucket(down, togo) { return Math.min(3, down) + (togo <= 3 ? "k" : togo <= 7 ? "m" : "l"); }
function predict(b) {
  const pr = PRIOR[b], c = S.ai.m[b] || [0, 0, 0, 0, 0];
  const w = pr.map((p, i) => p * 4 + c[i]), s = w.reduce((a, x) => a + x, 0);
  return w.map(x => x / s);
}
function knowledge(b) { const c = S.ai.m[b]; const n = c ? c.reduce((a, x) => a + x, 0) : 0; return n / (n + 10); }
function learn(b, o) {
  const c = S.ai.m[b] || (S.ai.m[b] = [0, 0, 0, 0, 0]);
  for (let i = 0; i < 5; i++) c[i] *= .96;
  c[o] += 1; S.ai.n++;
}
function smartness(b, opp) {
  let s = .15 + .55 * knowledge(b) + .05 * ((S.sea ? S.sea.n : 1) - 1);
  if (S.nova && S.nova.t === opp) s += .12;
  return clamp(s, .2, .9);
}
function aiDefense(b, opp) {
  const p = predict(b);
  if (R() > smartness(b, opp)) return ri(0, 3);
  let best = 0, bv = 9;
  for (let d = 0; d < 4; d++) { const v = p.reduce((a, x, o) => a + x * MATRIX[o][d], 0) + rnd(-.04, .04); if (v < bv) { bv = v; best = d; } }
  return best;
}
// Wie berechenbar bist du in dieser Lage? (0 … 1)
function readability(b) { const p = predict(b); return clamp((Math.max(...p) - .2) / .6, 0, 1) * knowledge(b) * 1.6; }
function aiOffense(b, smart) {
  const sum = S.ai.d.reduce((a, x) => a + x, 0), pd = S.ai.d.map(x => x / sum);
  const k = 1 + 3 * smart;
  const w = PRIOR[b].map((p, o) => p * Math.exp(k * pd.reduce((a, x, d) => a + x * MATRIX[o][d], 0)));
  const o = {}; w.forEach((x, i) => { o[i] = x; });
  return +wpick(o);
}
function learnScheme(d) { for (let i = 0; i < 4; i++) S.ai.d[i] *= .85; S.ai.d[d] += 1; }
function tendencyReport() {
  const out = [];
  const lbl = {"1":"1. Down", "2":"2. Down", "3":"3./4. Down"}, dl = {k:"kurz", m:"mittel", l:"lang"};
  for (const b in S.ai.m) {
    const c = S.ai.m[b], n = c.reduce((a, x) => a + x, 0);
    if (n < 3) continue;
    const i = c.indexOf(Math.max(...c)), share = c[i] / n;
    out.push({b, txt:`${lbl[b[0]]} & ${dl[b[1]]}: ${Math.round(share * 100)} % ${PLAYS[i].n}`, share, n});
  }
  out.sort((a, b) => b.share * Math.sqrt(b.n) - a.share * Math.sqrt(a.n));
  const sum = S.ai.d.reduce((a, x) => a + x, 0), di = S.ai.d.indexOf(Math.max(...S.ai.d));
  return {plays:out.slice(0, 4), def:sum > 3 ? `Deine Lieblings-Abwehr: ${DEFS[di].n} (${Math.round(S.ai.d[di] / sum * 100)} %)` : null};
}

/* ---------- Spiel-Engine ---------- */
let G = null;
function offVal(o, u) { return [.45 * u.RB + .55 * u.OL, .6 * u.RB + .25 * u.OL + .15 * u.TE, .45 * u.QB + .3 * u.WR + .25 * u.TE, .5 * u.QB + .5 * u.WR, .4 * u.QB + .3 * u.TE + .3 * u.WR][o]; }
function defVal(o, u) { return [.55 * u.DL + .45 * u.LB, .5 * u.LB + .25 * u.CB + .25 * u.DL, .4 * u.LB + .6 * u.CB, .5 * u.CB + .5 * u.S, .5 * u.S + .5 * u.LB][o]; }
function resolve(o, d, OU, ON, DU, DN, ball) {
  const adv = MATRIX[o][d], rd = (offVal(o, OU) - defVal(o, DU)) / 10, rush = (OU.OL - DU.DL) / 10;
  const r = {o, d, yd:0, kind:"", who:"", def:""};
  if (o <= 1) {
    r.who = ON.RB;
    if (R() < .012 - .005 * rd) { r.kind = "fum"; r.yd = ri(-2, 3); r.def = pick([DN.DL, DN.LB]); return r; }
    let yd = [5.1, 5.5][o] + 3 * adv + 1.4 * rd + gauss() * 3.2;
    if (R() < .04 + .03 * adv + .015 * rd) { yd += rnd(12, 55); r.big = true; }
    r.yd = Math.round(yd); r.kind = "run"; r.def = pick(o === 0 ? [DN.DL, DN.LB] : [DN.LB, DN.CB]);
    return r;
  }
  const pi = o - 2;
  r.who = o === 3 ? pick([ON.WR1, ON.WR2]) : o === 4 ? pick([ON.TE, ON.WR1]) : pick([ON.WR1, ON.WR2, ON.TE]);
  const sackP = [.025, .06, .05][pi] + (d === 1 ? .07 : 0) - .025 * rush;
  if (R() < sackP) { r.kind = "sack"; r.yd = -ri(4, 9); r.def = pick([DN.DL, DN.DL, DN.LB]); return r; }
  const intP = Math.max(.006, [.018, .045, .03][pi] - .02 * adv - .008 * rd);
  if (R() < intP) { r.kind = "int"; r.def = pick([DN.CB, DN.S, DN.LB]); return r; }
  const cp = clamp([.76, .48, .66][pi] + .16 * adv + .05 * rd, .15, .94);
  if (R() > cp) { r.kind = "inc"; r.def = pick([DN.CB, DN.S]); return r; }
  let yd = [8.2, 24, 15][pi] * (1 + .28 * adv + .08 * rd) + gauss() * [3, 8, 5][pi];
  if (R() < .05 + .04 * adv + .01 * rd) { yd += rnd(10, 40); r.big = true; }
  r.yd = Math.max(o === 3 ? 8 : 0, Math.round(yd)); r.kind = "pass";
  return r;
}
function ydLine(ball) { return ball === 50 ? "Mittellinie" : ball < 50 ? `eigene ${ball}` : `Gegner ${100 - ball}`; }
function gameStart(opp, po) {
  if (po === undefined) po = S.sea && S.sea.po && !S.sea.done ? {round:S.sea.po.round} : null;
  const me = myUnits(), th = teamUnits(opp);
  G = {opp, po:po || null, sc:[0, 0], dr:0, maxDr:10, first:R() < .5 ? "me" : "ai", poss:null, ball:25, down:1, togo:10,
    me, mn:myNames(), th:th.u, tn:th.nm, log:[], over:false, ot:0, need:null, nextStart:[28, 28], yds:{}, tds:0, plays:0, myYds:0, aiYds:0};
  startDrive();
  return G;
}
function startDrive() {
  const meFirst = G.first === "me";
  G.poss = (G.dr % 2 === 0) === meFirst ? "me" : "ai";
  G.ball = G.poss === "me" ? G.nextStart[0] : G.nextStart[1];
  G.down = 1; G.togo = Math.min(10, 100 - G.ball); G.need = G.poss === "me" ? "call" : "def";
  G.drivePlays = 0;
}
function quarterTxt() { return G.dr >= 10 ? "Verlängerung" : "Q" + Math.min(4, Math.floor(G.dr * .4) + 1); }
function txtPlay(r, side) {
  const qb = side === "me" ? G.mn.QB : G.tn.QB, y = Math.abs(r.yd);
  switch (r.kind) {
    case "run": return r.big ? `${r.who} bricht durch und läuft ${r.yd} Yards!` : r.yd <= 0 ? `${r.who} wird von ${r.def} gestoppt (${r.yd} Yds)` : `${r.who} läuft ${r.yd} Yards`;
    case "pass": return r.big ? `${qb} findet ${r.who} tief – ${r.yd} Yards!` : `${qb} auf ${r.who}: ${r.yd} Yards`;
    case "inc": return pick([`${qb}s Pass auf ${r.who} ist unvollständig`, `${r.def} schlägt den Ball weg`, `Pass auf ${r.who} – knapp vorbei`]);
    case "sack": return `SACK! ${r.def} bringt ${qb} zu Fall (−${y})`;
    case "int": return `INTERCEPTION! ${r.def} fängt den Ball ab!`;
    case "fum": return `FUMBLE! ${r.def} schnappt sich den Ball!`;
  }
  return "";
}
// Ergebnis eines Spielzugs anwenden; gibt Ereignis zurück
function applyPlay(r, side) {
  const ev = {side, r, txt:txtPlay(r, side), from:G.ball};
  G.plays++; G.drivePlays++;
  if (r.kind === "int" || r.kind === "fum") {
    G.ball = clamp(G.ball + Math.max(0, r.yd), 1, 99);
    const ret = r.kind === "int" ? ri(0, 18) : 0;
    ev.to = G.ball; ev.end = "to";
    setNext(side, clamp(100 - G.ball + ret, 1, 95));
    endDrive(); return ev;
  }
  const gain = Math.min(r.yd, 100 - G.ball);
  G.ball += gain; ev.to = G.ball; r.yd = gain;
  if (side === "me") { G.myYds += gain; if (r.who) G.yds[r.who] = (G.yds[r.who] || 0) + gain; if (r.big) S.st.bigPlays++; } else G.aiYds += gain;
  if (G.ball >= 100) {
    const xp = R() < .96 ? 1 : 0;
    score(side, 6 + xp); ev.end = "td"; ev.txt += side === "me" ? " TOUCHDOWN!" : " Touchdown für den Gegner.";
    if (!xp) ev.txt += " (Extrapunkt daneben)";
    if (side === "me") { G.tds++; }
    setNext(side, 28); endDrive(); return ev;
  }
  if (G.ball <= 0) { score(side === "me" ? "ai" : "me", 2); ev.end = "safety"; ev.txt += " SAFETY!"; setNext(side, 30); endDrive(); return ev; }
  if (gain >= G.togo) { G.down = 1; G.togo = Math.min(10, 100 - G.ball); ev.first = true; }
  else { G.down++; G.togo -= gain; }
  if (G.down > 4) { ev.end = "downs"; ev.txt += " – Ballverlust nach 4 Versuchen."; setNext(side, clamp(100 - G.ball, 1, 99)); endDrive(); }
  return ev;
}
function setNext(side, startForOther) { if (side === "me") G.nextStart[1] = startForOther; else G.nextStart[0] = startForOther; }
function score(side, pts) { G.sc[side === "me" ? 0 : 1] += pts; }
function endDrive() { G.dr++; G.need = "next"; }
function nextDrive() {
  if (G.dr >= G.maxDr) {
    if (G.sc[0] !== G.sc[1]) return finish();
    if (!G.po && G.ot >= 1) return finish();
    if (G.ot >= 4) { G.sc[teamPower(S.fav) >= teamPower(G.opp) ? 0 : 1] += 3; return finish(); }
    G.ot++; G.maxDr += 2; G.first = G.first === "me" ? "ai" : "me"; G.dr = G.maxDr - 2;
  }
  startDrive();
  return null;
}
function myCall(o) {
  if (!G || G.need !== "call") return null;
  const b = bucket(G.down, G.togo);
  const d = aiDefense(b, G.opp);
  learn(b, o);
  const r = resolve(o, d, G.me, G.mn, G.th, G.tn, G.ball);
  const ev = applyPlay(r, "me");
  if (!ev.end && G.down === 4) G.need = "fourth";
  else if (!ev.end) G.need = "call";
  return ev;
}
const fgDist = () => 100 - G.ball + 17;
function fourth(choice) {
  if (!G || G.need !== "fourth") return null;
  if (choice === "go") { G.need = "call"; return {txt:"Ihr spielt den 4. Versuch aus!"}; }
  if (choice === "punt") {
    const net = Math.round(38 + rnd(-8, 8)), land = G.ball + net;
    setNext("me", land >= 100 ? 20 : clamp(100 - land, 5, 95));
    endDrive(); return {txt:`Punt über ${net} Yards.`, end:"punt"};
  }
  if (choice === "fg") { G.need = "kick"; return {txt:"Field Goal!"}; }
  return null;
}
function kickResult(ok) {
  if (G.need !== "kick") return null;
  const d = fgDist();
  if (ok) score("me", 3);
  setNext("me", ok ? 25 : clamp(100 - G.ball, 20, 95));
  endDrive();
  return {txt:ok ? `Field Goal aus ${d} Yards ist GUT!` : `Field Goal aus ${d} Yards verfehlt.`, end:ok ? "fg" : "miss"};
}
// Gegner-Drive: du wählst eine Abwehr-Strategie für den ganzen Drive
function aiDrive(scheme) {
  if (!G || G.need !== "def") return [];
  learnScheme(scheme);
  const evs = [], smart = smartness("1m", G.opp);
  let guard = 0;
  while (G.need === "def" && guard++ < 25) {
    if (G.down === 4) {
      const d = 100 - G.ball + 17;
      if (G.togo <= 1 && G.ball > 40 && G.ball < 80) { /* ausspielen */ }
      else if (d <= 55) {
        const p = clamp(1.05 - (d - 20) * .018 + (G.th.K - 80) * .01, .05, .97), ok = R() < p;
        if (ok) score("ai", 3);
        setNext("ai", ok ? 25 : clamp(100 - G.ball, 20, 95)); endDrive();
        evs.push({side:"ai", txt:ok ? `${G.tn.K} trifft das Field Goal aus ${d} Yards.` : `${G.tn.K} verschießt aus ${d} Yards!`, end:ok ? "fg" : "miss", from:G.ball, to:G.ball});
        break;
      } else {
        const net = Math.round(38 + rnd(-8, 8)), land = G.ball + net;
        setNext("ai", land >= 100 ? 20 : clamp(100 - land, 5, 95)); endDrive();
        evs.push({side:"ai", txt:`Der Gegner puntet (${net} Yards).`, end:"punt", from:G.ball, to:Math.min(100, land)});
        break;
      }
    }
    const b = bucket(G.down, G.togo), o = aiOffense(b, smart);
    const d = R() < .75 ? scheme : ri(0, 3);
    const r = resolve(o, d, G.th, G.tn, G.me, G.mn, G.ball);
    const ev = applyPlay(r, "ai"); ev.play = o; ev.defc = d;
    evs.push(ev);
    if (ev.end) break;
  }
  if (G.need === "def") { endDrive(); }
  return evs;
}
// Ganzes Spiel automatisch (Schnell-Simulation)
function autoPlay() {
  let guard = 0;
  while (!G.over && guard++ < 400) {
    if (G.need === "call") { const b = bucket(G.down, G.togo), p = predict(b); myCall(+wpick({0:.2 + R() * .1, 1:.18, 2:.24, 3:.16, 4:.18})); }
    else if (G.need === "fourth") { const d = fgDist(); fourth(d <= 50 ? "fg" : G.togo <= 1 && G.ball > 45 ? "go" : "punt"); }
    else if (G.need === "kick") { const d = fgDist(); kickResult(R() < clamp(1.05 - (d - 20) * .018 + (G.me.K - 80) * .01, .05, .97)); }
    else if (G.need === "def") aiDrive(ri(0, 3));
    else if (G.need === "next") nextDrive();
  }
}
function finish() {
  G.over = true; G.need = "over";
  const win = G.sc[0] > G.sc[1], tie = G.sc[0] === G.sc[1];
  let tal = win ? 7000 : tie ? 4000 : 2500;
  tal += G.tds * 600;
  if (G.po) tal = win ? [15000, 25000, 40000, 100000][G.po.round] : 8000;
  if (G.auto) tal = Math.round(tal * .6);
  else if (G.tv) tal = Math.round(tal * .8);
  if (DSIM) tal = Math.round(tal * DSIM);
  if (buff("double") && win) tal *= 2;
  S.taler += tal; G.tal = tal;
  S.st.games++; S.st.tds += G.tds;
  if (win) S.st.wins++; else if (tie) S.st.ties++; else S.st.losses++;
  const mv = Object.entries(G.yds).sort((a, b) => b[1] - a[1])[0];
  G.mvp = mv ? {n:mv[0], y:mv[1]} : null;
  const sea = S.sea; sea.tal = (sea.tal || 0) + tal; sea.yds = sea.yds || {};
  for (const n in G.yds) sea.yds[n] = (sea.yds[n] || 0) + G.yds[n];
  seasonResult(G);
  if (S.tut === 3) S.tut = 4;
  checkAch();
  return G;
}

/* ---------- Liga-TV: der Computer coacht dein Team ---------- */
const STYLES = {
  bal:{n:"Ausgewogen", ico:"⚖️", w:[.2, .18, .24, .16, .22], go:2, fg:50},
  off:{n:"Offensiv", ico:"🔥", w:[.12, .14, .26, .26, .22], go:4, fg:44},
  def:{n:"Sicher", ico:"🧱", w:[.3, .26, .26, .05, .13], go:1, fg:56}
};
const TV_AWAY_MIN = 10;   // im Hintergrund: ein Spiel alle 10 Minuten
const kickChance = (k, d) => clamp(1.05 - (d - 20) * .018 + (k - 70) * .01, .05, .97);
function coachCall(st) {
  const ST = STYLES[st] || STYLES.bal, p = predict(bucket(G.down, G.togo));
  const w = {}; ST.w.forEach((x, i) => { w[i] = x * (1.35 - p[i]); });   // schwer berechenbar bleiben
  if (G.togo >= 9 && G.down >= 3) { w[3] *= 1.6; w[2] *= 1.3; }
  if (G.togo <= 2) { w[0] *= 1.6; w[1] *= 1.2; }
  return +wpick(w);
}
function coachFourth(st) {
  const ST = STYLES[st] || STYLES.bal, d = fgDist();
  if (G.togo <= ST.go && G.ball >= 45) return "go";
  if (d <= ST.fg) return "fg";
  if (G.ball >= 60 && G.togo <= ST.go + 1) return "go";
  return "punt";
}
function coachDef() { const d = S.ai.d, mn = Math.min(...d); const c = [0, 1, 2, 3].filter(i => d[i] <= mn * 1.25 + .3); return R() < .7 ? pick(c) : ri(0, 3); }
// Ein Schritt des Spiels, gibt die Ereignisse zum Anzeigen zurück
function simStep(st) {
  if (!G || G.over) return [];
  if (G.need === "call") { const o = coachCall(st), ev = myCall(o); ev.play = o; return [ev]; }
  if (G.need === "fourth") {
    const c = coachFourth(st), from = G.ball, r = fourth(c);
    if (c === "fg") { const d = fgDist(), ok = R() < kickChance(G.me.K, d), k = kickResult(ok); return [{side:"me", txt:`4. Versuch: Field Goal aus ${d} Yards …`}, Object.assign(k, {side:"me", kick:true, ok, to:from})]; }
    if (c === "punt") return [{side:"me", txt:"4. Versuch: " + r.txt, end:"punt", to:Math.min(100, from + 38)}];
    return [{side:"me", txt:"4. Versuch: Wir spielen ihn aus! 💪"}];
  }
  if (G.need === "def") { const d = coachDef(); return [{side:"ai", sys:true, txt:`Abwehr: ${DEFS[d].ico} ${DEFS[d].n}`}].concat(aiDrive(d)); }
  if (G.need === "kick") { const d = fgDist(), ok = R() < kickChance(G.me.K, d); return [Object.assign(kickResult(ok), {side:"me", kick:true, ok})]; }
  if (G.need === "next") { nextDrive(); return [{side:G.over ? "" : G.poss, drive:true}]; }
  return [];
}
function tvAuto(st) { let g = 0; while (G && !G.over && g++ < 600) simStep(st); }
// Siegchance aus Spielstand, Ballbesitz, Reststrecke und Teamstärke
function winProb() {
  if (!G) return .5;
  if (G.over) return G.sc[0] > G.sc[1] ? 1 : G.sc[0] < G.sc[1] ? 0 : .5;
  const left = Math.max(0, G.maxDr - G.dr), pos = G.poss === "me" ? 1 : -1;
  const diff = G.sc[0] - G.sc[1] + pos * (1.5 + (G.poss === "me" ? G.ball : 100 - G.ball) / 40) + (teamPower(S.fav) - teamPower(G.opp)) * .3 * left / 10;
  return clamp(1 / (1 + Math.exp(-diff / (2.2 + left * 1.7))), .01, .99);
}
// Freie Packs automatisch öffnen und die Aufstellung verbessern
function tvAutoPacks() {
  const got = []; got.packs = 0;
  while (packAvail("std") > 0 && S.freeN > 0) { const r = openPack("std"); if (!r) break; got.push(...r); got.packs++; }
  if (got.length) bestLineup();
  return got;
}
// Während du weg warst: ein Spiel alle 10 Minuten (höchstens 20)
function tvCatchUp() {
  const t = S.tv; if (!S.fav || !t.away) return null;
  const el = now() - t.away; t.away = 0;
  if (el < 60e3) return null;
  const out = {games:[], tal:0, cards:[], mins:Math.round(el / 60e3), seasons:0};
  const st = t.style, rec = (g, rd) => { out.games.push({opp:g.opp, a:g.sc[0], b:g.sc[1], po:rd >= 0 ? ROUNDS[rd] : ""}); out.tal += g.tal; };
  const poRd = () => S.sea && S.sea.po ? S.sea.po.round : -1;
  if (G && !G.over && G.tv) { const rd = poRd(); tvAuto(st); rec(G, rd); }
  G = null;
  let n = Math.min(20, Math.floor(el / (TV_AWAY_MIN * 60e3)));
  while (n-- > 0) {
    if (!nextOpp()) { if (t.autoSea) { newSeason(); out.seasons++; } else break; }
    const rd = poRd(); gameStart(nextOpp()); G.tv = true; tvAuto(st); rec(G, rd); G = null;
  }
  if (t.autoPk) out.cards = tvAutoPacks();
  return out.games.length || out.cards.length ? out : null;
}

/* ---------- Saison ---------- */
// Die anderen Spiele der Woche (werden vorab ausgewürfelt, damit Liga-TV sie live im Ticker zeigen kann)
const scoreTimes = sc => Array.from({length:sc > 0 ? Math.max(1, Math.round(sc / 7)) : 0}, () => rnd(.03, .98)).sort((a, b) => a - b);
function weekGames() {
  const sea = S.sea;
  if (!sea || sea.po || sea.done) return [];
  if (!sea.wg || sea.wg.wk !== sea.wk) {
    const opp = sea.sched[sea.wk], others = shuffle(TEAMS.map(t => t.k).filter(k => k !== S.fav && k !== opp)), g = [];
    for (let i = 0; i + 1 < others.length; i += 2) { const r = simGame(others[i], others[i + 1]); g.push({a:others[i], b:others[i + 1], sa:r[0], sb:r[1], ta:scoreTimes(r[0]), tb:scoreTimes(r[1])}); }
    sea.wg = {wk:sea.wk, g};
  }
  return sea.wg.g;
}
// Zwischenstand eines anderen Spiels beim Anteil f (0 … 1) der Spielzeit
const liveScore = (sc, ts, f) => f >= 1 ? sc : !ts.length ? 0 : Math.round(sc * ts.filter(t => t <= f).length / ts.length);
function newSeason() {
  const n = S.sea ? S.sea.n + 1 : 1, me = TEAM[S.fav];
  const div = TEAMS.filter(t => t.div === me.div && t.k !== me.k).map(t => t.k);
  const conf = shuffle(TEAMS.filter(t => t.conf === me.conf && t.div !== me.div).map(t => t.k)).slice(0, 5);
  const other = shuffle(TEAMS.filter(t => t.conf !== me.conf).map(t => t.k)).slice(0, 3);
  let sched = shuffle(div.concat(div, conf, other));
  for (let i = 1; i < sched.length; i++) if (sched[i] === sched[i - 1]) { const j = (i + 3) % sched.length; [sched[i], sched[j]] = [sched[j], sched[i]]; }
  const rec = {}; TEAMS.forEach(t => { rec[t.k] = {w:0, l:0, t:0, pf:0, pa:0}; });
  S.sea = {n, wk:0, sched, res:[], rec, po:null, done:false};
  S.ai.n = Math.round(S.ai.n * .8);
  return S.sea;
}
function simGame(a, b) {
  const p = 1 / (1 + Math.exp(-(teamPower(a) - teamPower(b)) / 3.5));
  const aw = R() < p, w = ri(17, 38), l = Math.max(0, w - ri(1, 21));
  return aw ? [w, l] : [l, w];
}
function addRec(a, b, sa, sb) {
  const A = S.sea.rec[a], B = S.sea.rec[b];
  A.pf += sa; A.pa += sb; B.pf += sb; B.pa += sa;
  if (sa > sb) { A.w++; B.l++; } else if (sb > sa) { B.w++; A.l++; } else { A.t++; B.t++; }
}
function seasonResult(g) {
  const sea = S.sea;
  if (g.po) { playoffResult(g); return; }
  addRec(S.fav, g.opp, g.sc[0], g.sc[1]);
  sea.res.push({opp:g.opp, a:g.sc[0], b:g.sc[1]});
  weekGames().forEach(x => addRec(x.a, x.b, x.sa, x.sb));
  sea.wk++;
  if (sea.wk >= sea.sched.length) startPlayoffs();
}
const pct = r => (r.w + r.t * .5) / Math.max(1, r.w + r.l + r.t);
const recSort = (a, b) => { const A = S.sea.rec[a], B = S.sea.rec[b]; return pct(B) - pct(A) || (B.pf - B.pa) - (A.pf - A.pa); };
function divStand(div) { return TEAMS.filter(t => t.div === div).map(t => t.k).sort(recSort); }
function seeds(conf) {
  const divs = [...new Set(TEAMS.filter(t => t.conf === conf).map(t => t.div))];
  const winners = divs.map(d => divStand(d)[0]).sort(recSort);
  const rest = TEAMS.filter(t => t.conf === conf && !winners.includes(t.k)).map(t => t.k).sort(recSort).slice(0, 3);
  return winners.concat(rest);
}
const ROUNDS = ["Wildcard-Runde", "Divisional-Runde", "Conference-Finale", "Super Bowl"];
function startPlayoffs() {
  const conf = TEAM[S.fav].conf, sd = seeds(conf), seed = sd.indexOf(S.fav) + 1;
  S.sea.po = {seed, conf, alive:sd.slice(), round:0, opp:null, out:false, champ:false, log:[]};
  const po = S.sea.po;
  if (seed === 0) { po.out = true; S.sea.done = true; po.log.push("Playoffs verpasst."); seasonEnd(); return; }
  S.st.po++;
  if (seed === 1) {
    po.log.push("Platz 1: Freilos in der Wildcard-Runde!");
    const win = pairs(sd, 0).map(([x, y]) => { const s = simGame(x, y); return s[0] >= s[1] ? x : y; });
    po.alive = [sd[0]].concat(win).sort((x, y) => sd.indexOf(x) - sd.indexOf(y)); po.round = 1;
  }
  setupRound();
}
function pairs(alive, round) {
  const a = alive.slice();
  if (round === 0) { return [[a[1], a[6]], [a[2], a[5]], [a[3], a[4]]]; }
  const ps = [];
  while (a.length >= 2) ps.push([a.shift(), a.pop()]);
  return ps;
}
function setupRound() {
  const po = S.sea.po;
  if (po.round === 3) {
    const other = seeds(po.conf === "AFC" ? "NFC" : "AFC");
    let al = other.slice(), rd = 0;
    while (al.length > 1) { const ps = pairs(al, rd), win = ps.map(([x, y]) => { const s = simGame(x, y); return s[0] >= s[1] ? x : y; }); al = rd === 0 ? [al[0]].concat(win) : win; al.sort((x, y) => other.indexOf(x) - other.indexOf(y)); rd++; }
    po.opp = al[0]; return;
  }
  const ps = pairs(po.alive, po.round);
  po.matches = ps;
  const m = ps.find(p => p.includes(S.fav));
  po.opp = m ? (m[0] === S.fav ? m[1] : m[0]) : null;
}
function playoffResult(g) {
  const po = S.sea.po, win = g.sc[0] > g.sc[1];
  po.log.push(`${ROUNDS[po.round]}: ${S.fav} ${g.sc[0]}:${g.sc[1]} ${g.opp}`);
  if (!win) { po.out = true; S.sea.done = true; seasonEnd(); return; }
  if (po.round === 3) {
    po.champ = true; S.sea.done = true; S.st.sb++;
    S.trophies.push({n:S.sea.n, y:new Date().getFullYear(), opp:g.opp, sc:g.sc.slice()});
    S.packs[DSIM ? "gold" : "legend"]++; seasonEnd(); return;
  }
  const winners = po.matches.map(([x, y]) => { if (x === S.fav || y === S.fav) return S.fav; const s = simGame(x, y); return s[0] >= s[1] ? x : y; });
  const sd = seeds(po.conf);
  po.alive = (po.round === 0 ? [sd[0]].concat(winners) : winners).sort((x, y) => sd.indexOf(x) - sd.indexOf(y));
  po.round++;
  setupRound();
}
function seasonEnd() {
  S.st.seasons++;
  const r = S.sea.rec[S.fav];
  const bonus = Math.round(r.w * 1500 * (DSIM || 1));
  S.taler += bonus; S.sea.bonus = bonus;
  // Vereinsgeschichte
  const sea = S.sea, po = sea.po, mv = Object.entries(sea.yds || {}).sort((a, b) => b[1] - a[1])[0];
  const lg = TEAMS.filter(t => t.k !== S.fav).reduce((a, t) => a + teamOvr(teamUnits(t.k).u), 0) / (TEAMS.length - 1);
  S.hist = S.hist || [];
  S.hist.push({n:sea.n, w:r.w, l:r.l, t:r.t, pf:r.pf, pa:r.pa, seed:po ? po.seed : 0, champ:!!(po && po.champ), rd:po && po.seed ? po.round : -1,
    ovr:teamOvr(myUnits()), lg:Math.round(lg), mvp:mv ? {n:mv[0], y:mv[1]} : null, tal:(sea.tal || 0) + bonus, sim:DSIM ? 1 : 0});
  if (S.hist.length > 60) S.hist.shift();
  checkAch();
}
const nextOpp = () => S.sea && !S.sea.done ? (S.sea.po ? S.sea.po.opp : S.sea.sched[S.sea.wk]) : null;

// Ergebnis einer Saison in Worten
const ausIn = rd => rd === 2 ? "Aus im Conference-Finale" : "Aus in der " + ROUNDS[rd];
const histRes = h => h.champ ? "Super-Bowl-Sieger" : h.rd < 0 ? "Playoffs verpasst" : h.rd === 3 ? "Super-Bowl-Finalist" : ausIn(h.rd);

/* ---------- Dynastie-Simulation: mehrere Saisons am Stück ---------- */
let DSIM = 0;            // während der Simulation: Anteil der Taler (sonst 0 = aus)
const DSIM_F = .3;       // 30 % der Taler, damit Simulieren nicht besser ist als Spielen
function dynStart(o) {   // o = {more: weitere Saisons, style, inv: Taler in Packs stecken, pk: Packs öffnen}
  if (G) return null;
  DSIM = DSIM_F;
  let fresh = false;
  if (!S.sea || S.sea.done) { newSeason(); fresh = true; }
  const D = {o, left:o.more, games:0, tal0:S.taler, talIn:0, spent:0, packs:0, best:[], h0:(S.hist || []).length, n0:S.sea.n, ovr0:teamOvr(myUnits()),
    total:(S.sea.sched.length - S.sea.wk) + 3 + o.more * (S.sea.sched.length + 3)};
  DSIM = 0;
  return D;
}
function dynPacks(D) {
  // Taler investieren: die Hälfte in die besten bezahlbaren Packs
  if (D.o.inv) {
    let budget = Math.floor(S.taler * .5);
    const shop = Object.keys(PACKS).filter(t => PACKS[t].cost && PACKS[t].cost < 1e6).sort((a, b) => PACKS[b].cost - PACKS[a].cost);
    for (let n = 0; n < 40; n++) {
      const t = shop.find(t => PACKS[t].cost <= budget); if (!t) break;
      buyPack(t); budget -= PACKS[t].cost; D.spent += PACKS[t].cost;
    }
  }
  if (D.o.pk || D.o.inv) {
    let got = [];
    for (const t in PACKS) while (t !== "std" && S.packs[t] > 0 && got.length < 400) { const r = openPack(t); if (!r) break; got.push(...r); D.packs++; }
    while (S.freeN > 0) { const r = openPack("std"); if (!r) break; got.push(...r); D.packs++; }
    if (got.length) {
      bestLineup();
      got.forEach(c => D.best.push(c.k));
      D.best = [...new Set(D.best)].sort((a, b) => cardWorth(b) - cardWorth(a)).slice(0, 6);
    }
  }
}
// Ein Schritt: ein Spiel, oder der Wechsel in eine neue Saison
function dynStep(D) {
  DSIM = DSIM_F;
  try {
    if (S.sea.done) {
      if (D.left <= 0) return {fin:true};
      D.left--; dynPacks(D); newSeason();
      return {newSea:S.sea.n};
    }
    const opp = nextOpp(), rd = S.sea.po ? S.sea.po.round : -1, t0 = S.taler, wk = S.sea.wk;
    gameStart(opp); G.tv = true; tvAuto(D.o.style);
    const g = G; G = null; D.games++; D.talIn += S.taler - t0;
    const ev = {opp, a:g.sc[0], b:g.sc[1], rd, wk, po:rd >= 0 ? ROUNDS[rd] : "", mvp:g.mvp};
    if (S.sea.done) ev.seaEnd = S.hist[S.hist.length - 1];
    return ev;
  } finally { DSIM = 0; }
}
function dynSummary(D) {
  const hs = (S.hist || []).slice(D.h0);
  return {hs, seasons:hs.length, titles:hs.filter(h => h.champ).length, w:hs.reduce((a, h) => a + h.w, 0), l:hs.reduce((a, h) => a + h.l, 0), t:hs.reduce((a, h) => a + h.t, 0),
    po:hs.filter(h => h.rd >= 0).length, tal:D.talIn, spent:D.spent, packs:D.packs, best:D.best, ovr0:D.ovr0, ovr1:teamOvr(myUnits())};
}

/* ---------- NOVA: KI-Rivalin, die selbst sammelt ---------- */
function novaInit() {
  const me = TEAM[S.fav];
  const div = TEAMS.filter(t => t.div === me.div && t.k !== me.k).map(t => t.k).sort((a, b) => teamOvr(teamBase(b).u) - teamOvr(teamBase(a).u));
  S.nova = {t:div[0], c:{}, next:now() + 2 * H, packs:0, log:[{t:now(), txt:`NOVA übernimmt die ${TEAM[div[0]].n}. „Ich lerne aus jedem deiner Spielzüge."`}]};
}
function novaTick() {
  if (!S.nova) return;
  let n = 0;
  while (now() >= S.nova.next && n < 6) {
    n++; S.nova.next += 3 * H; S.nova.packs++;
    const before = teamOvr(teamUnits(S.nova.t).u);
    const cards = rollPack(S.sea && S.sea.n >= 3 ? "gold" : S.sea && S.sea.n >= 2 ? "pro" : "std", S.nova.t);
    cards.forEach(c => { const k = ckey(c.pi, c.ed); S.nova.c[k] = (S.nova.c[k] || 0) + 1; });
    const best = cards.sort((a, b) => (PLAYERS[b.pi].ovr + ED[b.ed].plus) - (PLAYERS[a.pi].ovr + ED[a.ed].plus))[0];
    const after = teamOvr(teamUnits(S.nova.t).u), bp = PLAYERS[best.pi];
    S.nova.log.unshift({t:S.nova.next - 3 * H, txt:`NOVA zieht ${bp.n} (${ED[best.ed].n}, ${bp.ovr + ED[best.ed].plus})${after > before ? ` – ${TEAM[S.nova.t].s}-Stärke jetzt ${after}!` : ""}`});
  }
  if (S.nova.log.length > 30) S.nova.log.length = 30;
  if (S.nova.next < now() - 24 * H) S.nova.next = now() + H;
}
const novaCount = () => Object.keys(S.nova ? S.nova.c : {}).length;

/* ---------- Album ---------- */
// Lieblingsteam: nur Sonder-Editionen zählen (die Basis-Karten gibt es zum Start geschenkt)
const hasSpecial = pi => Object.keys(S.cards).some(k => cpi(k) === pi && ced(k) !== "b");
const teamOwned = t => PLAYERS.reduce((a, p, i) => a + (p.t === t && (t === S.fav ? hasSpecial(i) : S.album[i]) ? 1 : 0), 0);
const albumCount = () => Object.keys(S.album).length;
function claimTeam(t) {
  if ((S.ach["set_" + t]) || teamOwned(t) < 11) return 0;
  S.ach["set_" + t] = 2;
  const v = t === S.fav ? 60000 : 15000; S.taler += v; return v;
}

/* ---------- Puffs, Geschenk, Erfolge ---------- */
const buff = k => (S.buffs[k] || 0) > now();
const giftReady = () => S.gift.day !== dayKey();
function claimGift() {
  if (!giftReady()) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.gift.streak = S.gift.day === dayKey(y) ? S.gift.streak + 1 : 1; S.gift.day = dayKey();
  const v = 3000 + Math.min(S.gift.streak, 7) * 1000; S.taler += v;
  return {v, streak:S.gift.streak};
}
const ACH = [
  {k:"w1", n:"Erster Sieg", d:"Gewinne ein Spiel", ok:() => S.st.wins >= 1, r:4000},
  {k:"w10", n:"Siegesserie", d:"10 Siege", ok:() => S.st.wins >= 10, r:20000},
  {k:"w50", n:"Dynastie", d:"50 Siege", ok:() => S.st.wins >= 50, r:100000},
  {k:"td25", n:"Endzone-Abo", d:"25 Touchdowns", ok:() => S.st.tds >= 25, r:16000},
  {k:"big10", n:"Big Plays", d:"10 Spielzüge über 20 Yards", ok:() => S.st.bigPlays >= 10, r:10000},
  {k:"p10", n:"Pack-Fieber", d:"10 Packs geöffnet", ok:() => S.st.packs >= 10, r:8000},
  {k:"p50", n:"Scout-Legende", d:"50 Packs geöffnet", ok:() => S.st.packs >= 50, r:40000},
  {k:"ic", n:"Einzelstück", d:"Ziehe eine 1/1-Karte", ok:() => Object.keys(S.cards).some(k => ced(k) === "i"), r:20000},
  {k:"al100", n:"Sammler", d:"100 verschiedene Spieler", ok:() => albumCount() >= 100, r:30000},
  {k:"fav", n:"Ganz dein Team", d:"Alle 11 Spieler deines Teams in Sonder-Edition", ok:() => S.fav && teamOwned(S.fav) >= 11, r:20000},
  {k:"po", n:"Playoff-Luft", d:"Erreiche die Playoffs", ok:() => S.st.po >= 1, r:20000},
  {k:"sb", n:"Lombardi!", d:"Gewinne den Super Bowl", ok:() => S.st.sb >= 1, r:100000},
  {k:"nova", n:"KI geschlagen", d:"Besiege NOVAs Team", ok:() => S.sea && S.nova && S.sea.res.some(r => r.opp === S.nova.t && r.a > r.b), r:12000},
  {k:"d24", n:"Frohe Weihnachten", d:"Alle 24 Türchen geöffnet", ok:() => Object.keys(S.doors).length >= 24, r:60000}
];
function checkAch() { ACH.forEach(a => { if (!S.ach[a.k] && a.ok()) { S.ach[a.k] = 1; fx("ach", {a}); } }); }
function claimAch(k) { const a = ACH.find(x => x.k === k); if (!a || S.ach[k] !== 1) return 0; S.ach[k] = 2; S.taler += a.r; return a.r; }

/* ---------- Adventskalender ---------- */
const DEC = () => { const d = new Date(); return d.getMonth() === 11 ? d.getDate() : d.getMonth() === 0 && d.getDate() <= 6 ? 31 : 0; };
const doorOpenable = n => DEC() >= n;
const doorAvail = () => { const o = []; for (let n = 1; n <= 24; n++) if (doorOpenable(n) && !S.doors[n]) o.push(n); return o; };
function starOfTeam(t, minTi = 4) { const c = PLAYERS.map((p, i) => i).filter(i => PLAYERS[i].t === t && PLAYERS[i].ti >= minTi); return c.length ? pick(c) : PLAYERS.map((p, i) => i).filter(i => PLAYERS[i].t === t).sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr)[0]; }
function openDoor(n) {
  if (!doorOpenable(n) || S.doors[n]) return null;
  const D = DOORS[n], out = {lines:[], cards:[], packs:[]};
  S.doors[n] = 1;
  if (D.cos) { S.cos[D.cos] = 1; out.lines.push(D.ico + " " + D.n + " freigeschaltet (im Menü abschaltbar)"); }
  if (D.game) { S.doorGames[n] = 1; out.game = D.game; checkAch(); return out; }
  const tal = v => { S.taler += v; out.lines.push(`🪙 ${fmtN(v)} Taler`); };
  const pk = (t, c = 1) => { S.packs[t] += c; out.lines.push(`${PACKS[t].ico} ${c}× ${PACKS[t].n} (unter Packs)`); out.packs.push(t); };
  switch (n) {
    case 1: tal(15000); pk("pro"); break;
    case 4: pk("gold"); break;
    case 5: { const ks = Object.values(S.lineup).filter(k => k && S.cards[k] && S.cards[k].lvl < 5); if (ks.length) { const k = pick(ks); S.cards[k].lvl++; out.lines.push(`🏋️ ${PLAYERS[cpi(k)].n} steigt auf Stufe ${S.cards[k].lvl}`); } else tal(10000); break; }
    case 6: pk("team"); break;
    case 10: S.buffs.double = now() + 24 * H; out.lines.push("💰 24 Std. doppelte Taler für Siege"); break;
    case 12: pk("xmas"); break;
    case 15: { const pi = starOfTeam(S.fav); out.cards.push(addCard(pi, "x")); break; }
    case 16: for (const b in S.ai.m) S.ai.m[b] = S.ai.m[b].map(x => x / 2); S.ai.d = S.ai.d.map(x => x / 2 + .5); out.lines.push("🕵️ NOVA hat die Hälfte deiner Gewohnheiten vergessen!"); break;
    case 18: tal(60000); break;
    case 22: pk("xmas", 3); break;
    case 24: { const pi = PLAYERS.map((p, i) => i).filter(i => PLAYERS[i].t === S.fav).sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr)[0]; out.cards.push(addCard(pi, "i")); tal(100000); break; }
  }
  checkAch();
  return out;
}
function doorGame(n, score) {
  if (S.doorGames[n] !== 1) return null;
  S.doorGames[n] = 2;
  const out = {lines:[], cards:[], packs:[]};
  const tal = v => { if (v > 0) { S.taler += v; out.lines.push(`🪙 ${fmtN(v)} Taler`); } };
  const g = DOORS[n].game;
  if (g === "fg") { out.lines.push(`🥅 ${score} von 5 Kicks verwandelt`); tal(score * (n === 17 ? 6000 : 4000)); if (score === 5) { S.packs[n === 17 ? "prime" : "gold"]++; out.lines.push(n === 17 ? "💎 Perfekt! Ein Prime-Pack obendrauf" : "🏆 Perfekt! Ein Gold-Pack obendrauf"); } }
  if (g === "quiz") { out.lines.push(`❓ ${score} von 3 richtig`); tal(score * 6000); if (score === 3) { S.packs.team++; out.lines.push("❤️ Alles richtig: ein Team-Pack"); } }
  if (g === "throw") { out.lines.push(`🎯 ${score} Pässe angekommen`); tal(score * 800); if (score >= 15) { S.packs.gold++; out.lines.push("🏆 Starker Arm: ein Gold-Pack"); } }
  if (g === "wheel") {
    const w = WHEEL[score]; out.lines.push("🎡 " + w.n);
    if (w.m) tal(w.m);
    if (w.pack) { S.packs[w.pack]++; out.packs.push(w.pack); }
    if (w.card) { const p = PLAYERS.map((x, i) => i).filter(i => PLAYERS[i].ti >= 4); out.cards.push(addCard(pick(p), w.card)); }
  }
  if (g === "scout") out.cards.push(addCard(score.pi, score.ed));
  if (g === "wish") {
    if (score === 0) { S.packs.prime++; S.packs.gold++; out.lines.push("💎 Ein Prime-Pack und 🏆 ein Gold-Pack"); out.packs.push("prime"); }
    if (score === 1) { out.cards.push(addCard(starOfTeam(S.fav, 3), "a")); }
    if (score === 2) tal(80000);
  }
  checkAch();
  return out;
}
const scoutCards = () => Array.from({length:5}, () => drawCard(PACKS.gold, S.fav, false));
const wheelSpin = () => Math.floor(R() * WHEEL.length);

/* ---------- Start ---------- */
function chooseTeam(t) {
  S.fav = t;
  const T = TEAM[t];
  PLAYERS.forEach((p, i) => { if (p.t === t) addCard(i, "b"); });
  // fehlende Positionen mit Spielern anderer Teams auffüllen
  SLOTS.forEach(s => {
    const have = Object.keys(S.cards).filter(k => PLAYERS[cpi(k)].sl === s.p).length, need = s.p === "WR" ? 2 : 1;
    for (let i = have; i < need; i++) { const c = PLAYERS.map((p, j) => j).filter(j => PLAYERS[j].sl === s.p && PLAYERS[j].ti === 2 && !S.cards[ckey(j, "b")]); addCard(pick(c), "b"); }
  });
  bestLineup(); novaInit(); newSeason();
  S.tut = 1;
  return T;
}
