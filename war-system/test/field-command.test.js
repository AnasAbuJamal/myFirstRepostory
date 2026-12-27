import { test } from "node:test";
import assert from "node:assert/strict";
import { Battle } from "../src/battle.js";
import { Room, grade } from "../src/rooms.js";
import {
  convoy,
  dig,
  work,
  fieldTick,
  launchRound,
  flyRounds,
} from "../src/field.js";
import { care } from "../src/command.js";
import { climb, advanceClimb, floorFor, seekRoom } from "../src/shelters.js";
import { height, surface } from "../src/terrain.js";
import { restore, serialize } from "../src/campaign.js";
import { sight } from "../src/city.js";
test("room setup uses separate scores and blank scores preserve manual sizes", () => {
  assert.equal(grade("", 25000), 25000);
  assert.throws(() => grade("101", 2500));
  const r = new Room({ plan: { blueSize: grade(95), redSize: grade(83) } });
  assert.deepEqual(r.b.sizes, [25000, 10000]);
  r.join("A", "a");
  r.step(0.25);
  assert.equal(r.b.time, 0);
});
test("only the host starts the clock, a vote transfers command, and an order is restricted to a division", () => {
  const r = new Room({});
  r.join("A", "a");
  let { me } = r.join("B", "b");
  let a = { type: "order", order: "Hold", front: 2, bn: 0 };
  assert.throws(() => r.act("b", a), /division/);
  assert.throws(() => r.act("b", { type: "toggle" }));
  r.act("a", { type: "toggle" });
  r.step(0.2);
  assert.ok(r.b.time > 0);
  assert.equal(r.act("b", { type: "vote", id: me }).leader, me);
  assert.equal(r.act("b", a).rows[2].teams[0].order, "Hold");
  assert.throws(() => r.act("a", { ...a, front: 4 }));
  assert.throws(() => r.act("unregistered", a));
});
test("XP assignment moves command without changing force levels", () => {
  let r = new Room({ rule: "xp" });
  r.join("A", "a");
  let s = r.join("B", "b");
  let a = { type: "assign", id: s.me, xp: 104, front: 1 };
  assert.throws(() => r.act("b", a));
  assert.equal(r.act("a", a).leader, s.me);
  assert.deepEqual(r.b.sizes, s.sizes);
});
test("sniper can traverse a multi-storey shelter, fire through a door, and return", () => {
  const b = new Battle(5000),
    h = b.houses.find((h) => h.deck != null && h.floors === 3);
  const a = { x: h.x + 4, z: h.z };
  for (let i = 1; i <= 3; i++) {
    assert.ok(climb(b, a));
    b.time += 2;
    advanceClimb(b, a);
    assert.equal(floorFor(b, a), h.deck + 4 * i);
  }
  assert.ok(climb(b, a, true));
  b.time += 2;
  advanceClimb(b, a);
  assert.equal(a.rise, 2);
  let p = { x: h.x, y: h.deck + 1.5, z: h.z };
  assert.ok(sight(b, p, { ...p, z: h.z + 7 }));
  assert.ok(!sight(b, { ...p, x: h.x + 4 }, { ...p, x: h.x + 4, z: h.z + 7 }));
  let s = { i: 7, x: h.x, z: h.z + 8, u: { role: "sniper" } };
  b.local.set(7, s);
  let reached = false;
  for (let i = 0; i < 275; i++) {
    b.time += 0.25;
    seekRoom(b, s);
    reached ||= s.rise === 3;
  }
  assert.ok(reached);
  assert.equal(s.rise, 0);
});
test("staged floor loss and trenches persist across campaign save", () => {
  let b = new Battle(5000),
    h = b.houses.find((h) => h.deck != null && h.floors === 4);
  b.damageObject(h, h.max * 0.8);
  b.time = 2;
  fieldTick(b, 0.05);
  assert.equal(h.remaining, 3);
  b.time = 4;
  fieldTick(b, 0.05);
  assert.equal(h.remaining, 2);
  let p = { x: 700, z: 100, hurt: -1 };
  dig(b, p);
  assert.ok(p.dig);
  work(b, p, true);
  assert.ok(!p.dig);
  dig(b, p);
  b.time += 5;
  work(b, p, false);
  assert.equal(b.trenches.length, 1);
  let c = restore(serialize(b));
  assert.equal(c.houses[b.houses.indexOf(h)].remaining, 2);
  assert.equal(surface(c, 700, 100), height(700, 100) - 1.03);
});
test("a round travels over time and a friendly soldier can intercept it", () => {
  const b = new Battle(200);
  b.vehicles = [];
  b.hp.fill(0);
  b.hp[100] = 100;
  for (const u of b.units) {
    u.x = 0;
    u.z = -115;
  }
  b.position = (u, i, p) => Object.assign(p, { x: 0, z: u.side ? -118 : -115 });
  const a = { x: 0, y: height(0, -115) + 1.25, z: -110 },
    d = { x: 0, y: 0, z: -1 };
  launchRound(b, a, d, 0);
  flyRounds(b, 0.005);
  assert.equal(b.hp[100], 100);
  flyRounds(b, 0.01);
  assert.ok(b.hp[100] < 100);
  assert.equal(b.wounds[100].zone, "body");
  let hp = b.hp[100];
  b.hp[0] = 100;
  launchRound(b, a, d, 0);
  flyRounds(b, 0.05);
  assert.equal(b.hp[100], hp);
  assert.equal(b.hp[0], 100);
});
test("medical care stops blood loss, otherwise critical blood loss is fatal", () => {
  let b = new Battle(5000),
    u = b.units[0];
  b.hurt(u, 0, 31, "arm");
  b.time = 10;
  care(b);
  assert.equal(b.wounds[0], undefined);
  b.hurt(u, 1, 40, "legs");
  b.wounds[1].blood = 0.1;
  fieldTick(b, 0.05);
  assert.equal(b.hp[1], 0);
  b.player = { hp: 100, bleed: 2, blood: 0.09 };
  fieldTick(b, 0.05);
  assert.equal(b.player.hp, 0);
});
test("an armored carrier loads soldiers, moves their positions and releases them under fire", () => {
  let r = new Room({ plan: { blueSize: 25000, redSize: 10000 } }),
    b = r.b;
  convoy(b);
  let v = b.vehicles.find((v) => v.liftJob?.group.length);
  assert.ok(v);
  let j = v.liftJob,
    u = b.units[j.unit / 100],
    i = j.group[0];
  assert.ok(j.group.length <= 10);
  v.x += 22;
  assert.equal(b.position(u, i, {}).x, v.x);
  u.contact = b.time + 10;
  convoy(b);
  assert.equal(b.riding[i], undefined);
  assert.ok(b.dismount[i]);
});
