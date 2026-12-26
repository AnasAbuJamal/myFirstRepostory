import {
  height,
  road,
  river,
  shore,
  noise,
  clamp,
  random,
  bridges,
} from "./terrain.js";
import { owner } from "./battle.js";
const cyan = "#4ae3f3",
  red = "#ff7368",
  gold = "#ffc361",
  ink = "#08131d";
const colors = [cyan, red];
const size = 1800,
  world = 22000,
  origin = 11000;
const canvas = document.createElement("canvas");
canvas.width = canvas.height = size;
const path = (c, points, stroke, width, dash = []) => {
  c.beginPath();
  for (let [x, y] of points) c.lineTo(x, y);
  c.lineWidth = width;
  c.strokeStyle = stroke;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
};
const circle = (c, x, z, r, fill) => {
  c.beginPath();
  c.arc(x, z, r, 0, 6.284);
  c.fillStyle = fill;
  c.fill();
};
function atlas(b) {
  const c = canvas.getContext("2d"),
    im = c.createImageData(size, size),
    data = im.data;
  const relief = new Float32Array(size * size);
  // Terrain survey with fine relief added at print scale.
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let x = (i * world) / size - origin,
        z = (j * world) / size - origin,
        idx = j * size + i;
      const mountain = clamp(
        (Math.abs(x * 0.55) + Math.abs(z + 75) - 185) / 690,
        0.16,
        1,
      );
      let detail = 0;
      for (let f = 1; f <= 32; f *= 2)
        detail += Math.abs(noise(x * f * 0.006, z * f * 0.006) - 0.5) / f;
      relief[idx] = height(x, z) + detail * (7 + mountain * 60);
    }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let x = (i * world) / size - origin,
        z = (j * world) / size - origin,
        idx = j * size + i,
        y = relief[idx];
      const coast = x - shore(z),
        stream = Math.abs(x - river(z));
      let shade = clamp(
        (relief[idx - 1] || y) + (relief[idx - size] || y) - 2 * y,
        -4,
        4,
      );
      let tree = noise(i * 0.08, j * 0.08),
        contour = Math.abs(y / 9 - Math.round(y / 9)) < 0.047;
      let v = clamp(
        38 +
          y * 0.22 +
          shade * 12 +
          (tree - 0.5) * 17 +
          (contour ? 13 : 0) +
          noise(i * 0.78, j * 0.78) * 10,
        9,
        129,
      );
      if (coast > -24 || stream < 19) {
        v =
          21 +
          noise(i * 0.08, j * 0.075) * 6 +
          Math.max(0, 1 - Math.abs(coast) / 125) * 11;
        data.set([v * 0.37, v * 1.13, v * 1.65, 255], idx * 4);
      } else {
        const desert = x > 3630 ? clamp((x - 3630) / 230, 0, 1) : 0;
        data.set(
          [
            v * (0.73 + desert * 0.28),
            v * 0.95 + 3,
            v * (1.03 - desert * 0.21) + 7,
            255,
          ],
          idx * 4,
        );
      }
    }
  c.putImageData(im, 0, 0);
  c.translate(size / 2, size / 2);
  c.scale(size / world, size / world);
  const r = random(90);
  function line(axis, f, color, w) {
    let pts = [];
    for (let z = -6000; z <= 6000; z += 6)
      pts.push(axis ? [f(z), z] : [z, f(z)]);
    path(c, pts, color, w);
  }
  line(1, (z) => shore(z) - 24, "#77949a", 3);
  for (let side of [-1, 1]) line(1, (z) => river(z) + side * 19, "#5d7d87", 2);
  for (let x of b.points.map((p) => p.x)) {
    for (let i = 0; i < 3; i++) {
      const fn = (z) =>
        x +
        (x === 0 && i === 0
          ? road(z)
          : Math.sin(z * 0.008 + x) * 28 +
            Math.sin(z * 0.019) * 11 +
            (i === 0 ? 0 : i === 2 ? 126 : -101));
      line(1, fn, "#172029", i === 0 ? 11 : 5);
      line(1, fn, i === 0 ? "#989891" : "#8c98908a", i === 0 ? 5 : 2);
    }
  }
  for (const z of bridges) {
    let pts = [];
    for (let x = -6000; x < 5100; x += 5)
      pts.push([
        x,
        z +
          Math.sin(x * 0.007) *
            48 *
            clamp((Math.abs(x - river(z)) - 60) / 120, 0, 1),
      ]);
    path(c, pts, "#19222b", 12);
    path(c, pts, "#a0a195", 5);
  }
  for (let p of [...b.points, ...b.bases]) {
    if (p.id === 2) {
      for (let i = -5; i <= 5; i++) {
        path(
          c,
          [
            [i * 46, -345],
            [i * 46, 115],
          ],
          "#8e968f80",
          4,
        );
        path(
          c,
          [
            [-230, i * 46 - 115],
            [230, i * 46 - 115],
          ],
          "#8e968f80",
          4,
        );
      }
      continue;
    }
    c.save();
    c.translate(p.x, p.z);
    c.rotate((r() - 0.5) * 0.83);
    for (let j = 0; j < 13; j++) {
      const x = (j - 6) * 40;
      path(
        c,
        [
          [x, -175],
          [x, 175],
        ],
        "#8e968f80",
        2,
      );
      path(
        c,
        [
          [-210, x],
          [210, x],
        ],
        "#8e968f80",
        2,
      );
    }
    for (let j = 0; j < 490; j++) {
      let x = Math.floor(r() * 22 - 11) * 19.9,
        z = Math.floor(r() * 20 - 10) * 19.9;
      if (Math.hypot(x, z) > 115 + r() * 133) continue;
      c.fillStyle = "#152129";
      c.fillRect(x + 5, z + 5, 14, 12);
      c.fillStyle = r() < 0.45 ? "#657172" : "#515e64";
      c.fillRect(x + 2, z + 2, 12, 11);
    }
    c.restore();
  }
}
function marker(c, x, z, kind, color, s = 1) {
  c.save();
  c.translate(x, z);
  c.scale(s, s);
  c.strokeStyle = color;
  c.fillStyle = ink;
  c.lineWidth = 1.55;
  if (kind === "plane" || kind === "heli" || kind === "ship") {
    c.rotate(color === red ? Math.PI : 0);
    c.fillStyle = color;
    const glyph = new Path2D(
      kind === "plane"
        ? "M0 -12L3 -3L12 3L12 5L2 3L2 7L5 9L5 11L0 9L-5 11L-5 9L-2 7L-2 3L-12 5L-12 3L-3 -3Z"
        : kind === "ship"
          ? "M0 -13L5 -5L5 10L-5 10L-5 -5Z"
          : "M-3 -7L3 -7L5 1L1 5L1 11L-1 11L-1 5L-5 1Z",
    );
    c.fill(glyph);
    if (kind === "heli")
      path(
        c,
        [
          [-11, -2],
          [11, -2],
        ],
        color,
        2,
      );
  } else {
    c.fillRect(-10, -6.6, 20, 13.2);
    c.strokeRect(-10, -6.6, 20, 13.2);
    if (kind === "tank") {
      c.beginPath();
      c.ellipse(0, 0, 6, 3.4, 0, 0, 6.29);
      c.stroke();
    } else if (kind === "gun") circle(c, 0, 0, 2.7, color);
    else {
      path(
        c,
        [
          [-9, -6],
          [9, 6],
        ],
        color,
        1.3,
      );
      path(
        c,
        [
          [9, -6],
          [-9, 6],
        ],
        color,
        1.3,
      );
    }
  }
  c.restore();
}
export function tacticalMap(b, el, mini, onPoint) {
  atlas(b);
  let x = 15,
    z = -75,
    zoom = 1,
    s = 1,
    w = 0,
    h = 0,
    drag = null,
    show = true;
  const coord = (a, f) => [(a - x) * s + w / 2, (f - z) * s + h / 2];
  function sizeFor(el) {
    const d = Math.min(2, devicePixelRatio),
      width = el.clientWidth,
      height = el.clientHeight;
    if (!width || !height) return null;
    if (
      el.width !== Math.round(width * d) ||
      el.height !== Math.round(height * d)
    ) {
      el.width = width * d;
      el.height = height * d;
    }
    const c = el.getContext("2d");
    c.setTransform(d, 0, 0, d, 0, 0);
    return c;
  }
  function reset() {
    x = 15;
    z = -75;
    zoom = 1;
  }
  function change(factor) {
    zoom = clamp(zoom * factor, 0.82, 17);
  }
  el.onwheel = (e) => {
    e.preventDefault();
    change(Math.exp(-e.deltaY * 0.0013));
  };
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    drag = { mx: e.clientX, my: e.clientY, x, z };
  };
  el.onpointermove = (e) => {
    if (!drag) return;
    x = clamp(drag.x + (drag.mx - e.clientX) / s, -5900, 5900);
    z = clamp(drag.z + (drag.my - e.clientY) / s, -5900, 5900);
  };
  el.onpointercancel = () => (drag = null);
  el.onpointerup = (e) => {
    if (drag && Math.hypot(drag.mx - e.clientX, drag.my - e.clientY) < 6)
      onPoint(x + (e.offsetX - w / 2) / s, z + (e.offsetY - h / 2) / s);
    drag = null;
  };
  mini.onclick = (e) =>
    onPoint(
      (e.offsetX / mini.clientWidth) * 12000 - 6000,
      (e.offsetY / mini.clientHeight) * 12000 - 6000,
      true,
    );
  function draw(cam, active, selected) {
    if (!el.clientWidth) {
      const c = sizeFor(mini);
      if (!c) return;
      const w = mini.clientWidth,
        h = mini.clientHeight;
      c.drawImage(
        canvas,
        (5000 * size) / world,
        (5000 * size) / world,
        (12000 * size) / world,
        (12000 * size) / world,
        0,
        0,
        w,
        h,
      );
      const pt = (x, z) => [((x + 6000) * w) / 12000, ((z + 6000) * h) / 12000];
      for (const u of b.units)
        if (u.n) circle(c, ...pt(u.x, u.z), 1.26, colors[u.side]);
      for (const p of b.points)
        circle(c, ...pt(p.x, p.z), 4, colors[owner(p)] || gold);
      circle(c, ...pt(cam.x, cam.z), 4, "white");
      return;
    }
    const c = sizeFor(el);
    w = el.clientWidth;
    h = el.clientHeight;
    s = Math.min(w / 11300, h / 8700) * zoom;
    c.fillStyle = "#0e202a";
    c.fillRect(0, 0, w, h);
    c.drawImage(canvas, ...coord(-origin, -origin), world * s, world * s);
    const [west, north] = coord(-6000, -6000),
      [east, south] = coord(6000, 6000);
    c.fillStyle = "#081119aa";
    c.fillRect(0, 0, west, h);
    c.fillRect(east, 0, w, h);
    c.fillRect(west, 0, east - west, north);
    c.fillRect(west, south, east - west, h - south);
    c.fillStyle = "#09142022";
    c.fillRect(0, 0, w, h);
    // Front follows cumulative local control, including contested sectors.
    let front = [];
    for (let a = -6000; a < 5140; a += 15) {
      let z0 = -96 + Math.sin(a * 0.016) * 20,
        weight = 0,
        n = 0;
      for (let p of b.points) {
        let q = 1 / (1 + ((a - p.x) / 520) ** 2) ** 2;
        weight += q;
        n += (p.z - p.control * 128) * q;
      }
      front.push(
        coord(
          a,
          z0 * 0.15 + (n / weight) * 0.85 + noise(a * 0.009, 5) * 66 - 33,
        ),
      );
    }
    for (let side = 0; side < 2; side++) {
      let f = front.map(([a, z]) => [a, z + (side ? -1 : 1) * 29 * s]);
      c.beginPath();
      for (let [a, z] of f) c.lineTo(a, z);
      c.lineTo(f.at(-1)[0], side ? 0 : h);
      c.lineTo(f[0][0], side ? 0 : h);
      c.closePath();
      c.fillStyle = side ? "#ba38321c" : "#1389a821";
      c.fill();
      path(c, f, colors[side] + "bd", 1.5, [6, 4]);
    }
    c.font = "10px monospace";
    c.fillStyle = "#c2d1d785";
    c.textAlign = "center";
    const step = zoom >= 6 ? 125 : zoom >= 2 ? 500 : 1000;
    for (let a = -6000; a <= 6000; a += step) {
      const [px, py] = coord(a, a);
      path(
        c,
        [
          [px, 0],
          [px, h],
        ],
        "#9bc4d325",
        1,
      );
      path(
        c,
        [
          [0, py],
          [w, py],
        ],
        "#9bc4d325",
        1,
      );
      if (py > 66 && py < h - 45)
        c.fillText(
          String(Math.round((a + 6000) / step)).padStart(2, "0"),
          17,
          py - 3,
        );
    }
    for (const v of b.houses)
      if (v.kind === "urban" || v.kind === "barrier" || v.kind === "arcade") {
        c.fillStyle = v.hp > 0 ? "#a2b5b877" : "#190f0dbb";
        c.fillRect(...coord(v.x - v.w, v.z - v.l), v.w * 2 * s, v.l * 2 * s);
      }
    if (show)
      for (const p of b.points) {
        for (const post of p.posts.slice(1)) {
          const [a, f] = coord(post.x, post.z),
            c0 = colors[owner(post)] || gold;
          if (zoom < 1.38 && Math.abs(post.x - p.x) < 400) continue;
          c.fillStyle = ink;
          c.fillRect(a - 4, f - 4, 8, 8);
          c.strokeStyle = c0;
          c.lineWidth = 1.4;
          c.strokeRect(a - 4, f - 4, 8, 8);
          if (zoom > 2) {
            c.fillStyle = c0;
            c.font = "11px Barlow";
            c.fillText(
              b.divisions[p.id].battalions[post.id].name.toUpperCase(),
              a,
              f - 10,
            );
          }
        }
      }
    const pt = {};
    for (let u of b.units) {
      if (!u.n) continue;
      let [a, f] = coord(u.x, u.z);
      if (a < -60 || a > w + 60 || f < -60 || f > h + 60) continue;
      const detail = zoom >= 4;
      c.fillStyle = colors[u.side] + (detail ? "a1" : "a4");
      for (let i = u.i; i < u.i + 100; i += detail ? 1 : 10)
        if (b.hp[i]) {
          b.position(u, i, pt);
          const [px, py] = coord(pt.x, pt.z);
          c.fillRect(px, py, detail ? 1.45 : 1.18, detail ? 1.45 : 1.18);
        }
    }
    if (show) {
      const occupied = [];
      const draw = (o, k, factor = 1) => {
        let [a, f] = coord(o.x, o.z);
        if (a < 0 || a > w || f < 20 || f > h - 15) return;
        if (
          b.bases.some(
            (p) => Math.abs(o.x - p.x) * s < 55 && Math.abs(o.z - p.z) * s < 44,
          )
        )
          return;
        if (
          occupied.some(
            (q) => Math.abs(q[0] - a) < 40 && Math.abs(q[1] - f) < 33,
          )
        )
          return;
        if (
          b.points.some(
            (p) => Math.abs(p.x - o.x) * s < 60 && Math.abs(p.z - o.z) * s < 45,
          )
        )
          return;
        occupied.push([a, f]);
        marker(c, a, f, k, colors[o.side], factor);
      };
      for (const v of b.vehicles)
        if (v.hp > 0 && v.kind !== "ambulance")
          draw(v, v.kind === "apc" ? "tank" : v.kind);
      for (const u of b.units)
        if (u.n && u.i % 1300 === 0) draw(u, "infantry", 0.9);
      for (const v of b.planes)
        draw(
          {
            x: v.x + (b.time - v.pass) * (v.side ? -87 : 87),
            z: v.z + (b.time - v.pass) * (v.side ? -19 : 19),
            side: v.side,
          },
          "plane",
          1.22,
        );
      for (const [i, base] of b.bases.entries()) {
        const [a, f] = coord(base.x, base.z);
        if (f < 13 || f > h - 53) continue;
        c.font = "bold 10px monospace";
        c.fillStyle = colors[i];
        c.fillText(base.name.toUpperCase(), a, f + 21);
        marker(c, a, f, "infantry", colors[i], 1.12);
      }
    }
    if (show && zoom >= 1.55)
      for (const hs of b.hospitals) {
        const [a, f] = coord(hs.x, hs.z);
        c.fillStyle = ink;
        c.fillRect(a - 8, f - 8, 16, 16);
        c.fillStyle = b.houses[hs.building].hp ? colors[hs.side] : "#76838a";
        c.fillRect(a - 6, f - 2, 12, 4);
        c.fillRect(a - 2, f - 6, 4, 12);
        const truck = b.vehicles[hs.truck];
        if (truck.hp && zoom > 2)
          circle(c, ...coord(truck.x, truck.z), 3, "white");
      }
    for (let h of b.houses)
      if (h.kind === "bridge") {
        let [px, py] = coord(h.x, h.z);
        path(
          c,
          [
            [px - clamp(58 * s, 4, 40), py],
            [px + clamp(58 * s, 4, 40), py],
          ],
          h.hp > 0 ? "#ced8d8" : red,
          4,
        );
      }
    for (let scar of b.scars.slice(-45))
      circle(
        c,
        ...coord(scar.x, scar.z),
        Math.max(1, scar.r * s * 0.47),
        "#090b0ea1",
      );
    for (let s1 of b.shells) {
      let [xx, zz] = coord(s1.x, s1.z);
      circle(c, xx, zz, 2.6, gold);
    }
    for (let p of b.points) {
      const [a, f] = coord(p.x, p.z),
        color = colors[owner(p)] || gold,
        focus = p.id === active;
      const rad = clamp(180 * s, 23, 155);
      if (focus) {
        c.strokeStyle = color + "a1";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(a, f, rad, 0, 6.29);
        c.stroke();
        circle(c, a, f, rad, color + "12");
        for (let k = 0; k < 4; k++) {
          let ang = k * Math.PI * 0.5;
          path(
            c,
            [
              [a + Math.cos(ang) * (rad - 5), f + Math.sin(ang) * (rad - 5)],
              [a + Math.cos(ang) * (rad + 6), f + Math.sin(ang) * (rad + 6)],
            ],
            color,
            2,
          );
        }
      }
      c.save();
      c.translate(a, f);
      c.rotate(Math.PI * 0.25);
      c.fillStyle = ink;
      c.shadowColor = color;
      c.shadowBlur = focus ? 14 : 5;
      c.fillRect(-14, -14, 28, 28);
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.strokeRect(-14, -14, 28, 28);
      c.restore();
      c.fillStyle = color;
      c.font = "18px Cond";
      c.fillText("ABCDE"[p.id], a, f + 6);
      if (w > 670 || focus) {
        c.font = "12px Barlow";
        let name = p.name.toUpperCase(),
          ww = c.measureText(name).width + 16;
        c.fillStyle = "#07111eea";
        c.fillRect(a - ww / 2, f + 26, ww, 21);
        c.fillStyle = "#f5fafc";
        c.fillText(name, a, f + 40);
      }
      if (b.mission === p.id) {
        c.fillStyle = gold;
        c.font = "bold 11px monospace";
        c.fillText("2×", a, f - 27);
      }
    }
    const [cx, cz] = coord(cam.x, cam.z);
    c.save();
    c.translate(cx, cz);
    c.rotate(-cam.yaw);
    const grad = c.createLinearGradient(0, 0, 0, -74);
    grad.addColorStop(0, "#fff8");
    grad.addColorStop(1, "#fff0");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-42, -67);
    c.lineTo(42, -67);
    c.fill();
    circle(c, 0, 0, 5, "white");
    circle(c, 0, 0, 2, ink);
    c.restore();
    c.fillStyle = "#c7d4dd";
    c.font = "10px monospace";
    c.fillText(step + " m", 55, h - 21);
    path(
      c,
      [
        [26, h - 17],
        [26, h - 13],
        [26 + step * s, h - 13],
        [26 + step * s, h - 17],
      ],
      "#c7d4dd",
      1.5,
    );
    el.style.cursor = selected >= 0 ? "crosshair" : drag ? "grabbing" : "grab";
  }
  return {
    draw,
    reset,
    change,
    toggle() {
      show = !show;
      return show;
    },
    focus(p) {
      x = p.x;
      z = p.z;
      zoom = 5.2;
    },
  };
}
