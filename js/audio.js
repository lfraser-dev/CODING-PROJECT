'use strict';
// All sound is made on the fly with WebAudio. No files.
const SFX = (() => {
  let ac = null, master, engOsc, engOsc2, engGain, engFilt, noiseBuf;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = .45; master.connect(ac.destination);
    engFilt = ac.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 500;
    engGain = ac.createGain(); engGain.gain.value = 0;
    engOsc = ac.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 50;
    engOsc2 = ac.createOscillator(); engOsc2.type = 'square'; engOsc2.frequency.value = 25;
    engOsc.connect(engFilt); engOsc2.connect(engFilt); engFilt.connect(engGain); engGain.connect(master);
    engOsc.start(); engOsc2.start();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f, dur, type = 'square', vol = .12, f2 = null, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol = .3, freq = 900, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
  }
  return {
    init,
    engine(speed, on) {
      if (!ac) return;
      const t = ac.currentTime, k = Math.min(1, Math.abs(speed) / 45);
      engOsc.frequency.setTargetAtTime(48 + k * 110, t, .05);
      engOsc2.frequency.setTargetAtTime(24 + k * 55, t, .05);
      engFilt.frequency.setTargetAtTime(350 + k * 1200, t, .05);
      engGain.gain.setTargetAtTime(on ? .05 + k * .05 : 0, t, .08);
    },
    beep() { tone(520, .15, 'square', .1); },
    go() { tone(880, .35, 'square', .12); tone(1320, .35, 'square', .06, null, .05); },
    pick() { tone(660, .08, 'triangle', .15); tone(990, .12, 'triangle', .12, null, .06); },
    hover() { tone(1200, .03, 'triangle', .04); },
    place() { tone(220, .12, 'square', .1, 440); noise(.1, .1, 2000); },
    nope() { tone(160, .15, 'sawtooth', .08, 110); },
    boom() { noise(.7, .5, 1400); tone(120, .5, 'sine', .3, 40); },
    zap() { tone(1800, .25, 'sawtooth', .1, 200); noise(.4, .35, 2500); },
    fall() { tone(700, .9, 'triangle', .12, 90); },
    cannon() { noise(.25, .25, 700); tone(90, .2, 'sine', .2, 50); },
    crash(k) { noise(.25 + k * .3, .15 + k * .35, 600 + k * 1400); tone(90, .2, 'sine', .15 * k, 45); },
    spring() { tone(200, .35, 'sine', .2, 900); tone(400, .2, 'triangle', .08, 1200, .05); },
    bump() { tone(300, .12, 'sine', .15, 600); },
    finish() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'square', .09, null, i * .08)); },
    tick() { tone(1500, .03, 'square', .04); },
    pistol() { noise(.08, .25, 2600); tone(220, .06, 'square', .06, 90); },
    sniper() { noise(.25, .4, 1800); tone(120, .3, 'sawtooth', .1, 40); },
    shotgun() { noise(.3, .45, 1200); tone(90, .25, 'square', .1, 40); },
    grenade() { tone(260, .12, 'sine', .14, 120); noise(.06, .12, 900); },
    rpg() { noise(.7, .35, 900); tone(160, .5, 'sawtooth', .08, 60); },
    magnum() { noise(.18, .5, 1500); tone(90, .3, 'square', .12, 40); },
    taser() { tone(1800, .25, 'sawtooth', .05, 2400); noise(.2, .12, 5000); },
    zap() { tone(2200, .2, 'sawtooth', .06, 300); noise(.25, .2, 6000); },
    flare() { noise(.4, .25, 2200); tone(500, .3, 'triangle', .05, 900); },
    net() { noise(.2, .2, 700); tone(200, .2, 'sine', .08, 120); },
    sticky() { tone(300, .08, 'square', .08, 200); noise(.08, .15, 1200); },
    btIn() { tone(220, .6, 'sine', .12, 70); noise(.5, .08, 400); },
    btOut() { tone(90, .4, 'sine', .1, 260); },
    boing() { tone(180, .3, 'sine', .14, 520); tone(90, .25, 'triangle', .08, 260); },
    coin() { tone(988, .08, 'square', .08); tone(1319, .25, 'square', .07, null, .07); },
    gun() { noise(.05, .12, 3000); tone(140, .04, 'square', .05, 80); },
    splat() { noise(.12, .12, 900); tone(300, .1, 'sine', .08, 120); },
    harpoon() { tone(900, .3, 'sawtooth', .07, 180); noise(.2, .1, 1800); },
    claw() { tone(140, .5, 'sawtooth', .07, 70); noise(.2, .15, 1500, .3); },
    cryo() { tone(2400, .35, 'sine', .07, 600); noise(.3, .15, 7000); },
    mortar() { noise(.35, .35, 700); tone(70, .35, 'sine', .25, 35); },
    pop() { noise(.3, .35, 2400); tone(500, .3, 'sine', .1, 60); },
    launch() { noise(.6, .4, 1600); tone(80, .6, 'sine', .35, 30); tone(300, .5, 'triangle', .08, 1400, .05); },
    horn(style) {
      if (style === 6) [659, 784, 880, 784, 659, 523].forEach((f, i) => tone(f, .16, 'triangle', .1, null, i * .16)); // ice cream van chime
      else { tone(392, .35, 'square', .07); tone(494, .35, 'square', .06); }
    },
  };
})();
