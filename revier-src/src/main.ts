// START DES SPIELS: verbindet Spielwelt, Zeichnen, Steuerung und Bildschirme.
import "./style.css";
import { CONFIG } from "./config";
import { World } from "./world";
import { Renderer, drawCritter } from "./render";
import { Input } from "./input";
import { HERO, RIVALS } from "./roster";
import { getBest, saveRun } from "./storage";
import { Rng } from "./rng";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>("game");
const renderer = new Renderer(canvas, $<HTMLCanvasElement>("mini"));
const input = new Input(canvas);

const hud = $("hud"), hudScore = $("hud-score"), hudTimer = $("hud-timer"), hudPct = $("hud-pct");
const banner = $("banner");
const scrStart = $("screen-start"), scrEnd = $("screen-end"), scrPause = $("screen-pause");

type State = "start" | "play" | "end";
let state: State = "start";
let world: World = makeWorld(Date.now());
let acc = 0;
let last = performance.now();
let clock = 0;
let overTimer = 0;
let paused = false;
const STEP = 1 / 60;

// ── Runde aufbauen ─────────────────────────────────────────
function makeWorld(seed: number): World {
  const w = new World({ seed });
  const rng = new Rng(seed ^ 0x9e3779b9);
  const W = w.w, H = w.h;
  const hx = W / 2 + rng.range(-6, 6), hy = H / 2 + rng.range(-6, 6);
  const hero = w.addPlayer({ name: HERO.name, color: HERO.color, isHuman: true, x: Math.floor(hx) + 0.5, y: Math.floor(hy) + 0.5 });
  renderer.kinds.set(hero.id, HERO.kind);
  // Gegner rundherum verteilen, mit Abstand zum Spieler und zueinander
  const taken: { x: number; y: number }[] = [{ x: hx, y: hy }];
  const rivals = RIVALS.slice(0, CONFIG.bots.count);
  for (const r of rivals) {
    let best = { x: 10, y: 10 }, bestD = -1;
    for (let k = 0; k < 60; k++) {
      const x = rng.range(8, W - 8), y = rng.range(8, H - 8);
      const d = Math.min(...taken.map(t => Math.hypot(t.x - x, t.y - y)));
      if (d > bestD) { bestD = d; best = { x, y }; }
    }
    taken.push(best);
    const p = w.addPlayer({ name: r.name, color: r.color, style: r.style, x: Math.floor(best.x) + 0.5, y: Math.floor(best.y) + 0.5 });
    p.angle = p.targetAngle = rng.range(-Math.PI, Math.PI);
    renderer.kinds.set(p.id, r.kind);
  }
  return w;
}

function startRound(): void {
  world = makeWorld((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  renderer.reset(world);
  input.reset();
  acc = 0; overTimer = 0; paused = false;
  state = "play";
  scrStart.classList.add("hidden");
  scrEnd.classList.add("hidden");
  scrPause.classList.add("hidden");
  hud.classList.remove("hidden");
  showBanner("Los!");
}

function showBanner(text: string): void {
  banner.textContent = text;
  banner.classList.remove("hidden");
  banner.style.animation = "none";
  void banner.offsetWidth; // Animation neu starten
  banner.style.animation = "";
}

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
        renderer.floatText(hero.x, hero.y - 0.8, `+${CONFIG.score.killBonus} Rauswurf!`, "#ffe14d", true);
        renderer.shake();
      }
      if (p === hero) renderer.shake();
    }
  }
}

// ── Anzeige ────────────────────────────────────────────────
let lastHud = "";
function updateHud(): void {
  const hero = world.human!;
  const secs = Math.ceil(world.timeLeft);
  const score = world.score(hero);
  const pct = (hero.cells / (world.w * world.h)) * 100;
  const key = `${secs}|${score}|${pct.toFixed(1)}`;
  if (key === lastHud) return;
  lastHud = key;
  hudTimer.textContent = String(secs);
  hudTimer.classList.toggle("hurry", secs <= 10 && !world.over);
  hudScore.textContent = score.toLocaleString("de-DE");
  hudPct.textContent = pct.toFixed(1).replace(".", ",") + "%";
}

function reasonText(): string {
  const r = world.overReason;
  if (r === "time") return "⏱️ Zeit um!";
  if (r === "self") return "😵 Du bist über deine eigene Linie gelaufen";
  const killer = world.players[world.overKiller - 1];
  if (r === "territory") return `😮 ${killer?.name ?? "Jemand"} hat dein ganzes Revier erobert`;
  return `✂️ ${killer?.name ?? "Jemand"} hat deine Linie erwischt`;
}

function showEnd(): void {
  state = "end";
  const hero = world.human!;
  const score = world.score(hero);
  const pct = (hero.cells / (world.w * world.h)) * 100;
  const isRecord = saveRun(score, pct) && score > 0;
  $("end-reason").textContent = reasonText();
  $("end-score").textContent = score.toLocaleString("de-DE");
  const rec = $("end-record");
  rec.className = "record" + (isRecord ? " new" : "");
  rec.textContent = isRecord ? "🏆 Neuer Rekord!" : `Rekord: ${getBest().toLocaleString("de-DE")}`;
  $("end-rank").textContent = `${world.rankOf(hero)}/${world.players.length}`;
  $("end-pct").textContent = pct.toFixed(1).replace(".", ",") + "%";
  $("end-kills").textContent = String(hero.kills);
  hud.classList.add("hidden");
  scrEnd.classList.remove("hidden");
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
$("btn-play").addEventListener("click", startRound);
$("btn-again").addEventListener("click", startRound);
$("btn-resume").addEventListener("click", () => { paused = false; scrPause.classList.add("hidden"); last = performance.now(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "play" && !world.over) { paused = true; scrPause.classList.remove("hidden"); }
});
// Leertaste / Enter startet am Computer neu
window.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && state !== "play") { e.preventDefault(); startRound(); }
});

// Startbildschirm: Rekord und kleines Tier zeigen
const best = getBest();
$("start-best").textContent = best > 0 ? `Dein Rekord: ${best.toLocaleString("de-DE")}` : "";
drawLogo();
requestAnimationFrame(t => { last = t; frame(t); });

function drawLogo(): void {
  const c = $<HTMLCanvasElement>("logo-critter");
  const ctx = c.getContext("2d")!;
  let t = 0;
  const loop = () => {
    if (state !== "start") return;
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
