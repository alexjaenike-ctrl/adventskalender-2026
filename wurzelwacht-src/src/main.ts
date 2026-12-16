// Spielschleife, Bildschirme, Steuerung.
import "./style.css";
import { drawPlant, enemyIcon, plantIcon } from "./art";
import { CONFIG, PACKS, RARITY, type PackKind } from "./config";
import { ENEMIES, ENEMY_ORDER, DMG_NAMES, type EnemyId } from "./enemies";
import { Game, TARGET_MODES, type GameEvent, type MatchSave, type Plant } from "./game";
import { MAPS, MAP_ORDER, type MapId } from "./maps";
import * as M from "./meta";
import { HEROES, PLANTS, TOWERS, canUpgrade, computeStats, type PlantId } from "./plants";
import { Renderer, type Ghost } from "./render";
import { LEVELS, endlessLevel, makeWave, type LevelDef } from "./waves";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => Math.floor(n).toLocaleString("de-DE");
const STEP = CONFIG.step;

const canvas = $<HTMLCanvasElement>("game");
const renderer = new Renderer(canvas);

let game: Game | null = null;
let paused = false;
let modal = false;
let speed = 1;
let selected: Plant | null = null;
let placing: PlantId | null = null;
let ghost: Ghost | null = null;
let pointerDown = false;
let fingerOffset = 0;
let autoT = -1;
let endT = -1;
let tutorial = 0;
let lastInfoKey = "";
const seenThisMatch = new Set<EnemyId>();

// ---------- kleine Helfer ----------

function rarColor(id: PlantId): string { return RARITY[PLANTS[id].rarity].color; }

let toastTimer = 0;
function toast(text: string, ms = 1800): void {
  const el = $("toast");
  el.textContent = text;
  el.classList.remove("hidden");
  el.style.bottom = `${panelHeight() + 14}px`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.add("hidden"), ms);
}

function banner(html: string): void {
  const el = $("banner");
  el.innerHTML = html;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
}

function panelHeight(): number {
  const p = $("panel");
  return p.classList.contains("hidden") ? 0 : p.offsetHeight;
}

const SCREENS = ["s-menu", "s-levels", "s-plants", "s-packs", "s-ach", "s-help", "s-pause", "s-end", "s-reveal"];
function showScreen(id: string | null): void {
  for (const s of SCREENS) $(s).classList.toggle("hidden", s !== id);
  if (id === "s-menu") startPreview(); else stopPreview();
}

function inMatch(on: boolean): void {
  $("hud").classList.toggle("hidden", !on);
  $("panel").classList.toggle("hidden", !on);
  $("abilities").classList.toggle("hidden", !on);
  layout();
}

function layout(): void {
  renderer.layout(panelHeight(), 0);
  $("abilities").style.bottom = `${panelHeight() + 12}px`;
}
window.addEventListener("resize", layout);

// ---------- Spiel starten ----------

function startMatch(level: LevelDef, resume?: MatchSave): void {
  const s = M.load();
  game = new Game(level, { hero: s.hero, plantLevels: M.plantLevels(), startSeeds: M.startSeeds(), seenEnemies: s.seen });
  if (resume) game.restore(resume);
  seenThisMatch.clear();
  enemyQueue.length = 0;
  paused = false;
  modal = false;
  speed = 1;
  selected = null;
  ghost = null;
  autoT = -1;
  endT = -1;
  lastInfoKey = "";
  tutorial = s.totals.games === 0 && level.n === 1 && !resume ? 1 : 0;
  showScreen(null);
  inMatch(true);
  buildShop();
  buildAbilities();
  closeInfo();
  if (!game.hero) {
    setPlacing(game.opts.hero);
    toast(tutorial ? "Zieh deine Flammenrose neben den Weg und lass los" : "Setze zuerst deine Hauptpflanze", 3200);
  } else {
    setPlacing(null);
    banner(`Welle ${game.wave + 1}<small>${level.n ? `Level ${level.n}` : "Endlos"} · weiter geht's</small>`);
  }
  updateHud(true);
}

function startLevel(level: LevelDef): void {
  const go = () => { M.saveResume(null); startMatch(level); };
  if (!M.load().resume) { go(); return; }
  ask("Du hast noch eine angefangene Partie. Wenn du neu startest, wird sie gelöscht.", "Neu starten", go);
}

/** Eigene Rückfrage (Browser-Dialoge sind in Vorschauen gesperrt) */
function ask(text: string, yes: string, onYes: () => void): void {
  const sheet = $("s-sheet");
  sheet.innerHTML = `<div class="sheet-in"><p class="desc">${text}</p>
    <button class="btn" id="ask-yes">${yes}</button><button class="btn grey small" id="ask-no">Abbrechen</button></div>`;
  sheet.classList.remove("hidden");
  const close = () => sheet.classList.add("hidden");
  sheet.onclick = e => { if (e.target === sheet) close(); };
  $("ask-no").addEventListener("click", close);
  $("ask-yes").addEventListener("click", () => { close(); onYes(); });
}

function resumeMatch(): void {
  const r = M.load().resume;
  if (!r) return;
  const level = r.level > 0 ? LEVELS[r.level - 1] : endlessLevel(r.map as MapId);
  startMatch(level, r);
}

function toMenu(): void {
  game = null;
  placing = null;
  ghost = null;
  selected = null;
  inMatch(false);
  renderMenu();
  showScreen("s-menu");
}

// ---------- Laden (unten) ----------

const iconCache = new Map<string, HTMLCanvasElement>();
function copyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = src.cloneNode(true) as HTMLCanvasElement;
  c.getContext("2d")!.drawImage(src, 0, 0);
  return c;
}
function plantPic(id: PlantId, size: number): HTMLCanvasElement {
  const key = `${id}:${size}`;
  if (!iconCache.has(key)) iconCache.set(key, plantIcon(id, size));
  return copyCanvas(iconCache.get(key)!);
}
function enemyPic(id: EnemyId, size: number): HTMLCanvasElement {
  const key = `e:${id}:${size}`;
  if (!iconCache.has(key)) iconCache.set(key, enemyIcon(id, size));
  return copyCanvas(iconCache.get(key)!);
}

function buildShop(): void {
  if (!game) return;
  const list = $("shop-list");
  list.innerHTML = "";
  const s = M.load();
  const ids: PlantId[] = [];
  if (!game.hero) ids.push(game.opts.hero);
  for (const id of TOWERS) if (s.plants[id].level > 0) ids.push(id);
  for (const id of ids) {
    const def = PLANTS[id];
    const b = document.createElement("button");
    b.className = `card${def.hero ? " hero" : ""}`;
    b.dataset.id = id;
    b.style.setProperty("--r", rarColor(id));
    b.append(plantPic(id, 52));
    const lvl = s.plants[id].level;
    b.insertAdjacentHTML("beforeend", `<span class="lvl">St.${lvl}</span><span class="name">${def.name}</span><span class="cost">${def.hero ? "Gratis" : def.cost}</span>`);
    b.addEventListener("click", () => {
      if (!game) return;
      if (placing === id) { setPlacing(null); return; }
      if (def.cost > game.seeds) { toast("Zu wenig Samen 🌱"); return; }
      if (!def.hero && !game.hero) { toast("Setze zuerst deine Hauptpflanze"); return; }
      setPlacing(id);
      toast("Zieh die Pflanze auf die Wiese und lass los", 2200);
    });
    list.append(b);
  }
  updateShop();
}

function updateShop(): void {
  if (!game) return;
  for (const el of Array.from($("shop-list").children) as HTMLElement[]) {
    const id = el.dataset.id as PlantId;
    el.classList.toggle("poor", PLANTS[id].cost > game.seeds);
    el.classList.toggle("active", placing === id);
  }
}

function setPlacing(id: PlantId | null): void {
  placing = id;
  ghost = null;
  if (id) { selected = null; closeInfo(); }
  updateShop();
}

// ---------- Fähigkeiten ----------

function buildAbilities(): void {
  const box = $("abilities");
  box.innerHTML = "";
  if (!game) return;
  const abs = game.heroDef.hero?.abilities ?? [];
  abs.forEach((ab, i) => {
    const b = document.createElement("button");
    b.className = `ab${game!.opts.hero === "eisorchidee" ? " ice" : ""}`;
    b.innerHTML = `${ab.icon}<i class="cd"></i><span class="lock">St. ${ab.level}</span>`;
    b.addEventListener("click", () => {
      if (!game) return;
      if (game.heroLevel < ab.level) { toast(`${ab.name}: ab Stufe ${ab.level} der Hauptpflanze`); return; }
      if (!game.useAbility(i)) { toast(`${ab.name} lädt noch …`); return; }
      banner(`${ab.icon} ${ab.name}!`);
      vibrate(30);
    });
    box.append(b);
  });
}

function updateAbilities(): void {
  if (!game) return;
  const abs = game.heroDef.hero?.abilities ?? [];
  const btns = $("abilities").children;
  abs.forEach((ab, i) => {
    const b = btns[i] as HTMLElement | undefined;
    if (!b) return;
    const locked = !game!.hero || game!.heroLevel < ab.level;
    (b.querySelector(".lock") as HTMLElement).classList.toggle("hidden", !locked);
    const p = locked ? 0 : (game!.abilityCd[i] / ab.cooldown) * 100;
    (b.querySelector(".cd") as HTMLElement).style.setProperty("--p", `${p}%`);
    b.classList.toggle("ready", !locked && game!.abilityCd[i] <= 0);
  });
}

// ---------- Anzeige ----------

const hudCache: Record<string, string> = {};
function setText(id: string, v: string): void {
  if (hudCache[id] === v) return;
  hudCache[id] = v;
  $(id).textContent = v;
}

function updateHud(force = false): void {
  if (!game) return;
  if (force) for (const k of Object.keys(hudCache)) delete hudCache[k];
  setText("h-lives", String(game.lives));
  $("h-lives").parentElement!.classList.toggle("low", game.lives <= 30);
  setText("h-seeds", fmt(game.seeds));
  setText("h-wave", Number.isFinite(game.totalWaves) ? `${game.wave}/${game.totalWaves}` : String(game.wave));
  const btn = $<HTMLButtonElement>("btn-wave");
  const key = game.waveActive ? `speed${speed}` : `wave${game.wave}:${game.over}`;
  if (hudCache.btn !== key) {
    hudCache.btn = key;
    if (game.waveActive) {
      btn.className = "btn-wave speed";
      btn.innerHTML = `<b>${speed === 1 ? "▶" : speed === 2 ? "⏩" : "⏭"}</b><small>Tempo ×${speed}</small>`;
    } else {
      btn.className = "btn-wave";
      btn.innerHTML = `<b>▶</b><small>Welle ${game.wave + 1}</small>`;
      renderPreview();
    }
    btn.disabled = !!game.over;
    $("wave-preview").classList.toggle("hidden", game.waveActive);
  }
  updateShop();
  updateAbilities();
  if (selected) renderInfo();
}

function renderPreview(): void {
  if (!game) return;
  const box = $("wave-preview");
  box.innerHTML = "";
  for (const { id, count } of game.nextWavePreview().slice(0, 4)) {
    const d = document.createElement("span");
    d.className = "wp";
    d.append(enemyPic(id, 20));
    d.append(document.createTextNode(count > 1 ? `${count}` : ""));
    box.append(d);
  }
}

$("btn-wave").addEventListener("click", () => {
  if (!game || game.over) return;
  if (game.waveActive) {
    speed = speed >= CONFIG.maxSpeed ? 1 : speed + 1;
    updateHud();
    return;
  }
  if (!game.hero) { toast("Setze zuerst deine Hauptpflanze"); return; }
  startWave();
});

function startWave(): void {
  if (!game || !game.startWave()) return;
  autoT = -1;
  setPlacing(placing && PLANTS[placing].hero ? null : placing);
  updateHud();
}

// ---------- Info zur gewählten Pflanze ----------

function closeInfo(): void {
  selected = null;
  lastInfoKey = "";
  $("info").classList.add("hidden");
  $("shop").classList.remove("hidden");
}

function select(p: Plant | null): void {
  if (!p) { closeInfo(); return; }
  selected = p;
  placing = null;
  ghost = null;
  updateShop();
  lastInfoKey = "";
  renderInfo();
}

function renderInfo(): void {
  if (!game || !selected) return;
  const p = selected;
  const key = `${p.uid}:${p.tiers}:${p.target}:${Math.floor(game.seeds)}:${game.heroLevel}:${p.kills}:${Math.floor(game.heroProgress() * 20)}`;
  if (key === lastInfoKey) return;
  lastInfoKey = key;
  const box = $("info");
  $("shop").classList.add("hidden");
  box.classList.remove("hidden");
  const def = p.def;
  const lvl = M.load().plants[p.id].level;
  box.innerHTML = `
    <div class="info-top">
      <span id="info-ic"></span>
      <div class="title"><b>${def.name}</b> <span class="rar-pill" style="--r:${rarColor(p.id)}">${RARITY[def.rarity].name}</span>
        <small>${p.hero ? `Hauptpflanze · Stufe ${game.heroLevel} im Spiel` : `Pflanzenstufe ${lvl}`} · ${fmt(p.kills)} besiegt</small></div>
      ${def.attack === "keine" || def.attack === "puls" ? "" : `<button class="mini-btn" data-act="target">🎯 ${cap(p.target)}</button>`}
      ${p.hero ? "" : `<button class="mini-btn sell" data-act="sell">💰 ${fmt(game.sellValue(p))}</button>`}
      <button class="mini-btn x" data-act="close">✕</button>
    </div>
    ${p.hero ? heroInfoHtml() : upgradesHtml(p)}`;
  $("info-ic").append(plantPic(p.id, 34));
  box.querySelectorAll<HTMLElement>("[data-act]").forEach(el => el.addEventListener("click", () => infoAction(el.dataset.act!)));
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function upgradesHtml(p: Plant): string {
  const g = game!;
  const cols = [0, 1].map(i => {
    const path = i as 0 | 1;
    const tier = p.tiers[path];
    const pips = [0, 1, 2].map(k => (k < tier ? "●" : "○")).join("");
    if (tier >= 3) return `<div class="up max"><span class="pips">${pips}</span><b>${p.def.paths[path][2].name}</b><small>Voll ausgebaut!</small></div>`;
    const u = p.def.paths[path][tier];
    if (!canUpgrade(p.tiers, path)) {
      return `<div class="up locked"><span class="pips">${pips}</span><b>${u.name}</b><small>Gesperrt: Der andere Weg ist schon weiter ausgebaut.</small></div>`;
    }
    const can = u.cost <= g.seeds;
    return `<button class="up${can ? "" : " cant"}" data-act="up${path}"><span class="pips">${pips}</span><b>${u.name}</b><small>${u.desc}</small><span class="price">🌱 ${fmt(u.cost)}</span></button>`;
  });
  return `<div class="ups">${cols.join("")}</div>`;
}

function heroInfoHtml(): string {
  const g = game!;
  const perks = g.heroDef.hero!.perks;
  const next = perks.find(pk => pk.level > g.heroLevel);
  const abs = g.heroDef.hero!.abilities
    .map(a => `<div class="perk${g.heroLevel >= a.level ? "" : " next"}">${a.icon} <b>${a.name}</b> ${g.heroLevel >= a.level ? "✔ (Knopf links)" : `ab Stufe ${a.level}`}: ${a.desc}</div>`)
    .join("");
  return `<div class="hero-info">
    <div class="xpbar"><i style="width:${Math.round(g.heroProgress() * 100)}%"></i></div>
    ${next ? `<div class="perk next">Stufe ${next.level}: ${next.desc}</div>` : `<div class="perk next">Höchste Stufe erreicht! 🔥</div>`}
    ${abs}
    <div class="perk">Wird stärker, wenn Schädlinge besiegt werden.</div>
  </div>`;
}

function infoAction(act: string): void {
  if (!game || !selected) return;
  const p = selected;
  if (act === "close") { closeInfo(); return; }
  if (act === "target") {
    p.target = TARGET_MODES[(TARGET_MODES.indexOf(p.target) + 1) % TARGET_MODES.length];
  } else if (act === "sell") {
    game.sell(p);
    closeInfo();
    buildShop();
    updateHud();
    return;
  } else if (act === "up0" || act === "up1") {
    const path = act === "up0" ? 0 : 1;
    const cost = game.upgradeCost(p, path);
    if (cost !== null && cost > game.seeds) { toast("Zu wenig Samen 🌱"); return; }
    if (game.upgrade(p, path)) {
      vibrate(15);
      if (p.tiers[path] === 3) banner(`🏅 ${p.def.paths[path][2].name}!`);
    }
  }
  lastInfoKey = "";
  renderInfo();
  updateHud();
}

// ---------- Berühren & Platzieren ----------

function plantAt(x: number, y: number): Plant | null {
  if (!game) return null;
  let best: Plant | null = null, bd = Infinity;
  for (const p of game.plants) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < p.r + 10 && d < bd) { bd = d; best = p; }
  }
  return best;
}

function moveGhost(x: number, y: number): void {
  if (!game || !placing) return;
  const problem = game.placeProblem(placing, x, y);
  const range = computeStats(placing, [0, 0], 1, M.load().plants[placing].level).range;
  ghost = { id: placing, x, y, ok: !problem, range: Math.min(range, 2000) };
}

function tryPlace(): void {
  if (!game || !placing || !ghost) return;
  const problem = game.placeProblem(placing, ghost.x, ghost.y);
  if (problem) { toast(problem); return; }
  const wasHero = !!PLANTS[placing].hero;
  const p = game.place(placing, ghost.x, ghost.y);
  if (!p) return;
  vibrate(12);
  setPlacing(null);
  if (wasHero) {
    buildShop();
    toast(tutorial ? "Super! Jetzt unten rechts ▶ tippen: Die erste Welle kommt" : "Bereit! Starte die Welle mit ▶", 3500);
    if (tutorial) tutorial = 2;
  }
  updateHud();
}

canvas.addEventListener("pointerdown", e => {
  if (!game || paused || modal) return;
  const w = renderer.toWorld(e.clientX, e.clientY);
  if (placing) {
    pointerDown = true;
    fingerOffset = e.pointerType === "touch" ? 44 / renderer.scale : 0;
    moveGhost(w.x, w.y - fingerOffset);
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  select(plantAt(w.x, w.y));
});
canvas.addEventListener("pointermove", e => {
  if (!game || !placing) return;
  if (!pointerDown && e.pointerType !== "mouse") return;
  const w = renderer.toWorld(e.clientX, e.clientY);
  moveGhost(w.x, w.y - (pointerDown ? fingerOffset : 0));
});
canvas.addEventListener("pointerup", () => {
  if (!pointerDown) return;
  pointerDown = false;
  tryPlace();
});
canvas.addEventListener("pointercancel", () => { pointerDown = false; });
canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !pointerDown) ghost = null; });

window.addEventListener("keydown", e => {
  if (!game) return;
  if (e.key === "Escape") { if (placing && game.hero) setPlacing(null); else if (selected) closeInfo(); }
  if (e.key === " ") { e.preventDefault(); $("btn-wave").click(); }
  if (e.key === "p") openPause();
  if (e.key === "q") $("abilities").children[0]?.dispatchEvent(new Event("click"));
});

function vibrate(ms: number): void {
  try { navigator.vibrate?.(ms); } catch { /* egal */ }
}

// ---------- Ereignisse aus dem Spiel ----------

function handleEvents(events: GameEvent[]): void {
  if (!game) return;
  renderer.handle(events, game);
  for (const ev of events) {
    switch (ev.type) {
      case "waveStart": {
        const boss = makeWave(ev.wave).groups.some(g => ENEMIES[g.id].boss);
        banner(boss ? `⚠️ Boss-Welle!<small>Welle ${ev.wave}</small>` : `Welle ${ev.wave}`);
        break;
      }
      case "waveEnd":
        toast(`Welle geschafft! +${ev.bonus}${ev.income ? ` +${ev.income} Nektar` : ""} 🌱`);
        if (!game.over) {
          M.saveResume(game.snapshot());
          if (M.load().settings.auto) autoT = 1.5;
          if (tutorial === 2 && ev.wave >= 1) {
            tutorial = 3;
            setTimeout(() => toast("Tipp: Kaufe unten Pflanzen mit deinen Samen 🌱 und tippe sie an, um sie zu verbessern", 4500), 1900);
          }
        }
        break;
      case "heroLevel": {
        const ab = game.heroDef.hero?.abilities.find(a => a.level === ev.level);
        if (ab) banner(`${ab.icon} ${ab.name} bereit!<small>Tippe links auf den Knopf</small>`);
        if (selected?.hero) { lastInfoKey = ""; renderInfo(); }
        break;
      }
      case "kill":
        if (ev.boss) { banner("👑 Boss besiegt!"); vibrate(60); }
        break;
      case "leak":
        vibrate(25);
        break;
      case "newEnemy":
        seenThisMatch.add(ev.id);
        if (!M.load().seen.includes(ev.id)) { M.markSeen([ev.id]); enemyQueue.push(ev.id); if (!modal) showNewEnemy(); }
        break;
      case "win":
      case "lose":
        endT = 1.3;
        setPlacing(null);
        closeInfo();
        break;
      default:
        break;
    }
  }
}

const enemyQueue: EnemyId[] = [];
function showNewEnemy(): void {
  const id = enemyQueue.shift();
  if (!id) return;
  const def = ENEMIES[id];
  modal = true;
  const box = $("s-reveal");
  box.innerHTML = `<div class="box enemy-new"><p class="sub">Neuer Schädling!</p><div id="ne-ic"></div><h2>${def.name}</h2>
    <p class="tip">${def.tip}</p><p class="sub">❤️ ${fmt(def.hp)} Leben · ${def.speed > 60 ? "sehr schnell" : def.speed > 35 ? "flott" : "langsam"}${def.flying ? " · fliegt" : ""}${def.camo ? " · getarnt" : ""}</p>
    <button class="btn" id="ne-ok">Verstanden</button></div>`;
  $("ne-ic").append(enemyPic(id, 110));
  showScreen("s-reveal");
  $("ne-ok").addEventListener("click", () => {
    if (enemyQueue.length) { showNewEnemy(); return; }
    modal = false;
    showScreen(null);
  });
}

// ---------- Pause ----------

$("h-pause").addEventListener("click", () => openPause());

function openPause(): void {
  if (!game || game.over || modal) return;
  paused = true;
  const s = M.load();
  const box = $("s-pause");
  box.innerHTML = `<div class="box"><h2>Pause</h2>
    <p class="sub">${game.level.n ? `Level ${game.level.n}` : "Endlos"} · ${MAPS[game.level.map].name} · Welle ${game.wave}</p>
    <button class="btn" id="p-go">Weiter</button>
    <label class="toggle">Wellen automatisch starten <input type="checkbox" id="p-auto" ${s.settings.auto ? "checked" : ""}></label>
    <div class="row"><button class="btn grey small" id="p-restart">Neu starten</button><button class="btn grey small" id="p-menu">Zum Menü</button></div>
    <p class="sub">Dein Spiel wird nach jeder Welle gespeichert. Im Menü kannst du weiterspielen.</p></div>`;
  showScreen("s-pause");
  $("p-go").addEventListener("click", () => { paused = false; showScreen(null); });
  $<HTMLInputElement>("p-auto").addEventListener("change", e => M.setAuto((e.target as HTMLInputElement).checked));
  $("p-restart").addEventListener("click", () => {
    if (!game) return;
    const lv = game.level;
    M.saveResume(null);
    startMatch(lv);
  });
  $("p-menu").addEventListener("click", () => toMenu());
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game && !paused && !game.over && !modal) openPause();
});

// ---------- Ende einer Partie ----------

function showEnd(): void {
  if (!game) return;
  const g = game;
  const won = g.over === "win";
  const sum = M.finishMatch({
    level: g.level, won, wave: g.wave, lives: g.lives, maxLives: g.maxLives, heroLevel: g.heroLevel,
    stats: g.stats, seen: [...seenThisMatch]
  });
  const endless = g.level.n === 0;
  const chips: string[] = [];
  if (sum.dust > 0) chips.push(`<span class="rw-chip dust">+${fmt(sum.dust)} 🌼 Blütenstaub</span>`);
  if (sum.packs.normal) chips.push(`<span class="rw-chip pack">🎁 Samentüte ×${sum.packs.normal}</span>`);
  if (sum.packs.gold) chips.push(`<span class="rw-chip pack">🌟 Goldene Tüte ×${sum.packs.gold}</span>`);
  if (sum.plant) chips.push(`<span class="rw-chip new">${sum.plantWasNew ? "🆕" : "🃏"} ${PLANTS[sum.plant].name}${sum.plantWasNew ? " freigeschaltet!" : " +5 Karten"}</span>`);
  if (sum.gLevelAfter > sum.gLevelBefore) chips.push(`<span class="rw-chip ach">⬆️ Gärtnerstufe ${sum.gLevelAfter}</span>`);
  for (const a of sum.achievements) chips.push(`<span class="rw-chip ach">${a.icon} ${a.name}</span>`);
  if (sum.endlessRecord) chips.push(`<span class="rw-chip new">🏆 Neuer Rekord!</span>`);
  const stars = endless ? "" : `<div class="stars">${[1, 2, 3].map(i => `<span class="s${i <= sum.stars ? " on" : ""}" style="animation-delay:${0.2 + i * 0.25}s">★</span>`).join("")}</div>`;
  const next = !endless && won && g.level.n < LEVELS.length ? LEVELS[g.level.n] : null;
  const packs = M.load().packs;
  const box = $("s-end");
  box.innerHTML = `<div class="box">
    <h2 class="${won ? "win" : "lose"}">${endless ? `Welle ${Math.max(0, g.wave - 1)} geschafft` : won ? "Garten gerettet!" : "Die Schädlinge waren zu viele"}</h2>
    <p class="sub">${endless ? `Endlos · ${MAPS[g.level.map].name}` : `Level ${g.level.n} · ${MAPS[g.level.map].name}`}${won ? ` · ❤️ ${g.lives} übrig` : ` · bis Welle ${g.wave}`}</p>
    ${stars}
    <div class="rewards">${chips.join("")}</div>
    ${!won && !endless ? `<p class="sub">Tipp: Verbessere deine Pflanzen und werte sie in der Sammlung auf. Panzerkäfer mögen kein Feuer, Getarnte siehst du nur mit 👁.</p>` : ""}
    ${next ? `<button class="btn" id="e-next">Weiter: Level ${next.n}</button>` : ""}
    <div class="row">
      <button class="btn ${next ? "grey small" : ""}" id="e-again">Nochmal</button>
      ${packs.normal + packs.gold > 0 ? `<button class="btn gold small" id="e-packs">🎁 Tüten (${packs.normal + packs.gold})</button>` : ""}
    </div>
    <button class="btn grey small" id="e-menu">Menü</button>
  </div>`;
  showScreen("s-end");
  game = null;
  inMatch(false);
  renderer.draw(g, 0, clock, null, null);
  const lv = g.level;
  $("e-next")?.addEventListener("click", () => startMatch(next!));
  $("e-again").addEventListener("click", () => startMatch(lv));
  $("e-packs")?.addEventListener("click", () => { renderPacks(); showScreen("s-packs"); });
  $("e-menu").addEventListener("click", () => toMenu());
}

// ---------- Hauptmenü ----------

let previewRaf = 0;
function startPreview(): void {
  cancelAnimationFrame(previewRaf);
  const c = document.getElementById("hero-cv") as HTMLCanvasElement | null;
  if (!c) return;
  const ctx = c.getContext("2d")!;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = 150;
  c.width = c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const hero = M.load().hero;
  const loop = (now: number) => {
    const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawPlant(ctx, hero, size / 2, size / 2, 50, { t, angle: -Math.PI / 2 + Math.sin(t * 0.8) * 0.8, tiers: [0, 0], fireT: (t % 1.6) });
    previewRaf = requestAnimationFrame(loop);
  };
  previewRaf = requestAnimationFrame(loop);
}
function stopPreview(): void { cancelAnimationFrame(previewRaf); }

function renderMenu(): void {
  const s = M.load();
  const gl = M.gardener();
  const next = LEVELS[Math.min(LEVELS.length, s.unlocked) - 1];
  const r = s.resume;
  const packs = s.packs.normal + s.packs.gold;
  const ready = (TOWERS as PlantId[]).concat(HEROES).filter(id => M.canLevelUp(id)).length;
  const box = $("s-menu");
  box.innerHTML = `<div class="wrap">
    <div class="top-bar">
      <div class="glevel" style="flex:1"><span class="lv">${gl.level}</span><div class="bar"><small>Gärtnerstufe · ${fmt(gl.into)}/${fmt(gl.need)}</small><div class="bar-bg"><i style="width:${Math.round((gl.into / gl.need) * 100)}%"></i></div></div></div>
      <span class="dust-chip">🌼 ${fmt(s.dust)}</span>
    </div>
    <div class="logo"><h1>Wurzelwacht</h1><p>Verteidige deinen Garten!</p></div>
    <div class="hero-stage"><canvas id="hero-cv"></canvas></div>
    ${r ? `<button class="btn gold" id="m-resume">⏯ Weiterspielen<small>${r.level ? `Level ${r.level}` : "Endlos"} · ${MAPS[r.map as MapId].name} · nach Welle ${r.wave}</small></button>` : ""}
    <button class="btn" id="m-play">▶ Spielen<small>Level ${next.n} · ${MAPS[next.map].name}</small></button>
    ${M.giftAvailable() ? `<button class="btn purple" id="m-gift">🎁 Tagesgeschenk abholen<small>Eine Samentüte + 50 Blütenstaub</small></button>` : ""}
    <div class="tiles">
      <button class="tile" id="m-plants"><span class="ic">🌿</span>Pflanzen${ready ? `<span class="badge">${ready}</span>` : ""}</button>
      <button class="tile" id="m-packs"><span class="ic">🎁</span>Tüten${packs ? `<span class="badge">${packs}</span>` : ""}</button>
      <button class="tile" id="m-ach"><span class="ic">🏆</span>Erfolge ${s.ach.length}/${M.ACHIEVEMENTS.length}</button>
      <button class="tile" id="m-help"><span class="ic">📖</span>So geht's</button>
    </div>
  </div>`;
  $("m-resume")?.addEventListener("click", resumeMatch);
  $("m-play").addEventListener("click", () => { renderLevels(); showScreen("s-levels"); });
  $("m-gift")?.addEventListener("click", () => {
    if (M.claimGift()) { renderPacks(); showScreen("s-packs"); }
  });
  $("m-plants").addEventListener("click", () => { renderPlants(); showScreen("s-plants"); });
  $("m-packs").addEventListener("click", () => { renderPacks(); showScreen("s-packs"); });
  $("m-ach").addEventListener("click", () => { renderAch(); showScreen("s-ach"); });
  $("m-help").addEventListener("click", () => { renderHelp(); showScreen("s-help"); });
}

function topBar(title: string, backTo: () => void, extra = ""): HTMLElement {
  const div = document.createElement("div");
  div.className = "top-bar";
  div.innerHTML = `<button class="back">‹</button><h2>${title}</h2>${extra}`;
  div.querySelector(".back")!.addEventListener("click", backTo);
  return div;
}
const backToMenu = () => { renderMenu(); showScreen("s-menu"); };

// ---------- Level-Auswahl ----------

function renderLevels(): void {
  const s = M.load();
  const box = $("s-levels");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  wrap.append(topBar("Level", backToMenu, `<span class="dust-chip">⭐ ${M.totalStars()}/${LEVELS.length * 3}</span>`));
  for (const mapId of MAP_ORDER) {
    const map = MAPS[mapId];
    const sec = document.createElement("div");
    sec.className = "map-box";
    sec.innerHTML = `<h3>${map.name}</h3><p>${map.desc}</p><div class="lv-grid"></div>`;
    const grid = sec.querySelector(".lv-grid")!;
    for (const L of LEVELS.filter(l => l.map === mapId)) {
      const b = document.createElement("button");
      const st = s.stars[L.n] ?? 0;
      const open = L.n <= s.unlocked;
      b.className = `lv${open ? "" : " locked"}${open && st === 0 ? " next" : ""}`;
      b.innerHTML = open
        ? `${L.n}<small>${[1, 2, 3].map(i => (i <= st ? "★" : `<span class="off">★</span>`)).join("")}</small>`
        : `🔒<small style="color:inherit">${L.n}</small>`;
      b.addEventListener("click", () => {
        if (!open) { toast(`Schaffe zuerst Level ${L.n - 1}`); return; }
        openLevelSheet(L);
      });
      grid.append(b);
    }
    const eb = document.createElement("button");
    const eOpen = M.endlessUnlocked(mapId);
    eb.className = `btn ${eOpen ? "purple" : "grey"} small endless`;
    eb.innerHTML = eOpen ? `♾️ Endlos-Modus<small>Rekord: Welle ${s.endless[mapId] ?? 0}</small>` : `🔒 Endlos-Modus<small>Schaffe alle Level dieser Karte</small>`;
    eb.addEventListener("click", () => { if (eOpen) startLevel(endlessLevel(mapId)); });
    sec.append(eb);
    wrap.append(sec);
  }
  box.append(wrap);
}

function openLevelSheet(L: LevelDef): void {
  const s = M.load();
  const st = s.stars[L.n] ?? 0;
  const rw = M.levelReward(L.n);
  const kinds = new Set<EnemyId>();
  for (let w = 1; w <= L.waves; w++) for (const g of makeWave(w).groups) kinds.add(g.id);
  const sheet = $("s-sheet");
  sheet.innerHTML = `<div class="sheet-in">
    <h3>Level ${L.n} · ${MAPS[L.map].name}</h3>
    <p class="desc">${L.waves} Wellen · Schädlinge ${Math.round(L.hpMul * 100)} % stark</p>
    <div class="need" id="ls-en" style="flex-wrap:wrap;gap:4px"></div>
    <p class="desc">${st ? `Deine Sterne: ${"★".repeat(st)}${"☆".repeat(3 - st)}` : `Belohnung beim ersten Schaffen: 🌼 ${rw.dust}, ${rw.pack === "gold" ? "🌟 Goldene Samentüte" : "🎁 Samentüte"}${rw.plant ? `, 🆕 ${PLANTS[rw.plant].name}` : ""}`}</p>
    <p class="desc" style="font-size:12px;opacity:0.8">★ geschafft · ★★ mindestens 60 Leben übrig · ★★★ kein Leben verloren</p>
    <button class="btn" id="ls-go">Los geht's!</button>
    <button class="btn grey small" id="ls-x">Zurück</button></div>`;
  const en = $("ls-en");
  for (const id of ENEMY_ORDER.filter(k => kinds.has(k))) en.append(s.seen.includes(id) ? enemyPic(id, 34) : Object.assign(document.createElement("span"), { textContent: "❓", style: "font-size:24px;width:34px;text-align:center" }));
  sheet.classList.remove("hidden");
  const close = () => sheet.classList.add("hidden");
  sheet.onclick = e => { if (e.target === sheet) close(); };
  $("ls-x").addEventListener("click", close);
  $("ls-go").addEventListener("click", () => { close(); startLevel(L); });
}

// ---------- Pflanzen-Sammlung ----------

function renderPlants(): void {
  const s = M.load();
  const box = $("s-plants");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  wrap.append(topBar("Pflanzen", backToMenu, `<span class="dust-chip">🌼 ${fmt(s.dust)}</span>`));
  const mk = (title: string, ids: PlantId[]) => {
    const t = document.createElement("div");
    t.className = "section-title";
    t.textContent = title;
    wrap.append(t);
    const grid = document.createElement("div");
    grid.className = "grid3";
    for (const id of ids) grid.append(plantCard(id));
    wrap.append(grid);
  };
  mk("Hauptpflanzen (legendär)", HEROES);
  mk("Verteidiger", [...TOWERS].sort((a, b) => RARITY[PLANTS[a].rarity].order - RARITY[PLANTS[b].rarity].order));
  const note = document.createElement("p");
  note.className = "rates";
  note.textContent = "Karten bekommst du aus Samentüten. Mit Karten und Blütenstaub werden Pflanzen dauerhaft stärker (+10 % Schaden pro Stufe).";
  wrap.append(note);
  box.append(wrap);
}

function plantCard(id: PlantId): HTMLElement {
  const s = M.load();
  const p = s.plants[id];
  const def = PLANTS[id];
  const b = document.createElement("button");
  const locked = p.level === 0;
  b.className = `pcard${locked ? " locked" : ""}${def.hero && s.hero === id ? " chosen" : ""}`;
  b.style.setProperty("--r", rarColor(id));
  b.append(plantPic(id, 64));
  const need = M.cardsNeeded(id);
  const max = p.level >= CONFIG.maxPlantLevel;
  b.insertAdjacentHTML("beforeend", `
    ${locked ? "" : `<span class="lvtag">St.${p.level}</span>`}
    ${M.canLevelUp(id) ? `<span class="up-ready">↑</span>` : ""}
    <b>${def.name}</b><span class="rar">${RARITY[def.rarity].name}</span>
    ${locked ? `<span class="cards">🔒 noch nicht gefunden</span>` : max ? `<span class="cards">Höchste Stufe</span>` :
      `<div class="bar-bg"><i class="${p.cards >= need ? "full" : ""}" style="width:${Math.min(100, (p.cards / need) * 100)}%"></i></div><span class="cards">🃏 ${p.cards}/${need}</span>`}`);
  b.addEventListener("click", () => openPlantSheet(id));
  return b;
}

function openPlantSheet(id: PlantId): void {
  const s = M.load();
  const p = s.plants[id];
  const def = PLANTS[id];
  const locked = p.level === 0;
  const st = computeStats(id, [0, 0], 1, Math.max(1, p.level));
  const statRows: [string, string][] = [];
  if (def.attack !== "keine") {
    statRows.push(["Schaden", `${+st.dmg.toFixed(1)} ${DMG_NAMES[st.type]}`]);
    if (st.rate > 0) statRows.push(["Tempo", `${+st.rate.toFixed(2)} / Sek.`]);
    statRows.push(["Reichweite", st.range > 2000 ? "ganze Karte" : String(Math.round(st.range))]);
  }
  const extra: string[] = [];
  if (st.income) extra.push(`+${st.income} Samen pro Welle`);
  if (st.camo) extra.push("👁 sieht Getarnte");
  if (st.splash) extra.push("Flächenschaden");
  if (st.pierce > 1 && def.attack === "geschoss" && !st.splash) extra.push(`durchbohrt ${st.pierce}`);
  if (st.slow < 1) extra.push("verlangsamt");
  if (st.chain) extra.push(`springt ${st.chain}×`);
  if (!st.hitsAir) extra.push("trifft keine Flieger");
  statRows.push(["Kosten im Spiel", def.hero ? "gratis (1×)" : `🌱 ${def.cost}`]);
  if (extra.length) statRows.push(["Besonders", extra.join(", ")]);
  const need = M.cardsNeeded(id), dust = M.dustNeeded(id);
  const maxed = p.level >= CONFIG.maxPlantLevel;
  const reward = Object.entries(M.LEVEL_PLANT).find(([, pid]) => pid === id);
  const sheet = $("s-sheet");
  sheet.innerHTML = `<div class="sheet-in" style="--r:${rarColor(id)}">
    <div class="detail-head"><span id="pd-ic"></span><div class="meta"><span class="rar-pill">${RARITY[def.rarity].name}</span><h3>${def.name}</h3><small>${def.role}${locked ? "" : ` · Stufe ${p.level}`}</small></div></div>
    <p class="desc">${def.desc}</p>
    <div class="stats">${statRows.map(([k, v]) => `<div class="stat">${k}<b>${v}</b></div>`).join("")}</div>
    ${def.hero ? `<div class="perks">${def.hero.perks.map(pk => `<div class="p"><i>St.${pk.level}</i>${pk.desc}</div>`).join("")}
      ${def.hero.abilities.map(a => `<div class="p"><i>${a.icon}</i><b>${a.name}</b>: ${a.desc}</div>`).join("")}</div>` :
      `<div class="perks">${def.paths.map((path, i) => `<div class="p"><i>${i ? "B" : "A"}</i>${path.map(u => u.name).join(" → ")}</div>`).join("")}<div class="p"><i></i><small>Im Spiel: ein Weg bis Stufe 3, der andere bis Stufe 1.</small></div></div>`}
    ${locked ? `<p class="desc"><b>Noch nicht gefunden.</b> Steckt in Samentüten (${RARITY[def.rarity].name}).${reward ? ` Sicher als Belohnung für Level ${reward[0]}.` : ""}</p>` :
      maxed ? `<p class="desc"><b>Höchste Stufe erreicht!</b></p>` :
      `<div class="need"><span>🃏 ${p.cards}/${need}</span><span>🌼 ${fmt(s.dust)}/${fmt(dust)}</span></div>
       <button class="btn gold" id="pd-up" ${M.canLevelUp(id) ? "" : "disabled"}>Aufwerten auf Stufe ${p.level + 1}<small>+10 % Schaden${def.id === "nektarbluete" ? ", +5 % Nektar" : ""}</small></button>`}
    ${def.hero && !locked && s.hero !== id ? `<button class="btn" id="pd-hero">Als Hauptpflanze wählen</button>` : ""}
    <button class="btn grey small" id="pd-x">Schließen</button></div>`;
  $("pd-ic").append(plantPic(id, 84));
  sheet.classList.remove("hidden");
  const close = () => { sheet.classList.add("hidden"); renderPlants(); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  $("pd-x").addEventListener("click", close);
  $("pd-up")?.addEventListener("click", () => {
    if (M.levelUp(id)) { vibrate(30); openPlantSheet(id); toast(`${def.name} ist jetzt Stufe ${M.load().plants[id].level}! 🌿`); }
  });
  $("pd-hero")?.addEventListener("click", () => { M.setHero(id); close(); toast(`${def.name} ist deine Hauptpflanze`); });
}

// ---------- Samentüten ----------

function renderPacks(): void {
  const s = M.load();
  const box = $("s-packs");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  wrap.append(topBar("Samentüten", backToMenu, `<span class="dust-chip">🌼 ${fmt(s.dust)}</span>`));
  for (const kind of ["normal", "gold"] as PackKind[]) {
    const P = PACKS[kind];
    const row = document.createElement("div");
    row.className = "pack";
    row.innerHTML = `<div class="bag${kind === "gold" ? " gold" : ""}">${kind === "gold" ? "🌟" : "🌱"}${s.packs[kind] ? `<span class="n">${s.packs[kind]}</span>` : ""}</div>
      <div class="txt"><b>${P.name}</b><small>${P.cards} Karten${kind === "gold" ? ", mindestens eine epische" : ""}</small>
      <div class="row" style="display:flex;gap:6px">
        <button class="btn small" data-open="${kind}" ${s.packs[kind] ? "" : "disabled"}>Öffnen</button>
        <button class="btn small purple" data-buy="${kind}" ${s.dust >= P.price ? "" : "disabled"}>🌼 ${fmt(P.price)}</button>
      </div></div>`;
    wrap.append(row);
  }
  const rates = document.createElement("p");
  rates.className = "rates";
  rates.innerHTML = (Object.keys(RARITY) as (keyof typeof RARITY)[]).map(r => `<span style="color:${RARITY[r].color};font-weight:900">${RARITY[r].name}</span> ${RARITY[r].weight} %`).join(" · ") +
    "<br>Blütenstaub 🌼 bekommst du für Level, Erfolge und das Tagesgeschenk.";
  wrap.append(rates);
  box.append(wrap);
  wrap.querySelectorAll<HTMLButtonElement>("[data-open]").forEach(b => b.addEventListener("click", () => revealPack(b.dataset.open as PackKind)));
  wrap.querySelectorAll<HTMLButtonElement>("[data-buy]").forEach(b => b.addEventListener("click", () => {
    if (M.buyPack(b.dataset.buy as PackKind)) { vibrate(15); renderPacks(); }
  }));
}

function revealPack(kind: PackKind): void {
  const cards = M.openPack(kind);
  if (!cards) return;
  vibrate(40);
  const box = $("s-reveal");
  box.innerHTML = `<div class="reveal"><h2>${PACKS[kind].name}</h2><div class="rcards"></div><button class="btn" id="rv-ok">Weiter</button></div>`;
  const grid = box.querySelector(".rcards")!;
  cards.forEach((c, i) => {
    const el = document.createElement("div");
    el.className = `rcard ${c.rarity}`;
    el.style.setProperty("--r", RARITY[c.rarity].color);
    el.style.animationDelay = `${0.25 + i * 0.32}s`;
    el.append(plantPic(c.id, 60));
    el.insertAdjacentHTML("beforeend", `${c.isNew ? `<span class="new">NEU!</span>` : ""}<b>${PLANTS[c.id].name}</b><span class="rar">${RARITY[c.rarity].name}</span><span class="cnt">×${c.count}</span>`);
    grid.append(el);
  });
  showScreen("s-reveal");
  $("rv-ok").addEventListener("click", () => {
    const left = M.load().packs[kind];
    if (left > 0) revealPack(kind);
    else { renderPacks(); showScreen("s-packs"); }
  });
  if (M.load().packs[kind] > 0) $("rv-ok").textContent = `Nächste Tüte (${M.load().packs[kind]})`;
}

// ---------- Erfolge ----------

function renderAch(): void {
  const s = M.load();
  const box = $("s-ach");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  wrap.append(topBar("Erfolge", backToMenu, `<span class="dust-chip">${s.ach.length}/${M.ACHIEVEMENTS.length}</span>`));
  const list = [...M.ACHIEVEMENTS].sort((a, b) => Number(s.ach.includes(b.id)) - Number(s.ach.includes(a.id)));
  for (const a of list) {
    const done = s.ach.includes(a.id);
    const row = document.createElement("div");
    row.className = `ach${done ? "" : " off"}`;
    row.innerHTML = `<span class="ic">${a.icon}</span><div class="t"><b>${a.name}</b><small>${a.desc}</small></div><span class="rw">${done ? "✔" : `🌼 ${a.dust}`}</span>`;
    wrap.append(row);
  }
  box.append(wrap);
}

// ---------- Hilfe & Lexikon ----------

function renderHelp(): void {
  const s = M.load();
  const box = $("s-help");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  wrap.append(topBar("So geht's", backToMenu));
  wrap.insertAdjacentHTML("beforeend", `<ul class="help-list">
    <li><span>🐛</span><div>Schädlinge krabbeln den Weg entlang. Jeder, der durchkommt, kostet ❤️ Leben. Bei 0 ist das Level verloren.</div></li>
    <li><span>🌹</span><div>Zuerst setzt du deine <b>legendäre Hauptpflanze</b>. Sie ist gratis, sehr stark und steigt im Spiel bis Stufe 10 auf. Ab Stufe 4 und 10 hat sie Fähigkeiten (Knöpfe links).</div></li>
    <li><span>🌱</span><div>Mit <b>Samen</b> kaufst du unten weitere Pflanzen. Zieh sie neben den Weg und lass los. Samen gibt es für besiegte Schädlinge und jede geschaffte Welle.</div></li>
    <li><span>⬆️</span><div>Tippe eine Pflanze an, um sie zu <b>verbessern</b>: zwei Wege mit je 3 Stufen. Ein Weg geht bis 3, der andere bis 1. Dort stellst du auch ein, wen sie angreift (🎯).</div></li>
    <li><span>▶</span><div>Der grüne Knopf startet die nächste Welle. Während der Welle schaltet er das Tempo (×1, ×2, ×3).</div></li>
    <li><span>🎁</span><div>Für Level, Erfolge und Gärtnerstufen bekommst du <b>Samentüten</b> mit Pflanzenkarten. Seltenheiten: Gewöhnlich, Selten, Episch, Legendär. Mit Karten und 🌼 Blütenstaub werden Pflanzen dauerhaft stärker.</div></li>
    <li><span>⭐</span><div>Bis zu 3 Sterne pro Level. Nach jeder Karte wartet der <b>Endlos-Modus</b>: Wie weit kommst du?</div></li>
  </ul>
  <div class="section-title">Schädlings-Lexikon</div>`);
  for (const id of ENEMY_ORDER) {
    const def = ENEMIES[id];
    const known = s.seen.includes(id);
    const row = document.createElement("div");
    row.className = `lex${known ? "" : " unknown"}`;
    if (known) row.append(enemyPic(id, 44));
    else row.insertAdjacentHTML("beforeend", `<span style="font-size:30px;width:44px;text-align:center">❓</span>`);
    row.insertAdjacentHTML("beforeend", known
      ? `<div class="t"><b>${def.name}</b> · ❤️ ${def.hp}<br>${def.tip}</div>`
      : `<div class="t"><b>???</b><br>Noch nicht entdeckt</div>`);
    wrap.append(row);
  }
  box.append(wrap);
}

// ---------- Spielschleife ----------

let last = performance.now();
let acc = 0;
let clock = 0;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (game) {
    const running = !paused && !modal;
    if (running) {
      acc += dt * (game.waveActive ? speed : 1);
      let n = 0;
      while (acc >= STEP && n < 10) {
        game.step(STEP);
        acc -= STEP;
        n++;
      }
      if (n >= 10) acc = 0;
      handleEvents(game.drainEvents());
      if (autoT > 0) {
        autoT -= dt;
        if (autoT <= 0 && game && !game.waveActive && !game.over) startWave();
      }
      if (endT > 0) {
        endT -= dt;
        if (endT <= 0) { showEnd(); requestAnimationFrame(frame); return; }
      }
    }
    if (game) {
      renderer.draw(game, running ? dt * (game.waveActive ? speed : 1) : 0, clock, selected, ghost);
      updateHud();
    }
  }
  requestAnimationFrame(frame);
}

// ---------- Start ----------

// Für automatische Tests im Browser
(window as unknown as Record<string, unknown>).__ww = { get game() { return game; }, renderer };

M.load();
toMenu();
if (M.load().totals.games === 0 && !M.load().resume) { renderHelp(); showScreen("s-help"); }
requestAnimationFrame(frame);

if ("serviceWorker" in navigator && import.meta.env.PROD && window.self === window.top) {
  import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true })).catch(() => { /* egal */ });
}
