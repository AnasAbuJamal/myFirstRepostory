import * as T from "three";
import { Battle, clamp, supports } from "./battle.js";
import { landscape, nature, height, road, noise } from "./land.js";
import { models, army, village } from "./army.js";
import { Effects } from "./effects.js";
import { Sound } from "./audio.js";
const $ = (id) => document.getElementById(id),
  view = $("view"),
  map = $("map"),
  options = $("options");
const cards = [...document.querySelectorAll(".cards button")];
const sound = new Sound(),
  params = new URLSearchParams(location.search);
const count = [5000, 20000, 50000].includes(+params.get("troops"))
  ? +params.get("troops")
  : 50000;
const b = new Battle(count),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.25, 10600);
const pointer = new T.Vector2(0, 0);
let paused = false,
  selected = -1,
  overhead = false,
  drag = null,
  noticeTime = 0,
  rate = 1,
  renderer;
let x = 9,
  z = 96,
  alt = 5.7,
  yaw = 0.092,
  pitch = 0.141;
const keys = new Set(),
  ray = new T.Raycaster();
const distance = (x1, z1) => Math.hypot(x - x1, z - z1);
const team = (p) =>
  p.control > 0.65 ? "blue" : p.control < -0.65 ? "red" : "";
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const mapX = (a) => (a + 1500) * 0.16,
  mapY = (a) => (a + 1225) * 0.16;
let base = document.createElement("canvas");
base.width = 480;
base.height = 360;
function cartography() {
  const c = base.getContext("2d"),
    data = c.createImageData(480, 360);
  for (let j = 0; j < 360; j++)
    for (let i = 0; i < 480; i++) {
      let a = i / 0.16 - 1500,
        f = j / 0.16 - 1225,
        k = (j * 480 + i) * 4,
        h = height(a, f);
      let color =
        12 * noise(i / 14, j / 14) +
        h * 0.37 +
        (Math.abs(h % 8) < 0.7 ? 21 : 0) +
        (i % 60 === 0 || j % 60 === 0 ? 24 : 0);
      data.data.set([41 + color, 47 + color, 40 + color, 255], k);
    }
  c.putImageData(data, 0, 0);
  c.strokeStyle = "#ddcca780";
  c.lineWidth = 2;
  c.beginPath();
  for (let t = -1225; t < 1080; t += 10) c.lineTo(mapX(road(t)), mapY(t));
  c.stroke();
  c.beginPath();
  for (let t = -1500; t < 1500; t += 10)
    c.lineTo(mapX(t), mapY(-109 - 11 * Math.sin(t * 0.025)));
  c.stroke();
}
function drawMap() {
  const c = map.getContext("2d");
  c.drawImage(base, 0, 0);
  for (let u of b.units)
    if (u.n) {
      c.fillStyle = u.side ? "#ff856f" : "#70dfdf";
      c.fillRect(mapX(u.x), mapY(u.z), 4, 4);
    }
  for (let v of b.vehicles)
    if (v.hp > 0) {
      c.strokeStyle = v.side ? "#f89e80" : "#8afffa";
      c.strokeRect(mapX(v.x), mapY(v.z), 6, 6);
    }
  c.save();
  c.translate(mapX(x), mapY(z));
  c.rotate(-yaw);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-62, -79);
  c.lineTo(62, -79);
  c.closePath();
  c.fillStyle = "#ffffff42";
  c.fill();
  c.strokeStyle = "#eeeeee92";
  c.stroke();
  c.fillStyle = "white";
  c.beginPath();
  c.arc(0, 0, 6, 0, Math.PI * 2);
  c.fill();
  c.restore();
  b.points.forEach((p, i) => {
    c.save();
    c.translate(mapX(p.x), mapY(p.z));
    c.rotate(Math.PI / 4);
    c.fillStyle = "#131b20";
    c.fillRect(-12, -12, 24, 24);
    c.strokeStyle =
      p.control > 0.65 ? "#76e5dd" : p.control < -0.65 ? "#ff8070" : "white";
    c.lineWidth = 3;
    c.strokeRect(-12, -12, 24, 24);
    c.rotate(-Math.PI / 4);
    c.fillStyle = "#fff";
    c.font = "bold 20px sans-serif";
    c.textAlign = "center";
    c.fillText("ABC"[i], 0, 7);
    c.restore();
  });
  c.fillStyle = "white";
  c.font = "18px Barlow";
  c.fillText("N", 451, 35);
  c.fillText("▲", 450, 18);
}
const markers = b.points.map((p, i) => {
  const el = document.createElement("div"),
    cap = document.createElement("div");
  cap.innerHTML = "<b>" + "ABC"[i] + "</b>";
  el.innerHTML =
    '<div class="diamond">' + cap.innerHTML + "</div><span></span>";
  $("markers").append(el);
  $("caps").append(cap);
  return { el, cap };
});
function hud(now) {
  $("timer").textContent = clock(Math.ceil(420 - b.time));
  ["blue", "red"].forEach((id, i) => {
    $(id).textContent = b.alive[i].toLocaleString("en-US");
    $(id[0] + "score").style.width = (b.alive[i] * 200) / b.total + "%";
  });
  b.points.forEach((p, i) => {
    let { el, cap } = markers[i],
      a = new T.Vector3(p.x, height(p.x, p.z) + 12, p.z).project(cam);
    cap.className = "diamond " + team(p);
    el.className = "flag " + team(p);
    el.hidden = a.z > 1 || a.z < 0 || a.y > 1 || a.y < -1;
    el.style.display = el.hidden ? "none" : "flex";
    el.style.left =
      clamp(((a.x + 1) * innerWidth) / 2, 36, innerWidth - 36) + "px";
    el.style.top =
      clamp(
        ((1 - a.y) * innerHeight) / 2,
        innerHeight * 0.28 + 36,
        innerHeight - 98,
      ) + "px";
    el.querySelector("span").textContent =
      Math.round(distance(p.x, p.z)) + " m";
  });
  cards.forEach((el, i) => {
    let t = b.cool[i] - b.time;
    el.classList.toggle("active", selected === i);
    el.disabled = t > 0;
    el.querySelector("em").textContent = t > 0 ? Math.ceil(t) + "s" : "";
    el.style.setProperty(
      "--ready",
      clamp(1 - t / supports[i].delay, 0, 1) * 100 + "%",
    );
  });
  if (now > noticeTime)
    $("notice").textContent = paused
      ? "BATTLE PAUSED"
      : selected >= 0
        ? "Select a target for " + supports[selected].name.toLowerCase()
        : "";
  drawMap();
}
function notice(msg) {
  $("notice").textContent = msg;
  noticeTime = performance.now() + 2100;
}
function select(i) {
  selected = i === selected || b.cool[i] > b.time ? -1 : i;
  document.body.classList.toggle("aim", selected >= 0);
  noticeTime = 0;
}
function target(x, z) {
  if (paused) {
    notice("Resume to give orders");
    return;
  }
  if (b.command(selected, x, z)) {
    const name = supports[selected].name;
    select(-1);
    notice(name + (name === "Armor" ? " advancing" : " inbound"));
  } else notice("Target outside the battle area");
}
function togglePause() {
  paused = !paused;
  sound.pause(paused || options.open);
  noticeTime = 0;
  $("pauseIcon").setAttribute(
    "d",
    paused ? "M7 5L18 12L7 19Z" : "M8 5V19M16 5V19",
  );
}
function mode() {
  overhead = !overhead;
  alt = overhead ? 465 : 7;
  pitch = overhead ? 1.22 : 0.195;
  $("mode").querySelector("span").textContent = overhead
    ? "AERIAL VIEW"
    : "FIELD VIEW";
}
function panel() {
  keys.clear();
  sound.pause(true);
  $("points").textContent =
    "Vanguard " +
    Math.floor(b.score[0]) +
    "   /   Dominion " +
    Math.floor(b.score[1]) +
    " pts";
  if (b.win !== null) {
    $("title").textContent = b.win ? "Dominion wins" : "Vanguard wins";
    $("resume").hidden = true;
  }
  options.showModal();
}
function resize() {
  const quality = $("quality").selectedIndex;
  renderer.setPixelRatio(
    [Math.min(devicePixelRatio, 1.5), 0.82, 0.62][quality],
  );
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = quality !== 2;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
function controls(terrain) {
  $("scale").value = count;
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
  $("mode").onclick = mode;
  $("pause").onclick = togglePause;
  $("settings").onclick = panel;
  $("resume").onclick = () => options.close();
  options.onclose = () => sound.pause(paused);
  options.oncancel = (e) => {
    if (b.win !== null) e.preventDefault();
  };
  $("restart").onclick = () => {
    params.set("troops", $("scale").value);
    params.set("quality", $("quality").value);
    location.search = params;
  };
  cards.forEach((el, i) => (el.onclick = () => select(i)));
  window.addEventListener("keydown", (e) => {
    if (options.open || e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === " ") {
      e.preventDefault();
      togglePause();
    }
    if (k === "v") mode();
    if (k === "m") $("sound").click();
    if (k === "h") {
      if (overhead) mode();
      x = 9;
      z = 96;
      yaw = 0.092;
      alt = 5.7;
      pitch = 0.141;
    }
    if (k === "escape") {
      if (selected >= 0) select(-1);
      else panel();
    }
    if (["1", "2", "3"].includes(k)) select(Number(k) - 1);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("resize", resize);
  view.onwheel = (e) => {
    alt = clamp(alt * Math.exp(e.deltaY * 0.0015), 2.3, 1150);
    pitch = clamp(0.16 + alt * 0.0024, 0.16, 1.48);
  };
  view.oncontextmenu = (e) => e.preventDefault();
  view.onpointerdown = (e) => {
    if (e.button === 2) {
      select(-1);
      return;
    }
    view.setPointerCapture(e.pointerId);
    drag = { a: e.clientX, f: e.clientY, yaw, pitch };
  };
  view.onpointermove = (e) => {
    pointer.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    if (!drag) return;
    yaw = drag.yaw - (e.clientX - drag.a) * 0.004;
    pitch = clamp(drag.pitch + (e.clientY - drag.f) * 0.004, -0.25, 1.53);
  };
  view.onpointercancel = () => (drag = null);
  view.onpointerup = (e) => {
    const d = drag;
    drag = null;
    if (!d || selected < 0 || Math.hypot(d.a - e.clientX, d.f - e.clientY) > 6)
      return;
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      cam,
    );
    let hit = ray.intersectObject(terrain)[0];
    if (hit) target(hit.point.x, hit.point.z);
    else notice("Select a point on the terrain");
  };
  map.onclick = (e) => {
    let tx = (e.offsetX / map.clientWidth) * 3000 - 1500,
      tz = (e.offsetY / map.clientHeight) * 2250 - 1225;
    if (selected >= 0) target(tx, tz);
    else {
      x = tx;
      z = tz + Math.min(160, alt / Math.tan(Math.max(0.16, pitch)));
      yaw = 0;
    }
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
  const { terrain, sun, dome } = landscape(scene);
  nature(scene, b.houses);
  const fx = new Effects(scene),
    buildings = village(scene, b),
    troops = army(scene, b, kit);
  controls(terrain);
  resize();
  cartography();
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
    acc = 0;
  function frame(now) {
    let dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    const move = dt * (keys.has("shift") ? 4 : 1) * (16 + 0.64 * alt),
      f = (+keys.has("w") - keys.has("s")) * move,
      s = (+keys.has("d") - keys.has("a")) * move;
    x = clamp(x - f * Math.sin(yaw) + s * Math.cos(yaw), -2500, 2500);
    z = clamp(z - f * Math.cos(yaw) - s * Math.sin(yaw), -2500, 2500);
    const delta = paused || options.open || b.win !== null ? 0 : dt * rate;
    acc += delta;
    while (acc >= 0.05) {
      b.step(0.05);
      acc -= 0.05;
    }
    cam.position.set(x, height(x, z) + alt, z);
    cam.rotation.set(
      -pitch + fx.shake * 0.023 * Math.sin(77 * b.time),
      yaw,
      0,
      "YXZ",
    );
    cam.updateMatrixWorld();
    scene.fog.density = 0.00255 / (1 + alt * 0.0042);
    ring.visible = false;
    if (selected >= 0) {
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
    for (let e of b.events) {
      fx.trigger(e, cam);
      sound.event(e, cam);
    }
    b.events.length = 0;
    fx.update(delta, b);
    if (now - lastHud > 90 || !lastHud) {
      hud(now);
      lastHud = now;
    }
    if (b.win !== null && !options.open) panel();
    renderer.render(scene, cam);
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
