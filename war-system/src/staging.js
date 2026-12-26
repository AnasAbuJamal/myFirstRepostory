import { clamp } from "./terrain.js";
export function lineUp(b, unit, x, z) {
  if (
    b.time > 0 ||
    !unit ||
    unit.duty !== "field" ||
    unit.company !== 0 ||
    !Number.isFinite(x + z)
  )
    return false;
  const base = b.points[unit.sector],
    sign = unit.side ? -1 : 1;
  const lane = b.divisions[unit.division].battalions[unit.bn].lane;
  const center = base.x + lane * 370;
  const nx = clamp(x, center - 68, center + 68),
    nz = base.z + sign * clamp((z - base.z) * sign, 184, 610);
  for (const u of b.units) {
    if (u.division !== unit.division || u.bn !== unit.bn || u.duty !== "field")
      continue;
    u.x = nx + (u.company ? Math.sin(u.phase) * 44 : 0);
    u.z = nz + sign * u.company * 535;
    u.leg = u.steer = null;
  }
  return true;
}
export function planner(b, onStart) {
  const $ = (id) => document.getElementById(id),
    board = $("atlas");
  let sector = 2,
    leader = b.units[0],
    pins = [],
    drag = null,
    scale = 1;

  const sides = ["Vanguard", "Dominion"],
    paint = ["#65ebf2", "#ff9180"];
  const defaults = b.units.map((u) => ({ x: u.x, z: u.z, role: u.role }));
  const field = () =>
    b.units.filter((u) => u.duty === "field" && u.sector === sector);
  const label = (u) => (u.side ? "R" : "ABCDE"[u.sector]) + (u.bn + 1);
  function select(u) {
    leader = u;
    $("leadName").textContent = sides[u.side] + "  /  " + label(u);
    $("leadName").style.color = paint[u.side];
    $("leadRole").value = u.role;
    $("depth").value = Math.round(Math.abs(b.points[sector].z - u.z));
    $("metres").textContent = $("depth").value + " m";
  }
  function choose() {
    sector = +$("theatre").value;
    const p = b.points[sector];
    $("areaTitle").textContent = p.name;
    $("areaCount").textContent =
      field()
        .reduce((n, u) => n + u.n, 0)
        .toLocaleString("en-US") + " deployed in this sector";
    select(field()[0]);
  }
  $("theatre").onchange = choose;
  $("leadRole").onchange = () => (leader.role = $("leadRole").value);
  $("depth").oninput = () => {
    lineUp(
      b,
      leader,
      leader.x,
      b.points[sector].z + (leader.side ? -1 : 1) * +$("depth").value,
    );
    select(leader);
  };
  $("resetLine").onclick = () => {
    for (const u of field()) Object.assign(u, defaults[u.i / 100]);
    choose();
  };
  $("startBattle").onclick = () => {
    if (!b.planning) return;
    b.planning = false;
    document.body.classList.remove("planning");
    onStart(sector, leader.bn);
  };
  choose();
  function grab(e) {
    if (!b.planning) return false;
    const hit = pins.find(
      (a) =>
        Math.abs(a.x - e.offsetX) < a.w / 2 + 5 &&
        Math.abs(a.z - e.offsetY) < 21,
    );
    if (hit) {
      select(hit.u);
      board.setPointerCapture(e.pointerId);
      drag = { x: hit.u.x, z: hit.u.z, mx: e.offsetX, mz: e.offsetY };
    }
    return true;
  }
  function slide(e) {
    if (!b.planning) return false;
    if (drag) {
      lineUp(
        b,
        leader,
        drag.x + (e.offsetX - drag.mx) / scale,
        drag.z + (e.offsetY - drag.mz) / scale,
      );
      select(leader);
    }
    return true;
  }
  function draw(c, w, h, bg) {
    const base = b.points[sector];
    scale = Math.min(w / 1950, h / 1650);
    const xy = (x, z) => [
      w / 2 + (x - base.x) * scale,
      h / 2 + (z - base.z) * scale,
    ];
    bg(c, base.x, base.z, w, h, scale);
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#07132245";
    c.fillRect(0, 0, w, h);
    for (let k = -7; k <= 7; k++) {
      c.lineWidth = 1;
      c.strokeStyle = "#aec1d31e";
      c.beginPath();
      c.moveTo(w / 2 + scale * k * 185, 0);
      c.lineTo(w / 2 + scale * k * 185, h);
      c.moveTo(0, h / 2 + scale * k * 185);
      c.lineTo(w, h / 2 + scale * k * 185);
      c.stroke();
    }
    for (let j = 0; j < 2; j++) {
      const y = j ? 0 : h,
        mid = h / 2,
        sgn = j ? -1 : 1;
      const gradient = c.createLinearGradient(0, mid, 0, y);
      gradient.addColorStop(0, paint[j] + "03");
      gradient.addColorStop(1, j ? "#af402949" : "#1387a057");
      c.fillStyle = gradient;
      c.fillRect(0, mid, w, y - mid);
      c.fillStyle = paint[j] + "18";
      c.fillRect(0, mid + sgn * 184 * scale, w, sgn * 426 * scale);
      c.setLineDash([7, 8]);
      c.strokeStyle = paint[j] + "94";
      c.beginPath();
      c.moveTo(0, mid + sgn * 184 * scale);
      c.lineTo(w, mid + sgn * 184 * scale);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = paint[j];
      c.font = "bold 13px Barlow";
      c.letterSpacing = "3px";
      c.fillText(sides[j].toUpperCase(), w / 2, j ? 31 : h - 31);
      c.letterSpacing = "0px";
    }
    for (const h of b.houses) {
      const [x, z] = xy(h.x - h.w, h.z - h.l);
      c.fillStyle = "#c6d8dd68";
      c.fillRect(x, z, 2 * h.w * scale, 2 * h.l * scale);
    }
    c.strokeStyle = "#ffd28a8c";
    c.lineWidth = 1;
    c.setLineDash([2, 5]);
    c.beginPath();
    c.moveTo(0, h / 2);
    c.lineTo(w, h / 2);
    c.stroke();
    c.setLineDash([]);
    for (const post of base.posts) {
      const [x, z] = xy(post.x, post.z);
      c.save();
      c.translate(x, z);
      c.rotate(Math.PI / 4);
      c.fillStyle = "#19252b";
      c.strokeStyle = "#ffd28a";
      c.fillRect(-7, -7, 14, 14);
      c.strokeRect(-7, -7, 14, 14);
      c.restore();
    }
    const q = {};
    pins = [];
    for (const u of field()) {
      const color = paint[u.side],
        sign = u.side ? -1 : 1;
      c.fillStyle = color + "cd";
      for (let i = u.i; i < u.i + 100; i++) {
        b.position(u, i, q);
        const [x, z] = xy(q.x, q.z);
        c.fillRect(x, z, 2, 2);
      }
      if (u.company) continue;
      const [x, z0] = xy(u.x, u.z),
        z = clamp(z0 + sign * 30, 23, h - 23);
      const width = clamp(scale * 287, 45, 110);
      pins.push({ x, z, w: width, u });
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x, z0);
      c.lineTo(x, z);
      c.stroke();
      const chosen = u === leader;
      c.fillStyle = chosen ? color : "#091b24f2";
      c.beginPath();
      c.roundRect(x - width / 2, z - 15, width, 30, 5);
      c.fill();
      c.stroke();
      if (chosen) {
        c.strokeStyle = "#fff";
        c.beginPath();
        c.roundRect(x - width / 2 - 4, z - 19, width + 8, 38, 8);
        c.stroke();
      }
      c.fillStyle = chosen ? "#0b1720" : color;
      c.font = "bold 13px Barlow";
      const tag = {
        infantry: "Rifles",
        sniper: "Snipers",
        special: "Special",
        scout: "Scouts",
      }[u.role];
      c.fillText(label(u) + (width >= 78 ? "   " + tag : ""), x, z + 1);
    }
    c.restore();
    board.style.cursor = drag ? "grabbing" : "grab";
  }
  return {
    draw,
    grab,
    slide,
    release: () => {
      drag = null;
    },
  };
}
