import { height, clamp } from "./terrain.js";
import { screen } from "./city.js";
const profiles = {
  rifle: [820, 19, 0.59],
  burst: [1100, 36, 0.53],
  shot: [2250, 82, 0.79],
  blast: [2450, 77, 0.91],
  collapse: [800, 44, 0.64],
  glass: [130, 14, 0.38],
  whiz: [35, 4, 0.35],
  impact: [155, 14, 0.32],
  reload: [8, 2, 0.46],
  creak: [180, 25, 0.29],
  smolder: [85, 8, 0.16],
};
export function locate(o, cam) {
  const x = o.x - cam.position.x,
    z = o.z - cam.position.z,
    y =
      (o.y ?? Math.max(-1, height(o.x, o.z)) + (o.alt || 1.5)) - cam.position.y;
  const d = Math.hypot(x, y, z),
    e = cam.matrixWorld.elements;
  return {
    d,
    pan: clamp((x * e[0] + z * e[2]) / Math.max(1, d), -1, 1),
    behind: (x * e[8] + z * e[10] + y * e[9]) / Math.max(1, d),
    x,
    y,
    z,
  };
}
export function acousticPath(e, cam, b) {
  const profile = profiles[e.type];
  if (!profile) return null;
  if (e.own || e.type === "reload")
    return { d: 0, pan: 0, delay: 0, gain: 0.86, hz: 19000 };
  const { d, pan, x, y, z, behind } = locate(e, cam);
  if (d > profile[0]) return null;
  const blocked =
    b &&
    d > 4 &&
    d < 650 &&
    screen(b, cam.position, { x: x / d, y: y / d, z: z / d }, d - 1) < d - 1;
  const gain =
    profile[2] * Math.min(1, 1.4 / (1 + d / profile[1])) * (blocked ? 0.4 : 1);
  const hz =
    ((blocked ? 1200 : 18000) / (1 + d / (blocked ? 710 : 155))) *
    (behind > 0.4 ? 0.66 : 1);
  return { d, pan, delay: d / 343, gain, hz: Math.max(390, hz), blocked };
}
export function footsteps(v) {
  if (v.swimming) return { length: 2.25, volume: 0.21 };
  if (v.prone) return { length: 0.97, volume: 0.052 };
  if (v.crouch) return { length: 1.06, volume: 0.077 };
  return v.sprinting
    ? { length: 2.04, volume: 0.27 }
    : { length: 1.57, volume: 0.18 };
}
