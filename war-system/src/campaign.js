import { initializeForces } from "./forces.js";
import { initDrone } from "./recon.js";
import { initLogistics } from "./logistics.js";
import { initialize } from "./operations.js";
// Snapshots are local to this browser. The same seed and roster rebuild terrain and spatial indices.
import { Battle, random } from "./battle.js";
const key = "lv.ashen.4";
export function serialize(b) {
  const {
    hp,
    dx,
    dz,
    local,
    grid,
    inCare,
    teams,
    blocks,
    events,
    rng,
    player,
    ...rest
  } = b;
  return JSON.stringify({
    version: 4,
    rest,
    care: Array.from(inCare),
    squads: teams.map((q) => [
      q.wx,
      q.wz,
      q.deltaX,
      q.deltaZ,
      q.leader,
      q.disrupted || 0,
      q.call || null,
    ]),
    hp: Array.from(hp),
    randomState: rng.state(),
  });
}
export function restore(data) {
  const { version, rest, hp, randomState, care, squads } = JSON.parse(data);
  if (version !== 4 || hp.length !== rest.total)
    throw Error("Incompatible save");
  const b = new Battle(rest.total, rest.seed, rest.limit / 60, rest.sizes);
  const buildings = b.houses;
  if (buildings.length !== rest.houses.length) throw Error("Map changed");
  for (let i = 0; i < buildings.length; i++)
    Object.assign(buildings[i], rest.houses[i]);
  Object.assign(b, rest, { houses: buildings, events: [] });
  b.indexBuildings();
  initializeForces(b, true);
  initDrone(b);
  initialize(b);
  initLogistics(b);
  b.hp.set(hp);
  b.inCare.set(care);
  b.grid.clear();
  b.rng = random(randomState ?? b.seed);
  for (const v of b.vehicles) v.player = false;
  // Local team displacements are deterministic from elapsed simulation time.
  for (let j = 0; j < b.teams.length; j++) {
    const team = b.teams[j];
    [
      team.wx,
      team.wz,
      team.deltaX,
      team.deltaZ,
      team.leader,
      team.disrupted,
      team.call,
    ] = squads[j];
    for (let k = j * 5; k < j * 5 + 5; k++) {
      b.dx[k] += team.wx || 0;
      b.dz[k] += team.wz || 0;
    }
  }
  return b;
}
export function loadSave() {
  try {
    return restore(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function save(b) {
  try {
    localStorage.setItem(key, serialize(b));
    return true;
  } catch {
    return false;
  }
}
export function manage(b, p, act) {
  if (b.win !== null) return "Operation closed";
  const pay = (n) => {
    if (b.stock < n) return false;
    b.stock -= n;
    return true;
  };
  if (act === "pact") {
    if (b.pact) return "Alliance active";
    if (!pay(25)) return "Need 25 supply";
    b.pact = true;
    b.report("Meridian alliance · supply bonus", "order");
  } else if (act === "reinforce") {
    if (!b.hq.hp) return "Rebuild headquarters first";
    if (b.stock < 10) return "Need 10 supply";
    if (!b.recruit(p.id, 250)) return "Sector already at full strength";
    pay(10);
  } else if (act === "repair") {
    const candidates = b.houses.filter(
      (h) =>
        h.hp < h.max &&
        (h.kind === "bridge" || h.kind === "base" || b.closest(h) === p),
    );
    if (!candidates.length && p.power <= b.time)
      return "No damage in this sector";
    if (!pay(12)) return "Need 12 supply";
    p.power = 0;
    for (let h of candidates
      .sort(
        (a, b) =>
          +(b.kind === "base" || b.kind === "bridge") -
          +(a.kind === "base" || a.kind === "bridge"),
      )
      .slice(0, 8)) {
      h.hp = h.max;
      delete h.remaining;
      delete h.shedAt;
      h.burn = 0;
    }
    b.damage++;
    b.report("Reconstruction · " + p.name, "order");
  } else if (act === "cease") {
    if (b.truce > b.time) return "Ceasefire already active";
    if (!pay(18)) return "Need 18 supply";
    b.truce = b.time + 75;
    b.shells = [];
    b.planes = [];
    b.report("Ceasefire · 75 seconds", "net");
  } else if (act === "peace") {
    b.finish("Peace agreement", 2);
  } else if (act === "surrender") b.finish("Vanguard surrendered", 1);
  return b.log[0].text;
}
