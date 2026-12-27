import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import { serialize, restore, manage } from "../src/campaign.js";
import { supplyTick, dispatch, replenish, link } from "../src/logistics.js";
import { note, operations } from "../src/operations.js";
import { acousticPath, footsteps } from "../src/acoustics.js";
import * as T from "three";
test("no scripted opening salvos or aircraft when the two armies are out of contact", () => {
  const b = new Battle(5000);
  assert.equal(b.planes.length + b.shells.length, 0);
  for (const u of b.units) {
    u.x += u.side ? 60000 : -60000;
    u.z += 50000;
  }
  b.vehicles = b.vehicles.filter((v) => v.kind === "ambulance");
  for (let i = 0; i < 500; i++) b.step(0.2);
  assert.equal(b.planes.length + b.shells.length, 0);
  assert.equal(
    b.events.filter((e) => ["shot", "burst", "blast"].includes(e.type)).length,
    0,
  );
  assert.equal(b.dispatch[1].armor, 18);
});
test("sightings remember a location and age out, then disappear even after save", () => {
  let b = new Battle(5000),
    enemy = b.units.at(-1);
  note(b, 0, enemy);
  const x = enemy.x;
  enemy.x += 20000;
  b = restore(serialize(b));
  const id = "u" + enemy.i;
  assert.equal(b.intel[0][id].x, x);
  b.time = 37;
  operations(b);
  assert.equal(b.intel[0][id], undefined);
});
test("empty depots stop both factions, isolated formations cannot refill remotely", () => {
  const b = new Battle(5000);
  for (const side of [0, 1]) {
    const u = b.units.find((u) => u.side === side),
      p = b.points[u.sector],
      pool = side ? p.opposing : p;
    u.ammo = 5;
    pool.ammo = 0;
    replenish(b, u, true);
    assert.equal(u.ammo, 5);
    pool.ammo = 60;
    replenish(b, u, false);
    assert.ok(u.ammo > 5 && pool.ammo < 60);
    u.x += 20000;
    u.ammo = 0;
    replenish(b, u, false);
    assert.equal(u.ammo, 0);
  }
});
test("intercepted shipment gives no supplies and a cut route only reopens after repair", () => {
  const b = new Battle(5000),
    p = b.points[0];
  p.ammo = 30;
  assert.ok(dispatch(b, p, 0));
  const truck = b.vehicles[p.transport];
  b.damageObject(truck, 250);
  supplyTick(b);
  assert.equal(p.arrivals, 0);
  assert.equal(p.transport, -1);
  assert.ok(p.ammo <= 30);
  for (const h of b.houses) if (h.kind === "bridge") b.damageObject(h, h.hp);
  b.time = 130;
  assert.equal(link(b, p, 0), "Bridge cut");
  assert.ok(!dispatch(b, p, 0));
  manage(b, p, "repair");
  assert.ok(dispatch(b, p, 0));
  const copy = restore(serialize(b));
  assert.equal(copy.vehicles[copy.points[0].transport].kind, "truck");
});
test("fire support requires actual available ammunition and cannot create phantom guns", () => {
  const b = new Battle(5000);
  const guns = b.vehicles.filter((v) => !v.side && v.kind === "gun");
  for (const v of guns) v.ammo = 0;
  const stock = b.stock;
  assert.ok(!b.command(0, 55, 3));
  assert.equal(b.stock, stock);
  guns[0].ammo = 8;
  assert.ok(b.command(0, 55, 3));
  assert.equal(guns[0].ammo, 0);
  assert.equal(b.shells.length, 8);
});
test("a company from another division contests the local sector instead of its home", () => {
  const b = new Battle(5000);
  const p = b.points[1];
  const u = b.units[0];
  u.x = p.x;
  u.z = p.z;
  for (const other of b.units) if (other !== u) other.n = 0;
  for (const v of b.vehicles) if (v.kind !== "ambulance") v.hp = 0;
  b.step(1);
  assert.ok(p.pressure[0] > 0);
  assert.equal(b.points[2].pressure[0], 0);
});
test("a forward post needs presence, time and supply to earn points, and can be lost", () => {
  const b = new Battle(5000),
    u = b.units[0];
  b.march(2, 0, 1500, -7800);
  const f = b.forward[2];
  assert.ok(f);
  function run(n) {
    for (let i = 0; i < n; i++) {
      b.time++;
      b.tick += 4;
      operations(b);
    }
  }
  run(10);
  assert.equal(f.progress, 0);
  u.x = f.x;
  u.z = f.z;
  run(110);
  assert.ok(f.secured);
  assert.equal(b.score[0], 0);
  b.caches.push({ side: 0, x: f.x, z: f.z, expires: 200, ammo: 95, fuel: 40 });
  run(10);
  assert.equal(b.score[0], 2);
  const enemy = b.units.at(-1);
  enemy.x = f.x;
  enemy.z = f.z;
  run(5);
  assert.equal(b.score[0], 2);
  u.z += 600;
  run(22);
  assert.equal(f.secured, false);
});
test("no automatic air mission over friendlies, truce or without fresh reports", () => {
  const b = new Battle(5000),
    p = b.points[2],
    u = b.units[0];
  b.tick = 16;
  b.time = 4;
  p.activity = 92;
  const e = b.units.at(-1);
  note(b, 0, e, u);
  operations(b);
  assert.ok(!b.planes.some((o) => !o.side));
  note(b, 0, e, { x: p.x, z: -2650 });
  b.truce = 9;
  operations(b);
  assert.ok(!b.planes.some((o) => !o.side));
  b.time = 10;
  note(b, 0, e, { x: p.x, z: -2650 });
  operations(b);
  assert.ok(b.planes.some((o) => !o.side));
});
test("a single source changes stereo side with camera yaw and grows quieter with distance", () => {
  const cam = new T.PerspectiveCamera();
  cam.position.set(0, 40, 0);
  cam.updateMatrixWorld();
  const e = { x: 343, z: 0, y: 40, type: "blast" },
    right = acousticPath(e, cam);
  assert.equal(right.delay, 1);
  assert.equal(right.pan, 1);
  cam.rotation.y = Math.PI;
  cam.updateMatrixWorld();
  assert.equal(acousticPath(e, cam).pan, -1);
  const near = acousticPath({ ...e, x: 7 }, cam);
  assert.ok(near.gain > right.gain && near.hz > right.hz);
  assert.equal(acousticPath({ ...e, x: 2800 }, cam), null);
  assert.ok(
    footsteps({ sprinting: true }).volume > footsteps({ crouch: true }).volume,
  );
});
test("a truck crosses the western bridge in both directions and returns to HQ", () => {
  const b = new Battle(5000);
  b.truce = 1000;
  const p = b.points[0];
  p.ammo = 15;
  assert.ok(dispatch(b, p, 0));
  const v = b.vehicles[p.transport];
  let crossing = false;
  for (let i = 0; i < 700 * 20 && !v.parked; i++) {
    b.step(0.05);
    if (v.bridge) crossing = true;
  }
  assert.ok(crossing);
  assert.equal(p.arrivals, 1);
  assert.ok(v.parked);
});
test("a sector needs at least three held posts to change hands", () => {
  const b = new Battle(5000),
    p = b.points[2];
  for (const u of b.units) u.n = 0;
  p.control = 0;
  p.posts.forEach((q, i) => (q.control = i < 2 ? 1 : 0));
  for (let i = 0; i < 40; i++) b.step(1);
  assert.ok(p.control < 0.58);
  p.posts[2].control = 1;
  for (let i = 0; i < 40; i++) b.step(1);
  assert.ok(p.control > 0.58);
});
test("barrage launches in sequence, survives save, and loses unfired rounds if the gun is lost", () => {
  let b = new Battle(5000);
  const gun = b.vehicles.find((v) => v.kind === "gun" && !v.side);
  assert.ok(b.command(0, gun.x, gun.z + 6));
  const launches = () => b.events.filter((e) => e.type === "shot").length;
  assert.equal(launches(), 1);
  b.step(0.24);
  assert.equal(launches(), 1);
  b = restore(serialize(b));
  b.step(0.15);
  assert.equal(launches(), 1);
  const remaining = b.shells.filter((s) => s.launcher !== undefined);
  assert.equal(remaining.length, 6);
  b.damageObject(b.vehicles[remaining[0].launcher], 999);
  b.step(0.05);
  assert.equal(b.shells.length, 2);
  assert.equal(launches(), 1);
});
test("solid cover reduces loudness and high frequencies until destroyed", () => {
  const b = new Battle(5000),
    h = b.houses.find((h) => h.kind === "urban");
  const cam = new T.PerspectiveCamera();
  cam.position.set(h.x - h.w - 2, h.base + 1.7, h.z + 4);
  cam.updateMatrixWorld();
  const event = {
    type: "burst",
    x: h.x + h.w + 2,
    y: h.base + 1.7,
    z: h.z + 4,
  };
  const muffled = acousticPath(event, cam, b);
  assert.ok(muffled.blocked);
  b.damageObject(h, h.max);
  const open = acousticPath(event, cam, b);
  assert.ok(!open.blocked && muffled.gain < open.gain && muffled.hz < open.hz);
});
import { phase } from "../src/operations.js";
test("the selected sector and command clock use the same thresholds for activity and truce", () => {
  const b = new Battle(5000);
  const p = b.points[3];
  p.activity = 80;
  assert.equal(phase(b, p), "Heavy contact");
  assert.equal(b.phase, "Regrouping");
  b.mission = 3;
  assert.equal(b.phase, "Heavy contact");
  b.truce = 20;
  assert.equal(phase(b, p), "Ceasefire");
  assert.equal(b.phase, "Ceasefire");
});
test("both armies deliver to all five depots and return around buildings in the absence of combat", () => {
  const b = new Battle(5000);
  b.truce = 850;
  for (const p of b.points)
    for (const side of [0, 1]) assert.ok(dispatch(b, p, side));
  const trucks = b.vehicles.filter((v) => v.kind === "truck");
  assert.equal(trucks.length, 10);
  for (let i = 0; i < 800 * 20 && trucks.some((v) => !v.parked); i++)
    b.step(0.05);
  for (const p of b.points)
    for (const q of [p, p.opposing]) {
      assert.equal(q.arrivals, 1, p.name + " delivery");
      assert.equal(q.transport, -1, p.name + " return");
    }
  assert.ok(trucks.every((v) => v.parked));
});
