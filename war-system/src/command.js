import { serviceStrength } from "./forces.js";
import { replenish } from "./logistics.js";
import { clamp } from "./terrain.js";
export const ranks = [
  "Private",
  "Corporal",
  "Sergeant",
  "Lieutenant",
  "Captain",
  "Colonel",
  "General",
];
export const thresholds = [0, 45, 125, 255, 445, 705, 1025];
export const scopes = [
  "Self",
  "Fire team",
  "Squad",
  "Platoon",
  "Company",
  "Battalion",
  "Army",
];
export const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const key = (x, z) => Math.floor(x / 320) + 256 * Math.floor(z / 320);
export function rebuildGrid(b) {
  b.grid.clear();
  for (const u of b.units)
    if (u.n && u.duty === "field") {
      const k = key(u.x, u.z);
      if (!b.grid.has(k)) b.grid.set(k, []);
      b.grid.get(k).push(u);
    }
}
export function closestUnit(b, a, r, side, exclude) {
  let best = null,
    sq = r * r;
  if (!b.grid.size) rebuildGrid(b);
  const delta = Math.ceil((r + 5) / 320),
    center = key(a.x, a.z);
  for (let i = -delta; i <= delta; i++)
    for (let j = -delta; j <= delta; j++) {
      const cell = b.grid.get(center + i + j * 256);
      if (cell)
        for (const u of cell)
          if (u !== exclude && u.side === side && u.n && u.duty === "field") {
            const d = (u.x - a.x) ** 2 + (u.z - a.z) ** 2;
            if (d < sq) {
              best = u;
              sq = d;
            }
          }
    }
  return best;
}
export function signal(b, code, text, source, radio = true) {
  if (b.time < b.nextSignal) return;
  b.nextSignal = b.time + 3.3;
  b.transmission = { code, text, until: b.time + 3, radio };
  b.emit("voice", { code, radio, x: source.x, z: source.z });
}
export function xp(b, n) {
  const c = b.career;
  c.xp += n;
  while (c.xp >= thresholds[c.rank + 1]) {
    c.rank++;
    b.report("Promoted to " + ranks[c.rank], "order");
    c.award = b.time + 5;
  }
}
export function setup(b) {
  b.grid = new Map();
  b.nextSignal = 0;
  b.career = { xp: 0, rank: 0, aid: 0, marks: 0, wars: 0, wins: 0 };
  b.surrendered = [0, 0];
  b.rescued = [0, 0];
  b.casualties = [];
  b.hospitals = [];
  b.factions = ["Vanguard", "Dominion"];
  b.armies = [{ commander: "Marlow" }, { commander: "Voss" }];
  b.points.forEach((p) => {
    p.power = 0;
    p.posts = [0, -1, 1, -2, 2].map((lane, i) => ({
      x: p.x + lane * 354,
      z: p.z,
      id: i,
      control: p.control,
      pressure: [0, 0],
    }));
    for (const side of [0, 1]) {
      const x = p.x + (side ? -115 : 115),
        z = p.z + (side ? -570 : 570);
      b.house(x, z, "hospital", 1, 380);
      const v = b.vehicle(side, "ambulance", x + 14, z, { x: x + 14, z }, 16);
      b.hospitals.push({
        x,
        z,
        side,
        sector: p.id,
        building: b.houses.length - 1,
        truck: b.vehicles.indexOf(v),
        patients: [],
        treated: 0,
      });
    }
  });
  for (const u of b.units) {
    const div = b.divisions[u.division],
      bn = div.battalions[u.bn],
      army = b.armies[u.side];
    div.leader ??= u.i + 3;
    bn.leader ??= u.i + 2;
    army.leader ??= u.i + 4;
    bn.commander ??= "Lt Col. " + bn.name;
  }
  rebuildGrid(b);
}
export function succession(b, u, i) {
  const div = b.divisions[u.division],
    bn = div.battalions[u.bn],
    army = b.armies[u.side];
  function appoint(level, label, ok) {
    if (level.leader !== i) return;
    let officer = -1;
    for (const a of b.units)
      if (a.n && ok(a)) {
        for (let k = a.i; k < a.i + 100; k++)
          if (b.hp[k]) {
            officer = k;
            break;
          }
        if (officer >= 0) break;
      }
    level.leader = officer;
    level.disrupted = b.time + 16;
    level.commander = officer < 0 ? "Vacant" : "Acting " + (officer + 1);
    if (level !== u) {
      b.report(label + " · " + level.commander, "alert");
      if (!u.side) signal(b, "lead", "HQ  /  Change of command. Regroup.", u);
    }
  }
  appoint(u, "Company", (a) => a === u);
  appoint(bn, bn.name, (a) => a.division === u.division && a.bn === u.bn);
  appoint(div, "Division " + (u.sector + 1), (a) => a.division === u.division);
  appoint(army, b.factions[u.side], (a) => a.side === u.side);
  const sq = b.teams[Math.floor(i / 5)],
    pl = u.platoons[Math.floor((i - u.i) / 25)];
  for (const [g, n] of [
    [sq, 5],
    [pl, 25],
  ]) {
    if (g.leader !== i) continue;
    g.leader = -1;
    for (let j = g.start; j < g.start + n; j++)
      if (b.hp[j]) {
        g.leader = j;
        break;
      }
    g.disrupted = b.time + 9;
  }
}
export function hitSoldier(b, u, i, amount) {
  if (!b.hp[i]) return;
  b.hp[i] = Math.max(0, b.hp[i] - amount);
  u.fear = Math.min(100, u.fear + 3);
  u.morale = Math.max(0, u.morale - (b.hp[i] ? 0.32 : 2));
  if (!b.hp[i]) {
    b.alive[u.side]--;
    u.n--;
    succession(b, u, i);
  } else if (b.hp[i] < 53 && !b.inCare[i]) {
    b.inCare[i] = 1;
    b.casualties.push({ i, since: b.time });
  }
}
export function commandTick(b, u) {
  const t = b.time,
    p = b.points[u.sector],
    div = b.divisions[u.division],
    bn = div.battalions[u.bn],
    fighting = u.contact > t;
  const disrupted = [b.armies[u.side], div, bn, u].some((g) => g.disrupted > t);
  const supplied = replenish(b, u, fighting) || u.ammo > 20;
  u.fatigue = clamp(
    u.fatigue + (fighting ? 0.38 : range(u, u.goal) > 4 ? 0.08 : -0.52),
    0,
    100,
  );
  u.fear = clamp(u.fear - (fighting ? 0.6 : 2), 0, 100);

  u.morale = clamp(
    u.morale +
      (disrupted ? -0.7 : !supplied ? -0.19 : fighting ? -0.026 : 0.38) -
      u.fear * 0.003,
    0,
    100,
  );
  if (
    fighting &&
    u.morale < 18 &&
    u.n < 32 &&
    !closestUnit(b, u, 330, u.side, u)
  ) {
    u.captured = true;
    u.state = "Surrender";
    b.surrendered[u.side] += u.n;
    for (let i = u.i; i < u.i + 100; i++)
      if (b.hp[i]) {
        b.hp[i] = 0;
        u.n--;
        b.alive[u.side]--;
      }
    for (const g of [bn, div, b.armies[u.side]])
      if (g.leader >= u.i && g.leader < u.i + 100) succession(b, u, g.leader);
    b.report(p.name + " · " + bn.name + " company surrendered", "alert");
    return;
  }
  if (
    (u.morale < 27 || u.fear > 73 || u.fatigue > 88 || u.ammo < 4) &&
    fighting &&
    u.retreat < t
  ) {
    u.retreat = t + 65;
    u.update = 0;
  }
  if (fighting && u.reports < t) {
    u.reports = t + 9;
    bn.contact = t + 15;
    if (!u.side && b.player && range(u, b.player) < 150)
      signal(
        b,
        "contact",
        bn.name + "  /  Contact ahead. Find cover.",
        u,
        false,
      );
  }
  u.disoriented = disrupted;
}
export function assess(b) {
  for (const p of b.points) {
    for (const post of p.posts) {
      if (b.time >= b.truce)
        post.control = clamp(
          post.control +
            clamp(
              (post.pressure[0] - post.pressure[1]) * 0.00054,
              -0.035,
              0.035,
            ),
          -1,
          1,
        );
      post.pressure = [0, 0];
    }
    for (const side of [0, 1]) {
      const div = b.divisions[p.id + side * 5],
        sign = side ? -1 : 1;
      const weak = p.posts.reduce((a, q) =>
        q.control * sign < a.control * sign ? q : a,
      );
      div.priority = weak.id;
      for (const [k, c] of div.battalions.entries()) {
        const front = p.posts[k].control * sign;
        c.intent =
          front < -0.25 || (weak.id === k && front < 0.28)
            ? "Advance"
            : front > 0.58
              ? "Hold"
              : c.contact > b.time
                ? "Reinforce"
                : "Patrol";
      }
    }
  }
}
export function care(b) {
  const p = b.player;
  for (const h of b.hospitals) {
    const v = b.vehicles[h.truck],
      open = b.houses[h.building].hp > 0;
    if (!v?.hp || !open) {
      delete h.waiting;
      for (const j of h.patients) b.inCare[j] = 0;
      h.patients = [];
      continue;
    }
    if (h.patients.length && range(h, v) < 22) {
      for (const j of h.patients) {
        if (b.hp[j]) {
          b.hp[j] = 100;
          delete b.wounds[j];
          h.treated++;
          b.rescued[h.side]++;
        }
        b.inCare[j] = 0;
      }
      h.patients = [];
    }
    if (!h.patients.length && h.waiting !== undefined) {
      const i = h.waiting,
        u = b.units[Math.floor(i / 100)];
      if (!b.hp[i] || b.hp[i] >= 53 || b.time > h.until) {
        delete h.waiting;
        v.goal = { x: h.x + 14, z: h.z };
        continue;
      }
      const q = b.position(u, i, {});
      if (range(q, v) < 23) {
        h.patients.push(i);
        b.inCare[i] = 2;
        delete h.waiting;
        v.goal = { x: h.x + 14, z: h.z };
        v.fuel = 100;
      } else v.goal = { ...q };
    }
    if (p && !h.side && range(p, h) < 24) {
      p.hp = Math.min(100, p.hp + 12);
      p.reserve = Math.max(p.reserve, p.weapon ? 36 : 120);
      p.wound = null;
      p.bleed = 0;
      p.blood = 100;
      p.kits = 2;
    }
  }
  b.casualties = b.casualties.filter((c) => {
    const i = c.i,
      u = b.units[Math.floor(i / 100)];
    if (!b.hp[i] || (b.hp[i] >= 53 && !b.wounds[i]) || !b.inCare[i]) {
      b.inCare[i] = 0;
      return false;
    }
    if (b.inCare[i] === 2) return true;
    const h = b.hospitals[2 * u.sector + u.side],
      pl = u.platoons[Math.floor((i - u.i) / 25)];
    if (
      b.hp[i] < 22 &&
      h.waiting === undefined &&
      !h.patients.length &&
      b.vehicles[h.truck]?.hp &&
      b.houses[h.building].hp &&
      b.time - c.since < 60
    ) {
      h.waiting = i;
      h.until = b.time + 110;
    }
    if (h.waiting === i) return true;
    const medic = pl.start + 9;
    if (b.hp[medic] && b.riding[medic] == null && medic !== i) {
      const m = b.local.get(medic),
        q = b.local.get(i);
      if (m && q && range(m, q) > 3) {
        m.aid = i;
        return true;
      }
      if (
        b.time - c.since >
        (serviceStrength(b, u.division, "Medical") ? 4 : 7)
      ) {
        b.hp[i] = Math.min(100, b.hp[i] + 47);
        delete b.wounds[i];
        b.rescued[u.side]++;
        b.inCare[i] = 0;
        if (m) delete m.aid;
        return false;
      }
    }
    return true;
  });
  if (!p || p.hp <= 0) return;
  if (b.tick % 20 === 0) {
    const sector = b.closest(p),
      near = sector.posts.some((q) => range(q, p) < 62);
    if (near && b.truce <= b.time) xp(b, 3);
  }
  if ((p.hp < 65 || p.bleed) && b.time - p.hurt > 5) {
    for (const s of b.local.values())
      if (!s.u.side && s.i % 25 === 9 && range(s, p) < 22) {
        s.assist = b.time + 3;
        if (range(s, p) < 3.4) {
          p.hp = Math.min(100, p.hp + 14);
          p.wound = null;
          p.bleed = 0;
          p.blood = 100;
          signal(b, "medic", "Medic  /  Stay still. I have you.", p, false);
        }
        break;
      }
  }
}
export function injure(b, n) {
  const p = b.player;
  if (!p || b.time < p.safe) return;
  p.hp = Math.max(0, p.hp - n);
  if (n > 14) p.bleed = Math.max(p.bleed || 0, 1.1);
  p.hurt = b.time;
  p.wound = ["Leg", "Arm", "Chest"][Math.floor(b.rng() * 3)];
}
export function fieldOrder(b) {
  const v = b.player,
    rank = b.career.rank;
  if (!v || !rank || v.called > b.time) return false;
  const near = closestUnit(b, v, 410, 0);
  if (!near) return false;
  const pt = { x: v.x, z: v.z, until: b.time + 32 };
  const i =
    [...b.local.values()]
      .filter((s) => s.u === near)
      .sort((a, c) => range(a, v) - range(c, v))[0]?.i ?? near.i;
  if (rank < 4) {
    const n = [1, 2, 5, 25][rank];
    const first =
      rank === 1
        ? Math.floor(i / 5) * 5 + Math.min(3, i % 5)
        : Math.floor(i / n) * n;
    for (let j = first; j < first + n; j++)
      b.teams[Math.floor(j / 5)].call = { ...pt, first, n };
  } else
    for (const u of b.units)
      if (
        !u.side &&
        u.duty === "field" &&
        u.n &&
        (rank === 6 ||
          (rank === 5 && u.division === near.division && u.bn === near.bn) ||
          u === near)
      ) {
        u.call =
          rank === 6
            ? {
                ...pt,
                x: b.points[u.sector].x + u.flank,
                z: b.points[u.sector].z + u.line * 360 - 85,
              }
            : pt;
        u.update = 0;
      }
  v.called = b.time + 20;
  signal(b, "rally", "Vanguard  /  " + scopes[rank] + " responding.", v);
  return true;
}
