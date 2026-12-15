// START DES SPIELS: verbindet Spielwelt, Zeichnen, Steuerung und Bildschirme.
import "./style.css";
import { CONFIG } from "./config";
import { World, type ItemType } from "./world";
import { Renderer, drawCritter, drawItem } from "./render";
import { Input } from "./input";
import { RIVALS, type Kind } from "./roster";
import {
  getAchievements, getBest, getDaily, getLevelStats, getLook, getTopRuns, getUnlocked, progressState,
  saveRun, setLook, todayKey, DAILY_ATTEMPTS,
} from "./storage";
import { levelInfo, percentForStars, starsFor, type LevelInfo } from "./levels";
import { ACHIEVEMENTS, ANIMALS, COLORS, isMet, needText, needValue } from "./progress";
import { Rng } from "./rng";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => n.toLocaleString("de-DE");
const pctText = (p: number) => p.toFixed(1).replace(".", ",") + " %";
const starsHtml = (n: number) => [1, 2, 3].map(k => `<span class="${k <= n ? "on" : "off"}" style="animation-delay:${0.15 + k * 0.18}s">★</span>`).join("");
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const canvas = $<HTMLCanvasElement>("game");
const renderer = new Renderer(canvas, $<HTMLCanvasElement>("mini"));
const input = new Input(canvas);

const hud = $("hud"), hudScore = $("hud-score"), hudTimer = $("hud-timer"), hudPct = $("hud-pct");
const hudLevel = $("hud-level"), hudGoal = $("hud-goal"), goalFill = $("goalfill"), hudFx = $("hud-fx");
const banner = $("banner");
const screens = {
  start: $("screen-start"), end: $("screen-end"), pause: $("screen-pause"), top: $("screen-top"),
  help: $("screen-help"), looks: $("screen-looks"), ach: $("screen-ach"),
};

type State = "start" | "play" | "end";
type Mode = "level" | "daily";
let state: State = "start";
let mode: Mode = "level";
let level: LevelInfo = levelInfo(getUnlocked());
let selected = getUnlocked();
let world: World = makeWorld(level);
let acc = 0;
let last = performance.now();
let clock = 0;
let overTimer = 0;
let paused = false;
let starsShown = 0;
let runTypes: ItemType[] = [];
let newLooks = false;
const STEP = 1 / 60;

function show(which: keyof typeof screens | null): void {
  for (const [k, el] of Object.entries(screens)) el.classList.toggle("hidden", k !== which);
}

// ── Runde aufbauen ─────────────────────────────────────────
function colorDistance(a: string, b: string): number {
  const p = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const [x, y] = [p(a), p(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
const SPARE_COLORS = ["#8d6e63", "#607d8b", "#c0ca33", "#ff7043", "#5c6bc0", "#26a69a"];

function makeWorld(info: LevelInfo): World {
  const w = new World({ seed: info.seed, items: true });
  const rng = new Rng(info.seed ^ 0x9e3779b9);
  const W = w.w, H = w.h;
  const look = getLook();
  const hx = W / 2 + rng.range(-6, 6), hy = H / 2 + rng.range(-6, 6);
  const hero = w.addPlayer({ name: "Du", color: look.color, isHuman: true, x: Math.floor(hx) + 0.5, y: Math.floor(hy) + 0.5 });
  renderer.kinds.set(hero.id, look.kind);
  // Gegner rundherum verteilen, mit Abstand zum Spieler und zueinander
  const taken: { x: number; y: number }[] = [{ x: hx, y: hy }];
  const used = [look.color];
  for (const r of RIVALS.slice(0, info.bots)) {
    let best = { x: 10, y: 10 }, bestD = -1;
    for (let k = 0; k < 60; k++) {
      const x = rng.range(8, W - 8), y = rng.range(8, H - 8);
      const d = Math.min(...taken.map(t => Math.hypot(t.x - x, t.y - y)));
      if (d > bestD) { bestD = d; best = { x, y }; }
    }
    taken.push(best);
    // Gegner bekommt eine andere Farbe, falls sie deiner zu ähnlich ist
    let color = r.color;
    if (used.some(u => colorDistance(u, color) < 90)) color = SPARE_COLORS.find(c => used.every(u => colorDistance(u, c) >= 90)) ?? color;
    used.push(color);
    const p = w.addPlayer({ name: r.name, color, style: r.style, speed: info.botSpeed, x: Math.floor(best.x) + 0.5, y: Math.floor(best.y) + 0.5 });
    p.angle = p.targetAngle = rng.range(-Math.PI, Math.PI);
    renderer.kinds.set(p.id, r.kind);
  }
  return w;
}

/** Tageskarte: Startwert aus dem Datum, damit alle dieselbe Karte bekommen. */
function dailyInfo(): LevelInfo {
  let h = 2166136261;
  for (const ch of "revier-" + todayKey()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return { level: 0, goal: 0, bots: 5, botSpeed: CONFIG.bots.speed, seed: h >>> 0 };
}

function begin(info: LevelInfo, m: Mode): void {
  mode = m;
  level = info;
  if (m === "level") selected = info.level;
  world = makeWorld(info);
  renderer.reset(world);
  input.reset();
  acc = 0; overTimer = 0; paused = false; starsShown = 0; lastHud = ""; runTypes = [];
  state = "play";
  show(null);
  hud.classList.remove("hidden");
  hud.classList.toggle("daily", m === "daily");
  if (m === "daily") {
    const d = getDaily();
    hudLevel.textContent = "Tageskarte";
    hudGoal.textContent = "Fläche";
    showBanner("Tageskarte", `Versuch ${DAILY_ATTEMPTS - d.attemptsLeft + 1} von ${DAILY_ATTEMPTS}`);
    return;
  }
  hudLevel.textContent = `Level ${info.level}`;
  hudGoal.textContent = `Ziel ${fmt(info.goal)} %`;
  // Markierungen für 1, 2 und 3 Sterne auf dem Ziel-Balken
  const full = percentForStars(info.goal, 3) * 1.08;
  for (const k of [1, 2, 3]) {
    const mk = $(`mark${k}`);
    mk.style.left = `${(percentForStars(info.goal, k) / full) * 100}%`;
    mk.classList.remove("got");
  }
  showBanner(`Level ${info.level}`, `Ziel: ${fmt(info.goal)} % der Karte`);
}
const startRound = (lvl: number) => begin(levelInfo(lvl), "level");
const startDaily = () => { if (getDaily().attemptsLeft > 0) begin(dailyInfo(), "daily"); };

function showBanner(text: string, sub = ""): void {
  banner.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : "");
  banner.classList.remove("hidden");
  banner.style.animation = "none";
  void banner.offsetWidth; // Animation neu starten
  banner.style.animation = "";
}

const percentOf = (cells: number) => (cells / (world.w * world.h)) * 100;
const ITEM_NAMES: Record<ItemType, string> = { schatz: "Schatz", blitz: "Blitz!", schild: "Schild!", eis: "Eis!" };

// ── Ereignisse aus der Spielwelt in Effekte verwandeln ─────
function handleEvents(): void {
  const hero = world.human!;
  for (const e of world.drainEvents()) {
    const p = world.players[e.playerId - 1];
    if (e.type === "capture") {
      renderer.burstCells(world, e.cells, p.color);
      if (p === hero && e.gained > 0) renderer.floatText(p.x, p.y - 0.6, `+${e.gained * CONFIG.score.perCell}`, "#ffffff");
    } else if (e.type === "death") {
      renderer.burst(e.x, e.y, p.color, p.isHuman ? 40 : 26);
      if (e.killerId === hero.id && p !== hero) {
        renderer.floatText(e.x, e.y - 0.8, `+${CONFIG.score.killBonus} Matsch!`, "#ffe14d", true);
        renderer.shake();
      }
      if (p === hero) renderer.shake();
    } else if (e.type === "item") {
      const it = e.item;
      renderer.burst(it.x, it.y, "#ffe14d", 14);
      if (p === hero) {
        runTypes.push(it.type);
        const text = it.type === "schatz" ? `+${it.value} Schatz!` : ITEM_NAMES[it.type];
        renderer.floatText(it.x, it.y - 0.5, text, it.type === "eis" ? "#9fdcff" : it.type === "schild" ? "#8fc0ff" : "#ffe14d", true);
      } else if (it.type !== "schatz") {
        renderer.floatText(p.x, p.y - 1.2, `${p.name}: ${ITEM_NAMES[it.type]}`, "#ffffff");
      }
    } else if (e.type === "shield") {
      renderer.burst(e.x, e.y, "#5aa0ff", 30);
      renderer.floatText(e.x, e.y - 0.8, p === hero ? "Schild rettet dich!" : `${p.name}: Schild!`, "#8fc0ff", p === hero);
      if (e.cutId === hero.id) renderer.shake();
    }
  }
  // Sterne während der Runde feiern
  if (mode !== "level") return;
  const stars = starsFor(percentOf(hero.bestCells), level.goal);
  if (stars > starsShown && !world.over) {
    starsShown = stars;
    showBanner("★".repeat(stars), stars === 1 ? "Ziel geschafft!" : stars === 2 ? "Super!" : "Perfekt!");
    for (let k = 1; k <= stars; k++) $(`mark${k}`).classList.add("got");
  }
}

// ── Anzeige ────────────────────────────────────────────────
let lastHud = "";
function updateHud(): void {
  const hero = world.human!;
  const secs = Math.ceil(world.timeLeft);
  const score = world.score(hero);
  const pct = percentOf(hero.cells);
  const fx: string[] = [];
  if (hero.boostT > 0) fx.push(`⚡ ${Math.ceil(hero.boostT)}`);
  if (hero.shield > 0) fx.push("🛡️ Schild");
  if (hero.slowT > 0) fx.push(`❄️ ${Math.ceil(hero.slowT)}`);
  const key = `${secs}|${score}|${pct.toFixed(1)}|${fx.join()}`;
  if (key === lastHud) return;
  lastHud = key;
  hudTimer.textContent = String(secs);
  hudTimer.classList.toggle("hurry", secs <= 10 && !world.over);
  hudScore.textContent = fmt(score);
  hudPct.textContent = pctText(pct);
  hudFx.innerHTML = fx.map(f => `<span>${f}</span>`).join("");
  if (mode === "level") {
    const full = percentForStars(level.goal, 3) * 1.08;
    goalFill.style.width = `calc(${Math.min(100, (pct / full) * 100)}% - 4px)`;
    goalFill.classList.toggle("done", pct >= level.goal);
  }
}

function reasonText(): string {
  const r = world.overReason;
  if (r === "time") return "⏱️ Zeit um!";
  if (r === "self") return "😵 Du bist über deine eigene Linie gelaufen";
  const killer = world.players[world.overKiller - 1];
  if (r === "territory") return `😮 ${killer?.name ?? "Jemand"} hat dein ganzes Revier erobert`;
  return `💥 Matsch! Du bist in die Linie von ${killer?.name ?? "jemandem"} gelaufen`;
}

function showEnd(): void {
  state = "end";
  const hero = world.human!;
  const score = world.score(hero);
  const bestPct = percentOf(hero.bestCells);
  const daily = mode === "daily";
  const stars = daily ? 0 : starsFor(bestPct, level.goal);
  const res = saveRun({
    score, percent: bestPct, level: level.level, stars, daily,
    kills: hero.kills, treasures: hero.treasures, types: runTypes, survived: world.overReason === "time",
  });
  const won = stars >= 1;

  $("end-reason").textContent = reasonText();
  const lr = $("end-level");
  const starsEl = $("end-stars");
  if (daily) {
    const d = getDaily();
    lr.textContent = "📅 Tageskarte";
    lr.className = "level-result";
    starsEl.innerHTML = "";
    $("end-goal").textContent = `Versuch ${DAILY_ATTEMPTS - d.attemptsLeft} von ${DAILY_ATTEMPTS} · Tagesbestwert ${fmt(d.best)}${d.streak > 1 ? ` · 🔥 ${d.streak} Tage` : ""}`;
  } else {
    lr.textContent = won ? `Level ${level.level} geschafft!` : `Level ${level.level}: Ziel verfehlt`;
    lr.className = "level-result" + (won ? " win" : "");
    starsEl.innerHTML = starsHtml(stars);
    const missing = won ? "" : ` · noch ${pctText(Math.max(0, level.goal - bestPct))}`;
    $("end-goal").textContent = `Fläche ${pctText(bestPct)} · Ziel ${fmt(level.goal)} %${missing}`;
  }
  $("end-score").textContent = fmt(score);
  const rec = $("end-record");
  if (res.isRecord && score > 0) { rec.className = "record new"; rec.textContent = "🏆 Neuer Rekord!"; }
  else if (res.topPlace) { rec.className = "record"; rec.textContent = `Platz ${res.topPlace} in deiner Bestenliste · Rekord ${fmt(getBest())}`; }
  else { rec.className = "record"; rec.textContent = `Rekord: ${fmt(getBest())}`; }

  // Neuigkeiten: Erfolge und Freischaltungen
  if (res.newUnlocks.length) newLooks = true;
  $("end-news").innerHTML = [
    ...res.newAchievements.map(a => `<span>${a.icon} ${esc(a.name)}</span>`),
    ...res.newUnlocks.map(n => `<span class="unlock">🔓 ${esc(n)} frei!</span>`),
  ].join("");

  // Rangliste der Runde: alle Tiere nach Reviergröße
  const rows = [...world.players].sort((a, b) => b.cells - a.cells || b.kills - a.kills);
  $("end-rank-list").innerHTML = rows.map((p, i) => `
    <li class="${p.isHuman ? "me" : ""}">
      <span class="rk">${i + 1}.</span>
      <span class="nm"><i class="dot" style="background:${p.color}"></i>${p.isHuman ? "<b>Du</b>" : esc(p.name)}${p.kills ? ` <span title="Rauswürfe">💥${p.kills}</span>` : ""}</span>
      ${p.alive || p.isHuman ? `<span class="pc">${pctText(percentOf(p.cells))}</span>` : `<span class="out">raus</span>`}
    </li>`).join("");

  const btnNext = $("btn-next"), btnAgain = $("btn-again");
  btnNext.classList.toggle("hidden", daily || !won);
  btnNext.textContent = `Weiter zu Level ${level.level + 1}`;
  if (daily) {
    const left = getDaily().attemptsLeft;
    btnAgain.classList.toggle("hidden", left <= 0);
    btnAgain.textContent = `Nochmal (noch ${left})`;
    btnAgain.classList.remove("alt");
  } else {
    btnAgain.classList.remove("hidden");
    btnAgain.textContent = "Nochmal";
    btnAgain.classList.toggle("alt", won);
  }
  hud.classList.add("hidden");
  show("end");
}

// ── Startbildschirm ────────────────────────────────────────
function renderStart(): void {
  const unlocked = getUnlocked();
  if (selected > unlocked) selected = unlocked;
  const list = $("level-list");
  const count = Math.max(5, unlocked + 1);
  list.innerHTML = Array.from({ length: count }, (_, k) => {
    const n = k + 1;
    if (n > unlocked) return `<button class="lvl locked" disabled>🔒<small>${n}</small></button>`;
    const st = getLevelStats(n).stars;
    const stars = [1, 2, 3].map(s => (s <= st ? "★" : `<span class="off">★</span>`)).join("");
    return `<button class="lvl${n === selected ? " sel" : ""}" data-level="${n}">${n}<small>${stars}</small></button>`;
  }).join("");
  $("btn-play").textContent = `Level ${selected} spielen`;
  list.querySelector(".sel")?.scrollIntoView({ inline: "center", block: "nearest" });

  const d = getDaily();
  const btnDaily = $<HTMLButtonElement>("btn-daily");
  btnDaily.disabled = d.attemptsLeft <= 0;
  const streakTxt = d.streak > 0 ? ` · 🔥 ${d.streak} ${d.streak === 1 ? "Tag" : "Tage"}` : "";
  $("daily-info").textContent = d.attemptsLeft > 0
    ? `Noch ${d.attemptsLeft} ${d.attemptsLeft === 1 ? "Versuch" : "Versuche"}${d.best ? ` · Bestwert ${fmt(d.best)}` : ""}${streakTxt}`
    : `Morgen wieder · Bestwert ${fmt(d.best)}${streakTxt}`;
  $("ach-count").textContent = `Erfolge ${getAchievements().length}/${ACHIEVEMENTS.length}`;
  $("looks-new").classList.toggle("hidden", !newLooks);
}
$("level-list").addEventListener("click", e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-level]");
  if (!b) return;
  selected = Number(b.dataset.level);
  renderStart();
});

function renderTop(): void {
  const runs = getTopRuns();
  const date = (iso: string) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.`; };
  $("top-list").innerHTML = runs.length
    ? runs.map((r, i) => `
      <li><span class="rk">${i + 1}.</span>
        <span><span class="sc">${fmt(r.score)}</span><br><span class="info">${r.daily ? "📅 Tageskarte" : r.level ? `Level ${r.level} · ${"★".repeat(r.stars) || "ohne Stern"}` : "Etappe 1"} · ${pctText(r.percent)}</span></span>
        <span class="info">${date(r.date)}</span></li>`).join("")
    : `<li class="empty">Noch keine Runden. Los geht's!</li>`;
}

function renderAchievements(): void {
  const got = new Set(getAchievements());
  $("ach-sub").textContent = `${got.size} von ${ACHIEVEMENTS.length} geschafft`;
  $("ach-list").innerHTML = ACHIEVEMENTS.map(a => `
    <li class="${got.has(a.id) ? "" : "off"}"><i>${a.icon}</i><span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></span>
    <span class="ok">${got.has(a.id) ? "✓" : ""}</span></li>`).join("");
}

// ── Tiere & Farben ─────────────────────────────────────────
let lookHint = "";
function renderLooks(): void {
  newLooks = false;
  const st = progressState();
  const look = getLook();
  const a = ANIMALS.find(x => x.kind === look.kind)!, c = COLORS.find(x => x.color === look.color);
  $("look-name").textContent = `${a.name} in ${c?.name ?? "Orange"}`;
  $("animal-grid").innerHTML = ANIMALS.map(x => {
    const ok = isMet(st, x.need);
    const sub = ok ? "" : `<small>🔒 ${esc(needText(x.need!))} (${Math.min(needValue(st, x.need!.kind), x.need!.n)}/${x.need!.n})</small>`;
    return `<button class="animal${x.kind === look.kind ? " sel" : ""}${ok ? "" : " locked"}" data-kind="${x.kind}"><canvas width="108" height="108"></canvas><b>${esc(x.name)}</b>${sub}</button>`;
  }).join("");
  $("color-row").innerHTML = COLORS.map(x => {
    const ok = isMet(st, x.need);
    return `<button class="swatch${x.color === look.color ? " sel" : ""}${ok ? "" : " locked"}" data-color="${x.color}" title="${esc(x.name)}" style="background:${x.color}">${ok ? "" : "🔒"}</button>`;
  }).join("");
  $("look-hint").textContent = lookHint || "Rein optisch: Alle Tiere sind gleich schnell.";
  // kleine Tierbilder
  $("animal-grid").querySelectorAll<HTMLButtonElement>(".animal").forEach(b => {
    const cv = b.querySelector("canvas")!;
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(38, 0, 0, 38, 54, 58);
    drawCritter(ctx, 0, 0, -Math.PI / 2, look.color, b.dataset.kind as Kind, 0, false);
  });
}
$("animal-grid").addEventListener("click", e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-kind]");
  if (!b) return;
  const x = ANIMALS.find(a => a.kind === b.dataset.kind)!;
  if (!isMet(progressState(), x.need)) { lookHint = `🔒 ${x.name}: ${needText(x.need!)}`; renderLooks(); return; }
  lookHint = "";
  setLook(x.kind, getLook().color);
  renderLooks();
});
$("color-row").addEventListener("click", e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-color]");
  if (!b) return;
  const x = COLORS.find(c => c.color === b.dataset.color)!;
  const st = progressState();
  if (!isMet(st, x.need)) { lookHint = `🔒 ${x.name}: ${needText(x.need!)} (${Math.min(needValue(st, x.need!.kind), x.need!.n)}/${x.need!.n})`; renderLooks(); return; }
  lookHint = "";
  setLook(getLook().kind, x.color);
  renderLooks();
});

function drawHelpIcons(): void {
  document.querySelectorAll<HTMLCanvasElement>("canvas[data-item]").forEach(cv => {
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(80, 0, 0, 80, 48, 50);
    drawItem(ctx, cv.dataset.item as ItemType, 1000, 0, 0, 0);
  });
}

function goToStart(): void {
  state = "start";
  hud.classList.add("hidden");
  renderStart();
  show("start");
  animatePreview("logo-critter", 80, () => state === "start" && !screens.start.classList.contains("hidden"));
}

/** Lässt das gewählte Tier auf einem kleinen Canvas wackeln, solange cond() wahr ist. */
const running = new Set<string>();
function animatePreview(id: string, scale: number, cond: () => boolean): void {
  if (running.has(id)) return;
  running.add(id);
  const c = $<HTMLCanvasElement>(id);
  const ctx = c.getContext("2d")!;
  let t = 0;
  const loop = () => {
    if (!cond()) { running.delete(id); return; }
    t += 1 / 60;
    const look = getLook();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(scale, 0, 0, scale, 120, 124);
    drawCritter(ctx, 0, 0, -Math.PI / 2 + Math.sin(t * 2) * 0.35, look.color, look.kind, t * 0.6, false);
    requestAnimationFrame(loop);
  };
  loop();
}

// ── Spielschleife ──────────────────────────────────────────
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += dt;

  if (state === "play" && !paused) {
    const hero = world.human!;
    if (input.angle !== null) hero.targetAngle = input.angle;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
      if (world.over) { acc = 0; break; }
    }
    handleEvents();
    updateHud();
    if (world.over) {
      overTimer += dt;
      if (overTimer >= CONFIG.round.endScreenDelaySec) showEnd();
    }
  }
  const alpha = state === "play" && !world.over ? acc / STEP : 1;
  renderer.draw(world, alpha, paused ? 0 : dt, clock, input);
  requestAnimationFrame(frame);
}

// ── Knöpfe ─────────────────────────────────────────────────
$("btn-play").addEventListener("click", () => startRound(selected));
$("btn-daily").addEventListener("click", startDaily);
$("btn-again").addEventListener("click", () => (mode === "daily" ? startDaily() : startRound(level.level)));
$("btn-next").addEventListener("click", () => startRound(level.level + 1));
$("btn-menu").addEventListener("click", goToStart);
$("btn-top").addEventListener("click", () => { renderTop(); show("top"); });
$("btn-top-back").addEventListener("click", goToStart);
$("btn-ach").addEventListener("click", () => { renderAchievements(); show("ach"); });
$("btn-ach-back").addEventListener("click", goToStart);
$("btn-help").addEventListener("click", () => { drawHelpIcons(); show("help"); });
$("btn-help-back").addEventListener("click", goToStart);
$("btn-looks").addEventListener("click", () => {
  lookHint = "";
  renderLooks();
  show("looks");
  animatePreview("look-preview", 80, () => !screens.looks.classList.contains("hidden"));
});
$("btn-looks-back").addEventListener("click", goToStart);
$("btn-resume").addEventListener("click", () => { paused = false; show(null); last = performance.now(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "play" && !world.over) { paused = true; show("pause"); }
});
// Am Computer: Enter startet (nächstes Level, wenn geschafft)
window.addEventListener("keydown", e => {
  if (e.key !== "Enter" || state === "play") return;
  e.preventDefault();
  if (state === "end" && !$("btn-next").classList.contains("hidden")) startRound(level.level + 1);
  else if (state === "end" && mode === "daily") startDaily();
  else if (state === "end") startRound(level.level);
  else startRound(selected);
});

goToStart();
// Beim allerersten Start erst die Anleitung zeigen
if (progressState().stats.rounds === 0) { drawHelpIcons(); show("help"); }
requestAnimationFrame(t => { last = t; frame(t); });

// Offline-Fähigkeit: Service Worker anmelden (klappt nur auf echter Webseite, nicht in jeder Vorschau)
if ("serviceWorker" in navigator && import.meta.env.PROD && window.self === window.top) {
  import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true })).catch(() => { /* egal */ });
}
