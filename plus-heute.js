/* Football-Adventskalender 2026 – Plus-Paket, „Heute“
   Orakel, Glücks-Truhe, Wunder-Wahl, Tagesrätsel, Serien-Joker, Meilenstein-Geschenke, Winterpass, Weihnachts-Tippspiel,
   Bescherung (24.12.), Silvester-Event, spoilerfreie Tagesbilanz, Stadion-Intro. */
{
const Q = window.G26, X = window.X26, px = X.px, save = X.save, TODAY = X.TODAY, S = Q.S, haptic = Q.haptic;
["chest", "wp", "qz", "tipp", "bes", "sil"].forEach(k => { if (!px[k] || typeof px[k] !== "object") px[k] = {}; });
const dlg = Q.makeDlg("heuteDlg", "Heute");
dlg.classList.add("xdlg");
let cur = "home";
const back = `<button type="button" class="hback" data-v="home">‹ Heute</button>`;
const dayN = () => +TODAY.slice(8, 10), monN = () => +TODAY.slice(5, 7);
const dLab = new Date(+TODAY.slice(0, 4), monN() - 1, dayN()).toLocaleDateString("de-DE", {weekday:"long", day:"numeric", month:"long"});

/* ================= Orakel ================= */
const MOODS = [
  {k:"luck", ico:"🍀", n:"Glückstag", d:"Die Glücks-Truhe steigt heute leichter auf (+12 %)."},
  {k:"wind", ico:"🌬️", n:"Windtag", d:"Starker Wind bei Field Goals – dafür +50 % Spielgeld für jedes Field Goal."},
  {k:"tail", ico:"🚀", n:"Rückenwind", d:"Im Minispiel gibt es heute 25 % weniger Interceptions."},
  {k:"cash", ico:"💶", n:"Geldregen", d:"Das Spielgeld aus der Glücks-Truhe zählt heute doppelt."},
  {k:"snow", ico:"❄️", n:"Schneetreiben", d:"Rutschiger Rasen: Jukes gelingen heute öfter (+12 %)."},
  {k:"elf", ico:"🧝", n:"Wichtel-Laune", d:"Die Wunder-Wahl zeigt heute eine Karte mehr."}
];
const SAYS = ["Der Wichtel hat in den Schnee geschaut und sagt:", "Die Glaskugel über dem Kamin flackert:", "Coach Weihnachtsmann flüstert:", "Das Rentier-Orakel scharrt dreimal:", "Aus dem Lebkuchen-Horoskop:"];
const mood = () => MOODS[Math.floor(prng(hashStr("orakel" + TODAY))() * MOODS.length)];
X.mood = () => mood().k;

/* ================= Serien-Joker ================= */
const dayIso = off => { const d = new Date(+TODAY.slice(0, 4), monN() - 1, dayN()); d.setDate(d.getDate() + off); return isoDay(d); };
function freezeCheck() {
  const days = Q.app.days, set = new Set(days);
  let miss = 0; while (miss < 3 && !set.has(dayIso(-1 - miss))) miss++;
  if (miss >= 1 && miss <= 2 && set.has(dayIso(-1 - miss)) && px.fz >= miss) {
    for (let i = 1; i <= miss; i++) days.push(dayIso(-i));
    px.fz -= miss; px.fzUsed.push(TODAY); Q.saveApp(); save();
    setTimeout(() => toast(`❄️ ${miss === 1 ? "Ein Glühwein-Joker hat" : "Zwei Glühwein-Joker haben"} deine Serie gerettet! 🔥 ${Q.streak()} Tage`, 4200), 1800);
  }
  const s = Q.streak();
  if (s >= 7 && s % 7 === 0 && px.fzGot !== TODAY && px.fz < 2) { px.fz++; px.fzGot = TODAY; save(); setTimeout(() => toast(`❄️ ${s} Tage in Folge! Du bekommst einen Glühwein-Joker (${px.fz}/2). Er rettet einen vergessenen Tag.`, 4200), 2600); }
}

/* ================= Glücks-Truhe (statt fester Tagesbonus) ================= */
const UP = [.55, .45, .35, .25], CH_TAPS = 4;
const CH_REW = [null, {m:50}, {m:90}, {m:60, p:"rookie"}, {m:120, p:"pro"}, {m:300, star:true}];
// Gekaufte Truhen: größere Belohnungen auf jeder Stufe (Preis ≈ 90 % des Durchschnittsinhalts)
const CH_REW_B = [null, {m:1500}, {m:3000}, {m:5000, p:"allpro"}, {m:9000, p:"hof"}, {m:300, star:true}];
const rewT = () => buyMode() ? CH_REW_B : CH_REW;
const cashX = () => !buyMode() && mood().k === "cash" ? 2 : 1;
const CH_N = ["", "Holzkiste", "Silbertruhe", "Goldtruhe", "Platintruhe", "Polarlicht-Truhe"];
const dayChest = () => { if (px.chest.d !== TODAY) px.chest = {d:TODAY, s:1, t:0, done:0}; return px.chest; };
const dayReady = () => tcg.daily !== TODAY && !dayChest().done;
// Gekaufte Truhen (Shop): gleiches Antippen wie die tägliche Truhe, beliebig oft
let chSrc = "day";
const buyMode = () => chSrc === "buy" && !!px.chB;
const chest = () => buyMode() ? px.chB : dayChest();
const chestReady = () => buyMode() ? !px.chB.done : dayReady();
const CH_SHOP = [
  {k:"c1", s:1, n:"Glücks-Truhe", price:15900, d:"Startet als Holzkiste ★"},
  {k:"c3", s:3, n:"Gold-Glücks-Truhe", price:175000, d:"Startet als Goldtruhe ★★★ · jede 3. wird Polarlicht"},
  {k:"c4", s:4, n:"Platin-Glücks-Truhe", price:349000, d:"Startet als Platintruhe ★★★★ · 2 von 3 werden Polarlicht"}
];
const chPrice = o => Math.round(o.price * (X.staffHas && X.staffHas("spar") ? .9 : 1));
function chestBuy(k) {
  const o = CH_SHOP.find(x => x.k === k); if (!o) return;
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  if (px.chB && !px.chB.done) { toast("Öffne zuerst deine gekaufte Truhe. 🎁"); chSrc = "buy"; $("shop").classList.remove("show"); open("chest"); return; }
  const pr = chPrice(o); if (tcg.money < pr) { toast(`Dafür fehlen noch ${eur(pr - tcg.money)}.`, 3000); return; }
  tcg.money -= pr; saveTcg(); updMoney();
  px.chB = {s:o.s, t:0, done:0, k:o.k}; save(); X.inc("chestBuy");
  S.coin(); haptic(20); chSrc = "buy"; $("shop").classList.remove("show"); open("chest");
}
window.chestShop = function () {
  const pend = px.chB && !px.chB.done;
  return `<div class="pkc chk"><div class="shp-w"><div class="chest s1 shopch"><span class="ch-i">🎁</span><span class="ch-n">Tägliche Truhe</span></div></div>` +
    `<h3>Tägliche Truhe</h3><p>Jeden Tag gratis · 4-mal tippen, jeder Tipper kann die Truhe aufwerten · bei 5 ★ ein 5-Sterne-Spieler 1/1</p>` +
    `<button type="button" class="buy${dayReady() ? " free" : ""}" data-ck="day"${dayReady() ? "" : ` aria-disabled="true"`}>${dayReady() ? "🎁 Gratis öffnen" : "✔ morgen wieder"}</button></div>` +
    CH_SHOP.map(o => `<div class="pkc chk"><div class="shp-w"><div class="chest s${o.s} shopch"><span class="ch-i">🎁</span><span class="ch-n">${esc(CH_N[o.s])}</span>` +
      `<span class="ch-st">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= o.s ? "on" : ""}">★</i>`).join("")}</span></div></div>` +
      `<h3>${esc(o.n)}</h3><p>${esc(o.d)} · 4 Tipper zum Aufwerten<br>${o.s <= 2 ? "★★ 3.000 € · " : ""}★★★ 5.000 € + All-Pro-Pack · ★★★★ 9.000 € + HoF-Pack<br>★★★★★ 🌟 5-Sterne-Spieler als Einzelstück 1/1</p>` +
      `<button type="button" class="buy" data-ck="${o.k}" id="buy-${o.k}">${pend ? "🎁 Erst offene Truhe öffnen" : "Kaufen · " + eur(chPrice(o))}</button></div>`).join("");
};
addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ck]"); if (!b) return;
  if (b.dataset.ck === "day") { if (!dayReady()) return; chSrc = "day"; $("shop").classList.remove("show"); open("chest"); } else chestBuy(b.dataset.ck); });
function chestTap() {
  const c = chest(); if (c.done || c.t >= CH_TAPS) return;
  c.t++;
  const p = c.s < 5 ? UP[c.s - 1] + (mood().k === "luck" ? .12 : 0) + (X.staffHas && X.staffHas("scout") ? .05 : 0) : 0, up = c.s < 5 && rnd() < p;
  if (up) { c.s++; S.chime(Math.min(3, c.s - 2)); haptic([30, 40, 30]); } else { S.thud(); haptic(15); }
  save(); render("chest");
  const b = dlg.querySelector(".chest"); if (b) { b.classList.add(up ? "up" : "no"); }
}
function chestOpen() {
  const bought = buyMode(), c = chest(); if (c.done || c.t < CH_TAPS || (!bought && tcg.daily === TODAY)) return;
  c.done = 1; if (!bought) tcg.daily = TODAY; save(); saveTcg();
  const r = rewT()[c.s], m = r.m * cashX();
  tcg.money += m; saveTcg(); updMoney();
  X.inc("chest"); if (c.s === 5) X.inc("chest5"); X.addXP(20 + c.s * 5, "Glücks-Truhe");
  toast(`${"★".repeat(c.s)} ${CH_N[c.s]}: +${eur(m)}${r.p ? " und ein " + PACK[r.p].n + (r.hit ? " mit Hit-Garantie" : "") : r.star ? " und ein 5-Sterne-Spieler 1/1!" : ""}`, 3200);
  if (c.s >= 4 && !reduceMotion) rain(["⭐", "✨", "🎁"], 24, false);
  if (r.p) setTimeout(() => X.openFreePack(r.p, `${CH_N[c.s]}: ${PACK[r.p].n}`, {hit:r.hit, back:() => bought ? reShop() : open("home")}), 900);
  else if (r.star) { const sc = starCard(); render("chest"); setTimeout(() => { X.closeAll(); X.walkout(sc, () => { zoomCard(sc); }); }, 900); }
  else if (bought) render("chest");
  else render("home");
  Q.updDock();
}
// 5 Sterne: ein 5-Sterne-Spieler als Einzelstück 1/1 – mit Chance auf Autogramm (Patch) oder Trikot-Relic
const STAR_ODDS = [["one", .18], ["relsf", .18], ["sf", .64]];
function starCard() {
  const tm = pick(TEAMS.filter(t => t.pl.some(p => p.t >= 5)), t => t.k === myTeam ? TEAM_BOOST : 1), pl = pick(tm.pl.filter(p => p.t >= 5), () => 1);
  let r = rnd(), vk = "sf"; for (const [k, w] of STAR_ODDS) { if (r < w) { vk = k; break; } r -= w; }
  const c = X.mkCard(tm, pl, vk, "hof"); c.ch = 1; X.giveCards([c], "🌌 Polarlicht-Truhe"); flushMsgs(); px.sec.star5 = px.sec.star5 || TODAY; save();
  if (!reduceMotion) rain(["🌟", "✨", "👑"], 40, false); S.fanfare(); haptic([40, 60, 40, 60, 120]);
  return c;
}
function reShop() { X.closeAll(); openShop(); shSub = "chests"; setTab("Packs"); }
addEventListener("click", e => { if (e.target.closest && e.target.closest("#shDaily")) { e.stopImmediatePropagation(); e.preventDefault(); $("shop").classList.remove("show"); chSrc = "day"; open("chest"); } }, true);
const _updMoney = updMoney;
updMoney = function () { const r = _updMoney.apply(this, arguments); const d = $("shDaily"); if (d && dayReady()) d.textContent = "🎁 Glücks-Truhe öffnen";
  CH_SHOP.forEach(o => { const b = $("buy-" + o.k); if (b) b.classList.toggle("poor", tcg.money < chPrice(o)); }); return r; };

/* ================= Wunder-Wahl ================= */
const wpN = () => 5 + (mood().k === "elf" ? 1 : 0) + (X.staffHas && X.staffHas("scout") ? 1 : 0);
const wp = () => { if (px.wp.d !== TODAY) px.wp = {d:TODAY, ph:"", c:[], o:[], pick:-1}; return px.wp; };
function wpStart() {
  const w = wp(); if (w.ph) return;
  w.c = Array.from({length:wpN()}, () => X.randCard("pro")); w.o = w.c.map((_, i) => i); w.ph = "show"; save(); saveTcg();
  render("wonder"); S.whoosh();
  setTimeout(() => { if (cur !== "wonder" || wp().ph !== "show") return; const g = dlg.querySelector(".wpg"); if (g) g.classList.add("flip"); S.flip();
    setTimeout(() => { const ww = wp(); if (ww.ph !== "show") return; ww.o.sort(() => rnd() - .5); ww.ph = "pick"; save(); if (cur === "wonder") { render("wonder"); const g2 = dlg.querySelector(".wpg"); if (g2 && !reduceMotion) g2.classList.add("shuf"); S.whoosh(); } }, 700);
  }, reduceMotion ? 900 : 2600);
}
function wpPick(i) {
  const w = wp(); if (w.ph !== "pick") return;
  w.pick = i; w.ph = "done"; save();
  const c = w.c[i]; X.giveCards([c]); X.addXP(15); X.inc("wonder");
  if (c.val >= Math.max(...w.c.map(x => x.val))) { px.sec.wpBest = px.sec.wpBest || TODAY; save(); }
  S.flip(); setTimeout(() => S.chime(isHit(c) ? 2 : 0), 300); haptic(20);
  render("wonder"); flushMsgs(); Q.updDock();
}
const mini = (c, k) => `<span class="mini" style="--mk:${k}"><span class="mini-in">${cardHTML(c)}</span></span>`;

/* ================= Tagesrätsel ================= */
const ALLP = []; TEAMS.forEach(t => t.pl.forEach(p => ALLP.push({t, p, key:t.k + "|" + p.n})));
const UNIT = p => ["QB", "RB", "WR", "TE", "OT", "OL"].includes(p) ? "o" : p === "K" ? "k" : "d";
const qzTarget = () => { const pool = ALLP.filter(x => x.p.t >= 3); return pool[Math.floor(prng(hashStr("quiz" + TODAY))() * pool.length)]; };
const qz = () => { if (px.qz.d !== TODAY) px.qz = {d:TODAY, g:[], done:0, win:0}; return px.qz; };
const conf = d => d.split(" ")[0];
function qzCells(x, tg) {
  return [
    [x.t.k, x.t === tg.t ? "g" : x.t.d === tg.t.d ? "y" : "n"],
    [x.t.d.replace("AFC ", "A·").replace("NFC ", "N·"), x.t.d === tg.t.d ? "g" : conf(x.t.d) === conf(tg.t.d) ? "y" : "n"],
    [x.p.p, x.p.p === tg.p.p ? "g" : UNIT(x.p.p) === UNIT(tg.p.p) ? "y" : "n"],
    ["★".repeat(x.p.t), x.p.t === tg.p.t ? "g" : tg.p.t > x.p.t ? "u" : "d"]
  ];
}
const EMO = {g:"🟩", y:"🟨", n:"⬛", u:"⬆️", d:"⬇️"};
function qzGuess(key) {
  const q = qz(); if (q.done || q.g.includes(key)) return;
  const x = ALLP.find(a => a.key === key); if (!x) return;
  q.g.push(key); const tg = qzTarget();
  if (key === tg.key) {
    q.done = 1; q.win = q.g.length; const m = 60 + 20 * (6 - q.g.length);
    tcg.money += m; saveTcg(); updMoney(); X.inc("quiz"); X.addXP(40, "Tagesrätsel gelöst");
    if (q.g.length === 1) { px.sec.qz1 = px.sec.qz1 || TODAY; }
    S.fanfare(); haptic([30, 50, 30]); if (!reduceMotion) rain(["🟩", "🏈", "⭐"], 26, false);
    toast(`🧩 Gelöst in ${q.g.length}/6: ${tg.p.n}! +${eur(m)}`, 3200);
  } else if (q.g.length >= 6) { q.done = 1; S.horn(); toast(`🧩 Leider nicht – gesucht war ${tg.p.n} (${tg.t.n}).`, 4200); }
  else { S.tick(); haptic(10); }
  save(); render("quiz"); Q.updDock();
}
function qzGrid() { const tg = qzTarget(); return qz().g.map(k => qzCells(ALLP.find(a => a.key === k), tg).map(c => EMO[c[1]]).join("")).join("\n"); }

/* ================= Meilenstein-Geschenke ================= */
const MS = [[6, {p:"pro"}, "Pro-Pack"], [12, {p:"allpro"}, "All-Pro-Pack"], [18, {m:800, p:"pro", hit:true}, "800 € + Pro-Pack mit Hit"], [24, {p:"hof"}, "Hall-of-Fame-Pack"]];
const msReady = () => MS.filter(([n]) => revealed().length >= n && !px.ms[n]);
function msClaim(n) {
  const e = MS.find(x => x[0] === n); if (!e || px.ms[n] || revealed().length < n) return;
  px.ms[n] = TODAY; save(); const r = e[1];
  if (r.m) { tcg.money += r.m; saveTcg(); updMoney(); }
  X.addXP(30);
  X.openFreePack(r.p, `🎁 Meilenstein ${n} Türchen`, {hit:r.hit, back:() => open("ms")});
}

/* ================= Winterpass ================= */
const PASS_END = "2027-02-14";
function passRew(i) {
  if (i % 10 === 0) return {p:["pro", "allpro", "hof"][i / 10 - 1], t:["Pro-Pack", "All-Pro-Pack", "Hall-of-Fame-Pack"][i / 10 - 1], ico:i === 30 ? "👑" : "📦"};
  if (i % 5 === 0) return {p:"pro", t:"Pro-Pack", ico:"📦"};
  if (i % 3 === 0) return {ch:15, t:"15 Chrom", ico:"⚙️"};
  return {m:40 + i * 10, t:eur(40 + i * 10), ico:"💶"};
}
const passOpen = () => { const t = X.passTier(), o = []; for (let i = 1; i <= t; i++) if (!px.passC[i]) o.push(i); return o; };
function passClaim(i) {
  if (px.passC[i] || X.passTier() < i) return;
  const r = passRew(i); px.passC[i] = TODAY; save();
  if (r.m) { tcg.money += r.m; saveTcg(); updMoney(); toast(`❄️ Stufe ${i}: +${eur(r.m)}`); }
  if (r.ch) { px.chrome = (px.chrome || 0) + r.ch; save(); toast(`❄️ Stufe ${i}: +${r.ch} Chrom ⚙️ (Werkstatt im Klub)`); }
  if (r.p) { X.openFreePack(r.p, `❄️ Winterpass Stufe ${i}`, {back:() => open("pass")}); return; }
  S.coin(); render("pass"); Q.updDock();
}

/* ================= Weihnachts-Tippspiel (echte NFL-Spiele, Ergebnis per Ehrenwort) ================= */
const GAMES = [
  {k:"g1", a:"HOU", h:"PHI", t:Date.UTC(2026, 11, 25, 1, 15)},
  {k:"g2", a:"GB", h:"CHI", t:Date.UTC(2026, 11, 25, 18, 0)},
  {k:"g3", a:"BUF", h:"DEN", t:Date.UTC(2026, 11, 25, 21, 30)},
  {k:"g4", a:"LAR", h:"SEA", t:Date.UTC(2026, 11, 26, 1, 15)}
];
const kick = g => new Date(g.t);
const tLab = g => kick(g).toLocaleString("de-DE", {weekday:"short", day:"numeric", month:"numeric", hour:"2-digit", minute:"2-digit"}) + " Uhr";
const tippShow = () => TODAY <= "2026-12-31";
const tippTodo = () => { const n = X.liveNow().getTime(); return GAMES.filter(g => { const s = px.tipp[g.k] || {}; return (!s.p && n < g.t) || (s.p && !s.r && n > g.t + 3.5 * 3600e3); }).length; };
function tippSet(k, team) {
  const g = GAMES.find(x => x.k === k); if (!g || X.liveNow().getTime() >= g.t) { toast("Das Spiel hat schon begonnen – Tipp nicht mehr möglich."); return; }
  px.tipp[k] = {p:team}; save(); S.tick(); render("tipp"); Q.updDock();
}
function tippRes(k, team) {
  const g = GAMES.find(x => x.k === k), s = px.tipp[k]; if (!g || !s || s.r || X.liveNow().getTime() < g.t + 3.5 * 3600e3) return;
  s.r = team; save();
  if (s.p === team) { tcg.money += 300; saveTcg(); updMoney(); X.inc("tipp"); X.addXP(50, "Richtiger Tipp"); S.fanfare(); toast(`✅ Richtig getippt! +${eur(300)}`); }
  else { S.horn(); toast("❌ Leider daneben."); }
  render("tipp"); Q.updDock();
}
const tippAll = () => GAMES.every(g => px.tipp[g.k] && px.tipp[g.k].r && px.tipp[g.k].r === px.tipp[g.k].p);

/* ================= Bescherung am 24.12. ab 18 Uhr ================= */
const besOn = () => { const n = X.liveNow(), d = isoDay(n); return (d === "2026-12-24" && n.getHours() >= 18) || d === "2026-12-25" || d === "2026-12-26"; };
px.bes.o = px.bes.o || [];
function besGift(n) {
  if (!besOn() || px.bes.o.includes(n)) return;
  px.bes.o.push(n); save();
  const r = prng(hashStr("bes" + n + (myTeam || "")))();
  let txt;
  if (n === 24) { txt = "📦 Pro-Pack!"; setTimeout(() => X.openFreePack("pro", "🎄 Bescherung: Päckchen 24", {back:() => open("bes")}), 700); }
  else if (n % 8 === 0) { const c = X.randCard("rookie"); X.giveCards([c]); txt = `🃏 ${c.nm}`; }
  else if (r < .3) { const ch = 5 + Math.floor(r * 20); px.chrome = (px.chrome || 0) + ch; save(); txt = `⚙️ ${ch} Chrom`; }
  else { const m = 10 + Math.floor(r * 6) * 10; tcg.money += m; saveTcg(); updMoney(); txt = `💶 ${eur(m)}`; }
  X.addXP(5); S.tear(); haptic(20);
  px.bes.r = px.bes.r || {}; px.bes.r[n] = txt; save();
  render("bes"); if (px.bes.o.length === 24) { toast("🎄 Alle 24 Päckchen ausgepackt – Frohe Weihnachten!", 4000); X.inc("bes24"); }
  Q.updDock();
}

/* ================= Silvester ================= */
const silDay = () => TODAY === "2026-12-31" ? "a" : TODAY === "2027-01-01" ? "b" : "";
function silClaim() {
  const k = silDay(); if (!k || px.sil[k]) return;
  px.sil[k] = 1; save(); X.addXP(20);
  X.openFreePack(k === "a" ? "pro" : "allpro", k === "a" ? "🚀 Raketen-Pack" : "🎆 Neujahrs-Pack", {back:() => open("home")});
}
function fireworks(sec) {
  if (reduceMotion) return;
  const cv = document.createElement("canvas"); cv.className = "fw"; document.body.appendChild(cv);
  const x = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; x.scale(dpr, dpr);
  const parts = [], cols = ["#f2c14e", "#ff3b4f", "#4da3ff", "#3fd47a", "#ff7ac8", "#ffffff"];
  let t0 = performance.now(), last = t0, nextB = 0;
  const burst = () => { const cx = W * (.15 + Math.random() * .7), cy = H * (.12 + Math.random() * .35), c = cols[Math.floor(Math.random() * cols.length)];
    for (let i = 0; i < 46; i++) { const a = Math.PI * 2 * i / 46, sp = 90 + Math.random() * 120; parts.push({x:cx, y:cy, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, l:1, c}); } S.thud(); };
  const step = ts => {
    const dt = Math.min(.05, (ts - last) / 1000); last = ts;
    if (ts - t0 < sec * 1000 && ts > nextB) { burst(); nextB = ts + 450 + Math.random() * 500; }
    x.clearRect(0, 0, W, H);
    parts.forEach(p => { p.vy += 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.l -= dt * .7; x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.fillRect(p.x, p.y, 2.6, 2.6); });
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
    if (ts - t0 < sec * 1000 + 2000 || parts.length) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step); cv.addEventListener("click", () => cv.remove());
}

/* ================= Tagesbilanz teilen (ohne Spoiler) ================= */
function shareTxt() {
  const n = today && today <= 24 ? today : 0, c = n && cards[n] && isRv(n) ? cards[n] : null;
  const tier = c ? (VAR[c.v].of === 1 ? "🌈" : isHit(c) ? "💎" : VAR[c.v].m > 1 ? "✨" : "⬜") : "";
  const q = qz(), g = tcg.lg && tcg.lg.tm ? tcg.lg.tm[0] : null, L = tcg.lg ? LIGEN[tcg.lg.d] : null;
  const lines = [`🏈 Football-Adventskalender · ${dayN()}.${monN()}.`];
  if (c) lines.push(`🚪 Türchen ${n}: ${tier}`);
  lines.push(`🔥 Serie ${Q.streak()}${px.fz ? " · ❄️ Joker " + px.fz : ""}`);
  if (q.g.length) lines.push(`🧩 Rätsel ${q.win ? q.win : "X"}/6`, qzGrid());
  if (px.chest.d === TODAY && px.chest.done) lines.push(`🎁 Truhe ${"★".repeat(px.chest.s)}${"☆".repeat(5 - px.chest.s)}`);
  if (g && L) lines.push(`${L.ico} ${L.n} ${g.w}-${g.l}${g.t ? "-" + g.t : ""}`);
  if (X.szShare) { const s = X.szShare(); if (s) lines.push(s); }
  lines.push(`❄️ Winterpass Stufe ${X.passTier()}`);
  return lines.join("\n");
}
async function shareDay() {
  const text = shareTxt(), url = location.href.split("#")[0].split("?")[0];
  if (navigator.share) { try { await navigator.share({text, url}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const ok = await Q.copyText(text + "\n" + url); toast(ok ? "📋 Tagesbilanz kopiert – jetzt einfügen und teilen!" : text, ok ? 2600 : 6000);
}

/* ================= Kacheln der Startseite ================= */
// Andere Module hängen eigene Kacheln an: {k, ord, ico, n, show, st:() => {t, r(eady)}, open}
const TILES = X.heuteTiles; TILES.unshift(
  {k:"chest", ord:1, ico:"🎁", n:"Glücks-Truhe", st:() => dayReady() ? {t:dayChest().t ? `${"★".repeat(dayChest().s)} · ${CH_TAPS - dayChest().t} Tipper übrig` : "bereit", r:1} : {t:`✔ ${"★".repeat(dayChest().s)} – morgen wieder`}},
  {k:"wonder", ord:2, ico:"🃏", n:"Wunder-Wahl", st:() => wp().ph === "done" ? {t:"✔ morgen wieder"} : {t:wp().ph ? "wähle eine Karte!" : wpN() + " Karten warten", r:1}},
  {k:"quiz", ord:3, ico:"🧩", n:"Tagesrätsel", st:() => qz().done ? {t:qz().win ? `✔ gelöst in ${qz().win}/6` : "✖ nicht gelöst"} : {t:qz().g.length ? `${6 - qz().g.length} Versuche übrig` : "Wer ist der Star?", r:1}},
  {k:"ms", ord:6, ico:"🎀", n:"Meilensteine", st:() => msReady().length ? {t:msReady().length + " Geschenk bereit", r:1} : {t:`${revealed().length} Türchen · nächstes bei ${(MS.find(([n]) => !px.ms[n]) || [24])[0]}`}},
  {k:"pass", ord:7, ico:"❄️", n:"Winterpass", st:() => passOpen().length ? {t:passOpen().length + " Belohnung bereit", r:1} : {t:`Stufe ${X.passTier()} von ${X.PASS_N}`}},
  {k:"tipp", ord:8, ico:"🏟️", n:"Tippspiel", show:tippShow, st:() => tippTodo() ? {t:tippTodo() + " offen", r:1} : {t:GAMES.filter(g => px.tipp[g.k] && px.tipp[g.k].p).length + "/4 getippt"}},
  {k:"bes", ord:0, ico:"🎄", n:"Bescherung", show:besOn, st:() => px.bes.o.length < 24 ? {t:24 - px.bes.o.length + " Päckchen", r:1} : {t:"✔ alle ausgepackt"}},
  {k:"sil", ord:0, ico:"🎆", n:silDay() === "a" ? "Raketen-Pack" : "Neujahrs-Pack", show:() => !!silDay(), st:() => px.sil[silDay()] ? {t:"✔ abgeholt"} : {t:"gratis abholen", r:1}, open:silClaim}
);
const pending = () => TILES.filter(t => (!t.show || t.show()) && t.st().r).length;
X.dockParts.push(o => { const n = pending(); o.heutePip = n; o.heute = n ? n + " bereit" : "✔ erledigt"; });

/* ================= Ansichten ================= */
function render(v) {
  cur = v || cur;
  const m = mood();
  if (cur === "home") {
    const tl = TILES.filter(t => !t.show || t.show()).sort((a, b) => a.ord - b.ord);
    const xp = px.xp % X.PASS_XP, pt = X.passTier();
    X.view(dlg, `<h2>🎄 Heute</h2><p class="gsub">${esc(dLab)}</p>` +
      `<div class="orakel"><span class="ok-i">${m.ico}</span><span><small>${esc(SAYS[dayN() % SAYS.length])}</small><b>${esc(m.n)}</b><em>${esc(m.d)}</em></span></div>` +
      `<div class="hrow"><span>🔥 <b>${Q.streak()}</b> ${Q.streak() === 1 ? "Tag" : "Tage"} in Folge</span><span title="Glühwein-Joker">❄️ Joker <b>${px.fz}/2</b></span><span>❄️ Pass <b>${pt}</b>/${X.PASS_N}</span></div>` +
      `<div class="htiles">${tl.map(t => { const s = t.st(); return `<button type="button" class="htile${s.r ? " rdy" : ""}" data-t="${t.k}"><i>${t.ico}</i><b>${esc(t.n)}</b><small>${esc(s.t)}</small></button>`; }).join("")}</div>` +
      `<div class="pbar"><span>❄️ Winterpass · Stufe ${pt}</span><i><u style="width:${pt >= X.PASS_N ? 100 : Math.round(xp / X.PASS_XP * 100)}%"></u></i><small>${pt >= X.PASS_N ? "komplett!" : `${xp}/${X.PASS_XP} Punkte bis Stufe ${pt + 1}`}</small></div>` +
      `<div class="grow" style="justify-content:center;margin-top:12px"><button type="button" class="gcta gold" data-a="share">📤 Tagesbilanz teilen</button></div>` +
      `<p class="legal" style="text-align:center;margin-top:10px">Joker: alle 7 Tage in Folge gibt es einen (max. 2). Er rettet automatisch bis zu zwei vergessene Tage.</p>`);
  } else if (cur === "chest") {
    const c = chest(), ready = chestReady(), RW = rewT(), rw = RW[c.s];
    const bm = buyMode();
    X.view(dlg, (bm ? `<button type="button" class="hback" data-a="toShop">‹ Shop</button>` : back) + `<h2>🎁 ${bm ? "Gekaufte Glücks-Truhe" : "Glücks-Truhe"}</h2><p class="gsub">${bm ? "4-mal tippen" : "Jeden Tag: 4-mal tippen"} – jeder Tipper kann die Truhe aufwerten.</p>` +
      `<div class="chwrap"><button type="button" class="chest s${c.s}" data-a="tap"${ready && c.t < CH_TAPS ? "" : " disabled"} aria-label="Truhe antippen"><span class="ch-i">🎁</span><span class="ch-n">${esc(CH_N[c.s])}</span></button>` +
      `<div class="ch-st" aria-label="${c.s} von 5 Sternen">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= c.s ? "on" : ""}">★</i>`).join("")}</div>` +
      `<div class="ch-taps">${Array.from({length:CH_TAPS}, (_, i) => `<i class="${i < c.t ? "u" : ""}"></i>`).join("")}</div>` +
      `<p class="ch-rw">Inhalt jetzt: <b>${eur(rw.m * cashX())}</b>${rw.p ? ` + <b>${esc(PACK[rw.p].n)}</b>${rw.hit ? " mit Hit-Garantie" : ""}` : rw.star ? " + <b>🌟 5-Sterne-Spieler 1/1</b>" : ""}</p>` +
      (!ready ? (bm ? `<p class="gmsg">✔ Truhe geöffnet!</p><button type="button" class="gcta gold" data-a="toShop">🛒 Noch eine Truhe kaufen</button>` : `<p class="gmsg">✔ Heute schon geöffnet – morgen wartet eine neue Truhe.</p><button type="button" class="gcta dark" data-a="toShop">🛒 Truhe im Shop kaufen</button>`) : c.t < CH_TAPS ? `<p class="ch-h">👆 Truhe antippen (${CH_TAPS - c.t} übrig)${c.s < 5 ? ` · Chance auf den nächsten Stern: ${Math.round((UP[c.s - 1] + (m.k === "luck" ? .12 : 0) + (X.staffHas && X.staffHas("scout") ? .05 : 0)) * 100)} %` : ""}</p>`
        : `<button type="button" class="gcta gold" data-a="copen">🎁 Truhe öffnen</button>`) + `</div>` +
      `<div class="gsec"><h3>Stufen</h3><p>${[1, 2, 3, 4, 5].map(i => `${"★".repeat(i)} ${esc(CH_N[i])}: ${eur(RW[i].m)}${RW[i].p ? " + " + esc(PACK[RW[i].p].n) + (RW[i].hit ? " (Hit)" : "") : RW[i].star ? " + 🌟 5-Sterne-Spieler als Einzelstück 1/1 (18 % Autogramm, 18 % Relic)" : ""}`).join("<br>")}</p></div>`);
  } else if (cur === "wonder") {
    const w = wp();
    let inner;
    if (!w.ph) inner = `<div class="grow" style="justify-content:center"><button type="button" class="gcta gold" data-a="wstart">🃏 Wunder-Wahl starten</button></div><p class="gsub" style="margin-top:10px">${wpN()} Karten aus einem Pro-Pack werden kurz gezeigt, umgedreht und gemischt. Du ziehst eine davon.</p>`;
    else {
      const k = innerWidth < 420 ? .27 : .34;
      inner = `<p class="wp-h">${w.ph === "show" ? "👀 Merk dir die Karten …" : w.ph === "pick" ? "👆 Wähle eine verdeckte Karte" : "✔ Deine Wahl ist im Album!"}</p><div class="wpg${w.ph === "done" ? " done" : ""}">` +
        w.o.map(i => { const c = w.c[i], up = w.ph === "show" || w.ph === "done";
          return `<button type="button" class="wpc${up ? " up" : ""}${w.pick === i ? " me" : ""}" data-w="${i}"${w.ph === "pick" ? "" : " tabindex=\"-1\""} aria-label="${w.ph === "pick" ? "Verdeckte Karte wählen" : esc(c.nm)}">` +
            `<span class="wpf">${mini(c, k)}</span><span class="wpb" style="--mk:${k}"><span class="cback"><span class="cback-in">${BIGBALL}<b>WUNDER</b><small>WAHL</small></span></span></span></button>`; }).join("") + `</div>`;
      if (w.ph === "done") inner += `<p class="gsub">Gewählt: <b>${esc(w.c[w.pick].nm)}</b> · ${esc(VAR[w.c[w.pick].v].n)} · ${esc(eur(w.c[w.pick].val))}</p>`;
    }
    X.view(dlg, back + `<h2>🃏 Wunder-Wahl</h2>` + inner);
  } else if (cur === "quiz") {
    const q = qz(), tg = qzTarget();
    const rows = q.g.map(k => { const x = ALLP.find(a => a.key === k); return `<div class="qrow"><span class="qn">${esc(x.p.n)}</span>${qzCells(x, tg).map(([t, s]) => `<span class="qc ${s}">${esc(t)}${s === "u" ? " ⬆" : s === "d" ? " ⬇" : ""}</span>`).join("")}</div>`; }).join("");
    X.view(dlg, back + `<h2>🧩 Wer ist der Star?</h2><p class="gsub">Errate den gesuchten NFL-Spieler in 6 Versuchen. Alle spielen heute dasselbe Rätsel.</p>` +
      `<div class="qhead"><span></span><span>Team</span><span>Division</span><span>Pos.</span><span>Stufe</span></div>${rows}` +
      (q.done ? `<div class="gsec qres"><h3>${q.win ? `🎉 Gelöst in ${q.win}/6` : "❄️ Nicht gelöst"}</h3><p>Gesucht: <b>${esc(tg.p.n)}</b> · ${esc(tg.t.n)} · ${esc(tg.p.p)}</p><pre class="qgrid">${esc(qzGrid())}</pre><div class="grow"><button type="button" class="gcta gold" data-a="share">📤 Ergebnis teilen</button></div></div>`
        : `<div class="qin"><input class="gin" id="qzIn" placeholder="Spielername tippen …" autocomplete="off" aria-label="Spieler suchen"><div class="qsug" id="qzSug"></div></div>` +
          (q.g.length >= 3 ? `<p class="gmsg">💡 Tipp: Gesucht ist ein ${esc((POS[tg.p.p] || [tg.p.p])[0])}.</p>` : "")) +
      `<p class="legal">🟩 richtig · 🟨 nah dran (gleiche Division, Konferenz oder Mannschaftsteil) · ⬆⬇ gesuchte Stufe höher/niedriger. Gewinn: 60 € + 20 € je übrigem Versuch.</p>`);
    const inp = $("qzIn");
    if (inp) {
      const sug = () => {
        const t = inp.value.trim().toLowerCase(); const box = $("qzSug");
        if (t.length < 2) { box.innerHTML = ""; return; }
        const list = ALLP.filter(a => !q.g.includes(a.key) && (a.p.n.toLowerCase().includes(t) || a.t.n.toLowerCase().includes(t))).slice(0, 7);
        box.innerHTML = list.map(a => `<button type="button" data-g="${esc(a.key)}">${esc(a.p.n)} <small>${esc(a.t.k)} · ${esc(a.p.p)}</small></button>`).join("") || `<span class="qno">Kein Spieler gefunden</span>`;
      };
      inp.addEventListener("input", sug);
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { const b = $("qzSug").querySelector("[data-g]"); if (b) b.click(); } });
    }
  } else if (cur === "ms") {
    const rv = revealed().length;
    X.view(dlg, back + `<h2>🎀 Meilensteine</h2><p class="gsub">Große Geschenke für geöffnete Türchen – ${rv} von 24 aufgedeckt.</p>` +
      `<div class="mstrack">${MS.map(([n, , t]) => { const ok = rv >= n, got = px.ms[n];
        return `<div class="msi${got ? " got" : ok ? " rdy" : ""}"><b>${n}</b><span>${esc(t)}</span>${got ? "<em>✔ abgeholt</em>" : ok ? `<button type="button" class="gcta gold" data-ms="${n}">Öffnen</button>` : `<em>noch ${n - rv}</em>`}</div>`; }).join("")}</div>`);
  } else if (cur === "pass") {
    const t = X.passTier(), op = passOpen();
    const items = []; for (let i = 1; i <= X.PASS_N; i++) { const r = passRew(i), got = px.passC[i], ok = t >= i;
      items.push(`<div class="psi${got ? " got" : ok ? " rdy" : ""}${i % 10 === 0 ? " big" : ""}"><small>Stufe ${i}</small><i>${r.ico}</i><span>${esc(r.t)}</span>${got ? "<em>✔</em>" : ok ? `<button type="button" class="gcta gold" data-ps="${i}">Holen</button>` : ""}</div>`); }
    X.view(dlg, back + `<h2>❄️ Winterpass</h2><p class="gsub">Gratis bis zum Super Bowl (14.2.) · ${px.xp} Punkte · Stufe ${t}/${X.PASS_N}</p>` +
      (op.length ? `<p class="gmsg" style="text-align:center">${op.length} ${op.length === 1 ? "Belohnung wartet" : "Belohnungen warten"}!</p>` : "") +
      `<div class="pstrack" id="psTrack">${items.join("")}</div>` +
      `<div class="gsec"><h3>So gibt es Punkte</h3><p>Türchen 50 · Glücks-Truhe 25–45 · Tagesrätsel 40 · Wunder-Wahl 15 · Pack 10 · Minispiel 30, Sieg 60 (bis 360 am Tag) · Aufgabe 40 · richtiger Tipp 50 · Erfolg 50</p></div>`);
    const tr = $("psTrack"), first = tr && tr.querySelector(".rdy, .psi:not(.got)"); if (first) tr.scrollLeft = Math.max(0, first.offsetLeft - 20);
  } else if (cur === "tipp") {
    const n = X.liveNow().getTime();
    X.view(dlg, back + `<h2>🏟️ Weihnachts-Tippspiel</h2><p class="gsub">Die echten NFL-Spiele an Weihnachten 2026. Tippe den Sieger vor dem Anpfiff (deutsche Zeit).</p>` +
      GAMES.map(g => { const s = px.tipp[g.k] || {}, A = TEAM[g.a], H = TEAM[g.h], started = n >= g.t, over = n > g.t + 3.5 * 3600e3;
        const btn = (tk, T) => `<button type="button" class="tpb${s.p === tk ? " sel" : ""}${s.r === tk ? " win" : ""}" data-tk="${g.k}" data-tt="${tk}" style="--t1:${T.c1};--t2:${T.c2}"${started ? " disabled" : ""}><b>${esc(T.k)}</b><small>${esc(T.n)}</small></button>`;
        return `<div class="gsec tpg"><div class="tph"><span>${esc(tLab(g))}</span><span>${s.r ? (s.r === s.p ? "✅ richtig +300 €" : "❌ daneben") : s.p ? (started ? (over ? "Ergebnis eintragen" : "🔴 läuft") : "✔ getippt") : started ? "kein Tipp" : "noch offen"}</span></div>` +
          `<div class="tpr">${btn(g.a, A)}<span class="tpat">@</span>${btn(g.h, H)}</div>` +
          (s.p && !s.r && over ? `<div class="tpres"><span>Wer hat gewonnen? (Ehrensache 😉)</span><div class="grow"><button type="button" class="gcta dark" data-rk="${g.k}" data-rt="${g.a}">${esc(A.k)}</button><button type="button" class="gcta dark" data-rk="${g.k}" data-rt="${g.h}">${esc(H.k)}</button></div></div>` : "") + `</div>`; }).join("") +
      (tippAll() && !px.tipp.bonus ? `<div class="grow" style="justify-content:center"><button type="button" class="gcta gold" data-a="tbonus">🏆 Alle 4 richtig: All-Pro-Pack holen</button></div>` : "") +
      `<p class="legal">Jeder richtige Tipp +300 € Spielgeld (fiktiv), alle vier richtig: All-Pro-Pack. Spielplan laut NFL, Änderungen vorbehalten. Ergebnisse trägst du selbst ein.</p>`);
  } else if (cur === "bes") {
    X.view(dlg, back + `<h2>🎄 Bescherung</h2><p class="gsub">Für jedes Türchen ein Päckchen unterm Baum – Frohe Weihnachten!</p>` +
      `<div class="besg">${Array.from({length:24}, (_, i) => i + 1).map(n => { const o = px.bes.o.includes(n);
        return `<button type="button" class="bes${o ? " o" : ""}" data-b="${n}"${o ? " disabled" : ""}><i>${o ? "✨" : "🎁"}</i><b>${n}</b>${o ? `<small>${esc(px.bes.r && px.bes.r[n] || "")}</small>` : ""}</button>`; }).join("")}</div>`);
  }
}
function open(v) { render(v || "home"); if (!dlg.classList.contains("show")) Q.openDlg(dlg); }
X.openHeute = v => open(v);
X.heuteRender = render;
dlg.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.hasAttribute("data-close")) return;
  const d = b.dataset;
  if (d.v || d.t) chSrc = "day";
  if (d.v) render(d.v);
  else if (d.t) { const t = TILES.find(x => x.k === d.t); if (t && t.open) t.open(); else render(d.t); }
  else if (d.a === "tap") chestTap();
  else if (d.a === "copen") chestOpen();
  else if (d.a === "toShop") reShop();
  else if (d.a === "wstart") wpStart();
  else if (d.w !== undefined) wpPick(+d.w);
  else if (d.g) qzGuess(d.g);
  else if (d.ms) msClaim(+d.ms);
  else if (d.ps) passClaim(+d.ps);
  else if (d.tk) tippSet(d.tk, d.tt);
  else if (d.rk) tippRes(d.rk, d.rt);
  else if (d.a === "tbonus") { if (tippAll() && !px.tipp.bonus) { px.tipp.bonus = 1; save(); X.openFreePack("allpro", "🏆 Tipp-Meister: All-Pro-Pack", {back:() => open("tipp")}); } }
  else if (d.b) besGift(+d.b);
  else if (d.a === "share") shareDay();
});

/* ================= Stadion-Intro beim Start ================= */
X.intro = cb => {
  if (reduceMotion || !myTeam) { cb(); return; }
  const tm = TEAM[myTeam], w = document.createElement("div"); w.className = "intro";
  const n = today && today <= 24 ? today : 0;
  w.innerHTML = `<div class="in-l l1"></div><div class="in-l l2"></div><div class="in-c" style="--t1:${tm.c1};--t2:${tm.c2}"><b>${esc(tm.k)}</b><span>${esc(tm.n)}</span><em>${n ? (has(n) ? `Tag ${n} · weiter geht's!` : `Türchen ${n} wartet!`) : inDec || now.getFullYear() >= 2027 ? "Spieltag!" : "Bald geht's los!"}</em></div><small>Tippen zum Überspringen</small>`;
  document.body.appendChild(w);
  let done = false; const fin = () => { if (done) return; done = true; w.classList.add("out"); setTimeout(() => { w.remove(); cb(); }, 300); };
  w.addEventListener("click", fin); setTimeout(() => S.horn(), 250); setTimeout(fin, 2100);
  requestAnimationFrame(() => w.classList.add("on"));
};

/* ================= Start ================= */
X.afterStart = () => {
  freezeCheck();
  if (silDay() && !px.sil["fw" + silDay()]) { px.sil["fw" + silDay()] = 1; save(); setTimeout(() => fireworks(5), 800); }
  if (besOn()) document.body.classList.add("xmas-eve");
  Q.updDock();
};
X.fireworks = fireworks;
X.ach([
  ["chest5", "🌌", "Polarlicht", "Glücks-Truhe mit 5 Sternen geöffnet", () => X.ctr("chest5"), 1, 500],
  ["quiz3", "🧩", "Rätselfuchs", "3 Tagesrätsel gelöst", () => X.ctr("quiz"), 3, 300],
  ["tipp3", "🏟️", "Tipp-Experte", "3 Weihnachtsspiele richtig getippt", () => X.ctr("tipp"), 3, 500],
  ["bes24", "🎄", "Bescherung", "Alle 24 Päckchen ausgepackt", () => X.ctr("bes24"), 1, 300]
]);
}
