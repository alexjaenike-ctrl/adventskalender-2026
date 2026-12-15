// START DES SPIELS: verbindet Spielwelt, Zeichnen, Steuerung und Bildschirme.
import "./style.css";
import { CONFIG } from "./config";
import { World } from "./world";
import { Renderer, drawCritter } from "./render";
import { Input } from "./input";
import { HERO, RIVALS } from "./roster";
import { getBest, getLevelStats, getTopRuns, getUnlocked, saveRun } from "./storage";
import { levelInfo, percentForStars, starsFor, type LevelInfo } from "./levels";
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
const hudLevel = $("hud-level"), hudGoal = $("hud-goal"), goalFill = $("goalfill");
const banner = $("banner");
const screens = { start: $("screen-start"), end: $("screen-end"), pause: $("screen-pause"), top: $("screen-top") };

type State = "start" | "play" | "end";
let state: State = "start";
let level: LevelInfo = levelInfo(getUnlocked());
let selected = getUnlocked();
let world: World = makeWorld(level);
let acc = 0;
let last = performance.now();
let clock = 0;
let overTimer = 0;
let paused = false;
let starsShown = 0;
const STEP = 1 / 60;

function show(which: keyof typeof screens | null): void {
  for (const [k, el] of Object.entries(screens)) el.classList.toggle("hidden", k !== which);
}

// ── Runde aufbauen ─────────────────────────────────────────
function makeWorld(info: LevelInfo): World {
  const w = new World({ seed: info.seed });
  const rng = new Rng(info.seed ^ 0x9e3779b9);
  const W = w.w, H = w.h;
  const hx = W / 2 + rng.range(-6, 6), hy = H / 2 + rng.range(-6, 6);
  const hero = w.addPlayer({ name: HERO.name, color: HERO.color, isHuman: true, x: Math.floor(hx) + 0.5, y: Math.floor(hy) + 0.5 });
  renderer.kinds.set(hero.id, HERO.kind);
  // Gegner rundherum verteilen, mit Abstand zum Spieler und zueinander
  const taken: { x: number; y: number }[] = [{ x: hx, y: hy }];
  for (const r of RIVALS.slice(0, info.bots)) {
    let best = { x: 10, y: 10 }, bestD = -1;
    for (let k = 0; k < 60; k++) {
      const x = rng.range(8, W - 8), y = rng.range(8, H - 8);
      const d = Math.min(...taken.map(t => Math.hypot(t.x - x, t.y - y)));
      if (d > bestD) { bestD = d; best = { x, y }; }
    }
    taken.push(best);
    const p = w.addPlayer({ name: r.name, color: r.color, style: r.style, speed: info.botSpeed, x: Math.floor(best.x) + 0.5, y: Math.floor(best.y) + 0.5 });
    p.angle = p.targetAngle = rng.range(-Math.PI, Math.PI);
    renderer.kinds.set(p.id, r.kind);
  }
  return w;
}

function startRound(lvl: number): void {
  level = levelInfo(lvl);
  selected = level.level;
  world = makeWorld(level);
  renderer.reset(world);
  input.reset();
  acc = 0; overTimer = 0; paused = false; starsShown = 0; lastHud = "";
  state = "play";
  show(null);
  hud.classList.remove("hidden");
  hudLevel.textContent = `Level ${level.level}`;
  hudGoal.textContent = `Ziel ${fmt(level.goal)} %`;
  // Markierungen für 1, 2 und 3 Sterne auf dem Ziel-Balken
  const full = percentForStars(level.goal, 3) * 1.08;
  for (const k of [1, 2, 3]) {
    const m = $(`mark${k}`);
    m.style.left = `${(percentForStars(level.goal, k) / full) * 100}%`;
    m.classList.remove("got");
  }
  showBanner(`Level ${level.level}`, `Ziel: ${fmt(level.goal)} % der Karte`);
}

function showBanner(text: string, sub = ""): void {
  banner.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : "");
  banner.classList.remove("hidden");
  banner.style.animation = "none";
  void banner.offsetWidth; // Animation neu starten
  banner.style.animation = "";
}

const percentOf = (cells: number) => (cells / (world.w * world.h)) * 100;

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
    }
  }
  // Sterne während der Runde feiern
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
  const key = `${secs}|${score}|${pct.toFixed(1)}`;
  if (key === lastHud) return;
  lastHud = key;
  hudTimer.textContent = String(secs);
  hudTimer.classList.toggle("hurry", secs <= 10 && !world.over);
  hudScore.textContent = fmt(score);
  hudPct.textContent = pctText(pct);
  const full = percentForStars(level.goal, 3) * 1.08;
  goalFill.style.width = `calc(${Math.min(100, (pct / full) * 100)}% - 4px)`;
  goalFill.classList.toggle("done", pct >= level.goal);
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
  const stars = starsFor(bestPct, level.goal);
  const res = saveRun({ score, percent: bestPct, level: level.level, stars });
  const won = stars >= 1;

  $("end-reason").textContent = reasonText();
  const lr = $("end-level");
  lr.textContent = won ? `Level ${level.level} geschafft!` : `Level ${level.level}: Ziel verfehlt`;
  lr.className = "level-result" + (won ? " win" : "");
  $("end-stars").innerHTML = starsHtml(stars);
  const next = won ? "" : ` · noch ${pctText(Math.max(0, level.goal - bestPct))}`;
  $("end-goal").textContent = `Fläche ${pctText(bestPct)} · Ziel ${fmt(level.goal)} %${next}`;
  $("end-score").textContent = fmt(score);
  const rec = $("end-record");
  if (res.isRecord && score > 0) { rec.className = "record new"; rec.textContent = "🏆 Neuer Rekord!"; }
  else if (res.topPlace) { rec.className = "record"; rec.textContent = `Platz ${res.topPlace} in deiner Bestenliste · Rekord ${fmt(getBest())}`; }
  else { rec.className = "record"; rec.textContent = `Rekord: ${fmt(getBest())}`; }

  // Rangliste der Runde: alle Tiere nach Reviergröße
  const rows = [...world.players].sort((a, b) => b.cells - a.cells || b.kills - a.kills);
  $("end-rank-list").innerHTML = rows.map((p, i) => `
    <li class="${p.isHuman ? "me" : ""}">
      <span class="rk">${i + 1}.</span>
      <span class="nm"><i class="dot" style="background:${p.color}"></i>${p.isHuman ? "<b>Du</b>" : esc(p.name)}${p.kills ? ` <span title="Rauswürfe">💥${p.kills}</span>` : ""}</span>
      ${p.alive || p.isHuman ? `<span class="pc">${pctText(percentOf(p.cells))}</span>` : `<span class="out">raus</span>`}
    </li>`).join("");

  const btnNext = $("btn-next"), btnAgain = $("btn-again");
  btnNext.classList.toggle("hidden", !won);
  btnNext.textContent = `Weiter zu Level ${level.level + 1}`;
  btnAgain.classList.toggle("alt", won);
  hud.classList.add("hidden");
  show("end");
}

// ── Levelauswahl und Bestenliste ───────────────────────────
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
        <span><span class="sc">${fmt(r.score)}</span><br><span class="info">${r.level ? `Level ${r.level} · ${"★".repeat(r.stars) || "ohne Stern"}` : "Etappe 1"} · ${pctText(r.percent)}</span></span>
        <span class="info">${date(r.date)}</span></li>`).join("")
    : `<li class="empty">Noch keine Runden. Los geht's!</li>`;
}

function goToStart(): void {
  state = "start";
  hud.classList.add("hidden");
  const best = getBest();
  renderStart();
  show("start");
  $("btn-top").textContent = best > 0 ? `🏆 Bestenliste · Rekord ${fmt(best)}` : "🏆 Bestenliste";
  drawLogo();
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
$("btn-again").addEventListener("click", () => startRound(level.level));
$("btn-next").addEventListener("click", () => startRound(level.level + 1));
$("btn-menu").addEventListener("click", goToStart);
$("btn-top").addEventListener("click", () => { renderTop(); show("top"); });
$("btn-top-back").addEventListener("click", goToStart);
$("btn-resume").addEventListener("click", () => { paused = false; show(null); last = performance.now(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "play" && !world.over) { paused = true; show("pause"); }
});
// Am Computer: Enter startet (nächstes Level, wenn geschafft)
window.addEventListener("keydown", e => {
  if (e.key !== "Enter" || state === "play") return;
  e.preventDefault();
  if (state === "end" && !$("btn-next").classList.contains("hidden")) startRound(level.level + 1);
  else if (state === "end") startRound(level.level);
  else startRound(selected);
});

goToStart();
requestAnimationFrame(t => { last = t; frame(t); });

let logoRunning = false;
function drawLogo(): void {
  if (logoRunning) return;
  logoRunning = true;
  const c = $<HTMLCanvasElement>("logo-critter");
  const ctx = c.getContext("2d")!;
  let t = 0;
  const loop = () => {
    if (state !== "start") { logoRunning = false; return; }
    t += 1 / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(80, 0, 0, 80, 120, 124);
    drawCritter(ctx, 0, 0, -Math.PI / 2 + Math.sin(t * 2) * 0.35, HERO.color, HERO.kind, t * 0.6, false);
    requestAnimationFrame(loop);
  };
  loop();
}

// Offline-Fähigkeit: Service Worker anmelden (klappt nur auf echter Webseite, nicht in jeder Vorschau)
if ("serviceWorker" in navigator && import.meta.env.PROD && window.self === window.top) {
  import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true })).catch(() => { /* egal */ });
}
