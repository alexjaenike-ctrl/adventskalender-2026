/* Dynasty 26 – Oberfläche */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
let TAB = "home", lastHTML = "", posFilter = "all", richOnly = true;

/* ---------- Ton & Vibration ---------- */
let AC = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } return AC; }
function tone(f, d, type = "sine", v = .07, when = 0) {
  if (!S.snd || !ac()) return;
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, v = .08, when = 0) {
  if (!S.snd || !ac()) return;
  const len = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = 900; s.buffer = b; g.gain.value = v;
  s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime + when);
}
const SND = {
  tap:() => tone(600, .05, "triangle", .04),
  flip:() => tone(780, .06, "triangle", .05),
  rare:() => [660, 880, 1100, 1320, 1760].forEach((f, i) => tone(f, .3, "triangle", .06, i * .08)),
  icon:() => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, .4, "square", .04, i * .09)); noise(1.2, .05, .3); },
  td:() => { noise(1.6, .12); [392, 523, 659, 784].forEach((f, i) => tone(f, .35, "square", .045, .1 + i * .12)); },
  bad:() => tone(170, .35, "sawtooth", .05),
  whistle:() => { tone(2100, .18, "sine", .05); tone(2300, .25, "sine", .05, .2); },
  kick:() => tone(140, .12, "square", .08),
  coin:() => { tone(1318, .07, "square", .035); tone(1760, .16, "square", .035, .06); },
  win:() => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, .25, "square", .045, i * .13))
};
const snd = k => SND[k] && SND[k]();
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* egal */ } };

/* ---------- Bausteine ---------- */
function badge(t, cls = "") { const T = TEAM[t]; return `<span class="tb ${cls}" style="--c1:${T.c1};--c2:${T.c2}">${T.k}</span>`; }
function initials(n) { return n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" ").map(w => w[0]).join("").slice(0, 2); }
const POSI = {QB:"🎯", RB:"💨", WR:"🙌", TE:"🧱", OL:"🛡️", DL:"🦍", LB:"🔨", CB:"🔒", S:"🦅", K:"🦶"};
function cardHTML(k, o = {}) {
  const pi = cpi(k), ed = ced(k), p = PLAYERS[pi], T = TEAM[p.t], c = S.cards[k], fav = p.t === S.fav;
  const ovr = c ? cardOvr(k) : p.ovr + ED[ed].plus, lv = c ? c.lvl : 1;
  const val = c ? cardWorth(k) : cardValue(p.ovr + ED[ed].plus), vt = vtier(val);
  const E = ED[ed], sn = serial(k);
  return `<div class="card e-${ed} v${vt}${o.cls ? " " + o.cls : ""}${fav ? " fav" : ""}" style="--c1:${T.c1};--c2:${T.c2}">${vt >= 3 ? '<div class="vglow"></div>' : ""}
    <div class="cshine"></div>
    <div class="ctop"><b class="covr">${ovr}</b><span class="cpos">${p.sl}</span></div>
    <div class="cface${E.patch ? " hp" : ""}"><i>${initials(p.n)}</i>${E.patch ? `<div class="cpatch"><span></span></div>` : `<em>${POSI[p.sl]}</em>`}${E.auto ? `<div class="cauto">${esc(autoName(p.n))}</div>` : ""}${E.run ? `<b class="cser${E.run === 1 ? " one" : ""}">${sn}/${E.run}</b>` : ""}</div>
    <div class="cname">${esc(p.n)}</div>
    <div class="cteam">${T.s}${fav ? " ❤️" : ""}</div>
    <div class="ced">${ed === "i" ? "Einzelstück" : E.n}</div>
    <div class="clv">${"●".repeat(lv)}${"○".repeat(5 - lv)}</div>
    <div class="cval">🪙 ${fmtK(val)}</div>
    ${o.isNew ? '<i class="cnew">NEU</i>' : ""}${o.dup ? '<i class="cdup">+1</i>' : ""}</div>`;
}
const stars = t => "★".repeat(t);
const fmtK = v => v >= 1e6 ? (Math.round(v / 1e5) / 10).toLocaleString("de-DE") + " Mio" : v >= 1e4 ? Math.round(v / 1000) + "K" : fmtN(v);
const pctTxt = x => x > 1 ? (Math.round(x * 10) / 10).toLocaleString("de-DE") + "×" : x >= .095 || x === 0 ? Math.round(x * 100) + " %" : x >= .01 ? (Math.round(x * 1000) / 10).toLocaleString("de-DE") + " %" : x >= .001 ? (Math.round(x * 10000) / 100).toLocaleString("de-DE") + " %" : "< 0,1 %";
// Seriennummer einer Karte (x/Auflage)
const serial = k => { const E = ED[ced(k)], c = S.cards[k]; return E.run ? (c && c.sn || hashN(k) % E.run + 1) : 0; };
const autoName = n => { const w = n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" "); return w.length > 1 ? w[0][0] + ". " + w.slice(1).join(" ") : n; };
const PSTAT = {};
function pstat(t) { const key = t + (t === "team" ? S.fav : ""); return PSTAT[key] || (PSTAT[key] = packStats(t, t === "icon" || t === "mythos" ? 300 : 1500)); }
function pkArt(t, inner = "", cls = "") {
  const P = PACKS[t], c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  return `<div class="pkart t${packTier(t)} ${cls}" style="--c1:${c1};--c2:${c2}"><span>${P.ico}</span>${inner}</div>`;
}
const recTxt = x => `${x.w}-${x.l}${x.t ? "-" + x.t : ""}`;

/* ---------- Kopfzeile ---------- */
function renderTop() {
  if (!S.fav) return;
  $("#tbadge").innerHTML = badge(S.fav);
  $("#taler").textContent = fmtN(S.taler);
  const r = S.sea && S.sea.rec[S.fav];
  $("#rec").textContent = r ? recTxt(r) : "";
  $("#sea").textContent = S.sea ? "Saison " + S.sea.n : "";
  freeUpdate();
  setBadge('[data-tab="packs"]', packTotal());
  setBadge('[data-tab="cal"]', doorAvail().length);
  setBadge('[data-tab="team"]', Object.keys(S.cards).some(canUpgrade) ? "↑" : 0);
  $$("[data-cd]").forEach(x => { x.textContent = fmtT((+x.dataset.cd - now()) / 1000); });
}
function setBadge(sel, n) { const b = $(sel + " .bd"); if (b) { b.textContent = n || ""; b.style.display = n ? "" : "none"; } }

/* ---------- Ansichten ---------- */
const VIEWS = {
  home() {
    const sea = S.sea, opp = nextOpp(), mu = myUnits(), r = sea.rec[S.fav];
    let h = "";
    if (S.tut === 1) h += tip("👋 Willkommen, Coach! Hol dir zuerst neue Spieler: Unter <b>🎁 Packs</b> warten 2 Gratis-Packs.");
    else if (S.tut === 2) h += tip("Stark! Unter <b>👥 Team</b> siehst du deine Aufstellung. Jetzt ab ins erste Spiel!");
    if (giftReady()) h += `<button class="gift" data-act="gift">🎁 Tagesgeschenk abholen ${S.gift.streak ? `<small>Serie ${S.gift.streak} Tage</small>` : ""}</button>`;
    if (opp) {
      const ou = teamUnits(opp).u, nova = S.nova && S.nova.t === opp, po = sea.po;
      h += `<div class="match${nova ? " vsnova" : ""}"><div class="mhead">${po ? `🏆 ${ROUNDS[po.round]}` : `Saison ${sea.n} · Woche ${sea.wk + 1} von ${sea.sched.length}`}</div>
        <div class="mteams"><div>${badge(S.fav, "big")}<b>${TEAM[S.fav].s}</b><small>${recTxt(r)}</small></div><span class="vs">VS</span>
        <div>${badge(opp, "big")}<b>${TEAM[opp].s}</b><small>${recTxt(sea.rec[opp])}${nova ? " · 🤖 NOVA" : ""}</small></div></div>
        ${cmpBar("Gesamt", teamOvr(mu), teamOvr(ou))}${cmpBar("Offense", offOvr(mu), offOvr(ou))}${cmpBar("Defense", defOvr(mu), defOvr(ou))}
        <button class="big" data-act="play">▶ Spiel starten</button><button class="tvbtn" data-act="tv"><span>📺</span><div><b>Liga-TV</b><small>Saison live laufen lassen · Autopilot</small></div><i>LIVE</i></button><button class="ghost" data-act="sim">⏩ Schnell simulieren <small>(60 % Taler)</small></button><button class="dynbtn" data-act="dyn"><span>🏛️</span><div><b>Dynastie-Simulation</b><small>Mehrere Saisons am Stück: 1, 3, 5 oder 10</small></div><i>⏩</i></button>${histBtn()}</div>`;
    } else {
      const po = sea.po;
      h += `<div class="match"><div class="mhead">Saison ${sea.n} beendet</div><p class="center big2">${po && po.champ ? "🏆 SUPER-BOWL-SIEGER! 🏆" : po && po.seed ? (po.round === 3 ? "🥈 Super-Bowl-Finalist" : ausIn(po.round)) : "Playoffs verpasst"}</p>
        <p class="center">Bilanz ${recTxt(r)}${sea.bonus ? ` · Saisonbonus ${fmtN(sea.bonus)} Taler` : ""}</p>${po && po.log.length ? `<div class="polog">${po.log.map(l => `<p>${esc(l)}</p>`).join("")}</div>` : ""}
        <button class="big" data-act="newsea">Saison ${sea.n + 1} starten</button><button class="tvbtn" data-act="tv"><span>📺</span><div><b>Saison ${sea.n + 1} im Liga-TV</b><small>Alles läuft von selbst – du schaust zu</small></div><i>LIVE</i></button><button class="dynbtn" data-act="dyn"><span>🏛️</span><div><b>Dynastie-Simulation</b><small>Mehrere Saisons am Stück: 1, 3, 5 oder 10</small></div><i>⏩</i></button>${histBtn()}<p class="hintp center">Die Liga wird stärker – und NOVA klüger.</p></div>`;
    }
    const rep = tendencyReport(), kn = Math.round(Math.min(1, S.ai.n / 200) * 100);
    h += `<div class="box ai"><h3>🧠 Die KI lernt dich kennen <small>${kn} %</small></h3><div class="meter"><i style="width:${kn}%"></i></div>
      ${rep.plays.length ? `<ul>${rep.plays.map(p => `<li>${esc(p.txt)}</li>`).join("")}</ul>` : '<p class="hintp">Noch keine Muster erkannt. Je öfter du in derselben Lage dasselbe spielst, desto besser stellt sich die Abwehr darauf ein.</p>'}
      ${rep.def ? `<p class="hintp">${esc(rep.def)}</p>` : ""}</div>`;
    if (S.nova) {
      const nt = S.nova.t, nu = teamUnits(nt).u;
      h += `<div class="box nova"><h3>🤖 Rivalin NOVA <small>${TEAM[nt].n}</small></h3>
        <div class="nrow"><div><small>Team-Stärke</small><b>${teamOvr(nu)}</b></div><div><small>Ihre Karten</small><b>${novaCount()}</b></div><div><small>Deine Karten</small><b>${Object.keys(S.cards).length}</b></div><div><small>Nächstes Pack</small><b data-cd="${S.nova.next}"></b></div></div>
        <div class="nlog">${S.nova.log.slice(0, 4).map(l => `<p>${esc(l.txt)}</p>`).join("")}</div></div>`;
    }
    const dv = divStand(TEAM[S.fav].div);
    h += `<div class="box"><h3>📊 ${TEAM[S.fav].div} <button class="lnk" data-act="table">Ganze Tabelle</button></h3><table class="tbl">${dv.map((k, i) => { const x = sea.rec[k]; return `<tr class="${k === S.fav ? "me" : ""}"><td>${i + 1}</td><td>${badge(k)} ${TEAM[k].s}${S.nova && S.nova.t === k ? " 🤖" : ""}</td><td>${recTxt(x)}</td><td>${x.pf}:${x.pa}</td></tr>`; }).join("")}</table></div>`;
    if (sea.res.length) h += `<div class="box"><h3>📅 Ergebnisse</h3><div class="res">${sea.res.slice().reverse().slice(0, 8).map(x => `<p class="${x.a > x.b ? "w" : x.a < x.b ? "l" : ""}"><b>${x.a > x.b ? "S" : x.a < x.b ? "N" : "U"}</b> ${badge(x.opp)} ${TEAM[x.opp].s} <em>${x.a}:${x.b}</em></p>`).join("")}</div></div>`;
    if (S.trophies.length) h += `<div class="box"><h3>🏆 Trophäenschrank</h3><div class="troph">${S.trophies.map(t => `<span>🏆<small>Saison ${t.n}</small></span>`).join("")}</div></div>`;
    return h;
  },
  packs() {
    freeUpdate();
    let h = `<div class="freepk"><div class="pkart" style="--c1:${PACKS.std.c1};--c2:${PACKS.std.c2}"><span>🏈</span><b>GRATIS</b></div><div><h3>Gratis-Packs: ${S.freeN} / 2</h3>
      <p class="hintp">${S.freeN < 2 ? `Nächstes in <b data-cd="${S.freeAt}"></b>` : "Speicher voll – öffne eins!"} · alle ${FREE_PACK_H} Std. ein neues</p>
      ${packAvail("std") ? `<button class="big" data-act="open" data-a="std">Kickoff-Pack öffnen (${packAvail("std")})</button>` : ""}</div></div>`;
    const own = Object.keys(PACKS).filter(t => t !== "std" && S.packs[t] > 0);
    if (own.length) h += `<h3>🎒 Deine Packs</h3><div class="pkrow">${own.map(t => `<button class="pkbtn" data-act="open" data-a="${t}">${pkArt(t, `<b>${S.packs[t]}×</b>`)}<small>${PACKS[t].n}</small></button>`).join("")}</div>`;
    const goal = Object.keys(PACKS).filter(t => PACKS[t].cost > S.taler).sort((a, b) => PACKS[a].cost - PACKS[b].cost)[0];
    if (goal) h += `<div class="goal">${pkArt(goal, "", "xs")}<div><small>🎯 Nächstes Sparziel</small><b>${PACKS[goal].n} · Ø Rating ${Math.round(pstat(goal).avg)}</b><div class="meter"><i style="width:${S.taler / PACKS[goal].cost * 100}%"></i></div><small>noch 🪙 ${fmtN(PACKS[goal].cost - S.taler)}</small></div></div>`;
    h += `<h3>🛒 Pack-Shop <small>Je teurer, desto besser</small></h3>`;
    [0, 1, 2, 3, 4].forEach(g => {
      const ks = Object.keys(PACKS).filter(t => PACKS[t].cost && vtier(PACKS[t].cost) === g).sort((a, b) => PACKS[a].cost - PACKS[b].cost);
      if (!ks.length) return;
      h += `<h4 class="grp g${g}">${["🪙 Einsteiger", "💰 Ab 10.000", "💎 Ab 50.000", "👑 Ab 100.000", "🐉 Ab 1 Million"][g]}</h4>`;
      ks.forEach(t => {
        const P = PACKS[t], st = pstat(t), gmax = P.g.length ? Math.max(...P.g) : 0;
        h += `<div class="row shop t${g}" data-act="pinfo" data-a="${t}">${pkArt(t, "", "sm")}<div class="pd"><b>${P.n}</b><small>${t === "team" ? `5 Spieler der ${TEAM[S.fav].s}, 1× Numbered` : P.d}</small>
          <div class="pchips"><span class="ovch">Ø ${Math.round(st.avg)}</span>${gmax ? `<span>${P.g.length > 1 ? P.g.length + "× " : ""}garantiert ${gmax}+</span>` : ""}${st.pic >= .02 ? `<span class="ich">1/1 ${pctTxt(st.pic)}</span>` : st.paut >= .005 ? `<span class="ich">✍️ Auto+ ${pctTxt(st.paut)}</span>` : ""}</div></div>
          <button class="buy" data-act="buy" data-a="${t}"${S.taler < P.cost ? " disabled" : ""}>🪙 ${fmtN(P.cost)}</button></div>`;
      });
    });
    const offs = offers();
    h += `<h3>🔎 Scout-Angebote <small>neu um Mitternacht</small></h3><p class="hintp">Spieler direkt verpflichten. Der Preis richtet sich nach dem Rating: je besser, desto teurer.</p>
      <div class="offers">${offs.map((o, i) => `<div class="offer${o.sold ? " sold" : ""}">${cardHTML(ckey(o.pi, o.ed))}${o.sold ? `<small>✅ Verpflichtet</small>` : `<button class="buy" data-act="offer" data-a="${i}"${S.taler < o.price ? " disabled" : ""}>🪙 ${fmtN(o.price)}</button>`}</div>`).join("")}</div>
      <p class="hintp">Tippe auf ein Pack für alle Chancen. Doppelte Karten machen Spieler stärker. Überzählige Spieler kannst du unter 👥 Team verkaufen.</p>`;
    return h;
  },
  team() {
    const u = myUnits(), chem = Object.values(S.lineup).filter(k => k && PLAYERS[cpi(k)].t === S.fav).length;
    let h = `<div class="ovrs"><div><small>Gesamt</small><b>${teamOvr(u)}</b></div><div><small>Offense</small><b>${offOvr(u)}</b></div><div><small>Defense</small><b>${defOvr(u)}</b></div><div><small>Chemie</small><b>❤️ ${chem}</b></div></div>
      <p class="hintp">Jeder Spieler der ${TEAM[S.fav].s} in der Aufstellung bekommt +${CHEM}. Tippe auf eine Position zum Wechseln.</p>
      <div class="field">${SLOTS.map(s => { const k = S.lineup[s.k]; return `<button class="slot${k && PLAYERS[cpi(k)].t === S.fav ? " fs" : ""}" data-act="slot" data-a="${s.k}" style="left:${s.x}%;top:${s.y}%">${k ? `<b>${cardOvr(k)}</b><span>${esc(lastName(PLAYERS[cpi(k)].n))}</span>` : `<b>–</b><span>leer</span>`}<i>${s.k}</i></button>`; }).join("")}<div class="los"></div></div>
      <button class="big" data-act="best">⚡ Beste Aufstellung</button>`;
    const fl = ["all", "QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S", "K"];
    h += `<h3>🃏 Meine Karten <small>${Object.keys(S.cards).length}</small></h3><div class="chips">${fl.map(f => `<button class="${posFilter === f ? "on" : ""}" data-act="filter" data-a="${f}">${f === "all" ? "Alle" : f}</button>`).join("")}</div>`;
    const all = Object.keys(S.cards).filter(k => posFilter === "all" || PLAYERS[cpi(k)].sl === posFilter);
    const ks = all.filter(k => !richOnly || cardWorth(k) >= VT[0]).sort((a, b) => cardWorth(b) - cardWorth(a) || cardOvr(b) - cardOvr(a));
    h += `<div class="richt"><button class="${richOnly ? "on" : ""}" data-act="rich">💰 Nur teure Karten (10.000+)</button>${richOnly && all.length > ks.length ? `<small>${all.length - ks.length} günstige ausgeblendet</small>` : ""}</div>`;
    const inL = new Set(Object.values(S.lineup)), junk = junkCards();
    const kw = Object.keys(S.cards).reduce((a, k) => a + cardWorth(k), 0);
    h += `<div class="kwert"><span>💰 Kaderwert <b>${fmtN(kw)}</b></span>${junk.length ? `<button class="sell" data-act="junk">🧹 ${junk.length} schwache Basis-Spieler verkaufen</button>` : ""}</div>`;
    h += `<div class="cgrid">${ks.slice(0, 150).map(k => { const c = S.cards[k], nx = c.lvl + 1;
      return `<div class="cw">${cardHTML(k, {cls:inL.has(k) ? "inl" : ""})}<div class="ca"><small class="val">💰 ${fmtN(cardWorth(k))}</small>${c.lvl < 5 ? `<small>${c.n}/${LVL_COPIES[nx]} Doppelte</small>${canUpgrade(k) ? `<button class="buy" data-act="upg" data-a="${k}">↑ Stufe ${nx} · 🪙${fmtN(LVL_COST[nx])}</button>` : ""}` : "<small>⭐ Max-Stufe</small>"}${inL.has(k) ? "" : `<button class="sell" data-act="sell" data-a="${k}">Verkaufen +${fmtN(sellPrice(k) * (1 + c.n))}</button>`}</div></div>`; }).join("")}</div>`;
    return h;
  },
  album() {
    const fav = S.fav;
    let h = `<p class="hintp">Sammle alle 11 Spieler eines Teams. Belohnung: 15.000 Taler. Bei deinem Lieblingsteam zählen nur Sonder-Editionen (Glanz, Numbered, Auto, Patch, 1/1 …) – dafür gibt es 60.000. Gesammelt: <b>${albumCount()} / ${PLAYERS.length}</b> · NOVA: <b>${novaCount()}</b> Karten</p>`;
    const order = [fav].concat(TEAMS.map(t => t.k).filter(k => k !== fav));
    h += `<div class="albums">${order.map(t => { const T = TEAM[t], o = teamOwned(t), done = o >= 11, cl = S.ach["set_" + t];
      return `<button class="alb${t === fav ? " favalb" : ""}${done ? " done" : ""}" data-act="albteam" data-a="${t}" style="--c1:${T.c1};--c2:${T.c2}"><b>${T.k}</b><small>${esc(T.s)}</small><div class="meter sm"><i style="width:${o / 11 * 100}%"></i><span>${o}/11</span></div>${done && !cl ? '<em>Belohnung!</em>' : cl ? "✅" : ""}</button>`; }).join("")}</div>`;
    return h;
  },
  cal() {
    const dec = DEC();
    let h = `<h3>🎄 Adventskalender <small>${Object.keys(S.doors).length} / 24</small></h3>`;
    h += !dec ? `<p class="hintp">Ab dem 1. Dezember öffnet sich jeden Tag ein Türchen.</p>` : dec >= 25 ? `<p class="hintp">Frohe Weihnachten! Verpasste Türchen gehen noch bis 6. Januar.</p>` : `<p class="hintp">Heute ist der ${dec}. Dezember – verpasste Türchen kannst du nachholen. Drin: Packs, Taler, Minispiele, Weihnachts-Trikots, Schnee, Feuerwerk, KI-Spionage und mehr.</p>`;
    h += `<div class="doors">${DOOR_ORDER.map(n => { const D = DOORS[n], o = S.doors[n], can = doorOpenable(n), pend = S.doorGames[n] === 1;
      return `<button class="door${o ? " open" : can ? " ready" : ""}${n === 24 ? " big24" : ""}" data-act="door" data-a="${n}">${o ? `<span>${D.ico}</span><small>${esc(D.n)}</small>${pend ? "<em>Spielen!</em>" : ""}` : `<b>${n}</b>${can ? "" : "<i>🔒</i>"}`}</button>`; }).join("")}</div>`;
    return h;
  }
};
const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 3, 20, 12, 24, 8, 17, 5, 22, 14, 19];
const tip = t => `<div class="tip"><span>🧢</span><p>${t}</p></div>`;
function cmpBar(lbl, a, b) { const f = a / (a + b) * 100; return `<div class="cmp"><small>${a}</small><div><i style="width:${f}%"></i><span>${lbl}</span></div><small>${b}</small></div>`; }
function render(force) {
  if (!S.fav) return;
  const html = VIEWS[TAB]();
  if (force || html !== lastHTML) { const v = $("#view"), st = v.scrollTop; v.innerHTML = html; lastHTML = html; v.scrollTop = st; }
  $$(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === TAB));
  renderTop();
}

/* ---------- Modals & Toasts ---------- */
function modal(html, cls = "") {
  closeModal(true);
  const m = document.createElement("div"); m.id = "modal"; m.className = "modal " + cls;
  m.innerHTML = `<div class="mbox">${cls.includes("nox") ? "" : '<button class="mx" data-act="close">✕</button>'}${html}</div>`;
  document.body.appendChild(m); requestAnimationFrame(() => m.classList.add("on"));
  return m;
}
function closeModal(fast) { const m = $("#modal"); if (!m) return; if (m._end) m._end(); m.id = ""; if (fast) m.remove(); else { m.classList.remove("on"); setTimeout(() => m.remove(), 200); } }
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
function slotModal(sk) {
  const s = slotOf(sk), cur = S.lineup[sk];
  const ks = eligible(sk).sort((a, b) => cardOvr(b) - cardOvr(a));
  modal(`<h2>${s.n}</h2><p class="hintp">Aktuell: ${cur ? esc(PLAYERS[cpi(cur)].n) + " (" + cardOvr(cur) + ")" : "niemand"}</p>
    <div class="cgrid">${ks.map(k => `<button class="cpick${k === cur ? " cur" : ""}" data-act="setslot" data-a="${sk}" data-b="${k}">${cardHTML(k)}</button>`).join("") || "<p>Keine Karten für diese Position. Öffne Packs!</p>"}</div>`);
}
function albumModal(t) {
  const T = TEAM[t], ps = PLAYERS.map((p, i) => [p, i]).filter(([p]) => p.t === t);
  const done = teamOwned(t) >= 11, cl = S.ach["set_" + t];
  modal(`<h2>${badge(t)} ${esc(T.n)}</h2><p class="hintp">${T.div} · ${teamOwned(t)} / 11 gesammelt${t === S.fav ? " (nur Sonder-Editionen zählen)" : ""}</p>
    <div class="cgrid">${ps.map(([p, i]) => { if (!S.album[i]) return `<div class="card ghost"><div class="cface"><i>?</i></div><div class="cname">${p.sl}</div><div class="cteam">${stars(p.ti)}</div></div>`;
      const best = Object.keys(S.cards).filter(k => cpi(k) === i).sort((a, b) => cardOvr(b) - cardOvr(a))[0]; return best ? cardHTML(best, {cls:t === S.fav && !hasSpecial(i) ? "dim" : ""}) : ""; }).join("")}</div>
    ${done && !cl ? `<button class="big" data-act="claimteam" data-a="${t}">Belohnung abholen: ${t === S.fav ? "60.000" : "15.000"} Taler</button>` : ""}`);
}
function tableModal() {
  const conf = TEAM[S.fav].conf, divs = [...new Set(TEAMS.filter(t => t.conf === conf).map(t => t.div))], sd = seeds(conf);
  modal(`<h2>📊 Tabelle ${conf}</h2><p class="hintp">Die besten 7 (4 Divisionssieger + 3 Wildcards) erreichen die Playoffs.</p>
    ${divs.map(d => `<h4>${d}</h4><table class="tbl">${divStand(d).map(k => { const x = S.sea.rec[k], s = sd.indexOf(k) + 1; return `<tr class="${k === S.fav ? "me" : ""}"><td>${s ? "#" + s : ""}</td><td>${badge(k)} ${TEAM[k].s}${S.nova && S.nova.t === k ? " 🤖" : ""}</td><td>${recTxt(x)}</td><td>${x.pf}:${x.pa}</td></tr>`; }).join("")}</table>`).join("")}`);
}
function menuModal() {
  const st = S.st, cb = (k, ico, n) => S.cos[k] ? `<button data-act="cos" data-a="${k}">${ico} ${n}: ${S.cos[k] === 1 ? "an" : "aus"}</button>` : "";
  modal(`<h2>☰ Menü</h2><div class="menu">
    <button data-act="achm">🏅 Erfolge</button><button data-act="help">❓ So spielst du</button>
    <button data-act="snd">${S.snd ? "🔊 Ton an" : "🔇 Ton aus"}</button><button data-act="vib">${S.vib ? "📳 Vibration an" : "📴 Vibration aus"}</button>
    ${cb("jersey", "🎅", "Trikots")}${cb("snow", "❄️", "Schnee")}${cb("choreo", "📣", "Choreo")}${cb("fire", "🎆", "Feuerwerk")}
    <button data-act="export">💾 Spielstand sichern</button><button data-act="import">📥 Spielstand laden</button><button class="danger" data-act="reset">🗑️ Neu anfangen</button></div>
    <h4>📈 Statistik</h4><div class="stats"><p>Spiele<b>${st.games}</b></p><p>Bilanz<b>${st.wins}-${st.losses}${st.ties ? "-" + st.ties : ""}</b></p><p>Touchdowns<b>${st.tds}</b></p><p>Packs<b>${st.packs}</b></p><p>Super Bowls<b>${st.sb}</b></p><p>Album<b>${albumCount()} / ${PLAYERS.length}</b></p></div>`);
}
function achModal() {
  modal(`<h2>🏅 Erfolge</h2><div class="achs">${ACH.map(a => { const s = S.ach[a.k]; return `<div class="ach${s ? " ok" : ""}"><span>${s === 2 ? "🏅" : s ? "🎉" : "🔒"}</span><div><b>${a.n}</b><small>${a.d}</small></div>${s === 1 ? `<button class="buy" data-act="ach" data-a="${a.k}">+${fmtN(a.r)}</button>` : `<em>🪙 ${fmtN(a.r)}</em>`}</div>`; }).join("")}</div>`);
}
function helpModal() {
  modal(`<h2>❓ So spielst du</h2><div class="help">
    <p><b>🎁 Packs:</b> Alle ${FREE_PACK_H} Stunden gibt es ein Gratis-Pack (bis zu 2 gespeichert). Im Shop gibt es 12 Packs von 2.500 bis 1 Million Taler: Je teurer das Pack, desto höher das Rating. Ab 10.000, 50.000, 100.000 und 1 Million wird das Öffnen immer spektakulärer.</p><p><b>💰 Spielerwert:</b> Jeder Spieler hat einen Wert, der mit dem Rating steil steigt (Rating 85 ≈ 10.000, 96 ≈ 100.000, 102 ≈ 1 Million). Beim Öffnen werden nur Karten ab 10.000 einzeln gezeigt, ab 50.000 mit Walkout, ab 1 Million mit Countdown und Feuerwerk. Scout-Angebote kosten den doppelten Wert, beim Verkauf bekommst du 8 %.</p>
    <p><b>👥 Team:</b> 11 Positionen. Spieler deines Lieblingsteams bekommen +${CHEM} Team-Chemie. Doppelte Karten + Taler = höhere Stufe.</p>
    <p><b>🏈 Spiel:</b> Du sagst jeden Spielzug an. Jeder Zug schlägt bestimmte Abwehr-Formationen und verliert gegen andere. Die KI merkt sich, was du in welcher Lage spielst – wer berechenbar ist, wird durchschaut. Hat der Gegner den Ball, wählst du eine Abwehr für den ganzen Drive.</p>
    <p><b>🎯 Faustregeln:</b> Läufe schlagen Zonen-Deckung, Play-Action schlägt Lauf-Stopp, kurze Pässe schlagen den Blitz, tiefe Pässe schlagen Manndeckung.</p>
    <p><b>🤖 NOVA:</b> Eine KI-Rivalin aus deiner Division. Sie öffnet selbst Packs, wird mit der Zeit stärker und liest dich schneller.</p>
    <p><b>📅 Saison:</b> 14 Spiele, dann Playoffs der besten 7 deiner Conference bis zum Super Bowl. Danach startet eine neue, schwerere Saison.</p>
    <p><b>🎄 Kalender:</b> 24 Überraschungen: Packs, Taler, Minispiele, Trikots, Schnee, Feuerwerk und mehr.</p>
    <p class="hintp">Fan-Projekt ohne offizielle Logos. Spielerstärken, Editionen und NOVA sind erfunden.</p></div>`);
}

function packInfo(t) {
  const P = PACKS[t], st = pstat(t), g0 = P.cnt - P.g.length;
  const eds = Object.entries(P.ew), es = eds.reduce((a, [, w]) => a + w, 0);
  modal(`<div class="pinfoh">${pkArt(t)}<div><h2>${P.n}</h2><p class="hintp">${t === "team" ? `${P.cnt} Spieler der ${TEAM[S.fav].s}` : P.d}</p>${P.cost ? `<b class="price">🪙 ${fmtN(P.cost)}</b>` : "<b class='price'>Nur als Geschenk</b>"}</div></div>
    <div class="pstats"><p>Ø Rating<b>${Math.round(st.avg)}</b></p><p>Mindest-Rating<b>${P.lo}+</b></p><p>Bestes möglich<b>${st.top}</b></p>
      <p>Numbered oder besser<b>${pctTxt(st.pnum)}</b></p><p>Auto oder Patch<b>${pctTxt(st.paut)}</b></p><p>1/1 je Pack<b>${pctTxt(st.pic)}</b></p></div>
    <h4>Chance auf eine Karte im Wert von …</h4><div class="vtrow">${[1, 2, 3, 4].map(i => `<span class="v${i}">${["", "10.000+", "50.000+", "100.000+", "1 Million+"][i]}<b>${pctTxt(st.vt[i])}</b></span>`).join("")}</div>
    <h4>Inhalt</h4><ul class="plist">${Array.from({length:P.cnt}, (_, i) => `<li>Karte ${i + 1}: ${i >= g0 ? `<b>garantiert ${P.g[i - g0]}+</b>` : `${P.lo}+`}${P.ge && i >= P.cnt - P.ge.length ? ` · <b class="ed-${P.ge[i - P.cnt + P.ge.length]}">mindestens ${ED[P.ge[i - P.cnt + P.ge.length]].n}</b>` : ""}</li>`).join("")}</ul>
    <h4>Editionen je Karte</h4><div class="edrow">${eds.map(([e, w]) => `<span class="ed-${e}">${ED[e].n} <b>${(Math.round(w / es * 1000) / 10).toLocaleString("de-DE")} %</b></span>`).join("")}</div>
    <p class="hintp">Je höher das Rating, desto seltener. Basis-Karten sind schwach, die Stars kommen als Numbered (/99), Auto (/49), Patch (/25), Auto-Patch (/10) und als Einzelstück 1/1. Werte aus simulierten Packs.</p>
    ${P.cost ? `<button class="big" data-act="buy" data-a="${t}"${S.taler < P.cost ? " disabled" : ""}>${S.taler < P.cost ? `Noch ${fmtN(P.cost - S.taler)} Taler sparen` : `Kaufen und öffnen · 🪙 ${fmtN(P.cost)}`}</button>` : ""}`);
}
function buyAsk(t) {
  const P = PACKS[t];
  if (S.taler < P.cost) { packInfo(t); return; }
  if (P.cost < 50000) { ACT.buyok(t); return; }
  modal(`<div class="pinfoh">${pkArt(t)}<div><h2>${P.n} kaufen?</h2><p>Für <b>🪙 ${fmtN(P.cost)}</b> Taler. Danach hast du noch ${fmtN(S.taler - P.cost)}.</p></div></div>
    <button class="big" data-act="buyok" data-a="${t}">Ja, kaufen und öffnen</button><button class="ghost" data-act="close">Lieber sparen</button>`);
}

/* ---------- Pack öffnen ---------- */
const packTier = t => PACKS[t].cost ? vtier(PACKS[t].cost) : 1;
const TIER_TXT = ["", "💰 Über 10.000 wert!", "💎 Über 50.000 wert!", "👑 Über 100.000 wert!", "🐉 MILLIONEN-KARTE!"];
function countUp(el, v, ms) {
  if (!el) return; const t0 = performance.now();
  const f = t => { const x = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - x, 3); el.textContent = fmtN(v * e); if (x < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function shake(el, cls = "shake") { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function packOpen(type) {
  const res = openPack(type);
  if (!res) { toast("Kein Pack vorhanden."); return; }
  const P = PACKS[type], pt = packTier(type);
  const c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  // Nur teure Karten (ab 10.000) werden einzeln aufgedeckt, die günstigsten zuerst, die teuerste zuletzt
  const rich = res.filter(c => cardWorth(c.k) >= VT[0]).sort((a, b) => cardWorth(a.k) - cardWorth(b.k));
  const cheap = res.filter(c => cardWorth(c.k) < VT[0]);
  const show = rich.length ? rich : [res.slice().sort((a, b) => cardWorth(b.k) - cardWorth(a.k))[0]];
  let idx = -1, opened = false, ready = false, sx = null, walking = 0, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const m = modal(`<div class="popen pt${pt}"><div class="pstage"><div class="prays"></div><div class="pk3d t${pt}" style="--c1:${c1};--c2:${c2}"><div class="ptear"></div><span>${P.ico}</span><b>${P.n}</b>${pt ? `<em>${VT_NAME[pt]}</em>` : ""}<small>👆 Wischen oder tippen</small></div></div>
    <div class="pcount"></div><div class="pstack"></div><div class="pinfo"></div><div class="pdone" style="display:none"></div></div>`, `packm nox pm${pt}`);
  m._end = stop;
  const pk = $(".pk3d", m), stack = $(".pstack", m), info = $(".pinfo", m), box = $(".mbox", m);
  const reveal = () => {
    stop(); walking = 0;
    const c = show[idx], ed = ced(c.k), v = cardWorth(c.k), ct = vtier(v);
    stack.innerHTML = `<div class="pcard e-${ed} ct${ct}">${ct >= 3 ? '<div class="crays"></div>' : ""}${cardHTML(c.k, {cls:"cbig", isNew:!c.dup, dup:c.dup})}<div class="pval v${ct}">🪙 <span class="pv">0</span></div>${ct ? `<div class="pban b${ct}">${TIER_TXT[ct]}</div>` : ""}</div>`;
    countUp($(".pval .pv", stack), v, 600 + ct * 350);
    info.innerHTML = `<p>${rich.length ? `Teure Karte ${idx + 1} von ${rich.length}` : "Keine Karte über 10.000 – das ist dein bester Zug"} · ${c.dup ? "doppelt, zählt fürs Aufwerten" : "neu!"}</p><small>${idx + 1 < show.length ? "Tippen für die nächste" : "Tippen für die Übersicht"}${cheap.length && rich.length ? ` · ${cheap.length} günstige Spieler in der Übersicht` : ""}</small>`;
    if (ct >= 4) { snd("icon"); later(() => snd("win"), 500); vib([60, 40, 60, 40, 200, 60, 300]); shake(box, "shake2"); fireworks(); confetti(120); later(() => confetti(80), 900); }
    else if (ct === 3) { snd("icon"); vib([40, 60, 40, 60, 120]); shake(box); confetti(70); }
    else if (ct === 2) { snd("rare"); vib([30, 40, 80]); confetti(30); }
    else if (ct === 1) { snd("rare"); vib([20, 30, 40]); }
    else snd("flip");
  };
  // Walkout ab 50.000: erst Position, dann Team, dann die Karte. Ab 1 Million mit Countdown.
  const next = () => {
    if (walking) { reveal(); return; }
    idx++;
    if (idx >= show.length) return summary();
    const c = show[idx], p = PLAYERS[cpi(c.k)], T = TEAM[p.t], ct = vtier(cardWorth(c.k));
    if (ct < 2) { reveal(); return; }
    walking = 1;
    stack.innerHTML = `<div class="walk w${ct}" style="--c1:${T.c1};--c2:${T.c2}"><div class="rays"></div>${ct >= 4 ? '<div class="wcd">3</div>' : ""}<div class="wst">${"⭐".repeat(ct - 1)}</div><div class="wpos">${p.sl}</div><div class="wteam"></div><small>Tippen zum Aufdecken</small></div>`;
    info.innerHTML = `<p>${ct >= 4 ? "🐉 Halt dich fest …" : ct === 3 ? "👑 Da kommt etwas ganz Großes …" : "💎 Walkout!"}</p>`;
    snd("whistle"); vib([30, 80, 30]);
    const d0 = ct >= 4 ? 1800 : 0, step = ct >= 3 ? 1100 : 900;
    if (ct >= 4) { const cd = $(".wcd", stack); [2, 1].forEach((n, i) => later(() => { if (cd) { cd.textContent = n; shake(cd, "pop2"); } tone(440 + i * 220, .25, "square", .05); }, 600 * (i + 1))); later(() => { if (cd) cd.remove(); }, 1800); tone(440, .25, "square", .05); }
    later(() => { const w = $(".wpos", stack); if (w) w.classList.add("on"); snd("kick"); }, d0 + 100);
    later(() => { const w = $(".wteam", stack); if (w) { w.innerHTML = badge(p.t, "big") + `<b>${T.s}</b>`; snd("kick"); if (ct >= 3) shake(box); } }, d0 + step);
    later(() => reveal(), d0 + step * 2 + (ct >= 3 ? 400 : 0));
  };
  const tearIt = () => {
    pk.classList.remove("jolt"); pk.classList.add("torn"); snd("flip"); vib(25);
    if (pt >= 1) { const f = document.createElement("div"); f.className = "flash f" + pt; m.appendChild(f); setTimeout(() => f.remove(), 900); }
    if (pt >= 3) confetti(pt >= 4 ? 140 : 60);
    if (pt >= 4) { fireworks(); shake(box, "shake2"); snd("win"); }
    setTimeout(() => { const st = $(".pstage", m); if (!st) return; st.style.display = "none"; ready = true; next(); }, 600);
  };
  // Je teurer das Pack, desto länger die Spannung vor dem Aufreißen
  const doOpen = () => {
    if (opened) return; opened = true;
    if (pt <= 1) { tearIt(); return; }
    pk.classList.add("charge", "c" + pt); $(".pstage", m).classList.add("go");
    const n = pt >= 4 ? 3 : pt === 3 ? 3 : 2, gap = pt >= 4 ? 650 : 450;
    const pc = $(".pcount", m);
    for (let i = 0; i < n; i++) later(() => { shake(pk, "jolt"); tone(300 + i * 180, .18, "square", .05); vib(20 + i * 20); if (pt >= 4 && pc) { pc.textContent = n - i; shake(pc, "pop2"); } }, i * gap);
    later(() => { if (pc) pc.textContent = ""; tearIt(); }, n * gap + 150);
  };
  pk.addEventListener("pointerdown", e => { sx = e.clientX; });
  pk.addEventListener("pointermove", e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) doOpen(); });
  pk.addEventListener("click", doOpen);
  stack.addEventListener("click", () => { if (ready) next(); });
  const summary = () => {
    stop(); stack.innerHTML = ""; info.innerHTML = "";
    const before = teamOvr(myUnits()), keep = Object.assign({}, S.lineup);
    bestLineup(); const after = teamOvr(myUnits()); S.lineup = keep;
    const tv = res.reduce((a, c) => a + cardWorth(c.k), 0), cv = cheap.reduce((a, c) => a + cardWorth(c.k), 0);
    const d = $(".pdone", m); d.style.display = "";
    d.innerHTML = `<h3>${P.ico} ${P.n}</h3><p class="center hintp">Gesamtwert <b class="tvv v${vtier(tv)}">🪙 ${fmtN(tv)}</b></p>
      ${rich.length ? `<h4>💰 Teure Karten (${rich.length})</h4><div class="cgrid">${rich.slice().reverse().map(c => cardHTML(c.k, {isNew:!c.dup, dup:c.dup})).join("")}</div>` : ""}
      ${cheap.length ? `<details class="cheap"><summary>${cheap.length} günstige Spieler · zusammen 🪙 ${fmtN(cv)}</summary><div class="cgrid">${cheap.map(c => cardHTML(c.k, {isNew:!c.dup, dup:c.dup})).join("")}</div></details>` : ""}
      ${after > before ? `<button class="big" data-act="bestafter">⚡ Aufstellung verbessern (${before} → ${after})</button>` : ""}
      <div class="row2">${packAvail(type) ? `<button class="buy" data-act="open" data-a="${type}">Noch eins (${packAvail(type)})</button>` : ""}<button data-act="close">Fertig</button></div>`;
  };
}

/* ---------- Spiel ---------- */
let anim = false;
function gameOpen(simOnly) {
  const opp = nextOpp(); if (!opp) return;
  gameStart(opp);
  if (simOnly) { G.auto = true; autoPlay(); gameOver(); return; }
  gameUI(false);
}
function fieldHTML() {
  return `<div class="gfield"><div class="ez l" style="--c1:${TEAM[S.fav].c1}"><span>${TEAM[S.fav].s}</span></div><div class="yards">${Array.from({length:9}, (_, i) => `<i style="left:${5 + (i + 1) * 9}%"><b>${[10, 20, 30, 40, 50, 40, 30, 20, 10][i]}</b></i>`).join("")}</div>
      <div class="ez r" style="--c1:${TEAM[G.opp].c1}"><span>${TEAM[G.opp].s}</span></div><div class="los"></div><div class="fdl"></div><div class="ball">🏈</div><div class="crowd"></div><div class="gflake"></div><div class="pop"></div></div>`;
}
function gameUI(resume) {
  const g = document.createElement("div"); g.id = "game"; g.className = "game" + (S.cos.snow === 1 ? " snow" : "") + (S.cos.jersey === 1 ? " jersey" : "");
  g.innerHTML = `<div class="sb"><div class="sbt">${badge(S.fav)}<b id="s0">0</b></div><div class="sbm"><b id="gq">Q1</b><small id="gposs"></small></div><div class="sbt r"><b id="s1">0</b>${badge(G.opp)}</div><button class="gx" data-act="gquit">✕</button></div>
    ${fieldHTML()}
    <div class="gsit"><b id="gdown"></b><span id="gread"></span></div>
    <div class="gfeed" id="gfeed"></div><div class="gctl" id="gctl"></div>`;
  document.body.appendChild(g);
  if (resume) { feed("🎮 Du übernimmst! Jetzt sagst du die Spielzüge an.", "tip"); gUpdate(); return; }
  feed(`Anpfiff! ${G.first === "me" ? TEAM[S.fav].s : TEAM[G.opp].s} beginnt.`, "sys");
  if (S.nova && S.nova.t === G.opp) feed("🤖 NOVA coacht den Gegner – sie liest dich schneller!", "sys");
  if (S.tut <= 3) { S.tut = 3; feed("🧢 Tipp: Wähle unten einen Spielzug. Wechsle ab – die KI merkt sich Muster!", "tip"); }
  snd("whistle");
  gUpdate();
}
function feed(t, cls = "") { const f = $("#gfeed"); if (!f) return; const p = document.createElement("p"); p.className = cls; p.textContent = t; f.prepend(p); while (f.children.length > 4) f.lastChild.remove(); }
function ballX(side, ball) { return 5 + (side === "me" ? ball : 100 - ball) * .9; }
function gUpdate() {
  if (!G || !$("#game")) return;
  $("#s0").textContent = G.sc[0]; $("#s1").textContent = G.sc[1]; $("#gq").textContent = quarterTxt();
  $("#gposs").textContent = G.poss === "me" ? "🏈 Dein Ball" : "🛡️ Gegner am Ball";
  const x = ballX(G.poss, G.ball);
  $(".ball").style.left = x + "%"; $(".los").style.left = x + "%";
  $(".fdl").style.left = ballX(G.poss, Math.min(100, G.ball + G.togo)) + "%";
  $(".fdl").style.display = G.need === "call" || G.need === "fourth" ? "" : "none";
  $("#gdown").textContent = G.poss === "me" ? `${G.down}. Versuch · ${G.ball + G.togo >= 100 ? "bis zur Endzone" : G.togo + " Yards"} · ${ydLine(G.ball)}` : "";
  const ctl = $("#gctl");
  if (G.need === "call") {
    const rd = readability(bucket(G.down, G.togo));
    $("#gread").innerHTML = `KI liest dich <i class="rdm"><i style="width:${Math.round(rd * 100)}%;background:${rd > .6 ? "#ff4d5e" : rd > .3 ? "#ffb81c" : "#3fd47a"}"></i></i>`;
    ctl.innerHTML = `<div class="plays">${PLAYS.map((p, i) => `<button class="play" data-act="call" data-a="${i}"><span>${p.ico}</span><b>${p.n}</b><small>${p.d}</small></button>`).join("")}</div><button class="auto" data-act="gauto">⏩ Rest automatisch spielen</button>`;
  } else if (G.need === "fourth") {
    const d = fgDist();
    ctl.innerHTML = `<p class="q4">4. Versuch – was tun?</p><div class="plays three"><button class="play" data-act="g4" data-a="go"><span>💪</span><b>Ausspielen</b><small>${G.togo} Yards nötig</small></button>
      <button class="play" data-act="g4" data-a="fg"${d > 62 ? " disabled" : ""}><span>🥅</span><b>Field Goal</b><small>${d} Yards</small></button><button class="play" data-act="g4" data-a="punt"><span>🦶</span><b>Punt</b><small>Ball weit weg</small></button></div>`;
  } else if (G.need === "def") {
    $("#gread").innerHTML = "";
    const sum = S.ai.d.reduce((a, x) => a + x, 0), top = S.ai.d.indexOf(Math.max(...S.ai.d));
    ctl.innerHTML = `<p class="q4">Gegner am Ball – wähle deine Abwehr für diesen Drive</p>${sum > 4 && S.ai.d[top] / sum > .45 ? `<p class="warn">⚠️ Die KI weiß: Du spielst oft ${DEFS[top].n}.</p>` : ""}<div class="plays four">${DEFS.map((d, i) => `<button class="play" data-act="gdef" data-a="${i}"><span>${d.ico}</span><b>${d.n}</b><small>${d.d}</small></button>`).join("")}</div>`;
  } else ctl.innerHTML = "";
}
function popTxt(t, cls) { const p = $(".pop"); if (!p) return; p.className = "pop on " + (cls || ""); p.textContent = t; clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove("on"), 1100); }
function moveBall(side, to, ms = 650) { const b = $(".ball"); if (!b) return; b.style.transition = `left ${ms}ms cubic-bezier(.3,.7,.4,1)`; b.style.left = ballX(side, clamp(to, 0, 100)) + "%"; b.classList.add("fly"); setTimeout(() => b.classList.remove("fly"), ms); }
function evFeedback(ev) {
  const r = ev.r;
  if (ev.end === "td") {
    popTxt("TOUCHDOWN!", ev.side === "me" ? "good big" : "bad");
    if (ev.side === "me") { snd("td"); vib([40, 50, 80]); if (S.cos.choreo === 1) { $(".crowd").classList.add("wave"); setTimeout(() => $(".crowd") && $(".crowd").classList.remove("wave"), 2000); } confetti(40); } else snd("bad");
    return;
  }
  if (!r) { if (ev.end === "fg") popTxt("Field Goal", "bad"); if (ev.end === "miss") popTxt("Daneben!", "good"); return; }
  if (r.kind === "int" || r.kind === "fum") { popTxt(r.kind === "int" ? "INTERCEPTION!" : "FUMBLE!", ev.side === "me" ? "bad" : "good big"); snd(ev.side === "me" ? "bad" : "td"); vib(60); return; }
  if (r.kind === "sack") { popTxt("SACK!", ev.side === "me" ? "bad" : "good"); snd(ev.side === "me" ? "bad" : "kick"); return; }
  if (r.kind === "inc") { popTxt("Unvollständig", ""); return; }
  popTxt((r.yd >= 0 ? "+" : "") + r.yd + " Yds", r.big ? (ev.side === "me" ? "good big" : "bad") : "");
  if (ev.first && ev.side === "me") snd("tap");
}
function afterDrive() {
  setTimeout(() => {
    if (!G || !$("#game")) return;
    nextDrive();
    if (G.over) { gameOver(); return; }
    feed(G.poss === "me" ? `— ${TEAM[S.fav].s} am Ball (${ydLine(G.ball)}) —` : `— ${TEAM[G.opp].s} am Ball —`, "sys");
    anim = false; gUpdate();
  }, 900);
}
const GA = {
  call(i) {
    if (anim || !G || G.need !== "call") return;
    anim = true; snd("tap");
    const ev = myCall(+i), r = ev.r, d = DEFS[r.d], adv = MATRIX[r.o][r.d];
    feed(`${PLAYS[r.o].ico} ${PLAYS[r.o].n} gegen ${d.ico} ${d.n}${adv <= -.5 ? " – die KI hat's geahnt!" : adv >= .5 ? " – perfekt gelesen!" : ""}`, adv <= -.5 ? "bad" : adv >= .5 ? "good" : "");
    moveBall("me", ev.to);
    setTimeout(() => {
      feed(ev.txt, ev.end === "td" ? "good" : ev.end ? "bad" : "");
      evFeedback(ev);
      $("#s0").textContent = G.sc[0]; $("#s1").textContent = G.sc[1];
      if (ev.end) { afterDrive(); return; }
      anim = false; gUpdate();
    }, 700);
  },
  g4(c) {
    if (anim || !G) return;
    const r = fourth(c); if (!r) return;
    feed(r.txt, "sys");
    if (c === "fg") {
      anim = true;
      fgKick(fgDist(), G.me.K, ok => { const k = kickResult(ok); feed(k.txt, ok ? "good" : "bad"); popTxt(ok ? "GUT!" : "Daneben", ok ? "good big" : "bad"); if (ok) { snd("td"); vib(40); } else snd("bad"); $("#s0").textContent = G.sc[0]; afterDrive(); });
      return;
    }
    if (c === "punt") { anim = true; snd("kick"); moveBall("me", Math.min(100, G.ball + 40)); afterDrive(); return; }
    gUpdate();
  },
  gdef(i) {
    if (anim || !G || G.need !== "def") return;
    anim = true; snd("tap");
    feed(`Deine Abwehr: ${DEFS[i].ico} ${DEFS[i].n}`, "sys");
    const evs = aiDrive(+i);
    let k = 0;
    const step = () => {
      if (!G || !$("#game")) return;
      if (k >= evs.length) { afterDrive(); return; }
      const ev = evs[k++], pl = ev.play != null ? `${PLAYS[ev.play].ico} ` : "";
      moveBall("ai", ev.to != null ? ev.to : G.ball, 450);
      const good = ev.r && ["int", "fum", "sack"].includes(ev.r.kind) || ["punt", "miss", "downs"].includes(ev.end);
      feed(pl + ev.txt, ev.end === "td" || ev.end === "fg" ? "bad" : good ? "good" : "");
      evFeedback(ev);
      $("#s0").textContent = G.sc[0]; $("#s1").textContent = G.sc[1];
      setTimeout(step, ev.end ? 900 : 600);
    };
    step();
  },
  gauto() { if (anim || !G) return; G.auto = true; autoPlay(); gameOver(); },
  gquit() { modal(`<h2>Spiel abbrechen?</h2><p>Das Spiel wird automatisch zu Ende simuliert (weniger Taler).</p><button class="big" data-act="gauto2">Simulieren und beenden</button>`); }
};
function gameOver() {
  const g = $("#game"), win = G.sc[0] > G.sc[1], tie = G.sc[0] === G.sc[1];
  if (win) { snd("win"); if (S.cos.fire === 1) fireworks(); else confetti(70); } else snd("bad");
  const rep = tendencyReport(), po = S.sea.po;
  const html = `<div class="gover ${win ? "w" : tie ? "t" : "l"}"><h2>${win ? "SIEG!" : tie ? "Unentschieden" : "Niederlage"}</h2>
    <div class="fsc">${badge(S.fav, "big")}<b>${G.sc[0]} : ${G.sc[1]}</b>${badge(G.opp, "big")}</div>
    ${G.mvp && G.mvp.y > 0 ? `<p>⭐ Spieler des Spiels: <b>${esc(G.mvp.n)}</b> (${G.mvp.y} Yards)</p>` : ""}
    <p>🪙 +${fmtN(G.tal)} Taler${G.auto ? " (simuliert)" : ""}</p>
    ${po && po.champ ? "<p class='big2'>🏆 SUPER-BOWL-SIEGER! 🏆</p>" : ""}
    ${rep.plays.length ? `<div class="box ai"><b>🧠 Das weiß die KI über dich:</b><ul>${rep.plays.slice(0, 3).map(p => `<li>${esc(p.txt)}</li>`).join("")}</ul></div>` : ""}
    <button class="big" data-act="gclose">Weiter</button></div>`;
  save();
  if (g) { $("#gctl").innerHTML = ""; const o = document.createElement("div"); o.className = "goverw"; o.innerHTML = html; g.appendChild(o); }
  else modal(html, "nox");
}
function fireworks() {
  const l = document.createElement("div"); l.className = "fw";
  for (let i = 0; i < 8; i++) { const b = document.createElement("i"); b.style.left = rnd(10, 90) + "%"; b.style.top = rnd(10, 50) + "%"; b.style.animationDelay = i * .25 + "s"; b.style.setProperty("--c", pick(["#e31837", "#ffb81c", "#fff", "#4da3ff"])); l.appendChild(b); }
  document.body.appendChild(l); setTimeout(() => l.remove(), 3800);
}

/* ---------- Liga-TV: Simulationsmodus zum Nebenbei-Laufenlassen ---------- */
const TV = {on:false, paused:false, q:[], t:0, phase:"", wake:null, cd:0, cdT:0};
const TV_SPEEDS = [[1, "1×"], [2, "2×"], [4, "4×"], [8, "8×"]];
async function tvWake(on) {
  try { if (on && "wakeLock" in navigator && !TV.wake) { TV.wake = await navigator.wakeLock.request("screen"); TV.wake.addEventListener("release", () => { TV.wake = null; }); } if (!on && TV.wake) { TV.wake.release(); TV.wake = null; } } catch (e) { TV.wake = null; }
}
function tvOpen() {
  if ($("#simtv")) return;
  TV.on = true; TV.paused = false; TV.q = [];
  const el = document.createElement("div"); el.id = "simtv"; el.className = "game tv" + (S.cos.snow === 1 ? " snow" : "");
  document.body.appendChild(el);
  tvWake(true);
  tvNextGame();
}
function tvClose() {
  TV.on = false; clearTimeout(TV.t); clearInterval(TV.cdT); tvWake(false);
  const el = $("#simtv"); if (el) el.remove();
  if (G && !G.over && G.tv) { tvAuto(S.tv.style); toast(`📺 Spiel zu Ende simuliert: ${G.sc[0]}:${G.sc[1]}`); }
  if (G && G.over) G = null;
  save(); render(true);
}
function tvShell() {
  const sea = S.sea, po = sea.po;
  $("#simtv").innerHTML = `<div class="tvtop"><span class="live">● LIVE</span><b>📺 LIGA-TV</b><small>${po ? "🏆 " + ROUNDS[po.round] : `Saison ${sea.n} · Woche ${sea.wk + 1}/${sea.sched.length}`}</small><button class="gx" data-act="tvclose">✕</button></div>
    <div class="sb"><div class="sbt">${badge(S.fav)}<b id="s0">0</b></div><div class="sbm"><b id="gq">Q1</b><small id="gposs"></small></div><div class="sbt r"><b id="s1">0</b>${badge(G.opp)}</div></div>
    ${fieldHTML()}
    <div class="wp"><b id="wp0"></b><div><i id="wpb"></i></div><b id="wp1"></b></div>
    <div class="tvstats" id="tvstats"></div>
    <div class="gfeed" id="gfeed"></div>
    <div class="ticker"><div class="tk" id="tvtk"></div></div>
    <div class="tvctl" id="tvctl"></div>
    <div class="tvint" id="tvint" style="display:none"></div>`;
  tvTickerBuild(); tvCtl(); tvUpdate();
}
function tvCtl() {
  const c = $("#tvctl"); if (!c) return;
  const canTake = G && !G.over && ["call", "def", "fourth"].includes(G.need) && !TV.q.length;
  c.innerHTML = `<div class="tvrow"><button class="tvb${TV.paused ? " on" : ""}" data-act="tvpause">${TV.paused ? "▶" : "❚❚"}</button>
      ${TV_SPEEDS.map(([v, n]) => `<button class="tvb${S.tv.speed === v ? " on" : ""}" data-act="tvspeed" data-a="${v}">${n}</button>`).join("")}
      <button class="tvb" data-act="tvskip">⚡ Sofort</button></div>
    <div class="tvrow">${Object.entries(STYLES).map(([k, x]) => `<button class="tvb st${S.tv.style === k ? " on" : ""}" data-act="tvstyle" data-a="${k}">${x.ico} ${x.n}</button>`).join("")}</div>
    <div class="tvrow"><button class="tvb${S.tv.auto ? " on" : ""}" data-act="tvopt" data-a="auto">🔁 Auto</button><button class="tvb${S.tv.autoPk ? " on" : ""}" data-act="tvopt" data-a="autoPk">🎁 Packs</button><button class="tvb${S.tv.autoSea ? " on" : ""}" data-act="tvopt" data-a="autoSea">📅 Saisons</button>
      <button class="tvb take" data-act="tvtake"${canTake ? "" : " disabled"}>🎮 Selbst</button></div>
    <p class="tvhelp">🔁 nächstes Spiel startet allein · 🎁 Gratis-Packs öffnen · 📅 neue Saison starten · 🎮 selbst weiterspielen</p>`;
}
function tvTickerBuild() {
  const tk = $("#tvtk"); if (!tk) return;
  const wg = weekGames(), po = S.sea.po;
  let items;
  if (wg.length) items = wg.map((x, i) => `<span class="tki" id="tk${i}">${badge(x.a)}<b class="ta">0</b>:<b class="tb2">0</b>${badge(x.b)}</span>`);
  else if (po && po.matches) items = po.matches.filter(m => !m.includes(S.fav)).map(([a, b]) => `<span class="tki">${badge(a)} vs ${badge(b)}</span>`);
  else items = [];
  const st = divStand(TEAM[S.fav].div).map((k, i) => `<span class="tki tst">${i + 1}. ${TEAM[k].s} ${recTxt(S.sea.rec[k])}</span>`);
  const all = items.concat(['<span class="tki lbl">📊 ' + TEAM[S.fav].div + '</span>'], st);
  tk.innerHTML = all.join("") + all.join("");   // doppelt für endloses Laufband
  tk.style.animationDuration = Math.max(20, all.length * 3.2) + "s";
}
function tvTickerUpdate() {
  const wg = weekGames(); if (!wg.length || !G) return;
  const f = G.over ? 1 : Math.min(.99, G.dr / G.maxDr);
  wg.forEach((x, i) => {
    const a = liveScore(x.sa, x.ta, f), b = liveScore(x.sb, x.tb, f);
    $$(`#tvtk .tki:nth-child(${i + 1}), #tvtk .tki:nth-child(${i + 1 + $("#tvtk").children.length / 2})`).forEach(el => {
      const ea = $(".ta", el), eb = $(".tb2", el); if (!ea) return;
      if (+ea.textContent !== a || +eb.textContent !== b) { ea.textContent = a; eb.textContent = b; el.classList.remove("hot"); void el.offsetWidth; el.classList.add("hot"); }
      el.classList.toggle("fin", f >= 1);
    });
  });
}
function tvUpdate() {
  if (!G || !$("#simtv")) return;
  $("#s0").textContent = G.sc[0]; $("#s1").textContent = G.sc[1]; $("#gq").textContent = G.over ? "ENDE" : quarterTxt();
  $("#gposs").textContent = G.over ? "Abpfiff" : G.poss === "me" ? `🏈 ${TEAM[S.fav].s}` : `🏈 ${TEAM[G.opp].s}`;
  const x = ballX(G.poss, G.ball); $(".los").style.left = x + "%";
  const fd = $(".fdl"); fd.style.left = ballX(G.poss, Math.min(100, G.ball + G.togo)) + "%"; fd.style.display = G.over ? "none" : "";
  const p = winProb(); $("#wpb").style.width = p * 100 + "%"; $("#wp0").textContent = Math.round(p * 100) + " %"; $("#wp1").textContent = Math.round((1 - p) * 100) + " %";
  const mv = Object.entries(G.yds).sort((a, b) => b[1] - a[1])[0];
  $("#tvstats").innerHTML = `<span>📏 Yards <b>${G.myYds}</b>:<b>${G.aiYds}</b></span><span>🏈 TDs <b>${G.tds}</b></span><span>🔁 Spielzüge <b>${G.plays}</b></span>${mv ? `<span>⭐ ${esc(mv[0])} <b>${mv[1]}</b></span>` : ""}`;
  tvTickerUpdate();
}
function tvNextGame() {
  if (!TV.on) return;
  if (!nextOpp()) {
    if (S.tv.autoSea && S.sea.done) { newSeason(); toast(`📅 Saison ${S.sea.n} beginnt!`); }
    else { tvSeasonEnd(); return; }
  }
  gameStart(nextOpp()); G.tv = true; TV.q = []; TV.phase = "play";
  tvShell();
  feed(`Anpfiff! ${TEAM[S.fav].n} gegen ${TEAM[G.opp].n}. ${G.first === "me" ? TEAM[S.fav].s : TEAM[G.opp].s} beginnt.`, "sys");
  if (S.nova && S.nova.t === G.opp) feed("🤖 NOVA coacht den Gegner!", "sys");
  snd("whistle");
  TV.t = setTimeout(tvTick, 900);
}
const tvDelay = ms => ms / (S.tv.speed || 1);
function tvTick() {
  clearTimeout(TV.t);
  if (!TV.on || !$("#simtv")) return;
  if (TV.paused) { TV.t = setTimeout(tvTick, 300); return; }
  if (!TV.q.length) {
    if (G.over) { tvGameOver(); return; }
    TV.q = simStep(S.tv.style);
  }
  const ev = TV.q.shift();
  let wait = 950;
  if (ev) wait = tvShow(ev);
  tvUpdate(); tvCtl();
  TV.t = setTimeout(tvTick, tvDelay(wait));
}
function tvShow(ev) {
  if (ev.drive) {
    if (G.over) return 300;
    const b = $(".ball"); if (b) { b.style.transition = "none"; b.style.left = ballX(G.poss, G.ball) + "%"; }
    feed(G.poss === "me" ? `— ${TEAM[S.fav].s} am Ball (${ydLine(G.ball)}) —` : `— ${TEAM[G.opp].s} am Ball —`, "sys");
    return 800;
  }
  if (ev.sys) { feed(ev.txt, "sys"); return 500; }
  const side = ev.side === "ai" ? "ai" : "me";
  if (ev.to != null) moveBall(side, ev.to, tvDelay(600));
  let txt = ev.txt, cls = "";
  if (ev.play != null && ev.r) txt = `${PLAYS[ev.play].ico} ${txt}`;
  const mine = side === "me";
  if (ev.end === "td") cls = mine ? "good" : "bad";
  else if (ev.kick) cls = ev.ok ? "good" : "bad";
  else if (ev.r && ["int", "fum"].includes(ev.r.kind)) cls = mine ? "bad" : "good";
  else if (ev.r && ev.r.big) cls = mine ? "good" : "bad";
  feed(txt, cls);
  if (ev.kick) { popTxt(ev.ok ? "FIELD GOAL!" : "Daneben", ev.ok ? "good big" : "bad"); snd(ev.ok ? "coin" : "bad"); return 1300; }
  evFeedback(ev);
  if (ev.end === "td") { if (mine) { tvBanner("TOUCHDOWN " + TEAM[S.fav].s.toUpperCase() + "!", "good"); vib([40, 50, 80]); } return 1900; }
  if (ev.r && ev.r.big) return 1400;
  return ev.end ? 1300 : 950;
}
function tvBanner(t, cls) {
  const f = $("#simtv .gfield"); if (!f) return;
  const b = document.createElement("div"); b.className = "tvban " + cls; b.textContent = t; f.appendChild(b); setTimeout(() => b.remove(), 1800);
}
function tvGameOver() {
  const win = G.sc[0] > G.sc[1], tie = G.sc[0] === G.sc[1];
  tvUpdate();
  if (win) { snd("win"); confetti(50); } else snd("bad");
  let got = [];
  if (S.tv.autoPk) got = tvAutoPacks();
  const best = got.slice().sort((a, b) => cardWorth(b.k) - cardWorth(a.k))[0];
  const r = S.sea.rec[S.fav], po = S.sea.po, dv = divStand(TEAM[S.fav].div);
  const nextO = nextOpp();
  const it = $("#tvint");
  it.style.display = "";
  it.innerHTML = `<div class="gover ${win ? "w" : tie ? "t" : "l"}"><small class="tvwk">${G.po ? "🏆 " + ROUNDS[G.po.round] : `Woche ${S.sea.wk} von ${S.sea.sched.length}`}</small><h2>${win ? "SIEG!" : tie ? "Unentschieden" : "Niederlage"}</h2>
    <div class="fsc">${badge(S.fav, "big")}<b>${G.sc[0]} : ${G.sc[1]}</b>${badge(G.opp, "big")}</div>
    ${G.mvp && G.mvp.y > 0 ? `<p>⭐ ${esc(G.mvp.n)} (${G.mvp.y} Yards)</p>` : ""}<p>🪙 +${fmtN(G.tal)} Taler · Bilanz ${recTxt(r)}</p>
    ${got.length ? `<p class="tvpk">🎁 ${got.packs} Gratis-Pack${got.packs > 1 ? "s" : ""} geöffnet${best ? ` · bester Zug: <b>${esc(PLAYERS[cpi(best.k)].n)}</b> (🪙 ${fmtK(cardWorth(best.k))})` : ""}</p>` : ""}
    <table class="tbl mini">${dv.map((k, i) => `<tr class="${k === S.fav ? "me" : ""}"><td>${i + 1}</td><td>${badge(k)} ${TEAM[k].s}</td><td>${recTxt(S.sea.rec[k])}</td></tr>`).join("")}</table>
    ${po && po.champ ? "<p class='big2'>🏆 SUPER-BOWL-SIEGER! 🏆</p>" : ""}
    ${nextO || S.tv.autoSea ? `${S.tv.auto ? `<p class="tvcd">Nächstes Spiel${nextO ? ` gegen ${TEAM[nextO].s}` : ": neue Saison"} in <b id="tvcd">8</b> s</p>` : ""}<button class="big" data-act="tvnext">▶ ${nextO ? "Nächstes Spiel" : "Neue Saison"}</button>` : `<button class="big" data-act="tvseason">Saison-Abschluss ansehen</button>`}
    <button class="ghost" data-act="tvclose">Liga-TV beenden</button></div>`;
  G = null; save();
  clearInterval(TV.cdT);
  if (S.tv.auto && (nextO || S.tv.autoSea)) {
    TV.cd = Math.max(2, Math.round(8 / Math.sqrt(S.tv.speed)));
    $("#tvcd").textContent = TV.cd;
    TV.cdT = setInterval(() => { if (TV.paused) return; TV.cd--; const c = $("#tvcd"); if (c) c.textContent = TV.cd; if (TV.cd <= 0) { clearInterval(TV.cdT); tvNextGame(); } }, 1000);
  }
}
function tvSeasonEnd() {
  const sea = S.sea, po = sea.po, r = sea.rec[S.fav];
  const el = $("#simtv"); if (!el) return;
  el.innerHTML = `<div class="tvtop"><span class="live">● LIVE</span><b>📺 LIGA-TV</b><small>Saison ${sea.n} beendet</small><button class="gx" data-act="tvclose">✕</button></div>
    <div class="tvint"><div class="gover ${po && po.champ ? "w" : "t"}"><h2>${po && po.champ ? "🏆 CHAMPION!" : "Saison vorbei"}</h2><p>Bilanz ${recTxt(r)}${sea.bonus ? ` · Saisonbonus 🪙 ${fmtN(sea.bonus)}` : ""}</p>
    ${po && po.log.length ? `<div class="polog">${po.log.map(l => `<p>${esc(l)}</p>`).join("")}</div>` : ""}
    <button class="big" data-act="tvnewsea">▶ Saison ${sea.n + 1} starten</button><button class="ghost" data-act="tvclose">Liga-TV beenden</button></div></div>`;
}
function tvTake() {
  if (!G || G.over || !["call", "def", "fourth"].includes(G.need) || TV.q.length) return;
  TV.on = false; clearTimeout(TV.t); tvWake(false);
  const el = $("#simtv"); if (el) el.remove();
  G.tv = false; anim = false;
  gameUI(true);
}
function tvAwayReport(o) {
  if (!o) return;
  const w = o.games.filter(g => g.a > g.b).length, l = o.games.filter(g => g.a < g.b).length;
  const best = o.cards.slice().sort((a, b) => cardWorth(b.k) - cardWorth(a.k))[0];
  modal(`<h2>📺 Während du weg warst</h2><p class="hintp">${o.mins >= 120 ? Math.round(o.mins / 60) + " Stunden" : o.mins + " Minuten"} Liga-TV im Autopilot</p>
    ${o.games.length ? `<div class="away"><p><b>${o.games.length}</b> Spiele · <b class="okc">${w} Siege</b> · ${l} Niederlagen</p><p>🪙 +${fmtN(o.tal)} Taler</p></div>
    <div class="res">${o.games.map(g => `<p class="${g.a > g.b ? "w" : g.a < g.b ? "l" : ""}"><b>${g.a > g.b ? "S" : g.a < g.b ? "N" : "U"}</b> ${badge(g.opp)} ${TEAM[g.opp].s}${g.po ? ` · ${g.po}` : ""} <em>${g.a}:${g.b}</em></p>`).join("")}</div>` : ""}
    ${o.seasons ? `<p>📅 ${o.seasons} neue Saison gestartet</p>` : ""}
    ${o.cards.length ? `<h4>🎁 Gratis-Packs geöffnet</h4>${best ? `<div class="cgrid c1">${cardHTML(best.k)}</div>` : ""}` : ""}
    <button class="big" data-act="tv">📺 Liga-TV weiterschauen</button>`);
  if (w > l) confetti(40);
}
function tvCheckAway() { const o = tvCatchUp(); if (o) { save(); render(true); tvAwayReport(o); } }

/* ---------- Dynastie-Simulation ---------- */
const histBtn = () => S.hist && S.hist.length ? `<button class="ghost" data-act="hist">📜 Vereinsgeschichte <small>(${S.hist.length} Saison${S.hist.length > 1 ? "s" : ""}, ${S.hist.filter(h => h.champ).length} 🏆)</small></button>` : "";
const DYN = {D:null, t:0, fast:false, paused:false, o:{more:3, style:"bal", inv:1, pk:1}};
function dynAsk() {
  const o = DYN.o, sea = S.sea, cur = sea.done ? "die nächste Saison" : "den Rest dieser Saison";
  modal(`<h2>🏛️ Dynastie-Simulation</h2><p class="hintp">Dein Trainer spielt ${cur} und danach so viele weitere Saisons, wie du willst. Du schaust im Zeitraffer zu: jedes Spiel, die Playoffs, jeder Super Bowl.</p>
    <h4>Wie weit? <small class="hintp">bis zum Saisonende, dann noch +x Saisons</small></h4><div class="dch" id="dmore">${[[0, sea.done ? "1 Saison" : "Saisonende"], [1, "+1"], [3, "+3"], [5, "+5"], [10, "+10"]].map(([v, n]) => `<button class="${o.more === v ? "on" : ""}" data-v="${v}">${n}</button>`).join("")}</div>
    <h4>Spielstil des Trainers</h4><div class="dch" id="dstyle">${Object.entries(STYLES).map(([k, x]) => `<button class="${o.style === k ? "on" : ""}" data-v="${k}">${x.ico} ${x.n}</button>`).join("")}</div>
    <h4>Zwischen den Saisons</h4>
    <label class="dtg"><input type="checkbox" id="dinv"${o.inv ? " checked" : ""}><span>🛒 Die Hälfte der Taler in Packs stecken und das Team verbessern</span></label>
    <label class="dtg"><input type="checkbox" id="dpk"${o.pk ? " checked" : ""}><span>🎁 Eigene Packs öffnen und die beste Aufstellung wählen</span></label>
    <p class="hintp">Die Liga wird jedes Jahr etwas stärker. In der Simulation gibt es 30 % der Taler, für einen Super-Bowl-Sieg ein Gold-Pack.</p>
    <button class="big" data-act="dyngo">⏩ Simulation starten</button>`);
  const m = $("#modal");
  ["dmore", "dstyle"].forEach(id => $$(`#${id} button`, m).forEach(b => b.onclick = () => {
    $$(`#${id} button`, m).forEach(x => x.classList.toggle("on", x === b));
    if (id === "dmore") o.more = +b.dataset.v; else o.style = b.dataset.v;
    snd("tap");
  }));
  $("#dinv", m).onchange = e => { o.inv = e.target.checked ? 1 : 0; };
  $("#dpk", m).onchange = e => { o.pk = e.target.checked ? 1 : 0; };
}
function dynGo() {
  closeModal(true);
  const D = dynStart(Object.assign({}, DYN.o)); if (!D) return;
  DYN.D = D; DYN.fast = false; DYN.paused = false; DYN.ach = [];
  const el = document.createElement("div"); el.id = "dyn"; el.className = "game dyn"; document.body.appendChild(el);
  el.innerHTML = `<div class="tvtop"><span class="live dynl">⏩ SIM</span><b>🏛️ DYNASTIE</b><small id="dyl"></small><button class="gx" data-act="dynstop">✕</button></div>
    <div class="dynbar"><i id="dyp"></i></div>
    <div class="dyncur" id="dyc"></div>
    <div class="dynfeed" id="dyf"></div>
    <div class="dyntl" id="dyt"></div>
    <div class="tvctl"><div class="tvrow"><button class="tvb" data-act="dynpause" id="dypb">❚❚ Pause</button><button class="tvb take" data-act="dynfast">⚡ Sofort zum Ende</button></div></div>`;
  tvWake(true);
  dynSeasonCard(); dynTimeline();
  DYN.t = setTimeout(dynTick, 400);
}
function dynSeasonCard() {
  const c = $("#dyc"); if (!c) return;
  const sea = S.sea, r = sea.rec[S.fav], po = sea.po, dv = divStand(TEAM[S.fav].div);
  $("#dyl").textContent = `Saison ${sea.n}${po ? " · Playoffs" : ` · Woche ${Math.min(sea.wk + 1, sea.sched.length)}/${sea.sched.length}`}`;
  c.innerHTML = `<div class="dsea"><div class="drec"><small>Saison ${sea.n}</small><b>${recTxt(r)}</b><span>${badge(S.fav)} Stärke ${teamOvr(myUnits())}</span></div>
      <div class="dform">${sea.res.map(x => `<i class="${x.a > x.b ? "w" : x.a < x.b ? "l" : "t"}"></i>`).join("")}${Array.from({length:Math.max(0, sea.sched.length - sea.res.length)}, () => "<i></i>").join("")}</div></div>
    <table class="tbl mini">${dv.map((k, i) => `<tr class="${k === S.fav ? "me" : ""}"><td>${i + 1}</td><td>${badge(k)} ${TEAM[k].s}</td><td>${recTxt(sea.rec[k])}</td></tr>`).join("")}</table>
    ${po && po.log.length ? `<div class="dpo">${po.log.map(l => `<p>${esc(l)}</p>`).join("")}</div>` : ""}`;
  const D = DYN.D, p = Math.min(1, D.games / D.total);
  $("#dyp").style.width = (DYN.done ? 100 : p * 100) + "%";
}
function dynTimeline() {
  const t = $("#dyt"); if (!t) return;
  const hs = (S.hist || []).slice(DYN.D.h0);
  t.innerHTML = hs.map(h => `<div class="dts${h.champ ? " ch" : h.rd >= 0 ? " po" : ""}"><small>S${h.n}</small><b>${h.w}-${h.l}</b><span>${h.champ ? "🏆" : h.rd === 3 ? "🥈" : h.rd >= 0 ? "🎟️" : "–"}</span></div>`).join("") || `<p class="hintp">Hier erscheinen deine fertigen Saisons.</p>`;
  t.scrollLeft = t.scrollWidth;
}
function dynFeed(txt, cls) { const f = $("#dyf"); if (!f) return; const p = document.createElement("p"); p.className = cls || ""; p.innerHTML = txt; f.prepend(p); while (f.children.length > 5) f.lastChild.remove(); }
function dynTick() {
  clearTimeout(DYN.t);
  const D = DYN.D; if (!D || !$("#dyn")) return;
  if (DYN.paused) { DYN.t = setTimeout(dynTick, 250); return; }
  if (DYN.fast) {   // alles auf einmal (in Häppchen, damit die Seite nicht hängt)
    for (let i = 0; i < 40; i++) { const e = dynStep(D); if (e.fin) { dynEnd(); return; } }
    dynSeasonCard(); dynTimeline(); DYN.t = setTimeout(dynTick, 0); return;
  }
  const e = dynStep(D);
  if (e.fin) { dynEnd(); return; }
  let wait = 170;
  if (e.newSea) { dynFeed(`📅 <b>Saison ${e.newSea}</b> beginnt${D.o.inv || D.o.pk ? ` · Team-Stärke jetzt <b>${teamOvr(myUnits())}</b>` : ""}`, "sys"); wait = 900; }
  else {
    const win = e.a > e.b, tie = e.a === e.b;
    dynFeed(`${e.po ? `<em>${e.po}</em> ` : ""}<b class="${win ? "okc" : tie ? "" : "bad"}">${win ? "S" : tie ? "U" : "N"}</b> ${badge(e.opp)} ${TEAM[e.opp].s} <b>${e.a}:${e.b}</b>`, win ? "good" : tie ? "" : "bad");
    if (e.rd >= 0) { wait = e.rd === 3 ? 1400 : 800; snd(win ? "coin" : "bad"); }
    if (e.seaEnd) {
      const h = e.seaEnd;
      wait = 1900;
      if (h.champ) { dynBanner(`🏆 SUPER-BOWL-SIEG! 🏆<small>Saison ${h.n} · Titel Nr. ${(S.hist || []).filter(x => x.champ).length}</small>`, "ch"); snd("win"); confetti(80); vib([60, 40, 120]); wait = 2800; }
      else dynBanner(`Saison ${h.n}: ${h.w}-${h.l}<small>${histRes(h)}</small>`, h.rd >= 0 ? "po" : "");
      dynTimeline();
    }
  }
  dynSeasonCard();
  DYN.t = setTimeout(dynTick, wait);
}
function dynBanner(html, cls) {
  const el = $("#dyn"); if (!el) return;
  const b = document.createElement("div"); b.className = "dynban " + (cls || ""); b.innerHTML = html; el.appendChild(b); setTimeout(() => b.remove(), 2600);
}
function dynEnd() {
  clearTimeout(DYN.t); DYN.done = true; save();
  while (FX.length) { const f = FX.shift(); if (f.t === "ach") DYN.ach.push(f.a.n); }
  const el = $("#dyn"); if (!el) return;
  const sm = dynSummary(DYN.D), hs = sm.hs;
  const mx = Math.max(...hs.map(h => Math.max(h.ovr, h.lg)), 70), mn = Math.min(...hs.map(h => Math.min(h.ovr, h.lg)), 60) - 4;
  const bestS = hs.slice().sort((a, b) => (b.champ - a.champ) || (b.w - a.w))[0];
  el.innerHTML = `<div class="tvtop"><span class="live dynl">FERTIG</span><b>🏛️ DEINE DYNASTIE</b><button class="gx" data-act="dynclose">✕</button></div>
    <div class="dynsum">
      <div class="dtro">${sm.titles ? "🏆".repeat(Math.min(sm.titles, 10)) : "🏈"}</div>
      <h2>${sm.titles ? `${sm.titles}× Super-Bowl-Sieger!` : sm.po ? `${sm.po}× in den Playoffs` : "Ein hartes Jahrzehnt"}</h2>
      <div class="pstats"><p>Saisons<b>${sm.seasons}</b></p><p>Bilanz<b>${sm.w}-${sm.l}${sm.t ? "-" + sm.t : ""}</b></p><p>Playoffs<b>${sm.po}×</b></p>
        <p>Taler verdient<b>${fmtK(sm.tal)}</b></p><p>In Packs gesteckt<b>${fmtK(sm.spent)}</b></p><p>Team-Stärke<b>${sm.ovr0} → ${sm.ovr1}</b></p></div>
      <h4>Stärke pro Saison <small>(rot: dein Team, grau: Liga-Schnitt)</small></h4>
      <div class="dchart">${hs.map(h => `<div class="dcol${h.champ ? " ch" : ""}"><div class="dbars"><i class="me" style="height:${(h.ovr - mn) / (mx - mn) * 100}%"></i><i class="lg" style="height:${(h.lg - mn) / (mx - mn) * 100}%"></i></div><span>${h.champ ? "🏆" : h.w}</span><small>S${h.n}</small></div>`).join("")}</div>
      ${bestS ? `<p class="center">⭐ Beste Saison: <b>Saison ${bestS.n}</b> mit ${bestS.w}-${bestS.l} (${histRes(bestS)})</p>` : ""}
      <h4>Saison für Saison</h4>
      <div class="res">${hs.map(h => `<p class="${h.champ ? "w" : h.rd < 0 ? "l" : ""}"><b class="sn">S${h.n}</b> ${h.w}-${h.l}${h.t ? "-" + h.t : ""} · ${histRes(h)}${h.mvp ? ` · ⭐ ${esc(lastName(h.mvp.n))}` : ""}<em>${h.champ ? "🏆" : h.rd === 3 ? "🥈" : ""}</em></p>`).join("")}</div>
      ${DYN.ach.length ? `<h4>🏅 Neue Erfolge</h4><p>${DYN.ach.map(esc).join(" · ")} <small class="hintp">(Belohnung im Menü)</small></p>` : ""}
      ${sm.best.length ? `<h4>🎁 Beste Karten aus ${sm.packs} Packs</h4><div class="cgrid">${sm.best.slice(0, 3).map(k => cardHTML(k)).join("")}</div>` : ""}
      <button class="big" data-act="dynclose">Fertig</button>
    </div>`;
  if (sm.titles) confetti(60);
}
function dynClose() { clearTimeout(DYN.t); tvWake(false); const el = $("#dyn"); if (el) el.remove(); DYN.D = null; DYN.done = false; save(); render(true); }
function histModal() {
  const hs = (S.hist || []).slice().reverse(), ti = hs.filter(h => h.champ).length;
  const all = hs.reduce((a, h) => ({w:a.w + h.w, l:a.l + h.l}), {w:0, l:0});
  modal(`<h2>📜 Vereinsgeschichte</h2><p class="hintp">${TEAM[S.fav].n} · ${hs.length} Saisons · ${all.w}-${all.l}</p>
    <div class="dtro">${ti ? "🏆".repeat(Math.min(ti, 12)) : ""}</div>
    <div class="res">${hs.map(h => `<p class="${h.champ ? "w" : h.rd < 0 ? "l" : ""}"><b class="sn">S${h.n}</b> ${h.w}-${h.l}${h.t ? "-" + h.t : ""} · ${histRes(h)}${h.mvp ? ` · ⭐ ${esc(lastName(h.mvp.n))}` : ""}<em>${h.sim ? "⏩ " : ""}${h.champ ? "🏆" : h.rd === 3 ? "🥈" : ""}</em></p>`).join("")}</div>
    <p class="hintp">⏩ = simuliert</p>`);
}

/* ---------- Minispiele ---------- */
function fgKick(dist, k, done, title) {
  const zone = clamp(34 - (dist - 20) * .55 + (k - 80) * .45, 7, 40), wind = rnd(-1, 1) * dist / 8, center = clamp(50 + wind, zone / 2 + 2, 98 - zone / 2);
  const speed = .7 + dist / 55;
  const m = modal(`<h2>🥅 ${title || "Field Goal"} · ${dist} Yards</h2><p class="hintp">Tippe, wenn die Markierung im grünen Bereich ist.${Math.abs(wind) > 1.5 ? ` 🌬️ Wind ${wind > 0 ? "von links" : "von rechts"}` : ""}</p>
    <div class="fg"><div class="posts"><i></i><i></i><b></b></div><div class="fgball">🏈</div><div class="aim"><div class="zone" style="left:${center - zone / 2}%;width:${zone}%"></div><div class="mk"></div></div></div><button class="big" id="kick">KICK!</button>`, "nox gamem");
  const t0 = performance.now(); let raf = 0, x = 0, stopped = false;
  const loop = t => { x = 50 + 48 * Math.sin((t - t0) / 1000 * speed * Math.PI); $(".mk", m).style.left = x + "%"; if (!stopped) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  const kick = () => {
    if (stopped) return; stopped = true; cancelAnimationFrame(raf); snd("kick");
    const ok = Math.abs(x - center) <= zone / 2;
    const b = $(".fgball", m); b.style.left = (50 + (x - center) * .9) + "%"; b.classList.add("go");
    setTimeout(() => { closeModal(true); done(ok); }, 1100);
  };
  $("#kick", m).onclick = kick; $(".fg", m).onclick = kick;
  m._end = () => { stopped = true; cancelAnimationFrame(raf); };
}
function fgChallenge(n) {
  const dists = n === 17 ? [35, 42, 48, 53, 58] : [25, 32, 38, 44, 50];
  let i = 0, hits = 0;
  const k = myUnits().K;
  const nextKick = () => {
    if (i >= dists.length) { finishDoorGame(n, hits); return; }
    fgKick(dists[i], k, ok => { if (ok) { hits++; snd("td"); } else snd("bad"); toast(`${ok ? "✅ Gut!" : "❌ Daneben"} ${hits}/${i + 1}`); i++; setTimeout(nextKick, 500); }, `Kick ${i + 1}/5`);
  };
  nextKick();
}
function throwGame(n) {
  const hard = n === 19, dur = 25;
  const m = modal(`<h2>🎯 Zielwurf${hard ? " II" : ""}</h2><p class="hintp">Tippe auf Receiver mit <b class="okc">grünem Ring</b> (frei). Rot = gedeckt, das gibt eine Interception!</p>
    <div class="gbox throw"><b class="gs">0</b><i class="gt">${dur}</i><div class="qbm">🏈</div></div><button class="big gstart">Los!</button>`, "nox gamem");
  const box = $(".gbox", m);
  let score = 0, run = false, raf = 0, rcv = [];
  $(".gstart", m).onclick = () => {
    $(".gstart", m).style.display = "none"; run = true;
    rcv = [0, 1, 2].map(i => { const e = document.createElement("div"); e.className = "rcv"; e.innerHTML = "<span>🏃</span>"; e.style.top = (10 + i * 24) + "%"; box.appendChild(e); return {e, x:rnd(10, 90), v:(rnd(18, 32) + (hard ? 12 : 0)) * (R() < .5 ? 1 : -1), open:R() < .5, next:0}; });
    const t0 = performance.now(); let last = t0;
    const loop = t => {
      if (!run) return;
      const dt = (t - last) / 1000; last = t; const el = (t - t0) / 1000;
      rcv.forEach(r => {
        r.x += r.v * dt; if (r.x < 6 || r.x > 94) { r.v *= -1; r.x = clamp(r.x, 6, 94); }
        if (t > r.next) { r.open = R() < (hard ? .4 : .55); r.next = t + rnd(500, 1300) / (hard ? 1.4 : 1); }
        r.e.style.left = r.x + "%"; r.e.classList.toggle("open", r.open);
      });
      $(".gt", m).textContent = Math.max(0, Math.ceil(dur - el));
      if (el >= dur) { run = false; finishDoorGame(n, score); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  box.addEventListener("pointerdown", e => {
    const el = e.target.closest(".rcv"); if (!el || !run) return;
    const r = rcv.find(x => x.e === el);
    if (r.open) { score++; snd("coin"); el.classList.add("caught"); setTimeout(() => el.classList.remove("caught"), 250); r.open = false; }
    else { score = Math.max(0, score - 2); snd("bad"); el.classList.add("picked"); setTimeout(() => el.classList.remove("picked"), 300); }
    $(".gs", m).textContent = score;
  });
  m._end = () => { run = false; cancelAnimationFrame(raf); };
}
function quizGame(n) {
  const qs = QUIZ.slice().sort(() => R() - .5).slice(0, 3);
  let i = 0, score = 0;
  const show = () => {
    if (i >= 3) { setTimeout(() => finishDoorGame(n, score), 600); return; }
    const q = qs[i];
    modal(`<h2>❓ Frage ${i + 1} von 3</h2><p class="qq">${esc(q[0])}</p><div class="qa">${q[1].map((a, j) => `<button data-j="${j}">${esc(a)}</button>`).join("")}</div><p class="hintp">Richtig: ${score}</p>`, "nox gamem");
    $$(".qa button").forEach(b => b.onclick = () => {
      const ok = +b.dataset.j === q[2]; if (ok) score++;
      b.classList.add(ok ? "ok" : "bad"); $$(".qa button")[q[2]].classList.add("ok"); $$(".qa button").forEach(x => x.disabled = true);
      snd(ok ? "coin" : "bad"); i++; setTimeout(show, 900);
    });
  };
  show();
}
function wheelGame(n) {
  const a = 360 / WHEEL.length, grad = WHEEL.map((s, i) => `${s.c} ${i * a}deg ${(i + 1) * a}deg`).join(",");
  const m = modal(`<h2>🎡 Glücksrad</h2><div class="wheelw"><div class="wptr">▼</div><div class="wheel" style="background:conic-gradient(${grad})">${WHEEL.map((s, i) => `<span style="transform:rotate(${i * a + a / 2}deg)"><i>${s.n}</i></span>`).join("")}</div></div><button class="big gstart">Drehen!</button>`, "nox gamem");
  $(".gstart", m).onclick = e => {
    e.target.disabled = true; const res = wheelSpin();
    $(".wheel", m).style.transform = `rotate(${360 * 6 + (360 - (res * a + a / 2))}deg)`;
    let t = 0; const iv = setInterval(() => { snd("tap"); if (++t > 20) clearInterval(iv); }, 180);
    setTimeout(() => finishDoorGame(n, res), 4300);
  };
}
function scoutGame(n) {
  const cs = scoutCards();
  const m = modal(`<h2>🔎 Scout-Wahl</h2><p class="hintp">Fünf Talente, verdeckt gemischt. Du darfst eins verpflichten!</p><div class="scout">${cs.map((c, i) => `<button class="sc" data-i="${i}" style="--d:${i * .08}s"><div class="sback">🏈</div></button>`).join("")}</div>`, "nox gamem");
  $$(".sc", m).forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    $$(".sc", m).forEach((x, j) => { x.disabled = true; x.innerHTML = cardHTML(ckey(cs[j].pi, cs[j].ed)); x.classList.add(j === i ? "chosen" : "other"); });
    snd("rare");
    setTimeout(() => finishDoorGame(n, cs[i]), 1800);
  });
}
function wishGame(n) {
  const m = modal(`<h2>📝 Wunschzettel</h2><p>Such dir <b>ein</b> Geschenk aus:</p><div class="wishes">
    <button data-w="0"><span>💎</span><b>Prime-Pack + Gold-Pack</b><small>10 Spieler, 3× Numbered garantiert</small></button>
    <button data-w="1"><span>⭐</span><b>Autogramm deines Teams</b><small>Ein Spieler der ${TEAM[S.fav].s} als Auto-Karte</small></button>
    <button data-w="2"><span>🪙</span><b>80.000 Taler</b><small>Für den Pack-Shop</small></button></div>`, "nox gamem");
  $$(".wishes button", m).forEach(b => b.onclick = () => finishDoorGame(n, +b.dataset.w));
}
function finishDoorGame(n, score) { const r = doorGame(n, score); closeModal(true); if (r) showReward(n, r); render(true); }
function showReward(n, r) {
  const D = DOORS[n];
  modal(`<div class="dopen"><div class="dico">${D.ico}</div><h2>${n}. Dezember: ${esc(D.n)}</h2><div class="rlines">${r.lines.map(l => `<p>${esc(l)}</p>`).join("")}</div>
    ${r.cards.length ? `<div class="cgrid c1">${r.cards.map(c => cardHTML(c.k, {cls:"cbig", isNew:!c.dup})).join("")}</div>` : ""}
    ${r.packs.length ? `<button class="big" data-act="open" data-a="${r.packs[0]}">Pack jetzt öffnen</button>` : ""}</div>`);
  if (r.cards.some(c => ED[ced(c.k)].o >= 4)) snd("icon"); else snd("rare");
  confetti();
}
function doorClick(n) {
  if (!doorOpenable(n)) { modal(`<h2>🔒 Türchen ${n}</h2><p>Öffnet sich am ${n}. Dezember.</p>`); return; }
  if (S.doorGames[n] === 1) { startDoorGame(n); return; }
  if (S.doors[n]) { const D = DOORS[n]; modal(`<h2>${D.ico} ${n}. Dezember</h2><p><b>${esc(D.n)}</b> – ${esc(D.d)}</p><p class="hintp">Schon geöffnet.</p>`); return; }
  const r = openDoor(n); if (!r) return;
  vib([20, 30, 20]);
  if (r.game) { startDoorGame(n); return; }
  showReward(n, r);
}
function startDoorGame(n) { ({fg:fgChallenge, quiz:quizGame, throw:throwGame, wheel:wheelGame, scout:scoutGame, wish:wishGame})[DOORS[n].game](n); }

/* ---------- Aktionen ---------- */
const ACT = Object.assign({
  tab(t) { TAB = t; render(true); $("#view").scrollTop = 0; },
  play() { gameOpen(false); },
  sim() { gameOpen(true); },
  newsea() { newSeason(); render(true); toast(`Saison ${S.sea.n} beginnt!`); },
  gift() { const g = claimGift(); if (g) { snd("coin"); confetti(); toast(`🎁 ${fmtN(g.v)} Taler (Serie ${g.streak} Tage)`); } render(true); },
  table() { tableModal(); },
  open(t) { closeModal(true); packOpen(t); },
  buy(t) { buyAsk(t); },
  buyok(t) { closeModal(true); if (buyPack(t)) { snd("coin"); packOpen(t); } render(true); },
  pinfo(t) { packInfo(t); },
  offer(i) { const o = offers()[+i]; const r = buyOffer(+i); if (r) { snd("rare"); confetti(30); toast(`✍️ ${esc(PLAYERS[r.pi].n)} verpflichtet!`); } render(true); },
  sell(k) {
    const p = PLAYERS[cpi(k)], c = S.cards[k], v = sellPrice(k) * (1 + c.n);
    if (cardBase(k) >= 80 || ced(k) !== "b") { modal(`<h2>Verkaufen?</h2><div class="cgrid c1">${cardHTML(k)}</div><p class="center">${esc(p.n)} für <b>🪙 ${fmtN(v)}</b> abgeben?${c.n ? ` (inklusive ${c.n} Doppelte)` : ""}</p><button class="big danger" data-act="sellok" data-a="${k}">Ja, verkaufen</button>`); return; }
    ACT.sellok(k);
  },
  sellok(k) { const v = sellCard(k); closeModal(true); if (v) { snd("coin"); toast(`💰 +${fmtN(v)} Taler`); } render(true); },
  junk() { const ks = junkCards(), v = ks.reduce((a, k) => a + sellPrice(k) * (1 + S.cards[k].n), 0);
    modal(`<h2>🧹 Kader aufräumen</h2><p>${ks.length} Basis-Spieler unter Rating 76, die nicht in deiner Aufstellung stehen, für zusammen <b>🪙 ${fmtN(v)}</b> verkaufen?</p><button class="big" data-act="junkok">Alle verkaufen</button>`); },
  junkok() { const v = sellJunk(); closeModal(true); snd("coin"); toast(`💰 +${fmtN(v)} Taler`); render(true); },
  bestafter() { bestLineup(); toast("⚡ Aufstellung verbessert!"); closeModal(); render(true); },
  slot(k) { slotModal(k); },
  setslot(sk, k) { setLineup(sk, k); closeModal(); render(true); snd("tap"); },
  best() { bestLineup(); render(true); toast("⚡ Beste Aufstellung gesetzt"); },
  filter(f) { posFilter = f; render(true); },
  rich() { richOnly = !richOnly; render(true); },
  upg(k) { if (upgrade(k)) { snd("rare"); toast(`⬆️ ${esc(PLAYERS[cpi(k)].n)} ist jetzt Stufe ${S.cards[k].lvl}!`); } render(true); },
  albteam(t) { albumModal(t); },
  claimteam(t) { const v = claimTeam(t); if (v) { snd("rare"); confetti(); toast(`+${fmtN(v)} Taler`); } closeModal(); render(true); },
  door(n) { doorClick(+n); render(true); },
  menu() { menuModal(); }, achm() { achModal(); }, help() { helpModal(); },
  ach(k) { if (claimAch(k)) { snd("coin"); achModal(); } },
  snd() { S.snd = !S.snd; menuModal(); }, vib() { S.vib = !S.vib; menuModal(); },
  cos(k) { S.cos[k] = S.cos[k] === 1 ? 2 : 1; menuModal(); },
  export() { modal(`<h2>💾 Spielstand sichern</h2><p class="hintp">Kopiere den Text und heb ihn auf.</p><textarea readonly class="save">${exportSave()}</textarea><button class="big" data-act="copy">Kopieren</button>`); },
  copy() { const t = $("textarea.save"); t.select(); try { navigator.clipboard.writeText(t.value); toast("Kopiert!"); } catch (e) { document.execCommand("copy"); } },
  import() { modal(`<h2>📥 Spielstand laden</h2><textarea class="save" placeholder="Gesicherten Text einfügen"></textarea><button class="big" data-act="doimport">Laden</button>`); },
  doimport() { try { importSave($("textarea.save").value); closeModal(); boot(); toast("Geladen!"); } catch (e) { toast("Hat nicht geklappt: " + esc(e.message)); } },
  reset() { modal(`<h2>🗑️ Neu anfangen?</h2><p>Alle Karten, Saisons und Türchen werden gelöscht.</p><button class="big danger" data-act="doreset">Ja, alles löschen</button>`); },
  doreset() { resetGame(); closeModal(); boot(); },
  pickteam(t) { chooseTeam(t); save(); boot(); confetti(); snd("win"); },
  close() { closeModal(); },
  tv() { closeModal(true); if (S.sea.done) newSeason(); if (!nextOpp()) return; tvOpen(); },
  tvclose() { tvClose(); },
  tvpause() { TV.paused = !TV.paused; tvCtl(); },
  tvspeed(v) { S.tv.speed = +v; tvCtl(); },
  tvstyle(k) { S.tv.style = k; tvCtl(); toast(`${STYLES[k].ico} Spielstil: ${STYLES[k].n}`); },
  tvopt(k) { S.tv[k] = S.tv[k] ? 0 : 1; tvCtl(); if (k === "auto" && !S.tv.auto) clearInterval(TV.cdT); },
  tvskip() { if (!G || G.over) return; clearTimeout(TV.t); TV.q = []; tvAuto(S.tv.style); tvUpdate(); TV.t = setTimeout(tvTick, 300); },
  tvnext() { clearInterval(TV.cdT); tvNextGame(); },
  tvseason() { tvSeasonEnd(); },
  tvnewsea() { newSeason(); tvNextGame(); },
  tvtake() { tvTake(); },
  dyn() { dynAsk(); },
  dyngo() { dynGo(); },
  dynpause() { DYN.paused = !DYN.paused; const b = $("#dypb"); if (b) b.textContent = DYN.paused ? "▶ Weiter" : "❚❚ Pause"; },
  dynfast() { DYN.fast = true; DYN.paused = false; dynTick(); },
  dynstop() { DYN.D.left = 0; DYN.fast = true; DYN.paused = false; dynTick(); },
  dynclose() { dynClose(); },
  hist() { histModal(); },
  gclose() { const g = $("#game"); if (g) g.remove(); closeModal(true); G = null; anim = false; save(); render(true); },
  gauto2() { closeModal(true); if (G && !G.over) { G.auto = true; autoPlay(); } const g = $("#game"); if (g) g.remove(); anim = false; gameOver(); }
}, GA);
document.addEventListener("click", e => {
  const t = e.target.closest(".tab"); if (t) { ACT.tab(t.dataset.tab); return; }
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (ACT[a]) { e.preventDefault(); ACT[a](b.dataset.a, b.dataset.b); renderTop(); }
});

/* ---------- Start ---------- */
function teamPicker() {
  const order = TEAMS.map(t => t.k).filter(k => k !== "KC");
  $("#app").classList.add("pick");
  $("#view").innerHTML = `<div class="intro"><h1>🏈 Dynasty 26</h1><p>Übernimm dein Lieblingsteam, zieh Spieler aus Packs und sag jeden Spielzug selbst an – gegen eine KI, die mitlernt. Ziel: der Super Bowl.</p><h3>Wähle dein Team</h3>
    <button class="kc" data-act="pickteam" data-a="KC" style="--c1:${TEAM.KC.c1};--c2:${TEAM.KC.c2}"><b>KC</b><span>Kansas City Chiefs</span><small>👑 Chiefs Kingdom</small></button>
    <div class="tgrid">${order.map(k => `<button data-act="pickteam" data-a="${k}" style="--c1:${TEAM[k].c1};--c2:${TEAM[k].c2}"><b>${k}</b><small>${esc(TEAM[k].s)}</small></button>`).join("")}</div></div>`;
}
function boot() {
  if (!S.fav) { teamPicker(); return; }
  $("#app").classList.remove("pick");
  document.documentElement.style.setProperty("--fc1", favTeam().c1); document.documentElement.style.setProperty("--fc2", favTeam().c2);
  TAB = "home"; render(true);
}
function loop() {
  if (!S.fav) return;
  freeUpdate(); novaTick();
  if ($("#dyn")) { while (FX.length) { const f = FX.shift(); if (f.t === "ach") DYN.ach.push(f.a.n); } }   // in der Simulation sammeln statt einblenden
  while (FX.length) { const f = FX.shift(); if (f.t === "ach") toast(`🏅 Erfolg: ${esc(f.a.n)} – Belohnung im Menü`, "acht", 3500); }
  if (!$("#modal") && !$("#game") && !$("#simtv") && !$("#dyn")) render(false); else renderTop();
  if (now() - S.t > 5000) save();
}
document.addEventListener("DOMContentLoaded", () => {
  load(); boot(); setInterval(loop, 1000);
  if (S.fav) tvCheckAway();
  // Liga-TV im Autopilot läuft weiter, während die App im Hintergrund ist
  const away = () => { if (TV.on && S.tv.auto && S.fav) { S.tv.away = now(); } save(); };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { away(); return; }
    if (S.fav && S.tv.away) {
      const o = tvCatchUp();
      if (o) { if ($("#simtv")) { TV.on = false; clearTimeout(TV.t); clearInterval(TV.cdT); $("#simtv").remove(); } G = null; save(); render(true); tvAwayReport(o); }
      else if (TV.on) tvWake(true);
    }
  });
  window.addEventListener("pagehide", away);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
});
