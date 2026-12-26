export function random(seed) {
  const next = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  next.state = () => seed;
  return next;
}
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const r = random(789),
  table = Float32Array.from({ length: 65536 }, () => r());
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j),
    a = (j & 255) * 256,
    b = ((j + 1) & 255) * 256,
    l = i & 255,
    h = (i + 1) & 255;
  return mix(
    mix(table[a + l], table[a + h], u),
    mix(table[b + l], table[b + h], u),
    v,
  );
}
export const road = (z) =>
  Math.sin((z - 90) / 34) * 4 + Math.sin((z - 85) / 97) * 8;
function raw(x, z) {
  const outward = clamp((Math.hypot(x, z + 110) - 310) / 540, 0, 1);
  return (
    (noise(3 + x * 0.004, 7 + z * 0.004) - 0.5) * (16 + outward * 115) +
    (noise(x * 0.017, z * 0.017) - 0.5) * (3.2 + outward * 23) +
    0.48 * noise(x * 0.082, z * 0.082) +
    9 * smooth(clamp((z + 20) / 130, 0, 1)) +
    Math.min(18, x * x * 0.00045) +
    outward * 11
  );
}

export const shore = (z) =>
  5140 + 80 * Math.sin(z * 0.006) + 35 * Math.cos(z * 0.017);
export const river = (z) =>
  -2930 + 63 * Math.sin(z * 0.005) + 34 * Math.cos(z * 0.012);
export const bridges = [-3620, -1850, -606, 22, 636, 1850, 3620];
export function height(x, z) {
  const water = x - shore(z);
  if (water > 22) return -9;
  const channel = Math.abs(x - river(z));
  let y = raw(x, z);
  // Blend the high-frequency hills into rolling terrain outside the pass.
  const out = smooth(clamp((Math.hypot(x, z) - 380) / 720, 0, 1));
  y = mix(
    y,
    11 + noise(x * 0.00145, z * 0.0018) * 47 + noise(x * 0.005, z * 0.005) * 6,
    out,
  );
  if (x > 3630)
    y = mix(
      y,
      9 + 7 * noise(x * 0.009, z * 0.007),
      smooth(clamp((x - 3630) / 190, 0, 1)),
    );
  if (channel < 82) y = mix(-4, y, smooth(clamp((channel - 14) / 68, 0, 1)));
  if (water > -110) y = mix(y, -9, smooth(clamp((water + 110) / 132, 0, 1)));
  return y;
}
export function floorAt(x, z) {
  if (Math.abs(x - river(z)) < 52 && bridges.some((a) => Math.abs(z - a) < 6))
    return 5;
  return Math.max(x > shore(z) - 30 ? -1 : -100, height(x, z));
}
export const sectors = [
  { x: -3910, z: 420, name: "Pine Ridge", control: 1 },
  { x: -1910, z: -610, name: "Northwatch", control: -1 },
  { x: 0, z: -115, name: "Ashen Pass", control: 0 },
  { x: 1930, z: 610, name: "Ironworks", control: 1 },
  { x: 3880, z: -455, name: "Port Azure", control: -1 },
];
