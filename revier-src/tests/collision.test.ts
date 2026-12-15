import { describe, expect, it } from "vitest";
import { World, type Player } from "../src/world";
import { CONFIG } from "../src/config";

const DT = 1 / 60;
const RIGHT = 0, DOWN = Math.PI / 2, LEFT = Math.PI, UP = -Math.PI / 2;

/** Lässt einen Spieler eine Zeit lang in eine Richtung laufen. */
function run(world: World, p: Player, angle: number, seconds: number) {
  p.targetAngle = angle;
  for (let t = 0; t < seconds; t += DT) { world.step(DT); if (world.over) break; }
}
/** Läuft so lange, bis der Spieler die Zielspalte/-zeile erreicht hat. */
function runUntil(world: World, p: Player, angle: number, done: () => boolean, max = 10) {
  p.targetAngle = angle;
  for (let t = 0; t < max && !done() && !world.over; t += DT) world.step(DT);
}

function setup() {
  const world = new World({ width: 40, height: 40, seed: 1, duration: 999 });
  const me = world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 10.5, y: 10.5, angle: RIGHT });
  me.angle = RIGHT;
  return { world, me };
}

describe("Erobern über die Spielwelt", () => {
  it("Schleife aus dem Revier heraus und zurück erobert die Fläche", () => {
    const { world, me } = setup();
    const start = me.cells;
    runUntil(world, me, RIGHT, () => me.x > 18.5);
    runUntil(world, me, DOWN, () => me.y > 16.5);
    runUntil(world, me, LEFT, () => me.x < 10.5);
    runUntil(world, me, UP, () => me.trail.length === 0);
    expect(me.alive).toBe(true);
    expect(me.cells).toBeGreaterThan(start + 40);
    expect(world.owner[world.idx(15, 14)]).toBe(me.id);
    const ev = world.drainEvents().find(e => e.type === "capture");
    expect(ev).toBeTruthy();
  });

  it("die Linie ist auch bei schrägem Laufen dicht (über Kanten verbunden)", () => {
    const { world, me } = setup();
    run(world, me, 0.6, 1.5);
    const t = me.trail;
    expect(t.length).toBeGreaterThan(5);
    for (let k = 1; k < t.length; k++) {
      const ax = t[k - 1] % world.w, ay = Math.floor(t[k - 1] / world.w);
      const bx = t[k] % world.w, by = Math.floor(t[k] / world.w);
      expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBe(1);
    }
  });
});

describe("Linienberührung", () => {
  it("über die eigene Linie laufen beendet die Runde", () => {
    const { world, me } = setup();
    runUntil(world, me, RIGHT, () => me.x > 20.5);
    runUntil(world, me, DOWN, () => me.y > 14.5);
    runUntil(world, me, LEFT, () => me.x < 17.5);
    runUntil(world, me, UP, () => world.over, 5);
    expect(world.over).toBe(true);
    expect(world.overReason).toBe("self");
    expect(me.alive).toBe(false);
  });

  it("enges Wenden auf der Stelle zählt nicht als Selbstberührung", () => {
    const { world, me } = setup();
    runUntil(world, me, RIGHT, () => me.x > 20.5);
    run(world, me, LEFT, 0.25);
    expect(world.over).toBe(false);
  });

  it("ein Gegner läuft in meine Linie: ER ist matsch, ich bekomme den Bonus", () => {
    const { world, me } = setup();
    const bot = world.addPlayer({ name: "Bot", color: "#08f", x: 25.5, y: 30.5, angle: UP });
    runUntil(world, me, RIGHT, () => me.x > 25.5);
    me.targetAngle = DOWN; // ich laufe weiter, der Gegner kommt von unten in meine Linie
    bot.targetAngle = UP;
    for (let t = 0; t < 5 && bot.alive; t += DT) world.step(DT);
    expect(bot.alive).toBe(false);
    expect(me.alive).toBe(true);
    expect(world.over).toBe(false);
    expect(me.kills).toBe(1);
    expect(world.score(me)).toBeGreaterThanOrEqual(CONFIG.score.killBonus);
    expect(world.owner.includes(bot.id)).toBe(false);
    expect(world.trail.includes(bot.id)).toBe(false);
    const death = world.drainEvents().find(e => e.type === "death");
    expect(death).toMatchObject({ playerId: bot.id, killerId: me.id, cause: "crash" });
  });

  it("ich laufe in die Linie eines Gegners: ICH bin matsch, Runde vorbei", () => {
    const world = new World({ width: 40, height: 40, seed: 1, duration: 999 });
    const me = world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 10.5, y: 18.5, angle: RIGHT });
    const bot = world.addPlayer({ name: "Bot", color: "#08f", x: 20.5, y: 25.5, angle: UP });
    // Der Gegner zieht eine senkrechte Linie bei x=20 nach oben, ich laufe waagerecht bei y=18 hinein
    bot.targetAngle = UP;
    runUntil(world, me, RIGHT, () => world.over, 3);
    expect(world.over).toBe(true);
    expect(world.overReason).toBe("crash");
    expect(world.overKiller).toBe(bot.id);
    expect(bot.alive).toBe(true);
    expect(bot.kills).toBe(1);
  });

  it("ein rausgeworfener Gegner startet nach 3 Sekunden neu", () => {
    const { world, me } = setup();
    const bot = world.addPlayer({ name: "Bot", color: "#08f", x: 30.5, y: 30.5 });
    world.kill(bot, me, "crash");
    expect(bot.alive).toBe(false);
    run(world, me, RIGHT, CONFIG.bots.respawnSec - 0.2);
    expect(bot.alive).toBe(false);
    run(world, me, DOWN, 0.4);
    expect(bot.alive).toBe(true);
    expect(bot.cells).toBeGreaterThan(5);
  });
});

describe("Kartenrand", () => {
  it("an der Wand gleitet das Tier entlang, statt stehen zu bleiben", () => {
    const { world, me } = setup();
    runUntil(world, me, UP, () => me.y <= 0.51, 5);
    const x0 = me.x;
    me.targetAngle = UP + 0.3; // drückt schräg gegen die Wand
    for (let t = 0; t < 1; t += DT) world.step(DT);
    expect(me.y).toBeCloseTo(0.5, 5);
    expect(Math.abs(me.x - x0)).toBeGreaterThan(4);
    expect(me.alive).toBe(true);
  });

  it("die Runde endet nach Ablauf der Zeit", () => {
    const world = new World({ width: 40, height: 40, seed: 1, duration: 2 });
    const me = world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 20.5, y: 20.5 });
    run(world, me, RIGHT, 2.5);
    expect(world.over).toBe(true);
    expect(world.overReason).toBe("time");
  });
});
