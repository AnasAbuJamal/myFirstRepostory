import { rebuildGrid } from "./command.js";
import { supply, link } from "./logistics.js";
import { roster } from "./forces.js";
export {
  intensity,
  createPlan,
  callsign,
  setDuties,
  resizeRoster,
  equipment,
  summary,
  launch,
  openingWave,
};
var intensity = {
  standard: {
    name: "Standard",
    gun: 1,
    armor: 1,
    rifle: 1,
    air: 108,
    threshold: 29,
    rounds: 1,
    damage: 0.117,
  },
  heavy: {
    name: "Heavy",
    gun: 0.65,
    armor: 0.8,
    rifle: 0.83,
    air: 44,
    threshold: 8,
    rounds: 2,
    damage: 0.31,
  },
  massive: {
    name: "Massive",
    gun: 0.44,
    armor: 0.63,
    rifle: 0.69,
    air: 24,
    threshold: 3,
    rounds: 3,
    damage: 0.48,
  },
};
function createPlan(battle) {
  return {
    seed: battle.seed,
    blueSize: battle.sizes[0],
    redSize: battle.sizes[1],
    duration: battle.endless ? "open" : String(battle.limit / 60),
    pace: "heavy",
    opening: "combined",
    delay: 4,
    sector: 2,
    view: "drone",
    speed: 1,
    light: "day",
    scope: "selected",
    armies: [0, 1].map(() => ({
      deployment: "normal",
      armor: "full",
      guns: "full",
      air: true,
      helicopter: true,
      navy: true,
      stocks: 100,
      service: "Transport",
    })),
    units: {},
  };
}
var callsign = (i) => [i.side, i.sector, i.bn].join("/");
function setDuties(battle, plan) {
  for (let t of battle.units) {
    let n = plan.armies[t.side].deployment;
    if (battle.sizes[t.side] === 2500)
      t.duty =
        t.bn === 1
          ? "support"
          : t.bn === 3 || (n === "light" && t.bn === 4)
            ? "reserve"
            : "field";
    else {
      let r =
        battle.sizes[t.side] === 25000
          ? {
              light: 2,
              normal: 3,
              full: 5,
            }[n]
          : {
              light: 1,
              normal: 2,
              full: 3,
            }[n];
      t.duty =
        t.company < r
          ? "field"
          : t.company < (battle.sizes[t.side] === 25000 ? 7 : 3)
            ? "reserve"
            : "support";
    }
    t.duty !== "field" &&
      (t.state = t.duty === "support" ? "Support" : "Standby");
  }
}
function resizeRoster(battle, plan) {
  const sizes = [plan.blueSize, plan.redSize];
  if (
    !battle.planning ||
    battle.time ||
    sizes.some((n) => ![2500, 10000, 25000].includes(n))
  )
    return false;
  if (
    sizes.some((n, k) => n !== battle.sizes[k]) ||
    plan.seed !== battle.seed
  ) {
    const t = new battle.constructor(
      sizes[0] + sizes[1],
      plan.seed,
      battle.limit / 60,
      sizes,
    );
    for (let n of [
      "seed",
      "sizes",
      "rng",
      "total",
      "units",
      "hp",
      "alive",
      "teams",
      "inCare",
      "dx",
      "dz",
      "divisions",
      "armies",
      "local",
      "grid",
    ])
      battle[n] = t[n];
  }
  return setDuties(battle, plan), rebuildGrid(battle), true;
}
function equipment(battle, plan) {
  let t = new Map();
  return battle.vehicles.filter((n) => {
    if (!n.hp) return true;
    let r = plan.armies[n.side];
    if (n.kind === "heli") return r.helicopter;
    if (n.kind === "ship") return r.navy;
    if (!["apc", "tank", "gun"].includes(n.kind)) return true;
    let s = [
        n.side,
        battle.closest(n).id,
        n.kind === "gun" ? "guns" : "armor",
      ].join("/"),
      o = t.get(s) || 0;
    return (
      t.set(s, o + 1),
      o <
        {
          none: 0,
          light: n.kind === "gun" ? 1 : 2,
          full: 1 / 0,
        }[n.kind === "gun" ? r.guns : r.armor]
    );
  });
}
function summary(battle, plan) {
  let t = equipment(battle, plan);
  return plan.armies.map((n, r) => {
    let s = t.filter((a) => a.side === r && a.hp > 0),
      o = (...a) => s.filter((l) => a.includes(l.kind)).length;
    return {
      ...roster(battle, r),
      armor: o("tank", "apc"),
      guns: o("gun"),
      ships: o("ship"),
      helicopters: o("heli"),
    };
  });
}
function launch(battle, plan) {
  if (
    !battle.planning ||
    battle.time !== 0 ||
    battle.win !== null ||
    !intensity[plan.pace] ||
    !resizeRoster(battle, plan)
  )
    return false;
  (battle.endless = plan.duration === "open"),
    (battle.limit = (battle.endless ? 35 : Number(plan.duration)) * 60),
    (battle.mission = plan.sector),
    (battle.plan = structuredClone(plan)),
    (battle.opened = false);
  let t = battle.hospitals.map((n) => battle.vehicles[n.truck]);
  (battle.vehicles = equipment(battle, plan)),
    battle.hospitals.forEach(
      (n, r) => (n.truck = battle.vehicles.indexOf(t[r])),
    );
  for (let [n, r] of plan.armies.entries()) {
    (battle.dispatch[n].aviationFuel = r.stocks),
      (battle.dispatch[n].armor = {
        none: 0,
        light: 9,
        full: 18,
      }[r.armor]);
    for (let s of battle.points)
      Object.assign(supply(s, n), {
        ammo: r.stocks,
        fuel: r.stocks,
      }),
        (battle.services[s.id + n * 5].focus = r.service);
  }
  for (let n of battle.units) {
    let r = battle.divisions[n.division].battalions[n.bn],
      s = plan.units[callsign(n)];
    (r.order = s?.order || "Auto"),
      n.duty === "field" &&
        ((n.halt =
          r.order === "Hold"
            ? {
                x: n.x,
                z: n.z,
              }
            : null),
        s?.role && !n.company && (n.role = s.role),
        (s || n.state === "Standby" || r.order !== "Auto") && battle.route(n));
  }
  return (
    (battle.planning = false),
    battle.report(
      intensity[plan.pace].name +
        " action \xB7 " +
        battle.points[battle.mission].name,
      "order",
    ),
    true
  );
}
function openingWave(battle) {
  let plan = battle.plan;
  if (
    !plan ||
    battle.planning ||
    battle.opened ||
    battle.time + 1e-7 < plan.delay ||
    battle.win !== null ||
    ((battle.opened = true),
    plan.opening === "none" || battle.time < battle.truce)
  )
    return;
  let t = intensity[plan.pace];
  for (let n of battle.points)
    if (!(plan.scope !== "all" && n.id !== plan.sector))
      for (let r of [0, 1]) {
        let s = r ? -1 : 1,
          o = battle.vehicles.filter(
            (a) =>
              a.side === r &&
              a.kind === "gun" &&
              a.hp > 0 &&
              battle.closest(a).id === n.id,
          );
        if (plan.opening !== "air")
          for (let a = 0; a < t.rounds * 3; a++) {
            let l = o[a % o.length];
            if (!l || l.ammo < 1) continue;
            let c = n.x + ((a % 3) - 1) * 46 + (battle.rng() - 0.5) * 30,
              u = n.z - s * (38 + Math.floor(a / 3) * 37 + battle.rng() * 15);
            l.ammo--,
              battle.fire(
                l,
                {
                  x: c,
                  z: u,
                },
                1.75,
                18,
                172,
                "shell",
                0.62,
                a * 0.51 + r * 1.12,
              ),
              (l.ready = Math.max(l.ready, battle.time + 10));
          }
        if (
          plan.opening !== "guns" &&
          plan.armies[r].air &&
          supply(n, r).fuel >= 8 &&
          link(battle, n, r) === "Connected"
        ) {
          let a = (plan.opening === "air" ? 3 : 6) + r * 4;
          battle.fly(
            r,
            {
              x: n.x + s * 32,
              z: n.z - s * 60,
            },
            a,
            "bomber",
            true,
          ),
            (supply(n, r).fuel -= 8),
            (battle.dispatch[r].air = battle.time + t.air);
        }
      }
  battle.report(
    battle.points[plan.sector].name + " \xB7 Opening orders executed",
    "net",
  );
}
