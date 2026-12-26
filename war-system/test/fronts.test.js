import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Battle } from "../src/battle.js";
import { pilot } from "../src/pilot.js";
import {
  xp,
  fieldOrder,
  rebuildGrid,
  closestUnit,
  commandTick,
  care,
  injure,
} from "../src/command.js";
import { serialize, restore, manage } from "../src/campaign.js";
import { applyWorld, worldState, settle } from "../src/world.js";
import { obstacle } from "../src/city.js";
function soldier(b) {
  const driver = pilot(b, new T.PerspectiveCamera(), new T.Scene(), () => {});
  driver.enter(b.points[2]);
  return driver;
}
test("five fronts have 25 distinct posts, 2,000 platoons and 10,000 real squads", () => {
  const b = new Battle();
  assert.equal(b.points.flatMap((p) => p.posts).length, 25);
  assert.equal(b.units.flatMap((u) => u.platoons).length, 2000);
  assert.equal(new Set(b.teams.map((q) => q.start)).size, 10000);
  const deployed = b.units.filter((u) => u.duty === "field");
  const xs = deployed.map((u) => u.x),
    zs = deployed.map((u) => u.z);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 9000);
  assert.ok(Math.max(...zs) - Math.min(...zs) > 3500);
  const counts = new Map();
  for (const u of deployed)
    for (let i = u.i; i < u.i + 100; i++) {
      const { x, z } = b.position(u, i, {}),
        k = Math.floor(x / 100) + 512 * Math.floor(z / 100);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
  assert.ok(counts.size > 1200 && Math.max(...counts.values()) < 50);
});
test("grid queries agree with a complete scan on both sides", () => {
  const b = new Battle();
  for (const u of b.units.filter((u, k) => k % 11 === 0)) {
    const d = (v) => Math.hypot(v.x - u.x, v.z - u.z);
    const brute = b.units
      .filter((v) => u.side !== v.side && v.duty === "field" && d(v) < 1100)
      .sort((a, c) => d(a) - d(c))[0];
    assert.equal(b.nearest(u, 1100), brute ?? null);
  }
});
test("successor replaces fallen leaders through the chain and isolation can cause surrender", () => {
  let b = new Battle(200),
    u = b.units[0],
    div = b.divisions[2],
    bn = div.battalions[0];
  for (const o of [u, div, bn, b.armies[0]]) {
    const i = o.leader;
    b.hurt(u, i, 110);
    assert.notEqual(o.leader, i);
    assert.ok(b.hp[o.leader]);
  }
  for (let i = 0; i < 77; i++) b.hurt(u, i, 100);
  u.morale = 2;
  u.contact = 9;
  commandTick(b, u);
  assert.equal(b.surrendered[0], 23);
  assert.equal(u.n, 0);
  assert.equal(b.alive[0], 0);
  assert.equal(b.recruit(2), 0);
});
test("a medic treats wounds, a critical patient travels to a hospital and survives a save", () => {
  const b = new Battle(5000);
  b.hurt(b.units[0], 6, 60);
  b.time = 9;
  care(b);
  assert.equal(b.hp[6], 87);
  b.hurt(b.units[0], 7, 85);
  care(b);
  const h = b.hospitals[4],
    v = b.vehicles[h.truck];
  assert.equal(h.waiting, 7);
  Object.assign(v, b.position(b.units[0], 7, {}));
  care(b);
  assert.equal(b.inCare[7], 2);
  const c = restore(serialize(b));
  Object.assign(c.vehicles[h.truck], { x: h.x + 14, z: h.z });
  care(c);
  assert.equal(c.hp[7], 100);
  assert.equal(c.inCare[7], 0);
  assert.equal(c.hospitals[4].treated, 1);
});
test("weapon inventories, inspection, exhaustion, prone, leaning, treatment and injuries", () => {
  let b = new Battle(5000),
    d = soldier(b),
    v = d.unit;
  function walk(keys = []) {
    b.time += 0.1;
    return d.move(0.1, new Set(keys), 0, 0);
  }
  d.act("i", 0);
  assert.ok(v.inspect > 0);
  d.act("2", 0);
  assert.equal(v.ammo, 12);
  assert.ok(!d.shoot());
  b.time = 1;
  walk();
  assert.ok(d.shoot());
  d.act("1", 0);
  assert.equal(v.ammo, 30);
  for (let i = 0; i < 100; i++) walk(["w", "shift"]);
  assert.ok(v.exhausted);
  d.act("z", 0);
  walk(["e"]);
  assert.ok(v.prone && v.eye < 0.95 && v.lean > 0);
  injure(b, 31);
  assert.ok(v.wound);
  d.act("x", 0);
  b.time += 3;
  walk();
  assert.equal(v.hp, 100);
  assert.equal(v.kits, 1);
  assert.equal(v.wound, null);
});
test("climbing clears a low roadblock and never crosses a solid building", () => {
  const b = new Battle(5000),
    d = soldier(b),
    v = d.unit;
  for (const h of [
    b.houses.find((h) => h.kind === "barrier" && h.x === -3),
    b.houses.find((h) => h.kind === "urban"),
  ]) {
    v.x = h.x;
    v.z = h.z + h.l + 1;
    d.act(" ", 0);
    if (h.kind === "urban") {
      assert.ok(!v.vault);
      continue;
    }
    assert.ok(v.vault);
    b.time += 1;
    d.move(0.1, new Set(), 0, 0);
    assert.ok(v.z < h.z && !obstacle(b, v.x, v.z));
  }
});
test("XP unlocks field commands and campaign settlement preserves ownership and losses", () => {
  const b = new Battle(5000);
  soldier(b);
  assert.equal(fieldOrder(b), false);
  xp(b, 1050);
  assert.equal(b.career.rank, 6);
  assert.ok(fieldOrder(b));
  assert.ok(
    b.units.filter((u) => !u.side && u.duty === "field").every((u) => u.call),
  );
  const house = b.houses.find((h) => h.kind === "urban");
  b.damageObject(house, 999);
  b.points[1].control = 1;
  b.damageObject(b.vehicles[0], 999);
  assert.throws(() => settle({}, worldState(b)));
  b.finish("Time elapsed", 0);
  const result = settle({}, worldState(b));
  assert.equal(result.cities["ashen-pass-1"].owner, "Vanguard");
  const next = new Battle(5000, 82);
  applyWorld(next, result.theatre);
  assert.equal(next.career.wins, 1);
  assert.ok(next.vehicles.some((v) => !v.hp));
  assert.equal(next.houses[b.houses.indexOf(house)].hp, 0);
  assert.equal(next.points[1].control, 1);
});
test("shock, temporary hearing loss, power outages and repairs affect the active sector", () => {
  const b = new Battle(5000),
    d = soldier(b);
  // Deployment now begins behind the line, outside the 155 m power district.
  // Move to the original test location so this blast exercises both effects.
  Object.assign(d.unit, { x: 1.2, z: b.points[2].z + 49 });
  b.time = 10;
  b.blast({ x: d.unit.x + 23, z: d.unit.z, r: 20, power: 180 });
  assert.ok(
    d.unit.deaf > b.time && d.unit.shock > 0 && b.points[2].power > b.time,
  );
  manage(b, b.points[2], "repair");
  assert.equal(b.points[2].power, 0);
});
test("a save and a new campaign seed preserve damage away from Ashen Pass", () => {
  const b = new Battle(5000, 4);
  b.damageObject(b.houses[1], 91);
  b.finish("Time elapsed", 1);
  const next = new Battle(5000, 12);
  applyWorld(next, worldState(b));
  assert.equal(next.houses[1].hp, b.houses[1].hp);
  assert.equal(next.career.wars, 1);
});
