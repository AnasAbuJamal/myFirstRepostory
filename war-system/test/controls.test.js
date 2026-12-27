import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { binding, Movement } from "../src/controls.js";
import { Battle } from "../src/battle.js";
import { pilot } from "../src/pilot.js";
import { steer, manualFlight, moveDrone, taskDrone } from "../src/recon.js";

test("physical keys work on Arabic layouts and arrows share the movement controls", () => {
  for (const [code, key, arrow, expected] of [
    ["KeyW", "ص", "ArrowUp", "w"],
    ["KeyA", "ش", "ArrowLeft", "a"],
    ["KeyS", "س", "ArrowDown", "s"],
    ["KeyD", "ي", "ArrowRight", "d"],
  ]) {
    assert.equal(binding({ key, code }), expected);
    assert.equal(binding({ key: arrow, code: arrow }), expected);
  }
  assert.equal(binding({ key: "W" }), "w");
});
test("a quick press lasts one update and independent sources release cleanly", () => {
  const input = new Movement();
  input.press("KeyW", "w");
  input.release("KeyW");
  assert(input.sample().has("w"));
  assert(!input.sample().has("w"));
  input.press("ArrowUp", "w");
  input.press("padw", "w");
  input.sample();
  input.release("padw");
  assert(input.sample().has("w"));
  input.press("KeyD", "d");
  input.clear();
  assert.equal(input.sample().size, 0);
});
test("soldier walks through the default deployment lane with normal or Arabic keyboard input", () => {
  const b = new Battle(50000, 77);
  const driver = pilot(b, new T.PerspectiveCamera(), new T.Scene(), () => {});
  driver.enter(b.points[2].posts[0]);
  const input = new Movement(),
    v = driver.unit;
  const before = v.z;
  input.press("KeyW", binding({ code: "KeyW", key: "ص" }));
  for (let i = 0; i < 20; i++) driver.move(0.05, input.sample(), 0, 0);
  assert.ok(v.z < before - 3.6);
  input.release("KeyW");
  const after = v.z;
  driver.move(0.05, input.sample(), 0, 0);
  assert.equal(v.z, after);
});
test("a vehicle crossing the player does not trap them and a clear vehicle still blocks entry", () => {
  const b = new Battle(5000);
  const driver = pilot(b, new T.PerspectiveCamera(), new T.Scene(), () => {});
  driver.enter({ x: 0, z: 0 }, null, true);
  const v = driver.unit;
  b.vehicles = [{ x: v.x, z: v.z, alt: 0 }];
  for (let i = 0; i < 20; i++) driver.move(0.05, new Set(["w"]), 0, 0);
  assert.ok(v.z < -3.5);
  for (let i = 0; i < 20; i++) driver.move(0.05, new Set(["s"]), 0, 0);
  assert.ok(v.stoppedByCover && v.z <= -2.6);
});
test("drone looks and climbs without drifting, cancels tracking, and stops when released", () => {
  const b = new Battle(5000),
    d = b.drone;
  taskDrone(b, 1200, -300, 10);
  const { x, z, alt } = d;
  steer(d, Math.PI / 2, 0.6);
  manualFlight(d, new Set(["e"]), 0.1);
  moveDrone(b, 0.05);
  assert.equal(d.follow, -1);
  assert.ok(d.alt > alt && Math.hypot(d.x - x, d.z - z) < 0.00001);
  manualFlight(d, new Set(["w"]), 0.1);
  assert.ok(d.x < x - 4 && Math.abs(d.z - z) < 0.0001);
  const stop = d.x;
  for (let i = 0; i < 20; i++) moveDrone(b, 0.05);
  assert.ok(Math.abs(d.x - stop) < 0.00001);
});
