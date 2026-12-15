// Die Tiere im Spiel – alles eigene Figuren.
import type { BotStyle } from "./config";

export type Kind = "fuchs" | "maus" | "hase" | "frosch" | "igel" | "baer";

export interface Critter { name: string; color: string; kind: Kind; style: BotStyle | null }

export const HERO: Critter = { name: "Du", color: "#ff8a2a", kind: "fuchs", style: null };

// Reihenfolge = Reihenfolge, in der Gegner dazukommen (Etappe 1 nutzt die ersten beiden)
export const RIVALS: Critter[] = [
  { name: "Moos",   color: "#2fbf71", kind: "frosch", style: "vorsichtig" },
  { name: "Kiesel", color: "#3d7bff", kind: "maus",   style: "gierig" },
  { name: "Funke",  color: "#ff4f8b", kind: "hase",   style: "angriffslustig" },
  { name: "Nebel",  color: "#9a63ff", kind: "baer",   style: "vorsichtig" },
  { name: "Zack",   color: "#16b9c9", kind: "igel",   style: "gierig" },
];
