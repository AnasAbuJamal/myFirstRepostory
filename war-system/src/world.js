// Portable LumenVale campaign state. One entry per theatre, independent of rendering.
import { ranks } from "./command.js";
export function worldState(b) {
  return {
    version: 1,
    theatre: "ashen-pass",
    factions: b.factions,
    winner: b.win,
    reason: b.reason,
    record: { ...b.career, rankName: ranks[b.career.rank] },
    score: b.score,
    alliance: b.pact,
    losses: b.alive.map((n, side) => (b.sizes?.[side] ?? b.total / 2) - n),
    surrenders: b.surrendered,
    sectors: b.points.map((p) => ({
      id: p.id,
      name: p.name,
      control: p.control,
      power: Math.max(0, p.power - b.time),
      posts: p.posts.map((q) => q.control),
    })),
    sites: b.houses.flatMap((h, i) =>
      h.hp < h.max ? [[i, h.kind, h.hp / h.max]] : [],
    ),
    wrecks: b.vehicles
      .filter((v) => !v.hp && !v.alt && v.kind !== "heli")
      .map((v) => ({
        kind: v.kind,
        x: v.x,
        z: v.z,
        angle: v.angle,
        side: v.side,
      })),
    trenches: b.trenches,
    craters: b.scars.map(({ x, z, r, cut }) => ({ x, z, r, cut })),
  };
}
export function applyWorld(b, state) {
  if (
    state?.version !== 1 ||
    state.theatre !== "ashen-pass" ||
    !Array.isArray(state.sectors) ||
    state.sectors.length !== b.points.length
  )
    throw Error("Wrong theatre");
  b.career = { ...state.record, award: 0 };
  b.pact = !!state.alliance;
  b.trenches = structuredClone(state.trenches || []);
  for (const q of state.sectors) {
    const p = b.points[q.id];
    p.control = q.control;
    p.power = q.power;
    p.posts.forEach((post, k) => (post.control = q.posts[k]));
  }
  for (const [i, kind, ratio] of state.sites) {
    const h = b.houses[i];
    if (h?.kind === kind) {
      h.hp = h.max * ratio;
      h.remaining = Math.max(1, Math.ceil(h.floors * ratio));
    }
  }
  for (const w of state.wrecks.slice(-240)) {
    const v = b.vehicle(w.side, w.kind, w.x, w.z, { x: w.x, z: w.z });
    v.hp = 0;
    v.angle = w.angle;
  }
  b.scars = state.craters.slice(-3200);
  b.damage++;
  b.report("Campaign resumed · battle " + (b.career.wars + 1), "order");
}
export function settle(world, state) {
  if (state.winner === null) throw Error("Battle still running");
  const next = structuredClone(world);
  next.cities ??= {};
  next.wars ??= [];
  for (const s of state.sectors) {
    const id = state.theatre + "-" + s.id;
    next.cities[id] = {
      ...next.cities[id],
      name: s.name,
      control: s.control,
      owner:
        Math.abs(s.control) < 0.58 ? null : state.factions[+(s.control < 0)],
      powerOutage: s.power,
    };
  }
  next.wars.push({
    id: state.theatre,
    winner: state.factions[state.winner] ?? "Peace",
    score: state.score,
    reason: state.reason,
    losses: state.losses,
  });
  next.wars = next.wars.slice(-80);
  next.theatre = state;
  return next;
}
export function history() {
  try {
    return JSON.parse(localStorage.getItem("lv.dominion.wars")) || { wars: [] };
  } catch {
    return { wars: [] };
  }
}
export function publish(b, repair = false) {
  const state = worldState(b),
    prior = history();
  const next = repair ? { ...prior, theatre: state } : settle(prior, state);
  window.dispatchEvent(new CustomEvent("lumenvale:war", { detail: next }));
  try {
    localStorage.setItem("lv.dominion.wars", JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
