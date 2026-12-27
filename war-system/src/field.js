import { height, surface } from "./terrain.js";
import { roomAt, floorFor } from "./shelters.js";
import { trace, box, obstacle } from "./city.js";
import { hitSoldier, injure, xp } from "./command.js";
export function launchRound(b, a, d, side, ignore = -1, weapon = 0, power = 1) {
  const speed = weapon ? 330 : 720;
  b.rounds.push({
    x: a.x,
    y: a.y,
    z: a.z,
    vx: d.x * speed,
    vy: d.y * speed,
    vz: d.z * speed,
    side,
    ignore,
    weapon,
    power,
    travel: 0,
  });
}
export function aimed(b, a, c, side, i, spread, power = 1) {
  const x = c.x - a.x + (b.rng() - 0.5) * spread,
    y = c.y - a.y + (b.rng() - 0.5) * spread,
    z = c.z - a.z + (b.rng() - 0.5) * spread;
  const l = Math.hypot(x, y, z) || 1;
  launchRound(b, a, { x: x / l, y: y / l, z: z / l }, side, i, 0, power);
}
export function flyRounds(b, dt) {
  if (!b.rounds.length) return;
  b.rounds = b.rounds.filter((r) => {
    let dy = r.vy - 4.905 * dt,
      speed = Math.hypot(r.vx, dy, r.vz),
      d = { x: r.vx / speed, y: dy / speed, z: r.vz / speed },
      m = dt * speed;
    let { hit, distance } = trace(b, r, d, m, r.ignore);
    let p = b.player;
    if (p && r.side && p.hp > 0) {
      const base = floorFor(b, p),
        h = p.eye || 1.5,
        ax = p.viewX ?? p.x,
        az = p.viewZ ?? p.z;
      let t = box(r, d, distance, ax, base, az, 0.29, 0.26, h + 0.17);
      if (t < distance) {
        const y = r.y + t * d.y - base;
        const zone =
          y > h - 0.17
            ? "Head"
            : y < h * 0.42
              ? "Leg"
              : Math.abs(r.x + t * d.x - ax) > 0.19
                ? "Arm"
                : "Chest";
        if (b.time >= p.safe) {
          injure(b, { Head: 98, Leg: 19, Arm: 15, Chest: 32 }[zone] * r.power);
          p.wound = zone;
          p.bleed = Math.min(
            5,
            (p.bleed || 0) +
              (zone === "Head" ? 4 : zone === "Chest" ? 2.5 : 1.15),
          );
        }
        return false;
      }
      let k = Math.max(
        0,
        Math.min(distance, (p.x - r.x) * d.x + (p.z - r.z) * d.z),
      );
      if (
        !r.whiz &&
        Math.hypot(
          p.x - r.x - d.x * k,
          p.z - r.z - d.z * k,
          base + h - r.y - d.y * k,
        ) < 2.7
      ) {
        r.whiz = true;
        p.shock = Math.min(1, (p.shock || 0) + 0.34);
        b.emit("whiz", { x: r.x + k * d.x, z: r.z + k * d.z });
      }
    }
    r.travel += distance;
    r.x += distance * d.x;
    r.y += distance * d.y;
    r.z += distance * d.z;
    r.vy -= 9.81 * dt;
    if (hit?.u && hit.u.side !== r.side) {
      const { u, i, zone } = hit;
      let amount =
        { head: 114, body: 53, legs: 32, arm: 23 }[zone] *
        Math.max(0.62, Math.min(1, 1 - (r.travel - 65) / 620)) *
        (r.weapon ? 0.68 : 1) *
        r.power;
      b.hurt(u, i, amount, zone);
      if (p && r.ignore === -1) {
        p.hit = b.time + 0.17;
        p.kill = !b.hp[i];
        xp(b, p.kill ? 14 : 3);
        if (p.kill) b.career.marks++;
      }
      u.contact = b.time + 8;
    }
    if (!hit?.u && (hit || distance < m))
      b.emit("impact", { x: r.x, y: r.y, z: r.z });
    return !hit && distance >= m && r.travel < (r.ignore === -1 ? 340 : 510);
  });
}
export function wound(b, i, amount, zone) {
  if (!b.hp[i]) {
    delete b.wounds[i];
    return;
  }
  if (amount < 7) return;
  let w = (b.wounds[i] ??= { blood: 100, loss: 0 });
  w.zone = zone;
  w.loss = Math.min(6, w.loss + Math.min(3.4, amount * 0.044));
  if (!b.inCare[i]) {
    b.inCare[i] = 1;
    b.casualties.push({ i, since: b.time });
  }
}
export function fieldTick(b, dt) {
  flyRounds(b, dt);
  let p = b.player;
  if (p?.bleed && p.hp > 0) {
    p.blood = Math.max(0, (p.blood ?? 100) - dt * p.bleed);
    if (!p.blood) p.hp = 0;
  }
  if (b.time < b.nextField) return;
  b.nextField = b.time + 1;
  for (const [key, w] of Object.entries(b.wounds)) {
    const i = +key;
    if (!b.hp[i] || b.inCare[i] === 2 || !b.inCare[i]) {
      delete b.wounds[i];
      continue;
    }
    w.blood -= w.loss;
    if (w.blood <= 0) {
      hitSoldier(b, b.units[Math.floor(i / 100)], i, 150);
      delete b.wounds[i];
    }
  }
  for (const h of b.houses)
    if (h.shedAt <= b.time) {
      delete h.shedAt;
      if (!h.hp) continue;
      let n = h.remaining ?? h.floors,
        target = Math.max(1, Math.ceil((h.floors * h.hp) / h.max));
      if (n <= target) continue;
      h.remaining = --n;
      b.damage++;
      b.emit("collapse", { x: h.x, z: h.z, kind: h.kind, floors: 1 });
      if (n > target) h.shedAt = b.time + 1.2;
      for (const a of [p, ...b.local.values()])
        if (a?.rise >= n && roomAt(b, a.x, a.z) === h) {
          a.rise = n;
          a.climbing = null;
          a.stunned = b.time + 1.5;
          if (a === p) {
            p.shock = 1;
            injure(b, 12);
          } else b.hurt(a.u, a.i, 14);
        }
    }
  convoy(b);
}
export function dig(b, p) {
  if (p.dig) {
    p.dig = null;
    return "Digging cancelled";
  }
  if (b.trenches.length >= 16) return "Earthwork limit reached";
  let { x, z } = p,
    y = height(x, z);
  if (
    y < 0.7 ||
    surface(b, x, z) !== y ||
    roomAt(b, x, z, 3) ||
    obstacle(b, x, z, 2.8) ||
    b.trenches.some((q) => Math.abs(q.x - x) < 5.5 && Math.abs(q.z - z) < 3)
  )
    return "Find open, dry ground";
  p.dig = { x, z, y, start: b.time };
  return "Digging · Stay still for 4 seconds";
}
export function work(b, p, moving) {
  let q = p.dig;
  if (!q) return;
  if (moving || p.trigger || p.travel || p.climbing || p.hurt > q.start) {
    p.dig = null;
    return;
  }
  if (b.time - q.start >= 4) {
    p.dig = null;
    b.trenches.push(q);
    b.damage++;
    p.crouch = true;
    b.report("Field trench ready", "order");
  }
}
const range = (a, c) => Math.hypot(a.x - c.x, a.z - c.z);
export function convoy(b) {
  for (let [k, v] of b.vehicles.entries()) {
    if (v.kind !== "apc" || v.parked) continue;
    let j = v.liftJob;
    if (!j && v.hp > 0 && v.fuel > 5 && b.plan && !(v.rest > b.time)) {
      let u = b.units
        .filter(
          (u) =>
            u.side === v.side &&
            u.duty === "field" &&
            u.n &&
            !u.halt &&
            !(u.retreat > b.time) &&
            u.goal &&
            range(u, u.goal) > 80 &&
            !u.engaged &&
            !(u.contact > b.time) &&
            range(u, v) < 400 &&
            !b.vehicles.some((a) => a.liftJob?.unit === u.i),
        )
        .sort((a, c) => range(v, a) - range(v, c))[0];
      if (u)
        j = v.liftJob = {
          unit: u.i,
          until: b.time + 125,
          group: [],
          target: { ...u.goal },
        };
    }
    if (!j) continue;
    let u = b.units[j.unit / 100],
      done =
        !v.hp ||
        v.fuel <= 0 ||
        !u?.n ||
        u.duty !== "field" ||
        u.engaged ||
        u.contact > b.time ||
        b.time > j.until ||
        u.halt ||
        u.retreat > b.time;
    if (!done && !j.group.length) {
      v.goal = { x: u.x, z: u.z };
      if (range(u, v) > 35) continue;
      let q = {};
      for (let i = u.i; i < u.i + 100 && j.group.length < 10; i++) {
        if (
          !b.hp[i] ||
          b.inCare[i] ||
          b.riding[i] != null ||
          b.local.get(i)?.room
        )
          continue;
        b.position(u, i, q);
        if (range(q, v) > 40) continue;
        b.riding[i] = k;
        j.group.push(i);
        b.local.delete(i);
      }
      if (!j.group.length) done = true;
      else {
        j.target = { ...u.goal };
        j.until = b.time + 140;
      }
    }
    if (!done && range(v, j.target) > 36) {
      v.goal = { ...j.target };
      continue;
    }
    for (let [idx, i] of j.group.entries()) {
      delete b.riding[i];
      if (!v.hp) b.hurt(u, i, 35 + Math.floor(b.rng() * 64));
      b.dismount[i] = {
        x: v.x + (idx % 2 ? 1 : -1) * (4 + idx * 0.64),
        z: v.z + (idx - 5) * 2.2,
        time: b.time,
      };
    }
    delete v.liftJob;
    v.rest = b.time + 55;
  }
  for (let [i, p] of Object.entries(b.dismount))
    if (b.time - p.time >= 85) delete b.dismount[i];
}
