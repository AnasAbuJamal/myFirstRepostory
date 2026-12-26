import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import { serialize, restore } from "../src/campaign.js";
import { lineUp } from "../src/staging.js";
import { deploymentPoint, planFronts } from "../src/front.js";
import { obstacle } from "../src/city.js";
const run = (b, n) => {
  for (let j = 0; j < n * 20; j++) b.step(0.05);
};
test("staging moves only the chosen battalion and cannot place it across the line", () => {
  const b = new Battle(),
    lead = b.units[0],
    enemy = b.units[250],
    before = b.units.map((u) => [u.x, u.z]);
  for (const u of [lead, enemy]) {
    assert.ok(lineUp(b, u, 5000, u.side ? 700 : -700));
    assert.equal((u.z + 115) * (u.side ? -1 : 1), 184);
    assert.equal(u.x, 68);
    assert.equal(b.units[u.i / 100 + 25].z, u.z + (u.side ? -535 : 535));
  }
  for (let i = 0; i < b.units.length; i++) {
    const u = b.units[i];
    if (u.bn !== 0 || u.sector !== 2 || u.duty !== "field")
      assert.deepEqual([u.x, u.z], before[i]);
  }
  run(b, 1);
  assert.equal(lineUp(b, lead, 0, 600), false);
});
test("opposed city columns stop before entering one another and resume after the road opens", () => {
  const b = new Battle(200);
  const [ally, foe] = b.units;
  b.march(2, 0, 0, -207);
  run(b, 65);
  assert.ok(ally.engaged && foe.engaged);
  assert.ok(ally.z - foe.z >= 165);
  const pos = ally.z;
  for (let i = 0; i < 100; i++) {
    const p = b.position(ally, i, {});
    for (let j = 100; j < 200; j++) {
      const q = b.position(foe, j, {});
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 45);
    }
  }
  foe.z = -2500;
  run(b, 25);
  assert.ok(ally.z < pos - 12);
});
test("a street advance pauses at successive junctions and retains the route through save", () => {
  let b = new Battle(200);
  b.units[1].z = -3000;
  b.march(2, 0, 0, -207);
  let paused = false;
  for (let i = 0; i < 35; i++) {
    run(b, 1);
    if (b.units[0].checking) {
      const q = b.units[0].z;
      b = restore(serialize(b));
      run(b, 1);
      assert.equal(b.units[0].z, q);
      paused = true;
      break;
    }
  }
  assert.ok(paused);
  run(b, 72);
  const path = Object.values(b.crossings).filter((q) => !q.side);
  assert.ok(path.length >= 3);
  assert.deepEqual(
    path.slice(0, 3).map((q) => q.z),
    [23, -23, -69],
  );
  assert.equal(b.divisions[2].battalions[0].destination.z, -207);
});
test("a new deployment searches behind the formation and checks actual enemy soldiers", () => {
  const b = new Battle(50000),
    p = b.points[2];
  const enemy = b.units[250];
  enemy.z = 100;
  const pos = deploymentPoint(b, p);
  assert.ok(!obstacle(b, pos.x, pos.z));
  assert.ok(pos.z >= b.units[0].z);
  for (const u of b.units.filter((u) => u.side && u.duty === "field"))
    for (let i = u.i; i < u.i + 100; i++) {
      const q = b.position(u, i, {});
      assert.ok(Math.hypot(pos.x - q.x, pos.z - q.z) >= 100);
    }
});
test("hold stops movement and a lateral order is possible during contact", () => {
  const b = new Battle(200);
  const [a, v] = b.units;
  b.order(2, "Hold", 0);
  const start = { x: a.x, z: a.z };
  run(b, 5);
  assert.equal(a.z, start.z);
  assert.equal(a.x, start.x);
  a.x = v.x = 0;
  a.z = -23;
  v.z = -200;
  b.march(2, 0, 138, -23);
  planFronts(b);
  assert.ok(a.engaged);
  assert.equal(a.steer.x, 46);
});
