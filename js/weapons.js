'use strict';
// Weapons, damage and lasting effects.
// Every car carries three things picked before the match (and locked in for it):
//   body  - tyres / armour / ram / jump jacks (passive, or Q)
//   heavy - roof cannon / bomb trail / smoke / spike drop (E, with a cooldown)
//   gun   - the co-driver leans out of the window and shoots (hold Space)
// Each machine only ever damages its own cars. A hit on someone else's car is sent to them as an event.

const LOADOUT = {
  body: {
    spikes: { name: 'Spike Tyres',    icon: '📍', price: 0,   desc: 'Scrape or ram a car to pop its tyres. Extra grip on ice.' },
    armour: { name: 'Armour Plating', icon: '🛡️', price: 120, desc: 'Take 40% less damage, and get knocked about less.' },
    ram:    { name: 'Ram Bar',        icon: '🐏', price: 100, desc: 'Hit a car nose-first to launch it and smash it up.' },
    jacks:  { name: 'Jump Jacks',     icon: '🦘', price: 150, desc: 'Press Q to hop. Jump traps, or hop the rail to skip a corner.', cd: 3.5 },
  },
  heavy: {
    cannon: { name: 'Knockback Cannon', icon: '💥', price: 0,   cd: 5,  desc: 'A roof cannon. Its shell blasts cars backwards. Hold C to fire behind.' },
    mines:  { name: 'Bomb Trail',       icon: '💣', price: 150, cd: 9,  desc: 'Drops a trail of three mines behind you.' },
    smoke:  { name: 'Smoke Screen',     icon: '🌫️', price: 100, cd: 10, desc: 'A thick cloud behind you. Anyone inside drives blind.' },
    strip:  { name: 'Spike Drop',       icon: '📌', price: 120, cd: 8,  desc: 'Throws a spike strip behind you. Pops tyres.' },
  },
  gun: {
    minigun: { name: 'Minigun',       icon: '🔫', price: 0,   range: 55, desc: 'Your co-driver leans out and sprays. Overheats if you hold it too long.' },
    paint:   { name: 'Paintball Gun', icon: '🎨', price: 80,  range: 60, desc: 'Splats paint all over their screen. Bots swerve about.' },
    harpoon: { name: 'Harpoon',       icon: '🪝', price: 200, range: 65, cd: 3.5, desc: 'Hook the car ahead: you get yanked forward, they get dragged back.' },
    blunder: { name: 'Blunderbuss',   icon: '🎺', price: 150, range: 22, cd: 1.6, desc: 'Short range, massive kick. Point blank sends cars flying.' },
  },
};
const SLOTS = ['body', 'heavy', 'gun'];
const DEFAULT_LOAD = { body: 'spikes', heavy: 'cannon', gun: 'minigun' };
function randomLoad() { const o = {}; for (const s of SLOTS) { const k = Object.keys(LOADOUT[s]); o[s] = k[Math.random() * k.length | 0]; } return o; }

const Weap = (() => {
  const W = { tracers: [], shells: [], mines: [], strips: [], smokes: [], ropes: [], later: [], debris: [], out: [], nid: 1 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fwd = car => qrot(car.q, [0, 0, 1]);
  const upv = car => qrot(car.q, [0, 1, 0]);
  const gunPos = car => { const st = (typeof SEATS !== 'undefined' && SEATS[car.style]) || { x: .4, y: .2, z: -.3 }; return v3.add(car.pos, qrot(car.q, [-st.x - .8 * car.lean, .9 + st.y, st.z])); };

  function reset() { W.tracers = []; W.shells = []; W.mines = []; W.strips = []; W.smokes = []; W.ropes = []; W.later = []; W.debris = []; W.out = []; }

  function arm(car) {
    const st = CAR_STATS[car.style] || CAR_STATS[0], L = car.load || DEFAULT_LOAD;
    car.load = L;
    car.maxHp = st.hp; car.hp = st.hp; car.pop = [0, 0, 0, 0]; car.parts = 0;
    car.fireT = 0; car.dazeT = 0; car.paintT = 0; car.coatT = 0; car.coat = null; car.smokeT = 0;
    car.wcd = { body: 0, heavy: 0, gun: 0 }; car.heat = 0; car.over = 0; car.spin = 0; car.lean = 0;
    car.firing = false; car.gunTarget = -1; car.tether = null; car.lastBy = -1; car.lastWhy = '';
    car.im = 1 / st.wt; car.kb = car.im * (L.body === 'armour' ? .7 : 1);
    car.pairCd = {}; car.dropQ = 0;
  }

  // ---- sending events to the other machines ----
  function send(e) { if (G.mode !== 'solo') W.out.push(e); }
  function flush() {
    if (!W.out.length || G.mode === 'solo') { W.out = []; return; }
    Net.share({ t: 'w', e: W.out }); W.out = [];
  }

  // ---- damage ----
  function damage(car, amt, why, by) {
    if (!car.alive || car.finished || !car.local || amt <= 0) return;
    if (car.load.body === 'armour') amt *= .6;
    const before = car.hp;
    car.hp -= amt;
    if (by !== undefined && by >= 0) { car.lastBy = by; car.lastByT = G.clock; }
    car.lastWhy = why; car.hurtT = G.clock;
    for (const f of [.7, .45, .2]) if (before > car.maxHp * f && car.hp <= car.maxHp * f) loseBit(car);
    if (car.hp <= 0) {
      const killer = car.lastBy >= 0 && G.clock - (car.lastByT || 0) < 6 ? car.lastBy : -1;
      act({ c: 'dead', car: car.id, why: why || 'WRECKED', by: killer });
    }
  }
  function loseBit(car) {
    car.parts++;
    const fw = fwd(car), s = Math.random() < .5 ? 1 : -1;
    for (let k = 0; k < 3; k++) W.debris.push({ p: v3.add(car.pos, [rnd(-1, 1), .6, rnd(-1, 1)]), v: v3.add(car.vel, [fw[2] * s * rnd(4, 9), rnd(5, 10), -fw[0] * s * rnd(4, 9)]),
      r: [rnd(0, 6), rnd(0, 6), rnd(0, 6)], w: [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)], s: [rnd(.4, 1.1), rnd(.1, .3), rnd(.4, 1)], col: k ? (car.paint || car.color) : '#2a2d33', life: 6 });
    if (car === G.follow) SFX.crash(.6);
  }
  // h = { d: damage, v: [dv], pop: [wheels], fire, daze, paint, why, by, spin }
  function applyHit(car, h) {
    if (!car.alive || car.finished) return;
    if (h.v) car.vel = v3.add(car.vel, v3.mul(h.v, car.kb || 1));
    if (h.spin) car.w = v3.add(car.w, [rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin]);
    if (h.pop) for (const i of h.pop) if (!car.pop[i]) { car.pop[i] = 1; if (car === G.follow) SFX.pop && SFX.pop(); popFx(car, i); }
    if (h.fire) car.fireT = Math.max(car.fireT, h.fire);
    if (h.daze) car.dazeT = Math.max(car.dazeT, h.daze);
    if (h.paint && car.human) splat();
    if (h.paint) car.paintT = Math.max(car.paintT, 1.5);
    damage(car, h.d || 0, h.why, h.by);
  }
  function hit(target, h) {
    if (!target || !target.alive) return;
    if (h.by !== undefined && G.cars[h.by] && G.cars[h.by].human && h.d) G.stats.dmg += h.d;
    if (target.local) applyHit(target, h);
    else send({ k: 'hit', car: target.id, h });
  }
  function popFx(car, i) {
    const wh = (car.wh || WHEELS)[i], P = v3.add(car.pos, qrot(car.q, [wh[0], wh[1], wh[2]]));
    for (let k = 0; k < 10; k++) G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-5, 5), vy: rnd(2, 7), vz: rnd(-5, 5), life: .5, max: .5, col: '#1b1b1b', s: .25 });
    puff(P[0], P[1], P[2]);
  }
  function splat() {
    const box = document.getElementById('splat'); if (!box) return;
    const cols = ['#ff3ccf', '#33e6ff', '#ffd23a', '#3ddc84', '#ff6a1f'];
    for (let k = 0; k < 3; k++) {
      const d = document.createElement('i'), s = 120 + Math.random() * 200;
      d.style.cssText = `left:${Math.random() * 85}%;top:${Math.random() * 75}%;width:${s}px;height:${s * .8}px;background:${cols[Math.random() * 5 | 0]}`;
      box.appendChild(d); setTimeout(() => d.remove(), 3200);
    }
  }

  // ---- targeting: nearest car in a cone in front (or behind) ----
  function target(car, range, cone, back) {
    const f = fwd(car), dir = back ? -1 : 1;
    let best = null, bs = Infinity;
    for (const c of G.cars) {
      if (c === car || !c.alive || c.finished) continue;
      const d = v3.sub(c.pos, car.pos), l = v3.len(d);
      if (l > range || l < 1) continue;
      const cosA = (d[0] * f[0] + d[2] * f[2]) * dir / (Math.hypot(d[0], d[2]) || 1);
      if (cosA < Math.cos(cone)) continue;
      const sc = l * (2 - cosA);
      if (sc < bs) { bs = sc; best = c; }
    }
    return best;
  }

  // ---- one physics step for a car we drive: inp has gun / heavy / ability ----
  function step(car, inp, t, dt) {
    if (!car.alive || car.finished) { car.firing = false; return; }
    const L = car.load;
    for (const k of SLOTS) car.wcd[k] = Math.max(0, car.wcd[k] - dt);
    // lasting effects
    if (car.fireT > 0) { car.fireT -= dt; damage(car, 11 * dt, 'BURNT TO A CRISP'); }
    car.dazeT = Math.max(0, car.dazeT - dt); car.paintT = Math.max(0, car.paintT - dt); car.coatT = Math.max(0, car.coatT - dt);
    if (car.tether) {
      const tc = G.cars[car.tether.id];
      car.tether.t -= dt;
      if (!tc || !tc.alive || car.tether.t <= 0) car.tether = null;
      else { const d = v3.sub(tc.pos, car.pos), l = v3.len(d) || 1; if (l > 4) car.vel = v3.add(car.vel, v3.mul(d, 32 * dt / l)); }
    }
    // body: jump jacks
    if (inp.ability && L.body === 'jacks' && car.wcd.body <= 0 && car.contacts >= 2) {
      car.vel = v3.add(car.vel, v3.mul(upv(car), 11.5)); car.wcd.body = LOADOUT.body.jacks.cd;
      if (car === G.follow) SFX.spring(); puff(car.x, car.y - .3, car.z);
    }
    // heavy
    if (inp.heavy && car.wcd.heavy <= 0) fireHeavy(car, inp.back), car.wcd.heavy = LOADOUT.heavy[L.heavy].cd;
    if (car.dropQ > 0) { // bomb trail drops one mine every 0.3s
      car.dropT = (car.dropT || 0) - dt;
      if (car.dropT <= 0) { car.dropT = .3; car.dropQ--; dropMine(car); }
    }
    // gun
    car.firing = false;
    const G0 = LOADOUT.gun[L.gun];
    if (L.gun === 'minigun') {
      car.over = Math.max(0, car.over - dt);
      if (inp.gun && car.over <= 0) {
        car.firing = true; car.spin = Math.min(1, car.spin + dt * 4);
        car.heat += dt / 3.2;
        if (car.heat >= 1) { car.over = 2; car.heat = 1; if (car.human) feed('🔥 Minigun overheated!'); }
        car.gunAcc = (car.gunAcc || 0) + dt * 14 * car.spin;
        while (car.gunAcc >= 1) { car.gunAcc--; shootBullet(car, G0.range, inp.back); }
      } else { car.spin = Math.max(0, car.spin - dt * 2); car.heat = Math.max(0, car.heat - dt / 2.2); }
    } else if (L.gun === 'paint') {
      if (inp.gun) { car.firing = true; car.gunAcc = (car.gunAcc || 0) + dt * 4; while (car.gunAcc >= 1) { car.gunAcc--; shootPaint(car, inp.back); } }
    } else if (inp.gun && car.wcd.gun <= 0) {
      car.wcd.gun = G0.cd; car.firing = true; car.fireFlash = .25;
      if (L.gun === 'harpoon') shootHarpoon(car, inp.back); else shootBlunder(car, inp.back);
    }
    if (car.fireFlash > 0) { car.fireFlash -= dt; car.firing = true; }
    const tg = car.firing ? target(car, G0.range, .65, inp.back) : null;
    car.gunTarget = tg ? tg.id : -1;
  }

  function aimAt(car, tg, back, spread) {
    const from = gunPos(car);
    let to;
    if (tg) to = v3.add(tg.pos, [rnd(-spread, spread), rnd(-spread * .4, spread * .6), rnd(-spread, spread)]);
    else { const f = fwd(car), d = back ? -1 : 1; to = v3.add(from, [f[0] * 50 * d + rnd(-3, 3), rnd(-1, 2), f[2] * 50 * d + rnd(-3, 3)]); }
    return { from, to, dir: v3.norm(v3.sub(to, from)) };
  }
  function shootBullet(car, range, back) {
    const tg = target(car, range, .6, back), a = aimAt(car, tg, back, 1.6);
    W.tracers.push({ a: a.from, b: a.to, life: .07, col: '#ffe08a', w: .09 });
    if (car === G.follow) SFX.gun && SFX.gun();
    if (tg && Math.random() < Math.max(.3, .95 - v3.len(v3.sub(tg.pos, car.pos)) / 80))
      hit(tg, { d: 2.2, v: v3.mul(a.dir, .6), why: 'SHREDDED BY A MINIGUN', by: car.id });
  }
  function shootPaint(car, back) {
    const tg = target(car, 60, .6, back), a = aimAt(car, tg, back, 1.2), col = ['#ff3ccf', '#33e6ff', '#ffd23a', '#3ddc84'][Math.random() * 4 | 0];
    const tt = v3.len(v3.sub(a.to, a.from)) / 75;
    W.shells.push({ p: a.from, v: v3.mul(a.dir, 75), life: tt, paint: col, real: false });
    if (car === G.follow) SFX.splat && SFX.splat();
    if (tg && Math.random() < .7) W.later.push({ t: tt, fn: () => hit(tg, { d: 3, paint: 1, daze: .7, why: 'PAINTED', by: car.id }) });
  }
  function shootHarpoon(car, back) {
    const tg = target(car, 65, .45, back);
    if (car === G.follow) SFX.harpoon && SFX.harpoon();
    if (!tg) { const a = aimAt(car, null, back, 0); W.ropes.push({ a: car.id, bp: a.to, life: .35 }); return; }
    car.tether = { id: tg.id, t: 1.3 };
    W.ropes.push({ a: car.id, b: tg.id, life: 1.3 });
    send({ k: 'rope', a: car.id, b: tg.id });
    const d = v3.norm(v3.sub(car.pos, tg.pos));
    hit(tg, { d: 7, v: [d[0] * 10, 3, d[2] * 10], daze: .6, why: 'HARPOONED', by: car.id });
  }
  function shootBlunder(car, back) {
    const f = fwd(car), dir = back ? -1 : 1, from = gunPos(car);
    for (let k = 0; k < 9; k++) W.tracers.push({ a: from, b: v3.add(from, [f[0] * 20 * dir + rnd(-5, 5), rnd(-1, 3), f[2] * 20 * dir + rnd(-5, 5)]), life: .1, col: '#ffcf5a', w: .07 });
    for (let k = 0; k < 6; k++) G.particles.push({ x: from[0], y: from[1], z: from[2], vx: f[0] * 12 * dir + rnd(-3, 3), vy: rnd(0, 3), vz: f[2] * 12 * dir + rnd(-3, 3), life: .6, max: .6, col: '#d8d8d8', s: .7, g: -1, grow: 2 });
    if (car === G.follow) { SFX.cannon(); G.shake = Math.max(G.shake, .25); }
    for (const c of G.cars) {
      if (c === car || !c.alive || c.finished) continue;
      const d = v3.sub(c.pos, car.pos), l = v3.len(d);
      if (l > 22 || (d[0] * f[0] + d[2] * f[2]) * dir / (Math.hypot(d[0], d[2]) || 1) < Math.cos(.55)) continue;
      const k = 1 - l / 26, n = v3.norm(d);
      hit(c, { d: 6 + 14 * k, v: [n[0] * (6 + 14 * k), 4 + 5 * k, n[2] * (6 + 14 * k)], spin: 1.5 * k, daze: .5, why: 'BLUNDERBUSSED', by: car.id });
    }
  }

  function fireHeavy(car, back) {
    const L = car.load, f = fwd(car), b = [car.pos[0] - f[0] * 3.2, car.pos[1], car.pos[2] - f[2] * 3.2];
    if (L.heavy === 'cannon') {
      const tg = target(car, 90, .5, back), from = v3.add(car.pos, v3.mul(upv(car), 1.8));
      let dir;
      if (tg) { const tt = v3.len(v3.sub(tg.pos, from)) / 85; dir = v3.norm(v3.sub(v3.add(tg.pos, v3.mul(tg.vel, tt)), from)); dir[1] += tt * 6 / 85 * 8; dir = v3.norm(dir); }
      else dir = v3.norm([f[0] * (back ? -1 : 1), .06, f[2] * (back ? -1 : 1)]);
      const v = v3.add(v3.mul(dir, 85), back ? [0, 0, 0] : car.vel);
      W.shells.push({ p: from, v, life: 3, real: true, by: car.id });
      send({ k: 'shell', p: from, v });
      car.recoil = 1;
      if (car === G.follow) { SFX.cannon(); G.shake = Math.max(G.shake, .3); }
      puff(...from);
    } else if (L.heavy === 'mines') { car.dropQ = 3; car.dropT = 0; }
    else if (L.heavy === 'smoke') { const e = { k: 'smoke', p: b }; addSmoke(e); send(e); if (car === G.follow) SFX.place(); }
    else if (L.heavy === 'strip') {
      const e = { k: 'strip', id: car.id * 1e5 + W.nid++, x: b[0], z: b[2], y: car.pos[1] - .5, yaw: heading(car), by: car.id };
      addStrip(e); send(e); if (car === G.follow) SFX.place();
    }
  }
  function dropMine(car) {
    const f = fwd(car), g = G.world.groundAt(car.pos[0] - f[0] * 3.2, car.pos[2] - f[2] * 3.2);
    const e = { k: 'mine', id: car.id * 1e5 + W.nid++, x: car.pos[0] - f[0] * 3.2, y: isFinite(g) ? g : car.pos[1] - .6, z: car.pos[2] - f[2] * 3.2, by: car.id };
    addMine(e); send(e);
    if (car === G.follow) SFX.tick();
  }
  function addMine(e) { W.mines.push({ ...e, t0: G.clock, life: 25 }); }
  function addStrip(e) { W.strips.push({ ...e, cos: Math.cos(e.yaw), sin: Math.sin(e.yaw), life: 15, done: new Set() }); }
  function addSmoke(e) { W.smokes.push({ p: e.p, life: 8 }); for (let k = 0; k < 14; k++) G.particles.push({ x: e.p[0] + rnd(-3, 3), y: e.p[1] + rnd(0, 2), z: e.p[2] + rnd(-3, 3), vx: rnd(-2, 2), vy: rnd(.5, 2), vz: rnd(-2, 2), life: 2.5, max: 2.5, col: '#9aa0a8', s: 2, g: -.5, grow: 2.5 }); }

  // something blew up at P: every machine does this for its own cars
  function blast(P, R, power, by, why) {
    boom(P[0], P[1], P[2], '#ff8a1f', 40); SFX.boom(); G.shake = Math.max(G.shake, .4);
    for (const c of G.cars) {
      if (!c.local || !c.alive || c.finished) continue;
      const d = v3.sub(c.pos, P), l = v3.len(d);
      if (l > R) continue;
      const k = 1 - l / R, n = v3.norm([d[0], 0, d[2]]);
      applyHit(c, { d: power * k + 6, v: [n[0] * 15 * k, 8 + 6 * k, n[2] * 15 * k], spin: 2 * k, daze: .6, why, by });
    }
  }

  // ---- per frame: projectiles, mines, strips, smoke, effects ----
  function frame(dt) {
    const racing = G.phase === 'race' || G.phase === 'countdown' || G.phase === 'results';
    for (const l of W.later) l.t -= dt;
    for (const l of W.later.filter(l => l.t <= 0)) l.fn();
    W.later = W.later.filter(l => l.t > 0);
    for (const tr of W.tracers) tr.life -= dt;
    W.tracers = W.tracers.filter(t => t.life > 0);
    for (const r of W.ropes) r.life -= dt;
    W.ropes = W.ropes.filter(r => r.life > 0);
    for (const s of W.shells) {
      s.p = v3.add(s.p, v3.mul(s.v, dt)); if (!s.paint) s.v[1] -= 6 * dt; s.life -= dt;
      if (s.paint) { if (s.life <= 0) for (let k = 0; k < 5; k++) G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: rnd(-4, 4), vy: rnd(0, 4), vz: rnd(-4, 4), life: .4, max: .4, col: s.paint, s: .3, emis: .5 }); continue; }
      G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: .5, vz: 0, life: .35, max: .35, col: '#c9c9c9', s: .5, g: -1, grow: 1.5 });
      let hitIt = s.life <= 0;
      const g = G.world.groundAt(s.p[0], s.p[2]); if (isFinite(g) && s.p[1] < g + .3) hitIt = true;
      for (const c of G.cars) if (c.alive && !c.finished && c.id !== s.by && v3.len(v3.sub(c.pos, s.p)) < 2.6) hitIt = true;
      if (hitIt) {
        s.life = 0;
        const dirH = v3.norm([s.v[0], 0, s.v[2]]);
        boom(s.p[0], s.p[1], s.p[2], '#ffb02a', 35); SFX.boom(); G.shake = Math.max(G.shake, .3);
        for (const c of G.cars) { // the cannon shell throws cars along its path: shoot behind you and they fly backwards
          if (!c.alive || c.finished) continue;
          const l = v3.len(v3.sub(c.pos, s.p)); if (l > 8) continue;
          const k = 1 - l / 9;
          if (s.real) hit(c, { d: 10 + 24 * k, v: [dirH[0] * 18 * k, 7 + 6 * k, dirH[2] * 18 * k], spin: 1.5 * k, daze: .7, why: 'BLASTED', by: s.by });
        }
      }
    }
    W.shells = W.shells.filter(s => s.life > 0);
    // mines and strips: check the cars this machine drives
    for (const m of W.mines) {
      m.life -= dt;
      for (const c of G.cars) {
        if (!c.local || !c.alive || c.finished || m.life <= 0) continue;
        if (c.id === m.by && G.clock - m.t0 < 1.2) continue;
        if (Math.hypot(c.x - m.x, c.z - m.z) < 2.6 && Math.abs(c.y - m.y) < 3) { m.life = 0; send({ k: 'boom', id: m.id }); blast([m.x, m.y + .5, m.z], 9, 34, m.by, 'MINED'); }
      }
    }
    W.mines = W.mines.filter(m => m.life > 0);
    for (const s of W.strips) {
      s.life -= dt;
      for (const c of G.cars) {
        if (!c.local || !c.alive || c.finished || s.done.has(c.id) || (c.id === s.by && s.life > 14)) continue;
        const dx = c.x - s.x, dz = c.z - s.z, lx = dx * s.cos - dz * s.sin, lz = dx * s.sin + dz * s.cos;
        if (Math.abs(lx) < 5 && Math.abs(lz) < 1.6 && Math.abs(c.y - s.y) < 2.5) { s.done.add(c.id); applyHit(c, { d: 6, pop: [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 2), why: 'SPIKE STRIPPED', by: s.by }); }
      }
    }
    W.strips = W.strips.filter(s => s.life > 0);
    for (const s of W.smokes) {
      s.life -= dt;
      if (Math.random() < dt * 10) G.particles.push({ x: s.p[0] + rnd(-5, 5), y: s.p[1] + rnd(0, 2), z: s.p[2] + rnd(-5, 5), vx: rnd(-1, 1), vy: rnd(.3, 1), vz: rnd(-1, 1), life: 2.5, max: 2.5, col: '#9aa0a8', s: 2.5, g: -.3, grow: 2 });
      for (const c of G.cars) if (c.alive && Math.hypot(c.x - s.p[0], c.z - s.p[2]) < 9) { c.smokeT = .3; if (c.local && !c.human) c.dazeT = Math.max(c.dazeT, .3); }
    }
    W.smokes = W.smokes.filter(s => s.life > 0);
    for (const d of W.debris) {
      d.v[1] -= 22 * dt; d.p = v3.add(d.p, v3.mul(d.v, dt)); d.r = v3.add(d.r, v3.mul(d.w, dt)); d.life -= dt;
      const g = G.world.groundAt(d.p[0], d.p[2]);
      if (isFinite(g) && d.p[1] < g + d.s[1] / 2 && d.p[1] > g - 2) { d.p[1] = g + d.s[1] / 2; d.v = [d.v[0] * .6, Math.abs(d.v[1]) * .3, d.v[2] * .6]; d.w = v3.mul(d.w, .6); }
    }
    W.debris = W.debris.filter(d => d.life > 0 && d.p[1] > G.world.track.minY - 60);
    if (!racing) return;
    // damage smoke, fire and sparks from popped tyres
    for (const c of G.cars) {
      if (!c.alive) continue;
      const r = c.hp / (c.maxHp || 100);
      if ((r < .5 || c.fireT > 0) && Math.random() < dt * (r < .25 || c.fireT > 0 ? 30 : 12)) {
        const p = v3.add(c.pos, qrot(c.q, [rnd(-.4, .4), .6, 1.2]));
        G.particles.push({ x: p[0], y: p[1], z: p[2], vx: rnd(-1, 1), vy: rnd(2, 4), vz: rnd(-1, 1), life: 1.2, max: 1.2, col: r < .25 ? '#33363d' : '#8a8f98', s: .6, g: -2, grow: 2.2 });
      }
      if ((c.fireT > 0 || r < .2) && Math.random() < dt * 40) {
        const p = v3.add(c.pos, qrot(c.q, [rnd(-.8, .8), .5, rnd(-1.5, 1.8)]));
        G.particles.push({ x: p[0], y: p[1], z: p[2], vx: rnd(-1, 1), vy: rnd(3, 6), vz: rnd(-1, 1), life: .45, max: .45, col: Math.random() < .5 ? '#ff6a1f' : '#ffd23a', s: .45, emis: 1, g: -3 });
      }
      if (c.pop && speedOf(c) > 6) for (let i = 0; i < 4; i++) if (c.pop[i] && c.contact[i] && Math.random() < dt * 30) {
        const p = c.cpt[i]; if (!p) continue;
        G.particles.push({ x: p[0], y: p[1] + .1, z: p[2], vx: -c.vel[0] * .2 + rnd(-3, 3), vy: rnd(1, 4), vz: -c.vel[2] * .2 + rnd(-3, 3), life: .3, max: .3, col: '#ffcf5a', s: .14, emis: 1 });
      }
      if (c.coatT > 0 && c.coat && Math.random() < dt * 14) G.particles.push({ x: c.x, y: c.y - .4, z: c.z, vx: rnd(-1, 1), vy: rnd(0, 1), vz: rnd(-1, 1), life: .6, max: .6, col: { mud: '#4a2f1b', ice: '#e4f6ff', glue: '#e8a91c', sand: '#d9b26a' }[c.coat] || '#888', s: .3 });
      // the co-driver leans out to shoot, and back in
      c.lean += ((c.firing ? 1 : 0) - c.lean) * Math.min(1, dt * 10);
      c.recoil = Math.max(0, (c.recoil || 0) - dt * 4);
      if (c.remote && c.firing && c.load && (c.load.gun === 'minigun') && Math.random() < dt * 14) { // other people's guns, just for show
        const tg = G.cars[c.gunTarget], a = aimAt(c, tg, false, 1.6);
        W.tracers.push({ a: a.from, b: a.to, life: .07, col: '#ffe08a', w: .09 });
      }
    }
    flush();
  }

  // events from the other machines
  function onEvent(e) {
    if (!e || typeof e !== 'object') return;
    switch (e.k) {
      case 'hit': { const c = G.cars[e.car]; if (c && c.local && e.h) applyHit(c, e.h); break; }
      case 'shell': if (Array.isArray(e.p) && Array.isArray(e.v)) { W.shells.push({ p: e.p, v: e.v, life: 3, real: false, by: -1 }); SFX.cannon(); } break;
      case 'mine': addMine(e); break;
      case 'boom': { const m = W.mines.find(q => q.id === e.id); if (m) { m.life = 0; blast([m.x, m.y + .5, m.z], 9, 34, m.by, 'MINED'); } break; }
      case 'strip': addStrip(e); break;
      case 'smoke': if (Array.isArray(e.p)) addSmoke(e); break;
      case 'rope': W.ropes.push({ a: e.a, b: e.b, life: 1.3 }); break;
    }
  }

  // ---- AI: when to pull the triggers ----
  function ai(car, t, dt) {
    const out = { gun: false, heavy: false, ability: false, back: false }, L = car.load, a = car.ai;
    if (!a || !car.alive || car.finished || G.phase !== 'race') return out;
    const careful = a.caution;
    a.gunT = (a.gunT || 0) - dt;
    const ahead = target(car, LOADOUT.gun[L.gun].range * .9, .5, false);
    if (ahead && a.gunT < 0 && Math.random() < dt * 1.2 * careful) a.gunT = rnd(.5, 1.6);
    out.gun = a.gunT > 0 && (L.gun !== 'minigun' || car.heat < .85);
    if (car.wcd.heavy <= 0 && Math.random() < dt * .7 * careful) {
      if (L.heavy === 'cannon') {
        const f = target(car, 70, .4, false), b = target(car, 50, .4, true);
        if (f) out.heavy = true; else if (b) { out.heavy = true; out.back = true; }
      } else if (target(car, 35, .6, true)) out.heavy = true;
    }
    return out;
  }

  // ---- drawing ----
  function draw() {
    for (const tr of W.tracers) {
      const d = v3.sub(tr.b, tr.a), l = v3.len(d), m = v3.mul(v3.add(tr.a, tr.b), .5);
      GL.draw('box', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(tr.w, tr.w, l)), tr.col, .9, 1, 0, false);
    }
    for (const s of W.shells) {
      if (s.paint) GL.draw('sphere', M4.TRS(...s.p, 0, .45, .45, .45), s.paint, 1, .4, 4, false);
      else GL.draw('sphere', M4.TRS(...s.p, 0, .9, .9, .9), '#1b1d22', 1, 0, 4);
    }
    for (const m of W.mines) {
      const blink = (G.clock * 4 | 0) % 2;
      GL.draw('cyl', M4.TRS(m.x, m.y + .2, m.z, 0, 1.6, .4, 1.6), '#2a2d33', 1, 0, 4);
      GL.draw('sphere', M4.TRS(m.x, m.y + .45, m.z, 0, .5, .4, .5), blink ? '#ff3b2f' : '#6a1a14', 1, blink, 4);
    }
    for (const s of W.strips) {
      const R = M4.chain(M4.T(s.x, s.y + .1, s.z), M4.RY(s.yaw));
      GL.draw('box', M4.mul(R, M4.S(10, .12, 1.4)), '#2b2f38', 1, 0, 4);
      for (let i = 0; i < 12; i++) GL.draw('cone', M4.mul(R, M4.TRS(-4.6 + i * .84, .35, 0, 0, .3, .55, .3)), '#dfe5ec', 1, 0, 4);
    }
    for (const r of W.ropes) {
      const a = G.cars[r.a]; if (!a || !a.alive) continue;
      const A = gunPos(a), b = r.b !== undefined ? G.cars[r.b] : null, B = b ? b.pos : r.bp; if (!B) continue;
      const d = v3.sub(B, A), l = v3.len(d), m = v3.mul(v3.add(A, B), .5);
      GL.draw('box', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.08, .08, l)), '#d9c9a0', 1, 0, 0, false);
      GL.draw('cone', M4.chain(M4.T(...B), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2), M4.S(.4, .8, .4)), '#c9d1dc', 1, 0, 4);
    }
    for (const d of W.debris) GL.draw('box', M4.chain(M4.T(...d.p), M4.RX(d.r[0]), M4.RY(d.r[1]), M4.RZ(d.r[2]), M4.S(...d.s)), d.col, Math.min(1, d.life), 0, 4);
  }

  return { W, arm, step, frame, draw, ai, onEvent, hit, applyHit, damage, reset, target, flush };
})();
