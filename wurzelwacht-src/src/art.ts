// Zeichnungen der Pflanzen und Schädlinge (Ansicht von oben). Alles selbst gezeichnet mit Kreisen und Linien.
import type { EnemyId } from "./enemies";
import type { PlantId } from "./plants";

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function circle(ctx: C, x: number, y: number, r: number, fill: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx: C, x: number, y: number, rx: number, ry: number, rot: number, fill: string): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export interface PlantLook {
  t: number;
  angle: number;
  tiers: [number, number];
  /** Sekunden seit dem letzten Angriff */
  fireT: number;
  heroLevel?: number;
  ghost?: boolean;
}

/** Pflanze zeichnen. r = Radius (Platz auf dem Boden). */
export function drawPlant(ctx: C, id: PlantId, x: number, y: number, r: number, look: PlantLook): void {
  const { t, angle, fireT } = look;
  const kick = Math.max(0, 1 - fireT * 6); // kurzer Rückstoß nach dem Schuss
  ctx.save();
  ctx.translate(x, y);
  // Schatten und Erdhügel
  ellipse(ctx, 2, r * 0.35, r * 1.02, r * 0.62, 0, "rgba(0,0,0,0.18)");
  circle(ctx, 0, 0, r * 0.95, "#8a5a33");
  circle(ctx, -r * 0.2, -r * 0.2, r * 0.7, "#9c6b3f");
  const s = r / 14;
  ctx.scale(s, s);

  switch (id) {
    case "flammenrose": {
      const glow = 0.5 + 0.5 * Math.sin(t * 3);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 22);
      g.addColorStop(0, `rgba(255,200,80,${0.35 + glow * 0.25})`);
      g.addColorStop(1, "rgba(255,120,40,0)");
      circle(ctx, 0, 0, 22, g);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + t * 0.4;
        ellipse(ctx, Math.cos(a) * 7, Math.sin(a) * 7, 4, 7, a + Math.PI / 2, "#2f8a3e");
      }
      const layers: [number, string, number][] = [[12, "#c4161c", 7], [9.5, "#e5332a", 6], [7, "#ff5a36", 5], [4.5, "#ff8a3a", 4]];
      layers.forEach(([rad, col, n], li) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + li * 0.6 + Math.sin(t * 2 + li) * 0.05;
          ellipse(ctx, Math.cos(a) * rad * 0.45, Math.sin(a) * rad * 0.45, rad * 0.62, rad * 0.46, a, col);
        }
      });
      circle(ctx, 0, 0, 3.2 + kick * 1.5, "#ffd447");
      // kleine Flamme in Schussrichtung
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(8, -3);
      ctx.quadraticCurveTo(16 + kick * 4 + Math.sin(t * 20) * 1.5, 0, 8, 3);
      ctx.fillStyle = "#ffb02e";
      ctx.fill();
      break;
    }
    case "eisorchidee": {
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
      g.addColorStop(0, "rgba(190,240,255,0.55)");
      g.addColorStop(1, "rgba(120,200,255,0)");
      circle(ctx, 0, 0, 22, g);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2 + Math.sin(t * 1.5) * 0.05;
        ellipse(ctx, Math.cos(a) * 7, Math.sin(a) * 7, 8, 4.6, a, i % 2 ? "#a8e6ff" : "#d9f5ff");
        ellipse(ctx, Math.cos(a) * 6, Math.sin(a) * 6, 4, 1.6, a, "#7cc9f2");
      }
      circle(ctx, 0, 0, 4.5, "#ffffff");
      circle(ctx, 0, 0, 2.2 + kick, "#5fb8ff");
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const a = t * 0.8 + (i * TAU) / 3;
        const px = Math.cos(a) * 15, py = Math.sin(a) * 15;
        ctx.beginPath();
        ctx.moveTo(px - 2, py); ctx.lineTo(px + 2, py); ctx.moveTo(px, py - 2); ctx.lineTo(px, py + 2);
        ctx.stroke();
      }
      break;
    }
    case "dornenbusch": {
      ctx.rotate(angle);
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(4 - kick * 2, -2, 10, 4);
      ctx.rotate(-angle);
      const blobs: [number, number, number][] = [[-5, -4, 7], [5, -5, 6.5], [6, 4, 6.5], [-5, 5, 7], [0, 0, 7.5]];
      for (const [bx, by, br] of blobs) circle(ctx, bx, by, br, "#3f8a33");
      for (const [bx, by, br] of blobs) circle(ctx, bx - 1.5, by - 1.5, br * 0.6, "#58a843");
      ctx.fillStyle = "#e9dcc0";
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(10, -1.6); ctx.lineTo(14.5, 0); ctx.lineTo(10, 1.6);
        ctx.fill();
        ctx.restore();
      }
      circle(ctx, 2, -2, 1.6, "#ff5a6e");
      break;
    }
    case "sporenpilz": {
      const squash = 1 + kick * 0.15;
      ctx.scale(squash, 1 / squash);
      circle(ctx, 0, 0, 12, "#b23a52");
      circle(ctx, -2, -2, 10, "#d9536c");
      const spots: [number, number, number][] = [[-5, -4, 2.6], [4, -5, 2], [5, 3, 2.8], [-3, 5, 2.2], [0, 0, 1.8], [-7, 1, 1.5]];
      for (const [sx, sy, sr] of spots) circle(ctx, sx, sy, sr, "#fff4ea");
      break;
    }
    case "bambus": {
      const stalks: [number, number][] = [[-6, -5], [-7, 5], [2, 7]];
      for (const [bx, by] of stalks) {
        circle(ctx, bx, by, 4.5, "#7fa52a");
        circle(ctx, bx, by, 3, "#b6d65a");
        circle(ctx, bx, by, 1.4, "#7fa52a");
      }
      ctx.rotate(angle);
      ctx.fillStyle = "#8db236";
      ctx.fillRect(-4 - kick * 3, -3.5, 22, 7);
      ctx.fillStyle = "#6c8f22";
      ctx.fillRect(4 - kick * 3, -3.5, 1.6, 7);
      ctx.fillRect(12 - kick * 3, -3.5, 1.6, 7);
      circle(ctx, 18 - kick * 3, 0, 3, "#5b7a1c");
      circle(ctx, 18 - kick * 3, 0, 1.8, "#2c3b0d");
      ellipse(ctx, -2, -7, 6, 2.4, -0.4, "#5fa83a");
      break;
    }
    case "frostlilie": {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(9, -4, 14, 0);
        ctx.quadraticCurveTo(9, 4, 0, 4);
        ctx.fillStyle = i % 2 ? "#e8f7ff" : "#c4ecff";
        ctx.fill();
        ctx.restore();
      }
      circle(ctx, 0, 0, 5, "#7fd0ff");
      circle(ctx, 0, 0, 2.4, "#ffffff");
      if (kick > 0) {
        ctx.strokeStyle = `rgba(200,240,255,${kick})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16 + (1 - kick) * 6, 0, TAU);
        ctx.stroke();
      }
      break;
    }
    case "nektarbluete": {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.sin(t) * 0.05;
        ellipse(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 6, 4, a, i % 2 ? "#ffb43d" : "#ffc95e");
      }
      circle(ctx, 0, 0, 6, "#c97a12");
      circle(ctx, -1.2, -1.2, 3.5, "#f0a22a");
      const bees = Math.min(3, 1 + look.tiers[0]);
      for (let i = 0; i < bees; i++) {
        const a = t * 2.2 + (i * TAU) / bees;
        const bx = Math.cos(a) * 15, by = Math.sin(a) * 10 - 3;
        ellipse(ctx, bx, by, 2.4, 1.7, a + Math.PI / 2, "#ffd21f");
        ctx.fillStyle = "#2a2a2a";
        ctx.fillRect(bx - 0.5, by - 1.6, 1, 3.2);
        ellipse(ctx, bx, by - 2, 1.6, 1, 0, "rgba(255,255,255,0.8)");
      }
      break;
    }
    case "blitzdistel": {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.3;
        ellipse(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 7, 3, a, "#3d7a3a");
      }
      ctx.fillStyle = "#8a63e6";
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(4, -1.4); ctx.lineTo(10 + (i % 2) * 2, 0); ctx.lineTo(4, 1.4);
        ctx.fill();
        ctx.restore();
      }
      circle(ctx, 0, 0, 6, "#b38bff");
      circle(ctx, -1.5, -1.5, 3, "#dccbff");
      if (Math.sin(t * 13) > 0.6 || kick > 0) {
        ctx.strokeStyle = "#fff8a8";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        const a = t * 7;
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a + 0.3) * 11, Math.sin(a + 0.3) * 11);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      break;
    }
    case "schnappkraut": {
      ctx.rotate(angle);
      ellipse(ctx, -6, 0, 6, 8, 0, "#3f8a33");
      const open = 0.25 + 0.35 * Math.max(0, 1 - Math.abs(fireT - 0.08) * 8) + 0.1 * Math.sin(t * 3);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * open);
        ctx.beginPath();
        ctx.ellipse(4, side * 3, 11, 6, 0, side < 0 ? Math.PI : 0, side < 0 ? TAU : Math.PI);
        ctx.fillStyle = "#5aa83f";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(4, side * 3, 9, 4.2, 0, side < 0 ? Math.PI : 0, side < 0 ? TAU : Math.PI);
        ctx.fillStyle = "#d6455d";
        ctx.fill();
        ctx.fillStyle = "#fff";
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          const tx = -2 + k * 4;
          ctx.moveTo(tx, side * 3); ctx.lineTo(tx + 1.5, side * 3 - side * 2.2); ctx.lineTo(tx + 3, side * 3);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();

  // Verbesserungs-Punkte
  const [a, b] = look.tiers;
  if (a + b > 0) {
    const pips: string[] = [];
    for (let i = 0; i < a; i++) pips.push(i === 2 ? "#ffd23f" : "#ffffff");
    for (let i = 0; i < b; i++) pips.push(i === 2 ? "#ffd23f" : "#9fe0ff");
    const w = pips.length * 5;
    pips.forEach((c, i) => {
      circle(ctx, x - w / 2 + 2.5 + i * 5, y + r + 1, 2.4, "rgba(0,0,0,0.45)");
      circle(ctx, x - w / 2 + 2.5 + i * 5, y + r + 1, 1.7, c);
    });
  }
  if (look.heroLevel) {
    circle(ctx, x + r * 0.8, y - r * 0.8, 6.5, "#2b2540");
    circle(ctx, x + r * 0.8, y - r * 0.8, 5.5, "#ffad0d");
    ctx.fillStyle = "#2b2540";
    ctx.font = "bold 7px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(look.heroLevel), x + r * 0.8, y - r * 0.8 + 0.5);
  }
}

export interface EnemyLook { t: number; angle: number; alpha?: number }

/** Schädling zeichnen. Kopf zeigt in Laufrichtung (angle). */
export function drawEnemy(ctx: C, id: EnemyId, x: number, y: number, r: number, look: EnemyLook): void {
  const { t, angle } = look;
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 1.5, r * 0.45, r * 0.95, r * 0.55, 0, "rgba(0,0,0,0.2)");
  ctx.rotate(angle);
  if (look.alpha !== undefined) ctx.globalAlpha = look.alpha;
  const s = r / 10;
  ctx.scale(s, s);
  const legs = (n: number, len: number, spread: number, col: string, phase = 0) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const lx = (i - (n - 1) / 2) * spread;
      const w = Math.sin(t * 14 + i * 2 + phase) * 1.8;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(lx, side * 4);
        ctx.lineTo(lx + w * side, side * (4 + len));
        ctx.stroke();
      }
    }
  };
  const eyes = (ex: number, ey: number, er = 1.6) => {
    circle(ctx, ex, -ey, er, "#fff");
    circle(ctx, ex, ey, er, "#fff");
    circle(ctx, ex + 0.5, -ey, er * 0.55, "#1d1d1d");
    circle(ctx, ex + 0.5, ey, er * 0.55, "#1d1d1d");
  };

  switch (id) {
    case "blattlaus":
      legs(3, 4, 3.5, "#4f7f2a");
      ellipse(ctx, -1, 0, 8, 7, 0, "#7ec443");
      ellipse(ctx, -2.5, -2, 4.5, 3, 0, "#a6e070");
      circle(ctx, 7, 0, 3.6, "#5a9a32");
      eyes(8, 1.6, 1.3);
      break;
    case "ameise":
      legs(3, 5, 3, "#2a1c17");
      circle(ctx, -7, 0, 4.6, "#3b2a24");
      circle(ctx, 0, 0, 3.4, "#4a362e");
      circle(ctx, 6, 0, 3.8, "#3b2a24");
      ctx.strokeStyle = "#2a1c17";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, -1.5); ctx.quadraticCurveTo(12, -5, 13, -3);
      ctx.moveTo(8, 1.5); ctx.quadraticCurveTo(12, 5, 13, 3);
      ctx.stroke();
      circle(ctx, 7, -1.5, 0.9, "#fff");
      circle(ctx, 7, 1.5, 0.9, "#fff");
      break;
    case "raupe": {
      for (let i = 4; i >= 0; i--) {
        const wy = Math.sin(t * 6 - i * 0.9) * 1.6;
        circle(ctx, 7 - i * 4.4, wy, i === 0 ? 4.8 : 4.3, i === 0 ? "#3fa54c" : i % 2 ? "#5cc96b" : "#4dbb5c");
        if (i > 0) circle(ctx, 7 - i * 4.4 - 1, wy - 1.6, 1.2, "#ffe15a");
      }
      eyes(9, 1.8, 1.3);
      break;
    }
    case "kaefer":
      legs(3, 4.5, 4, "#1d2540");
      circle(ctx, 8, 0, 3.6, "#1d2540");
      ellipse(ctx, -1, 0, 9, 8, 0, "#2c56b3");
      ellipse(ctx, -2.5, -3, 5, 2.6, -0.2, "#6f9bff");
      ctx.strokeStyle = "#16284f";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-9, 0); ctx.stroke();
      break;
    case "heuschrecke": {
      ctx.strokeStyle = "#6e8a25";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      const hop = Math.abs(Math.sin(t * 5)) * 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, side * 3); ctx.lineTo(-6, side * (8 + hop)); ctx.lineTo(-11, side * 4);
        ctx.stroke();
      }
      ellipse(ctx, 0, 0, 10, 3.8, 0, "#9bbf3a");
      ellipse(ctx, -2, 0, 7, 2.2, 0, "#c3e05e");
      circle(ctx, 9, 0, 3.2, "#86a92c");
      eyes(10, 1.6, 1.2);
      break;
    }
    case "schnecke": {
      const slide = Math.sin(t * 3) * 0.8;
      ellipse(ctx, 2 + slide, 0, 11, 4.6, 0, "#d9b48a");
      ctx.strokeStyle = "#a07850";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(11 + slide, -2); ctx.lineTo(15 + slide, -4);
      ctx.moveTo(11 + slide, 2); ctx.lineTo(15 + slide, 4);
      ctx.stroke();
      circle(ctx, 15 + slide, -4, 1.2, "#3a2a1a");
      circle(ctx, 15 + slide, 4, 1.2, "#3a2a1a");
      circle(ctx, -2, 0, 8.5, "#b06f35");
      ctx.strokeStyle = "#7b4a1e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < 40; k++) {
        const a = k * 0.35, rad = 7.5 - k * 0.17;
        const px = -2 + Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }
    case "wespe": {
      const flap = Math.sin(t * 50) * 0.5;
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(1, side * 6, 6, 3, side * (0.5 + flap), 0, TAU);
        ctx.fill();
      }
      ellipse(ctx, -3, 0, 7, 4.5, 0, "#ffcc22");
      ctx.fillStyle = "#2a2a2a";
      ctx.fillRect(-5, -4.4, 2, 8.8);
      ctx.fillRect(-1.5, -4.4, 2, 8.8);
      ctx.beginPath(); ctx.moveTo(-10, -1.2); ctx.lineTo(-13, 0); ctx.lineTo(-10, 1.2); ctx.fill();
      circle(ctx, 5, 0, 3.4, "#2a2a2a");
      circle(ctx, 6, -1.6, 1.2, "#ffcc22");
      circle(ctx, 6, 1.6, 1.2, "#ffcc22");
      break;
    }
    case "maulwurf": {
      const dig = Math.sin(t * 8);
      for (const side of [-1, 1]) {
        ellipse(ctx, 5, side * (8 + dig * side * 0.6), 3.4, 2.4, side * 0.6, "#f2a6b5");
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let k = -1; k <= 1; k++) { ctx.moveTo(7, side * 8 + k * 1.2); ctx.lineTo(9, side * 8 + k * 1.6); }
        ctx.stroke();
      }
      ellipse(ctx, -1, 0, 10.5, 9, 0, "#4e3f5c");
      ellipse(ctx, -3, -3, 6, 4, -0.3, "#6a5880");
      circle(ctx, 9, 0, 2.6, "#ff9bb3");
      circle(ctx, 6, -3, 0.9, "#111");
      circle(ctx, 6, 3, 0.9, "#111");
      // Krone
      ctx.fillStyle = "#ffcf3d";
      ctx.beginPath();
      ctx.moveTo(-6, -4); ctx.lineTo(-9, -6); ctx.lineTo(-8, 0); ctx.lineTo(-9, 6); ctx.lineTo(-6, 4); ctx.lineTo(-4, 0);
      ctx.fill();
      break;
    }
    case "koenigin": {
      const flap = Math.sin(t * 30) * 0.3;
      ctx.fillStyle = "rgba(255,220,240,0.55)";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(-1, side * 8, 9, 4, side * (0.4 + flap), 0, TAU);
        ctx.fill();
      }
      legs(3, 4, 4, "#4a1028");
      ellipse(ctx, -2, 0, 10, 8, 0, "#b0306a");
      ellipse(ctx, -4, -3, 6, 2.8, -0.2, "#e76aa2");
      ctx.strokeStyle = "#6b0f3a";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-11, 0); ctx.stroke();
      circle(ctx, 8, 0, 4, "#6b0f3a");
      eyes(9, 2, 1.3);
      ctx.fillStyle = "#ffcf3d";
      ctx.beginPath();
      ctx.moveTo(5, -4); ctx.lineTo(2, -5.5); ctx.lineTo(3.5, -1.5); ctx.lineTo(1.5, 0); ctx.lineTo(3.5, 1.5); ctx.lineTo(2, 5.5); ctx.lineTo(5, 4);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** Kleines Bild in eine Leinwand zeichnen (für Menüs und Karten) */
export function iconCanvas(size: number, draw: (ctx: C, s: number) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = `${size}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  draw(ctx, size);
  return c;
}

export function plantIcon(id: PlantId, size: number, t = 0.6): HTMLCanvasElement {
  return iconCanvas(size, (ctx, s) => drawPlant(ctx, id, s / 2, s / 2 - s * 0.04, s * 0.36, { t, angle: -0.7, tiers: [0, 0], fireT: 9 }));
}

export function enemyIcon(id: EnemyId, size: number): HTMLCanvasElement {
  return iconCanvas(size, (ctx, s) => drawEnemy(ctx, id, s / 2, s / 2, s * 0.3, { t: 0.3, angle: -Math.PI / 2 }));
}
