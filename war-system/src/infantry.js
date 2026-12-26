import { obstacle, sight, ducking } from "./city.js";
import { height, clamp } from "./terrain.js";

// Switch to individual steering in the playable neighborhood. Keep this cache
// transient. Campaign saves happen outside Deploy at the strategic scale.
export function localAI(b) {
  const p = b.player,
    t = b.time;
  if (!p) return;
  const crowd = b.local,
    grid = new Map(),
    raw = {},
    candidates = [];
  const cell = (x, z) => Math.floor(x / 3) + 4096 * Math.floor(z / 3);
  function add(s) {
    let k = cell(s.x, s.z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(s);
  }
  add(p);
  for (const u of b.units) {
    if (!u.n || Math.abs(u.x - p.x) > 255 || Math.abs(u.z - p.z) > 255)
      continue;
    for (let i = u.i; i < u.i + 100; i++) {
      if (!b.hp[i]) continue;
      b.nominal(u, i, raw);
      if ((raw.x - p.x) ** 2 + (raw.z - p.z) ** 2 > 151 ** 2) continue;
      let s = crowd.get(i);
      if (!s) {
        s = { i, x: raw.x, z: raw.z, px: raw.x, pz: raw.z };
        crowd.set(i, s);
      }
      s.time = t;
      s.u = u;
      s.gx = raw.x;
      s.gz = raw.z;
      add(s);
    }
  }
  for (const [i, s] of crowd) {
    if (s.time !== t) {
      crowd.delete(i);
      continue;
    }
    // Commit to a corner while skirting an obstacle to avoid oscillating at walls.
    if (
      s.detour &&
      (t > s.detour.end ||
        Math.hypot(s.x - s.detour.x, s.z - s.detour.z) < 0.65)
    )
      s.detour = null;
    if (!s.detour) {
      let vx = s.gx - s.x,
        vz = s.gz - s.z,
        dist = Math.hypot(vx, vz);
      if (dist > 1) {
        const wall = obstacle(b, s.x + vx / dist, s.z + vz / dist, 0.45);
        if (wall) {
          const horizontal = Math.abs(s.z - wall.z) > wall.l;
          const dirX = Math.sign(s.x + s.gx - 2 * wall.x || 1),
            dirZ = Math.sign(s.z + s.gz - 2 * wall.z || 1);
          s.detour = {
            x:
              wall.x +
              (horizontal ? dirX : Math.sign(s.x - wall.x)) * (wall.w + 1),
            z:
              wall.z +
              (horizontal ? Math.sign(s.z - wall.z) : dirZ) * (wall.l + 1),
            end: t + 5,
          };
        }
      }
    }
    if (s.detour) {
      s.gx = s.detour.x;
      s.gz = s.detour.z;
    }
    let dx = s.gx - s.x,
      dz = s.gz - s.z;
    const k = cell(s.x, s.z);
    for (let a = -1; a <= 1; a++)
      for (let f = -1; f <= 1; f++) {
        const near = grid.get(k + a + 4096 * f);
        if (near)
          for (const o of near) {
            if (o === s) continue;
            const x = s.x - o.x,
              z = s.z - o.z,
              q = x * x + z * z;
            if (q >= 8) continue;
            const force = (8 - q) / Math.max(0.12, q);
            dx += force * x;
            dz += force * z;
          }
      }
    const scale = Math.min(
      1,
      (0.58 + (i % 7) * 0.048) / Math.max(0.01, Math.hypot(dx, dz)),
    );
    dx *= scale;
    dz *= scale;
    s.px = s.x;
    s.pz = s.z;
    if (!obstacle(b, s.x + dx, s.z)) s.x += dx;
    else if (Math.abs(dz) < 0.28) dz = Math.sign(dz || 1) * 0.43;
    if (!obstacle(b, s.x, s.z + dz)) s.z += dz;
    else if (
      Math.abs(dx) < 0.28 &&
      !obstacle(b, s.x + Math.sign(dx || 1) * 0.43, s.z)
    )
      s.x += Math.sign(dx || 1) * 0.43;
    if (s.u.side && t >= p.safe && t >= p.incoming && t >= b.truce) {
      s.d = Math.hypot(p.x - s.x, p.z - s.z);
      if (s.d < 110) candidates.push(s);
    }
  }
  if (!candidates.length) return;
  const target = { x: p.x, y: height(p.x, p.z) + p.eye - 0.12, z: p.z };
  candidates.sort((a, b) => a.d - b.d);
  for (const s of candidates) {
    if (s.cool > t) continue;
    const a = {
      x: s.px,
      z: s.pz,
      y: height(s.px, s.pz) + (ducking(b, s.u, s.i) ? 1.12 : 1.48),
    };
    if (!sight(b, a, target)) continue;
    s.cool = t + 2.4;
    s.u.contact = t + 6;
    s.face = Math.atan2(s.x - p.x, s.z - p.z);
    p.incoming = t + 0.54 + b.rng() * 0.56;
    b.emit("rifle", { ...a, tx: p.x, ty: target.y, tz: p.z });
    if (
      b.rng() <
      (p.sprinting ? 0.24 : p.eye < 1.3 ? 0.29 : 0.46) * (1 - s.d / 155)
    ) {
      p.hp = Math.max(0, p.hp - 12 - Math.floor(b.rng() * 12));
      p.hurt = t;
    }
    break;
  }
}
