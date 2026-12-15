// FORTSCHRITT: Tiere, Farben und Erfolge – alles rein optisch bzw. zum Sammeln.
// Hier lässt sich leicht ändern, was man wofür bekommt.
import type { Kind } from "./roster";
import type { ItemType } from "./world";

/** Alles, was über viele Runden gezählt wird. */
export interface Stats {
  rounds: number; kills: number; treasures: number; items: number; survived: number;
  bestPct: number; bestScore: number;
  types: Partial<Record<ItemType, number>>; // eingesammelte Extras je Sorte
}
export interface ProgressState {
  stats: Stats;
  totalStars: number;
  unlockedLevel: number;
  dailyDays: number;     // an wie vielen Tagen die Tageskarte gespielt wurde
  streak: number;        // Tage in Folge
  achievements: number;  // Anzahl erreichter Erfolge
}
/** Was in der gerade gespielten Runde passiert ist. */
export interface RunFacts {
  score: number; percent: number; stars: number; kills: number; treasures: number;
  types: ItemType[]; survived: boolean; daily: boolean;
}

export type NeedKind = "stars" | "rounds" | "kills" | "treasures" | "days" | "level" | "achievements";
export interface Need { kind: NeedKind; n: number }

export const ANIMALS: { kind: Kind; name: string; need: Need | null }[] = [
  { kind: "fuchs",  name: "Fuchs",  need: null },
  { kind: "hase",   name: "Hase",   need: { kind: "stars", n: 3 } },
  { kind: "maus",   name: "Maus",   need: { kind: "stars", n: 7 } },
  { kind: "igel",   name: "Igel",   need: { kind: "stars", n: 12 } },
  { kind: "frosch", name: "Frosch", need: { kind: "stars", n: 18 } },
  { kind: "baer",   name: "Bär",    need: { kind: "stars", n: 25 } },
];

export const COLORS: { color: string; name: string; need: Need | null }[] = [
  { color: "#ff8a2a", name: "Orange",      need: null },
  { color: "#ff4f5e", name: "Kirschrot",   need: { kind: "rounds", n: 3 } },
  { color: "#ffc23d", name: "Sonnengelb",  need: { kind: "treasures", n: 5 } },
  { color: "#b46bff", name: "Flieder",     need: { kind: "kills", n: 5 } },
  { color: "#1fc7b6", name: "Türkis",      need: { kind: "days", n: 1 } },
  { color: "#ff7ad9", name: "Pink",        need: { kind: "rounds", n: 15 } },
  { color: "#2f6bff", name: "Königsblau",  need: { kind: "kills", n: 20 } },
  { color: "#8bd346", name: "Limette",     need: { kind: "level", n: 8 } },
  { color: "#4b3f9e", name: "Nachtblau",   need: { kind: "stars", n: 35 } },
  { color: "#d9a400", name: "Gold",        need: { kind: "achievements", n: 12 } },
];

export function needValue(s: ProgressState, kind: NeedKind): number {
  switch (kind) {
    case "stars": return s.totalStars;
    case "rounds": return s.stats.rounds;
    case "kills": return s.stats.kills;
    case "treasures": return s.stats.treasures;
    case "days": return s.dailyDays;
    case "level": return s.unlockedLevel;
    case "achievements": return s.achievements;
  }
}
export function isMet(s: ProgressState, need: Need | null): boolean { return !need || needValue(s, need.kind) >= need.n; }

export function needText(need: Need): string {
  const n = need.n;
  switch (need.kind) {
    case "stars": return `${n} Sterne sammeln`;
    case "rounds": return `${n} Runden spielen`;
    case "kills": return `${n} Gegner matschen`;
    case "treasures": return `${n} Schätze einkreisen`;
    case "days": return n === 1 ? "Tageskarte spielen" : `${n} Tage Tageskarte`;
    case "level": return `Level ${n} erreichen`;
    case "achievements": return `${n} Erfolge holen`;
  }
}

export interface Achievement { id: string; icon: string; name: string; desc: string; check: (s: ProgressState, r: RunFacts | null) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: "erste",     icon: "👣", name: "Erste Schritte",    desc: "Spiele deine erste Runde",                 check: s => s.stats.rounds >= 1 },
  { id: "matsch1",   icon: "💥", name: "Matsch!",           desc: "Lass einen Gegner in deine Linie laufen",  check: s => s.stats.kills >= 1 },
  { id: "matsch3",   icon: "🎯", name: "Matsch-Meister",    desc: "3 Gegner in einer Runde matschen",        check: (_, r) => !!r && r.kills >= 3 },
  { id: "schatz1",   icon: "💰", name: "Schatzsucher",      desc: "Kreise einen Schatz ein",                  check: s => s.stats.treasures >= 1 },
  { id: "schatz10",  icon: "👑", name: "Schatzjäger",       desc: "10 Schätze insgesamt",                     check: s => s.stats.treasures >= 10 },
  { id: "alleextras",icon: "🎁", name: "Alles dabei",       desc: "Sammle jedes Extra mindestens einmal",     check: s => (["schatz", "blitz", "schild", "eis"] as ItemType[]).every(t => (s.stats.types[t] ?? 0) > 0) },
  { id: "flaeche15", icon: "🗺️", name: "Großgrundbesitzer", desc: "15 % der Karte in einer Runde",            check: s => s.stats.bestPct >= 15 },
  { id: "flaeche25", icon: "🏰", name: "Landesfürst",       desc: "25 % der Karte in einer Runde",            check: s => s.stats.bestPct >= 25 },
  { id: "drei",      icon: "🌟", name: "Perfekt",           desc: "3 Sterne in einem Level",                  check: (_, r) => !!r && r.stars >= 3 },
  { id: "level5",    icon: "🥉", name: "Aufsteiger",        desc: "Schalte Level 5 frei",                     check: s => s.unlockedLevel >= 5 },
  { id: "level10",   icon: "🥈", name: "Profi",             desc: "Schalte Level 10 frei",                    check: s => s.unlockedLevel >= 10 },
  { id: "level20",   icon: "🥇", name: "Legende",           desc: "Schalte Level 20 frei",                    check: s => s.unlockedLevel >= 20 },
  { id: "ueberlebt", icon: "⏱️", name: "Bis zum Schluss",   desc: "Überlebe eine Runde bis zur letzten Sekunde", check: s => s.stats.survived >= 1 },
  { id: "punkte5k",  icon: "✨", name: "5.000 Punkte",      desc: "5.000 Punkte in einer Runde",              check: s => s.stats.bestScore >= 5000 },
  { id: "punkte10k", icon: "🚀", name: "10.000 Punkte",     desc: "10.000 Punkte in einer Runde",             check: s => s.stats.bestScore >= 10000 },
  { id: "tages1",    icon: "📅", name: "Tagesgast",         desc: "Spiele die Tageskarte",                    check: s => s.dailyDays >= 1 },
  { id: "serie3",    icon: "🔥", name: "Treue Seele",       desc: "3 Tage in Folge Tageskarte",               check: s => s.streak >= 3 },
  { id: "runden25",  icon: "🏃", name: "Dauerläufer",       desc: "Spiele 25 Runden",                         check: s => s.stats.rounds >= 25 },
];
