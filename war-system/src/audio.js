// All voices are synthesized locally. Distances and stereo placement follow the camera.
export class Sound {
  constructor() {
    this.on = false;
    this.last = {};
  }
  async toggle() {
    if (!this.ctx) {
      let c = (this.ctx = new AudioContext());
      this.out = c.createGain();
      const limiter = c.createDynamicsCompressor();
      this.out.connect(limiter).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.out.gain.value = 0;
      this.layer("wind", 180, 0.17);
      this.layer("jet", 720, 0);
      this.layer("motor", 91, 0, "sawtooth");
    }
    await this.ctx.resume();
    this.on = !this.on;
    this.pause(false);
  }
  pause(stopped) {
    if (this.ctx)
      this.out.gain.setTargetAtTime(
        this.on && !stopped ? 0.65 : 0,
        this.ctx.currentTime,
        0.05,
      );
  }
  layer(key, freq, volume, type) {
    const c = this.ctx,
      src = type ? c.createOscillator() : c.createBufferSource();
    if (type) {
      src.type = type;
      src.frequency.value = 44;
    } else {
      src.buffer = this.noise;
      src.loop = true;
    }
    const f = c.createBiquadFilter(),
      g = c.createGain(),
      p = c.createStereoPanner();
    f.frequency.value = freq;
    g.gain.value = volume;
    src.connect(f).connect(g).connect(p).connect(this.out);
    src.start();
    this[key] = { f, g, p, src };
  }
  update(planes, vehicles, camera) {
    if (!this.on) return;
    const t = this.ctx.currentTime;
    for (let [layer, objects] of [
      [this.jet, planes],
      [this.motor, vehicles],
    ]) {
      let d = 600,
        pan = 0;
      for (let o of objects) {
        if (o.hp <= 0 || o.kind === "gun") continue;
        let a = this.position(o, camera);
        if (a.d < d) {
          d = a.d;
          pan = a.pan;
        }
      }
      const jet = layer === this.jet,
        v = 1 / (1 + (d / (jet ? 128 : 25)) ** 2);
      layer.g.gain.setTargetAtTime((jet ? 0.69 : 0.067) * v, t, 0.12);
      layer.p.pan.setTargetAtTime(pan, t, 0.07);
      layer.f.frequency.setTargetAtTime(
        jet ? 280 + v * 1800 : 113 + v * 46,
        t,
        0.14,
      );
      if (!jet)
        layer.src.frequency.setTargetAtTime(
          35 + v * 12 + Math.sin(t * 9) * 1.5,
          t,
          0.09,
        );
    }
  }
  position(o, camera) {
    let x = o.x - camera.position.x,
      z = o.z - camera.position.z,
      d = Math.hypot(x, z);
    let e = camera.matrixWorld.elements;
    return { d, pan: (x * e[0] + z * e[2]) / (1 + d) };
  }
  event(e, camera) {
    if (!this.on) return;
    const { d, pan } = this.position(e, camera),
      c = this.ctx,
      now = c.currentTime;
    if (d > 720 || now - (this.last[e.type] ?? -1) < 0.073) return;
    this.last[e.type] = now;
    const t = now + d / 550,
      gain = 0.91 / (1 + d / 110);
    const voice = (when, length, volume, hz, end, osc = false) => {
      const start = t + when,
        s = osc ? c.createOscillator() : c.createBufferSource();
      const g = c.createGain(),
        p = c.createStereoPanner(),
        f = c.createBiquadFilter();
      p.pan.value = pan;
      if (!osc) s.buffer = this.noise;
      const a = osc ? s.frequency : f.frequency;
      a.setValueAtTime(hz, start);
      a.exponentialRampToValueAtTime(end, start + length * 0.66);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume * gain, start + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, start + length);
      s.connect(f).connect(g).connect(p).connect(this.out);
      s.start(start);
      s.stop(start + length + 0.01);
    };
    if (e.type === "rifle") {
      voice(0, 0.16, 1.32, 7400, 980);
      voice(0.012, 0.24, 0.56, 211, 52, true);
      voice(0.06, 0.47, 0.39, 2160, 420);
    } else if (e.type === "reload") {
      voice(0, 0.11, 0.44, 4900, 1200);
      voice(0.09, 0.08, 0.51, 3200, 790);
    } else if (e.type === "burst") {
      for (let j = 0; j < 3; j++) voice(j * 0.083, 0.22, 0.42, 5100, 460);
    } else {
      let big = e.type !== "shot";
      voice(0, 0.31, 1.2, 4900, 300);
      voice(0.017, big ? 1.74 : 0.78, 0.53, big ? 94 : 142, 31, true);
      voice(0.04, big ? 2.95 : 1.33, 2.8, 540, 92);
      voice(0.32, 1.52, 0.61, 1250, 196);
      if (e.type === "collapse")
        for (let j = 0; j < 10; j++) voice(j * 0.074, 0.34, 0.65, 2400, 370);
    }
  }
}
