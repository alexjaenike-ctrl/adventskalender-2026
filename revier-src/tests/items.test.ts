import { describe, expect, it } from "vitest";
import { World, type Player } from "../src/world";
import { CONFIG } from "../src/config";

const DT = 1 / 60;
const RIGHT = 0, DOWN = Math.PI / 2, LEFT = Math.PI, UP = -Math.PI / 2;
function runUntil(world: World, p: Player, angle: number, done: () => boolean, max = 10) {
  p.targetAngle = angle;
  for (let t = 0; t < max && !done() && !world.over; t += DT) world.step(DT);
}
function setup() {
  const world = new World({ width: 40, height: 40, seed: 3, duration: 999 });
  const me = world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 10.5, y: 10.5, angle: RIGHT });
  return { world, me };
}
/** Läuft ein Rechteck rechts → runter → links → zurück ins Revier. */
function loop(world: World, me: Player) {
  runUntil(world, me, RIGHT, () => me.x > 18.5);
  runUntil(world, me, DOWN, () => me.y > 16.5);
  runUntil(world, me, LEFT, () => me.x < 10.5);
  runUntil(world, me, UP, () => me.trail.length === 0);
}

describe("Extras einkreisen", () => {
  it("ein eingekreister Schatz bringt Punkte", () => {
    const { world, me } = setup();
    const item = world.spawnItem("schatz", { x: 15, y: 14 })!;
    const before = world.score(me);
    loop(world, me);
    expect(world.items.includes(item)).toBe(false);
    expect(me.treasures).toBe(1);
    expect(world.score(me) - before).toBeGreaterThanOrEqual(item.value);
  });

  it("ein Extra außerhalb der Schleife bleibt liegen", () => {
    const { world, me } = setup();
    const item = world.spawnItem("schatz", { x: 30, y: 30 })!;
    loop(world, me);
    expect(world.items.includes(item)).toBe(true);
    expect(me.treasures).toBe(0);
  });

  it("Blitz macht schneller, Eis macht die anderen langsamer", () => {
    const { world, me } = setup();
    const bot = world.addPlayer({ name: "Bot", color: "#08f", x: 32.5, y: 32.5 });
    world.spawnItem("blitz", { x: 14, y: 14 });
    world.spawnItem("eis", { x: 16, y: 14 });
    loop(world, me);
    expect(world.speedOf(me)).toBeCloseTo(me.speed * CONFIG.items.boostFactor);
    expect(world.speedOf(bot)).toBeCloseTo(bot.speed * CONFIG.items.iceFactor);
  });

  it("Schild rettet einmal beim Reinlaufen in eine fremde Linie und zerschneidet sie", () => {
    const world = new World({ width: 40, height: 40, seed: 1, duration: 999 });
    const me = world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 10.5, y: 18.5, angle: RIGHT });
    const bot = world.addPlayer({ name: "Bot", color: "#08f", x: 20.5, y: 25.5, angle: UP });
    me.shield = 1;
    bot.targetAngle = UP;
    runUntil(world, me, RIGHT, () => me.x > 22, 3);
    expect(world.over).toBe(false);
    expect(me.alive).toBe(true);
    expect(me.shield).toBe(0);
    expect(bot.alive).toBe(true);
    expect(world.drainEvents().some(e => e.type === "shield")).toBe(true);
  });

  it("Schild rettet einmal beim Lauf über die eigene Linie", () => {
    const { world, me } = setup();
    me.shield = 1;
    runUntil(world, me, RIGHT, () => me.x > 20.5);
    runUntil(world, me, DOWN, () => me.y > 14.5);
    runUntil(world, me, LEFT, () => me.x < 17.5);
    runUntil(world, me, UP, () => me.y < 9.5, 3);
    expect(world.over).toBe(false);
    expect(me.shield).toBe(0);
  });

  it("Extras erscheinen von selbst, wertvolle Schätze weiter weg", () => {
    const world = new World({ width: 80, height: 80, seed: 9, duration: 60, items: true });
    world.addPlayer({ name: "Ich", color: "#f80", isHuman: true, x: 40.5, y: 40.5 });
    world.step(DT);
    expect(world.items.length).toBe(CONFIG.items.startCount);
    for (let k = 0; k < 40; k++) world.spawnItem("schatz");
    const near = world.items.filter(i => i.type === "schatz" && Math.hypot(i.x - 40, i.y - 40) < 15);
    const far = world.items.filter(i => i.type === "schatz" && Math.hypot(i.x - 40, i.y - 40) > 40);
    expect(near.every(i => i.value <= 200)).toBe(true);
    expect(far.every(i => i.value === 1000)).toBe(true);
  });
});
