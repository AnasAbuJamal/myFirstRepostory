import {
  intensity,
  createPlan,
  callsign,
  resizeRoster,
  summary,
  launch,
} from "./scenario.js";
import { clamp } from "./terrain.js";
export { lineUp, planner };
function lineUp(battle, unit, x, z) {
  if (
    battle.time > 0 ||
    !unit ||
    unit.duty !== "field" ||
    unit.company !== 0 ||
    !Number.isFinite(x + z)
  )
    return false;
  let r = battle.points[unit.sector],
    s = unit.side ? -1 : 1,
    o = battle.divisions[unit.division].battalions[unit.bn].lane,
    a = r.x + o * 370,
    l = clamp(x, a - 68, a + 68),
    c = r.z + s * clamp((z - r.z) * s, 184, 610);
  for (let u of battle.units)
    u.division !== unit.division ||
      u.bn !== unit.bn ||
      u.duty !== "field" ||
      ((u.x = l + (u.company ? Math.sin(u.phase) * 44 : 0)),
      (u.z = c + s * u.company * 535),
      (u.leg = u.steer = null));
  return true;
}
function planner(battle, onStart) {
  let $ = (R) => document.getElementById(R),
    board = $("atlas"),
    sector = 2,
    leader = battle.units[0],
    pins = [],
    drag = null,
    scale = 1,
    plan = createPlan(battle),
    storeKey = "lv.war.plan.1",
    sides = ["Vanguard", "Dominion"],
    paint = ["#65ebf2", "#ff9180"],
    side = 0,
    defaults = battle.units.map((R) => ({
      x: R.x,
      z: R.z,
      role: R.role,
    })),
    field = () =>
      battle.units.filter((R) => R.duty === "field" && R.sector === sector),
    label = (R) => (R.side ? "R" : "ABCDE"[R.sector]) + (R.bn + 1),
    leadUnits = () => field().filter((R) => !R.company),
    format = (R) => R.toLocaleString("en-US"),
    controls = {
      blueSize: "blueSize",
      redSize: "redSize",
      duration: "planDuration",
      light: "planLight",
      view: "planView",
      speed: "planSpeed",
      opening: "opening",
      delay: "delay",
      scope: "scope",
      seed: "planSeed",
    },
    forces = {
      deployment: "deployment",
      armor: "planArmor",
      guns: "planGuns",
      service: "planService",
      stocks: "stocks",
      air: "aircraft",
      helicopter: "helicopters",
      navy: "ships",
    };
  function switcher(R, Z) {
    [...$(R).children].forEach((te, oe) => {
      te.classList.toggle("active", oe === Z),
        te.setAttribute("aria-pressed", oe === Z);
    });
  }
  function tab(R) {
    switcher("planTabs", R),
      [...$("planBody").children].forEach((Z, te) => (Z.hidden = te !== R)),
      ($("planBody").scrollTop = 0);
  }
  [...$("planTabs").children].forEach((R, Z) => (R.onclick = () => tab(Z)));
  function pace() {
    let R = ["standard", "heavy", "massive"].indexOf(plan.pace);
    $("summaryHint").textContent =
      plan.opening === "none"
        ? "Both sides start without an opening strike."
        : (plan.scope === "all" ? "All fronts" : "Starting front") +
          " · Opening attack after " +
          plan.delay +
          "s";

    switcher("paces", R),
      ($("paceCopy").textContent = [
        "Slower pace with longer gaps between air raids.",
        "Frequent air raids and two-round artillery bursts.",
        "Faster armor fire and three-round barrages.",
      ][R]),
      ($("openingFields").hidden = plan.opening === "none");
  }
  for (let R of $("paces").children)
    R.onclick = () => {
      (plan.pace = R.value), pace();
    };
  function setValue(R, Z) {
    R.type === "checkbox" ? (R.checked = Z) : (R.value = String(Z));
  }
  function army() {
    let R = plan.armies[side],
      Z = summary(battle, plan)[side];
    switcher("sidePick", side);
    $("deployment").options[2].disabled = battle.sizes[side] === 2500;
    for (let [te, oe] of Object.entries(forces)) setValue($(oe), R[te]);
    ($("stockLabel").textContent = R.stocks + "%"),
      ($("split").textContent =
        format(Z.field) +
        " field  \xB7  " +
        format(Z.reserve) +
        " reserve  \xB7  " +
        format(Z.support) +
        " support"),
      ($("assetCount").textContent =
        Z.armor +
        " armored vehicles  \xB7  " +
        Z.guns +
        " guns  \xB7  " +
        Z.helicopters +
        " helicopter  \xB7  " +
        Z.ships +
        " ship");
  }
  [...$("sidePick").children].forEach(
    (R, Z) =>
      (R.onclick = () => {
        (side = Z), army();
      }),
  );
  function remember() {
    let R = callsign(leader);
    plan.units[R] = {
      role: leader.role,
      order: $("startOrder").value,
      x: leader.x,
      z: leader.z,
      moved: !!plan.units[R]?.moved,
    };
  }
  function select(R) {
    (leader = R),
      ($("pickUnit").value = callsign(R)),
      ($("leadName").textContent = sides[R.side] + "  /  " + label(R)),
      ($("leadName").style.color = paint[R.side]),
      ($("leadRole").value = R.role),
      ($("startOrder").value = plan.units[callsign(R)]?.order || "Auto"),
      ($("depth").value = Math.round(Math.abs(battle.points[sector].z - R.z))),
      ($("metres").textContent = $("depth").value + " m");
  }
  function choose(R) {
    (sector = plan.sector),
      ($("theatre").value = sector),
      ($("areaCount").textContent =
        format(field().reduce((te, oe) => te + oe.n, 0)) + " deployed");
    let Z = leadUnits();
    $("pickUnit").replaceChildren(
      ...Z.map(
        (te) =>
          new Option(
            sides[te.side] +
              "   /   " +
              label(te) +
              "   " +
              battle.divisions[te.division].battalions[te.bn].name,
            callsign(te),
          ),
      ),
    ),
      select(Z.find((te) => callsign(te) === R) || Z[0]),
      (pins = []);
  }
  function restoreEdits() {
    for (let R of battle.units) {
      if (
        (Object.assign(R, defaults[R.i / 100]), R.company || R.duty !== "field")
      )
        continue;
      let Z = plan.units[callsign(R)];
      Z && (R.role = Z.role);
    }
    for (let R of battle.units) {
      let Z = plan.units[callsign(R)];
      !R.company &&
        R.duty === "field" &&
        Z?.moved &&
        lineUp(battle, R, Z.x, Z.z);
    }
  }
  function refresh() {
    let R = callsign(leader),
      Z =
        plan.blueSize !== battle.sizes[0] ||
        plan.redSize !== battle.sizes[1] ||
        plan.seed !== battle.seed;
    resizeRoster(battle, plan),
      Z &&
        (defaults = battle.units.map((te) => ({
          x: te.x,
          z: te.z,
          role: te.role,
        }))),
      restoreEdits();
    for (let [te, oe] of Object.entries(controls)) setValue($(oe), plan[te]);
    choose(R), pace(), army();
  }
  ($("theatre").onchange = () => {
    (plan.sector = +$("theatre").value), choose();
  }),
    ($("pickUnit").onchange = () =>
      select(leadUnits().find((R) => callsign(R) === $("pickUnit").value))),
    ($("leadRole").onchange = () => {
      (leader.role = $("leadRole").value), remember();
    }),
    ($("startOrder").onchange = remember);
  function moved() {
    remember(), (plan.units[callsign(leader)].moved = true), select(leader);
  }
  ($("depth").oninput = () => {
    lineUp(
      battle,
      leader,
      leader.x,
      battle.points[sector].z + (leader.side ? -1 : 1) * +$("depth").value,
    ),
      moved();
  }),
    ($("resetLine").onclick = () => {
      for (let R of battle.units)
        R.sector === sector && delete plan.units[callsign(R)];
      restoreEdits(), choose();
    });
  for (let [R, Z] of Object.entries(controls)) {
    let te = $(Z);
    te.onchange = () => {
      if (!te.value || !te.checkValidity()) {
        setValue(te, plan[R]);
        return;
      }
      plan[R] = typeof plan[R] === "number" ? +te.value : te.value;
      if (["blueSize", "redSize", "seed"].includes(R)) {
        [plan.blueSize, plan.redSize].forEach((n, k) => {
          if (n === 2500 && plan.armies[k].deployment === "full")
            plan.armies[k].deployment = "normal";
        });
        refresh();
      } else pace();
    };
  }
  for (let [R, Z] of Object.entries(forces)) {
    let te = $(Z);
    te.oninput = () => {
      (plan.armies[side][R] =
        te.type === "checkbox"
          ? te.checked
          : R === "stocks"
            ? +te.value
            : te.value),
        R === "deployment" ? refresh() : army();
    };
  }
  let message = (R) => {
    $("planMessage").textContent = R;
  };
  $("savePlan").onclick = () => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(plan)),
        message("Saved locally");
    } catch {
      message("Storage unavailable");
    }
  };
  function valid(R, Z) {
    return Object.entries(Z).every(([te, oe]) => {
      let W = $(oe);
      return W.type === "checkbox"
        ? typeof R[te] == "boolean"
        : W.options
          ? [...W.options].some((J) => J.value === String(R[te]))
          : Number.isInteger(R[te]) && R[te] >= +W.min && R[te] <= +W.max;
    });
  }
  $("loadPlan").onclick = () => {
    try {
      let R = JSON.parse(localStorage.getItem(storeKey));
      if (!R) return message("No saved plan");
      if (R.size && !R.blueSize) R.blueSize = R.redSize = R.size / 2;
      if (
        !valid(R, controls) ||
        !Number.isInteger(R.sector) ||
        !battle.points[R.sector] ||
        !Object.hasOwn(intensity, R.pace) ||
        !Array.isArray(R.armies) ||
        R.armies.length !== 2 ||
        !R.armies.every((Z) => valid(Z, forces)) ||
        !Object.values(R.units).every(
          (Z) =>
            valid(Z, {
              role: "leadRole",
              order: "startOrder",
            }) && Number.isFinite(Z.x + Z.z),
        )
      )
        return message("Invalid plan");
      Object.assign(plan, R), refresh(), message("Plan loaded");
    } catch {
      message("Cannot load plan");
    }
  };
  function review() {
    let R = $("reviewText"),
      Z = summary(battle, plan);
    R.replaceChildren();
    function te(J, le) {
      let re = document.createElement("div"),
        ue = document.createElement("b"),
        xe = document.createElement("span");
      (ue.textContent = J),
        (xe.textContent = le),
        re.append(ue, xe),
        R.append(re);
    }
    let oe = (J) => $(J).selectedOptions[0].textContent;
    te(
      battle.points[sector].name,
      format(battle.total) +
        " total \xB7 " +
        oe("planDuration") +
        " \xB7 " +
        oe("planLight") +
        " \xB7 " +
        oe("planView") +
        " \xB7 " +
        (plan.view === "foot" ? "1\xD7" : oe("planSpeed")),
    ),
      te(
        intensity[plan.pace].name + " action",
        oe("opening") +
          (plan.opening === "none"
            ? ""
            : " \xB7 " + oe("scope") + " \xB7 after " + plan.delay + "s"),
      );
    for (let [J, le] of Z.entries()) {
      let re = plan.armies[J];
      te(
        sides[J] + "   ·   " + format(battle.sizes[J]),
        format(le.field) +
          " deployed \xB7 " +
          format(le.reserve) +
          " reserve \xB7 " +
          format(le.support) +
          ` support
` +
          le.armor +
          " armor \xB7 " +
          le.guns +
          " guns \xB7 " +
          (re.air ? "Air enabled" : "No air raids") +
          " \xB7 " +
          le.helicopters +
          " heli \xB7 " +
          le.ships +
          ` ship
` +
          re.stocks +
          "% supplies \xB7 " +
          re.service,
      );
    }
    let W = Z.some(
      (J, le) =>
        (J.guns && plan.opening !== "air") ||
        (plan.armies[le].air && plan.opening !== "guns"),
    );
    te(
      "You command Vanguard",
      !W && plan.opening !== "none"
        ? "No matching forces for the opening attack. Edit Armies to enable them."
        : "All five fronts begin together. Only available units can take part in opening attacks.",
    ),
      $("review").showModal();
  }
  ($("reviewPlan").onclick = review),
    ($("editPlan").onclick = () => $("review").close()),
    ($("startBattle").onclick = () => {
      if (!$("review").open || !launch(battle, plan)) return;
      $("review").close(), document.body.classList.remove("planning");
      let R = leadUnits().filter((Z) => !Z.side);
      onStart(sector, (R.find((Z) => Z.bn === leader.bn) || R[0]).bn, plan);
    }),
    tab(0),
    refresh();
  function grab(R) {
    if (!battle.planning) return false;
    let Z = pins.find(
      (te) =>
        Math.abs(te.x - R.offsetX) < te.w / 2 + 5 &&
        Math.abs(te.z - R.offsetY) < 21,
    );
    return (
      Z &&
        (tab(2),
        select(Z.u),
        board.setPointerCapture(R.pointerId),
        (drag = {
          x: Z.u.x,
          z: Z.u.z,
          mx: R.offsetX,
          mz: R.offsetY,
        })),
      true
    );
  }
  function slide(R) {
    return battle.planning
      ? (drag &&
          (lineUp(
            battle,
            leader,
            drag.x + (R.offsetX - drag.mx) / scale,
            drag.z + (R.offsetY - drag.mz) / scale,
          ),
          moved()),
        true)
      : false;
  }
  function draw(R, Z, te, oe) {
    let W = battle.points[sector];
    scale = Math.min(Z / 1950, te / 1650);
    let J = (re, ue) => [
      Z / 2 + (re - W.x) * scale,
      te / 2 + (ue - W.z) * scale,
    ];
    oe(R, W.x, W.z, Z, te, scale),
      R.save(),
      (R.textAlign = "center"),
      (R.textBaseline = "middle"),
      (R.fillStyle = "#07132245"),
      R.fillRect(0, 0, Z, te);
    for (let re = -7; re <= 7; re++)
      (R.lineWidth = 1),
        (R.strokeStyle = "#aec1d31e"),
        R.beginPath(),
        R.moveTo(Z / 2 + scale * re * 185, 0),
        R.lineTo(Z / 2 + scale * re * 185, te),
        R.moveTo(0, te / 2 + scale * re * 185),
        R.lineTo(Z, te / 2 + scale * re * 185),
        R.stroke();
    for (let re = 0; re < 2; re++) {
      let ue = re ? 0 : te,
        xe = te / 2,
        Oe = re ? -1 : 1,
        P = R.createLinearGradient(0, xe, 0, ue);
      P.addColorStop(0, paint[re] + "03"),
        P.addColorStop(1, re ? "#af402949" : "#1387a057"),
        (R.fillStyle = P),
        R.fillRect(0, xe, Z, ue - xe),
        (R.fillStyle = paint[re] + "18"),
        R.fillRect(0, xe + Oe * 184 * scale, Z, Oe * 426 * scale),
        R.setLineDash([7, 8]),
        (R.strokeStyle = paint[re] + "94"),
        R.beginPath(),
        R.moveTo(0, xe + Oe * 184 * scale),
        R.lineTo(Z, xe + Oe * 184 * scale),
        R.stroke(),
        R.setLineDash([]),
        (R.fillStyle = paint[re]),
        (R.font = "bold 13px Barlow"),
        (R.letterSpacing = "3px"),
        R.fillText(sides[re].toUpperCase(), Z / 2, re ? 31 : te - 31),
        (R.letterSpacing = "0px");
    }
    for (let re of battle.houses) {
      let [ue, xe] = J(re.x - re.w, re.z - re.l);
      (R.fillStyle = re.deck != null && re.hp > 0 ? "#ffd082" : "#c6d8dd68"),
        R.fillRect(ue, xe, 2 * re.w * scale, 2 * re.l * scale);
    }
    (R.strokeStyle = "#ffd28a8c"),
      (R.lineWidth = 1),
      R.setLineDash([2, 5]),
      R.beginPath(),
      R.moveTo(0, te / 2),
      R.lineTo(Z, te / 2),
      R.stroke(),
      R.setLineDash([]);
    for (let re of W.posts) {
      let [ue, xe] = J(re.x, re.z);
      R.save(),
        R.translate(ue, xe),
        R.rotate(Math.PI / 4),
        (R.fillStyle = "#19252b"),
        (R.strokeStyle = "#ffd28a"),
        R.fillRect(-7, -7, 14, 14),
        R.strokeRect(-7, -7, 14, 14),
        R.restore();
    }
    let le = {};
    pins = [];
    for (let re of field()) {
      let ue = paint[re.side],
        xe = re.side ? -1 : 1;
      R.fillStyle = ue + "cd";
      for (let qt = re.i; qt < re.i + 100; qt++) {
        battle.position(re, qt, le);
        let [ve, Qe] = J(le.x, le.z);
        R.fillRect(ve, Qe, 2, 2);
      }
      if (re.company) continue;
      let [Oe, P] = J(re.x, re.z),
        lt = clamp(P + xe * 30, 23, te - 23),
        Pe = clamp(scale * 287, 45, 110);
      pins.push({
        x: Oe,
        z: lt,
        w: Pe,
        u: re,
      }),
        (R.strokeStyle = ue),
        R.beginPath(),
        R.moveTo(Oe, P),
        R.lineTo(Oe, lt),
        R.stroke();
      let Ie = re === leader;
      (R.fillStyle = Ie ? ue : "#091b24f2"),
        R.beginPath(),
        R.roundRect(Oe - Pe / 2, lt - 15, Pe, 30, 5),
        R.fill(),
        R.stroke(),
        Ie &&
          ((R.strokeStyle = "#fff"),
          R.beginPath(),
          R.roundRect(Oe - Pe / 2 - 4, lt - 19, Pe + 8, 38, 8),
          R.stroke()),
        (R.fillStyle = Ie ? "#0b1720" : ue),
        (R.font = "bold 13px Barlow");
      let Me = {
        infantry: "Rifles",
        sniper: "Snipers",
        special: "Special",
        scout: "Scouts",
      }[re.role];
      R.fillText(label(re) + (Pe >= 78 ? "   " + Me : ""), Oe, lt + 1);
    }
    R.restore(), (board.style.cursor = drag ? "grabbing" : "grab");
  }
  return {
    readPlan: () => structuredClone(plan),
    draw: draw,
    grab: grab,
    slide: slide,
    release: () => {
      drag = null;
    },
  };
}
