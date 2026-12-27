import { height, surface } from "./terrain.js";

// The renderer and shot tests share these parts. Doors face north and south.
export const levels = (h) => h.remaining ?? h.floors;
export function configureShelter(h) {
  if (h.kind !== "urban") return;
  const samples = [];
  for (let x = -6; x <= 6; x += 3)
    for (let z = -5; z <= 5; z += 2.5) samples.push(height(h.x + x, h.z + z));
  if (Math.max(...samples) - Math.min(...samples) > 1.85) return;
  h.deck = Math.max(...samples) + 0.09;
}
export function roomAt(b, x, z, pad = 0) {
  const list = b.blocks.get(Math.floor(x / 48) + 128 * Math.floor(z / 48));
  return list?.find(
    (h) =>
      h.deck != null &&
      h.hp > 0 &&
      Math.abs(x - h.x) < 6.5 + pad &&
      Math.abs(z - h.z) < 5.5 + pad,
  );
}
export function wallAt(h, x, z, pad) {
  const dx = Math.abs(h.x - x),
    dz = Math.abs(h.z - z);
  return dx > 6.18 - pad || (dz > 5.18 - pad && dx > 1.5 - pad);
}
export function parts(h, add) {
  const color = h.hp < h.max * 0.68 ? 0x756c62 : 0xb7ab94,
    concrete = 0x777974;
  const box = (x, y, z, w, t, l, c = color) =>
    add(h.x + x, h.deck + y + level * 4, h.z + z, w, t, l, c);
  let level = 0;
  box(0, -1.1, 0, 13, 2.2, 11, concrete);
  for (; level < levels(h); level++) {
    for (const k of [-1, 1]) {
      // Side windows and a lintel over each entrance.
      box(k * 6.34, 0.52, 0, 0.32, 1.04, 11);
      box(k * 6.34, 3.29, 0, 0.32, 1.02, 11);
      for (const s of [-1, 1]) {
        box(k * 6.34, 1.91, s * 3.95, 0.32, 1.74, 3.1);
        box(s * 4, 1.9, k * 5.34, 5, 3.8, 0.32);
      }
      box(0, 3.26, k * 5.34, 3, 1.08, 0.32);
      if (level) box(0, 0.52, k * 5.34, 3, 1.04, 0.32);
      else box(0, 2.92, k * 5.57, 3.45, 0.25, 0.17, 0xf5b654);
      box(4, 3.89, k * 3.5, 2.4, 0.22, 4, concrete);
    }
    box(-1.85, 3.89, 0, 9.3, 0.22, 11, concrete);
    box(5.85, 3.89, 0, 1.3, 0.22, 11, concrete);
  }
}
export function floorFor(b, actor, x = actor.x, z = actor.z) {
  const h = roomAt(b, x, z);
  if (!h) return surface(b, x, z);
  return h.deck + 4 * (actor?.rise || 0);
}
export function ladderHint(b, a) {
  const h = roomAt(b, a.x, a.z);
  if (!h) return "";
  if (a.climbing) return "Climbing";
  if (Math.hypot(a.x - h.x - 4, a.z - h.z) < 1.45)
    return a.rise >= levels(h)
      ? "T   Climb down"
      : a.rise
        ? "T   Up  ·  Y   Down"
        : levels(h) === 1
          ? "T   Climb to roof"
          : "T   Climb to floor 2";
  return a.rise
    ? (a.rise >= levels(h) ? "Roof" : "Floor " + (1 + a.rise)) +
        " · Return to the yellow ladder"
    : "Look for the yellow ladder";
}
export function climb(b, a, down = false) {
  const h = roomAt(b, a.x, a.z);
  if (!h || a.climbing || Math.hypot(a.x - h.x - 4, a.z - h.z) >= 1.45)
    return false;
  if (down && !a.rise) return false;
  a.climbing = {
    start: b.time,
    from: a.rise || 0,
    down: down || a.rise >= levels(h),
    x: a.x,
    z: a.z,
  };
  return true;
}
export function advanceClimb(b, a) {
  if (!a.climbing && !a.rise) return false;
  const h = roomAt(b, a.x, a.z);
  if (!h) {
    a.climbing = null;
    a.rise = 0;
    return false;
  }
  if (!a.climbing) {
    if (a.rise > levels(h)) a.rise = levels(h);
    return false;
  }
  const c = a.climbing,
    t = Math.min(1, (b.time - c.start) / 1.9);
  const blend = Math.min(1, t * 5);
  a.x = c.x + (h.x + 4 - c.x) * blend;
  a.z = c.z + (h.z - c.z) * blend;
  const q = Math.max(0, (t - 0.2) / 0.8);
  a.rise = Math.max(
    0,
    Math.min(levels(h), (c.from ?? (c.down ? 1 : 0)) + (c.down ? -q : q)),
  );
  if (t >= 1) a.climbing = null;
  return true;
}
export function roofEdge(a, h, x, z) {
  return !!(
    a.rise &&
    h &&
    (Math.abs(x - h.x) > 6.1 || Math.abs(z - h.z) > 5.1)
  );
}
// Nearby AI uses waypoints through an entrance, then returns by the same route.
// Only a handful of soldiers per company leave their formation to take shelter.
export function seekRoom(b, s) {
  if (s.room && s.room.hp <= 0) {
    s.room = null;
    s.rise = 0;
    s.climbing = null;
    s.route = null;
  }
  if (advanceClimb(b, s)) return true;
  if (!s.room) {
    if (
      s.i % 7 ||
      s.retry > b.time ||
      !(s.u.role === "sniper" || s.u.contact > b.time || s.duckUntil > b.time)
    )
      return false;
    s.retry = b.time + 2;
    const list =
      b.blocks.get(Math.floor(s.x / 48) + 128 * Math.floor(s.z / 48)) || [];
    const h = list.find(
      (o) =>
        o.deck != null &&
        o.hp > 0 &&
        Math.abs(o.x - s.x) < 5.8 &&
        Math.abs(o.z - s.z) > 5.5 &&
        Math.abs(o.z - s.z) < 18 &&
        !Array.from(b.local.values()).some((a) => a.room === o),
    );
    if (!h) return false;
    s.room = h;
    s.door = Math.sign(s.z - h.z);
    s.detour = null;
    s.route = [
      [0, s.door * 6.5],
      [0, 0],
      ...(s.u.role === "sniper"
        ? [...Array.from({ length: levels(h) }, () => [4, 0, true]), [1, 2]]
        : [[5, 0]]),
    ];
  }
  const h = s.room;
  if (!s.route.length) {
    if (s.leaving) {
      s.room = null;
      s.leaving = false;
      s.retry = b.time + 25;
      return false;
    }
    s.stay ??= b.time + 12;
    if (b.time < s.stay) return true;
    s.route = [
      ...(s.rise ? Array.from({ length: s.rise }, () => [4, 0, true]) : []),
      [0, 0],
      [0, s.door * 7],
    ];
    s.stay = null;
    s.leaving = true;
  }
  const [x, z, ladder] = s.route[0],
    dx = h.x + x - s.x,
    dz = h.z + z - s.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.2) {
    if (ladder && (s.leaving || !(s.rise >= levels(h)))) climb(b, s, s.leaving);
    s.route.shift();
    return true;
  }
  const step = Math.min(1, 0.64 / d),
    nx = s.x + dx * step,
    nz = s.z + dz * step;
  if (
    Math.abs(nx - h.x) < 6.8 &&
    Math.abs(nz - h.z) < 5.8 &&
    wallAt(h, nx, nz, 0.32)
  )
    return true;
  s.x = nx;
  s.z = nz;
  return true;
}
