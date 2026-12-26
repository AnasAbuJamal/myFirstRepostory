import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import {
  roster,
  assignEscorts,
  mobilize,
  staffTick,
  groups,
  groupMarch,
  keyOf,
} from "../src/forces.js";
import {
  project,
  taskDrone,
  scanDrone,
  moveDrone,
  droneGoal,
} from "../src/recon.js";
import { serialize, restore } from "../src/campaign.js";
import { rebuildGrid } from "../src/command.js";
import { dispatch } from "../src/logistics.js";
function tick(b, t) {
  for (let i = 0; i < t * 20; i++) b.step(0.05);
}
test("three sizes account for the whole roster and support never enters the grid", () => {
  for (const n of [5000, 20000, 50000]) {
    const b = new Battle(n);
    for (const side of [0, 1]) {
      const s = roster(b, side);
      assert.equal(s.field + s.support + s.reserve, n / 2);
      assert.ok(s.support > 0 && s.reserve > 0);
      if (n === 50000)
        assert.deepEqual(s, {
          field: 7500,
          support: 7500,
          reserve: 10000,
          mobilizing: 0,
        });
    }
    const hidden = b.units.find((u) => u.duty === "support");
    hidden.x = 0;
    hidden.z = -115;
    const before = hidden.n;
    b.blast({ x: 0, z: -115, r: 270, power: 999 });
    assert.equal(hidden.n, before);
    rebuildGrid(b);
    assert.ok([...b.grid.values()].flat().every((u) => u.duty === "field"));
  }
});
test("group march separates each battalion, preserves unrelated commands and stops on hold", () => {
  const b = new Battle();
  assert.ok(groupMarch(b, [10, 11, 13, 22], 8450, 8100));
  const g = groups(b),
    q = [10, 11, 13, 22].map((i) => g[i].command.destination);
  assert.ok(q.every(Boolean));
  assert.equal(g[12].command.destination, undefined);
  for (let i = 0; i < q.length; i++)
    for (const t of q.slice(i + 1))
      assert.ok(Math.hypot(t.x - q[i].x, t.z - q[i].z) > 380);
  b.order(2, "Hold", 1);
  assert.ok(!g[11].command.destination && g[10].command.destination);
  assert.ok(!groupMarch(b, [56], 1, 2));
  assert.ok(!groupMarch(b, [11], NaN, 15));
});
test("specialists come from finite reserves at the rear and retain the route across save", () => {
  let b = new Battle();
  b.truce = 90;
  assert.ok(mobilize(b, 2, 0, "sniper"));
  assert.ok(!mobilize(b, 2, 0, "special"));
  groupMarch(b, [10], 12000, -11000);
  tick(b, 4);
  b = restore(serialize(b));
  const u = b.units.find((u) => u.duty === "mobilizing");
  assert.equal(u.role, "sniper");
  assert.equal(roster(b).reserve, 9900);
  tick(b, 21);
  assert.equal(roster(b).field, 7600);
  assert.equal(u.duty, "field");
  assert.ok(u.z > 1800 && u.goal.x > 11000);
  assert.ok(!mobilize(b, 2, 0, "sniper"));
  assert.ok(mobilize(b, 2, 0, "scout"));
});
test("escorts follow the existing lead company and can be released", () => {
  const b = new Battle(),
    n = b.vehicles.length;
  assert.equal(assignEscorts(b, [10, 11]), 2);
  assert.equal(n, b.vehicles.length);
  const v = b.vehicles.find((v) => v.escort === 10),
    start = v.goal.x;
  groups(b)[10].lead.x += 400;
  staffTick(b);
  assert.equal(v.goal.x, start + 400);
  assert.equal(assignEscorts(b, [10, 11]), -2);
  assert.ok(!b.vehicles.some((v) => v.escort !== undefined));
});
test("changing rear duties trades faster transport for timed repairs", () => {
  const b = new Battle();
  const p = b.points[2];
  assert.ok(dispatch(b, p, 0));
  assert.equal(b.vehicles[p.transport].speed, 26);
  b.services[2].focus = "Engineers";
  p.power = 200;
  for (let t = 0; t < 59; t++) staffTick(b);
  assert.equal(p.power, 200);
  staffTick(b);
  assert.equal(p.power, 0);
  assert.equal(b.services[2].repaired, 1);
  assert.ok(mobilize(b, 2, 0));
  assert.equal(b.units.find((u) => u.duty === "mobilizing").arrive, 40);
});
test("drone travel takes time, zoom narrows the camera and tracking follows live units", () => {
  const b = new Battle();
  const d = b.drone;
  d.pitch = Math.PI / 2;
  d.x = d.z = 0;
  d.aspect = 1.5;
  assert.ok(project(d, { x: 90, z: 0, y: 0 }));
  d.zoom = 4;
  assert.equal(project(d, { x: 90, z: 0, y: 0 }), null);
  taskDrone(b, 3000, 0);
  moveDrone(b, 1);
  assert.equal(d.x, 145);
  taskDrone(b, 0, 0, 10);
  moveDrone(b, 1);
  assert.equal(d.tx, groups(b)[10].lead.x);
  assert.equal(restore(serialize(b)).drone.follow, 10);
});
test("drone observations are limited to its footprint and expire after losing sight", () => {
  const b = new Battle(),
    d = b.drone;
  d.pitch = Math.PI / 2;
  d.x = 1450;
  d.z = -1550;
  d.tx = d.x;
  d.tz = d.z;
  d.zoom = 1;
  const u = b.units.find((u) => u.side && u.duty === "field");
  u.x = d.x;
  u.z = d.z;
  const id = "u" + u.i;
  scanDrone(b);
  assert.ok(b.intel[0][id]);
  const seen = b.intel[0][id].x;
  u.x = 5000;
  scanDrone(b);
  assert.equal(b.intel[0][id].x, seen);
  const off = b.units.find((u) => u.side && u.duty === "reserve");
  off.x = d.x;
  off.z = d.z;
  scanDrone(b);
  assert.equal(b.intel[0]["u" + off.i], undefined);
  b.time = 37;
  b.tick = 147;
  b.step(0.01);
  assert.equal(b.intel[0][id], undefined);
});
