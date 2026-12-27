import { height } from "./terrain.js";
import { sight } from "./city.js";
import { note } from "./operations.js";
import { fieldLead } from "./forces.js";

export function initDrone(b) {
  b.drone ??= {
    x: 0,
    z: 52,
    tx: 0,
    tz: -115,
    alt: 225,
    yaw: 0,
    pitch: 0.93,
    zoom: 1,
    follow: -1,
    tracks: [],
    scan: -1,
    aspect: 1.5,
  };
}
export function taskDrone(b, x, z, follow = -1) {
  if (!Number.isFinite(x + z)) return;
  const d = b.drone;
  d.tx = x;
  d.tz = z;
  d.follow = follow;
}
export function pose(d) {
  const y = Math.max(-1, height(d.x, d.z)) + d.alt;
  return {
    x: d.x,
    z: d.z,
    y,
    yaw: d.yaw,
    pitch: d.pitch,
    fov: (2 * Math.atan(0.43 / d.zoom) * 180) / Math.PI,
  };
}
export function droneGoal(d) {
  const offset = d.alt / Math.tan(d.pitch);
  return {
    x: d.tx + Math.sin(d.yaw) * offset,
    z: d.tz + Math.cos(d.yaw) * offset,
  };
}
export function moveDrone(b, dt) {
  const d = b.drone;
  if (d.follow >= 0) {
    const u = fieldLead(b, d.follow);
    if (u) {
      d.tx = u.x;
      d.tz = u.z;
    } else d.follow = -1;
  }
  const goal = droneGoal(d);
  const dist = Math.hypot(goal.x - d.x, goal.z - d.z),
    step =
      dist < 0.025
        ? 1
        : Math.min(1 - Math.exp(-dt * 7), (dt * 145) / Math.max(0.001, dist));
  d.x += (goal.x - d.x) * step;
  d.z += (goal.z - d.z) * step;
}
export function project(d, q) {
  const a = pose(d),
    dx = q.x - a.x,
    dz = q.z - a.z,
    dy = q.y - a.y,
    co = Math.cos(d.yaw),
    si = Math.sin(d.yaw);
  const front = -dx * si - dz * co,
    depth = front * Math.cos(d.pitch) - dy * Math.sin(d.pitch);
  if (depth <= 0) return null;
  const scale = (depth * 0.43) / d.zoom,
    x = (dx * co - dz * si) / (scale * d.aspect),
    y = (front * Math.sin(d.pitch) + dy * Math.cos(d.pitch)) / scale;
  return Math.abs(x) <= 1 && Math.abs(y) <= 1 ? { x, y } : null;
}
export function scanDrone(b) {
  const d = b.drone,
    a = pose(d);
  d.tracks = [];
  d.scan = b.time;
  const see = (u, q) => {
    if (!project(d, q) || !sight(b, a, q)) return false;
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      if (
        height(a.x + (q.x - a.x) * t, a.z + (q.z - a.z) * t) >
        a.y + (q.y - a.y) * t
      )
        return false;
    }
    d.tracks.push({ ...q, side: u.side, label: u.kind || u.role });
    if (u.side) note(b, 0, u, q);
    return true;
  };
  for (const u of b.units) {
    if (
      !u.n ||
      u.duty !== "field" ||
      Math.abs(u.x - d.x) > 1700 ||
      Math.abs(u.z - d.z) > 1700
    )
      continue;
    for (let j = 0; j < 100; j += 7) {
      const i = u.i + j;
      if (b.riding[i] != null || !b.hp[i] || b.inCare[i] === 2) continue;
      const q = b.position(u, i, {});
      q.y = Math.max(-1, height(q.x, q.z)) + 1.5;
      if (see(u, q)) break;
    }
  }
  for (const v of b.vehicles) {
    if (
      !v.hp ||
      v.parked ||
      Math.abs(v.x - d.x) > 1600 ||
      Math.abs(v.z - d.z) > 1600
    )
      continue;
    see(v, { x: v.x, z: v.z, y: Math.max(-1, height(v.x, v.z)) + v.alt + 2 });
  }
}

// Manual input takes ownership from tracking and cancels any queued journey.
export function hover(d) {
  const offset = d.alt / Math.tan(d.pitch);
  d.tx = d.x - Math.sin(d.yaw) * offset;
  d.tz = d.z - Math.cos(d.yaw) * offset;
  d.follow = -1;
}
export function orbit(d, yaw, pitch, alt = d.alt) {
  const old = droneGoal(d);
  d.yaw = yaw;
  d.pitch = Math.max(0.55, Math.min(1.56, pitch));
  d.alt = Math.max(65, Math.min(620, alt));
  const next = droneGoal(d);
  d.x += next.x - old.x;
  d.z += next.z - old.z;
}
// Manual look and height changes pivot at the aircraft, not a remote point.
export function steer(d, yaw, pitch, alt = d.alt) {
  d.yaw = yaw;
  d.pitch = Math.max(0.18, Math.min(1.56, pitch));
  d.alt = Math.max(65, Math.min(620, alt));
  hover(d);
}
export function manualFlight(d, keys, dt) {
  const forward = +keys.has("w") - keys.has("s"),
    right = +keys.has("d") - keys.has("a");
  const climb = +keys.has("e") - keys.has("q");
  const turn = +keys.has("arrowleft") - keys.has("arrowright");
  const tilt = +keys.has("arrowdown") - keys.has("arrowup");
  if (!dt || !(forward || right || climb || turn || tilt)) return 0;
  const before = d.alt;

  const speed = keys.has("shift") ? 120 : 44;
  steer(
    d,
    d.yaw + turn * dt * 1.3,
    d.pitch + tilt * dt * 0.85,
    d.alt + climb * (keys.has("shift") ? 120 : 65) * dt,
  );
  const distance =
    (dt * speed) / d.zoom / Math.max(1, Math.hypot(forward, right));
  d.x += distance * (right * Math.cos(d.yaw) - forward * Math.sin(d.yaw));
  d.z -= distance * (forward * Math.cos(d.yaw) + right * Math.sin(d.yaw));
  if (forward || right) hover(d);
  return Math.hypot(distance * forward, distance * right, d.alt - before) / dt;
}
