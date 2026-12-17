/* Touchdown-Album – Oberfläche */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
let TAB = "home", lastHTML = "", HOLD_FX = false;
const CF = {f:"all", ed:"", team:"", sort:"val", n:60};   // Filter der Sammlung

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
  rare:() => [660, 880, 1100, 1320, 1760].forEach((f, i) => tone(f, .3, "triangle", .06, i * .08)),
  icon:() => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, .4, "square", .04, i * .09)); noise(1.2, .05, .3); },
  whistle:() => { tone(2100, .18, "sine", .05); tone(2300, .25, "sine", .05, .2); },
  kick:() => tone(140, .12, "square", .08),
  coin:() => { tone(1318, .07, "square", .035); tone(1760, .16, "square", .035, .06); },
  stick:() => { tone(520, .08, "triangle", .05); tone(780, .12, "triangle", .05, .07); tone(1040, .14, "triangle", .04, .14); },
  win:() => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, .25, "square", .045, i * .13))
};
const snd = k => SND[k] && SND[k]();
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* egal */ } };

/* ---------- Bausteine ---------- */
function badge(t, cls = "") { const T = TEAM[t]; return `<span class="tb ${cls}" style="--c1:${T.c1};--c2:${T.c2}">${T.k}</span>`; }
function initials(n) { return n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" ").map(w => w[0]).join("").slice(0, 2); }
const POSI = {QB:"🎯", RB:"💨", WR:"🙌", TE:"🧱", OL:"🛡️", DL:"🦍", LB:"🔨", CB:"🔒", S:"🦅", K:"🦶"};
const fmtK = v => v >= 1e6 ? (Math.round(v / 1e5) / 10).toLocaleString("de-DE") + " Mio" : v >= 1e4 ? Math.round(v / 1000) + "K" : fmtN(v);
const pctTxt = x => x > 1 ? "Ø " + (Math.round(x * 10) / 10).toLocaleString("de-DE") + " je Pack" : x >= .095 || x === 0 ? Math.round(x * 100) + " %" : x >= .01 ? (Math.round(x * 1000) / 10).toLocaleString("de-DE") + " %" : x >= .001 ? (Math.round(x * 10000) / 100).toLocaleString("de-DE") + " %" : "< 0,1 %";
const autoName = n => { const w = n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" "); return w.length > 1 ? w[0][0] + ". " + w.slice(1).join(" ") : n; };
// Eine Karte zeichnen (auch Karten, die man nicht besitzt, z. B. beim Händler)
function cardHTML(k, o = {}) {
  const pi = cpi(k), ed = ced(k), p = PLAYERS[pi], T = TEAM[p.t], c = S.cards[k], fav = p.t === S.fav, E = ED[ed];
  const ovr = cardOvr(k), val = c ? cardWorth(k) : cardValue(ovr), vt = vtier(val), sn = o.sn || bestSerial(k), sp = isSpecialSn(ed, sn);
  const n = o.count ? copies(k) : 0;
  return `<div class="card e-${ed} v${vt}${o.cls ? " " + o.cls : ""}${fav ? " fav" : ""}${sp ? " spsn" : ""}" style="--c1:${T.c1};--c2:${T.c2}"${o.act ? ` data-act="${o.act}" data-a="${o.a != null ? o.a : k}"` : ""}>${vt >= 3 ? '<div class="vglow"></div>' : ""}
    <div class="cshine"></div>
    <div class="ctop"><b class="covr">${ovr}</b><span class="cpos">${p.sl}</span></div>
    <div class="cface${E.patch ? " hp" : ""}"><i>${initials(p.n)}</i>${E.patch ? `<div class="cpatch"><span></span></div>` : `<em>${POSI[p.sl]}</em>`}${E.auto ? `<div class="cauto">${esc(autoName(p.n))}</div>` : ""}${E.run ? `<b class="cser${E.run === 1 ? " one" : ""}${sp ? " sp" : ""}">${sp ? "★ " : ""}${sn}/${E.run}</b>` : ""}</div>
    <div class="cname">${esc(p.n)}</div>
    <div class="cteam">${T.s}${fav ? " ❤️" : ""}</div>
    <div class="ced">${ed === "i" ? "Einzelstück" : E.n}</div>
    <div class="cval">🪙 ${fmtK(val)}</div>
    ${o.isNew ? '<i class="cnew">NEU</i>' : ""}${o.dup ? '<i class="cdup">+1</i>' : ""}${n > 1 ? `<i class="ccnt">×${n}</i>` : ""}${o.count && S.show.includes(k) ? '<i class="cstar">⭐</i>' : ""}</div>`;
}
// Platzhalter für eine fehlende Karte
function ghostHTML(pi, ed, o = {}) {
  const p = PLAYERS[pi], T = TEAM[p.t];
  return `<div class="card ghostc" style="--c1:${T.c1};--c2:${T.c2}"${o.act ? ` data-act="${o.act}" data-a="${o.a}"` : ""}><div class="ctop"><b class="covr">${p.ovr + (ed ? ED[ed].plus : 0)}</b><span class="cpos">${p.sl}</span></div>
    <div class="cface"><i>?</i></div><div class="cname">${esc(p.n)}</div><div class="cteam">${ed ? ED[ed].n + (ED[ed].run ? " /" + ED[ed].run : "") : "fehlt noch"}</div></div>`;
}
const PSTAT = {};
function pstat(t) { const key = t + (t === "team" ? S.fav : ""); return PSTAT[key] || (PSTAT[key] = packStats(t, t === "icon" || t === "mythos" ? 300 : 1200)); }
const packTier = t => PACKS[t].cost ? vtier(PACKS[t].cost) : 1;
function pkArt(t, inner = "", cls = "") {
  const P = PACKS[t], c1 = P.favc ? TEAM[S.fav].c1 : P.c1, c2 = P.favc ? TEAM[S.fav].c2 : P.c2;
  return `<div class="pkart t${packTier(t)} ${cls}" style="--c1:${c1};--c2:${c2}"><span>${P.ico}</span>${inner}</div>`;
}
const tip = t => `<div class="tip"><span>🧢</span><p>${t}</p></div>`;
const bar = (f, cls = "") => `<div class="meter ${cls}"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div>`;
const VMILE = [10000, 50000, 100000, 250000, 500000, 1e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7, 1e8];
const medals = t => SET_TIERS.map(x => S.sets[setKey(t, x.k)] ? x.ico : "").join("");
const favOrder = () => [S.fav].concat(TEAMS.map(t => t.k).filter(k => k !== S.fav));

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
  const n = packAvail("std");
  return `<div class="freepk"><div class="pkart" style="--c1:${PACKS.std.c1};--c2:${PACKS.std.c2}"><span>🏈</span><b>GRATIS</b></div><div><h3>Gratis-Packs: ${S.freeN} / ${FREE_MAX}</h3>
    <p class="hintp">${S.freeN < FREE_MAX ? `Nächstes in <b data-cd="${S.freeAt}"></b>` : "Speicher voll – öffne eins!"} · alle ${FREE_PACK_H} Std. ein neues</p>
    ${n ? `<button class="big" data-act="open" data-a="std">Kickoff-Pack öffnen (${n})</button>` : ""}</div></div>`;
}
function ownPacks(h3) {
  const own = Object.keys(PACKS).filter(t => t !== "std" && S.packs[t] > 0);
  return own.length ? `${h3 ? "<h3>🎒 Deine Packs</h3>" : ""}<div class="pkrow">${own.map(t => `<button class="pkbtn" data-act="open" data-a="${t}">${pkArt(t, `<b>${S.packs[t]}×</b>`)}<small>${PACKS[t].n}</small></button>`).join("")}</div>` : "";
}
function nearSets(n = 3) {
  const own = ownIndex(), out = [];
  TEAMS.forEach(T => { const tier = SET_TIERS.find(x => !S.sets[setKey(T.k, x.k)]); if (!tier) return; const p = setProgress(T.k, tier, own); out.push({t:T.k, tier, p, s:p / 11 + (T.k === S.fav ? .15 : 0) - SET_TIERS.indexOf(tier) * .3}); });
  return out.sort((a, b) => b.s - a.s).slice(0, n);
}
function misHTML() {
  const M = dailyMis();
  return `<div class="box mis"><h3>📋 Tagesaufgaben <small>${M.l.filter(x => x.done).length} / 3 · neu um Mitternacht</small></h3>
    ${M.l.map(x => { const m = MISSIONS.find(y => y.k === x.k); return `<div class="misr${x.done ? " ok" : ""}"><span>${x.done ? "✅" : "⬜"}</span><div><b>${m.n}</b>${bar(x.p / m.goal)}</div><em>+${fmtK(m.r)}</em></div>`; }).join("")}
    <p class="hintp">${M.bonus ? `🎉 Alle geschafft – ${PACKS[MISSION_BONUS].n} kassiert!` : `Alle 3 geschafft: ${PACKS[MISSION_BONUS].ico} ${PACKS[MISSION_BONUS].n} extra`}</p></div>`;
}
const VIEWS = {
  home() {
    let h = "";
    if (S.tut === 1) h += tip("👋 Willkommen! Öffne zuerst deine Packs. Jede neue Karte wandert automatisch in dein <b>📒 Album</b>.");
    if (giftReady()) h += `<button class="gift" data-act="gift">🎁 Tagesgeschenk abholen <small>${S.gift.streak ? `Serie ${S.gift.streak} Tage` : "Tag 1"}</small></button>`;
    const dr = doorsReady().length;
    if (dr) h += `<button class="advb" data-act="tab" data-a="goals">🎄 <span><b>${dr} Türchen</b> warten im Adventskalender</span><i>›</i></button>`;
    h += freeBox() + ownPacks();
    // Sammlungswert und nächste Marke
    const v = collValue(), nx = VMILE.find(x => x > v) || v * 2, pv = [0].concat(VMILE).filter(x => x <= v).pop(), alb = albumCount();
    h += `<div class="valc"><small>💰 Sammlungswert</small><b class="tvv v${vtier(v)}">🪙 ${fmtN(v)}</b>${bar((v - pv) / (nx - pv))}<small>Nächste Marke: 🪙 ${fmtK(nx)}</small>
      <div class="valrow"><button data-act="tab" data-a="album"><b>${alb}<small> / ${PLAYERS.length}</small></b><small>📒 Spieler</small></button>
      <button data-act="tab" data-a="album"><b>${SET_TIERS.filter((x, i) => i === 0 || setCount(x.k)).map(x => x.ico + setCount(x.k)).join(" ")}</b><small>Team-Sets</small></button>
      <button data-act="tab" data-a="coll"><b>${fmtN(Object.values(S.cards).reduce((a, c) => a + 1 + c.n, 0))}</b><small>🃏 Karten</small></button></div></div>`;
    // Vitrine
    const sh = S.show.filter(k => S.cards[k]);
    h += `<div class="box"><h3>⭐ Deine Vitrine <small>${sh.length} / 6</small></h3>${sh.length ? "" : `<p class="hintp">Tippe in der Sammlung auf eine Karte und stell sie hier aus.</p>`}
      <div class="vitr">${sh.map(k => cardHTML(k, {act:"card"})).join("")}${Array.from({length:6 - sh.length}, () => `<button class="vslot" data-act="tab" data-a="coll">＋</button>`).join("")}</div></div>`;
    // Fast geschafft
    h += `<div class="box"><h3>🎯 Fast geschafft</h3>${nearSets().map(x => `<button class="near" data-act="team" data-a="${x.t}">${badge(x.t)}<div><b>${TEAM[x.t].s} ${x.tier.ico} ${x.tier.n}</b>${bar(x.p / 11)}<small>${x.p} / 11 · ${x.tier.d}</small></div><em>+${fmtK(x.t === S.fav ? x.tier.rf : x.tier.r)}</em></button>`).join("")}</div>`;
    h += misHTML();
    return h;
  },
  packs() {
    let h = freeBox();
    const lp = Math.min(100, S.luck), need = Math.ceil((100 - lp) / luckPts("std"));
    h += `<div class="luck${lp >= 100 ? " full" : ""}"><div><b>🍀 Glücksbalken ${Math.round(lp)} %</b><small>${lp >= 100 ? "Voll! Im nächsten Pack ist ein <b>Autogramm oder besser</b> garantiert." : `Jedes Pack ohne Autogramm füllt ihn. Noch etwa ${need} Kickoff-Packs bis zum garantierten Autogramm.`}</small></div>${bar(lp / 100)}</div>`;
    h += ownPacks(true);
    const goal = Object.keys(PACKS).filter(t => PACKS[t].cost > S.taler).sort((a, b) => PACKS[a].cost - PACKS[b].cost)[0];
    if (goal) h += `<div class="goal">${pkArt(goal, "", "xs")}<div><small>🎯 Nächstes Sparziel</small><b>${PACKS[goal].n}</b>${bar(S.taler / PACKS[goal].cost)}<small>noch 🪙 ${fmtN(PACKS[goal].cost - S.taler)}</small></div></div>`;
    h += `<h3>🛒 Pack-Shop</h3><p class="hintp">Je teurer das Pack, desto besser die Spieler und desto öfter Numbered, Auto und Patch. Tippe für alle Chancen.</p>`;
    [0, 1, 2, 3, 4].forEach(g => {
      const ks = Object.keys(PACKS).filter(t => PACKS[t].cost && vtier(PACKS[t].cost) === g).sort((a, b) => PACKS[a].cost - PACKS[b].cost);
      if (!ks.length) return;
      h += `<h4 class="grp g${g}">${["🪙 Einsteiger", "💰 Ab 10.000", "💎 Ab 50.000", "👑 Ab 100.000", "🐉 Ab 1 Million"][g]}</h4>`;
      ks.forEach(t => {
        const P = PACKS[t], st = pstat(t);
        h += `<div class="row shop t${g}" data-act="pinfo" data-a="${t}">${pkArt(t, "", "sm")}<div class="pd"><b>${P.n}</b><small>${t === "team" ? `5 Spieler der ${TEAM[S.fav].s}, 1× Numbered` : P.d}</small>
          <div class="pchips">${st.pic >= .02 ? `<span class="ich">1/1 ${pctTxt(st.pic)}</span>` : st.paut >= .005 ? `<span class="ich">✍️ Auto+ ${pctTxt(st.paut)}</span>` : ""}${st.pnum >= .05 ? `<span>#️⃣ Numbered+ ${pctTxt(st.pnum)}</span>` : ""}</div></div>
          <button class="buy" data-act="buy" data-a="${t}"${S.taler < P.cost ? " disabled" : ""}>🪙 ${fmtK(P.cost)}</button></div>`;
      });
    });
    const offs = offers(), own = ownIndex();
    h += `<h3>🤝 Händler <small>neue Karten um Mitternacht</small></h3><p class="hintp">Vor allem Spieler, die dir im Album noch fehlen. Preis: doppelter Kartenwert.</p>
      <div class="offers">${offs.map((o, i) => `<div class="offer${o.sold ? " sold" : ""}">${own[o.pi] == null && !o.sold ? '<small class="miss">📒 fehlt dir</small>' : ""}${cardHTML(ckey(o.pi, o.ed))}${o.sold ? `<small>✅ Gekauft</small>` : `<button class="buy" data-act="offer" data-a="${i}"${S.taler < o.price ? " disabled" : ""}>🪙 ${fmtN(o.price)}</button>`}</div>`).join("")}</div>`;
    return h;
  },
  album() {
    const own = ownIndex(), alb = Object.keys(own).length;
    let h = `<div class="albh"><p><b>${alb}</b> / ${PLAYERS.length} Spieler im Album</p>${bar(alb / PLAYERS.length)}
      <div class="medals">${SET_TIERS.map(x => `<span>${x.ico}<b>${setCount(x.k)}</b><small>${x.n}</small></span>`).join("")}</div>
      <p class="hintp">🎟️ <b>${fmtN(S.chips)}</b> Sammler-Chips · Tippe auf ein Team, dann auf einen fehlenden Spieler, um ihn mit Chips zu holen.</p></div>`;
    h += `<div class="albums">${favOrder().map(t => { const T = TEAM[t], o = setProgress(t, SET_TIERS[0], own), done = o >= 11;
      return `<button class="alb${t === S.fav ? " favalb" : ""}${done ? " done" : ""}" data-act="team" data-a="${t}" style="--c1:${T.c1};--c2:${T.c2}"><b>${T.k}</b><small>${esc(T.s)}${t === S.fav ? " ❤️" : ""}</small><div class="meter sm"><i style="width:${o / 11 * 100}%"></i><span>${o} / 11</span></div><em>${medals(t) || "&nbsp;"}</em></button>`; }).join("")}</div>`;
    return h;
  },
  coll() {
    const keys = Object.keys(S.cards), tot = keys.reduce((a, k) => a + copies(k), 0), dk = bulkDupKeys();
    const dn = dk.reduce((a, k) => a + S.cards[k].n, 0), dc = dk.reduce((a, k) => a + S.cards[k].n * CHIPS_PER[ced(k)], 0);
    let h = `<div class="collh"><p><b>${fmtN(tot)}</b><small>Karten</small></p><p><b>${keys.length}</b><small>verschiedene</small></p><p><b>🎟️ ${fmtN(S.chips)}</b><small>Chips</small></p></div>`;
    if (dn) h += `<button class="big sec" data-act="trade">♻️ ${dn} doppelte Basis-/Glanz-Karten → ${fmtN(dc)} Chips</button>`;
    const F = [["all", "Alle"], ["rich", "💰 10.000+"], ["spec", "✨ Glanz+"], ["dup", "×2 Doppelte"], ["new", "🆕 Heute"]];
    h += `<div class="chips">${F.map(([k, n]) => `<button class="${CF.f === k ? "on" : ""}" data-act="cf" data-a="${k}">${n}</button>`).join("")}</div>
      <div class="chips">${[["", "Alle Editionen"]].concat(Object.keys(ED).map(e => [e, ED[e].n])).map(([e, n]) => `<button class="${CF.ed === e ? "on" : ""}" data-act="ced" data-a="${e}">${n}</button>`).join("")}</div>
      <div class="selr"><select data-chg="team"><option value="">Alle Teams</option>${favOrder().map(t => `<option value="${t}"${CF.team === t ? " selected" : ""}>${t === S.fav ? "❤️ " : ""}${esc(TEAM[t].n)}</option>`).join("")}</select>
      <select data-chg="sort">${[["val", "Wert"], ["ovr", "Rating"], ["new", "Neueste"], ["team", "Team"]].map(([k, n]) => `<option value="${k}"${CF.sort === k ? " selected" : ""}>Nach ${n}</option>`).join("")}</select></div>`;
    const ks = keys.filter(k => {
      const ed = ced(k), p = PLAYERS[cpi(k)];
      if (CF.ed && ed !== CF.ed) return false;
      if (CF.team && p.t !== CF.team) return false;
      if (CF.f === "rich") return cardWorth(k) >= 1e4;
      if (CF.f === "spec") return ED[ed].o >= 1;
      if (CF.f === "dup") return S.cards[k].n > 0;
      if (CF.f === "new") return now() - S.cards[k].ts < 24 * H;
      return true;
    });
    const SORT = {val:(a, b) => cardWorth(b) - cardWorth(a), ovr:(a, b) => cardOvr(b) - cardOvr(a), new:(a, b) => S.cards[b].ts - S.cards[a].ts, team:(a, b) => PLAYERS[cpi(a)].t.localeCompare(PLAYERS[cpi(b)].t) || cardOvr(b) - cardOvr(a)};
    ks.sort(SORT[CF.sort]);
    h += `<p class="hintp">${ks.length} Karten${ks.length ? ` · zusammen 🪙 ${fmtN(ks.reduce((a, k) => a + cardWorth(k) * copies(k), 0))}` : ""} · Tippe auf eine Karte</p>`;
    h += `<div class="cgrid">${ks.slice(0, CF.n).map(k => cardHTML(k, {act:"card", count:true})).join("")}</div>`;
    if (ks.length > CF.n) h += `<button class="ghost" data-act="more">${ks.length - CF.n} weitere zeigen</button>`;
    if (!keys.length) h += tip("Noch keine Karten – ab zu den Packs!");
    return h;
  },
  goals() {
    let h = "";
    const need = xpNeed(S.lvl), r = lvlReward(S.lvl + 1);
    h += `<div class="lvlc"><div class="lvring big" style="--p:${S.xp / need * 100}%"><b>${S.lvl}</b></div><div><small>Sammler-Level</small><h2>${lvlTitle(S.lvl)}</h2>${bar(S.xp / need)}<small>${fmtN(S.xp)} / ${fmtN(need)} XP · nächstes Level: 🪙 ${fmtN(r.tal)}${r.pk ? ` + ${PACKS[r.pk].ico} ${PACKS[r.pk].n}` : ""}</small></div></div>
      <p class="hintp">XP gibt es für jede Karte – neue Spieler und seltene Editionen bringen am meisten. Alle 5 Level gibt es ein Pack.</p>`;
    const a = advState();
    if (a.on) {
      h += `<h3>🎄 Adventskalender <small>${Object.keys(S.adv.o).length} / 24 offen</small></h3><p class="hintp">${a.day >= 24 ? "Frohe Weihnachten! Verpasste Türchen kannst du noch bis 6. Januar öffnen." : `Heute ist der ${a.day}. Dezember – verpasste Türchen kannst du nachholen.`}</p>
        <div class="doors">${DOOR_ORDER.map(n => { const D = DOORS[n], o = S.adv.o[n], can = doorOpenable(n);
          return `<button class="door${o ? " open" : can ? " ready" : ""}${n === 24 ? " big24" : ""}" data-act="door" data-a="${n}">${o ? `<span>${D.ico}</span><small>${n}.</small>` : `<b>${n}</b>${can ? "" : "<i>🔒</i>"}`}</button>`; }).join("")}</div>`;
    }
    const done = giftReady() ? S.gift.streak % 7 : (S.gift.streak - 1) % 7 + 1;
    h += `<h3>🎁 Tagesgeschenk</h3><button class="gift${giftReady() ? "" : " done"}" data-act="gift"${giftReady() ? "" : " disabled"}>${giftReady() ? "🎁 Jetzt abholen" : "✅ Heute schon abgeholt"} <small>Serie ${S.gift.streak} · Rekord ${S.gift.best}</small></button>
      <div class="gstrip">${GIFT.map((g, i) => `<span class="${i < done ? "ok" : ""}"><small>Tag ${i + 1}</small>${g.tal ? fmtK(g.tal) : PACKS[g.pk].ico}</span>`).join("")}</div>
      <p class="hintp">Jeden Tag abholen – sonst fängt die Serie von vorn an.</p>`;
    h += misHTML();
    const dn = ACH.filter(x => S.ach[x.k]).length;
    h += `<h3>🏅 Erfolge <small>${dn} / ${ACH.length}</small></h3><div class="achs">${ACH.map(x => `<div class="ach${S.ach[x.k] ? " ok" : ""}"><span>${S.ach[x.k] ? "🏅" : "🔒"}</span><div><b>${x.n}</b><small>${x.d}</small></div><em>${S.ach[x.k] ? "✓" : "+" + fmtK(x.r)}</em></div>`).join("")}</div>`;
    const st = S.st;
    h += `<h3>📈 Statistik</h3><div class="stats"><p>Packs<b>${fmtN(st.packs)}</b></p><p>Karten gezogen<b>${fmtN(st.cards)}</b></p><p>Ausgegeben<b>${fmtK(st.spent)}</b></p><p>Mit Chips geholt<b>${st.crafted}</b></p><p>Getauscht<b>${fmtN(st.traded)}</b></p><p>Beste Karte<b>${st.best ? fmtK(st.best) : "–"}</b></p></div>`;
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
  while (FX.length) {
    const f = FX.shift();
    if (f.t === "lvl") { celebrate(`<small>Sammler-Level</small><b class="cbn">${f.l}</b><h2>${lvlTitle(f.l)}</h2><p>+${fmtN(f.r.tal)} Taler${f.r.pk ? ` + ${PACKS[f.r.pk].ico} ${PACKS[f.r.pk].n}` : ""}</p>`, "lv"); snd("win"); confetti(40); }
    if (f.t === "set") { celebrate(`<small>Team-Set komplett!</small>${badge(f.team, "big")}<h2>${f.tier.ico} ${TEAM[f.team].s} · ${f.tier.n}</h2><p>+${fmtN(f.tal)} Taler${f.tier.pk ? ` + ${PACKS[f.tier.pk].ico} ${PACKS[f.tier.pk].n}` : ""}</p>`, "set"); snd("icon"); confetti(90); vib([50, 40, 120]); }
    if (f.t === "ach") { toast(`🏅 Erfolg: <b>${esc(f.a.n)}</b> · +${fmtN(f.a.r)} Taler`, "acht", 3500); snd("coin"); }
    if (f.t === "mis") toast(`✅ Aufgabe geschafft: ${esc(f.m.n)} · +${fmtN(f.m.r)}`, "", 3000);
    if (f.t === "misall") { toast(`🎉 Alle Tagesaufgaben! ${PACKS[MISSION_BONUS].ico} ${PACKS[MISSION_BONUS].n} geschenkt`, "acht", 3500); confetti(40); }
  }
}

/* ---------- Pack-Info & Kauf ---------- */
function packInfo(t) {
  const P = PACKS[t], st = pstat(t), g0 = P.cnt - P.g.length, ge = P.ge || [];
  const eds = Object.entries(P.ew), es = eds.reduce((a, [, w]) => a + w, 0);
  modal(`<div class="pinfoh">${pkArt(t)}<div><h2>${P.n}</h2><p class="hintp">${t === "team" ? `${P.cnt} Spieler der ${TEAM[S.fav].s}` : P.d}</p>${P.cost ? `<b class="price">🪙 ${fmtN(P.cost)}</b>` : "<b class='price'>Nur als Geschenk</b>"}</div></div>
    <div class="pstats"><p>Ø Rating<b>${Math.round(st.avg)}</b></p><p>Mindest-Rating<b>${P.lo}+</b></p><p>Bestes möglich<b>${st.top}</b></p>
      <p>Numbered oder besser<b>${pctTxt(st.pnum)}</b></p><p>Auto oder Patch<b>${pctTxt(st.paut)}</b></p><p>1/1 je Pack<b>${pctTxt(st.pic)}</b></p></div>
    <h4>Chance auf eine Karte im Wert von …</h4><div class="vtrow">${[1, 2, 3, 4].map(i => `<span class="v${i}">${["", "10.000+", "50.000+", "100.000+", "1 Million+"][i]}<b>${pctTxt(st.vt[i])}</b></span>`).join("")}</div>
    <h4>Inhalt</h4><ul class="plist">${Array.from({length:P.cnt}, (_, i) => { const e = i >= P.cnt - ge.length ? ge[i - P.cnt + ge.length] : null; return `<li>Karte ${i + 1}: ${i >= g0 ? `<b>garantiert ${P.g[i - g0]}+</b>` : `${P.lo}+`}${e ? ` · <b class="ed-${e}">mindestens ${ED[e].n}</b>` : ""}</li>`; }).join("")}</ul>
    <h4>Editionen je Karte</h4><div class="edrow">${eds.map(([e, w]) => `<span class="ed-${e}">${ED[e].n} <b>${(Math.round(w / es * 1000) / 10).toLocaleString("de-DE")} %</b></span>`).join("")}</div>
    <p class="hintp">Basis-Karten sind häufig, die Stars kommen selten – erst recht als Numbered (/99), Auto (/49), Patch (/25), Auto-Patch (/10) oder 1/1. Jedes Pack ohne Autogramm füllt deinen 🍀 Glücksbalken.</p>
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
  // Einzeln aufgedeckt: alles ab 10.000, jede Sonder-Edition ab Numbered und besondere Nummern
  const worth = c => cardWorth(c.k);
  const star = c => worth(c) >= VT[0] || ED[c.ed].o >= 2 || c.special;
  const rich = res.filter(star).sort((a, b) => worth(a) - worth(b));
  const cheap = res.filter(c => !star(c));
  const show = rich.length ? rich : [res.slice().sort((a, b) => worth(b) - worth(a))[0]];
  const newN = res.filter(c => c.newP).length;
  let idx = -1, opened = false, ready = false, sx = null, walking = 0, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const m = modal(`<div class="popen pt${pt}"><div class="pstage"><div class="prays"></div><div class="pk3d t${pt}" style="--c1:${c1};--c2:${c2}"><div class="ptear"></div><span>${P.ico}</span><b>${P.n}</b>${pt ? `<em>${VT_NAME[pt]}</em>` : ""}<small>👆 Wischen oder tippen</small></div>${res.pity ? '<div class="pity">🍀 Glücksbalken voll – Autogramm garantiert!</div>' : ""}</div>
    <div class="pcount"></div><div class="pstack"></div><div class="pinfo"></div><div class="pdone" style="display:none"></div></div>`, `packm nox pm${pt}`);
  HOLD_FX = true; m._end = stop;
  const pk = $(".pk3d", m), stack = $(".pstack", m), info = $(".pinfo", m), box = $(".mbox", m);
  const reveal = () => {
    stop(); walking = 0;
    const c = show[idx], ed = c.ed, v = worth(c), ct = vtier(v), boost = ct || (ED[ed].o >= 3 ? 2 : ED[ed].o >= 2 ? 1 : 0);
    stack.innerHTML = `<div class="pcard e-${ed} ct${ct}">${ct >= 3 ? '<div class="crays"></div>' : ""}${cardHTML(c.k, {cls:"cbig", isNew:c.newP, sn:c.sn})}<div class="pval v${ct}">🪙 <span class="pv">0</span></div>${ct ? `<div class="pban b${ct}">${TIER_TXT[ct]}</div>` : c.special ? `<div class="pban b1">★ Besondere Nummer ${c.sn}/${ED[ed].run}!</div>` : ED[ed].o >= 2 ? `<div class="pban b1">${ED[ed].n} · Nr. ${c.sn}/${ED[ed].run}</div>` : ""}</div>`;
    countUp($(".pval .pv", stack), v, 600 + ct * 350);
    info.innerHTML = `<p>${c.newP ? "📒 <b>Neu im Album!</b>" : c.dup ? "Hast du schon – wird zu Chips" : "✨ <b>Neue Edition!</b>"}${show.length > 1 ? ` · ${idx + 1} von ${show.length}` : ""}</p><small>${idx + 1 < show.length ? "Tippen für die nächste" : "Tippen für die Übersicht"}</small>`;
    if (ct >= 4) { snd("icon"); later(() => snd("win"), 500); vib([60, 40, 60, 40, 200, 60, 300]); shake(box, "shake2"); fireworks(); confetti(120); later(() => confetti(80), 900); }
    else if (ct === 3) { snd("icon"); vib([40, 60, 40, 60, 120]); shake(box); confetti(70); }
    else if (boost >= 2) { snd("rare"); vib([30, 40, 80]); confetti(30); }
    else if (boost === 1) { snd("rare"); vib([20, 30, 40]); }
    else snd("flip");
  };
  // Walkout ab 50.000 Wert: erst Position, dann Team, dann die Karte. Ab 1 Million mit Countdown.
  const next = () => {
    if (walking) { reveal(); return; }
    idx++;
    if (idx >= show.length) { summary(); return; }
    const c = show[idx], p = PLAYERS[c.pi], T = TEAM[p.t], ct = vtier(worth(c));
    if (ct < 2) { reveal(); return; }
    walking = 1;
    stack.innerHTML = `<div class="walk w${ct}" style="--c1:${T.c1};--c2:${T.c2}"><div class="rays"></div>${ct >= 4 ? '<div class="wcd">3</div>' : ""}<div class="wst">${"⭐".repeat(ct - 1)}</div><div class="wpos">${p.sl}</div><div class="wteam"></div><small>Tippen zum Aufdecken</small></div>`;
    info.innerHTML = `<p>${ct >= 4 ? "🐉 Halt dich fest …" : ct === 3 ? "👑 Da kommt etwas ganz Großes …" : "💎 Walkout!"}</p>`;
    snd("whistle"); vib([30, 80, 30]);
    const d0 = ct >= 4 ? 1800 : 0, step = ct >= 3 ? 1100 : 900;
    if (ct >= 4) { const cd = $(".wcd", stack); [2, 1].forEach((n, i) => later(() => { if (cd) { cd.textContent = n; shake(cd, "pop2"); } tone(440 + (i + 1) * 220, .25, "square", .05); }, 600 * (i + 1))); later(() => { if (cd) cd.remove(); }, 1800); tone(440, .25, "square", .05); }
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
    const n = pt >= 3 ? 3 : 2, gap = pt >= 4 ? 650 : 450, pc = $(".pcount", m);
    for (let i = 0; i < n; i++) later(() => { shake(pk, "jolt"); tone(300 + i * 180, .18, "square", .05); vib(20 + i * 20); if (pt >= 4 && pc) { pc.textContent = n - i; shake(pc, "pop2"); } }, i * gap);
    later(() => { if (pc) pc.textContent = ""; tearIt(); }, n * gap + 150);
  };
  pk.addEventListener("pointerdown", e => { sx = e.clientX; });
  pk.addEventListener("pointermove", e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) doOpen(); });
  pk.addEventListener("click", doOpen);
  stack.addEventListener("click", () => { if (ready) next(); });
  const summary = () => {
    stop(); stack.innerHTML = ""; info.innerHTML = ""; ready = false;
    const tv = res.reduce((a, c) => a + worth(c), 0), cv = cheap.reduce((a, c) => a + worth(c), 0);
    const d = $(".pdone", m); d.style.display = "";
    const nw = res.filter(c => c.newP).sort((a, b) => worth(b) - worth(a));
    d.innerHTML = `<h3>${P.ico} ${P.n}</h3><p class="center hintp">Gesamtwert <b class="tvv v${vtier(tv)}">🪙 ${fmtN(tv)}</b> · ⭐ +${res.xp} XP</p>
      ${newN ? `<div class="stick"><b>📒 ${newN === 1 ? "1 neuer Spieler" : newN + " neue Spieler"} im Album!</b><div>${nw.map((c, i) => `<span style="animation-delay:${i * .15}s">${badge(PLAYERS[c.pi].t)} ${esc(lastName(PLAYERS[c.pi].n))}</span>`).join("")}</div></div>` : `<p class="center hintp">Keine neuen Spieler dabei – Doppelte tauschst du in der Sammlung gegen Chips.</p>`}
      ${rich.length ? `<h4>✨ Highlights</h4><div class="cgrid">${rich.slice().reverse().map(c => cardHTML(c.k, {isNew:c.newP, sn:c.sn})).join("")}</div>` : ""}
      ${cheap.length ? `<details class="cheap"${rich.length ? "" : " open"}><summary>${cheap.length} weitere Karten · zusammen 🪙 ${fmtN(cv)}</summary><div class="cgrid">${cheap.map(c => cardHTML(c.k, {isNew:c.newP, dup:c.dup})).join("")}</div></details>` : ""}
      <div class="luck sm${S.luck >= 100 ? " full" : ""}"><div><b>🍀 Glücksbalken ${Math.round(S.luck)} %</b><small>${res.some(c => ED[c.ed].o >= 3) ? "Autogramm gezogen – der Balken startet neu." : S.luck >= 100 ? "Voll! Im nächsten Pack ist ein Autogramm garantiert." : "Füllt sich mit jedem Pack ohne Autogramm."}</small></div>${bar(S.luck / 100)}</div>
      <div class="row2">${packAvail(type) ? `<button class="buy" data-act="open" data-a="${type}">Noch eins öffnen (${packAvail(type)})</button>` : ""}${newN ? `<button data-act="albumgo">📒 Album</button>` : ""}<button data-act="close">Fertig</button></div>`;
    $(".mbox", m).scrollTop = 0;
    HOLD_FX = false; flushFX();
    if (newN) snd("stick");
  };
}

/* ---------- Album: Teamseite & Spieler ---------- */
function teamModal(t) {
  const T = TEAM[t], own = ownIndex(), pl = TEAM_PL[t].slice().sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr);
  modal(`<div class="teamh" style="--c1:${T.c1};--c2:${T.c2}">${badge(t, "big")}<div><h2>${esc(T.n)}${t === S.fav ? " ❤️" : ""}</h2><small>${T.div} · ${setProgress(t, SET_TIERS[0], own)} / 11 Spieler</small></div></div>
    <div class="tiers">${SET_TIERS.map(x => { const p = setProgress(t, x, own), ok = S.sets[setKey(t, x.k)]; return `<div class="tier${ok ? " ok" : ""}"><span>${x.ico}</span><div><b>${x.n}</b><small>${x.d}</small>${bar(p / 11)}</div><em>${ok ? "✓" : `${p}/11<small>+${fmtK(t === S.fav ? x.rf : x.r)}${x.pk ? " " + PACKS[x.pk].ico : ""}</small>`}</em></div>`; }).join("")}</div>
    <div class="cgrid slots">${pl.map(pi => { const k = bestKey(pi), rb = RAINBOW.map(e => `<i class="${S.cards[ckey(pi, e)] ? "on ed-" + e : ""}"></i>`).join("");
      return `<div class="slot11">${k ? cardHTML(k, {act:"player", a:pi}) : ghostHTML(pi, "", {act:"player", a:pi})}<div class="rbd">${rb}${S.cards[ckey(pi, "i")] ? "<b>1/1</b>" : ""}</div></div>`; }).join("")}</div>
    <p class="hintp">Die Punkte unter jedem Spieler zeigen seine Editionen: Basis, Glanz, Numbered, Auto, Patch, Auto-Patch. Alle sechs = 🌈 Regenbogen! Tippe auf einen Spieler für alle Editionen.</p>`, "albm");
}
function playerModal(pi) {
  const p = PLAYERS[pi], T = TEAM[p.t], rb = rainbowOf(pi);
  modal(`<div class="teamh" style="--c1:${T.c1};--c2:${T.c2}">${badge(p.t, "big")}<div><h2>${esc(p.n)}</h2><small>${T.s} · ${p.sl} · Klasse ${"★".repeat(p.ti)}${"☆".repeat(5 - p.ti)}</small></div></div>
    <div class="rbbar"><b>🌈 Regenbogen ${rb} / ${RAINBOW.length}</b>${bar(rb / RAINBOW.length, "rb")}</div>
    <div class="cgrid edg">${Object.keys(ED).map(e => { const k = ckey(pi, e);
      if (S.cards[k]) return `<div class="edc">${cardHTML(k, {act:"card", count:true})}</div>`;
      const cr = CRAFT_EDS.includes(e), cost = cr ? craftCost(pi, e) : 0;
      return `<div class="edc">${ghostHTML(pi, e)}${cr ? `<button class="buy" data-act="craft" data-a="${pi}" data-b="${e}"${S.chips < cost ? " disabled" : ""}>🎟️ ${fmtN(cost)} Chips</button>` : `<small>nur aus Packs</small>`}</div>`; }).join("")}</div>
    <p class="hintp">🎟️ Du hast ${fmtN(S.chips)} Sammler-Chips. Basis und Glanz kannst du mit Chips holen, alles darüber gibt es nur aus Packs.</p>`, "albm");
}

/* ---------- Karten-Detail mit 3D-Neigung ---------- */
function cardModal(k) {
  const c = S.cards[k]; if (!c) return;
  const pi = cpi(k), p = PLAYERS[pi], ed = ced(k), E = ED[ed], v = cardWorth(k), sh = S.show.includes(k);
  const ss = (c.ss || []).slice().sort((a, b) => a - b);
  const m = modal(`<div class="tiltw"><div class="tilt">${cardHTML(k, {cls:"cbig"})}<div class="tglare"></div></div></div>
    <div class="cinfo"><p><b>${esc(p.n)}</b> · ${TEAM[p.t].s} · ${p.sl}</p>
      <p>${E.n}${E.run ? ` · Auflage ${E.run}` : ""} · Rating ${cardOvr(k)} · Wert <b>🪙 ${fmtN(v)}</b></p>${specialSerial(k) ? "<p class='spl'>★ Besondere Nummer: +50 % Wert</p>" : ""}
      ${ss.length ? `<p class="hintp">Deine Nummern: ${ss.map(x => `<span class="sn${isSpecialSn(ed, x) ? " sp" : ""}">${x}/${E.run}</span>`).join(" ")}</p>` : ""}
      <p class="hintp">${copies(k)}× im Besitz · zuerst gezogen am ${new Date(c.ts).toLocaleDateString("de-DE")}</p></div>
    <div class="cbtns"><button class="${sh ? "on" : ""}" data-act="show" data-a="${k}">⭐ ${sh ? "Aus der Vitrine" : "In die Vitrine"}</button>
      <button data-act="player" data-a="${pi}">🌈 Alle Editionen</button>
      ${c.n > 0 && CHIPS_PER[ed] ? `<button data-act="tradeone" data-a="${k}">♻️ ${c.n} Doppelte → ${fmtN(c.n * CHIPS_PER[ed])} Chips</button>` : ""}
      ${c.n > 0 ? `<button data-act="selldup" data-a="${k}">💰 ${c.n} Doppelte verkaufen · ${fmtN(sellPrice(k) * c.n)}</button>` : ""}
      <button class="danger" data-act="sell" data-a="${k}">Verkaufen · 🪙 ${fmtN(sellPrice(k) * copies(k))}</button></div>`, "cardm");
  const w = $(".tiltw", m), t = $(".tilt", m);
  const move = (x, y) => { const r = w.getBoundingClientRect(), dx = (x - r.left) / r.width - .5, dy = (y - r.top) / r.height - .5;
    t.style.setProperty("--rx", (-dy * 22) + "deg"); t.style.setProperty("--ry", (dx * 26) + "deg"); t.style.setProperty("--gx", (dx + .5) * 100 + "%"); t.style.setProperty("--gy", (dy + .5) * 100 + "%"); };
  w.addEventListener("pointermove", e => move(e.clientX, e.clientY));
  w.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
  snd("flip");
}

/* ---------- Kalender ---------- */
function doorClick(n) {
  if (!doorOpenable(n)) { if (!S.adv.o[n]) toast(`Türchen ${n} geht am ${n}. Dezember auf.`); return; }
  const r = openDoor(n); if (!r) return;
  const D = DOORS[n];
  snd("rare"); confetti(n === 24 ? 120 : 40); vib([30, 40, 60]);
  modal(`<div class="doorr"><div class="dico">${D.ico}</div><h2>Türchen ${n}${D.n ? ` · ${D.n}` : ""}</h2>
    ${r.tal ? `<p class="big2">🪙 +${fmtN(r.tal)} Taler</p>` : ""}
    ${r.packs.length ? `<div class="pkrow c">${r.packs.map(([t, c]) => `<div class="pkbtn">${pkArt(t, `<b>${c}×</b>`)}<small>${PACKS[t].n}</small></div>`).join("")}</div>` : ""}
    ${r.cards.length ? `<div class="cgrid c1">${r.cards.map(c => cardHTML(c.k, {isNew:c.newP, sn:c.sn})).join("")}</div>` : ""}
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
    <p><b>📒 Das Ziel:</b> Sammle alle ${PLAYERS.length} Spieler der 32 NFL-Teams. Jede Karte, die du ziehst, klebt sich von selbst ins Album.</p>
    <p><b>🎁 Packs:</b> Alle ${FREE_PACK_H} Stunden ein Gratis-Pack (bis zu ${FREE_MAX} gespeichert). Dazu Tagesgeschenk, Tagesaufgaben, Level-Belohnungen und im Dezember der Adventskalender. Im Shop gibt es Packs von 2.500 Taler bis 1 Million.</p>
    <p><b>✨ Editionen:</b> Basis, Glanz, Numbered (/99), Auto mit Unterschrift (/49), Patch mit Trikot-Stück (/25), Auto-Patch (/10) und das Einzelstück 1/1. Jede nummerierte Karte hat ihre eigene Nummer. Die Nummer 1 und die letzte Nummer sind besonders: +50 % Wert.</p>
    <p><b>🥉🥈🥇💎 Team-Sets:</b> Jedes Team hat 4 Stufen: Bronze (alle 11), Silber (alle in Glanz oder besser), Gold (alle Numbered oder besser), Diamant (alle mit Autogramm oder besser). Dein Lieblingsteam bringt am meisten.</p>
    <p><b>🌈 Regenbogen:</b> Ein Spieler in allen 6 Editionen von Basis bis Auto-Patch.</p>
    <p><b>🎟️ Sammler-Chips:</b> Doppelte Karten tauschst du gegen Chips. Damit holst du dir gezielt fehlende Basis- und Glanz-Karten – so bleibt kein Album ewig unvollständig.</p>
    <p><b>🍀 Glücksbalken:</b> Jedes Pack ohne Autogramm füllt ihn. Ist er voll, ist im nächsten Pack ein Autogramm oder besser garantiert.</p>
    <p><b>⭐ Sammler-Level:</b> Jede Karte bringt XP. Jedes Level bringt Taler, alle 5 Level ein Pack.</p>
    <p><b>🤝 Händler:</b> Jeden Tag 5 Karten zum Kaufen, vor allem Spieler, die dir noch fehlen.</p>
    <p class="hintp">Fan-Projekt ohne offizielle Logos. Ratings, Werte und Editionen sind erfunden.</p></div>`);
}

/* ---------- Aktionen ---------- */
const ACT = {
  tab(t) { closeModal(true); TAB = t; render(true); $("#view").scrollTop = 0; },
  albumgo() { ACT.tab("album"); },
  gift() { const g = claimGift(); if (g) { snd("coin"); confetti(); toast(`🎁 Tag ${g.streak}: ${g.r.tal ? fmtN(g.r.tal) + " Taler" : PACKS[g.r.pk].ico + " " + PACKS[g.r.pk].n}`); } render(true); },
  open(t) { packOpen(t); },
  buy(t) { buyAsk(t); },
  buyok(t) { closeModal(true); if (buyPack(t)) { snd("coin"); packOpen(t); } render(true); },
  pinfo(t) { packInfo(t); },
  offer(i) { const r = buyOffer(+i); if (r) { snd("rare"); confetti(30); toast(`🤝 ${esc(PLAYERS[r.pi].n)} gekauft${r.newP ? " · neu im Album!" : ""}`); } render(true); },
  team(t) { teamModal(t); },
  player(pi) { playerModal(+pi); },
  card(k) { cardModal(k); },
  craft(pi, ed) { const r = craft(+pi, ed); if (r) { snd("stick"); confetti(30); toast(`🎟️ ${esc(PLAYERS[r.pi].n)} (${ED[ed].n}) geholt!`); playerModal(+pi); } render(true); },
  show(k) { const on = toggleShow(k); snd("tap"); toast(on ? "⭐ In der Vitrine" : "Aus der Vitrine genommen"); cardModal(k); render(true); },
  trade() { const r = tradeAllDups(); if (r.n) { snd("coin"); toast(`♻️ ${r.n} Doppelte → ${fmtN(r.ch)} Chips`); } render(true); },
  tradeone(k) { const ch = tradeDups(k); if (ch) { snd("coin"); toast(`♻️ +${fmtN(ch)} Chips`); } cardModal(k); render(true); },
  selldup(k) { const v = sellDups(k); if (v) { snd("coin"); toast(`💰 +${fmtN(v)} Taler`); } cardModal(k); render(true); },
  sell(k) {
    const p = PLAYERS[cpi(k)], v = sellPrice(k) * copies(k);
    modal(`<h2>Verkaufen?</h2><div class="cgrid c1">${cardHTML(k)}</div><p class="center">${esc(p.n)} (${ED[ced(k)].n}) für <b>🪙 ${fmtN(v)}</b> abgeben? Die Karte verschwindet aus deiner Sammlung${copies(k) === 1 && ownedKeys(cpi(k)).length === 1 ? " – der Spieler bleibt aber im Album eingeklebt" : ""}.</p><button class="big danger" data-act="sellok" data-a="${k}">Ja, verkaufen</button><button class="ghost" data-act="card" data-a="${k}">Doch behalten</button>`);
  },
  sellok(k) { const v = sellCard(k); closeModal(true); if (v) { snd("coin"); toast(`💰 +${fmtN(v)} Taler`); } render(true); },
  cf(f) { CF.f = f; CF.n = 60; render(true); },
  ced(e) { CF.ed = e || ""; CF.n = 60; render(true); },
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
  if (ACT[a]) { e.preventDefault(); ACT[a](b.dataset.a, b.dataset.b); save(); renderTop(); flushFX(); }
});
document.addEventListener("change", e => { const s = e.target.closest("[data-chg]"); if (!s) return; CF[s.dataset.chg] = s.value; CF.n = 60; render(true); });

/* ---------- Start ---------- */
function teamPicker() {
  $("#app").classList.add("pick");
  $("#view").innerHTML = `<div class="intro"><h1>📒 Touchdown-Album</h1><p>Sammle alle ${PLAYERS.length} Spieler der NFL: Packs öffnen, Album füllen, Team-Sets komplett machen und seltene Numbered-, Auto- und Patch-Karten jagen.</p><h3>Wähle dein Lieblingsteam</h3>
    <button class="kc" data-act="pickteam" data-a="KC" style="--c1:${TEAM.KC.c1};--c2:${TEAM.KC.c2}"><b>KC</b><span>Kansas City Chiefs</span><small>👑 Chiefs Kingdom</small></button>
    <div class="tgrid">${TEAMS.map(t => t.k).filter(k => k !== "KC").map(k => `<button data-act="pickteam" data-a="${k}" style="--c1:${TEAM[k].c1};--c2:${TEAM[k].c2}"><b>${k}</b><small>${esc(TEAM[k].s)}</small></button>`).join("")}</div></div>`;
}
function welcome() {
  modal(`<h2>📒 Willkommen im Touchdown-Album!</h2>
    <div class="help"><p>🎁 <b>${FREE_MAX} Gratis-Packs</b> und ein <b>❤️ Team-Pack der ${TEAM[S.fav].s}</b> warten auf dich.</p>
    <p>📒 Jede neue Karte klebt sich von selbst ins Album. Ziel: alle ${PLAYERS.length} Spieler und alle 32 Team-Sets.</p>
    <p>✨ Die seltenen Karten haben Seriennummern, Unterschriften und Trikot-Stücke.</p>
    <p>⏰ Komm öfter vorbei: Alle ${FREE_PACK_H} Stunden ein neues Gratis-Pack, jeden Tag ein Geschenk und neue Aufgaben.</p></div>
    <button class="big" data-act="open" data-a="team">❤️ Team-Pack öffnen</button>`);
}
function boot() {
  if (!S.fav) { teamPicker(); return; }
  $("#app").classList.remove("pick");
  document.documentElement.style.setProperty("--fc1", favTeam().c1); document.documentElement.style.setProperty("--fc2", favTeam().c2);
  TAB = "home"; render(true);
  if (S.imp) {
    const n = S.imp; S.imp = 0; checkAll(); FX.length = 0; save(); render(true);
    modal(`<h2>📒 Willkommen im Touchdown-Album!</h2><p>Dein Spiel ist jetzt ein reines Sammelspiel. <b>${fmtN(n)} Karten</b> und deine Taler aus Dynasty 26 sind schon eingeklebt.</p>
      <div class="help"><p>📒 Fülle das Album mit allen ${PLAYERS.length} Spielern und schaff die Team-Sets 🥉🥈🥇💎.</p><p>🎟️ Doppelte werden zu Chips – damit holst du fehlende Spieler.</p><p>🍀 Der Glücksbalken garantiert dir regelmäßig ein Autogramm.</p><p class="hintp">Das alte Football-Spiel findest du weiter im Menü ☰.</p></div>
      <button class="big" data-act="tab" data-a="album">📒 Album ansehen</button>`);
  }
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
