import { soil } from "./terrain.js";
import { configureShelter, parts, wallAt, floorFor } from "./shelters.js";
import { height, random, soldierFloor, surface } from "./terrain.js";
// Detach the street plan from the battle seed so saves and the map always agree.
export function district(b) {
  const r = random(609);
  for (let i = -5; i < 5; i++)
    for (let j = -5; j < 5; j++) {
      const x = i * 46 + 23,
        z = j * 46 + 23 - 115;
      const plaza =
        (i === -1 && j === 0) ||
        (i === 1 && j === -2) ||
        (i === -3 && j === 2) ||
        (i === 3 && j === 1);
      if (plaza) {
        for (let side of [-1, 1]) {
          b.house(x + side * 8, z - 10, "barrier", 1, 68);
          b.house(x - side * 8, z + 11, "barrier", 1, 68);
        }
        b.house(x, z, "tower", 5, 210);
        continue;
      }
      const empty = Math.floor(r() * 4);
      for (let k = 0; k < 4; k++) {
        const xx = x + (k % 2 ? 9 : -9),
          zz = z + (k < 2 ? 9 : -9);
        if (k === empty || ((i + j) % 3 === 0 && k === 3 - empty)) {
          if (r() < 0.67) b.house(xx, zz, "barrier", 1, 70);
          continue;
        }
        const floors =
          i <= -3
            ? 1 + Math.floor(r() * 2)
            : 1 + Math.floor(r() * (j < 0 ? 6 : 4));
        b.house(xx, zz, "urban", floors, 90 + floors * 23);
      }
      if ((i * 3 + j) % 5 === 0) b.house(x, z, "wall", 1, 80);
    }
  // Several empty lots contain roofed passages with separated, destructible piers.
  for (const [i, j] of [
    [-1, 0],
    [1, -2],
    [-3, 2],
    [3, 1],
  ]) {
    const x = i * 46 + 23,
      z = j * 46 + 23 - 115;
    for (const sign of [-1, 1]) {
      for (const k of [-1, 1])
        b.house(x + sign * 12 + k * 2.95, z, "arcade", 1, 112);
    }
  }
  // Short roadblocks leave room on either side, with a gap down the boulevard.
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      if ((i + j) % 2 === 0)
        b.house(i * 46 + (j % 2 ? 3 : -3), j * 46 - 97, "barrier", 1, 75);
    }
}
export function footprint(h) {
  configureShelter(h);
  const [w, l, top] =
    h.kind === "arcade"
      ? [0.46, 4.75, 3.82]
      : h.kind === "barrier"
        ? [2.6, 0.55, 1.23]
        : h.kind === "wall"
          ? [9, 0.425, 2.3]
          : h.kind === "base"
            ? [10, 6.5, 5]
            : h.kind === "tower"
              ? [3.5, 3.5, 0]
              : [6.5, 5.5, 0];
  Object.assign(h, { w, l, top, base: height(h.x, h.z) });
}
export const roof = (h) =>
  (h.deck ?? h.base) + (h.top || 4 * (h.remaining ?? h.floors));
export function obstacle(b, x, z, pad = 0.34) {
  const near = b.blocks.get(Math.floor(x / 48) + 128 * Math.floor(z / 48));
  if (near)
    for (const h of near)
      if (
        h.hp > 0 &&
        h.kind !== "bridge" &&
        Math.abs(h.x - x) < h.w + pad &&
        Math.abs(h.z - z) < h.l + pad &&
        (h.deck == null || wallAt(h, x, z, pad))
      )
        return h;
}
// Slab test. Limit hits to the segment between muzzle and target.
export function box(a, d, m, x, y, z, w, l, top) {
  let lo = 0,
    hi = m;
  for (let k = 0; k < 3; k++) {
    const v = k === 0 ? d.x : k === 1 ? d.y : d.z;
    const q = k === 0 ? x - a.x : k === 1 ? y - a.y : z - a.z;
    const min = k === 0 ? q - w : k === 1 ? q : q - l,
      max = k === 0 ? q + w : k === 1 ? q + top : q + l;
    if (Math.abs(v) < 1e-7) {
      if (min > 0 || max < 0) return m;
      continue;
    }
    lo = Math.max(lo, (v > 0 ? min : max) / v);
    hi = Math.min(hi, (v > 0 ? max : min) / v);
    if (lo > hi) return m;
  }
  return lo;
}
export function screen(b, a, d, range) {
  let m = range,
    prev = NaN;
  for (let t = 0; t < m + 5; t += 5) {
    const x = a.x + d.x * t,
      z = a.z + d.z * t;
    const key = Math.floor(x / 48) + 128 * Math.floor(z / 48);
    if (key === prev) continue;
    prev = key;
    const near = b.blocks.get(key);
    if (near)
      for (const h of near) {
        if (h.hp <= 0 || h.kind === "bridge") continue;
        if (h.deck != null) {
          if (
            box(
              a,
              d,
              m,
              h.x,
              h.deck - 2.2,
              h.z,
              6.55,
              5.7,
              roof(h) - h.deck + 2.3,
            ) >= m
          )
            continue;
          parts(h, (x, y, z, w, t, l) => {
            m = box(a, d, m, x, y - t / 2, z, w / 2, l / 2, t);
          });
          continue;
        }
        if (h.kind === "arcade")
          m = box(a, d, m, h.x, h.base + 3.5, h.z, 3.05, 5, 0.35);
        m = box(a, d, m, h.x, h.base - 2, h.z, h.w, h.l, roof(h) - h.base + 2);
      }
  }
  for (let t = 0.6; t < m; t += 1.2)
    if (a.y + t * d.y < soil(b, a.x + t * d.x, a.z + t * d.z)) return t;
  return m;
}
export function sight(b, a, c) {
  const dx = c.x - a.x,
    dy = c.y - a.y,
    dz = c.z - a.z,
    m = Math.hypot(dx, dy, dz);
  if (m < 0.01) return true;
  const dir = { x: dx / m, y: dy / m, z: dz / m };
  if (screen(b, a, dir, m) < m) return false;
  if (b.player)
    for (const v of b.vehicles) {
      if (
        v.parked ||
        Math.hypot(v.x - a.x, v.z - a.z) < 2.6 ||
        Math.hypot(v.x - c.x, v.z - c.z) < 2.6
      )
        continue;
      if (Math.abs(v.x - a.x) > m + 5 || Math.abs(v.z - a.z) > m + 5) continue;
      if (
        box(a, dir, m, v.x, surface(b, v.x, v.z) + v.alt, v.z, 1.65, 2.4, 2.2) <
        m
      )
        return false;
    }
  return true;
}
export function ducking(b, u, i) {
  return (
    b.local?.get(i)?.duckUntil > b.time ||
    b.teams?.[Math.floor(i / 5)]?.duckUntil > b.time ||
    (u.contact > b.time && i % 3 !== 0 && u.cover > 0.15)
  );
}
export function trace(b, a, d, range = 320, ignore = -1) {
  let m = screen(b, a, d, range),
    hit = null,
    pt = {};
  for (const v of b.vehicles) {
    if (v.parked) continue;
    if (Math.abs(v.x - a.x) > m + 5 || Math.abs(v.z - a.z) > m + 5) continue;
    let t = box(
      a,
      d,
      m,
      v.x,
      surface(b, v.x, v.z) + v.alt,
      v.z,
      1.65,
      2.4,
      2.2,
    );
    if (t < m) {
      m = t;
      hit = { v };
    }
  }
  for (const u of b.units) {
    if (
      u.duty !== "field" ||
      !u.n ||
      Math.abs(u.x - a.x) > m + 195 ||
      Math.abs(u.z - a.z) > m + 195
    )
      continue;
    for (let i = u.i; i < u.i + 100; i++) {
      if (
        i === ignore ||
        b.riding?.[i] != null ||
        !b.hp[i] ||
        b.inCare[i] === 2
      )
        continue;
      b.position(u, i, pt);
      if (Math.abs((pt.x - a.x) * d.z - (pt.z - a.z) * d.x) > 0.42) continue;
      const y = b.local.has(i)
          ? floorFor(b, b.local.get(i), pt.x, pt.z)
          : soldierFloor(b, pt.x, pt.z),
        h = ducking(b, u, i) ? 1.19 : 1.52;
      const body = box(a, d, m, pt.x, y, pt.z, 0.255, 0.235, h);
      const arm = box(
        a,
        d,
        m,
        pt.x,
        y + h * 0.52,
        pt.z,
        0.385,
        0.245,
        h * 0.45,
      );
      const head = box(a, d, m, pt.x, y + h, pt.z, 0.155, 0.155, 0.32);
      if (Math.min(body, head, arm) < m) {
        m = Math.min(body, head, arm);
        hit = {
          u,
          i,
          zone:
            head < body && head < arm
              ? "head"
              : body >= range && arm < range
                ? "arm"
                : a.y + d.y * m < y + h * 0.46
                  ? "legs"
                  : "body",
        };
      }
    }
  }
  return { hit, distance: m };
}
