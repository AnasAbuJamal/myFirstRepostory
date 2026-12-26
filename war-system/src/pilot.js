import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { floorAt, clamp, shore, river } from "./terrain.js";
import { obstacle, trace } from "./city.js";
export function pilot(b, cam, scene, notice) {
  let unit = null;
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
    b.player = unit = null;
    b.local.clear();
    gun.visible = false;
    cam.fov = 58;
    cam.updateProjectionMatrix();
  }
  function blocked(x, z) {
    return (
      x > shore(z) - 45 ||
      obstacle(b, x, z) ||
      (Math.abs(x - river(z)) < 22 &&
        !b.houses.some(
          (h) => h.kind === "bridge" && h.hp && Math.abs(h.z - z) < 4.7,
        )) ||
      b.vehicles.some(
        (v) => !v.alt && Math.abs(x - v.x) < 1.96 && Math.abs(z - v.z) < 2.6,
      )
    );
  }
  function enter(p) {
    leave();
    let x = p.x + 1.2,
      z = p.z + 49;
    for (let k = 0; k < 45 && blocked(x, z); k++) z += 1;
    unit = b.player = {
      x,
      z,
      kind: "foot",
      hp: 100,
      eye: 1.65,
      ammo: 30,
      reserve: 120,
      incoming: 0,
      safe: b.time + 5,
      ads: 0,
      aim: false,
      trigger: false,
      tap: false,
      kick: 0,
      sway: 0,
      auto: true,
      ready: 0,
      reload: 0,
      hit: -1,
      hurt: -1,
    };
    gun.visible = true;
    return { yaw: 0, pitch: 0.012 };
  }
  function reload() {
    if (!unit || unit.reload || unit.ammo === 30 || !unit.reserve) return;
    unit.reload = b.time + 2.05;
    b.emit("reload", { x: unit.x, z: unit.z });
  }
  function move(dt, keys, yaw, pitch) {
    const v = unit;
    if (!v) return;
    if (v.hp <= 0) {
      notice("Infantry lost · Deploy to rejoin");
      return null;
    }
    if (v.reload && b.time >= v.reload) {
      const n = Math.min(30 - v.ammo, v.reserve);
      v.ammo += n;
      v.reserve -= n;
      v.reload = 0;
      b.emit("reload", { x: v.x, z: v.z });
    }
    let f = +keys.has("w") - keys.has("s"),
      side = +keys.has("d") - keys.has("a");
    const len = Math.hypot(f, side);
    v.crouch = keys.has("control") || keys.has("c");
    v.sprinting =
      !v.crouch && keys.has("shift") && f > 0 && !v.aim && !v.reload;
    v.moving = !!len;
    const speed = v.sprinting ? 6.7 : v.crouch ? 1.65 : v.aim ? 2.1 : 3.65;
    const travel = (dt * speed) / Math.max(1, len);
    const x = clamp(
      v.x + travel * (side * Math.cos(yaw) - f * Math.sin(yaw)),
      -2400,
      2400,
    );
    const z = clamp(
      v.z - travel * (side * Math.sin(yaw) + f * Math.cos(yaw)),
      -2400,
      2400,
    );
    if (!blocked(x, v.z)) v.x = x;
    if (!blocked(v.x, z)) v.z = z;
    const smooth = 1 - Math.exp(-dt * 14);
    v.eye += ((v.crouch ? 1.01 : 1.66) - v.eye) * smooth;
    v.ads += (+(v.aim && !v.reload) - v.ads) * smooth;
    v.kick *= Math.exp(-dt * 7.4);
    v.sway *= Math.exp(-dt * 9);
    const load = v.reload
      ? Math.sin(((v.reload - b.time) * Math.PI) / 2.05)
      : 0;
    const bob =
      (1 - v.ads * 0.83) *
      Math.sin(b.time * (v.sprinting ? 14 : 9)) *
      (len ? 0.007 : 0.0018);
    gun.position.set(
      0.218 * (1 - v.ads),
      -0.236 + 0.096 * v.ads + bob - load * 0.14 - v.sprinting * 0.11,
      v.kick * 0.65,
    );
    gun.rotation.set(
      v.kick * 0.8 - load * 0.68 - v.sprinting * 0.42,
      0.177 * (1 - v.ads),
      load * 0.68,
    );
    flash.intensity = v.ready - b.time > 0.077 ? 4 : 0;
    cam.fov = 68 - 26 * v.ads + (v.sprinting ? 4 : 0);
    cam.updateProjectionMatrix();
    return {
      x: v.x,
      z: v.z,
      y: floorAt(v.x, v.z) + v.eye + bob * 0.72,
      yaw: yaw + v.sway,
      pitch: pitch - v.kick,
    };
  }
  function shoot() {
    const v = unit;
    if (
      !v ||
      v.hp <= 0 ||
      b.time + 1e-6 < v.ready ||
      v.reload ||
      v.sprinting ||
      b.truce > b.time ||
      b.win !== null
    )
      return false;
    if (!v.ammo) {
      notice(v.reserve ? "R to reload" : "Out of ammunition · Tab to Command");
      return false;
    }
    const d = cam.getWorldDirection(new T.Vector3());
    const cone =
      (0.012 - 0.011 * v.ads + (v.moving ? 0.013 : 0) + v.kick * 0.26) *
      (v.crouch ? 0.65 : 1);
    d.addScaledVector(
      new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
      cone * (b.rng() * 2 - 1),
    );
    d.y += cone * (b.rng() * 2 - 1);
    d.normalize();
    const { hit, distance } = trace(b, cam.position, d);
    if (hit?.u?.side) {
      const amount =
        { head: 114, body: 53, legs: 32 }[hit.zone] *
        clamp(1 - (distance - 65) / 480, 0.6, 1);
      b.hurt(hit.u, hit.i, amount);
      v.hit = b.time + 0.17;
      v.kill = !b.hp[hit.i];
      hit.u.contact = b.time + 8;
    } else if (hit?.u) notice("Friendly · fire blocked");
    const end = cam.position.clone().addScaledVector(d, distance);
    b.emit("rifle", {
      x: v.x,
      z: v.z,
      tx: end.x,
      ty: end.y,
      tz: end.z,
      own: true,
      impact: !hit?.u && distance < 320,
    });
    v.ammo--;
    v.ready = b.time + 0.105;
    v.kick = Math.min(
      0.093,
      v.kick + (0.024 - 0.01 * v.ads) * (v.crouch ? 0.76 : 1),
    );
    v.sway += (b.rng() - 0.5) * 0.019;
    flash.intensity = 4;
    return true;
  }
  return {
    enter,
    leave,
    move,
    shoot,
    reload,
    get unit() {
      return unit;
    },
    get stats() {
      const v = unit;
      if (!v) return "";
      return (
        (v.reload
          ? "RELOADING  " + (v.reload - b.time).toFixed(1) + "s"
          : v.sprinting
            ? "SPRINT"
            : v.crouch
              ? "CROUCHED"
              : v.auto
                ? "AUTO"
                : "SEMI") +
        "   /   " +
        String(v.ammo).padStart(2, "0") +
        "  |  " +
        v.reserve
      );
    },
  };
}
