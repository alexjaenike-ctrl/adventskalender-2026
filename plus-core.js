/* Football-Adventskalender 2026 – Plus-Paket, Kern
   Gemeinsamer Spielstand (localStorage "-plus"), Zähler, Winterpass-Punkte, Gratis-Packs, Karten-Generator,
   Pack-Öffnen: Walkout, Leuchten, Wischen, Pech-Schutz, Glücks-Pack, Editionen & Siegel, Rahmen, Kapitäns-Karten.
   Baut auf index.html (globale Funktionen) und game.js (window.G26) auf. Alles Spielgeld ist fiktiv. */
{
const Q = window.G26;
const PKEY = STORE + "-plus";
const px = (() => { try { const s = JSON.parse(localStorage.getItem(PKEY) || "null"); if (s && typeof s === "object") return s; } catch (e) {} return {}; })();
const def = (k, v) => { if (px[k] === undefined || px[k] === null) px[k] = v; };
[["ctr", {}], ["pity", 0], ["xp", 0], ["passC", {}], ["ms", {}], ["teamCap", {}], ["sec", {}], ["fz", 0], ["fzUsed", []], ["fzGot", ""]].forEach(([k, v]) => def(k, v));
const save = () => { try { localStorage.setItem(PKEY, JSON.stringify(px)); } catch (e) {} };
const TODAY = Q.TODAY;
const liveNow = () => (typeof fakeDate !== "undefined" && fakeDate) ? now : new Date();
const S = Q.S, haptic = Q.haptic;
const seedR = salt => prng(hashStr(TODAY + "|" + (myTeam || "") + "|" + salt));
const isHitV = v => !!(v.of || v.relic || v.auto);

/* ---------- Ereignisse und Zähler ---------- */
const subs = {};
const listen = (ev, f) => { (subs[ev] = subs[ev] || []).push(f); };
const emit = (ev, d) => { (subs[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } }); };
const inc = (k, n) => { px.ctr[k] = (px.ctr[k] || 0) + (n || 1); save(); emit("ctr", k); };
const ctr = k => px.ctr[k] || 0;

/* ---------- Winterpass: Punkte (XP) aus allem ---------- */
const PASS_N = 30, PASS_XP = 150;
const passTier = () => Math.min(PASS_N, Math.floor(px.xp / PASS_XP));
function addXP(n, why) {
  if (!n) return;
  const t0 = passTier(); px.xp += n; save();
  const t1 = passTier();
  if (t1 > t0) setTimeout(() => toast(`❄️ Winterpass Stufe ${t1} erreicht!${why ? "\n" + why : ""}\nBelohnung unter „Heute“ abholen.`, 3400), 400);
  emit("xp", n); try { Q.updDock(); } catch (e) {}
}

/* ---------- Karten ---------- */
const ED = {
  folie:{n:"Folie", ico:"✦", ob:2, vm:1.25, d:"+2 OVR"},
  holo:{n:"Holo", ico:"◈", ob:3, vm:1.5, d:"+3 OVR"},
  poly:{n:"Polychrom", ico:"❖", ob:0, vm:2, d:"Team-Chemie seines Teams ×1,5"},
  neg:{n:"Negativ", ico:"◐", ob:0, vm:2.5, d:"zählt doppelt für die Team-Chemie"}
};
const SEAL_TXT = "🎅 Wichtel-Siegel: +5 € × Liga-Faktor je Touchdown, wenn der Spieler in der Aufstellung steht";
const VCOL = {refr:"#dfe8f2", blue:"#4da3ff", green:"#3fd47a", gold:"#f2c14e", orange:"#ff8a3d", black:"#a98bff", red:"#ff3b4f", sf:"rb", relic:"#ffffff", auto:"#ffd75e", autog:"#ffd75e", autor:"#ff3b4f", patch:"#ff7ac8", relsf:"rb", one:"rb"};
function cardVal(c) {
  const v = VAR[c.v], e = ED[c.ed];
  return Math.max(0.01, Math.round(TIER_BASE[c.ti] * POS[c.p][1] * v.m * (c.j || 1) * (c.t === myTeam ? FAN_BONUS : 1) * (e ? e.vm : 1) * (1 + .25 * (c.pr || 0)) * 100) / 100);
}
function mkCard(team, pl, vk, pk) {
  const v = VAR[vk], j = Math.round((0.85 + rnd() * 0.35) * 100) / 100;
  const c = {id:tcg.id++, t:team.k, nm:pl.n, p:pl.p, ti:pl.t, v:vk, s:v.of ? 1 + Math.floor(rnd() * v.of) : 0, j, fan:team.k === myTeam, val:0, pk:pk || "pro"};
  c.val = cardVal(c); return c;
}
// Zufällige Karte mit Positions-Filter und Ziehgewichten eines Packs
function randCard(pk, posList, vFilter) {
  const p = PACK[pk], tm = pick(TEAMS, t => t.k === myTeam ? TEAM_BOOST : 1), cand = [];
  TEAMS.forEach(t => t.pl.forEach(pl => { if (!posList || posList.includes(pl.p)) cand.push([t, pl]); }));
  const own = cand.filter(x => x[0] === tm), pool = own.length && rnd() < .5 ? own : cand;
  const [t, pl] = pick(pool, x => TIER_W[x[1].t] * Math.pow(x[1].t, p.star));
  const v = pick(vFilter ? VARIANTS.filter(vFilter) : VARIANTS, x => p.w[x.k]);
  return mkCard(t, pl, v.k, pk);
}
// Karten gutschreiben (Wert aufs Konto wie beim Öffnen im Shop)
function giveCards(list, why) {
  if (!list.length) return 0;
  const sum = list.reduce((s, c) => s + c.val, 0);
  tcg.coll.push(...list); tcg.money += sum; checkRewards(); saveTcg(); updMoney();
  if (why) pendingMsgs.push(`${why}: +${eur(sum)}`);
  emit("cards", list);
  return sum;
}
function giveMoney(x, why) { tcg.money += x; saveTcg(); updMoney(); if (why) toast(`${why}: +${eur(x)}`, 2600); }
const findCard = id => tcg.coll.find(c => c.id === id) || null;
const removeCards = ids => { const set = new Set(ids); tcg.coll = tcg.coll.filter(c => !set.has(c.id)); saveTcg(); updMoney(); setStatus(); };
// Echte Doppelte: Shop-Karten, die nicht die beste Version ihres Spielers im Album sind
const dupes = () => { const m = ownedMap(); return tcg.coll.filter(c => m[pkey(c)] !== c); };
const lockedIds = () => { const s = new Set(); emit("locks", s); return s; };
// Kompakte Karte für Codes und Wiederherstellung mit Prüfung
const packC = c => [c.t, c.nm, c.v, c.j, c.s || 0, c.ed || "", c.sl ? 1 : 0, c.ev || 0, c.pr || 0];
function unpackC(a, pk) {
  if (!Array.isArray(a)) return null;
  const [t, nm, vk, j, s, ed, sl, ev, pr] = a, team = TEAM[t]; if (!team || !VAR[vk]) return null;
  const pl = team.pl.find(x => x.n === nm); if (!pl) return null;
  const v = VAR[vk], c = {id:tcg.id++, t, nm:pl.n, p:pl.p, ti:pl.t, v:vk, s:v.of ? Math.max(1, Math.min(v.of, +s || 1)) : 0, j:Math.max(.85, Math.min(1.2, +j || 1)), fan:t === myTeam, val:0, pk:pk || "pro"};
  if (ED[ed]) c.ed = ed; if (sl) c.sl = 1; if (+ev > 0) c.ev = Math.min(20, Math.round(+ev)); if (+pr > 0 && VAR[vk].of === 1) c.pr = Math.min(ONE_MAX, Math.round(+pr));
  c.val = cardVal(c); return c;
}

/* ---------- Gratis-Packs (Belohnungen) ---------- */
let freeLabel = null, freeBack = null;
function closeAll() { Q.dlgs.forEach(w => w.classList.remove("show")); }
function openFreePack(pk, label, opt) {
  opt = opt || {};
  const p = PACK[pk], m = ownedMap();
  if (!myTeam) { toast("Wähle zuerst dein Team. 🏈"); return; }
  closeAll();
  if ($("shop").classList.contains("show")) $("shop").classList.remove("show");
  if (opt.allHit) fAll = true;
  let raw; try { raw = [Array.from({length:p.cnt}, (_, i) => drawPack(p, i === p.cnt - 1, i === p.cnt - 1 && opt.hit ? isHitV : undefined))]; } finally { fAll = false; }
  const packs = raw.map(a => a.map(c => { const old = m[pkey(c)], x = {c, nw:!old, up:!!old && better(c, old)}; if (!old || better(c, old)) m[pkey(c)] = c; return x; }));
  const all = packs.flat(), sum = all.reduce((s, x) => s + x.c.val, 0);
  tcg.coll.push(...all.map(x => x.c)); tcg.money += sum; checkRewards(); saveTcg(); updMoney();
  freeLabel = label; freeBack = opt.back || null;
  startOpening(p, packs, sum, null, 0);
  $("opTitle").textContent = label;
  inc("pack"); addXP(10); emit("pack", {packs, free:true});
}
new MutationObserver(() => {
  if (!freeLabel) return;
  if (!$("opn").classList.contains("show")) {
    freeLabel = null; const b = freeBack; freeBack = null; setStatus();
    if (b) setTimeout(() => b(), 120);
    return;
  }
  const a = $("opAgain"); if (!a.hidden) a.hidden = true;
  const s = $("opSum"); if (s.textContent.startsWith("Gratis-Box")) s.textContent = s.textContent.replace("Gratis-Box", "🎁 " + freeLabel);
}).observe($("opn"), {subtree:true, childList:true, attributes:true, characterData:true});

/* ---------- Pack-Ziehung: Editionen, Pech-Schutz, Glücks-Pack ---------- */
const PITY = 12, GOD = 1 / 400;
let fAll = false, fLast = false;
function rollEdition(c) {
  const r = rnd();
  const ed = r < .002 ? "neg" : r < .005 ? "poly" : r < .013 ? "holo" : r < .028 ? "folie" : "";
  if (ed) c.ed = ed;
  if (rnd() < .01) c.sl = 1;
  if (ed) c.val = cardVal(c);
  return c;
}
const _drawPack = drawPack;
drawPack = function (p, last, force) {
  if (fAll) force = isHitV; else if (fLast && last) force = isHitV;
  const c = rollEdition(_drawPack.call(this, p, last, force));
  // Weihnachts-Pack: die letzte Karte hat immer eine Edition
  if (p.xmas && last && !c.ed) { const r = rnd(); c.ed = r < .06 ? "neg" : r < .16 ? "poly" : r < .45 ? "holo" : "folie"; c.val = cardVal(c); }
  return c;
};
const _buy = buy;
buy = function (k) {
  const single = !!PACK[k], before = tcg.coll.length;
  let god = false;
  if (single && myTeam) { god = rnd() < GOD; fAll = god; fLast = !god && px.pity >= PITY - 1; }
  let r; try { r = _buy.apply(this, arguments); } finally { fAll = false; fLast = false; }
  const got = tcg.coll.slice(before);
  if (got.length) {
    const n = single ? 1 : (BOX[k] ? BOX[k].packs : 1), hits = got.filter(isHit).length;
    if (single) px.pity = hits ? 0 : px.pity + 1; else if (hits) px.pity = 0;
    inc("pack", n); addXP(10 * Math.min(n, 10)); save();
    if (god && opening) { opening.god = true; px.sec.god = px.sec.god || TODAY; inc("god"); markGod(); }
    emit("pack", {packs:opening ? opening.packs : [], god});
  }
  return r;
};
function markGod() {
  const pk = $("opPack"); if (pk) pk.classList.add("god");
  $("opTitle").textContent = "✨ GLÜCKS-PACK ✨";
  if (!reduceMotion) rain(["✨", "🌟", "👑", "🏈"], 40, false);
  S.fanfare(); haptic([40, 60, 40, 60, 120]);
  toast("✨ GLÜCKS-PACK! Jede Karte ist ein Hit!", 3600);
}
// Pech-Schutz im Shop anzeigen
const _renderPacks = renderPacks;
renderPacks = function () {
  const r = _renderPacks.apply(this, arguments);
  const h = document.querySelector("#tabPacks .pk-head");
  if (h && !h.querySelector(".pity")) h.insertAdjacentHTML("beforeend", `<span class="pity" title="Pech-Schutz">🛡️ Pech-Schutz: Hit spätestens in <b>${PITY - px.pity}</b> ${PITY - px.pity === 1 ? "Einzelpack" : "Einzelpacks"}</span>`);
  return r;
};

/* ---------- Pack öffnen: Leuchten in der Farbe der besten Karte, Aufreißen per Wischen ---------- */
const _startOpening = startOpening;
startOpening = function (p, packs, sum, box) {
  const r = _startOpening.apply(this, arguments);
  const pk = $("opPack"); if (!pk) return r;
  if (!box) {
    const best = packs.flat().map(x => x.c).sort((a, b) => VAR[b.v].m - VAR[a.v].m)[0], col = best && VCOL[best.v];
    if (col) { pk.classList.add("glow"); if (col === "rb") pk.classList.add("glow-rb"); else pk.style.setProperty("--glow", col); }
    pk.insertAdjacentHTML("beforeend", `<i class="cutl" aria-hidden="true"></i>`);
    const h = document.querySelector("#opStage .op-hint"); if (h) h.textContent = "👆 Antippen oder 👉 quer wischen";
  }
  let sx = null, w = 1;
  pk.addEventListener("pointerdown", e => { sx = e.clientX; w = pk.getBoundingClientRect().width || 1; });
  pk.addEventListener("pointermove", e => {
    if (sx === null || pk.disabled) return;
    const d = Math.max(0, Math.min(1, (e.clientX - sx) / w));
    pk.style.setProperty("--cut", d.toFixed(3));
    if (d > .6) { sx = null; S.tear(); haptic(30); pk.click(); }
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => pk.addEventListener(t, () => { sx = null; if (!pk.disabled) pk.style.setProperty("--cut", "0"); }));
  return r;
};

/* ---------- Walkout: Position, Team, Kartenart – dann die Karte ---------- */
const walkWorthy = c => { const v = VAR[c.v]; return v.m >= 60 || !!v.auto || v.of === 1 || !!c.ed; };
let bypass = false;
function walkout(c, done) {
  const tm = TEAM[c.t] || {k:c.t, n:c.t, c1:"#333", c2:"#999"}, v = VAR[c.v], col = VCOL[c.v] || "#f2c14e", e = ED[c.ed];
  const w = document.createElement("div"); w.className = "wk"; w.setAttribute("role", "status");
  w.innerHTML = `<div class="wk-bg"></div><div class="wk-st" id="wkSt"></div><div class="wk-skip">Tippen zum Überspringen</div>`;
  document.body.appendChild(w);
  const st = w.querySelector("#wkSt"), bg = w.querySelector(".wk-bg");
  const steps = [
    () => { st.innerHTML = `<small>Position</small><b>${esc(c.p)}</b><em>${esc((POS[c.p] || [c.p])[0])}</em>`; S.thud(); haptic(25); },
    () => { bg.style.background = `radial-gradient(circle at 50% 45%, ${tm.c1}, ${tm.c2} 55%, #000 100%)`; st.innerHTML = `<small>Team</small><b>${esc(tm.k)}</b><em>${esc(tm.n)}</em>`; S.thud(); haptic(30); },
    () => { w.classList.add("v"); if (col === "rb") w.classList.add("rb"); else w.style.setProperty("--wc", col);
      st.innerHTML = `<small>Kartenart</small><b class="wk-v">${v.ico}</b><em>${esc(v.n)}${e ? ` · ${e.ico} ${esc(e.n)}` : ""}</em>`; S.whoosh(); haptic([30, 40, 30]); }
  ];
  let i = 0, t = 0, fin = false;
  const end = () => { if (fin) return; fin = true; clearTimeout(t); w.classList.add("out"); setTimeout(() => { w.remove(); done(); }, 260); };
  const next = () => { if (fin) return; if (i < steps.length) { steps[i++](); t = setTimeout(next, i === 3 ? 1000 : 820); } else end(); };
  w.addEventListener("click", end);
  requestAnimationFrame(() => { w.classList.add("in"); next(); });
}
addEventListener("click", e => {
  if (bypass || reduceMotion) return;
  const t = e.target; if (!t.closest) return;
  const oc = t.closest("#opStage .oc");
  if (oc && !oc.classList.contains("on") && opening) {
    const x = opening.cur[+oc.dataset.i];
    if (x && walkWorthy(x.c)) { e.stopImmediatePropagation(); e.preventDefault(); walkout(x.c, () => { bypass = true; try { oc.click(); } finally { bypass = false; } }); }
    return;
  }
  const fl = t.closest("#flip");
  if (fl && $("rv").classList.contains("s-back")) {
    const c = cards[current];
    if (c && walkWorthy(c)) { e.stopImmediatePropagation(); e.preventDefault(); walkout(c, () => { bypass = true; try { fl.click(); } finally { bypass = false; } }); }
  }
}, true);

/* ---------- Karten-Darstellung: Editionen, Siegel, Evolution, Kapitän, Trikot-Rahmen ---------- */
const _cardHTML = cardHTML;
cardHTML = function (c) {
  let h = _cardHTML.apply(this, arguments);
  const cls = [], bd = [];
  if (c.ed && ED[c.ed]) { cls.push("ed-" + c.ed); bd.push(`<i class="xb ed">${ED[c.ed].ico} ${ED[c.ed].n}</i>`); }
  if (c.sl) { cls.push("sl"); bd.push(`<i class="xb sl">🎅 Siegel</i>`); }
  if (c.ev) { cls.push("evo"); bd.push(`<i class="xb ev">❄️ EVO +${c.ev}</i>`); }
  if (c.xm) { cls.push("xm"); bd.push(`<i class="xb xm">🎄 Weihnachts-Elf</i>`); }
  if (c.pr && isOne(c)) { cls.push("prs"); bd.push(`<i class="xb pr">💎 Stufe ${c.pr}</i>`); }
  if (c.cap) { cls.push("cap"); bd.push(`<i class="xb cp">🎖️ Kapitän</i>`); }
  if (px.teamCap[c.t]) cls.push("tfr");
  if (!cls.length) return h;
  h = h.replace('<span class="tc ', `<span class="tc ${cls.join(" ")} `);
  const ed = c.ed && ED[c.ed] ? `<span class="tc-ed" aria-hidden="true"></span>` : "";
  return bd.length ? h.slice(0, -7) + ed + `<span class="tc-xb">${bd.join("")}</span></span>` : h;
};
const _ovr = ovr;
ovr = function (c) {
  if (c.o) return c.o;
  const b = _ovr.call(this, c), add = (c.ev || 0) + (ED[c.ed] ? ED[c.ed].ob : 0);
  return add ? Math.min(ovrCap(c), b + add) : b;
};
// Team-Chemie: Negativ zählt doppelt, Polychrom ×1,5
chemistry = function (out) {
  const cnt = {}, poly = {};
  SLOTS.forEach(s => { const c = out[s.id]; if (c && !c.st) { cnt[c.t] = (cnt[c.t] || 0) + (c.ed === "neg" ? 2 : 1); if (c.ed === "poly") poly[c.t] = 1; } });
  return Object.keys(cnt).map(t => { let b = chemBonus(cnt[t]); if (poly[t] && b) b = Math.round(b * 1.5); return {t, n:cnt[t], b}; }).sort((a, b) => b.n - a.n);
};
// Großansicht: Zusatzinfos der Module
const extras = [];
const _zoom = zoomCard;
zoomCard = function (c) {
  const r = _zoom.apply(this, arguments);
  const lines = []; if (c.ed && ED[c.ed]) lines.push(`${ED[c.ed].ico} <b>Edition ${ED[c.ed].n}:</b> ${ED[c.ed].d}`);
  if (c.sl) lines.push(SEAL_TXT); if (c.ev) lines.push(`❄️ <b>Evolution:</b> +${c.ev} OVR${c.evn ? " (" + esc(c.evn) + ")" : ""}`);
  if (c.cap) lines.push("🎖️ <b>Kapitäns-Karte</b> für ein komplettes Team"); if (c.xm) lines.push("🎄 <b>Weihnachts-Elf</b> – exklusive Belohnung");
  extras.forEach(f => { try { const x = f(c); if (x) lines.push(x); } catch (e) {} });
  if (lines.length) $("zmInfo").insertAdjacentHTML("beforeend", `<div class="zm-xi">${lines.map(l => `<p>${l}</p>`).join("")}</div>`);
  return r;
};

/* ---------- Team komplett: Kapitäns-Karte und Trikot-Rahmen ---------- */
function capCheck(quiet) {
  const got = [];
  TEAMS.forEach(t => {
    if (!tcg.rew["t-" + t.k] || px.teamCap[t.k]) return;
    px.teamCap[t.k] = TODAY;
    const pl = t.pl.slice().sort((a, b) => b.t - a.t)[0], c = mkCard(t, pl, "gold", "hof"); c.cap = 1;
    got.push(c);
  });
  if (!got.length) return;
  save(); tcg.coll.push(...got); const sum = got.reduce((s, c) => s + c.val, 0); tcg.money += sum; saveTcg(); updMoney();
  const msg = got.map(c => `🎖️ Kapitäns-Karte ${c.nm} (${TEAM[c.t].n}) + Trikot-Rahmen für alle Karten des Teams`).join("\n");
  if (quiet) setTimeout(() => toast(msg, 4200), 2500); else pendingMsgs.push(msg);
}
const _checkRewards = checkRewards;
checkRewards = function () { const r = _checkRewards.apply(this, arguments); capCheck(false); return r; };
const _renderBinder = renderBinder;
renderBinder = function (pfx) {
  const r = _renderBinder.apply(this, arguments);
  const tn = $(pfx + "Tn"), sm = tn && tn.querySelector("small");
  if (sm && alTeam && TEAM[alTeam] && !abPos) sm.insertAdjacentText("beforeend", px.teamCap[alTeam] ? " · 🎖️ Kapitäns-Karte & Trikot-Rahmen" : " · dazu Kapitäns-Karte & Trikot-Rahmen");
  return r;
};

/* ---------- Türchen zählen (für Winterpass, Evolution, Missionen) ---------- */
const _take = take;
take = function (n) { const r = _take.apply(this, arguments); if (r) { inc("door"); addXP(50, "Türchen geöffnet"); emit("door", n); } return r; };

/* ---------- Toasts über Dialogen ---------- */
const st = document.createElement("style"); st.textContent = ".toast{z-index:120 !important}"; document.head.appendChild(st);

/* ---------- Namensraum für die anderen Module ---------- */
const X = window.X26 = {
  px, save, TODAY, liveNow, seedR, isHitV, listen, emit, inc, ctr, addXP, passTier, PASS_N, PASS_XP, ED, VCOL, SEAL_TXT, cardVal, mkCard, randCard,
  giveCards, giveMoney, findCard, removeCards, dupes, lockedIds, packC, unpackC, openFreePack, closeAll, walkout, extras, capCheck, PITY,
  pend:{heute:[], klub:[]}, dockParts:[], heuteTiles:[],
  dock() {
    const o = {heutePip:0, klubPip:0, heute:"", klub:""};
    X.dockParts.forEach(f => { try { f(o); } catch (e) {} });
    try { if (navigator.setAppBadge) { const n = o.heutePip; if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (e) {}
    return o;
  },
  view(dlg, html) { Q.body(dlg).innerHTML = html; const b = dlg.querySelector(".pbox"); if (b) b.scrollTop = 0; },
  ach(list) { list.forEach(([k, ico, n, d, f, goal, rew]) => { if (!Q.ACH.some(a => a.k === k)) Q.ACH.push({k, ico, n, d, f, goal, rew}); }); }
};
X.ach([
  ["god", "🌟", "Glücks-Pack", "Zieh ein Pack, in dem jede Karte ein Hit ist", () => ctr("god"), 1, 1000],
  ["pass10", "❄️", "Winterpass 10", "Erreiche Stufe 10 im Winterpass", () => passTier(), 10, 400],
  ["pass30", "☃️", "Winterpass komplett", "Erreiche Stufe 30 im Winterpass", () => passTier(), 30, 2000]
]);
setTimeout(() => capCheck(true), 0);
}
