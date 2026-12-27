import { Battle } from "./battle.js";
import { lineUp } from "./staging.js";
import { createPlan, launch, callsign, resizeRoster } from "./scenario.js";
export function grade(score, manual) {
  if (String(score ?? "").trim() === "") return manual;
  if (!Number.isFinite(+score) || +score < 0 || +score > 100)
    throw Error("Use a score from 0 to 100");
  return +score >= 95 ? 25000 : +score >= 75 ? 10000 : 2500;
}
const clean = (x, n) =>
  String(x ?? "")
    .trim()
    .replace(/[\x00-\x1f]/g, " ")
    .slice(0, n);
const round = Math.round;
export function picture(b) {
  let rows = b.points.map((p) => {
    let group = b.units.filter((u) => u.division === p.id && u.n);
    return {
      name: p.name,
      x: p.x,
      z: p.z,
      control: p.control,
      ammo: round(p.ammo),
      fuel: round(p.fuel),
      posts: p.posts.map(({ x, z, control }) => ({ x, z, control })),
      teams: b.divisions[p.id].battalions.map((bn, i) => {
        let list = group.filter((u) => u.bn === i),
          field = list.filter((u) => u.duty === "field"),
          sum = (a) => a.reduce((r, u) => r + u.n, 0),
          lead = field[0] || list[0];
        return {
          name: bn.name,
          x: lead?.x,
          z: lead?.z,
          order: bn.order,
          field: sum(field),
          reserve: sum(list) - sum(field),
          morale: round(lead?.morale || 0),
          goal: lead?.goal && { x: lead.goal.x, z: lead.goal.z },
        };
      }),
    };
  });
  return {
    rows,
    sizes: b.sizes,
    alive: b.alive,
    score: b.score,
    win: b.win,
    time: Math.floor(b.time),
    points: b.stock,
    contacts: Object.values(b.intel[0])
      .filter((c) => b.time - c.time < 36)
      .map((c) => [round(c.x), round(c.z), round(b.time - c.time)]),
    passengers: Object.keys(b.riding).length,
    wounded: b.casualties.length,
    medics: b.rescued[0],
    clinics: b.hospitals
      .filter((h) => !h.side && b.houses[h.building].hp)
      .map((h) => [h.x, h.z]),
    log: b.log.slice(0, 4).map((x) => x.text),
  };
}
export function issue(b, a) {
  let { front: f, bn, order, x, z } = a;
  if (
    !Number.isInteger(f) ||
    f < 0 ||
    f > 4 ||
    !Number.isInteger(bn) ||
    bn < -1 ||
    bn > 4
  )
    throw Error("Select a front and unit");
  let ok =
    order === "March"
      ? Number.isFinite(x) &&
        Number.isFinite(z) &&
        Math.abs(x) < 100000 &&
        Math.abs(z) < 100000 &&
        b.march(f, bn, x, z)
      : b.order(f, order, bn);
  if (!ok) throw Error("Order unavailable for this unit");
}
function makeBattle(o = {}) {
  let size = (n) => ([2500, 10000, 25000].includes(n) ? n : 2500),
    sizes = [size(o.blueSize), size(o.redSize)];
  let b = new Battle(
    sizes[0] + sizes[1],
    Number.isInteger(o.seed) ? o.seed : 77,
    35,
    sizes,
  );
  b.planning = true;
  let plan = createPlan(b);
  for (let [k, v] of Object.entries({
    pace: ["standard", "heavy", "massive"],
    duration: ["30", "35", "45", "60", "90", "open"],
    sector: [0, 1, 2, 3, 4],
    opening: ["combined", "air", "guns", "none"],
    scope: ["selected", "all"],
    delay: [0, 4, 10, 15, 30, 60],
  }))
    if (v.includes(o[k])) plan[k] = o[k];
  for (const [i, defaults] of plan.armies.entries()) {
    let army = o.armies?.[i] || {};
    if (["light", "normal", "full"].includes(army.deployment))
      defaults.deployment = army.deployment;
    if (["Transport", "Medical", "Engineers"].includes(army.service))
      defaults.service = army.service;
    for (const k of ["air", "helicopter", "navy"])
      if (typeof army[k] === "boolean") defaults[k] = army[k];
    for (const k of ["armor", "guns"])
      if (["none", "light", "full"].includes(army[k])) defaults[k] = army[k];
    if (Number.isFinite(army.stocks))
      defaults.stocks = Math.max(0, Math.min(100, army.stocks));
  }
  resizeRoster(b, plan);
  for (let u of b.units) {
    if (u.company || u.duty !== "field") continue;
    let key = callsign(u),
      v = o.units?.[key];
    if (!v) continue;
    plan.units[key] = {
      order: ["Hold", "Auto", "Withdraw", "Advance"].includes(v.order)
        ? v.order
        : "Auto",
      role: ["infantry", "sniper", "special", "scout"].includes(v.role)
        ? v.role
        : u.role,
    };
    if (v.moved && Number.isFinite(v.x) && Number.isFinite(v.z))
      lineUp(b, u, v.x, v.z);
  }
  if (!launch(b, plan)) throw Error("Invalid battle setup");
  return b;
}
export class Room {
  constructor(o) {
    this.b = makeBattle(o.plan);
    this.topic = clean(o.topic, 48) || "Field command";
    this.rule = o.rule === "xp" ? "xp" : "vote";
    this.people = [];
    this.chat = [];
    this.started = false;
    this.paused = true;
    this.seq = 0;
    this.acc = 0;
  }
  join(name, token) {
    if (this.people.length >= 12) throw Error("Room full");
    let id = ++this.seq;
    this.people.push({
      id,
      token,
      name: clean(name, 20) || "Cadet " + id,
      front: (id + 1) % 5,
      xp: 0,
      vote: 0,
      seen: Date.now(),
    });
    return this.act(token, { type: "poll" });
  }
  get leader() {
    let score = (p) =>
      this.rule === "xp"
        ? p.xp
        : this.people.filter((q) => q.vote === p.id).length;
    return [...this.people].sort(
      (a, b) => score(b) - score(a) || a.id - b.id,
    )[0];
  }
  step(dt) {
    this.people = this.people.filter((p) => Date.now() - p.seen < 90000);
    if (this.paused || !this.people.length || this.b.win !== null) return;
    this.acc += Math.min(dt, 0.5);
    while (this.acc >= 0.05) {
      this.b.step(0.05);
      this.acc -= 0.05;
    }
    this.b.events.length = 0;
  }
  act(token, a) {
    let p = this.people.find((x) => x.token === token);
    if (!p) throw Error("Session expired. Join again.");
    p.seen = Date.now();
    let peer = this.people.find((q) => q.id === a.id),
      host = this.people[0];
    if (a.type === "leave") {
      this.people = this.people.filter((q) => q !== p);
      return {};
    }
    if (a.type === "chat" && clean(a.line, 140))
      this.chat = [...this.chat, p.name + "  ·  " + clean(a.line, 140)].slice(
        -24,
      );
    if (a.type === "vote" && peer && this.rule === "vote") p.vote = peer.id;
    if (["assign", "toggle"].includes(a.type)) {
      if (p !== host) throw Error("Only the host can change this");
      if (a.type === "toggle") {
        this.started = true;
        this.paused = !this.paused;
      } else if (peer) {
        if (Number.isInteger(a.front) && a.front >= 0 && a.front < 5)
          peer.front = a.front;
        if (Number.isFinite(a.xp))
          peer.xp = Math.max(0, Math.min(999999, round(a.xp)));
      }
    }
    if (a.type === "order") {
      if (p !== this.leader && p.front !== a.front)
        throw Error("Only the lead commander can direct another division");
      issue(this.b, a);
    }
    return {
      ...picture(this.b),
      topic: this.topic,
      rule: this.rule,
      started: this.started,
      paused: this.paused,
      me: p.id,
      host: host.id,
      leader: this.leader.id,
      people: this.people.map(({ id, name, front, xp, vote }) => ({
        id,
        name,
        front,
        xp,
        vote,
      })),
      chat: this.chat,
    };
  }
}
