// Resolve game controls by physical position, including non-Latin keyboards.
const arrows = {
  arrowup: "w",
  arrowleft: "a",
  arrowdown: "s",
  arrowright: "d",
};
export function binding(event) {
  const code = event.code || "";
  if (/^Key[A-Z]$/.test(code)) return code.slice(-1).toLowerCase();
  if (/^Digit\d$/.test(code)) return code.slice(-1);
  if (code === "Slash") return "/";
  const key = (event.key || "").toLowerCase();
  return arrows[key] || key;
}

// Sample once per simulation frame. A press and release between two slow frames
// still yields one step. Each input source can be released independently.
export class Movement {
  held = new Map();
  pending = new Set();
  press(id, key) {
    this.held.set(id, key);
    if (["w", "a", "s", "d", "q", "e"].includes(key)) this.pending.add(key);
  }
  release(id) {
    this.held.delete(id);
  }
  sample() {
    const keys = new Set(this.held.values());
    for (const key of this.pending) keys.add(key);
    this.pending.clear();
    return keys;
  }
  clear() {
    this.pending.clear();
    this.held.clear();
  }
}

export function mountStick(el, input, allowed) {
  let pointer = null;
  const knob = el.querySelector("i");
  function move(e) {
    if (pointer !== e.pointerId) return;
    const r = el.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width) * 2 - 1,
      dz = ((e.clientY - r.top) / r.height) * 2 - 1;
    const len = Math.max(1, Math.hypot(dx, dz));
    const x = dx / len,
      z = dz / len;
    knob.style.transform = "translate(" + x * 90 + "%," + z * 90 + "%)";
    for (const [k, v] of [
      ["w", -z],
      ["s", z],
      ["a", -x],
      ["d", x],
    ]) {
      if (v > 0.24) input.press("pad" + k, k);
      else input.release("pad" + k);
    }
  }
  function reset() {
    pointer = null;
    for (const k of ["w", "s", "a", "d"]) input.release("pad" + k);
    knob.style.transform = "";
    el.classList.remove("held");
  }
  el.onpointerdown = (e) => {
    if (pointer !== null || !allowed() || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    el.classList.add("held");
    move(e);
  };
  el.onpointermove = move;
  el.onlostpointercapture =
    el.onpointerup =
    el.onpointercancel =
      (e) => {
        if (e.pointerId === pointer) reset();
      };
  return reset;
}
