import { aimed } from "./field.js";
import { seekRoom, floorFor } from "./shelters.js";
import { note } from "./operations.js";
import { signal, range } from "./command.js";
import { obstacle, sight, ducking } from "./city.js";
import { surface, soldierFloor, clamp } from "./terrain.js";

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
  const cell = (x, z) => Math.floor(x / 9) + 4096 * Math.floor(z / 9);
  function add(s) {
    let k = cell(s.x, s.z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(s);
  }
  add(p);
  for (const u of b.units) {
    if (
      u.duty !== "field" ||
      !u.n ||
      Math.abs(u.x - p.x) > 310 ||
      Math.abs(u.z - p.z) > 310
    )
      continue;
    for (let i = u.i; i < u.i + 100; i++) {
      if (b.riding[i] != null || !b.hp[i] || b.inCare[i] === 2) continue;
      b.nominal(u, i, raw);
      if (b.dismount[i] && !crowd.has(i)) b.position(u, i, raw);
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
    const squad = b.teams[Math.floor(i / 5)],
      call = squad.call;
    if (s.assist > t) {
      s.gx = p.x;
      s.gz = p.z;
    } else if (
      s.aid !== undefined &&
      crowd.has(s.aid) &&
      b.inCare[s.aid] === 1
    ) {
      s.gx = crowd.get(s.aid).x;
      s.gz = crowd.get(s.aid).z;
    } else if (call?.until > t && i >= call.first && i < call.first + call.n) {
      s.gx = call.x + Math.sin(i * 3.8) * 6;
      s.gz = call.z + Math.cos(i * 3.8) * 6;
    } else if (s.u.contact > t && squad.task === "Cover") {
      if (!s.cover || s.cover.until < t) {
        let best = 21,
          choice = null;
        const consider = (o, w, l) => {
          const d = range(o, s);
          if (d >= best) return;
          const x = o.x + clamp(s.x - o.x, -w, w),
            z = o.z + (s.u.side ? -1 : 1) * (l + 0.88);
          if (!obstacle(b, x, z)) {
            best = d;
            choice = { x, z, until: t + 4 };
          }
        };
        for (const h of b.blocks.get(
          Math.floor(s.x / 48) + 128 * Math.floor(s.z / 48),
        ) || [])
          if (h.hp > 0 && h.kind !== "bridge") consider(h, h.w, h.l);
        for (const v of b.vehicles) if (!v.alt) consider(v, 1.8, 2.5);
        s.cover = choice || { x: s.gx, z: s.gz, until: t + 2 };
      }
      s.gx = s.cover.x;
      s.gz = s.cover.z;
    }
    s.px = s.x;
    s.pz = s.z;
    if (s.stunned > t) continue;
    if (seekRoom(b, s)) {
      if (
        s.u.side &&
        !s.climbing &&
        t >= p.safe &&
        t >= p.incoming &&
        t >= b.truce
      ) {
        s.d = Math.hypot(p.x - s.x, p.z - s.z);
        if (s.d < (s.u.role === "sniper" ? 155 : 110)) candidates.push(s);
      }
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
            const nearAid = s.assist > t || s.aid === o.i;
            const radius = nearAid ? 5 : o === p ? 36 : 28;
            if (q >= radius) continue;
            const force = (radius - q) / Math.max(0.12, q);
            dx += force * x;
            dz += force * z;
          }
      }
    // Under fire, keep distance from the player unless the player closes in.
    if (s.u.side && !p.travel) {
      const x = s.x - p.x,
        z = s.z - p.z,
        d = Math.hypot(x, z);
      if (d > 0 && d < 57 && dx * x + dz * z < 0) {
        const k = (dx * x + dz * z) / (d * d);
        dx -= k * x;
        dz -= k * z;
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
      if (s.d < (s.u.role === "sniper" ? 155 : 110)) candidates.push(s);
    }
  }
  if (!candidates.length) return;
  const target = {
    x: p.viewX ?? p.x,
    y: floorFor(b, p) + (p.swimming ? 0.71 : p.eye) - 0.12,
    z: p.viewZ ?? p.z,
  };
  candidates.sort((a, b) => a.d - b.d);
  for (const s of candidates) {
    if (s.cool > t || s.u.ammo < 1) continue;
    const a = {
      x: s.px,
      z: s.pz,
      y: floorFor(b, s, s.px, s.pz) + (ducking(b, s.u, s.i) ? 1.12 : 1.48),
    };
    if (!sight(b, a, target)) continue;
    s.cool = t + 2.4;
    s.u.ammo = Math.max(0, s.u.ammo - 0.16);
    note(b, 0, s.u, a);

    signal(b, "down", "Squad  /  Incoming! Get down!", p, false);

    s.u.contact = t + 6;
    s.face = Math.atan2(s.x - p.x, s.z - p.z);
    p.incoming = t + 0.54 + b.rng() * 0.56;
    b.emit("rifle", { ...a, physical: true });
    aimed(
      b,
      a,
      target,
      1,
      s.i,
      (p.sprinting ? 2.8 : p.eye < 1.3 ? 2 : 1.4) * (1 + s.d / 130),
      s.u.role === "sniper" ? 1.4 : 0.76,
    );
    break;
  }
}
