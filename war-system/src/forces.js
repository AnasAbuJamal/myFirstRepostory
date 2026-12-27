// The roster stays intact for the campaign. Only field companies have a physical presence.
export const callsign = (id) => "ABCDE"[Math.floor(id / 5)] + ((id % 5) + 1);
export const keyOf = (u) => u.division * 5 + u.bn;
export function initializeForces(b, legacy = false) {
  b.services ??= Array.from({ length: 10 }, () => ({
    focus: "Transport",
    work: 0,
    repaired: 0,
  }));
  for (const u of b.units) {
    if (u.duty) continue;
    const k = b.sizes[u.side] / 2500;
    u.duty =
      legacy || k < 1
        ? "field"
        : k === 1
          ? u.bn === 3
            ? "reserve"
            : u.bn === 1
              ? "support"
              : "field"
          : u.company < (k >= 8 ? 3 : 2)
            ? "field"
            : u.company < Math.ceil(k * 0.7)
              ? "reserve"
              : "support";
    if (u.duty === "reserve")
      u.role = ["infantry", "sniper", "special", "scout"][
        Math.max(0, u.company - 3) % 4
      ];
    if (u.duty !== "field")
      u.state = u.duty === "reserve" ? "Standby" : "Support";
  }
}
export function roster(b, side = 0) {
  const result = { field: 0, reserve: 0, support: 0, mobilizing: 0 };
  for (const u of b.units) if (u.side === side) result[u.duty] += u.n;
  return result;
}
export function groups(b) {
  const rows = Array.from({ length: 25 }, (_, id) => ({
    id,
    div: Math.floor(id / 5),
    bn: id % 5,
    field: 0,
    reserve: 0,
    mobilizing: 0,
    support: 0,
    units: [],
    contact: 0,
  }));
  for (const u of b.units) {
    if (u.side || !u.n) continue;
    const r = rows[keyOf(u)];
    r[u.duty] += u.n;
    if (u.duty === "field") {
      r.units.push(u);
      if (u.contact > b.time) r.contact += u.n;
      if (!r.lead || u.line < r.lead.line) r.lead = u;
    }
  }
  for (const r of rows) {
    r.command = b.divisions[r.div].battalions[r.bn];
    r.name = r.command.name;
    r.point = r.lead || b.points[r.div].posts[r.bn];
  }
  return rows;
}
export function serviceStrength(b, d, job) {
  if (!b.services || b.services[d]?.focus !== job) return 0;
  let count = 0;
  for (const u of b.units)
    if (u.division === d && u.duty === "support") count += u.n;
  return count > 0 ? 1 : 0;
}
export function mobilize(b, d, k, role = "any") {
  if (
    b.win !== null ||
    !b.services[d] ||
    !b.houses.some((h) => h.kind === "base" && h.hp > 0 && h.z < 0 === d >= 5)
  )
    return false;
  const same = (u) => u.division === d && u.bn === k && u.n;
  if (b.units.some((u) => same(u) && u.duty === "mobilizing")) return false;
  const u = b.units.find(
    (u) =>
      same(u) && u.duty === "reserve" && (role === "any" || u.role === role),
  );
  if (!u) return false;
  u.duty = "mobilizing";
  u.state = "Mobilizing";
  u.arrive = b.time + (serviceStrength(b, d, "Transport") ? 24 : 40);
  if (d < 5)
    b.report(
      callsign(d * 5 + k) + " · " + u.n + " " + u.role + " reserves called up",
      "order",
    );
  return true;
}
export function staffTick(b) {
  updateEscorts(b);
  for (const u of b.units) {
    if (u.duty !== "mobilizing" || b.time < u.arrive) continue;
    // Enter at the rear assembly area, never at a clicked destination.
    const p = b.points[u.sector];
    u.x = p.x + u.flank * 0.84;
    u.z = p.z + (u.side ? -1 : 1) * (2070 + u.company * 120);
    u.duty = "field";
    u.halt = null;
    u.contact = 0;
    const lines = b.units
      .filter(
        (v) =>
          v !== u &&
          v.n &&
          v.duty === "field" &&
          v.division === u.division &&
          v.bn === u.bn,
      )
      .map((v) => v.line);
    u.line = 0;
    while (lines.includes(u.line)) u.line++;
    b.route(u);
    if (!u.side)
      b.report(
        callsign(keyOf(u)) + " · Reinforcements entered from the rear",
        "net",
      );
  }
  if (b.time < b.truce) return;
  for (let d = 0; d < 10; d++) {
    const p = b.points[d % 5],
      staff = b.services[d];
    if (d >= 5 && b.tick % 120 === 0 && p.activity > 25 && p.control > -0.3) {
      const k = b.divisions[d].priority ?? 0;
      const line = b.units.filter(
        (u) => u.division === d && u.bn === k && u.duty === "field" && u.n,
      );
      if (
        line.length < 2 ||
        line.some((u) => u.n < 60 || u.morale < 40) ||
        (line.length < 4 && p.control > 0.58)
      )
        mobilize(b, d, k);
    }
    if (!serviceStrength(b, d, "Engineers")) continue;
    const h =
      b.houses.find(
        (h) => h.kind === "bridge" && h.hp <= 0 && b.closest(h).id === p.id,
      ) ||
      b.houses.find(
        (h) =>
          h.kind === "hospital" &&
          h.hp < h.max &&
          h.z === b.hospitals[p.id * 2 + (d >= 5 ? 1 : 0)].z &&
          b.closest(h).id === p.id,
      );
    if (!h && p.power <= b.time) {
      staff.work = 0;
      continue;
    }
    if (++staff.work >= 60) {
      staff.work = 0;
      staff.repaired++;
      if (h) {
        h.hp = h.max;
        h.burn = 0;
        b.damage++;
      } else p.power = 0;
      if (d < 5)
        b.report(
          p.name + " · Engineers restored " + (h?.kind || "power"),
          "net",
        );
    }
  }
}
// A shared destination fans out by battalion and then by company, preserving each chain of command.
export function groupMarch(b, ids, x, z) {
  if (!Number.isFinite(x + z) || b.win !== null) return false;
  const rows = groups(b),
    chosen = [...new Set(ids)]
      .map((i) => rows[i])
      .filter((r) => r && (r.field || r.mobilizing));
  if (!chosen.length) return false;
  const cx = chosen.reduce((s, r) => s + r.point.x, 0) / chosen.length,
    cz = chosen.reduce((s, r) => s + r.point.z, 0) / chosen.length;
  const bearing = Math.atan2(x - cx, cz - z),
    co = Math.cos(bearing),
    si = Math.sin(bearing);
  chosen.sort(
    (a, c) => (a.point.x - c.point.x) * co + (a.point.z - c.point.z) * si,
  );
  const width = Math.min(5, chosen.length);
  chosen.forEach((r, i) => {
    const row = Math.floor(i / width),
      n = Math.min(width, chosen.length - row * width);
    const offset = ((i % width) - (n - 1) / 2) * 385,
      depth = row * 1320;
    b.march(
      r.div,
      r.bn,
      x + co * offset - si * depth,
      z + si * offset + co * depth,
      bearing,
    );
  });
  if (chosen.length > 1)
    b.report(
      chosen.length + " battalions · Separate destinations confirmed",
      "order",
    );
  return true;
}

// Attach an existing field vehicle. An escort never creates a second copy of a tank.
export function assignEscorts(b, ids) {
  const rows = groups(b),
    targets = [...new Set(ids)].map((i) => rows[i]).filter((r) => r?.lead);
  if (!targets.length || b.win !== null) return 0;
  const attached = (r) => b.vehicles.find((v) => v.hp > 0 && v.escort === r.id);
  const release = targets.every(attached);
  let changes = 0;
  for (const r of targets) {
    const current = attached(r);
    if (release) {
      delete current.escort;
      current.goal = { x: current.x, z: current.z };
      changes--;
      continue;
    }
    if (current) continue;
    const available = b.vehicles.filter(
      (v) =>
        v.hp > 0 &&
        !v.side &&
        !v.parked &&
        v.escort === undefined &&
        v.fuel > 10 &&
        ["tank", "apc"].includes(v.kind) &&
        (v.assigned ?? b.closest(v).id) === r.div,
    );
    const dist = (v) => Math.hypot(v.x - r.lead.x, v.z - r.lead.z);
    const v = available.sort((a, c) => dist(a) - dist(c))[0];
    if (!v) continue;
    v.escort = r.id;
    v.assigned = r.div;
    changes++;
  }
  if (changes)
    b.report(
      Math.abs(changes) +
        (release ? " escorts released" : " armored escorts assigned"),
      "order",
    );
  updateEscorts(b);
  return changes;
}
export function updateEscorts(b) {
  for (const v of b.vehicles) {
    if (v.liftJob || v.escort === undefined || !v.hp) continue;
    const u = fieldLead(b, v.escort);
    if (!u) {
      delete v.escort;
      v.goal = { x: v.x, z: v.z };
      continue;
    }
    v.goal = { x: u.x + (u.bn % 2 ? -34 : 34), z: u.z + 42 };
  }
}
export function fieldLead(b, id) {
  let lead = null;
  for (const u of b.units)
    if (
      u.duty === "field" &&
      u.n &&
      keyOf(u) === id &&
      (!lead || u.line < lead.line)
    )
      lead = u;
  return lead;
}
