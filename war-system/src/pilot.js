import { roomAt, climb, advanceClimb, floorFor, roofEdge } from "./shelters.js";
import { deploymentPoint } from "./front.js";
import { xp, signal, fieldOrder, range, scopes } from "./command.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { surface, clamp } from "./terrain.js";
import { obstacle, trace, roof } from "./city.js";
export function pilot(b, cam, scene, notice) {
  let unit = null;
  const rig = new T.Group(),
    rifle = new T.Group(),
    sidearm = new T.Group();
  let gun = rifle;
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
  const magazine = rifle.children[1];
  gun = sidearm;
  shape(0, 0.015, -0.44, 0.074, 0.088, 0.27, 0x252929);
  shape(0, 0.065, -0.44, 0.078, 0.055, 0.28, 0x535b5c);
  shape(0, -0.076, -0.355, 0.071, 0.19, 0.108, 0x242923);
  shape(0, -0.17, -0.355, 0.08, 0.026, 0.115, 0x454944);
  shape(0, 0.1, -0.556, 0.009, 0.02, 0.02, 0xdb8738);
  for (const j of [-1, 1])
    shape(0.023 * j, 0.099, -0.325, 0.014, 0.021, 0.03, 0x191e20);
  for (let i = 0; i < 7; i++)
    shape(0, 0.067, -0.318 - i * 0.01, 0.08, 0.043, 0.004, 0x272b2b);
  shape(0, -0.19, -0.31, 0.112, 0.113, 0.29, 0x53533b);
  shape(-0.049, -0.105, -0.37, 0.092, 0.12, 0.16, 0x383b32);
  rig.add(rifle, sidearm);
  gun = rig;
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
  function blocked(x, z, from = null) {
    return (
      obstacle(b, x, z) ||
      b.vehicles.some(
        (v) =>
          !v.parked &&
          !v.alt &&
          Math.abs(x - v.x) < 1.96 &&
          Math.abs(z - v.z) < 2.6 &&
          // If a vehicle has moved over the player, let them step out.
          !(
            from &&
            Math.abs(from.x - v.x) < 1.96 &&
            Math.abs(from.z - v.z) < 2.6
          ),
      )
    );
  }
  function enter(p, previous = null, exact = false) {
    leave();
    let { x, z } = exact ? p : deploymentPoint(b, p);
    if (!exact || (previous && !previous.travel))
      for (let k = 0; k < 45 && blocked(x, z); k++) z += 1;
    unit = b.player = {
      x,
      z,
      kind: "foot",
      hp: 100,
      stamina: 100,
      kits: 2,
      shock: 0,
      deaf: 0,
      weapon: 0,
      lean: 0,
      swap: 0,
      inspect: 0,
      mags: [
        { ammo: 30, reserve: 120, auto: true },
        { ammo: 12, reserve: 36, auto: false },
      ],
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
    if (previous) {
      Object.assign(unit, previous, { trigger: false, tap: false, aim: false });
      if (!unit.travel && blocked(unit.x, unit.z)) {
        unit.x = x;
        unit.z = z;
      }
      if (unit.travel) b.player = null;
    }
    rifle.visible = unit.weapon === 0;
    sidearm.visible = !rifle.visible;
    gun.visible = !unit.travel;
    if (!previous && !exact) {
      signal(b, "ready", "Vanguard  /  Radio check.", unit);
      unit.reply = b.time + 3.5;
    }
    return { yaw: 0, pitch: 0.012 };
  }
  function act(key, yaw) {
    const v = unit;
    if (!v || v.hp <= 0 || v.vault || b.time < v.swap) return;
    if (v.climbing) return;
    if (key === "t" && !v.travel) {
      if (!climb(b, v)) notice("Stand beside a yellow ladder");
      return;
    }
    if (key === "u") {
      v.rise = 0;
      if (v.travel && blocked(v.x, v.z)) {
        notice("Move clear of cover to resume combat");
        return;
      }
      v.travel = !v.travel;
      v.aim = v.tap = v.trigger = v.cruise = v.sprinting = false;
      v.lean = v.ads = v.kick = 0;
      v.prone = false;
      gun.visible = !v.travel;
      b.player = v.travel ? null : v;
      b.local.clear();
      notice(
        v.travel
          ? "Travel · Shift for speed · G to auto-run"
          : "Combat resumed",
      );
      return;
    }
    if (v.travel) {
      if (key === "g") v.cruise = !v.cruise;
      return;
    }
    if (key === "f") {
      if (!fieldOrder(b))
        notice(
          b.career.rank
            ? "No unit in reach or radio busy"
            : "Reach Corporal to issue orders",
        );
      else notice(scopes[b.career.rank] + " order sent");
      return;
    }
    if (key === "x") {
      if (v.kits && v.hp < 100 && !v.bandage && !v.reload) {
        v.bandage = b.time + 2.8;
        signal(b, "help", "Squad  /  Medic! Over here!", v, false);
      } else
        notice(
          v.hp >= 100
            ? "At full health"
            : v.kits
              ? "Hands busy"
              : "No dressings left",
        );
      return;
    }
    if (v.bandage || v.reload) return;
    if (key === "z") v.prone = !v.prone;
    if (key === "i") v.inspect = v.inspect > b.time ? 0 : b.time + 1.8;
    if (key === "1" || key === "2") {
      const w = +key - 1;
      if (v.weapon === w) return;
      v.mags[v.weapon] = { ammo: v.ammo, reserve: v.reserve, auto: v.auto };
      v.weapon = w;
      v.swap = b.time + 0.46;
      v.inspect = 0;
      v.trigger = v.tap = false;
      Object.assign(v, v.mags[w]);
      b.emit("reload", { x: v.x, z: v.z, stage: "swap" });
    }
    if (key === "b" && !v.weapon) v.auto = !v.auto;
    if (key === " ") {
      const dx = -Math.sin(yaw),
        dz = -Math.cos(yaw);
      if (v.prone || v.stamina < 18) {
        notice("Stand up and recover stamina");
        return;
      }
      for (let t = 0.3; t < 2.6; t += 0.16) {
        const wall = obstacle(b, v.x + dx * t, v.z + dz * t, 0.15);
        if (!wall) continue;
        if (!["wall", "barrier"].includes(wall.kind)) break;
        for (let d = t + 0.7; d < 5.5; d += 0.13) {
          const x = v.x + dx * d,
            z = v.z + dz * d;
          const h = obstacle(b, x, z, 0.4);
          if (h && h !== wall) break;
          if (!h && !blocked(x, z)) {
            v.vault = {
              x,
              z,
              ox: v.x,
              oz: v.z,
              start: b.time,
              high: wall.kind === "wall" ? 2.32 : 1.23,
            };
            v.stamina -= 18;
            return;
          }
        }
        break;
      }
      notice("Face a low barrier or freestanding wall");
    }
  }
  function reload() {
    if (
      !unit ||
      unit.travel ||
      unit.reload ||
      unit.bandage ||
      unit.swap > b.time ||
      unit.vault ||
      unit.ammo === (unit.weapon ? 12 : 30) ||
      !unit.reserve
    )
      return;
    unit.inspect = 0;
    unit.reload = b.time + (unit.weapon ? 1.43 : 2.05);
    b.emit("reload", { x: unit.x, z: unit.z, stage: "release" });
  }
  function move(dt, keys, yaw, pitch) {
    const v = unit;
    if (!v) return;
    if (v.hp <= 0) {
      notice("Infantry lost · Deploy to rejoin");
      return null;
    }
    if (v.reply && b.time >= v.reply) {
      signal(b, "online", "HQ  /  Reading you loud and clear.", v);
      v.reply = 0;
    }
    if (v.bandage && b.time >= v.bandage) {
      v.hp = Math.min(100, v.hp + 38);
      v.kits--;
      v.wound = null;
      v.bandage = 0;
    }
    if (v.reload && b.time >= v.reload) {
      const n = Math.min((v.weapon ? 12 : 30) - v.ammo, v.reserve);
      v.ammo += n;
      v.reserve -= n;
      v.reload = 0;
      b.emit("reload", { x: v.x, z: v.z, stage: "seat" });
    }
    let f = +keys.has("w") - keys.has("s"),
      side = +keys.has("d") - keys.has("a");
    if (v.travel) {
      if (f < 0) v.cruise = false;
      if (v.cruise) f = 1;
      const speed = keys.has("shift") ? 48 : 14;
      const step = (dt * speed) / Math.max(1, Math.hypot(f, side));
      v.x += step * (side * Math.cos(yaw) - f * Math.sin(yaw));
      v.z -= step * (side * Math.sin(yaw) + f * Math.cos(yaw));
      v.speed = f || side ? speed : 0;
      const h = obstacle(b, v.x, v.z, 1.3);
      const y = Math.max(
        surface(b, v.x, v.z) + 4.4,
        h ? roof(h) + 2 : -Infinity,
      );
      v.lift = Math.max(y, (v.lift ?? y) - dt * 24);
      cam.fov = 71;
      cam.updateProjectionMatrix();
      return { x: v.x, z: v.z, y: v.lift, yaw, pitch };
    }
    v.lift = null;
    const len = Math.hypot(f, side);
    if (keys.has("c") || keys.has("control")) v.prone = false;
    v.crouch = keys.has("control") || keys.has("c");
    v.sprinting =
      !v.exhausted &&
      !v.prone &&
      !v.vault &&
      !v.bandage &&
      !v.crouch &&
      keys.has("shift") &&
      f > 0 &&
      !v.aim &&
      !v.reload;
    v.moving = !!len;
    v.stamina = clamp(
      v.stamina +
        dt * (v.sprinting ? -(v.wound === "Chest" ? 22 : 13) : len ? 6 : 12),
      0,
      100,
    );
    if (v.stamina <= 0) v.exhausted = true;
    if (v.stamina > 26) v.exhausted = false;
    v.shock = Math.max(0, v.shock - dt * 0.35);
    const speed =
      (v.vault
        ? 0
        : v.bandage
          ? 0.46
          : v.prone
            ? 0.91
            : v.sprinting
              ? 6.7
              : v.crouch
                ? 1.65
                : v.aim
                  ? 2.1
                  : 3.65) * (v.wound === "Leg" ? 0.57 : 1);
    const climbing = advanceClimb(b, v);
    const travel = climbing ? 0 : (dt * speed) / Math.max(1, len);
    const x = v.x + travel * (side * Math.cos(yaw) - f * Math.sin(yaw));
    const z = v.z - travel * (side * Math.sin(yaw) + f * Math.cos(yaw));
    const room = roomAt(b, v.x, v.z);
    const ox = v.x,
      oz = v.z;
    if (v.rise && room) {
      if (!roofEdge(v, room, x, v.z)) v.x = x;
      if (!roofEdge(v, room, v.x, z)) v.z = z;
    } else {
      if (!blocked(x, v.z, v)) v.x = x;
      if (!blocked(v.x, z, v)) v.z = z;
    }
    v.walkSpeed = dt ? Math.hypot(v.x - ox, v.z - oz) / dt : 0;
    v.stoppedByCover = !!(travel && len && v.walkSpeed < 0.02);
    if (v.stoppedByCover) v.sprinting = v.moving = false;
    let lift = 0;
    if (v.vault) {
      const a = v.vault,
        q = clamp((b.time - a.start) / 0.86, 0, 1),
        m = clamp((q - 0.19) / 0.62, 0, 1);
      lift = a.high * Math.sin(Math.PI * q);
      v.x = a.ox + (a.x - a.ox) * m;
      v.z = a.oz + (a.z - a.oz) * m;
      if (q === 1) v.vault = null;
    }
    const smooth = 1 - Math.exp(-dt * 14);
    v.eye += ((v.prone ? 0.54 : v.crouch ? 1.01 : 1.66) - v.eye) * smooth;
    const desired = (+keys.has("e") - keys.has("q")) * 0.48;
    const leaning =
      !v.sprinting &&
      !blocked(v.x + Math.cos(yaw) * desired, v.z - Math.sin(yaw) * desired);
    v.lean += ((leaning ? desired : 0) - v.lean) * smooth;
    if (v.aim || v.trigger) v.inspect = 0;
    const inspect =
      v.inspect > b.time ? Math.sin((Math.PI * (v.inspect - b.time)) / 1.8) : 0;
    const swap =
      v.swap > b.time ? Math.sin((Math.PI * (v.swap - b.time)) / 0.46) : 0;
    if (v.swap - b.time < 0.23) {
      rifle.visible = !v.weapon;
      sidearm.visible = !!v.weapon;
    }
    v.ads +=
      (+(v.aim && !v.reload && !v.bandage && !v.vault && !swap) - v.ads) *
      smooth;
    v.kick *= Math.exp(-dt * 7.4);
    v.sway *= Math.exp(-dt * 9);
    const load = v.reload
      ? Math.sin(((v.reload - b.time) * Math.PI) / (v.weapon ? 1.43 : 2.05))
      : 0;
    const bob =
      (1 - v.ads * 0.83) *
      Math.sin(b.time * (v.sprinting ? 14 : 9)) *
      (len ? 0.007 : 0.0018);
    magazine.position.y = -0.071 - load * 0.24;
    const lower =
      load * 0.13 + swap * 0.28 + (v.bandage ? 0.23 : 0) + lift * 0.13;
    gun.position.set(
      0.218 * (1 - v.ads) - inspect * 0.16,
      -0.236 +
        (v.weapon ? 0.128 : 0.096) * v.ads +
        bob -
        lower +
        inspect * 0.09 -
        v.sprinting * 0.11,
      v.kick * 0.65,
    );
    gun.rotation.set(
      v.kick * 0.8 - lower * 3.3 + inspect * 0.39 - v.sprinting * 0.42,
      0.177 * (1 - v.ads) + inspect * 0.89,
      load * 0.68 - inspect * 0.77,
    );
    flash.intensity = v.ready - b.time > 0.077 ? 4 : 0;
    cam.fov = 68 - (v.weapon ? 15 : 26) * v.ads + (v.sprinting ? 4 : 0);
    cam.updateProjectionMatrix();
    const ground = floorFor(b, v);
    v.swimming = ground === -1;
    return {
      x: (v.viewX = v.x + Math.cos(yaw) * v.lean),
      z: (v.viewZ = v.z - Math.sin(yaw) * v.lean),
      roll: -v.lean * 0.31,
      y: ground + (v.swimming ? 0.71 : v.eye) + lift + bob * 0.72,
      yaw: yaw + v.sway,
      pitch: pitch - v.kick + Math.sin(b.time * 13) * v.shock * 0.009,
    };
  }
  function shoot() {
    const v = unit;
    if (
      !v ||
      v.travel ||
      v.climbing ||
      v.hp <= 0 ||
      b.time + 1e-6 < v.ready ||
      v.reload ||
      v.sprinting ||
      v.swap > b.time ||
      v.vault ||
      v.bandage ||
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
        (v.prone ? 0.45 : v.crouch ? 0.65 : 1) *
        (v.wound === "Arm" ? 2 : 1) *
        (v.weapon ? 1.6 : 1) +
      v.shock * 0.012;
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
        clamp(1 - (distance - 65) / 480, 0.6, 1) *
        (v.weapon ? 0.68 : 1);
      b.hurt(hit.u, hit.i, amount);
      v.hit = b.time + 0.17;
      v.kill = !b.hp[hit.i];
      xp(b, v.kill ? 14 : 3);
      if (v.kill) b.career.marks++;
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
      weapon: v.weapon,
      impact: !hit?.u && distance < 320,
    });
    v.ammo--;
    if (!v.ammo)
      signal(b, "low", "Squad  /  Running low. Request supplies.", v, false);
    v.ready = b.time + (v.weapon ? 0.21 : 0.105);
    v.kick = Math.min(
      0.093,
      v.kick + (0.024 - 0.01 * v.ads) * (v.crouch ? 0.76 : 1),
    );
    v.sway += (b.rng() - 0.5) * 0.019;
    flash.intensity = 4;
    return true;
  }
  return {
    act,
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
      if (v.travel)
        return (
          (v.cruise ? "AUTO-RUN" : "TRAVEL") +
          "   /   " +
          (v.speed || 0) +
          " M/S"
        );
      if (v.swimming) return "SWIM   /   " + v.ammo + " | " + v.reserve;
      return (
        (v.weapon ? "P12  " : "AR30  ") +
        (v.vault
          ? "CLIMB"
          : v.bandage
            ? "TREATING"
            : v.prone
              ? "PRONE"
              : v.reload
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
