import { fieldTick, aimed, wound } from "./field.js";
import { floorFor } from "./shelters.js";
import { intensity, openingWave } from "./scenario.js";
import { planFronts, formationPoint } from "./front.js";
import {
  initialize,
  operations,
  phase,
  objective,
  registerContact,
  visible,
  note,
} from "./operations.js";
import {
  initLogistics,
  dispatch,
  supplyTick,
  cache,
  navigate,
  canReach,
} from "./logistics.js";
import {
  setup,
  rebuildGrid,
  closestUnit,
  injure,
  care,
  assess,
  commandTick,
  hitSoldier,
  signal,
  xp,
} from "./command.js";
import { district, footprint, sight } from "./city.js";
import { initializeForces, staffTick } from "./forces.js";
import { initDrone, moveDrone, scanDrone } from "./recon.js";
import { localAI } from "./infantry.js";
import {
  random,
  clamp,
  noise,
  height,
  river,
  surface,
  soldierFloor,
  bridges,
  sectors,
} from "./terrain.js";
export { random, clamp };
export const supports = [
  { name: "Barrage", delay: 24, r: 31, cost: 7 },
  { name: "Airstrike", delay: 48, r: 50, cost: 14 },
  { name: "Armor", delay: 80, r: 20, cost: 12 },
  { name: "Airlift", delay: 60, r: 45, cost: 9 },
  { name: "Naval fire", delay: 55, r: 35, cost: 11 },
  { name: "Resupply", delay: 40, r: 175, cost: 0 },
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const owner = (p) =>
  Math.abs(p.control) < 0.58 ? -1 : +(p.control < 0);
const labels = ["Vanguard", "Dominion"];
const sign = (s) => (s ? -1 : 1);
export class Battle {
  constructor(
    count = 50000,
    seed = 77,
    minutes = 35,
    sizes = [count / 2, count / 2],
  ) {
    if (
      !Array.isArray(sizes) ||
      sizes.length !== 2 ||
      sizes.some((n) => !Number.isInteger(n) || n % 100 || n < 100) ||
      sizes[0] + sizes[1] !== count ||
      count > 50000
    )
      throw Error("Invalid company count");
    this.sizes = [...sizes];
    this.total = count;
    this.seed = seed;
    this.time = 0;
    this.tick = 0;
    this.rounds = [];
    this.trenches = [];
    this.nextField = 0;
    this.wounds = {};
    this.riding = {};
    this.dismount = {};
    this.win = null;
    this.limit = clamp(minutes, 30, 90) * 60;
    this.rng = random(seed);
    this.alive = [...sizes];
    this.score = [0, 0];
    this.cool = supports.map(() => 0);
    this.units = [];
    this.events = [];
    this.houses = [];
    this.vehicles = [];
    this.planes = [];
    this.shells = [];
    this.scars = [];
    this.log = [];
    this.points = sectors.map((p, id) => ({
      ...p,
      id,
      order: "Auto",
      pressure: [0, 0],
      ammo: 100,
      fuel: 100,
      until: 0,
    }));
    this.bases = [
      { x: 100, z: 3870, name: "Vale HQ" },
      { x: -92, z: -4020, name: "Dominion HQ" },
    ];
    this.stock = 80;
    this.bonus = 0;
    this.pact = false;
    this.truce = 0;
    this.damage = 0;
    this.mission = 2;
    this.recruited = 0;
    this.dx = new Float32Array(count);
    this.dz = new Float32Array(count);
    this.hp = new Uint8Array(count).fill(100);
    this.teams = [];
    this.local = new Map();
    this.inCare = new Uint8Array(count);
    this.divisions = Array.from({ length: 10 }, (_, id) => ({
      sector: id % 5,
      side: +(id >= 5),
      commander: [
        "Kerr",
        "Vale",
        "Sato",
        "Reed",
        "Idris",
        "Fenn",
        "Stone",
        "Irwin",
        "Yun",
        "Lang",
      ][id],
      battalions: ["Atlas", "Birch", "Cobalt", "Drake", "Ember"].map(
        (name, k) => ({ name, order: "Auto", lane: [0, -1, 1, -2, 2][k] }),
      ),
    }));
    const r = this.rng;
    for (let side = 0; side < 2; side++) {
      const dir = sign(side);
      for (let j = 0; j < sizes[side] / 100; j++) {
        let sector = (j + 2) % 5,
          p = this.points[sector],
          i = this.units.length * 100;
        const rank = Math.floor(j / 5),
          bn = rank % 5,
          company = Math.floor(rank / 5),
          division = side * 5 + sector,
          lane = this.divisions[division].battalions[bn].lane;
        let flank = lane * 370 + (r() - 0.5) * (company ? 235 : 68),
          depth =
            211 +
            company * 535 +
            Math.abs(lane) * 32 +
            r() * (company ? 190 : 40);
        if (j === 0) {
          flank = side ? 2 : -2;
          depth = 184;
        }
        const u = {
          i,
          side,
          sector,
          n: 100,
          x: p.x + flank,
          z: p.z + dir * depth,
          flank,
          depth,
          role: j % 11 === 5 ? "sniper" : j % 7 === 3 ? "special" : "infantry",
          speed: 1.85 + r() * 1.15,
          ready: r() * 6,
          phase: r() * 6,
          retreat: 0,
          cover: 0,
          update: 0,
          division,
          bn,
          company,
        };
        Object.assign(u, {
          morale: 92,
          fatigue: 0,
          fear: 0,
          leader: i,
          ammo: 100,
          reports: 0,
          platoons: [],
        });
        this.units.push(u);
        for (let a = 0; a < 4; a++) {
          const angle = u.phase + a * 1.57,
            rr = 66 + r() * 28;
          const pl = {
            start: i + a * 25,
            leader: i + a * 25,
            x: Math.cos(angle) * rr,
            z: Math.sin(angle) * rr,
            phase: r() * 6,
          };
          u.platoons.push(pl);
          for (let k = 0; k < 5; k++) {
            const theta = k * 2.4 + pl.phase,
              rad = 19 + r() * 24,
              first = pl.start + 5 * k;
            const sq = {
              start: first,
              leader: first,
              pl: a,
              x: pl.x + Math.cos(theta) * rad,
              z: pl.z + Math.sin(theta) * rad,
              phase: r() * 6,
              pace: 0.065 + r() * 0.1,
              wx: 0,
              wz: 0,
              deltaX: 0,
              deltaZ: 0,
            };
            this.teams.push(sq);
            for (let l = 0; l < 5; l++) {
              const d = 8 + r() * 13,
                q = l * 2.39 + sq.phase;
              this.dx[first + l] = sq.x + Math.cos(q) * d;
              this.dz[first + l] = sq.z + Math.sin(q) * d;
            }
          }
        }
        this.route(u);
      }
      for (let j = 0; j < 35; j++) {
        const idx = (j + 2) % 5,
          p = this.points[idx],
          kind = j >= 25 ? "gun" : j % 4 === 2 ? "apc" : "tank";
        this.vehicle(
          side,
          kind,
          p.x + (r() - 0.5) * 320,
          p.z + dir * (kind === "gun" ? 500 + r() * 240 : 150 + r() * 390),
          { x: p.x + (r() - 0.5) * 210, z: p.z + dir * (25 + r() * 143) },
        );
      }
      this.vehicle(side, "ship", 5450, dir * 442, { x: 5390, z: dir * 152 }, 3);
      this.vehicle(
        side,
        "heli",
        pX(side),
        dir * 415,
        { x: pX(side), z: dir * 98 },
        23,
      );
    }
    function pX(s) {
      return s ? -458 : 180;
    }
    this.vehicle(0, "tank", 4, 81, { x: -5, z: -68 }, 1.8);
    this.vehicle(0, "apc", -8, 51, { x: -17, z: -75 }, 2.35);
    this.vehicle(0, "gun", -14, 75, this.points[2]);
    for (let p of this.points) {
      if (p.id === 2) {
        district(this);
        continue;
      }
      for (let k = 0; k < 29; k++) {
        let x =
            p.x + (k % 2 ? 1 : -1) * (18 + Math.floor(k / 10) * 25 + r() * 7),
          z = p.z + (((k >> 1) % 5) - 2) * 26 + r() * 5;
        this.house(
          x,
          z,
          k === 1 ? "tower" : "house",
          k === 1 ? 4 : r() < 0.48 ? 1 : 2,
        );
      }
      for (let s of [-1, 1]) this.house(p.x + s * 46, p.z + 75, "wall", 1, 80);
    }
    for (let z of bridges) this.house(river(z), z, "bridge", 1, 240);
    for (let h of this.bases) this.house(h.x, h.z, "base", 3, 560);
    initializeForces(this);
    initDrone(this);
    setup(this);
    this.indexBuildings();
    initLogistics(this);
    initialize(this);
    this.report("Five sectors linked to command", "net");
    this.report("Vanguard moving into Ashen Pass", "order");
  }
  indexBuildings() {
    this.blocks = new Map();
    for (const h of this.houses) {
      footprint(h);
      for (
        let a = Math.floor((h.x - 12) / 48);
        a <= Math.floor((h.x + 12) / 48);
        a++
      )
        for (
          let f = Math.floor((h.z - 12) / 48);
          f <= Math.floor((h.z + 12) / 48);
          f++
        ) {
          const key = a + f * 128;
          if (!this.blocks.has(key)) this.blocks.set(key, []);
          this.blocks.get(key).push(h);
        }
    }
  }
  house(x, z, kind = "house", floors = 2, hp = 130) {
    this.houses.push({ x, z, kind, floors, hp, max: hp, burn: 0 });
  }
  report(text, type = "net") {
    this.log.unshift({ text, type, time: this.time });
    this.log.length = Math.min(36, this.log.length);
  }
  get phase() {
    return phase(this);
  }
  get bridgeUp() {
    return this.houses.some((h) => h.kind === "bridge" && h.hp > 0);
  }
  get hq() {
    return this.houses.find((h) => h.kind === "base" && h.z > 0);
  }
  route(u) {
    if (u.duty && u.duty !== "field") return;
    const p = this.points[u.sector],
      t = this.time,
      dir = sign(u.side);
    const command = this.divisions[u.division].battalions[u.bn];
    const requested =
      command.order !== "Auto" ? command.order : u.side ? "Auto" : p.order;
    const losing = p.control * dir < -0.3;
    const order =
      requested !== "Auto"
        ? requested
        : command.intent === "Reinforce"
          ? "Advance"
          : command.intent === "Hold"
            ? "Hold"
            : command.intent === "Advance" || losing || this.mission === p.id
              ? "Advance"
              : p.control * dir > 0.65
                ? "Hold"
                : "Patrol";
    // Relief follows fatigue, casualties and supply stress.
    const line = u.line ?? u.company;
    u.line = line;
    const wave = Math.sin(t * 0.017 + u.phase);
    let depth =
      46 + line * 535 + Math.abs(command.lane) * 13 + wave * (line ? 78 : 24);
    if (u.arrive && line > 1)
      depth = 235 + Math.max(0, line - 3) * 355 + wave * 45;
    if (order === "Advance") depth -= line === 0 ? 61 : 36;
    if (order === "Hold") depth += 20;
    if (u.role === "sniper") depth += 48;
    if (u.role === "special") depth -= 25;
    const pull = order === "Withdraw" || u.retreat > t || u.ammo < 4;
    if (pull) depth += 320;
    if (line === 1 && command.contact > t && !pull) depth -= 193;
    u.state = pull ? "Withdraw" : line > 1 ? "Reserve" : order;
    u.goal = {
      x: clamp(
        p.x +
          u.flank * (line ? 1 : 0.92) +
          wave * (line ? 62 : 28) +
          (line % 2 ? 27 : -14),
        -4960,
        4880,
      ),
      z: p.z + dir * depth,
    };
    if (u.response?.until > t && !pull && requested === "Auto") {
      u.goal = { x: u.response.x, z: u.response.z };
      u.state = "Investigate";
    }
    if (u.call?.until > t && !pull)
      u.goal = {
        x: u.call.x + Math.sin(u.phase) * 35,
        z: u.call.z + Math.cos(u.phase) * 35,
      };
    // Manual routes persist across AI rotations. The lead company is on the pin.
    if (command.destination) {
      const q = command.destination;
      const lateral =
        (u.arrive ? (u.line % 2 ? -162 : 162) : 0) +
        (q.whole ? command.lane * 370 : 0) +
        (u.company ? u.flank - command.lane * 370 : 0);
      const depth = u.arrive
        ? 180 + Math.max(0, u.line - 3) * 350
        : u.company * 375;
      u.goal = {
        x: q.x + q.cos * lateral - q.sin * depth,
        z: q.z + q.sin * lateral + q.cos * depth,
      };
      u.state = "Advance";
    } else if (u.halt) {
      u.goal = { ...u.halt };
      u.state = "Hold";
    }
    if (command.destination && u.retreat > t && u.contact > t) {
      u.regroup ??= {
        x: u.x - command.destination.sin * 68,
        z: u.z + command.destination.cos * 68,
      };
      u.goal = { ...u.regroup };
      u.state = "Regroup";
    } else u.regroup = null;

    if (
      !command.destination &&
      !pull &&
      !u.halt &&
      u.sector === 2 &&
      u.bn === 0 &&
      !line &&
      u.state !== "Investigate" &&
      !(u.call?.until > t)
    ) {
      u.goal.x = 0;
      u.goal.z =
        -115 + dir * (order === "Hold" ? 46 : order === "Advance" ? -92 : 0);
    }
    u.steer = null;
    u.update = t + 6 + this.rng() * 4;
  }
  // Teams move on separate paths around their company. Ten soldiers share a path,
  // with irregular individual spacing, local cover and independent step phases.
  formation(u) {
    const t = this.time;
    if (u.update <= t) this.route(u);
    const cover = u.contact > t || u.state === "Hold";
    let safe = 0;
    for (let a = 0; a < 20; a++) {
      let team = this.teams[u.i / 5 + a],
        angle = t * team.pace + team.phase;
      let wx = Math.sin(angle) * 9,
        wz = Math.cos(angle * 0.8) * 9;
      // Alternate moving elements and covering elements after contact.
      if (cover)
        wz += sign(u.side) * Math.sin(t * 0.32 + Math.PI * (a % 2)) * 6;
      const pl = u.platoons[team.pl];
      const stagger = Math.sin(pl.phase + t * 0.15);
      pl.task =
        pl.disrupted > t ? "Regroup" : cover && stagger < 0 ? "Cover" : u.state;
      team.task = team.disrupted > t ? "Regroup" : pl.task;
      if (team.task === "Regroup") {
        wx = -0.35 * (team.x - pl.x);
        wz = -0.35 * (team.z - pl.z);
      } else {
        wx += stagger * 11;
        wz += sign(u.side) * (team.task === "Cover" ? 10 : -7);
      }
      let tx = u.x + team.x + wx,
        tz = u.z + team.z + wz;
      const near = this.blocks.get(
        Math.floor(tx / 48) + 128 * Math.floor(tz / 48),
      );
      let bias = 0;
      if (cover) {
        bias = noise(tx * 0.023, tz * 0.023);
        if (near?.some((h) => h.hp > 0)) bias = 1;
        safe += bias;
      }
      if (cover && near) {
        const wall = near.find(
          (h) => h.hp > 0 && Math.abs(h.x - tx) < 16 && Math.abs(h.z - tz) < 17,
        );
        if (wall) {
          wx += clamp(wall.x - tx, -3, 3);
          wz += clamp(wall.z + sign(u.side) * 8 - tz, -4, 4);
        }
      }
      const wx0 = team.wx || 0,
        wz0 = team.wz || 0;
      wx = wx0 + clamp(wx - wx0, -2.1, 2.1);
      wz = wz0 + clamp(wz - wz0, -2.1, 2.1);
      team.deltaX = wx - wx0;
      team.deltaZ = wz - wz0;
      team.wx = wx;
      team.wz = wz;
      for (let k = 0; k < 5; k++) {
        const i = u.i + a * 5 + k;
        this.dx[i] += wx - wx0;
        this.dz[i] += wz - wz0;
      }
    }
    u.cover = safe * 0.034;
  }
  // Use the same local position for rendering, hit detection and player fire.
  position(u, i, out) {
    const local = this.local.get(i);
    if (this.riding[i] != null) {
      const v = this.vehicles[this.riding[i]];
      out.x = v.x;
      out.z = v.z;
      return out;
    }
    if (!local) {
      this.nominal(u, i, out);
      const q = this.dismount[i];
      if (q) {
        let t = clamp((this.time - q.time) / 85, 0, 1);
        out.x = q.x + (out.x - q.x) * t;
        out.z = q.z + (out.z - q.z) * t;
      }
      return out;
    }
    const k = clamp((this.time - local.time) * 4, 0, 1);
    out.x = local.px + (local.x - local.px) * k;
    out.z = local.pz + (local.z - local.pz) * k;
    return out;
  }
  nominal(u, i, out) {
    const team = this.teams[Math.floor(i / 5)],
      blend = 1 - ((this.time + 1e-7) % 1);
    let x = u.x + this.dx[i] - (team.deltaX || 0) * blend,
      z = u.z + this.dz[i] - (team.deltaZ || 0) * blend;
    x += Math.sin(i * 7 + this.time * 0.71) * 1.9;
    z += Math.cos(i * 4.7 + this.time * 0.55) * 2.2;
    formationPoint(this, u, i, x, z, out);
    x = out.x;
    z = out.z;
    const nearby = this.blocks.get(
      Math.floor(x / 48) + 128 * Math.floor(z / 48),
    );
    if (nearby)
      for (let h of nearby) {
        if (h.hp <= 0 || h.kind === "bridge") continue;
        let w = h.w + 0.34,
          l = h.l + 0.34;
        const dx = x - h.x,
          dz = z - h.z;
        if (Math.abs(dx) < w && Math.abs(dz) < l) {
          if (w - Math.abs(dx) < l - Math.abs(dz))
            x = h.x + Math.sign(dx || 1) * (w + 0.33);
          else z = h.z + Math.sign(dz || 1) * (l + 0.33);
        }
      }
    out.x = x;
    out.z = z;
    return out;
  }
  march(id, bn, x, z, heading = null) {
    const p = this.points[id],
      div = this.divisions[id];
    if (
      !p ||
      this.win !== null ||
      !Number.isFinite(x + z) ||
      !Number.isInteger(bn) ||
      bn < -1 ||
      bn >= div.battalions.length
    )
      return false;
    const whole = bn === -1;
    const group = this.units.filter(
      (u) => u.division === id && (whole || u.bn === bn),
    );
    const lead =
      group.find((u) => u.n && u.duty === "field") ||
      group.find((u) => u.n && u.duty !== "support");
    if (!lead) return false;
    objective(this, id, bn, x, z);
    const bearing = heading ?? Math.atan2(x - lead.x, lead.z - z);
    if (whole) {
      p.order = "Advance";
      for (const v of this.vehicles) {
        if (
          v.side ||
          v.hp <= 0 ||
          !["apc", "tank"].includes(v.kind) ||
          (v.assigned ?? this.closest(v).id) !== id
        )
          continue;
        v.assigned = id;
        v.goal = { x: x + this.rng() * 130 - 65, z: z + this.rng() * 76 - 38 };
      }
    }
    div.battalions.forEach((c, i) => {
      if (whole || i === bn) {
        c.destination = {
          x,
          z,
          whole,
          cos: Math.cos(bearing),
          sin: Math.sin(bearing),
        };
        c.order = whole ? "Auto" : "Advance";
      }
    });
    for (const u of group) {
      u.halt = null;
      u.response = null;
      this.route(u);
    }
    this.report(
      (whole ? p.name : div.battalions[bn].name) +
        " · March " +
        (dist(lead, { x, z }) / 1000).toFixed(1) +
        " km",
      "order",
    );
    signal(this, "copy", div.commander + "  /  Route confirmed.", p);
    return true;
  }
  order(id, action, bn = -1) {
    const p = this.points[id];
    if (
      !p ||
      this.win !== null ||
      !["Advance", "Hold", "Withdraw", "Auto"].includes(action)
    )
      return false;
    const div = this.divisions[id];
    if (!Number.isInteger(bn) || bn < -1 || bn >= div.battalions.length)
      return false;
    if (action === "Advance") {
      const c = div.battalions[Math.max(0, bn)];
      const q = c.destination;
      const lead = this.units.find(
        (u) => u.division === id && u.bn === Math.max(0, bn) && u.n,
      );
      const start = q || lead?.halt || p.posts[Math.max(0, bn)];
      return this.march(
        id,
        bn,
        start.x + (q?.sin || 0) * 500,
        start.z - (q?.cos ?? 1) * 500,
        q ? Math.atan2(q.sin, q.cos) : 0,
      );
    }
    for (const u of this.units)
      if (u.division === id && (bn === -1 || u.bn === bn)) {
        const c = div.battalions[u.bn];
        u.halt = action === "Hold" ? { x: u.x, z: u.z } : null;
      }
    div.battalions.forEach((c, i) => {
      if (bn === -1 || bn === i) c.destination = null;
    });
    if (bn !== -1) {
      div.battalions[bn].order = action;
      for (const u of this.units)
        if (u.division === id && u.bn === bn) this.route(u);
      this.report(div.battalions[bn].name + " · " + action, "order");
      return true;
    }
    signal(
      this,
      action === "Withdraw" ? "pull" : "copy",
      div.commander + "  /  " + action + " acknowledged.",
      p,
    );
    p.order = action;
    for (const bn of div.battalions) bn.order = "Auto";
    for (const u of this.units) if (!u.side && u.sector === id) this.route(u);
    for (const v of this.vehicles)
      if (
        !v.side &&
        v.hp > 0 &&
        !v.player &&
        ["apc", "tank"].includes(v.kind) &&
        (v.assigned ?? this.closest(v).id) === id
      ) {
        if (v.assigned === id && action === "Hold") {
          v.goal = { x: v.x, z: v.z };
          continue;
        }
        delete v.assigned;
        v.goal = {
          x: p.x + this.rng() * 158 - 79,
          z: p.z + (action === "Withdraw" ? 420 : 91),
        };
      }
    this.report(p.name + " · " + action, "order");
    return true;
  }
  closest(a) {
    return this.points.reduce((p, q) => (dist(p, a) < dist(q, a) ? p : q));
  }
  vehicle(side, kind, x, z, goal, speed = 5.5) {
    const hp =
      { tank: 210, apc: 145, ship: 420, heli: 100, jet: 110 }[kind] || 95;
    let v = {
      side,
      kind,
      x,
      z,
      goal,
      speed,
      angle: side ? Math.PI : 0,
      hp,
      max: hp,
      ready: this.time + this.rng() * 8,
      alt: kind === "heli" ? 36 : kind === "jet" ? 85 : 0,
      ammo: 32,
      fuel: 100,
    };
    this.vehicles.push(v);
    return v;
  }
  emit(type, obj) {
    this.events.push({ type, ...obj });
  }
  fire(from, to, duration, r, power, kind = "shell", collateral = 1, lag = 0) {
    // Reserve ammunition on order. A round only becomes airborne at launch.
    const shell = {
      ax: from.x,
      az: from.z,
      x: to.x,
      z: to.z,
      start: this.time + lag,
      end: this.time + lag + duration,
      r,
      power,
      kind,
      collateral,
      alt: from.alt || 0,
      side: from.side,
    };
    this.shells.push(shell);
    if (lag > 0) shell.launcher = this.vehicles.indexOf(from);
    else if (kind === "shell")
      this.emit("shot", { x: from.x, z: from.z, alt: from.alt });
  }
  fly(side, target, delay, kind = "jet", auto = false) {
    this.planes.push({
      side,
      x: target.x,
      z: target.z,
      pass: this.time + delay,
      drop: 0,
      kind,
      hp: 120,
      auto,
    });
  }
  available(id) {
    return (
      !this.planning &&
      this.win === null &&
      (id !== 1 || this.plan?.armies[0].air !== false) &&
      (id !== 3 || this.plan?.armies[0].helicopter !== false) &&
      supports[id] &&
      this.cool[id] <= this.time &&
      this.stock >= supports[id].cost &&
      ((id !== 0 && id !== 4) ||
        this.vehicles.reduce(
          (n, v) =>
            n +
            (!v.side && v.hp > 0 && v.kind === (id === 0 ? "gun" : "ship")
              ? Math.floor(v.ammo)
              : 0),
          0,
        ) >= 8) &&
      (id !== 2 || this.dispatch[0].armor >= 3) &&
      (![1, 2, 3, 5].includes(id) || this.hq.hp > 0) &&
      this.truce <= this.time
    );
  }
  command(id, x, z) {
    if (
      !this.available(id) ||
      !Number.isFinite(x + z) ||
      this.truce > this.time
    )
      return false;
    if (
      id === 2 &&
      (surface(this, x, z) === -1 || !canReach(this.bases[0], { x, z }))
    )
      return false;
    if (id === 5 && !dispatch(this, this.closest({ x, z }), 0, { x, z }))
      return false;
    this.cool[id] =
      this.time +
      supports[id].delay *
        ([0, 1, 4].includes(id) ? (intensity[this.plan?.pace]?.armor ?? 1) : 1);
    this.stock -= supports[id].cost;
    let p = this.closest({ x, z }),
      r = this.rng;
    if (id === 0 || id === 4) {
      const guns = this.vehicles.filter(
        (v) => !v.side && v.kind === (id === 4 ? "ship" : "gun") && v.hp > 0,
      );
      guns.sort((a, c) => dist(a, { x, z }) - dist(c, { x, z }));
      for (let k = 0; k < 8; k++) {
        const unit = guns.find((g) => g.ammo >= 1);
        unit.ammo--;
        this.fire(
          unit,
          {
            x: x + (k ? 36 * (r() - 0.5) : 0),
            z: z + (k ? 36 * (r() - 0.5) : 0),
          },
          1.4 + Math.max(0, dist(unit, { x, z }) - 1000) / 520,
          18,
          185,
          "shell",
          1,
          k * 0.38,
        );
      }
    } else if (id === 1)
      this.fly(
        0,
        { x, z },
        3 + Math.max(0, dist(this.bases[0], { x, z }) - 5000) / 140,
        "bomber",
      );
    else if (id === 2) {
      this.dispatch[0].armor -= 3;
      const base = this.bases[0];
      for (let k = -1; k <= 1; k++)
        this.vehicle(
          0,
          k ? "tank" : "apc",
          base.x + 36 + k * 12,
          base.z - 24,
          { x: x + 16 * k, z },
          12,
        );
    } else if (id === 3) {
      const base = this.bases[0];
      const heli = this.vehicle(0, "heli", base.x - 38, base.z, { x, z }, 54);
      heli.airlift = p.id;
    }
    if (id !== 5) this.report(supports[id].name + " · " + p.name, "order");
    return true;
  }
  recruit(id, n = 160) {
    let restored = 0;
    for (const u of this.units) {
      if (u.side || u.captured || u.sector !== id || u.n === 100) continue;
      for (let i = u.i; i < u.i + 100 && restored < n; i++)
        if (!this.hp[i]) {
          this.hp[i] = 100;
          if (u.leader < 0) u.leader = i;
          const sq = this.teams[Math.floor(i / 5)],
            pl = u.platoons[Math.floor((i - u.i) / 25)];
          if (sq.leader < 0) sq.leader = i;
          if (pl.leader < 0) pl.leader = i;
          u.n++;
          this.alive[0]++;
          restored++;
        }
    }
    this.recruited += restored;
    if (restored)
      this.report(
        restored + " replacements · " + this.points[id].name,
        "order",
      );
    return restored;
  }
  hurt(u, i, amount, zone = "body") {
    hitSoldier(this, u, i, amount);
    wound(this, i, amount, zone);
  }
  damageObject(v, amount) {
    if (v.hp <= 0) return;
    let before = v.hp;
    v.hp = Math.max(0, v.hp - amount);
    if (
      v.floors > 1 &&
      v.hp &&
      Math.ceil((v.floors * v.hp) / v.max) < (v.remaining ?? v.floors)
    )
      v.shedAt ??= this.time + 0.65;
    if (v.floors && before !== v.hp) {
      if (before >= v.max * 0.45 && v.hp < v.max * 0.45)
        this.emit("creak", { x: v.x, z: v.z });
      if (
        [0.68, 0.55, 0.45].some(
          (k) => before >= v.max * k && v.hp < v.max * k,
        ) ||
        !v.hp
      )
        this.damage++;
      if (before > v.max * 0.68 && v.hp <= v.max * 0.68)
        this.emit("glass", { x: v.x, z: v.z });
      if (v.hp < v.max * 0.45 && !v.burn) v.burn = this.time + 32;
    }
    if (v.hp <= 0) {
      if (v.alt > 0) {
        v.crashing = true;
        return;
      }
      this.emit("collapse", { x: v.x, z: v.z, kind: v.kind, floors: v.floors });
      if (["tower", "bridge", "base", "ship"].includes(v.kind))
        this.report(this.closest(v).name + " · " + v.kind + " lost", "alert");
    }
  }
  blast({ x, z, r, power, collateral = 1 }) {
    const sector = this.closest({ x, z });
    if (power >= 110 && dist({ x, z }, sector) < 155 && r >= 14) {
      if (sector.power <= this.time)
        this.report(sector.name + " · power lost", "alert");
      sector.power = this.time + 85;
    }
    if (this.player) {
      const d = dist(this.player, { x, z });
      if (d < r * 3.2) {
        this.player.deaf = this.time + Math.max(0.5, 4 - d / (r * 0.8));
        this.player.shock = 1;
      }
    }
    this.emit("blast", { x, z, r, cut: collateral === 1 || r >= 20 });
    this.scars.push({ x, z, r, cut: collateral === 1 || r >= 20 });
    if (this.scars.length > 3200) this.scars.shift();
    const pt = {};
    const exposed =
      this.player &&
      this.time >= this.player.safe &&
      dist(this.player, { x, z }) < r &&
      sight(
        this,
        { x, z, y: height(x, z) + 0.8 },
        {
          x: this.player.x,
          z: this.player.z,
          y:
            floorFor(this, this.player) +
            (this.player.swimming ? 0.71 : this.player.eye),
        },
      );
    for (let u of this.units) {
      if (
        u.duty !== "field" ||
        !u.n ||
        Math.abs(u.x - x) > r * 2.4 + 184 ||
        Math.abs(u.z - z) > r * 2.4 + 184
      )
        continue;
      for (let i = u.i; i < u.i + 100; i++) {
        if (this.riding[i] != null || !this.hp[i] || this.inCare[i] === 2)
          continue;
        this.position(u, i, pt);
        let d = Math.hypot(pt.x - x, pt.z - z);
        if (d < r * 2.4) {
          const squad = this.teams[Math.floor(i / 5)];
          const recover = this.time + 0.65 + 2.1 * (1 - d / (r * 2.4));
          squad.duckUntil = Math.max(squad.duckUntil || 0, recover);
          if (squad.lastBlast !== this.time) {
            squad.lastBlast = this.time;
            u.fear = Math.min(100, u.fear + 2);
          }
          const s = this.local.get(i);
          if (s) {
            s.duckUntil = recover;
            s.stunned = this.time + 0.27 + (i % 5) * 0.08;
            s.cover = null;
          }
        }
        if (d < r) {
          const blocked =
            d > 2 &&
            !sight(
              this,
              { x, z, y: surface(this, x, z) + 1.1 },
              {
                x: pt.x,
                z: pt.z,
                y:
                  (this.local.has(i)
                    ? floorFor(this, this.local.get(i), pt.x, pt.z)
                    : soldierFloor(this, pt.x, pt.z)) + 1.25,
              },
            );
          this.hurt(
            u,
            i,
            power * (1 - d / r) * (1 - u.cover * 0.5) * (blocked ? 0.12 : 1),
          );
        }
      }
    }
    for (let list of [this.vehicles, this.houses])
      for (let v of list) {
        if (v.hp <= 0) continue;
        let d = Math.max(
          0,
          Math.hypot(v.x - x, v.z - z, v.alt || 0) - (v.floors ? 6 : 2),
        );
        if (d < r)
          this.damageObject(
            v,
            power * (1 - d / r) * (v.floors ? collateral : 1),
          );
      }
    if (exposed) {
      injure(this, power * (1 - dist(this.player, { x, z }) / r));
    }
  }
  nearest(a, max) {
    return closestUnit(this, a, max, 1 - a.side);
  }
  logistics() {
    const t = this.time,
      r = this.rng;
    this.stock = Math.min(
      100,
      this.stock + (this.hq.hp > 0 ? 0.19 : 0.056) + (this.pact ? 0.084 : 0),
    );
    supplyTick(this);
    for (const p of this.points) p.pressure = [0, 0];
    for (let h of this.houses)
      if (h.burn > t) {
        if (h.hp > 0) this.damageObject(h, 0.67);
        if (r() < 0.18) this.emit("smolder", { x: h.x, z: h.z });
        if (r() < 0.008)
          for (let k of this.houses)
            if (!k.burn && k.hp > 0 && k !== h && dist(k, h) < 29) {
              k.burn = t + 22;
              break;
            }
      }
  }
  think() {
    const tempo = intensity[this.plan?.pace] || intensity.standard;
    let r = this.rng,
      t = this.time;
    rebuildGrid(this);
    const second = this.tick % 4 === 0,
      peace = this.truce > t;
    if (second) {
      openingWave(this);
      staffTick(this);
      this.logistics();
      assess(this);
      operations(this);
      care(this);
    }
    if (this.tick % 2 === 0) scanDrone(this);
    if (this.player) localAI(this);
    for (let u of this.units) {
      if (!u.n || u.duty !== "field") continue;
      const p = this.points[u.sector];
      if (second) {
        commandTick(this, u);
        if (!u.n) continue;
        this.formation(u);
        // Count physical presence at the nearest post, including visiting divisions.
        const area = this.closest(u);
        const post = area.posts.reduce((a, q) =>
          dist(u, a) < dist(u, q) ? a : q,
        );
        const d = dist(u, post);
        if (d < 205) {
          const influence =
            u.n *
            (1 - d / 210) *
            (0.42 + u.morale * 0.0058) *
            (0.65 + 0.35 * Math.min(1, u.ammo / 18));
          post.pressure[u.side] += influence;
          area.pressure[u.side] += influence;
        }
      }
      if (peace || t < u.ready || u.ammo < 1) continue;
      const sniper = u.role === "sniper";
      u.ready = t + ((sniper ? 5 : 2.8) + r() * 3.5) * tempo.rifle;
      const enemy = this.nearest(u, sniper ? 525 : 340);
      if (!enemy) continue;
      let fired = false;
      const strength =
        (u.disoriented ? 0.58 : 1) *
        (0.7 + u.morale * 0.003) *
        (0.55 + Math.min(1, u.ammo / 28) * 0.45) *
        (u.role === "special" ? 1.4 : 1);
      const n = Math.ceil(u.n * 0.019);
      for (let j = 0; j < n; j++) {
        const i = enemy.i + Math.floor(r() * 100),
          shooter = u.i + Math.floor(r() * 100);
        if (
          !this.hp[i] ||
          !this.hp[shooter] ||
          this.riding[i] != null ||
          this.riding[shooter] != null ||
          this.local.get(shooter)?.stunned > t ||
          this.local.get(shooter)?.climbing ||
          this.inCare[i] === 2 ||
          this.inCare[shooter] === 2
        )
          continue;
        const a = this.position(u, shooter, {}),
          c = this.position(enemy, i, {});
        a.y =
          (this.local.has(shooter)
            ? floorFor(this, this.local.get(shooter), a.x, a.z)
            : soldierFloor(this, a.x, a.z)) + 1.5;
        c.y =
          (this.local.has(i)
            ? floorFor(this, this.local.get(i), c.x, c.z)
            : soldierFloor(this, c.x, c.z)) + 1.2;
        if (dist(a, c) > (sniper ? 485 : 322) || !sight(this, a, c)) continue;
        if (!fired) {
          registerContact(this, u, enemy, c);
          fired = true;
          u.ammo--;
        }
        enemy.fear = Math.min(100, enemy.fear + 1.35);
        if (
          this.player &&
          (dist(a, this.player) < 195 || dist(c, this.player) < 195)
        ) {
          aimed(
            this,
            a,
            c,
            u.side,
            shooter,
            sniper ? 0.52 : 1.2,
            sniper ? 1.65 : strength,
          );
          this.emit("rifle", {
            ...a,
            tx: c.x,
            tz: c.z,
            ty: c.y,
            physical: true,
          });
          continue;
        }
        this.emit("burst", { ...a, tx: c.x, tz: c.z, ty: c.y });
        if (r() > (sniper ? 0.76 : 0.57) * strength * (1 - enemy.cover * 0.55))
          continue;
        this.hurt(
          enemy,
          i,
          (sniper ? 85 : 28 + r() * 28) * strength * (1 - enemy.cover),
        );
      }
      if (fired && u.n < 55 && u.retreat < t && r() < 0.17) {
        u.retreat = t + 95;
        this.route(u);
      }
    }
    if (second) planFronts(this);
    for (let v of this.vehicles) {
      if (
        v.hp <= 0 ||
        v.player ||
        v.parked ||
        v.kind === "ambulance" ||
        v.kind === "truck"
      )
        continue;
      let p = this.closest(v);
      if (second) {
        // Armor can support infantry on a post but cannot occupy the district by itself.
        if (["tank", "apc"].includes(v.kind)) {
          const post = p.posts.find((q) => dist(v, q) < 135);
          if (post && post.pressure[v.side] > 0) {
            const strength = v.kind === "tank" ? 14 : 8;
            post.pressure[v.side] += strength;
            p.pressure[v.side] += strength;
          }
        }
        if (v.alt && !peace) {
          const threat = this.nearest(v, 185);
          if (
            threat &&
            threat.ammo >= 1 &&
            r() < 0.08 &&
            visible(this, threat, v)
          ) {
            threat.ammo--;
            this.damageObject(v, 12);
            this.emit("burst", {
              x: threat.x,
              y: surface(this, threat.x, threat.z) + 1.5,
              z: threat.z,
              tx: v.x,
              tz: v.z,
              ty: surface(this, v.x, v.z) + v.alt,
            });
            if (!v.hp) continue;
          }
        }
        if (v.airlift !== undefined && dist(v, v.goal) < 12) {
          if (dist(p, v) < 600) {
            this.recruit(v.airlift, 120);
            p.ammo = Math.min(100, p.ammo + 25);
          }
          cache(this, v);
          this.report(p.name + " · Airlift arrived", "order");
          delete v.airlift;
          v.returnFlight = true;
          v.goal = { ...this.bases[v.side] };
        }
        if (v.returnFlight && dist(v, v.goal) < 16) {
          v.parked = true;
          v.alt = 0;
        }
      }
      if (v.returnFlight || v.airlift !== undefined) continue;
      if (peace || v.ready > t || v.hp <= 0 || v.ammo < 1) continue;
      let gun = v.kind === "gun" || v.kind === "ship",
        enemy = gun
          ? Object.values(this.intel[v.side])
              .filter(
                (c) =>
                  t - c.time < 9 &&
                  dist(v, c) < (v.kind === "ship" ? 2150 : 1150),
              )
              .sort((a, c) => dist(a, v) - dist(c, v))[0]
          : this.nearest(v, 300);
      v.ready =
        t + ((gun ? 19 : 8) + r() * 10) * (gun ? tempo.gun : tempo.armor);
      if (!gun) {
        let range = enemy ? dist(v, enemy) : 330;
        for (let other of this.vehicles)
          if (
            other.side !== v.side &&
            other.hp > 0 &&
            dist(v, other) < range &&
            !other.alt &&
            !other.parked &&
            other.kind !== "ambulance"
          ) {
            enemy = other;
            range = dist(v, other);
          }
      }
      if (!enemy) continue;
      if (!gun) {
        if (!visible(this, v, enemy)) continue;
        note(this, v.side, enemy);
      }
      if (
        this.units.some(
          (u) =>
            u.duty === "field" &&
            u.n &&
            u.side === v.side &&
            dist(u, enemy) < 55,
        )
      )
        continue;
      let spread = enemy.kind ? 12 : 104,
        target = {
          x: enemy.x + (r() - 0.5) * spread,
          z: enemy.z + (r() - 0.5) * spread,
        };
      v.aim = Math.atan2(v.x - target.x, v.z - target.z);
      v.ammo--;
      this.fire(
        v,
        target,
        gun ? 3.1 : 1.15,
        gun ? 14 : 10,
        gun ? 124 : 103,
        "shell",
        gun ? tempo.damage : 0.117,
      );
      if (gun)
        for (let h = 1; h < tempo.rounds && v.ammo >= 1; h++) {
          v.ammo--;
          this.fire(
            v,
            { x: target.x + (r() - 0.5) * 54, z: target.z + (r() - 0.5) * 54 },
            3.1,
            14,
            124,
            "shell",
            tempo.damage,
            h * 0.62,
          );
        }
    }
    if (second && !peace && this.player?.hp > 0) {
      const p = this.closest(this.player);
      for (const post of p.posts)
        if (dist(post, this.player) < 55) {
          p.pressure[0] += 30;
          post.pressure[0] += 30;
        }
    }
    if (second && !peace)
      for (let p of this.points) {
        const old = owner(p);
        const friendly = p.posts.filter((q) => owner(q) === 0).length;
        const hostile = p.posts.filter((q) => owner(q) === 1).length;
        const target =
          friendly >= 3 ? 1 : hostile >= 3 ? -1 : (friendly - hostile) * 0.2;
        p.control += clamp(target - p.control, -0.024, 0.024);
        let side = owner(p);
        if (old !== side && side === 0) {
          xp(this, 15);
          signal(this, "secure", p.name + "  /  Sector secure.", p);
        }
        if (old !== side)
          this.report(
            p.name +
              " · " +
              (side < 0 ? "contested" : labels[side] + " control"),
            side === 0 ? "order" : "alert",
          );
        if (side >= 0) this.score[side] += this.mission === p.id ? 2 : 1;
      }
    if (!this.endless && this.tick >= this.limit * 4) this.finish();
  }
  finish(
    reason = "Time elapsed",
    winner = +(
      this.score[1] + this.alive[1] / this.total >
      this.score[0] + this.alive[0] / this.total
    ),
  ) {
    if (this.win !== null) return;
    this.career.wars++;
    if (winner === 0) {
      this.career.wins++;
      xp(this, 75);
    }
    this.win = winner;
    this.reason = reason;
    this.report(reason);
  }
  step(dt) {
    if (this.planning || this.win !== null) return;
    this.time += dt;
    fieldTick(this, dt);
    moveDrone(this, dt);
    for (let list of [this.units, this.vehicles])
      for (let u of list) {
        if (u.crashing) {
          u.alt -= dt * 28;
          u.x -= Math.sin(u.angle) * dt * 18;
          u.z -= Math.cos(u.angle) * dt * 18;
          if (u.alt <= 0) {
            u.crashing = false;
            u.alt = 0;
            this.blast({ x: u.x, z: u.z, r: 19, power: 145 });
            this.emit("collapse", { x: u.x, z: u.z, kind: u.kind });
          }
          continue;
        }
        if (
          (u.duty && u.duty !== "field") ||
          u.n === 0 ||
          u.hp <= 0 ||
          u.kind === "gun" ||
          u.player
        )
          continue;
        if (u.parked) continue;
        if (u.detour && (dist(u, u.detour) < 2.4 || this.time > u.detour.until))
          delete u.detour;
        const goal =
          u.detour ||
          u.steer ||
          (u.kind && !u.alt && u.kind !== "ship"
            ? navigate(this, u, u.goal)
            : u.goal);
        if (!goal) continue;
        let d = dist(u, goal);
        if (d < 2) continue;
        let speed = u.speed;
        if (!u.kind && !u.engaged && d > 125 && !(u.contact > this.time))
          speed *= 1.92;
        if (!u.kind) speed *= 1 - u.fatigue * 0.003;
        if (u.kind) {
          if (u.fuel <= 0) continue;
          u.angle = Math.atan2(u.x - goal.x, u.z - goal.z);
          u.fuel = Math.max(
            0,
            u.fuel -
              speed * dt * (u.kind === "truck" || u.alt ? 0.0014 : 0.009),
          );
        } else if (u.contact > this.time && u.state !== "Reserve")
          speed *= u.role === "special" ? 0.73 : 0.46;
        let s = Math.min(1, (dt * speed) / d);
        const nx = u.x + (goal.x - u.x) * s,
          nz = u.z + (goal.z - u.z) * s;
        if (
          u.kind &&
          !u.alt &&
          u.kind !== "ship" &&
          surface(this, nx, nz) === -1
        ) {
          u.waiting = "No crossing";
          continue;
        }
        u.x = nx;
        u.z = nz;
        if (!u.alt && u.kind !== "ship") {
          if (u.kind) {
            const nearby = this.blocks.get(
              Math.floor(u.x / 48) + 128 * Math.floor(u.z / 48),
            );
            if (nearby)
              for (const h of nearby) {
                if (h.hp <= 0 || h.kind === "bridge") continue;
                let dx = u.x - h.x,
                  dz = u.z - h.z;
                const w = h.w + 2.1,
                  l = h.l + 2.1;
                if (Math.abs(dx) < w && Math.abs(dz) < l) {
                  // Commit a truck to one side of the building until it clears the
                  // next corner. Recomputing the nearest face each frame can stall it.
                  if (u.kind === "truck") {
                    const alongZ = w - Math.abs(dx) < l - Math.abs(dz);
                    const sx = Math.sign(dx || 1),
                      sz = Math.sign(dz || 1);
                    if (alongZ) u.x = h.x + sx * w;
                    else u.z = h.z + sz * l;
                    u.detour = {
                      x:
                        h.x +
                        (alongZ ? sx : Math.sign(goal.x - h.x || sx)) * (w + 4),
                      z:
                        h.z +
                        (alongZ ? Math.sign(goal.z - h.z || sz) : sz) * (l + 4),
                      until: this.time + 3,
                    };
                  } else if (w - Math.abs(dx) < l - Math.abs(dz)) {
                    u.x = h.x + Math.sign(dx || 1) * w;
                    u.z += Math.sign(dz || 1) * speed * dt;
                  } else {
                    u.z = h.z + Math.sign(dz || 1) * l;
                    u.x += Math.sign(dx || 1) * speed * dt;
                  }
                }
              }
          }
        }
      }
    for (let p of this.planes) {
      if (this.truce > this.time) {
        p.drop = 6;
        continue;
      }
      const dir = sign(p.side);
      while (
        p.hp > 0 &&
        p.drop < 6 &&
        this.time >= p.pass - 1.4 + p.drop * 0.16
      ) {
        const q = (p.drop++ - 2.5) * 14;
        this.fire(
          { x: p.x + dir * (q - 87), z: p.z - dir * 19, side: p.side },
          { x: p.x + dir * q, z: p.z + dir * q * 0.22 },
          1,
          22,
          212,
          "bomb",
          p.auto ? 0.32 : 1,
        );
      }
    }
    this.planes = this.planes.filter((p) => this.time < p.pass + 10);
    for (let j = this.shells.length - 1; j >= 0; j--) {
      const shell = this.shells[j];
      if (shell.launcher !== undefined) {
        const v = this.vehicles[shell.launcher];
        if (!v?.hp || this.truce > this.time) {
          this.shells.splice(j, 1);
          continue;
        }
        if (this.time < shell.start) continue;
        delete shell.launcher;
        shell.ax = v.x;
        shell.az = v.z;
        this.emit("shot", { x: v.x, z: v.z, alt: v.alt });
      }
      if (shell.end <= this.time) this.blast(this.shells.splice(j, 1)[0]);
    }
    while (this.tick < Math.floor(this.time * 4 + 1e-7) && this.win === null) {
      this.tick++;
      this.think();
    }
  }
}
