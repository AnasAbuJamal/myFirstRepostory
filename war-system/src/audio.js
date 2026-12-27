import radio from "./voices.js";
import bank from "../art/field.mp3";
import cues from "./cues.js";
import { locate, acousticPath, footsteps } from "./acoustics.js";
import { clamp } from "./terrain.js";

const vary = (width = 0.05) => 1 + width * (Math.random() * 2 - 1);
export class Sound {
  constructor() {
    this.on = false;
    this.last = {};
    this.level = 0.68;
    this.radio = true;
    this.clips = {};
    this.sources = new Set();
    this.meters = 0;
    this.left = false;
  }
  async toggle() {
    if (!this.ctx) this.open();
    this.on = !this.on;
    await this.ctx.resume();
    this.pause(false);
  }
  open() {
    const c = (this.ctx = new AudioContext());
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.ears = c.createBiquadFilter();
    this.ears.frequency.value = 19000;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.17;
    this.ears.connect(limiter).connect(this.out).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const a = this.noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    this.layer("wind", 245, 0.055);
    this.layer("breath", 650, 0);
    this.layer("ring", 2400, 0, "ring");
    this.ready = c
      .decodeAudioData(bank.slice().buffer)
      .then((buf) => {
        for (const [key, [offset, seconds]] of Object.entries(cues)) {
          const n = Math.floor(seconds * c.sampleRate),
            start = Math.round(offset * c.sampleRate);
          const clip = c.createBuffer(1, n, c.sampleRate);
          clip.copyToChannel(
            buf.getChannelData(0).subarray(start, start + n),
            0,
          );
          this.clips[key] = clip;
        }
        for (const key of ["diesel", "rotor", "jet"])
          this.layer(key, 2000, 0, key);
      })
      .catch(() => {
        this.error = true;
      });
    for (const [key, data] of Object.entries(radio)) {
      c.decodeAudioData(
        Uint8Array.from(atob(data), (v) => v.charCodeAt(0)).buffer,
      )
        .then((buf) => (this.clips["voice" + key] = buf))
        .catch(() => {});
    }
  }
  pause(stopped) {
    this.stopped = stopped;
    if (!this.ctx) return;
    this.out.gain.setTargetAtTime(
      this.on && !stopped ? this.level : 0,
      this.ctx.currentTime,
      0.035,
    );
    if (!this.on || stopped) this.cancel();
  }
  cancel() {
    for (const s of this.sources) s.stop();
    this.sources.clear();
    this.last = {};
  }
  layer(key, hz, volume, sample) {
    const c = this.ctx,
      src = sample === "ring" ? c.createOscillator() : c.createBufferSource();
    if (sample === "ring") src.frequency.value = 1850;
    else {
      src.buffer = sample ? this.clips[sample] : this.noise;
      src.loop = true;
    }
    const f = c.createBiquadFilter(),
      g = c.createGain(),
      p = c.createStereoPanner();
    f.frequency.value = hz;
    g.gain.value = volume;
    src.connect(f).connect(g).connect(p).connect(this.ears);
    src.start();
    this[key] = { f, g, p, src };
  }
  play(name, at, level, pan = 0, hz = 19000, rate = 1, len = 0, band = false) {
    if (level < 0.003 || this.sources.size >= 100) return;
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner(),
      f = c.createBiquadFilter();
    s.buffer = this.clips[name] || this.noise;
    s.playbackRate.value = rate;
    f.type = band ? "bandpass" : "lowpass";
    f.frequency.value = hz;
    g.gain.value = level;
    p.pan.value = clamp(pan, -1, 1);
    s.connect(f).connect(g).connect(p).connect(this.ears);
    if (s.buffer === this.noise && !len) len = 0.15;
    if (len) {
      g.gain.setValueAtTime(level, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    }
    this.sources.add(s);
    s.onended = () => this.sources.delete(s);
    s.start(at, s.buffer === this.noise ? Math.random() * 0.45 : 0);
    if (len) s.stop(at + len + 0.01);
  }
  event(e, cam, b) {
    if (!this.on || this.stopped) return;
    const now = this.ctx.currentTime;
    if (e.type === "voice") {
      if (!this.radio || !this.clips["voice" + e.code]) return;
      const pos = locate(e, cam);
      if (!e.radio && pos.d > 165) return;
      this.play(
        "voice" + e.code,
        now,
        e.radio ? 0.83 : 0.75,
        e.radio ? 0 : pos.pan,
        e.radio ? 1510 : 5700,
        1,
        0,
        e.radio,
      );
      return;
    }
    const path = acousticPath(e, cam, b);
    if (!path) return;
    const { d, pan, hz, gain, delay } = path;
    const group =
      e.type +
      (d > 330 ? "far" : d > 60 ? "mid" : "near") +
      Math.round(pan * 1.6);
    if (!e.own && now - (this.last[group] ?? -1) < (d > 330 ? 0.19 : 0.063))
      return;
    this.last[group] = now;
    const t = now + delay;
    const play = (
      clip,
      vol = 1,
      rate = vary(0.08),
      offset = 0,
      filter = hz,
      length = 0,
      angle = pan,
    ) =>
      this.play(
        clip,
        t + offset,
        gain * vol,
        angle,
        Math.min(filter, hz),
        rate,
        length,
      );
    switch (e.type) {
      case "rifle":
        play("rifle", 1, (e.weapon ? 1.26 : 0.92) * vary());
        play("action", e.own ? 0.61 : 0.31, vary(0.12), 0.008);
        if (e.own && !e.weapon) play("gun", 0.2, 1.85, 0.006, 800, 0.44);
        if (e.impact) {
          const hit = locate({ x: e.tx, z: e.tz, y: e.ty }, cam);
          if (hit.d < 95)
            this.play(
              "grit",
              now + hit.d / 343,
              0.27 / (1 + hit.d / 18),
              hit.pan,
              5800,
              vary(0.24),
            );
        }
        break;
      case "burst":
        play("burst", 1, vary(0.15));
        break;
      case "shot":
        play("gun", 1, vary(0.13));
        break;
      case "blast":
        play("blast", clamp(e.r / 16, 0.51, 1.31), vary(0.18));
        break;
      case "collapse":
        play("blast", 0.69, 0.71);
        for (let j = 0; j < 7; j++)
          play("grit", 0.46, 0.4 + Math.random() * 0.67, j * 0.127, 2700);
        return;
      case "reload":
        if (e.stage === "swap") play("gear", 0.38, vary(0.11));
        else if (e.stage === "release") play("unload", 0.51);
        else play("lock", 0.49);
        return;
      case "creak":
        play("lock", 0.56, 0.44);
        return;
      case "glass":
        for (let j = 0; j < 4; j++)
          play("action", 0.49, 1.25 + j * 0.17, j * 0.053);
        return;
      case "impact":
        play("grit", 0.78, vary(0.21), 0, 5600, 0.14);
        return;
      case "whiz":
        play("noise", 0.88, 1, 0, 8800, 0.095);
        return;
      case "smolder":
        play("noise", 0.38, 1, 0, 1900, 0.35);
        return;
      default:
        return;
    }
    if (d < 280) {
      const echo = e.type === "blast" || e.type === "shot" ? "gun" : "rifle";
      if (this.enclosed) {
        play(echo, 0.24, 0.9, 0.052, 4600, 0.56, -0.61);
        play(echo, 0.14, 0.83, 0.111, 2800, 0.61, 0.73);
      } else play(echo, 0.105, 0.76, 0.235, 1800, 0.78, -pan * 0.8);
    }
  }
  update(planes, vehicles, cam, b) {
    if (!this.on || this.stopped) return;
    const t = this.ctx.currentTime,
      v = b.player,
      x = cam.position.x,
      z = cam.position.z;
    if (this.pos && Math.hypot(x - this.pos.x, z - this.pos.z) > 250)
      this.cancel();
    this.pos = { x, z };
    const deaf = v && v.deaf > b.time;
    this.ears.frequency.setTargetAtTime(deaf ? 1200 : 19000, t, 0.12);
    this.ring.g.gain.setTargetAtTime(deaf ? 0.014 : 0, t, 0.12);
    this.breath.g.gain.setTargetAtTime(
      v ? (1 - v.stamina / 100) * (0.29 + 0.21 * Math.sin(t * 5)) : 0,
      t,
      0.09,
    );
    this.enclosed = b.blocks
      .get(Math.floor(x / 48) + 128 * Math.floor(z / 48))
      ?.some(
        (h) =>
          h.hp > 0 &&
          Math.abs(h.x - x) < h.w + 10 &&
          Math.abs(h.z - z) < h.l + 10,
      );
    this.wind.g.gain.setTargetAtTime(this.enclosed ? 0.021 : 0.062, t, 0.18);
    if (v?.moving && this.foot?.v === v && !v.vault) {
      const step = footsteps(v),
        m = Math.hypot(v.x - this.foot.x, v.z - this.foot.z);
      if (m < 4) this.meters += m;
      if (this.meters >= step.length) {
        this.meters %= step.length;
        this.left = !this.left;
        const pan = this.left ? -0.21 : 0.21;
        this.play(
          v.swimming ? "gear" : this.left ? "left" : "right",
          t,
          step.volume,
          pan,
          this.enclosed ? 4100 : 7800,
          vary(0.14),
        );
        if (this.enclosed && !v.swimming)
          this.play("grit", t, 0.11, -pan, 3100, 0.68, 0.21);
        if (v.sprinting) this.play("gear", t + 0.05, 0.08, -pan, 5200, vary());
      }
    }
    this.foot = v ? { v, x: v.x, z: v.z } : null;
    for (const [key, objects, reach, gain] of [
      ["diesel", vehicles, 52, 0.24],
      ["rotor", vehicles, 148, 0.4],
      ["jet", planes, 232, 0.57],
    ]) {
      const layer = this[key];
      if (!layer) continue;
      let near = null,
        pos;
      for (const o of objects) {
        if (o.hp <= 0 || o.parked || o.kind === "gun" || o.fuel <= 0) continue;
        if (
          (key === "rotor" && o.kind !== "heli") ||
          (key === "diesel" && o.kind === "heli")
        )
          continue;
        if (Math.abs(o.x - x) > reach * 6 || Math.abs(o.z - z) > reach * 6)
          continue;
        const loc = locate(o, cam);
        if (!pos || loc.d < pos.d) {
          pos = loc;
          near = o;
        }
      }
      const d = pos?.d ?? Infinity,
        amp = d > reach * 6 ? 0 : 1 / (1 + (d / reach) ** 2);
      let speed = 0;
      const source = near?.source || near;
      if (source && layer.o === source && t - layer.t > 0.005)
        speed = clamp((layer.d - d) / (t - layer.t), -100, 100);
      const moving =
        near?.goal &&
        Math.hypot(near.goal.x - near.x, near.goal.z - near.z) > 3;
      const rate =
        ((key === "diesel"
          ? moving
            ? 1.06
            : 0.78
          : key === "rotor"
            ? 0.84
            : 1) *
          343) /
        (343 - speed);
      Object.assign(layer, { o: source, d, t });
      layer.src.playbackRate.setTargetAtTime(rate, t, 0.16);
      layer.p.pan.setTargetAtTime(pos?.pan || 0, t, 0.08);
      layer.g.gain.setTargetAtTime(amp * gain, t, 0.14);
      layer.f.frequency.setTargetAtTime(380 + amp * 8100, t, 0.17);
      if (key === "rotor" && amp > 0.001) {
        if (layer.next === undefined || layer.next < t) layer.next = t;
        while (layer.next < t + 0.12) {
          this.play("noise", layer.next, amp * 0.46, pos.pan, 175, 1, 0.113);
          layer.next += 0.081 / rate;
        }
      }
    }
  }
}
