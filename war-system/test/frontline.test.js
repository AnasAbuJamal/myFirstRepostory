import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import { restore, serialize } from "../src/campaign.js";
import { worldState } from "../src/world.js";
import {
  createPlan,
  summary,
  resizeRoster,
  launch,
  openingWave,
} from "../src/scenario.js";
import {
  manualFlight,
  droneGoal,
  orbit,
  taskDrone,
  hover,
  moveDrone,
} from "../src/recon.js";
import {
  roomAt,
  advanceClimb,
  roofEdge,
  floorFor,
  climb,
  seekRoom,
} from "../src/shelters.js";
import { obstacle, sight, ducking } from "../src/city.js";
function ready() {
  const b = new Battle(5000);
  b.planning = true;
  return [b, createPlan(b)];
}
test("all nine splits account for field, reserve and support. Swapping armies of the same total rebuilds leaders", () => {
  const [b, p] = ready();
  for (const a of [2500, 10000, 25000])
    for (const c of [2500, 10000, 25000]) {
      p.blueSize = a;
      p.redSize = c;
      assert.ok(resizeRoster(b, p));
      assert.deepEqual(b.alive, [a, c]);
      assert.equal(b.hp.length, a + c);
      assert.deepEqual(
        summary(b, p).map((s) => s.field + s.reserve + s.support),
        [a, c],
      );
      assert.equal(b.units[a / 100].side, 1);
    }
  p.redSize = 2500;
  p.blueSize = 10000;
  resizeRoster(b, p);
  p.blueSize = 2500;
  p.redSize = 10000;
  launch(b, p);
  b.step(0.05);
  const c = restore(serialize(b));
  assert.deepEqual(c.sizes, [2500, 10000]);
  assert.deepEqual(worldState(c).losses, [0, 0]);
  assert.equal(c.units[25].side, 1);
});
test("setup blocks time and support, launch requires a valid roster and executes only once", () => {
  const [b, p] = ready();
  b.step(1);
  assert.equal(b.time, 0);
  assert.ok(!b.available(0));
  p.blueSize = 999;
  assert.ok(!launch(b, p));
  p.blueSize = 2500;
  assert.ok(launch(b, p));
  assert.ok(!launch(b, p));
  for (let i = 0; i < 79; i++) b.step(0.05);
  assert.equal(b.opened, false);
  b.step(0.05);
  assert.equal(b.opened, true);
  const c = restore(serialize(b)),
    n = c.planes.length;
  openingWave(c);
  assert.equal(c.planes.length, n);
});
test("removing assets blocks support and protects ambulance references", () => {
  const [b, p] = ready();
  for (const a of p.armies)
    Object.assign(a, {
      air: false,
      helicopter: false,
      navy: false,
      guns: "none",
      armor: "none",
    });
  launch(b, p);
  b.time = 6;
  openingWave(b);
  assert.equal(b.shells.length + b.planes.length, 0);
  for (let i = 0; i < 5; i++) assert.ok(!b.available(i));
  for (const h of b.hospitals)
    assert.equal(b.vehicles[h.truck].kind, "ambulance");
});
test("manual input stops a long drone journey, tracks ground center during orbit and hovers without drift", () => {
  const [b] = ready(),
    d = b.drone;
  taskDrone(b, 2000, 1500, 10);
  manualFlight(d, new Set(["w"]), 0.1);
  assert.equal(d.follow, -1);
  const z = d.z;
  moveDrone(b, 0.5);
  assert.ok(Math.abs(d.z - z) < 1e-6);
  const center = [d.tx, d.tz];
  orbit(d, 1.8, 1.4, 800);
  assert.deepEqual([d.tx, d.tz], center);
  assert.equal(d.alt, 620);
  const goal = droneGoal(d);
  assert.ok(Math.hypot(goal.x - d.x, goal.z - d.z) < 0.001);
  manualFlight(d, new Set(["q"]), 10);
  assert.equal(d.alt, 65);
  hover(d);
  moveDrone(b, 0.2);
  assert.ok(Number.isFinite(d.x + d.z));
});
test("door, window, wall and roof use shared collision geometry", () => {
  const [b] = ready(),
    h = roomAt(b, -14, 83);
  assert.ok(h);
  const point = (x, z, y = 1.65) => ({ x: h.x + x, z: h.z + z, y: h.deck + y });
  assert.ok(!obstacle(b, h.x, h.z + 5.4));
  assert.ok(obstacle(b, h.x + 3, h.z + 5.4));
  assert.ok(sight(b, point(0, 0), point(0, 7)));
  assert.ok(sight(b, point(0, 0), point(7, 0)));
  assert.ok(!sight(b, point(0, 0), point(6, 7)));
  assert.ok(!sight(b, point(0, 0), point(0, 0, 6)));
  const a = point(4, 0);
  assert.ok(climb(b, a));
  b.time = 2;
  advanceClimb(b, a);
  assert.equal(floorFor(b, a), h.deck + 4);
  assert.ok(roofEdge(a, h, h.x + 7, h.z));
  assert.ok(climb(b, a));
  b.time = 4;
  advanceClimb(b, a);
  assert.equal(a.rise, 0);
  climb(b, a);
  b.time = 6;
  advanceClimb(b, a);
  b.damageObject(h, 1000);
  advanceClimb(b, a);
  assert.equal(a.rise, 0);
  assert.ok(!roomAt(b, h.x, h.z));
});
test("a nearby sniper can enter, climb, descend and leave", () => {
  const [b] = ready(),
    s = { i: 7, x: -14, z: 91, u: { role: "sniper" } };
  b.local.set(s.i, s);
  let reached = false;
  for (let j = 0; j < 140; j++) {
    b.time += 0.25;
    seekRoom(b, s);
    reached ||= s.rise === 1;
  }
  assert.ok(reached);
  assert.equal(s.rise, 0);
  assert.ok(!s.room);
});
test("near misses briefly interrupt local movement and lower the hitbox, then recover", () => {
  const [b] = ready(),
    u = b.units[0],
    s = { i: 0, x: 500, z: 500, px: 500, pz: 500, time: 0 };
  u.x = 500;
  u.z = 500;
  b.local.set(0, s);
  b.blast({ x: 515, z: 500, r: 10, power: 80 });
  assert.equal(b.hp[0], 100);
  assert.ok(s.stunned > 0);
  assert.ok(ducking(b, u, 0));
  assert.ok(u.fear > 0);
  b.time = 5;
  assert.ok(!ducking(b, u, 0));
});
