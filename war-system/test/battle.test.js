import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle, supports } from "../src/battle.js";
function tick(b, seconds) {
  for (let i = 0; i < seconds * 20; i++) b.step(0.05);
}
test("50,000 roster follows 500 squad leaders with unique local positions", () => {
  let b = new Battle();
  assert.deepEqual(b.alive, [25000, 25000]);
  assert.equal(b.units.length, 500);
  assert.equal(b.hp.length, 50000);
  assert.equal(new Set(b.dx.map((x) => x)).size > 49500, true);
  let x = b.units[0].x;
  tick(b, 1);
  assert.notEqual(b.units[0].x, x);
});
test("barrage hits a house after flight, cooldown prevents duplicate orders", () => {
  let b = new Battle(5000),
    h = b.houses[34];
  assert.ok(b.command(0, h.x, h.z));
  assert.ok(!b.command(0, h.x, h.z));
  assert.equal(h.hp, 130);
  tick(b, 1.5);
  assert.ok(h.hp <= 0);
  assert.equal(
    b.events.filter((e) => e.type === "collapse" && e.x === h.x).length,
    1,
  );
  tick(b, supports[0].delay);
  assert.ok(b.command(0, h.x, h.z));
});
test("jets release six bombs, direct blast wrecks armor and kills exposed troops once", () => {
  let b = new Battle(),
    v = b.vehicles[0],
    u = b.units[0];
  b.planes = [];
  b.command(1, 20, 0);
  tick(b, 2.45);
  assert.equal(b.shells.filter((s) => s.kind === "bomb").length, 6);
  b.blast({ ...v, r: 15, power: 250 });
  assert.ok(v.hp <= 0);
  u.x = 2100;
  u.z = 2100;
  const a = b.alive[0],
    before = u.n;
  assert.ok(before > 0);
  b.blast({ ...u, r: 50, power: 500 });
  assert.equal(u.n, 0);
  assert.equal(b.alive[0], a - before);
  let n = b.alive[0];
  b.blast({ ...u, r: 50, power: 500 });
  assert.equal(b.alive[0], n);
});
test("armor travels to its rally point and invalid orders consume no charges", () => {
  let b = new Battle(),
    n = b.vehicles.length;
  assert.ok(!b.command(2, Infinity, 1));
  assert.ok(!b.command(2, 0, -3100));
  assert.ok(b.command(2, 730, 0));
  assert.equal(b.vehicles.length, n + 3);
  tick(b, 15);
  assert.ok(b.vehicles[n].z < 3);
});
test("full battle reaches a locked outcome with consistent casualty totals", () => {
  let b = new Battle();
  for (let i = 0; i < 421 && b.win === null; i++) {
    tick(b, 1);
    b.events.length = 0;
  }
  assert.notEqual(b.win, null);
  for (let team of [0, 1]) {
    assert.equal(
      b.alive[team],
      b.units.filter((u) => u.side === team).reduce((s, u) => s + u.n, 0),
    );
    assert.equal(
      b.alive[team],
      b.hp.slice(team * 25000, (team + 1) * 25000).filter((n) => n > 0).length,
    );
  }
  let t = b.time;
  tick(b, 1);
  assert.equal(b.time, t);
  assert.equal(b.command(2, 50, 90), false);
});
