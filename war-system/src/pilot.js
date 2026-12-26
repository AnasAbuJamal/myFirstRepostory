import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { floorAt, height, shore, clamp, river, bridges } from "./terrain.js";
const names = {
  foot: "Infantry",
  tank: "Bastion",
  apc: "Rook",
  heli: "Heron",
  jet: "Kestrel",
  ship: "Tempest",
};
export function pilot(b, cam, scene, notice) {
  let unit = null,
    facing = 0,
    next = 0,
    recoil = 0,
    hits = 0;
  const gun = new T.Group();
  function shape(x, y, z, w, h, d, color) {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.006),
      new T.MeshStandardMaterial({ color, roughness: 0.57, metalness: 0.32 }),
    );
    m.position.set(x, y, z);
    gun.add(m);
  }
  shape(0, 0, -0.52, 0.112, 0.135, 0.52, 0x303739);
  shape(0, -0.071, -0.56, 0.07, 0.21, 0.13, 0x282b28);
  shape(0, 0.075, -0.55, 0.068, 0.03, 0.43, 0x13191b);
  for (let j = 0; j < 12; j++)
    shape(0, 0.092, -0.4 - 0.03 * j, 0.078, 0.012, 0.018, 0x1b2022);
  shape(0, 0.01, -0.84, 0.055, 0.05, 0.29, 0x22272b);
  shape(0, 0.065, -0.82, 0.02, 0.083, 0.02, 0x12171a);
  for (let s of [-1, 1]) {
    shape(0.041 * s, 0.14, -0.5, 0.012, 0.097, 0.064, 0x333738);
    shape(0.055 * s, 0.028, -0.49, 0.016, 0.04, 0.24, 0x56574e);
    for (let j = 0; j < 4; j++)
      shape(0.056 * s, 0.012, -0.62 - j * 0.038, 0.012, 0.042, 0.027, 0x171917);
  }
  shape(0, 0.188, -0.5, 0.085, 0.012, 0.068, 0x383c3d);
  shape(0, 0.14, -0.53, 0.004, 0.004, 0.004, 0xff6633);
  shape(-0.051, -0.036, -0.53, 0.016, 0.033, 0.122, 0x151a19);
  for (let i = 0; i < 4; i++)
    shape(-0.035, -0.03, -0.64 - i * 0.028, 0.113, 0.037, 0.024, 0x505345);
  shape(-0.052, -0.066, -0.67, 0.056, 0.114, 0.133, 0x554938);
  shape(-0.106, -0.154, -0.55, 0.124, 0.13, 0.29, 0x464d35);
  const flash = new T.PointLight(0xff952a, 0, 3);
  flash.position.set(0, 0.04, -1.1);
  gun.add(flash);
  cam.add(gun);
  scene.add(cam);
  gun.visible = false;
  function leave() {
    if (unit) unit.player = false;
    b.player = null;
    unit = null;
    gun.visible = false;
  }
  function enter(kind, p) {
    leave();
    let x = p.x + 5,
      z = p.z + 155;
    if (kind === "foot") {
      unit = b.player = {
        x,
        z,
        kind,
        hp: 100,
        ammo: 30,
        fuel: 100,
        alt: 0,
        angle: 0,
        player: true,
      };
    } else {
      unit = b.vehicles
        .filter((v) => v.kind === kind && !v.side && v.hp > 0)
        .sort(
          (a, c) => Math.hypot(a.x - x, a.z - z) - Math.hypot(c.x - x, c.z - z),
        )[0];
      if (!unit)
        unit = b.vehicle(0, kind, kind === "ship" ? 1480 : x, z, { x, z });
      unit.player = true;
      unit.ammo = Math.max(unit.ammo, 10);
      unit.fuel = Math.max(50, unit.fuel);
      if (kind === "jet") {
        unit.alt = 115;
        unit.angle = 0;
      }
    }
    facing = unit.angle;
    next = b.time;
    gun.visible = kind === "foot";
    return {
      yaw: facing,
      pitch: kind === "foot" ? 0.04 : kind === "jet" ? 0.27 : 0.19,
    };
  }
  function move(dt, keys, yaw, pitch) {
    if (!unit) return;
    if (unit.hp <= 0) {
      leave();
      notice("Unit lost · deploy again");
      return null;
    }
    const v = unit,
      foot = v.kind === "foot",
      jet = v.kind === "jet";
    let f = +keys.has("w") - keys.has("s"),
      side = +keys.has("d") - keys.has("a");
    if (foot) facing = yaw;
    else facing -= side * dt * (jet ? 0.85 : 1.45);
    let speed = foot
      ? keys.has("shift")
        ? 8
        : 4
      : { tank: 14, apc: 22, jet: 83, heli: 42, ship: 19 }[v.kind];
    if (jet) f = 0.68 + f * 0.3;
    if (!v.fuel) f = 0;
    if (v.alt)
      v.alt = clamp(v.alt + (+keys.has("e") - keys.has("q")) * dt * 34, 6, 420);
    const cruise = f * speed * dt,
      strafe = foot ? side * dt * speed : 0;
    const x = clamp(
      v.x - Math.sin(facing) * cruise + Math.cos(facing) * strafe,
      -2400,
      2400,
    );
    const z = clamp(
      v.z - Math.cos(facing) * cruise - Math.sin(facing) * strafe,
      -2400,
      2400,
    );
    const onBridge = bridges.some(
      (t) =>
        Math.abs(t - z) < 5 &&
        b.houses.some((h) => h.kind === "bridge" && h.z === t && h.hp > 0),
    );
    const blocked =
      !v.alt &&
      v.kind !== "ship" &&
      (x > shore(z) - 45 ||
        (Math.abs(x - river(z)) < 22 && !onBridge) ||
        b.houses.some(
          (h) =>
            h.hp > 0 &&
            h.kind !== "bridge" &&
            Math.abs(h.x - x) < 6 &&
            Math.abs(h.z - z) < (h.kind === "wall" ? 1 : 6),
        ));
    if (!blocked) {
      v.x = v.kind === "ship" ? Math.max(shore(z) + 30, x) : x;
      v.z = z;
    }
    if (!foot) v.fuel = Math.max(0, v.fuel - Math.abs(cruise) * 0.007);
    if (foot && keys.has("r") && v.ammo < 30) {
      v.ammo = 30;
      next = b.time + 1.1;
    }
    v.angle = facing;
    v.aim = yaw;
    recoil *= Math.exp(-dt * 12);
    gun.position.set(
      0.215,
      -0.239 +
        recoil * 0.014 +
        Math.sin(b.time * 9) * Math.min(0.006, Math.abs(cruise) * 0.1),
      recoil * 0.052,
    );
    gun.rotation.set(recoil * 0.068, 0.189, 0);
    flash.intensity = recoil * 2;
    const behind = foot
      ? 0
      : jet
        ? 35
        : v.kind === "ship"
          ? 63
          : v.alt
            ? 22
            : 13;
    const px = v.x + Math.sin(yaw) * behind,
      pz = v.z + Math.cos(yaw) * behind;
    let y =
      (v.kind === "ship" ? -1 : floorAt(v.x, v.z)) +
      v.alt +
      (foot ? 1.74 : behind * 0.39 + 1.1);
    return {
      x: px,
      z: pz,
      y: Math.max(y, floorAt(px, pz) + 1.5),
      yaw: foot ? yaw : yaw - side * dt * (jet ? 0.85 : 1.45),
      pitch,
    };
  }
  function shoot(target) {
    if (!unit || b.time < next || b.truce > b.time) return;
    const v = unit;
    if (!v.ammo) {
      notice(v.kind === "foot" ? "R to reload" : "Call resupply nearby");
      return;
    }
    const dir = new T.Vector3();
    cam.getWorldDirection(dir);
    if (v.kind === "foot") {
      let d = 290,
        hit = null,
        index = -1,
        pt = {};
      const test = (x, y, z, r) => {
        const a = x - v.x,
          f = y - cam.position.y,
          l = z - v.z,
          t = a * dir.x + f * dir.y + l * dir.z;
        if (t < 0 || t > d) return false;
        if (
          (a - dir.x * t) ** 2 + (f - dir.y * t) ** 2 + (l - dir.z * t) ** 2 >
          r * r
        )
          return false;
        d = t;
        return true;
      };
      for (const u of b.units)
        if (u.side && u.n && Math.hypot(u.x - v.x, u.z - v.z) < 390) {
          for (let j = u.i; j < u.i + 100; j++)
            if (b.hp[j]) {
              b.position(u, j, pt);
              if (test(pt.x, height(pt.x, pt.z) + 1.15, pt.z, 1)) {
                hit = u;
                index = j;
              }
            }
        }
      for (const obj of b.vehicles)
        if (
          obj.side &&
          obj.hp > 0 &&
          test(obj.x, height(obj.x, obj.z) + obj.alt + 1.8, obj.z, 2.7)
        ) {
          hit = obj;
          index = -1;
        }
      if (hit) {
        if (index < 0) b.damageObject(hit, 14);
        else b.hurt(hit, index, 55);
        hits++;
        notice("Hit confirmed");
      }
      b.emit("burst", {
        x: v.x,
        z: v.z,
        tx: v.x + dir.x * d,
        tz: v.z + dir.z * d,
      });
      next = b.time + 0.14;
      recoil = 1;
    } else {
      if (!target) {
        notice("Aim at the ground");
        return;
      }
      b.fire(v, target, v.alt ? 1.45 : 1, 14, 169, v.alt ? "bomb" : "shell");
      next = b.time + 2.1;
    }
    v.ammo--;
  }
  return {
    enter,
    leave,
    move,
    shoot,
    get unit() {
      return unit;
    },
    get stats() {
      return unit
        ? names[unit.kind].toUpperCase() +
            "   /   HP " +
            Math.ceil(unit.hp) +
            "   /   AMMO " +
            Math.floor(unit.ammo) +
            (unit.kind === "foot"
              ? "   /   R RELOAD"
              : "   /   FUEL " + Math.ceil(unit.fuel) + "%") +
            (unit.alt ? "   /   " + Math.round(unit.alt) + " M" : "")
        : "";
    },
  };
}
