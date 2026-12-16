// Zeichnen auf der Leinwand: Garten, Weg, Schädlinge, Pflanzen, Geschosse, Effekte.
import { drawEnemy, drawPlant, shade } from "./art";
import { CONFIG } from "./config";
import { ENEMIES } from "./enemies";
import type { Game, GameEvent, Plant } from "./game";
import type { MapDef } from "./maps";
import type { PlantId } from "./plants";
import { Rng } from "./rng";

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; grav: number; kind: "dot" | "flake" | "meteor" | "spark" }
interface Ring { x: number; y: number; r: number; life: number; max: number; color: string; fill: boolean; grow: boolean }
interface Line { pts: { x: number; y: number }[]; life: number; max: number; color: string; width: number; jitter: number }
interface Floater { x: number; y: number; text: string; color: string; life: number; size: number }

export interface Ghost { id: PlantId; x: number; y: number; ok: boolean; range: number }

export class Renderer {
  readonly ctx: C;
  dpr = 1;
  scale = 1;
  ox = 0;
  oy = 0;
  cssW = 0;
  cssH = 0;
  private bg: HTMLCanvasElement | null = null;
  private bgKey = "";
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private lines: Line[] = [];
  private floaters: Floater[] = [];
  private flash = { color: "#fff", t: 0, max: 1 };
  private shake = 0;
  private rnd = new Rng(99);

  constructor(readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
  }

  /** Größe anpassen. bottom = Höhe der Leiste unten (CSS-Pixel) */
  layout(bottom: number, top = 0): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cssW = window.innerWidth;
    this.cssH = window.innerHeight;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.canvas.style.width = `${this.cssW}px`;
    this.canvas.style.height = `${this.cssH}px`;
    const W = CONFIG.world.w, H = CONFIG.world.h;
    const availH = Math.max(200, this.cssH - bottom - top);
    this.scale = Math.min(this.cssW / W, availH / H);
    this.ox = (this.cssW - W * this.scale) / 2;
    this.oy = top + Math.max(0, (availH - H * this.scale) / 2);
    this.bgKey = "";
  }

  toWorld(cx: number, cy: number): { x: number; y: number } {
    return { x: (cx - this.ox) / this.scale, y: (cy - this.oy) / this.scale };
  }

  // ---------- Hintergrund ----------

  private buildBg(map: MapDef): void {
    const key = `${map.id}:${this.scale}:${this.dpr}`;
    if (key === this.bgKey && this.bg) return;
    this.bgKey = key;
    const W = CONFIG.world.w, H = CONFIG.world.h;
    const c = document.createElement("canvas");
    c.width = Math.ceil(W * this.scale * this.dpr);
    c.height = Math.ceil(H * this.scale * this.dpr);
    const ctx = c.getContext("2d")!;
    ctx.scale(this.scale * this.dpr, this.scale * this.dpr);
    drawMap(ctx, map);
    this.bg = c;
  }

  // ---------- Ereignisse in Effekte umwandeln ----------

  handle(events: GameEvent[], game: Game): void {
    for (const ev of events) {
      switch (ev.type) {
        case "boom":
          this.rings.push({ x: ev.x, y: ev.y, r: ev.r, life: 0.28, max: 0.28, color: ev.color, fill: true, grow: true });
          this.burst(ev.x, ev.y, ev.color, 6, 60);
          break;
        case "zap":
          this.lines.push({ pts: ev.pts, life: 0.14, max: 0.14, color: "#e6d6ff", width: 2.4, jitter: 5 });
          break;
        case "pulse":
          this.rings.push({ x: ev.x, y: ev.y, r: ev.r, life: 0.4, max: 0.4, color: ev.color, fill: true, grow: true });
          for (let i = 0; i < 6; i++) {
            const a = this.rnd.next() * TAU;
            this.parts.push({ x: ev.x + Math.cos(a) * ev.r * 0.6, y: ev.y + Math.sin(a) * ev.r * 0.6, vx: 0, vy: 10, life: 0.6, max: 0.6, size: 2, color: "#ffffff", grav: 0, kind: "flake" });
          }
          break;
        case "bite":
          this.rings.push({ x: ev.x, y: ev.y, r: 12, life: 0.18, max: 0.18, color: "#ffffff", fill: false, grow: false });
          this.burst(ev.x, ev.y, "#d6455d", 4, 50);
          break;
        case "snipe":
          this.lines.push({ pts: [{ x: ev.x1, y: ev.y1 }, { x: ev.x2, y: ev.y2 }], life: ev.big ? 0.16 : 0.08, max: ev.big ? 0.16 : 0.08, color: ev.big ? "#fff6a8" : "#ffffff", width: ev.big ? 3 : 1.4, jitter: 0 });
          break;
        case "kill": {
          const def = ENEMIES[ev.id];
          this.burst(ev.x, ev.y, def.color, ev.boss ? 30 : 5, ev.boss ? 140 : 55);
          if (ev.boss) {
            this.floaters.push({ x: ev.x, y: ev.y - 10, text: `+${ev.reward}`, color: "#ffd23f", life: 1.4, size: 18 });
            this.shake = 0.35;
          }
          break;
        }
        case "leak":
          this.flash = { color: "rgba(255,60,60,0.35)", t: 0.35, max: 0.35 };
          this.floaters.push({ x: Math.max(20, Math.min(380, ev.x)), y: Math.max(30, Math.min(570, ev.y)), text: `-${ev.amount} ❤`, color: "#ff5a6e", life: 1, size: 14 });
          break;
        case "heroLevel": {
          const h = game.hero;
          if (h) {
            this.rings.push({ x: h.x, y: h.y, r: 46, life: 0.7, max: 0.7, color: "#ffd23f", fill: false, grow: true });
            this.burst(h.x, h.y, "#ffd23f", 18, 90);
            this.floaters.push({ x: h.x, y: h.y - 22, text: `Stufe ${ev.level}!`, color: "#ffd23f", life: 1.4, size: 15 });
          }
          break;
        }
        case "ability":
          this.ability(ev.id, ev.x, ev.y, ev.r);
          break;
        default:
          break;
      }
    }
  }

  private burst(x: number, y: number, color: string, n: number, speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = this.rnd.next() * TAU, v = speed * (0.4 + this.rnd.next() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, max: 0.45, size: 1.6 + this.rnd.next() * 2, color, grav: 0, kind: "dot" });
    }
  }

  private ability(id: string, x: number, y: number, r: number): void {
    const W = CONFIG.world.w, H = CONFIG.world.h;
    if (id === "feuerregen") {
      this.rings.push({ x, y, r, life: 0.8, max: 0.8, color: "#ff7a2a", fill: true, grow: true });
      for (let i = 0; i < 40; i++) {
        const a = this.rnd.next() * TAU, d = Math.sqrt(this.rnd.next()) * r;
        const life = 0.4 + this.rnd.next() * 0.5;
        this.parts.push({ x: x + Math.cos(a) * d + 30, y: y + Math.sin(a) * d - 90, vx: -60, vy: 180, life, max: life, size: 4, color: "#ff8a2a", grav: 0, kind: "meteor" });
      }
      this.flash = { color: "rgba(255,140,40,0.25)", t: 0.4, max: 0.4 };
    } else if (id === "phoenix") {
      this.flash = { color: "rgba(255,170,60,0.55)", t: 0.9, max: 0.9 };
      for (let i = 0; i < 90; i++) {
        const life = 0.6 + this.rnd.next() * 0.8;
        this.parts.push({ x: this.rnd.next() * W, y: this.rnd.next() * H, vx: 0, vy: -40, life, max: life, size: 3 + this.rnd.next() * 3, color: this.rnd.next() > 0.5 ? "#ffcf3d" : "#ff6a2a", grav: 0, kind: "spark" });
      }
      this.shake = 0.5;
    } else if (id === "eissturm") {
      this.flash = { color: "rgba(170,225,255,0.45)", t: 0.8, max: 0.8 };
      for (let i = 0; i < 110; i++) {
        const life = 1 + this.rnd.next() * 1.4;
        this.parts.push({ x: this.rnd.next() * W, y: this.rnd.next() * H - 60, vx: -15, vy: 50, life, max: life, size: 2 + this.rnd.next() * 2.5, color: "#ffffff", grav: 0, kind: "flake" });
      }
    } else {
      this.rings.push({ x, y, r, life: 0.9, max: 0.9, color: "#9fe4ff", fill: true, grow: true });
      this.flash = { color: "rgba(150,220,255,0.4)", t: 0.6, max: 0.6 };
      this.burst(x, y, "#dff6ff", 40, 220);
    }
  }

  // ---------- Bild zeichnen ----------

  draw(game: Game, dt: number, t: number, selected: Plant | null, ghost: Ghost | null): void {
    const ctx = this.ctx;
    this.buildBg(game.map);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "#1f3a2a";
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    let sx = 0, sy = 0;
    if (this.shake > 0) {
      this.shake -= dt;
      sx = (this.rnd.next() - 0.5) * 6 * this.shake;
      sy = (this.rnd.next() - 0.5) * 6 * this.shake;
    }
    ctx.translate(this.ox + sx, this.oy + sy);
    const W = CONFIG.world.w, H = CONFIG.world.h;
    ctx.drawImage(this.bg!, 0, 0, W * this.scale, H * this.scale);
    ctx.scale(this.scale, this.scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    // Reichweite der gewählten Pflanze
    const showRange = (x: number, y: number, r: number, ok: boolean) => {
      if (r > 2000) return;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = ok ? "rgba(255,255,255,0.16)" : "rgba(255,70,70,0.18)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = ok ? "rgba(255,255,255,0.7)" : "rgba(255,80,80,0.8)";
      ctx.stroke();
    };
    if (selected) {
      showRange(selected.x, selected.y, selected.stats.range, true);
      if (selected.stats.auraRadius > 0) {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(selected.x, selected.y, selected.stats.auraRadius, 0, TAU);
        ctx.strokeStyle = "rgba(255,210,80,0.9)";
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Schädlinge am Boden
    for (const e of game.enemies) if (!e.def.flying) this.drawEnemy(e, t);

    // Pflanzen (von oben nach unten, damit sie sich richtig überdecken)
    const plants = [...game.plants].sort((a, b) => a.y - b.y);
    for (const p of plants) {
      drawPlant(ctx, p.id, p.x, p.y, p.r, {
        t: t + p.uid * 0.7, angle: p.angle, tiers: p.tiers, fireT: p.fireT,
        heroLevel: p.hero ? game.heroLevel : undefined
      });
      if (p === selected) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 3, 0, TAU);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Geschosse
    for (const pr of game.projectiles) {
      if (pr.kind === "dorn") {
        const a = Math.atan2(pr.vy, pr.vx);
        ctx.strokeStyle = "#f3e6c8";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pr.x - Math.cos(a) * 6, pr.y - Math.sin(a) * 6);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
      } else if (pr.kind === "spore") {
        const k = Math.min(1, pr.t / pr.dur);
        const h = Math.sin(Math.PI * k) * 40;
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 4, 2.2, 0, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pr.x, pr.y - h, 4.6, 0, TAU);
        ctx.fillStyle = "#d9536c";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pr.x - 1.2, pr.y - h - 1.2, 1.5, 0, TAU);
        ctx.fillStyle = "#fff4ea";
        ctx.fill();
      } else {
        const fire = pr.kind === "feuer";
        const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 8);
        g.addColorStop(0, fire ? "#fff4b0" : "#ffffff");
        g.addColorStop(0.4, fire ? "#ff9a2a" : "#9fe0ff");
        g.addColorStop(1, fire ? "rgba(255,80,20,0)" : "rgba(120,200,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 8, 0, TAU);
        ctx.fill();
        if (this.rnd.next() < 0.5) {
          this.parts.push({ x: pr.x, y: pr.y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 2.5, color: fire ? "#ffb347" : "#d6f3ff", grav: 0, kind: "dot" });
        }
      }
    }

    // Flieger über allem
    for (const e of game.enemies) if (e.def.flying) this.drawEnemy(e, t);

    // Lebensbalken
    for (const e of game.enemies) {
      if (e.hp >= e.maxHp && !e.def.boss) continue;
      const w = e.def.boss ? 46 : e.def.radius * 2.2;
      const h = e.def.boss ? 5 : 3;
      const x = e.x - w / 2, y = e.y - e.def.radius - (e.def.boss ? 12 : 7);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = e.def.boss ? "#ff4f5e" : "#7ae05a";
      ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), h);
    }

    this.drawEffects(dt);

    // Geist beim Platzieren
    if (ghost) {
      showRange(ghost.x, ghost.y, ghost.range, ghost.ok);
      ctx.globalAlpha = 0.85;
      drawPlant(ctx, ghost.id, ghost.x, ghost.y, game.radiusOf(ghost.id), { t, angle: -Math.PI / 2, tiers: [0, 0], fireT: 9 });
      ctx.globalAlpha = 1;
      if (!ghost.ok) {
        ctx.strokeStyle = "#ff4f5e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ghost.x - 8, ghost.y - 8); ctx.lineTo(ghost.x + 8, ghost.y + 8);
        ctx.moveTo(ghost.x + 8, ghost.y - 8); ctx.lineTo(ghost.x - 8, ghost.y + 8);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Bildschirmblitz
    if (this.flash.t > 0) {
      this.flash.t -= dt;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = Math.max(0, this.flash.t / this.flash.max);
      ctx.fillStyle = this.flash.color;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
      ctx.globalAlpha = 1;
    }
  }

  private drawEnemy(e: Game["enemies"][number], t: number): void {
    const ctx = this.ctx;
    const r = e.def.radius;
    const alpha = e.def.camo ? (e.revealT > 0 ? 0.85 : 0.45) : undefined;
    drawEnemy(ctx, e.id, e.x, e.y, r, { t: e.speedNow > 0 ? t + e.uid : e.uid, angle: e.angle, alpha });
    if (e.hitT > 0) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.9, 0, TAU);
      ctx.fillStyle = `rgba(255,255,255,${e.hitT * 3})`;
      ctx.fill();
    }
    if (e.freezeT > 0) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, r + 2, 0, TAU);
      ctx.fillStyle = "rgba(170,225,255,0.55)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (e.slowT > 0) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, r + 1.5, 0, TAU);
      ctx.strokeStyle = "rgba(140,210,255,0.85)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (e.dotT > 0) {
      const fire = e.dotType === "feuer";
      for (let i = 0; i < 2; i++) {
        const a = t * 6 + i * 3 + e.uid;
        const fx = e.x + Math.cos(a) * r * 0.5, fy = e.y - r * 0.3 - ((t * 30 + i * 7) % 8);
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, TAU);
        ctx.fillStyle = fire ? "#ff8a2a" : "#7bd94a";
        ctx.fill();
      }
    }
    if (e.stunT > 0) {
      ctx.fillStyle = "#ffe14a";
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (i * TAU) / 3;
        ctx.beginPath();
        ctx.arc(e.x + Math.cos(a) * r * 0.8, e.y - r - 2 + Math.sin(a) * 2, 1.6, 0, TAU);
        ctx.fill();
      }
    }
  }

  private drawEffects(dt: number): void {
    const ctx = this.ctx;
    this.rings = this.rings.filter(r => (r.life -= dt) > 0);
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      const rad = r.grow ? r.r * (0.3 + 0.7 * Math.sqrt(k)) : r.r;
      ctx.globalAlpha = Math.max(0, 1 - k) * (r.fill ? 0.45 : 0.9);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      if (r.fill) { ctx.fillStyle = r.color; ctx.fill(); }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    this.lines = this.lines.filter(l => (l.life -= dt) > 0);
    for (const l of this.lines) {
      ctx.globalAlpha = Math.max(0, l.life / l.max);
      for (const [w, col] of [[l.width * 2.4, "rgba(170,120,255,0.5)"], [l.width, l.color]] as [number, string][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        l.pts.forEach((p, i) => {
          if (i === 0) { ctx.moveTo(p.x, p.y); return; }
          const q = l.pts[i - 1];
          if (l.jitter > 0) {
            const mx = (p.x + q.x) / 2 + (this.rnd.next() - 0.5) * l.jitter * 2;
            const my = (p.y + q.y) / 2 + (this.rnd.next() - 0.5) * l.jitter * 2;
            ctx.lineTo(mx, my);
          }
          ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    this.parts = this.parts.filter(p => (p.life -= dt) > 0);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
    for (const p of this.parts) {
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "dot") { p.vx *= 0.9; p.vy *= 0.9; }
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      if (p.kind === "meteor") {
        ctx.strokeStyle = "#ffd15a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x + 10, p.y - 30);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === "flake") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x - p.size, p.y); ctx.lineTo(p.x + p.size, p.y);
        ctx.moveTo(p.x, p.y - p.size); ctx.lineTo(p.x, p.y + p.size);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === "spark" ? k : 1), 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    this.floaters = this.floaters.filter(f => (f.life -= dt) > 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of this.floaters) {
      f.y -= 22 * dt;
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = `900 ${f.size}px system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(30,30,40,0.8)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- Gartenbild ----------

export function drawMap(ctx: C, map: MapDef): void {
  const W = CONFIG.world.w, H = CONFIG.world.h;
  const th = map.theme;
  const rng = new Rng(map.seed);
  ctx.fillStyle = th.grass;
  ctx.fillRect(0, 0, W, H);
  // Mähstreifen
  ctx.fillStyle = th.grass2;
  for (let x = 0; x < W; x += 80) ctx.fillRect(x, 0, 40, H);
  // Flecken
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.03 + rng.next() * 0.04})`;
    ctx.beginPath();
    ctx.arc(rng.next() * W, rng.next() * H, 8 + rng.next() * 22, 0, TAU);
    ctx.fill();
  }
  // Beete
  for (const b of map.beds) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 10, "#6e4a2b");
    roundRect(ctx, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 8, "#80583a");
    const rows = Math.max(1, Math.floor(b.h / 26));
    for (let r = 0; r < rows; r++) {
      const y = b.y + (b.h / rows) * (r + 0.5);
      for (let x = b.x + 16; x < b.x + b.w - 8; x += 22) {
        if ((r + Math.floor(x / 22)) % 2 === 0) {
          // Kohl
          ctx.fillStyle = "#5fae4a";
          ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
          ctx.fillStyle = "#8fd36e";
          ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 4, 0, TAU); ctx.fill();
        } else {
          // Möhre
          ctx.fillStyle = "#ff8f2a";
          ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
          ctx.strokeStyle = "#3f9a3a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 7);
          ctx.moveTo(x, y); ctx.lineTo(x, y - 9);
          ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 7);
          ctx.stroke();
        }
      }
    }
  }
  // Wasser
  for (const w of map.water) {
    ctx.fillStyle = "#4e9e5a";
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 6, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(w.x - w.r * 0.3, w.y - w.r * 0.3, 4, w.x, w.y, w.r);
    g.addColorStop(0, "#7fd0f0");
    g.addColorStop(1, "#3c8fc4");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = rng.next() * TAU, d = rng.next() * w.r * 0.7;
      const lx = w.x + Math.cos(a) * d, ly = w.y + Math.sin(a) * d, lr = 7 + rng.next() * 5;
      ctx.fillStyle = "#4fae4f";
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, lr, a, a + TAU - 0.6); ctx.closePath(); ctx.fill();
      if (i === 0) { ctx.fillStyle = "#ff9ad0"; ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, TAU); ctx.fill(); }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(w.x + 10, w.y + 20, 16, 0.2, 1.4); ctx.stroke();
  }
  // Weg
  const pw = CONFIG.pathWidth;
  for (const [w, col] of [[pw + 8, th.dirtEdge], [pw, th.dirt]] as [number, string][]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const path of map.paths) {
      ctx.beginPath();
      path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
  }
  // Kiesel und Spuren auf dem Weg
  for (const path of map.paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < len; d += 14) {
        const k = d / len;
        const off = (rng.next() - 0.5) * (pw - 8);
        const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
        ctx.fillStyle = rng.next() > 0.5 ? shade(th.dirt, -0.12) : shade(th.dirt, 0.15);
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * k + nx * off, a.y + (b.y - a.y) * k + ny * off, 1.2 + rng.next() * 1.6, 0, TAU);
        ctx.fill();
      }
    }
    // Pfeile am Eingang
    const p0 = path[0], p1 = path[1];
    const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    for (let k = 0; k < 2; k++) {
      const d = 40 + k * 16;
      const ax = p0.x + Math.cos(ang) * d, ay = p0.y + Math.sin(ang) * d;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -6); ctx.lineTo(3, 0); ctx.lineTo(-4, 6);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Grasbüschel und Blumen
  for (let i = 0; i < 90; i++) {
    const x = rng.next() * W, y = rng.next() * H;
    let onPath = false;
    for (const path of map.paths) {
      for (let k = 1; k < path.length; k++) {
        const a = path[k - 1], b = path[k];
        const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
        const tt = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
        if (Math.hypot(a.x + dx * tt - x, a.y + dy * tt - y) < pw / 2 + 6) onPath = true;
      }
    }
    if (onPath || map.water.some(w => Math.hypot(x - w.x, y - w.y) < w.r + 8)) continue;
    if (map.beds.some(b => x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4)) continue;
    if (rng.next() < 0.25) {
      const col = ["#ffffff", "#ffe14a", "#ff9ad0", "#b9a2ff"][Math.floor(rng.next() * 4)];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.7, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = "#ffb52a";
      ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill();
    } else {
      ctx.strokeStyle = shade(th.grass, -0.25);
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 5);
      ctx.moveTo(x, y); ctx.lineTo(x, y - 6);
      ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 5);
      ctx.stroke();
    }
  }
  // Steine
  for (const r of map.rocks) {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(r.x + 2, r.y + r.r * 0.4, r.r, r.r * 0.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8d8f98";
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.fill();
    ctx.fillStyle = "#a9abb5";
    ctx.beginPath(); ctx.arc(r.x - r.r * 0.25, r.y - r.r * 0.25, r.r * 0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#6f9a4a";
    ctx.beginPath(); ctx.arc(r.x + r.r * 0.4, r.y + r.r * 0.3, r.r * 0.3, 0, TAU); ctx.fill();
  }
}

function roundRect(ctx: C, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
