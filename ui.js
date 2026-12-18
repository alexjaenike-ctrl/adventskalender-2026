/* Touchdown-Album – Oberfläche */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
let TAB = "home", lastHTML = "", HOLD_FX = false;
const CF = {f:"all", p:"", team:"", sort:"val", n:60};   // Filter der Sammlung
const AF = {p:"f"};                                       // Album: gewähltes Produkt

/* ---------- Ton & Vibration ---------- */
let AC = null;
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } return AC; }
function tone(f, d, type = "sine", v = .07, when = 0) {
  if (!S.snd || !audio()) return;
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, v = .08, when = 0) {
  if (!S.snd || !audio()) return;
  const len = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = 900; s.buffer = b; g.gain.value = v;
  s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime + when);
}
const SND = {
  tap:() => tone(600, .05, "triangle", .04),
  flip:() => tone(780, .06, "triangle", .05),
  deal:() => { noise(.06, .05); tone(900, .03, "triangle", .02); },
  rare:() => [660, 880, 1100, 1320, 1760].forEach((f, i) => tone(f, .3, "triangle", .06, i * .08)),
  icon:() => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, .4, "square", .04, i * .09)); noise(1.2, .05, .3); },
  whistle:() => { tone(2100, .18, "sine", .05); tone(2300, .25, "sine", .05, .2); },
  kick:() => tone(140, .12, "square", .08),
  coin:() => { tone(1318, .07, "square", .035); tone(1760, .16, "square", .035, .06); },
  stick:() => { tone(520, .08, "triangle", .05); tone(780, .12, "triangle", .05, .07); tone(1040, .14, "triangle", .04, .14); },
  box:() => { noise(.5, .06); tone(220, .2, "square", .05, .1); tone(330, .25, "square", .05, .25); },
  win:() => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, .25, "square", .045, i * .13))
};
const snd = k => SND[k] && SND[k]();
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* egal */ } };

/* ---------- Bausteine ---------- */
function badge(t, cls = "") { const T = TEAM[t]; return `<span class="tb ${cls}" style="--c1:${T.c1};--c2:${T.c2}">${T.k}</span>`; }
function initials(n) { return n.split("/")[0].replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").trim().split(" ").map(w => w[0]).join("").slice(0, 2); }
const fmtK = v => v >= 1e6 ? (Math.round(v / 1e5) / 10).toLocaleString("de-DE") + " Mio" : v >= 1e5 ? Math.round(v / 1000) + "K" : v >= 1e4 ? (Math.round(v / 100) / 10).toLocaleString("de-DE") + "K" : fmtN(v);
const dec = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString("de-DE");
const pctTxt = x => x >= .095 || x === 0 ? Math.round(x * 100) + " %" : x >= .01 ? dec(x * 100) + " %" : x >= .001 ? dec(x * 100, 2) + " %" : "< 0,1 %";
const autoName = n => { const w = n.split("/")[0].replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").trim().split(" "); return w.length > 1 ? w[0][0] + ". " + w.slice(1).join(" ") : n; };
const lastN = n => n.split("/").map(x => { const w = x.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").trim().split(" "); return w.slice(1).join(" ") || w[0]; }).join("/");
const teamOf = t => t >= 0 ? TEAMS[t] : null;
// Farbe einer Parallel aus ihrem Namen
const PCOL = [[/rose gold/i, "#f7b0a0"], [/gold|golden/i, "#ffd25e"], [/red|candy/i, "#ff2a3d"], [/green|holly/i, "#3fd47a"], [/aqua/i, "#3fe0e0"], [/blue|independence/i, "#4da3ff"], [/orange/i, "#ff8a3d"], [/black/i, "#1a1a1a"], [/purple|lavender|magenta/i, "#b56bff"], [/pink|mojo/i, "#ff9ad5"], [/yellow/i, "#ffe14d"], [/white|snow/i, "#f4f4f4"], [/camo/i, "#6b7a3a"], [/canvas|sand/i, "#d9c9a3"], [/football|leather|gingerbread/i, "#a8682f"], [/plate/i, "#d0d0d0"], [/glitter|holiday|stocking|menorah|25th/i, "#ff8a95"]];
const parCol = n => (PCOL.find(a => a[0].test(n)) || [0, "#bff3ff"])[1];
// Kartenlook: Papier, Chrom, Folie, nummeriert, 1/1, Insert, Autogramm, Relic
function styOf(i) {
  const s = i.s, chrome = i.p === "c" || /Chrom/.test(s.n);
  if (i.run === 1) return /Plate/i.test(i.vi ? s.par[i.vi - 1].n : "") ? "plate" : "i";
  if (s.g === "auto") return "a";
  if (s.g === "ar") return "r";
  if (s.g === "rel") return "e";
  if (i.vi) return i.run ? (chrome ? "cn" : "num") : chrome ? "g" : "rf";
  if (s.g === "ins" || s.g === "var") return "ins";
  return chrome ? "cb" : i.p === "h" ? "x" : "b";
}
const verLabel = i => verName(i.s, i.vi) + runTxt(i.run);
const runTxt = r => r ? (r === 1 ? " 1/1" : " /" + r) : "";
// Eine Karte zeichnen (auch Karten, die man nicht besitzt, z. B. beim Händler)
function cardHTML(k, o = {}) {
  const i = kinfo(k), T = teamOf(i.t) || {c1:"#2a3550", c2:"#9fb0d0", s:"Legenden"}, c = S.cards[k], fav = i.t === favIdx();
  const val = c ? cardWorth(k) : keyValue(k), vt = vtier(val), sn = i.run ? (o.sn || bestSerial(k)) : 0, sp = isSpecialSn(i.run, sn);
  const sty = styOf(i), n = o.count ? copies(k) : 0, piece = i.s.g === "rel" || i.s.g === "ar", pc = i.vi ? parCol(i.s.par[i.vi - 1].n) : "#ffd25e";
  return `<div class="card e-${sty}${o.cls ? " " + o.cls : ""}${fav ? " fav" : ""}${sp ? " spsn" : ""} v${vt}" style="--c1:${T.c1};--c2:${T.c2};--pc:${pc}"${o.act ? ` data-act="${o.act}" data-a="${o.a != null ? o.a : k}"` : ""}>${vt >= 3 ? '<div class="vglow"></div>' : ""}
    <div class="cshine"></div>
    <div class="ctop"><b class="covr cno${i.c.no.length > 4 ? " lg" : ""}">${esc(i.c.no)}</b><span class="cpos">${PROD[i.p].ico}${i.c.rc ? ' <b class="rc">RC</b>' : ""}</span></div>
    <div class="cface${piece ? " hp" : ""}"><i>${esc(initials(i.pl[0]))}</i>${piece ? `<div class="cpatch${i.s.g === "ar" ? " big" : ""}"><span></span></div>` : ""}${isAuto(i.s) ? `<div class="cauto">${esc(autoName(i.pl[0]))}</div>` : ""}${i.run ? `<b class="cser${i.run === 1 ? " one" : ""}${sp ? " sp" : ""}">${sp ? "★ " : ""}${sn}/${i.run}</b>` : ""}</div>
    <div class="cname">${esc(i.pl[0])}</div>
    <div class="cteam">${esc(T.s)}${fav ? " ❤️" : ""}</div>
    <div class="ced">${esc(i.s.g === "base" ? (i.vi ? verLabel(i) : PROD[i.p].n) : secName(i.s))}</div>${i.s.g !== "base" && i.vi ? `<div class="ced sub">${esc(verLabel(i))}</div>` : ""}
    <div class="cval">🪙 ${fmtK(val)}</div>
    ${o.isNew ? '<i class="cnew">NEU</i>' : ""}${o.dup ? '<i class="cdup">+1</i>' : ""}${n > 1 ? `<i class="ccnt">×${n}</i>` : ""}${o.count && S.show.includes(k) ? '<i class="cstar">⭐</i>' : ""}</div>`;
}
// Platzhalter für eine fehlende Karte
function ghostHTML(k, o = {}) {
  const i = kinfo(k), T = teamOf(i.t) || {c1:"#2a3550", c2:"#9fb0d0", s:"Legenden"};
  return `<div class="card ghostc" style="--c1:${T.c1};--c2:${T.c2}" data-act="${o.act || "ghost"}" data-a="${o.a || k}"><div class="ctop"><b class="covr cno">${esc(i.c.no)}</b><span class="cpos">${i.c.rc ? "RC" : ""}</span></div>
    <div class="cface"><i>?</i></div><div class="cname">${esc(i.pl[0])}</div><div class="cteam">${esc(T.s)}</div><div class="cval">🪙 ${fmtK(keyValue(k))}</div></div>`;
}
const PSTAT = {};
function pstat(bk) { const key = bk + (bk === "team" ? S.fav : ""); return PSTAT[key] || (PSTAT[key] = packStats(bk)); }
const packTier = bk => BOX[bk].cost >= 40000 ? 3 : BOX[bk].cost >= 12000 ? 2 : BOX[bk].cost >= 4000 ? 1 : 0;
function pkArt(bk, inner = "", cls = "") {
  const P = BOX[bk], c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  return `<div class="pkart t${packTier(bk)}${P.np > 1 ? " box" : ""} ${cls}" style="--c1:${c1};--c2:${c2}"><span>${P.ico}</span>${inner}</div>`;
}
const boxName = bk => bk === "team" ? BOX[bk].n : PROD[BOX[bk].p].n + " " + BOX[bk].n;
const tip = t => `<div class="tip"><span>🧢</span><p>${t}</p></div>`;
const bar = (f, cls = "") => `<div class="meter ${cls}"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div>`;
const VMILE = [10000, 50000, 100000, 250000, 500000, 1e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7, 1e8];
const favOrder = () => [S.fav].concat(TEAMS.map(t => t.k).filter(k => k !== S.fav));
const G_TXT = {hit:"Autogramm oder Relic", auto:"Autogramm", relic:"Relic"};
const gText = g => Object.keys(g || {}).map(k => `${g[k]}× ${G_TXT[k]}${g[k] > 1 && k === "auto" ? "e" : ""}`).join(" + ");
// Angefangene Boxen: versiegelte Packs nach Box gruppiert
function openBoxes() { const m = {}; S.sealed.forEach(p => { (m[p.id] = m[p.id] || {id:p.id, b:p.b, n:0}).n++; }); return Object.values(m); }
const doneSets = () => Object.keys(S.sets).filter(k => !k.startsWith("t:") && !k.startsWith("m:")).length;
const teamMedals = t => P_ORDER.map(p => S.sets["t:" + p + ":" + TEAMS.findIndex(x => x.k === t)] ? PROD[p].ico : "").join("");

/* ---------- Kopfzeile ---------- */
function renderTop() {
  if (!S.fav) return;
  freeUpdate();
  $("#tbadge").innerHTML = `<div class="lvring" style="--p:${S.xp / xpNeed(S.lvl) * 100}%">${badge(S.fav)}</div>`;
  $("#rec").textContent = "Level " + S.lvl;
  $("#sea").textContent = lvlTitle(S.lvl);
  $("#taler").textContent = fmtN(S.taler);
  setBadge("packs", packTotal());
  setBadge("goals", doorsReady().length + (giftReady() ? 1 : 0));
  setBadge("album", 0);
  $$("[data-cd]").forEach(x => { x.textContent = fmtT((+x.dataset.cd - now()) / 1000); });
}
function setBadge(tab, n) { const b = $(`[data-tab="${tab}"] .bd`); if (b) { b.textContent = n || ""; b.style.display = n ? "" : "none"; } }

/* ---------- Ansichten ---------- */
function freeBox() {
  const n = packAvail(FREE_PK), P = BOX[FREE_PK];
  return `<div class="freepk"><div class="pkart" style="--c1:${P.c1};--c2:${P.c2}"><span>${P.ico}</span><b>GRATIS</b></div><div><h3>Gratis-Packs: ${S.freeN} / ${FREE_MAX}</h3>
    <p class="hintp">${S.freeN < FREE_MAX ? `Nächstes in <b data-cd="${S.freeAt}"></b>` : "Speicher voll – öffne eins!"} · alle ${FREE_PACK_H} Std. ein Serie-26-Hobby-Pack (12 Karten)</p>
    ${n ? `<button class="big" data-act="open" data-a="${FREE_PK}">Hobby-Pack öffnen (${n})</button>` : ""}</div></div>`;
}
function ownPacks(h3) {
  const own = Object.keys(BOX).filter(t => t !== FREE_PK && S.packs[t] > 0), ob = openBoxes();
  if (!own.length && !ob.length) return "";
  return `${h3 ? "<h3>🎒 Deine Boxen & Packs</h3>" : ""}<div class="pkrow">${ob.map(x => `<button class="pkbtn" data-act="box" data-a="${x.id}">${pkArt(x.b, `<b>${x.n}</b>`, "opened")}<small>${esc(boxName(x.b))}<br><em>${x.n} ${x.n === 1 ? "Pack" : "Packs"} übrig</em></small></button>`).join("")}
    ${own.map(t => `<button class="pkbtn" data-act="open" data-a="${t}">${pkArt(t, `<b>${S.packs[t]}×</b>`)}<small>${esc(boxName(t))}</small></button>`).join("")}</div>`;
}
// Sets, denen am wenigsten fehlt
function nearSets(n = 3) {
  const o = own(), out = [];
  for (const id in o.set) {
    if (S.sets[id]) continue; const I = setInfo(id); if (!I || !verObtainable(I.s, I.vi)) continue;
    const have = o.set[id].size, tot = I.s.cards.length; if (have < 2) continue;
    out.push({I, have, tot, sc:have / tot - (I.vi ? .2 : 0)});
  }
  return out.sort((a, b) => b.sc - a.sc).slice(0, n);
}
function misHTML() {
  const M = dailyMis();
  return `<div class="box mis"><h3>📋 Tagesaufgaben <small>${M.l.filter(x => x.done).length} / 3 · neu um Mitternacht</small></h3>
    ${M.l.map(x => { const m = MISSIONS.find(y => y.k === x.k); return `<div class="misr${x.done ? " ok" : ""}"><span>${x.done ? "✅" : "⬜"}</span><div><b>${m.n}</b>${bar(x.p / m.goal)}</div><em>+${fmtK(m.r)}</em></div>`; }).join("")}
    <p class="hintp">${M.bonus ? `🎉 Alle geschafft – ${esc(boxName(MISSION_BONUS))} kassiert!` : `Alle 3 geschafft: ${BOX[MISSION_BONUS].ico} ${esc(boxName(MISSION_BONUS))} extra`}</p></div>`;
}
function setRowHTML(p, si, vi, o = {}) {
  const s = SETS[p][si], have = setCount(p, si, vi), tot = s.cards.length, ok = setDone(p, si, vi);
  return `<button class="setr${ok ? " ok" : ""}" data-act="set" data-a="${setId(p, si, vi)}"><span>${o.ico || PROD[p].ico}</span><div><b>${esc(o.title || secName(s))}${vi ? " · " + esc(verName(s, vi)) + runTxt(verRun(s, vi)) : ""}</b><small>${o.sub || ""}</small>${bar(have / tot)}</div><em>${ok ? "✓" : `${have}/${tot}<small>+${fmtK(setReward(p, si, vi))}</small>`}</em></button>`;
}
// Kurze Quote eines Teilsets für die Album-Liste
function oddsShort(s) {
  const o = s.o.hob || s.o.meg || s.o.slv, f = s.o.hob ? "Hobby" : s.o.meg ? "Mega" : s.o.slv ? "Silberpack" : "";
  return o ? ` · 1:${fmtN(o)} ${f}-Packs` : s.fill.length ? " · in jedem Pack" : "";
}
const GICO = {base:"📚", var:"🎭", ins:"⭐", auto:"✍️", ar:"🧵", rel:"👕"};
const VIEWS = {
  home() {
    let h = "";
    if (S.tut === 1) h += tip("👋 Willkommen! Öffne zuerst dein <b>❤️ Team-Set</b> und die Gratis-Packs. Alles, was du ziehst, landet in deiner Sammlung und füllt die Sets im <b>📒 Album</b>.");
    if (giftReady()) h += `<button class="gift" data-act="gift">🎁 Tagesgeschenk abholen <small>${S.gift.streak ? `Serie ${S.gift.streak} Tage` : "Tag 1"}</small></button>`;
    const dr = doorsReady().length;
    if (dr) h += `<button class="advb" data-act="tab" data-a="goals">🎄 <span><b>${dr} Türchen</b> warten im Adventskalender</span><i>›</i></button>`;
    h += freeBox() + ownPacks(true);
    const v = collValue(), nx = VMILE.find(x => x > v) || v * 2, pv = [0].concat(VMILE).filter(x => x <= v).pop(), fb = setCount("f", 0, 0);
    h += `<div class="valc"><small>💰 Sammlungswert (Marktwert)</small><b class="tvv v${vtier(v / 20)}">🪙 ${fmtN(v)}</b>${bar((v - pv) / (nx - pv))}<small>Nächste Marke: 🪙 ${fmtK(nx)}</small>
      <div class="valrow"><button data-act="set" data-a="${setId("f", 0, 0)}"><b>${fb}<small> / ${SETS.f[0].cards.length}</small></b><small>📘 Serie-Basis</small></button>
      <button data-act="tab" data-a="album"><b>${doneSets()}</b><small>📒 Sets komplett</small></button>
      <button data-act="tab" data-a="coll"><b>${fmtN(Object.values(S.cards).reduce((a, c) => a + 1 + c.n, 0))}</b><small>🃏 Karten</small></button></div></div>`;
    const sh = S.show.filter(k => S.cards[k]);
    h += `<div class="box"><h3>⭐ Deine Vitrine <small>${sh.length} / 6</small></h3>${sh.length ? "" : `<p class="hintp">Tippe in der Sammlung auf eine Karte und stell sie hier aus.</p>`}
      <div class="vitr">${sh.map(k => cardHTML(k, {act:"card"})).join("")}${Array.from({length:6 - sh.length}, () => `<button class="vslot" data-act="tab" data-a="coll">＋</button>`).join("")}</div></div>`;
    const ns = nearSets();
    if (ns.length) h += `<div class="box"><h3>🎯 Fast geschafft</h3><div class="sets">${ns.map(x => setRowHTML(x.I.p, x.I.si, x.I.vi, {sub:GRP[x.I.s.g]})).join("")}</div></div>`;
    h += misHTML();
    return h;
  },
  packs() {
    let h = freeBox() + ownPacks(true);
    const goal = Object.keys(BOX).filter(t => BOX[t].cost > S.taler && t !== "team").sort((a, b) => BOX[a].cost - BOX[b].cost)[0];
    if (goal) h += `<div class="goal">${pkArt(goal, "", "xs")}<div><small>🎯 Nächstes Sparziel</small><b>${esc(boxName(goal))}</b>${bar(S.taler / BOX[goal].cost)}<small>noch 🪙 ${fmtN(BOX[goal].cost - S.taler)}</small></div></div>`;
    h += `<h3>🛒 Laden</h3><p class="hintp">Nachgebaut wie die echten NFL-Serien 2026: gleiche Checklisten, gleiche Boxen, gleiche Kartenzahl pro Pack, gleiche Quoten. Preise wie im Laden: <b>1 Dollar = 100 Taler</b> (* = Ladenpreis geschätzt). Kartenwerte = Marktwert. Wie in echt ist eine Box im Schnitt meist weniger wert als ihr Preis – der Reiz sind die seltenen Treffer. Tippe auf eine Box für alle Quoten.</p>`;
    P_ORDER.forEach(p => {
      const ks = Object.keys(BOX).filter(t => BOX[t].p === p && t !== "team").sort((a, b) => BOX[a].cost - BOX[b].cost), PR = PROD[p];
      h += `<div class="serh" style="--c1:${PR.c1};--c2:${PR.c2}"><b>${PR.ico} ${PR.n}</b><small>${PR.d}</small></div>`;
      ks.forEach(t => {
        const P = BOX[t], st = pstat(t);
        h += `<div class="row shop t${packTier(t)}" data-act="pinfo" data-a="${t}">${pkArt(t, "", "sm")}<div class="pd"><b>${esc(P.n)}</b><small>${esc(P.d)}</small>
          <div class="pchips"><span class="evch">Ø Inhalt 🪙 ${fmtK(st.val)}</span>${st.autos >= .02 ? `<span class="ich">✍️ Ø ${dec(st.autos, st.autos < .1 ? 2 : 1)} Auto${st.autos >= 1.5 ? "s" : ""}</span>` : ""}${st.nums >= .05 ? `<span>#️⃣ Ø ${dec(st.nums)} nummeriert</span>` : ""}</div></div>
          <button class="buy" data-act="buy" data-a="${t}"${S.taler < P.cost ? " disabled" : ""}>🪙 ${fmtN(P.cost)}${P.est ? "*" : ""}</button></div>`;
      });
    });
    const offs = offers(), o = own();
    h += `<h3>🤝 Händler <small>neue Karten um Mitternacht</small></h3><p class="hintp">Einzelkarten wie im Online-Kartenhandel: fehlende Basiskarten (zuerst ❤️ dein Team), eine Karte für das Set, dem dir am wenigsten fehlt, und seltene Karten deines Teams. Preis: Marktwert + 25 %, mindestens 100 Taler (Versand).</p>
      <div class="offers">${offs.map((x, i) => { const I = kinfo(x.k), miss = !(o.set[setId(I.p, I.si, I.vi)] || new Set()).has(I.ci);
        return `<div class="offer${x.sold ? " sold" : ""}">${miss && !x.sold ? '<small class="miss">📒 fehlt dir</small>' : ""}${cardHTML(x.k)}${x.sold ? `<small>✅ Gekauft</small>` : `<button class="buy" data-act="offer" data-a="${i}"${S.taler < x.price ? " disabled" : ""}>🪙 ${fmtN(x.price)}</button>`}</div>`; }).join("")}</div>`;
    return h;
  },
  album() {
    const p = AF.p, L = SETS[p];
    let h = `<div class="chips">${P_ORDER.map(x => `<button class="${x === p ? "on" : ""}" data-act="ap" data-a="${x}">${PROD[x].ico} ${PROD[x].n}</button>`).join("")}</div>`;
    const tot = L.reduce((a, s) => a + versions(s).length, 0), done = L.reduce((a, s) => a + versions(s).filter(vi => setDone(p, s.si, vi)).length, 0);
    h += `<div class="albh"><p><b>${done}</b> / ${fmtN(tot)} Sets komplett · ${PROD[p].ico} ${PROD[p].n}</p>${bar(done / tot)}
      <p class="hintp">Jedes Teilset gibt es in mehreren Versionen (Basis und alle Parallels) – jede Version ist ein eigenes Set. Alle Versionen eines Teilsets = 🏆 Master-Set. Tippe auf ein Set.</p></div>`;
    GRP_ORDER.forEach(g => {
      const G = L.filter(s => s.g === g); if (!G.length) return;
      h += `<h3>${GICO[g]} ${GRP[g]} <small>${G.length} Teilsets</small></h3><div class="sets">`;
      G.forEach(s => {
        const V = versions(s), vd = V.filter(vi => setDone(p, s.si, vi)).length, vb = V[0], have = setCount(p, s.si, vb), n = s.cards.length, m = S.sets["m:" + p + s.si];
        h += `<button class="setr${m ? " ok" : ""}" data-act="set" data-a="${setId(p, s.si, vb)}"><span>${m ? "🏆" : PROD[p].ico}</span><div><b>${esc(secName(s))}</b><small>${n} Karten · ${V.length} ${V.length === 1 ? "Version" : "Versionen"}${vd ? ` · ${vd} komplett` : ""}${oddsShort(s)}</small>${bar(have / n)}</div><em>${have}/${n}<small>${esc(verName(s, vb))}${runTxt(verRun(s, vb))}</small></em></button>`;
      });
      h += `</div>`;
    });
    h += `<h3>🏈 Team-Sets <small>alle Basiskarten eines Teams</small></h3><div class="albums">${favOrder().map(t => { const T = TEAM[t], ti = TEAMS.indexOf(T), have = teamCount(p, ti), n = teamCards(p, ti).length;
      return `<button class="alb${t === S.fav ? " favalb" : ""}${have >= n && n ? " done" : ""}" data-act="team" data-a="${t}" style="--c1:${T.c1};--c2:${T.c2}"><b>${T.k}</b><small>${esc(T.s)}${t === S.fav ? " ❤️" : ""}</small><div class="meter sm"><i style="width:${n ? have / n * 100 : 0}%"></i><span>${have} / ${n}</span></div><em>${teamMedals(t) || "&nbsp;"}</em></button>`; }).join("")}</div>`;
    return h;
  },
  coll() {
    const keys = Object.keys(S.cards), tot = keys.reduce((a, k) => a + copies(k), 0), dk = bulkDupKeys();
    const dn = dk.reduce((a, k) => a + S.cards[k].n, 0), dv = dk.reduce((a, k) => a + S.cards[k].n * sellOne(keyValue(k)), 0);
    let h = `<div class="collh"><p><b>${fmtN(tot)}</b><small>Karten</small></p><p><b>${fmtN(keys.length)}</b><small>verschiedene</small></p><p><b>🪙 ${fmtK(collValue())}</b><small>Marktwert</small></p></div>`;
    if (dn) h += `<button class="big sec" data-act="selldupall">💰 ${fmtN(dn)} doppelte Karten unter 1.000 Taler als Ramsch verkaufen · 🪙 ${fmtN(dv)}</button>`;
    const F = [["all", "Alle"], ["rich", "💰 1.000+"], ["num", "#️⃣ Nummeriert"], ["hit", "✍️ Autos & Relics"], ["ins", "⭐ Inserts"], ["rc", "🆕 Rookies"], ["dup", "×2 Doppelte"], ["new", "🕒 Heute"]];
    h += `<div class="chips">${F.map(([k, n]) => `<button class="${CF.f === k ? "on" : ""}" data-act="cf" data-a="${k}">${n}</button>`).join("")}</div>
      <div class="chips">${[["", "Alle Serien"]].concat(P_ORDER.map(p => [p, PROD[p].ico + " " + PROD[p].n])).map(([p, n]) => `<button class="${CF.p === p ? "on" : ""}" data-act="cser" data-a="${p}">${n}</button>`).join("")}</div>
      <div class="selr"><select data-chg="team"><option value="">Alle Teams</option>${favOrder().map(t => `<option value="${t}"${CF.team === t ? " selected" : ""}>${t === S.fav ? "❤️ " : ""}${esc(TEAM[t].n)}</option>`).join("")}</select>
      <select data-chg="sort">${[["val", "Wert"], ["new", "Neueste"], ["team", "Team"], ["set", "Set & Nummer"]].map(([k, n]) => `<option value="${k}"${CF.sort === k ? " selected" : ""}>Nach ${n}</option>`).join("")}</select></div>`;
    const ti = CF.team ? TEAMS.findIndex(t => t.k === CF.team) : -2;
    const ks = keys.filter(k => {
      const i = kinfo(k);
      if (!i) return false;
      if (CF.p && i.p !== CF.p) return false;
      if (ti > -2 && i.t !== ti) return false;
      if (CF.f === "rich") return cardWorth(k) >= 1000;
      if (CF.f === "num") return !!i.run;
      if (CF.f === "hit") return isHit(i.s);
      if (CF.f === "ins") return i.s.g === "ins" || i.s.g === "var";
      if (CF.f === "rc") return !!i.c.rc;
      if (CF.f === "dup") return S.cards[k].n > 0;
      if (CF.f === "new") return now() - S.cards[k].ts < 24 * H;
      return true;
    });
    const ord = k => { const i = kinfo(k); return P_ORDER.indexOf(i.p) * 1e8 + i.si * 1e5 + i.vi * 1e3 + i.ci; };
    const SORT = {val:(a, b) => cardWorth(b) - cardWorth(a), new:(a, b) => S.cards[b].ts - S.cards[a].ts, team:(a, b) => kinfo(a).t - kinfo(b).t || cardWorth(b) - cardWorth(a), set:(a, b) => ord(a) - ord(b)};
    ks.sort(SORT[CF.sort]);
    h += `<p class="hintp">${fmtN(ks.length)} Karten${ks.length ? ` · zusammen 🪙 ${fmtN(ks.reduce((a, k) => a + cardWorth(k) * copies(k), 0))}` : ""} · Tippe auf eine Karte</p>`;
    h += `<div class="cgrid">${ks.slice(0, CF.n).map(k => cardHTML(k, {act:"card", count:true})).join("")}</div>`;
    if (ks.length > CF.n) h += `<button class="ghost" data-act="more">${fmtN(ks.length - CF.n)} weitere zeigen</button>`;
    if (!keys.length) h += tip("Noch keine Karten – ab zu den Packs!");
    return h;
  },
  goals() {
    let h = "";
    const need = xpNeed(S.lvl), r = lvlReward(S.lvl + 1);
    h += `<div class="lvlc"><div class="lvring big" style="--p:${S.xp / need * 100}%"><b>${S.lvl}</b></div><div><small>Sammler-Level</small><h2>${lvlTitle(S.lvl)}</h2>${bar(S.xp / need)}<small>${fmtN(S.xp)} / ${fmtN(need)} XP · nächstes Level: 🪙 ${fmtN(r.tal)}${r.pk ? ` + ${BOX[r.pk].ico} ${esc(boxName(r.pk))}` : ""}</small></div></div>
      <p class="hintp">XP gibt es für jede neue Karte – wertvolle Karten bringen viel mehr. Alle 5 Level gibt es eine Box.</p>`;
    const a = advState();
    if (a.on) {
      h += `<h3>🎄 Adventskalender <small>${Object.keys(S.adv.o).length} / 24 offen</small></h3><p class="hintp">${a.day >= 24 ? "Frohe Weihnachten! Verpasste Türchen kannst du noch bis 6. Januar öffnen." : `Heute ist der ${a.day}. Dezember – verpasste Türchen kannst du nachholen.`}</p>
        <div class="doors">${DOOR_ORDER.map(n => { const D = DOORS[n], o = S.adv.o[n], can = doorOpenable(n);
          return `<button class="door${o ? " open" : can ? " ready" : ""}${n === 24 ? " big24" : ""}" data-act="door" data-a="${n}">${o ? `<span>${D.ico}</span><small>${n}.</small>` : `<b>${n}</b>${can ? "" : "<i>🔒</i>"}`}</button>`; }).join("")}</div>`;
    }
    const done = giftReady() ? S.gift.streak % 7 : (S.gift.streak - 1) % 7 + 1;
    h += `<h3>🎁 Tagesgeschenk</h3><button class="gift${giftReady() ? "" : " done"}" data-act="gift"${giftReady() ? "" : " disabled"}>${giftReady() ? "🎁 Jetzt abholen" : "✅ Heute schon abgeholt"} <small>Serie ${S.gift.streak} · Rekord ${S.gift.best}</small></button>
      <div class="gstrip">${GIFT.map((g, i) => `<span class="${i < done ? "ok" : ""}"><small>Tag ${i + 1}</small>${g.tal ? fmtK(g.tal) : BOX[g.pk].ico}</span>`).join("")}</div>
      <p class="hintp">Jeden Tag abholen – sonst fängt die Serie von vorn an.</p>`;
    h += misHTML();
    const dn = ACH.filter(x => S.ach[x.k]).length;
    h += `<h3>🏅 Erfolge <small>${dn} / ${ACH.length}</small></h3><div class="achs">${ACH.map(x => `<div class="ach${S.ach[x.k] ? " ok" : ""}"><span>${S.ach[x.k] ? "🏅" : "🔒"}</span><div><b>${x.n}</b><small>${x.d}</small></div><em>${S.ach[x.k] ? "✓" : "+" + fmtK(x.r)}</em></div>`).join("")}</div>`;
    const st = S.st;
    h += `<h3>📈 Statistik</h3><div class="stats"><p>Packs<b>${fmtN(st.packs)}</b></p><p>Boxen<b>${fmtN(st.boxes)}</b></p><p>Karten gezogen<b>${fmtN(st.cards)}</b></p><p>Ausgegeben<b>${fmtK(st.spent)}</b></p><p>Einzeln gekauft<b>${st.bought}</b></p><p>Beste Karte<b>${st.best ? fmtK(st.best) : "–"}</b></p></div>`;
    return h;
  }
};
function render(force) {
  if (!S.fav) return;
  const html = VIEWS[TAB]();
  if (force || html !== lastHTML) { const v = $("#view"), st = v.scrollTop; v.innerHTML = html; lastHTML = html; v.scrollTop = st; }
  $$(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === TAB));
  renderTop();
}

/* ---------- Modals, Toasts, Feiern ---------- */
function modal(html, cls = "") {
  closeModal(true);
  const m = document.createElement("div"); m.id = "modal"; m.className = "modal " + cls;
  m.innerHTML = `<div class="mbox">${cls.includes("nox") ? "" : '<button class="mx" data-act="close">✕</button>'}${html}</div>`;
  document.body.appendChild(m); requestAnimationFrame(() => m.classList.add("on"));
  return m;
}
function closeModal(fast) { const m = $("#modal"); if (!m) return; if (m._end) m._end(); m.id = ""; HOLD_FX = false; if (fast) m.remove(); else { m.classList.remove("on"); setTimeout(() => m.remove(), 200); } }
function toast(html, cls = "", ms = 2600) {
  const w = $("#toasts"); if (w.children.length > 2) w.firstChild.remove();
  const e = document.createElement("div"); e.className = "toast " + cls; e.innerHTML = html; w.appendChild(e);
  setTimeout(() => { e.classList.add("off"); setTimeout(() => e.remove(), 300); }, ms);
}
function confetti(n = 50) {
  const l = document.createElement("div"); l.className = "confetti";
  for (let i = 0; i < n; i++) { const s = document.createElement("i"); s.style.left = rnd(0, 100) + "%"; s.style.background = pick(["#e31837", "#ffb81c", "#fff", "#3fd47a", "#4da3ff"]); s.style.animationDelay = rnd(0, .7) + "s"; l.appendChild(s); }
  document.body.appendChild(l); setTimeout(() => l.remove(), 2800);
}
function fireworks() {
  const l = document.createElement("div"); l.className = "fw";
  for (let i = 0; i < 8; i++) { const b = document.createElement("i"); b.style.left = rnd(10, 90) + "%"; b.style.top = rnd(10, 50) + "%"; b.style.animationDelay = i * .25 + "s"; b.style.setProperty("--c", pick(["#e31837", "#ffb81c", "#fff", "#4da3ff"])); l.appendChild(b); }
  document.body.appendChild(l); setTimeout(() => l.remove(), 3800);
}
// Große Feier (Set komplett, Level-Aufstieg): nacheinander, antippen schließt
const CELEB = [];
function celebrate(html, cls = "") { CELEB.push([html, cls]); if (CELEB.length === 1) nextCeleb(); }
function nextCeleb() {
  if (!CELEB.length) return;
  const [html, cls] = CELEB[0], e = document.createElement("div"); e.className = "celeb " + cls; e.innerHTML = `<div>${html}<small class="tapc">Antippen zum Schließen</small></div>`; document.body.appendChild(e);
  const done = () => { if (!e.isConnected) return; e.remove(); CELEB.shift(); nextCeleb(); };
  e.addEventListener("click", done); setTimeout(done, 3200);
}
// Ereignisse aus der Logik anzeigen (nicht, während ein Pack aufgedeckt wird)
function flushFX() {
  if (HOLD_FX) return;
  let sets = 0;
  while (FX.length) {
    const f = FX.shift();
    if (f.t === "lvl") { celebrate(`<small>Sammler-Level</small><b class="cbn">${f.l}</b><h2>${lvlTitle(f.l)}</h2><p>+${fmtN(f.r.tal)} Taler${f.r.pk ? ` + ${BOX[f.r.pk].ico} ${esc(boxName(f.r.pk))}` : ""}</p>`, "lv"); snd("win"); confetti(40); }
    if (f.t === "set") {
      // Viele Sets auf einmal (z. B. nach einer Jumbo-Box): nur die ersten drei groß feiern
      if (++sets > 3) { toast(`📒 Set komplett · +${fmtN(f.tal)} Taler`, "acht", 2500); continue; }
      if (f.kind === "team") { celebrate(`<small>Team-Set komplett!</small>${badge(f.team, "big")}<h2>${PROD[f.p].ico} ${esc(TEAM[f.team].s)} · ${PROD[f.p].n}</h2><p>+${fmtN(f.tal)} Taler</p>`, "set"); snd("icon"); confetti(90); vib([50, 40, 120]); }
      if (f.kind === "set") { const s = SETS[f.p][f.si]; celebrate(`<small>Set komplett!</small><b class="cbn">${PROD[f.p].ico}</b><h2>${esc(secName(s))}</h2><p>${esc(verName(s, f.vi))}${runTxt(verRun(s, f.vi))} · +${fmtN(f.tal)} Taler</p>`, "set"); snd("icon"); confetti(120); fireworks(); vib([50, 40, 120]); }
      if (f.kind === "master") { celebrate(`<small>Master-Set!</small><b class="cbn">🏆</b><h2>${esc(secName(SETS[f.p][f.si]))}</h2><p>Alle Versionen komplett · +${fmtN(f.tal)} Taler</p>`, "set"); snd("win"); confetti(150); fireworks(); }
    }
    if (f.t === "ach") { toast(`🏅 Erfolg: <b>${esc(f.a.n)}</b> · +${fmtN(f.a.r)} Taler`, "acht", 3500); snd("coin"); }
    if (f.t === "mis") toast(`✅ Aufgabe geschafft: ${esc(f.m.n)} · +${fmtN(f.m.r)}`, "", 3000);
    if (f.t === "misall") { toast(`🎉 Alle Tagesaufgaben! ${BOX[MISSION_BONUS].ico} ${esc(boxName(MISSION_BONUS))} geschenkt`, "acht", 3500); confetti(40); }
  }
}

/* ---------- Box-Info & Kauf ---------- */
const oddsTxt = d => d <= 1 ? `${dec(1 / d)} je Pack` : `1:${fmtN(d)}`;
const boxTxt = x => x >= 10 ? `Ø ${fmtN(x)}` : x >= .45 ? `Ø ${dec(x)}` : `1 in ${fmtN(Math.round(1 / x))}`;
function oddsHTML(bk) {
  const B = BOX[bk];
  if (B.f === "team") return `<p class="hintp">Alle Basiskarten der ${esc(TEAM[S.fav].s)} aus der Serie 26 – so wie echte Team-Sets.</p>`;
  const per = B.np, rows = {}, dot = c => `<i class="odot" style="--pc:${c}"></i>`;
  const add = (f, mult) => oddsOf(B.p, f).L.forEach(([si, vi, r]) => {
    const s = SETS[B.p][si], g = vi && s.g === "base" ? "bpar" : s.g, k = si + "." + vi;
    (rows[g] = rows[g] || {})[k] = rows[g][k] || {s, vi, d:1 / r, box:0, slv:f === "slv"};
    rows[g][k].box += r * mult;
  });
  add(B.f, per); if (B.slv) add("slv", 1);
  const GN = {bpar:"🌈 Parallels der Basiskarten", base:"📚 Basis", var:"🎭 Varianten", ins:"⭐ Inserts", rel:"👕 Relics", auto:"✍️ Autogramme", ar:"🧵 Auto-Relics"};
  let h = `<p class="hintp">Quote = wie oft die Karte im Schnitt vorkommt („1:41“ = in einem von 41 Packs). Alle übrigen Plätze sind Basiskarten.${B.slv ? " Silberpack: eigene Quoten." : ""}</p>`;
  ["bpar", "base", "var", "ins", "rel", "auto", "ar"].forEach(g => {
    if (!rows[g]) return;
    const L = Object.values(rows[g]).sort((a, b) => a.d - b.d);
    h += `<details class="oddsg"${g === "bpar" ? " open" : ""}><summary>${GN[g]} <small>${L.length}</small></summary><table class="odds"><tr><th>Karte</th><th>Pack</th>${per > 1 || B.slv ? "<th>je Box</th>" : ""}</tr>${L.map(x => `<tr><td>${x.vi ? dot(parCol(x.s.par[x.vi - 1].n)) : ""}${esc(g === "bpar" ? verName(x.s, x.vi) : secName(x.s) + (x.vi ? " · " + verName(x.s, x.vi) : ""))}<small>${runTxt(verRun(x.s, x.vi))}${x.slv ? " · Silberpack" : ""}</small></td><td>${oddsTxt(x.d)}</td>${per > 1 || B.slv ? `<td>${boxTxt(x.box)}</td>` : ""}</tr>`).join("")}</table></details>`;
  });
  return h;
}
function packInfo(bk) {
  const P = BOX[bk], st = pstat(bk);
  modal(`<div class="pinfoh">${pkArt(bk)}<div><small>${PROD[P.p].ico} ${PROD[P.p].n}</small><h2>${esc(P.n)}</h2><p class="hintp">${esc(P.d)}</p>${P.cost ? `<b class="price">🪙 ${fmtN(P.cost)}${P.est ? " *geschätzt" : ""}</b>` : ""}</div></div>
    <div class="pstats"><p>Ø Wert des Inhalts<b>🪙 ${fmtK(st.val)}</b></p><p>Karten<b>${fmtN(st.cards)}</b></p><p>Packs<b>${P.f === "team" ? 1 : `${P.np} × ${P.cnt}${P.slv ? " + 1" : ""}`}</b></p>
      <p>Ø Autogramme<b>${dec(st.autos, st.autos < .1 ? 2 : 1)}</b></p><p>Ø nummeriert<b>${dec(st.nums)}</b></p><p>Ø Treffer<small> (Auto/Relic)</small><b>${dec(st.hits, st.hits < .1 ? 2 : 1)}</b></p></div>
    ${P.g ? `<p class="garant">✅ Garantiert: <b>${gText(P.g)}</b></p>` : ""}
    <h4>Chance auf eine Karte im Wert von …</h4><div class="vtrow">${[1, 2, 3, 4].map(i => `<span class="v${i}">${fmtK(VT[i - 1])}+<b>${pctTxt(st.vt[i])}</b></span>`).join("")}</div>
    <h4>Quoten</h4>${oddsHTML(bk)}
    ${P.cost ? `<button class="big" data-act="buy" data-a="${bk}"${S.taler < P.cost ? " disabled" : ""}>${S.taler < P.cost ? `Noch ${fmtN(P.cost - S.taler)} Taler sparen` : `Kaufen und öffnen · 🪙 ${fmtN(P.cost)}`}</button>` : ""}`);
}
function buyAsk(bk) {
  const P = BOX[bk];
  if (S.taler < P.cost) { packInfo(bk); return; }
  if (P.cost < 10000) { ACT.buyok(bk); return; }
  modal(`<div class="pinfoh">${pkArt(bk)}<div><h2>${esc(boxName(bk))} kaufen?</h2><p>Für <b>🪙 ${fmtN(P.cost)}</b> Taler. Danach hast du noch ${fmtN(S.taler - P.cost)}.</p></div></div>
    <button class="big" data-act="buyok" data-a="${bk}">Ja, kaufen und öffnen</button><button class="ghost" data-act="close">Lieber sparen</button>`);
}

/* ---------- Box: versiegelte Packs ---------- */
function boxModal(id) {
  const L = sealedOf(id); if (!L.length) { closeModal(); render(true); return; }
  const bk = L[0].b, P = BOX[bk], n = L.length, show = Math.min(n, 40), slv = L.some(p => p.f === "slv");
  const c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  modal(`<div class="boxh">${pkArt(bk, "", "sm")}<div><small>${PROD[P.p].ico} ${PROD[P.p].n}</small><h2>${esc(P.n)}</h2><p class="hintp">${n} ${n === 1 ? "Pack" : "Packs"} noch versiegelt${slv ? " (inkl. Silberpack)" : ""}${P.g ? ` · garantiert: ${gText(P.g)}` : ""}</p></div></div>
    <div class="sealed">${L.slice(0, show).map((p, i) => `<button class="spk${p.f === "slv" ? " slv" : ""}" data-act="nextpk" data-a="${id}" style="--c1:${c1};--c2:${c2};animation-delay:${i * .02}s"><span>${p.f === "slv" ? "🥈" : P.ico}</span></button>`).join("")}${n > show ? `<b class="spmore">+${n - show}</b>` : ""}</div>
    <button class="big" data-act="nextpk" data-a="${id}">Nächstes Pack öffnen</button>
    ${n > 1 ? `<button class="big sec" data-act="allpk" data-a="${id}">Alle ${n} Packs auf einmal öffnen</button>` : ""}
    <button class="ghost" data-act="close">Später weiter</button>
    <p class="hintp">Die Packs bleiben versiegelt, bis du sie öffnest. Das Silberpack kommt zum Schluss.</p>`, "boxm");
  snd("box");
}

/* ---------- Pack öffnen: Karte für Karte wie in echt ---------- */
const TIER_TXT = ["", "💰 Über 1.000 Taler!", "💎 Über 5.000 Taler!", "👑 Über 20.000 Taler!", "🐉 Über 100.000 Taler!"];
function countUp(el, v, ms) {
  if (!el) return; const t0 = performance.now();
  const f = t => { const x = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - x, 3); el.textContent = fmtN(v * e); if (x < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function shake(el, cls = "shake") { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// Was ist ein Treffer? (bekommt eigenes Aufdecken mit Effekt)
const isStar = (c, all) => { const i = kinfo(c.k), v = cardWorth(c.k); return all ? v >= VT[1] || i.run === 1 || isAuto(i.s) || c.special : v >= 300 || i.vi > 0 || i.s.g !== "base" || c.special; };
function packReveal(id, all) {
  const L = sealedOf(id); if (!L.length) { toast("Kein Pack vorhanden."); return; }
  const bk = L[0].b, P = BOX[bk], nOpen = all ? L.length : 1;
  const res = all ? openAllSealed(id) : openSealed(id);
  if (!res) return;
  const left = sealedOf(id).length;
  const worth = c => cardWorth(c.k);
  const pt = all ? Math.max(1, packTier(bk)) : P.p === "c" ? 1 : 0;
  const c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  // Einzelnes Pack: jede Karte der Reihe nach (Treffer am Ende wie im echten Pack). Alle auf einmal: nur die großen Treffer.
  const rich = res.filter(c => isStar(c, all)), cheap = res.filter(c => !isStar(c, all));
  const show = all ? (rich.length ? rich.sort((a, b) => worth(a) - worth(b)).slice(-15) : [cheap.sort((a, b) => worth(b) - worth(a))[0]]) : res.slice();
  const newN = res.filter(c => c.isNew).length;
  let idx = -1, opened = false, ready = false, sx = null, walking = 0, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const isSlv = !all && res.f === "slv", title = all ? boxName(bk) : isSlv ? "Silberpack" : res.f === "team" ? "Team-Set" : boxName(bk);
  const sub = all ? `${nOpen} Packs · ${fmtN(res.length)} Karten` : `${res.length} Karten${P.np > 1 && !isSlv ? ` · noch ${left} übrig` : ""}`;
  const m = modal(`<div class="popen pt${pt}"><div class="pstage"><div class="prays"></div><div class="pk3d t${pt}${all ? " box" : ""}${isSlv ? " slv" : ""}" style="--c1:${c1};--c2:${c2}"><div class="ptear"></div><span>${isSlv ? "🥈" : P.ico}</span><b>${esc(title)}</b><em>${sub}</em><small>👆 Wischen oder tippen</small></div></div>
    <div class="pcount"></div><div class="pstack"></div><div class="pinfo"></div><div class="pskip" style="display:none"><button>⏩ Zum nächsten Treffer</button></div><div class="pdone" style="display:none"></div></div>`, `packm nox pm${pt}`);
  HOLD_FX = true; m._end = stop;
  const pk = $(".pk3d", m), stack = $(".pstack", m), info = $(".pinfo", m), box = $(".mbox", m), skip = $(".pskip", m);
  const reveal = () => {
    stop(); walking = 0;
    const c = show[idx], i = kinfo(c.k), v = worth(c), ct = vtier(v), star = isStar(c, false), boost = ct || (i.run && i.run <= 25 ? 2 : isAuto(i.s) ? 2 : star ? 1 : 0);
    const ban = ct ? TIER_TXT[ct] : c.special ? `★ Besondere Nummer ${c.sn}/${i.run}!` : isAuto(i.s) ? `✍️ Autogramm!` : i.s.g === "rel" ? "👕 Relic!" : i.run ? `${esc(verName(i.s, i.vi))} · Nr. ${c.sn}/${i.run}` : i.vi ? esc(verName(i.s, i.vi)) : i.s.g !== "base" ? `⭐ ${esc(secName(i.s))}` : "";
    stack.innerHTML = `<div class="pcard e-${styOf(i)} ct${ct}${star ? "" : " quick"}" style="--pc:${i.vi ? parCol(i.s.par[i.vi - 1].n) : "#ffd25e"}">${ct >= 3 ? '<div class="crays"></div>' : ""}${cardHTML(c.k, {cls:"cbig", isNew:c.isNew, sn:c.sn})}<div class="pval v${ct}">🪙 <span class="pv">${star ? 0 : fmtN(v)}</span></div>${ban ? `<div class="pban b${Math.max(1, ct)}">${ban}</div>` : ""}</div>`;
    if (star) countUp($(".pval .pv", stack), v, 600 + ct * 350);
    info.innerHTML = `<p>${c.isNew ? "🆕 <b>Neu in der Sammlung!</b>" : "Hast du schon"}${show.length > 1 ? ` · ${idx + 1} von ${show.length}` : ""}</p><small>${idx + 1 < show.length ? "Tippen für die nächste" : "Tippen für die Übersicht"}</small>`;
    skip.style.display = !all && show.some((x, j) => j > idx && isStar(x, false)) ? "" : "none";
    if (ct >= 4) { snd("icon"); later(() => snd("win"), 500); vib([60, 40, 60, 40, 200, 60, 300]); shake(box, "shake2"); fireworks(); confetti(120); later(() => confetti(80), 900); }
    else if (ct === 3) { snd("icon"); vib([40, 60, 40, 60, 120]); shake(box); confetti(70); }
    else if (boost >= 2) { snd("rare"); vib([30, 40, 80]); confetti(30); }
    else if (boost === 1) { snd("rare"); vib([20, 30, 40]); }
    else snd("deal");
  };
  // Walkout ab 5.000 Wert: erst Art der Karte, dann Team, dann die Karte. Ab 100.000 mit Countdown.
  const next = () => {
    if (walking) { reveal(); return; }
    idx++;
    if (idx >= show.length) { summary(); return; }
    const c = show[idx], i = kinfo(c.k), T = teamOf(i.t), ct = vtier(worth(c));
    if (ct < 2) { reveal(); return; }
    walking = 1; skip.style.display = "none";
    stack.innerHTML = `<div class="walk w${ct}" style="--c1:${T ? T.c1 : "#2a3550"};--c2:${T ? T.c2 : "#ffd25e"}"><div class="rays"></div>${ct >= 4 ? '<div class="wcd">3</div>' : ""}<div class="wst">${"⭐".repeat(ct - 1)}</div><div class="wpos">${esc(isAuto(i.s) ? "AUTO" : i.run ? "/" + i.run : GRP[i.s.g].toUpperCase())}</div><div class="wteam"></div><small>Tippen zum Aufdecken</small></div>`;
    info.innerHTML = `<p>${ct >= 4 ? "🐉 Halt dich fest …" : ct === 3 ? "👑 Da kommt etwas ganz Großes …" : "💎 Walkout!"}</p>`;
    snd("whistle"); vib([30, 80, 30]);
    const d0 = ct >= 4 ? 1800 : 0, step = ct >= 3 ? 1100 : 900;
    if (ct >= 4) { const cd = $(".wcd", stack); [2, 1].forEach((n, j) => later(() => { if (cd) { cd.textContent = n; shake(cd, "pop2"); } tone(440 + (j + 1) * 220, .25, "square", .05); }, 600 * (j + 1))); later(() => { if (cd) cd.remove(); }, 1800); tone(440, .25, "square", .05); }
    later(() => { const w = $(".wpos", stack); if (w) w.classList.add("on"); snd("kick"); }, d0 + 100);
    later(() => { const w = $(".wteam", stack); if (w) { w.innerHTML = T ? badge(T.k, "big") + `<b>${esc(T.s)}</b>` : "<b>Legende</b>"; snd("kick"); if (ct >= 3) shake(box); } }, d0 + step);
    later(() => reveal(), d0 + step * 2 + (ct >= 3 ? 400 : 0));
  };
  const tearIt = () => {
    pk.classList.remove("jolt"); pk.classList.add("torn"); snd("flip"); vib(25);
    if (pt >= 1) { const f = document.createElement("div"); f.className = "flash f" + pt; m.appendChild(f); setTimeout(() => f.remove(), 900); }
    if (pt >= 3) confetti(60);
    setTimeout(() => { const st = $(".pstage", m); if (!st) return; st.style.display = "none"; ready = true; next(); }, 600);
  };
  // Große Boxen: etwas mehr Spannung vor dem Aufreißen
  const doOpen = () => {
    if (opened) return; opened = true;
    if (pt <= 1) { tearIt(); return; }
    pk.classList.add("charge", "c" + pt); $(".pstage", m).classList.add("go");
    const n = pt >= 3 ? 3 : 2, gap = 450;
    for (let j = 0; j < n; j++) later(() => { shake(pk, "jolt"); tone(300 + j * 180, .18, "square", .05); vib(20 + j * 20); }, j * gap);
    later(() => tearIt(), n * gap + 150);
  };
  pk.addEventListener("pointerdown", e => { sx = e.clientX; });
  pk.addEventListener("pointermove", e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) doOpen(); });
  pk.addEventListener("click", doOpen);
  stack.addEventListener("click", () => { if (ready) next(); });
  // Überspringen: direkt zum nächsten Treffer
  skip.addEventListener("click", () => {
    if (!ready) return;
    const j = show.findIndex((c, x) => x > idx && isStar(c, false));
    if (j >= 0) { idx = j - 1; walking = 0; next(); } else summary();
  });
  const summary = () => {
    stop(); stack.innerHTML = ""; info.innerHTML = ""; skip.style.display = "none"; ready = false;
    const tv = res.reduce((a, c) => a + worth(c), 0);
    const d = $(".pdone", m); d.style.display = "";
    const hi = res.filter(c => isStar(c, false)).sort((a, b) => worth(b) - worth(a)), lo = res.filter(c => !isStar(c, false)).sort((a, b) => worth(b) - worth(a));
    const HMAX = 30, CMAX = 40, lv = lo.reduce((a, c) => a + worth(c), 0);
    const rest = sealedOf(id), nx = rest.length ? (rest.find(p => p.f !== "slv") || rest[0]).f : "";
    const more = left ? `<button class="buy" data-act="nextpk" data-a="${id}">${nx === "slv" ? "🥈 Silberpack öffnen" : `Nächstes Pack (${left} übrig)`}</button>${left > 1 ? `<button data-act="allpk" data-a="${id}">Alle ${left} öffnen</button>` : ""}`
      : packAvail(bk) ? `<button class="buy" data-act="open" data-a="${bk}">Noch ${P.np > 1 ? "eine" : "eins"} öffnen (${packAvail(bk)})</button>` : "";
    d.innerHTML = `<h3>${isSlv ? "🥈" : P.ico} ${esc(all ? `${boxName(bk)} · ${nOpen} Packs` : title)}</h3><p class="center hintp">Gesamtwert <b class="tvv v${vtier(tv)}">🪙 ${fmtN(tv)}</b> · ⭐ +${fmtN(res.xp)} XP · 🆕 ${newN} neue Karten</p>
      ${hi.length ? `<h4>✨ Treffer${hi.length > HMAX ? ` <small>(die besten ${HMAX} von ${hi.length})</small>` : ""}</h4><div class="cgrid">${hi.slice(0, HMAX).map(c => cardHTML(c.k, {isNew:c.isNew, sn:c.sn, act:"card"})).join("")}</div>` : `<p class="center hintp">Diesmal nur Basiskarten – so ist das auch in echt.</p>`}
      ${lo.length ? `<details class="cheap"${hi.length ? "" : " open"}><summary>${fmtN(lo.length)} Basiskarten · zusammen 🪙 ${fmtN(lv)}</summary><div class="cgrid">${lo.slice(0, CMAX).map(c => cardHTML(c.k, {isNew:c.isNew, dup:!c.isNew})).join("")}</div>${lo.length > CMAX ? `<p class="hintp center">… und ${fmtN(lo.length - CMAX)} weitere. Alle Karten findest du in der Sammlung.</p>` : ""}</details>` : ""}
      <div class="row2">${more}<button data-act="albumgo">📒 Album</button><button data-act="close">${left ? "Später" : "Fertig"}</button></div>`;
    $(".mbox", m).scrollTop = 0;
    HOLD_FX = false; flushFX();
    if (newN) snd("stick");
  };
}

/* ---------- Album: Set-Seite, Team-Seite, Spieler ---------- */
function setModal(id) {
  const I = setInfo(id); if (!I) return;
  const {p, si, vi, s} = I, V = versions(s), have = setCount(p, si, vi), n = s.cards.length, ok = setDone(p, si, vi), o = own().set[setId(p, si, vi)] || new Set();
  const big = n > 60;
  const m = modal(`<div class="teamh" style="--c1:${PROD[p].c1};--c2:${PROD[p].c2}"><span class="bigico">${S.sets["m:" + p + si] ? "🏆" : PROD[p].ico}</span><div><h2>${esc(secName(s))}</h2><small>${PROD[p].n} · ${GRP[s.g]} · ${n} Karten${oddsShort(s)}</small></div></div>
    <div class="chips vchips">${V.map(x => { const h2 = setCount(p, si, x), d = setDone(p, si, x); return `<button class="${x === vi ? "on" : ""}${d ? " done" : ""}" data-act="set" data-a="${setId(p, si, x)}"><i class="odot" style="--pc:${x ? parCol(s.par[x - 1].n) : "#9fb0d0"}"></i>${esc(verName(s, x))}${runTxt(verRun(s, x))} <small>${d ? "✓" : h2 + "/" + n}</small></button>`; }).join("")}</div>
    <p class="hintp">${ok ? "✅ Komplett!" : `${have} / ${n} gesammelt · Belohnung 🪙 ${fmtN(setReward(p, si, vi))}`} · Wert des ganzen Sets 🪙 ${fmtK(setValue(p, si, vi))}${V.length > 1 ? ` · 🏆 Master-Set (alle ${V.length} Versionen): +${fmtN(MASTER_R)}` : ""}${verObtainable(s, vi) ? "" : " · ⚠️ Diese Version gibt es nur in Boxen, die es hier nicht gibt"}</p>${bar(have / n)}
    ${big ? `<div class="mgrid">${s.cards.map((c, ci) => { const k = ckey(p, si, ci, vi), h3 = o.has(ci); return `<button class="mt${h3 ? " on" : ""}${c.t === favIdx() ? " fav" : ""}" data-act="${h3 ? "card" : "ghost"}" data-a="${k}"><b>${esc(c.no)}</b><span>${esc(lastN(PL[c.pid][0]))}</span></button>`; }).join("")}</div>
      <p class="hintp">Grün = hast du. Tippe auf eine Karte für Details.</p>`
      : `<div class="cgrid">${s.cards.map((c, ci) => { const k = ckey(p, si, ci, vi); return o.has(ci) ? cardHTML(k, {act:"card", count:true}) : ghostHTML(k); }).join("")}</div>`}`, "albm");
  const on = $(".vchips .on", m); if (on && on.scrollIntoView) on.scrollIntoView({inline:"center", block:"nearest"});
}
function teamModal(t, p = AF.p) {
  const T = TEAM[t], ti = TEAMS.indexOf(T), L = teamCards(p, ti), have = teamCount(p, ti), ok = S.sets["t:" + p + ":" + ti];
  modal(`<div class="teamh" style="--c1:${T.c1};--c2:${T.c2}">${badge(t, "big")}<div><h2>${esc(T.n)}${t === S.fav ? " ❤️" : ""}</h2><small>${T.div} · Team-Set ${PROD[p].n}: ${have} / ${L.length}</small></div></div>
    <div class="chips">${P_ORDER.map(x => `<button class="${x === p ? "on" : ""}" data-act="teamp" data-a="${t}" data-b="${x}">${PROD[x].ico} ${PROD[x].n} <small>${teamCount(x, ti)}/${teamCards(x, ti).length}</small></button>`).join("")}</div>
    <p class="hintp">${ok ? "✅ Team-Set komplett!" : `Belohnung: 🪙 ${fmtN(t === S.fav ? TEAM_R_FAV : TEAM_R)}`}</p>${bar(have / Math.max(1, L.length))}
    <div class="cgrid">${L.map(([si, ci]) => { const k = ckey(p, si, ci, 0); return S.cards[k] ? cardHTML(k, {act:"card", count:true}) : ghostHTML(k); }).join("")}</div>
    <p class="hintp">Ein Team-Set sind alle Basiskarten eines Teams aus einer Serie – so wie man sie auch in echt sammelt.</p>`, "albm");
}
// Alle Karten eines Spielers, die man besitzt
function playerModal(pid) {
  const ks = Object.keys(S.cards).filter(k => kinfo(k) && kinfo(k).c.pid === +pid).sort((a, b) => cardWorth(b) - cardWorth(a));
  let apps = 0; P_ORDER.forEach(p => SETS[p].forEach(s => s.cards.forEach(c => { if (c.pid === +pid) apps++; })));
  modal(`<h2>${esc(PL[pid][0])}</h2><p class="hintp">Steht auf ${apps} Checklisten · Beliebtheit ${PL[pid][1]} / 100 · ${ks.length} verschiedene Karten in deiner Sammlung</p>
    <div class="cgrid">${ks.map(k => cardHTML(k, {act:"card", count:true})).join("")}</div>`, "albm");
}

/* ---------- Karten-Detail mit 3D-Neigung ---------- */
function cardModal(k) {
  const c = S.cards[k]; if (!c) return;
  const i = kinfo(k), T = teamOf(i.t), val = cardWorth(k), sh = S.show.includes(k);
  const ss = (c.ss || []).slice().sort((a, b) => a - b);
  const m = modal(`<div class="tiltw"><div class="tilt">${cardHTML(k, {cls:"cbig"})}<div class="tglare"></div></div></div>
    <div class="cinfo"><p><b>${esc(i.pl[0])}</b>${i.c.rc ? " · Rookie" : ""} · ${T ? esc(T.n) : "Legende"}</p>
      <p>${PROD[i.p].ico} ${PROD[i.p].n} · ${esc(secName(i.s))} #${esc(i.c.no)} · ${esc(verLabel(i))} · Marktwert <b>🪙 ${fmtN(val)}</b></p>${specialSerial(k) ? "<p class='spl'>★ Besondere Nummer: +50 % Wert</p>" : ""}
      ${ss.length ? `<p class="hintp">Deine Nummern: ${ss.map(x => `<span class="sn${isSpecialSn(i.run, x) ? " sp" : ""}">${x}/${i.run}</span>`).join(" ")}</p>` : ""}
      <p class="hintp">${copies(k)}× im Besitz · zuerst gezogen am ${new Date(c.ts).toLocaleDateString("de-DE")}</p></div>
    <div class="cbtns"><button class="${sh ? "on" : ""}" data-act="show" data-a="${k}">⭐ ${sh ? "Aus der Vitrine" : "In die Vitrine"}</button>
      <button data-act="set" data-a="${setId(i.p, i.si, i.vi)}">📒 Zum Set</button>
      <button data-act="player" data-a="${i.c.pid}">🃏 Alle Karten des Spielers</button>
      ${c.n > 0 ? `<button data-act="selldup" data-a="${k}">💰 ${c.n} Doppelte verkaufen · ${fmtN(sellOne(keyValue(k)) * c.n)}</button>` : ""}
      <button class="danger" data-act="sell" data-a="${k}">Verkaufen · 🪙 ${fmtN(sellPrice(k) * copies(k))}</button></div>
    <p class="hintp">Verkaufen: ab 1.000 Taler bekommst du 80 % des Marktwerts (Gebühren), darunter nur einen Ramschpreis von 30 %.</p>`, "cardm");
  const w = $(".tiltw", m), t = $(".tilt", m);
  const move = (x, y) => { const r = w.getBoundingClientRect(), dx = (x - r.left) / r.width - .5, dy = (y - r.top) / r.height - .5;
    t.style.setProperty("--rx", (-dy * 22) + "deg"); t.style.setProperty("--ry", (dx * 26) + "deg"); t.style.setProperty("--gx", (dx + .5) * 100 + "%"); t.style.setProperty("--gy", (dy + .5) * 100 + "%"); };
  w.addEventListener("pointermove", e => move(e.clientX, e.clientY));
  w.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
  snd("flip");
}
function ghostModal(k) {
  const i = kinfo(k);
  modal(`<div class="cgrid c1">${ghostHTML(k, {act:"close"})}</div><p class="center"><b>${esc(i.pl[0])}</b> · ${esc(secName(i.s))} #${esc(i.c.no)} · ${esc(verLabel(i))}</p><p class="center hintp">Fehlt dir noch · Marktwert 🪙 ${fmtN(keyValue(k))}</p><button class="ghost" data-act="set" data-a="${setId(i.p, i.si, i.vi)}">Zurück zum Set</button>`);
}

/* ---------- Kalender ---------- */
function doorClick(n) {
  if (!doorOpenable(n)) { if (!S.adv.o[n]) toast(`Türchen ${n} geht am ${n}. Dezember auf.`); return; }
  const r = openDoor(n); if (!r) return;
  const D = DOORS[n];
  snd("rare"); confetti(n === 24 ? 120 : 40); vib([30, 40, 60]);
  modal(`<div class="doorr"><div class="dico">${D.ico}</div><h2>Türchen ${n}${D.n ? ` · ${D.n}` : ""}</h2>
    ${r.tal ? `<p class="big2">🪙 +${fmtN(r.tal)} Taler</p>` : ""}
    ${r.packs.length ? `<div class="pkrow c">${r.packs.map(([t, c]) => `<div class="pkbtn">${pkArt(t, `<b>${c}×</b>`)}<small>${esc(boxName(t))}</small></div>`).join("")}</div>` : ""}
    ${r.cards.length ? `<div class="cgrid c1">${r.cards.map(c => cardHTML(c.k, {isNew:c.isNew, sn:c.sn})).join("")}</div>` : ""}
    ${r.packs.length ? `<button class="big" data-act="open" data-a="${r.packs[0][0]}">Gleich öffnen</button>` : ""}<button class="ghost" data-act="close">Weiter</button></div>`);
}

/* ---------- Menü & Hilfe ---------- */
function menuModal() {
  modal(`<h2>☰ Menü</h2><div class="menu">
    <button data-act="help">❓ So geht's</button>
    <button data-act="snd">${S.snd ? "🔊 Ton an" : "🔇 Ton aus"}</button><button data-act="vib">${S.vib ? "📳 Vibration an" : "📴 Vibration aus"}</button>
    <button data-act="export">💾 Spielstand sichern</button><button data-act="import">📥 Spielstand laden</button>
    <a class="mlink" href="dynasty/">🏈 Altes Dynasty 26</a>
    <button class="danger" data-act="reset">🗑️ Neu anfangen</button></div>`);
}
function helpModal() {
  modal(`<h2>❓ So geht's</h2><div class="help">
    <p><b>📦 Wie in echt:</b> Die drei Serien sind den echten NFL-Kartenserien 2026 nachgebaut – mit den echten Checklisten (Spieler, Kartennummern, Rookies), allen Parallels, Inserts, Relics und Autogrammen, den echten Box-Arten, der gleichen Kartenzahl pro Pack und den veröffentlichten Quoten. Nur die Namen sind eigene.</p>
    <p><b>📘 Serie 26</b> (Vorbild: die große Jahres-Serie auf Papier): 400 Basiskarten, Hobby-Box 20 × 12 Karten + Silberpack, Jumbo 10 × 40, Mega, Value-Blaster, Hanger, Fat Pack.<br>
      <b>💿 Chrom 26</b> (Vorbild: die Chrom-Serie): 400 Basiskarten, Hobby-Box 20 × 4 Karten mit 1 Autogramm, Jumbo, Breaker's Delight, Mega, Value-Blaster, Hanger.<br>
      <b>🎄 Holiday 26:</b> Mega-Box 10 × 10 Karten.</p>
    <p><b>🪙 Preise und Werte:</b> 1 Dollar = 100 Taler. Boxen kosten so viel wie im Laden, Karten haben einen Marktwert. Stars, Rookies, Seltenheit und Auflage bestimmen den Wert. Wie in echt ist eine Box meist weniger wert als ihr Preis.</p>
    <p><b>📒 Sets:</b> Jedes Teilset (z. B. das Basis-Set oder ein Insert) gibt es in mehreren Versionen – Basis und jede Parallel. Jede Version ist ein eigenes Set zum Komplettmachen, alle Versionen zusammen sind das 🏆 Master-Set. Dazu Team-Sets: alle Basiskarten eines Teams.</p>
    <p><b>🔢 Seriennummern:</b> Nummerierte Karten haben ihre eigene Nummer. Die 1 und die letzte Nummer sind besonders: +50 % Wert. Jede 1/1 gibt es nur ein einziges Mal.</p>
    <p><b>🎁 Gratis:</b> Alle ${FREE_PACK_H} Stunden ein Serie-26-Hobby-Pack (bis zu ${FREE_MAX} gespeichert), dazu Tagesgeschenk, Tagesaufgaben, Level-Belohnungen und im Dezember der Adventskalender.</p>
    <p><b>🤝 Händler & Verkaufen:</b> Einzelkarten kaufen wie online (Marktwert + 25 %). Verkaufen bringt ab 1.000 Taler 80 % des Werts, Ramsch nur 30 %.</p>
    <p class="hintp">Fan-Projekt ohne offizielle Logos oder Marken. Checklisten und Quoten nach den veröffentlichten Angaben zu den Serien 2026, Kartenwerte geschätzt.</p></div>`);
}

/* ---------- Aktionen ---------- */
const ACT = {
  tab(t) { closeModal(true); TAB = t; render(true); $("#view").scrollTop = 0; },
  albumgo() { ACT.tab("album"); },
  gift() { const g = claimGift(); if (g) { snd("coin"); confetti(); toast(`🎁 Tag ${g.streak}: ${g.r.tal ? fmtN(g.r.tal) + " Taler" : BOX[g.r.pk].ico + " " + esc(boxName(g.r.pk))}`); } render(true); },
  open(bk) { const id = openBox(bk); if (!id) { toast("Keine Box vorhanden."); return; } if (sealedOf(id).length === 1) packReveal(id, false); else boxModal(id); render(true); },
  box(id) { boxModal(+id); },
  nextpk(id) { packReveal(+id, false); },
  allpk(id) { packReveal(+id, true); },
  buy(bk) { buyAsk(bk); },
  buyok(bk) { closeModal(true); if (buyPack(bk)) { snd("coin"); ACT.open(bk); } render(true); },
  pinfo(bk) { packInfo(bk); },
  offer(i) { const o = offers()[+i], r = buyOffer(+i); if (r) { snd("rare"); confetti(30); toast(`🤝 ${esc(kinfo(o.k).pl[0])} gekauft${r.isNew ? " · neu!" : ""}`); } render(true); },
  ap(p) { AF.p = p; render(true); },
  set(id) { setModal(id); },
  team(t) { teamModal(t); },
  teamp(t, p) { teamModal(t, p); },
  player(pid) { playerModal(+pid); },
  card(k) { cardModal(k); },
  ghost(k) { ghostModal(k); },
  show(k) { const on = toggleShow(k); snd("tap"); toast(on ? "⭐ In der Vitrine" : "Aus der Vitrine genommen"); cardModal(k); render(true); },
  selldupall() { const r = sellAllDups(); if (r.n) { snd("coin"); toast(`💰 ${fmtN(r.n)} Doppelte verkauft · +${fmtN(r.v)} Taler`); } render(true); },
  selldup(k) { const v = sellDups(k); if (v) { snd("coin"); toast(`💰 +${fmtN(v)} Taler`); } cardModal(k); render(true); },
  sell(k) {
    const i = kinfo(k), v = sellPrice(k) * copies(k);
    modal(`<h2>Verkaufen?</h2><div class="cgrid c1">${cardHTML(k)}</div><p class="center">${esc(i.pl[0])} (${esc(secName(i.s))}, ${esc(verLabel(i))}) für <b>🪙 ${fmtN(v)}</b> abgeben? Die Karte verschwindet aus deiner Sammlung und fehlt danach im Set.</p><button class="big danger" data-act="sellok" data-a="${k}">Ja, verkaufen</button><button class="ghost" data-act="card" data-a="${k}">Doch behalten</button>`);
  },
  sellok(k) { const v = sellCard(k); closeModal(true); if (v) { snd("coin"); toast(`💰 +${fmtN(v)} Taler`); } render(true); },
  cf(f) { CF.f = f; CF.n = 60; render(true); },
  cser(p) { CF.p = p || ""; CF.n = 60; render(true); },
  more() { CF.n += 60; render(true); },
  door(n) { doorClick(+n); render(true); },
  menu() { menuModal(); }, help() { helpModal(); },
  snd() { S.snd = !S.snd; menuModal(); }, vib() { S.vib = !S.vib; menuModal(); },
  export() { modal(`<h2>💾 Spielstand sichern</h2><p class="hintp">Kopiere den Text und heb ihn gut auf (z. B. in einer Notiz).</p><textarea readonly class="save">${exportSave()}</textarea><button class="big" data-act="copy">Kopieren</button>`); },
  copy() { const t = $("textarea.save"); t.select(); try { navigator.clipboard.writeText(t.value); toast("Kopiert!"); } catch (e) { document.execCommand("copy"); } },
  import() { modal(`<h2>📥 Spielstand laden</h2><textarea class="save" placeholder="Gesicherten Text hier einfügen"></textarea><button class="big" data-act="doimport">Laden</button>`); },
  doimport() { try { importSave($("textarea.save").value); closeModal(); boot(); toast("Geladen!"); } catch (e) { toast("Hat nicht geklappt: " + esc(e.message)); } },
  reset() { modal(`<h2>🗑️ Neu anfangen?</h2><p>Alle Karten, Sets und Level werden gelöscht.</p><button class="big danger" data-act="doreset">Ja, alles löschen</button><button class="ghost" data-act="close">Abbrechen</button>`); },
  doreset() { resetGame(); closeModal(); boot(); },
  pickteam(t) { chooseTeam(t); save(); boot(); confetti(); snd("win"); welcome(); },
  close() { closeModal(); }
};
document.addEventListener("click", e => {
  const t = e.target.closest(".tab"); if (t) { ACT.tab(t.dataset.tab); return; }
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (ACT[a]) { e.preventDefault(); e.stopPropagation(); ACT[a](b.dataset.a, b.dataset.b); save(); renderTop(); flushFX(); }
});
document.addEventListener("change", e => { const s = e.target.closest("[data-chg]"); if (!s) return; CF[s.dataset.chg] = s.value; CF.n = 60; render(true); });

/* ---------- Start ---------- */
function teamPicker() {
  $("#app").classList.add("pick");
  $("#view").innerHTML = `<div class="intro"><h1>📒 Touchdown-Album</h1><p>Die echten NFL-Kartenserien 2026 zum Selbst-Öffnen: echte Checklisten, echte Boxen, echte Quoten, echte Preise. Sammle Basis-Sets, Parallels, Inserts, Relics und Autogramme – jedes Set kannst du mastern.</p><h3>Wähle dein Lieblingsteam</h3>
    <button class="kc" data-act="pickteam" data-a="KC" style="--c1:${TEAM.KC.c1};--c2:${TEAM.KC.c2}"><b>KC</b><span>Kansas City Chiefs</span><small>👑 Chiefs Kingdom</small></button>
    <div class="tgrid">${TEAMS.map(t => t.k).filter(k => k !== "KC").map(k => `<button data-act="pickteam" data-a="${k}" style="--c1:${TEAM[k].c1};--c2:${TEAM[k].c2}"><b>${k}</b><small>${esc(TEAM[k].s)}</small></button>`).join("")}</div></div>`;
}
function welcome() {
  modal(`<h2>📒 Willkommen im Touchdown-Album!</h2>
    <div class="help"><p>❤️ Dein <b>Team-Set der ${esc(TEAM[S.fav].s)}</b>, <b>${FREE_MAX} Gratis-Hobby-Packs</b> und <b>🪙 ${fmtN(S.taler)} Taler</b> warten auf dich.</p>
    <p>📦 Im Laden gibt es die Boxen wie im echten Kartenladen – zum echten Preis (1 Dollar = 100 Taler). Jede Box öffnest du Pack für Pack, jedes Pack Karte für Karte.</p>
    <p>📒 Im Album siehst du alle Sets der drei Serien. Jede Parallel ist ein eigenes Set – alle zusammen ergeben das Master-Set.</p>
    <p>⏰ Alle ${FREE_PACK_H} Stunden ein neues Gratis-Pack, jeden Tag ein Geschenk und neue Aufgaben.</p></div>
    <button class="big" data-act="open" data-a="team">❤️ Team-Set öffnen</button>`);
}
function migNotice() {
  const M = S.mig; S.mig = 0; save();
  modal(`<h2>🆕 Jetzt wie die echten Serien!</h2>
    <div class="help"><p>Die Serien sind jetzt 1:1 nach den echten NFL-Kartenserien 2026 nachgebaut: echte Checklisten mit Kartennummern und Rookies, alle Parallels, Inserts, Relics und Autogramme, echte Box-Arten, gleiche Kartenzahl pro Pack, echte Quoten und Preise. Jede Karte hat einen Marktwert.</p>
    ${M.kept ? `<p>📒 <b>${fmtN(M.kept)} Basis- und Chrom-Karten</b> hast du behalten – sie sind jetzt die echten Karten derselben Spieler.</p>` : ""}
    ${M.paid ? `<p>🪙 Alle anderen Karten wurden dir zum vollen alten Wert ausgezahlt: <b>${fmtN(M.paid)} Taler</b>.</p>` : ""}
    ${M.refund ? `<p>📦 Ungeöffnete Boxen, Packs und Chips: <b>${fmtN(M.refund)} Taler</b> zurück.</p>` : ""}
    <p>Level, Erfolge, Tagesserie und Adventskalender bleiben.</p></div>
    <button class="big" data-act="tab" data-a="packs">🛒 Zum Laden</button>`);
}
function boot() {
  if (!S.fav) { teamPicker(); return; }
  $("#app").classList.remove("pick");
  document.documentElement.style.setProperty("--fc1", favTeam().c1); document.documentElement.style.setProperty("--fc2", favTeam().c2);
  TAB = "home"; render(true);
  if (S.mig && S.mig.kept != null) migNotice();
}
function loop() {
  if (!S.fav) return;
  freeUpdate();
  flushFX();
  if (!$("#modal")) render(false); else renderTop();
  if (now() - S.t > 5000) save();
}
document.addEventListener("DOMContentLoaded", () => {
  load(); boot(); setInterval(loop, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); else if (S.fav) { freeUpdate(); if (!$("#modal")) render(true); } });
  window.addEventListener("pagehide", save);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
});
