'use strict';
// All sound is made on the fly with WebAudio. No files.
// Buses: sfx, engine, crowd and music all run into one compressor so loud moments stay punchy without clipping.
// M toggles the music, N mutes everything. Both are remembered.
const SFX = (() => {
  let ac = null, master, comp, sfxBus, engBus, crowdBus, musicBus, noiseBuf, crunchCurve;
  const E = {};            // engine nodes
  // recorded sounds (in /audio): loaded once, and the made-up versions fill in until they arrive or if they can't load
  // the steady stretch of each engine recording (their first half-second dips, which made the engine pulse every loop)
  const BUF = {}, LOOPS = { engine_low: [.55, 3.778, .01, false], engine_high: [.5, 3.05, .3, true] };   // [start, end, cross-fade, equal-power]: the low loop's ends were matched so its waveform lines up
  // cut that stretch out and cross-fade its end into its start, so it repeats with no pulse and no click
  function seamless(b, [a0, a1, xf, pow]) {
    const sr = b.sampleRate, A = Math.floor(a0 * sr), B = Math.min(b.length, Math.floor(a1 * sr)), X = Math.max(1, Math.floor(xf * sr)), n = pow ? B - A - X : B - A;
    const out = ac.createBuffer(b.numberOfChannels, n, sr);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const src = b.getChannelData(c), dst = out.getChannelData(c);
      for (let i = 0; i < n; i++) dst[i] = src[A + i];
      for (let i = 0; i < X; i++) { const u = i / X; dst[i] = pow ? src[A + i] * Math.sqrt(u) + src[B - X + i] * Math.sqrt(1 - u) : src[A + i] * u + src[B + i] * (1 - u); }
    }
    return out;
  }
  function loadSamples() {
    const v = (window.BUILD || '1');
    for (const name of ['engine_low', 'engine_high', 'crash', 'horn', 'horn_long', 'rev']) {
      fetch('audio/' + name + '.mp3?v=' + v).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
        .then(a => new Promise((res, rej) => ac.decodeAudioData(a, res, rej)))
        .then(b => { BUF[name] = LOOPS[name] ? seamless(b, LOOPS[name]) : b; if (name.startsWith('engine')) startSampleEngine(); })
        .catch(() => { /* keep the synth */ });
    }
  }
  function play(name, vol = 1, rate = 1, delay = 0, bus = sfxBus) {
    if (!ac || !BUF[name]) return false;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF[name]; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(bus); s.start(now() + delay); return true;
  }
  // the recorded engine: a low and a high loop, pitched with the revs and crossfaded between
  function startSampleEngine() {
    if (E.smp || !BUF.engine_low || !BUF.engine_high) return;
    E.smp = {};
    E.smpF = ac.createBiquadFilter(); E.smpF.type = 'lowpass'; E.smpF.frequency.value = 3000; E.smpF.Q.value = .7;
    E.smpOut = ac.createGain(); E.smpOut.gain.value = 0; E.smpF.connect(E.smpOut); E.smpOut.connect(engBus);
    for (const name of ['engine_low', 'engine_high']) {
      const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = BUF[name]; src.loop = true;
      g.gain.value = 0; src.connect(g); g.connect(E.smpF); src.start(now());
      E.smp[name] = { src, g };
    }
  }
  const C = {};            // crowd nodes
  const prefs = (() => { try { return JSON.parse(localStorage.getItem('rw-sound') || '{}'); } catch (e) { return {}; } })();
  let musicOn = prefs.music !== false, allOn = prefs.all !== false;
  const save = () => { try { localStorage.setItem('rw-sound', JSON.stringify({ music: musicOn, all: allOn })); } catch (e) { /* ignore */ } };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2;
    master = ac.createGain(); master.gain.value = allOn ? .8 : 0;
    comp.connect(master); master.connect(ac.destination);
    const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(comp); return g; };
    sfxBus = bus(.75); engBus = bus(.5); crowdBus = bus(.5); musicBus = bus(musicOn ? .5 : 0);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crunchCurve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; crunchCurve[i] = Math.tanh(x * 3.5); }
    buildEngine(); buildCrowd(); loadSamples();
  }
  const now = () => ac.currentTime;
  function loopNoise(dest) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(dest); s.start(); return s; }

  // ---- the engine: a growly multi-oscillator motor with gears, plus tyre squeal and wind ----
  function buildEngine() {
    E.out = ac.createGain(); E.out.gain.value = 0; E.out.connect(engBus);
    E.filt = ac.createBiquadFilter(); E.filt.type = 'lowpass'; E.filt.frequency.value = 600; E.filt.Q.value = 3;
    E.shape = ac.createWaveShaper(); E.shape.curve = crunchCurve;
    E.pulse = ac.createGain(); E.pulse.gain.value = .6;           // the firing pulses: amplitude wobble at cylinder rate
    E.shape.connect(E.filt); E.filt.connect(E.pulse); E.pulse.connect(E.out);
    E.oscs = [['sawtooth', 1, .35], ['sawtooth', 1.007, .3], ['square', .5, .25], ['sine', .25, .5]].map(([type, mul, vol]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = 40 * mul; g.gain.value = vol;
      o.connect(g); g.connect(E.shape); o.start(); return { o, mul };
    });
    E.lfo = ac.createOscillator(); E.lfo.type = 'sine'; E.lfo.frequency.value = 20;
    E.lfoAmt = ac.createGain(); E.lfoAmt.gain.value = .35; E.lfo.connect(E.lfoAmt); E.lfoAmt.connect(E.pulse.gain); E.lfo.start();
    // tyres: band-passed noise
    E.skidF = ac.createBiquadFilter(); E.skidF.type = 'bandpass'; E.skidF.frequency.value = 1400; E.skidF.Q.value = 6;
    E.skid = ac.createGain(); E.skid.gain.value = 0; E.skidF.connect(E.skid); E.skid.connect(engBus); loopNoise(E.skidF);
    // wind at speed
    E.windF = ac.createBiquadFilter(); E.windF.type = 'bandpass'; E.windF.frequency.value = 500; E.windF.Q.value = .7;
    E.wind = ac.createGain(); E.wind.gain.value = 0; E.windF.connect(E.wind); E.wind.connect(engBus); loopNoise(E.windF);
    E.gear = 0; E.shiftT = 0;
  }
  // every car has its own voice: pitch, gearing, how much raw growl and V8 lope, brightness, crackles on lift-off and a turbo
  const VOICES = [
    { pitch: 1.0, growl: .3, bright: 1.0, lope: .35, gears: [0, 11, 20, 29, 38, 47, 99], pops: .15, turbo: 0 },        // GT Coupe: a smooth straight-six
    { pitch: .74, growl: .8, bright: .65, lope: .75, gears: [0, 14, 26, 38, 50, 99], pops: .45, turbo: 0 },            // Muscle: a big lumpy V8
    { pitch: 1.12, growl: .5, bright: 1.1, lope: .55, gears: [0, 10, 18, 27, 36, 45, 99], pops: .3, turbo: 0 },        // Buggy: a rattly flat-four
    { pitch: .93, growl: .15, bright: .75, lope: .18, gears: [0, 12, 22, 33, 44, 99], pops: 0, turbo: .25 },           // Saloon: quiet and refined
    { pitch: 1.32, growl: .22, bright: 1.55, lope: .12, gears: [0, 9, 17, 25, 33, 41, 49, 99], pops: .35, turbo: 0 },  // Hypercar: a screaming V12
    { pitch: 1.16, growl: .38, bright: 1.3, lope: .28, gears: [0, 11, 20, 29, 38, 47, 99], pops: .7, turbo: .6 },      // Supercar: twin-turbo V8, crackly
    { pitch: 1.07, growl: .42, bright: 1.18, lope: .48, gears: [0, 10, 18, 26, 34, 43, 99], pops: 1, turbo: 1 },       // Rally: anti-lag bangs and turbo whoosh
    { pitch: 1.06, growl: .26, bright: 1.12, lope: .3, gears: [0, 11, 20, 29, 38, 47, 99], pops: .25, turbo: .15 },    // Touring: a high-revving four
    { pitch: .58, growl: 1, bright: .55, lope: .9, gears: [0, 9, 18, 28, 40, 99], pops: .6, turbo: .3 },                // Monster Truck: a huge rumbling big-block
    { pitch: .86, growl: .1, bright: .7, lope: .1, gears: [0, 13, 25, 37, 49, 99], pops: 0, turbo: .1 },               // Stretch Limo: a silky, hushed V12
    { pitch: .64, growl: .9, bright: .6, lope: .6, gears: [0, 8, 16, 25, 35, 46, 99], pops: .5, turbo: .9 },           // Battle Wagon: a clattery turbo diesel
  ];
  let VO = VOICES[0], lastTh = 0, lastRpm = 0;
  // a bang or two out of the exhaust: short bursts of filtered noise with a low thump
  function crackle(k) {
    const n = 1 + Math.floor(Math.random() * 3 * k + k);
    for (let i = 0; i < n; i++) { const d = i * (.05 + Math.random() * .09) + Math.random() * .04;
      noise(.05 + Math.random() * .05, (.14 + Math.random() * .12) * Math.min(1, k + .3), 700 + Math.random() * 1600, d, 'bandpass', 1.4, engBus, 200);
      noise(.08, .16 * Math.min(1, k + .3), 260, d, 'lowpass', 1, engBus, 60); }
  }
  function engine(speed, on, throttle = 1, slip = 0, style = 0) {
    if (!ac) return;
    VO = VOICES[style] || VOICES[0]; const GEARS = VO.gears;
    const t = now(), v = Math.abs(speed);
    let g = 0; while (v > GEARS[g + 1] && g < GEARS.length - 2) g++;
    const th = Math.max(0, Math.min(1, throttle));
    if (g !== E.gear) { if (g > E.gear && on >= 1 && th > .7 && Math.random() < VO.pops) crackle(.4); E.gear = g; }   // a pop on a hard upshift
    const f = Math.min(1, (v - GEARS[g]) / (GEARS[g + 1] - GEARS[g])), rpm = (g === 0 ? .18 : .42) + f * (g === 0 ? .82 : .58);
    // lifting off at high revs: crackles, and the turbo's blow-off valve
    if (on >= 1 && lastTh > .6 && th < .15 && lastRpm > .6) {
      if (Math.random() < VO.pops) crackle(VO.pops);
      if (VO.turbo) noise(.35, .09 * VO.turbo, 3800, .02, 'highpass', .8, engBus, 1800);
    }
    lastTh = th; lastRpm = rpm;
    const dip = VO.pitch;
    const base = (34 + rpm * 120) * dip;
    for (const { o, mul } of E.oscs) o.frequency.setTargetAtTime(base * mul, t, .09);
    E.lfo.frequency.setTargetAtTime(base * .5 * (VO.lope > .6 ? .5 : 1), t, .03);
    E.lfoAmt.gain.setTargetAtTime(VO.lope, t, .1);
    E.filt.frequency.setTargetAtTime((380 + rpm * 900 + th * 1300) * VO.bright, t, .05);
    if (!E.turbo) { E.turbo = ac.createOscillator(); E.turbo.type = 'sine'; E.turboG = ac.createGain(); E.turboG.gain.value = 0; E.turbo.connect(E.turboG); E.turboG.connect(engBus); E.turbo.start(); }
    E.turbo.frequency.setTargetAtTime(2200 + rpm * 3600, t, .15);
    E.turboG.gain.setTargetAtTime(on >= 1 ? VO.turbo * th * Math.max(0, rpm - .35) * .045 : 0, t, .12);
    const loud = on ? (.12 + rpm * .1) * (.55 + th * .45) * Math.min(1, on) : 0;
    if (E.smp) { // recorded engine on top, the synth underneath just for a bit of growl
      const hi = Math.max(0, Math.min(1, (rpm - .5) / .4)), hs = hi * hi * (3 - 2 * hi);
      E.smp.engine_low.src.playbackRate.setTargetAtTime((.62 + rpm * .75) * dip, t, .09);
      E.smp.engine_high.src.playbackRate.setTargetAtTime((.55 + rpm * .6) * dip, t, .09);
      E.smp.engine_low.g.gain.setTargetAtTime(1 - hs * .85, t, .08);
      E.smp.engine_high.g.gain.setTargetAtTime(hs * .9, t, .08);
      E.smpF.frequency.setTargetAtTime((1400 + th * 3500 + rpm * 1500) * VO.bright, t, .06);
      E.smpOut.gain.setTargetAtTime(on ? (.55 + rpm * .35) * (.6 + th * .4) * Math.min(1, on) * (1.05 - VO.growl * .3) : 0, t, .06);
      E.out.gain.setTargetAtTime(loud * VO.growl, t, .06);
    } else E.out.gain.setTargetAtTime(loud, t, .06);
    E.skid.gain.setTargetAtTime(on ? Math.min(.35, slip * .4) : 0, t, .05);
    E.skidF.frequency.setTargetAtTime(1100 + slip * 700 + Math.random() * 200, t, .05);
    E.wind.gain.setTargetAtTime(on ? Math.max(0, (v - 15) / 40) * .18 : 0, t, .2);
    E.windF.frequency.setTargetAtTime(300 + v * 12, t, .2);
  }

  // ---- other cars' engines: the three nearest get a voice each, by distance and speed ----
  const OTH = [];
  function others(list) { // list: [{d (metres), v (m/s), closing (m/s)}], nearest first
    if (!ac || !BUF.engine_low) return;
    while (OTH.length < 3) {
      const src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
      src.buffer = BUF.engine_low; src.loop = true;
      f.type = 'lowpass'; f.frequency.value = 1800; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(engBus); src.start(now(), OTH.length * .9);
      OTH.push({ src, g, f });
    }
    const t = now();
    OTH.forEach((o, i) => {
      const c = list[i];
      if (!c) { o.g.gain.setTargetAtTime(0, t, .2); return; }
      const k = Math.max(0, 1 - c.d / 70), dop = 1 + Math.max(-.15, Math.min(.15, c.closing / 120));
      o.src.playbackRate.setTargetAtTime((.6 + Math.min(1, c.v / 45) * .8) * dop * (VOICES[c.style || 0] || VOICES[0]).pitch, t, .08);
      o.g.gain.setTargetAtTime(k * k * .35, t, .1);
      o.f.frequency.setTargetAtTime(700 + k * 2200, t, .1);
    });
  }
  // scraping along a rail or a wall: a gritty metal grind while you're touching it
  const SC = {};
  function scrape(k) {
    if (!ac) return;
    if (!SC.g) {
      SC.f = ac.createBiquadFilter(); SC.f.type = 'bandpass'; SC.f.frequency.value = 2400; SC.f.Q.value = 3;
      SC.g = ac.createGain(); SC.g.gain.value = 0; SC.f.connect(SC.g); SC.g.connect(sfxBus); loopNoise(SC.f);
    }
    const t = now(); SC.g.gain.setTargetAtTime(Math.min(.3, k * .3), t, .04); SC.f.frequency.setTargetAtTime(1800 + Math.random() * 1500, t, .03);
  }

  // ---- the crowd: a murmur you hear near the grandstands that swells into cheers ----
  function buildCrowd() {
    C.f = ac.createBiquadFilter(); C.f.type = 'bandpass'; C.f.frequency.value = 900; C.f.Q.value = .8;
    C.f2 = ac.createBiquadFilter(); C.f2.type = 'peaking'; C.f2.frequency.value = 2400; C.f2.gain.value = 6;
    C.g = ac.createGain(); C.g.gain.value = 0;
    C.wob = ac.createGain(); C.wob.gain.value = .7;
    const lfo = ac.createOscillator(); lfo.frequency.value = 3.3; const la = ac.createGain(); la.gain.value = .3; lfo.connect(la); la.connect(C.wob.gain); lfo.start();
    loopNoise(C.f); C.f.connect(C.f2); C.f2.connect(C.wob); C.wob.connect(C.g); C.g.connect(crowdBus);
    C.lastWhistle = 0;
  }
  function crowd(near, hype) { // near 0..1 (how close the nearest stand is), hype 0..1 (cars going past)
    if (!ac) return;
    const t = now(), v = near * (.12 + hype * .5);
    C.g.gain.setTargetAtTime(v, t, .25);
    C.f.frequency.setTargetAtTime(800 + hype * 600, t, .3);
  }
  function whistle(k) {
    const t = now(), o = ac.createOscillator(), g = ac.createGain(), f = 1800 + Math.random() * 600;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.35, t + .15); o.frequency.linearRampToValueAtTime(f * .9, t + .45);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06 * k, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .5);
    o.connect(g); g.connect(crowdBus); o.start(t); o.stop(t + .55);
  }

  // ---- little building blocks for one-shot sounds ----
  function tone(f, dur, type = 'square', vol = .12, f2 = null, delay = 0, bus = sfxBus) {
    if (!ac) return;
    const t = now() + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol = .3, freq = 900, delay = 0, type = 'lowpass', q = 1, bus = sfxBus, endF = 80) {
    if (!ac) return;
    const t = now() + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loopStart = Math.random(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(endF, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  // a hit of metal: a few short inharmonic rings
  function clank(k, delay = 0) { for (const m of [1, 1.47, 2.09, 2.76]) tone((300 + Math.random() * 250) * m, .08 + k * .12, 'triangle', .05 * k, null, delay + Math.random() * .01); }
  // bits of debris skittering away
  function rattle(k, n) { for (let i = 0; i < n; i++) noise(.03 + Math.random() * .04, .1 * k, 2500 + Math.random() * 3000, .05 + i * (.04 + Math.random() * .05), 'bandpass', 3, sfxBus, 1200); }
  function thump(k, delay = 0) { tone(110, .22 + k * .2, 'sine', .4 * k, 38, delay); }

  // ---- music: a short loop played by a little synth band, scheduled ahead ----
  const BPM = 124, STEP16 = 60 / BPM / 4;
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am F C G
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let mus = { mode: 'off', next: 0, step: 0, timer: null };
  function voice(f, t, dur, type, vol, cut = 2000) {
    const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + .02);
  }
  function drum(kind, t, vol) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + .3); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800; f.Q.value = kind === 'h' ? .7 : 1.2;
    const d = kind === 'h' ? .05 : .16; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(musicBus); s.start(t, Math.random()); s.stop(t + d + .02);
  }
  function schedule() {
    if (!ac || mus.mode === 'off') return;
    while (mus.next < now() + .15) {
      const t = mus.next, s = mus.step, bar = (s >> 4) % 4, i = s % 16, ch = CHORDS[bar], race = mus.mode === 'race';
      if (i % 2 === 0) voice(mtof(ch[0] - 24 + (i % 8 === 6 ? 12 : 0)), t, STEP16 * 1.8, race ? 'sawtooth' : 'triangle', race ? .16 : .17, race ? 700 : 600);   // bass
      if (race) {
        if (i % 4 === 0) drum('k', t, .5);
        if (i === 4 || i === 12) drum('s', t, .22);
        drum('h', t, i % 2 ? .05 : .08);
        voice(mtof(ch[[0, 1, 2, 1][i % 4]] + 12 + (i >= 8 ? 12 : 0)), t, STEP16 * .9, 'square', .035, 2600);                    // arpeggio
      } else if (i % 4 === 0) voice(mtof(ch[(i / 4) % 3] + 12), t, STEP16 * 3.5, 'triangle', .09, 1800);
      if (i === 0) for (const n of ch) voice(mtof(n), t, STEP16 * 15, 'triangle', race ? .025 : .05, 1200);                          // pad
      mus.next += STEP16; mus.step++;
    }
  }
  function music(mode) {
    if (!ac || mode === mus.mode) return;
    mus.mode = mode;
    if (mode === 'off') { clearInterval(mus.timer); mus.timer = null; return; }
    if (!mus.timer) { mus.next = now() + .05; mus.timer = setInterval(schedule, 30); }
  }

  // a sound out in the world: quieter (and duller) the further away it is, and arriving a touch late over long distances
  function far(d, fn) { if (!ac || d > 260) return; const k = Math.max(0, 1 - d / 260), delay = Math.min(.5, d / 340); fn(k * k, delay); }
  const HORN_RATE = [1, .86, 1.12, .95, 1.18, 1.08, 1.14, 1.04, .7, .92, .76];
  return {
    init, engine, far, crowd, music, others, scrape,
    tap() { if (!ac) return null; const d = ac.createMediaStreamDestination(); master.connect(d); return d.stream; },   // for recording a demo
    toggleMusic() { musicOn = !musicOn; save(); if (ac) musicBus.gain.setTargetAtTime(musicOn ? .5 : 0, now(), .1); return musicOn; },
    toggleAll() { allOn = !allOn; save(); if (ac) master.gain.setTargetAtTime(allOn ? .8 : 0, now(), .05); return allOn; },
    get musicOn() { return musicOn; }, get allOn() { return allOn; },
    beep() { tone(660, .18, 'square', .1); tone(1320, .05, 'sine', .05); },
    backfire() { for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { noise(.06, .4, 1600, i * (.05 + Math.random() * .06), 'lowpass', 1, engBus, 200); tone(90, .06, 'square', .12, 50, i * .06); } },
    land(k) { thump(Math.min(1, k)); noise(.15, .12 * k, 500); if (k > .6) clank(.3 * k, .02); },
    go() { tone(1320, .45, 'square', .12); tone(1320, .35, 'square', .06, null, .05); play('rev', .7, 1, .05, engBus); },
    pick() { tone(660, .08, 'triangle', .15); tone(990, .12, 'triangle', .12, null, .06); },
    hover() { tone(1200, .03, 'triangle', .04); },
    place() { thump(.5); noise(.1, .12, 2000); clank(.4, .02); },
    nope() { tone(160, .15, 'sawtooth', .08, 110); },
    boom() { play('crash', .9, .8); thump(1.2); noise(1.1, .6, 2200, 0, 'lowpass', 1, sfxBus, 60); noise(.5, .25, 5000, .05, 'highpass', .7, sfxBus, 1500); rattle(.8, 6); },
    fall() { tone(700, .9, 'triangle', .12, 90); noise(.9, .08, 700, 0, 'bandpass', 2); },
    cannon() { thump(.9); noise(.35, .35, 900); },
    crash(k = .5) { k = Math.min(1.4, k); if (k > .35 && play('crash', Math.min(1, .35 + k * .5), .85 + Math.random() * .3)) { thump(k * .6); rattle(k, 2); return; } thump(k); noise(.15 + k * .25, .25 + k * .3, 1800, 0, 'bandpass', 1.2, sfxBus, 300); clank(k); rattle(k, 2 + (k * 5 | 0)); },
    thunder(d = 0) { const k = Math.max(.25, 1 - d / 400); noise(.15, .5 * k, 4000, 0, 'highpass', .7, sfxBus, 1500); thump(1.1 * k); noise(2.8, .55 * k, 420, .08, 'lowpass', 1, sfxBus, 50); rattle(.6 * k, 5); },
    surge() { tone(220, .7, 'sawtooth', .05, 880); tone(330, .7, 'sine', .08, 1320); noise(.6, .12, 3000, 0, 'bandpass', 2, sfxBus, 6000); },
    spring() { tone(200, .35, 'sine', .2, 900); tone(400, .2, 'triangle', .08, 1200, .05); },
    bump() { tone(300, .12, 'sine', .15, 600); thump(.3); },
    finish() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'square', .09, null, i * .08)); },
    tick() { tone(1500, .03, 'square', .04); },
    pistol() { noise(.09, .35, 3200, 0, 'bandpass', 1); thump(.25); },
    sniper() { noise(.3, .5, 2200, 0, 'lowpass', 1, sfxBus, 200); thump(.6); tone(2400, .6, 'sine', .02, 1800, .05); },
    shotgun() { noise(.35, .55, 1400); thump(.7); },
    grenade() { tone(260, .12, 'sine', .14, 120); noise(.06, .15, 900); },
    rpg() { noise(.8, .4, 1100, 0, 'lowpass', 1, sfxBus, 150); tone(160, .5, 'sawtooth', .08, 60); },
    magnum() { noise(.2, .55, 1600); thump(.7); },
    taser() { tone(1800, .25, 'sawtooth', .05, 2400); noise(.2, .12, 5000); },
    zap() { tone(2200, .2, 'sawtooth', .06, 300); noise(.25, .2, 6000); },
    flare() { noise(.4, .25, 2200); tone(500, .3, 'triangle', .05, 900); },
    net() { noise(.2, .2, 700); tone(200, .2, 'sine', .08, 120); },
    sticky() { tone(300, .08, 'square', .08, 200); noise(.08, .15, 1200); },
    btIn() { tone(220, .6, 'sine', .12, 70); noise(.5, .08, 400); },
    btOut() { tone(90, .4, 'sine', .1, 260); },
    boing() { tone(180, .3, 'sine', .14, 520); tone(90, .25, 'triangle', .08, 260); },
    ding() { tone(1568, .35, 'sine', .1); tone(2093, .25, 'sine', .06, null, .02); tone(784, .4, 'triangle', .05); },
    coin() { tone(988, .08, 'square', .08); tone(1319, .25, 'square', .07, null, .07); },
    gun() { noise(.06, .15, 3000); thump(.15); },
    splat() { noise(.15, .2, 700); tone(300, .12, 'sine', .1, 100); },
    harpoon() { tone(900, .3, 'sawtooth', .07, 180); noise(.2, .1, 1800); },
    claw() { tone(140, .5, 'sawtooth', .07, 70); noise(.2, .15, 1500, .3); clank(.6, .3); },
    cryo() { tone(2400, .35, 'sine', .07, 600); noise(.3, .15, 7000, 0, 'highpass', .7, sfxBus, 3000); },
    mortar() { thump(.8); noise(.4, .3, 700); },
    shock() { thump(1); noise(.6, .5, 400, 0, 'lowpass', 2, sfxBus, 60); tone(60, .5, 'sine', .3, 25); },
    mines() { tone(500, .06, 'square', .05); clank(.4, .05); },
    oil() { clank(.3, .05); noise(.3, .12, 500); },
    chain() { tone(1400, .3, 'sawtooth', .07, 3200); noise(.3, .18, 6000); tone(2400, .2, 'square', .03, 900); },
    smoke() { tone(240, .12, 'sine', .12, 110); noise(.4, .12, 1200); },
    gravity() { tone(120, .5, 'sine', .2, 600); tone(240, .4, 'triangle', .06, 900); },
    bowl() { thump(.8); noise(.25, .3, 900); },
    minigun() { noise(.05, .32, 2200, 0, 'lowpass', 1, sfxBus, 500); thump(.25); tone(900, .06, 'sawtooth', .025, 700); },
    flamer() { noise(.25, .18, 900, 0, 'bandpass', .6); },
    rail() { tone(3200, .45, 'sawtooth', .06, 300); noise(.35, .4, 5000, 0, 'highpass', .7, sfxBus, 800); thump(.8); tone(120, .5, 'sine', .25, 40); },
    strike() { tone(880, .12, 'square', .06); tone(660, .12, 'square', .06, null, .14); tone(880, .12, 'square', .06, null, .28); },
    jet() { noise(2.2, .35, 2600, 0, 'bandpass', .8, sfxBus, 500); tone(400, 2, 'sawtooth', .04, 160); },
    nuke() { play('crash', 1, .5); thump(1.6); noise(3, .8, 900, 0, 'lowpass', 1, sfxBus, 40); tone(50, 2.5, 'sine', .4, 20); rattle(1, 10); },
    emp() { tone(90, .6, 'sawtooth', .12, 30); noise(.5, .3, 3000, 0, 'bandpass', 2); tone(3000, .2, 'sine', .04, 200); },
    mine() { tone(500, .06, 'square', .05); },
    crumble() { thump(.9); for (let i = 0; i < 8; i++) noise(.15, .2, 600 + Math.random() * 600, i * .07, 'lowpass', 1, sfxBus, 80); },
    pop() { noise(.3, .35, 2400); tone(500, .3, 'sine', .1, 60); },
    launch() { noise(.6, .4, 1600); thump(1); tone(300, .5, 'triangle', .08, 1400, .05); },
    trainHorn(k = 1) { if (!play('horn_long', .9 * k, .62)) { tone(220, 1.2, 'sawtooth', .06 * k); tone(277, 1.2, 'sawtooth', .05 * k); } else play('horn_long', .6 * k, .5, .02); },
    cheer() { if (!ac) return; noise(1.6, .25, 1400, 0, 'bandpass', .8, crowdBus, 900); whistle(1); },
    horn(style) {
      const r = style >= 0 ? HORN_RATE[style] || 1 : 1;
      if (!play('horn', .8, r)) { tone(392 * r, .35, 'square', .07); tone(494 * r, .35, 'square', .06); }
    },
    splash(k = .5) { noise(.35 + k * .4, .18 + k * .3, 1800, 0, 'lowpass', .7, sfxBus, 250); noise(.25, .1 * k, 5000, .04, 'highpass', .6, sfxBus, 2500); for (let i = 0; i < 4; i++) tone(500 + Math.random() * 900, .06, 'sine', .03 * k, 200 + Math.random() * 200, .08 + i * .05); },
    // a ship's cannon out at sea: a deep boom, delayed and dulled by the distance
    shipBoom(d) { far(d, (k, dl) => { tone(70, 1.1, 'sine', .55 * k, 28, dl); noise(1.2, .5 * k, 900 * (.4 + k * .6), dl, 'lowpass', 1, sfxBus, 50); noise(.15, .3 * k * k, 3000, dl, 'bandpass', 1, sfxBus, 800); }); },
    firework(d, at = 0) { far(d, (k, dl) => { tone(900, .9, 'sine', .04 * k, 300, at + dl); thump(.6 * k, at + 1 + dl); noise(.5, .25 * k, 3000, at + 1.05 + dl, 'highpass', .7, sfxBus, 6000); for (let i = 0; i < 6; i++) noise(.04, .12 * k, 5000, at + 1.15 + dl + i * .07 + Math.random() * .05, 'highpass', 1, sfxBus); }); },
    whizz(d) { far(d, (k, dl) => tone(1400, .5, 'sine', .05 * k, 500, dl)); },
    impact(d) { far(d, (k, dl) => { thump(1.1 * k, dl); noise(.6, .4 * k, 1200, dl, 'lowpass', 1, sfxBus, 70); rattle(.6 * k, 4); }); },
    // the kraken's tentacle slapping down on the road, and sliding back into the sea
    slap(d) { far(d, (k, dl) => { thump(1.3 * k, dl); noise(.25, .55 * k, 1400, dl, 'lowpass', 2, sfxBus, 120); tone(90, .5, 'sawtooth', .07 * k, 40, dl + .05); }); },
    slurp(d) { far(d, (k, dl) => { noise(1.1, .2 * k, 600, dl, 'bandpass', 3, sfxBus, 180); tone(160, .9, 'sine', .08 * k, 60, dl + .2); noise(.6, .2 * k, 1600, dl + .7, 'lowpass', .7, sfxBus, 200); }); },
    whoosh(d, big) { far(d * 3, (k, dl) => { noise(.7, (big ? .32 : .2) * k, big ? 500 : 900, dl, 'bandpass', 1.2, sfxBus, big ? 150 : 300); if (big) tone(55, .6, 'sine', .15 * k, 40, dl); }); },
    lorryHorn(d) { far(d, (k, dl) => { if (!play('horn_long', .7 * k, .45, dl)) { tone(150, .8, 'sawtooth', .07 * k, null, dl); tone(190, .8, 'sawtooth', .06 * k, null, dl); } }); },
    emote(n) { [[523, 784], [659, 523], [392, 494, 587, 784], [880, 660, 440]][n % 4].forEach((f, i) => tone(f, .14, 'triangle', .1, null, i * .09)); },
  };
})();
