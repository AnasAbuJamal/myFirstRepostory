import { grade, Room, picture, issue } from "./rooms.js";
const $ = (id) => document.getElementById(id),
  uid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(12)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
const fmt = (n) => n.toLocaleString("en-US");
export function mountHQ(b, setup, active) {
  let solo = false,
    code = "",
    token = "",
    room = null,
    bus = null,
    state,
    wide = false,
    marching = false,
    signature = "",
    cx,
    cz,
    scale,
    busy = false;
  const board = $("boardHQ"),
    panel = $("classHQ"),
    map = $("mapHQ"),
    ctx = map.getContext("2d"),
    front = $("frontHQ"),
    unit = $("unitHQ"),
    offline = location.protocol === "file:";
  const msg = (s) => ($("msgHQ").textContent = s),
    fail = (e) =>
      board.open ? msg(e.message) : ($("warnHQ").textContent = e.message);
  $("transportHQ").textContent = offline
    ? "Practice with tabs in this browser. For separate devices, open the included room server."
    : "Share the room code with players using this server. The host starts the clock.";
  $("roomOpener").onclick = () => panel.showModal();
  $("closeClass").onclick = () => panel.close();
  function marks() {
    let sizes = ["blueSize", "redSize"].map((id, i) => {
      let input = $("mark" + i);
      if (!input.checkValidity())
        throw Error("Use whole numbers from 0 to 100");
      return grade(input.value, +$(id).value);
    });
    sizes.forEach((n, i) => {
      let el = $(i ? "redSize" : "blueSize");
      if (+el.value !== n) {
        el.value = n;
        el.dispatchEvent(new Event("change"));
      }
    });
  }
  $("applyHQ").onclick = () => {
    try {
      marks();
      panel.close();
    } catch (e) {
      fail(e);
    }
  };
  const invite = new URL(location.href).searchParams.get("room");
  if (invite && b.planning) {
    $("codeHQ").value = invite;
    panel.showModal();
  }
  const pending = new Map();
  function connect() {
    if (!offline) return;
    bus?.close();
    bus = new BroadcastChannel("lv-room-" + code);
    bus.onmessage = ({ data: m }) => {
      if (m.reply) {
        pending.get(m.reply)?.(m);
        return;
      }
      if (!room) return;
      try {
        bus.postMessage({
          reply: m.id,
          state:
            m.type === "join"
              ? room.join(m.name, m.token)
              : room.act(m.token, m),
        });
      } catch (e) {
        bus.postMessage({ reply: m.id, error: e.message });
      }
    };
  }
  async function ask(data) {
    let a = { ...data, code, token };
    if (!offline) {
      let res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(a),
        signal: AbortSignal.timeout(7000),
      });
      let v = await res.json().catch(() => {
        throw Error("Open the game from the included Node server");
      });
      if (v.error) throw Error(v.error);
      return v;
    }
    if (room)
      return {
        code,
        token,
        state:
          data.type === "create"
            ? room.join(a.name, token)
            : room.act(token, a),
      };
    return new Promise((resolve, reject) => {
      const id = uid(),
        timer = setTimeout(() => {
          pending.delete(id);
          reject(Error("Room unavailable. Keep the host tab open."));
        }, 3000);
      pending.set(id, (m) => {
        clearTimeout(timer);
        pending.delete(id);
        m.error
          ? reject(Error(m.error))
          : resolve({ code, token, state: m.state });
      });
      bus.postMessage({ ...a, id });
    });
  }
  function fill(el, names) {
    el.replaceChildren(...names.map((n, k) => new Option(n, k)));
  }
  function open(s) {
    state = s;
    signature = "";
    wide = marching = false;
    panel.close();
    fill(
      front,
      s.rows.map((p) => p.name),
    );
    front.disabled = false;
    front.value = solo ? active() : s.people.find((p) => p.id === s.me).front;
    fill(
      unit,
      s.rows[0].teams.map((v) => v.name),
    );
    unit.prepend(new Option("Entire division", -1));
    unit.value = -1;
    for (let key of ["talkHQ", "copyHQ", "toggleHQ"]) $(key).hidden = solo;
    $("exitHQ").textContent = solo ? "Return" : "Leave";
    $("titleHQ").textContent = solo ? "Command center" : s.topic;
    $("modeHQ").textContent = solo
      ? "ASHEN PASS　 /　 SOLO"
      : "ROOM  " +
        code +
        "　 /　 " +
        (offline ? "BROWSER TABS" : "SHARED COMMAND");
    msg("Select a battalion or a division, then give an order.");
    board.showModal();
    paint();
  }
  $("openHQ").onclick = () => {
    solo = true;
    open(picture(b));
  };
  async function enter(type) {
    if (busy) return;
    busy = true;
    solo = false;
    $("warnHQ").textContent = "";
    try {
      if (type === "create") marks();
      code =
        type === "create"
          ? uid().slice(0, 8).toUpperCase()
          : $("codeHQ").value.trim().toUpperCase();
      if (!/^[A-F0-9]{8}$/.test(code))
        throw Error("Enter the 8-character room code");
      token = uid();
      let a = {
        type,
        name: $("nameHQ").value,
        rule: $("ruleHQ").value,
        topic: $("subjectHQ").value,
        plan: setup?.readPlan(),
      };
      if (offline && type === "create") room = new Room(a);
      connect();
      let r = await ask(a);
      code = r.code;
      token = r.token;
      open(r.state);
    } catch (e) {
      room = null;
      fail(e);
    } finally {
      busy = false;
    }
  }
  $("createHQ").onclick = () => enter("create");
  $("joinHQ").onclick = () => enter("join");
  board.onclose = () => {
    if (!solo) {
      ask({ type: "leave" }).catch(() => {});
      bus?.close();
      room = null;
    }
    code = "";
    token = "";
    busy = false;
  };
  $("exitHQ").onclick = () => board.close();
  $("copyHQ").onclick = async () => {
    let link = offline ? code : location.origin + "/?room=" + code;
    try {
      await navigator.clipboard.writeText(link);
      msg(
        offline
          ? "Room code copied"
          : "Invite copied · Use the LAN address for other devices",
      );
    } catch {
      msg(link);
    }
  };
  let queue = Promise.resolve();
  function send(a) {
    const current = token;
    queue = queue
      .then(async () => {
        if (!board.open || current !== token) return;
        if (solo) {
          if (a.type === "order") issue(b, a);
          state = picture(b);
        } else {
          let r = await ask(a);
          if (current !== token) return;
          state = r.state;
        }
        if (a.type === "order")
          msg(a.order + " confirmed · " + state.rows[a.front].name);
        paint();
      })
      .catch(fail);
    return queue;
  }
  let last = performance.now(),
    polling = false;
  setInterval(() => {
    let now = performance.now();
    if (room) room.step((now - last) / 1000);
    last = now;
  }, 100);
  setInterval(() => {
    if (!board.open || polling) return;
    polling = true;
    send({ type: "poll" }).finally(() => (polling = false));
  }, 650);
  $("toggleHQ").onclick = () => send({ type: "toggle" });
  $("talkHQ").onsubmit = (e) => {
    e.preventDefault();
    send({ type: "chat", line: $("lineHQ").value });
    $("lineHQ").value = "";
  };
  function order(order, x, z) {
    send({ type: "order", front: +front.value, bn: +unit.value, order, x, z });
  }
  $("ordersHQ").onclick = (e) => {
    if (e.target.tagName !== "BUTTON") return;
    let name = e.target.textContent;
    marching = name === "March";
    if (marching) msg("Click a destination on the map.");
    else order(name);
  };
  front.onchange = () => {
    marching = wide = false;
    unit.value = -1;
    paint();
  };
  unit.onchange = () => {
    marching = false;
    paint();
  };
  $("outHQ").onclick = () => {
    wide = !wide;
    paint();
  };
  map.onclick = (e) => {
    let rect = map.getBoundingClientRect(),
      x = cx + (((e.clientX - rect.left) * 1160) / rect.width - 580) / scale,
      z = cz + (((e.clientY - rect.top) * 635) / rect.height - 317) / scale;
    if (marching) {
      marching = false;
      order("March", Math.round(x), Math.round(z));
      return;
    }
    let pts = wide ? state.rows : state.rows[+front.value].teams;
    let i = pts
      .map((p, i) => [i, Math.hypot(p.x - x, p.z - z)])
      .filter((a) => Number.isFinite(a[1]))
      .sort((a, b) => a[1] - b[1])[0]?.[0];
    if (i == null) return;
    if (wide) {
      if (front.disabled && +front.value !== i)
        return msg("Your assignment is " + state.rows[+front.value].name);
      front.value = i;
      front.onchange();
    } else {
      unit.value = i;
      unit.onchange();
    }
  };
  function people(s) {
    const host = s.host === s.me,
      me = s.people.find((p) => p.id === s.me);
    front.disabled = s.leader !== s.me;
    if (front.disabled) front.value = me.front;
    $("toggleHQ").hidden = !host || s.win !== null;
    $("toggleHQ").textContent = !s.started
      ? "Start battle"
      : s.paused
        ? "Resume"
        : "Pause";
    $("chainHQ").textContent =
      s.rule === "vote"
        ? "Team vote · choose the lead"
        : "Leadership by assigned XP";
    let sig = JSON.stringify([s.people, s.leader, s.host]);
    if (sig === signature) return;
    signature = sig;
    $("peopleHQ").replaceChildren(
      ...s.people.map((p) => {
        let el = document.createElement("div"),
          title = document.createElement(s.leader === p.id ? "strong" : "span");
        title.textContent =
          (s.leader === p.id ? "★ " : "") +
          p.name +
          (s.me === p.id ? " (you)" : "") +
          " · " +
          s.rows[p.front].name;
        el.append(title, document.createElement("br"));
        function button(label, click) {
          let btn = document.createElement("button");
          btn.textContent = label;
          btn.onclick = click;
          el.append(btn);
        }
        if (s.rule === "vote")
          button(
            (me.vote === p.id ? "✓ " : "") +
              "Vote · " +
              s.people.filter((q) => q.vote === p.id).length,
            () => send({ type: "vote", id: p.id }),
          );
        else el.append(p.xp + " XP  ");
        if (host) {
          button("Assign", () => {
            let choices = s.rows
                .map((q, i) => i + 1 + "  " + q.name)
                .join("\n"),
              v = prompt("Division number\n" + choices, p.front + 1);
            if (!v || !["1", "2", "3", "4", "5"].includes(v)) return;
            let xp =
              s.rule === "xp" ? prompt("XP for this session", p.xp) : p.xp;
            if (xp != null)
              send({ type: "assign", id: p.id, front: +v - 1, xp: +xp });
          });
        }
        return el;
      }),
    );
  }
  function paint() {
    let s = state;
    if (!solo) people(s);
    else {
      $("peopleHQ").textContent = s.log.join("\n");
      $("chainHQ").textContent = "Command net";
    }
    let p = s.rows[+front.value],
      u = p.teams[+unit.value];
    $("outHQ").textContent = wide ? "Front detail" : "All fronts";
    $("statsHQ").textContent =
      (s.win !== null
        ? "Ended · " + (s.win ? "Dominion" : "Vanguard")
        : !solo && s.paused
          ? "Waiting"
          : "Live") +
      "   /   " +
      Math.floor(s.time / 60) +
      "m " +
      (s.time % 60) +
      "s　  Vanguard " +
      fmt(s.alive[0]) +
      "  vs  " +
      fmt(s.alive[1]) +
      " Dominion　  •　  APC riders " +
      s.passengers +
      "　  •　  Treated " +
      s.medics;
    $("infoHQ").textContent =
      (u
        ? u.name +
          "  ·  " +
          u.order +
          "  ·  " +
          u.field +
          " deployed  ·  " +
          u.reserve +
          " rear"
        : p.name +
          "  ·  " +
          p.teams.reduce((n, q) => n + q.field, 0) +
          " deployed") +
      "　 /　 Ammo " +
      p.ammo +
      "%　 Fuel " +
      p.fuel +
      "%";
    let feed = $("feedHQ"),
      lines = solo
        ? p.teams.map(
            (t) =>
              t.name + "   /   " + t.order + "  ·  Morale " + t.morale + "%",
          )
        : s.chat;
    let value = lines.join("\n") || "Team messages appear here.";
    if (feed.textContent !== value) {
      feed.textContent = value;
      feed.scrollTop = feed.scrollHeight;
    }
    cx = wide ? 0 : p.x;
    cz = wide ? 0 : p.z;
    scale = wide ? 0.112 : 0.395;
    ctx.fillStyle = "#0d202b";
    ctx.fillRect(0, 0, 1160, 635);
    let X = (x) => 580 + (x - cx) * scale,
      Z = (z) => 317 + (z - cz) * scale;
    function line(x, z, a, b, c) {
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(a, b);
      ctx.stroke();
    }
    for (let i = -12; i <= 12; i++) {
      line(580 + i * 55, 0, 580 + i * 55, 635, "#203845");
      line(0, 317 + i * 55, 1160, 317 + i * 55, "#203845");
    }
    function dot(x, z, c, r, name = "", shape = "circle") {
      x = X(x);
      z = Z(z);
      ctx.fillStyle = c;
      ctx.beginPath();
      if (shape === "circle") ctx.arc(x, z, r, 0, 6.29);
      else {
        ctx.moveTo(x, z - r);
        ctx.lineTo(x + r, z);
        ctx.lineTo(x, z + r);
        ctx.lineTo(x - r, z);
        ctx.closePath();
      }
      ctx.fill();
      ctx.font = "22px Barlow";
      ctx.fillText(
        name,
        Math.min(x + 13, 1150 - ctx.measureText(name).width),
        z - 10,
      );
    }
    if (!wide && +front.value === 2) {
      for (let h of b.houses)
        if (h.kind === "urban") {
          ctx.fillStyle = solo && !h.hp ? "#1b3039" : "#314b59";
          ctx.fillRect(X(h.x - 6), Z(h.z - 5), 12 * scale, 10 * scale);
        }
    }
    for (let q of s.rows) {
      if (wide)
        dot(
          q.x,
          q.z,
          q.control > 0 ? "#71e3ea" : q.control < 0 ? "#ff9180" : "#ffcb79",
          12,
          q.name,
          "post",
        );
      else if (q === p)
        for (let post of q.posts)
          dot(post.x, post.z, "#ffcb79", 10, "", "post");
      for (let a of q.teams)
        if (a.field && (wide || p === q)) {
          let selected = q === p && a === u;
          if (selected && a.goal)
            line(X(a.x), Z(a.z), X(a.goal.x), Z(a.goal.z), "#ffe196");
          dot(
            a.x,
            a.z,
            selected ? "#fff" : "#5bdfef",
            wide ? 4 : selected ? 13 : 9,
            wide ? "" : a.name,
          );
        }
    }
    for (let [x, z, age] of s.contacts)
      dot(x, z, "#ff9284", wide ? 3 : 7, "", "contact");
    for (let [x, z] of s.clinics) dot(x, z, "#91efbc", 4, wide ? "" : "+");
    ctx.fillStyle = "#93b4c4";
    ctx.font = "19px Barlow";
    ctx.fillText(
      "N ↑     /     " +
        (wide ? "THEATRE" : "DIVISION") +
        "     /     " +
        Math.round(55 / scale) +
        " m per square",
      20,
      31,
    );
  }
}
