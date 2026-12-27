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
export const eastBank = (z) =>
  6910 + 140 * Math.sin(0.0018 * z) + 31 * Math.cos(0.007 * z);
export const river = (z) =>
  -2930 + 63 * Math.sin(z * 0.005) + 34 * Math.cos(z * 0.012);
export const bridges = [-3620, -1850, -606, 22, 636, 1850, 3620];
// Rotated, warped octaves reduce the appearance of a square noise grid on the survey.
function uplands(x, z) {
  const a = x * 0.00094 + noise(x * 0.0014, z * 0.0014) * 0.56;
  const f = z * 0.00094 + noise(x * 0.0016 + 45, z * 0.0016) * 0.55;
  const ridge =
    1 - Math.abs(2 * noise(a * 0.88 + f * 0.48, f * 0.88 - a * 0.48) - 1);
  return (
    ridge ** 3 * 106 +
    noise(a * 2.77 - f * 0.64, f * 2.77 + a * 0.64) * 27 +
    noise(a * 5.2 + f * 4.1, f * 5.2 - a * 4.1) * 11 +
    noise(x * 0.022, z * 0.022) * 2.6
  );
}
export function height(x, z) {
  const water = x - shore(z);
  if (water > 22) {
    const coast = x - eastBank(z);
    if (coast < 0) return -9;
    return mix(-9, 12 + uplands(x, z), smooth(clamp(coast / 185, 0, 1)));
  }
  const channel = Math.abs(x - river(z));
  let y = raw(x, z);
  // Blend the high-frequency hills into rolling terrain outside the pass.
  const out = smooth(clamp((Math.hypot(x, z) - 380) / 720, 0, 1));
  y = mix(
    y,
    11 + noise(x * 0.00145, z * 0.0018) * 47 + noise(x * 0.005, z * 0.005) * 6,
    out,
  );
  const far = smooth(
    clamp((Math.max(Math.abs(x), Math.abs(z)) - 4700) / 2700, 0, 1),
  );
  if (far) y += far * uplands(x, z);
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
  return Math.max(-1, height(x, z));
}
export function surface(b, x, z) {
  const y = soil(b, x, z);
  if (
    Math.abs(x - river(z)) < 58 &&
    b.houses.some(
      (h) => h.kind === "bridge" && h.hp > 0 && Math.abs(h.z - z) < 5.3,
    )
  )
    return 5;
  return Math.max(y, -1);
}
export const sectors = [
  { x: -3910, z: 420, name: "Pine Ridge", control: 1 },
  { x: -1910, z: -610, name: "Northwatch", control: -1 },
  { x: 0, z: -115, name: "Ashen Pass", control: 0 },
  { x: 1930, z: 610, name: "Ironworks", control: 1 },
  { x: 3880, z: -455, name: "Port Azure", control: -1 },
];

export function soil(b, x, z) {
  for (const q of b.trenches || [])
    if (Math.abs(q.x - x) < 2.5 && Math.abs(q.z - z) < 1.1) return q.y - 1.03;
  return height(x, z);
}
export function soldierFloor(b, x, z) {
  const h = surface(b, x, z);
  return h === -1 ? -2.02 : h;
}
