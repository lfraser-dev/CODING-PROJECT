'use strict';
// Every sound is synthesised live with WebAudio, so the game ships with no audio files.
const Sfx = {
  ctx: null, out: null, sfx: null, mus: null, verb: null, noiseBuf: null, organWave: null,
  muted: (() => { try { return localStorage.getItem('gf-muted') === '1'; } catch (e) { return false; } })(),
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination);
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.85; this.out.connect(comp);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.75; this.sfx.connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = (typeof Opts === 'undefined' || Opts.d.music) ? 0.3 : 0; this.mus.connect(this.out);
    const len = c.sampleRate;
    const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    const real = new Float32Array([0, 1, 0.75, 0.3, 0.5, 0.12, 0.22, 0, 0.14, 0, 0.06]);
    this.organWave = c.createPeriodicWave(real, new Float32Array(real.length));
    // a gritty bus for guns and blasts: soft-clip distortion into a low-shelf boost
    const ws = c.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.6) * 0.9; } ws.curve = curve; ws.oversample = '2x';
    const shelf = c.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 160; shelf.gain.value = 6;
    this.grit = c.createGain(); this.grit.gain.value = 0.85; this.grit.connect(ws); ws.connect(shelf); shelf.connect(this.sfx);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(2.8);
    const vg = c.createGain(); vg.gain.value = 0.32; this.verb.connect(vg); vg.connect(this.out);
    Music.start();
  },
  impulse(sec) {
    const c = this.ctx, len = (c.sampleRate * sec) | 0, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    return b;
  },
  setMusic(on) { if (this.mus) this.mus.gain.setTargetAtTime(on ? 0.3 : 0, this.ctx.currentTime, 0.1); },
  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('gf-muted', this.muted ? '1' : '0'); } catch (e) { /* private mode */ }
    if (this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
  },
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  },
  tone(f, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const os = c.createOscillator(); os.type = o.type || 'sine';
    const jit = o.jit ? 1 + (Math.random() - 0.5) * o.jit : 1; f *= jit; if (o.to) o.to *= jit;
    os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + (o.slide || dur));
    const g = c.createGain(); this.env(g, t, o.a || 0.005, o.vol || 0.3, dur);
    let node = os;
    if (o.filter) { const fl = c.createBiquadFilter(); fl.type = o.filter; fl.frequency.value = o.ff || 1000; fl.Q.value = o.q || 1; os.connect(fl); node = fl; }
    node.connect(g); g.connect(o.dest || this.sfx); if (o.verb) g.connect(this.verb);
    os.start(t); os.stop(t + dur + (o.a || 0.005) + 0.05);
  },
  noise(dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'lowpass';
    if (o.jit) { const k = 1 + (Math.random() - 0.5) * o.jit; o.f = (o.f || 1200) * k; if (o.to) o.to *= k; }
    f.frequency.setValueAtTime(o.f || 1200, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q || 0.7;
    const g = c.createGain(); this.env(g, t, o.a || 0.003, o.vol || 0.4, dur);
    s.connect(f); f.connect(g); g.connect(o.dest || this.sfx); if (o.verb) g.connect(this.verb);
    if (o.jit) s.playbackRate.value = 1 + (Math.random() - 0.5) * o.jit;
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1);
  },
  honk(big) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const base = big ? 230 : 350, dur = big ? 1.0 : 0.36;
    for (const det of [0, 9]) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * 0.78 + det, t);
      o.frequency.linearRampToValueAtTime(base * 1.12 + det, t + 0.05);
      o.frequency.linearRampToValueAtTime(base * 0.95 + det, t + dur * 0.7);
      o.frequency.linearRampToValueAtTime(base * 0.68, t + dur);
      const lfo = c.createOscillator(); lfo.frequency.value = big ? 8 : 15;
      const lg = c.createGain(); lg.gain.value = base * 0.035; lfo.connect(lg); lg.connect(o.frequency);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1050; f1.Q.value = 2.5;
      const f2 = c.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 2500; f2.gain.value = 12;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(big ? 1.0 : 0.7, t + 0.025);
      g.gain.setValueAtTime(big ? 0.85 : 0.55, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(this.sfx); if (big) g.connect(this.verb);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    }
    if (big) {
      this.tone(55, 1.6, { type: 'sawtooth', vol: 0.45, filter: 'lowpass', ff: 300, verb: true });
      this.noise(1.3, { f: 3000, to: 180, vol: 0.35, verb: true });
      [440, 554, 659, 880].forEach((f, i) => this.tone(f, 1.6, { type: 'triangle', vol: 0.06, delay: 0.05 * i, verb: true }));
    }
  },
  shot() { this.noise(0.16, { f: 3200, to: 300, vol: 0.38 }); this.tone(150, 0.16, { to: 40, vol: 0.5, type: 'triangle' }); this.tone(60, 0.18, { to: 30, vol: 0.4 }); this.noise(0.05, { type: 'highpass', f: 5000, vol: 0.15 }); },
  boom(s = 1) { this.noise(0.5 * s, { f: 1500, to: 70, vol: 0.55 * Math.min(1.4, s), verb: true }); this.tone(95, 0.45 * s, { to: 28, vol: 0.6 }); },
  pop() { this.noise(0.1, { f: 1800, to: 300, vol: 0.22 }); this.tone(130, 0.1, { to: 60, vol: 0.22 }); },
  chain() { this.tone(92, 0.24, { type: 'sawtooth', to: 150, vol: 0.22, filter: 'lowpass', ff: 1800 }); this.noise(0.2, { type: 'bandpass', f: 2600, q: 2, vol: 0.18 }); },
  slash() { this.noise(0.14, { type: 'bandpass', f: 1900, to: 600, q: 1.2, vol: 0.32 }); },
  squelch() { this.noise(0.26, { type: 'bandpass', f: 750, to: 170, q: 3, vol: 0.5 }); this.tone(210, 0.15, { to: 70, vol: 0.18, type: 'square', filter: 'lowpass', ff: 600 }); },
  hit() { this.noise(0.06, { f: 5000, to: 1500, vol: 0.22 }); this.tone(430, 0.06, { to: 200, type: 'square', vol: 0.08 }); },
  hurt() { this.tone(260, 0.3, { type: 'square', to: 80, vol: 0.28, filter: 'lowpass', ff: 1200 }); this.noise(0.2, { f: 900, vol: 0.3 }); this.honkSmall(); },
  honkSmall() { this.tone(300, 0.14, { type: 'sawtooth', to: 220, vol: 0.12, filter: 'bandpass', ff: 1100, q: 2 }); },
  jump() { this.noise(0.08, { type: 'bandpass', f: 900, to: 2000, q: 1, vol: 0.14 }); },
  flap() { this.noise(0.07, { type: 'bandpass', f: 1300, q: 1.5, vol: 0.3 }); this.noise(0.07, { type: 'bandpass', f: 1100, q: 1.5, vol: 0.25, delay: 0.08 }); },
  dash() { this.noise(0.22, { type: 'bandpass', f: 600, to: 3000, q: 1, vol: 0.32 }); },
  land() { this.noise(0.06, { f: 500, vol: 0.18 }); },
  step() { this.noise(0.03, { f: 700, vol: 0.06 }); },
  pickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.16, delay: i * 0.06, verb: true })); },
  bell() { [1, 2.76, 5.4, 8.9].forEach((m, i) => this.tone(294 * m, 2.6 / (i + 1), { vol: 0.2 / (i + 1), verb: true })); },
  enemyShot() { this.noise(0.1, { f: 2200, to: 600, vol: 0.16 }); this.tone(300, 0.08, { to: 120, type: 'square', vol: 0.06 }); },
  overheat() { this.noise(0.5, { type: 'highpass', f: 3000, vol: 0.2 }); this.tone(900, 0.3, { to: 300, type: 'square', vol: 0.07 }); },
  roar() {
    this.tone(70, 1.5, { type: 'sawtooth', to: 38, vol: 0.5, filter: 'lowpass', ff: 520, verb: true });
    this.tone(74, 1.5, { type: 'sawtooth', to: 36, vol: 0.4, filter: 'lowpass', ff: 400 });
    this.noise(1.4, { f: 650, to: 120, vol: 0.4, verb: true });
  },
  parry() { this.tone(1800, 0.25, { type: 'triangle', to: 1200, vol: 0.18, verb: true }); this.noise(0.08, { f: 6000, vol: 0.2 }); },
  gate() { this.tone(60, 0.6, { type: 'square', to: 40, vol: 0.26, filter: 'lowpass', ff: 400 }); this.noise(0.6, { f: 500, vol: 0.3, verb: true }); },
  squeak() { this.tone(1800, 0.08, { to: 2600, type: 'square', vol: 0.05 }); },
  coo() { this.tone(330, 0.25, { to: 250, vol: 0.12 }); this.tone(300, 0.25, { to: 240, vol: 0.1, delay: 0.25 }); },
  hiss() { this.noise(0.4, { type: 'highpass', f: 2500, vol: 0.16 }); },
  whirr() { this.tone(500, 0.4, { type: 'sawtooth', to: 1400, vol: 0.06, filter: 'lowpass', ff: 2000 }); },
  clank() { this.tone(1400, 0.12, { type: 'square', to: 900, vol: 0.08 }); this.tone(2300, 0.2, { type: 'triangle', vol: 0.07 }); this.noise(0.05, { f: 6000, vol: 0.15 }); },
  grunt() { this.tone(120, 0.35, { type: 'sawtooth', to: 80, vol: 0.18, filter: 'lowpass', ff: 600 }); },
  caw() { this.tone(900, 0.18, { type: 'sawtooth', to: 600, vol: 0.12, filter: 'bandpass', ff: 1400, q: 3 }); this.tone(850, 0.16, { type: 'sawtooth', to: 550, vol: 0.1, filter: 'bandpass', ff: 1400, q: 3, delay: 0.2 }); },
  quack() { this.tone(520, 0.1, { type: 'square', to: 380, vol: 0.07, filter: 'bandpass', ff: 1100, q: 2 }); },
  fuse() { this.noise(0.4, { type: 'highpass', f: 4000, vol: 0.15 }); this.tone(1200, 0.4, { type: 'square', to: 2400, vol: 0.05 }); },
  charge(k) { this.tone(200 + k * 900, 0.12, { type: 'sawtooth', vol: 0.04 + k * 0.04, filter: 'lowpass', ff: 2000 }); },
  zap(k) { this.noise(0.3, { type: 'bandpass', f: 3000, to: 600, q: 1, vol: 0.3 + k * 0.2 }); this.tone(1800, 0.35, { type: 'sawtooth', to: 120, vol: 0.15 + k * 0.1, verb: true }); },
  snipe() { this.noise(0.08, { type: 'highpass', f: 4000, vol: 0.5 }); this.noise(0.9, { f: 3000, to: 120, vol: 0.55, verb: true }); this.tone(1900, 0.12, { to: 300, type: 'square', vol: 0.12 }); this.tone(70, 0.4, { to: 28, vol: 0.6 }); },
  blunder() { this.noise(0.4, { f: 2500, to: 150, vol: 0.7, verb: true }); this.tone(100, 0.3, { to: 30, vol: 0.6, type: 'triangle' }); this.tone(45, 0.35, { to: 25, vol: 0.5 }); },
  flame() { this.noise(0.16, { type: 'bandpass', f: 900, q: 0.6, vol: 0.18 }); },
  rocket() { this.noise(0.5, { type: 'bandpass', f: 500, to: 2500, q: 0.8, vol: 0.3 }); this.tone(80, 0.3, { to: 50, vol: 0.3 }); },
  gat() { this.noise(0.07, { f: 3500, to: 500, vol: 0.24 }); this.tone(180, 0.06, { to: 50, vol: 0.2, type: 'triangle' }); },
  thunder() { this.noise(1.1, { f: 3000, to: 60, vol: 0.6, verb: true }); this.tone(60, 0.8, { to: 30, vol: 0.5, type: 'sawtooth', filter: 'lowpass', ff: 300 }); this.tone(2000, 0.15, { type: 'square', to: 300, vol: 0.1 }); },
  swing(kind, i) { if (kind === 'chainsword') { this.chain(); } else if (kind === 'hammer') { this.tone(70, 0.3, { type: 'sawtooth', to: 50, vol: 0.12, filter: 'lowpass', ff: 300 }); } },
  whoosh(heavy) { this.noise(heavy ? 0.3 : 0.16, { type: 'bandpass', f: heavy ? 500 : 1500, to: heavy ? 200 : 500, q: 1.2, vol: heavy ? 0.4 : 0.3 }); },
  grind() { this.noise(0.05, { type: 'bandpass', f: 2800, q: 2, vol: 0.18 }); this.tone(140, 0.05, { type: 'sawtooth', vol: 0.08 }); },
  meleeHit(heavy) { this.noise(heavy ? 0.25 : 0.1, { f: heavy ? 1500 : 4000, to: 200, vol: heavy ? 0.5 : 0.3 }); this.tone(heavy ? 90 : 180, heavy ? 0.3 : 0.12, { to: 40, vol: heavy ? 0.5 : 0.25 }); },
  fanfare() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.12, verb: true })); },
  pistol() { this.noise(0.08, { f: 4200, to: 600, vol: 0.28 }); this.tone(240, 0.08, { to: 70, vol: 0.28, type: 'triangle' }); },
  mortar() { this.tone(90, 0.3, { to: 40, vol: 0.55 }); this.noise(0.25, { f: 900, to: 200, vol: 0.4 }); this.tone(400, 0.15, { type: 'square', to: 200, vol: 0.05 }); },
  arbalest() { this.tone(320, 0.25, { type: 'triangle', to: 110, vol: 0.35 }); this.noise(0.12, { type: 'bandpass', f: 1500, q: 2, vol: 0.35 }); this.tone(70, 0.2, { to: 40, vol: 0.4 }); },
  hex() { this.tone(500, 0.3, { type: 'sawtooth', to: 200, vol: 0.06, filter: 'bandpass', ff: 900, q: 3, verb: true }); },
  chant() { [220, 233, 196].forEach((f, i) => this.tone(f, 0.6, { type: 'sawtooth', vol: 0.04, filter: 'lowpass', ff: 700, delay: i * 0.15, verb: true })); },
  sawShot() { this.tone(900, 0.3, { type: 'sawtooth', to: 1600, vol: 0.08, filter: 'bandpass', ff: 2000, q: 2 }); this.noise(0.15, { type: 'highpass', f: 3000, vol: 0.2 }); },
  sunShot() { this.tone(200, 0.6, { type: 'sawtooth', to: 60, vol: 0.3, filter: 'lowpass', ff: 1200, verb: true }); this.noise(0.5, { f: 3000, to: 200, vol: 0.4, verb: true }); this.tone(1200, 0.3, { type: 'sine', to: 300, vol: 0.15 }); },
  click() { this.tone(900, 0.04, { type: 'square', vol: 0.05 }); },
  // ---- layered, gritty weapon and impact sounds (these override the simpler versions above) ----
  crack(v = 0.3, f = 5200) { this.noise(0.035, { type: 'highpass', f, vol: v, jit: 0.2 }); },
  thump(f = 70, d = 0.3, v = 0.5) { this.tone(f, d, { to: f * 0.4, vol: v, jit: 0.12, dest: this.grit }); },
  shot() { const G = this.grit; this.crack(0.32); this.noise(0.18, { f: 3200, to: 260, vol: 0.4, jit: 0.25, dest: G }); this.thump(120, 0.18, 0.45); this.tone(60, 0.22, { to: 30, vol: 0.35, jit: 0.1 }); this.tone(2400, 0.03, { type: 'square', vol: 0.04, delay: 0.06, jit: 0.2 }); },
  pistol() { this.crack(0.26, 6000); this.noise(0.09, { f: 4200, to: 600, vol: 0.3, jit: 0.3, dest: this.grit }); this.thump(200, 0.09, 0.28); },
  gat() { this.crack(0.14, 6500); this.noise(0.06, { f: 3500, to: 500, vol: 0.24, jit: 0.35, dest: this.grit }); this.tone(170, 0.06, { to: 50, vol: 0.2, type: 'triangle', jit: 0.15 }); },
  blunder() { this.crack(0.4, 4000); this.noise(0.5, { f: 2600, to: 140, vol: 0.7, verb: true, jit: 0.15, dest: this.grit }); this.thump(90, 0.35, 0.7); this.tone(45, 0.4, { to: 25, vol: 0.5 }); this.noise(0.4, { type: 'bandpass', f: 600, q: 0.8, vol: 0.12, delay: 0.12 }); },
  boom(s = 1) { const k = Math.min(1.4, s); this.crack(0.3 * k, 3000); this.noise(0.55 * s, { f: 1800, to: 60, vol: 0.6 * k, verb: true, jit: 0.15, dest: this.grit }); this.tone(85, 0.5 * s, { to: 26, vol: 0.65 * k, jit: 0.1 }); this.tone(42, 0.7 * s, { to: 22, vol: 0.5 * k }); for (let i = 0; i < 4; i++) this.noise(0.04, { type: 'bandpass', f: 2500, q: 2, vol: 0.12 * k, delay: 0.08 + i * 0.06 + Math.random() * 0.04 }); },
  hit() { this.noise(0.05, { f: 5000, to: 1400, vol: 0.22, jit: 0.3 }); this.tone(420, 0.05, { to: 180, type: 'square', vol: 0.07, jit: 0.25 }); this.thump(140, 0.07, 0.18); },
  squelch() { this.noise(0.28, { type: 'bandpass', f: 760, to: 160, q: 3, vol: 0.5, jit: 0.25 }); this.tone(200, 0.15, { to: 60, vol: 0.18, type: 'square', filter: 'lowpass', ff: 600, jit: 0.2 }); this.noise(0.12, { type: 'bandpass', f: 1800, q: 4, vol: 0.12, delay: 0.05, jit: 0.3 }); },
  meleeHit(heavy) { this.crack(heavy ? 0.35 : 0.22, heavy ? 3500 : 5500); this.noise(heavy ? 0.28 : 0.11, { f: heavy ? 1500 : 4000, to: 200, vol: heavy ? 0.5 : 0.3, jit: 0.2, dest: this.grit }); this.thump(heavy ? 80 : 170, heavy ? 0.32 : 0.12, heavy ? 0.6 : 0.3); if (heavy) this.tone(1300, 0.4, { type: 'triangle', to: 900, vol: 0.06, verb: true, jit: 0.15 }); },
  clank() { this.tone(1400, 0.12, { type: 'square', to: 900, vol: 0.08, jit: 0.15 }); this.tone(2300, 0.25, { type: 'triangle', vol: 0.07, jit: 0.1, verb: true }); this.noise(0.05, { f: 6000, vol: 0.15 }); },
  rocket() { this.noise(0.55, { type: 'bandpass', f: 500, to: 2600, q: 0.8, vol: 0.32, jit: 0.15, dest: this.grit }); this.thump(80, 0.3, 0.32); },
  mortar() { this.thump(90, 0.32, 0.6); this.noise(0.25, { f: 900, to: 200, vol: 0.42, dest: this.grit }); this.tone(400, 0.15, { type: 'square', to: 200, vol: 0.05 }); },
  pickup() { [660, 880, 1320, 1760].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.12, delay: i * 0.05, verb: true })); this.tone(330, 0.6, { type: 'sine', vol: 0.08, verb: true }); },
  land() { this.noise(0.07, { f: 500, vol: 0.2, jit: 0.3 }); this.tone(90, 0.08, { to: 50, vol: 0.12 }); },
  step() { this.noise(0.03, { f: 700, vol: 0.06, jit: 0.4 }); this.tone(1800, 0.02, { type: 'square', vol: 0.012, jit: 0.3 }); },
  sting() { [293.7, 349.2, 440, 587.3].forEach((f) => this.tone(f, 2.5, { type: 'sawtooth', vol: 0.05, filter: 'lowpass', ff: 1600, verb: true })); },
};

// The score: an organ, a formant choir, war drums, bells and a Dies Irae melody, scheduled ahead of time.
// Three layers fade with the action (explore -> combat -> boss), and each act plays in its own key.
const Music = {
  on: false, step: 0, next: 0, intensity: 0, target: 0, boss: false, timer: null, key: 0, wasBoss: false,
  // chord roots relative to D minor, as [root, third, fifth, seventh/extra]
  prog: [[50, 53, 57, 62], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]], // Dm Bb Gm A
  progB: [[50, 53, 57, 62], [48, 51, 55, 60], [46, 50, 53, 58], [45, 49, 52, 57], [50, 53, 57, 62], [51, 55, 58, 63], [49, 52, 56, 61], [45, 49, 52, 57]], // Dm Cm Bb A Dm Eb C#dim A
  diesIrae: [65, 64, 65, 62, 64, 60, 62, 62], // F E F D E C D D
  actKeys: [0, -2, 2, 3, -1], // D, C, E, F, C#
  setLevel(i) { this.key = this.actKeys[Math.min(4, Math.floor(i / 6))] || 0; },
  start() {
    if (this.on || !Sfx.ctx) return;
    this.on = true; this.next = Sfx.ctx.currentTime + 0.15;
    this.timer = setInterval(() => this.schedule(), 90);
  },
  mtof(m) { return 440 * Math.pow(2, (m + this.key - 69) / 12); },
  schedule() {
    const c = Sfx.ctx; if (!c) return;
    this.intensity = lerp(this.intensity, this.boss ? 1 : this.target, 0.06);
    if (this.boss && !this.wasBoss) { this.step = 0; this.swell(c.currentTime + 0.05, 2.5, 0.12); }
    this.wasBoss = this.boss;
    const bpm = this.boss ? 132 : 88, beat = 60 / bpm / 2; // eighth notes
    while (this.next < c.currentTime + 0.35) {
      const s = this.step, t = this.next, bar = Math.floor(s / 8), prog = this.boss ? this.progB : this.prog;
      const ch = prog[bar % prog.length], I = this.intensity;
      // ---- pad: organ + choir, every bar ----
      if (s % 8 === 0) {
        const d = beat * 8;
        for (const m of ch.slice(0, 3)) this.organ(this.mtof(m), t, d, 0.04);
        this.organ(this.mtof(ch[0] - 12), t, d, 0.06); this.organ(this.mtof(ch[0] - 24), t, d, 0.05 + I * 0.03);
        for (const m of [ch[0] + 12, ch[1] + 12, ch[2] + 12]) this.choir(this.mtof(m), t, d, 0.022 + I * 0.012, 'a');
        if (bar % 4 === 0) this.bell(this.mtof(ch[0] + 12), t, 0.06 + (this.boss ? 0.04 : 0));
        if (bar % 8 === 7 && I > 0.3) this.swell(t + d * 0.5, d * 0.5, 0.06 * I);
      }
      // ---- combat layer: war drums, bass pulse, snare ----
      if (I > 0.08) {
        const kick = this.boss ? [0, 3, 4, 6] : [0, 4], snr = this.boss ? [2, 6] : [4];
        if (kick.includes(s % 8)) this.drum(t, 0.5 * I, 1);
        if (snr.includes(s % 8)) this.snare(t, 0.14 * I);
        if (s % 2 === 0) this.bass(this.mtof(ch[0] - 24), t, beat * 1.6, 0.09 * I);
        if (bar % 4 === 3 && s % 8 >= 4) this.tom(t, 0.3 * I, 1.4 - (s % 8 - 4) * 0.15); // fill
      }
      // ---- boss / high intensity: the choir sings Dies Irae ----
      if ((this.boss || I > 0.7) && s % 2 === 0) {
        const n = this.diesIrae[(s >> 1) % 8], rest = this.boss ? false : bar % 2 === 1;
        if (!rest) this.choir(this.mtof(n), t, beat * 1.9, this.boss ? 0.05 : 0.03, 'o');
      }
      if (this.boss && s % 16 === 0) this.timpaniRoll(t, beat * 4, 0.12);
      this.next += beat; this.step++;
    }
  },
  organ(f, t, d, v) {
    const c = Sfx.ctx, o = c.createOscillator(); o.setPeriodicWave(Sfx.organWave); o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.3);
    g.gain.setValueAtTime(v, t + d - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.2);
    o.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb); o.start(t); o.stop(t + d + 0.3);
  },
  choir(f, t, d, v, vowel) { // detuned saws through two formant filters: "aah" or "ooh"
    const c = Sfx.ctx, g = c.createGain(), [f1, f2] = vowel === 'o' ? [450, 800] : [730, 1090];
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.35, d * 0.3)); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.15);
    const b1 = c.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.value = f1; b1.Q.value = 6;
    const b2 = c.createBiquadFilter(); b2.type = 'bandpass'; b2.frequency.value = f2; b2.Q.value = 8;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5 + Math.random(); lg.gain.value = f * 0.006; lfo.connect(lg); // vibrato
    for (const det of [-9, 0, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; lg.connect(o.frequency); o.connect(b1); o.connect(b2); o.start(t); o.stop(t + d + 0.2); }
    lfo.start(t); lfo.stop(t + d + 0.2);
    b1.connect(g); b2.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb);
  },
  bell(f, t, v) { // inharmonic partials, long decay
    const c = Sfx.ctx;
    [[1, 1], [2.76, 0.5], [5.4, 0.3], [8.93, 0.15], [0.5, 0.4]].forEach(([m, a]) => {
      const o = c.createOscillator(); o.frequency.value = f * m; const g = c.createGain(); g.gain.setValueAtTime(v * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2 / Math.sqrt(m));
      o.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb); o.start(t); o.stop(t + 3.5);
    });
  },
  bass(f, t, d, v) {
    const c = Sfx.ctx, o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(600, t); fl.frequency.exponentialRampToValueAtTime(140, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(fl); fl.connect(g); g.connect(Sfx.mus); o.start(t); o.stop(t + d + 0.05);
  },
  drum(t, v, p) { // a war drum: pitched body + skin slap
    const c = Sfx.ctx, o = c.createOscillator();
    o.frequency.setValueAtTime(120 * p, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.3);
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb); o.start(t); o.stop(t + 0.55);
    const s = c.createBufferSource(); s.buffer = Sfx.noiseBuf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g2 = c.createGain(); g2.gain.setValueAtTime(v * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    s.connect(f); f.connect(g2); g2.connect(Sfx.mus); s.start(t, Math.random() * 0.5); s.stop(t + 0.1);
  },
  tom(t, v, p) { this.drum(t, v, p * 1.6); },
  snare(t, v) {
    const c = Sfx.ctx, s = c.createBufferSource(); s.buffer = Sfx.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    s.connect(f); f.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb); s.start(t, Math.random() * 0.5); s.stop(t + 0.22);
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    const g2 = c.createGain(); g2.gain.setValueAtTime(v * 0.8, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(g2); g2.connect(Sfx.mus); o.start(t); o.stop(t + 0.12);
  },
  swell(t, d, v) { // a cymbal swell into the next section
    const c = Sfx.ctx, s = c.createBufferSource(); s.buffer = Sfx.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5000;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6);
    s.connect(f); f.connect(g); g.connect(Sfx.mus); g.connect(Sfx.verb); s.start(t); s.stop(t + d + 0.7);
  },
  timpaniRoll(t, d, v) { for (let k = 0; k < 10; k++) this.drum(t + (k / 10) * d, v * (0.4 + (k / 10) * 0.8), 0.7); },
};
