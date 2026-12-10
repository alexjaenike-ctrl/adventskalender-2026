/* Football-Adventskalender 2026 – Plus-Paket, „Klub“
   Aufgaben-Tausch (SBC), Chrom-Werkstatt, Evolutionen, Sammler-Level, Vitrine, Embleme, Geheime Missionen,
   Tauschen und Schenken per Code, Freundes-Serie, Trainerstab. */
{
const Q = window.G26, X = window.X26, px = X.px, save = X.save, TODAY = X.TODAY, S = Q.S, haptic = Q.haptic;
const obj = k => { if (!px[k] || typeof px[k] !== "object" || Array.isArray(px[k])) px[k] = {}; };
["sbc", "evo", "secDone", "escrow", "staff", "fs", "clC", "fsC"].forEach(obj);
if (!Array.isArray(px.vit)) px.vit = []; if (!Array.isArray(px.emb)) px.emb = []; if (!Array.isArray(px.redeem)) px.redeem = [];
px.chrome = px.chrome || 0; px.vitBg = px.vitBg || 0;
const dlg = Q.makeDlg("klubDlg", "Klub"); dlg.classList.add("xdlg");
let tab = "aufgaben", sub = null, sel = new Set(), tmp = null;
const isoOff = n => { const d = new Date(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1, +TODAY.slice(8, 10)); d.setDate(d.getDate() + n); return isoDay(d); };
const vIco = c => VAR[c.v].ico;
const row = (c, on, tag) => `<button type="button" class="crow${on ? " on" : ""}" data-id="${c.id}"><span class="cv">${vIco(c)}</span><span class="ct"><b>${esc(c.nm)}</b><small>${esc(c.t)} · ${esc(c.p)} · ${esc(VAR[c.v].n)}${c.ed ? " · " + X.ED[c.ed].ico : ""} · OVR ${ovr(c)}</small></span>${tag ? `<em>${esc(tag)}</em>` : ""}</button>`;
const mini = (c, k) => `<span class="mini" style="--mk:${k}"><span class="mini-in">${cardHTML(c)}</span></span>`;
const viewC = a => { const c = X.unpackC(a); if (c) tcg.id--; return c; };
const albumIds = () => { const m = ownedMap(), s = new Set(); Object.values(m).forEach(c => { if (c.id) s.add(c.id); }); return s; };
// Karten, die gerade in einer Evolution stecken, sind gesperrt
X.listen("locks", s => { Object.values(px.evo).forEach(e => { if (e && !e.done && e.id) s.add(e.id); }); });
const usable = () => { const lk = X.lockedIds(); return tcg.coll.filter(c => !lk.has(c.id)); };

/* ================= Aufgaben-Tausch (SBC) ================= */
const avg = l => l.reduce((s, c) => s + ovr(c), 0) / (l.length || 1);
const SBCS = [
  {k:"tausch", ico:"🧝", n:"Wichtel-Tausch", d:"3 beliebige Karten", cnt:3, rep:"day", rew:{p:"rookie"}, ok:() => true},
  {k:"drei", ico:"🌍", n:"Drei-Länder-Eck", d:"3 Karten aus 3 verschiedenen Teams, Ø OVR mindestens 65", cnt:3, rep:"day", rew:{p:"pro"}, ok:l => new Set(l.map(c => c.t)).size === 3 && avg(l) >= 65},
  {k:"div", ico:"🗺️", n:"Division-Dominanz", d:"4 Karten aus derselben Division", cnt:4, rep:"day", rew:{m:250}, ok:l => new Set(l.map(c => TEAM[c.t].d)).size === 1},
  {k:"line", ico:"🧱", n:"Bollwerk", d:"5 Linemen (OT, OL, EDGE oder DT)", cnt:5, rep:"day", rew:{m:400}, ok:l => l.every(c => ["OT", "OL", "EDGE", "DT"].includes(c.p))},
  {k:"chrom", ico:"✨", n:"Chrom-Sammler", d:"5 Karten, davon mindestens 2 Refractor oder besser", cnt:5, rep:"day", rew:{p:"allpro"}, ok:l => l.filter(c => VAR[c.v].m >= 3).length >= 2},
  {k:"express", ico:"🚂", n:"Nordpol-Express", d:"8 Karten aus 8 verschiedenen Teams", cnt:8, rep:"once", rew:{m:1500}, ok:l => new Set(l.map(c => c.t)).size === 8},
  {k:"elf", ico:"🎄", n:"Weihnachts-Elf", d:"11 Karten, Ø OVR mindestens 72, mindestens 1 Hit", cnt:11, rep:"once", rew:{xm:1}, ok:l => avg(l) >= 72 && l.some(isHit)}
];
const sbcOpen = s => { const st = px.sbc[s.k] || {}; return s.rep === "day" ? st.last !== TODAY : !st.n; };
const rewTxt = r => r.p ? PACK[r.p].n : r.m ? eur(r.m) : "exklusive Weihnachts-Elf-Karte (Gold)";
function sbcSubmit(k) {
  const s = SBCS.find(x => x.k === k); if (!s || !sbcOpen(s)) return;
  const list = usable().filter(c => sel.has(c.id));
  if (list.length !== s.cnt || !s.ok(list)) return;
  X.removeCards(list.map(c => c.id)); sel.clear();
  const st = px.sbc[k] = px.sbc[k] || {}; st.last = TODAY; st.n = (st.n || 0) + 1; save();
  X.inc("sbc"); X.addXP(40, "Aufgabe gelöst"); S.fanfare(); haptic([30, 40, 30]);
  if (s.rew.m) { X.giveMoney(s.rew.m, `${s.ico} ${s.n}`); sub = null; render(); }
  else if (s.rew.p) X.openFreePack(s.rew.p, `${s.ico} ${s.n}: ${PACK[s.rew.p].n}`, {back:() => open("aufgaben")});
  else { const c = X.randCard("hof", null, v => v.k === "gold"); c.xm = 1; c.val = X.cardVal(c); X.giveCards([c]); flushMsgs(); sub = null; render(); setTimeout(() => zoomCard(c), 300); toast(`🎄 Weihnachts-Elf: ${c.nm} ist deine exklusive Karte!`, 3600); }
}

/* ================= Chrom-Werkstatt ================= */
const melt = c => { const v = VAR[c.v]; return v.k === "basis" ? 1 : v.k === "refr" ? 3 : v.relic ? 6 : Math.round(4 + Math.sqrt(v.m) * 2); };
const UPG = {basis:["refr", 20], refr:["blue", 60], blue:["green", 100], green:["gold", 160], gold:["orange", 260], orange:["black", 400], black:["red", 700], red:["sf", 2000]};
function doMelt(ids) {
  const set = new Set(ids), list = usable().filter(c => set.has(c.id)); if (!list.length) return;
  const g = list.reduce((s, c) => s + melt(c), 0);
  X.removeCards(list.map(c => c.id)); px.chrome += g; save(); sel.clear();
  S.coin(); haptic(20); toast(`⚙️ ${list.length} ${list.length === 1 ? "Karte" : "Karten"} eingeschmolzen: +${g} Chrom`); render();
}
// Alle echten Doppelten auf einmal entfernen (beste Version jedes Spielers bleibt, gesperrte Karten bleiben)
const allDupes = () => { const lk = X.lockedIds(); return X.dupes().filter(c => !lk.has(c.id)); };
function meltAll(after) {
  const list = allDupes(); if (!list.length) { toast("Keine Doppelten vorhanden. 👍"); return; }
  const g = list.reduce((s, c) => s + melt(c), 0);
  if (!confirm(`Wirklich alle ${list.length} doppelten Karten entfernen?\n\nDeine beste Version jedes Spielers bleibt im Album. Du bekommst dafür ${g} ⚙️ Chrom.`)) return;
  doMelt(list.map(c => c.id)); X.inc("meltAll");
  if (after) after();
}
X.allDupes = allDupes; X.meltAll = meltAll; X.meltVal = melt;
// 1/1-Aufwertung: Einzelstücke Stufe für Stufe stärker machen (+4 OVR je Stufe, bis 120)
const oneCost = c => { const L = (c.pr || 0) + 1; return {ch:10 * L, m:30000 * L}; };
// Shop- und Kalender-Einzelstücke; Schlüssel "s<id>" (Shop) oder "d<Türchen>" (Kalender)
const oneList = () => [...revealed().map(n => [cards[n], "d" + n]), ...tcg.coll.map(c => [c, "s" + c.id])].filter(x => isOne(x[0])).sort((a, b) => ovr(b[0]) - ovr(a[0]));
function doOne(key) {
  const c = key[0] === "d" ? cards[key.slice(1)] : X.findCard(+key.slice(1)); if (!c || !isOne(c) || (c.pr || 0) >= ONE_MAX) return;
  const k = oneCost(c); if (px.chrome < k.ch || tcg.money < k.m) { toast("Dafür fehlt noch Chrom oder Spielgeld."); return; }
  const o0 = ovr(c); px.chrome -= k.ch; tcg.money -= k.m; c.pr = (c.pr || 0) + 1; if (!c.ad) c.val = X.cardVal(c);
  save(); saveTcg(); saveCards(); X.inc("one"); setStatus(); updMoney();
  S.chime(3); haptic([30, 40, 30, 40, 60]); toast(`💎 ${c.nm} ist jetzt Stufe ${c.pr}: ${o0} → ${ovr(c)} OVR`, 3000);
  if (!reduceMotion) rain(["💎", "✨"], 20, false); render(); setTimeout(() => zoomCard(c), 250);
}
function doUpg(id) {
  const c = X.findCard(id); if (!c) return; const u = UPG[c.v]; if (!u || px.chrome < u[1]) return;
  px.chrome -= u[1]; c.v = u[0]; c.s = VAR[u[0]].of ? 1 + Math.floor(rnd() * VAR[u[0]].of) : 0; c.val = X.cardVal(c); c.upg = (c.upg || 0) + 1;
  if (c.upg >= 3) px.sec.upg3 = px.sec.upg3 || TODAY;
  save(); saveTcg(); X.inc("upg"); setStatus(); updMoney();
  S.chime(VAR[c.v].m >= 60 ? 2 : 1); haptic([30, 40, 30]); render(); setTimeout(() => zoomCard(c), 200);
}

/* ================= Evolutionen ================= */
const EVOS = [
  {k:"sprint", ico:"❄️", n:"Schneeflocken-Sprinter", d:"WR oder RB mit höchstens 80 OVR", el:c => ["WR", "RB"].includes(c.p) && ovr(c) <= 80, t:[["td", 3, "3 Touchdowns im Minispiel"], ["door", 2, "2 Türchen öffnen"]], b:4},
  {k:"arm", ico:"🧊", n:"Eis-Arm", d:"QB mit höchstens 85 OVR", el:c => c.p === "QB" && ovr(c) <= 85, t:[["fd", 15, "15 First Downs im Minispiel"], ["win", 1, "1 Minispiel gewinnen"]], b:4},
  {k:"wall", ico:"🧱", n:"Lebkuchen-Mauer", d:"OT, OL, EDGE oder DT mit höchstens 80 OVR", el:c => ["OT", "OL", "EDGE", "DT"].includes(c.p) && ovr(c) <= 80, t:[["game", 3, "3 Minispiele spielen"], ["pack", 3, "3 Packs öffnen"]], b:5},
  {k:"def", ico:"🛡️", n:"Polar-Abwehr", d:"LB, CB oder S mit höchstens 82 OVR", el:c => ["LB", "CB", "S"].includes(c.p) && ovr(c) <= 82, t:[["stop", 4, "4 Defense-Stopps im Minispiel"], ["szen", 2, "2 Szenarien mit mindestens 1 Stern"]], b:4},
  {k:"star", ico:"⭐", n:"Weihnachtsstern", d:"jede Karte mit höchstens 88 OVR", el:c => ovr(c) <= 88, t:[["quiz", 2, "2 Tagesrätsel lösen"], ["chest", 3, "3 Glücks-Truhen öffnen"]], b:3}
];
const evoProg = e => { const st = px.evo[e.k]; return e.t.map(([k, n]) => Math.min(n, X.ctr(k) - ((st && st.base && st.base[k]) || 0))); };
const evoReady = e => { const st = px.evo[e.k]; return st && !st.done && st.id && evoProg(e).every((v, i) => v >= e.t[i][1]); };
function evoStart(k, id) {
  const e = EVOS.find(x => x.k === k), c = X.findCard(id); if (!e || !c || px.evo[k] || !e.el(c)) return;
  const base = {}; e.t.forEach(([t]) => { base[t] = X.ctr(t); });
  px.evo[k] = {id, base, at:TODAY}; save(); S.whoosh(); sub = null; render();
}
function evoDone(k) {
  const e = EVOS.find(x => x.k === k); if (!e || !evoReady(e)) return;
  const st = px.evo[k], c = X.findCard(st.id); st.done = TODAY; save();
  if (c) { c.ev = (c.ev || 0) + e.b; c.evn = e.n; saveTcg(); }
  X.inc("evo"); X.addXP(40); S.fanfare(); haptic([40, 50, 40]); if (!reduceMotion) rain(["❄️", "✨", "⭐"], 30, false);
  render(); if (c) setTimeout(() => zoomCard(c), 300);
}

/* ================= Sammler-Level ================= */
const vp = c => { const v = VAR[c.v]; return v.of === 1 ? 60 : v.auto ? 20 : v.of ? 10 : v.relic ? 8 : v.m >= 3 ? 3 : 0; };
function clPts() {
  const m = ownedMap(); let p = 0; Object.values(m).forEach(c => { p += 10 + vp(c); });
  return p + X.ctr("upg") * 15 + X.ctr("evo") * 25 + TEAMS.filter(t => tcg.rew["t-" + t.k]).length * 50;
}
const CL_STEP = 150, clLvl = () => Math.floor(clPts() / CL_STEP) + 1;
const clRew = L => L % 10 === 0 ? {p:"allpro", t:"All-Pro-Pack"} : L % 5 === 0 ? {p:"pro", t:"Pro-Pack"} : {m:Math.min(500, 25 * L), t:eur(Math.min(500, 25 * L))};
const clOpen = () => { const o = [], L = clLvl(); for (let i = 2; i <= L; i++) if (!px.clC[i]) o.push(i); return o; };
function clClaim() {
  const o = clOpen(); if (!o.length) return;
  let m = 0, pk = null;
  for (const L of o) { const r = clRew(L); if (r.p) { if (!pk) { pk = [L, r.p]; px.clC[L] = TODAY; } } else { m += r.m; px.clC[L] = TODAY; } }
  save(); if (m) { tcg.money += m; saveTcg(); updMoney(); toast(`📚 Sammler-Level: +${eur(m)}`); }
  if (pk) X.openFreePack(pk[1], `📚 Sammler-Level ${pk[0]}`, {back:() => open("samm")}); else render();
}

/* ================= Embleme, Vitrine, Geheime Missionen ================= */
const secN = () => Object.keys(px.secDone).length;
const EMB = [
  ["fan", "❤️", "Fan", () => !!myTeam], ["st7", "🔥", "Wochenserie", () => !!Q.app.ach.st7], ["hit", "💎", "Hit-Jäger", () => !!Q.app.ach.hit10],
  ["one", "🌈", "Einzelstück", () => !!Q.app.ach.one], ["lg", "🥇", "Aufsteiger", () => (Q.app.lgMax || 0) >= 1], ["hof", "👑", "Hall of Fame", () => (Q.app.lgMax || 0) >= 4],
  ["po", "🏟️", "Playoff-Held", () => (Q.app.po.wins || 0) >= 1], ["sb", "🏆", "Champion", () => !!Q.app.po.champ], ["quiz", "🧩", "Rätselkönig", () => X.ctr("quiz") >= 5],
  ["pass", "☃️", "Winterpass 30", () => X.passTier() >= 30], ["sec", "🕵️", "Geheimagent", () => secN() >= 3], ["cl", "📚", "Sammler 10", () => clLvl() >= 10],
  ["draft", "🎄", "Draft-Sieger", () => X.ctr("draftw") >= 1], ["god", "🌟", "Glückspilz", () => X.ctr("god") >= 1], ["evo", "❄️", "Evolutionär", () => X.ctr("evo") >= 1]
];
const embOn = () => px.emb.filter(k => { const e = EMB.find(x => x[0] === k); return e && e[3](); }).slice(0, 3);
const BGS = ["Stadion bei Nacht", "Schneesturm", "Gold", "Kaminfeuer", "Polarlicht"];
const SEC = [
  ["god", "🌟", "Glücks-Pack", "Ein Pack, in dem jede Karte ein Hit ist", 500], ["dbl", "✌️", "Doppelpack", "Zwei Hits in einem einzigen Pack", 200],
  ["eve", "🎅", "Heiligabend-Glück", "Am 24. Dezember einen Hit gezogen", 300], ["night", "🌙", "Nachteule", "Ein Pack zwischen 0 und 4 Uhr nachts geöffnet", 150],
  ["perf", "🧤", "Sauberes Spiel", "Ein Minispiel ohne Ballverlust gewonnen", 250], ["td3", "🔥", "Hattrick", "3 Touchdowns in einem Spiel", 250],
  ["wpBest", "🔮", "Hellseher", "Bei der Wunder-Wahl die wertvollste Karte erwischt", 200], ["qz1", "🎯", "Volltreffer", "Das Tagesrätsel im ersten Versuch gelöst", 400],
  ["upg3", "⚙️", "Feinschliff", "Eine Karte dreimal mit Chrom aufgewertet", 250], ["kick", "🦵", "Kanonenfuß", "Ein Field Goal aus mindestens 55 Yards", 250],
  ["divqb", "🧠", "Spielmacher-Division", "Alle 4 Quarterbacks einer Division im Album", 300], ["kk", "🦶", "Kicker-Kabinett", "5 Kicker im Album", 200]
];
function secDyn() {
  const m = ownedMap();
  const divs = {}; TEAMS.forEach(t => { divs[t.d] = divs[t.d] || []; divs[t.d].push(t); });
  if (!px.sec.divqb && Object.values(divs).some(ts => ts.every(t => t.pl.some(p => p.p === "QB" && m[t.k + "|" + p.n])))) px.sec.divqb = TODAY;
  if (!px.sec.kk && Object.values(m).filter(c => c.p === "K").length >= 5) px.sec.kk = TODAY;
}
let secT = 0;
function secCheck() {
  clearTimeout(secT);
  secT = setTimeout(() => {
    secDyn();
    const fresh = SEC.filter(s => px.sec[s[0]] && !px.secDone[s[0]]); if (!fresh.length) return;
    let sum = 0; fresh.forEach(s => { px.secDone[s[0]] = TODAY; sum += s[4]; }); save();
    tcg.money += sum; saveTcg(); updMoney(); S.fanfare(); haptic([30, 40, 30]);
    toast(`🕵️ Geheime ${fresh.length === 1 ? "Mission" : "Missionen"} erfüllt: ${fresh.map(s => s[1] + " " + s[2]).join(", ")} · +${eur(sum)}`, 4200);
  }, 600);
}
X.listen("pack", d => {
  const hr = X.liveNow().getHours();
  (d.packs || []).forEach(p => { const h = p.filter(x => isHit(x.c)).length; if (h >= 2) px.sec.dbl = px.sec.dbl || TODAY; if (h && TODAY.endsWith("-12-24")) px.sec.eve = px.sec.eve || TODAY; });
  if (hr < 4) px.sec.night = px.sec.night || TODAY;
  save(); secCheck();
});
X.listen("ctr", () => secCheck());

/* ================= Tauschen, Schenken, Freundes-Serie ================= */
const CP = "AKT1-";
const mkCode = o => CP + Q.b64url(JSON.stringify(o));
function readCode(t) {
  t = String(t || "").trim(); const i = t.indexOf(CP); if (i < 0) throw new Error("Das ist kein Tausch-, Geschenk- oder Serien-Code (er beginnt mit AKT1-).");
  const o = JSON.parse(Q.b64urlD(t.slice(i + CP.length).split(/\s/)[0])); if (!o || typeof o !== "object" || !o.k) throw new Error("Der Code ist unvollständig.");
  return o;
}
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const nick = () => Q.app.nick || "Ein Freund";
async function shareCode(code, text) {
  const t = text + "\n" + code;
  if (navigator.share) { try { await navigator.share({text:t}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const ok = await Q.copyText(t); toast(ok ? "📋 Code kopiert – schick ihn per WhatsApp oder Nachricht." : "Bitte den Code markieren und kopieren.", 3000);
}
function offerMake() {
  const list = usable().filter(c => sel.has(c.id)); if (!list.length || list.length > 5) return;
  const id = rid(); px.escrow[id] = {c:list, at:TODAY}; X.removeCards(list.map(c => c.id)); save(); sel.clear();
  tmp = {code:mkCode({k:"o", id, nk:nick(), c:list.map(X.packC)}), txt:`🔁 Tauschangebot von ${nick()}: ${list.length} ${list.length === 1 ? "Karte" : "Karten"}. Code im Football-Adventskalender unter Klub → Freunde einfügen:`};
  sub = "code"; render();
}
function offerCancel(id) { const e = px.escrow[id]; if (!e) return; tcg.coll.push(...e.c); delete px.escrow[id]; save(); saveTcg(); updMoney(); setStatus(); toast("Angebot zurückgezogen – die Karten sind wieder da."); render(); }
function giftMake(kind) {
  let o;
  if (kind === "card") { const c = usable().find(x => sel.has(x.id)); if (!c) return; X.removeCards([c.id]); o = {k:"g", id:rid(), nk:nick(), c:[X.packC(c)]}; }
  else { const p = PACK[kind]; if (!p || tcg.money < p.price) { toast("Dafür reicht das Spielgeld nicht."); return; } tcg.money -= p.price; saveTcg(); updMoney(); o = {k:"g", id:rid(), nk:nick(), p:kind}; }
  const msg = ($("gfMsg") && $("gfMsg").value.trim().slice(0, 80)) || ""; if (msg) o.m = msg;
  sel.clear(); tmp = {code:mkCode(o), txt:`🎁 ${nick()} hat dir ein Wichtel-Geschenk geschickt! Code im Football-Adventskalender unter Klub → Freunde einfügen:`}; sub = "code"; render();
}
function codeIn(t) {
  let o; try { o = readCode(t); } catch (e) { return {err:e.message}; }
  const key = o.k + ":" + o.id;
  if (o.k === "s") return {s:o};
  if (o.k === "h") return {h:o};
  if (px.redeem.includes(key)) return {err:"Dieser Code wurde auf diesem Gerät schon eingelöst."};
  if (o.k === "a" && !px.escrow[o.id]) return {err:"Zu dieser Antwort gibt es kein offenes Angebot (schon abgeschlossen oder zurückgezogen)."};
  const cs = (o.c || []).map(viewC).filter(Boolean);
  if ((o.c || []).length !== cs.length) return {err:"Der Code enthält ungültige Karten."};
  return {o, cs};
}
function codeAccept(t) {
  const r = codeIn(t); if (r.err || !r.o) return;
  const o = r.o, key = o.k + ":" + o.id, got = (o.c || []).map(a => X.unpackC(a)).filter(Boolean);
  if (o.k === "o") {
    const give = usable().filter(c => sel.has(c.id)).slice(0, 5);
    X.removeCards(give.map(c => c.id)); px.redeem.push(key); save();
    X.giveCards(got, "🔁 Tausch"); flushMsgs(); sel.clear(); S.fanfare();
    tmp = {code:mkCode({k:"a", id:o.id, nk:nick(), c:give.map(X.packC)}), txt:`✅ ${nick()} nimmt deinen Tausch an! Diesen Antwort-Code in deinem Adventskalender einfügen, um ${give.length} ${give.length === 1 ? "Karte" : "Karten"} zu bekommen:`};
    sub = "code"; render(); return;
  }
  if (o.k === "a") { delete px.escrow[o.id]; px.redeem.push(key); save(); X.giveCards(got, `🔁 Tausch mit ${String(o.nk || "Freund").slice(0, 20)}`); flushMsgs(); S.fanfare(); sub = null; render(); return; }
  if (o.k === "g") {
    px.redeem.push(key); save(); S.fanfare(); if (!reduceMotion) rain(["🎁", "❄️", "✨"], 24, false);
    toast(`🎁 Geschenk von ${String(o.nk || "einem Freund").slice(0, 20)}${o.m ? ": „" + String(o.m).slice(0, 80) + "“" : ""}`, 4200);
    if (o.p && PACK[o.p]) { X.openFreePack(o.p, `🎁 Geschenk: ${PACK[o.p].n}`, {back:() => open("freunde")}); return; }
    X.giveCards(got); flushMsgs(); sub = null; render(); if (got[0]) setTimeout(() => zoomCard(got[0]), 400);
  }
}
const fsCode = () => mkCode({k:"s", id:TODAY, nk:nick(), d:TODAY, st:Q.streak()});
function fsAdd(o) {
  if (o.d !== TODAY && o.d !== isoOff(-1)) return "Der Serien-Code ist nicht von heute oder gestern.";
  if (px.fs.nm && px.fs.nm !== o.nk && (px.fs.days || []).length) { px.fs.days = []; }
  px.fs.nm = String(o.nk || "Freund").slice(0, 20); px.fs.days = Array.from(new Set([...(px.fs.days || []), o.d])).slice(-60); save();
  return "";
}
function fsStreak() {
  const mine = new Set(Q.app.days), fr = new Set(px.fs.days || []);
  let n = 0, i = fr.has(TODAY) ? 0 : -1;
  while (mine.has(isoOff(i)) && fr.has(isoOff(i))) { n++; i--; }
  return n;
}
const FS_REW = [[3, {m:150}, "150 €"], [7, {p:"pro"}, "Pro-Pack"], [14, {p:"allpro"}, "All-Pro-Pack"]];
const fsOpen = () => FS_REW.filter(([n]) => fsStreak() >= n && !px.fsC[n]);
function fsClaim() { const r = fsOpen()[0]; if (!r) return; px.fsC[r[0]] = TODAY; save(); if (r[1].m) { X.giveMoney(r[1].m, `🤝 Freundes-Serie ${r[0]}`); render(); } else X.openFreePack(r[1].p, `🤝 Freundes-Serie ${r[0]} Tage`, {back:() => open("freunde")}); }

/* ================= Trainerstab ================= */
const STAFF = [
  {k:"tak", s:"oc", ico:"🧠", n:"Taktik-Tüftler", d:"Die Defense durchschaut wiederholte Spielzüge 40 % langsamer.", pr:500},
  {k:"arm", s:"oc", ico:"🎯", n:"Wurf-Guru", d:"20 % weniger Interceptions.", pr:500},
  {k:"mot", s:"dc", ico:"📣", n:"Motivator", d:"Die Laune deiner Spieler fällt nie unter „okay“ – kein Grinch.", pr:450},
  {k:"wall", s:"dc", ico:"🛡️", n:"Mauerbauer", d:"Der Gegner punktet nach Ballverlust 6 % seltener.", pr:600},
  {k:"spar", s:"tm", ico:"🦊", n:"Sparfuchs", d:"Packs und Boxen im Shop 10 % günstiger.", pr:700},
  {k:"scout", s:"tm", ico:"🔭", n:"Scout", d:"Wunder-Wahl +1 Karte, Glücks-Truhe +5 % Aufstiegschance.", pr:400}
];
const SLOTN = {oc:"Offensiv-Koordinator", dc:"Defensiv-Koordinator", tm:"Teammanager"};
X.staffHas = k => { const s = STAFF.find(x => x.k === k); if (!s) return false; const h = px.staff[s.s]; return !!(h && h.k === k && h.u >= TODAY); };
[...PACKS, ...BOXES].forEach(p => { if (!p.base) p.base = p.price; });
function applyPrices() { const f = X.staffHas("spar") ? .9 : 1; [...PACKS, ...BOXES].forEach(p => { p.price = Math.round(p.base * f); }); }
applyPrices();
function hire(k) {
  const s = STAFF.find(x => x.k === k); if (!s) return;
  if (tcg.money < s.pr) { toast(`Dafür fehlen ${eur(s.pr - tcg.money)}.`); return; }
  tcg.money -= s.pr; saveTcg(); updMoney(); px.staff[s.s] = {k, u:isoOff(6)}; save(); applyPrices(); S.coin(); haptic(20);
  toast(`${s.ico} ${s.n} ist für 7 Tage an Bord!`); render();
}

/* ================= Ansicht ================= */
const TABS = [["aufgaben", "🧩 Aufgaben"], ["werk", "⚙️ Werkstatt"], ["samm", "📚 Sammler"], ["freunde", "🤝 Freunde"], ["trainer", "📋 Trainer"]];
function render(t) {
  if (t) { tab = t; sub = null; sel.clear(); }
  const L = clLvl(), pts = clPts(), em = embOn().map(k => EMB.find(x => x[0] === k)[1]).join(" ");
  let h = `<h2>🧩 Klub</h2><div class="khead"><span><b>${esc(Q.app.nick || "Dein Klub")}</b> ${em}</span><span>📚 Sammler-Level <b>${L}</b></span><span>⚙️ <b>${px.chrome}</b> Chrom</span>` +
    `<button type="button" class="gcta dark" data-a="ach">🏆 Erfolge ${Q.achDone()}/${Q.ACH.length}</button></div>` +
    `<div class="ktabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}">${n}</button>`).join("")}</div>`;
  if (tab === "aufgaben") {
    if (sub) {
      const s = SBCS.find(x => x.k === sub), alb = albumIds(), dp = new Set(X.dupes().map(c => c.id));
      const list = usable().sort((a, b) => (dp.has(b.id) - dp.has(a.id)) || ovr(a) - ovr(b));
      const chosen = list.filter(c => sel.has(c.id)), ok = chosen.length === s.cnt && s.ok(chosen), warn = chosen.some(c => alb.has(c.id));
      h += `<button type="button" class="hback" data-sub="">‹ Aufgaben</button><div class="gsec"><h3>${s.ico} ${esc(s.n)}</h3><p>${esc(s.d)} · Belohnung: <b>${esc(rewTxt(s.rew))}</b></p>` +
        `<p class="ksel">${chosen.length}/${s.cnt} gewählt ${chosen.length ? `· Ø OVR ${Math.round(avg(chosen))}` : ""} ${ok ? "✅" : ""}</p>` +
        (warn ? `<p class="gmsg err">⚠️ Mindestens eine gewählte Karte ist deine beste Version dieses Spielers – sie verschwindet aus dem Album.</p>` : "") +
        `<div class="grow"><button type="button" class="gcta gold" data-a="sbcGo"${ok ? "" : " disabled"}>Karten abgeben</button></div></div>` +
        `<div class="clist">${list.length ? list.slice(0, 150).map(c => row(c, sel.has(c.id), dp.has(c.id) ? "doppelt" : "")).join("") : `<p class="gsub">Noch keine Shop-Karten. Öffne Packs im Shop!</p>`}</div>`;
    } else {
      h += `<p class="gsub">Gib Karten ab, die die Bedingungen erfüllen, und hol dir Packs und Spielgeld. Doppelte werden zuerst angezeigt.</p><div class="sbcg">` +
        SBCS.map(s => { const o = sbcOpen(s); return `<div class="sbc${o ? "" : " done"}"><span class="si">${s.ico}</span><b>${esc(s.n)}</b><small>${esc(s.d)}</small><em>🎁 ${esc(rewTxt(s.rew))} · ${s.rep === "day" ? "täglich" : "einmalig"}</em>` +
          `<button type="button" class="gcta ${o ? "gold" : "dark"}" data-sbc="${s.k}"${o ? "" : " disabled"}>${o ? "Lösen" : s.rep === "day" ? "✔ morgen wieder" : "✔ erledigt"}</button></div>`; }).join("") + `</div>`;
    }
  } else if (tab === "werk") {
    if (sub === "melt") {
      const list = X.dupes().filter(c => !X.lockedIds().has(c.id)).sort((a, b) => melt(a) - melt(b));
      const g = list.filter(c => sel.has(c.id)).reduce((s, c) => s + melt(c), 0);
      h += `<button type="button" class="hback" data-sub="">‹ Werkstatt</button><div class="gsec"><h3>🔥 Doppelte einschmelzen</h3><p>Nur echte Doppelte – deine beste Version jedes Spielers bleibt im Album. Basis 1 ⚙️, Refractor 3 ⚙️, Hits mehr.</p>` +
        `<button type="button" class="gcta red wide" data-a="meltAll"${list.length ? "" : " disabled"}>🗑️ Alle ${list.length} Doppelten entfernen (+${list.reduce((s, c) => s + melt(c), 0)} ⚙️)</button><div class="grow"><button type="button" class="gcta dark" data-a="selBasis">Alle Basis-Doppelten wählen</button><button type="button" class="gcta gold" data-a="meltGo"${sel.size ? "" : " disabled"}>Einschmelzen (+${g} ⚙️)</button></div></div>` +
        `<div class="clist">${list.length ? list.slice(0, 200).map(c => row(c, sel.has(c.id), "+" + melt(c) + " ⚙️")).join("") : `<p class="gsub">Keine Doppelten vorhanden.</p>`}</div>`;
    } else if (sub === "upg") {
      const m = ownedMap(), list = Object.values(m).filter(c => c.id && UPG[c.v] && !c.ad).sort((a, b) => ovr(b) - ovr(a));
      h += `<button type="button" class="hback" data-sub="">‹ Werkstatt</button><p class="gsub">Werte deine Album-Karten auf: Basis → Refractor → /150 → /99 → /50 → /25 → /10 → /5 → 1/1. Du hast <b>${px.chrome} ⚙️</b>.</p>` +
        `<div class="clist">${list.slice(0, 120).map(c => { const u = UPG[c.v]; return `<div class="crow2">${row(c, false, "")}<button type="button" class="gcta ${px.chrome >= u[1] ? "gold" : "dark"}" data-upg="${c.id}"${px.chrome >= u[1] ? "" : " disabled"}>${VAR[u[0]].ico} ${u[1]} ⚙️</button></div>`; }).join("") || `<p class="gsub">Keine aufwertbaren Shop-Karten im Album.</p>`}</div>`;
    } else if (sub === "one") {
      const list = oneList();
      h += `<button type="button" class="hback" data-sub="">‹ Werkstatt</button><div class="gsec"><h3>💎 1/1-Aufwertung</h3><p>Einzelstücke (1/1) sind die besten Karten im Spiel: Sie bekommen schon +${ONE_BONUS} OVR und dürfen als einzige über 99 hinaus. Jede Stufe bringt <b>+${ONE_STEP} OVR</b> (bis Stufe ${ONE_MAX}, höchstens ${ONE_CAP} OVR) und +25 % Kartenwert (Shop-Karten). Du hast <b>${px.chrome} ⚙️</b> und <b>${eur(tcg.money)}</b>.</p></div>` +
        `<div class="clist">${list.length ? list.map(([c, key]) => { const lv = c.pr || 0, k = oneCost(c), mx = lv >= ONE_MAX || ovr(c) >= ONE_CAP, ok = !mx && px.chrome >= k.ch && tcg.money >= k.m;
          return `<div class="crow2">${row(c, false, `💎 ${lv}/${ONE_MAX}`)}<button type="button" class="gcta ${ok ? "gold" : "dark"}" data-one="${key}" style="display:flex;flex-direction:column;line-height:1.1"${ok ? "" : " disabled"}>${mx ? "✔ Max" : `⬆ +${ONE_STEP} OVR<small>${k.ch} ⚙️ · ${short(k.m)}</small>`}</button></div>`; }).join("")
          : `<p class="gsub">Du hast noch kein Einzelstück 1/1. Die gibt es in Legenden-, Super-Bowl-Packs, Boxen und in der 5-Sterne-Glücks-Truhe.</p>`}</div>`;
    } else if (sub && sub.startsWith("evo:")) {
      const e = EVOS.find(x => x.k === sub.slice(4)), list = usable().filter(e.el).sort((a, b) => ovr(b) - ovr(a));
      h += `<button type="button" class="hback" data-sub="">‹ Werkstatt</button><div class="gsec"><h3>${e.ico} ${esc(e.n)}</h3><p>Wähle eine Karte (${esc(e.d)}). Danach ist sie bis zum Abschluss gesperrt (nicht tauschbar oder abgebbar). Belohnung: <b>+${e.b} OVR</b> und Schnee-Rahmen.</p></div>` +
        `<div class="clist">${list.length ? list.slice(0, 120).map(c => `<div class="crow2">${row(c, false, "")}<button type="button" class="gcta gold" data-evs="${e.k}" data-id="${c.id}">Wählen</button></div>`).join("") : `<p class="gsub">Keine passende Shop-Karte vorhanden.</p>`}</div>`;
    } else {
      h += `<div class="gsec"><h3>⚙️ Chrom</h3><p>Du hast <b>${px.chrome} Chrom</b>. Schmelze Doppelte ein und werte damit deine Lieblingskarten auf.</p><div class="grow"><button type="button" class="gcta gold" data-sub="melt">🔥 Doppelte einschmelzen (${X.dupes().length})</button><button type="button" class="gcta dark" data-sub="upg">⬆️ Karten aufwerten</button><button type="button" class="gcta gold" data-sub="one">💎 1/1 aufwerten (${oneList().length})</button></div></div>` +
        `<h3 class="ksh">❄️ Weihnachts-Evolutionen</h3><p class="gsub">Schreib eine Karte ein, erfülle die Aufgaben – sie wird stärker und bekommt einen Schnee-Rahmen. Jede Evolution einmal.</p><div class="sbcg">` +
        EVOS.map(e => { const st = px.evo[e.k], c = st && X.findCard(st.id), pr = evoProg(e);
          const body = !st ? `<small>${esc(e.d)}</small>${e.t.map(t => `<em>☐ ${esc(t[2])}</em>`).join("")}<button type="button" class="gcta gold" data-sub="evo:${e.k}">Karte wählen</button>`
            : st.done ? `<small>✔ abgeschlossen${c ? ": " + esc(c.nm) + " +" + e.b + " OVR" : ""}</small>`
            : `<small>${c ? esc(c.nm) + " · OVR " + ovr(c) : "Karte nicht mehr vorhanden"}</small>${e.t.map((t, i) => `<em>${pr[i] >= t[1] ? "☑" : "☐"} ${esc(t[2])} (${Math.max(0, pr[i])}/${t[1]})</em>`).join("")}` +
              (evoReady(e) ? `<button type="button" class="gcta gold" data-evd="${e.k}">✨ Abschließen (+${e.b} OVR)</button>` : "");
          return `<div class="sbc${st && st.done ? " done" : ""}"><span class="si">${e.ico}</span><b>${esc(e.n)}</b>${body}</div>`; }).join("") + `</div>`;
    }
  } else if (tab === "samm") {
    if (sub === "vit") {
      const list = Object.values(ownedMap()).sort((a, b) => b.val - a.val).slice(0, 60);
      h += `<button type="button" class="hback" data-sub="">‹ Sammler</button><p class="gsub">Wähle bis zu 6 Karten für deine Vitrine (${px.vit.length}/6).</p><div class="clist">${list.map(c => `<button type="button" class="crow${px.vit.includes(pkey(c)) ? " on" : ""}" data-vk="${esc(pkey(c))}"><span class="cv">${vIco(c)}</span><span class="ct"><b>${esc(c.nm)}</b><small>${esc(c.t)} · ${esc(VAR[c.v].n)} · ${esc(short(c.val))}</small></span></button>`).join("")}</div>`;
    } else {
      const m = ownedMap(), vit = px.vit.map(k => m[k]).filter(Boolean), o = clOpen(), nx = L * CL_STEP;
      h += `<div class="gsec"><h3>📚 Sammler-Level ${L}</h3><div class="pbar"><i><u style="width:${Math.round((pts % CL_STEP) / CL_STEP * 100)}%"></u></i><small>${pts} Punkte · nächste Stufe bei ${nx}</small></div>` +
        `<p style="margin-top:8px">Punkte für jeden Spieler im Album, seltene Karten, Aufwertungen, Evolutionen und komplette Teams. Jede Stufe bringt eine Belohnung, jede 5. ein Pack.</p>` +
        (o.length ? `<div class="grow"><button type="button" class="gcta gold" data-a="clc">🎁 ${o.length} ${o.length === 1 ? "Belohnung" : "Belohnungen"} abholen</button></div>` : "") + `</div>` +
        `<div class="gsec"><h3>🖼️ Vitrine</h3><div class="vit bg${px.vitBg}">${vit.length ? vit.map(c => `<button type="button" class="vc" data-zk="${esc(pkey(c))}">${mini(c, innerWidth < 420 ? .26 : .32)}</button>`).join("") : `<p>Noch leer – zeig deine besten Karten!</p>`}</div>` +
        `<div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" data-sub="vit">Karten wählen</button><button type="button" class="gcta dark" data-a="bg">Hintergrund: ${esc(BGS[px.vitBg])}</button></div><p style="margin-top:6px;font-size:.8rem">Die Vitrine wird beim Vergleichs-Link (Menü) mitgeschickt.</p></div>` +
        `<div class="gsec"><h3>🎖️ Embleme</h3><p>Wähle bis zu 3 – sie stehen neben deinem Namen und im Vergleich.</p><div class="embg">${EMB.map(e => { const on = e[3](), s = px.emb.includes(e[0]);
          return `<button type="button" class="emb${on ? "" : " off"}${s ? " on" : ""}" data-emb="${e[0]}"${on ? "" : " disabled"} title="${esc(e[2])}"><i>${on ? e[1] : "🔒"}</i><small>${esc(e[2])}</small></button>`; }).join("")}</div></div>` +
        `<div class="gsec"><h3>🕵️ Geheime Missionen · ${secN()}/${SEC.length}</h3><p>Sie zeigen sich erst, wenn du sie erfüllst.</p><div class="embg">${SEC.map(s => { const d = px.secDone[s[0]];
          return `<div class="emb sec${d ? " on" : " off"}"><i>${d ? s[1] : "❓"}</i><small>${d ? esc(s[2]) : "???"}</small>${d ? `<em>${esc(s[3])}</em>` : ""}</div>`; }).join("")}</div></div>`;
    }
  } else if (tab === "freunde") {
    if (sub === "code" && tmp) {
      h += `<button type="button" class="hback" data-sub="">‹ Freunde</button><div class="gsec"><h3>📤 Code verschicken</h3><p>${esc(tmp.txt)}</p><textarea class="gta" readonly id="kCode">${esc(tmp.code)}</textarea>` +
        `<div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" data-a="kshare">📤 Teilen</button><button type="button" class="gcta dark" data-a="kcopy">📋 Kopieren</button></div><div class="gmsg" id="kMsg"></div></div>`;
    } else if (sub === "offer" || sub === "gift") {
      const list = X.dupes().filter(c => !X.lockedIds().has(c.id)).sort((a, b) => b.val - a.val), max = sub === "offer" ? 5 : 1;
      h += `<button type="button" class="hback" data-sub="">‹ Freunde</button><div class="gsec"><h3>${sub === "offer" ? "🔁 Tauschangebot" : "🎁 Wichtel-Geschenk"}</h3>` +
        `<p>${sub === "offer" ? "Wähle bis zu 5 Doppelte. Sie werden reserviert, bis dein Freund antwortet – du kannst das Angebot jederzeit zurückziehen." : "Verschenke eine Doppelte – oder kauf ein Pack als Geschenk."}</p>` +
        (sub === "gift" ? `<input class="gin" id="gfMsg" maxlength="80" placeholder="Nachricht (optional), z. B. Frohe Weihnachten!"><div class="grow" style="margin-top:8px"><button type="button" class="gcta dark" data-gift="rookie">🎁 Rookie-Pack schenken · ${eur(PACK.rookie.price)}</button><button type="button" class="gcta dark" data-gift="pro">🎁 Pro-Pack schenken · ${eur(PACK.pro.price)}</button></div>` : "") +
        `<p class="ksel">${sel.size}/${max} gewählt</p><div class="grow"><button type="button" class="gcta gold" data-a="${sub === "offer" ? "offerGo" : "giftGo"}"${sel.size && sel.size <= max ? "" : " disabled"}>${sub === "offer" ? "Angebot erstellen" : "Karte verschenken"}</button></div></div>` +
        `<div class="clist">${list.length ? list.slice(0, 150).map(c => row(c, sel.has(c.id), short(c.val))).join("") : `<p class="gsub">Keine Doppelten vorhanden.</p>`}</div>`;
    } else if (sub === "in") {
      const r = tmp && tmp.in ? codeIn(tmp.in) : null;
      h += `<button type="button" class="hback" data-sub="">‹ Freunde</button><div class="gsec"><h3>📥 Code einfügen</h3><textarea class="gta" id="kIn" placeholder="AKT1-…" aria-label="Code einfügen">${esc(tmp && tmp.in || "")}</textarea>` +
        `<div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" data-a="kcheck">Prüfen</button></div>`;
      if (r && r.err) h += `<p class="gmsg err">${esc(r.err)}</p></div>`;
      else if (r && r.s) { const e = fsAdd(r.s); h += e ? `<p class="gmsg err">${esc(e)}</p></div>` : `<p class="gmsg">🤝 Serien-Code von ${esc(px.fs.nm)} gespeichert! Gemeinsame Serie: ${fsStreak()} ${fsStreak() === 1 ? "Tag" : "Tage"}.</p></div>`; tmp.in = ""; }
      else if (r && r.h) { if (X.ghostSet) X.ghostSet(r.h); h += (X.ghostIn ? X.ghostIn(r.h) : "") + `</div>`; }
      else if (r && r.o) {
        const o = r.o, fn = esc(String(o.nk || "Freund").slice(0, 20));
        h += `<p class="gmsg">${o.k === "o" ? `🔁 Tauschangebot von ${fn}` : o.k === "a" ? `✅ ${fn} hat deinen Tausch angenommen` : `🎁 Geschenk von ${fn}${o.m ? ": „" + esc(String(o.m).slice(0, 80)) + "“" : ""}`}</p>` +
          `<div class="clist">${r.cs.map(c => row(c, false, short(c.val))).join("") || (o.p && PACK[o.p] ? `<p>📦 ${esc(PACK[o.p].n)}</p>` : "")}</div>`;
        if (o.k === "o") {
          const list = X.dupes().filter(c => !X.lockedIds().has(c.id)).sort((a, b) => b.val - a.val);
          h += `<p style="margin-top:10px">Was gibst du zurück? Wähle bis zu 5 Doppelte (${sel.size}/5) – oder nimm das Angebot ohne Gegenleistung an.</p><div class="clist">${list.slice(0, 100).map(c => row(c, sel.has(c.id), short(c.val))).join("")}</div>`;
        }
        h += `<div class="grow" style="margin-top:8px"><button type="button" class="gcta gold" data-a="kaccept"${o.k === "o" && sel.size > 5 ? " disabled" : ""}>${o.k === "o" ? "Tausch annehmen" : o.k === "a" ? "Karten erhalten" : "Geschenk auspacken"}</button></div></div>`;
      } else h += `</div>`;
    } else {
      const fs = fsStreak(), fo = fsOpen(), es = Object.entries(px.escrow);
      h += `<div class="gsec"><h3>📥 Code einfügen</h3><p>Tauschangebot, Antwort, Geschenk oder Serien-Code eines Freundes.</p><div class="grow"><button type="button" class="gcta gold" data-sub="in">Code einfügen</button></div></div>` +
        `<div class="gsec"><h3>🔁 Doppelte tauschen</h3><p>Biete Doppelte an – dein Freund wählt, was er zurückgibt. Deine erste Version eines Spielers wird nie angeboten.</p><div class="grow"><button type="button" class="gcta dark" data-sub="offer">Angebot erstellen</button></div>` +
        (es.length ? `<p style="margin-top:8px">Offene Angebote:</p>${es.map(([id, e]) => `<div class="crow2"><span class="ct"><b>${e.c.length} ${e.c.length === 1 ? "Karte" : "Karten"}</b><small>${esc(e.c.map(c => c.nm).join(", "))}</small></span><button type="button" class="gcta dark" data-oc="${id}">Zurückziehen</button></div>`).join("")}` : "") + `</div>` +
        `<div class="gsec"><h3>🎁 Wichtel-Geschenk</h3><p>Verschenke eine Karte oder ein Pack per Code – einmal einlösbar.</p><div class="grow"><button type="button" class="gcta dark" data-sub="gift">Geschenk erstellen</button></div></div>` +
        (X.ghostHtml ? X.ghostHtml() : "") +
        `<div class="gsec"><h3>🤝 Freundes-Serie${px.fs.nm ? " mit " + esc(px.fs.nm) : ""}</h3><p>Schickt euch jeden Tag euren Serien-Code. Gemeinsame Serie: <b>${fs} ${fs === 1 ? "Tag" : "Tage"}</b> · Belohnungen bei 3, 7 und 14 Tagen.</p>` +
        `<div class="grow"><button type="button" class="gcta gold" data-a="fsShare">📤 Mein Serien-Code heute</button>${fo.length ? `<button type="button" class="gcta green" data-a="fsClaim">🎁 ${esc(fo[0][2])} abholen</button>` : ""}</div></div>`;
    }
  } else if (tab === "trainer") {
    h += `<p class="gsub">Stell Wichtel-Coaches für 7 Tage ein. Pro Position einer – ein neuer ersetzt den alten.</p>` + ["oc", "dc", "tm"].map(sl => { const cur = px.staff[sl], act = cur && cur.u >= TODAY ? STAFF.find(s => s.k === cur.k) : null;
      return `<div class="gsec"><h3>${esc(SLOTN[sl])}</h3><p>${act ? `Aktiv: <b>${act.ico} ${esc(act.n)}</b> bis ${esc(cur.u.slice(8, 10) + "." + cur.u.slice(5, 7) + ".")}` : "Niemand eingestellt."}</p><div class="sbcg">` +
        STAFF.filter(s => s.s === sl).map(s => `<div class="sbc${act && act.k === s.k ? " done" : ""}"><span class="si">${s.ico}</span><b>${esc(s.n)}</b><small>${esc(s.d)}</small><button type="button" class="gcta ${act && act.k === s.k ? "dark" : "gold"}" data-hire="${s.k}"${act && act.k === s.k ? " disabled" : ""}>${act && act.k === s.k ? "✔ an Bord" : "Einstellen · " + eur(s.pr)}</button></div>`).join("") + `</div></div>`; }).join("");
  }
  const pb = dlg.querySelector(".pbox"), y = pb ? pb.scrollTop : 0;
  Q.body(dlg).innerHTML = h;
  if (pb && t === undefined) pb.scrollTop = y;
}
function open(t) { render(t || tab); if (!dlg.classList.contains("show")) Q.openDlg(dlg); }
X.openKlub = t => { open(t); };
X.klubRender = () => render();
dlg.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.hasAttribute("data-close") || b.dataset.zk) return;
  const d = b.dataset;
  if (d.tab) { render(d.tab); return; }
  if (d.sub !== undefined) { sub = d.sub || null; sel.clear(); if (sub === "in") tmp = {in:""}; render(); dlg.querySelector(".pbox").scrollTop = 0; return; }
  if (d.a === "ach") { Q.closeDlg(dlg); Q.openAch(); return; }
  if (d.sbc) { sub = d.sbc; sel.clear(); render(); dlg.querySelector(".pbox").scrollTop = 0; return; }
  if (d.a === "sbcGo") { sbcSubmit(sub); return; }
  if (d.id && !d.evs && b.classList.contains("crow")) {
    const id = +d.id, max = tab === "aufgaben" && sub ? SBCS.find(x => x.k === sub).cnt : tab === "freunde" ? (sub === "gift" ? 1 : 5) : 999;
    if (sel.has(id)) sel.delete(id); else { if (max === 1) sel.clear(); if (sel.size < max) sel.add(id); }
    S.tick(); render(); return;
  }
  if (d.a === "selBasis") { X.dupes().filter(c => c.v === "basis" && !X.lockedIds().has(c.id)).forEach(c => sel.add(c.id)); render(); return; }
  if (d.a === "meltGo") { doMelt([...sel]); return; }
  if (d.a === "meltAll") { meltAll(); return; }
  if (d.upg) { doUpg(+d.upg); return; }
  if (d.one) { doOne(d.one); return; }
  if (d.evs) { evoStart(d.evs, +d.id); return; }
  if (d.evd) { evoDone(d.evd); return; }
  if (d.a === "clc") { clClaim(); return; }
  if (d.vk) { const k = d.vk; if (px.vit.includes(k)) px.vit = px.vit.filter(x => x !== k); else if (px.vit.length < 6) px.vit.push(k); save(); S.tick(); render(); return; }
  if (d.a === "bg") { px.vitBg = (px.vitBg + 1) % BGS.length; save(); render(); return; }
  if (d.emb) { const k = d.emb; if (px.emb.includes(k)) px.emb = px.emb.filter(x => x !== k); else { px.emb.push(k); px.emb = px.emb.slice(-3); } save(); S.tick(); render(); return; }
  if (d.a === "offerGo") { offerMake(); return; }
  if (d.oc) { offerCancel(d.oc); return; }
  if (d.a === "giftGo") { giftMake("card"); return; }
  if (d.gift) { giftMake(d.gift); return; }
  if (d.a === "kshare" && tmp) { shareCode(tmp.code, tmp.txt); return; }
  if (d.a === "kcopy" && tmp) { Q.copyText(tmp.code, $("kMsg")); return; }
  if (d.a === "kcheck") { tmp = {in:$("kIn").value}; sel.clear(); render(); return; }
  if (d.a === "kaccept" && tmp && tmp.in) { codeAccept(tmp.in); return; }
  if (d.a === "fsShare") { shareCode(fsCode(), `🤝🔥 Mein Serien-Code für heute (Football-Adventskalender, Klub → Freunde → Code einfügen):`); return; }
  if (d.a === "fsClaim") { fsClaim(); return; }
  if (d.hire) { hire(d.hire); return; }
  if (X.ghostClick && X.ghostClick(b)) return;
});

/* ================= Vergleich: Vitrine, Embleme, Level ================= */
X.vsExtra = () => { const m = ownedMap(); return {vit:px.vit.map(k => m[k]).filter(Boolean).slice(0, 6).map(X.packC), vb:px.vitBg, em:embOn(), cl:clLvl()}; };
X.vsHtml = o => {
  const vit = Array.isArray(o.vit) ? o.vit.slice(0, 6).map(viewC).filter(Boolean) : [];
  const em = Array.isArray(o.em) ? o.em.map(k => (EMB.find(x => x[0] === k) || [])[1]).filter(Boolean).join(" ") : "";
  if (!vit.length && !em) return "";
  return `<div class="gsec"><h3>🖼️ Vitrine ${esc(String(o.nk || "").slice(0, 20))} ${em}</h3>${o.cl ? `<p>📚 Sammler-Level ${+o.cl || 1}</p>` : ""}<div class="vit bg${Math.max(0, Math.min(4, +o.vb || 0))}">${vit.map(c => mini(c, .26)).join("")}</div></div>`;
};

/* ================= Dock-Badges, Erfolge, Punkte für Erfolge ================= */
X.dockParts.push(o => {
  const n = clOpen().length + EVOS.filter(evoReady).length + fsOpen().length;
  o.klubPip += n; o.klub = "Lvl " + clLvl();
  const a = Q.achDone(); if (px.achXP === undefined) px.achXP = a; if (a > px.achXP) { const d = a - px.achXP; px.achXP = a; save(); setTimeout(() => X.addXP(50 * d, "Erfolg freigeschaltet"), 0); }
  secCheck();
});
X.ach([
  ["sbc3", "🧩", "Puzzle-Profi", "3 Aufgaben im Klub gelöst", () => X.ctr("sbc"), 3, 300],
  ["evo1", "❄️", "Evolution", "Eine Karte per Evolution verbessert", () => X.ctr("evo"), 1, 400],
  ["cl10", "📚", "Sammler-Level 10", "Erreiche Sammler-Level 10", () => clLvl(), 10, 600]
]);

/* ---------- Shop "Meine Karten": alle Doppelten mit einem Tipp entfernen ---------- */
const _renderMine = renderMine;
renderMine = function () {
  _renderMine.apply(this, arguments);
  const head = $("tabMine") && $("tabMine").querySelector(".mi-head"); if (!head) return;
  let b = $("miDup");
  if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "miDup"; b.className = "mi-dup"; head.after(b);
    b.addEventListener("click", () => meltAll(() => { renderShop(); })); }
  const list = allDupes(), g = list.reduce((s, c) => s + melt(c), 0);
  b.disabled = !list.length;
  b.innerHTML = list.length ? `🗑️ Alle ${list.length} Doppelten entfernen <small>+${g} ⚙️ Chrom</small>` : "✔ Keine Doppelten";
};
}
