/* Football-Adventskalender 2026 – Plus-Paket, „Drill“ (Minispiel)
   Snap (Einsatz verdoppeln), Karten-Fähigkeiten, Juice, Spieler-Laune, Pressekonferenz, Tages-Szenarien,
   Wind und Wisch-Kick, Wichtel-Joker, Replay, Weihnachts-Draft, Geister-Duell, Siegel-Bonus, Orakel im Spiel. */
{
const Q = window.G26, X = window.X26, px = X.px, save = X.save, TODAY = X.TODAY, S = Q.S, haptic = Q.haptic, inc = X.inc;
if (!px.mood || typeof px.mood !== "object") px.mood = {};
const moodK = () => (X.mood ? X.mood() : "");
const staff = k => !!(X.staffHas && X.staffHas(k));
const real = k => ["liga", "train", "szen", "draft", "ghost"].includes(k);

/* ================= Karten-Fähigkeiten (nur Hits) ================= */
const SK = {
  QB:["🚀", "Raketenarm", "Wurf +8, 25 % weniger Interceptions"], WR:["🧤", "Klebehände", "Fangen +8"], TE:["🧤", "Klebehände", "Fangen +8"],
  RB:["🐏", "Rammbock", "Tackles brechen +8"], OT:["🧱", "Mauer", "Blocken +8"], OL:["🧱", "Mauer", "Blocken +8"],
  EDGE:["🦅", "Ballhabicht", "Gegner punktet nach Ballverlust 4 % seltener"], DT:["🦅", "Ballhabicht", "Gegner punktet nach Ballverlust 4 % seltener"],
  LB:["🦅", "Ballhabicht", "Gegner punktet nach Ballverlust 4 % seltener"], CB:["🦅", "Ballhabicht", "Gegner punktet nach Ballverlust 4 % seltener"],
  S:["🦅", "Ballhabicht", "Gegner punktet nach Ballverlust 4 % seltener"], K:["🧊", "Eisnerven", "Kicken +10"]
};
const skill = c => c && !c.st && VAR[c.v] && isHit(c) ? SK[c.p] : null;
const _atts = atts;
atts = function (c) {
  const r = _atts.apply(this, arguments), s = skill(c); if (!s) return r;
  const add = (k, n) => { r[k] = Math.min(ovrCap(c), r[k] + n); };
  if (c.p === "QB") add("thr", 8); else if (c.p === "WR" || c.p === "TE") add("cth", 8); else if (c.p === "RB") add("brk", 8);
  else if (c.p === "OT" || c.p === "OL") add("blk", 8); else if (c.p === "K") add("kck", 10);
  return r;
};
X.extras.push(c => { const s = skill(c); return s ? `${s[0]} <b>Fähigkeit ${esc(s[1])}:</b> ${esc(s[2])} (im Minispiel)` : ""; });

/* ================= Spieler-Laune ================= */
const MOOD_ICO = {"2":"🔥", "1":"😊", "-1":"😕", "-2":"😠"};
const moodOf = c => { if (!c || c.st) return 0; let m = px.mood[pkey(c)] || 0; if (staff("mot")) m = Math.max(0, m); return Math.max(-2, Math.min(2, m)); };
const moodAdd = (list, d) => { list.forEach(c => { if (!c || c.st) return; const k = pkey(c); px.mood[k] = Math.max(-2, Math.min(2, (px.mood[k] || 0) + d)); }); save(); };
const _lineup = lineup;
lineup = function () {
  const out = _lineup.apply(this, arguments);
  SLOTS.forEach(s => { const c = out[s.id], m = moodOf(c); if (m) out[s.id] = Object.assign({}, c, {o:Math.max(30, Math.min(ovrCap(c), ovr(c) + m)), md:m}); });
  return out;
};
const starters = lu => SLOTS.map(s => lu[s.id]).filter(c => c && !c.st);

/* ================= Wichtel-Joker (einer je Saison) ================= */
const JOKER = [
  {k:"hands", ico:"🧤", n:"Sichere Hände", d:"Die erste Interception je Spiel wird zum unvollständigen Pass."},
  {k:"time", ico:"⏰", n:"Extra-Zeit", d:"+15 Sekunden auf der Uhr."},
  {k:"foot", ico:"🦵", n:"Goldfuß", d:"Die Field-Goal-Zone ist 25 % breiter."},
  {k:"cash", ico:"💰", n:"Prämienjäger", d:"+20 % Spielgeld in Ligaspielen."}
];
const joker = () => px.jk && tcg.lg && px.jk.s === tcg.lg.s ? JOKER.find(j => j.k === px.jk.k) : null;
const jk = k => { const j = joker(); return !!(j && j.k === k); };

/* ================= Spiel anlegen: Fähigkeiten, Orakel, Trainer, Joker, Sonder-Modi ================= */
let nextMode = null;   // {kind:"szen"|"draft"|"ghost", ...}
const _mgNew = mgNew;
mgNew = function (kind) {
  const md = nextMode; nextMode = null;
  _mgNew.apply(this, arguments);
  const g = GM; if (!g) return;
  if (md && md.lu) { g.lu = md.lu; g.rt = teamRatings(g.lu); }
  if (md && md.foe) g.foe = md.foe;
  if (md && (md.lu || md.foe)) { g.L0 = lgParams(lgL(), g.foe, g.rt.all); g.L = g.L0; $("mgAway").textContent = g.foe.k; $("mgAwayBox").style.setProperty("--t1", g.foe.c); }
  const L = g.L0;
  const lu = g.lu;
  if (skill(lu.QB)) L.int *= .75;
  SLOTS.filter(s => s.g === "d").forEach(s => { if (skill(lu[s.id])) L.opp -= .04; });
  const m = moodK();
  if (m === "tail") L.int *= .75;
  if (m === "snow") L.jk *= 1.12;
  if (staff("tak")) L.read *= .6;
  if (staff("arm")) L.int *= .8;
  if (staff("wall")) L.opp -= .06;
  g.L = L; g.tov = 0; g.frames = []; g.rT = 0; g.snapX = false;
  if (real(kind) && jk("time")) g.clock += 15;
  if (md && md.kind) {
    g.kind = md.kind; g.xmode = md;
    if (md.sc) { const s = md.sc; Object.assign(g, {los:s.los, down:s.down || 1, fd:s.fd ? Math.min(100, s.fd) : Math.min(100, s.los + 10), clock:s.clock, home:s.home, away:s.away, to:s.to}); g.clock0 = s.clock; }
    g.clockOn = false;
    mgLineup(); mgHud(); mgPanel();
  }
};

/* ================= Geld: Joker „Prämienjäger“, Siegel-Bonus, Wind-Bonus ================= */
const _mgEarn = mgEarn;
mgEarn = function (base, x, y, noCombo) { return _mgEarn.call(this, jk("cash") ? base * 1.2 : base, x, y, noCombo); };
const _mgOpp = mgOpp;
mgOpp = function () { if (GM) GM.tov = (GM.tov || 0) + 1; return _mgOpp.apply(this, arguments); };

/* ================= Spielzug-Ende: Zähler, Juice, Joker, Szenario ================= */
const hitStop = s => { if (GM && !reduceMotion) GM.hs = s; };
const _mgEndPlay = mgEndPlay;
mgEndPlay = function (k, x) {
  const g = GM; if (!g || (g.mode !== "live" && g.mode !== "fg")) return _mgEndPlay.apply(this, arguments);
  if (k === "int" && jk("hands") && !g.jkUsed && real(g.kind)) { g.jkUsed = 1; k = "inc"; setTimeout(() => mgCom("🧤 Wichtel-Joker: Die Interception zählt nur als unvollständig!"), 50); }
  const fd0 = g.st.fd, home0 = g.home;
  _mgEndPlay.call(this, k, x);
  const live = real(g.kind);
  if (k === "td") {
    if (live) inc("td");
    S.cheer(1.6); S.horn(); haptic([40, 60, 40, 60, 80]); hitStop(.14);
    g.lastTD = g.frames.slice();
    const sl = starters(g.lu).filter(c => c.sl).length; if (sl) mgEarn(5 * sl, 100, FC + 4, true);
    if (g.st.td >= 3 && live) px.sec.td3 = px.sec.td3 || TODAY;
  } else if (k === "fg") {
    S.chime(2); haptic([30, 40, 30]);
    if (moodK() === "wind") mgEarn(MG_PAY.fg * .5, 105, FC + 4, true);
    if (g.fgDist >= 55 && live) px.sec.kick = px.sec.kick || TODAY;
  } else if (k === "sack") { S.thud(); haptic([60, 30, 60]); hitStop(.1); }
  else if (k === "int") { S.thud(); haptic([80, 40, 80]); hitStop(.12); }
  else if (k === "fgx") { S.thud(); haptic(60); }
  if (g.st.fd > fd0) { if (live) inc("fd", g.st.fd - fd0); S.chime(0); haptic(20); }
  if (g.kind === "szen" && !g.szRes && g.home > g.away && home0 <= g.away) {
    const f = g.clock / (g.clock0 || 60); g.szRes = f >= .4 ? 3 : f >= .15 ? 2 : 1;
  }
  save();
};
const _mgAfterDead = mgAfterDead;
mgAfterDead = function () { if (GM && GM.kind === "szen" && GM.szRes) { mgEnd(); return; } return _mgAfterDead.apply(this, arguments); };
const _mgSnap = mgSnap;
mgSnap = function () { const ok = GM && GM.mode === "pre"; _mgSnap.apply(this, arguments); if (ok) { S.whistle(); haptic(15); } };
const _mgThrow = mgThrow;
mgThrow = function () { const a = GM ? GM.st.att : 0; _mgThrow.apply(this, arguments); if (GM && GM.st.att > a) { S.whoosh(); haptic(10); } };
const _mgGive = mgGive;
mgGive = function () { const air = GM && GM.ph === "air"; _mgGive.apply(this, arguments); if (air) { S.thud(); haptic(12); } };

/* ================= Schleife: Hit-Stop, Replay-Aufnahme, Wind-Anzeige ================= */
const _mgStep = mgStep;
mgStep = function (dt) {
  const g = GM;
  if (g && g.hs > 0) { g.hs -= dt; return; }
  _mgStep.apply(this, arguments);
  if (!GM) return;
  if (GM.mode === "live") {
    GM.rT += dt;
    if (GM.rT >= 1 / 15) {
      GM.rT = 0;
      const b = GM.ball, bp = b ? [b.x0 + (b.x1 - b.x0) * b.u, b.y0 + (b.y1 - b.y0) * b.u, 4 * b.u * (1 - b.u)] : GM.car ? [GM.car.x, GM.car.y, 0] : [GM.qb.x, GM.qb.y, 0];
      GM.frames.push({o:GM.off.map(p => [p.x, p.y]), d:GM.def.map(p => [p.x, p.y]), b:bp, c:GM.car ? GM.off.indexOf(GM.car) : -1});
      if (GM.frames.length > 60) GM.frames.shift();
    }
  } else if (GM.mode === "call") GM.frames = [];
  windBadge();
};
let wb = null;
function windBadge() {
  if (!wb) { wb = document.createElement("div"); wb.className = "mg-wind"; wb.hidden = true; const ban = $("mgBanner"); ban.parentNode.insertBefore(wb, ban); }
  const on = !!(GM && GM.mode === "fg" && GM.wind);
  if (wb.hidden === on) wb.hidden = !on;
  if (on) { const t = `🌬️ Wind ${GM.wind < 0 ? "◀◀ von rechts" : "von links ▶▶"} · ${Math.round(Math.abs(GM.wind) * 40)} km/h · wisch gegen den Wind`; if (wb.textContent !== t) wb.textContent = t; }
}

/* ================= Field Goal: Wind, Goldfuß, Wisch-Kick ================= */
const _mgFgStart = mgFgStart;
mgFgStart = function () {
  _mgFgStart.apply(this, arguments);
  const g = GM; if (!g) return;
  const r = prng(hashStr(TODAY + "|" + g.los + "|" + g.clock.toFixed(1)))();
  const sw = r * 2 - 1;
  g.wind = moodK() === "wind" ? (sw < 0 ? -1 : 1) * (.35 + .65 * Math.abs(sw)) : Math.abs(sw) < .18 ? 0 : sw * .45;
  if (jk("foot")) g.fgW = Math.min(.6, g.fgW * 1.25);
  g.fgOff = -g.wind * .15; g.aim = null;
  if (g.wind) mgCom(`Field Goal aus ${g.fgDist} Yards – ${moodK() === "wind" ? "starker " : ""}Wind! Die grüne Zone ist verschoben. Wisch beim Kicken gegen den Wind, um ihn auszugleichen.`);
};
mgKick = function () {
  const g = GM; if (!g || g.mode !== "fg" || g.fgRes) return;
  const u = (Math.sin(g.fgT * g.fgSp - Math.PI / 2) + 1) / 2, w = g.wind || 0;
  const aim = g.aim != null ? g.aim : ((mgKeys.right ? 1 : 0) - (mgKeys.left ? 1 : 0)) * .6;
  g.aim = null;
  const ue = Math.max(0, Math.min(1, u + w * .15 + aim * .15)), ok = Math.abs(ue - .5) < g.fgW / 2;
  g.fgRes = {ok, u:ue, t:0, y1:ok ? FC + (ue - .5) * 4 : FC + (ue < .5 ? -1 : 1) * (4.2 + Math.abs(ue - .5) * 10)};
  g.clock = Math.max(0, g.clock - 4); mgCtl(); S.thud(); haptic(30);
};
let kx = null;
const cvU = e => { const r = mgCv.getBoundingClientRect(), rot = mgPortrait(r.width, r.height); return {u:rot ? r.height - (e.clientY - r.top) : e.clientX - r.left, W:rot ? r.height : r.width}; };
addEventListener("pointerdown", e => {
  if (!GM || GM.mode !== "fg" || GM.fgRes || e.target !== mgCv) return;
  e.stopImmediatePropagation(); kx = cvU(e);
  try { mgCv.setPointerCapture(e.pointerId); } catch (x) {}
}, true);
addEventListener("pointerup", e => {
  if (kx === null) return;
  const a = cvU(e), du = a.u - kx.u; kx = null;
  if (!GM || GM.mode !== "fg" || GM.fgRes) return;
  GM.aim = Math.abs(du) < 12 ? 0 : Math.max(-1, Math.min(1, du / (a.W * .22)));
  mgKick();
}, true);
addEventListener("pointercancel", () => { kx = null; }, true);

/* ================= Panels: Joker, Snap, Lob, Presse, Szenario-Ende, Draft, Duell ================= */
const _mgPanel = mgPanel;
mgPanel = function () {
  _mgPanel.apply(this, arguments);
  const P = $("mgPanel"), g = GM; if (!g || P.hidden) return;
  const m = g.mode;
  if (m === "start") {
    const j = joker(), row = P.querySelector(".mg-tm-row");
    const h = `<div class="mg-jk"><span>🧝 Wichtel-Joker für Saison ${tcg.lg.s}:</span>${j ? `<b>${j.ico} ${esc(j.n)}</b><small>${esc(j.d)}</small>` :
      JOKER.map(x => `<button type="button" class="op-b" data-x="jk" data-k="${x.k}" title="${esc(x.d)}">${x.ico} ${esc(x.n)}</button>`).join("") + `<small>Einmal je Saison wählen – gilt in allen Spielen.</small>`}</div>`;
    if (row) row.insertAdjacentHTML("afterend", h);
    const bt = P.querySelector('.mg-btns [data-a="go"]');
    if (bt && lgFoe()) bt.insertAdjacentHTML("afterend", `<button type="button" class="op-b" data-x="sim1" title="Ergebnis aus Team-Stärke und Zufall">⏭ Spiel simulieren</button><button type="button" class="op-b" data-x="simAll" title="Alle übrigen Spieltage dieser Saison">⏩ Saison simulieren <small>(${LG_GAMES - tcg.lg.md} Spiele)</small></button>`);
  } else if (m === "call") {
    const ch = P.querySelector(".mg-ch");
    if (ch && g.kind === "liga" && !g.snapX && g.clock > 20) ch.insertAdjacentHTML("beforeend", `<button type="button" class="mg-snapx" data-x="snap" title="Sieg: Spielgeld ×2 · Niederlage: halbes Spielgeld weg">⚡ Snap ×2</button>`);
    else if (ch && g.snapX) ch.insertAdjacentHTML("beforeend", `<span class="mg-snapon">⚡ Einsatz ×2</span>`);
    if (ch && g.xmode && g.xmode.sc) ch.insertAdjacentHTML("afterbegin", `<span class="mg-sztag">🎯 ${esc(g.xmode.sc.n)}</span>`);
  } else if (m === "team") {
    const btns = P.querySelector(".mg-btns"), lob = px.lob === TODAY;
    if (btns) btns.insertAdjacentHTML("afterbegin", `<button type="button" class="op-b" data-x="lob"${lob ? " disabled" : ""}>${lob ? "💬 Lob verteilt ✔" : "💬 Lob verteilen"}</button>`);
    const p = P.querySelector(".mg-chem"); if (p) p.insertAdjacentHTML("afterend", `<div class="mg-chem">😊 Laune: Siege heben sie, Niederlagen drücken sie (−2 bis +2 OVR). Einmal am Tag hilft ein Lob.${staff("mot") ? " 📣 Der Motivator verhindert schlechte Laune." : ""}</div>`);
  } else if (m === "end") endExtras(P, g);
};
function endExtras(P, g) {
  const card = P.querySelector(".mg-card"); if (!card) return;
  const btns = card.querySelector(".mg-btns");
  if (g.kind === "szen") {
    const s = g.xmode.sc, st = g.szRes || 0, rw = g.szPay || 0;
    card.innerHTML = `<h2 id="mgTitle">🎯 ${esc(s.n)}</h2><div class="sz-stars">${[1, 2, 3].map(i => `<i class="${i <= st ? "on" : ""}">★</i>`).join("")}</div>` +
      `<p>${st ? `Geschafft – mit ${mgClockTxt(g.clock)} auf der Uhr!` : "Nicht geschafft – die Uhr ist abgelaufen."} ${rw ? `<b>+${esc(eur(rw))}</b>` : st ? "(Bestwert heute schon erreicht)" : ""}</p>` +
      `<p class="sz-best">Heute bestes Ergebnis: ${"★".repeat(px.sz.best || 0)}${"☆".repeat(3 - (px.sz.best || 0))} · 3 Sterne: schnell punkten</p>` +
      `<div class="mg-btns"><button type="button" class="op-b cta2" data-x="szAgain">🔁 Nochmal</button>${g.lastTD && g.lastTD.length > 5 ? `<button type="button" class="op-b" data-x="replay">🎬 Replay</button>` : ""}<button type="button" class="op-b" data-a="close">Schließen</button></div>`;
    return;
  }
  if (g.kind === "draft") {
    const d = px.dr, cs = (d.picks || []).map(viewC).filter(Boolean);
    card.innerHTML = `<h2 id="mgTitle">${g.home > g.away ? "🏆 Draft-Sieg!" : "🎄 Draft-Spiel vorbei"}</h2><p>${esc(TEAM[myTeam].k)} ${g.home} : ${g.away} ${esc(g.foe.k)}${g.home > g.away ? " · <b>+200 €</b>" : ""}</p>` +
      (d.keep ? `<p>✔ Behalten: <b>${esc(d.keepN || "")}</b></p>` : `<p>Wähle <b>eine</b> Draft-Karte, die du behalten darfst:</p><div class="dr-keep">${cs.map((c, i) => `<button type="button" class="op-b" data-x="keep" data-i="${i}">${VAR[c.v].ico} ${esc(c.nm)} <small>${esc(c.p)} · OVR ${ovr(c)}</small></button>`).join("")}</div>`) +
      `<div class="mg-btns">${g.lastTD && g.lastTD.length > 5 ? `<button type="button" class="op-b" data-x="replay">🎬 Replay</button>` : ""}<button type="button" class="op-b cta2" data-a="close">Schließen</button></div>`;
    return;
  }
  if (g.kind === "ghost") {
    const o = g.xmode.gh, my = g.home - g.away, res = o ? (my > o.m ? "w" : my === o.m ? "t" : "l") : null;
    card.innerHTML = `<h2 id="mgTitle">👻 ${o ? (res === "w" ? "Duell gewonnen!" : res === "t" ? "Duell unentschieden" : "Duell verloren") : "Duell-Ergebnis"}</h2>` +
      `<p>Dein Ergebnis: <b>${g.home} : ${g.away}</b> (${my > 0 ? "+" : ""}${my})${o ? ` · ${esc(String(o.nk || "Freund").slice(0, 20))}: ${o.p} : ${o.p - o.m} (${o.m > 0 ? "+" : ""}${o.m})` : ""}${g.ghPay ? ` · <b>+${esc(eur(g.ghPay))}</b>` : ""}</p>` +
      `<p>Schick deinem Freund deinen Duell-Code – er spielt gegen deinen Score.</p>` +
      `<div class="mg-btns"><button type="button" class="op-b cta2" data-x="ghSend">📤 Duell-Code senden</button>${g.lastTD && g.lastTD.length > 5 ? `<button type="button" class="op-b" data-x="replay">🎬 Replay</button>` : ""}<button type="button" class="op-b" data-a="close">Schließen</button></div>`;
    return;
  }
  if (btns && g.lastTD && g.lastTD.length > 5) btns.insertAdjacentHTML("afterbegin", `<button type="button" class="op-b" data-x="replay">🎬 Replay</button>`);
  if (g.snapX && g.lr) card.querySelector("h2").insertAdjacentHTML("afterend", `<p class="mg-snapres">⚡ Snap: ${g.snapRes > 0 ? `Einsatz verdoppelt, +${esc(eur(g.snapRes))}` : g.snapRes < 0 ? `halbes Spielgeld verloren, −${esc(eur(-g.snapRes))}` : "Unentschieden – Einsatz zurück"}</p>`);
  if (g.kind === "liga" && g.lr && g.clock <= 0 && !g.press) {
    const w = g.lr.res === "w", q = w ? "Coach, was war heute der Schlüssel zum Sieg?" : g.lr.res === "t" ? "Ein Remis – sind Sie zufrieden?" : "Coach, was ist heute schiefgelaufen?";
    card.querySelector(".mg-stats").insertAdjacentHTML("afterend", `<div class="mg-press"><b>🎤 Pressekonferenz</b><p>„${esc(q)}“</p><div class="mg-pr">` +
      `<button type="button" class="op-b" data-x="press" data-k="team">🙏 „Das ganze Team war großartig.“<small>Laune +1 für alle</small></button>` +
      `<button type="button" class="op-b" data-x="press" data-k="boss">😎 „Wir sind einfach die Besten.“<small>${w ? "+" + esc(eur(Math.round(60 * g.L0.f))) : "Laune −1 für drei Spieler"}</small></button>` +
      `<button type="button" class="op-b" data-x="press" data-k="fun">😂 „Ich denke nur an Plätzchen.“<small>+40 Winterpass-Punkte</small></button></div></div>`);
  } else if (g.press) card.querySelector(".mg-stats").insertAdjacentHTML("afterend", `<div class="mg-press"><b>🎤 Pressekonferenz</b><p>${esc(g.press)}</p></div>`);
}
$("mgPanel").addEventListener("click", e => {
  const b = e.target.closest("button[data-x]"); if (!b || !GM) return;
  const k = b.dataset.x, g = GM;
  if (k === "jk") { if (joker()) return; px.jk = {s:tcg.lg.s, k:b.dataset.k}; save(); S.chime(1); haptic(20); mgPanel(); }
  else if (k === "snap") { if (g.kind !== "liga" || g.snapX) return; g.snapX = true; mgBan("⚡ SNAP!", "Sieg: Spielgeld ×2 · Niederlage: die Hälfte weg", "#ffd23f"); S.horn(); haptic([30, 30, 60]); mgPanel(); }
  else if (k === "lob") { if (px.lob === TODAY) return; px.lob = TODAY; const l = starters(g.lu).sort((a, c) => moodOf(a) - moodOf(c)).slice(0, 3); moodAdd(l, 1); toast(l.length ? `💬 Lob für ${l.map(c => c.nm).join(", ")} – Laune steigt!` : "💬 Erst eigene Spieler aufstellen!"); g.lu = lineup(); g.rt = teamRatings(g.lu); mgLineup(); mgPanel(); }
  else if (k === "press") {
    if (g.press) return; const w = g.lr && g.lr.res === "w", st = starters(g.lu);
    if (b.dataset.k === "team") { moodAdd(st, 1); g.press = "🙏 Die Mannschaft freut sich über dein Lob – Laune +1."; }
    else if (b.dataset.k === "boss") { if (w) { const v = Math.round(60 * g.L0.f); tcg.money += v; g.cash += v; saveTcg(); g.press = `😎 Die Sponsoren lieben es: +${eur(v)}.`; } else { moodAdd(st.sort(() => rnd() - .5).slice(0, 3), -1); g.press = "😎 Kam nicht gut an – drei Spieler sind beleidigt."; } }
    else { X.addXP(40, "Pressekonferenz"); g.press = "😂 Die Reporter lachen – +40 Winterpass-Punkte."; }
    S.chime(1); haptic(15); mgPanel();
  }
  else if (k === "replay") replay(g.lastTD, g);
  else if (k === "szAgain") szStart();
  else if (k === "keep") draftKeep(+b.dataset.i);
  else if (k === "ghSend") ghSend(g);
  else if (k === "sim1" || k === "simAll") simLeague(k === "simAll");
});

/* ================= Liga: Spiele und Saison simulieren ================= */
// Ergebnis aus Team-OVR gegen Gegner-OVR mit Zufall. Spielgeld: Sieg 30 %, Remis 12 % des Liga-Limits; Saisonprämie wie gespielt.
function simOne() {
  const foe = lgFoe(); if (!foe) return null;
  const L = lgL(), my = teamRatings(lineup()).all, pw = 1 / (1 + Math.pow(10, (foe.o - my) / 14)), x = rnd();
  let a = 20 + Math.floor(rnd() * 3) * 3, h;
  if (x < .05) h = a; else if (x < .05 + .95 * pw) h = a + 1 + Math.floor(rnd() * 14); else { h = Math.max(L.lead > 0 ? 20 - L.lead : 17, a - 1 - Math.floor(rnd() * 14)); if (h >= a) h = a - 1; }
  const res = lgResult(h, a, false); if (!res) return null;
  const pay = Math.round(L.cap * (res.res === "w" ? .3 : res.res === "t" ? .12 : 0));
  if (pay) { tcg.money += pay; saveTcg(); }
  return Object.assign(res, {pay, foeK:foe.k, L});
}
function simLeague(all) {
  if (!GM || GM.mode !== "start" || !lgFoe()) return;
  const out = [];
  do { const r = simOne(); if (!r) break; out.push(r); if (r.season) break; } while (all);
  if (!out.length) return;
  updMoney(); S[out.some(r => r.res === "w") ? "chime" : "thud"](1); haptic(20);
  const ss = out[out.length - 1].season, sum = out.reduce((s, r) => s + r.pay, 0), me = TEAM[myTeam] || {k:"DU"};
  const P = $("mgPanel");
  P.className = "mg-panel"; P.hidden = false;
  P.innerHTML = `<div class="mg-card"><h2 id="mgTitle">⏭ ${out.length === 1 ? "Spiel simuliert" : out.length + " Spiele simuliert"}</h2>` +
    `<div class="sim-list">${out.map(r => `<div class="sim-r ${r.res}"><span>Spieltag ${r.md}</span><b>${esc(me.k)} ${r.home} : ${r.away} ${esc(r.foeK)}</b><em>${r.res === "w" ? "Sieg" : r.res === "t" ? "Remis" : "Niederlage"}${r.pay ? " · +" + esc(eur(r.pay)) : ""}</em></div>`).join("")}</div>` +
    `<p>Spielgeld aus den simulierten Spielen: <b>+${esc(eur(sum))}</b> (fiktiv). Selbst spielen bringt mehr – und Zähler für Evolutionen und Winterpass.</p>` +
    (ss ? `<div class="lg-season ${ss.move > 0 || ss.champ ? "up" : ss.move < 0 ? "down" : ""}"><b>${ss.champ ? `👑 Meister der ${esc(LIGEN[ss.d0].n)}!` : ss.move > 0 ? `🎉 Aufstieg in die ${esc(LIGEN[ss.d0 + 1].n)}!` : ss.move < 0 ? `😬 Abstieg in die ${esc(LIGEN[ss.d0 - 1].n)}` : "Saison beendet"}</b>` +
      `<span>Platz ${ss.pl} von 8 in der ${esc(LIGEN[ss.d0].n)} · Saisonprämie +${esc(eur(ss.pay))}${ss.box ? ` · 📦 ${esc(BOX[ss.box].n)} gratis` : ""}</span></div>` : "") +
    `<div class="mg-btns">${ss && ss.box ? `<button type="button" class="op-b cta2" data-a="box" data-b="${ss.box}">📦 Box jetzt öffnen</button>` : ""}` +
    `<button type="button" class="op-b${ss && ss.box ? "" : " cta2"}" data-a="menu">📋 Zur Tabelle</button><button type="button" class="op-b" data-a="close">Schließen</button></div></div>`;
  if (ss && (ss.move > 0 || ss.champ)) { mgConfetti(220); if (!reduceMotion) rain(["🏆", "🎉", "⭐", "🏈"], 36, true); }
  setTimeout(() => { const b = P.querySelector(".cta2"); if (b) b.focus({preventScroll:true}); }, 0);
  try { Q.updDock(); } catch (e) {}
}

/* ================= Spielende: Snap, Laune, Zähler, Belohnungen ================= */
const _mgEnd = mgEnd;
mgEnd = function () {
  const g = GM; if (!g || g.mode === "end") return _mgEnd.apply(this, arguments);
  const kind = g.kind;
  _mgEnd.apply(this, arguments);
  const done = g.clock <= 0 || !!g.szRes, win = g.home > g.away;
  if (kind === "liga" && g.snapX && g.lr) {
    const r = g.lr.res; let d = 0;
    if (r === "w") d = g.cash; else if (r === "l") d = -Math.round(g.cash / 2);
    tcg.money = Math.max(0, tcg.money + d); g.cash += d; g.snapRes = d; saveTcg();
  }
  if (real(kind) && done) {
    inc("game"); if (win) inc("win"); if (g.st.stop) inc("stop", g.st.stop);
    if (!px.mgXP || px.mgXP.d !== TODAY) px.mgXP = {d:TODAY, n:0};
    const xp = Math.min(win ? 60 : 30, 360 - px.mgXP.n); if (xp > 0) { px.mgXP.n += xp; X.addXP(xp, win ? "Minispiel gewonnen" : "Minispiel gespielt"); }
    if (win && !g.tov && g.st.att + g.st.yds > 0 && kind !== "szen") px.sec.perf = px.sec.perf || TODAY;
    if (["liga", "train", "draft"].includes(kind)) { const st = starters(g.lu); if (win) moodAdd(st, 1); else if (g.home < g.away) moodAdd(st.sort(() => rnd() - .5).slice(0, 3), -1); }
    S[win ? "fanfare" : "whistle"](); haptic(win ? [40, 60, 40, 60, 120] : [60]);
  }
  if (kind === "szen") szFinish(g);
  if (kind === "draft") draftFinish(g);
  if (kind === "ghost") ghFinish(g);
  save(); try { Q.updDock(); } catch (e) {}
  mgPanel(); mgHud();
};
const _mgHud = mgHud;
mgHud = function () {
  _mgHud.apply(this, arguments);
  if (!GM) return;
  const c = $("mgCash"), v = GM.cash;
  if (GM.hudCash !== undefined && v > GM.hudCash && !reduceMotion) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
  GM.hudCash = v;
  if (GM.snapX && !c.querySelector(".snapx")) c.insertAdjacentHTML("beforeend", ` <small class="snapx">⚡×2</small>`);
};
const _mgTile = mgTile;
mgTile = function (s, c, sel) {
  let h = _mgTile.apply(this, arguments);
  const sk = skill(c), m = moodOf(c), add = (sk ? " " + sk[0] : "") + (m ? " " + MOOD_ICO[m] : "");
  return add ? h.replace("</em>", add + "</em>") : h;
};

/* ================= Replay: die letzten Sekunden bis zum Touchdown ================= */
let rpDlg = null;
function replay(fr, g) {
  if (!fr || fr.length < 5) return;
  if (!rpDlg) { rpDlg = document.createElement("div"); rpDlg.className = "rp"; rpDlg.innerHTML = `<div class="rp-box"><b>🎬 Touchdown-Replay</b><canvas width="640" height="360" aria-label="Replay des Touchdowns"></canvas><div class="mg-btns"><button type="button" class="op-b" data-r="again">↺ Nochmal</button><button type="button" class="op-b cta2" data-r="share">📸 Teilen</button><button type="button" class="op-b" data-r="close">Schließen</button></div></div>`; $("mg").appendChild(rpDlg); }
  const cv = rpDlg.querySelector("canvas"), x = cv.getContext("2d"), W = cv.width, H = cv.height;
  const t1 = (TEAM[myTeam] || {c1:"#c8202b", c2:"#fff"}), t2 = g.foe.c || "#2b6f9e";
  const minX = Math.min(...fr.map(f => Math.min(...f.o.map(p => p[0])))) - 4, x0 = Math.max(-10, Math.min(minX, 70)), x1 = 112;
  const sx = v => (v - x0) / (x1 - x0) * W, sy = v => v / FW * (H - 40) + 20;
  const draw = (i, last) => {
    const f = fr[Math.min(i, fr.length - 1)];
    x.fillStyle = "#1d5c2e"; x.fillRect(0, 0, W, H);
    for (let y = Math.ceil(x0 / 5) * 5; y <= 100; y += 5) { x.strokeStyle = y % 10 ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.4)"; x.lineWidth = 2; x.beginPath(); x.moveTo(sx(y), 20); x.lineTo(sx(y), H - 20); x.stroke(); }
    x.fillStyle = t1.c1; x.globalAlpha = .55; x.fillRect(sx(100), 20, sx(110) - sx(100), H - 40); x.globalAlpha = 1;
    x.fillStyle = "#fff"; x.font = "800 22px Segoe UI,Arial,sans-serif"; x.textAlign = "center"; x.fillText("TD", sx(105), H / 2 + 8);
    f.d.forEach(p => { x.fillStyle = t2; x.beginPath(); x.arc(sx(p[0]), sy(p[1]), 7, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.stroke(); });
    f.o.forEach((p, k) => { x.fillStyle = t1.c1; x.beginPath(); x.arc(sx(p[0]), sy(p[1]), k === f.c ? 9 : 7, 0, 7); x.fill(); x.strokeStyle = k === f.c ? "#ffd23f" : t1.c2; x.lineWidth = k === f.c ? 3 : 1.5; x.stroke(); });
    x.fillStyle = "#8b4a22"; x.beginPath(); x.ellipse(sx(f.b[0]), sy(f.b[1]) - f.b[2] * 30, 6, 4, 0, 0, 7); x.fill();
    x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(0, 0, W, 20); x.fillStyle = "#ffd75e"; x.font = "700 13px Segoe UI,Arial,sans-serif"; x.textAlign = "left";
    x.fillText(`🏈 ${t1.k || ""} ${g.home} : ${g.away} ${g.foe.k} · Football-Adventskalender`, 8, 15);
    if (last) { x.fillStyle = "#ffd23f"; x.font = "900 54px Segoe UI,Arial,sans-serif"; x.textAlign = "center"; x.strokeStyle = "#000"; x.lineWidth = 6; x.strokeText("TOUCHDOWN!", W / 2, H / 2); x.fillText("TOUCHDOWN!", W / 2, H / 2); }
  };
  let i = 0, raf = 0, lt = 0;
  const play = () => { cancelAnimationFrame(raf); i = 0; lt = 0; const step = ts => { if (!rpDlg.classList.contains("show")) return; if (!lt) lt = ts; i = Math.floor((ts - lt) / 1000 * 12); draw(i, i >= fr.length); if (i < fr.length + 18) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  rpDlg.onclick = async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.r === "close") { rpDlg.classList.remove("show"); cancelAnimationFrame(raf); }
    else if (b.dataset.r === "again") play();
    else if (b.dataset.r === "share") {
      draw(fr.length, true);
      cv.toBlob(async bl => {
        if (!bl) return; const file = new File([bl], "touchdown.png", {type:"image/png"});
        if (navigator.canShare && navigator.canShare({files:[file]})) { try { await navigator.share({files:[file], text:"🏈 Mein Touchdown im Football-Adventskalender!"}); return; } catch (er) { if (er && er.name === "AbortError") return; } }
        const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "touchdown.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/png");
    }
  };
  rpDlg.classList.add("show"); if (reduceMotion) draw(fr.length, true); else play();
}

/* ================= Tages-Szenario ================= */
const SCEN = [
  {n:"Zwei-Minuten-Drill", d:"Ab dem eigenen 25er, 4 Punkte hinten.", los:25, clock:80, home:17, away:21, to:2},
  {n:"Rote Zone", d:"Am gegnerischen 12er, 3 Punkte hinten – ein Field Goal gleicht nur aus, du brauchst den Touchdown.", los:88, fd:100, clock:26, home:14, away:17, to:1},
  {n:"Vierter Versuch", d:"4th & 3 an der Mittellinie, 4 Punkte hinten.", los:50, down:4, fd:53, clock:45, home:20, away:24, to:1},
  {n:"Tief in der eigenen Hälfte", d:"Am eigenen 8er, 2 Punkte hinten – ein Field Goal reicht.", los:8, clock:62, home:10, away:12, to:3},
  {n:"Schneesturm-Finale", d:"Gegnerische Hälfte, 1 Punkt hinten, keine Auszeiten.", los:58, clock:34, home:23, away:24, to:0},
  {n:"Weihnachtswunder", d:"Eigener 30er, 6 Punkte hinten – nur ein Touchdown hilft.", los:30, clock:70, home:21, away:27, to:2},
  {n:"Rentier-Rakete", d:"Eigener 40er, 3 Punkte hinten, nur 25 Sekunden.", los:40, clock:25, home:14, away:17, to:1}
];
const scen = () => SCEN[Math.floor(prng(hashStr("szen" + TODAY))() * SCEN.length)];
const szSt = () => { if (!px.sz || px.sz.d !== TODAY) px.sz = {d:TODAY, best:0, n:0}; return px.sz; };
function szStart() {
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  X.closeAll();
  if (!$("mg").classList.contains("show")) openMg();
  const s = scen(); nextMode = {kind:"szen", sc:s};
  mgNew("train"); szSt().n++; save();
  mgCtl(); $("mgCom").textContent = ""; mgCom(`🎯 Szenario „${s.n}“: ${s.d} Geh in Führung – je schneller, desto mehr Sterne!`);
  mgBan("🎯 " + s.n.toUpperCase(), `${mgClockTxt(s.clock)} auf der Uhr · ${s.home}:${s.away}`, "#4da3ff");
}
function szFinish(g) {
  const z = szSt(), st = g.szRes || 0;
  if (st > z.best) { const pay = (st - z.best) * 60; z.best = st; tcg.money += pay; saveTcg(); g.szPay = pay; if (!z.cnt) { z.cnt = 1; inc("szen"); } }
  save();
}
X.szShare = () => { const z = px.sz; return z && z.d === TODAY && z.n ? `🎯 Szenario ${"★".repeat(z.best)}${"☆".repeat(3 - z.best)}` : ""; };
X.heuteTiles.push({k:"szen", ord:4, ico:"🎯", n:"Szenario des Tages", st:() => { const z = szSt(); return z.best >= 3 ? {t:"✔ ★★★"} : z.n ? {t:`${"★".repeat(z.best)}${"☆".repeat(3 - z.best)} · nochmal?`, r:z.best ? 0 : 1} : {t:scen().n, r:1}; }, open:szStart});

/* ================= Weihnachts-Draft ================= */
const DR_SLOTS = ["QB", "RB", "WR1", "WR2", "WR3", "TE", "OL3", "DL1", "LB", "CB1", "S"];
const drSt = () => { if (!px.dr || px.dr.d !== TODAY) px.dr = {d:TODAY, picks:[], opts:null}; return px.dr; };
const viewC = a => { const c = X.unpackC(a, "allpro"); if (c) tcg.id--; return c; };
function drOpts() {
  const d = drSt(), i = d.picks.length; if (i >= DR_SLOTS.length) return null;
  if (!d.opts) {
    const s = SLOTS.find(x => x.id === DR_SLOTS[i]), id0 = tcg.id, r = prng(hashStr("draft" + TODAY + "|" + i + "|" + (myTeam || "")));
    const seen = new Set(), o = [];
    for (let t = 0; t < 20 && o.length < 3; t++) {
      const pos = s.pos[Math.floor(r() * s.pos.length)], cand = [];
      TEAMS.forEach(tm => tm.pl.forEach(pl => { if (pl.p === pos && pl.t >= 3) cand.push([tm, pl]); }));
      if (!cand.length) continue;
      const [tm, pl] = cand[Math.floor(r() * cand.length)]; if (seen.has(tm.k + pl.n)) continue; seen.add(tm.k + pl.n);
      const vk = r() < .12 ? "gold" : r() < .3 ? "green" : r() < .55 ? "refr" : "basis";
      o.push(X.packC(X.mkCard(tm, pl, vk, "allpro")));
    }
    tcg.id = id0; d.opts = o; save();
  }
  return d.opts;
}
let drDlg = null;
function draftOpen() {
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  if (!drDlg) {
    drDlg = Q.makeDlg("draftDlg", "Weihnachts-Draft"); drDlg.classList.add("xdlg");
    drDlg.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.hasAttribute("data-close")) return;
      const d = drSt();
      if (b.dataset.pk !== undefined) { const o = drOpts(); if (!o) return; d.picks.push(o[+b.dataset.pk]); d.opts = null; save(); S.flip(); haptic(15); draftRender(); }
      else if (b.dataset.a === "play") draftPlay();
    });
  }
  draftRender(); Q.openDlg(drDlg);
}
function draftRender() {
  const d = drSt(), o = drOpts(), i = d.picks.length;
  let h = `<h2>🎄 Weihnachts-Draft</h2><p class="gsub">Wähle 11-mal einen von drei Stars, dann spielst du mit diesem Team ein Comeback-Spiel. Sieg: 200 €. Eine Karte darfst du immer behalten. Einmal am Tag.</p>`;
  h += `<div class="dr-bar">${DR_SLOTS.map((s, k) => `<span class="${k < i ? "on" : k === i ? "cur" : ""}">${esc(s.replace(/\d/, ""))}</span>`).join("")}</div>`;
  if (d.res) h += `<div class="gsec"><h3>✔ Heute gedraftet</h3><p>${esc(d.res)}</p></div>`;
  else if (o) {
    const s = SLOTS.find(x => x.id === DR_SLOTS[i]);
    h += `<h3 class="ksh">Pick ${i + 1}/11 · ${esc(s.n)}</h3><div class="dr-opts">${o.map((a, k) => { const c = viewC(a); return c ? `<button type="button" class="dr-o" data-pk="${k}"><span class="mini" style="--mk:.36"><span class="mini-in">${cardHTML(c)}</span></span><b>${esc(c.nm)}</b><small>${esc(c.t)} · OVR ${ovr(c)}${skill(c) ? " · " + skill(c)[0] : ""}</small></button>` : ""; }).join("")}</div>`;
  } else {
    const cs = d.picks.map(viewC).filter(Boolean), avg = Math.round(cs.reduce((s, c) => s + ovr(c), 0) / (cs.length || 1));
    h += `<div class="gsec"><h3>🏈 Dein Draft-Team · Ø OVR ${avg}</h3><p>${cs.map(c => `${esc(c.p)} ${esc(c.nm)} (${ovr(c)})`).join(" · ")}</p><div class="grow"><button type="button" class="gcta gold" data-a="play">▶ Draft-Spiel starten</button></div><p style="margin-top:6px;font-size:.8rem">Die übrigen Positionen kommen aus deiner Aufstellung.</p></div>`;
  }
  X.view(drDlg, h);
}
function draftPlay() {
  const d = drSt(); if (d.res || d.picks.length < DR_SLOTS.length) return;
  const lu = lineup(); DR_SLOTS.forEach((s, i) => { const c = viewC(d.picks[i]); if (c) lu[s] = c; });
  X.closeAll(); if (!$("mg").classList.contains("show")) openMg();
  nextMode = {kind:"draft", lu}; mgNew("train"); d.n = (d.n || 0) + 1; save();
  mgCtl(); $("mgCom").textContent = ""; mgCom(`🎄 Draft-Spiel! Team-OVR ${GM.rt.all} gegen ${GM.foe.n}. Dreh das Spiel!`);
}
function draftFinish(g) {
  const d = drSt(), win = g.home > g.away && g.clock <= 0;
  if (d.res) return;
  d.res = `${g.home}:${g.away} gegen ${g.foe.n}${win ? " – Sieg, +200 €" : ""}`;
  if (win) { tcg.money += 200; saveTcg(); inc("draftw"); }
  save();
}
function draftKeep(i) {
  const d = drSt(); if (d.keep || !d.picks[i]) return;
  const c = X.unpackC(d.picks[i], "allpro"); if (!c) return;
  d.keep = 1; d.keepN = c.nm; save(); X.giveCards([c]); flushMsgs(); S.fanfare(); haptic([30, 40, 30]);
  toast(`🎄 ${c.nm} gehört jetzt dir!`); mgPanel();
}
X.heuteTiles.push({k:"draft", ord:5, ico:"🎄", n:"Weihnachts-Draft", st:() => { const d = drSt(); return d.res ? {t:d.keep ? "✔ morgen wieder" : "Karte behalten!", r:d.keep ? 0 : 1} : {t:d.picks.length ? `Pick ${d.picks.length + 1}/11` : "11 Picks warten", r:1}; },
  open:() => { const d = drSt(); if (d.res && !d.keep) { const cs = d.picks.map(viewC).filter(Boolean); X.closeAll(); draftKeepDlg(cs); } else { X.closeAll(); draftOpen(); } }});
function draftKeepDlg(cs) {
  if (!drDlg) draftOpen(); else Q.openDlg(drDlg);
  X.view(drDlg, `<h2>🎄 Karte behalten</h2><p class="gsub">Welche Draft-Karte willst du behalten?</p><div class="dr-opts">${cs.map((c, i) => `<button type="button" class="dr-o" data-keep="${i}"><span class="mini" style="--mk:.36"><span class="mini-in">${cardHTML(c)}</span></span><b>${esc(c.nm)}</b><small>${esc(c.t)} · OVR ${ovr(c)}</small></button>`).join("")}</div>`);
  drDlg.querySelectorAll("[data-keep]").forEach(b => b.addEventListener("click", () => { draftKeep(+b.dataset.keep); Q.closeDlg(drDlg); }));
}

/* ================= Geister-Duell ================= */
const ghCode = g => "AKT1-" + Q.b64url(JSON.stringify({k:"h", id:Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3), nk:Q.app.nick || "Ein Freund", t:myTeam, pw:g.rt.all, p:g.home, m:g.home - g.away}));
async function ghSend(g) {
  const code = ghCode(g), my = g.home - g.away, t = `👻 Geister-Duell: Ich habe ${g.home}:${g.away} (${my > 0 ? "+" : ""}${my}) geschafft – schlägst du das? Code im Football-Adventskalender unter Klub → Freunde einfügen:\n${code}`;
  if (navigator.share) { try { await navigator.share({text:t}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const ok = await Q.copyText(t); toast(ok ? "📋 Duell-Code kopiert – schick ihn deinem Freund!" : "Kopieren nicht möglich.", 3000);
}
function ghStart(o) {
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  const tm = o && TEAM[o.t];
  X.closeAll(); if (!$("mg").classList.contains("show")) openMg();
  nextMode = {kind:"ghost", gh:o || null, foe:tm ? {k:tm.k, n:tm.n + " (" + String(o.nk || "Freund").slice(0, 16) + ")", c:tm.c1, o:Math.max(40, Math.min(99, +o.pw || 70))} : null};
  mgNew("train"); mgCtl(); $("mgCom").textContent = "";
  mgCom(o ? `👻 Geister-Duell gegen ${String(o.nk || "deinen Freund").slice(0, 20)}: Schlag ${o.m > 0 ? "+" : ""}${o.m} Punkte Differenz!` : "👻 Geister-Duell: Spiel so gut du kannst – danach schickst du deinen Score.");
}
function ghFinish(g) {
  const o = g.xmode.gh; if (!o || g.clock > 0) return;
  const my = g.home - g.away, key = "h:" + o.id;
  if (my > o.m && !px.redeem.includes(key)) { px.redeem.push(key); tcg.money += 150; saveTcg(); g.ghPay = 150; inc("ghost"); }
  save();
}
X.ghostHtml = () => `<div class="gsec"><h3>👻 Geister-Duell</h3><p>Spiel ein Duell-Spiel und schick deinen Score als Code. Dein Freund spielt gegen dein Ergebnis – wer die bessere Punktdifferenz holt, gewinnt (150 € je gewonnenem Duell).</p><div class="grow"><button type="button" class="gcta dark" data-gh="new">👻 Duell starten</button></div></div>`;
X.ghostIn = o => {
  const fn = esc(String(o.nk || "Freund").slice(0, 20)), done = px.redeem.includes("h:" + o.id);
  return `<p class="gmsg">👻 ${fn} fordert dich heraus: ${+o.p || 0} : ${(+o.p || 0) - (+o.m || 0)} (${o.m > 0 ? "+" : ""}${+o.m || 0}) mit ${esc((TEAM[o.t] || {n:"?"}).n)}, OVR ${+o.pw || "?"}${done ? " · schon gewonnen" : ""}</p><div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" data-gh="play">▶ Duell spielen</button></div>`;
};
let ghPending = null;
X.ghostSet = o => { ghPending = o; };
X.ghostClick = b => { if (b.dataset.gh === "new") { ghStart(null); return true; } if (b.dataset.gh === "play" && ghPending) { const o = ghPending; ghPending = null; ghStart({...o, m:+o.m || 0, p:+o.p || 0}); return true; } return false; };

/* ================= Erfolge ================= */
X.ach([
  ["td25", "🏈", "Touchdown-Maschine", "25 Touchdowns im Minispiel", () => X.ctr("td"), 25, 500],
  ["szen3", "🎯", "Szenario-Profi", "Ein Tages-Szenario mit 3 Sternen", () => (px.sz && px.sz.best) || 0, 3, 300],
  ["ghost1", "👻", "Geisterjäger", "Ein Geister-Duell gewonnen", () => X.ctr("ghost"), 1, 300]
]);
}
