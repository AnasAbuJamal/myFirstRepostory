import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle, supports } from "../src/battle.js";
function tick(b, seconds) {
  for (let i = 0; i < seconds * 20; i++) b.step(0.05);
}
test("50,000 roster follows 500 companies with unique local positions", () => {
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
  u.x = -5350;
  u.z = 5200;
  const a = b.alive[0],
    before = u.n;
  assert.ok(before > 0);
  // The wider company now straddles a ridge. Test the actual casualty count.
  b.blast({ ...u, r: 180, power: 500 });
  const survivors = b.hp.slice(u.i, u.i + 100).filter((v) => v > 0).length;
  assert.ok(survivors > 0 && survivors < before);
  assert.equal(u.n, survivors);
  assert.equal(b.alive[0], a - (before - survivors));
  // Put survivors at the point of impact to verify a second hit and no double counting.
  for (let i = u.i; i < u.i + 100; i++)
    if (b.hp[i])
      b.local.set(i, { px: u.x, pz: u.z, x: u.x, z: u.z, time: b.time });
  b.blast({ ...u, r: 180, power: 500 });
  assert.equal(u.n, 0);
  assert.equal(b.alive[0], a - before);
  let n = b.alive[0];
  b.blast({ ...u, r: 180, power: 500 });
  assert.equal(b.alive[0], n);
});
test("armor travels to its rally point and invalid orders consume no charges", () => {
  let b = new Battle(),
    n = b.vehicles.length;
  assert.ok(!b.command(2, Infinity, 1));
  assert.ok(!b.command(2, 0, NaN));
  assert.ok(b.command(2, 730, 0));
  assert.equal(b.vehicles.length, n + 3);
  const lead = b.vehicles[n];
  assert.ok(Math.abs(lead.z - b.bases[0].z) < 50);
  tick(b, 15);
  assert.ok(lead.z > 3000);
  tick(b, 325);
  assert.ok(Math.abs(lead.z) < 3);
});
test("full battle reaches a locked outcome with consistent casualty totals", () => {
  let b = new Battle();
  for (let i = 0; i < b.limit + 1 && b.win === null; i++) {
    tick(b, 1);
    b.events.length = 0;
    if (i + 1 < b.limit) assert.equal(b.win, null);
    if (i === 1799) assert.ok(b.alive.every((n) => n > 1000));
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
import { manage, serialize, restore } from "../src/campaign.js";
test("formation uses independent irregular teams and disperses across all sectors", () => {
  let b = new Battle();
  assert.equal(b.teams.length, 10000);
  assert.equal(new Set(b.units.map((u) => u.sector)).size, 5);
  assert.ok(Math.max(...b.dx) - Math.min(...b.dx) > 115);
  let x = b.dx[0] - b.dx[45];
  tick(b, 4);
  assert.ok(Math.abs(x - b.dx[0] + b.dx[45]) > 0.01);
  assert.ok(
    b.units.some((u) => u.role === "sniper") &&
      b.units.some((u) => u.role === "special"),
  );
  const u = b.units[0];
  b.order(2, "Withdraw");
  let z = u.goal.z;
  b.order(2, "Advance");
  assert.ok(u.goal.z < z);
});
test("match settings enforce thirty minutes minimum with no early score cutoff", () => {
  let b = new Battle(5000, 77, 1);
  assert.equal(b.limit, 1800);
  b.score[1] = 10000;
  tick(b, 3);
  assert.equal(b.win, null);
});
test("campaign repairs, diplomacy and supply consequences survive a local save", () => {
  let b = new Battle(5000);
  for (let h of b.houses) if (h.kind === "bridge") b.damageObject(h, h.hp);
  assert.ok(!b.bridgeUp);
  tick(b, 5);
  assert.ok(b.points[0].ammo < b.points[1].ammo);
  manage(b, b.points[1], "pact");
  b.order(1, "Advance");
  let c = restore(serialize(b));
  assert.ok(c.pact);
  assert.equal(c.points[1].order, "Advance");
  assert.ok(!c.bridgeUp);
  assert.equal(c.time, b.time);
  manage(c, c.points[0], "repair");
  assert.ok(c.bridgeUp);
  manage(c, c.points[0], "cease");
  assert.ok(!c.command(1, 120, 30));
  manage(c, c.points[0], "peace");
  assert.equal(c.win, 2);
});
test("airlift and resupply restore the selected formation", () => {
  let b = new Battle(5000),
    u = b.units[0],
    p = b.points[2];
  for (let i = 0; i < 50; i++) b.hurt(u, i, 144);
  assert.ok(b.command(3, p.x, p.z));
  tick(b, 10);
  assert.equal(b.recruited, 0);
  tick(b, 70);
  assert.ok(b.recruited >= 50);
  p.power = 0;
  p.fuel = 1;
  assert.ok(b.command(5, p.x, p.z));
  assert.equal(p.fuel, 1);
  const carrier = b.vehicles[p.transport];
  assert.ok(carrier.hp > 0 && !carrier.returning);
  tick(b, 205);
  assert.equal(p.arrivals, 1);
  assert.ok(p.fuel > 40 && carrier.returning);
});
test("aircraft crashes reach the ground and naval support requires a live ship", () => {
  let b = new Battle(5000),
    heli = b.vehicles.find((v) => v.kind === "heli");
  b.damageObject(heli, 200);
  assert.ok(heli.crashing);
  tick(b, 2);
  assert.equal(heli.alt, 0);
  assert.ok(!heli.crashing);
  const ship = b.vehicles.find((v) => v.kind === "ship" && !v.side);
  b.damageObject(ship, 999);
  assert.ok(!b.command(4, 0, 0));
});
test("controlled damage persists and restores the combat random sequence", () => {
  let b = new Battle(5000),
    h = b.houses[20];
  b.damageObject(h, 50);
  assert.ok(h.hp > 0 && h.hp < h.max * 0.68);
  assert.ok(b.events.some((e) => e.type === "glass"));
  tick(b, 3);
  let c = restore(serialize(b));
  assert.equal(c.houses[20].hp, h.hp);
  assert.equal(b.rng(), c.rng());
});
