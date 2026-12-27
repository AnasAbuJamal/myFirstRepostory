import {
  assignEscorts,
  callsign,
  groups,
  roster,
  mobilize,
  groupMarch,
} from "./forces.js";
import { steer, hover, droneGoal, project, taskDrone } from "./recon.js";
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-US");
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const nm = (d) =>
  d > 999 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m";
export function commandDesk(b, api) {
  let selection = [10],
    pins = [],
    box = null,
    add = false,
    tab = 0,
    rows = groups(b);
  const d = b.drone;
  const refresh = () => {
    rows = groups(b);
    return selection.map((i) => rows[i]);
  };
  const available = (r, job) =>
    b.units.some(
      (u) =>
        u.duty === "reserve" &&
        u.n &&
        u.division === r.div &&
        u.bn === r.bn &&
        (job === "any" || job === u.role),
    );
  function show(index) {
    tab = index;
    $("deck").dataset.tab = index;
    for (const [i, e] of [...$("deckTabs").children].entries())
      e.classList.toggle("active", i === index);
    if (index !== 2) api.cancel();
  }
  function choose(ids, toggle = false, follow = true) {
    if (!ids.length) return;
    refresh();
    const next = new Set(toggle ? selection : []);
    for (const id of ids)
      if (toggle && next.has(id)) next.delete(id);
      else next.add(id);
    if (!next.size) next.add(ids[0]);
    selection = [...next];
    const row = rows[selection.at(-1)];
    api.change(row.div, row.bn);
    show(0);
    if (follow) taskDrone(b, row.point.x, row.point.z, row.lead ? row.id : -1);
  }
  function sector(id, k = -1) {
    selection =
      k < 0
        ? rows
            .filter((r) => r.div === id && r.field + r.mobilizing > 0)
            .map((r) => r.id)
        : [id * 5 + k];
    if (!selection.length) selection = [id * 5];
    api.change(id, k);
  }
  function march(x, z) {
    refresh();
    if (!groupMarch(b, selection, x, z))
      return api.notice("Call up a reserve or select troops in the field");
    api.notice(
      selection.map(callsign).slice(0, 5).join(" · ") +
        (selection.length > 5 ? " +" + (selection.length - 5) : "") +
        "  /  Move confirmed",
    );
  }
  function direct(action) {
    const current = refresh();
    for (const r of current)
      if (r.field || r.mobilizing) b.order(r.div, action, r.bn);
    api.notice(action + " · " + selection.length + " selected");
  }
  function optical(level) {
    d.zoom = level;
    for (const el of $("optics").children)
      el.classList.toggle("active", +el.value === level);
  }
  function follow() {
    const row = refresh().find((r) => r.lead);
    if (row) taskDrone(b, row.point.x, row.point.z, row.id);
  }
  function bind() {
    [...$("deckTabs").children].forEach(
      (el, i) => (el.onclick = () => show(i)),
    );
    const dock = $("formations");
    for (let k = 0; k < 5; k++) {
      const el = document.createElement("button");
      el.innerHTML = "<b></b><strong></strong><span></span><small></small>";
      el.onclick = (e) =>
        choose([api.active() * 5 + k], add || e.ctrlKey || e.metaKey);
      dock.appendChild(el);
    }
    $("multi").onclick = () => {
      add = !add;
      $("multi").classList.toggle("active", add);
      $("multi").setAttribute("aria-pressed", String(add));
    };
    $("callup").onclick = () => {
      const n = refresh().filter((r) =>
        mobilize(b, r.div, r.bn, $("specialty").value),
      ).length;
      api.notice(
        n
          ? n +
              " reserve " +
              (n === 1 ? "company" : "companies") +
              " mobilizing"
          : "Check HQ and reserve availability",
      );
    };
    $("escort").onclick = () => {
      const n = assignEscorts(b, selection);
      api.notice(
        n < 0
          ? "Armor released"
          : n
            ? n + " escorts assigned"
            : "No free armor in this sector",
      );
    };
    $("locate").onclick = () => {
      const r = refresh()[0];
      api.locate(r.point);
      follow();
    };
    $("follow").onclick = () => (d.follow >= 0 ? hover(d) : follow());
    $("moveFromAir").onclick = () => api.plot();
    $("topDown").onclick = () => {
      steer(d, d.yaw, d.pitch > 1.4 ? 0.93 : 1.558);
    };
    for (const el of $("optics").children)
      el.onclick = () => optical(+el.value);
    for (const el of $("jobs").children)
      el.onclick = () => {
        const p = b.services[api.active()];
        if (p.focus === el.value) return;
        p.focus = el.value;
        p.work = 0;
        b.report(
          b.points[api.active()].name + " · " + p.focus + " priority",
          "net",
        );
      };
    optical(d.zoom);
  }
  function update() {
    const mine = refresh(),
      active = api.active(),
      count = roster(b);
    $("strength").textContent =
      fmt(count.field) +
      " field   /   " +
      fmt(count.reserve) +
      " reserve   /   " +
      fmt(count.support) +
      " support" +
      (count.mobilizing ? "   /   " + count.mobilizing + " forming" : "");
    $("selection").textContent =
      selection.length > 4
        ? selection.length + " battalions"
        : selection.map(callsign).join(" + ");
    const live = mine.reduce((n, u) => n + u.field, 0),
      waiting = mine.reduce((n, u) => n + u.reserve, 0);
    const eta = b.units
      .filter(
        (u) =>
          u.duty === "mobilizing" && selection.includes(u.division * 5 + u.bn),
      )
      .map((u) => Math.ceil(u.arrive - b.time));
    $("rank").textContent =
      fmt(live) +
      " deployed · " +
      fmt(waiting) +
      " reserve" +
      (eta.length ? " · " + Math.max(0, Math.min(...eta)) + "s" : "");
    const attached = mine.filter((r) =>
      b.vehicles.some((v) => v.hp && v.escort === r.id),
    ).length;
    $("escort").textContent =
      attached && attached === mine.filter((r) => r.field).length
        ? "Release armor"
        : attached
          ? "Attach more"
          : "Attach armor";
    $("escort").disabled = !live;
    $("escort").classList.toggle("active", attached > 0);
    const specialty = $("specialty");
    for (const op of specialty.options)
      op.disabled =
        op.value !== "any" && !mine.some((r) => available(r, op.value));
    if (specialty.selectedOptions[0]?.disabled) specialty.value = "any";
    $("callup").disabled =
      !mine.some((r) => available(r, specialty.value) && !r.mobilizing) ||
      !b.hq.hp;
    $("callup").textContent =
      "Call reserves" +
      (eta.length ? " · " + Math.max(0, Math.min(...eta)) + "s" : "");
    $("follow").textContent =
      d.follow >= 0
        ? "Untrack " + callsign(d.follow)
        : "Track " + callsign(selection[0]);
    $("follow").disabled = !live && d.follow < 0;
    $("moveFromAir").textContent = api.plotting()
      ? "Cancel move"
      : "Move " +
        (selection.length === 1
          ? callsign(selection[0])
          : selection.length + " units");
    $("topDown").textContent = d.pitch > 1.4 ? "Oblique" : "Top down";
    $("camlabel").textContent =
      (d.follow >= 0 ? "TRACK " + callsign(d.follow) : "SURVEY") +
      "  /  " +
      d.zoom +
      "×  /  " +
      (distance(d, droneGoal(d)) > 5 ? "IN TRANSIT" : "ON STATION");
    const staff = b.services[active];
    $("jobInfo").textContent =
      b.points[active].name +
      "  ·  " +
      fmt(
        rows.filter((r) => r.div === active).reduce((a, r) => a + r.support, 0),
      ) +
      " support personnel" +
      (staff.focus === "Engineers"
        ? "  ·  " + staff.work + "/60s  ·  " + staff.repaired + " restored"
        : "");
    for (const el of $("jobs").children)
      el.classList.toggle("active", el.value === staff.focus);
    const buttons = $("formations").children;
    for (let i = 0; i < 5; i++) {
      const r = rows[5 * active + i],
        el = buttons[i],
        q = r.command.destination;
      const [code, name, size, role] = el.children;
      el.classList.toggle("active", selection.includes(r.id));
      el.setAttribute("aria-pressed", String(selection.includes(r.id)));
      code.textContent = callsign(r.id);
      name.textContent = r.name;
      size.textContent = r.field
        ? fmt(r.field) + " deployed"
        : r.mobilizing
          ? "Forming"
          : r.reserve
            ? "Standby"
            : r.support
              ? "Support"
              : "Depleted";
      role.textContent =
        q && r.field
          ? "↗ " + nm(distance(q, r.point))
          : r.contact
            ? "In contact"
            : r.field
              ? r.lead.role === "sniper"
                ? "Snipers"
                : r.lead.role === "special"
                  ? "Special forces"
                  : r.lead.role === "scout"
                    ? "Scouts"
                    : r.lead.state
              : r.support
                ? staff.focus
                : "Reserve";
      el.disabled = !(r.field || r.reserve || r.mobilizing);
      el.title =
        r.name + " · " + r.reserve + " ready · " + r.support + " support";
    }
    $("strength").title = "Vanguard personnel across all five divisions";
  }
  function map(c, coord, zoom, w, h, show) {
    pins = [];
    c.save();
    const [x, z] = coord(d.x, d.z),
      [dx, dz] = coord(d.tx, d.tz),
      gap = distance(d, droneGoal(d));
    if (gap > 12) {
      c.setLineDash([4, 4]);
      c.strokeStyle = "#e1f794";
      c.beginPath();
      c.moveTo(x, z);
      c.lineTo(dx, dz);
      c.stroke();
      c.setLineDash([]);
    }
    if (gap > 12 || zoom > 2) {
      c.strokeStyle = "#e8fa9b";
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(dx, dz, Math.max(9, (zoom * 8) / d.zoom), 0, Math.PI * 2);
      c.stroke();
    }
    c.save();
    c.translate(x, z);
    c.rotate(-d.yaw);
    c.fillStyle = "#e8fa9b";
    c.strokeStyle = "#172123";
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(-8, 6);
    c.lineTo(0, 3);
    c.lineTo(8, 6);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
    if (show) {
      const sorted = [...rows].sort(
        (r, t) => +selection.includes(t.id) - +selection.includes(r.id),
      );
      for (const r of sorted) {
        if (
          !r.lead ||
          (zoom < 2.6 && r.div !== api.active() && !selection.includes(r.id))
        )
          continue;
        const [ax, az] = coord(r.point.x, r.point.z);
        if (ax < 0 || ax > w || az < 0 || az > h) continue;
        const sel = selection.includes(r.id),
          color = sel ? "#ffcf72" : "#7fdfed";
        let px = Math.round(ax),
          py = Math.round(az);
        const [bx, bz] = coord(b.points[r.div].x, b.points[r.div].z);
        if (zoom < 2.6 && Math.hypot(ax - bx, az - bz) < 118) {
          px = Math.round(bx + r.command.lane * Math.max(20, zoom * 18));
          py = Math.round(bz + 65 + (Math.abs(r.command.lane) % 2) * 27);
        }
        if (zoom >= 2.6 && Math.abs(px - bx) < 64 && Math.abs(py - bz) < 74)
          py = Math.round(bz + (py < bz ? -59 : 72));
        px = Math.max(19, Math.min(w - 19, px));
        py = Math.max(15, Math.min(h - 16, py));
        for (
          let j = 0;
          j < 12 &&
          pins.some((a) => Math.abs(px - a.x) < 38 && Math.abs(py - a.y) < 24);
          j++
        )
          py += py > h - 46 ? -25 : 25;
        pins.push({ x: px, y: py, id: r.id });
        const escort = b.vehicles.find((v) => v.escort === r.id && v.hp > 0);
        if (escort && sel) {
          const [ex, ez] = coord(escort.x, escort.z);
          c.strokeStyle = "#abe5ae";
          c.setLineDash([3, 4]);
          c.beginPath();
          c.moveTo(ex, ez);
          c.lineTo(px, py);
          c.stroke();
          c.setLineDash([]);
          c.strokeRect(ex - 6, ez - 4, 12, 8);
        }
        c.lineWidth = 1;
        c.strokeStyle = color + "88";
        c.beginPath();
        c.moveTo(ax, az);
        c.lineTo(px, py);
        c.stroke();
        c.fillStyle = color;
        c.fillRect(ax - 1.5, az - 1.5, 3, 3);
        c.beginPath();
        c.roundRect(px - 17, py - 10, 34, 20, 4);
        c.fillStyle = sel ? color : "#0c2430";
        c.fill();
        c.strokeStyle = color;
        c.stroke();
        c.fillStyle = sel ? "#121f25" : color;
        c.textAlign = "center";
        c.font = "bold 12px monospace";
        c.fillText(callsign(r.id), px, py + 4);
        if (escort) {
          c.fillStyle = "#b2f0aa";
          c.fillRect(px - 6, py + 9, 12, 3);
        }
        if (r.contact) {
          c.fillStyle = "#ff8e78";
          c.beginPath();
          c.arc(px + 15, py - 8, 3, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    if (box) {
      const { x, y, a, f } = box;
      c.fillStyle = "#66e4f029";
      c.fillRect(x, y, a - x, f - y);
      c.strokeStyle = "#86edf9";
      c.strokeRect(x, y, a - x, f - y);
    }
    c.restore();
  }
  function boxPick(x, y, a, f, done) {
    if (!done) {
      box = { x, y, a, f };
      return;
    }
    box = null;
    const ids = pins
      .filter((p) => (p.x - x) * (p.x - a) <= 0 && (p.y - y) * (p.y - f) <= 0)
      .map((p) => p.id);
    if (ids.length) choose(ids, false, false);
  }
  function hit(x, y, ctrl) {
    const p = pins.find(
      (p) => Math.abs(p.x - x) <= 18 && Math.abs(p.y - y) <= 11,
    );
    if (!p) return false;
    choose([p.id], add || ctrl);
    return true;
  }
  function drawHud() {
    const el = $("sensor"),
      w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (
      el.width !== Math.round(w * ratio) ||
      el.height !== Math.round(h * ratio)
    ) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
    }
    const c = el.getContext("2d");
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    const mini = w < 490;
    c.shadowColor = "#000";
    c.shadowBlur = 3;
    c.lineWidth = 1.4;
    const bracket = (x, y, r, color) => {
      c.strokeStyle = color;
      c.beginPath();
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          c.moveTo(x + i * r, y + j * r * 0.44);
          c.lineTo(x + i * r, y + j * r);
          c.lineTo(x + i * r * 0.44, y + j * r);
        }
      c.stroke();
    };
    bracket(w / 2, h / 2, mini ? 14 : 36, "#ffffffce");
    c.fillStyle = "#fff";
    c.fillRect(w / 2 - 6, h / 2, 13, 1);
    c.fillRect(w / 2, h / 2 - 6, 1, 13);
    let contacts = 0;
    const tags = [];
    for (const t of d.tracks) {
      const p = project(d, t);
      if (!p) continue;
      const x = ((p.x + 1) * w) / 2,
        y = ((1 - p.y) * h) / 2;
      if (t.side) contacts++;
      const color = t.side ? "#ff927a" : "#6ef4ff";
      bracket(x, y, mini ? 6 : 12, color);
      if (
        !mini &&
        x > 85 &&
        x < w - 85 &&
        y > 37 &&
        y < h - 120 &&
        !tags.some((q) => Math.abs(q.x - x) < 143 && Math.abs(q.y - y) < 38)
      ) {
        const text =
          (t.side ? "OPFOR" : "ALLY") + " · " + t.label.toUpperCase();
        c.textAlign = "center";
        c.font = "bold 11px monospace";
        const tw = c.measureText(text).width + 10;
        c.fillStyle = "#061018c2";
        c.fillRect(x - tw / 2, y - 32, tw, 16);
        c.fillStyle = color;
        c.fillText(text, x, y - 20);
        tags.push({ x, y });
      }
    }
    if (!mini) {
      c.fillStyle = "#eeffc8";
      c.font = "bold 12px monospace";
      c.textAlign = "left";
      const status = (gap) =>
        d.manualSpeed
          ? "FLYING  " + d.manualSpeed.toFixed(0) + " m/s"
          : gap > 5
            ? "TRANSIT  " + nm(gap)
            : "HOVER";
      const lines = [
        "UAV 01    /    " + status(distance(d, droneGoal(d))),
        "ALT " + Math.round(d.alt) + " M    " + d.zoom + "× OPTICAL",
        contacts + " CONTACTS",
      ];
      lines.forEach((t, i) => c.fillText(t, 24, 35 + i * 19));
      c.textAlign = "center";
      for (let j = -8; j <= 8; j++) {
        const center = w / 2 + j * 27;
        c.fillRect(center, 27, 1, j % 2 === 0 ? 9 : 4);
        if (j % 2 === 0)
          c.fillText(
            String(
              (3600 + Math.round((-d.yaw * 180) / Math.PI) + j * 5) % 360,
            ).padStart(3, "0"),
            center,
            21,
          );
      }
      c.fillText("▼", w / 2, 48);
    }
  }
  return {
    bind,
    choose,
    hit,
    boxPick,
    map,
    update,
    drawHud,
    show,
    sector,
    direct,
    march,
    follow,
    optical,
    selected: () => selection,
  };
}
