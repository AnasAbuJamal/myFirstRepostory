import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Battle } from "../src/battle.js";
import { pilot } from "../src/pilot.js";
import { serialize, restore } from "../src/campaign.js";
import { tilesAt, frontier } from "../src/frontier.js";
import { height, river, surface } from "../src/terrain.js";

function player(b) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  scene.add(camera);
  const driver = pilot(b, camera, scene, () => {});
  driver.enter(b.points[2]);
  return driver;
}
test("normal infantry can walk out through all four former boundaries and swim across the eastern channel", () => {
  const b = new Battle(5000),
    driver = player(b),
    v = driver.unit;
  for (const [x, z, k] of [
    [5999, 750, "d"],
    [-5999, 750, "a"],
    [750, -5999, "w"],
    [750, 5999, "s"],
  ]) {
    Object.assign(v, { x, z });
    for (let i = 0; i < 60; i++) driver.move(0.05, new Set([k]), 0, 0);
    assert.ok(Math.max(Math.abs(v.x), Math.abs(v.z)) > 6008);
  }
  Object.assign(v, { x: 4900, z: 810 });
  let water = false;
  const east = new Set(["d"]);
  for (let i = 0; i < 13500; i++) {
    const pose = driver.move(0.05, east, 0, 0);
    assert.ok(pose.y > -1);
    if (v.swimming) water = true;
  }
  assert.ok(water && v.x > 7300 && !v.swimming);
  assert.ok(height(v.x, v.z) > 0);
});
test("a destroyed bridge exposes a traversable water surface", () => {
  const b = new Battle(5000);
  const h = b.houses.find((h) => h.kind === "bridge");
  const x = river(h.z);
  assert.equal(surface(b, x, h.z), 5);
  b.damageObject(h, 999);
  assert.equal(surface(b, x, h.z), -1);
});
test("travel clears barriers, preserves the combat inventory, and restores after switching to the map", () => {
  const b = new Battle(5000),
    d = player(b),
    v = d.unit;
  const h = b.houses.find((h) => h.kind === "urban");
  Object.assign(v, { ammo: 7, hp: 71, x: h.x, z: h.z + 1 });
  d.act("u", 0);
  assert.equal(b.player, null);
  assert.ok(d.move(0.05, new Set(), 0, 0).y > h.base + 3);
  d.act("u", 0);
  assert.equal(v.travel, true);
  d.act("g", 0);
  const boost = new Set(["shift"]);
  for (let i = 0; i < 6000; i++) d.move(0.05, boost, 0, 0);
  assert.ok(v.z < -13000);
  assert.equal(d.shoot(), false);
  assert.equal(v.stamina, 100);
  b.lastFoot = { unit: v, yaw: 0, pitch: 0 };
  d.leave();
  const data = restore(serialize(b)),
    resumed = player(data);
  resumed.enter(data.lastFoot.unit, data.lastFoot.unit, true);
  assert.equal(resumed.unit.z, v.z);
  assert.equal(data.player, null);
  resumed.act("u", 0);
  assert.equal(data.player, resumed.unit);
  assert.equal(resumed.unit.ammo, 7);
  assert.equal(resumed.unit.hp, 71);
  assert.equal(resumed.unit.cruise, false);
});
test("a remote order holds through AI rotations and save/load, then stops and releases", () => {
  const b = new Battle(),
    div = b.divisions[2],
    u = b.units.find((v) => v.division === 2 && v.bn === 2);
  assert.equal(b.march(2, 2, Infinity, 0), false);
  assert.equal(b.march(2, -2, 10100, 0), false);
  assert.ok(b.march(2, 2, 15000, -8500));
  assert.equal(div.battalions.filter((c) => c.destination).length, 1);
  assert.deepEqual(u.goal, { x: 15000, z: -8500 });
  u.x = 5999;
  u.z = -7000;
  for (let i = 0; i < 250; i++) b.step(0.05);
  assert.ok(u.x > 6000 && u.z < -7000);
  const c = restore(serialize(b)),
    q = c.units[u.i / 100];
  c.time += 110;
  c.route(q);
  assert.deepEqual(q.goal, { x: 15000, z: -8500 });
  c.order(2, "Advance", 2);
  assert.ok(
    Math.abs(Math.hypot(q.goal.x - 15000, q.goal.z + 8500) - 500) < 0.001,
  );
  c.order(2, "Hold", 2);
  assert.deepEqual(q.goal, { x: q.x, z: q.z });
  c.order(2, "Auto", 2);
  assert.ok(Math.abs(q.goal.x) < 4900);
  assert.ok(!c.divisions[2].battalions[2].destination);
});
test("repeated advance moves the division beyond six kilometres with separated goals and distant support", () => {
  const b = new Battle();
  for (let i = 0; i < 17; i++) b.order(2, "Advance");
  const troops = b.units.filter((u) => u.division === 2);
  assert.ok(troops[0].goal.z < -8100);
  const field = troops.filter((u) => u.duty === "field");
  assert.equal(field.length, 15);
  assert.equal(
    new Set(field.map((u) => JSON.stringify(u.goal))).size,
    field.length,
  );
  assert.ok(
    troops.filter((u) => u.duty !== "field").every((u) => u.goal.z > -8000),
  );
  assert.ok(b.command(2, 0, -6100));
  assert.ok(b.command(1, 37000, -50300));
  assert.equal(b.planes.at(-1).x, 37000);
});
test("open-ended battles keep running beyond their phase clock until explicitly resolved", () => {
  const b = new Battle(5000);
  b.endless = true;
  b.time = b.limit - 0.05;
  b.tick = 4 * b.limit - 1;
  b.step(0.1);
  assert.equal(b.win, null);
  assert.equal(
    b.phase,
    b.points[b.mission].contacts ? "Tracking" : "Regrouping",
  );
  const c = restore(serialize(b));
  assert.ok(c.endless);
  c.finish("Peace agreement", 2);
  assert.equal(c.win, 2);
});
test("travelling releases old geometry, keeps a bounded tile set, and restores distant craters", () => {
  const scene = new T.Scene(),
    b = { scars: [] },
    mat = new T.MeshLambertMaterial(),
    stream = frontier(scene, mat, b);
  const x = 512 * 230,
    z = -512 * 210;
  const read = () => {
    const center = stream.terrain.children.find(
      (m) => m.position.x === x && m.position.z === z,
    );
    const pos = center.geometry.attributes.position;
    return pos.getY((pos.count - 1) / 2);
  };
  stream.update(x, z, 3);
  assert.equal(stream.terrain.children.length, 81);
  const initial = read();
  const crater = { x, z, r: 22, cut: true };
  b.scars.push(crater);
  stream.crater(crater);
  assert.ok(read() < initial - 1);
  let disposed = 0;
  for (const t of stream.terrain.children)
    t.geometry.addEventListener("dispose", () => disposed++);
  stream.update(-x, -z, 4200);
  assert.equal(disposed, 81);
  assert.equal(stream.terrain.children.length, 81);
  stream.update(x, z, 3);
  assert.equal(stream.terrain.children.length, 81);
  assert.ok(read() < initial - 1);
  assert.ok(
    tilesAt(1000000, -1000000, 2).every((t) =>
      Number.isFinite(height(t.x, t.z)),
    ),
  );
});
