// Run with node test/density.mjs. Accept a second source tree for cross-version comparisons.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { Battle } from "../src/battle.js";
function sample(b) {
  const counts = new Map(),
    pt = {};
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (const u of b.units)
    for (let i = u.i; i < u.i + 100; i++)
      if ((!u.duty || u.duty === "field") && b.hp[i] && b.inCare?.[i] !== 2) {
        const { x, z } = b.position(u, i, pt);
        const key = Math.floor(x / 100) + Math.floor(z / 100) * 512;
        counts.set(key, (counts.get(key) || 0) + 1);
        x0 = Math.min(x, x0);
        x1 = Math.max(x, x1);
        z0 = Math.min(z, z0);
        z1 = Math.max(z, z1);
      }
  return {
    minute: Math.round(b.time / 60),
    occupied: counts.size,
    peak: Math.max(...counts.values()),
    widthMetres: Math.round(x1 - x0),
    depthMetres: Math.round(z1 - z0),
  };
}
function measure(Model) {
  let b = new Model(50000, 77, 35),
    rows = [sample(b)];
  for (let i = 1; i <= 2100; i++) {
    for (let j = 0; j < 20; j++) b.step(0.05);
    b.events.length = 0;
    if ([300, 1200, 2100].includes(i)) rows.push(sample(b));
  }
  console.table(rows);
}
if (process.argv[2])
  measure((await import(pathToFileURL(resolve(process.argv[2])))).Battle);
measure(Battle);
