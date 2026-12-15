// Level-Berechnung: Ziel, Gegnerzahl, Gegnertempo und Sterne.
import { CONFIG, LEVELS } from "./config";

export interface LevelInfo { level: number; goal: number; bots: number; botSpeed: number; seed: number }

export function levelInfo(level: number): LevelInfo {
  const n = Math.max(1, Math.floor(level));
  const list = LEVELS.first;
  const base = list[Math.min(n, list.length) - 1];
  const extra = Math.max(0, n - list.length);
  const goal = Math.min(LEVELS.maxGoal, base.goal + extra * LEVELS.goalStep);
  const bonus = Math.min(LEVELS.maxBotSpeedBonus, extra * LEVELS.botSpeedStep);
  // Fester Startwert pro Level: Jedes Level hat immer dieselbe Startaufstellung
  return { level: n, goal, bots: base.bots, botSpeed: CONFIG.bots.speed * (1 + bonus), seed: n * 7919 + 17 };
}

/** Sterne (0–3) für einen erreichten Flächenanteil in Prozent. */
export function starsFor(percent: number, goal: number): number {
  return LEVELS.starFactors.filter(f => percent + 1e-9 >= goal * f).length;
}

/** Prozentwert, der für n Sterne nötig ist (n = 1, 2, 3). */
export function percentForStars(goal: number, n: number): number {
  return goal * LEVELS.starFactors[n - 1];
}
