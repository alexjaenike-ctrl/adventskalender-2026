/* Karten-Duell: Football-Kartenspiel mit der eigenen Sammlung.
   3 Zonen (Laufspiel, Kurzpass, Tiefpass), 6 Züge, Energie = Zugnummer, jede Position hat eine Fähigkeit,
   jede Zone eine Spielbedingung. Rangliste gegen KI-Teams, Deckbau aus dem Album, Belohnungen. */
{
const Q = window.G26, X = window.X26, px = X.px, save = X.save, TODAY = X.TODAY, S = Q.S, haptic = Q.haptic;
if (!px.du || typeof px.du !== "object") px.du = {r:1, st:0, w:0, l:0, d:0, best:1, day:"", ser:0};
if (!Array.isArray(px.dk)) px.dk = [];

/* ================= Regeln ================= */
const TURNS = 6, HAND_MAX = 7, DECK_N = 12;
const ZN = [{k:"run", n:"Laufspiel", ico:"🏃"}, {k:"short", n:"Kurzpass", ico:"🎯"}, {k:"deep", n:"Tiefpass", ico:"🚀"}];
const FIT = {QB:["short", "deep"], RB:["run"], WR:["short", "deep"], TE:["run", "short"], OT:["run"], OL:["run"],
  DT:["run"], EDGE:["short"], LB:["run", "short"], CB:["short", "deep"], S:["deep"], K:[]};
const AB = {
  QB:{ico:"🧠", n:"Spielmacher", d:"+1 für jeden eigenen WR und TE auf dem Feld"},
  RB:{ico:"💥", n:"Durchbruch", d:"+3, wenn ein eigener OL oder OT in derselben Zone steht"},
  WR:{ico:"💨", n:"Freilaufen", d:"+2, wenn in der Zone kein gegnerischer CB steht"},
  TE:{ico:"🤝", n:"Allrounder", d:"+1 für jede andere eigene Karte in der Zone (höchstens +3)"},
  OT:{ico:"🧱", n:"Block", d:"+1 für alle anderen eigenen Karten in der Zone"},
  OL:{ico:"🧱", n:"Block", d:"+1 für alle anderen eigenen Karten in der Zone"},
  DT:{ico:"🦬", n:"Druck", d:"−1 für alle gegnerischen Karten in der Zone"},
  EDGE:{ico:"⚡", n:"Sack", d:"−3 für gegnerische QBs in der Zone, −1 für alle anderen"},
  LB:{ico:"🛑", n:"Tackling", d:"−2 für gegnerische RB und TE in der Zone"},
  CB:{ico:"🔒", n:"Deckung", d:"−2 für gegnerische WR in der Zone"},
  S:{ico:"🛡️", n:"Absicherung", d:"−3 für die stärkste gegnerische Karte in der Zone"},
  K:{ico:"🥅", n:"Field Goal", d:"gewinnt Gleichstand in seiner Zone und bringt am Ende +3 Punkte"}
};
const DEF = ["DT", "EDGE", "LB", "CB", "S"];
const MODS = [
  {k:"none", ico:"🏈", n:"Normales Feld", d:"Keine Besonderheit"},
  {k:"snow", ico:"❄️", n:"Schneesturm", d:"Alle Karten hier −1"},
  {k:"home", ico:"🏟️", n:"Heimkurve", d:"Karten deines Lieblingsteams +2 (beim Gegner: seines Teams)"},
  {k:"red", ico:"🔴", n:"Red Zone", d:"Wer hier gewinnt, bekommt 14 statt 7 Punkte"},
  {k:"wind", ico:"🌬️", n:"Gegenwind", d:"Karten mit Kosten 5 oder 6 hier −2"},
  {k:"elf", ico:"🎅", n:"Wichtel-Werkstatt", d:"Karten mit Kosten 1 oder 2 hier +2"},
  {k:"lights", ico:"💡", n:"Flutlicht", d:"Hits (Autogramm, Relic, nummeriert) hier +2"},
  {k:"ice", ico:"🧊", n:"Eisplatz", d:"Nur 3 Karten pro Seite"},
  {k:"wall", ico:"🧱", n:"Goal Line Stand", d:"Abwehr-Karten (DT, EDGE, LB, CB, S) hier +2"},
  {k:"air", ico:"✈️", n:"Luftangriff", d:"QB, WR und TE hier +2"},
  {k:"mud", ico:"🟫", n:"Schlammschlacht", d:"Nur Karten mit Kosten 1 bis 3"}
];
const MOD = {}; MODS.forEach(m => { MOD[m.k] = m; });
const RANKS = ["Rookie", "Starter", "Pro", "All-Pro", "Pro Bowl", "MVP"];
const rankName = r => r >= 30 ? "Hall of Fame" : RANKS[Math.min(5, Math.floor((r - 1) / 5))];
const RMAX = 30;

/* ---------- Karten-Werte ---------- */
const isHitC = c => { const v = VAR[c.v]; return !!(v && (v.of || v.relic || v.auto)); };
function stats(c) {
  // Kosten nach Spielerstufe (1–5); seltene Varianten, Evolutionen und 1/1-Stufen machen die Karte stärker, aber höchstens 1 Energie teurer
  const o = ovr(c), k = c.p === "K", ti = Math.max(1, Math.min(5, c.ti || 1)), bump = c.st ? 0 : Math.max(0, o - TIER_OVR[ti] - 2);
  const dd = Math.max(0, o - 48);
  let pw = Math.max(1, Math.round(.0035 * dd * dd + .15 * dd)), cost = Math.max(1, Math.min(6, ti + (bump >= 12 ? 1 : 0)));
  if (k) { pw = Math.max(1, pw - 3); cost = Math.max(1, cost - 2); }
  const v = VAR[c.v] || {};
  return {ov:o, pw, cost, auto:!!v.auto, one:v.of === 1, hit:isHitC(c)};
}
let uid = 1;
const fitB = d => Math.ceil(d.cost / 2);   // Positions-Bonus: +1 (Kosten 1–2), +2 (3–4), +3 (5–6)
const mk = (c, side) => Object.assign({u:uid++, c, side, p:c.p, t:c.t, nm:c.nm}, stats(c));
const shortN = nm => { const w = String(nm).split(" "); const l = w[w.length - 1]; return /^(Jr\.?|Sr\.?|II|III|IV)$/.test(l) && w.length > 2 ? w[w.length - 2] : l; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Deckbau: Kosten-Kurve, sonst die stärksten ---------- */
const POS_MAX = {K:1, QB:2};
function bestDeck(pool) {
  const val = x => x.s.pw + Math.ceil(x.s.cost / 2) + (x.s.one ? 2 : x.s.auto ? 1 : 0);
  const L = pool.map(c => ({c, s:stats(c)})).sort((a, b) => val(b) - val(a));
  const out = [], used = new Set(), pc = {};
  const ok = x => out.length < DECK_N && !used.has(pkey(x.c)) && (pc[x.c.p] || 0) < (POS_MAX[x.c.p] || 2);
  const take = x => { out.push(x.c); used.add(pkey(x.c)); pc[x.c.p] = (pc[x.c.p] || 0) + 1; };
  // Kosten-Kurve: je 2 Karten mit Kosten 1 bis 6 (man kann pro Partie nur 21 Energie ausgeben), dann die stärksten
  const q = {1:2, 2:2, 3:2, 4:2, 5:2, 6:2};
  L.forEach(x => { if (ok(x) && q[x.s.cost] > 0) { q[x.s.cost]--; take(x); } });
  L.forEach(x => { if (ok(x)) take(x); });
  L.forEach(x => { if (out.length < DECK_N && !used.has(pkey(x.c))) take(x); });
  return out;
}
const myPool = () => { const b = binder(), have = new Set(Object.keys(b)); return [...Object.values(b), ...STARTERS.filter(s => !have.has(pkey(s)))]; };
const resolveK = (k, b) => b[k] || STARTERS.find(s => pkey(s) === k) || null;
function myDeck() {
  const b = binder(); let d = px.dk.map(k => resolveK(k, b)).filter(Boolean);
  d = d.filter((c, i) => d.findIndex(x => pkey(x) === pkey(c)) === i).slice(0, DECK_N);
  if (d.length < DECK_N) { const have = new Set(d.map(pkey)); d = d.concat(bestDeck(myPool().filter(c => !have.has(pkey(c)))).slice(0, DECK_N - d.length)); }
  return d;
}
function setDeck(list) { px.dk = list.map(pkey); save(); }
const deckAvg = d => Math.round(d.reduce((s, c) => s + ovr(c), 0) / (d.length || 1));

/* ---------- Gegner: NFL-Team, Stärke wächst mit dem Rang ---------- */
const VORD = VARIANTS.filter(v => !v.of || v.of > 1).slice().sort((a, b) => (VAR_OVR[a.k] || 0) - (VAR_OVR[b.k] || 0));
// Deck-Stärke: die stärkste Auswahl, die man mit 21 Energie und höchstens 9 gezogenen Karten ausspielen kann
function deckStr(d) {
  const it = d.map(c => { const x = stats(c); return [x.cost, x.pw + Math.ceil(x.cost / 2) + (x.one ? 2 : x.auto ? 1 : 0)]; });
  let dp = Array.from({length:10}, () => new Array(22).fill(-1)); dp[0][0] = 0;
  it.forEach(([c, v]) => { for (let k = 9; k >= 1; k--) for (let e = 21; e >= c; e--) if (dp[k - 1][e - c] >= 0) dp[k][e] = Math.max(dp[k][e], dp[k - 1][e - c] + v); });
  return Math.max(...dp.flat());
}
// Gegner: Rang-Leiter, aber nie mehr als (0,85 + 1,2 % je Rang) × deine Deck-Stärke – so bleibt jeder Rang schaffbar
function oppDeck(r) {
  const lim = deckStr(myDeck()) * (.85 + r * .012);
  let o = null;
  for (let e = r; e >= 1; e--) { o = oppDeckAbs(e); if (deckStr(o.deck) <= lim) break; }
  return o;
}
function oppDeckAbs(r) {
  const tms = TEAMS.filter(t => t.k !== myTeam), tm = tms[Math.floor(rnd() * tms.length)];
  const maxTi = r <= 3 ? 2 : r <= 6 ? 3 : r <= 12 ? 4 : 5;
  const seen = new Set(), pool = [];
  const add = (t, pl) => {
    const key = t.k + "|" + pl.n; if (seen.has(key) || pl.t > maxTi) return; seen.add(key);
    const c = {t:t.k, nm:pl.n, p:pl.p, ti:pl.t, v:"basis", s:0, j:1, fan:false, val:0};
    const need = Math.max(0, (r - 8) * .75 + (rnd() - .5) * 6);   // gewünschter Variantenbonus in OVR
    if (need > 12 && r >= 18 && rnd() < .4) { c.v = rnd() < .5 ? "sf" : "one"; c.s = 1; const extra = need - (VAR_OVR[c.v] + ONE_BONUS); if (extra > 0) c.pr = Math.min(10, Math.round(extra / ONE_STEP)); }
    else { let best = VORD[0]; VORD.forEach(v => { if ((VAR_OVR[v.k] || 0) <= need) best = v; }); c.v = best.k; if (need > 8 && r >= 10) c.ev = Math.min(12, Math.round(need - VAR_OVR[c.v])); }
    pool.push(c);
  };
  tm.pl.forEach(pl => add(tm, pl));
  const all = []; TEAMS.forEach(t => t.pl.forEach(pl => all.push([t, pl])));
  for (let i = 0; i < 600 && pool.length < 26; i++) { const [t, pl] = all[Math.floor(rnd() * all.length)]; add(t, pl); }
  if (r <= 3) STARTERS.forEach(s => pool.push(s));
  let d = bestDeck(pool);
  if (r <= 3) { const weak = shuffle(STARTERS.slice()).slice(0, [0, 12, 8, 4][r]); d = d.slice(0, DECK_N - weak.length).concat(weak); }
  return {tm, deck:d};
}

/* ================= Spielzustand ================= */
let G = null;
function newGame() {
  const r = px.du.r, op = oppDeck(r), mine = myDeck();
  const mods = shuffle(MODS.slice(1)).slice(0, 3).map(m => rnd() < .2 ? MOD.none : m);
  G = {r, turn:0, lvl:Math.min(1, (r - 1) / 20), mods, opp:op.tm, sel:-1, over:false, log:[],
    me:{deck:shuffle(mine.map(c => mk(c, "me"))), hand:[], board:[[], [], []], pend:[]},
    ai:{deck:shuffle(op.deck.map(c => mk(c, "ai"))), hand:[], board:[[], [], []], pend:[]}};
  for (let i = 0; i < 3; i++) { draw(G.me); draw(G.ai); }
  startTurn();
}
function draw(s) { if (s.deck.length && s.hand.length < HAND_MAX) s.hand.push(s.deck.shift()); }
function startTurn() { G.turn++; draw(G.me); draw(G.ai); G.sel = -1; G.fresh = null; }
const cap = z => G.mods[z].k === "ice" ? 3 : 4;
const fav = side => side === "me" ? myTeam : G.opp.k;
const spent = () => G.me.pend.reduce((s, x) => s + x.d.cost, 0);
const energy = () => G.turn - spent();
const canPlay = (d, z, side) => {
  const s = side === "ai" ? G.ai : G.me, n = s.board[z].length + s.pend.filter(x => x.z === z).length;
  if (n >= cap(z)) return false;
  if (G.mods[z].k === "mud" && d.cost > 3) return false;
  return true;
};

/* ---------- Stärke je Karte und Zone (alle Fähigkeiten laufen dauerhaft) ---------- */
function calc(boardMe, boardAi) {
  const B = {me:boardMe, ai:boardAi}, R = {me:[[], [], []], ai:[[], [], []], tot:{me:[0, 0, 0], ai:[0, 0, 0]}};
  const all = side => B[side].flat();
  ["me", "ai"].forEach(side => {
    const own = B[side], foe = B[side === "me" ? "ai" : "me"], wrte = all(side).filter(x => x.p === "WR" || x.p === "TE").length;
    for (let z = 0; z < 3; z++) {
      const m = G.mods[z].k, here = own[z], there = foe[z];
      const pre = here.map(x => {
        let v = x.pw + ((FIT[x.p] || []).includes(ZN[z].k) ? fitB(x) : 0) + (x.one ? 2 : x.auto ? 1 : 0);
        if (m === "snow") v -= 1;
        if (m === "home" && x.t === fav(side)) v += 2;
        if (m === "wind" && x.cost >= 5) v -= 2;
        if (m === "elf" && x.cost <= 2) v += 2;
        if (m === "lights" && x.hit) v += 2;
        if (m === "wall" && DEF.includes(x.p)) v += 2;
        if (m === "air" && ["QB", "WR", "TE"].includes(x.p)) v += 2;
        if (x.p === "QB") v += wrte;
        if (x.p === "RB" && here.some(y => y.p === "OL" || y.p === "OT")) v += 3;
        if (x.p === "WR" && !there.some(y => y.p === "CB")) v += 2;
        if (x.p === "TE") v += Math.min(3, here.length - 1);
        v += here.filter(y => y !== x && (y.p === "OL" || y.p === "OT")).length;
        return v;
      });
      R[side][z] = here.map((x, i) => ({x, pre:pre[i], v:pre[i]}));
    }
  });
  // Abzüge der Abwehr (1/1-Karten sind immun)
  ["me", "ai"].forEach(side => {
    const foeS = side === "me" ? "ai" : "me";
    for (let z = 0; z < 3; z++) {
      const L = R[side][z], att = B[foeS][z];
      L.forEach(e => {
        if (e.x.one) return;
        att.forEach(a => {
          if (a.p === "DT") e.v -= 1;
          if (a.p === "EDGE") e.v -= e.x.p === "QB" ? 3 : 1;
          if (a.p === "LB" && (e.x.p === "RB" || e.x.p === "TE")) e.v -= 2;
          if (a.p === "CB" && e.x.p === "WR") e.v -= 2;
        });
      });
      att.filter(a => a.p === "S").forEach(() => { const t = L.filter(e => !e.x.one).sort((a, b) => b.pre - a.pre)[0]; if (t) t.v -= 3; });
      L.forEach(e => { e.v = Math.max(0, e.v); R.tot[side][z] += e.v; });
    }
  });
  return R;
}
const boardOf = (s, withPend) => { const b = s.board.map(z => z.slice()); if (withPend) s.pend.forEach(p => b[p.z].push(p.d)); return b; };
const zoneWin = (R, z, B) => {
  const a = R.tot.me[z], b = R.tot.ai[z];
  if (a !== b) return a > b ? "me" : "ai";
  const km = B.me[z].some(x => x.p === "K"), ka = B.ai[z].some(x => x.p === "K");
  return km && !ka ? "me" : ka && !km ? "ai" : "";
};
function score(R, B) {
  const pts = {me:0, ai:0}, w = [];
  for (let z = 0; z < 3; z++) { const x = zoneWin(R, z, B); w.push(x); if (x) pts[x] += G.mods[z].k === "red" ? 14 : 7; }
  ["me", "ai"].forEach(s => { if (B[s].flat().some(x => x.p === "K")) pts[s] += 3; });
  return {pts, w};
}

/* ---------- KI: Rucksack über die Hand, dann beste Zone je Karte ---------- */
function aiPlay(side) {
  const s = G[side], foe = G[side === "me" ? "ai" : "me"], e = G.turn, lvl = side === "ai" ? G.lvl : 1;
  const hand = s.hand, n = hand.length; let best = [], bv = -1;
  for (let m = 1; m < (1 << n); m++) {
    let c = 0, v = 0; for (let i = 0; i < n; i++) if (m & (1 << i)) { c += hand[i].cost; v += hand[i].pw + 2; }
    if (c <= e && v > bv) { bv = v; best = []; for (let i = 0; i < n; i++) if (m & (1 << i)) best.push(hand[i]); }
  }
  if (lvl < .35 && best.length > 1 && rnd() < .5 - lvl) best.pop();   // schwache Gegner verschenken Energie
  best.sort((a, b) => b.cost - a.cost);
  const f = (d, red) => Math.tanh(d / 4) * (red ? 2 : 1);
  best.forEach(d => {
    const zs = [0, 1, 2].filter(z => canPlay(d, z, side)); if (!zs.length) return;
    let pickZ = zs[0];
    if (rnd() < (1 - lvl) * .45) pickZ = zs[Math.floor(rnd() * zs.length)];
    else {
      let top = -1e9;
      zs.forEach(z => {
        const mine = boardOf(s, true); mine[z].push(d);
        const R = side === "ai" ? calc(boardOf(foe, false), mine) : calc(mine, boardOf(foe, false));
        let sc = 0; for (let q = 0; q < 3; q++) { const dd = side === "ai" ? R.tot.ai[q] - R.tot.me[q] : R.tot.me[q] - R.tot.ai[q]; sc += f(dd, G.mods[q].k === "red"); }
        sc += rnd() * .05; if (sc > top) { top = sc; pickZ = z; }
      });
    }
    s.pend.push({d, z:pickZ}); s.hand.splice(s.hand.indexOf(d), 1);
  });
}
function reveal() {
  G.fresh = new Set();
  ["me", "ai"].forEach(side => { G[side].pend.forEach(p => { G[side].board[p.z].push(p.d); G.fresh.add(p.d.u); }); G[side].pend = []; });
}

/* ================= Bildschirm ================= */
const scr = document.createElement("div"); scr.className = "du"; scr.id = "duScr"; scr.setAttribute("role", "dialog"); scr.setAttribute("aria-modal", "true"); scr.setAttribute("aria-label", "Karten-Duell");
document.body.appendChild(scr);
const tcol = t => TEAM[t] || {c1:"#5b6470", c2:"#c9a227"};
const vcol = c => { const v = X.VCOL[c.v]; return v === "rb" ? "rb" : v || "#56637a"; };
function chip(e, side, pendZ) {
  const x = e.x || e, tm = tcol(x.t), vc = vcol(x.c), v = e.v === undefined ? x.pw : e.v, base = x.pw;
  const cls = ["dc", side, vc === "rb" ? "rb" : "", x.one ? "one" : "", G.fresh && G.fresh.has(x.u) ? "nw" : "", pendZ !== undefined ? "pend" : ""].filter(Boolean).join(" ");
  return `<button type="button" class="${cls}" ${pendZ !== undefined ? `data-un="${x.u}"` : `data-inf="${x.u}"`} style="--c1:${tm.c1};--c2:${tm.c2};--vc:${vc === "rb" ? "#ffd75e" : vc}">` +
    `<b class="${v > base ? "up" : v < base ? "dn" : ""}">${v}</b><i>${esc(x.p)}</i><span>${esc(shortN(x.nm))}</span></button>`;
}
function handCard(d, i) {
  const tm = tcol(d.t), vc = vcol(d.c), ok = d.cost <= energy(), ab = AB[d.p] || AB.LB;
  return `<button type="button" class="dh${G.sel === i ? " sel" : ""}${ok ? "" : " poor"}${vc === "rb" ? " rb" : ""}${d.one ? " one" : ""}" data-h="${i}" style="--c1:${tm.c1};--c2:${tm.c2};--vc:${vc === "rb" ? "#ffd75e" : vc}" aria-label="${esc(d.nm)}, ${d.p}, Kosten ${d.cost}, Stärke ${d.pw}">` +
    `<em>${d.cost}</em><b>${d.pw}</b><span class="dh-p">${esc(d.p)}</span><span class="dh-n">${esc(shortN(d.nm))}</span><small>${ab.ico}${d.one ? "👑" : d.auto ? "✍️" : ""}</small></button>`;
}
function info(d) {
  const ab = AB[d.p] || AB.LB, fit = (FIT[d.p] || []).map(k => ZN.find(z => z.k === k).n).join(" + ") || "keine Zone";
  return `<b>${esc(d.nm)}</b> · ${esc(d.p)} · ${d.ov} OVR · ⚡${d.cost} · 💪${d.pw}<br>${ab.ico} <b>${esc(ab.n)}:</b> ${esc(ab.d)} · <span class="fit">+${fitB(d)} in: ${esc(fit)}</span>` +
    (d.one ? " · 👑 1/1: +2, immun gegen Abzüge" : d.auto ? " · ✍️ Autogramm: +1" : "");
}
function render() {
  if (!G) return;
  const Bm = boardOf(G.me, true), Ba = boardOf(G.ai, false), R = calc(Bm, Ba), sc = score(R, {me:Bm, ai:Ba}), sel = G.sel >= 0 ? G.me.hand[G.sel] : null;
  const pendU = new Map(G.me.pend.map(p => [p.d.u, p.z]));
  const zones = [0, 1, 2].map(z => {
    const m = G.mods[z], ok = sel && !G.over && sel.cost <= energy() && canPlay(sel, z, "me"), fit = sel && (FIT[sel.p] || []).includes(ZN[z].k);
    const a = R.tot.ai[z], b = R.tot.me[z], w = zoneWin(R, z, {me:Bm, ai:Ba});
    return `<div class="dz${ok ? " can" : ""}${ok && fit ? " fit" : ""}" data-z="${z}">` +
      `<div class="dz-h" data-mod="${z}"><b>${ZN[z].ico} ${ZN[z].n}</b><small>${m.ico} ${esc(m.n)}</small></div>` +
      `<div class="dz-op">${R.ai[z].map(e => chip(e, "ai")).join("")}</div>` +
      `<div class="dz-sc"><span class="ai${w === "ai" ? " w" : ""}">${a}</span><i>${m.k === "red" ? "×2" : "vs"}</i><span class="me${w === "me" ? " w" : ""}">${b}</span></div>` +
      `<div class="dz-me">${R.me[z].map(e => chip(e, "me", pendU.has(e.x.u) ? z : undefined)).join("")}${ok ? `<span class="dz-drop">${fit ? "+" + fitB(sel) + " passt" : "hier"}</span>` : ""}</div></div>`;
  }).join("");
  const tm = G.opp;
  scr.innerHTML = `<div class="du-top"><span class="du-op" style="--c1:${tm.c1};--c2:${tm.c2}"><b>${esc(tm.k)}</b><span>${esc(tm.n)}<small>Rang ${G.r} · ${rankName(G.r)}</small></span></span>` +
    `<span class="du-sc"><b>${sc.pts.me}</b><i>:</i><b>${sc.pts.ai}</b></span>` +
    `<span class="du-t">Zug <b>${Math.min(G.turn, TURNS)}</b>/${TURNS}</span><button type="button" class="du-x" data-a="quit" aria-label="Duell beenden">×</button></div>` +
    `<div class="du-field">${zones}</div>` +
    `<div class="du-info">${sel ? info(sel) : G.over ? "" : G.turn === 1 ? "👆 Karte antippen, dann eine Zone wählen. Wer 2 von 3 Zonen gewinnt, gewinnt das Duell." : `👆 Karte wählen · Zone antippen · Zonenname antippen für die Spielbedingung · Gegner-Deck: ${G.ai.deck.length} Karten`}</div>` +
    `<div class="du-hand" style="--n:${Math.max(4, G.me.hand.length)}">${G.me.hand.map(handCard).join("") || `<span class="du-empty">Keine Karten auf der Hand</span>`}</div>` +
    `<div class="du-bot"><span class="du-en" aria-label="Energie"><i>⚡</i><b>${energy()}</b><small>/${G.turn}</small></span><span class="du-dk">🂠 ${G.me.deck.length}</span>` +
    `<button type="button" class="du-end${G.over ? " off" : ""}" data-a="end"${G.over ? " disabled" : ""}>${G.turn >= TURNS ? "🏁 Letzter Zug – auflösen" : "Zug beenden ▶"}</button></div>` + (G.res || "");
}

/* ---------- Bedienung ---------- */
scr.addEventListener("click", e => {
  const b = e.target.closest("button, .dz"); if (!b || !G) return;
  const d = b.dataset;
  if (d.a === "quit") { if (G.over || confirm("Duell aufgeben? Das zählt als Niederlage.")) { if (!G.over) finish(true); else closeScr(); } return; }
  if (G.over) {
    if (d.a === "again") { newGame(); intro(); }
    else if (d.a === "hub") { closeScr(); openDuel(); }
    else if (d.a === "pack") { const k = nextExtra(); closeScr(); if (k) X.openFreePack(k, "Karten-Duell: " + PACK[k].n, {back:() => openDuel()}); else openDuel(); }
    return;
  }
  if (d.h !== undefined) { const i = +d.h; G.sel = G.sel === i ? -1 : i; S.tick(); render(); return; }
  if (d.un !== undefined) { const p = G.me.pend.find(x => x.d.u === +d.un); if (p) { G.me.pend.splice(G.me.pend.indexOf(p), 1); G.me.hand.push(p.d); S.tick(); render(); } return; }
  if (d.mod !== undefined && G.sel < 0) { const m = G.mods[+d.mod]; toast(`${m.ico} ${m.n}: ${m.d}`, 2600); return; }
  if (d.inf !== undefined) { const x = [...G.me.board.flat(), ...G.ai.board.flat()].find(y => y.u === +d.inf); if (x) toast(`${x.side === "ai" ? "Gegner: " : ""}${x.nm} (${x.p}, ${x.ov} OVR) · ${(AB[x.p] || AB.LB).n}: ${(AB[x.p] || AB.LB).d}`, 3200); return; }
  if (d.a === "end") { endTurn(); return; }
  const zEl = e.target.closest(".dz");
  if (zEl && G.sel >= 0) {
    const z = +zEl.dataset.z, c = G.me.hand[G.sel];
    if (c.cost > energy()) { toast(`Zu wenig Energie: ${c.nm} kostet ${c.cost} ⚡`); S.thud(); return; }
    if (!canPlay(c, z, "me")) { toast(G.mods[z].k === "mud" && c.cost > 3 ? "Schlammschlacht: nur Karten mit Kosten 1 bis 3." : "Diese Zone ist voll."); S.thud(); return; }
    G.me.pend.push({d:c, z}); G.me.hand.splice(G.sel, 1); G.sel = -1; S.whoosh(); haptic(15); render();
  }
});
function endTurn() {
  aiPlay("ai"); reveal(); S.thud(); haptic(25);
  if (G.turn >= TURNS) { G.over = true; render(); setTimeout(() => finish(false), 900); return; }
  startTurn(); render();
}

/* ---------- Ergebnis, Rang und Belohnungen ---------- */
const PACK_AT = r => r < 6 ? "rookie" : r < 11 ? "pro" : r < 16 ? "allpro" : r < 21 ? "hof" : r < 26 ? "leg" : "sb";
function finish(quit) {
  G.over = true;
  const Bm = boardOf(G.me, false), Ba = boardOf(G.ai, false), R = calc(Bm, Ba), sc = score(R, {me:Bm, ai:Ba});
  let res = quit ? "l" : sc.pts.me > sc.pts.ai ? "w" : sc.pts.me < sc.pts.ai ? "l" : null;
  if (!res) { const a = R.tot.me.reduce((s, x) => s + x, 0), b = R.tot.ai.reduce((s, x) => s + x, 0); res = a > b ? "w" : a < b ? "l" : "d"; }
  const du = px.du, r0 = du.r, st0 = du.st, rew = [], packs = [];
  let money = res === "w" ? 150 + 100 * G.r : res === "d" ? 60 + 20 * G.r : 50;
  if (res === "w") {
    du.w++; du.ser = (du.ser || 0) + 1; du.st++;
    if (du.st >= 3 && du.r < RMAX) { du.r++; du.st = 0; du.best = Math.max(du.best || 1, du.r); packs.push([PACK_AT(du.r), `Rang ${du.r} erreicht`]); }
    if (du.r >= RMAX) du.st = Math.min(du.st, 3);
    if (du.day !== TODAY) { du.day = TODAY; money *= 2; packs.push(["pro", "Tagessieg im Karten-Duell"]); rew.push("🎁 Tagessieg: doppeltes Preisgeld + Pro-Pack"); }
    if (du.ser >= 3 && du.ser % 3 === 0) { money += 200 * G.r; rew.push(`🔥 ${du.ser} Siege in Folge: +${eur(200 * G.r)}`); }
    X.inc("duelw"); S.fanfare(); haptic([40, 60, 40, 60, 120]); if (!reduceMotion) rain(["🏈", "🏆", "✨"], 30, false);
  } else if (res === "l") { du.l++; du.ser = 0; if (du.st > 0) du.st--; S.whistle(); haptic([60, 40, 60]); }
  else { du.d++; S.chime(1); }
  X.inc("duel"); tcg.money += money; saveTcg(); updMoney(); save();
  X.addXP(res === "w" ? 30 : 10, "Karten-Duell");
  const head = res === "w" ? "🏆 SIEG" : res === "l" ? (quit ? "🏳️ AUFGEGEBEN" : "❌ NIEDERLAGE") : "🤝 UNENTSCHIEDEN";
  const stars = (r, s) => `Rang ${r} · ${rankName(r)} <span class="du-stars">${[0, 1, 2].map(i => `<i class="${i < s ? "on" : ""}">★</i>`).join("")}</span>`;
  G.res = `<div class="du-res ${res}"><div class="du-rb"><h2>${head}</h2><div class="du-fs"><b>${sc.pts.me}</b><i>:</i><b>${sc.pts.ai}</b></div>` +
    `<div class="du-zr">${[0, 1, 2].map(z => `<span class="${sc.w[z] || "t"}">${ZN[z].ico} ${ZN[z].n}<b>${R.tot.me[z]} : ${R.tot.ai[z]}</b>${sc.w[z] === "me" ? "✔" : sc.w[z] === "ai" ? "✖" : "–"}</span>`).join("")}</div>` +
    `<p class="du-rk">${r0 !== du.r ? `⬆️ Aufstieg! ${stars(du.r, du.st)}` : stars(du.r, du.st)}${!quit && res !== "w" && st0 > du.st ? " (−1 Stern)" : ""}</p>` +
    `<p class="du-rw">💶 +${eur(money)} Spielgeld · ❄️ +${res === "w" ? 30 : 10} Winterpass-XP${rew.length ? "<br>" + rew.join("<br>") : ""}</p>` +
    `<div class="du-btns">${packs.length ? `<button type="button" class="gcta gold" data-a="pack">🎁 ${packs.length === 1 ? esc(PACK[packs[0][0]].n) + " öffnen" : packs.length + " Packs öffnen"}</button>` : ""}` +
    `<button type="button" class="gcta ${packs.length ? "dark" : "gold"}" data-a="again">▶ Nächstes Duell</button><button type="button" class="gcta dark" data-a="hub">🏠 Zentrale</button></div>` +
    (packs.length ? `<p class="du-note">Packs bleiben gespeichert – du kannst sie auch später in der Duell-Zentrale öffnen.</p>` : "") + `</div></div>`;
  if (packs.length) { px.duPk = (px.duPk || []).concat(packs.map(x => x[0])); save(); }
  Q.updDock(); render();
}
function intro() {
  render();
  const tm = G.opp, d = document.createElement("div"); d.className = "du-vs";
  d.innerHTML = `<div><b style="--c1:${tcol(myTeam).c1}">${esc(myTeam || "DU")}</b><span>Ø ${deckAvg(G.me.deck.map(x => x.c).concat(G.me.hand.map(x => x.c)))} OVR</span></div><i>VS</i><div><b style="--c1:${tm.c1}">${esc(tm.k)}</b><span>Ø ${deckAvg(G.ai.deck.map(x => x.c).concat(G.ai.hand.map(x => x.c)))} OVR</span></div>` +
    `<p>${G.mods.map(m => `${m.ico} ${esc(m.n)}`).join(" · ")}</p>`;
  scr.appendChild(d); S.horn(); setTimeout(() => d.classList.add("out"), 1500); setTimeout(() => d.remove(), 2000);
}
function closeScr() { scr.classList.remove("show"); document.body.classList.remove("du-on"); G = null; }
function play() {
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  X.closeAll(); newGame(); scr.classList.add("show"); document.body.classList.add("du-on"); intro();
}
// Extra-Packs aus Mehrfach-Belohnungen (Aufstieg + Tagessieg) nacheinander abholen
function nextExtra() { const a = px.duPk || []; if (!a.length) return null; const k = a.shift(); px.duPk = a; save(); return k; }

/* ================= Duell-Zentrale ================= */
const dlg = Q.makeDlg("duDlg", "Karten-Duell");
let view = "home", swapK = null;
function rulesHtml() {
  return `<details class="du-rules"><summary>📖 So geht's</summary><ul>` +
    `<li><b>3 Zonen:</b> Laufspiel, Kurzpass, Tiefpass. Wer 2 von 3 gewinnt, gewinnt meistens – jede gewonnene Zone ist ein Touchdown (7 Punkte).</li>` +
    `<li><b>6 Züge:</b> In Zug 1 hast du 1 ⚡ Energie, in Zug 6 sechs. Karten kosten ⚡, stärkere mehr. Höchstens 4 Karten pro Zone und Seite.</li>` +
    `<li><b>Gleichzeitig:</b> Du legst verdeckt, dann deckt der Gegner auf. Fähigkeiten wirken dauerhaft.</li>` +
    `<li><b>Passt:</b> Jede Position ist in bestimmten Zonen stärker: +1 (Kosten 1–2), +2 (3–4), +3 (5–6). Die Zone leuchtet beim Ausspielen.</li>` +
    `<li><b>Stärke:</b> kommt vom OVR deiner Karte. ✍️ Autogramm +1, 👑 1/1 +2 und immun gegen Abzüge.</li>` +
    `<li><b>Spielbedingungen:</b> Jede Zone hat eine eigene Regel – Zonennamen antippen.</li></ul>` +
    `<div class="du-ab">${Object.entries(AB).filter(([k]) => k !== "OL").map(([k, a]) => `<span><b>${a.ico} ${k === "OT" ? "OT/OL" : k}</b> ${esc(a.n)}: ${esc(a.d)}</span>`).join("")}</div></details>`;
}
function deckRow(c, tag, attr) {
  const s = stats(c), a = AB[c.p] || AB.LB, tm = tcol(c.t);
  return `<button type="button" class="du-row" ${attr} style="--c1:${tm.c1}"><em>${s.cost}</em><b>${s.pw}</b><span><b>${esc(c.nm)}</b><small>${esc(c.p)} · ${s.ov} OVR · ${esc(VAR[c.v] ? VAR[c.v].n : "")}${c.st ? " · Starter" : ""} · ${a.ico} ${esc(a.n)}</small></span>${tag ? `<i>${tag}</i>` : ""}</button>`;
}
function renderHub() {
  const du = px.du, d = myDeck(), curve = [1, 2, 3, 4, 5, 6].map(k => d.filter(c => stats(c).cost === k).length);
  if (view === "deck") {
    const list = d.slice().sort((a, b) => stats(a).cost - stats(b).cost || stats(b).pw - stats(a).pw);
    let h = `<button type="button" class="hback" data-v="home">‹ Zentrale</button><h2>🃏 Dein Deck</h2><p class="gsub">12 Karten · Ø ${deckAvg(d)} OVR. Tippe eine Karte an, um sie zu tauschen.</p>` +
      `<div class="du-curve">${curve.map((n, i) => `<span><i style="height:${n * 14 + 4}px"></i><small>${i + 1}⚡</small></span>`).join("")}</div>` +
      `<div class="grow"><button type="button" class="gcta gold" data-a="auto">⚡ Bestes Deck automatisch</button></div><div class="clist">` +
      list.map(c => deckRow(c, swapK === pkey(c) ? "↔ tauschen" : "", `data-sw="${esc(pkey(c))}"`)).join("") + `</div>`;
    if (swapK) {
      const inD = new Set(d.map(pkey)), cand = myPool().filter(c => !inD.has(pkey(c))).sort((a, b) => stats(b).pw - stats(a).pw || stats(a).cost - stats(b).cost).slice(0, 150);
      h += `<h3 class="ksh">Ersetzen durch …</h3><div class="clist">${cand.map(c => deckRow(c, "", `data-in="${esc(pkey(c))}"`)).join("") || `<p class="gsub">Keine weiteren Karten im Album.</p>`}</div>`;
    }
    X.view(dlg, h); return;
  }
  const T = Math.round(50 + du.r * 1.75), extra = (px.duPk || []).length;
  X.view(dlg, `<h2>🃏 Karten-Duell</h2><p class="gsub">Football als Kartenspiel: deine Sammlung gegen die NFL. Jede gewonnene Partie bringt Sterne, 3 Sterne einen Aufstieg.</p>` +
    `<div class="du-hub"><div class="du-rank"><b>${du.r}</b><span>${rankName(du.r)}<small>${[0, 1, 2].map(i => `<i class="${i < du.st ? "on" : ""}">★</i>`).join("")}</small></span></div>` +
    `<div class="du-hs"><span>✔ ${du.w} Siege</span><span>✖ ${du.l} Niederlagen</span><span>🏅 Bester Rang ${du.best || 1}</span>${du.ser > 1 ? `<span>🔥 ${du.ser} in Folge</span>` : ""}</div></div>` +
    `<div class="gsec"><h3>${du.day === TODAY ? "✔ Tagessieg geholt" : "🎁 Tagessieg offen"}</h3><p>${du.day === TODAY ? "Morgen gibt es wieder doppeltes Preisgeld und ein Pro-Pack für den ersten Sieg." : "Dein erster Sieg heute: doppeltes Preisgeld + Pro-Pack. Jeder Aufstieg bringt ein Pack (ab Rang 26 sogar Super-Bowl-Packs)."}</p></div>` +
    (extra ? `<div class="grow"><button type="button" class="gcta gold" data-a="extra">🎁 ${extra} ${extra === 1 ? "Pack" : "Packs"} aus dem Duell abholen</button></div>` : "") +
    `<button type="button" class="gcta gold du-go" data-a="play">▶ Duell starten</button>` +
    `<p class="du-vsln">Nächster Gegner: ein NFL-Team mit etwa <b>Ø ${T} OVR</b> · dein Deck: <b>Ø ${deckAvg(d)} OVR</b></p>` +
    `<div class="gsec"><h3>🂠 Dein Deck</h3><div class="du-mini">${d.slice().sort((a, b) => stats(a).cost - stats(b).cost).map(c => { const s = stats(c), tm = tcol(c.t); return `<span style="--c1:${tm.c1};--c2:${tm.c2}"><em>${s.cost}</em><b>${s.pw}</b><i>${esc(c.p)}</i><small>${esc(shortN(c.nm))}</small></span>`; }).join("")}</div>` +
    `<div class="grow"><button type="button" class="gcta dark" data-v="deck">✏️ Deck bearbeiten</button><button type="button" class="gcta dark" data-a="auto">⚡ Bestes Deck</button></div></div>` +
    rulesHtml() +
    `<div class="grow" style="justify-content:center;margin-top:10px"><button type="button" class="gcta dark" data-a="drill">🎮 Two-Minute-Drill & Liga</button></div>`);
}
function openDuel(v) { view = v || "home"; swapK = null; renderHub(); if (!dlg.classList.contains("show")) { X.closeAll(); Q.openDlg(dlg); } }
dlg.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.hasAttribute("data-close")) return;
  const d = b.dataset;
  if (d.v) { view = d.v; swapK = null; renderHub(); }
  else if (d.a === "play") play();
  else if (d.a === "auto") { setDeck(bestDeck(myPool())); S.chime(1); toast("⚡ Bestes Deck zusammengestellt"); swapK = null; renderHub(); }
  else if (d.a === "drill") { Q.closeDlg(dlg); $("mgBtn").click(); }
  else if (d.a === "extra") { const k = nextExtra(); if (k) { Q.closeDlg(dlg); X.openFreePack(k, "Karten-Duell", {back:() => openDuel()}); } }
  else if (d.sw) { swapK = swapK === d.sw ? null : d.sw; renderHub(); if (swapK) setTimeout(() => { const h = dlg.querySelector(".ksh"); if (h) h.scrollIntoView({behavior:"smooth", block:"start"}); }, 50); }
  else if (d.in && swapK) { const cur = myDeck(), i = cur.findIndex(c => pkey(c) === swapK), nc = resolveK(d.in, binder()); if (i >= 0 && nc) { cur[i] = nc; setDeck(cur); S.whoosh(); } swapK = null; renderHub(); }
});

/* ================= Anbindung: Dock, Heute, Erfolge ================= */
X.openDuel = openDuel;
X.dockParts.push(o => { o.du = "Rang " + px.du.r; o.duPip = px.du.day === TODAY ? (px.duPk || []).length : 1; });
X.heuteTiles.push({k:"duel", ord:2.5, ico:"🃏", n:"Karten-Duell", st:() => px.du.day === TODAY ? {t:"✔ Tagessieg geholt"} : {t:`Rang ${px.du.r} · Tagessieg: Pro-Pack`, r:1}, open:() => openDuel()});
X.ach([
  ["du1", "🃏", "Erster Kartensieg", "Gewinne ein Karten-Duell", () => X.ctr("duelw"), 1, 300],
  ["du10", "🏆", "Duell-Profi", "Gewinne 10 Karten-Duelle", () => X.ctr("duelw"), 10, 1500],
  ["dur10", "🎖️", "Pro Bowler", "Erreiche Rang 10 im Karten-Duell", () => px.du.best || 1, 10, 3000],
  ["dur30", "👑", "Hall of Fame", "Erreiche Rang 30 im Karten-Duell", () => px.du.best || 1, 30, 25000]
]);
// Für Tests: Partie KI gegen KI mit dem eigenen Deck
X.duelMine = () => { const d = myDeck(); return [deckStr(d), [8,16,25,30].map(r => deckStr(oppDeckAbs(r).deck) + "/" + deckStr(oppDeck(r).deck)).join(" "), deckAvg(d), d.map(c => stats(c).cost + ":" + stats(c).pw + c.p).join(" ")]; };
X.duelOpp2 = r => oppDeck(r).deck.map(c => stats(c).cost + ":" + stats(c).pw + c.p).join(" ");
X.duelOpp = r => { const o = oppDeck(r); return [o.deck.length, deckAvg(o.deck), o.deck.map(c => stats(c).cost).join("")]; };
X.duelSim = (r, n, sym) => { const out = {w:0, l:0, d:0}; const keep = px.du.r;
  for (let i = 0; i < n; i++) { px.du.r = r; newGame(); if (sym === true) { G.me.deck = shuffle(oppDeck(r).deck.map(c => mk(c, "me"))); G.me.hand = []; for (let k = 0; k < 4; k++) draw(G.me); G.lvl = 1; }
    if (sym === "mirror") { G.ai.deck = shuffle(myDeck().map(c => mk(c, "ai"))); G.ai.hand = []; for (let k = 0; k < 4; k++) draw(G.ai); G.lvl = 1; }
    if (sym === "swap") { G.ai.deck = shuffle(myDeck().map(c => mk(c, "ai"))); G.ai.hand = []; for (let k = 0; k < 4; k++) draw(G.ai); G.me.deck = shuffle(oppDeck(r).deck.map(c => mk(c, "me"))); G.me.hand = []; for (let k = 0; k < 4; k++) draw(G.me); G.lvl = 1; } while (G.turn <= TURNS) { aiPlay("me"); aiPlay("ai"); reveal(); if (G.turn >= TURNS) break; startTurn(); }
    const Bm = boardOf(G.me, false), Ba = boardOf(G.ai, false), R = calc(Bm, Ba), sc = score(R, {me:Bm, ai:Ba}); out[sc.pts.me > sc.pts.ai ? "w" : sc.pts.me < sc.pts.ai ? "l" : "d"]++; }
  px.du.r = keep; G = null; return out; };
try { Q.updDock(); } catch (e) {}
}
