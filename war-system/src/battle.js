// Simulation only. Coordinates are metres on the XZ plane, blue starts south.
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const supports = [
  { name: "Barrage", delay: 11, r: 31 },
  { name: "Airstrike", delay: 20, r: 50 },
  { name: "Armor", delay: 24, r: 20 },
];
export class Battle {
  constructor(count = 50000, seed = 77) {
    if (count % 200 || count < 200 || count > 50000)
      throw Error("Use equal companies of 100 per side");
    this.total = count;
    this.time = 0;
    this.tick = 0;
    this.win = null;
    this.rng = random(seed);
    this.alive = [count / 2, count / 2];
    this.score = [0, 0];
    this.cool = [0, 0, 0];
    this.events = [];
    this.units = [];
    this.vehicles = [];
    this.houses = [];
    this.shells = [];
    this.planes = [];
    this.points = [
      { x: -280, z: -73, name: "Ridge", control: 1 },
      { x: 0, z: -115, name: "Chapel", control: 0 },
      { x: 279, z: -91, name: "Quarry", control: -1 },
    ];
    this.dx = new Float32Array(count);
    this.dz = new Float32Array(count);
    this.hp = new Uint8Array(count).fill(100);
    let r = this.rng;
    for (let side = 0; side < 2; side++) {
      const sign = side ? -1 : 1;
      for (let j = 0; j < count / 200; j++) {
        const p = this.points[(j + 1) % 3],
          front = j < 9;
        const x =
          p.x + (front ? (Math.floor(j / 3) - 1) * 58 : (r() - 0.5) * 1180);
        const z = p.z + sign * (front ? 84 + r() * 40 : 190 + r() * 1160);
        let i = this.units.length * 100;
        this.units.push({
          x: z > 50 && z < 126 && Math.abs(x) < 22 ? (x < 0 ? -21 : 21) : x,
          z,
          side,
          i,
          n: 100,
          goal: { x: p.x + (r() - 0.5) * 127, z: p.z + (r() - 0.5) * 101 },
          speed: 2.6 + r() * 1.8,
          ready: r() * 4,
        });
        for (let a = 0; a < 100; a++) {
          this.dx[i + a] = ((a % 10) - 4.5) * 3.4 + (r() - 0.5) * 3.1;
          this.dz[i + a] = (Math.floor(a / 10) - 4.5) * 3.6 + (r() - 0.5) * 3.3;
        }
      }
      for (let j = 0; j < 33; j++) {
        let p = this.points[(j + 1) % 3];
        this.vehicle(
          side,
          j >= 24 ? "gun" : "tank",
          p.x + (r() - 0.5) * 295,
          p.z + sign * (j >= 24 ? 380 + r() * 320 : 78 + r() * 376),
          p,
        );
      }
    }
    this.vehicle(0, "tank", 4, 81, this.points[1], 1.55);
    this.vehicle(0, "tank", -10, 53, this.points[1], 2.2);
    this.vehicle(0, "gun", -14, 75, this.points[1]);
    for (let p of this.points) {
      for (let k = 0; k < 29; k++) {
        let x =
            p.x + (k % 2 ? 1 : -1) * (18 + Math.floor(k / 10) * 25 + r() * 7),
          z = p.z + (((k >> 1) % 5) - 2) * 26 + r() * 5;
        this.houses.push({
          x,
          z,
          hp: 130,
          kind: k === 1 ? "tower" : "house",
          floors: k === 1 ? 4 : r() < 0.48 ? 1 : 2,
        });
      }
    }
    this.houses.push(
      { x: 27, z: 8, hp: 100, floors: 2, kind: "house" },
      { x: -41, z: 14, hp: 100, floors: 1, kind: "house" },
    );
    // Only inspect houses in the same 64 m cell as the squad.
    this.blocks = new Map();
    for (const h of this.houses) {
      for (
        let a = Math.floor((h.x - 33) / 64);
        a <= Math.floor((h.x + 33) / 64);
        a++
      )
        for (
          let f = Math.floor((h.z - 33) / 64);
          f <= Math.floor((h.z + 33) / 64);
          f++
        ) {
          const key = a + f * 128;
          if (!this.blocks.has(key)) this.blocks.set(key, []);
          this.blocks.get(key).push(h);
        }
    }
    this.fly(0, { x: -34, z: -67 }, 1.86);
    this.fly(1, { x: 122, z: -97 }, 8);
    for (const [x, z, t] of [
      [-38, -6, 0.6],
      [45, -38, 1.9],
      [-20, -117, 3.7],
      [25, 7, 6.8],
    ])
      this.fire(this.vehicles[25], { x, z }, t, 15, 155);
  }
  vehicle(side, kind, x, z, goal, speed = 5.5) {
    const v = {
      side,
      kind,
      x,
      z,
      goal,
      speed,
      angle: side ? Math.PI : 0,
      hp: kind === "tank" ? 210 : 95,
      ready: this.time + this.rng() * 6,
    };
    this.vehicles.push(v);
    return v;
  }
  emit(type, obj) {
    this.events.push({ type, ...obj });
  }
  fire(from, to, duration, r, power, kind = "shell") {
    this.shells.push({
      ax: from.x,
      az: from.z,
      x: to.x,
      z: to.z,
      start: this.time,
      end: this.time + duration,
      r,
      power,
      kind,
    });
    if (kind === "shell") this.emit("shot", { x: from.x, z: from.z });
  }
  fly(side, target, delay) {
    this.planes.push({
      side,
      x: target.x,
      z: target.z,
      pass: this.time + delay,
      drop: 0,
    });
  }
  command(id, x, z) {
    if (
      this.win !== null ||
      !supports[id] ||
      this.cool[id] > this.time ||
      !Number.isFinite(x + z) ||
      Math.max(Math.abs(x), Math.abs(z)) > 2400
    )
      return false;
    this.cool[id] = this.time + supports[id].delay;
    let r = this.rng;
    if (id === 0) {
      for (let k = 0; k < 8; k++)
        this.fire(
          this.vehicles.filter(
            (v) => v.side === 0 && v.kind === "gun" && v.hp > 0,
          )[k] ?? { x: -180, z: 1700 },
          {
            x: x + (k ? 36 * (r() - 0.5) : 0),
            z: z + (k ? 36 * (r() - 0.5) : 0),
          },
          1.4 + k * 0.38,
          18,
          185,
        );
    } else if (id === 1) this.fly(0, { x, z }, 3);
    else
      for (let k = -1; k < 2; k++)
        this.vehicle(
          0,
          "tank",
          x + 16 * k,
          Math.min(2600, z + 135),
          { x: x + 16 * k, z },
          10,
        );
    return true;
  }
  hurt(u, i, amount) {
    if (!this.hp[i]) return;
    this.hp[i] = Math.max(0, this.hp[i] - amount);
    if (!this.hp[i]) {
      this.alive[u.side]--;
      u.n--;
    }
  }
  blast({ x, z, r, power }) {
    this.emit("blast", { x, z, r });
    for (let u of this.units) {
      if (!u.n || Math.abs(u.x - x) > r + 19 || Math.abs(u.z - z) > r + 19)
        continue;
      for (let i = u.i; i < u.i + 100; i++) {
        let d = Math.hypot(u.x + this.dx[i] - x, u.z + this.dz[i] - z);
        if (d < r) this.hurt(u, i, power * (1 - d / r));
      }
    }
    for (let list of [this.vehicles, this.houses])
      for (let v of list) {
        if (v.hp <= 0) continue;
        let d = Math.max(0, Math.hypot(v.x - x, v.z - z) - (v.floors ? 6 : 2));
        if (d >= r) continue;
        v.hp -= power * (1 - d / r);
        if (v.hp <= 0)
          this.emit("collapse", {
            x: v.x,
            z: v.z,
            kind: v.kind,
            floors: v.floors,
          });
      }
  }
  nearest(a, max) {
    let best = null,
      d = max * max;
    for (let b of this.units) {
      if (a.side === b.side || !b.n) continue;
      let q = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
      if (q < d) {
        d = q;
        best = b;
      }
    }
    return best;
  }
  think() {
    let r = this.rng,
      t = this.time;
    for (let u of this.units) {
      if (!u.n || t < u.ready) continue;
      u.ready = t + 0.9 + r() * 1.7;
      const enemy = this.nearest(u, 196);
      if (!enemy) continue;
      let n = Math.ceil(u.n * 0.065);
      for (let j = 0; j < n; j++)
        this.hurt(enemy, enemy.i + Math.floor(r() * 100), 30 + r() * 65);
      this.emit("burst", { x: u.x, z: u.z, tx: enemy.x, tz: enemy.z });
    }
    for (let v of this.vehicles) {
      if (v.hp <= 0 || v.ready > t) continue;
      let gun = v.kind === "gun",
        enemy = this.nearest(v, gun ? 1300 : 330);
      v.ready = t + (gun ? 9 : 5) + r() * 6;
      if (!gun) {
        let range = enemy ? dist(v, enemy) : 330;
        for (let other of this.vehicles)
          if (other.side !== v.side && other.hp > 0 && dist(v, other) < range) {
            enemy = other;
            range = dist(v, other);
          }
      }
      if (!enemy) continue;
      let scatter = enemy.kind ? 9 : 53;
      let target = {
        x: enemy.x + (r() - 0.5) * scatter,
        z: enemy.z + (r() - 0.5) * scatter,
      };
      v.aim = Math.atan2(v.x - target.x, v.z - target.z);
      this.fire(v, target, gun ? 3.1 : 1.15, gun ? 17 : 10, gun ? 162 : 124);
    }
    for (let p of this.points) {
      let force = 0;
      for (let u of this.units)
        if (u.n && dist(u, p) < 87) force += u.n * (u.side ? -1 : 1);
      for (let v of this.vehicles)
        if (v.hp > 0 && dist(v, p) < 87) force += 75 * (v.side ? -1 : 1);
      p.control = clamp(p.control + clamp(force / 1300, -0.065, 0.065), -1, 1);
      if (Math.abs(p.control) > 0.65) this.score[p.control > 0 ? 0 : 1] += 0.25;
    }
    if (this.tick % 56 === 0) {
      let side = (this.tick / 56) % 2;
      let target = this.nearest({ side, x: 0, z: -100 }, 2000);
      if (target) this.fly(side, target, 4);
    }
    for (let side = 0; side < 2; side++)
      if (this.alive[1 - side] === 0 || this.score[side] >= 400)
        this.win = side;
    if (t >= 420)
      this.win = +(
        this.score[1] + this.alive[1] / this.total >
        this.score[0] + this.alive[0] / this.total
      );
  }
  avoidWalls(u, dt) {
    // Local separation from intact buildings. Sliding is approximate at corners.
    const close = this.blocks.get(
      Math.floor(u.x / 64) + 128 * Math.floor(u.z / 64),
    );
    if (!close) return;
    for (const h of close) {
      if (h.hp <= 0) continue;
      const w = h.kind === "tower" ? 4 : 7;
      if (u.kind) {
        const dx = u.x - h.x,
          dz = u.z - h.z;
        if (Math.abs(dx) < w + 3 && Math.abs(dz) < w + 3) {
          if (Math.abs(dz) > w + 1) u.z = h.z + Math.sign(dz) * (w + 2);
          u.x += Math.sign(dx || 1) * dt * u.speed;
        }
        continue;
      }
      if (Math.abs(u.x - h.x) > 26 || Math.abs(u.z - h.z) > 26) continue;
      for (let i = u.i; i < u.i + 100; i++) {
        const dx = u.x + this.dx[i] - h.x,
          dz = u.z + this.dz[i] - h.z;
        if (Math.abs(dx) >= w + 0.45 || Math.abs(dz) >= w) continue;
        if (Math.abs(dz) > w - 0.55)
          this.dz[i] = clamp(h.z - u.z + Math.sign(dz) * (w - 0.15), -18, 18);
        this.dx[i] = clamp(
          this.dx[i] + Math.sign(dx || 1) * u.speed * dt,
          -18,
          18,
        );
      }
    }
  }
  step(dt) {
    if (this.win !== null) return;
    this.time += dt;
    for (let list of [this.units, this.vehicles])
      for (let u of list) {
        if (u.n === 0 || u.hp <= 0 || u.kind === "gun") continue;
        let d = dist(u, u.goal);
        if (d < 2) continue;
        let s = Math.min(1, (dt * u.speed) / d);
        if (u.kind) u.angle = Math.atan2(u.x - u.goal.x, u.z - u.goal.z);
        u.x += (u.goal.x - u.x) * s;
        u.z += (u.goal.z - u.z) * s;
        this.avoidWalls(u, dt);
      }
    for (let p of this.planes) {
      const dir = p.side ? -1 : 1;
      while (p.drop < 6 && this.time >= p.pass - 1.4 + p.drop * 0.16) {
        const q = (p.drop++ - 2.5) * 14;
        this.fire(
          { x: p.x + dir * (q - 87), z: p.z - dir * 19 },
          { x: p.x + dir * q, z: p.z + dir * q * 0.22 },
          1,
          23,
          238,
          "bomb",
        );
      }
    }
    this.planes = this.planes.filter((p) => this.time < p.pass + 10);
    for (let j = this.shells.length - 1; j >= 0; j--)
      if (this.shells[j].end <= this.time)
        this.blast(this.shells.splice(j, 1)[0]);
    while (this.tick < Math.floor(this.time * 4)) {
      this.tick++;
      this.think();
    }
  }
}
