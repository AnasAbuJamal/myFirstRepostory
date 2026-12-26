// Shared supply rules for both factions. A sector has a finite depot and one
// dispatch slot. Deliveries use live vehicles that can be delayed or destroyed.
import { serviceStrength } from "./forces.js";
import { river, shore, eastBank, surface } from "./terrain.js";
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const supply = (p, side) => (side ? p.opposing : p);
export function initLogistics(b) {
  b.dispatch ??= [
    { armor: 18, next: 0, air: 0 },
    { armor: 18, next: 0, air: 0 },
  ];
  b.caches ??= [];
  for (const p of b.points) {
    p.opposing ??= { ammo: 100, fuel: 100 };
    for (const side of [0, 1]) {
      const q = supply(p, side);
      q.transport ??= -1;
      q.retry ??= 0;
      q.arrivals ??= 0;
    }
  }
}
export function headquarters(b, side) {
  return b.houses.find((o) => o.kind === "base" && o.z < 0 === !!side);
}
export function link(b, p, side) {
  if (!headquarters(b, side)?.hp) return "HQ down";
  if (p.power > b.time) return "Power down";
  if (p.id === 0 && !b.bridgeUp) return "Bridge cut";
  return "Connected";
}
const home = (b, side) => ({
  x: b.bases[side].x + (side ? -28 : 28),
  z: b.bases[side].z,
});
export function canReach(a, c) {
  return (
    (a.x < shore(a.z) && c.x < shore(c.z)) ||
    (a.x > eastBank(a.z) && c.x > eastBank(c.z))
  );
}
function crossing(b, v, end) {
  const direction = Math.sign(end.x - river(end.z));
  if (Math.sign(v.x - river(v.z)) === direction) return null;
  const options = b.houses.filter((h) => h.kind === "bridge" && h.hp > 0);
  if (!options.length) return false;
  const h = options.reduce((a, c) =>
    dist(a, v) + dist(a, end) < dist(c, v) + dist(c, end) ? a : c,
  );
  return { x: h.x, z: h.z, dir: direction, approach: true };
}
// Arrival tolerance must exceed the vehicle's two metre stopping distance.
export function navigate(b, v, end) {
  if (!canReach(v, end)) {
    v.waiting = "Sea crossing";
    return;
  }
  if (
    v.bridge &&
    (!b.houses.some((h) => h.kind === "bridge" && h.hp && h.z === v.bridge.z) ||
      Math.sign(end.x - river(end.z)) !== v.bridge.dir)
  )
    v.bridge = null;
  const cross = v.bridge || crossing(b, v, end);
  if (cross === false) {
    v.waiting = "Bridge cut";
    return;
  }
  v.waiting = null;
  if (!cross) return end;
  v.bridge = cross;
  const approach = { x: cross.x - cross.dir * 72, z: cross.z };
  if (cross.approach && dist(approach, v) > 3.2) return approach;
  cross.approach = false;
  const exit = { x: cross.x + cross.dir * 72, z: cross.z };
  if (dist(exit, v) > 3.2) return exit;
  v.bridge = null;
  return end;
}
export function dispatch(b, p, side, end = null) {
  const q = supply(p, side);
  if (q.transport >= 0 || q.retry > b.time || link(b, p, side) !== "Connected")
    return false;
  const start = home(b, side),
    goal = end || {
      x: p.x + (side ? -60 : 60),
      z: p.z + (side ? -1 : 1) * 440,
    };
  if (!canReach(start, goal) || surface(b, goal.x, goal.z) === -1) return false;
  const i = b.vehicles.findIndex(
    (v) => v.kind === "truck" && v.parked && v.side === side && v.hp > 0,
  );
  const v =
    i >= 0
      ? b.vehicles[i]
      : b.vehicle(side, "truck", start.x, start.z, goal, 22);
  Object.assign(v, start, {
    goal,
    sector: p.id,
    speed: serviceStrength(b, p.id + 5 * side, "Transport") ? 26 : 22,
    delivery: !!end,
    parked: false,
    returning: false,
    waiting: null,
    bridge: null,
    detour: null,
    ammo: 0,
    fuel: 100,
  });
  q.transport = i >= 0 ? i : b.vehicles.length - 1;
  if (!side) b.report(p.name + " · Supply truck left HQ", "order");
  return true;
}
export function cache(b, v) {
  b.caches.push({
    x: v.x,
    z: v.z,
    side: v.side,
    ammo: 90,
    fuel: 90,
    expires: b.time + 420,
  });
  b.caches = b.caches.slice(-24);
}
function unload(b, p, q, v) {
  const side = v.side;
  if (!v.delivery || dist(p, v.goal) < 700) {
    q.ammo = Math.min(100, q.ammo + 78);
    q.fuel = Math.min(100, q.fuel + 78);
  }
  if (v.delivery) cache(b, v);
  for (const u of b.units)
    if (u.duty === "field" && u.side === side && u.n && dist(u, v) < 240)
      u.ammo = Math.min(100, u.ammo + 35);
  for (const u of b.vehicles)
    if (
      u.side === side &&
      u.hp &&
      !u.parked &&
      dist(u, v) < 230 &&
      u.kind !== "truck"
    ) {
      u.fuel = 100;
      u.ammo = 32;
    }
  if (!side) {
    if (b.player && dist(v, b.player) < 145) {
      b.player.reserve = b.player.weapon ? 36 : 120;
      b.player.kits = 2;
    }
    b.report(p.name + " · Supplies delivered", "net");
  }
  q.arrivals++;
  v.returning = true;
  v.goal = home(b, side);
  v.bridge = null;
  v.detour = null;
}
function service(b, p, side) {
  const q = supply(p, side),
    t = b.time;
  q.link = link(b, p, side);
  const cost = q.link === "Connected" ? 0.008 : 0.03;
  q.ammo = Math.max(0, q.ammo - cost);
  q.fuel = Math.max(0, q.fuel - cost * 0.7);
  const v = b.vehicles[q.transport];
  if (v) {
    if (v.hp <= 0) {
      q.transport = -1;
      q.retry = t + 50;
      if (!side) b.report(p.name + " · Supply truck lost", "alert");
    } else if (dist(v, v.goal) < (v.returning ? 30 : 40)) {
      if (v.returning) {
        v.parked = true;
        q.transport = -1;
        q.retry = t + 8;
      } else unload(b, p, q, v);
    }
  }
  if (q.transport < 0 && Math.min(q.ammo, q.fuel) < 73) dispatch(b, p, side);
}
export function inventoryAt(b, u) {
  const p = b.closest(u),
    q = supply(p, u.side);
  if (dist(u, p) < 970 && q.ammo > 0) return q;
  return (
    b.caches.find(
      (c) => u.side === c.side && c.expires > b.time && dist(u, c) < 380,
    ) ?? (dist(u, p) < 970 ? q : null)
  );
}
export function replenish(b, u, fighting) {
  const q = inventoryAt(b, u);
  if (!q || q.ammo <= 0) return false;
  const amount = Math.min(100 - u.ammo, fighting ? 0.18 : 1.25, q.ammo / 0.083);
  u.ammo += amount;
  q.ammo = Math.max(0, q.ammo - amount * 0.083);
  return true;
}
export function supplyTick(b) {
  b.caches = b.caches.filter((c) => c.expires > b.time);
  for (const p of b.points) for (const side of [0, 1]) service(b, p, side);
  for (const v of b.vehicles) {
    if (
      v.hp <= 0 ||
      v.parked ||
      ["truck", "ambulance", "ship"].includes(v.kind)
    )
      continue;
    const q = inventoryAt(b, v);
    if (!q) continue;
    const rounds = Math.min(32 - v.ammo, 0.074, q.ammo / 0.2);
    v.ammo += rounds;
    q.ammo = Math.max(0, q.ammo - rounds * 0.2);
    const fuel = Math.min(100 - v.fuel, 0.16, q.fuel / 0.12);
    v.fuel += fuel;
    q.fuel = Math.max(0, q.fuel - fuel * 0.12);
  }
}
export function transportLabel(b, p) {
  const v = b.vehicles[p.transport];
  if (v?.hp > 0) {
    if (v.waiting) return v.waiting;
    if (v.returning) return "Returning";
    const eta = Math.ceil(dist(v, v.goal) / v.speed);
    return "ETA ≥ " + Math.floor(eta / 60) + "m " + (eta % 60) + "s";
  }
  if (p.retry > b.time) return "Refitting";
  return link(b, p, 0);
}
