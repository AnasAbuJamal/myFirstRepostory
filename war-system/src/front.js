import { clamp } from "./terrain.js";
import { obstacle } from "./city.js";
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dir = (u) => (u.side ? -1 : 1);
const urban = (u) => Math.abs(u.x) < 249 && Math.abs(u.z + 115) < 249;
const cross = (z) => Math.round((z + 115) / 46) * 46 - 115;

// Every company takes one junction at a time. A change of order invalidates
// the current leg, but ordinary steering corrections do not restart the pause.
function waypoint(b, u) {
  const g = u.goal;
  if (!urban(u) || u.halt || gap(g, u) < 6) {
    u.leg = null;
    return g;
  }
  const last = u.leg;
  if (last && gap(last.target, g) < 32) {
    if (gap(u, last) > 2.1) return last;
    if (!last.until) {
      last.until = b.time + 3 + ((u.i / 100) % 4);
      u.junctions = (u.junctions || 0) + 1;
    }
    if (b.time < last.until) return null;
    if (!last.cleared) {
      last.cleared = true;
      const tile = [
        Math.round(last.x / 46),
        Math.round((last.z + 115) / 46),
      ].join("/");
      (b.crossings ??= {})[tile] = {
        x: last.x,
        z: last.z,
        side: u.side,
        time: b.time,
      };
    }
  }
  const x = Math.round(u.x / 46) * 46,
    z = cross(u.z);
  // Align to a street, follow it to the next intersection, then choose a turn.
  const offsetX = Math.abs(x - u.x),
    offsetZ = Math.abs(z - u.z);
  const dx = g.x - u.x,
    dz = g.z - u.z;
  const next = (v, grid, delta) => {
    const toward = Math.sign(delta);
    const n = (grid - v) * toward;
    return v + toward * Math.min(Math.abs(delta), n > 2 ? n : 46 + n);
  };
  let q;
  if (offsetX > 2 && offsetZ > 2)
    q = offsetX < offsetZ ? { x, z: u.z } : { x: u.x, z };
  else if (offsetZ > 2)
    q = Math.abs(dz) > 5 ? { x, z: next(u.z, z, dz) } : { x, z };
  else if (offsetX > 2)
    q = Math.abs(dx) > 5 ? { x: next(u.x, x, dx), z } : { x, z };
  else if (Math.abs(dz) >= Math.abs(dx))
    q = { x, z: z + clamp(g.z - z, -46, 46) };
  else q = { x: x + clamp(g.x - x, -46, 46), z };
  if (gap(u, q) < 2.1) return g;
  u.leg = { ...q, target: { ...g } };
  return u.leg;
}

// The straight roads are 46 metres apart. Blend dispersed outdoor squads into
// four parallel street columns and stagger their depth and side of the road.
export function formationPoint(b, u, i, x, z, out) {
  const sign = dir(u),
    rank = (i - u.i) % 25,
    lane = Math.floor((i - u.i) / 25);
  const near = clamp(
    (345 - Math.max(Math.abs(u.x), Math.abs(u.z + 115))) / 96,
    0,
    1,
  );
  const dz = (z - u.z) * sign;
  z = u.z + sign * clamp(dz + 48, -63, 164);
  if (near > 0) {
    const file = lane - 2,
      stagger = (u.i / 100 + lane * 3) % 5;
    const streetX =
      u.x + file * 46 + (rank % 2 ? 2.5 : -2.5) + Math.sin(i * 31) * 0.9;
    const streetZ =
      u.z + sign * (-46 + rank * 7.3 + stagger * 3 + 2 * Math.sin(i * 5));
    // Change avenues along the cross streets, not through a row of buildings.
    const off = Math.abs(u.x - Math.round(u.x / 46) * 46);
    const turning = clamp((off - 2) / 6, 0, 1);
    const crossZ =
      cross(u.z) +
      (Math.floor(rank / 5) - 1) * sign * 46 +
      (rank % 2 ? 2.1 : -2.1) +
      Math.sin(i) * 0.8;
    const crossX = u.x + file * 46 + ((rank % 5) - 2) * 6;
    x += (streetX + (crossX - streetX) * turning - x) * near;
    z += (streetZ + (crossZ - streetZ) * turning - z) * near;
  }
  out.x = x;
  out.z = z;
}
function strength(u) {
  return (
    u.n *
    (0.5 + u.morale / 200) *
    Math.min(1, u.ammo / 15) *
    (u.retreat > 0 && u.state === "Withdraw" ? 0.4 : 1)
  );
}
// Intercept converging orders before the occupied footprints intersect. Only
// the inward component is clipped, so a side move or a retreat stays possible.
export function planFronts(b) {
  const field = [];
  for (const u of b.units) {
    if (!u.n || u.duty !== "field") continue;
    field.push(u);
    const q = waypoint(b, u);
    u.steer = q ? { x: q.x, z: q.z } : { x: u.x, z: u.z };
    u.checking = !q;
    u.engaged = false;
  }
  for (let i = 0; i < field.length; i++) {
    const a = field[i];
    for (let j = i + 1; j < field.length; j++) {
      const v = field[j],
        dx = v.x - a.x,
        dz = v.z - a.z;
      if (Math.abs(dx) > 395 || Math.abs(dz) > 410) continue;
      const same = a.side === v.side;
      const town = urban(a) && urban(v);
      const wide = same ? (town ? 178 : 210) : town ? 212 : 357;
      const facing = (v.z - a.z) * dir(a) < 0;
      const deep = same ? 180 : !facing ? 390 : town ? 181 : 238;
      if (Math.abs(dx) >= wide || Math.abs(dz) >= deep) continue;
      const axis = Math.abs(dx) / wide > Math.abs(dz) / deep ? "x" : "z";
      const s = Math.sign(v[axis] - a[axis]) || 1;
      const overlap =
        (axis === "x" ? wide : deep) - Math.abs(v[axis] - a[axis]);
      if (same) {
        // Leave room to pass a friendly column during relief.
        if (a.line !== v.line && a.bn === v.bn && a.division === v.division) {
          const lateral = a.i < v.i ? 1 : -1;
          if (Math.abs(dx) < 155) {
            if (!a.halt) a.steer.x = a.x - lateral * 65;
            if (!v.halt) v.steer.x = v.x + lateral * 65;
          }
        } else if (overlap > 18) {
          if (!a.halt) a.steer[axis] = a[axis] - s * 6;
          if (!v.halt) v.steer[axis] = v[axis] + s * 6;
        }
        continue;
      }
      a.engaged = v.engaged = true;
      const balance = strength(a) - strength(v);
      for (const [u, d, power] of [
        [a, s, balance],
        [v, -s, -balance],
      ]) {
        if (u.halt) continue;
        const inward = (u.steer[axis] - u[axis]) * d;
        if (inward > 0) u.steer[axis] = u[axis];
        if (overlap > 6 || (power < -14 && !u.checking))
          u.steer[axis] = u[axis] - d * 6;
      }
    }
  }
}

// Spawn on a friendly approach. Return-to-position and free travel bypass this.
export function deploymentPoint(b, p) {
  const team = b.units.filter(
    (u) =>
      u.n &&
      u.duty === "field" &&
      !u.side &&
      Math.abs(u.x - p.x) < 145 &&
      Math.abs(u.z - p.z) < 760,
  );
  const lead = team.sort((a, v) => a.line - v.line || gap(p, a) - gap(p, v))[0];
  const base = lead
    ? { x: lead.x, z: Math.max(p.z + 49, lead.z + 19) }
    : { x: p.x, z: p.z + 90 };
  const near = b.units.filter(
    (u) => u.n && u.duty === "field" && u.side && Math.abs(u.x - base.x) < 390,
  );
  const q = {};
  for (let line = 0; line < 75; line++) {
    for (const lane of [0, -1, 1]) {
      const x = base.x + 1.2 + 46 * lane,
        z = base.z + line * 23;
      if (
        obstacle(b, x, z, 0.8) ||
        b.vehicles.some(
          (v) => !v.alt && Math.abs(v.x - x) < 3 && Math.abs(v.z - z) < 4,
        )
      )
        continue;
      let clear = true;
      for (const u of near) {
        if (Math.abs(u.z - z) > 320) continue;
        for (let i = u.i; i < u.i + 100; i++) {
          if (!b.hp[i] || b.inCare[i] === 2) continue;
          b.position(u, i, q);
          if ((x - q.x) ** 2 + (z - q.z) ** 2 < 100 ** 2) {
            clear = false;
            break;
          }
        }
        if (!clear) break;
      }
      if (clear) return { x, z };
    }
  }
  return { x: b.bases[0].x, z: b.bases[0].z };
}
