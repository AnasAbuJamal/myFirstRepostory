import { mountHQ } from "./headquarters.js";
import { Movement, binding, mountStick } from "./controls.js";
import { ladderHint } from "./shelters.js";
import { planner } from "./staging.js";
import { commandDesk } from "./command-ui.js";
import {
  manualFlight,
  hover,
  steer,
  droneGoal,
  taskDrone,
  pose as dronePose,
} from "./recon.js";
import { phase } from "./operations.js";
import { transportLabel, link, canReach } from "./logistics.js";
import { ranks, scopes, thresholds, signal } from "./command.js";
import { history as warHistory, publish, applyWorld } from "./world.js";
import * as T from "three";
import { Battle, clamp, owner, supports } from "./battle.js";
import { landscape, nature, height } from "./land.js";
import { models, army, village } from "./army.js";
import { Effects } from "./effects.js";
import { Sound } from "./audio.js";
import { tacticalMap } from "./map.js";
import { pilot } from "./pilot.js";
import { manage, loadSave, save } from "./campaign.js";
const $ = (id) => document.getElementById(id),
  view = $("view"),
  options = $("options"),
  dialog = $("action");
const cards = [...document.querySelectorAll(".cards button")],
  orders = [...document.querySelectorAll("#orders button")];
const params = new URLSearchParams(location.search),
  sound = new Sound();
let resume = false;
try {
  resume = sessionStorage.getItem("ashen-load") === "yes";
  sessionStorage.removeItem("ashen-load");
} catch {}
const b =
  (resume && loadSave()) ||
  new Battle(
    [5000, 20000, 50000].includes(+params.get("troops"))
      ? +params.get("troops")
      : 50000,
    Number(params.get("seed")) || 77,
    [30, 35, 45, 60].includes(+params.get("duration"))
      ? +params.get("duration")
      : 35,
  );
b.planning = !resume || b.time === 0;
document.body.classList.toggle("planning", b.planning);
b.endless ??= !params.has("duration") || params.get("duration") === "open";
let plotting = false,
  desk,
  pendingChoice = 0;
let carry = false;
try {
  carry = sessionStorage.getItem("lv.next") === "yes";
  sessionStorage.removeItem("lv.next");
} catch {}
if (carry && !resume && warHistory().theatre)
  applyWorld(b, warHistory().theatre);
let lightMode = b.plan?.light || "day",
  deployment = 0;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.16, 20000),
  ray = new T.Raycaster(),
  pointer = new T.Vector2();
const movement = new Movement(),
  resetStick = mountStick(
    $("stick"),
    movement,
    () => !command && !b.planning && !paused && !options.open && !dialog.open,
  ),
  clock = (t) =>
    [Math.floor(t / 60), Math.floor(t % 60)]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
const format = (n) => Math.floor(n).toLocaleString("en-US");
const team = (p) => ["blue", "red"][owner(p)] || "gold";
let command = true,
  selected = -1,
  active = 2,
  paused = false,
  overhead = false,
  drag = null,
  noticeTime = 0,
  renderer,
  atlas,
  driver,
  terrain;
let x = 2,
  z = 96,
  alt = 5.7,
  yaw = 0.015,
  pitch = 0.141,
  rate = b.plan?.speed || 1,
  lastEntry = null;
const cameraIcons = b.points.map((p, i) => {
  const el = document.createElement("div");
  el.innerHTML = '<b class="diamond">' + "ABCDE"[i] + "</b><span></span>";
  $("markers").append(el);
  return el;
});
function notice(msg) {
  $("notice").textContent = msg;
  noticeTime = performance.now() + 2200;
}
function select(i) {
  plotting = false;
  selected = i === selected || !b.available(i) ? -1 : i;
  document.body.classList.toggle("aim", selected >= 0);
  if (selected >= 0 && command) {
    document.body.classList.add("expanded");
    resize();
    $("details").textContent = "Fewer orders";
    desk.show(2);
  }
  noticeTime = 0;
}
function target(x, z) {
  if (paused) {
    notice("Resume to give orders");
    return;
  }
  if (b.command(selected, x, z)) {
    let name = supports[selected].name;
    select(-1);
    notice(name + " dispatched");
  } else {
    const p = b.closest({ x, z });
    notice(
      selected === 5 && p.transport >= 0
        ? "Truck already assigned · See the field report"
        : (selected === 2 || selected === 5) && !canReach(b.bases[0], { x, z })
          ? "No road across the sea · Use airlift"
          : selected === 5 && link(b, p, 0) !== "Connected"
            ? link(b, p, 0) + " · Repair via Campaign"
            : "Order unavailable here",
    );
  }
}
function point(a, f, mini = false, jump = false, right = false) {
  if (!Number.isFinite(a + f)) return;
  if (b.planning) return;
  if (right && selected >= 0) {
    select(-1);
    return;
  }
  if (right || plotting) {
    plotting = false;
    desk.march(a, f);
    return;
  }
  if (selected >= 0) {
    target(a, f);
    return;
  }
  if (jump) {
    deploy({ x: a, z: f });
    return;
  }
  const p = b.closest({ x: a, z: f });
  if (!mini && Math.hypot(a - p.x, f - p.z) < 150) {
    desk.sector(p.id);
    desk.show(0);
    taskDrone(b, p.x, p.z);
  } else taskDrone(b, a, f);
}
function focus() {
  const p = b.points[active].posts[deployment];
  taskDrone(b, p.x, p.z);
}
function resize() {
  const q = $("quality").selectedIndex;
  if (b.planning) return;
  renderer.setPixelRatio(
    command
      ? Math.min(1.35, devicePixelRatio)
      : [Math.min(devicePixelRatio, 1.5), 0.82, 0.62][q],
  );
  renderer.setSize(view.clientWidth, view.clientHeight, false);
  renderer.shadowMap.enabled = q === 0;
  cam.aspect = view.clientWidth / Math.max(1, view.clientHeight);
  cam.updateProjectionMatrix();
}
function switchView(isCommand) {
  if (isCommand && driver.unit) {
    if (driver.unit.hp > 0) {
      noticeTime = 0;
      taskDrone(b, driver.unit.x, driver.unit.z);
    }
    document.body.classList.remove("deployed", "locked");
    if (document.pointerLockElement === view) document.exitPointerLock();
  }
  if (isCommand && driver.unit) {
    document.body.classList.remove("travel");
    const v = driver.unit;
    b.lastFoot =
      v.hp > 0
        ? {
            unit: { ...v },
            yaw,
            pitch,
            active,
            deployment,
            choice: +$("chain").value,
          }
        : null;
    if (b.lastFoot) {
      x = v.x;
      z = v.z;
      alt = 27;
      pitch = 0.31;
      atlas.center(v);
      $("camlabel").textContent = "LAST POSITION";
    } else focus();
    driver.leave();
  }
  document.body.classList.remove("expanded", "weapons", "showmenu");
  $("details").textContent = "More orders";
  $("airSupport").textContent = "Fire support";
  command = isCommand;
  if (command && selected >= 0) desk.show(2);
  drag = null;
  movement.clear();
  resetStick();
  document.body.classList.toggle("command", command);
  $("ops").classList.toggle("active", command);
  $("field").classList.toggle("active", !command);
  if (!command) view.focus({ preventScroll: true });
  resize();
}
function mode() {
  if (command) switchView(false);
  $("topDown").click();
}
function hud(now) {
  if (!command && !driver.unit) {
    $("heightControl").value = Math.round(b.drone.alt);
    $("altitude").textContent = Math.round(b.drone.alt) + " m";
  }
  const timeText = b.endless
    ? clock(Math.floor(b.time))
    : clock(Math.ceil(Math.max(0, b.limit - b.time)));
  $("timer").textContent = timeText;
  $("timer").title = b.endless ? "Elapsed time · Open-ended" : "Time remaining";
  $("resumeWalk").hidden = !b.lastFoot;
  $("march").textContent = plotting ? "Cancel" : "Move to";
  $("march").classList.toggle("active", plotting);
  $("phase").textContent = b.truce > b.time ? "Ceasefire" : b.phase;
  ["blue", "red"].forEach((id, i) => {
    $(id).textContent = format(b.alive[i]);
    $("points" + i).textContent = format(b.score[i]) + " PTS";
    $(id[0] + "score").style.width = (b.alive[i] * 100) / b.sizes[i] + "%";
    $(id).parentElement.title = format(b.score[i]) + " points";
  });
  let p = b.points[active],
    col = team(p),
    n = [0, 0];
  for (const u of b.units)
    if (u.duty === "field" && u.sector === active) n[u.side] += u.n;
  $("stock").textContent = "Supply " + Math.floor(b.stock) + " / 100";
  $("sectorId").textContent = "ABCDE"[active];
  $("sectorId").style.color = $("status").style.color =
    col === "blue"
      ? "var(--cyan)"
      : col === "red"
        ? "var(--red)"
        : "var(--gold)";
  $("sectorName").textContent = p.name;
  $("status").textContent = ["Friendly", "Hostile"][owner(p)] || "Contested";
  $("numbers").innerHTML =
    '<span class="blue">' +
    format(n[0]) +
    ' in field</span><span class="red">' +
    p.contacts +
    (p.contacts === 1 ? " report" : " reports") +
    "</span>";
  $("logistics").textContent = transportLabel(b, p);
  $("situation").textContent = phase(b, p);
  $("brief").classList.toggle(
    "alert",
    p.ammo < 25 || p.fuel < 25 || link(b, p, 0) !== "Connected",
  );
  $("power").firstChild.style.width = 50 + p.control * 50 + "%";
  $("supply").innerHTML =
    "<span>Ammo " +
    Math.floor(p.ammo) +
    "%</span><span>Fuel " +
    Math.floor(p.fuel) +
    "%</span><span>" +
    (active === 0 && !b.bridgeUp
      ? "Cut off"
      : b.mission === active
        ? "2× PTS"
        : "1× PTS") +
    "</span>";
  const div = b.divisions[active],
    bn = $("chain");
  if (bn.dataset.id !== String(active)) {
    bn.dataset.id = active;
    bn.replaceChildren(
      new Option(
        "Division 0" + (active + 1) + "   /   Gen. " + div.commander,
        "-1",
      ),
    );
    for (const [i, c] of div.battalions.entries())
      bn.add(new Option(c.name + " Battalion", i));
    bn.value = String(pendingChoice);
  }
  bn.options[0].textContent =
    "Division 0" + (active + 1) + "   /   Maj Gen. " + div.commander;
  div.battalions.forEach(
    (c, i) =>
      (bn.options[i + 1].textContent =
        c.name +
        "   /   " +
        (c.order === "Auto"
          ? p.order === "Auto"
            ? c.intent || "Patrol"
            : p.order
          : c.order) +
        "   /   " +
        (c.lane
          ? Math.abs(c.lane * 354) + (c.lane > 0 ? " m E" : " m W")
          : "Center")),
  );
  const choice = +bn.value;
  deployment = Math.max(0, choice);
  const current =
    desk.selected().length > 1 && choice >= 0
      ? null
      : (div.battalions[choice]?.order ?? p.order);
  const roster = b.units.filter(
    (u) =>
      u.duty === "field" &&
      desk.selected().includes(u.division * 5 + u.bn) &&
      u.n,
  );
  const count = roster.reduce((s, u) => s + u.n, 0);
  desk.update();
  const lead = roster.find((u) => u.line === 0) || roster[0];
  $("sweep").textContent = !lead
    ? "No troops deployed"
    : (lead.halt
        ? "Holding position"
        : lead.engaged
          ? "Holding the line"
          : lead.checking
            ? "Checking intersection"
            : lead.leg
              ? "Moving to next street"
              : lead.state) +
      (lead.junctions ? "  ·  " + lead.junctions + " junctions reached" : "");
  const morale = Math.round(
    roster.reduce((s, u) => s + u.morale * u.n, 0) / (count || 1),
  );
  $("readiness").textContent =
    "Morale " +
    morale +
    "%   /   " +
    (p.power > b.time
      ? "Grid down " + Math.ceil(p.power - b.time) + "s"
      : "Grid online");
  $("postCount").textContent =
    p.posts.filter((q) => owner(q) === 0).length + " / 5 held";
  $("serviceName").textContent = ranks[b.career.rank];
  $("transmission").textContent =
    b.career.award > b.time
      ? "PROMOTED  /  " + ranks[b.career.rank]
      : b.transmission?.until > b.time
        ? b.transmission.text
        : "";
  for (const o of orders)
    o.classList.toggle("active", current === o.textContent);
  $("auto").classList.toggle("active", current === "Auto");
  if (lastEntry !== b.log[0]) {
    lastEntry = b.log[0];
    $("entries").replaceChildren();
    for (const e of b.log) {
      let li = document.createElement("div"),
        ts = document.createElement("time");
      ts.textContent = clock(e.time);
      li.className = e.type;
      li.append(ts, e.text);
      $("entries").append(li);
    }
  }
  if (!command && driver.unit)
    b.points.forEach((p, i) => {
      const a = new T.Vector3(p.x, height(p.x, p.z) + 15, p.z).project(cam),
        el = cameraIcons[i];
      el.className = "flag " + team(p);
      el.style.display =
        a.z > 1 || a.z < 0 || Math.abs(a.y) > 0.96 || Math.abs(a.x) > 0.97
          ? "none"
          : "flex";
      el.style.left = (a.x + 1) * 50 + "%";
      el.style.top = (1 - a.y) * 50 + "%";
      el.querySelector("span").textContent =
        Math.round(Math.hypot(p.x - x, p.z - z)) + " m";
    });
  if (driver.unit && !driver.unit.travel)
    $("help").textContent =
      (driver.unit.stoppedByCover
        ? driver.unit.rise
          ? "Roof edge · Return to the ladder"
          : "Path blocked · Step sideways or back"
        : "") ||
      ladderHint(b, driver.unit) ||
      (document.pointerLockElement === view
        ? "WASD / arrows  Move    ·    L  Free mouse    ·    Tab  Command    ·    ?  Controls"
        : "WASD or pad  Move     ·     Drag  Look     ·     Tab  Command");
  $("telemetry").textContent =
    driver.stats ||
    timeText +
      "  /  " +
      format(b.score[0]) +
      " – " +
      format(b.score[1]) +
      " PTS";
  const v = driver.unit;
  $("reticle").hidden = !v || v.sprinting || !!v.reload;
  if (v) {
    $("reticle").textContent = v.hit > b.time ? "×" : v.ads > 0.85 ? "·" : "+";
    $("reticle").style.color = v.hit > b.time && v.kill ? "#ff785e" : "white";
    $("health").textContent =
      "HP  " +
      Math.ceil(v.hp) +
      (v.dig
        ? " · DIG " + Math.max(0, Math.ceil(4 - b.time + v.dig.start)) + "s"
        : v.bleed
          ? " · BLOOD " + Math.ceil(v.blood ?? 100) + "% · X"
          : "") +
      "   /   " +
      v.kits +
      " kits" +
      (v.wound ? "   ·   " + v.wound : "");
    $("endurance").style.width = v.stamina + "%";
    document.body.classList.toggle("travel", !!v.travel);
    $("badge").textContent = v.travel
      ? "TRAVEL   /   U  RESUME COMBAT"
      : v.walkSpeed > 0.02
        ? (v.sprinting
            ? "SPRINT"
            : v.crouch
              ? "CROUCH"
              : v.prone
                ? "CRAWL"
                : "WALK") +
          "   /   " +
          v.walkSpeed.toFixed(1) +
          " m/s"
        : v.stoppedByCover
          ? "BLOCKED"
          : "INFANTRY";
    $("visor").style.setProperty("--shock", v.shock * 0.48);
    $("reticle").hidden = !!(
      v.travel ||
      v.inspect > b.time ||
      v.sprinting ||
      v.reload ||
      v.bandage ||
      v.vault
    );
    const pin = div.battalions[deployment].destination;
    const objective = pin || p.posts[deployment];
    const dir = Math.atan2(objective.x - v.x, v.z - objective.z) + yaw;
    $("way").style.transform = "rotate(" + dir + "rad)";
    $("way").title = pin ? "March destination" : "Post direction";
    $("vital").style.width = v.hp + "%";
    $("bearing").textContent =
      (pin
        ? "MARCH POINT"
        : "ABCDE"[active] + "   /   " + p.name.toUpperCase()) +
      "    ·    " +
      ((d) =>
        d >= 1000 ? (d / 1000).toFixed(2) + " KM" : Math.round(d) + " M")(
        Math.hypot(v.x - objective.x, v.z - objective.z),
      ) +
      "     /     " +
      String(
        Math.round((360 - (((yaw * 180) / Math.PI) % 360)) % 360),
      ).padStart(3, "0") +
      "°";
    $("visor").style.setProperty(
      "--pain",
      clamp(1 - 2 * (b.time - v.hurt), 0, 1),
    );
  }
  cards.forEach((el, i) => {
    const t = b.cool[i] - b.time;
    el.classList.toggle("active", selected === i);
    el.disabled = !b.available(i);
    el.querySelector("em").textContent =
      t > 0 ? Math.ceil(t) + "s" : supports[i].cost || "";
    el.style.setProperty(
      "--ready",
      clamp(1 - t / supports[i].delay, 0, 1) * 100 + "%",
    );
  });
  if (now > noticeTime)
    $("notice").textContent = plotting
      ? "Click the map to set a destination · Esc cancels"
      : paused
        ? v
          ? "Paused  ·  Press P to resume"
          : "Paused  ·  Press Space to resume"
        : selected >= 0
          ? "Select a target · " +
            supports[selected].name +
            "   /   Esc to cancel"
          : "";
  if (!v) {
    atlas.draw({ x, z, yaw }, active, plotting ? 6 : selected);
    desk.drawHud();
  }
}
function togglePause() {
  paused = !paused;
  clearTrigger();
  sound.pause(paused || options.open || dialog.open);
  noticeTime = 0;
  $("pauseIcon").setAttribute(
    "d",
    paused ? "M7 5L18 12L7 19Z" : "M8 5V19M16 5V19",
  );
}
let returnLocked = false;
function panel() {
  returnLocked = document.pointerLockElement === view;
  movement.clear();
  resetStick();
  sound.pause(true);
  $("points").textContent =
    "Vanguard " +
    format(b.score[0]) +
    "   /   Dominion " +
    format(b.score[1]) +
    " pts";
  if (b.win !== null) {
    $("title").textContent = ["Vanguard wins", "Dominion wins", "Peace agreed"][
      b.win
    ];
    $("resume").hidden = true;
    $("points").textContent += " · " + b.reason;
    $("restart").textContent = "New battle";
    if (!$("continueWar")) {
      const persisted = publish(b);
      const bt = document.createElement("button");
      bt.id = "continueWar";
      bt.textContent = persisted
        ? "Continue campaign"
        : "Campaign storage unavailable";
      bt.disabled = !persisted;
      bt.onclick = nextWar;
      $("points").after(bt);
    }
    if (!$("rebuild")) {
      let btn = document.createElement("button");
      btn.id = "rebuild";
      btn.textContent = "Rebuild and save district";
      btn.onclick = () => {
        for (let h of b.houses) {
          h.hp = h.max;
          delete h.remaining;
          delete h.shedAt;
          h.burn = 0;
        }
        b.damage++;
        btn.textContent = publish(b, true)
          ? "District restored"
          : "Storage unavailable";
      };
      $("points").after(btn);
    }
  }
  const activeHelp = b.planning
    ? null
    : driver.unit
      ? "footKeys"
      : command
        ? "commandKeys"
        : "droneKeys";
  for (const el of options.querySelectorAll("details"))
    el.open = el.id === activeHelp;
  clearTrigger();
  options.showModal();
  if (document.pointerLockElement === view) document.exitPointerLock();
}
function action(title, description, items) {
  movement.clear();
  resetStick();
  sound.pause(true);
  $("actionTitle").textContent = title;
  let root = $("content");
  root.replaceChildren();
  const msg = document.createElement("p");
  msg.textContent = description;
  root.append(msg);
  for (const [label, hint, fn] of items) {
    const btn = document.createElement("button"),
      small = document.createElement("span");
    small.textContent = hint;
    btn.append(label, small);
    btn.onclick = fn;
    root.append(btn);
  }
  if (!dialog.open) dialog.showModal();
}
function clearTrigger() {
  movement.clear();
  resetStick();
  if (driver.unit)
    driver.unit.aim = driver.unit.trigger = driver.unit.tap = false;
}
function deploy(jump = null, previous = null) {
  if (b.win !== null) return;
  select(-1);
  switchView(false);
  overhead = false;
  if (paused) togglePause();
  if ($("chain").dataset.id === String(active))
    deployment = Math.max(0, +$("chain").value);
  if (previous) {
    active = previous.active;
    deployment = previous.deployment;
    if ($("chain").dataset.id === String(active))
      $("chain").value = String(previous.choice ?? (deployment || -1));
  }
  const start = driver.enter(
    previous?.unit || jump || b.points[active].posts[deployment],
    previous?.unit,
    !!(jump || previous),
  );
  yaw = previous?.yaw ?? start.yaw;
  pitch = previous?.pitch ?? start.pitch;
  if (jump) {
    driver.act("u", yaw);
    if (b.lastFoot) {
      const old = b.lastFoot.unit;
      for (const stat of [
        "hp",
        "wound",
        "kits",
        "ammo",
        "reserve",
        "weapon",
        "auto",
        "mags",
        "safe",
      ])
        driver.unit[stat] = old[stat];
    }
  }
  b.lastFoot = null;
  document.body.classList.add("deployed");
  view.focus({ preventScroll: true });
  resize();
  notice(
    jump
      ? "Travel · U to join combat"
      : previous
        ? "Position restored"
        : "Infantry deployed  ·  U for travel",
  );
  if (!matchMedia("(pointer: coarse)").matches) lockInfantryMouse();
}
function lockInfantryMouse() {
  try {
    view
      .requestPointerLock?.()
      ?.catch(() => notice("Drag to look · Use the pad or WASD to move"));
  } catch {}
}
function direct(action) {
  select(-1);
  if (
    +$("chain").value === -1 &&
    desk.selected().every((i) => Math.floor(i / 5) === active)
  )
    b.order(active, action, -1);
  else desk.direct(action);
}
function nextWar() {
  try {
    sessionStorage.setItem("lv.next", "yes");
  } catch {
    notice("Storage unavailable");
    return;
  }
  $("restart").click();
}
function dossier() {
  const c = b.career,
    div = b.divisions[active],
    med = b.hospitals[active * 2],
    units = b.units.filter((u) => u.division === active && u.n);
  const next = thresholds[c.rank + 1];
  const stat = (k) =>
    Math.round(units.reduce((s, u) => s + u[k], 0) / (units.length || 1));
  action(
    "Service record",
    ranks[c.rank] +
      "  /  " +
      c.xp +
      " XP" +
      (next
        ? "   ·   " + (next - c.xp) + " XP to " + ranks[c.rank + 1]
        : "   ·   Highest rank") +
      ". Earn XP by defending posts on foot, making hits, capturing sectors and winning battles. " +
      (c.rank
        ? "Press F in Deploy to rally your " +
          scopes[c.rank].toLowerCase() +
          "."
        : "Field orders unlock at Corporal."),
    [],
  );
  const root = $("content");
  const row = (a, f) => {
    const el = document.createElement("div");
    el.className = "record";
    const score = document.createElement("b");
    score.textContent = f;
    el.append(a, score);
    root.append(el);
  };
  row("Battles  /  Wins", c.wars + "  /  " + c.wins);
  row("Confirmed eliminations", c.marks);
  row(
    "Army   ·   Gen. " + b.armies[0].commander,
    b.alive[0].toLocaleString() + " active",
  );
  row(
    "Division 0" + (active + 1) + "   ·   " + b.points[active].name,
    "Maj Gen. " + div.commander,
  );
  row(
    "Morale  /  Fear  /  Fatigue",
    stat("morale") + "%  /  " + stat("fear") + "%  /  " + stat("fatigue") + "%",
  );
  row("Treated   /   Surrendered", b.rescued[0] + "  /  " + b.surrendered[0]);
  row(
    "Field hospital",
    !b.houses[med.building].hp
      ? "Destroyed"
      : !b.vehicles[med.truck].hp
        ? "Transport lost"
        : med.patients.length
          ? "Evacuating"
          : med.waiting !== undefined
            ? "Dispatched"
            : "Ready",
  );
  for (const [i, bn] of div.battalions.entries()) {
    const group = units.filter((u) => u.bn === i);
    const label =
      bn.order !== "Auto"
        ? bn.order
        : b.points[active].order !== "Auto"
          ? b.points[active].order
          : bn.intent || "Patrol";
    row(
      bn.name + "   ·   " + group.reduce((s, u) => s + u.n, 0),
      label + "   /   " + bn.commander,
    );
  }
  const a = units.find((u) => u.bn === deployment && u.line === 0) || units[0];
  if (a) {
    const officer = (n) => (n >= 0 ? "#" + (n + 1) : "Vacant");
    row("Forward company", "Capt. " + officer(a.leader));
    for (const pl of a.platoons)
      row(
        "Lt. " + officer(pl.leader) + "   ·   " + (pl.task || "Forming"),
        b.teams
          .slice(pl.start / 5, pl.start / 5 + 5)
          .filter((q) => q.leader >= 0).length + " squads",
      );
  }
  const hint = document.createElement("p");
  hint.textContent =
    "Each company has four platoons of 25, each with five squads of five. Choose a battalion under Sector Command to deploy at its post.";
  root.append(hint);
}
function campaign() {
  const p = b.points[active];
  const op = (id) => () => {
    const message = manage(b, p, id);
    dialog.close();
    notice(message);
  };
  const confirm = (label, id) => () =>
    action(label + "?", "This ends the current battle.", [
      [label, "Confirm", op(id)],
    ]);
  action(
    "Campaign · " + p.name,
    "Vanguard " +
      format(b.score[0]) +
      " pts  /  Dominion " +
      format(b.score[1]) +
      " pts. Priority sector · " +
      b.points[b.mission].name +
      ". Hold it for three minutes to earn 18 supply. " +
      Math.floor(b.stock) +
      " supply available.",
    [
      ...(warHistory().theatre
        ? [
            [
              "Continue last campaign",
              "Replaces this battle",
              () =>
                action(
                  "Continue campaign?",
                  "Carry over territory, service rank, damage and wrecks from the last completed battle.",
                  [["Continue", "New battle", nextWar]],
                ),
            ],
          ]
        : []),
      ["Recruit replacements", "10 supply", op("reinforce")],
      ["Repair zone and bridges", "12 supply", op("repair")],
      ["Meridian alliance", b.pact ? "Active" : "25 supply", op("pact")],
      ["Ceasefire", "75 s · 18 supply", op("cease")],
      [
        "Save battle",
        "This browser",
        () => {
          notice(save(b) ? "Battle saved" : "Storage unavailable");
          dialog.close();
        },
      ],
      [
        "Load last save",
        "Replace session",
        () => {
          if (!loadSave()) {
            notice("No saved battle");
            dialog.close();
            return;
          }
          action("Load saved battle?", "Unsaved progress will be lost.", [
            [
              "Load battle",
              "Confirm",
              () => {
                sessionStorage.setItem("ashen-load", "yes");
                location.reload();
              },
            ],
          ]);
        },
      ],
      ["Peace agreement", "End battle", confirm("Make peace", "peace")],
      ["Surrender", "End battle", confirm("Surrender", "surrender")],
    ],
  );
}
function hit(point) {
  ray.setFromCamera(point, cam);
  return ray.intersectObject(terrain, true)[0]?.point;
}
function brief() {
  const p = b.points[active],
    f = b.forward[active];
  const intel = Object.values(b.intel[0]).filter((c) => c.sector === active);
  const recent = intel.filter((c) => b.time - c.time < 10);
  const troops = b.units.filter(
    (u) => !u.side && u.n && u.duty === "field" && u.sector === active,
  );
  const moving = troops.filter(
    (u) => Math.hypot(u.goal.x - u.x, u.goal.z - u.z) > 4,
  ).length;
  const contact = troops.filter((u) => u.contact > b.time).length;
  const out = troops.filter((u) => u.ammo < 15).length;
  const truck = b.vehicles[p.transport];
  const trucks = transportLabel(b, p);
  const where = truck?.hp ? truck : p;
  const text = [
    intel.length
      ? recent.length +
        " recent sightings and " +
        (intel.length - recent.length) +
        " aging reports. Rings fade after 36 seconds."
      : "No recent sightings. Unobserved ground may still be occupied.",
    moving +
      " companies moving, " +
      contact +
      " in contact and " +
      out +
      " low on ammunition.",
    "Supply route — " +
      link(b, p, 0) +
      ". " +
      p.arrivals +
      " deliveries received. " +
      b.dispatch[0].armor +
      " reserve vehicles at HQ.",
    f
      ? "Outpost " +
        "ABCDE"[active] +
        " is " +
        (f.contested
          ? "contested"
          : f.secured
            ? "occupied"
            : Math.floor(f.progress) + "% established") +
        ". " +
        (f.supplied
          ? "Supply available."
          : "Airlift or deliver supplies to score.")
      : "March at least 720 m away from the sector to establish a forward post on land. A supplied, occupied post earns one point every five seconds.",
  ].join("\n\n");
  const close = () => dialog.close();
  const items = [
    [
      truck?.hp ? "Locate supply truck" : "Locate sector",
      trucks,
      () => {
        close();
        atlas.focus(where);
        taskDrone(b, where.x, where.z);
        x = where.x;
        z = where.z + 37;
        alt = 16;
        pitch = 0.42;
        yaw = 0;
        $("camlabel").textContent = truck?.hp ? "SUPPLY ROUTE" : p.name;
      },
    ],
    [
      f ? "View forward post" : "View sector",
      f ? f.near + " present" : p.name,
      () => {
        close();
        atlas.focus(f || p);
        taskDrone(b, (f || p).x, (f || p).z);
      },
    ],
  ];
  if (intel.length)
    items.push([
      "View latest contact",
      recent.length ? "Updated" : "Last known",
      () => {
        close();
        const q = intel.sort((a, c) => c.time - a.time)[0];
        atlas.focus(q);
        taskDrone(b, q.x, q.z);
      },
    ]);
  if (!truck && b.available(5) && link(b, p, 0) === "Connected")
    items.push([
      "Request delivery",
      "Choose a point",
      () => {
        close();
        select(-1);
        select(5);
      },
    ]);
  action(p.name + " · Field report", text, items);
}
function controls() {
  $("details").onclick = () => {
    const open = document.body.classList.toggle("expanded");
    document.querySelector("aside").scrollTop = 0;
    $("details").textContent = open ? "Fewer orders" : "More orders";
    if (!open) desk.show(0);
    resize();
  };
  $("more").onclick = () => document.body.classList.toggle("showmenu");
  $("recenter").onclick = () => {
    const d = b.drone,
      pt = b.points[active];
    steer(d, 0, 0.93, 225);
    desk.optical(1);
    taskDrone(b, pt.x, pt.z);
    notice("Returning to " + pt.name);
  };
  $("heightControl").oninput = (event) => {
    const d = b.drone;
    steer(d, d.yaw, d.pitch, Number(event.target.value));
  };
  $("airSupport").onclick = () => {
    const open = document.body.classList.toggle("weapons");
    $("airSupport").textContent = open ? "Close support" : "Fire support";
    if (!open) select(-1);
  };
  $("scale").value = Math.max(...b.sizes) * 2;
  $("duration").value = b.endless ? "open" : b.limit / 60;
  $("quality").value = params.get("quality") || "Balanced";
  if ($("quality").selectedIndex < 0) $("quality").selectedIndex = 0;
  $("quality").onchange = resize;
  $("rate").value = String(rate);
  $("light").value = lightMode;
  $("rate").onchange = () => (rate = +$("rate").value);
  $("brief").onclick = brief;
  $("volume").oninput = () => {
    sound.level = +$("volume").value / 100;
    $("volumeText").textContent = $("volume").value + "%";
  };
  $("radioAudio").onchange = () => {
    sound.radio = $("radioAudio").checked;
  };
  $("sound").onclick = async () => {
    try {
      await sound.toggle();
    } catch {
      notice("Enable browser audio to hear the battle");
      return;
    }
    sound.pause(paused || options.open || dialog.open);
    $("sound").classList.toggle("active", sound.on);
    $("waves").setAttribute(
      "d",
      sound.on
        ? "M16 8Q20 12 16 16M19 5Q26 12 19 19"
        : "M16 9L22 15M22 9L16 15",
    );
    notice(sound.on ? "Sound on" : "Sound off");
    sound.ready?.then(() => {
      if (sound.error) notice("Audio samples unavailable · reduced sound");
    });
  };
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (
        (!b.planning || e.target.id === "startBattle") &&
        !sound.ctx &&
        !e.target.closest("#sound,#settings,#options,#action")
      )
        $("sound").click();
    },
    true,
  );
  $("ops").onclick = () => switchView(true);
  $("field").onclick = $("expand").onclick = () => switchView(false);
  $("deploy").onclick = () => deploy();
  $("resumeWalk").onclick = () => {
    if (b.lastFoot) deploy(null, b.lastFoot);
  };
  $("march").onclick = () => {
    const next = !plotting;
    select(-1);
    plotting = next;
  };
  $("campaign").onclick = campaign;
  $("service").onclick = dossier;
  $("light").onchange = () => (lightMode = $("light").value);
  $("chain").onchange = () => {
    const k = +$("chain").value;
    if (k < 0) {
      desk.sector(active);
      focus();
    } else desk.choose([5 * active + k]);
  };
  $("close").onclick = () => dialog.close();
  $("focus").onclick = () => atlas.focus(b.points[active]);
  $("plus").onclick = () => atlas.change(1.3);
  $("minus").onclick = () => atlas.change(0.77);
  $("fit").onclick = atlas.reset;
  $("layers").onclick = () =>
    $("layers").classList.toggle("active", atlas.toggle());
  orders.forEach((o) => (o.onclick = () => direct(o.textContent)));
  $("auto").onclick = () => direct("Auto");
  $("mode").onclick = mode;
  $("pause").onclick = togglePause;
  $("settings").onclick = panel;
  $("resume").onclick = () => {
    options.close();
    if (driver.unit && returnLocked) lockInfantryMouse();
  };

  options.onclose = dialog.onclose = () =>
    sound.pause(paused || options.open || dialog.open);
  options.oncancel = (e) => {
    if (b.win !== null) e.preventDefault();
    else if (driver.unit && returnLocked) lockInfantryMouse();
  };
  $("restart").onclick = () => {
    for (let id of ["quality", "duration"]) params.set(id, $(id).value);
    params.set("troops", $("scale").value);
    params.set("seed", Math.floor(1 + Math.random() * 10000000));
    location.search = params;
  };
  cards.forEach((el, i) => {
    el.onclick = () => select(i);
    el.title = supports[i].name + " · " + supports[i].cost + " supply";
  });
  window.addEventListener("keydown", (e) => {
    if (options.open || dialog.open || $("boardHQ").open || $("classHQ").open)
      return;
    if (e.repeat) {
      if (
        !command &&
        !paused &&
        !b.planning &&
        ["w", "a", "s", "d", "q", "e", " "].includes(binding(e))
      ) {
        e.preventDefault();
        movement.press(e.code || binding(e), binding(e));
      }
      return;
    }
    if (b.planning) {
      if (e.key === "Escape" && !$("review").open) panel();
      return;
    }
    const k = binding(e);
    if (e.metaKey || e.altKey || (e.ctrlKey && !driver.unit)) return;
    if (
      command &&
      e.target.tagName === "SELECT" &&
      !["tab", "escape", "h"].includes(k)
    )
      return;
    if (!command && ["w", "a", "s", "d", "q", "e", " "].includes(k))
      e.preventDefault();
    if (k === "?" || k === "/") {
      e.preventDefault();
      panel();
      return;
    }
    if (!command && !paused) movement.press(e.code || k, k);
    if (driver.unit) {
      if (k === "escape" && document.pointerLockElement === view) {
        document.exitPointerLock();
        return;
      }
      if (k === "tab" || k === "escape") {
        e.preventDefault();
        switchView(true);
        return;
      }
      if (k === " ") e.preventDefault();
      if (k === "l") {
        if (document.pointerLockElement === view) document.exitPointerLock();
        else lockInfantryMouse();
        return;
      }
      if (k === "p") togglePause();
      if (k === "m") $("sound").click();
      if (!paused && k === "r") driver.reload();
      if (!paused) driver.act(k, yaw);
      return;
    }

    if (k === " ") {
      e.preventDefault();
      togglePause();
    }
    if (k === "tab") {
      e.preventDefault();
      switchView(!command);
    }
    if (k === "r" && command) $("march").click();
    if (k === "v") mode();
    if (k === "m") $("sound").click();
    if (!command && k === "h") {
      $("recenter").click();
      return;
    }
    if (!command && k === "g") {
      hover(b.drone);
      notice("Holding position");
      return;
    }
    if (k === "h") {
      select(-1);
      driver.leave();
      desk.sector(2);
      deployment = 0;
      $("chain").value = "-1";
      focus();
      atlas.reset();
      desk.optical(1);
    }
    if (k === "escape") {
      if (plotting || selected >= 0) select(-1);
      else if (document.body.classList.contains("weapons"))
        $("airSupport").click();
      else if (document.body.classList.contains("expanded"))
        $("details").click();
      else if (!command) switchView(true);
      else panel();
    }
    if (/^[1-6]$/.test(k)) select(Number(k) - 1);
  });
  window.addEventListener("keyup", (e) =>
    movement.release(e.code || binding(e)),
  );
  window.addEventListener("blur", () => {
    drag = null;
    clearTrigger();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      drag = null;
      clearTrigger();
    }
  });
  document.addEventListener("visibilitychange", () =>
    sound.pause(document.hidden || paused || options.open || dialog.open),
  );
  $("lock").onclick = lockInfantryMouse;
  $("toCommand").onclick = () => switchView(true);
  $("reloadFoot").onclick = () => {
    if (!paused) driver.reload();
  };
  const fire = $("shootFoot");
  fire.onpointerdown = (e) => {
    if (!driver.unit || paused) return;
    e.preventDefault();
    fire.setPointerCapture(e.pointerId);
    driver.unit.tap = driver.unit.trigger = true;
  };
  fire.onpointerup =
    fire.onpointercancel =
    fire.onlostpointercapture =
      () => {
        if (driver.unit) driver.unit.trigger = false;
      };
  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === view;
    document.body.classList.toggle("locked", locked && !!driver.unit);
    drag = null;
    if (locked && !driver.unit) document.exitPointerLock();
    if (!locked && driver.unit) {
      driver.unit.trigger = driver.unit.tap = driver.unit.aim = false;
      if (!options.open && !dialog.open)
        notice("Drag to look  ·  Mouse look to recapture");
    }
  });
  function look(dx, dy) {
    const speed = 0.0021 * (1 - 0.48 * driver.unit.ads);
    yaw -= dx * speed;
    pitch = clamp(pitch + dy * speed, -1.41, 1.41);
  }
  document.addEventListener("mousemove", (e) => {
    if (
      !driver.unit ||
      document.pointerLockElement !== view ||
      paused ||
      options.open ||
      dialog.open ||
      Math.abs(e.movementX) > 350 ||
      Math.abs(e.movementY) > 350
    )
      return;
    look(e.movementX || 0, e.movementY || 0);
  });
  view.addEventListener("mousedown", (e) => {
    if (!driver.unit || paused || document.pointerLockElement !== view) return;
    if (e.button === 0) driver.unit.tap = driver.unit.trigger = true;
    if (e.button === 2) driver.unit.aim = true;
  });
  window.addEventListener("mouseup", (e) => {
    if (!driver.unit) return;
    if (e.button === 0) driver.unit.trigger = false;
    if (e.button === 2) driver.unit.aim = false;
  });
  window.addEventListener("resize", resize);
  view.onwheel = (e) => {
    if (driver.unit) return;
    e.preventDefault();
    desk.optical(clamp(b.drone.zoom * (e.deltaY < 0 ? 2 : 0.5), 1, 4));
  };
  view.oncontextmenu = (e) => {
    e.preventDefault();
    if (driver.unit || command) return;
    if (selected >= 0) {
      select(-1);
      return;
    }
    const pt = hit(
      new T.Vector2(
        (2 * e.offsetX) / view.clientWidth - 1,
        1 - (2 * e.offsetY) / view.clientHeight,
      ),
    );
    if (pt) point(pt.x, pt.z, false, false, true);
  };
  view.onpointerdown = (e) => {
    if (
      command ||
      paused ||
      document.pointerLockElement === view ||
      e.button !== 0 ||
      drag
    )
      return;
    e.preventDefault();
    view.focus({ preventScroll: true });
    view.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      a: e.clientX,
      f: e.clientY,
      yaw: b.drone.yaw,
      pitch: b.drone.pitch,
    };
  };
  view.onpointermove = (e) => {
    pointer.set(
      (e.offsetX / view.clientWidth) * 2 - 1,
      1 - (e.offsetY / view.clientHeight) * 2,
    );
    if (!drag || drag.id !== e.pointerId || paused) return;
    if (driver.unit) {
      look(e.clientX - drag.a, e.clientY - drag.f);
      drag.a = e.clientX;
      drag.f = e.clientY;
      return;
    }
    if (Math.hypot(e.clientX - drag.a, e.clientY - drag.f) <= 6) return;

    drag.rotated = true;
    steer(
      b.drone,
      drag.yaw - (e.clientX - drag.a) * 0.004,
      drag.pitch + (e.clientY - drag.f) * 0.004,
    );
  };
  view.onpointercancel = view.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  view.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return;
    const d = drag;
    drag = null;
    if (driver.unit) return;
    if (!d || d.rotated || Math.hypot(d.a - e.clientX, d.f - e.clientY) > 6)
      return;

    const pt = hit(
      new T.Vector2(
        (e.offsetX / view.clientWidth) * 2 - 1,
        1 - (e.offsetY / view.clientHeight) * 2,
      ),
    );
    if (pt && (plotting || selected >= 0)) point(pt.x, pt.z, true);
    else notice("Select a point on the terrain");
  };
}
async function start() {
  const kit = await models();
  renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: params.get("quality") === "High",
    powerPreference: "high-performance",
  });
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const land = landscape(scene, b),
    { sun, dome } = land;
  terrain = land.terrain;

  nature(scene, b.houses);
  const fx = new Effects(scene),
    buildings = village(scene, b),
    troops = army(scene, b, kit);
  fx.craters = b.scars
    .slice(-180)
    .map(({ x, z, r }) => ({ x, z, y: height(x, z), s: r }));
  desk = commandDesk(b, {
    active: () => active,
    cancel: () => select(-1),
    notice,
    plot: () => $("march").click(),
    plotting: () => plotting,
    locate: (p) => atlas.focus(p),
    change: (id, k) => {
      active = id;
      pendingChoice = k;
      deployment = Math.max(0, k);
      if ($("chain").dataset.id === String(id)) $("chain").value = String(k);
    },
  });
  const setup = b.planning
    ? planner(b, (id, k, plan) => {
        desk.sector(id, k);
        const post = b.points[id];
        taskDrone(b, post.x, post.z);
        Object.assign(b.drone, droneGoal(b.drone));
        atlas.focus(post);
        $("scale").value = Math.max(...b.sizes) * 2;
        $("duration").value = plan.duration;
        lightMode = $("light").value = plan.light;
        rate = plan.speed;
        $("rate").value = String(rate);
        if (plan.view === "drone") switchView(false);
        else if (plan.view === "foot") deploy();
        else resize();
        if (plan.view !== "foot")
          notice(
            plan.opening === "none"
              ? "Battle started · " + post.name
              : post.name + " · Opening orders in " + plan.delay + "s",
          );
      })
    : null;
  atlas = tacticalMap(b, $("atlas"), $("map"), point, desk, setup);
  desk.bind();
  driver = pilot(b, cam, scene, notice);
  controls();
  mountHQ(b, setup, () => active);
  if (b.lastFoot) {
    active = b.lastFoot.active;
    deployment = b.lastFoot.deployment;
    x = b.lastFoot.unit.x;
    z = b.lastFoot.unit.z;
    alt = 27;
    yaw = b.lastFoot.yaw;
    pitch = 0.31;
    $("camlabel").textContent = "LAST POSITION";
    atlas.center({ x, z });
  }
  if (b.lastFoot) desk.sector(active, b.lastFoot.choice ?? 0);
  resize();
  const ring = new T.Mesh(
    new T.RingGeometry(0.945, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xffbd54,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 50;
  scene.add(ring);
  let last = performance.now(),
    lastHud = 0,
    acc = 0,
    lastRender = -1000;
  function frame(now) {
    if (b.planning) {
      last = now;
      if ((!lastHud || now - lastHud > 85) && !$("boardHQ").open) {
        hud(now);
        lastHud = now;
      }
      $("loading")?.remove();
      requestAnimationFrame(frame);
      return;
    }
    let dt = clamp((now - last) / 1000, 0, 0.2);
    last = now;
    const delta =
      b.planning || paused || options.open || dialog.open || b.win !== null
        ? 0
        : dt * (driver.unit ? 1 : rate);
    acc += delta;
    while (acc >= 0.05) {
      b.step(0.05);
      acc -= 0.05;
    }
    const keys = delta ? movement.sample() : new Set();
    const pose = driver.move(delta, keys, yaw, pitch);
    if (driver.unit && (!pose || b.win !== null)) switchView(true);
    if (pose) {
      x = pose.x;
      z = pose.z;

      alt = pose.y - Math.max(-1, height(x, z));
    } else {
      const d = b.drone;
      d.aspect = cam.aspect;
      d.manualSpeed = !command && delta ? manualFlight(d, keys, dt) : 0;
      const q = dronePose(d);
      x = q.x;
      z = q.z;
      alt = d.alt;
      yaw = q.yaw;
      pitch = q.pitch;
      if (cam.fov !== q.fov) {
        cam.fov = q.fov;
        cam.updateProjectionMatrix();
      }
    }
    cam.position.set(x, pose?.y ?? Math.max(-1, height(x, z)) + alt, z);
    land.update(x, z, alt);
    cam.rotation.set(
      -(pose?.pitch ?? pitch) +
        (pose ? fx.shake * 0.023 * Math.sin(77 * b.time) : 0),
      pose?.yaw ?? yaw,
      pose?.roll || 0,
      "YXZ",
    );
    cam.updateMatrixWorld();
    const v = driver.unit;
    if (delta && v && (v.tap || (v.trigger && v.auto))) {
      driver.shoot();
      v.tap = false;
    }
    scene.fog.density = 0.00255 / (1 + alt * 0.0042);
    ring.visible = false;
    if (!command && selected >= 0) {
      ray.setFromCamera(pointer, cam);
      const v = ray.ray.direction;
      if (v.y < -0.02) {
        let d = alt / -v.y;
        for (let j = 0; j < 5; j++)
          d = (cam.position.y - height(x + v.x * d, z + v.z * d)) / -v.y;
        if (d > 0 && d < 9200) {
          ring.visible = true;
          ring.position.copy(cam.position).addScaledVector(v, d);
          ring.scale.setScalar(supports[selected].r);
        }
      }
    }
    for (let e of b.events) {
      if (e.type === "blast" && e.cut) land.crater(e);
      fx.trigger(e, cam);
      sound.event(e, cam, b);
    }
    b.events.length = 0;
    fx.update(delta, b);
    if (now - lastHud > 92 || !lastHud) {
      hud(now);
      lastHud = now;
    }
    if (b.win !== null && !options.open && !dialog.open) panel();
    if (!b.planning && (!command || now - lastRender > 60)) {
      dome.position.copy(cam.position);
      sun.target.position.set(
        x - 30 * Math.sin(yaw),
        height(x, z),
        z - 30 * Math.cos(yaw),
      );
      sun.position.copy(sun.target.position).add(new T.Vector3(-128, 92, -172));
      buildings();
      const planes = troops(cam);
      sound.update(planes, b.vehicles, cam, b);
      land.lighting(b, lightMode);
      renderer.render(scene, cam);
      lastRender = now;
    }
    $("loading")?.remove();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch((e) => {
  console.error(e);
  $("loading").textContent =
    "Unable to start. Enable WebGL 2 and reload. " + e.message;
});
