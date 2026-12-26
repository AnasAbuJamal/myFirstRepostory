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
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.16, 10600),
  ray = new T.Raycaster(),
  pointer = new T.Vector2();
const keys = new Set(),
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
  rate = 1,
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
  selected = i === selected || !b.available(i) ? -1 : i;
  document.body.classList.toggle("aim", selected >= 0);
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
  } else notice("Order unavailable here");
}
function point(a, f, mini = false) {
  if (selected >= 0) {
    target(a, f);
    return;
  }
  if (mini) {
    driver.leave();
    x = a;
    z = f + 35;
    yaw = 0;
    return;
  }
  const p = b.closest({ x: a, z: f });
  active = p.id;
  if (Math.hypot(a - p.x, f - p.z) < 130) focus();
  else {
    x = a;
    z = f + 68;
    yaw = 0;
    pitch = 0.32;
    alt = 25;
  }
  $("camlabel").textContent =
    "CAM 0" + (active + 1) + "  /  " + p.name.toUpperCase();
}
function focus() {
  const p = b.points[active];
  $("camlabel").textContent =
    "CAM 0" + (active + 1) + "  /  " + p.name.toUpperCase();
  if (active === 2) {
    x = 2;
    z = 96;
    alt = 5.7;
    yaw = 0.015;
    pitch = 0.141;
  } else {
    x = p.x + 29;
    z = p.z + 190;
    alt = 58;
    yaw = 0.15;
    pitch = 0.35;
  }
  overhead = false;
  $("mode").querySelector("span").textContent = "FIELD VIEW";
}
function resize() {
  const q = $("quality").selectedIndex;
  renderer.setPixelRatio(
    command
      ? Math.min(1.35, devicePixelRatio)
      : [Math.min(devicePixelRatio, 1.5), 0.82, 0.62][q],
  );
  renderer.setSize(view.clientWidth, view.clientHeight, false);
  renderer.shadowMap.enabled = q !== 2;
  cam.aspect = view.clientWidth / Math.max(1, view.clientHeight);
  cam.updateProjectionMatrix();
}
function switchView(isCommand) {
  if (isCommand && driver.unit) {
    if (driver.unit.hp > 0) noticeTime = 0;
    document.body.classList.remove("deployed");
    if (document.pointerLockElement === view) document.exitPointerLock();
  }
  if (isCommand && driver.unit) {
    driver.leave();
    focus();
  }
  command = isCommand;
  drag = null;
  keys.clear();
  document.body.classList.toggle("command", command);
  $("ops").classList.toggle("active", command);
  $("field").classList.toggle("active", !command);
  resize();
}
function mode() {
  if (command) switchView(false);
  driver.leave();
  overhead = !overhead;
  alt = overhead ? 465 : 7;
  pitch = overhead ? 1.22 : 0.195;
  $("mode").querySelector("span").textContent = overhead
    ? "AERIAL VIEW"
    : "FIELD VIEW";
}
function hud(now) {
  $("timer").textContent = clock(Math.ceil(Math.max(0, b.limit - b.time)));
  $("phase").textContent = b.truce > b.time ? "Ceasefire" : b.phase;
  ["blue", "red"].forEach((id, i) => {
    $(id).textContent = format(b.alive[i]);
    $("points" + i).textContent = format(b.score[i]) + " PTS";
    $(id[0] + "score").style.width = (b.alive[i] * 200) / b.total + "%";
    $(id).parentElement.title = format(b.score[i]) + " points";
  });
  let p = b.points[active],
    col = team(p),
    n = [0, 0];
  for (const u of b.units) if (u.sector === active) n[u.side] += u.n;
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
    ' friendly</span><span class="red">' +
    format(n[1]) +
    " hostile</span>";
  $("power").firstChild.style.width = (n[0] * 100) / (n[0] + n[1] || 1) + "%";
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
  }
  const choice = +bn.value;
  const current = div.battalions[choice]?.order ?? p.order;
  const roster = b.units.filter(
    (u) => u.division === active && (choice === -1 || u.bn === choice) && u.n,
  );
  const count = roster.reduce((s, u) => s + u.n, 0);
  $("rank").textContent =
    roster.length +
    " companies  /  " +
    format(count) +
    " troops  /  " +
    roster.filter((u) => u.state === "Reserve").length +
    " reserve";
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
  if (!command)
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
  $("telemetry").textContent =
    driver.stats ||
    clock(Math.ceil(Math.max(0, b.limit - b.time))) +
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
    $("health").textContent = "HP  " + Math.ceil(v.hp);
    $("vital").style.width = v.hp + "%";
    $("bearing").textContent =
      "ABCDE"[active] +
      "   /   " +
      p.name.toUpperCase() +
      "    ·    " +
      Math.round(Math.hypot(v.x - p.x, v.z - p.z)) +
      " M     /     " +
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
    $("notice").textContent = paused
      ? "BATTLE PAUSED"
      : selected >= 0
        ? "Select a target · " +
          supports[selected].name +
          "   /   Esc to cancel"
        : "";
  if (!v) atlas.draw({ x, z, yaw }, active, selected);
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
function panel() {
  keys.clear();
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
    if (!$("rebuild")) {
      let btn = document.createElement("button");
      btn.id = "rebuild";
      btn.textContent = "Rebuild and save district";
      btn.onclick = () => {
        for (let h of b.houses) {
          h.hp = h.max;
          h.burn = 0;
        }
        b.damage++;
        btn.textContent = save(b) ? "District restored" : "Storage unavailable";
      };
      $("points").after(btn);
    }
  }
  options.showModal();
}
function action(title, description, items) {
  keys.clear();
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
  keys.clear();
  if (driver.unit)
    driver.unit.aim = driver.unit.trigger = driver.unit.tap = false;
}
function deploy() {
  select(-1);
  switchView(false);
  overhead = false;
  if (paused) togglePause();
  const start = driver.enter(b.points[active]);
  yaw = start.yaw;
  pitch = start.pitch;
  document.body.classList.add("deployed");
  document.activeElement?.blur();
  resize();
  notice("Infantry deployed  ·  Cyan marks allies");
  try {
    view
      .requestPointerLock?.()
      ?.catch(() => notice("Mouse lock unavailable · use arrow keys to turn"));
  } catch {}
}
function direct(action) {
  b.order(
    active,
    action,
    $("chain").dataset.id === String(active) ? +$("chain").value : -1,
  );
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
      ". Hold it at rotation to earn 18 supply. " +
      Math.floor(b.stock) +
      " supply available.",
    [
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
  return ray.intersectObject(terrain)[0]?.point;
}
function controls() {
  $("scale").value = b.total;
  $("duration").value = b.limit / 60;
  $("quality").value =
    params.get("quality") || (innerWidth < 800 ? "Balanced" : "High");
  if ($("quality").selectedIndex < 0) $("quality").selectedIndex = 0;
  $("quality").onchange = resize;
  $("rate").onchange = () => (rate = +$("rate").value);
  $("sound").onclick = async () => {
    await sound.toggle();
    sound.pause(paused);
    $("sound").classList.toggle("active", sound.on);
    $("waves").setAttribute(
      "d",
      sound.on
        ? "M16 8Q20 12 16 16M19 5Q26 12 19 19"
        : "M16 9L22 15M22 9L16 15",
    );
    notice(sound.on ? "Sound on" : "Sound off");
  };
  $("ops").onclick = () => switchView(true);
  $("field").onclick = $("expand").onclick = () => switchView(false);
  $("deploy").onclick = deploy;
  $("campaign").onclick = campaign;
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
  $("resume").onclick = () => options.close();
  options.onclose = dialog.onclose = () =>
    sound.pause(paused || options.open || dialog.open);
  options.oncancel = (e) => {
    if (b.win !== null) e.preventDefault();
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
    if (options.open || dialog.open || e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (driver.unit) {
      if (k === "tab" || k === "escape") {
        e.preventDefault();
        switchView(true);
        return;
      }
      if (k === " ") {
        e.preventDefault();
        togglePause();
      }
      if (k === "m") $("sound").click();
      if (!paused && k === "r") driver.reload();
      if (!paused && k === "b") driver.unit.auto = !driver.unit.auto;
      return;
    }
    if (e.target.tagName === "SELECT" && k !== "tab") return;
    if (k === " ") {
      e.preventDefault();
      togglePause();
    }
    if (k === "tab") {
      e.preventDefault();
      switchView(!command);
    }
    if (k === "v") mode();
    if (k === "m") $("sound").click();
    if (k === "h") {
      driver.leave();
      active = 2;
      focus();
      atlas.reset();
      $("camlabel").textContent = "CAM 03 / ASHEN PASS";
    }
    if (k === "escape") {
      if (selected >= 0) select(-1);
      else panel();
    }
    if (/^[1-6]$/.test(k)) select(Number(k) - 1);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", clearTrigger);
  document.addEventListener("pointerlockchange", () => {
    if (driver.unit && !document.pointerLockElement) switchView(true);
  });
  document.addEventListener("mousemove", (e) => {
    if (
      !driver.unit ||
      paused ||
      Math.abs(e.movementX) > 350 ||
      Math.abs(e.movementY) > 350
    )
      return;
    const speed = 0.0021 * (1 - 0.48 * driver.unit.ads);
    yaw -= (e.movementX || 0) * speed;
    pitch = clamp(pitch + (e.movementY || 0) * speed, -1.41, 1.41);
  });
  view.addEventListener("mousedown", (e) => {
    if (!driver.unit || paused) return;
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
    alt = clamp(alt * Math.exp(e.deltaY * 0.0015), 2.3, 1150);
    pitch = clamp(0.16 + alt * 0.0024, 0.16, 1.48);
  };
  view.oncontextmenu = (e) => e.preventDefault();
  view.onpointerdown = (e) => {
    if (driver.unit) return;
    if (e.button === 2) {
      select(-1);
      return;
    }
    view.setPointerCapture(e.pointerId);
    drag = { a: e.clientX, f: e.clientY, yaw, pitch };
  };
  view.onpointermove = (e) => {
    pointer.set(
      (e.offsetX / view.clientWidth) * 2 - 1,
      1 - (e.offsetY / view.clientHeight) * 2,
    );
    if (!drag) return;
    yaw = drag.yaw - (e.clientX - drag.a) * 0.004;
    pitch = clamp(drag.pitch + (e.clientY - drag.f) * 0.004, -0.9, 1.53);
  };
  view.onpointercancel = () => (drag = null);
  view.onpointerup = (e) => {
    const d = drag;
    drag = null;
    if (!d || Math.hypot(d.a - e.clientX, d.f - e.clientY) > 6) return;
    if (selected < 0) {
      return;
    }
    const pt = hit(
      new T.Vector2(
        (e.offsetX / view.clientWidth) * 2 - 1,
        1 - (e.offsetY / view.clientHeight) * 2,
      ),
    );
    if (pt) target(pt.x, pt.z);
    else notice("Select a point on the terrain");
  };
}
async function start() {
  const kit = await models();
  renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const land = landscape(scene),
    { sun, dome } = land;
  terrain = land.terrain;
  for (const scar of b.scars) if (scar.cut) land.crater(scar);
  nature(scene, b.houses);
  const fx = new Effects(scene),
    buildings = village(scene, b),
    troops = army(scene, b, kit);
  fx.craters = b.scars
    .slice(-180)
    .map(({ x, z, r }) => ({ x, z, y: height(x, z), s: r }));
  atlas = tacticalMap(b, $("atlas"), $("map"), point);
  driver = pilot(b, cam, scene, notice);
  controls();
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
    let dt = clamp((now - last) / 1000, 0, 0.2);
    last = now;
    const delta =
      paused || options.open || dialog.open || b.win !== null
        ? 0
        : dt * (driver.unit ? 1 : rate);
    acc += delta;
    while (acc >= 0.05) {
      b.step(0.05);
      acc -= 0.05;
    }
    if (driver.unit) {
      yaw += (+keys.has("arrowleft") - keys.has("arrowright")) * delta * 1.5;
      pitch = clamp(
        pitch + (+keys.has("arrowdown") - keys.has("arrowup")) * delta,
        -1.41,
        1.41,
      );
    }
    const pose = driver.move(delta, keys, yaw, pitch);
    if (driver.unit && (!pose || b.win !== null)) switchView(true);
    if (pose) {
      x = pose.x;
      z = pose.z;

      alt = pose.y - height(x, z);
    } else if (!command) {
      const move = dt * (keys.has("shift") ? 4 : 1) * (16 + 0.64 * alt),
        f = (+keys.has("w") - keys.has("s")) * move,
        s = (+keys.has("d") - keys.has("a")) * move;
      x = clamp(x - f * Math.sin(yaw) + s * Math.cos(yaw), -2500, 2500);
      z = clamp(z - f * Math.cos(yaw) - s * Math.sin(yaw), -2500, 2500);
    }
    cam.position.set(x, height(x, z) + alt, z);
    cam.rotation.set(
      -(pose?.pitch ?? pitch) + fx.shake * 0.023 * Math.sin(77 * b.time),
      pose?.yaw ?? yaw,
      0,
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
        if (d > 0 && d < 3500) {
          ring.visible = true;
          ring.position.copy(cam.position).addScaledVector(v, d);
          ring.scale.setScalar(supports[selected].r);
        }
      }
    }
    for (let e of b.events) {
      if (e.type === "blast" && e.cut) land.crater(e);
      fx.trigger(e, cam);
      sound.event(e, cam);
    }
    b.events.length = 0;
    fx.update(delta, b);
    if (now - lastHud > 92 || !lastHud) {
      hud(now);
      lastHud = now;
    }
    if (b.win !== null && !options.open && !dialog.open) panel();
    if (!command || now - lastRender > 60) {
      dome.position.copy(cam.position);
      sun.target.position.set(
        x - 30 * Math.sin(yaw),
        height(x, z),
        z - 30 * Math.cos(yaw),
      );
      sun.position.copy(sun.target.position).add(new T.Vector3(-128, 92, -172));
      buildings();
      const planes = troops(cam);
      sound.update(planes, b.vehicles, cam);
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
