// Compare actual living infantry positions using a 25 m spatial hash.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { Battle } = await import(
  pathToFileURL(resolve(process.argv[2] || "src/battle.js"))
);
const b = new Battle(50000, 77, 35);
function sample() {
  const grid = new Map(),
    key = (x, z) => Math.floor(x / 25) + Math.floor(z / 25) * 100000;
  let close = 0,
    min = Infinity,
    city = 0,
    count = 0;
  for (const u of b.units) {
    if (!u.n || u.duty !== "field") continue;
    for (let i = u.i; i < u.i + 100; i++) {
      if (!b.hp[i] || b.inCare[i] === 2) continue;
      const p = b.position(u, i, {}),
        k = key(p.x, p.z);
      count++;
      if (!u.side) {
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(p);
        continue;
      }
      for (let j = -1; j <= 1; j++)
        for (let l = -1; l <= 1; l++) {
          const group = grid.get(k + j + l * 100000);
          if (!group) continue;
          for (const q of group) {
            const d = Math.hypot(p.x - q.x, p.z - q.z);
            min = Math.min(min, d);
            if (d < 25) {
              close++;
              if (Math.abs(p.x) < 230 && Math.abs(p.z + 115) < 230) city++;
            }
          }
        }
    }
  }
  console.log({ seconds: Math.round(b.time), count, close, city });
}
sample();
for (let i = 1; i <= 2100; i++) {
  for (let j = 0; j < 20; j++) b.step(0.05);
  b.events.length = 0;
  if ([30, 60, 120, 300, 600, 1200, 2100].includes(i)) sample();
}
