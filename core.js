/* Kartenkönig – Spielkern: Zustand, Wirtschaft, Kunden, Ereignisse, Kalender. Kein DOM hier. */
"use strict";
const SAVE_KEY = "kartenkoenig-2026-v1";
const now = () => Date.now();
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wpick = o => { let s = 0; for (const k in o) s += o[k]; let x = R() * s; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; };
const dayKey = (d = new Date()) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
const NF0 = new Intl.NumberFormat("de-DE", {maximumFractionDigits:0});
const NF2 = new Intl.NumberFormat("de-DE", {minimumFractionDigits:2, maximumFractionDigits:2});
const NF1 = new Intl.NumberFormat("de-DE", {maximumFractionDigits:1});
function fmtE(x) {
  const a = Math.abs(x);
  if (a >= 1e6) return NF2.format(x / 1e6) + " Mio €";
  if (a >= 100) return NF0.format(x) + " €";
  return NF2.format(x) + " €";
}
const fmtN = x => NF0.format(x);
function fmtT(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec >= 3600) return Math.floor(sec / 3600) + " Std. " + Math.floor(sec % 3600 / 60) + " Min.";
  if (sec >= 60) return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0") + " Min.";
  return sec + " Sek.";
}

let S = null;           // Spielstand
const FX = [];          // Effekte für die Oberfläche (Geld-Popups, Sprechblasen, Töne)
const fx = (t, o = {}) => { o.t = t; FX.push(o); if (FX.length > 80) FX.shift(); };
const SM = [0, 1, 2, 5, 15, 50, 150, 400];   // Belohnungs-Faktor je Laden-Stufe
const sm = () => SM[S.stage];

/* ---------- Zustand ---------- */
function fresh() {
  const st = {
    v:1, born:now(), t:now(), money:100, xp:0, lvl:1, stage:1, sat:3.6, nid:1,
    lager:{}, shelves:[], prices:{}, orders:[], boxes:[{k:"rookie", n:1}, {k:"sleeve", n:1}],
    cards:[], bulk:{}, own:{}, sets:{}, vit:[], grading:[], vouchers:0,
    staff:{}, upg:{}, deco:{}, buffs:{}, doors:{}, doorGames:{},
    cust:[], trash:[], thief:null, ev:null, nextEv:0, offer:null, tour:{end:0, next:0},
    mk:null, miss:{}, dear:{}, quests:null, gift:{day:"", streak:0}, ach:{},
    st:{sold:0, rev:0, cust:0, served:0, packs:0, thieves:0, trash:0, wishes:0, vitSold:0, orders:0, angry:0, ones:0, tens:0, sets:0, tours:0, maxStage:1},
    tut:0, snd:true, vib:true, lastSave:0, spawnAcc:0, kimT:0, oleT:0, ritaT:0, elifT:0, piaT:0, log:[]
  };
  for (let i = 0; i < STAGES[1].shelves; i++) st.shelves.push({k:null, q:0});
  PRODUCTS.forEach(p => { st.prices[p.k] = p.m; });
  return st;
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  S = d && d.v === 1 ? Object.assign(fresh(), d) : fresh();
  const f = fresh();
  for (const k in f.st) if (S.st[k] == null) S.st[k] = f.st[k];
  PRODUCTS.forEach(p => { if (!(S.prices[p.k] > 0)) S.prices[p.k] = p.m; });
  while (S.shelves.length < STAGES[S.stage].shelves) S.shelves.push({k:null, q:0});
  S.cust = S.cust.filter(c => c.st !== "out");
  daily();
  return S;
}
function save() {
  S.lastSave = now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* Speicher voll */ }
}
function resetGame() { localStorage.removeItem(SAVE_KEY); S = fresh(); daily(); save(); }
function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function importSave(txt) {
  const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
  if (!d || d.v !== 1) throw new Error("Kein Kartenkönig-Spielstand");
  localStorage.setItem(SAVE_KEY, JSON.stringify(d)); load();
}
const logMsg = txt => { S.log.unshift({t:now(), txt}); if (S.log.length > 40) S.log.length = 40; };

/* ---------- Grundwerte ---------- */
const unlocked = k => PROD[k].lvl <= S.lvl;
const xpNeed = l => Math.round(45 * Math.pow(l, 1.85));
const buff = k => (S.buffs[k] || 0) > now();
const decoEff = k => DECO.reduce((s, d) => s + (S.deco[d.k] && d.eff[k] ? d.eff[k] : 0), 0);
const U = k => S.upg[k] || 0;
const shelfCapNow = () => shelfCap(U("cap"));
const lagerCapNow = () => lagerCap(U("store"));
const lagerUsed = () => Object.values(S.lager).reduce((a, b) => a + b, 0);
const hasCashier = () => !!S.staff.cash || buff("wichtel");
const evOn = k => S.ev && S.ev.k === k && S.ev.end > now();
function mk(k) {
  let m = PROD[k].m * (S.mk && S.mk.f[k] || 1);
  if (evOn("hype") && S.ev.p === k) m *= 1.6;
  return m;
}
const ekPrice = k => PROD[k].ek * (buff("sale") ? .75 : 1) * (S.mk && S.mk.e[k] || 1);
const cartonCost = k => ekPrice(k) * PROD[k].carton;
function stockOf(k) { return (S.lager[k] || 0) + S.shelves.reduce((a, s) => a + (s.k === k ? s.q : 0), 0); }
function pendingOf(k) {
  return S.orders.reduce((a, o) => a + (o.k === k ? o.n : 0), 0) + S.boxes.reduce((a, b) => a + (b.k === k ? b.n : 0), 0);
}
function wageMin() {
  let w = 0; STAFF.forEach(s => { if (S.staff[s.k]) w += s.wage; });
  return w * STAGES[S.stage].wage;
}
function rating() {
  return clamp(S.sat - Math.min(1.6, S.trash.length * .18), 1, 5);
}
function spawnPerMin() {
  const stg = STAGES[S.stage];
  let r = 8 * stg.spawn * (1 + U("sign") * .15) * (1 + decoEff("spawn")) * (.45 + rating() * .15);
  if (buff("rush")) r *= 2;
  if (buff("autograph")) r *= 1.3;
  if (evOn("influencer")) r *= 2;
  if (evOn("storm")) r *= .45;
  if (S.tour.end > now()) r *= 1.5;
  if (!S.shelves.some(s => s.k && s.q > 0) && !S.vit.length) r *= .25;
  return r;
}
const custCap = () => 5 + S.stage * 2;
const regs = () => [0, 1, 1, 1, 2, 2, 3, 3][S.stage];   // Kassen im Laden

/* ---------- Markt ---------- */
const NEWS_UP = ["Ein Star hat das Spiel seines Lebens gemacht", "Ein Video über Packs geht viral", "Sammler reißen sich darum", "Ausverkauft bei der Konkurrenz", "Football-Fieber in der Stadt"];
const NEWS_DN = ["Der Großhändler hat zu viel davon", "Neue Auflage gedruckt", "Die Konkurrenz verramscht sie", "Gerade nicht im Trend"];
function daily() {
  const d = dayKey();
  if (!S.mk || S.mk.day !== d) {
    const f = {}, e = {};
    PRODUCTS.forEach(p => { f[p.k] = +rnd(.9, 1.1).toFixed(3); e[p.k] = +rnd(.94, 1.04).toFixed(3); });
    const up = pick(PRODUCTS.filter(p => p.lvl <= S.lvl + 2)), dn = pick(PRODUCTS.filter(p => p.k !== up.k && p.lvl <= S.lvl + 2));
    f[up.k] = +rnd(1.18, 1.32).toFixed(3); f[dn.k] = +rnd(.78, .86).toFixed(3);
    S.mk = {day:d, f, e, up:up.k, dn:dn.k, nu:pick(NEWS_UP), nd:pick(NEWS_DN)};
  }
  if (!S.quests || S.quests.day !== d) newQuests(d);
}

/* ---------- Karten ---------- */
const GRADE_W = {6:10, 7:22, 8:35, 9:25, 10:8};
const GRADE_M = {0:1, 6:.8, 7:1, 8:1.3, 9:2, 10:4};
function cardVal(c) {
  const p = PLAYERS[c.pi];
  return TIER_BASE[p.ti] * RAR[c.r].m * (c.vm || 1) * GRADE_M[c.g || 0];
}
function pickPlayer(star, minTier = 1) {
  const w = {};
  for (let t = minTier; t <= 5; t++) w[t] = TIER_W[t] * Math.pow(t, star);
  const ti = +wpick(w);
  const pool = []; PLAYERS.forEach((p, i) => { if (p.ti === ti) pool.push(i); });
  return pick(pool);
}
function mkCard(pi, r, o = {}) {
  S.own[pi] = 1;
  if (!HIT(r) && !o.keep) {               // Basis/Foil/Weihnachts-Foil landen als Masse im Karton
    const t = PLAYERS[pi].t, v = TIER_BASE[PLAYERS[pi].ti] * RAR[r].m;
    const b = S.bulk[t] || (S.bulk[t] = [0, 0]);
    b[0]++; b[1] += v;
    return {pi, r, bulk:true};
  }
  const c = {id:S.nid++, pi, r, g:0, ts:now()};
  if (RAR[r].of) c.ser = ri(1, RAR[r].of);
  Object.assign(c, o); delete c.keep;
  S.cards.push(c);
  if (r === "o") S.st.ones++;
  return c;
}
function rollPack(pk) {
  const d = PACKDEF[pk], out = [];
  for (let i = 0; i < d.cnt; i++) {
    const r = wpick(i === d.cnt - 1 ? d.hit : d.w);
    out.push(mkCard(pickPlayer(d.star), r));
  }
  return out;
}
function openPack(k) {
  const p = PROD[k];
  if (!p || (p.kind !== "pack" && p.kind !== "box") || !(S.lager[k] > 0)) return null;
  S.lager[k]--;
  let cards = [];
  if (p.kind === "pack") cards = rollPack(p.pk);
  else {
    for (let i = 0; i < p.box.n; i++) cards = cards.concat(rollPack(p.box.pk));
    p.box.bonus.forEach(r => cards.push(mkCard(pickPlayer(PACKDEF[p.box.pk].star, 2), r)));
  }
  S.st.packs++;
  quest("open", 1);
  gainXp(1 + Math.round(p.m / 10));
  cards.sort((a, b) => RAR[a.r].o - RAR[b.r].o);
  if (S.tut === 4) S.tut = 5;
  checkAch();
  return cards;
}
function bulkCount() { return Object.values(S.bulk).reduce((a, b) => a + b[0], 0); }
function bulkValue() { return Object.values(S.bulk).reduce((a, b) => a + b[1], 0); }
function sellBulk() {
  const v = bulkValue() * .6, n = bulkCount();
  if (!n) return 0;
  S.bulk = {}; earn(v, "vit"); fx("msg", {txt:`${fmtN(n)} Massenkarten für ${fmtE(v)} verkauft`});
  return v;
}
const inVit = id => S.vit.some(v => v.id === id);
const inGrading = id => S.grading.some(g => g.id === id);
const cardById = id => S.cards.find(c => c.id === id);
function removeCard(id) {
  S.cards = S.cards.filter(c => c.id !== id);
  S.vit = S.vit.filter(v => v.id !== id);
}
function sellCard(id) {
  const c = cardById(id);
  if (!c || inGrading(id)) return 0;
  const v = cardVal(c) * .6;
  removeCard(id); earn(v, "vit");
  return v;
}
function sellCheap(maxV) {
  let n = 0, v = 0;
  S.cards.filter(c => !c.fav && !inVit(c.id) && !inGrading(c.id) && cardVal(c) < maxV).forEach(c => { v += cardVal(c) * .6; n++; removeCard(c.id); });
  if (n) earn(v, "vit");
  return [n, v];
}
const toggleFav = id => { const c = cardById(id); if (c) c.fav = !c.fav; };
function vitAdd(id, price) {
  const c = cardById(id);
  if (!c || inVit(id) || inGrading(id) || S.vit.length >= STAGES[S.stage].vit) return false;
  S.vit.push({id, pr:Math.max(.1, +(price || cardVal(c) * 1.2).toFixed(2))});
  return true;
}
const vitRemove = id => { S.vit = S.vit.filter(v => v.id !== id); };
function vitPrice(id, pr) { const v = S.vit.find(x => x.id === id); if (v) v.pr = Math.max(.1, +pr.toFixed(2)); }
const gradeFee = c => Math.max(3, cardVal(c) * .08);
function gradeCard(id) {
  const c = cardById(id);
  if (!c || c.g || inGrading(id)) return false;
  if (S.vouchers > 0) S.vouchers--;
  else { const f = gradeFee(c); if (S.money < f) return false; S.money -= f; }
  vitRemove(id);
  S.grading.push({id, end:now() + gradeSec(U("grade")) * 1000});
  return true;
}
const teamOwned = t => PLAYERS.reduce((a, p, i) => a + (p.t === t && S.own[i] ? 1 : 0), 0);
const setReward = t => Math.round(150 * sm());
function claimSet(t) {
  if (S.sets[t] || teamOwned(t) < 11) return 0;
  S.sets[t] = 1; S.st.sets++;
  const v = setReward(t); earn(v, "vit"); gainXp(30);
  fx("msg", {txt:`Team-Set ${TEAM[t].n} komplett! +${fmtE(v)}`}); checkAch();
  return v;
}

/* ---------- Geld & Level ---------- */
function earn(v, at) {
  if (!(v > 0)) return;
  S.money += v; S.st.rev += v;
  quest("earn", v);
  fx("money", {v, at});
}
function gainXp(x) {
  S.xp += x;
  while (S.xp >= xpNeed(S.lvl)) {
    S.xp -= xpNeed(S.lvl); S.lvl++;
    const bonus = Math.round(20 * S.lvl * sm());
    S.money += bonus;
    const neu = [];
    PRODUCTS.forEach(p => { if (p.lvl === S.lvl) neu.push(p.n); });
    STAFF.forEach(s => { if (s.lvl === S.lvl) neu.push(s.n + " (" + s.job + ")"); });
    UPG.forEach(u => { if (u.lvl === S.lvl) neu.push(u.n); });
    DECO.forEach(d => { if (d.lvl === S.lvl) neu.push(d.n); });
    STAGES.forEach((s, i) => { if (s && i > 1 && s.lvl === S.lvl) neu.push("Umzug: " + s.n); });
    fx("lvl", {lvl:S.lvl, bonus, neu});
    logMsg(`Level ${S.lvl} erreicht`);
  }
}

/* ---------- Ware: Bestellen, Auspacken, Regale ---------- */
function order(k, n = 1) {
  const c = cartonCost(k) * n;
  if (!unlocked(k) || S.money < c) return false;
  S.money -= c; S.st.orders += n; quest("order", n);
  const eta = buff("express") ? now() + 1500 : now() + delivSec(U("express")) * 1000;
  S.orders.push({k, n, eta});
  if (S.tut === 3) S.tut = 4;
  return true;
}
function unpack(i, silent) {
  const b = S.boxes[i];
  if (!b) return false;
  const units = PROD[b.k].carton;
  if (lagerUsed() + units > lagerCapNow()) { if (!silent) fx("msg", {txt:"Lager voll! Erst Regale füllen oder Lager ausbauen."}); return false; }
  S.lager[b.k] = (S.lager[b.k] || 0) + units;
  if (--b.n <= 0) S.boxes.splice(i, 1);
  if (S.tut === 0) S.tut = 1;
  return true;
}
function unpackAll() { let n = 0; while (S.boxes.length && unpack(0)) n++; return n; }
function setShelf(i, k) {
  const s = S.shelves[i];
  if (!s) return;
  if (s.k && s.q) S.lager[s.k] = (S.lager[s.k] || 0) + s.q;
  s.k = k; s.q = 0;
  if (k) fillShelf(i);
}
function fillShelf(i) {
  const s = S.shelves[i];
  if (!s || !s.k) return 0;
  const n = Math.min(shelfCapNow() - s.q, S.lager[s.k] || 0);
  if (n <= 0) return 0;
  s.q += n; S.lager[s.k] -= n;
  if (S.tut === 1) S.tut = 2;
  return n;
}
function fillAll() { let n = 0; S.shelves.forEach((s, i) => { n += fillShelf(i); }); return n; }
function setPrice(k, p) { S.prices[k] = clamp(+p.toFixed(2), .1, PROD[k].m * 5); }
function priceAll(f) { PRODUCTS.forEach(p => { if (unlocked(p.k)) setPrice(p.k, mk(p.k) * f); }); }

/* ---------- Kunden ---------- */
function custTypes() {
  const w = {kid:3, fan:5, gamer:2, gifter:2.4, coll:S.stage >= 2 ? 1.6 : .6, inv:.8, vip:.25};
  if (S.tour.end > now()) w.gamer *= 6;
  if (buff("autograph") || evOn("bus")) w.coll *= 4;
  if (S.deco.tv) w.fan *= 1.3;
  for (const k in w) if (CUST[k].st > S.stage && !(k === "coll")) delete w[k];
  return w;
}
function newCust(ty) {
  const T = CUST[ty];
  const budB = 1 + decoEff("bud") + U("comfort") * .04 + (buff("cookies") ? .1 : 0) + (evOn("storm") ? .5 : 0);
  const c = {id:S.nid++, ty, ico:pick(T.ico), st:"in", t:rnd(1, 1.6), bud:rnd(T.bud[0], T.bud[1]) * budB,
    tol:rnd(T.tol[0], T.tol[1]), qty:ri(T.qty[0], T.qty[1]), basket:[], sum:0, sh:0};
  if (T.vit && S.vit.length && R() < .55) c.go = "vit";
  else if ((ty === "fan" || ty === "coll" || ty === "kid") && R() < .1 && (S.cards.length || bulkCount()) && !S.cust.some(x => x.wish)) {
    c.go = "wish"; c.wish = pickWishTeam();
  } else {
    const want = T.want.filter(unlocked);
    const idx = S.shelves.map((s, i) => [s, i]).filter(([s]) => s.k && want.includes(s.k));
    c.sh = idx.length ? pick(idx)[1] : ri(0, S.shelves.length - 1);
  }
  return c;
}
function pickWishTeam() {
  const teams = new Set(); S.cards.forEach(c => teams.add(PLAYERS[c.pi].t)); for (const t in S.bulk) if (S.bulk[t][0] > 0) teams.add(t);
  const arr = [...teams];
  return arr.length && R() < .8 ? pick(arr) : pick(TEAMS).k;
}
function decide(c) {
  const T = CUST[c.ty];
  let want = T.want.filter(unlocked);
  if (!want.length) want = ["rookie"];
  let bud = c.bud, saw = false, dear = false;
  for (let i = 0; i < c.qty; i++) {
    const opts = [];
    for (const k of want) {
      const sh = S.shelves.filter(s => s.k === k && s.q > 0);
      if (!sh.length) { if (i === 0) S.miss[k] = (S.miss[k] || 0) + 1; continue; }
      saw = true;
      const p = S.prices[k];
      if (p > mk(k) * c.tol) { if (i === 0) { dear = true; S.dear[k] = (S.dear[k] || 0) + 1; } continue; }
      if (p > bud) continue;
      opts.push([k, sh]);
    }
    if (!opts.length) break;
    const [k, sh] = pick(opts), s = pick(sh);
    s.q--; bud -= S.prices[k];
    const it = c.basket.find(b => b.k === k);
    if (it) it.q++; else c.basket.push({k, q:1, p:S.prices[k]});
    c.sum += S.prices[k];
  }
  return c.basket.length ? null : dear ? "teuer" : !saw ? "leer" : "budget";
}
function vitBuy(c) {
  const opts = S.vit.filter(v => { const cd = cardById(v.id); return cd && v.pr <= cardVal(cd) * c.tol * 1.12 && v.pr <= c.bud * 3; });
  if (!opts.length) return false;
  const v = opts.sort((a, b) => b.pr - a.pr)[0], cd = cardById(v.id);
  removeCard(v.id);
  earn(v.pr, "vit"); gainXp(2 + Math.round(Math.sqrt(v.pr)));
  S.st.vitSold++; quest("vit", 1);
  fx("bub", {cid:c.id, txt:"🤩 " + RAR[cd.r].n + "!"});
  fx("snd", {k:"cash"});
  logMsg(`${PLAYERS[cd.pi].n} (${RAR[cd.r].n}) aus der Vitrine für ${fmtE(v.pr)} verkauft`);
  return true;
}
let SAT_A = .06;
const mood = v => { S.sat += (v - S.sat) * SAT_A; };
function patience() { return 26 * (1 + U("comfort") * .2) * (1 + decoEff("pat")) * (buff("cookies") ? 2 : 1); }
function leave(c, txt) { c.st = "out"; c.t = 1.3; if (txt) fx("bub", {cid:c.id, txt}); }
function custStep(c, dt) {
  c.t -= dt;
  if (c.st === "q" || c.st === "wish") {
    if (evOn("power") && c.st === "q") c.t += dt * .5;
    if (c.t <= 0) {
      if (c.st === "q") c.basket.forEach(b => { const s = S.shelves.find(x => x.k === b.k && x.q < shelfCapNow()) ; if (s) s.q += b.q; else S.lager[b.k] = (S.lager[b.k] || 0) + b.q; });
      mood(1); S.st.angry++;
      leave(c, c.st === "q" ? "😡 Zu lange gewartet!" : "😞 Schade…");
    }
    return;
  }
  if (c.t > 0) return;
  if (c.st === "in") { c.st = c.go === "wish" ? "wish" : "br"; c.t = c.go === "wish" ? 45 * (1 + U("comfort") * .2) : rnd(1.8, 3.4); c.pat = c.t; if (c.go === "wish") fx("bub", {cid:c.id, txt:"🔎 " + TEAM[c.wish].n + "?"}); return; }
  if (c.st === "br") {
    if (c.go === "vit") {
      if (vitBuy(c)) { mood(5); leave(c); }
      else { mood(3); leave(c, "🤔 Zu teuer"); }
      return;
    }
    const why = decide(c);
    if (!why) { c.st = "q"; c.t = c.pat = patience(); if (R() < .14 * (1 - decoEff("trash"))) dropTrash(); return; }
    if (why === "teuer") { mood(2); leave(c, "💸 Zu teuer!"); }
    else if (why === "leer") { mood(1.6); leave(c, "😤 Regal leer!"); }
    else { mood(3.2); leave(c, "🙁 Zu wenig Geld"); }
    return;
  }
  if (c.st === "out") c.gone = true;
}
function dropTrash() { if (S.trash.length < 12) S.trash.push({id:S.nid++, x:rnd(.08, .92), y:rnd(.15, .85), ico:pick(["🥤", "🍫", "📄", "🍌", "🧃"])}); }
function cleanTrash(id) {
  const n = S.trash.length; S.trash = S.trash.filter(t => t.id !== id);
  if (S.trash.length < n) { S.st.trash++; quest("trash", 1); return true; }
  return false;
}
const queue = () => S.cust.filter(c => c.st === "q");
function serve(c, manual) {
  earn(c.sum, "reg");
  const items = c.basket.reduce((a, b) => a + b.q, 0);
  S.st.sold += items; S.st.served++;
  quest("sell", items);
  if (manual) quest("tap", 1);
  gainXp(c.basket.reduce((a, b) => a + b.q * (1 + Math.sqrt(b.p) * .35), 0) + 1);
  mood(c.pat > 0 && c.t > c.pat * .5 ? 5 : 4.3);
  leave(c, pick(["😊", "🙂", "😄", "🥳", "👍"]));
  if (S.tut === 2) S.tut = 3;
}
function register() {
  if (evOn("power")) { fx("msg", {txt:"⚡ Kein Strom! Erst die Sicherung reparieren."}); return 0; }
  const q = queue().slice(0, 1 + U("scan"));
  q.forEach(c => serve(c, true));
  if (q.length) fx("snd", {k:"cash"});
  return q.length;
}
function fulfillWish(cid, cardId) {
  const c = S.cust.find(x => x.id === cid && x.st === "wish");
  if (!c) return 0;
  let v;
  if (cardId === "bulk") {
    const b = S.bulk[c.wish];
    if (!b || b[0] < 1) return 0;
    v = Math.max(4 * sm(), b[1] / b[0] * 2); b[1] -= b[1] / b[0]; b[0]--;
    if (!b[0]) delete S.bulk[c.wish];
  } else {
    const cd = cardById(cardId);
    if (!cd || PLAYERS[cd.pi].t !== c.wish || inGrading(cardId)) return 0;
    v = Math.max(4 * sm(), cardVal(cd) * 2); removeCard(cardId);
  }
  earn(v, c.id); gainXp(5 + Math.round(Math.sqrt(v)));
  S.st.wishes++; quest("wish", 1); mood(5);
  leave(c, "🤩 Danke!"); checkAch();
  return v;
}

/* ---------- Diebe, Müll, Ereignisse ---------- */
function spawnThief() {
  const sh = S.shelves.map((s, i) => [s, i]).filter(([s]) => s.k && s.q > 0);
  if (!sh.length) return;
  S.thief = {id:S.nid++, sh:pick(sh)[1], t:7};
  fx("snd", {k:"alarm"});
}
function catchThief(auto) {
  if (!S.thief) return false;
  S.thief = null; S.st.thieves++; quest("thief", 1);
  const v = 5 * sm(); earn(v, "reg");
  fx("msg", {txt:(auto ? "💂 Bruno hat" : "👮 Du hast") + ` einen Dieb geschnappt! +${fmtE(v)} Finderlohn`});
  checkAch();
  return true;
}
const EVENTS = {
  power:{ico:"⚡", n:"Stromausfall!", d:"Die Kasse geht nicht. Tippe auf den Sicherungskasten!", dur:60},
  influencer:{ico:"🤳", n:"Influencerin im Laden", d:"@PackQueen filmt deinen Laden: doppelt so viele Kunden!", dur:120},
  bus:{ico:"🚌", n:"Bus voller Sammler", d:"Sammler kommen – stell gute Karten in die Vitrine!", dur:90, st:2},
  storm:{ico:"🌨️", n:"Schneesturm", d:"Weniger Kunden, aber wer kommt, gibt mehr aus.", dur:120},
  hype:{ico:"📈", n:"Hype!", d:"", dur:180},
  inspect:{ico:"🕵️", n:"Inspektor kommt", d:"In 40 Sek. prüft er den Laden: kein Müll und keine leeren Regale!", dur:40, st:2},
  offer:{ico:"🤝", n:"Händler-Angebot", d:"", dur:75}
};
function startEvent(k) {
  const E = EVENTS[k], e = {k, end:now() + E.dur * 1000, start:now()};
  if (k === "hype") {
    const p = pick(PRODUCTS.filter(x => unlocked(x.k) && x.kind !== "acc"));
    e.p = p.k; e.d = `${p.n} sind plötzlich gefragt: Marktpreis +60 % für 3 Min. – jetzt Preis erhöhen!`;
  }
  if (k === "offer") {
    const cs = S.cards.filter(c => !inGrading(c.id) && cardVal(c) > .5);
    if (!cs.length) return;
    const c = pick(cs);
    S.offer = {id:c.id, v:cardVal(c) * rnd(1.4, 1.8), end:e.end};
    e.d = `Händler Hugo will ${PLAYERS[c.pi].n} (${RAR[c.r].n}) für ${fmtE(S.offer.v)} kaufen.`;
  }
  if (k === "bus") for (let i = 0; i < 5 && S.cust.length < custCap() + 4; i++) S.cust.push(newCust("coll"));
  S.ev = e;
  fx("event", {k});
  fx("snd", {k:k === "power" ? "alarm" : "bell"});
}
function evText() { if (!S.ev) return ""; return S.ev.d || EVENTS[S.ev.k].d; }
function fixPower() { if (evOn("power")) { S.ev.end = now(); fx("msg", {txt:"💡 Strom ist wieder da!"}); return true; } return false; }
function acceptOffer() {
  if (!S.offer || S.offer.end < now()) return 0;
  const c = cardById(S.offer.id); if (!c) { S.offer = null; return 0; }
  const v = S.offer.v; removeCard(c.id); earn(v, "vit"); S.offer = null;
  if (S.ev && S.ev.k === "offer") S.ev.end = now();
  return v;
}
function endEvent() {
  const e = S.ev; S.ev = null;
  if (e.k === "inspect") {
    const empty = S.shelves.filter(s => !s.k || s.q === 0).length;
    if (!S.trash.length && !empty) {
      const v = 60 * sm(); earn(v, "reg"); S.sat = Math.min(5, S.sat + .4);
      fx("msg", {txt:`🕵️ Inspektor begeistert! +${fmtE(v)} und bessere Bewertung`});
    } else {
      const f = Math.min(S.money, 20 * sm()); S.money -= f; S.sat = Math.max(1, S.sat - .3);
      fx("msg", {txt:`🕵️ Inspektor unzufrieden (${S.trash.length} Müll, ${empty} leere Regale): −${fmtE(f)}`});
    }
  }
  if (e.k === "offer") S.offer = null;
}
function rollEvent() {
  const opts = {power:1, influencer:1.2, storm:.7, hype:1.4, inspect:S.stage >= 2 ? 1 : 0, bus:S.stage >= 2 ? .9 : 0, offer:S.cards.length ? 1 : 0};
  startEvent(wpick(opts));
}

/* ---------- Turniere ---------- */
const tourFee = () => 2.5 * sm() * Math.max(1, U("table")) * 4;
const tourReady = () => U("table") > 0 && S.tour.end < now() && S.tour.next <= now();
function startTour() {
  if (!tourReady()) return false;
  S.tour = {end:now() + 150000, next:now() + 150000 + 15 * 60000};
  const v = tourFee(); earn(v, "reg"); gainXp(10 + U("table") * 3); S.st.tours++;
  fx("msg", {txt:`🎲 Turnierabend! ${U("table") * 4} Spieler zahlen ${fmtE(v)} Startgeld`});
  for (let i = 0; i < 3 && S.cust.length < custCap() + 3; i++) S.cust.push(newCust("gamer"));
  return true;
}

/* ---------- Personal, Ausbau, Deko, Umzug ---------- */
const staffSlots = () => STAGES[S.stage].staff;
const staffCount = () => STAFF.filter(s => S.staff[s.k]).length;
function hire(k) {
  const s = STAFF.find(x => x.k === k);
  const cost = s.hire * sm();
  if (S.staff[k] || s.lvl > S.lvl || staffCount() >= staffSlots() || S.money < cost) return false;
  S.money -= cost; S.staff[k] = 1; S.invested = (S.invested || 0) + cost;
  logMsg(`${s.n} eingestellt`); checkAch();
  return true;
}
function fire(k) { delete S.staff[k]; }
function upgMax(u) { return u.stageMax ? Math.min(u.max, STAGES[S.stage][u.stageMax]) : u.max; }
const upgCost = u => u.cost(U(u.k));
function buyUpg(k) {
  const u = UPG.find(x => x.k === k);
  if (U(k) >= upgMax(u) || u.lvl > S.lvl) return false;
  const c = upgCost(u);
  if (S.money < c) return false;
  S.money -= c; S.upg[k] = U(k) + 1; S.invested = (S.invested || 0) + c;
  gainXp(5 + U(k) * 2);
  return true;
}
function buyDeco(k) {
  const d = DECO.find(x => x.k === k);
  if (S.deco[k] || d.lvl > S.lvl || S.money < d.cost) return false;
  S.money -= d.cost; S.deco[k] = 1; S.invested = (S.invested || 0) + d.cost;
  return true;
}
function canMove() { const n = STAGES[S.stage + 1]; return n && S.lvl >= n.lvl && S.money >= n.cost; }
function moveStage() {
  if (!canMove()) return false;
  const n = STAGES[S.stage + 1];
  S.money -= n.cost; S.stage++; S.invested = (S.invested || 0) + n.cost;
  while (S.shelves.length < n.shelves) S.shelves.push({k:null, q:0});
  S.st.maxStage = Math.max(S.st.maxStage, S.stage);
  gainXp(50 * S.stage);
  fx("stage", {stage:S.stage}); logMsg(`Umzug: ${n.n}`); checkAch();
  return true;
}

/* ---------- Vermögen & Rangliste ---------- */
function netWorth() {
  let w = S.money;
  PRODUCTS.forEach(p => { w += stockOf(p.k) * p.ek; });
  S.cards.forEach(c => { w += cardVal(c) * .6; });
  w += bulkValue() * .6;
  w += (S.invested || 0) * .5;
  return w;
}
function ranking() {
  const days = (now() - S.born) / 864e5;
  const list = RIVALS.map(r => ({n:r.n, ico:r.ico, w:r.w * Math.pow(1 + r.g, days)}));
  list.push({n:"Dein Laden", ico:"⭐", w:netWorth(), me:true});
  list.sort((a, b) => b.w - a.w);
  return list;
}
const myRank = () => ranking().findIndex(x => x.me) + 1;

/* ---------- Tagesaufgaben, Geschenk, Erfolge ---------- */
const QT = {
  sell:{n:"Verkaufe {g} Artikel", g:() => 25 * S.stage + 10},
  earn:{n:"Nimm {g} ein", g:() => 120 * sm(), money:true},
  open:{n:"Öffne {g} Packs selbst", g:() => 3},
  tap:{n:"Kassiere {g} Kunden selbst", g:() => 12},
  trash:{n:"Räume {g}× Müll weg", g:() => 5},
  order:{n:"Bestelle {g} Kartons", g:() => 3},
  wish:{n:"Erfülle {g} Kartenwunsch", g:() => 1},
  vit:{n:"Verkaufe {g} Karte aus der Vitrine", g:() => 1, st:1},
  thief:{n:"Schnapp {g} Dieb", g:() => 1, st:2}
};
function newQuests(d) {
  const keys = Object.keys(QT).filter(k => !QT[k].st || S.stage >= QT[k].st);
  const list = [];
  while (list.length < 3) { const k = pick(keys); if (!list.some(q => q.k === k)) list.push({k, g:QT[k].g(), p:0}); }
  S.quests = {day:d, list, bonus:false};
}
function quest(k, n) {
  if (!S.quests) return;
  S.quests.list.forEach(q => { if (q.k === k && !q.done) { q.p += n; if (q.p >= q.g) { q.p = q.g; q.done = true; fx("msg", {txt:"✅ Aufgabe geschafft: " + questText(q)}); } } });
}
const questText = q => QT[q.k].n.replace("{g}", QT[q.k].money ? fmtE(q.g) : fmtN(q.g));
const questReward = () => Math.round(40 * sm());
function claimQuest(i) {
  const q = S.quests.list[i];
  if (!q || !q.done || q.claimed) return 0;
  q.claimed = true; const v = questReward(); earn(v, "reg"); gainXp(15 + S.lvl);
  if (S.quests.list.every(x => x.claimed) && !S.quests.bonus) {
    S.quests.bonus = true; const b = PRODUCTS.filter(p => p.kind === "pack" && unlocked(p.k)).pop();
    S.lager[b.k] = (S.lager[b.k] || 0) + 3;
    fx("msg", {txt:`🎉 Alle Aufgaben geschafft: 3× ${b.n} ins Lager!`});
  }
  return v;
}
const giftReady = () => S.gift.day !== dayKey();
function claimGift() {
  if (!giftReady()) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.gift.streak = S.gift.day === dayKey(y) ? S.gift.streak + 1 : 1;
  S.gift.day = dayKey();
  const v = Math.round((25 + Math.min(S.gift.streak, 7) * 15) * sm());
  earn(v, "reg");
  return {v, streak:S.gift.streak};
}
const ACH = [
  {k:"s1", n:"Erster Verkauf", d:"Verkaufe deinen ersten Artikel", ok:() => S.st.sold >= 1, r:20},
  {k:"s100", n:"Gut im Geschäft", d:"100 Artikel verkauft", ok:() => S.st.sold >= 100, r:150},
  {k:"s1k", n:"Verkaufsprofi", d:"1.000 Artikel verkauft", ok:() => S.st.sold >= 1000, r:1500},
  {k:"s10k", n:"Kartenmogul", d:"10.000 Artikel verkauft", ok:() => S.st.sold >= 10000, r:30000},
  {k:"p10", n:"Neugierig", d:"10 Packs selbst geöffnet", ok:() => S.st.packs >= 10, r:60},
  {k:"p100", n:"Pack-Süchtig", d:"100 Packs geöffnet", ok:() => S.st.packs >= 100, r:800},
  {k:"one", n:"Der heilige Gral", d:"Ziehe eine 1/1-Karte", ok:() => S.st.ones >= 1, r:1000},
  {k:"ten", n:"Perfekte 10", d:"Bekomme eine Grading-Note 10", ok:() => S.st.tens >= 1, r:500},
  {k:"th10", n:"Ladendetektiv", d:"10 Diebe geschnappt", ok:() => S.st.thieves >= 10, r:400},
  {k:"w10", n:"Wunscherfüller", d:"10 Kartenwünsche erfüllt", ok:() => S.st.wishes >= 10, r:600},
  {k:"set1", n:"Erstes Team-Set", d:"Ein Team komplett gesammelt", ok:() => S.st.sets >= 1, r:500},
  {k:"set8", n:"Divisions-Sammler", d:"8 Team-Sets komplett", ok:() => S.st.sets >= 8, r:20000},
  {k:"staff3", n:"Chef", d:"3 Angestellte gleichzeitig", ok:() => staffCount() >= 3, r:800},
  {k:"st3", n:"Richtiger Laden", d:"Zieh in den Kartenladen", ok:() => S.st.maxStage >= 3, r:2000},
  {k:"st5", n:"Paradies", d:"Zieh ins Sammler-Paradies", ok:() => S.st.maxStage >= 5, r:60000},
  {k:"st7", n:"Palast", d:"Zieh in den Kartenpalast", ok:() => S.st.maxStage >= 7, r:1000000},
  {k:"top3", n:"Aufs Treppchen", d:"Platz 3 der Rangliste", ok:() => myRank() <= 3, r:50000},
  {k:"king", n:"Kartenkönig", d:"Platz 1 der Rangliste", ok:() => myRank() === 1, r:500000},
  {k:"door24", n:"Fröhliche Weihnachten", d:"Alle 24 Türchen geöffnet", ok:() => Object.keys(S.doors).length >= 24, r:25000}
];
function checkAch() {
  ACH.forEach(a => { if (!S.ach[a.k] && a.ok()) { S.ach[a.k] = 1; fx("ach", {a}); } });
}
function claimAch(k) {
  const a = ACH.find(x => x.k === k);
  if (S.ach[k] !== 1) return 0;
  S.ach[k] = 2; earn(a.r, "reg"); return a.r;
}

/* ---------- Simulation ---------- */
function tick(dt) {
  const t = now();
  daily();
  // Lieferungen
  S.orders = S.orders.filter(o => {
    if (o.eta <= t) { const b = S.boxes.find(x => x.k === o.k); if (b) b.n += o.n; else S.boxes.push({k:o.k, n:o.n}); fx("snd", {k:"truck"}); return false; }
    return true;
  });
  // Grading
  S.grading = S.grading.filter(g => {
    if (g.end > t) return true;
    const c = cardById(g.id);
    if (c) { c.g = +wpick(GRADE_W); c.gNew = true; if (c.g === 10) S.st.tens++; fx("grade", {id:c.id, g:c.g}); checkAch(); }
    return false;
  });
  // Lohn
  const w = wageMin() * dt / 60;
  S.strike = w > 0 && S.money < w;
  if (!S.strike) S.money -= w;
  // Ereignis
  if (S.ev && S.ev.end <= t) endEvent();
  if (!S.ev && S.tut >= 3) {
    if (!S.nextEv) S.nextEv = t + rnd(70, 140) * 1000;
    if (t >= S.nextEv) { rollEvent(); S.nextEv = t + rnd(150, 300) * 1000; }
  }
  // Kunden
  S.spawnAcc += spawnPerMin() * dt / 60;
  const types = custTypes();
  while (S.spawnAcc >= 1) { S.spawnAcc--; if (S.cust.length < custCap()) S.cust.push(newCust(wpick(types))); }
  S.cust.forEach(c => custStep(c, dt));
  S.cust = S.cust.filter(c => !c.gone);
  // Dieb
  if (S.thief) {
    S.thief.t -= dt;
    if (S.staff.sec && !S.strike && S.thief.t < 5.5) catchThief(true);
    else if (S.thief.t <= 0) {
      const s = S.shelves[S.thief.sh], n = s && s.k ? Math.min(s.q, ri(2, 5)) : 0;
      if (n) s.q -= n;
      fx("msg", {txt:`🥷 Ein Dieb ist mit ${n} Artikeln entkommen!`}); mood(2.5); S.thief = null;
    }
  } else if (S.stage >= 1 && S.tut >= 3 && R() < dt / (S.stage >= 2 ? 160 : 320)) spawnThief();
  // Personal
  if (!S.strike) staffWork(dt);
  // Erinnerungen aufräumen
  for (const k in S.miss) S.miss[k] *= Math.pow(.5, dt / 90);
  for (const k in S.dear) S.dear[k] *= Math.pow(.5, dt / 90);
  if (S.deco.fire) S.sat += (3.8 - S.sat) * .002 * dt * (S.sat < 3.8 ? 1 : 0);
  S.t = t;
}
function staffWork(dt) {
  if (hasCashier() && !evOn("power")) {
    S.kimT += dt;
    const iv = 3 / (1 + U("scan") * .35);
    while (S.kimT >= iv) { S.kimT -= iv; const q = queue(); if (q.length) q.slice(0, regs()).forEach(c => serve(c, false)); else { S.kimT = 0; break; } }
  }
  if (S.staff.clean) { S.ritaT += dt; if (S.ritaT >= 4) { S.ritaT = 0; if (S.trash.length) { S.trash.shift(); S.st.trash++; } } }
  if (S.staff.fill) {
    S.oleT += dt;
    if (S.oleT >= 1.5) {
      S.oleT = 0;
      if (!(S.boxes.length && unpack(0, true))) { const i = S.shelves.findIndex(s => s.k && s.q < shelfCapNow() * .5 && S.lager[s.k] > 0); if (i >= 0) fillShelf(i); }
    }
  }
  if (S.staff.buy) {
    S.elifT += dt;
    if (S.elifT >= 5) {
      S.elifT = 0;
      const ks = [...new Set(S.shelves.filter(s => s.k).map(s => s.k))];
      for (const k of ks) {
        if (stockOf(k) < PROD[k].carton * .6 && !pendingOf(k) && S.money > cartonCost(k) * 1.5 && lagerUsed() + PROD[k].carton <= lagerCapNow()) { order(k, 1); break; }
      }
    }
  }
  if (S.staff.pro) {
    S.piaT += dt;
    if (S.piaT >= 6) {
      S.piaT = 0;
      if (S.vit.length < STAGES[S.stage].vit) {
        const c = S.cards.filter(c => !c.fav && !inVit(c.id) && !inGrading(c.id)).sort((a, b) => cardVal(b) - cardVal(a))[0];
        if (c) vitAdd(c.id, cardVal(c) * 1.3);
      }
    }
  }
}
// Offline: vereinfachte Rechnung in 5-Sekunden-Schritten
function offlineCap() { return (4 + U("night") * 2) * 3600; }
function offline() {
  const gone = (now() - S.t) / 1000;
  if (gone < 60) return null;
  const sec = Math.min(gone, offlineCap());
  const before = {money:S.money, sold:S.st.sold, served:S.st.served, thieves:S.st.thieves};
  const sum = {sec:gone, simSec:sec, stolen:0, unpaid:0, wages:0, trash:0, cust:0, angry:0};
  S.cust = []; S.thief = null; S.ev = null; S.offer = null;
  const pay = hasCashier() ? 1 : .25 + U("trust") * .2;
  const step = 5, t0 = S.t;
  SAT_A = .015;                       // wer nicht da ist, ärgert sich weniger laut
  for (let s = 0; s < sec; s += step) {
    const vt = t0 + s * 1000;
    S.orders = S.orders.filter(o => { if (o.eta <= vt) { const b = S.boxes.find(x => x.k === o.k); if (b) b.n += o.n; else S.boxes.push({k:o.k, n:o.n}); return false; } return true; });
    const w = wageMin() * step / 60;
    if (S.money >= w) { S.money -= w; sum.wages += w; staffWork(step); }
    S.spawnAcc += spawnPerMin() * step / 60;
    const types = custTypes();
    while (S.spawnAcc >= 1) {
      S.spawnAcc--;
      const c = newCust(wpick(types)); sum.cust++;
      if (c.go === "vit") { if (!vitBuy(c)) mood(3); else mood(5); continue; }
      if (c.go === "wish") continue;
      const why = decide(c);
      if (why) { mood(why === "leer" ? 1.6 : why === "teuer" ? 2 : 3.2); sum.angry += why !== "budget"; continue; }
      if (R() < .14 * (1 - decoEff("trash"))) { dropTrash(); sum.trash++; }
      if (R() < pay) serve(c, false); else sum.unpaid += c.sum;
    }
    if (S.stage >= 2 && R() < step / 1200) {
      if (S.staff.sec) { S.st.thieves++; }
      else { const sh = S.shelves.filter(x => x.k && x.q > 0); if (sh.length) { const x = pick(sh), n = Math.min(x.q, ri(2, 5)); x.q -= n; sum.stolen += n; } }
    }
    S.grading.forEach(g => { if (g.end <= vt) g.end = 0; });
  }
  SAT_A = .06; S.sat = Math.max(S.sat, 2.2);
  S.cust = []; FX.length = 0;
  sum.earned = S.money - before.money + sum.wages;
  sum.sold = S.st.sold - before.sold; sum.served = S.st.served - before.served; sum.caught = S.st.thieves - before.thieves;
  sum.capped = gone > sec;
  S.t = now();
  return sum;
}

/* ---------- Handlungsbedarf ---------- */
function todos() {
  const L = [], t = now();
  if (S.strike) L.push({p:0, ico:"💢", txt:"Kein Geld für Löhne – dein Personal streikt!", go:"staff"});
  if (evOn("power")) L.push({p:0, ico:"⚡", txt:"Stromausfall – Sicherung reparieren!", act:"power"});
  if (S.thief) L.push({p:0, ico:"🥷", txt:"Dieb im Laden – schnapp ihn!", act:"thief"});
  if (S.ev && S.ev.end > t && S.ev.k === "inspect") L.push({p:1, ico:"🕵️", txt:`Inspektor in ${fmtT((S.ev.end - t) / 1000)} – aufräumen!`});
  const q = queue().length;
  if (q && !hasCashier()) L.push({p:1, ico:"🧾", txt:`${q} ${q === 1 ? "Kunde wartet" : "Kunden warten"} an der Kasse`, act:"reg"});
  const wc = S.cust.find(c => c.st === "wish");
  if (wc) L.push({p:1, ico:"🔎", txt:`Kunde sucht eine Karte von ${TEAM[wc.wish].n}`, act:"wish", cid:wc.id});
  if (S.offer && S.offer.end > t) L.push({p:1, ico:"🤝", txt:`Händler bietet ${fmtE(S.offer.v)} für eine Karte`, act:"offer"});
  if (evOn("hype")) { const k = S.ev.p; if (S.prices[k] < mk(k) * .95 && stockOf(k)) L.push({p:1, ico:"📈", txt:`Hype: ${PROD[k].n} teurer machen!`, go:"price", k}); }
  if (S.boxes.length) L.push({p:2, ico:"📦", txt:`${S.boxes.reduce((a, b) => a + b.n, 0)} Karton(s) an der Tür auspacken`, act:"unpack"});
  S.shelves.forEach((s, i) => {
    if (!s.k) { if (i < S.shelves.length) L.push({p:3, ico:"🗄️", txt:`Regal ${i + 1} ist leer – Ware einräumen`, act:"shelf", i}); }
    else if (s.q === 0) L.push({p:2, ico:"🚫", txt:`Regal ${PROD[s.k].s} ist leer`, act:(S.lager[s.k] ? "fill" : "buy"), i, k:s.k});
    else if (s.q < shelfCapNow() * .25 && S.lager[s.k]) L.push({p:4, ico:"📉", txt:`${PROD[s.k].s} fast leer – nachfüllen`, act:"fill", i});
  });
  const lowK = [...new Set(S.shelves.filter(s => s.k).map(s => s.k))].filter(k => stockOf(k) < PROD[k].carton * .4 && !pendingOf(k));
  lowK.forEach(k => L.push({p:4, ico:"🛒", txt:`${PROD[k].n}: Nachschub bestellen`, go:"buy", k}));
  for (const k in S.miss) if (S.miss[k] >= 2.5 && unlocked(k) && !S.shelves.some(s => s.k === k && s.q > 0)) L.push({p:4, ico:"🙋", txt:`Kunden fragen nach ${PROD[k].n}`, go:"buy", k});
  for (const k in S.dear) if (S.dear[k] >= 3) L.push({p:4, ico:"💸", txt:`${PROD[k].n} sind den Kunden zu teuer`, go:"price", k});
  if (S.trash.length >= 2) L.push({p:4, ico:"🧹", txt:`${S.trash.length}× Müll liegt herum`, act:"trash"});
  const doneG = S.cards.filter(c => c.g && c.gNew);
  if (doneG.length) L.push({p:5, ico:"🔬", txt:"Bewertung fertig – schau nach!", go:"cards"});
  if (tourReady()) L.push({p:5, ico:"🎲", txt:"Turnierabend starten", act:"tour"});
  if (doorAvail().length) L.push({p:5, ico:"🎄", txt:`${doorAvail().length} Kalendertürchen warten auf dich`, go:"cal"});
  if (giftReady()) L.push({p:5, ico:"🎁", txt:"Tagesgeschenk abholen", go:"quests"});
  if (S.quests && S.quests.list.some(x => x.done && !x.claimed)) L.push({p:5, ico:"✅", txt:"Aufgabe erledigt – Belohnung abholen", go:"quests"});
  if (ACH.some(a => S.ach[a.k] === 1)) L.push({p:6, ico:"🏅", txt:"Erfolg freigeschaltet – Belohnung abholen", go:"ach"});
  const sets = TEAMS.filter(tm => !S.sets[tm.k] && teamOwned(tm.k) >= 11);
  if (sets.length) L.push({p:6, ico:"🏈", txt:`Team-Set ${sets[0].n} komplett – Belohnung abholen`, go:"sets"});
  if (canMove()) L.push({p:6, ico:"🏬", txt:`Umzug möglich: ${STAGES[S.stage + 1].n}`, go:"build"});
  if (S.vit.length < STAGES[S.stage].vit && S.cards.some(c => !inVit(c.id) && !inGrading(c.id))) L.push({p:7, ico:"🖼️", txt:"Vitrine hat freie Plätze", go:"cards"});
  if (bulkCount() >= 150) L.push({p:7, ico:"🗃️", txt:`${fmtN(bulkCount())} Massenkarten – verkaufen?`, go:"cards"});
  const staff = STAFF.find(s => !S.staff[s.k] && s.lvl <= S.lvl && staffCount() < staffSlots() && S.money >= s.hire * sm() * 1.5);
  if (staff) L.push({p:7, ico:staff.ico, txt:`${staff.n} (${staff.job}) kann eingestellt werden`, go:"staff"});
  L.sort((a, b) => a.p - b.p);
  return L;
}

/* ---------- Adventskalender ---------- */
const DEC = () => { const d = new Date(); return d.getMonth() === 11 ? d.getDate() : d.getMonth() === 0 && d.getDate() <= 6 ? 31 : 0; };
const doorOpenable = n => DEC() >= n;
const doorAvail = () => { const out = []; for (let n = 1; n <= 24; n++) if (doorOpenable(n) && !S.doors[n]) out.push(n); return out; };
function addLager(k, n) { S.lager[k] = (S.lager[k] || 0) + n; }
function addBox(k, cartons) { const b = S.boxes.find(x => x.k === k); if (b) b.n += cartons; else S.boxes.push({k, n:cartons}); }
const bestPack = () => PRODUCTS.filter(p => p.kind === "pack" && unlocked(p.k)).pop();
function starCard(r, minTier, o) { return mkCard(pickPlayer(1.2, minTier), r, o); }
function setBuff(k, min) { S.buffs[k] = Math.max(S.buffs[k] || 0, now()) + min * 60000; }
// Liefert {lines:[...], cards:[...], game?}
function openDoor(n) {
  if (!doorOpenable(n) || S.doors[n]) return null;
  const D = DOORS[n], out = {lines:[], cards:[]};
  if (D.game) { S.doorGames[n] = 1; out.game = D.game; S.doors[n] = 1; gainXp(10); checkAch(); return out; }
  const m = v => { const x = Math.round(v * sm()); earn(x, "reg"); out.lines.push("💶 " + fmtE(x)); };
  const deco = k => { S.deco[k] = 1; const d = DECO.find(x => x.k === k); out.lines.push(d.ico + " Deko: " + d.n + " (" + d.d + ")"); };
  switch (n) {
    case 1: m(100); addBox("rookie", 1); out.lines.push("📦 1 Karton Rookie-Packs an der Tür"); break;
    case 2: deco("lights"); break;
    case 3: setBuff("wichtel", 24 * 60); out.lines.push("🧝 24 Std. kassiert ein Wichtel gratis"); break;
    case 4: out.cards.push(starCard(pick(["g", "a", "r"]), 3)); break;
    case 5: setBuff("rush", 30); out.lines.push("🚌 30 Min. doppelt so viele Kunden"); break;
    case 6: m(150); addLager("pro", 5); out.lines.push("⭐ 5 Pro-Packs ins Lager"); out.cards.push(starCard("ad", 3)); break;
    case 8: { const p = bestPack(); addBox(p.k, 1); out.lines.push(`📦 1 Karton ${p.n} an der Tür`); break; }
    case 9: deco("tree"); break;
    case 11: out.cards.push(starCard("ad", 4)); break;
    case 12: deco("snowman"); break;
    case 13: setBuff("autograph", 20); out.lines.push("✍️ 20 Min. Sammler-Ansturm"); out.cards.push(starCard("a", 4)); break;
    case 15: setBuff("sale", 24 * 60); out.lines.push("🏷️ 24 Std. −25 % beim Großhändler"); break;
    case 16: S.vouchers += 3; out.lines.push("🔬 3 Grading-Gutscheine"); break;
    case 17: deco("fire"); break;
    case 18: setBuff("express", 24 * 60); out.lines.push("🦌 24 Std. Lieferung sofort"); break;
    case 19: out.cards.push(starCard("ad", 4, {ser:ri(1, 24), of:24, vm:3})); break;
    case 20: setBuff("cookies", 24 * 60); out.lines.push("🍪 24 Std. doppelte Geduld, +10 % Budget"); break;
    case 22: {
      const x = R();
      if (x < .1) { addLager("sbbox", 1); m(2000); out.lines.unshift("🎉 HAUPTGEWINN! Eine Super-Bowl-Box ins Lager"); }
      else if (x < .45) { addLager("elite", 3); out.lines.push("💎 Gewinn: 3 Elite-Packs ins Lager"); }
      else { m(200); out.lines.unshift("🎟️ Trostpreis"); }
      break;
    }
    case 24: deco("star"); addLager("sbbox", 1); out.lines.push("🏆 Eine Super-Bowl-Box ins Lager"); out.cards.push(starCard("o", 5)); m(1000); break;
  }
  S.doors[n] = 1; gainXp(10); checkAch();
  return out;
}
// Ergebnis eines Kalender-Minispiels
function doorGame(n, score) {
  if (S.doorGames[n] !== 1) return null;
  S.doorGames[n] = 2;
  const out = {lines:[], cards:[]};
  const m = v => { const x = Math.round(v * sm()); if (x > 0) { earn(x, "reg"); out.lines.push("💶 " + fmtE(x)); } };
  if (n === 7) { m(score * 12); out.lines.unshift(`🎁 ${score} Geschenke gefangen`); if (score >= 25) { addLager(bestPack().k, 3); out.lines.push(`⭐ 3× ${bestPack().n}`); } }
  if (n === 10) { m(score * 80); out.lines.unshift(`❓ ${score} von 3 richtig`); if (score === 3) out.cards.push(starCard("g", 3)); }
  if (n === 14) {
    const seg = WHEEL[score];
    out.lines.push("🎡 " + seg.n);
    if (seg.m) m(seg.m);
    if (seg.box) { const p = bestPack(); addBox(p.k, 1); out.lines.push(`📦 Karton ${p.n}`); }
    if (seg.card) out.cards.push(starCard(seg.card, 3));
    if (seg.rush) { setBuff("rush", 60); out.lines.push("🚌 1 Std. doppelt so viele Kunden"); }
    if (seg.v) { S.vouchers += seg.v; out.lines.push(`🔬 ${seg.v} Grading-Gutscheine`); }
  }
  if (n === 21) { m(score * 18); out.lines.unshift(`⛄ ${score} Treffer`); }
  if (n === 23) {
    if (score === 0) { S.deco.crib = 1; out.lines.push("🏠 Deko: Lebkuchen-Haus (+10 % Kunden)"); }
    if (score === 1) { addLager("hobby", 2); out.lines.push("📦 2 Hobby-Boxen ins Lager"); }
    if (score === 2) m(1500);
  }
  checkAch();
  return out;
}
const WHEEL = [
  {n:"100 €", m:100, c:"#c8202b"}, {n:"Gold-Karte", card:"g", c:"#f2c14e"}, {n:"250 €", m:250, c:"#1d7a3a"},
  {n:"Gratis-Karton", box:true, c:"#24427f"}, {n:"500 €", m:500, c:"#c8202b"}, {n:"Kunden-Rush", rush:true, c:"#7a4a1f"},
  {n:"Autogramm", card:"a", c:"#5b2aa0"}, {n:"2 Gutscheine", v:2, c:"#1d7a3a"}
];
const wheelSpin = () => Math.floor(R() * WHEEL.length);
