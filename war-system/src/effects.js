import { smokeVolumes } from "./smoke.js";
import * as T from "three";
import { height, noise, instances, put } from "./land.js";
import { random, clamp } from "./battle.js";
const r = random(312);
function spriteMap(smoke) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const ctx = c.getContext("2d"),
    im = ctx.createImageData(192, 192);
  for (let j = 0; j < 192; j++)
    for (let i = 0; i < 192; i++) {
      let k = (j * 192 + i) * 4,
        x = i / 96 - 1,
        y = j / 96 - 1,
        d = Math.hypot(x, y),
        v = 0;
      for (let f = 2; f < 100; f *= 2)
        v += noise(x * f + 11, y * f + 11) * Math.pow(2 / f, 0.83);
      const b = smoke ? clamp(118 + v * 65 - y * 61 - x * 31, 0, 255) : 255;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = b;
      im.data[k + 3] =
        255 *
        (smoke
          ? clamp((1 - d) * 2.9 + v - 1.69, 0, 1) * clamp((1 - d) * 4, 0, 1)
          : Math.max(0, 1 - d) ** 2.9);
    }
  ctx.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.volumes = smokeVolumes(scene);
    this.cloud = spriteMap(true);
    this.glow = spriteMap(false);
    this.sparks = [];
    this.smoke = [];
    this.debris = [];
    this.craters = [];
    this.traces = [];
    this.shake = 0;
    this.waves = [];
    this.ring = new T.RingGeometry(0.83, 1, 48);
    this.chunks = instances(
      scene,
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      1800,
      true,
    );
    this.embers = instances(
      scene,
      new T.BoxGeometry(),
      new T.MeshBasicMaterial({
        color: 0xffb134,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      900,
    );
    this.bullets = instances(
      scene,
      new T.SphereGeometry(0.5, 5, 4),
      new T.MeshBasicMaterial({ color: 0xffdfa0 }),
      256,
    );
    this.marks = instances(
      scene,
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: this.glow,
        color: 0x100c09,
        transparent: true,
        depthWrite: false,
      }),
      180,
    );
    this.flash = new T.PointLight(0xff8c33, 0, 40);
    scene.add(this.flash);
  }
  puff(x, y, z, size, color, duration, vx, vy, glow = false, age = 0) {
    let o;
    if (this.smoke.length >= 420) {
      o = this.smoke.shift().o;
    } else {
      o = new T.Sprite(
        new T.SpriteMaterial({ transparent: true, depthWrite: false }),
      );
      this.scene.add(o);
    }
    o.material.fog = size < 30;
    o.material.map = glow ? this.glow : this.cloud;
    o.material.color.set(color);
    o.material.blending = glow ? T.AdditiveBlending : T.NormalBlending;
    o.material.rotation = r() * 6;
    this.smoke.push({ o, x, y, z, size, age, duration, vx, vy, glow });
  }
  fire(x, z, size, n) {
    const y = height(x, z);
    for (let i = 0; i < n; i++) {
      let a = i / n;
      this.puff(
        x + (r() - 0.5) * size * 0.46,
        y + a * size * 2,
        z + (r() - 0.5) * size * 0.4,
        size * (0.68 + a),
        i % 2 ? 0x514942 : 0x373435,
        12 + r() * 7,
        1.9,
        3,
        false,
        a * 7,
      );
    }
    this.puff(x, y + 2, z, size, 0xff760b, 4, 0, 0.5, true);
  }
  trigger(e, camera) {
    const { x, z, type } = e,
      y = height(x, z),
      d = Math.hypot(camera.position.x - x, camera.position.z - z);
    if (type === "impact") {
      if (d < 160) this.puff(x, e.y, z, 0.39, 0xcac2a6, 0.26, 0, 1, false);
      return;
    }
    if (type === "glass") {
      if (d < 260)
        for (let j = 0; j < 32; j++)
          this.debris.push({
            x,
            y: y + 3,
            z: z + 5,
            dx: r() * 12 - 6,
            dy: r() * 8,
            dz: r() * 9,
            age: 0,
            sz: 0.15 + r() * 0.27,
            color: 0xc2dfe2,
          });
      return;
    }
    if (type === "smolder" && d >= 640 && d < 3200) {
      for (let i = 0; i < 3; i++)
        this.puff(
          x + i * 8,
          y + 22 + i * 22,
          z,
          32 + i * 17,
          0x393637,
          15,
          2.5,
          4,
          false,
        );
      this.puff(x, y + 6, z, 13, 0xff6123, 4, 0, 1, true);
      return;
    }
    if (type === "smolder") {
      if (d < 640) this.fire(x, z, 6, 2);
      return;
    }
    if (["reload", "creak", "whiz", "voice"].includes(type)) return;
    if (type === "rifle") {
      if (!e.own && !e.physical) this.traces.push({ ...e, t: 0 });
      if (e.impact)
        this.puff(e.tx, e.ty, e.tz, 0.38, 0xcac2a6, 0.25, 0, 1, false);
      return;
    }
    if (type === "burst") {
      if (d < 500)
        for (let i = 0; i < 3; i++) {
          this.traces.push({
            x,
            y: e.y,
            ty: e.ty,
            z,
            tx: e.tx,
            tz: e.tz,
            t: -i * 0.09,
          });
        }
      return;
    }
    if (type === "shot") {
      if (d < 420) this.puff(x, y + 3, z, 9, 0xffae35, 0.35, 0, 1, true);
      return;
    }
    let collapse = type === "collapse",
      s = e.r || 13;
    if (d < 420 && this.waves.length < 22) {
      const wave = new T.Mesh(
        this.ring,
        new T.MeshBasicMaterial({
          color: 0xffce8a,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
        }),
      );
      wave.position.set(x, y + 0.72, z);
      wave.rotation.x = -Math.PI / 2;
      this.scene.add(wave);
      this.waves.push(wave);
    }
    if (d < 180) this.shake = Math.max(this.shake, 0.62 / (1 + d / 32));
    if (d < 240) {
      this.flash.position.set(x, y + 4, z);
      this.flash.intensity = 2700;
    }
    this.craters.push({ x, y, z, s });
    if (this.craters.length > 180) this.craters.shift();
    if (d > 950) return;
    if (d > 22 && d < 320 && s > 10) this.volumes.add(x, y, z, s);
    const n = d > 370 ? 2 : 7;
    for (let i = 0; i < n; i++) {
      let a = (r() - 0.5) * s * 0.56,
        b = (r() - 0.5) * s * 0.56;
      this.puff(
        x + a,
        y + 1,
        z + b,
        s * 0.95,
        0x473e34,
        4 + r() * 5,
        1 + r() * 2,
        1.69 + r() * 2,
      );
      this.puff(
        x + a,
        y + 1,
        z + b,
        s * 1.17,
        i % 2 ? 0xff5906 : 0xffac23,
        0.54 + r() * 0.98,
        a * 0.54,
        4 + r() * 7,
        true,
      );
      this.puff(x + a, y + 1, z + b, s * 0.75, 0xd3aa77, 1 + r() * 2, a, 1);
    }
    this.puff(x, y + 3, z, s * 2.5, 0xffd06a, 0.49, 0, 1, true);
    if (collapse) this.fire(x, z, s, 14);
    if (d < 370)
      for (let j = 0; j < 46; j++) {
        let a = r() * Math.PI * 2,
          speed = 4 + r() * 18;
        this.sparks.push({
          x,
          z,
          y: y + 1,
          dx: Math.cos(a) * speed,
          dz: Math.sin(a) * speed,
          dy: 5 + r() * 22,
          age: 0,
          end: r() * 0.87 + 0.29,
        });
      }
    for (let i = 0; i < (collapse ? 64 : 19); i++) {
      this.debris.push({
        x,
        y: y + (collapse ? r() * 8 : 1),
        z,
        dx: (r() - 0.5) * 25,
        dy: 6 + r() * 17,
        dz: (r() - 0.5) * 25,
        sz: collapse ? 0.37 + r() * 1.64 : 0.05 + r() * 0.54,
        age: 0,
        color: collapse ? (i % 2 ? 0x74503e : 0x968370) : 0x403329,
      });
    }
  }
  update(dt, b) {
    this.volumes.update(dt);
    this.waves = this.waves.filter((w) => {
      w.scale.setScalar(w.scale.x + dt * 45);
      w.material.opacity -= dt * 0.68;
      if (w.material.opacity > 0) return true;
      this.scene.remove(w);
      w.material.dispose();
      return false;
    });
    this.shake *= Math.exp(-dt * 4);
    this.flash.intensity *= Math.exp(-dt * 6);
    this.smoke = this.smoke.filter((p) => {
      const { o, size, glow } = p;
      p.age += dt;
      let a = p.age / p.duration;
      if (a >= 1) {
        this.scene.remove(o);
        o.material.dispose();
        return false;
      }
      o.position.set(p.x + p.age * p.vx, p.y + p.age * p.vy, p.z);
      o.scale.setScalar(size * (glow ? 1 + a : 0.43 + 1.42 * Math.sqrt(a)));
      o.material.opacity = glow ? Math.min(1, 2 * (1 - a)) : 0.83 * (1 - a);
      o.material.rotation += 0.085 * dt;
      return true;
    });
    const { chunks, bullets, marks, embers } = this;
    embers.count = 0;
    if (this.sparks.length > 900)
      this.sparks.splice(0, this.sparks.length - 900);
    this.sparks = this.sparks.filter((p) => {
      p.age += dt;
      if (p.age > p.end) return false;
      p.x += p.dx * dt;
      p.z += p.dz * dt;
      p.dy -= 30 * dt;
      p.y += p.dy * dt;
      put(
        embers,
        p.x,
        p.y,
        p.z,
        0.066,
        0.066,
        0.86 * (1 - p.age / p.end),
        null,
        Math.atan2(p.dx, p.dz),
        -Math.atan2(p.dy, Math.hypot(p.dx, p.dz)),
      );
      return true;
    });
    chunks.count = bullets.count = marks.count = 0;
    if (this.debris.length > 1800)
      this.debris.splice(0, this.debris.length - 1800);
    this.debris = this.debris.filter((p) => {
      p.age += dt;
      p.dy -= 22 * dt;
      p.x += p.dx * dt;
      p.z += p.dz * dt;
      p.y += p.dy * dt;
      let h = height(p.x, p.z);
      if (p.y < h) {
        p.y = h;
        p.dy *= -0.21;
        p.dx *= 0.47;
        p.dz *= 0.47;
      }
      put(
        chunks,
        p.x,
        p.y,
        p.z,
        p.sz,
        p.sz * 0.63,
        p.sz * 0.75,
        p.color,
        p.age * 2,
        p.age * 4,
      );
      return p.age < 4;
    });
    for (let c of this.craters) {
      let tilt = Math.atan((height(c.x, c.z + 1) - height(c.x, c.z - 1)) / 2);
      put(
        marks,
        c.x,
        c.y + 0.19,
        c.z,
        c.s * 1.9,
        c.s * 1.9,
        1,
        null,
        0,
        -Math.PI / 2 - tilt,
      );
    }
    for (let s of b.shells) {
      if (s.launcher !== undefined) continue;
      if (bullets.count >= 256) break;
      let t = (b.time - s.start) / (s.end - s.start),
        x = s.ax + (s.x - s.ax) * t,
        z = s.az + (s.z - s.az) * t,
        bomb = s.kind === "bomb";
      const y =
        height(s.ax, s.az) * (1 - t) +
        height(s.x, s.z) * t +
        (bomb
          ? 65 * (1 - t * t)
          : (s.alt || 2) * (1 - t) + (s.end - s.start) ** 2 * 13 * t * (1 - t));
      put(
        bullets,
        x,
        y,
        z,
        bomb ? 0.65 : 0.27,
        bomb ? 0.84 : 0.27,
        bomb ? 1.5 : 3,
        null,
        Math.atan2(s.x - s.ax, s.z - s.az),
      );
    }
    for (const r of b.rounds)
      if (bullets.count < 256)
        put(
          bullets,
          r.x,
          r.y,
          r.z,
          0.032,
          0.032,
          2.2,
          null,
          Math.atan2(r.vx, r.vz),
          -Math.atan2(r.vy, Math.hypot(r.vx, r.vz)),
        );
    this.traces = this.traces.filter((p) => {
      p.t += dt;
      const q = p.t / 0.38;
      if (q >= 1) return false;
      if (q > 0 && bullets.count < 256) {
        const x = p.x + (p.tx - p.x) * q,
          z = p.z + (p.tz - p.z) * q;
        put(
          bullets,
          x,
          p.y + (p.ty - p.y) * q,
          z,
          0.034,
          0.034,
          1.9,
          null,
          Math.atan2(p.tx - p.x, p.tz - p.z),
        );
      }
      return true;
    });
    for (let m of [chunks, marks, bullets, embers]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
