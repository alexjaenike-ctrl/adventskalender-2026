// STEUERUNG: Finger irgendwo auflegen und ziehen. Die Richtung vom Auflegepunkt zum Finger
// ist die Laufrichtung. Zieht man weit, wandert der Auflegepunkt mit – so reagiert
// ein Richtungswechsel sofort, ohne dass man den Finger weit zurückschieben muss.
import { CONFIG } from "./config";

export class Input {
  angle: number | null = null;   // gewünschte Richtung (null = noch nie gesteuert)
  touching = false;
  anchor = { x: 0, y: 0 };
  finger = { x: 0, y: 0 };
  private pointerId: number | null = null;
  private keys = new Set<string>();
  onAnyInput: (() => void) | null = null;

  constructor(el: HTMLElement) {
    el.addEventListener("pointerdown", e => {
      if (this.pointerId !== null) return;
      this.pointerId = e.pointerId;
      this.touching = true;
      this.anchor = { x: e.clientX, y: e.clientY };
      this.finger = { x: e.clientX, y: e.clientY };
      try { el.setPointerCapture(e.pointerId); } catch { /* egal */ }
      this.onAnyInput?.();
      e.preventDefault();
    });
    el.addEventListener("pointermove", e => {
      if (e.pointerId !== this.pointerId) return;
      this.finger = { x: e.clientX, y: e.clientY };
      const dx = e.clientX - this.anchor.x, dy = e.clientY - this.anchor.y;
      const len = Math.hypot(dx, dy);
      if (len > CONFIG.input.deadZonePx) this.angle = Math.atan2(dy, dx);
      const R = CONFIG.input.stickRadiusPx;
      if (len > R) { this.anchor.x = e.clientX - (dx / len) * R; this.anchor.y = e.clientY - (dy / len) * R; }
      e.preventDefault();
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.touching = false;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);

    // Tastatur (zum Testen am Computer): Pfeiltasten oder WASD
    window.addEventListener("keydown", e => { this.keys.add(e.key.toLowerCase()); this.fromKeys(); });
    window.addEventListener("keyup", e => { this.keys.delete(e.key.toLowerCase()); this.fromKeys(); });
  }

  private fromKeys(): void {
    const k = this.keys;
    const x = (k.has("arrowright") || k.has("d") ? 1 : 0) - (k.has("arrowleft") || k.has("a") ? 1 : 0);
    const y = (k.has("arrowdown") || k.has("s") ? 1 : 0) - (k.has("arrowup") || k.has("w") ? 1 : 0);
    if (x || y) { this.angle = Math.atan2(y, x); this.onAnyInput?.(); }
  }

  reset(): void { this.angle = null; }
}
