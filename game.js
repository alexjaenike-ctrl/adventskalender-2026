/* Football-Adventskalender 2026 – Game-Erweiterungen
   Startbildschirm, Sound, Vibration, Holo-Neigen, Dock, Menü (Sicherung, Erinnerung, Vergleich, Hinweise),
   Karte teilen, Erfolge mit Serie, Playoff-Modus nach Weihnachten.
   Nutzt die globalen Funktionen und Daten des Kalenders (cards, tcg, TEAMS, VAR, ovr, cardHTML …). */
{
const AKEY = STORE + "-app";
const app = (() => { try { const s = JSON.parse(localStorage.getItem(AKEY) || "null"); if (s && typeof s === "object") return s; } catch (e) {} return {}; })();
app.snd = app.snd ?? 1; app.hap = app.hap ?? 1; app.days = app.days || []; app.ach = app.ach || {}; app.po = app.po || {};
app.po.d = app.po.d || {}; app.po.g = app.po.g || {};
const saveApp = () => { try { localStorage.setItem(AKEY, JSON.stringify(app)); } catch (e) {} };
const TODAY = isoDay(now);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ================= Sound: alles live erzeugt, keine Dateien ================= */
const S = (() => {
  let ctx = null, master = null, noiseBuf = null;
  const init = () => {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  };
  const ok = () => app.snd && ctx && ctx.state === "running";
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  const tone = (f, type, t, a, peak, dec, f2) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
    env(g, t, a, peak, dec); o.connect(g); g.connect(master); o.start(t); o.stop(t + a + dec + .05);
  };
  const noise = (t, dur, type, f1, f2, peak, q) => {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f1, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    env(g, t, Math.min(.04, dur / 3), peak, dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .1);
  };
  const api = {
    init,
    tick() { if (!ok()) return; tone(1500, "sine", ctx.currentTime, .002, .05, .04); },
    thud() { if (!ok()) return; const t = ctx.currentTime; tone(160, "sine", t, .003, .5, .18, 55); noise(t, .08, "lowpass", 900, 0, .2); },
    whoosh() { if (!ok()) return; noise(ctx.currentTime, .38, "bandpass", 350, 2600, .35, .8); },
    tear() { if (!ok()) return; const t = ctx.currentTime; for (let i = 0; i < 6; i++) noise(t + i * .045, .06, "highpass", 2400 + Math.random() * 2000, 0, .28); noise(t, .32, "bandpass", 3000, 900, .18, .6); },
    flip() { if (!ok()) return; const t = ctx.currentTime; noise(t, .2, "bandpass", 1800, 500, .3, .9); tone(900, "triangle", t + .16, .002, .12, .06); },
    coin() { if (!ok()) return; const t = ctx.currentTime; tone(988, "square", t, .002, .06, .08); tone(1319, "square", t + .08, .002, .06, .22); },
    whistle() { if (!ok()) return; const t = ctx.currentTime;
      [0, .26].forEach((dt, i) => { const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
        o.frequency.value = 2900; l.frequency.value = 34; lg.gain.value = 140; l.connect(lg); lg.connect(o.frequency);
        env(g, t + dt, .01, .16, i ? .38 : .16); o.connect(g); g.connect(master); o.start(t + dt); l.start(t + dt); o.stop(t + dt + .6); l.stop(t + dt + .6); }); },
    chime(level) { if (!ok()) return; const t = ctx.currentTime;
      const seqs = [[523, 659, 784], [523, 659, 784, 1047], [392, 523, 659, 784, 1047, 1319], [392, 523, 659, 784, 1047, 1319, 1568, 2093]];
      const sq = seqs[clamp(level, 0, 3)], sp = level >= 2 ? .07 : .09;
      sq.forEach((f, i) => { tone(f, "triangle", t + i * sp, .005, .16, .5); if (level >= 2) tone(f * 2, "sine", t + i * sp, .005, .05, .4); });
      if (level >= 2) { const e = t + sq.length * sp; [523, 659, 784, 1047].forEach(f => tone(f, "sawtooth", e, .02, .05, 1.1)); for (let i = 0; i < 10; i++) tone(2000 + Math.random() * 3000, "sine", e + Math.random() * .8, .002, .04, .12); } },
    cheer(dur) { if (!ok()) return; const t = ctx.currentTime; dur = dur || 2.2;
      [700, 1100, 1700].forEach((f, i) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
        s.buffer = noiseBuf; s.loop = true; fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = .6;
        l.frequency.value = 3 + i * 1.7; lg.gain.value = .05; l.connect(lg); lg.connect(g.gain);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.16 - i * .03, t + .35); g.gain.linearRampToValueAtTime(.12 - i * .02, t + dur * .6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        s.connect(fl); fl.connect(g); g.connect(master); s.start(t); l.start(t); s.stop(t + dur + .1); l.stop(t + dur + .1); }); },
    horn() { if (!ok()) return; const t = ctx.currentTime; [233, 294, 349].forEach(f => { tone(f, "sawtooth", t, .05, .07, .9); tone(f, "sawtooth", t + 1, .05, .08, 1.2); }); },
    fanfare() { if (!ok()) return; const t = ctx.currentTime; [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .5], [1047, .62]].forEach(([f, d]) => tone(f, "square", t + d, .005, .06, d > .55 ? .6 : .14)); }
  };
  return api;
})();

/* ================= Vibration (Android) bzw. Taptic-Trick (iPhone ab iOS 18) ================= */
const hapL = document.createElement("label");
hapL.setAttribute("aria-hidden", "true"); hapL.style.cssText = "position:fixed;left:-200px;top:0;opacity:0;pointer-events:none";
hapL.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hapL);
function haptic(p) {
  if (!app.hap) return;
  try { if (navigator.vibrate) { navigator.vibrate(p || 15); return; } } catch (e) {}
  try { hapL.click(); if (Array.isArray(p) && p.length > 2) setTimeout(() => hapL.click(), 120); } catch (e) {}
}

/* ================= Holo: Handy neigen (oder Maus bewegen) ================= */
const root = document.documentElement;
let tx = 0, ty = 0, g0 = null, b0 = null, tiltRaf = 0;
const pushTilt = () => { tiltRaf = 0; root.style.setProperty("--tx", tx.toFixed(3)); root.style.setProperty("--ty", ty.toFixed(3)); };
const setTilt = (x, y) => { tx = clamp(x, -1, 1); ty = clamp(y, -1, 1); if (!tiltRaf) tiltRaf = requestAnimationFrame(pushTilt); };
function onOrient(e) {
  if (e.gamma == null || e.beta == null || reduceMotion) return;
  const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  let gx = e.gamma, by = e.beta;
  if (ang === 90) { gx = e.beta; by = -e.gamma; } else if (ang === -90 || ang === 270) { gx = -e.beta; by = e.gamma; }
  if (g0 === null) { g0 = gx; b0 = by; }
  g0 += (gx - g0) * .015; b0 += (by - b0) * .015;   // langsam mitwandernde Grundhaltung
  setTilt((gx - g0) / 18, (by - b0) / 18);
}
let orientOn = false;
function startTilt() {
  if (orientOn || reduceMotion || !window.DeviceOrientationEvent) return;
  const go = () => { orientOn = true; addEventListener("deviceorientation", onOrient); };
  if (typeof DeviceOrientationEvent.requestPermission === "function") DeviceOrientationEvent.requestPermission().then(s => { if (s === "granted") go(); }).catch(() => {});
  else go();
}
addEventListener("pointermove", e => {
  if (e.pointerType === "touch" || reduceMotion) return;
  const el = e.target.closest && e.target.closest(".reveal, .zm-card, .oc.on"); if (!el) { if (tx || ty) setTilt(0, 0); return; }
  const r = el.getBoundingClientRect(); setTilt(((e.clientX - r.left) / r.width - .5) * 2, ((e.clientY - r.top) / r.height - .5) * 2);
}, {passive:true});

/* ================= Startbildschirm ================= */
const splash = document.getElementById("splash");
if (splash) {
  const bar = splash.querySelector(".sp-bar i");
  requestAnimationFrame(() => { bar.style.width = "70%"; });
  const ready = () => { bar.style.width = "100%"; setTimeout(() => splash.classList.add("ready"), 350); };
  const fr = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fr, new Promise(r => setTimeout(r, 2500))]).then(ready);
  const start = () => {
    if (splash.classList.contains("out")) return;
    S.init(); startTilt(); haptic(20);
    setTimeout(() => { S.whoosh(); S.cheer(1.6); }, 30);
    splash.classList.add("out"); setTimeout(() => { splash.remove(); const X = window.X26; if (X && X.intro) X.intro(afterStart); else afterStart(); }, 560);
  };
  splash.addEventListener("click", start);
  splash.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); } });
  splash.focus();
} else setTimeout(() => afterStart(), 0);
// Sound auch ohne Startbildschirm bei der ersten Berührung freischalten
addEventListener("pointerdown", () => { S.init(); startTilt(); }, {once:true, capture:true});

/* ================= Serie (Tage in Folge dabei) ================= */
if (!app.days.includes(TODAY)) { app.days.push(TODAY); app.days = app.days.slice(-90); saveApp(); }
function streak() {
  const set = new Set(app.days); let n = 0; const d = new Date(now);
  while (set.has(isoDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ================= Dialog-Grundgerüst ================= */
const dlgs = [];
function makeDlg(id, label) {
  const w = document.createElement("div"); w.className = "picker gdlg"; w.id = id; w.style.zIndex = 60;
  w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", label);
  w.innerHTML = `<div class="pbox abox gpanel"><button type="button" class="aclose" data-close aria-label="Schließen">×</button><div class="gbody"></div></div>`;
  document.body.appendChild(w); dlgs.push(w);
  w.addEventListener("click", e => { if (e.target === w || e.target.closest("[data-close]")) closeDlg(w); });
  return w;
}
let dlgBack = null;
function openDlg(w) { dlgBack = document.activeElement; w.classList.add("show"); w.querySelector(".pbox").scrollTop = 0; setTimeout(() => w.querySelector("[data-close]").focus(), 0); }
function closeDlg(w) { w.classList.remove("show"); if (dlgBack && dlgBack.isConnected) dlgBack.focus(); }
addEventListener("keydown", e => { if (e.key !== "Escape") return; const w = dlgs.find(x => x.classList.contains("show")); if (w) { closeDlg(w); e.stopImmediatePropagation(); } }, true);
const body = w => w.querySelector(".gbody");
const b64e = s => btoa(unescape(encodeURIComponent(s)));
const b64d = s => decodeURIComponent(escape(atob(s)));
const b64url = s => b64e(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlD = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return b64d(s); };
async function copyText(t, msgEl) {
  try { await navigator.clipboard.writeText(t); if (msgEl) { msgEl.className = "gmsg"; msgEl.textContent = "✔ Kopiert"; } return true; }
  catch (e) { if (msgEl) { msgEl.className = "gmsg err"; msgEl.textContent = "Kopieren nicht möglich – bitte den Text markieren und selbst kopieren."; } return false; }
}

/* ================= Erfolge ================= */
function stats() {
  const own = ownedMap(), list = Object.values(own), all = [...revealed().map(n => cards[n]), ...tcg.coll];
  const qbs = TEAMS.filter(t => t.pl.some(p => p.p === "QB" && own[t.k + "|" + p.n])).length;
  const g = tcg.lg || {}, champ = (g.hist || []).some(h => h.pl === 1);
  app.lgMax = Math.max(app.lgMax || 0, g.d || 0);
  return { rv:revealed().length, calV:total(), allV:total() + shopValue(), hits:all.filter(isHit).length, autos:all.filter(c => VAR[c.v].auto).length,
    one:all.filter(c => VAR[c.v].of === 1).length, album:list.length, teams:TEAMS.filter(t => tcg.rew["t-" + t.k]).length, fan:myTeam && tcg.rew["t-" + myTeam] ? 1 : 0,
    qbs, shop:tcg.coll.length, st:streak(), lg:app.lgMax, champ:champ ? 1 : 0, pow:app.po.wins || 0, poc:app.po.champ ? 1 : 0, rv6:isRv(6) ? 1 : 0 };
}
const ACH = [
  ["kick", "🚪", "Erster Kick-off", "Öffne dein erstes Türchen", s => s.rv, 1, 50],
  ["nik", "👢", "Nikolaus-Pack", "Deck Türchen 6 auf", s => s.rv6, 1, 100],
  ["half", "🗓️", "Halbzeit", "12 Türchen aufgedeckt", s => s.rv, 12, 200],
  ["all", "🎄", "Heiligabend", "Alle 24 Türchen aufgedeckt", s => s.rv, 24, 1000],
  ["hit", "✨", "Erster Hit", "Zieh eine nummerierte Karte, ein Relic oder ein Autogramm", s => s.hits, 1, 100],
  ["auto", "✍️", "Autogrammjäger", "Zieh ein Autogramm", s => s.autos, 1, 250],
  ["hit10", "💎", "Hit-Sammler", "10 Hits gesammelt", s => s.hits, 10, 500],
  ["one", "🌈", "Einzelstück", "Zieh eine 1/1-Karte", s => s.one, 1, 2000],
  ["v1", "💶", "Fünfstellig", "Gesamtwert 10.000 € (fiktiv)", s => s.allV, 1e4, 150],
  ["v2", "💰", "Sechsstellig", "Gesamtwert 100.000 € (fiktiv)", s => s.allV, 1e5, 500],
  ["v3", "🤑", "Millionär", "Gesamtwert 1 Mio. € (fiktiv)", s => s.allV, 1e6, 2500],
  ["al50", "📚", "Sammler", "50 Spieler im Sammelalbum", s => s.album, 50, 200],
  ["al200", "📖", "Archivar", "200 Spieler im Sammelalbum", s => s.album, 200, 1000],
  ["team", "🏆", "Volles Team", "Ein Team komplett gesammelt", s => s.teams, 1, 300],
  ["fan", "❤️", "Fan-Treue", "Dein eigenes Team komplett", s => s.fan, 1, 800],
  ["qb", "🎯", "QB-Parade", "Quarterbacks aller 32 Teams", s => s.qbs, 32, 1500],
  ["shop", "🛒", "Pack-Profi", "100 Karten aus dem Pack-Shop", s => s.shop, 100, 300],
  ["st3", "🔥", "Dranbleiben", "3 Tage in Folge dabei", s => s.st, 3, 100],
  ["st7", "🔥", "Wochenserie", "7 Tage in Folge dabei", s => s.st, 7, 400],
  ["up", "⬆️", "Aufsteiger", "Im Two-Minute-Drill aufgestiegen", s => s.lg, 1, 300],
  ["mst", "🥇", "Meister", "Eine Liga-Saison als Erster beendet", s => s.champ, 1, 600],
  ["pow", "🏟️", "Playoff-Sieg", "Ein Playoff-Spiel gewonnen", s => s.pow, 1, 300],
  ["poc", "👑", "Champion", "Den Super Bowl gewonnen", s => s.poc, 1, 3000]
].map(([k, ico, n, d, f, goal, rew]) => ({k, ico, n, d, f, goal, rew}));
const achDone = () => ACH.filter(a => app.ach[a.k]).length;
const pop = document.createElement("div"); pop.className = "achpop"; pop.setAttribute("role", "status"); document.body.appendChild(pop);
let popQ = [], popOn = false;
function showPop() {
  if (popOn || !popQ.length) return; popOn = true; const a = popQ.shift();
  pop.innerHTML = `<span class="ap-i">${a.ico}</span><span><small>Erfolg freigeschaltet</small><b>${esc(a.n)}</b><em>+${esc(eur(a.rew))} Spielgeld</em></span>`;
  pop.classList.add("show"); S.fanfare(); haptic([20, 40, 20]);
  setTimeout(() => { pop.classList.remove("show"); setTimeout(() => { popOn = false; showPop(); }, 400); }, 3000);
}
let achT = 0, firstAch = !app.achInit;
function checkAch() {
  clearTimeout(achT);
  achT = setTimeout(() => {
    const s = stats(), fresh = ACH.filter(a => !app.ach[a.k] && a.f(s) >= a.goal);
    if (!fresh.length) { if (firstAch) { app.achInit = 1; firstAch = false; saveApp(); } return; }
    let sum = 0; fresh.forEach(a => { app.ach[a.k] = TODAY; sum += a.rew; });
    tcg.money += sum; saveTcg(); app.newAch = (app.newAch || 0) + fresh.length;
    if (firstAch) { app.achInit = 1; firstAch = false; saveApp(); updMoney();
      setTimeout(() => toast(`🏆 ${fresh.length} ${fresh.length === 1 ? "Erfolg" : "Erfolge"} aus deinem bisherigen Spiel freigeschaltet: +${eur(sum)} Spielgeld!\nSchau unten unter „Erfolge“.`, 5200), 900); return; }
    saveApp(); updMoney(); popQ.push(...fresh); showPop();
  }, 400);
}
const achDlg = makeDlg("achDlg", "Erfolge");
function renderAch() {
  const s = stats();
  body(achDlg).innerHTML = `<h2>🏆 Erfolge</h2><p class="gsub">Jeder Erfolg bringt einmalig Spielgeld (fiktiv) für den Pack-Shop.</p>` +
    `<div class="achtop"><div><b>${achDone()}/${ACH.length}</b><small>Erfolge</small></div><div><b>🔥 ${s.st}</b><small>Tage in Folge</small></div><div><b>${s.hits}</b><small>Hits gesamt</small></div></div>` +
    `<div class="achgrid">${ACH.map(a => { const v = Math.min(a.goal, a.f(s)), on = !!app.ach[a.k], pct = Math.round(v / a.goal * 100);
      const pr = a.goal >= 1e4 ? short(v) + " / " + short(a.goal) : de(Math.floor(v)) + " / " + de(a.goal);
      return `<div class="ach${on ? " on" : ""}"><span class="ai" aria-hidden="true">${a.ico}</span><span style="flex:1;min-width:0"><b>${esc(a.n)}</b><small>${esc(a.d)}</small>` +
        (on || a.goal === 1 ? "" : `<span class="ab"><i style="width:${pct}%"></i></span><small>${pr}</small>`) + `</span><span class="ar">${esc(eur(a.rew))}</span></div>`; }).join("")}</div>`;
}
function openAch() { app.newAch = 0; saveApp(); renderAch(); openDlg(achDlg); updDock(); }

/* ================= Playoffs nach Weihnachten ================= */
const PO = [
  {k:"fin", n:"Feiertage", s:"2026-12-25", e:"2027-01-10"},
  {k:"wc", n:"Wildcard", s:"2027-01-11", e:"2027-01-17", opp:84, rew:600},
  {k:"div", n:"Divisional", s:"2027-01-18", e:"2027-01-24", opp:87, rew:1200},
  {k:"conf", n:"Conference", s:"2027-01-25", e:"2027-02-06", opp:90, rew:2500},
  {k:"sb", n:"Super Bowl", s:"2027-02-07", e:"2027-02-14", opp:93, rew:6000}
];
const PO_S = PO[0].s, PO_E = PO[4].e;
const poPhase = () => TODAY < PO_S ? "pre" : TODAY > PO_E ? "post" : "on";
const poRound = () => PO.slice().reverse().find(r => r.s <= TODAY) || null;
const dLabel = iso => { const [y, m, d] = iso.split("-"); return +d + "." + +m + "."; };
const daysTo = iso => { const [y, m, d] = iso.split("-").map(Number); return Math.ceil((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };
function teamPower() {
  const top = Object.values(ownedMap()).map(ovr).sort((a, b) => b - a).slice(0, 11);
  while (top.length < 11) top.push(50);
  return Math.round(top.reduce((s, x) => s + x, 0) / 11);
}
const nextGame = () => { if (app.po.out || app.po.champ) return null; const r = PO.find(x => x.opp && !app.po.g[x.k]); return r && r.s <= TODAY && TODAY <= PO_E ? r : null; };
const foeOf = r => { const pool = TEAMS.filter(t => t.k !== myTeam); return pool[hashN(r.k + (myTeam || "") + "26") % pool.length]; };
const packReady = () => poPhase() === "on" && myTeam && !app.po.d[TODAY];
const poDlg = makeDlg("poDlg", "Playoffs");
function renderPo(result) {
  const ph = poPhase(), pw = teamPower(), ng = nextGame();
  const br = PO.map(r => { const g = app.po.g[r.k], now_ = r.s <= TODAY && TODAY <= r.e;
    return `<div class="br${now_ ? " now" : ""}${g === "W" ? " won" : g === "L" ? " lost" : ""}"><b>${esc(r.n)}</b><small>${dLabel(r.s)}–${dLabel(r.e)}</small><small>${g === "W" ? "✔ gewonnen" : g === "L" ? "✖ verloren" : r.opp ? "Gegner " + r.opp + " OVR" : "Gratis-Packs"}</small></div>`; }).join("");
  let main = "";
  if (ph === "pre") {
    const n = daysTo(PO_S);
    main = `<div class="gsec"><h3>⏳ Noch ${n} ${n === 1 ? "Tag" : "Tage"}</h3><p>Ab dem 25. Dezember geht es weiter: Jeden Tag ein Gratis-Pro-Pack, dazu vier Playoff-Spiele bis zum Super Bowl. Je stärker deine besten 11 Karten, desto besser deine Chancen.</p>` +
      `<div class="porow"><span>Deine Playoff-Stärke heute</span><b>${pw} OVR</b></div><div class="porow"><span>Gegner im Super Bowl</span><b>93 OVR</b></div></div>`;
  } else if (ph === "post") {
    main = `<div class="gsec"><h3>${app.po.champ ? "👑 Du bist Champion!" : "🏁 Die Playoffs sind vorbei"}</h3><p>${app.po.champ ? "Du hast den Super Bowl gewonnen. Glückwunsch!" : `Du hast ${app.po.wins || 0} Playoff-${(app.po.wins || 0) === 1 ? "Spiel" : "Spiele"} gewonnen.`} Danke fürs Mitspielen in dieser Saison!</p></div>`;
  } else {
    const r = poRound();
    main = `<div class="gsec"><h3>🎁 Tages-Pack · ${esc(r.n)}</h3><p>Jeden Tag bis zum ${dLabel(PO_E)} ein Pro-Pack gratis. Die Karten machen dein Team stärker.</p>` +
      `<button type="button" class="gcta gold" id="poPack"${packReady() ? "" : " disabled"}>${packReady() ? "🎁 Gratis-Pro-Pack öffnen" : "✔ Heute schon geöffnet"}</button></div>`;
    const res = result ? `<div class="scorebd"><div class="sbt">${esc((TEAM[myTeam] || {n:"Dein Team"}).n)}<i>${result.my} OVR</i></div><div class="sbs" id="poScore">0 : 0</div><div class="sbt">${esc(result.foe.n)}<i>${result.opp} OVR</i></div></div><p id="poRes" class="gsub" style="min-height:1.4em"></p>` : "";
    if (ng) {
      const foe = foeOf(ng);
      main += `<div class="gsec"><h3>🏈 ${esc(ng.n)}: gegen ${esc(foe.n)}</h3><p>Deine Stärke: <b>${pw} OVR</b> (beste 11 Karten) · Gegner: <b>${ng.opp} OVR</b>. Ein Sieg bringt ${esc(eur(ng.rew))} Spielgeld${ng.k === "sb" ? " und eine Hall-of-Fame-Box gratis" : ""}.</p>` +
        res + `<button type="button" class="gcta" id="poPlay">▶ Spiel starten</button></div>`;
    } else {
      const nx = PO.find(x => x.opp && !app.po.g[x.k]);
      main += res + `<div class="gsec"><h3>${app.po.champ ? "👑 Champion!" : app.po.out ? "Ausgeschieden" : "Nächstes Spiel"}</h3><p>${app.po.champ ? "Du hast den Super Bowl gewonnen. Die Tages-Packs gibt es trotzdem weiter." :
        app.po.out ? "Diesmal hat es nicht gereicht. Die Tages-Packs gibt es trotzdem bis zum Schluss." : nx ? `${esc(nx.n)} ab ${dLabel(nx.s)}. Bis dahin: Packs öffnen und dein Team stärker machen. Aktuell ${pw} OVR.` : ""}</p></div>`;
    }
  }
  body(poDlg).innerHTML = `<h2>🏟️ Playoffs</h2><p class="gsub">Die Saison geht nach Heiligabend weiter – bis zum Super Bowl.</p><div class="bracket">${br}</div>${main}` +
    `<p class="legal">Spielmodus frei erfunden, Termine im Spiel festgelegt, kein Bezug zu echten Spielplänen. Ergebnisse werden aus der Spielstärke (fiktiv) und Zufall berechnet.</p>`;
  const pk = $("poPack"); if (pk) pk.addEventListener("click", poOpenPack);
  const pl = $("poPlay"); if (pl) pl.addEventListener("click", poPlay);
}
function openPo() { renderPo(); openDlg(poDlg); }
let freeOpen = false;
function poOpenPack() {
  if (!packReady()) return;
  app.po.d[TODAY] = 1; saveApp();
  const p = PACK.pro, m = ownedMap();
  const raw = [Array.from({length:p.cnt}, (_, i) => drawPack(p, i === p.cnt - 1))];
  const packs = raw.map(a => a.map(c => { const old = m[pkey(c)], x = {c, nw:!old, up:!!old && better(c, old)}; if (!old || better(c, old)) m[pkey(c)] = c; return x; }));
  const all = packs.flat(), sum = all.reduce((s, x) => s + x.c.val, 0);
  tcg.coll.push(...all.map(x => x.c)); tcg.money += sum; checkRewards(); saveTcg(); updMoney();
  closeDlg(poDlg); freeOpen = true; startOpening(p, packs, sum, null, 0);
}
// Gratis-Pack: „Noch eins kaufen“ ausblenden, Text anpassen
new MutationObserver(() => {
  if (!freeOpen) return;
  if (!$("opn").classList.contains("show")) { freeOpen = false; return; }
  const a = $("opAgain"); if (!a.hidden) a.hidden = true;
  const s = $("opSum"); if (s.textContent.startsWith("Gratis-Box")) s.textContent = s.textContent.replace("Gratis-Box", "🎁 Playoff-Pack");
}).observe(document.getElementById("opn"), {subtree:true, childList:true, attributes:true, characterData:true});
function poPlay() {
  const r = nextGame(); if (!r) return;
  const my = teamPower(), foe = foeOf(r), opp = r.opp;
  const p = clamp(1 / (1 + Math.exp(-(my - opp) / 3.5)), .12, .9), win = rnd() < p;
  const ws = 17 + Math.floor(rnd() * 22), ls = Math.max(0, ws - 1 - Math.floor(rnd() * 16));
  const fin = win ? [ws, ls] : [ls, ws];
  app.po.g[r.k] = win ? "W" : "L";
  if (win) { app.po.wins = (app.po.wins || 0) + 1; tcg.money += r.rew; if (r.k === "sb") { app.po.champ = 1; tcg.inv = tcg.inv || {}; tcg.inv.bH = (tcg.inv.bH || 0) + 1; } }
  else app.po.out = 1;
  saveApp(); saveTcg();
  renderPo({my, opp, foe});
  const btn = document.querySelector("#poDlg #poPlay"); if (btn) btn.remove();
  const sc = $("poScore"), rs = $("poRes"); S.whistle(); haptic(20);
  const steps = [.25, .5, .75, 1], q = ["1. Viertel", "Halbzeit", "3. Viertel", "Endstand"];
  steps.forEach((f, i) => setTimeout(() => {
    const a = i === 3 ? fin[0] : Math.round(fin[0] * f * (.8 + rnd() * .3)), b = i === 3 ? fin[1] : Math.round(fin[1] * f * (.8 + rnd() * .3));
    sc.textContent = `${Math.min(a, fin[0])} : ${Math.min(b, fin[1])}`; rs.textContent = q[i]; S.thud(); haptic(10);
    if (i === 3) {
      if (win) { rs.textContent = r.k === "sb" ? `👑 SUPER-BOWL-SIEG! +${eur(r.rew)} und eine Hall-of-Fame-Box gratis im Shop` : `🎉 Sieg! +${eur(r.rew)} Spielgeld – weiter geht's in der nächsten Runde`;
        S.horn(); S.cheer(3); haptic([30, 50, 30, 50, 60]); if (!reduceMotion) rain(["#f2c14e", "#c8202b", "#ffffff", "#1f7a4d"], r.k === "sb" ? 120 : 50, true); }
      else { rs.textContent = (fin[1] - fin[0] <= 7 ? "Knapp verloren." : "Verloren.") + " Die Tages-Packs gibt es trotzdem weiter."; S.whistle(); }
      updMoney(); checkAch();
      setTimeout(() => { if (poDlg.classList.contains("show")) { const keep = sc.textContent, kr = rs.textContent; renderPo({my, opp, foe}); const s2 = $("poScore"), r2 = $("poRes"); if (s2) s2.textContent = keep; if (r2) r2.textContent = kr; } }, 1200);
    }
  }, 700 + i * 900));
}

/* ================= Karte als Bild teilen ================= */
const FR = {basis:["#f4f6f9", "#c4ccd8"], refr:["#ffffff", "#8e99a8"], blue:["#9fd4ff", "#0d3d80"], green:["#b6f5c2", "#0b5226"], gold:["#fff0b0", "#8a6100"], orange:["#ffd2a0", "#8a3a00"],
  black:["#6d737f", "#000000"], red:["#ff9b9b", "#6d0006"], sf:["#fff7cf", "#a8781f"], relic:["#ffffff", "#7d8796"], auto:["#fffaf0", "#e3d2a0"], autog:["#d4a017", "#1a1a1a"],
  autor:["#ff5a5a", "#2a0004"], patch:["#fff7cf", "#6b4a0c"], one:["#ff004c", "#00c3ff"]};
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function rr(x, ctx, a, b, w, h, r) { ctx.beginPath(); ctx.moveTo(a + r, b); ctx.arcTo(a + w, b, a + w, b + h, r); ctx.arcTo(a + w, b + h, a, b + h, r); ctx.arcTo(a, b + h, a, b, r); ctx.arcTo(a, b, a + w, b, r); ctx.closePath(); }
async function cardImage(c) {
  try { await Promise.all(["600 90px Teko", "500 60px Teko", "600 30px Barlow"].map(f => document.fonts.load(f))); } catch (e) {}
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const tm = TEAM[c.t] || {k:c.t, n:c.t, c1:"#444", c2:"#999"}, v = VAR[c.v];
  // Hintergrund: Stadion bei Nacht
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#02050c"); g.addColorStop(.55, "#0a1830"); g.addColorStop(1, "#050b18"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W / 2, 520, 50, W / 2, 520, 700); g.addColorStop(0, tm.c1 + "cc"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#1f6428"; x.beginPath(); x.moveTo(0, 1180); x.lineTo(W, 1180); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${.2 + Math.random() * .6})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * 300, .8 + Math.random() * 1.8, 0, 7); x.fill(); }
  // Lichtstrahlen
  x.save(); x.globalAlpha = .12; x.fillStyle = "#fff3c4"; [[120, -40], [960, -40]].forEach(([a]) => { x.beginPath(); x.moveTo(a - 30, 0); x.lineTo(a + 30, 0); x.lineTo(W / 2 + (a - W / 2) * .1 + 260, H); x.lineTo(W / 2 + (a - W / 2) * .1 - 260, H); x.fill(); }); x.restore();
  // Karte
  const cw = 600, ch = 840, cx0 = (W - cw) / 2, cy0 = 150;
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 60; x.shadowOffsetY = 30;
  const fr = FR[v.k] || FR.basis; g = x.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + ch); g.addColorStop(0, fr[0]); g.addColorStop(.5, fr[1]); g.addColorStop(1, fr[0]);
  if (v.k === "one") { ["#ff004c", "#ffb800", "#3dff6e", "#00c3ff", "#b14bff"].forEach((col, i) => g.addColorStop(i / 4, col)); }
  x.fillStyle = g; rr(0, x, cx0, cy0, cw, ch, 36); x.fill(); x.restore();
  try {
    const svg = cardArt(c, tm).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/class="flash"[^>]*?(?=cx=)/g, "");
    const im = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    x.save(); rr(0, x, cx0 + 18, cy0 + 18, cw - 36, ch - 36, 24); x.clip(); x.drawImage(im, cx0 + 18, cy0 + 18, cw - 36, ch - 36); x.restore();
  } catch (e) { x.fillStyle = "#0a1222"; rr(0, x, cx0 + 18, cy0 + 18, cw - 36, ch - 36, 24); x.fill(); }
  // Glanz
  x.save(); rr(0, x, cx0 + 18, cy0 + 18, cw - 36, ch - 36, 24); x.clip(); g = x.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + ch * .6);
  g.addColorStop(.3, "rgba(255,255,255,0)"); g.addColorStop(.45, "rgba(255,255,255,.28)"); g.addColorStop(.6, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(cx0, cy0, cw, ch); x.restore();
  // Namensschild
  const py = cy0 + ch - 230; x.save(); rr(0, x, cx0 + 18, cy0 + 18, cw - 36, ch - 36, 24); x.clip();
  x.fillStyle = tm.c1; x.beginPath(); x.moveTo(cx0, py + 40); x.lineTo(cx0 + cw, py); x.lineTo(cx0 + cw, cy0 + ch); x.lineTo(cx0, cy0 + ch); x.fill();
  x.fillStyle = tm.c2; x.fillRect(cx0 + cw * .72, py, 12, 400); x.fillStyle = "rgba(0,0,0,.72)"; x.fillRect(cx0, cy0 + ch - 70, cw, 70); x.restore();
  x.fillStyle = "#fff"; x.textAlign = "left"; let fs = Math.min(92, 1000 / Math.max(8, c.nm.length)); x.font = `600 ${fs}px Teko, Impact, sans-serif`;
  x.shadowColor = "rgba(0,0,0,.5)"; x.shadowOffsetY = 4; x.fillText(c.nm.toUpperCase(), cx0 + 40, py + 120); x.shadowColor = "transparent";
  x.font = "600 30px Barlow, Arial, sans-serif"; x.fillStyle = "rgba(255,255,255,.92)"; x.fillText(`${tm.n} · ${(POS[c.p] || [c.p])[0]}`, cx0 + 40, py + 162);
  x.fillStyle = "#ffd75e"; x.font = "500 30px Teko, sans-serif"; x.fillText("★".repeat(c.ti) + "☆".repeat(5 - c.ti), cx0 + cw - 190, py + 60);
  x.textAlign = "center"; x.font = "600 30px Barlow, Arial, sans-serif"; x.fillStyle = "#e8edf5"; x.fillText(`${v.ico} ${v.n.toUpperCase()}`, W / 2, cy0 + ch - 24);
  // OVR und Seriennummer
  g = x.createLinearGradient(0, cy0 + 50, 0, cy0 + 150); g.addColorStop(0, "#fff2a8"); g.addColorStop(1, "#d4a017"); x.fillStyle = g; rr(0, x, cx0 + cw - 130, cy0 + 50, 90, 100, 16); x.fill();
  x.fillStyle = "#1a1405"; x.font = "600 64px Teko, Impact, sans-serif"; x.fillText(String(ovr(c)), cx0 + cw - 85, cy0 + 118); x.font = "700 18px Barlow, Arial"; x.fillText("OVR", cx0 + cw - 85, cy0 + 140);
  x.fillStyle = tm.c2; rr(0, x, cx0 + 40, cy0 + 50, 96, 100, 14); x.fill(); x.fillStyle = tm.c1; rr(0, x, cx0 + 46, cy0 + 56, 84, 88, 10); x.fill();
  x.fillStyle = "#fff"; x.font = "600 46px Teko, Impact"; x.fillText(tm.k, cx0 + 88, cy0 + 116);
  if (v.of) { const s = String(c.s).padStart(String(v.of).length, "0") + "/" + v.of; x.fillStyle = "rgba(0,0,0,.8)"; rr(0, x, W / 2 - 80, cy0 + 60, 160, 50, 25); x.fill(); x.fillStyle = "#ffd75e"; x.font = "500 40px Teko"; x.fillText(s, W / 2, cy0 + 98); }
  if (v.auto) { x.save(); x.translate(W / 2, py - 40); x.rotate(-.04); x.fillStyle = "#fffdf5"; rr(0, x, -220, -45, 440, 90, 14); x.fill(); x.fillStyle = "#1238c9"; x.font = "italic 52px 'Brush Script MT','Segoe Script',cursive"; x.fillText(c.nm, 0, 18); x.restore(); }
  // Wert und Absender
  x.textAlign = "center"; x.fillStyle = "#e8c76a"; x.font = "600 34px Teko, sans-serif"; x.fillText("SPIELWERT (FIKTIV)", W / 2, 1060);
  x.fillStyle = "#ffd75e"; x.shadowColor = "rgba(255,200,60,.7)"; x.shadowBlur = 24; x.font = "500 110px Teko, Impact, sans-serif"; x.fillText(fmt(c.val), W / 2, 1160); x.shadowBlur = 0;
  x.fillStyle = "#fff"; x.font = "600 54px Teko, Impact, sans-serif"; x.fillText("FOOTBALL-ADVENTSKALENDER 2026", W / 2, 95);
  x.fillStyle = "rgba(255,255,255,.85)"; x.font = "600 28px Barlow, Arial"; x.fillText((c.dn ? `🎄 Türchen ${c.dn}` : "🛒 Pack-Shop") + " · Spaß-Sammelkarte, Werte erfunden", W / 2, 1300);
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
const shDlg = makeDlg("shareDlg", "Karte teilen");
async function shareCard(c) {
  if (!c) return;
  S.tick(); let blob;
  try { blob = await cardImage(c); } catch (e) { toast("Das Bild konnte nicht erstellt werden."); return; }
  if (!blob) { toast("Das Bild konnte nicht erstellt werden."); return; }
  const name = "karte-" + c.nm.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png";
  const file = new File([blob], name, {type:"image/png"}), text = `Schau mal: ${c.nm} · ${VAR[c.v].n} · ${fmt(c.val)} (fiktiv) – Football-Adventskalender 2026 🏈`;
  if (navigator.canShare && navigator.canShare({files:[file]})) {
    try { await navigator.share({files:[file], text}); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  body(shDlg).innerHTML = `<h2>📤 Karte teilen</h2><img class="sharepv" src="${url}" alt="${esc(text)}"><p class="gsub">Auf dem Handy: Bild lange drücken und „Sichern“ oder „Teilen“ wählen.</p>` +
    `<div class="grow" style="justify-content:center"><a class="gcta gold" href="${url}" download="${name}" style="text-decoration:none">⬇ Bild speichern</a></div>`;
  openDlg(shDlg);
}
// Teilen-Knöpfe in Türchen-Dialog und Großansicht
const sb1 = document.createElement("button"); sb1.type = "button"; sb1.className = "gcta dark sharebtn"; sb1.innerHTML = "📤<span> Teilen</span>"; sb1.setAttribute("aria-label", "Karte teilen");
sb1.addEventListener("click", () => shareCard(cards[current])); document.querySelector("#mInfo .valbox").appendChild(sb1);
let zmCardData = null;
const zx = $("zmX"), zb = document.createElement("div"); zb.className = "zm-btns"; zx.parentNode.insertBefore(zb, zx);
const sb2 = document.createElement("button"); sb2.type = "button"; sb2.className = "gcta dark"; sb2.textContent = "📤 Teilen"; zb.append(sb2, zx);
sb2.addEventListener("click", () => shareCard(zmCardData));
const _zoom = zoomCard; zoomCard = function (c) { zmCardData = c; S.flip(); return _zoom.apply(this, arguments); };

/* ================= Menü: Sound, Sicherung, Erinnerung, Vergleich, Hinweise ================= */
const legalTxt = (document.querySelector("footer") || {}).textContent || "";
const mDlg = makeDlg("menuDlg", "Menü");
const exportCode = () => {
  const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(STORE) && !k.endsWith("-entwickler")) d[k] = localStorage.getItem(k); }
  return "AK26-" + b64e(JSON.stringify({v:1, at:new Date().toISOString(), d}));
};
function parseCode(t) {
  t = String(t || "").trim().replace(/\s+/g, ""); if (!t.startsWith("AK26-")) throw new Error("Das ist kein Sicherungscode (er beginnt mit AK26-).");
  const o = JSON.parse(b64d(t.slice(5))); if (!o || !o.d || typeof o.d !== "object") throw new Error("Der Code ist unvollständig.");
  const keys = Object.keys(o.d).filter(k => k.startsWith(STORE)); if (!keys.length) throw new Error("Im Code ist kein Spielstand.");
  return o;
}
function renderMenu() {
  body(mDlg).innerHTML = `<h2>⚙️ Menü</h2><p class="gsub">Einstellungen, Sicherung und mehr</p>
  <div class="gsec"><h3>🔊 Spielgefühl</h3>
    <div class="gtog"><span>Sound</span><button type="button" class="sw" role="switch" id="swSnd" aria-checked="${!!app.snd}" aria-label="Sound"></button></div>
    <div class="gtog"><span>Vibration</span><button type="button" class="sw" role="switch" id="swHap" aria-checked="${!!app.hap}" aria-label="Vibration"></button></div>
    <p style="margin:8px 0 0;font-size:.8rem">Auf dem iPhone ist der Ton aus, solange der Lautlos-Schalter an ist. Vibration gibt es auf Android und ab iOS 18. Holo-Karten: Handy beim Aufdecken leicht neigen.</p></div>
  <div class="gsec"><h3>💾 Sicherung</h3><p>Dein ganzes Spiel als Code: Album, Shop-Karten, Spielgeld, Liga, Erfolge. Damit kannst du es auf ein neues Handy mitnehmen oder nach dem Löschen wiederherstellen.</p>
    <div class="grow"><button type="button" class="gcta gold" id="bkMake">Sicherung erstellen</button></div>
    <div id="bkOut" hidden style="margin-top:10px"><textarea class="gta" id="bkCode" readonly aria-label="Sicherungscode"></textarea>
      <div class="grow" style="margin-top:8px"><button type="button" class="gcta dark" id="bkCopy">📋 Kopieren</button><button type="button" class="gcta dark" id="bkFile">📁 Als Datei</button></div><div class="gmsg" id="bkMsg"></div></div>
    <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Sicherung wiederherstellen</summary>
      <p style="margin-top:8px">Code einfügen oder Datei wählen. Achtung: Der Spielstand auf diesem Gerät wird ersetzt.</p>
      <textarea class="gta" id="rsCode" placeholder="AK26-…" aria-label="Sicherungscode einfügen"></textarea>
      <div class="grow" style="margin-top:8px"><label class="gcta dark" style="display:inline-block">📁 Datei wählen<input type="file" id="rsFile" accept=".txt,.json,text/plain" hidden></label><button type="button" class="gcta" id="rsGo">Wiederherstellen</button></div>
      <div class="gmsg" id="rsMsg"></div></details></div>
  <div class="gsec"><h3>📅 Erinnerung</h3><p>Kein Türchen verpassen: Fügt deinem Handy-Kalender eine tägliche Erinnerung um 8 Uhr hinzu, bis zum Ende der Playoffs am 14. Februar.</p>
    <div class="grow"><a class="gcta green" href="erinnerung.ics" target="_blank" rel="noopener" style="text-decoration:none">📅 Zum Kalender hinzufügen</a></div></div>
  <div class="gsec"><h3>🤝 Mit Freunden vergleichen</h3><p>Schick deinen Vergleichs-Link an Freunde. Öffnen sie ihn in ihrer App, sehen sie euer Duell: Albumwert, Hits, Erfolge.</p>
    <input class="gin" id="vsNick" maxlength="20" placeholder="Dein Spitzname" value="${esc(app.nick || "")}" aria-label="Dein Spitzname">
    <div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" id="vsShare">📤 Vergleichs-Link teilen</button></div>
    <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Link eines Freundes einfügen</summary>
      <textarea class="gta" id="vsIn" style="margin-top:8px" placeholder="https://…#vs=…" aria-label="Vergleichs-Link"></textarea>
      <div class="grow" style="margin-top:8px"><button type="button" class="gcta dark" id="vsGo">Vergleichen</button></div><div class="gmsg" id="vsMsg"></div></details></div>
  <div class="gsec"><h3>ⓘ Hinweise</h3><p class="legal">${esc(legalTxt)}</p></div>`;
  const sw = (id, key) => $(id).addEventListener("click", e => { app[key] = app[key] ? 0 : 1; saveApp(); e.currentTarget.setAttribute("aria-checked", String(!!app[key])); if (key === "snd" && app.snd) { S.init(); S.coin(); } if (key === "hap") haptic(30); });
  sw("swSnd", "snd"); sw("swHap", "hap");
  $("bkMake").addEventListener("click", () => { $("bkCode").value = exportCode(); $("bkOut").hidden = false; $("bkMsg").textContent = ""; S.coin(); });
  $("bkCopy").addEventListener("click", () => copyText($("bkCode").value, $("bkMsg")));
  $("bkFile").addEventListener("click", async () => {
    const code = $("bkCode").value, name = `adventskalender-sicherung-${TODAY}.txt`, file = new File([code], name, {type:"text/plain"});
    if (navigator.canShare && navigator.canShare({files:[file]})) { try { await navigator.share({files:[file]}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    $("bkMsg").className = "gmsg"; $("bkMsg").textContent = "Datei wird gespeichert. Falls nichts passiert: Code kopieren und z. B. in die Notizen einfügen.";
  });
  $("rsFile").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { $("rsCode").value = t.trim(); }); });
  let armed = false;
  $("rsGo").addEventListener("click", () => {
    const m = $("rsMsg"); let o;
    try { o = parseCode($("rsCode").value); } catch (e) { m.className = "gmsg err"; m.textContent = e.message; armed = false; return; }
    if (!armed) { armed = true; m.className = "gmsg err"; m.textContent = `Sicherung vom ${new Date(o.at).toLocaleString("de-DE")} gefunden. Nochmal tippen, um deinen jetzigen Spielstand zu ersetzen.`; $("rsGo").textContent = "Ja, ersetzen"; return; }
    try {
      Object.keys(localStorage).filter(k => k.startsWith(STORE) && !k.endsWith("-entwickler")).forEach(k => localStorage.removeItem(k));
      Object.entries(o.d).forEach(([k, v]) => { if (k.startsWith(STORE)) localStorage.setItem(k, v); });
      m.className = "gmsg"; m.textContent = "✔ Wiederhergestellt. Die App startet neu …"; setTimeout(() => location.reload(), 900);
    } catch (e) { m.className = "gmsg err"; m.textContent = "Speichern nicht möglich: " + e.message; }
  });
  $("vsNick").addEventListener("change", e => { app.nick = e.target.value.trim().slice(0, 20); saveApp(); });
  $("vsShare").addEventListener("click", async () => {
    app.nick = $("vsNick").value.trim().slice(0, 20); saveApp();
    const url = location.href.split("#")[0] + "#vs=" + b64url(JSON.stringify(myStats())), text = `🏈 Mein Football-Adventskalender: ${short(total() + shopValue())} Albumwert. Schaffst du mehr?`;
    if (navigator.share) { try { await navigator.share({text, url}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    copyText(text + " " + url, $("vsMsg"));
  });
  $("vsGo").addEventListener("click", () => { const t = $("vsIn").value, i = t.indexOf("#vs="); try { showVs(i >= 0 ? t.slice(i + 4) : t.trim()); } catch (e) { $("vsMsg").className = "gmsg err"; $("vsMsg").textContent = "Der Link ist ungültig."; } });
}
function myStats() {
  const s = stats(), best = Object.values(ownedMap()).sort((a, b) => b.val - a.val)[0];
  const o = {nk:app.nick || "", t:myTeam || "", v:Math.round(s.allV), cv:Math.round(s.calV), a:s.album, h:s.hits, r:s.rv, ac:achDone(), st:s.st, pw:teamPower(), b:best ? {n:best.nm, k:VAR[best.v].n, v:Math.round(best.val)} : null};
  const X = window.X26; if (X && X.vsExtra) Object.assign(o, X.vsExtra());
  return o;
}
const vsDlg = makeDlg("vsDlg", "Vergleich");
function showVs(code) {
  const o = JSON.parse(b64urlD(code)), me = myStats(); if (!o || typeof o !== "object") throw new Error("bad");
  const num = x => Number.isFinite(+x) ? +x : 0;
  const rows = [["Gesamtwert (fiktiv)", "v", short], ["Kalenderwert", "cv", short], ["Türchen aufgedeckt", "r", de], ["Spieler im Album", "a", de], ["Hits", "h", de], ["Erfolge", "ac", de], ["Serie (Tage)", "st", de], ["Playoff-Stärke", "pw", x => x + " OVR"]];
  const fn = esc(String(o.nk || "Freund").slice(0, 20)), ft = TEAM[o.t] ? TEAM[o.t].n : "–";
  let mw = 0, fw = 0;
  const tr = rows.map(([l, k, f]) => { const a = num(me[k]), b = num(o[k]); if (a > b) mw++; else if (b > a) fw++;
    return `<tr><td>${l}</td><td class="${a > b ? "w" : ""}">${esc(f(a))}</td><td class="${b > a ? "w" : ""}">${esc(f(b))}</td></tr>`; }).join("");
  const bt = x => x && x.n ? `${esc(String(x.n).slice(0, 40))}<br><small>${esc(String(x.k || "").slice(0, 30))} · ${esc(short(num(x.v)))}</small>` : "–";
  body(vsDlg).innerHTML = `<h2>🤝 Duell</h2><p class="gsub">${mw > fw ? "🏆 Du liegst vorne!" : fw > mw ? `🔥 ${fn} liegt vorne – hol auf!` : "⚖️ Unentschieden!"} (${mw} : ${fw})</p>` +
    `<div class="gsec" style="overflow-x:auto"><table class="vs"><thead><tr><th></th><th>Du</th><th>${fn}</th></tr></thead><tbody><tr><td>Team</td><td>${esc(TEAM[myTeam] ? TEAM[myTeam].n : "–")}</td><td>${esc(ft)}</td></tr>${tr}` +
    `<tr><td>Beste Karte</td><td>${bt(me.b)}</td><td>${bt(o.b)}</td></tr></tbody></table></div>${window.X26 && X26.vsHtml ? X26.vsHtml(o) : ""}<p class="legal">Die Werte stammen aus dem Link deines Freundes und sind nicht überprüft. Alle Werte fiktiv.</p>`;
  dlgs.forEach(w => w.classList.remove("show")); openDlg(vsDlg); S.horn();
}

/* ================= Dock und Kopfzeile ================= */
const foot = document.querySelector("footer");
foot.classList.add("dockbar"); foot.setAttribute("aria-label", "Hauptmenü");
foot.innerHTML = `<nav class="dock">` +
  [["album", "📒", "Album"], ["shop", "🛒", "Shop"], ["heute", "🎄", "Heute"], ["du", "🃏", "Duell"], ["klub", "🧩", "Klub"], ["menu", "⚙️", "Menü"]]
    .map(([k, i, n]) => `<button type="button" class="dk" data-dk="${k}"><i aria-hidden="true">${i}</i><b>${n}</b><small id="dk-${k}"></small></button>`).join("") + `</nav>`;
if (typeof fitFoot === "function") fitFoot();
foot.addEventListener("click", e => {
  const b = e.target.closest("[data-dk]"); if (!b) return; const k = b.dataset.dk;
  if (k === "album") $("albBtn").click(); else if (k === "shop") $("shopBtn").click(); else if (k === "mg") $("mgBtn").click(); else if (k === "du") { const X = window.X26; if (X && X.openDuel) X.openDuel(); else $("mgBtn").click(); }
  else if (k === "ach") openAch(); else if (k === "heute" || k === "klub") { const X = window.X26; if (X) X[k === "heute" ? "openHeute" : "openKlub"](); } else { renderMenu(); openDlg(mDlg); }
});
const poBtn = document.createElement("button"); poBtn.type = "button"; poBtn.className = "teambtn pobtn"; poBtn.id = "poBtn";
$("teamBtn").after(poBtn); poBtn.addEventListener("click", openPo);
function pip(el, n) { let p = el.querySelector(".pip"); if (!n) { if (p) p.remove(); return; } if (!p) { p = document.createElement("span"); p.className = "pip"; el.appendChild(p); } p.textContent = n; }
function updDock() {
  const set = (k, t) => { const e = $("dk-" + k); if (e && e.textContent !== t) e.textContent = t; };
  set("album", revealed().length + "/24"); set("shop", eur(tcg.money));
  const X = window.X26, xd = X && X.dock ? X.dock() : {};
  set("mg", tcg.lg && LIGEN[tcg.lg.d] ? LIGEN[tcg.lg.d].n : ""); set("du", xd.du || ""); set("heute", xd.heute || ""); set("klub", xd.klub || achDone() + "/" + ACH.length); set("menu", app.snd ? "🔊 an" : "🔇 aus");
  const q = s => foot.querySelector(`[data-dk="${s}"]`);
  pip(q("album"), count() - revealed().length || (today && today <= 24 && !has(today) ? "!" : 0));
  pip(q("shop"), 0); pip(q("heute"), xd.heutePip || 0); if (q("du")) pip(q("du"), xd.duPip || 0); pip(q("klub"), (app.newAch || 0) + (xd.klubPip || 0));
  const ph = poPhase();
  poBtn.classList.toggle("soon", ph === "pre");
  poBtn.textContent = ph === "pre" ? `🏟️ Playoffs · in ${daysTo(PO_S)} T.` : ph === "on" ? "🏟️ Playoffs" : "🏟️ Saison-Bilanz";
  pip(poBtn, packReady() || nextGame() ? "!" : 0);
}
const _setStatus = setStatus; setStatus = function () { const r = _setStatus.apply(this, arguments); try { updDock(); checkAch(); } catch (e) {} return r; };

/* ================= Sound und Vibration an die Spielmomente hängen ================= */
document.addEventListener("click", e => {
  const t = e.target;
  const door = t.closest && t.closest(".door");
  if (door) { const n = +door.dataset.n; if (n > unlocked) { S.whistle(); haptic([40, 60, 40]); } else if (!has(n)) { S.thud(); setTimeout(S.whoosh, 60); haptic(25); } else S.tick(); return; }
  if (t.closest("#pack") && $("rv").classList.contains("s-pack")) { S.tear(); haptic(30); return; }
  if (t.closest("#flip") && $("rv").classList.contains("s-back")) {
    S.flip(); haptic(15); const n = current;
    setTimeout(() => { const c = cards[n]; if (!c || current !== n) return; const v = VAR[c.v], lv = v.of === 1 ? 3 : v.m >= 200 ? 2 : v.m >= 40 ? 1 : 0;
      S.chime(lv); if (lv >= 1) { S.cheer(lv >= 2 ? 3 : 1.6); haptic(lv >= 2 ? [40, 50, 40, 50, 80] : [30, 40, 30]); } }, 540);
    return;
  }
  if (t.closest("#opPack")) { S.tear(); haptic(30); return; }
  const oc = t.closest(".oc");
  if (oc && !oc.classList.contains("on")) { S.flip(); haptic(12); setTimeout(() => { const lv = oc.classList.contains("g3") ? 3 : oc.classList.contains("g2") ? 2 : oc.classList.contains("g1") ? 1 : -1; if (lv >= 0) { S.chime(lv); if (lv >= 2) S.cheer(2); haptic([25, 40, 25]); } }, 500); return; }
  if (t.closest("button, .dk, a.gcta, label.gcta, .pteam")) S.tick();
}, true);
const _toast = toast; toast = function (msg) { if (/\+[\d.,]+\s?€/.test(String(msg))) S.coin(); return _toast.apply(this, arguments); };

/* ================= Nach dem Start ================= */
function afterStart() {
  updDock(); checkAch(); if (window.X26 && X26.afterStart) X26.afterStart();
  const h = location.hash; if (h.startsWith("#vs=")) { try { showVs(h.slice(4)); } catch (e) { toast("Der Vergleichs-Link ist ungültig."); } history.replaceState(null, "", location.pathname + location.search); }
  if (!app.tour && myTeam) { app.tour = 1; saveApp(); }
}
window.G26 = {app, saveApp, S, haptic, makeDlg, openDlg, closeDlg, body, dlgs, b64url, b64urlD, copyText, checkAch, ACH, stats, streak, updDock, achDone, openAch, teamPower, poPhase, myStats, showVs, TODAY, clamp};
updDock(); saveApp();
}
