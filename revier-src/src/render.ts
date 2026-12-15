// ZEICHNEN: Karte, Reviere, Linien, Tiere und kleine Effekte auf einem Canvas.
// Die Logik rechnet in Kästchen, hier wird daraus ein weiches Bild.
import { CONFIG } from "./config";
import type { Kind } from "./roster";
import type { Input } from "./input";
import type { ItemType, World } from "./world";

const BG_OUT = "#2b2540";
const BG_A = "#f6efe0";
const BG_B = "#efe5d1";

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Floater { x: number; y: number; text: string; life: number; max: number; color: string; big: boolean }

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private W = 0; private H = 0;     // Größe in echten Bildpunkten
  private cell = 16;                // Kästchengröße in echten Bildpunkten
  camX = 0; camY = 0;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  kinds = new Map<number, Kind>();
  private shakeT = 0;

  // Minikarte
  private mini: HTMLCanvasElement;
  private miniCtx: CanvasRenderingContext2D;
  private miniImg: ImageData | null = null;
  private miniRev = -1;
  private miniTimer = 0;

  constructor(canvas: HTMLCanvasElement, mini: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.mini = mini;
    this.miniCtx = mini.getContext("2d")!;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.view.maxPixelRatio);
    const cw = window.innerWidth, ch = window.innerHeight;
    this.W = Math.round(cw * this.dpr); this.H = Math.round(ch * this.dpr);
    this.canvas.width = this.W; this.canvas.height = this.H;
    this.canvas.style.width = cw + "px"; this.canvas.style.height = ch + "px";
    // Im Hochformat zählt die Breite; im Querformat nicht zu riesig werden
    const basis = Math.min(cw, ch * 0.75);
    this.cell = Math.max(8, Math.round((basis / CONFIG.view.cellsAcross) * this.dpr));
  }

  reset(world: World): void {
    this.particles = []; this.floaters = [];
    this.miniRev = -1; this.miniImg = null;
    const h = world.human;
    if (h) { this.camX = h.x; this.camY = h.y; }
  }

  // ── Effekte ──────────────────────────────────────────────
  burstCells(world: World, cells: number[], color: string, max = 36): void {
    const step = Math.max(1, Math.floor(cells.length / max));
    for (let k = 0; k < cells.length; k += step) {
      const c = cells[k];
      const x = (c % world.w) + 0.5, y = Math.floor(c / world.w) + 0.5;
      const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.6;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, life: 0, max: 0.45 + Math.random() * 0.35, color, size: 0.18 + Math.random() * 0.16 });
    }
  }
  burst(x: number, y: number, color: string, n = 26): void {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.5 + Math.random() * 0.4, color, size: 0.2 + Math.random() * 0.2 });
    }
  }
  floatText(x: number, y: number, text: string, color: string, big = false): void {
    this.floaters.push({ x, y, text, color, life: 0, max: big ? 1.3 : 1.0, big });
  }
  shake(): void { this.shakeT = 0.35; }

  // ── Hauptzeichnung ───────────────────────────────────────
  draw(world: World, alpha: number, dt: number, time: number, input: Input): void {
    const ctx = this.ctx, cs = this.cell;
    const hero = world.human;

    // Kamera folgt dem eigenen Tier, mit kleinem Blick nach vorn
    if (hero) {
      const hx = hero.prevX + (hero.x - hero.prevX) * alpha;
      const hy = hero.prevY + (hero.y - hero.prevY) * alpha;
      const look = hero.alive && !world.over ? 1.6 : 0;
      const tx = hx + Math.cos(hero.angle) * look, ty = hy + Math.sin(hero.angle) * look;
      const k = 1 - Math.exp(-dt * 7);
      this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
    }
    let ox = Math.round(this.W / 2 - this.camX * cs);
    let oy = Math.round(this.H / 2 - this.camY * cs);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const m = this.shakeT * 22 * this.dpr;
      ox += Math.round((Math.random() - 0.5) * m); oy += Math.round((Math.random() - 0.5) * m);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BG_OUT;
    ctx.fillRect(0, 0, this.W, this.H);

    const x0 = Math.max(0, Math.floor(-ox / cs)), y0 = Math.max(0, Math.floor(-oy / cs));
    const x1 = Math.min(world.w - 1, Math.ceil((this.W - ox) / cs)), y1 = Math.min(world.h - 1, Math.ceil((this.H - oy) / cs));

    // Kartenrand (Wand) und Boden
    const r = cs * 0.6;
    ctx.fillStyle = "#1d1830";
    this.roundRect(ox - r, oy - r, world.w * cs + 2 * r, world.h * cs + 2 * r, r * 1.2);
    ctx.fill();
    ctx.fillStyle = BG_A;
    ctx.fillRect(ox, oy, world.w * cs, world.h * cs);
    ctx.fillStyle = BG_B;
    ctx.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0 + ((x0 + y) & 1); x <= x1; x += 2) ctx.rect(ox + x * cs, oy + y * cs, cs, cs);
    ctx.fill();

    // Reviere: pro Besitzer ein Pfad (schnell), dazu eine dunklere Kante unten für etwas Tiefe
    const own = world.owner;
    const lips: [Path2D, string][] = [];
    for (const p of world.players) {
      const id = p.id;
      const body = new Path2D(), lip = new Path2D();
      let any = false;
      for (let y = y0; y <= y1; y++) {
        const row = y * world.w;
        for (let x = x0; x <= x1; x++) {
          if (own[row + x] !== id) continue;
          any = true;
          body.rect(ox + x * cs, oy + y * cs, cs, cs);
          if (y + 1 >= world.h || own[row + world.w + x] !== id) lip.rect(ox + x * cs, oy + (y + 1) * cs, cs, Math.round(cs * 0.22));
        }
      }
      if (!any) continue;
      ctx.fillStyle = shade(p.color, 0.25);
      ctx.fill(body);
      lips.push([lip, shade(p.color, -0.18)]);
    }
    for (const [lip, col] of lips) { ctx.fillStyle = col; ctx.fill(lip); }

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(cs, cs);

    // Offene Linien
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const p of world.players) {
      if (!p.alive || p.trailPts.length === 0) continue;
      const px = p.prevX + (p.x - p.prevX) * alpha, py = p.prevY + (p.y - p.prevY) * alpha;
      ctx.beginPath();
      ctx.moveTo(p.trailPts[0].x, p.trailPts[0].y);
      for (let k = 1; k < p.trailPts.length; k++) ctx.lineTo(p.trailPts[k].x, p.trailPts[k].y);
      ctx.lineTo(px, py);
      ctx.strokeStyle = shade(p.color, -0.25);
      ctx.lineWidth = 0.62;
      ctx.stroke();
      ctx.strokeStyle = shade(p.color, 0.45);
      ctx.lineWidth = 0.4;
      ctx.stroke();
      // gestrichelte Mitte: zeigt "offen/verwundbar"
      ctx.setLineDash([0.35, 0.45]);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 0.14;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Extras auf der Karte (nur die sichtbaren)
    for (const it of world.items) {
      if (it.x < x0 - 1 || it.x > x1 + 2 || it.y < y0 - 1 || it.y > y1 + 2) continue;
      const grow = Math.min(1, (world.time - it.born) * 3);
      drawItem(ctx, it.type, it.value, it.x, it.y, time + it.id, grow);
    }

    // Tiere (mit Effekten: Eis, Blitz, Schild)
    for (const p of world.players) {
      if (!p.alive) continue;
      const px = p.prevX + (p.x - p.prevX) * alpha, py = p.prevY + (p.y - p.prevY) * alpha;
      if (p.slowT > 0) {
        ctx.fillStyle = "rgba(160,220,255,0.55)";
        ctx.beginPath(); ctx.arc(px, py, 0.95, 0, Math.PI * 2); ctx.fill();
      }
      if (p.boostT > 0 && dt > 0 && Math.random() < 0.6) {
        this.particles.push({ x: px - Math.cos(p.angle) * 0.5, y: py - Math.sin(p.angle) * 0.5, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 0, max: 0.35, color: "#ffd84a", size: 0.16 });
      }
      drawCritter(ctx, px, py, p.angle, p.color, this.kinds.get(p.id) ?? "maus", time + p.id * 0.37, p.isHuman);
      if (p.shield > 0) {
        const pulse = 1 + Math.sin(time * 5) * 0.05;
        ctx.strokeStyle = "rgba(70,150,255,0.9)"; ctx.lineWidth = 0.12;
        ctx.fillStyle = "rgba(120,190,255,0.22)";
        ctx.beginPath(); ctx.arc(px, py, 0.98 * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    // Partikel
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.life += dt;
      if (q.life >= q.max) { this.particles.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 3 * dt;
      const f = 1 - q.life / q.max;
      ctx.fillStyle = q.color;
      ctx.globalAlpha = Math.min(1, f * 1.5);
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.4 + f * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Namensschilder der Gegner
    for (const p of world.players) {
      if (!p.alive || p.isHuman) continue;
      const px = p.prevX + (p.x - p.prevX) * alpha, py = p.prevY + (p.y - p.prevY) * alpha;
      this.nameTag(ox + px * cs, oy + (py - 1.05) * cs, p.name, p.color);
    }

    // Schwebende Texte (+Punkte)
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life += dt;
      if (f.life >= f.max) { this.floaters.splice(i, 1); continue; }
      const t = f.life / f.max;
      const sx = ox + f.x * cs, sy = oy + (f.y - t * 1.8) * cs;
      const scale = (f.big ? 1.35 : 1) * (t < 0.15 ? 0.6 + t / 0.15 * 0.4 : 1);
      ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      ctx.font = `900 ${Math.round(cs * 0.95 * scale)}px ui-rounded, "Nunito", system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = cs * 0.22; ctx.strokeStyle = "#2b2540"; ctx.lineJoin = "round";
      ctx.strokeText(f.text, sx, sy);
      ctx.fillStyle = f.color; ctx.fillText(f.text, sx, sy);
      ctx.globalAlpha = 1;
    }

    // Steuer-Anzeige unter dem Finger
    if (input.touching) {
      const d = this.dpr;
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3 * d;
      ctx.beginPath(); ctx.arc(input.anchor.x * d, input.anchor.y * d, CONFIG.input.stickRadiusPx * d, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.55; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(input.finger.x * d, input.finger.y * d, 16 * d, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    this.drawMini(world, dt);
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private nameTag(x: number, y: number, name: string, color: string): void {
    const ctx = this.ctx;
    ctx.font = `800 ${Math.round(this.cell * 0.5)}px ui-rounded, "Nunito", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = this.cell * 0.16; ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.strokeText(name, x, y);
    ctx.fillStyle = shade(color, -0.35);
    ctx.fillText(name, x, y);
  }

  private drawMini(world: World, dt: number): void {
    this.miniTimer -= dt;
    if (this.miniTimer > 0) return;
    this.miniTimer = 0.12;
    const mc = this.miniCtx, w = world.w, h = world.h;
    if (this.mini.width !== w) { this.mini.width = w; this.mini.height = h; this.miniImg = null; }
    if (!this.miniImg || this.miniRev !== world.revision) {
      this.miniRev = world.revision;
      const img = this.miniImg ?? mc.createImageData(w, h);
      const pal: number[][] = [[246, 239, 224]];
      for (const p of world.players) {
        const n = parseInt(p.color.slice(1), 16);
        pal[p.id] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const d = img.data;
      for (let i = 0; i < world.owner.length; i++) {
        const c = pal[world.owner[i]] ?? pal[0];
        d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
      }
      this.miniImg = img;
    }
    mc.putImageData(this.miniImg, 0, 0);
    for (const it of world.items) {
      mc.fillStyle = it.type === "schatz" ? "#c98f00" : it.type === "blitz" ? "#ffb800" : it.type === "schild" ? "#2f7bff" : "#5bc6ff";
      mc.fillRect(Math.floor(it.x) - 1, Math.floor(it.y) - 1, 3, 3);
    }
    for (const p of world.players) {
      if (!p.alive) continue;
      mc.fillStyle = p.isHuman ? "#ffffff" : "#2b2540";
      mc.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      mc.fillStyle = p.color;
      mc.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
    }
  }
}

/** Ein rundes Tier von oben. Die Augen schauen in Laufrichtung. */
export function drawCritter(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, kind: Kind, t: number, hero: boolean): void {
  const R = 0.5;
  const bob = Math.sin(t * 16) * 0.035;
  const dark = shade(color, -0.3), light = shade(color, 0.55);
  // Schatten
  ctx.fillStyle = "rgba(40,30,60,0.22)";
  ctx.beginPath(); ctx.ellipse(x + 0.07, y + 0.24, R * 1.2, R * 0.95, 0, 0, Math.PI * 2); ctx.fill();
  if (hero) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.arc(x, y, R * 1.18 + 0.18, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.18 * (1 + bob), 1.18 * (1 - bob));
  const wig = Math.sin(t * 16) * 0.12;

  // Ohren / Stacheln (hinten am Kopf)
  ctx.fillStyle = dark;
  if (kind === "fuchs") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0.12, s * 0.36); ctx.lineTo(-0.18, s * (0.72 + wig * 0.3)); ctx.lineTo(-0.3, s * 0.3);
      ctx.closePath(); ctx.fill();
    }
    // buschiger Schwanz
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(-0.62, wig * 1.5, 0.32, 0.18, wig, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath(); ctx.ellipse(-0.84, wig * 1.7, 0.12, 0.1, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "maus") {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-0.18, s * 0.42, 0.24, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = light;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-0.18, s * 0.42, 0.13, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = dark; ctx.lineWidth = 0.06;
    ctx.beginPath(); ctx.moveTo(-0.45, 0); ctx.quadraticCurveTo(-0.8, wig * 3, -0.95, -wig * 2); ctx.stroke();
  } else if (kind === "hase") {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-0.45, s * (0.2 + wig * 0.3), 0.42, 0.12, s * 0.25, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === "baer") {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-0.12, s * 0.43, 0.17, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === "igel") {
    for (let k = -3; k <= 3; k++) {
      const a = Math.PI + k * 0.38;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.2) * 0.42, Math.sin(a - 0.2) * 0.42);
      ctx.lineTo(Math.cos(a) * 0.72, Math.sin(a) * 0.72);
      ctx.lineTo(Math.cos(a + 0.2) * 0.42, Math.sin(a + 0.2) * 0.42);
      ctx.fill();
    }
  }

  // Körper
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.ellipse(0.2, 0, 0.26, 0.3, 0, 0, Math.PI * 2); ctx.fill();

  // Augen
  const eyeX = kind === "frosch" ? 0.12 : 0.22, eyeY = kind === "frosch" ? 0.27 : 0.19, eyeR = kind === "frosch" ? 0.17 : 0.12;
  for (const s of [-1, 1]) {
    if (kind === "frosch") { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(eyeX, s * eyeY, eyeR + 0.07, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(eyeX, s * eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#231a33";
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.35, s * eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  // Nase
  ctx.fillStyle = kind === "frosch" ? dark : "#3a2633";
  ctx.beginPath(); ctx.arc(0.47, 0, kind === "frosch" ? 0.05 : 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const ITEM_RING: Record<ItemType, string> = { schatz: "#e0a800", blitz: "#ffb800", schild: "#2f7bff", eis: "#46b8f0" };

/** Ein Extra als runde Plakette, die leicht auf und ab schwebt. Größe ca. 1 Kästchen. */
export function drawItem(ctx: CanvasRenderingContext2D, type: ItemType, value: number, x: number, y: number, t: number, grow = 1): void {
  const bob = Math.sin(t * 3) * 0.08;
  const big = type === "schatz" ? (value >= 1000 ? 1.25 : value >= 500 ? 1.1 : 0.95) : 1;
  const r = 0.46 * big * grow;
  if (r <= 0.01) return;
  // Schatten
  ctx.fillStyle = "rgba(40,30,60,0.2)";
  ctx.beginPath(); ctx.ellipse(x, y + 0.36, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y - 0.1 + bob);
  // Leuchtring (pulsiert)
  ctx.strokeStyle = ITEM_RING[type];
  ctx.globalAlpha = 0.35 + Math.sin(t * 4) * 0.15;
  ctx.lineWidth = 0.08;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  // Plakette
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 0.09; ctx.strokeStyle = ITEM_RING[type];
  ctx.stroke();
  ctx.scale(r / 0.46, r / 0.46);
  if (type === "schatz") {
    // Truhe
    ctx.fillStyle = "#a8642a";
    ctx.fillRect(-0.27, -0.06, 0.54, 0.26);
    ctx.fillStyle = "#c97c36";
    ctx.beginPath(); ctx.moveTo(-0.27, -0.06); ctx.lineTo(-0.27, -0.14); ctx.quadraticCurveTo(0, -0.32, 0.27, -0.14); ctx.lineTo(0.27, -0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffc83d";
    ctx.fillRect(-0.27, -0.08, 0.54, 0.06);
    ctx.fillRect(-0.05, -0.1, 0.1, 0.14);
    if (value >= 1000) { // Funkeln
      ctx.fillStyle = "#fff6b0";
      const s = 0.06 + Math.abs(Math.sin(t * 5)) * 0.05;
      ctx.beginPath(); ctx.moveTo(0.22, -0.3 - s); ctx.lineTo(0.25, -0.3); ctx.lineTo(0.22, -0.3 + s); ctx.lineTo(0.19, -0.3); ctx.closePath(); ctx.fill();
    }
  } else if (type === "blitz") {
    ctx.fillStyle = "#ffc400"; ctx.strokeStyle = "#b37400"; ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.moveTo(0.06, -0.32); ctx.lineTo(-0.2, 0.04); ctx.lineTo(-0.02, 0.04); ctx.lineTo(-0.08, 0.32); ctx.lineTo(0.2, -0.06); ctx.lineTo(0.02, -0.06); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (type === "schild") {
    ctx.fillStyle = "#3d86ff"; ctx.strokeStyle = "#1a4fb8"; ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.moveTo(0, -0.3); ctx.quadraticCurveTo(0.16, -0.22, 0.25, -0.22); ctx.quadraticCurveTo(0.26, 0.14, 0, 0.32);
    ctx.quadraticCurveTo(-0.26, 0.14, -0.25, -0.22); ctx.quadraticCurveTo(-0.16, -0.22, 0, -0.3); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.moveTo(-0.02, -0.22); ctx.quadraticCurveTo(-0.15, -0.15, -0.18, -0.14); ctx.quadraticCurveTo(-0.17, 0.08, -0.02, 0.2); ctx.closePath(); ctx.fill();
  } else {
    // Eiskristall
    ctx.strokeStyle = "#39a9e8"; ctx.lineWidth = 0.06; ctx.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + 0.3;
      const cx = Math.cos(a) * 0.28, cy = Math.sin(a) * 0.28;
      ctx.beginPath(); ctx.moveTo(-cx, -cy); ctx.lineTo(cx, cy); ctx.stroke();
      for (const sgn of [-1, 1]) {
        const bx = Math.cos(a) * 0.17 * sgn, by = Math.sin(a) * 0.17 * sgn;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a + 0.9 * sgn) * 0.08, by + Math.sin(a + 0.9 * sgn) * 0.08); ctx.lineTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.9 * sgn) * 0.08, by + Math.sin(a - 0.9 * sgn) * 0.08);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
