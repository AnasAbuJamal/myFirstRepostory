// Headless reproducible test for logistics, changes of priority and territorial control.
import { Battle, owner } from "../src/battle.js";
import { restore, serialize } from "../src/campaign.js";
import assert from "node:assert/strict";
const b = new Battle(50000, Number(process.argv[2]) || 77, 35);
b.endless = true;
let priority = b.mission,
  changes = 0,
  captures = 0,
  flips = 0;
const held = b.points.map(owner),
  previous = [...held];
const events = {};
for (let second = 1; second <= 2220; second++) {
  for (let j = 0; j < 20; j++) b.step(0.05);
  for (const e of b.events) events[e.type] = (events[e.type] || 0) + 1;
  b.events.length = 0;
  if (priority !== b.mission) {
    changes++;
    priority = b.mission;
  }
  for (const p of b.points) {
    const current = owner(p),
      i = p.id;
    if (current !== previous[i] && current !== -1) {
      captures++;
      if (held[i] !== -1 && held[i] !== current) flips++;
      held[i] = current;
    }
    previous[i] = current;
  }
  if (second % 600 === 0 || second === 2220)
    console.log(
      JSON.stringify({
        second,
        alive: b.alive,
        score: b.score,
        control: previous,
        arrivals: b.points.map((p) => p.arrivals),
        opposing: b.points.map((p) => p.opposing.arrivals),
        changes,
        captures,
        flips,
      }),
    );
}
assert.equal(b.win, null);
const copy = restore(serialize(b));
assert.deepEqual(copy.alive, b.alive);
assert.deepEqual(copy.score, b.score);
for (const s of [0, 1])
  assert.equal(
    b.alive[s],
    b.units.filter((u) => u.side === s).reduce((n, u) => n + u.n, 0),
  );
console.log({
  events,
  saveBytes: new TextEncoder().encode(serialize(b)).length,
});
