import { ducking } from "./city.js";
import { parts, floorFor } from "./shelters.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import kit from "../art/kit.glb";
import { height, put, instances } from "./land.js";
import { random } from "./battle.js";
import { soldierFloor, surface } from "./terrain.js";
export async function models() {
  const { scene } = await new GLTFLoader().parseAsync(
    kit.buffer.slice(kit.byteOffset, kit.byteOffset + kit.byteLength),
    "",
  );
  const models = {};
  for (let [name, id] of [
    ["Bastion", "tank"],
    ["Wayfarer", "truck"],
    ["Hammer", "gun"],
    ["Kestrel", "jet"],
    ["Scout", "soldier"],
    ["Stride", "leg"],
    ["Rook", "apc"],
    ["Heron", "heli"],
    ["Rotor", "rotor"],
    ["Tempest", "ship"],
    ["Eclipse", "bomber"],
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
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 worldBrick;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nworldBrick=(instanceMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      "varying vec3 worldBrick;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec2 brick=vec2(worldBrick.x+worldBrick.z,worldBrick.y);
    vec2 cell=floor(brick*vec2(1.1,2.1));
    float v=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.);
    float mortar=smoothstep(.96,1.,fract(brick.y*2.1));
    float grit=fract(sin(dot(floor(brick*27.),vec2(27.2,34.8)))*3189.);
    diffuseColor.rgb*=.74+v*.18+grit*.14-mortar*.14;`,
      );
  };
  const block = instances(scene, new T.BoxGeometry(), mat, 70000, true);
  let n = -1;
  return () => {
    let count = b.damage;
    if (count === n) return;
    n = count;
    block.count = 0;
    for (let { x, y, z } of b.trenches) {
      put(block, x, y - 1.18, z, 5.2, 0.3, 2.4, 0x584535);
      for (const k of [-1, 1]) {
        put(block, x + k * 2.54, y - 0.62, z, 0.14, 2.6, 2.45, 0x584535);
        put(block, x, y - 0.62, z + k * 1.15, 5.1, 2.6, 0.16, 0x725337);
      }
    }
    for (let v of b.houses) {
      const floors = v.remaining ?? v.floors;
      const { x, z } = v,
        y = height(x, z);
      if (v.kind === "bridge") {
        for (let j = -7; j <= 7; j++) {
          if (v.hp <= 0 && Math.abs(j) < 4) continue;
          let h = 4.55 - 0.085 * Math.max(0, Math.abs(j) - 3) ** 2;
          put(block, x + j * 8, h, z, 8.1, 1.1, 11, 0x585954);
          if (j % 2 === 0) put(block, x + j * 8, h - 4, z, 2, 8, 9, 0x787b7a);
          for (let a of [-1, 1])
            put(block, x + j * 8, h + 1, z + a * 5.5, 8, 0.98, 0.45, 0x777c7e);
        }
        continue;
      }
      if (v.kind === "wall" && v.hp > 0) {
        for (let j = -4; j <= 4; j++)
          put(
            block,
            x + j * 2,
            y + 1,
            z,
            1.98,
            2.6,
            0.85,
            v.hp > v.max * 0.55 ? 0x8b856f : 0x62574b,
          );
        continue;
      }
      if (v.kind === "hospital" && v.hp > 0) {
        put(block, x, y + 1.2, z, 13, 4.7, 11, 0xd7d1b9);
        put(block, x, y + 3.7, z, 13.3, 0.45, 11.4, 0x35575b);
        for (const side of [-1, 1]) {
          put(block, x, y + 1.7, z + side * 5.55, 9, 1.6, 0.2, 0x356c71);
          put(block, x, y + 1.7, z + side * 5.7, 1.8, 2.5, 0.24, 0xf1ecd6);
        }
        put(block, x, y + 4, z, 6, 0.2, 1.6, 0xa8f5e0);
        put(block, x, y + 4, z, 1.6, 0.2, 6, 0xa8f5e0);
        continue;
      }
      if (v.kind === "base" && v.hp > 0) {
        put(block, x, y + 2, z, 20, 5.4, 13, 0x626653);
        put(block, x, y + 5, z, 12, 2, 8, 0x363e3f);
        put(block, x, y + 12, z, 0.26, 24, 0.26, 0x494a46);
        for (let j = -1; j <= 1; j++)
          put(block, x + j * 6, y + 2, z + 6.55, 4, 3, 0.1, 0x222928);
        continue;
      }
      if (v.kind === "arcade") {
        put(
          block,
          x,
          y + (v.hp > 0 ? 1.3 : 0),
          z,
          0.92,
          v.hp > 0 ? 4.8 : 0.44,
          9.5,
          0xa69e89,
        );
        if (v.hp > 0) put(block, x, y + 3.68, z, 6.1, 0.35, 10, 0x696453);
        continue;
      }
      if (v.kind === "barrier") {
        const high = v.hp > 0;
        put(
          block,
          x,
          y + (high ? 0.29 : 0),
          z,
          5.2,
          high ? 1.85 : 0.3,
          1.1,
          0x827b6c,
        );
        if (high)
          for (let k = -2; k <= 2; k++)
            put(block, x + k, y + 1.12, z, 0.62, 0.24, 1.12, 0xddaa52);
        continue;
      }
      if (v.deck != null && v.hp > 0) {
        parts(v, (...p) => put(block, ...p));
        for (const k of [-1, 1])
          put(
            block,
            x + 4.67,
            v.deck + (floors * 4 + 1) / 2,
            z + k * 0.49,
            0.085,
            floors * 4 + 1,
            0.085,
            0xffbc43,
          );
        for (let k = 1; k < floors * 12.5 + 2; k++)
          put(block, x + 4.67, v.deck + k * 0.32, z, 0.09, 0.067, 1, 0xffbc43);
        continue;
      }
      if (v.kind === "urban" && v.hp >= v.max * 0.68) {
        const h = 3.98 * floors,
          skin = [0xc1b8a6, 0x907669, 0xad9c87, 0x818986, 0xc4a67e][
            Math.abs(x + z * 7) % 5
          ];
        put(block, x, y + h / 2 - 1, z, 13, h + 2, 11, skin);
        put(block, x, y + h, z, 13.35, 0.45, 11.4, 0x76726a);
        put(block, x + 2, y + h + 0.8, z - 1, 4, 1.4, 3, 0x82786d);
        for (let j = 0; j < floors; j++) {
          const fy = y + 2.3 + 3.98 * j;
          put(block, x, fy, z, 13.08, 1.6, 11.08, 0x364449);
          put(block, x, fy - 0.88, z, 13.38, 0.19, 11.38, 0x999286);
        }
        for (let k = -2; k <= 2; k++)
          put(block, x + k * 3, y + h / 2, z, k % 2 ? 0.26 : 1, h, 11.18, skin);
        for (let k = -1; k <= 1; k++)
          put(block, x, y + h / 2, z + k * 4.91, 13.19, h, 1.32, skin);
        for (let j of [-1, 1]) {
          put(block, x, y + 1.43, z + j * 5.61, 1.9, 3, 0.18, 0x302e29);
          put(
            block,
            x,
            y + 3.04,
            z + j * 6.05,
            4,
            0.18,
            1.45,
            x % 3 ? 0x605e4a : 0x8b4f38,
          );
        }
        continue;
      }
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
      if (v.hp < v.max * 0.68) {
        for (let j = -2; j <= 2; j++) {
          const hh = h * (j === 1 ? 0.33 : j === 2 ? 0.54 : 0.91);
          put(
            block,
            x + (j * w) / 5,
            y + hh / 2 - 1,
            z,
            w / 5,
            hh + 2,
            l,
            j === 0 ? 0x554e44 : 0x81715f,
          );
          put(
            block,
            x + (j * w) / 5,
            y + hh,
            z,
            w / 5,
            0.41,
            l,
            0x453830,
            0,
            0,
            0.12 * j,
          );
        }
        for (let j = 0; j < 9; j++)
          put(
            block,
            x + Math.sin(j * 8) * w * 0.48,
            y + 0.35,
            z + l * 0.57,
            1.15,
            0.94,
            0.95,
            0x675f51,
            j,
            j,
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
  // Second geometry tier keeps medium-distance infantry three dimensional.
  function part(g, col, x, y, z) {
    const v = g.toNonIndexed().translate(x, y, z),
      colors = [];
    for (let i = 0; i < v.attributes.position.count; i++)
      new T.Color(col).toArray(colors, i * 3);
    v.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    return v;
  }
  const mid = instances(
    scene,
    mergeGeometries([
      part(new T.CylinderGeometry(0.25, 0.21, 0.64, 6), 0x55533c, 0, 0.31, 0),
      part(new T.SphereGeometry(0.152, 6, 4), 0x3d4534, 0, 0.721, -0.07),
      part(new T.BoxGeometry(0.43, 0.47, 0.19), 0x353933, 0, 0.32, 0.19),
      part(new T.BoxGeometry(0.13, 0.12, 0.73), 0x1b201e, 0.1, 0.44, -0.45),
    ]),
    mat,
    1800,
  );
  const strides = instances(
    scene,
    part(new T.CylinderGeometry(0.105, 0.08, 0.88, 5), 0x34352c, 0, -0.44, 0),
    mat,
    3600,
  );
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 32;
  const sc = shadowCanvas.getContext("2d"),
    gradient = sc.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, "#000a");
  gradient.addColorStop(1, "#0000");
  sc.fillStyle = gradient;
  sc.fillRect(0, 0, 32, 32);
  const groundShadows = instances(
    scene,
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
    2160,
  );
  const close = [];
  const pos = new T.Vector3();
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
    p = new Float32Array(50000 * 3),
    c = new Float32Array(50000 * 3);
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
      const o = new T.Mesh(kit[id === "ambulance" ? "apc" : id], mat);
      if (id === "ambulance") {
        for (const [w, d, c, h] of [
          [3.1, 4.4, 0xe8e9df, 2.3],
          [2, 0.5, 0x058272, 2.8],
          [0.5, 2, 0x058272, 2.8],
        ]) {
          const q = new T.Mesh(
            new T.BoxGeometry(w, h === 2.3 ? 0.87 : 0.14, d),
            new T.MeshLambertMaterial({ color: c }),
          );
          q.position.y = h;
          o.add(q);
        }
      }
      o.castShadow = true;
      o.receiveShadow = true;
      units.set(v, o);
      scene.add(o);
      if (id === "heli") {
        const rotor = new T.Mesh(kit.rotor, mat);
        rotor.position.y = 4.55;
        o.add(rotor);
      }
      if (id === "tank") {
        const turret = new T.Mesh(kit.turret, mat);
        turret.castShadow = turret.receiveShadow = true;
        o.add(turret);
      }
    }
    return units.get(v);
  }
  const tags = instances(
    scene,
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0x65eaff }),
    500,
    false,
  );
  const aidTags = instances(
    scene,
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0x8bffb2 }),
    400,
  );
  function soldier(x, y, z, u, i, detailed) {
    if (
      b.player &&
      !u.side &&
      Math.hypot(x - b.player.x, z - b.player.z) < 68 &&
      tags.count < 500
    ) {
      const r = Math.min(
        0.105,
        0.022 + Math.hypot(b.player.x - x, b.player.z - z) * 0.004,
      );
      if (i % 25 === 9 && aidTags.count < 398) {
        put(aidTags, x, y + 2.23, z, r * 3.6, r, r, null);
        put(aidTags, x, y + 2.23, z, r, r * 3.6, r, null);
        put(aidTags, x, y + 2.23, z, r, r, r * 3.6, null);
      } else put(tags, x, y + 2.26, z, r, r * 1.2, r, null);
    }
    const local = b.local.get(i);
    const torso = detailed ? body : mid,
      thigh = detailed ? legs : strides;
    put(groundShadows, x, y + 0.085, z, 1.32, 1.76, 1, null, 0, -Math.PI / 2);
    const moving = local
      ? Math.hypot(local.x - local.px, local.z - local.pz) > 0.075
      : Math.hypot(u.x - (u.steer || u.goal).x, u.z - (u.steer || u.goal).z) >
        2;
    const duck = ducking(b, u, i);
    const a = local?.climbing
      ? Math.sin(b.time * 9) * 0.68
      : moving
        ? Math.sin(b.time * (7.1 + (i % 5) * 0.32) + i) * (duck ? 0.24 : 0.47)
        : 0.09;
    const angle =
      local?.cool > b.time
        ? local.face
        : local && Math.hypot(local.px - local.x, local.pz - local.z) > 0.07
          ? Math.atan2(local.px - local.x, local.pz - local.z)
          : moving
            ? Math.atan2(
                u.x - (u.steer || u.goal).x,
                u.z - (u.steer || u.goal).z,
              )
            : u.side
              ? Math.PI
              : 0;
    const tint = u.side
      ? 0xe8af89
      : u.role === "sniper"
        ? 0x93ac80
        : u.role === "special"
          ? 0x98a3ab
          : 0xffffff;
    const h = (duck ? 0.62 : 0.91) - Math.abs(a) * 0.08;
    put(
      torso,
      x,
      y + h,
      z,
      1,
      1,
      1,
      tint,
      angle + ((i % 7) - 3) * 0.046,
      local?.stunned > b.time
        ? -0.58
        : local?.climbing
          ? -0.2
          : duck
            ? -0.33
            : -0.077,
    );
    for (let side of [-1, 1])
      put(
        thigh,
        x + Math.cos(angle) * side * 0.105,
        y + h,
        z - Math.sin(angle) * side * 0.105,
        1,
        duck ? 0.68 : 1,
        1,
        tint,
        angle,
        a * side,
        side * 0.048,
      );
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Sphere(new T.Vector3(), 245);
  return (cam) => {
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    const air = [];
    for (let v of b.vehicles) {
      const o = model(v, v.kind);
      o.visible =
        !v.parked &&
        Math.hypot(v.x - cam.position.x, v.z - cam.position.z) < 1100;
      if (!o.visible) continue;
      const { x, z } = v;
      let yaw = v.kind === "gun" ? (v.aim ?? v.angle) : v.angle;
      let dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      o.position.set(
        x,
        v.kind === "ship"
          ? -1
          : v.alt
            ? Math.max(-1, height(x, z)) + v.alt
            : surface(b, x, z) + 0.05,
        z,
      );
      const pitch =
        (height(x - dx * 2, z - dz * 2) - height(x + dx * 2, z + dz * 2)) / 4;
      const roll = (height(x + dz, z - dx) - height(x - dz, z + dx)) / 2;
      o.rotation.set(pitch, yaw, roll + (v.hp <= 0 ? 0.22 : 0), "YXZ");
      if (v.alt || v.kind === "ship")
        o.rotation.set(
          v.crashing ? -0.4 : 0,
          yaw,
          v.crashing ? b.time * 5 : Math.sin(b.time) * 0.026,
          "YXZ",
        );
      if (v.kind === "heli") o.children[0].rotation.y = b.time * 25;
      else if (v.kind === "tank" && o.children.length) {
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
      const o = model(v, v.kind),
        t = b.time - v.pass,
        dir = v.side ? -1 : 1;
      let x = v.x + dir * t * 87,
        z = v.z + dir * t * 19;
      o.visible = t >= -11 && v.hp > 0;
      if (!o.visible) continue;
      o.position.set(
        x,
        height(x, z) + 65 + Math.max(0, Math.abs(t) - 1.7) * 12,
        z,
      );
      o.rotation.set(
        t * 0.028,
        Math.atan2(-dir * 87, -dir * 19),
        0.21 * Math.sin(t),
        "YXZ",
      );
      air.push({ x, z, y: o.position.y, source: v });
    }
    tags.instanceMatrix.needsUpdate = true;
    tags.count = aidTags.count = 0;
    aidTags.instanceMatrix.needsUpdate = true;
    groundShadows.count =
      body.count =
      legs.count =
      mid.count =
      strides.count =
      close.length =
        0;
    let n = 0;
    const pt = {};
    for (let u of b.units) {
      if (!u.n || u.duty !== "field") continue;
      if (
        (u.x - cam.position.x) ** 2 + (u.z - cam.position.z) ** 2 >
        (1420 + cam.position.y * 3) ** 2
      )
        continue;
      const cy = height(u.x, u.z);
      bounds.center.set(u.x, cy, u.z);
      if (!frustum.intersectsSphere(bounds)) continue;
      let distance = bounds.center.distanceTo(cam.position);
      const zoom = b.player ? 1 : b.drone.zoom;
      const detailRadius = b.player ? 185 : Math.min(680, 375 * zoom);
      let near = distance < detailRadius + 245;
      for (let i = u.i; i < u.i + 100; i++) {
        if (b.riding[i] != null || b.hp[i] === 0 || b.inCare[i] === 2) continue;
        b.position(u, i, pt);
        const { x, z } = pt,
          y = b.local.has(i)
            ? floorFor(b, b.local.get(i), x, z)
            : soldierFloor(b, x, z);
        const d2 =
          (x - cam.position.x) ** 2 +
          (z - cam.position.z) ** 2 +
          (cam.position.y - y) ** 2;
        if (near && d2 < detailRadius ** 2) {
          if (d2 < 1.8 || !frustum.containsPoint(pos.set(x, y + 1, z)))
            continue;
          close.push({ x, y, z, u, i, d2 });
        } else {
          p[n] = x;
          p[n + 1] = y + 1;
          p[n + 2] = z;
          colors[u.side].toArray(c, n);
          n += 3;
        }
      }
    }
    close.sort((a, b) => a.d2 - b.d2);
    for (const { x, y, z, u, i, d2 } of close) {
      const detailed =
        d2 < (b.player ? 52 : b.drone.zoom * 91) ** 2 && body.count < 180;
      if (detailed || mid.count < 1800) soldier(x, y, z, u, i, detailed);
      else {
        p[n] = x;
        p[n + 1] = y + 1;
        p[n + 2] = z;
        colors[u.side].toArray(c, n);
        n += 3;
      }
    }
    for (let m of [body, legs, mid, strides, groundShadows]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    far.setDrawRange(0, n / 3);
    far.attributes.position.needsUpdate =
      far.attributes.color.needsUpdate = true;
    return air;
  };
}
