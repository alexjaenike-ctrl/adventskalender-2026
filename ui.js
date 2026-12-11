/* Kartenkönig – Oberfläche: Ladenszene, Panels, Overlays, Minispiele */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
let TAB = "shop", SUB = {buy:"order", cards:"open", build:"stage"}, FOCUS = null;
let pDown = false, lastPanel = "", lastTick = 0, modalOpen = false;

/* ---------- Ton & Vibration ---------- */
let AC = null;
function tone(f, d, type = "sine", v = .08, when = 0) {
  if (!S.snd) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) { /* kein Ton */ }
}
const SND = {
  cash:() => { tone(1318, .08, "square", .04); tone(1760, .18, "square", .04, .07); },
  bell:() => { tone(880, .3, "triangle", .07); tone(1320, .4, "triangle", .05, .12); },
  alarm:() => { for (let i = 0; i < 3; i++) tone(660 - i * 0, .12, "sawtooth", .05, i * .18); },
  truck:() => { tone(220, .12, "square", .04); tone(196, .2, "square", .04, .12); },
  pop:() => tone(520, .08, "triangle", .07),
  flip:() => tone(760, .05, "triangle", .05),
  rare:() => [660, 880, 1100, 1320].forEach((f, i) => tone(f, .25, "triangle", .06, i * .08)),
  lvl:() => [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, "square", .04, i * .11)),
  bad:() => tone(180, .3, "sawtooth", .05)
};
const snd = k => SND[k] && SND[k]();
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* egal */ } };

/* ---------- Karten-HTML ---------- */
function stars(t) { return "★".repeat(t); }
function cardHTML(c, o = {}) {
  const p = PLAYERS[c.pi], tm = TEAM[p.t], R0 = RAR[c.r];
  const ser = c.ser ? `<i class="ser">${c.ser}/${c.of || R0.of}</i>` : "";
  const gr = c.g ? `<i class="gr">Note ${c.g}</i>` : "";
  return `<div class="card r-${c.r}${o.big ? " big" : ""}${o.cls ? " " + o.cls : ""}" style="--c1:${tm.c1};--c2:${tm.c2}"${o.attr || ""}>
    <div class="cbg"></div><div class="ctop"><b>${tm.k}</b><span>${p.p}</span></div>
    <div class="cimg">${posIco(p.p)}</div>
    <div class="cname">${esc(p.n)}</div><div class="cst">${stars(p.ti)}</div>
    <div class="crar">${R0.n}</div>${ser}${gr}${c.fav ? '<i class="fv">⭐</i>' : ""}
    ${o.val !== false ? `<div class="cval">${fmtE(c.bulk ? TIER_BASE[p.ti] * R0.m : cardVal(c))}</div>` : ""}</div>`;
}
function posIco(p) { return {QB:"🎯", RB:"💨", WR:"🙌", TE:"🧱", OT:"🛡️", OL:"🛡️", DT:"🦍", EDGE:"⚡", LB:"🔨", CB:"🔒", S:"🦅", K:"🦶"}[p] || "🏈"; }

/* ---------- Szene ---------- */
const SC = {};
function shelfPos(i, n) {
  const rows = n > 7 ? 2 : 1, per = Math.ceil(n / rows), r = Math.floor(i / per), j = i % per;
  const w = 74 / per;
  return {x:3 + j * w + w * .06, y:rows === 1 ? 10 : 4 + r * 20, w:w * .88, h:rows === 1 ? 24 : 17};
}
const QPOS = i => ({x:25 + i * 7.2, y:80 + (i % 2) * 3});
const POS = {door:{x:90, y:80}, reg:{x:12, y:80}, vit:{x:16, y:52}, wish:{x:21, y:66}};
const DECO_POS = {lights:null, tree:{x:1, y:33, s:2.4}, snowman:{x:88, y:20, s:1.6}, fire:{x:31, y:41, s:1.7}, bin:{x:70, y:66, s:1.2}, deer:{x:57, y:40, s:2}, tv:{x:86, y:36, s:1.3}, star:{x:40, y:-3, s:1.6}, crib:{x:64, y:40, s:1.5}};
function buildScene() {
  const el = $("#scene");
  el.innerHTML = `<div class="wall"></div><div class="floor"></div><div class="garland"></div>
    <div class="win"><div class="snow"></div><span class="moon">🌙</span></div>
    <div id="shelves"></div><div id="vitrine" data-act="go" data-a="vit"><div class="vglass"></div><div class="vitems"></div><b>Vitrine</b></div>
    <div id="counter" data-act="reg"><div class="reg">🧾</div><b class="qn"></b><span class="lbl">Kasse</span></div>
    <div id="doorEl"><div class="dr"></div><span>🚪</span></div>
    <div id="boxes" data-act="unpack"></div><div id="tables"></div><div id="decos"></div>
    <div id="trash"></div><div id="cust"></div><div id="staffs"></div><div id="fxl"></div>
    <div id="fuse" data-act="power">⚡<b>Sicherung!</b></div><div id="thief" data-act="thief">🥷</div>
    <div id="stageName"></div><div id="otto"></div>`;
  SC.cust = {}; SC.lastStage = 0;
}
function renderScene() {
  const el = $("#scene"), n = S.shelves.length, t = now();
  if (SC.lastStage !== S.stage) { el.className = "scene bg-" + STAGES[S.stage].bg; SC.lastStage = S.stage; }
  const h = new Date().getHours();
  el.classList.toggle("night", h >= 17 || h < 7);
  el.classList.toggle("power", evOn("power"));
  el.classList.toggle("tour", S.tour.end > t);
  $("#stageName").textContent = STAGES[S.stage].n;
  // Regale
  const cap = shelfCapNow();
  let sh = "";
  S.shelves.forEach((s, i) => {
    const p = shelfPos(i, n), f = s.k ? s.q / cap : 0, P = s.k && PROD[s.k];
    const st = !s.k ? "none" : s.q === 0 ? "empty" : f < .25 ? "low" : "";
    const tgt = S.thief && S.thief.sh === i ? " robbed" : "";
    sh += `<div class="shelf ${st}${tgt}" data-act="shelf" data-a="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%${P ? `;--pc:${P.c1}` : ""}">
      ${P ? `<span class="si">${P.ico}</span><span class="sq">${s.q}</span><i class="sf" style="width:${f * 100}%"></i>` : `<span class="si add">＋</span>`}</div>`;
  });
  setHTML("#shelves", sh);
  // Vitrine
  const vs = STAGES[S.stage].vit, ve = $("#vitrine");
  ve.style.display = vs ? "" : "none";
  setHTML("#vitrine .vitems", S.vit.slice(0, 8).map(v => { const c = cardById(v.id); return c ? `<i class="vi r-${c.r}"></i>` : ""; }).join("") + (S.vit.length ? "" : '<em>leer</em>'));
  // Kasse
  const q = queue().length;
  $("#counter .qn").textContent = q ? q : "";
  $("#counter").classList.toggle("busy", q > 0 && !hasCashier());
  // Kartons
  const nb = S.boxes.reduce((a, b) => a + b.n, 0);
  setHTML("#boxes", nb ? S.boxes.slice(0, 4).map((b, i) => `<span class="box" style="--bc:${PROD[b.k].c1}">📦<i>${PROD[b.k].ico}</i></span>`).join("") + (nb > 1 ? `<b>${nb}</b>` : "") : "");
  // Tische
  const tb = U("table");
  setHTML("#tables", tb ? Array.from({length:Math.min(tb, 4)}, (_, i) => `<span class="tbl" style="left:${36 + i * 10}%">🎲</span>`).join("") + (S.tour.end > t ? '<b class="tourOn">Turnier läuft!</b>' : "") : "");
  // Deko
  let dh = "";
  for (const k in DECO_POS) if (S.deco[k] && DECO_POS[k]) { const p = DECO_POS[k], d = DECO.find(x => x.k === k); dh += `<span class="deco d-${k}" style="left:${p.x}%;top:${p.y}%;font-size:${p.s}em">${d.ico}</span>`; }
  setHTML("#decos", dh);
  el.classList.toggle("lit", !!S.deco.lights);
  // Müll
  setHTML("#trash", S.trash.map(tr => `<span class="tr" data-act="trash" data-a="${tr.id}" style="left:${8 + tr.x * 72}%;top:${50 + tr.y * 22}%">${tr.ico}</span>`).join(""));
  // Dieb & Sicherung
  const th = $("#thief");
  if (S.thief) { const p = shelfPos(S.thief.sh, n); th.style.left = (p.x + p.w / 2 - 4) + "%"; th.style.top = (p.y + p.h + 3) + "%"; th.style.display = "block"; }
  else th.style.display = "none";
  $("#fuse").style.display = evOn("power") ? "flex" : "none";
  // Personal
  const sp = [];
  if (hasCashier()) sp.push(`<span class="stf" style="left:3%;top:66%">${S.staff.cash ? "👩‍💼" : "🧝"}</span>`);
  if (S.staff.clean) { const tr = S.trash[0]; sp.push(`<span class="stf mv" style="left:${tr ? 8 + tr.x * 72 - 4 : 48}%;top:${tr ? 50 + tr.y * 22 - 6 : 70}%">🧹</span>`); }
  if (S.staff.fill) { const i = Math.floor(t / 4000) % n, p = shelfPos(i, n); sp.push(`<span class="stf mv" style="left:${p.x}%;top:${p.y + p.h + 2}%">🧑‍🔧</span>`); }
  if (S.staff.sec) sp.push(`<span class="stf" style="left:80%;top:56%">💂</span>`);
  if (S.staff.buy) sp.push(`<span class="stf" style="left:92%;top:42%">👩‍💻</span>`);
  if (S.staff.pro) sp.push(`<span class="stf" style="left:27%;top:47%">🧑‍🏫</span>`);
  setHTML("#staffs", sp.join(""));
  renderCustomers();
  renderOtto();
}
function setHTML(sel, html) { const e = typeof sel === "string" ? $(sel) : sel; if (e && e._h !== html) { e.innerHTML = html; e._h = html; } }
function custTarget(c, qi) {
  const n = S.shelves.length;
  if (c.st === "in" || c.st === "br") {
    if (c.go === "vit") return POS.vit;
    if (c.go === "wish") return POS.wish;
    const p = shelfPos(c.sh, n); return {x:p.x + p.w / 2 - 3 + (c.id % 3 - 1) * 2, y:p.y + p.h + 4 + (c.id % 2) * 3};
  }
  if (c.st === "q") return QPOS(qi);
  if (c.st === "wish") return POS.wish;
  return POS.door;
}
function renderCustomers() {
  const box = $("#cust"), seen = {};
  const q = queue();
  S.cust.forEach(c => {
    seen[c.id] = 1;
    let e = SC.cust[c.id];
    if (!e) {
      e = document.createElement("div"); e.className = "cu"; e.dataset.id = c.id;
      e.innerHTML = `<span class="ce">${c.ico}</span><i class="pat"></i><b class="bb"></b>`;
      e.style.left = POS.door.x + "%"; e.style.top = POS.door.y + "%";
      box.appendChild(e); SC.cust[c.id] = e; void e.offsetWidth;
    }
    const tp = custTarget(c, q.indexOf(c));
    e.style.left = tp.x + "%"; e.style.top = tp.y + "%";
    e.classList.toggle("wish", c.st === "wish");
    e.classList.toggle("vipc", c.ty === "vip" || c.ty === "inv");
    if (c.st === "wish") { e.dataset.act = "wish"; e.dataset.a = c.id; } else delete e.dataset.act;
    const pat = e.querySelector(".pat");
    if ((c.st === "q" || c.st === "wish") && c.pat) {
      const f = clamp(c.t / c.pat, 0, 1);
      pat.style.display = "block"; pat.style.width = (f * 100) + "%"; pat.style.background = f > .5 ? "#3fd47a" : f > .25 ? "#f2c14e" : "#ff4d5e";
    } else pat.style.display = "none";
    if (c.st === "wish") { const b = e.querySelector(".bb"); if (!b.classList.contains("on")) { b.textContent = "🔎 " + c.wish; b.classList.add("on", "keep"); } }
  });
  for (const id in SC.cust) if (!seen[id]) { SC.cust[id].remove(); delete SC.cust[id]; }
}
function bubble(cid, txt) {
  const e = SC.cust[cid]; if (!e) return;
  const b = e.querySelector(".bb"); b.textContent = txt; b.classList.add("on"); b.classList.remove("keep");
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("on"), 1800);
}
function floatTxt(txt, x, y, cls = "") {
  const l = $("#fxl"); if (!l) return;
  const e = document.createElement("div"); e.className = "ft " + cls; e.textContent = txt;
  e.style.left = x + "%"; e.style.top = y + "%"; l.appendChild(e);
  setTimeout(() => e.remove(), 1400);
}
const OTTO = [
  "Hallo, ich bin Opa Otto! Ich schenke dir meinen alten Kartenstand. Tippe auf die Kartons 📦 an der Tür, um sie auszupacken.",
  "Prima! Jetzt tippe auf ein leeres Regal ＋ und räume Ware ein.",
  "Kunden kommen! Wer bezahlen will, stellt sich an die Kasse 🧾 – tippe drauf zum Kassieren.",
  "Läuft! Ware geht aus? Unter 📦 Einkauf bestellst du Nachschub. Bestell jetzt einen Karton.",
  "Tipp: Du kannst Packs auch selbst öffnen und die Karten teuer an Sammler verkaufen. Probier es unter 🃏 Karten!",
  "Und jeden Tag wartet im 🎄 Kalender eine Überraschung. Werde der Kartenkönig der Stadt – viel Glück!"
];
function renderOtto() {
  const o = $("#otto");
  if (S.tut >= OTTO.length) { o.style.display = "none"; return; }
  o.style.display = "flex"; o.classList.toggle("low", S.tut === 1);
  setHTML(o, `<span class="op">👴</span><p>${OTTO[S.tut]}</p>${S.tut >= 4 ? '<button data-act="tutnext">OK</button>' : ""}`);
  $$(".hint").forEach(e => e.classList.remove("hint"));
  const tg = [["#boxes"], [".shelf.none", ".shelf.empty"], ["#counter"], ['[data-tab="buy"]'], ['[data-tab="cards"]'], ['[data-tab="cal"]']][S.tut] || [];
  for (const s of tg) { const e = $(s); if (e) { e.classList.add("hint"); break; } }
}

/* ---------- Kopfzeile & Ereignis ---------- */
function renderTop() {
  $("#money").textContent = fmtE(S.money);
  $("#lvl").textContent = S.lvl;
  $("#xpb").style.width = (S.xp / xpNeed(S.lvl) * 100) + "%";
  const r = rating();
  $("#rate").innerHTML = "★".repeat(Math.round(r)) + '<i>' + "★".repeat(5 - Math.round(r)) + "</i>";
  $("#rank").textContent = "#" + myRank();
  const e = $("#evbar"), t = now();
  if (S.ev && S.ev.end > t) {
    const E = EVENTS[S.ev.k];
    e.style.display = "flex";
    e.dataset.act = S.ev.k === "power" ? "power" : S.ev.k === "offer" ? "offer" : S.ev.k === "hype" ? "go" : "";
    if (S.ev.k === "hype") e.dataset.a = "price:" + S.ev.p;
    setHTML(e, `<span class="ei">${E.ico}</span><div><b>${E.n}</b><small>${esc(evText())}</small></div><span class="et" data-cd="${S.ev.end}"></span>${S.ev.k === "offer" ? '<button data-act="offer">Annehmen</button>' : ""}`);
    e.className = "evbar ev-" + S.ev.k;
  } else e.style.display = "none";
  const tb = $("#todoN"), n = todos().filter(x => x.p <= 4).length;
  tb.textContent = n || ""; tb.style.display = n ? "" : "none";
  $$(".bar-btn[data-act=reg] b").forEach(b => b.textContent = queue().length || "");
  $$("[data-cd]").forEach(x => { x.textContent = fmtT((+x.dataset.cd - t) / 1000); });
}

/* ---------- Panels ---------- */
function renderPanel(force) {
  if (pDown && !force) return;
  const html = PANELS[TAB]();
  if (html !== lastPanel || force) {
    const p = $("#panel"), st = p.scrollTop;
    p.innerHTML = html; lastPanel = html; p.scrollTop = st;
    if (FOCUS) { const f = $(`[data-focus="${FOCUS}"]`); if (f) { f.scrollIntoView({block:"center"}); f.classList.add("flash"); } FOCUS = null; }
  }
  $$(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === TAB));
  $$('[data-tab="cal"] .dot').forEach(d => d.style.display = doorAvail().length ? "" : "none");
}
const subNav = (tab, items) => `<div class="subnav">${items.map(([k, n]) => `<button class="${SUB[tab] === k ? "on" : ""}" data-act="sub" data-a="${tab}" data-b="${k}">${n}</button>`).join("")}</div>`;
const lockTxt = l => `<span class="lock">🔒 ab Level ${l}</span>`;
const PANELS = {
  shop() {
    const L = todos();
    let h = `<h3>⚡ Handlungsbedarf <small>${L.length ? L.length + " Dinge" : "alles erledigt"}</small></h3><div class="todos">`;
    h += L.length ? L.slice(0, 9).map(x => `<button class="todo p${x.p}" data-act="todo" data-a='${esc(JSON.stringify(x))}'><span>${x.ico}</span>${esc(x.txt)}</button>`).join("") : `<p class="calm">☕ Der Laden läuft. Zeit für einen Kakao – oder öffne ein Pack!</p>`;
    h += `</div>`;
    h += questsHTML();
    const m = S.mk;
    h += `<h3>📰 Marktnews heute</h3><div class="news"><p>📈 <b>${PROD[m.up].n}</b>: ${m.nu} – Marktpreis <b class="up">+${Math.round((m.f[m.up] - 1) * 100)} %</b></p><p>📉 <b>${PROD[m.dn].n}</b>: ${m.nd} – <b class="dn">${Math.round((m.f[m.dn] - 1) * 100)} %</b></p></div>`;
    h += `<h3>📒 Ladenbuch</h3><div class="log">${S.log.slice(0, 6).map(l => `<p><i>${new Date(l.t).toLocaleTimeString("de-DE", {hour:"2-digit", minute:"2-digit"})}</i> ${esc(l.txt)}</p>`).join("") || "<p>Noch keine Einträge.</p>"}</div>`;
    return h;
  },
  buy() {
    let h = subNav("buy", [["order", "🛒 Bestellen"], ["price", "🏷️ Preise"], ["lager", "🏚️ Lager"]]);
    if (SUB.buy === "order") {
      if (S.orders.length) h += `<div class="orders">${S.orders.map(o => `<p>🚚 ${o.n}× ${PROD[o.k].n} <span data-cd="${o.eta}"></span></p>`).join("")}</div>`;
      if (buff("sale")) h += `<p class="buffi">🏷️ Rabattwoche: −25 % auf alles</p>`;
      h += `<p class="hintp">Lager: <b>${lagerUsed()} / ${lagerCapNow()}</b> Stück</p>`;
      PRODUCTS.forEach(p => {
        const u = unlocked(p.k), c = cartonCost(p.k), m = mk(p.k), d = S.mk.f[p.k];
        h += `<div class="prod${u ? "" : " locked"}" data-focus="o-${p.k}"><div class="pi" style="--pc:${p.c1};--pc2:${p.c2}">${p.ico}</div>
          <div class="pd"><b>${p.n}</b><small>${p.carton} Stück · EK ${fmtE(ekPrice(p.k))} · Markt ${fmtE(m)} <em class="${d >= 1.05 ? "up" : d <= .95 ? "dn" : ""}">${d >= 1.05 ? "▲" : d <= .95 ? "▼" : ""}</em></small>
          <small>Im Laden: ${stockOf(p.k)}${pendingOf(p.k) ? ` · unterwegs: ${pendingOf(p.k) * p.carton}` : ""}</small></div>
          ${u ? `<div class="pb"><button class="buy" data-act="order" data-a="${p.k}" data-b="1"${S.money < c ? " disabled" : ""}>${fmtE(c)}</button>${S.lvl >= 4 ? `<button class="buy x5" data-act="order" data-a="${p.k}" data-b="5"${S.money < c * 5 ? " disabled" : ""}>5×</button>` : ""}</div>` : lockTxt(p.lvl)}</div>`;
      });
    } else if (SUB.buy === "price") {
      h += `<p class="hintp">Kunden kaufen, wenn dein Preis zu ihrem Gefühl für den Marktpreis passt. Etwas über Markt bringt mehr Gewinn, zu teuer vertreibt Kunden.</p>
        <div class="row"><button data-act="priceall" data-a="1">Alle = Markt</button><button data-act="priceall" data-a="1.1">Alle +10 %</button><button data-act="priceall" data-a="1.2">Alle +20 %</button></div>`;
      PRODUCTS.filter(p => unlocked(p.k)).forEach(p => {
        const pr = S.prices[p.k], m = mk(p.k), f = pr / m, mg = (pr - ekPrice(p.k)) / pr;
        const warn = f > 1.3 ? "Viel zu teuer!" : f > 1.18 ? "Nur für Großzügige" : f < .95 ? "Unter Markt" : "Gut";
        h += `<div class="prod pr" data-focus="p-${p.k}"><div class="pi" style="--pc:${p.c1};--pc2:${p.c2}">${p.ico}</div>
          <div class="pd"><b>${p.n}</b><small>Markt ${fmtE(m)} · EK ${fmtE(ekPrice(p.k))} · Marge ${Math.round(mg * 100)} %</small>
          <small class="pw ${f > 1.18 ? "dn" : f < .95 ? "mid" : "up"}">${warn} (${Math.round(f * 100)} % vom Markt)${S.dear[p.k] >= 2 ? " · 💸 Kunden murren" : ""}</small></div>
          <div class="pst"><button data-act="price" data-a="${p.k}" data-b="-0.05">−</button><b>${fmtE(pr)}</b><button data-act="price" data-a="${p.k}" data-b="0.05">＋</button></div></div>`;
      });
    } else {
      h += `<div class="meter"><i style="width:${lagerUsed() / lagerCapNow() * 100}%"></i><span>Lager ${lagerUsed()} / ${lagerCapNow()}</span></div>`;
      const ks = PRODUCTS.filter(p => S.lager[p.k] > 0);
      h += ks.length ? ks.map(p => `<div class="prod"><div class="pi" style="--pc:${p.c1};--pc2:${p.c2}">${p.ico}</div><div class="pd"><b>${p.n}</b><small>${S.lager[p.k]} im Lager · ${S.shelves.filter(s => s.k === p.k).length} Regal(e)</small></div>
        ${p.kind !== "acc" ? `<button data-act="open" data-a="${p.k}">Öffnen</button>` : ""}</div>`).join("") : `<p class="calm">Das Lager ist leer. Bestell etwas!</p>`;
      if (S.boxes.length) h += `<button class="big" data-act="unpack">📦 Alle Kartons auspacken</button>`;
    }
    return h;
  },
  cards() {
    let h = subNav("cards", [["open", "🎁 Packs öffnen"], ["coll", "🃏 Sammlung"], ["vit", "🖼️ Vitrine"], ["sets", "🏈 Team-Sets"]]);
    if (SUB.cards === "open") {
      h += `<p class="hintp">Jedes Pack aus dem Lager kannst du selbst öffnen. Wertvolle Karten verkaufst du in der Vitrine an Sammler – oft für mehr, als das Pack gekostet hat. Oder auch nicht… 🎲</p>`;
      const ps = PRODUCTS.filter(p => p.kind !== "acc");
      h += ps.map(p => { const n = S.lager[p.k] || 0; return `<div class="prod${n ? "" : " locked"}"><div class="pi" style="--pc:${p.c1};--pc2:${p.c2}">${p.ico}</div><div class="pd"><b>${p.n}</b><small>${n} im Lager · Marktpreis ${fmtE(mk(p.k))}</small></div>${n ? `<button class="buy" data-act="open" data-a="${p.k}">Öffnen</button>` : `<button data-act="go" data-a="order:${p.k}">Kaufen</button>`}</div>`; }).join("");
      h += `<div class="bulk"><b>🗃️ Massenkarten:</b> ${fmtN(bulkCount())} Basis- und Foil-Karten (Wert ${fmtE(bulkValue())})${bulkCount() ? `<button data-act="sellbulk">Für ${fmtE(bulkValue() * .6)} an Händler</button>` : ""}<small>Massenkarten kannst du auch Kunden mit Kartenwunsch geben.</small></div>`;
    } else if (SUB.cards === "coll") {
      const cs = S.cards.slice().sort((a, b) => cardVal(b) - cardVal(a));
      h += `<p class="hintp">${cs.length} Hits · Wert ${fmtE(cs.reduce((a, c) => a + cardVal(c), 0))} · Händler zahlt 60 %${S.vouchers ? ` · 🔬 ${S.vouchers} Gutscheine` : ""}</p>`;
      if (cs.length) h += `<div class="row"><button data-act="sellcheap" data-a="2">Alle unter 2 € verkaufen</button><button data-act="sellcheap" data-a="10">unter 10 €</button></div>`;
      h += `<div class="cgrid">${cs.slice(0, 120).map(c => {
        const iv = inVit(c.id), ig = S.grading.find(g => g.id === c.id);
        if (c.gNew) delete c.gNew;
        return `<div class="cw">${cardHTML(c)}<div class="ca">
          ${ig ? `<small>🔬 <span data-cd="${ig.end}"></span></small>` : `
          ${iv ? `<button data-act="unvit" data-a="${c.id}">Aus Vitrine</button>` : `<button data-act="vit" data-a="${c.id}"${S.vit.length >= STAGES[S.stage].vit ? " disabled" : ""}>Vitrine</button>`}
          ${c.g ? "" : `<button data-act="grade" data-a="${c.id}">${S.vouchers ? "Grading 🎟️" : "Grading " + fmtE(gradeFee(c))}</button>`}
          <button data-act="sell" data-a="${c.id}">${fmtE(cardVal(c) * .6)}</button>
          <button class="fvb" data-act="fav" data-a="${c.id}">${c.fav ? "⭐" : "☆"}</button>`}</div></div>`;
      }).join("") || `<p class="calm">Noch keine Hits. Öffne Packs!</p>`}</div>`;
    } else if (SUB.cards === "vit") {
      const vs = STAGES[S.stage].vit;
      h += `<p class="hintp">Sammler, Investoren und Promis schauen in die Vitrine. Sie zahlen bis etwa ${S.stage >= 5 ? "60" : "40"} % über Kartenwert – aber nicht jeder. Plätze: <b>${S.vit.length} / ${vs}</b></p>`;
      h += `<div class="cgrid">${S.vit.map(v => { const c = cardById(v.id); if (!c) return ""; const f = v.pr / cardVal(c);
        return `<div class="cw">${cardHTML(c)}<div class="ca"><div class="pst"><button data-act="vitp" data-a="${c.id}" data-b="-0.1">−</button><b>${fmtE(v.pr)}</b><button data-act="vitp" data-a="${c.id}" data-b="0.1">＋</button></div><small class="${f > 1.4 ? "dn" : f > 1.15 ? "mid" : "up"}">${Math.round(f * 100)} % vom Wert</small><button data-act="unvit" data-a="${c.id}">Herausnehmen</button></div></div>`; }).join("")}</div>`;
      if (!S.vit.length) h += `<p class="calm">Die Vitrine ist leer. Stell Karten aus der Sammlung hinein.</p>`;
      if (S.cards.length && S.vit.length < vs) h += `<button class="big" data-act="vitbest">✨ Beste Karten einräumen (+25 %)</button>`;
    } else {
      const done = TEAMS.filter(t => teamOwned(t.k) >= 11).length;
      h += `<p class="hintp">Sammle alle 11 Spieler eines Teams (jede Seltenheit zählt) für eine Set-Belohnung von ${fmtE(setReward())}. Komplett: <b>${done} / 32</b></p><div class="sets">`;
      TEAMS.forEach(t => { const o = teamOwned(t.k), ok = o >= 11; h += `<div class="set${ok ? " ok" : ""}" style="--c1:${t.c1};--c2:${t.c2}"><b>${t.k}</b><small>${esc(t.n)}</small><div class="meter sm"><i style="width:${o / 11 * 100}%"></i><span>${o}/11</span></div>${ok && !S.sets[t.k] ? `<button data-act="set" data-a="${t.k}">Abholen</button>` : S.sets[t.k] ? "✅" : ""}</div>`; });
      h += `</div>`;
    }
    return h;
  },
  build() {
    let h = subNav("build", [["stage", "🏬 Laden"], ["staff", "👥 Personal"], ["upg", "🔧 Ausbau"], ["deco", "🎄 Deko"]]);
    if (SUB.build === "stage") {
      const cur = STAGES[S.stage], nx = STAGES[S.stage + 1];
      h += `<div class="stagecard cur"><small>Dein Laden · Stufe ${S.stage}/7</small><b>${cur.n}</b><p>${cur.d}</p><p>${cur.shelves} Regale · ${cur.vit} Vitrinenplätze · ${cur.staff} Angestellte · ${cur.tables} Spieltische · ${regs()} Kasse(n)</p></div>`;
      if (nx) h += `<div class="stagecard"><small>Nächster Umzug</small><b>${nx.n}</b><p>${nx.d}</p><p>${nx.shelves} Regale · ${nx.vit} Vitrine · ${nx.staff} Personal · ${nx.tables} Tische · ${Math.round(nx.spawn / cur.spawn * 100 - 100)} % mehr Kunden</p>
        <p class="${S.lvl >= nx.lvl ? "up" : "dn"}">Level ${nx.lvl} ${S.lvl >= nx.lvl ? "✓" : "(du: " + S.lvl + ")"}</p><div class="meter"><i style="width:${clamp(S.money / nx.cost, 0, 1) * 100}%"></i><span>${fmtE(S.money)} / ${fmtE(nx.cost)}</span></div>
        <button class="big" data-act="move"${canMove() ? "" : " disabled"}>🚚 Umziehen</button></div>`;
      else h += `<div class="stagecard top"><b>👑 Ganz oben!</b><p>Du hast den Kartenpalast. Jetzt fehlt nur noch Platz 1 der Rangliste.</p></div>`;
      if (STAGES[S.stage].tables) h += `<div class="stagecard"><b>🎲 Turnierabend</b><p>${U("table")} Tische · Startgeld ${fmtE(tourFee())} · 2,5 Min. Ansturm von Turnierspielern (sie lieben Hüllen, Toploader und Pro-Packs)</p>${S.tour.end > now() ? `<p>Läuft noch <span data-cd="${S.tour.end}"></span></p>` : tourReady() ? `<button class="big" data-act="tour">Turnier starten</button>` : U("table") ? `<p>Nächstes Turnier in <span data-cd="${S.tour.next}"></span></p>` : "<p>Kauf erst einen Spieltisch unter Ausbau.</p>"}</div>`;
    } else if (SUB.build === "staff") {
      h += `<p class="hintp">Plätze: <b>${staffCount()} / ${staffSlots()}</b> · Löhne: <b>${fmtE(wageMin())}/Min.</b> (laufen auch, wenn du weg bist)</p>`;
      STAFF.forEach(s => {
        const on = S.staff[s.k], c = s.hire * sm(), lk = s.lvl > S.lvl;
        h += `<div class="prod${lk ? " locked" : ""}" data-focus="s-${s.k}"><div class="pi">${s.ico}</div><div class="pd"><b>${s.n} · ${s.job}</b><small>${s.d}</small><small>Lohn ${fmtE(s.wage * STAGES[S.stage].wage)}/Min.</small></div>
        ${lk ? lockTxt(s.lvl) : on ? `<button data-act="fire" data-a="${s.k}">Entlassen</button>` : `<button class="buy" data-act="hire" data-a="${s.k}"${S.money < c || staffCount() >= staffSlots() ? " disabled" : ""}>Einstellen ${fmtE(c)}</button>`}</div>`;
      });
    } else if (SUB.build === "upg") {
      UPG.forEach(u => {
        const l = U(u.k), mx = upgMax(u), lk = u.lvl > S.lvl, c = upgCost(u);
        h += `<div class="prod${lk ? " locked" : ""}"><div class="pi">${u.ico}</div><div class="pd"><b>${u.n} <em>${l}/${u.max}</em></b><small>${u.d}</small><small>Jetzt: ${u.eff(l)}${l < mx ? " → " + u.eff(l + 1) : ""}</small></div>
        ${lk ? lockTxt(u.lvl) : l >= mx ? `<span class="lock">${l >= u.max ? "✅ Max" : "🏬 Größerer Laden nötig"}</span>` : `<button class="buy" data-act="upg" data-a="${u.k}"${S.money < c ? " disabled" : ""}>${fmtE(c)}</button>`}</div>`;
      });
    } else {
      DECO.forEach(d => {
        const on = S.deco[d.k], cal = d.lvl >= 99;
        if (cal && !on) { h += `<div class="prod locked"><div class="pi">🎄</div><div class="pd"><b>???</b><small>Versteckt im Adventskalender</small></div></div>`; return; }
        h += `<div class="prod${d.lvl > S.lvl ? " locked" : ""}"><div class="pi">${d.ico}</div><div class="pd"><b>${d.n}</b><small>${d.d}</small></div>${on ? '<span class="lock">✅ steht</span>' : d.lvl > S.lvl ? lockTxt(d.lvl) : `<button class="buy" data-act="deco" data-a="${d.k}"${S.money < d.cost ? " disabled" : ""}>${fmtE(d.cost)}</button>`}</div>`;
      });
    }
    return h;
  },
  cal() {
    const dec = DEC();
    let h = `<h3>🎄 Adventskalender <small>${dec ? Object.keys(S.doors).length + " / 24 offen" : "ab 1. Dezember"}</small></h3>`;
    if (!dec) h += `<p class="hintp">Ab dem 1. Dezember öffnet sich jeden Tag ein Türchen: Geld, Deko, Personal-Wichtel, seltene Karten, Minispiele und mehr.</p>`;
    else if (dec >= 25) h += `<p class="hintp">Frohe Weihnachten! Alle Türchen sind offen – verpasste kannst du noch bis 6. Januar nachholen.</p>`;
    else h += `<p class="hintp">Heute ist der ${dec}. Dezember. Verpasste Türchen kannst du nachholen!</p>`;
    h += `<div class="doors">`;
    DOOR_ORDER.forEach(n => {
      const D = DOORS[n], o = S.doors[n], can = doorOpenable(n), pend = S.doorGames[n] === 1;
      h += `<button class="door${o ? " open" : can ? " ready" : ""}${pend ? " pend" : ""}${n === 24 ? " big24" : ""}" data-act="door" data-a="${n}">
        ${o ? `<span class="di">${D.ico}</span><small>${esc(D.n)}</small>${pend ? "<em>Spielen!</em>" : ""}` : `<b>${n}</b>${can ? "" : "<i>🔒</i>"}`}</button>`;
    });
    h += `</div>`;
    return h;
  }
};
const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 3, 20, 12, 24, 8, 17, 5, 22, 14, 19];
function questsHTML() {
  let h = `<h3>📅 Heute</h3><div class="quests">`;
  if (giftReady()) h += `<button class="gift" data-act="gift">🎁 Tagesgeschenk abholen<small>Serie: ${S.gift.streak} Tage</small></button>`;
  h += S.quests.list.map((q, i) => `<div class="quest${q.done ? " done" : ""}${q.claimed ? " cl" : ""}"><span>${q.claimed ? "✅" : q.done ? "🎉" : "▫️"}</span><div><b>${esc(questText(q))}</b><div class="meter sm"><i style="width:${q.p / q.g * 100}%"></i><span>${QT[q.k].money ? fmtE(q.p) : fmtN(q.p)} / ${QT[q.k].money ? fmtE(q.g) : fmtN(q.g)}</span></div></div>${q.done && !q.claimed ? `<button data-act="quest" data-a="${i}">+${fmtE(questReward())}</button>` : ""}</div>`).join("");
  h += `<small class="qb">Alle 3 geschafft = Bonus-Packs. Neue Aufgaben um Mitternacht.</small></div>`;
  return h;
}

/* ---------- Modals ---------- */
function modal(html, cls = "") {
  closeModal(true);
  const m = document.createElement("div"); m.id = "modal"; m.className = "modal " + cls;
  m.innerHTML = `<div class="mbox"><button class="mx" data-act="close">✕</button>${html}</div>`;
  document.body.appendChild(m); modalOpen = true;
  requestAnimationFrame(() => m.classList.add("on"));
  return m;
}
function closeModal(now_) {
  const m = $("#modal"); if (!m) return;
  if (m._end) m._end();
  modalOpen = false;
  if (now_) m.remove(); else { m.classList.remove("on"); setTimeout(() => m.remove(), 200); }
}
function shelfModal(i) {
  const s = S.shelves[i];
  let h = `<h2>🗄️ Regal ${i + 1}</h2>`;
  if (s.k) {
    const p = PROD[s.k];
    h += `<p>${p.ico} <b>${p.n}</b>: ${s.q} / ${shelfCapNow()} · Lager: ${S.lager[s.k] || 0}</p>
      <div class="row"><button class="buy" data-act="fill" data-a="${i}"${S.lager[s.k] ? "" : " disabled"}>Auffüllen</button><button data-act="go" data-a="order:${s.k}">Nachbestellen</button></div><h4>Andere Ware einräumen</h4>`;
  } else h += `<p>Was soll in dieses Regal?</p>`;
  const opts = PRODUCTS.filter(p => unlocked(p.k) && p.k !== s.k);
  h += `<div class="opts">${opts.map(p => `<button class="opt${S.lager[p.k] ? "" : " none"}" data-act="setshelf" data-a="${i}" data-b="${p.k}"><span>${p.ico}</span><b>${p.s}</b><small>${S.lager[p.k] || 0} da</small></button>`).join("")}</div>`;
  if (s.k) h += `<button class="ghost" data-act="setshelf" data-a="${i}" data-b="">Regal leeren</button>`;
  modal(h);
}
function wishModal(cid) {
  const c = S.cust.find(x => x.id === cid); if (!c) return;
  const t = c.wish, cs = S.cards.filter(x => PLAYERS[x.pi].t === t && !inGrading(x.id)).sort((a, b) => cardVal(a) - cardVal(b));
  const b = S.bulk[t];
  let h = `<h2>🔎 Kartenwunsch</h2><p>${c.ico} „Hast du eine Karte von den <b>${esc(TEAM[t].n)}</b>? Ich zahle das Doppelte!"</p>`;
  if (b && b[0]) h += `<button class="big" data-act="givewish" data-a="${cid}" data-b="bulk">🗃️ Massenkarte geben (${b[0]} da) → ${fmtE(Math.max(4 * sm(), b[1] / b[0] * 2))}</button>`;
  if (cs.length) h += `<div class="cgrid">${cs.slice(0, 24).map(x => `<div class="cw">${cardHTML(x)}<div class="ca"><button class="buy" data-act="givewish" data-a="${cid}" data-b="${x.id}">→ ${fmtE(Math.max(4 * sm(), cardVal(x) * 2))}</button></div></div>`).join("")}</div>`;
  if (!cs.length && !(b && b[0])) h += `<p class="calm">Leider hast du keine Karte von diesem Team. Öffne mehr Packs!</p>`;
  modal(h);
}
function rankModal() {
  const L = ranking(), me = L.findIndex(x => x.me);
  let h = `<h2>🏆 Rangliste der Stadt</h2><p class="hintp">Nach Gesamtvermögen (Geld, Ware, Karten, Ladenwert). Die Konkurrenz wächst jeden Tag!</p><div class="rank">`;
  h += L.map((x, i) => `<div class="rk${x.me ? " me" : ""}"><b>${i + 1}.</b><span>${x.ico}</span><p>${esc(x.n)}</p><em>${fmtE(x.w)}</em></div>`).join("");
  h += `</div>`;
  if (me > 0) h += `<p class="hintp">Bis ${esc(L[me - 1].n)} fehlen dir <b>${fmtE(L[me - 1].w - L[me].w)}</b>.</p>`;
  else h += `<p class="hintp">👑 Du bist der Kartenkönig der Stadt!</p>`;
  modal(h);
}
function achModal() {
  let h = `<h2>🏅 Erfolge</h2><div class="achs">`;
  h += ACH.map(a => { const s = S.ach[a.k]; return `<div class="ach${s ? " ok" : ""}"><span>${s === 2 ? "🏅" : s ? "🎉" : "🔒"}</span><div><b>${a.n}</b><small>${a.d}</small></div>${s === 1 ? `<button class="buy" data-act="ach" data-a="${a.k}">+${fmtE(a.r)}</button>` : `<em>${fmtE(a.r)}</em>`}</div>`; }).join("");
  modal(h + `</div>`);
}
function menuModal() {
  const st = S.st;
  modal(`<h2>☰ Menü</h2><div class="menu">
    <button data-act="rank">🏆 Rangliste</button><button data-act="achm">🏅 Erfolge</button><button data-act="help">❓ So spielst du</button>
    <button data-act="snd">${S.snd ? "🔊 Ton an" : "🔇 Ton aus"}</button><button data-act="vib">${S.vib ? "📳 Vibration an" : "📴 Vibration aus"}</button>
    <button data-act="export">💾 Spielstand sichern</button><button data-act="import">📥 Spielstand laden</button><button class="danger" data-act="reset">🗑️ Neu anfangen</button></div>
    <h4>📊 Statistik</h4><div class="stats"><p>Verkauft<b>${fmtN(st.sold)}</b></p><p>Umsatz<b>${fmtE(st.rev)}</b></p><p>Kunden<b>${fmtN(st.served)}</b></p><p>Packs geöffnet<b>${fmtN(st.packs)}</b></p><p>Diebe gefasst<b>${fmtN(st.thieves)}</b></p><p>Wünsche erfüllt<b>${fmtN(st.wishes)}</b></p><p>1/1 gezogen<b>${fmtN(st.ones)}</b></p><p>Vermögen<b>${fmtE(netWorth())}</b></p></div>`);
}
function helpModal() {
  modal(`<h2>❓ So wirst du Kartenkönig</h2><div class="help">
    <p><b>1. Einkaufen:</b> Unter 📦 Einkauf bestellst du Kartons. Sie kommen nach kurzer Zeit an der Tür an – tippen zum Auspacken.</p>
    <p><b>2. Regale:</b> Tippe auf ein Regal, um Ware einzuräumen oder nachzufüllen. Leere Regale verärgern Kunden.</p>
    <p><b>3. Preise:</b> Jeder Kunde hat ein Gefühl für den Marktpreis. Leicht darüber = mehr Gewinn, zu teuer = Kunden gehen. Der Markt ändert sich jeden Tag!</p>
    <p><b>4. Kasse:</b> Kunden warten an der Kasse – tippe drauf, bevor sie die Geduld verlieren. Später kassiert Kim für dich.</p>
    <p><b>5. Selbst öffnen:</b> Packs aus dem Lager kannst du selbst öffnen. Hits stellst du in die Vitrine: Sammler zahlen gut. Massenkarten gehen an den Händler oder an Kunden mit Kartenwunsch 🔎.</p>
    <p><b>6. Aufpassen:</b> Diebe 🥷, Müll, Stromausfall, Inspektor, Hype – der Handlungsbedarf zeigt dir, was gerade wichtig ist.</p>
    <p><b>7. Wachsen:</b> Personal, Ausbau, Deko und Umzüge bis zum Kartenpalast. Die Rangliste zeigt, wer der Kartenkönig der Stadt ist.</p>
    <p><b>8. Nebenbei:</b> Der Laden läuft weiter, wenn du weg bist (bis ${offlineCap() / 3600} Std., mehr mit Nachtschicht). Ohne Kassiererin zahlt aber nur ein Teil der Kunden.</p>
    <p><b>🎄 Kalender:</b> 24 Überraschungen: Deko, Wichtel, Minispiele, seltene Karten und am 24. etwas ganz Besonderes.</p>
    <p class="hintp">Alle Läden, Preise und Werte sind erfunden. Es gibt kein echtes Geld und keine Käufe.</p></div>`);
}

/* ---------- Pack öffnen ---------- */
function packOverlay(k) {
  const cards = openPack(k);
  if (!cards) return;
  snd("pop"); vib(20);
  const p = PROD[k], total = cards.reduce((a, c) => a + (c.bulk ? TIER_BASE[PLAYERS[c.pi].ti] * RAR[c.r].m : cardVal(c)), 0);
  const m = modal(`<h2>${p.ico} ${p.n}</h2><p class="hintp">Tippe auf die Karten, um sie umzudrehen.</p><div class="reveal">${cards.map((c, i) => `<div class="flip${HIT(c.r) ? " hit" : ""}" data-i="${i}" style="--d:${i * .04}s"><div class="back" style="--pc:${p.c1};--pc2:${p.c2}">${p.ico}</div><div class="front">${cardHTML(c)}</div></div>`).join("")}</div>
    <div class="psum" style="display:none"><p>Wert der Karten: <b>${fmtE(total)}</b> · Marktpreis Pack: ${fmtE(mk(k))}</p><div class="row">${S.lager[k] ? `<button class="buy" data-act="open" data-a="${k}">Noch eins öffnen (${S.lager[k]})</button>` : ""}<button data-act="go" data-a="coll">Zur Sammlung</button></div></div>
    <button class="big revall" data-act="revall">Alle aufdecken</button>`, "packm");
  m.addEventListener("click", e => { const f = e.target.closest(".flip"); if (f) revealCard(f, cards); });
}
function revealCard(f, cards) {
  if (f.classList.contains("on")) return;
  f.classList.add("on");
  const c = cards[+f.dataset.i];
  if (RAR[c.r].o >= 5) { snd("rare"); vib([30, 40, 60]); f.classList.add("wow"); } else if (HIT(c.r)) { snd("bell"); vib(25); } else snd("flip");
  if ($$(".flip:not(.on)").length === 0) { $(".psum").style.display = ""; $(".revall").style.display = "none"; }
}

/* ---------- Kalender & Minispiele ---------- */
function doorClick(n) {
  if (!doorOpenable(n)) { modal(`<h2>🔒 Türchen ${n}</h2><p>Dieses Türchen öffnet sich am ${n}. Dezember.</p>`); return; }
  if (S.doorGames[n] === 1) { startGame(n); return; }
  if (S.doors[n]) { const D = DOORS[n]; modal(`<h2>${D.ico} ${n}. Dezember</h2><p><b>${esc(D.n)}</b></p><p>${esc(D.d)}</p><p class="hintp">Schon geöffnet.</p>`); return; }
  const r = openDoor(n);
  if (!r) return;
  snd("bell"); vib([20, 30, 20]);
  if (r.game) { startGame(n); return; }
  showReward(n, r);
}
function showReward(n, r) {
  const D = DOORS[n];
  modal(`<div class="dopen"><div class="dico">${D.ico}</div><h2>${n}. Dezember: ${esc(D.n)}</h2><div class="rlines">${r.lines.map(l => `<p>${esc(l)}</p>`).join("")}</div>
    ${r.cards.length ? `<div class="cgrid c1">${r.cards.map(c => cardHTML(c, {big:true})).join("")}</div>` : ""}</div>`, "doorm");
  if (r.cards.some(c => RAR[c.r].o >= 5)) snd("rare");
  confetti();
}
function startGame(n) {
  const g = DOORS[n].game;
  ({catch:gameCatch, quiz:gameQuiz, wheel:gameWheel, snow:gameSnow, wish:gameWish})[g](n);
}
function finishGame(n, score) {
  const r = doorGame(n, score);
  closeModal(true);
  if (r) showReward(n, r);
}
function gameCatch(n) {
  const m = modal(`<h2>🎁 Geschenke fangen</h2><p class="hintp">Zieh den Schlitten. Geschenke = Punkte, Kohle 🪨 = −3.</p><div class="gbox catch"><div class="gsled">🛷</div><b class="gs">0</b><i class="gt">25</i></div><button class="big gstart">Los!</button>`, "gamem");
  const box = $(".gbox", m), sled = $(".gsled", m);
  let x = 50, score = 0, items = [], run = false, t0 = 0, raf = 0;
  const move = e => { const r = box.getBoundingClientRect(); x = clamp((e.clientX - r.left) / r.width * 100, 5, 95); sled.style.left = x + "%"; };
  box.addEventListener("pointermove", move); box.addEventListener("pointerdown", move);
  $(".gstart", m).onclick = () => {
    $(".gstart", m).style.display = "none"; run = true; t0 = performance.now(); let last = t0, acc = 0;
    const loop = tt => {
      if (!run) return;
      const dt = (tt - last) / 1000; last = tt; acc += dt;
      const el = (tt - t0) / 1000;
      if (acc > Math.max(.28, .7 - el * .02)) { acc = 0; const coal = R() < .2; const e = document.createElement("span"); e.className = "gi"; e.textContent = coal ? "🪨" : pick(["🎁", "🎁", "🍬", "⭐", "🧸"]); const it = {e, x:rnd(6, 94), y:-5, v:rnd(28, 44) + el * 1.2, coal}; e.style.left = it.x + "%"; box.appendChild(e); items.push(it); }
      items = items.filter(it => {
        it.y += it.v * dt; it.e.style.top = it.y + "%";
        if (it.y > 82 && it.y < 92 && Math.abs(it.x - x) < 9) { score = Math.max(0, score + (it.coal ? -3 : 1)); snd(it.coal ? "bad" : "flip"); it.e.remove(); $(".gs", m).textContent = score; return false; }
        if (it.y > 100) { it.e.remove(); return false; }
        return true;
      });
      $(".gt", m).textContent = Math.max(0, Math.ceil(25 - el));
      if (el >= 25) { run = false; finishGame(n, score); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  m._end = () => { run = false; cancelAnimationFrame(raf); };
}
function gameQuiz(n) {
  const qs = QUIZ.slice().sort(() => R() - .5).slice(0, 3);
  let i = 0, score = 0;
  const show = () => {
    if (i >= 3) { setTimeout(() => finishGame(n, score), 700); return; }
    const q = qs[i];
    modal(`<h2>❓ Frage ${i + 1} von 3</h2><p class="qq">${esc(q[0])}</p><div class="qa">${q[1].map((a, j) => `<button data-j="${j}">${esc(a)}</button>`).join("")}</div><p class="hintp">Richtig: ${score}</p>`, "gamem");
    $$(".qa button").forEach(b => b.onclick = () => {
      const j = +b.dataset.j, ok = j === q[2];
      if (ok) score++;
      b.classList.add(ok ? "ok" : "bad"); $$(".qa button")[q[2]].classList.add("ok");
      snd(ok ? "bell" : "bad");
      $$(".qa button").forEach(x => x.disabled = true);
      i++; setTimeout(show, 900);
    });
  };
  show();
}
function gameWheel(n) {
  const segs = WHEEL.length, a = 360 / segs;
  const grad = WHEEL.map((s, i) => `${s.c} ${i * a}deg ${(i + 1) * a}deg`).join(",");
  const m = modal(`<h2>🎡 Glücksrad</h2><div class="wheelw"><div class="wptr">▼</div><div class="wheel" style="background:conic-gradient(${grad})">${WHEEL.map((s, i) => `<span style="transform:rotate(${i * a + a / 2}deg)"><i>${s.n}</i></span>`).join("")}</div></div><button class="big gstart">Drehen!</button>`, "gamem");
  $(".gstart", m).onclick = e => {
    e.target.disabled = true;
    const res = wheelSpin(), w = $(".wheel", m);
    const rot = 360 * 6 + (360 - (res * a + a / 2));
    w.style.transform = `rotate(${rot}deg)`;
    let ticks = 0; const iv = setInterval(() => { snd("flip"); if (++ticks > 20) clearInterval(iv); }, 180);
    setTimeout(() => finishGame(n, res), 4300);
  };
}
function gameSnow(n) {
  const m = modal(`<h2>⛄ Schneeballschlacht</h2><p class="hintp">Triff die Schneemänner der Konkurrenz! Nicht die Rentiere 🦌.</p><div class="gbox snowg">${Array.from({length:9}, (_, i) => `<div class="hole" data-h="${i}"></div>`).join("")}<b class="gs">0</b><i class="gt">20</i></div><button class="big gstart">Los!</button>`, "gamem");
  let score = 0, run = false, iv = 0, t0 = 0;
  const box = $(".gbox", m);
  box.addEventListener("pointerdown", e => {
    const h = e.target.closest(".hole.up"); if (!h || !run) return;
    const deer = h.dataset.d === "1"; score = Math.max(0, score + (deer ? -2 : 1));
    h.classList.remove("up"); h.classList.add("hitm"); setTimeout(() => h.classList.remove("hitm"), 250);
    snd(deer ? "bad" : "pop"); $(".gs", m).textContent = score;
  });
  $(".gstart", m).onclick = () => {
    $(".gstart", m).style.display = "none"; run = true; t0 = now();
    iv = setInterval(() => {
      const el = (now() - t0) / 1000;
      $(".gt", m).textContent = Math.max(0, Math.ceil(20 - el));
      if (el >= 20) { run = false; clearInterval(iv); finishGame(n, score); return; }
      const hs = $$(".hole:not(.up)", m); if (!hs.length) return;
      const h = pick(hs), deer = R() < .2;
      h.dataset.d = deer ? "1" : "0"; h.innerHTML = `<span>${deer ? "🦌" : "⛄"}</span>`; h.classList.add("up");
      setTimeout(() => h.classList.remove("up"), Math.max(550, 1100 - el * 25));
    }, Math.max(300, 520));
  };
  m._end = () => { run = false; clearInterval(iv); };
}
function gameWish(n) {
  const m = modal(`<h2>📝 Wunschzettel</h2><p>Such dir <b>ein</b> Geschenk aus:</p><div class="wishes">
    <button data-w="0"><span>🏠</span><b>Lebkuchen-Haus</b><small>Deko: +10 % Kunden für immer</small></button>
    <button data-w="1"><span>📦</span><b>2 Hobby-Boxen</b><small>Zum Verkaufen oder selbst Öffnen</small></button>
    <button data-w="2"><span>💶</span><b>${fmtE(1500 * sm())}</b><small>Bargeld</small></button></div>`, "gamem");
  $$(".wishes button", m).forEach(b => b.onclick = () => finishGame(n, +b.dataset.w));
}
function confetti() {
  const l = document.createElement("div"); l.className = "confetti";
  for (let i = 0; i < 40; i++) { const s = document.createElement("i"); s.style.left = rnd(0, 100) + "%"; s.style.background = pick(["#f2c14e", "#ff5a6a", "#3fd47a", "#4da3ff", "#fff"]); s.style.animationDelay = rnd(0, .6) + "s"; s.style.transform = `rotate(${rnd(0, 360)}deg)`; l.appendChild(s); }
  document.body.appendChild(l); setTimeout(() => l.remove(), 2600);
}

/* ---------- Effekte verarbeiten ---------- */
function drainFX() {
  while (FX.length) {
    const f = FX.shift();
    if (f.t === "money") {
      let x = POS.reg.x, y = POS.reg.y - 8;
      if (f.at === "vit") { x = POS.vit.x; y = POS.vit.y - 8; }
      else if (typeof f.at === "number" && SC.cust[f.at]) { x = parseFloat(SC.cust[f.at].style.left); y = parseFloat(SC.cust[f.at].style.top) - 8; }
      floatTxt("+" + fmtE(f.v), x, y, f.v >= 50 * sm() ? "bigm" : "");
    } else if (f.t === "bub") bubble(f.cid, f.txt);
    else if (f.t === "msg") toast(f.txt);
    else if (f.t === "snd") snd(f.k);
    else if (f.t === "lvl") { snd("lvl"); vib([20, 40, 20]); toast(`⬆️ Level ${f.lvl}! +${fmtE(f.bonus)}${f.neu.length ? "<br><small>Neu: " + esc(f.neu.join(", ")) + "</small>" : ""}`, "lvlt", 4200); confetti(); }
    else if (f.t === "stage") { snd("lvl"); confetti(); modal(`<div class="dopen"><div class="dico">🏬</div><h2>Willkommen im ${esc(STAGES[f.stage].n)}!</h2><p>${esc(STAGES[f.stage].d)}</p><p>Mehr Regale, mehr Kunden, mehr Möglichkeiten. Räum die neuen Regale ein!</p></div>`); }
    else if (f.t === "event") { vib(30); }
    else if (f.t === "ach") toast(`🏅 Erfolg: ${esc(f.a.n)} – Belohnung im Menü abholen`, "acht", 3500);
    else if (f.t === "grade") { const c = cardById(f.id); if (c) toast(`🔬 Grading fertig: ${esc(PLAYERS[c.pi].n)} hat Note ${f.g}!`, f.g >= 9 ? "lvlt" : "", 3500); if (f.g === 10) snd("rare"); }
  }
}
let toastN = 0;
function toast(html, cls = "", ms = 2600) {
  const w = $("#toasts"); if (w.children.length > 3) w.firstChild.remove();
  const e = document.createElement("div"); e.className = "toast " + cls; e.innerHTML = html; e.id = "t" + (++toastN);
  w.appendChild(e); setTimeout(() => { e.classList.add("off"); setTimeout(() => e.remove(), 300); }, ms);
}

/* ---------- Aktionen ---------- */
function goTo(a) {
  closeModal(true);
  const [k, arg] = String(a).split(":");
  const map = {vit:["cards", "vit"], coll:["cards", "coll"], order:["buy", "order"], buy:["buy", "order"], price:["buy", "price"], staff:["build", "staff"], build:["build", "stage"], cards:["cards", "coll"], cal:["cal"], quests:["shop"], sets:["cards", "sets"], open:["cards", "open"]};
  if (k === "ach") { achModal(); return; }
  const t = map[k]; if (!t) return;
  TAB = t[0]; if (t[1]) SUB[TAB] = t[1];
  if (arg) FOCUS = (k === "price" ? "p-" : "o-") + arg;
  if (TAB === "cal" && S.tut === 5) S.tut = 6;
  renderPanel(true);
}
const ACT = {
  reg() { const n = register(); if (n) vib(10); else if (!evOn("power")) toast("Niemand wartet an der Kasse."); },
  unpack() { const n = unpackAll(); if (n) { snd("pop"); vib(10); } },
  shelf(i) { shelfModal(+i); },
  setshelf(i, k) { setShelf(+i, k || null); closeModal(); snd("pop"); },
  fill(i) { if (fillShelf(+i)) snd("pop"); closeModal(); },
  fillall() { if (fillAll()) snd("pop"); else toast("Nichts zum Auffüllen im Lager."); },
  trash(id) { if (cleanTrash(+id)) { snd("pop"); vib(8); } },
  thief() { if (catchThief(false)) { snd("bell"); vib([30, 30, 30]); } },
  power() { if (fixPower()) { snd("bell"); vib(20); } },
  wish(cid) { wishModal(+cid); },
  givewish(cid, id) { const v = fulfillWish(+cid, id === "bulk" ? "bulk" : +id); closeModal(); if (v) { snd("cash"); confetti(); } },
  offer() { const v = acceptOffer(); if (v) { snd("cash"); toast(`🤝 Verkauft für ${fmtE(v)}!`); } },
  tour() { if (startTour()) { snd("bell"); vib(20); } },
  tab(t) { TAB = t; if (t === "cal" && S.tut === 5) S.tut = 6; renderPanel(true); $("#panel").scrollTop = 0; },
  sub(t, k) { SUB[t] = k; renderPanel(true); $("#panel").scrollTop = 0; },
  go(a) { goTo(a); },
  order(k, n) { if (order(k, +n)) { snd("truck"); toast(`🚚 ${n}× ${PROD[k].n} bestellt`); } else toast("Nicht genug Geld."); renderPanel(true); },
  price(k, d) { setPrice(k, S.prices[k] * (1 + +d)); S.dear[k] = 0; renderPanel(true); },
  priceall(f) { priceAll(+f); for (const k in S.dear) S.dear[k] = 0; renderPanel(true); toast("Preise angepasst"); },
  open(k) { closeModal(true); packOverlay(k); },
  revall() { const cs = $$(".flip:not(.on)"); cs.forEach((f, i) => setTimeout(() => f.click(), i * 120)); },
  sell(id) { const v = sellCard(+id); if (v) snd("cash"); renderPanel(true); },
  sellbulk() { if (sellBulk()) snd("cash"); renderPanel(true); },
  sellcheap(v) { const [n, e] = sellCheap(+v); if (n) { snd("cash"); toast(`${n} Karten für ${fmtE(e)} verkauft`); } renderPanel(true); },
  fav(id) { toggleFav(+id); renderPanel(true); },
  vit(id) { if (vitAdd(+id)) toast("In die Vitrine gestellt"); renderPanel(true); },
  unvit(id) { vitRemove(+id); renderPanel(true); },
  vitp(id, d) { const v = S.vit.find(x => x.id === +id); if (v) vitPrice(+id, v.pr * (1 + +d)); renderPanel(true); },
  vitbest() { S.cards.filter(c => !c.fav && !inVit(c.id) && !inGrading(c.id)).sort((a, b) => cardVal(b) - cardVal(a)).forEach(c => vitAdd(c.id, cardVal(c) * 1.25)); renderPanel(true); },
  grade(id) { if (gradeCard(+id)) { snd("pop"); toast("🔬 Zum Grading geschickt"); } else toast("Nicht genug Geld."); renderPanel(true); },
  hire(k) { if (hire(k)) { snd("bell"); toast("Willkommen im Team!"); } renderPanel(true); },
  fire(k) { fire(k); renderPanel(true); },
  upg(k) { if (buyUpg(k)) { snd("cash"); vib(10); } renderPanel(true); },
  deco(k) { if (buyDeco(k)) { snd("bell"); confetti(); } renderPanel(true); },
  move() { if (moveStage()) renderPanel(true); },
  door(n) { doorClick(+n); renderPanel(true); },
  quest(i) { if (claimQuest(+i)) snd("cash"); renderPanel(true); },
  gift() { const g = claimGift(); if (g) { snd("rare"); confetti(); toast(`🎁 Tagesgeschenk: ${fmtE(g.v)} (Serie ${g.streak} Tage)`); } renderPanel(true); },
  ach(k) { if (claimAch(k)) { snd("cash"); achModal(); } },
  set(t) { if (claimSet(t)) { snd("rare"); confetti(); } renderPanel(true); },
  tutnext() { S.tut++; renderOtto(); },
  todo(js) {
    const x = JSON.parse(js);
    if (x.act === "power") ACT.power(); else if (x.act === "thief") ACT.thief(); else if (x.act === "reg") ACT.reg();
    else if (x.act === "wish") ACT.wish(x.cid); else if (x.act === "offer") ACT.offer(); else if (x.act === "unpack") ACT.unpack();
    else if (x.act === "shelf") ACT.shelf(x.i); else if (x.act === "fill") { fillShelf(x.i); snd("pop"); }
    else if (x.act === "buy") goTo("order:" + x.k); else if (x.act === "trash") { if (S.trash[0]) ACT.trash(S.trash[0].id); }
    else if (x.act === "tour") ACT.tour();
    else if (x.go) goTo(x.go + (x.k ? ":" + x.k : ""));
    renderPanel(true);
  },
  menu() { menuModal(); }, rank() { rankModal(); }, achm() { achModal(); }, help() { helpModal(); },
  snd() { S.snd = !S.snd; menuModal(); }, vib() { S.vib = !S.vib; menuModal(); },
  export() { const s = exportSave(); modal(`<h2>💾 Spielstand sichern</h2><p class="hintp">Kopiere diesen Text und heb ihn gut auf (z. B. in Notizen).</p><textarea readonly class="save">${s}</textarea><button class="big" data-act="copy">Kopieren</button>`); },
  copy() { const t = $("textarea.save"); t.select(); try { navigator.clipboard.writeText(t.value); toast("Kopiert!"); } catch (e) { document.execCommand("copy"); } },
  import() { modal(`<h2>📥 Spielstand laden</h2><textarea class="save" placeholder="Gesicherten Text hier einfügen"></textarea><button class="big" data-act="doimport">Laden</button>`); },
  doimport() { try { importSave($("textarea.save").value); closeModal(); buildScene(); toast("Spielstand geladen!"); renderPanel(true); } catch (e) { toast("Das hat nicht geklappt: " + esc(e.message)); } },
  reset() { modal(`<h2>🗑️ Neu anfangen?</h2><p>Dein ganzer Laden, alle Karten und Türchen werden gelöscht.</p><button class="big danger" data-act="doreset">Ja, alles löschen</button>`); },
  doreset() { resetGame(); closeModal(); buildScene(); renderPanel(true); },
  close() { closeModal(); }
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === "close" && b.closest(".gamem")) { /* Minispiel abbrechen: später fortsetzen */ }
  if (ACT[a]) { e.preventDefault(); ACT[a](b.dataset.a, b.dataset.b); renderTop(); }
});
document.addEventListener("click", e => { const t = e.target.closest(".tab"); if (t) ACT.tab(t.dataset.tab); });
document.addEventListener("pointerdown", () => { pDown = true; }, true);
document.addEventListener("pointerup", () => { pDown = false; }, true);
document.addEventListener("pointercancel", () => { pDown = false; }, true);
document.addEventListener("click", e => { const m = $("#modal"); if (m && e.target === m && !m.classList.contains("gamem")) closeModal(); });

/* ---------- Start & Schleife ---------- */
function welcome(o) {
  const lines = [];
  lines.push(`<p>Du warst <b>${fmtT(o.sec)}</b> weg.${o.capped ? ` Dein Laden lief davon ${fmtT(o.simSec)} (mehr mit 🌙 Nachtschicht).` : ""}</p>`);
  lines.push(`<div class="stats"><p>Kunden bedient<b>${fmtN(o.served)}</b></p><p>Artikel verkauft<b>${fmtN(o.sold)}</b></p><p>Einnahmen<b class="up">${fmtE(o.earned)}</b></p><p>Löhne<b class="dn">−${fmtE(o.wages)}</b></p></div>`);
  if (o.unpaid > 0) lines.push(`<p>🫙 Ohne Kassiererin haben Kunden für <b>${fmtE(o.unpaid)}</b> nicht bezahlt.</p>`);
  if (o.stolen) lines.push(`<p>🥷 Diebe haben <b>${o.stolen}</b> Artikel geklaut.</p>`);
  if (o.angry) lines.push(`<p>😤 ${fmtN(o.angry)} Kunden gingen verärgert (leere Regale oder zu teuer).</p>`);
  if (o.trash) lines.push(`<p>🧹 Es liegt Müll herum.</p>`);
  modal(`<div class="dopen"><div class="dico">👴</div><h2>Willkommen zurück!</h2>${lines.join("")}<button class="big" data-act="close">An die Arbeit!</button></div>`);
}
function loop() {
  const t = now(), dt = clamp((t - lastTick) / 1000, 0, 1);
  lastTick = t;
  if (t - S.t > 60000) { const o = offline(); if (o) welcome(o); }
  tick(dt);
  drainFX();
  renderScene(); renderTop();
  if (!modalOpen || TAB) renderPanel();
  if (t - S.lastSave > 5000) save();
}
function start() {
  load();
  buildScene();
  lastTick = now();
  const o = offline();
  renderScene(); renderTop(); renderPanel(true);
  if (o && o.sec > 120) welcome(o);
  setInterval(loop, 250);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); else { lastTick = now(); } });
  window.addEventListener("pagehide", save);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
document.addEventListener("DOMContentLoaded", start);
