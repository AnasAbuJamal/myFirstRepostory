import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import { serialize, restore } from "../src/campaign.js";
import { sight, trace, obstacle } from "../src/city.js";
import { height } from "../src/terrain.js";
import { pilot } from "../src/pilot.js";
import * as T from "three";
test("orders go down the chain, overrides stay with one battalion", () => {
  const b = new Battle();
  assert.equal(b.divisions.length, 10);
  b.order(2, "Hold");
  const sector = b.units.filter((u) => u.division === 2);
  assert.equal(sector.length, 50);
  const old = sector.map((u) => u.goal.z);
  b.order(2, "Withdraw", 2);
  sector.forEach((u, i) =>
    assert.equal(u.goal.z > old[i], u.bn === 2 && u.duty === "field"),
  );
  assert.equal(
    restore(serialize(b)).divisions[2].battalions[2].order,
    "Withdraw",
  );
  b.order(2, "Advance");
  assert.ok(sector.every((u) => u.state !== "Withdraw"));
  assert.ok(new Set(sector.map((u) => Math.floor(u.goal.z / 150))).size >= 10);
  assert.ok(!b.order(2, "Hold", 7));
});
test("city blocks sight in both directions, destruction opens passage and cover protects a crouched player", () => {
  const b = new Battle(5000);
  const urban = b.houses.filter((h) => h.kind === "urban");
  assert.ok(urban.length >= 240);
  let h = urban.find((h) => h.x === 14);
  let a = { x: h.x + 3, z: h.z - 6, y: h.base + 1.6 },
    c = { ...a, z: h.z + 6 };
  assert.ok(!sight(b, a, c) && !sight(b, c, a));
  assert.ok(obstacle(b, h.x + 3, h.z + 5.33));
  b.damageObject(h, 999);
  assert.ok(sight(b, a, c) && sight(b, c, a));
  assert.ok(!obstacle(b, h.x + 3, h.z + 5.33));
  h = b.houses.find((h) => h.kind === "barrier" && Math.abs(h.x) === 3);
  a = { x: h.x, z: h.z - 1, y: h.base + 1.6 };
  c = { ...a, z: h.z + 1 };
  assert.ok(sight(b, a, c));
  a.y = c.y = h.base + 1;
  assert.ok(!sight(b, a, c));
});
test("nearest soldier stops a shot, head and torso differ, solid cover clips the ray", () => {
  let b = new Battle(200);
  b.vehicles = [];
  const [ally, enemy] = b.units;
  for (const u of b.units) {
    u.x = 0;
    u.z = -115;
  }
  b.hp.fill(0);
  b.hp[0] = 100;
  b.hp[100] = 100;
  b.position = (u, i, p) => Object.assign(p, { x: 0, z: -115 - u.side * 3 });
  const d = { x: 0, y: 0, z: -1 },
    a = { x: 0, y: height(0, -115) + 1.25, z: -110 };
  assert.equal(trace(b, a, d).hit.u, ally);
  b.hp[0] = 0;
  assert.equal(trace(b, a, d).hit.zone, "body");
  a.y = height(0, -118) + 1.65;
  assert.equal(trace(b, a, d).hit.zone, "head");
  const h = b.houses.find((h) => h.kind === "urban");
  a.x = h.x + 3;
  a.z = h.z + 7;
  a.y = h.base + 1;
  assert.ok(trace(b, a, d).distance < 2);
});
test("deploy is infantry only, stable camera, timed reload, recoil recovery, sprint and crouch", () => {
  const b = new Battle(5000),
    cam = new T.PerspectiveCamera(),
    driver = pilot(b, cam, new T.Scene(), () => {});
  driver.enter(b.points[2]);
  const v = driver.unit;
  assert.equal(v.kind, "foot");
  assert.ok(!b.vehicles.some((o) => o.player));
  function move(...keys) {
    const pose = driver.move(0.1, new Set(keys), 0, 0);
    cam.position.set(pose.x, pose.y, pose.z);
    cam.updateMatrixWorld();
    assert.ok(
      Object.values(pose).every(Number.isFinite) && Number.isFinite(cam.fov),
    );
  }
  move();
  v.aim = true;
  move();
  assert.ok(cam.fov < 50);
  v.aim = false;
  assert.ok(driver.shoot());
  assert.ok(!driver.shoot());
  let k = v.kick;
  b.time += 0.2;
  move("w", "shift");
  assert.ok(!driver.shoot());
  assert.ok(v.kick < k);
  move("c");
  assert.ok(v.eye < 1.3);
  driver.reload();
  b.time++;
  move();
  assert.equal(v.ammo, 29);
  assert.ok(!driver.shoot());
  b.time += 1.2;
  move();
  assert.equal(v.ammo, 30);
  assert.equal(v.reserve, 119);
  assert.deepEqual(
    b.events.filter((e) => e.type === "reload").map((e) => e.stage),
    ["release", "seat"],
  );
  v.ammo = 0;
  v.reserve = 4;
  driver.reload();
  b.time += 2.2;
  move();
  assert.equal(v.ammo, 4);
  assert.equal(v.reserve, 0);
  for (let i = 0; i < 10; i++) b.step(0.05);
  assert.ok(b.local.size > 0);
  driver.leave();
  assert.equal(b.local.size, 0);
  assert.equal(b.player, null);
});
import { operations } from "../src/operations.js";
test("relief responds to company condition while keeping one company per line", () => {
  const b = new Battle();
  const rows = b.units.filter((u) => u.division === 2 && u.bn === 0);
  b.time = 104;
  b.tick = 416;
  operations(b);
  assert.equal(rows[0].line, 0);
  rows[0].fatigue = 85;
  operations(b);
  assert.notEqual(rows[0].line, 0);
  assert.equal(rows[1].line, 0);
  assert.equal(new Set(rows.map((u) => u.line)).size, 10);
});
test("a sheltered player draws no enemy fire until the wall comes down", () => {
  const b = new Battle(200);
  b.vehicles = [];
  b.planes = [];
  b.shells = [];
  const h = b.houses.find((h) => h.kind === "urban" && h.x === 14);
  const u = b.units[1];
  u.x = h.x;
  u.z = h.z - 6.4;
  u.ready = 999;
  b.hp.fill(0);
  b.hp[100] = 100;
  b.nominal = (u, i, out) => Object.assign(out, { x: h.x, z: h.z - 6.4 });
  b.player = { x: h.x, z: h.z + 6.4, hp: 100, eye: 1.65, safe: 0, incoming: 0 };
  for (let k = 0; k < 20; k++) b.step(0.05);
  assert.ok(!b.events.some((e) => e.type === "rifle"));
  b.damageObject(h, 999);
  for (let k = 0; k < 10; k++) b.step(0.05);
  assert.ok(b.events.some((e) => e.type === "rifle"));
});
