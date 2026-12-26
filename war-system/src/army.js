import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import kit from "../art/kit.glb";
import { height, put, instances } from "./land.js";
import { random } from "./battle.js";
const r = random(998);
export async function models() {
  const { scene } = await new GLTFLoader().parseAsync(
    kit.buffer.slice(kit.byteOffset, kit.byteOffset + kit.byteLength),
    "",
  );
  const models = {};
  for (let [name, id] of [
    ["Bastion", "tank"],
    ["Hammer", "gun"],
    ["Kestrel", "jet"],
    ["Scout", "soldier"],
    ["Stride", "leg"],
  ]) {
    let list = [];
    scene.getObjectByName(name).traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry.clone(),
        color = [];
      const { x, y, z } = scene.getObjectByName(name).scale;
      g.scale(x, y, z);
      for (let i = 0; i < g.attributes.position.count; i++) {
        const c = o.material.color;
        color.push(c.r, c.g, c.b);
      }
      g.deleteAttribute("uv");
      g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
      list.push(g);
    });
    models[id] = mergeGeometries(list);
  }
  // The tank turret is above the engine deck. Split once so it can track independently.
  const tank = models.tank,
    split = [new T.BufferGeometry(), new T.BufferGeometry()];
  for (const key of ["position", "normal", "color"]) {
    const values = [[], []],
      source = tank.attributes[key].array,
      positions = tank.attributes.position.array;
    for (let i = 0; i < positions.length; i += 9) {
      let d = +(
        Math.min(positions[i + 1], positions[i + 4], positions[i + 7]) >=
          1.69 &&
        Math.max(positions[i + 1], positions[i + 4], positions[i + 7]) >= 1.94
      );
      for (let j = i; j < i + 9; j++) values[d].push(source[j]);
    }
    split.forEach((geo, i) =>
      geo.setAttribute(key, new T.Float32BufferAttribute(values[i], 3)),
    );
  }
  [models.tank, models.turret] = split;
  return models;
}
export function village(scene, b) {
  const mat = new T.MeshLambertMaterial();
  const block = instances(scene, new T.BoxGeometry(), mat, 10500, true);
  let n = -1;
  return () => {
    let count = b.houses.filter((h) => h.hp <= 0).length;
    if (count === n) return;
    n = count;
    block.count = 0;
    for (let v of b.houses) {
      const { x, z, floors } = v,
        y = height(x, z);
      const tower = v.kind === "tower",
        w = tower ? 7 : 13,
        l = tower ? 7 : 11,
        h = floors * 3.98,
        wall = tower
          ? 0xcabb9a
          : [0xa99c89, 0xc0a680, 0x938571, 0xd0b899][
              Math.abs(Math.floor(x)) % 4
            ];
      if (v.hp <= 0) {
        const roll = random((x * 7813) | 0);
        for (let i = 0; i < 34; i++)
          put(
            block,
            x + w * (roll() - 0.5),
            y + roll(),
            z + l * (roll() - 0.5),
            1 + roll() * 3,
            1 + roll(),
            1 + roll() * 3,
            i % 3 ? 0x776354 : 0x483833,
            roll() * 5,
            roll(),
            roll(),
          );
        continue;
      }
      put(block, x, y + h / 2 - 1, z, w, h + 2, l, wall);
      for (let j = 0; j < 6; j++)
        put(
          block,
          x,
          y + h + j * w * 0.03,
          z,
          w * (1 - j / 6),
          w * 0.035,
          l,
          wall,
        );
      put(block, x, y + 0.36, z, w + 0.28, 1.1, l + 0.28, 0x736354);
      put(block, x, y + h - 0.26, z, w + 0.32, 0.24, l + 0.32, 0x664634);
      for (let s of [-1, 1]) {
        put(
          block,
          x + s * w * 0.25,
          y + h + w * 0.092,
          z,
          w * 0.61,
          0.55,
          l + 1,
          0x834633,
          0,
          0,
          -s * 0.35,
        );
        for (let j = 0; j < floors; j++) {
          for (let k = -1; k <= 1; k++) {
            put(
              block,
              x + k * w * 0.29,
              y + 2 + j * 4,
              z + s * l * 0.5,
              1.3,
              2,
              0.22,
              0x302d28,
            );
            put(
              block,
              x + k * w * 0.29,
              y + 0.93 + j * 4,
              z + s * l * 0.5,
              1.66,
              0.18,
              0.51,
              0x897d69,
            );
            put(
              block,
              x + k * w * 0.29,
              y + 2 + j * 4,
              z + s * (l * 0.5 + 0.14),
              0.1,
              2,
              0.12,
              0x6c5742,
            );
            put(
              block,
              x + s * w * 0.5,
              y + 2 + j * 4,
              z + k * l * 0.295,
              0.22,
              2,
              1.22,
              0x403834,
            );
          }
        }
      }
      if (!tower)
        put(block, x + w * 0.29, y + h + 1, z - 3, 1, 3.45, 1.09, 0x75513e);
      else put(block, x, y + h + 2.4, z, 1.44, 5, 1.44, 0x503f2e);
    }
    block.instanceMatrix.needsUpdate = block.instanceColor.needsUpdate = true;
  };
}
export function army(scene, b, kit) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true }),
    a = new T.MeshLambertMaterial();
  const body = instances(scene, kit.soldier, mat, 256, true);
  const legs = instances(scene, kit.leg, mat, 512, true);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(32, 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(23, 12, 18, 26);
  ctx.fillRect(24, 36, 6, 27);
  ctx.fillRect(34, 36, 6, 27);
  ctx.fillRect(18, 16, 28, 10);
  ctx.fillRect(38, 18, 20, 3);
  const silhouette = new T.CanvasTexture(canvas);
  const far = new T.BufferGeometry(),
    p = new Float32Array(b.total * 3),
    c = new Float32Array(b.total * 3);
  far.setAttribute("position", new T.BufferAttribute(p, 3));
  far.setAttribute("color", new T.BufferAttribute(c, 3));
  const dots = new T.Points(
    far,
    new T.PointsMaterial({
      size: 3.22,
      map: silhouette,
      alphaTest: 0.2,
      vertexColors: true,
    }),
  );
  dots.frustumCulled = false;
  scene.add(dots);
  const colors = [new T.Color(0x2f3225), new T.Color(0x49372a)];
  const units = new Map(),
    black = new T.MeshLambertMaterial({ color: 0x373230, vertexColors: true });
  function model(v, id) {
    if (!units.has(v)) {
      const o = new T.Mesh(kit[id], mat);
      o.castShadow = true;
      o.receiveShadow = true;
      units.set(v, o);
      scene.add(o);
      if (id === "tank") {
        const turret = new T.Mesh(kit.turret, mat);
        turret.castShadow = turret.receiveShadow = true;
        o.add(turret);
      }
    }
    return units.get(v);
  }
  function soldier(x, y, z, u, i) {
    const moving = Math.hypot(u.x - u.goal.x, u.z - u.goal.z) > 2;
    const a = moving ? Math.sin(b.time * 8 + i) * 0.47 : 0.09;
    const angle = moving
      ? Math.atan2(u.x - u.goal.x, u.z - u.goal.z)
      : u.side
        ? Math.PI
        : 0;
    const tint = u.side ? 0xe8af89 : 0xffffff;
    const h = 0.91 - Math.abs(a) * 0.08;
    put(body, x, y + h, z, 1, 1, 1, tint, angle, -0.077);
    for (let side of [-1, 1])
      put(
        legs,
        x + Math.cos(angle) * side * 0.105,
        y + h,
        z - Math.sin(angle) * side * 0.105,
        1,
        1,
        1,
        tint,
        angle,
        a * side,
        side * 0.048,
      );
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Sphere(new T.Vector3(), 33);
  return (cam) => {
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    const air = [];
    for (let v of b.vehicles) {
      const o = model(v, v.kind);
      o.visible = Math.hypot(v.x - cam.position.x, v.z - cam.position.z) < 1100;
      if (!o.visible) continue;
      const { x, z } = v;
      let yaw = v.kind === "gun" ? (v.aim ?? v.angle) : v.angle;
      let dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      o.position.set(x, height(x, z) + 0.05, z);
      const pitch =
        (height(x - dx * 2, z - dz * 2) - height(x + dx * 2, z + dz * 2)) / 4;
      const roll = (height(x + dz, z - dx) - height(x - dz, z + dx)) / 2;
      o.rotation.set(pitch, yaw, roll + (v.hp <= 0 ? 0.22 : 0), "YXZ");
      if (o.children.length) {
        o.children[0].rotation.y = (v.aim ?? yaw) - yaw;
        if (v.hp <= 0) o.children[0].material = black;
      }
      if (v.hp <= 0) o.material = black;
    }
    for (let [v, o] of units)
      if (v.pass !== undefined && !b.planes.includes(v)) {
        scene.remove(o);
        units.delete(v);
      }
    for (let v of b.planes) {
      const o = model(v, "jet"),
        t = b.time - v.pass,
        dir = v.side ? -1 : 1;
      let x = v.x + dir * t * 87,
        z = v.z + dir * t * 19;
      o.position.set(
        x,
        height(v.x, v.z) + 65 + Math.max(0, Math.abs(t) - 1.7) * 12,
        z,
      );
      o.rotation.set(
        t * 0.028,
        Math.atan2(-dir * 87, -dir * 19),
        0.21 * Math.sin(t),
        "YXZ",
      );
      air.push({ x, z });
    }
    body.count = legs.count = 0;
    let n = 0;
    for (let u of b.units) {
      if (!u.n) continue;
      const cy = height(u.x, u.z);
      bounds.center.set(u.x, cy, u.z);
      if (!frustum.intersectsSphere(bounds)) continue;
      let distance = bounds.center.distanceTo(cam.position);
      let near = distance < 75;
      for (let i = u.i; i < u.i + 100; i++) {
        if (b.hp[i] === 0) continue;
        let x = u.x + b.dx[i],
          z = u.z + b.dz[i],
          y = distance > 750 ? cy : height(x, z);
        if (near && body.count < 256) soldier(x, y, z, u, i);
        else {
          p[n] = x;
          p[n + 1] = y + 1;
          p[n + 2] = z;
          colors[u.side].toArray(c, n);
          n += 3;
        }
      }
    }
    for (let m of [body, legs]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    far.setDrawRange(0, n / 3);
    far.attributes.position.needsUpdate =
      far.attributes.color.needsUpdate = true;
    return air;
  };
}
