// Deterministic terrain tiles. Only the neighborhood of the camera stays resident.
import * as T from "three";
import { height, noise, random, road, river } from "./terrain.js";
const detailLevel = (alt) =>
  alt > 1900 ? 4 : alt > 550 ? 2 : alt > 200 ? 1 : 0;
export function tilesAt(x, z, alt = 0) {
  const level = detailLevel(alt);
  const side = 512 * 2 ** level;
  const i = Math.round(x / side),
    j = Math.round(z / side),
    result = [];
  for (let a = i - 4; a <= i + 4; a++)
    for (let f = j - 4; f <= j + 4; f++) {
      const d = Math.max(Math.abs(a * side - x), Math.abs(f * side - z)) / side;
      const n =
        d < 0.9 ? (level === 0 ? 192 : 96) : d < 1.6 ? 64 : d < 2.75 ? 32 : 16;
      result.push({
        key: [level, a, f, n].join("/"),
        x: a * side,
        z: f * side,
        side,
        n,
        a,
        f,
      });
    }
  return result;
}
function build(tile, material, scars) {
  const { x, z, side, n } = tile,
    step = side / n;
  // Duplicate the outside row on each side to hide differences between detail levels.
  const g = new T.PlaneGeometry(side, side, n + 2, n + 2);
  const pos = g.attributes.position,
    colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const shade = new T.Color(),
    sand = new T.Color(0xb19a63),
    green = new T.Color(0x53653e);
  const base = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const a = (i % (n + 3)) - 1,
      b = Math.floor(i / (n + 3)) - 1;
    const u = (Math.max(0, Math.min(n, a)) - n / 2) * step,
      v = (Math.max(0, Math.min(n, b)) - n / 2) * step;
    const wx = x + u,
      wz = z + v;
    base[i] = height(wx, wz) - (a < 0 || b < 0 || a > n || b > n ? 100 : 0);
    pos.setXYZ(i, u, base[i], v);
    shade
      .setHex(0x635840)
      .lerp(sand, noise(wx * 0.034, wz * 0.034))
      .lerp(green, noise(wx * 0.009, wz * 0.009) * 0.84);
    colors.setXYZ(i, shade.r, shade.g, shade.b);
  }
  g.setAttribute("color", colors);
  function crater(e) {
    const dx = e.x - x,
      dz = e.z - z,
      r = e.r * 0.52;
    if (Math.abs(dx) > side / 2 + r || Math.abs(dz) > side / 2 + r || n < 32)
      return;
    for (
      let j = Math.max(0, Math.floor((dz - r) / step + n / 2));
      j <= Math.min(n, (dz + r) / step + n / 2);
      j++
    ) {
      for (
        let k = Math.max(0, Math.floor((dx - r) / step + n / 2));
        k <= Math.min(n, (dx + r) / step + n / 2);
        k++
      ) {
        const id = (j + 1) * (n + 3) + k + 1,
          t = ((pos.getX(id) - dx) ** 2 + (pos.getZ(id) - dz) ** 2) / (r * r);
        if (t >= 1) continue;
        pos.setY(
          id,
          Math.min(
            pos.getY(id),
            base[id] - Math.min(1.5, e.r * 0.073) * (1 - t) ** 2,
          ),
        );
        colors.setXYZ(id, 0.083, 0.053, 0.032);
      }
    }
    pos.needsUpdate = colors.needsUpdate = true;
  }
  for (const e of scars) if (e.cut) crater(e);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.position.set(x, 0, z);
  mesh.receiveShadow = true;
  return { mesh, crater };
}
// Reuse one grass tuft. Re-seed small local patches as the camera moves.
function tuft() {
  const points = [],
    colors = [],
    rng = random(131);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4,
      x = Math.cos(a) * rng() * 0.23,
      z = Math.sin(a) * rng() * 0.23,
      w = 0.008 + rng() * 0.014;
    points.push(
      x - w,
      0,
      z - w,
      x + w,
      0,
      z + w,
      x * 1.65,
      0.19 + rng() * 0.27,
      z * 1.65,
    );
    colors.push(0.19, 0.17, 0.12, 0.31, 0.28, 0.15, 1, 0.92, 0.59);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
export function frontier(scene, material, b, needles = null, normalMap = null) {
  const terrain = new T.Group(),
    tiles = new Map();
  scene.add(terrain);
  const water = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshPhongMaterial({
      color: 0x21576d,
      shininess: 85,
      specular: 0x80969a,
    }),
  );
  // World-space ripples keep their phase when the water plane follows the camera.
  const rippleTime = { value: 0 };
  if (normalMap)
    water.material.onBeforeCompile = (s) => {
      s.uniforms.seaNoise = { value: normalMap };
      s.uniforms.rippleTime = rippleTime;
      s.vertexShader =
        "varying vec2 seaCoord;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n seaCoord=(modelMatrix*vec4(position,1.)).xz;",
        );
      s.fragmentShader =
        "varying vec2 seaCoord;uniform sampler2D seaNoise;uniform float rippleTime;\n" +
        s.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `
      vec2 a=texture2D(seaNoise,seaCoord*vec2(.0018,.008)+vec2(.0014,.002)*rippleTime).rg;
      vec2 b=texture2D(seaNoise,seaCoord*vec2(.004,.002)-vec2(.0019,.001)*rippleTime).rg;
      normal=normalize(normal+mat3(viewMatrix)*vec3((a.x+b.x-1.)*.23,0.,(a.y+b.y-1.)*.19));
      float fresnel=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.53,.59),fresnel*.66);
    `,
        );
    };
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  const pines = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      map: needles,
      alphaTest: 0.36,
      alphaToCoverage: true,
    }),
    24000,
  );
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.7, 1, 1, 6),
    new T.MeshLambertMaterial({ color: 0x503b2e }),
    8000,
  );
  const stone = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial(),
    1800,
  );
  const grass = new T.InstancedMesh(
    tuft(),
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      emissive: 0x2f2916,
    }),
    9000,
  );
  for (const mesh of [pines, trunk, stone, grass]) {
    mesh.frustumCulled = false;
    mesh.castShadow = mesh !== grass;
    mesh.receiveShadow = true;
    mesh.count = 0;
    scene.add(mesh);
  }
  const obj = new T.Object3D(),
    color = new T.Color();
  function place(mesh, x, y, z, w, h, d, angle, tint) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.y = angle;
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    if (tint) mesh.setColorAt(mesh.count, tint);
    mesh.count++;
  }
  function mark(mesh) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  function scatter(spec) {
    pines.count = trunk.count = stone.count = 0;
    for (const tile of spec) {
      if (tile.side !== 512 || tile.n < 32) continue;
      const rng = random(Math.imul(tile.a, 340573) + Math.imul(tile.f, 71429));
      for (let i = 0; i < 245; i++) {
        const x = tile.x + (rng() - 0.5) * 512,
          z = tile.z + (rng() - 0.5) * 512;
        if (
          Math.max(Math.abs(x), Math.abs(z)) < 4900 ||
          Math.abs(x - river(z)) < 40 ||
          Math.abs(x - road(z)) < 8 ||
          Math.abs(z + 109) < 16
        )
          continue;
        const y = height(x, z);
        if (y < 1) continue;
        const tree =
          noise(x * 0.006, z * 0.006) + noise(x * 0.019, z * 0.019) * 0.32 >
          0.64;
        if (!tree) {
          if (rng() > 0.25) continue;
          const h = 0.3 + rng() ** 3 * 5;
          place(
            stone,
            x,
            y - h * 0.12,
            z,
            h,
            h * 0.65,
            h * 1.2,
            rng() * 6,
            color.setHex(0x756955).multiplyScalar(0.6 + rng() * 0.7),
          );
          continue;
        }
        const h = 6 + rng() * 15,
          w = h * (0.44 + rng() * 0.21),
          angle = rng() * 6;
        place(
          trunk,
          x,
          y + h * 0.26 - 0.5,
          z,
          h * 0.017,
          h * 0.78,
          h * 0.017,
          angle,
        );
        color
          .setHex(rng() < 0.27 ? 0x61683b : 0x435536)
          .multiplyScalar(0.66 + rng() * 0.84);
        for (let j = 0; j < 3; j++)
          place(
            pines,
            x,
            y + h * 0.54,
            z,
            w,
            h * 0.94,
            1,
            angle + (j * Math.PI) / 3,
            color,
          );
      }
    }
    for (const mesh of [pines, trunk, stone]) mark(mesh);
  }
  let lastGrass = "";
  function meadow(x, z, alt) {
    const ix = Math.round(x / 16),
      iz = Math.round(z / 16),
      stamp = ix + "/" + iz;
    if (alt > 23 || Math.max(Math.abs(x), Math.abs(z)) < 4720) {
      grass.count = 0;
      lastGrass = "";
      return;
    }
    if (lastGrass === stamp) return;
    lastGrass = stamp;
    grass.count = 0;
    for (let i = ix - 3; i <= ix + 3; i++)
      for (let j = iz - 3; j <= iz + 3; j++) {
        const rng = random(Math.imul(i, 18457) + Math.imul(j, 197321));
        for (let k = 0; k < 170; k++) {
          const a = (i + rng() - 0.5) * 16,
            f = (j + rng() - 0.5) * 16;
          const y = height(a, f);
          if (
            y < 0 ||
            Math.abs(a - road(f)) < 5 ||
            Math.abs(f + 109 + 11 * Math.sin(a * 0.025)) < 4
          )
            continue;
          const h = (0.64 + rng() * 0.6) * (0.36 + noise(a * 0.12, f * 0.12));
          place(
            grass,
            a,
            y - 0.048,
            f,
            h * 1.06,
            h,
            h * 1.06,
            rng() * 6,
            color.setHex(0xaba76e).multiplyScalar(0.56 + rng() * 0.75),
          );
        }
      }
    mark(grass);
  }
  let last = "";
  function update(x, z, alt) {
    rippleTime.value = b.time || 0;
    meadow(x, z, alt);
    const stamp = [
      Math.floor(x / 64),
      Math.floor(z / 64),
      detailLevel(alt),
    ].join("/");
    if (stamp === last) return;
    last = stamp;
    const spec = tilesAt(x, z, alt),
      keys = new Set(spec.map((q) => q.key));
    if (tiles.size === keys.size && spec.every((t) => tiles.has(t.key))) return;
    for (const [key, t] of tiles)
      if (!keys.has(key)) {
        terrain.remove(t.mesh);
        t.mesh.geometry.dispose();
        tiles.delete(key);
      }
    for (const tile of spec)
      if (!tiles.has(tile.key)) {
        const t = build(tile, material, b.scars);
        tiles.set(tile.key, t);
        terrain.add(t.mesh);
      }
    const c = spec[40];
    water.position.set(c.x, -1, c.z);
    water.scale.setScalar(c.side * 9);
    scatter(spec);
  }
  return {
    terrain,
    update,
    crater(e) {
      for (const t of tiles.values()) t.crater(e);
    },
  };
}
