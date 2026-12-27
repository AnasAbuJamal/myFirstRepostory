import { intensity } from "./scenario.js";
// A sighting is a dated observation, never a reference to a moving enemy.
import { clamp, surface } from "./terrain.js";
import { inventoryAt, link, headquarters, supply } from "./logistics.js";
import { sight } from "./city.js";
const distance = (a, c) => Math.hypot(a.x - c.x, a.z - c.z);
export function initialize(b) {
  b.intel ??= [{}, {}];
  b.prioritySince ??= 0;
  b.forward ??= {};
  for (const p of b.points) {
    p.activity ??= 0;
    p.secured ??= 0;
    p.contacts ??= 0;
  }
  for (const u of b.units) u.line ??= u.company;
}
export function note(b, side, enemy, location = enemy) {
  const id = enemy.kind ? "v" + b.vehicles.indexOf(enemy) : "u" + enemy.i;
  b.intel[side][id] = {
    x: location.x,
    z: location.z,
    kind: enemy.kind || "infantry",
    time: b.time,
    sector: b.closest(location).id,
  };
}
export function visible(b, a, c) {
  const start = {
    x: a.x,
    z: a.z,
    y: surface(b, a.x, a.z) + (a.alt || a.eye || 1.68),
  };
  const end = { x: c.x, z: c.z, y: surface(b, c.x, c.z) + (c.alt || 1.42) };
  return sight(b, start, end);
}
function observe(b) {
  for (const list of b.intel)
    for (const [id, r] of Object.entries(list))
      if (b.time - r.time > 36) delete list[id];
  for (const p of b.points) {
    p.activity *= 0.942;
    p.contacts = 0;
  }
  for (const u of b.units) {
    if (u.duty !== "field" || !u.n || (u.i / 100 + b.tick / 4) % 5 !== 0)
      continue;
    const e = b.nearest(
      u,
      u.role === "scout" ? 540 : u.role === "sniper" ? 410 : 330,
    );
    if (e && visible(b, u, e)) note(b, u.side, e);
  }
  if (b.player)
    for (const u of b.units)
      if (
        u.side &&
        u.duty === "field" &&
        u.n &&
        distance(u, b.player) < 215 &&
        visible(b, b.player, u)
      )
        note(b, 0, u);
  for (const c of Object.values(b.intel[0])) b.points[c.sector].contacts++;
}
export function registerContact(b, observer, target, point) {
  note(b, observer.side, target, point);
  const p = b.closest(point);
  p.activity = Math.min(100, p.activity + 3);
  target.contact = observer.contact = b.time + 9;
}
function relief(b, division, cmd, bn) {
  if (cmd.destination || cmd.order !== "Auto" || cmd.relief > b.time) return;
  const rows = b.units.filter(
    (u) =>
      u.division === division &&
      u.bn === bn &&
      u.duty === "field" &&
      u.n &&
      !u.halt,
  );
  if (rows.length < 2) return;
  const lead = rows.reduce((a, u) => (a.line < u.line ? a : u));
  const stress =
    lead.fatigue > 52 ||
    lead.morale < 47 ||
    lead.ammo < 14 ||
    lead.n < 53 ||
    lead.retreat > b.time;
  if (!stress && lead.line === 0) return;
  const reserve = rows
    .filter(
      (u) =>
        u !== lead &&
        u.morale > 53 &&
        u.fatigue < 50 &&
        u.ammo > 22 &&
        u.n > 53 &&
        !(u.retreat > b.time),
    )
    .sort((a, c) => a.line - c.line)[0];
  if (!reserve) return;
  lead.line = reserve.line;
  reserve.line = 0;
  lead.update = reserve.update = 0;
  cmd.relief = b.time + 60;
  if (division < 5)
    b.report(cmd.name + " · Fresh company relieving the line", "order");
}
function prioritize(b) {
  for (const p of b.points) {
    const contested = p.posts.filter((q) => Math.abs(q.control) < 0.58).length;
    p.urgency =
      p.activity * 0.5 +
      contested * 9 +
      (p.power > b.time ? 9 : 0) +
      Math.min(15, p.contacts * 2);
    if (p.control > 0.58 && p.id === b.mission) {
      p.secured++;
      if (p.secured >= 180) {
        b.stock = Math.min(100, b.stock + 18);
        b.bonus += 18;
        p.secured = 0;
        b.report(p.name + " · Secured for 3 minutes · +18 supply", "order");
      }
    } else p.secured = 0;
  }
  const best = b.points.reduce((a, p) => (p.urgency > a.urgency ? p : a));
  if (
    b.time - b.prioritySince > 90 &&
    best.urgency > b.points[b.mission].urgency + 14
  ) {
    b.mission = best.id;
    b.prioritySince = b.time;
    best.secured = 0;
    b.report(best.name + " · Priority changed after field reports", "alert");
  }
}
export function objective(b, id, bn, x, z) {
  if (distance(b.points[id], { x, z }) < 720 || surface(b, x, z) <= -1) return;
  b.forward[id] = {
    id,
    bn,
    x,
    z,
    progress: 0,
    secured: false,
    supplied: false,
    contested: false,
    near: 0,
  };
}
function objectives(b) {
  for (const f of Object.values(b.forward)) {
    let blue = 0,
      red = 0;
    for (const u of b.units)
      if (u.duty === "field" && u.n && distance(u, f) < 230) {
        if (u.side) red += u.n;
        else blue += u.n;
      }
    if (b.player && distance(b.player, f) < 65) blue += 12;
    f.near = blue;
    const q = inventoryAt(b, { ...f, side: 0 });
    f.supplied = !!q && q.ammo > 1;
    f.contested = blue > 0 && red > 0;
    f.progress = clamp(
      f.progress +
        (blue >= 10 && blue > red
          ? f.supplied
            ? 2
            : 1
          : red > blue
            ? -3
            : blue
              ? 0
              : -0.55),
      0,
      100,
    );
    if (f.progress === 100 && !f.secured) {
      f.secured = true;
      b.report("Outpost " + "ABCDE"[f.id] + " occupied", "order");
    }
    if (f.progress < 40 && f.secured) {
      f.secured = false;
      b.report("Outpost " + "ABCDE"[f.id] + " lost", "alert");
    }
    if (f.secured && blue && f.supplied && !red && b.tick % 20 === 0)
      b.score[0]++;
  }
}
function director(b, side) {
  let tempo = intensity[b.plan?.pace] || intensity.standard,
    team = b.dispatch[side],
    tNow = b.time;
  if (!headquarters(b, side)?.hp || tNow < b.truce) return;
  if (tempo !== intensity.standard && team.aviationFuel !== void 0) {
    let l = b.points.filter(
      (c) => link(b, c, side) === "Connected" && supply(c, side).fuel > 18,
    );
    if (l.length && team.aviationFuel < 99) {
      let c = supply(l[Math.floor(tNow / 4) % l.length], side),
        u = Math.min(100 - team.aviationFuel, l.length * 0.45);
      (team.aviationFuel += u), (c.fuel -= u);
    }
  }
  let recent = Object.values(b.intel[side]).filter((l) => tNow - l.time < 12);
  if (!recent.length) return;
  let target = recent.reduce((l, c) =>
      b.points[c.sector].activity > b.points[l.sector].activity ? c : l,
    ),
    priority = b.points[target.sector];
  if (b.plan?.armies[side].air !== false && team.air <= tNow) {
    let l = tempo === intensity.standard,
      u = (
        l
          ? recent
          : recent
              .slice()
              .sort(
                (f, h) =>
                  b.points[h.sector].activity -
                  b.points[f.sector].activity +
                  ((h.sector === b.plan.sector) -
                    (f.sector === b.plan.sector)) *
                    18,
              )
      ).find((f) => {
        let h = b.points[f.sector];
        return tNow - f.time >= 5 ||
          h.activity < tempo.threshold ||
          (l
            ? h !== priority ||
              link(b, h, side) !== "Connected" ||
              supply(h, side).fuel < 12
            : team.aviationFuel < 8)
          ? false
          : !(side === 0 && b.player && distance(b.player, f) < 112) &&
              !b.units.some(
                (p) =>
                  p.side === side &&
                  p.duty === "field" &&
                  p.n &&
                  distance(p, f) < 112,
              );
      });
    u &&
      (b.fly(
        side,
        u,
        9,
        !l && (team.sorties || 0) % 2 === 0 ? "bomber" : "jet",
        true,
      ),
      (team.sorties = (team.sorties || 0) + 1),
      (team.air = tNow + tempo.air),
      l ? (supply(priority, side).fuel -= 8) : (team.aviationFuel -= 8),
      side ||
        b.report(
          b.points[u.sector].name + " \xB7 Air support confirmed",
          "net",
        ));
  }
  if (
    team.armor &&
    team.next <= tNow &&
    link(b, priority, side) === "Connected" &&
    priority.activity >= 23 &&
    b.vehicles.filter(
      (c) =>
        c.side === side &&
        c.hp > 0 &&
        (c.kind === "tank" || c.kind === "apc") &&
        distance(priority, c) < 800,
    ).length < 4
  ) {
    let c = b.bases[side];
    b.vehicle(
      side,
      team.armor % 2 ? "tank" : "apc",
      c.x + 39,
      c.z,
      { x: priority.x + 35, z: priority.z + (side ? -1 : 1) * 110 },
      12,
    ),
      (team.next = tNow + 84 * tempo.armor),
      team.armor--,
      side ||
        b.report(priority.name + " \xB7 Armor dispatched from HQ", "order");
  }

  const t = tNow;
  for (const report of recent) {
    const near = b.points[report.sector];
    if (distance(near, report) < 385 || distance(near, report) > 3600) continue;
    const div = report.sector + 5 * side;
    if (
      b.units.some(
        (u) =>
          u.division === div &&
          u.duty === "field" &&
          u.n &&
          u.response?.until > t,
      )
    )
      continue;
    const u = b.units.find(
      (u) =>
        u.division === div &&
        u.duty === "field" &&
        u.line > 0 &&
        u.n > 55 &&
        u.ammo > 24 &&
        u.morale > 45 &&
        !u.halt &&
        !b.divisions[div].battalions[u.bn].destination,
    );
    if (!u) continue;
    u.response = {
      x: report.x,
      z: report.z,
      until: t + Math.min(520, 50 + distance(u, report) / 3),
    };
    u.update = 0;
    if (!side)
      b.report(near.name + " · Reserve checking reported contact", "order");
  }
}
export function operations(b) {
  observe(b);
  if (b.time < b.truce) return;
  prioritize(b);
  objectives(b);
  if (b.tick % 16 === 0) {
    for (const [d, div] of b.divisions.entries())
      div.battalions.forEach((c, k) => relief(b, d, c, k));
    director(b, 0);
    director(b, 1);
  }
}
export function phase(b, p = b.points[b.mission]) {
  if (b.time < b.truce) return "Ceasefire";
  if (p.activity > 69) return "Heavy contact";
  if (p.activity > 10) return "Contact";
  if (p.ammo < 24 || p.fuel < 24) return "Shortage";
  return p.contacts ? "Tracking" : "Regrouping";
}
