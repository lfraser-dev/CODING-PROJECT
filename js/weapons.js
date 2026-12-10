'use strict';
// Guns, damage and lasting effects.
// Guns come from the draft (3 weapon cards under the 6 trap cards). You keep yours until the mag is empty.
// Your co-driver leans out of the window to shoot: hold Space or right-click to aim (bullet time in solo games), click to fire.
// F fires straight at the nearest car in front without aiming.
// Each machine only damages its own cars. A hit on someone else's car is sent to them as an event.

const GUNS = {
  pistol:  { name: 'Pistol',           ammo: 6, cd: .3,  range: 140, desc: 'Six shots. Pop a tyre, or knock the driver out cold.' },
  sniper:  { name: 'Sniper Rifle',     ammo: 3, cd: 1.1, range: 450, desc: 'Three dead-accurate shots. Tyre: popped. Driver: out for 3 seconds.' },
  shotgun: { name: 'Shotgun',          ammo: 4, cd: .7,  range: 40,  desc: 'Close range spray. Shoves cars off the road.' },
  grenade: { name: 'Grenade Launcher', ammo: 4, cd: .6,  range: 90,  desc: 'Lobs bouncing grenades that go off a second later.' },
  rpg:     { name: 'RPG',              ammo: 2, cd: 1.2, range: 200, desc: 'Two rockets. Huge blast that sends cars flying.' },
  harpoon: { name: 'Harpoon Gun',      ammo: 3, cd: .9,  range: 80,  desc: 'Hook a car: they get dragged back, you get pulled forward.' },
};
// white silhouettes (viewBox 0 0 64 32)
const GUN_SVG = {
  pistol:  '<path d="M10 9h36v7H30l-1 3h-5l-3 11h-9l4-14H10z"/><path d="M28 19h5l-1 4h-5z" fill-opacity=".6"/>',
  sniper:  '<path d="M1 15h30l3-2h20v-2h9v4H54v3H34l-3 1-2 8h-7l2-7H1z"/><path d="M30 7h16v4H30z"/><path d="M33 11h2v2h-2zM41 11h2v2h-2z"/>',
  shotgun: '<path d="M2 12h42l2 2h16v4H44l-14 1-4 9h-8l3-9H2z"/><path d="M30 19h12v3H30z" fill-opacity=".7"/>',
  grenade: '<path d="M6 10h38v10H30l-3 9h-8l3-9H6z"/><circle cx="34" cy="21" r="7"/><path d="M44 12h10v6H44z"/>',
  rpg:     '<path d="M2 12h44v8H2z"/><path d="M46 9l10 2 7 5-7 5-10 2z"/><path d="M18 20h5l-1 8h-5zM30 20h4l-1 6h-4z"/><path d="M10 7h8v5h-8z"/>',
  harpoon: '<path d="M2 14h40v4H2z"/><path d="M42 10l18 6-18 6 4-6z"/><path d="M10 18h6l-2 9H8z"/>',
};
function gunIcon(type, cls = '') { return `<svg class="gsvg ${cls}" viewBox="0 0 64 32" fill="#fff">${GUN_SVG[type] || ''}</svg>`; }

const Weap = (() => {
  const W = { tracers: [], shells: [], ropes: [], debris: [], out: [] };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gunPos = car => { const c = coSeat(car); return v3.add(car.pos, qrot(car.q, [c[0] + .25 * (car.lean || 0), c[1] + .75, c[2] + .3])); };

  function reset() { W.tracers = []; W.shells = []; W.ropes = []; W.debris = []; W.out = []; }

  // health and timers for a new race (the gun stays: it lasts until the mag is empty)
  function arm(car) {
    car.maxHp = 100; car.hp = 100; car.pop = [0, 0, 0, 0]; car.parts = 0;
    car.fireT = 0; car.dazeT = 0; car.coatT = 0; car.coat = null; car.koT = 0; car.cokoT = 0;
    car.gunCd = 0; car.lean = 0; car.aiming = false; car.aimPt = null; car.tether = null; car.flashT = 0; car.aimHold = 0;
    car.lastBy = -1; car.lastWhy = ''; car.kb = 1; car.im = 1; car.pairCd = {};
  }
  function give(car, type) { car.gun = GUNS[type] ? { type, ammo: GUNS[type].ammo } : null; }

  // ---- sending events to the other machines ----
  function send(e) { if (G.mode !== 'solo') W.out.push(e); }
  function flush() { if (W.out.length && G.mode !== 'solo') Net.share({ t: 'w', e: W.out }); W.out = []; }

  // ---- damage ----
  function damage(car, amt, why, by) {
    if (!car.alive || car.finished || !car.local || amt <= 0) return;
    const before = car.hp;
    car.hp -= amt;
    if (by !== undefined && by >= 0) { car.lastBy = by; car.lastByT = G.clock; }
    car.lastWhy = why;
    for (const f of [.7, .45, .2]) if (before > car.maxHp * f && car.hp <= car.maxHp * f) loseBit(car);
    if (car.hp <= 0) {
      const killer = car.lastBy >= 0 && G.clock - (car.lastByT || 0) < 6 ? car.lastBy : -1;
      act({ c: 'dead', car: car.id, why: why || 'WRECKED', by: killer });
    }
  }
  function loseBit(car) {
    car.parts++;
    const fw = qrot(car.q, [0, 0, 1]), s = Math.random() < .5 ? 1 : -1;
    for (let k = 0; k < 3; k++) W.debris.push({ p: v3.add(car.pos, [rnd(-1, 1), .6, rnd(-1, 1)]), v: v3.add(car.vel, [fw[2] * s * rnd(4, 9), rnd(5, 10), -fw[0] * s * rnd(4, 9)]),
      r: [rnd(0, 6), rnd(0, 6), rnd(0, 6)], w: [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)], s: [rnd(.4, 1.1), rnd(.1, .3), rnd(.4, 1)], col: k ? (car.paint || car.color) : '#2a2d33', life: 6 });
    if (car === G.follow) SFX.crash(.6);
  }
  // h = { d: damage, v: [dv], pop: [wheels], fire, daze, ko, coko, why, by, spin }
  function applyHit(car, h) {
    if (!car.alive || car.finished) return;
    if (Array.isArray(h.v)) car.vel = v3.add(car.vel, v3.mul(h.v.map(Number), car.kb || 1));
    if (h.spin) car.w = v3.add(car.w, [rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin]);
    if (Array.isArray(h.pop)) for (const i of h.pop) if (i >= 0 && i < 4 && !car.pop[i]) { car.pop[i] = 1; if (car === G.follow) SFX.pop(); popFx(car, i); }
    if (h.fire) car.fireT = Math.max(car.fireT, Math.min(6, +h.fire));
    if (h.daze) car.dazeT = Math.max(car.dazeT, Math.min(3, +h.daze));
    if (h.ko) { car.koT = Math.max(car.koT, Math.min(5, +h.ko)); if (car.human) { big('KNOCKED OUT!<small>your driver is seeing stars</small>'); G.msgT = +h.ko; } }
    if (h.coko) { car.cokoT = Math.max(car.cokoT, Math.min(6, +h.coko)); car.aiming = false; }
    damage(car, Math.min(200, +h.d || 0), h.why, h.by);
  }
  function hit(target, h) {
    if (!target || !target.alive) return;
    const by = h.by !== undefined ? G.cars[h.by] : null;
    if (by && by.human) { G.stats.dmg += h.d || 0; hitMarker(h); }
    if (target.local) applyHit(target, h);
    else send({ k: 'hit', car: target.id, h });
  }
  function hitMarker(h) {
    const el = $('hitmark'); if (!el) return;
    el.textContent = h.ko ? 'KNOCKED OUT!' : h.coko ? 'GUNNER DOWN!' : h.pop && h.pop.length ? 'TYRE POPPED!' : '✕';
    el.className = ''; void el.offsetWidth; el.className = 'go';
  }
  function popFx(car, i) {
    const wh = (car.wh || WHEELS)[i], P = v3.add(car.pos, qrot(car.q, [wh[0], wh[1], wh[2]]));
    for (let k = 0; k < 10; k++) G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-5, 5), vy: rnd(2, 7), vz: rnd(-5, 5), life: .5, max: .5, col: '#1b1b1b', s: .25 });
    puff(P[0], P[1], P[2]);
  }

  // ---- hit-testing a ray against cars (wheels, heads, body) and the ground ----
  function raySphere(o, d, c, r) {
    const oc = v3.sub(o, c), b = v3.dot(oc, d), q = v3.dot(oc, oc) - r * r, h = b * b - q;
    if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity;
  }
  function rayBox(o, d, half) {
    let t0 = 0, t1 = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > half[i]) return Infinity; continue; }
      let a = (-half[i] - o[i]) / d[i], b = (half[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity;
    }
    return t0 > 0 ? t0 : Infinity;
  }
  // nearest thing along the ray: { t, point, car, zone: 'wheel'|'driver'|'gunner'|'body'|'ground', wheel }
  function ray(o, d, max, skip) {
    let best = { t: max, car: null, zone: null };
    for (const c of G.cars) {
      if (c === skip || !c.alive || c.finished) continue;
      if (v3.len(v3.sub(c.pos, o)) > max + 4) continue;
      const iq = qconj(c.q), lo = qrot(iq, v3.sub(o, c.pos)), ld = qrot(iq, d);
      const WH = c.wh || WHEELS, rest = c.rest || PH.REST;
      // the body first; a wheel or a head just behind its surface still counts (they poke out of it)
      const tb = rayBox(v3.sub(lo, [0, -.05, 0]), ld, [1.0, .45, 2.25]);   // the lower body: heads stick up out of it
      let mine = tb < best.t ? { t: tb, car: c, zone: 'body' } : null;
      const near = t => t < best.t && t < (mine ? mine.t + 1.1 : Infinity) + (mine ? 0 : 1e9);
      for (let i = 0; i < 4; i++) {
        const wh = WH[i], t = raySphere(lo, ld, [wh[0] * 1.02, wh[1] - (rest - c.comp[i]) + .45, wh[2]], .62);
        if (near(t) && (!mine || mine.zone === 'body' || t < mine.t)) mine = { t: Math.min(t, tb), car: c, zone: 'wheel', wheel: i };
      }
      const [dh, gh] = crewHeads(c), hr = .42 * (SEATS[c.style] || SEATS[0]).sc / .6;
      for (const [hp, zone] of [[dh, 'driver'], [gh, 'gunner']]) {
        const t = raySphere(lo, ld, hp, hr);
        if (near(t) && (!mine || mine.zone === 'body' || t < mine.t)) mine = { t: Math.min(t, tb), car: c, zone };
      }
      if (mine && mine.t < best.t) best = mine;
    }
    for (let t = 1; t < best.t; t += 1.5) { // the ground: coarse march, then refine
      const p = v3.add(o, v3.mul(d, t)), g = G.world.groundAt(p[0], p[2]);
      if (isFinite(g) && p[1] < g && p[1] > g - 4) {
        let a = t - 1.5, b = t;
        for (let k = 0; k < 6; k++) { const m = (a + b) / 2, q = v3.add(o, v3.mul(d, m)); if (q[1] < G.world.groundAt(q[0], q[2])) b = m; else a = m; }
        best = { t: b, car: null, zone: 'ground' }; break;
      }
    }
    best.point = v3.add(o, v3.mul(d, best.t));
    return best;
  }

  // what a bullet does to whatever it hit: wheels pop, heads get knocked out
  const BULLET = {
    pistol:  { body: 7,  wheel: 4, driver: [10, 1.8], gunner: [8, 3],   push: 1.5 },
    sniper:  { body: 22, wheel: 6, driver: [25, 3.2], gunner: [20, 5],  push: 5 },
    shotgun: { body: 3,  wheel: 2, driver: [4, .8],   gunner: [3, 1.5], push: 2.2 },
  };
  function bulletHit(shooter, r, type, d) {
    if (!r.car) { if (r.zone === 'ground') puff(...r.point); return; }
    const B = BULLET[type], h = { by: shooter.id, v: v3.mul(d, B.push), why: type === 'sniper' ? 'SNIPED' : type === 'shotgun' ? 'BLASTED' : 'SHOT' };
    if (r.zone === 'wheel') { h.d = B.wheel; h.pop = [r.wheel]; }
    else if (r.zone === 'driver') { h.d = B.driver[0]; h.ko = B.driver[1]; }
    else if (r.zone === 'gunner') { h.d = B.gunner[0]; h.coko = B.gunner[1]; }
    else h.d = B.body;
    for (let k = 0; k < 4; k++) G.particles.push({ x: r.point[0], y: r.point[1], z: r.point[2], vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), life: .3, max: .3, col: '#ffcf5a', s: .14, emis: 1 });
    hit(r.car, h);
  }

  // ---- fire once. o/d: the aim ray (the camera for players, the gun for bots) ----
  function fire(car, o, d) {
    const g = car.gun; if (!g || g.ammo <= 0 || car.gunCd > 0 || car.cokoT > 0 || !car.alive || car.finished) return false;
    const G0 = GUNS[g.type], from = gunPos(car);
    g.ammo--; car.gunCd = G0.cd; car.flashT = .12; car.aimHold = Math.max(car.aimHold || 0, .6);
    const aim = ray(o, d, G0.range, car), at = aim.point;
    car.aimPt = at;
    const dir = v3.norm(v3.sub(at, from));
    if (car === G.follow || Math.hypot(car.x - G.eye[0], car.z - G.eye[2]) < 90) SFX[g.type]();
    if (car === G.follow) G.shake = Math.max(G.shake, g.type === 'rpg' || g.type === 'sniper' ? .3 : .12);
    if (g.type === 'pistol' || g.type === 'sniper') {
      const dd = g.type === 'pistol' ? v3.norm(v3.add(d, [rnd(-.008, .008), rnd(-.008, .008), rnd(-.008, .008)])) : d;
      const r = ray(o, dd, G0.range, car);
      tracer(from, r.point, g.type === 'sniper' ? '#ffffff' : '#ffe08a', g.type === 'sniper' ? .09 : .07, g.type === 'sniper' ? .35 : .08);
      bulletHit(car, r, g.type, dd);
    } else if (g.type === 'shotgun') {
      for (let k = 0; k < 8; k++) {
        const dd = v3.norm(v3.add(d, [rnd(-.07, .07), rnd(-.05, .05), rnd(-.07, .07)])), r = ray(o, dd, G0.range, car);
        tracer(from, r.point, '#ffcf5a', .05, .08);
        bulletHit(car, r, 'shotgun', dd);
      }
      smoke(from, dir, 6);
    } else if (g.type === 'grenade') {
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(.35, hd / 34);
      shell({ kind: 'grenade', p: from, v: [hz[0] / T, (at[1] - from[1] + .5 * 20 * T * T) / T, hz[2] / T], by: car.id, real: true });
    } else if (g.type === 'rpg') {
      shell({ kind: 'rocket', p: from, v: v3.mul(dir, 70), by: car.id, real: true });
      smoke(from, v3.mul(dir, -1), 8);
    } else if (g.type === 'harpoon') {
      const r = ray(o, d, G0.range, car);
      if (r.car) {
        car.tether = { id: r.car.id, t: 1.4 };
        W.ropes.push({ a: car.id, b: r.car.id, life: 1.4 }); send({ k: 'rope', a: car.id, b: r.car.id });
        const n = v3.norm(v3.sub(car.pos, r.car.pos));
        hit(r.car, { d: 8, v: [n[0] * 13, 4, n[2] * 13], daze: .7, why: 'HARPOONED', by: car.id });
      } else { W.ropes.push({ a: car.id, bp: r.point, life: .4 }); send({ k: 'rope', a: car.id, bp: r.point.map(r1) }); }
    }
    if (g.ammo <= 0) { car.gun = null; if (car.human) feed(`${gunIcon(g.type, 'sm')} Out of ammo!`); }
    return true;
  }
  const r1 = v => Math.round(v * 10) / 10;
  function tracer(a, b, col, w, life) { W.tracers.push({ a, b, col, w, life }); send({ k: 'shot', a: a.map(r1), b: b.map(r1), col, w, life }); }
  function shell(s) { W.shells.push({ ...s, life: s.kind === 'grenade' ? 1.7 : 2.6 }); send({ k: 'shell', kind: s.kind, p: s.p.map(r1), v: s.v.map(r1) }); }
  function smoke(p, d, n) { for (let k = 0; k < n; k++) G.particles.push({ x: p[0], y: p[1], z: p[2], vx: d[0] * 6 + rnd(-2, 2), vy: d[1] * 6 + rnd(0, 2), vz: d[2] * 6 + rnd(-2, 2), life: .8, max: .8, col: '#d8d8d8', s: .6, g: -1, grow: 2 }); }

  // something blew up at P (the shooter's machine decides the damage)
  function blast(P, R, power, push, by, why, real) {
    boom(P[0], P[1], P[2], '#ff8a1f', 40); SFX.boom(); G.shake = Math.max(G.shake, Math.hypot(P[0] - G.eye[0], P[2] - G.eye[2]) < 40 ? .5 : .15);
    if (!real) return;
    for (const c of G.cars) {
      if (!c.alive || c.finished) continue;
      const d = v3.sub(c.pos, P), l = v3.len(d);
      if (l > R) continue;
      const k = 1 - l / R, n = v3.norm([d[0], 0, d[2]]);
      hit(c, { d: power * k + 5, v: [n[0] * push * k, 7 + push * .55 * k, n[2] * push * k], spin: 2.5 * k, daze: .6, why, by });
    }
  }

  // ---- a physics step for a car we drive. inp: { aim, fire, o, d, aimPt } ----
  function step(car, inp, t, dt) {
    car.gunCd = Math.max(0, (car.gunCd || 0) - dt);
    car.flashT = Math.max(0, (car.flashT || 0) - dt);
    car.koT = Math.max(0, (car.koT || 0) - dt); car.cokoT = Math.max(0, (car.cokoT || 0) - dt);
    car.aimHold = Math.max(0, (car.aimHold || 0) - dt);
    if (!car.alive || car.finished) { car.aiming = false; return; }
    if (car.fireT > 0) { car.fireT -= dt; damage(car, 11 * dt, 'BURNT TO A CRISP'); }
    car.dazeT = Math.max(0, car.dazeT - dt); car.coatT = Math.max(0, car.coatT - dt);
    if (car.tether) {
      const tc = G.cars[car.tether.id];
      car.tether.t -= dt;
      if (!tc || !tc.alive || car.tether.t <= 0) car.tether = null;
      else { const d = v3.sub(tc.pos, car.pos), l = v3.len(d) || 1; if (l > 4) car.vel = v3.add(car.vel, v3.mul(d, 30 * dt / l)); }
    }
    car.aiming = !!(car.gun && car.cokoT <= 0 && (inp.aim || car.aimHold > 0));
    if (inp.aimPt) car.aimPt = inp.aimPt;
    if (inp.fire && inp.d) fire(car, inp.o, inp.d);
  }

  // ---- per frame: projectiles, ropes, debris, effects ----
  function frame(dt) {
    for (const tr of W.tracers) tr.life -= dt;
    W.tracers = W.tracers.filter(t => t.life > 0);
    for (const r of W.ropes) r.life -= dt;
    W.ropes = W.ropes.filter(r => r.life > 0);
    for (const s of W.shells) {
      if (s.kind === 'grenade') s.v[1] -= 20 * dt;
      s.p = v3.add(s.p, v3.mul(s.v, dt)); s.life -= dt;
      if (s.kind === 'rocket') {
        G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: rnd(-.5, .5), vy: .5, vz: rnd(-.5, .5), life: .6, max: .6, col: '#d0d0d0', s: .6, g: -1, grow: 1.8 });
        G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: 0, vz: 0, life: .08, max: .08, col: '#ffb02a', s: .5, emis: 1 });
      }
      let boomIt = s.life <= 0;
      const gy = G.world.groundAt(s.p[0], s.p[2]);
      if (isFinite(gy) && s.p[1] < gy + .25 && s.p[1] > gy - 3) {
        if (s.kind === 'grenade') { s.p[1] = gy + .25; s.v = [s.v[0] * .55, Math.abs(s.v[1]) * .45, s.v[2] * .55]; if (Math.abs(s.v[1]) > 2) SFX.tick(); }
        else boomIt = true;
      }
      for (const c of G.cars) if (c.alive && !c.finished && c.id !== s.by && v3.len(v3.sub(c.pos, s.p)) < (s.kind === 'grenade' ? 3.4 : 2.4)) boomIt = true;
      if (s.p[1] < G.world.track.minY - 40) { s.dead = true; continue; }
      if (boomIt) {
        s.dead = true;
        if (s.kind === 'grenade') blast(s.p, 8, 30, 15, s.by, 'GRENADED', s.real);
        else blast(s.p, 9, 42, 24, s.by, 'ROCKETED', s.real);
      }
    }
    W.shells = W.shells.filter(s => !s.dead);
    for (const d of W.debris) {
      d.v[1] -= 22 * dt; d.p = v3.add(d.p, v3.mul(d.v, dt)); d.r = v3.add(d.r, v3.mul(d.w, dt)); d.life -= dt;
      const g = G.world.groundAt(d.p[0], d.p[2]);
      if (isFinite(g) && d.p[1] < g + d.s[1] / 2 && d.p[1] > g - 2) { d.p[1] = g + d.s[1] / 2; d.v = [d.v[0] * .6, Math.abs(d.v[1]) * .3, d.v[2] * .6]; d.w = v3.mul(d.w, .6); }
    }
    W.debris = W.debris.filter(d => d.life > 0 && d.p[1] > G.world.track.minY - 60);
    const racing = G.phase === 'race' || G.phase === 'countdown' || G.phase === 'results';
    if (!racing) return;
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
      if (c.pop && speedOf(c) > 6) for (let i = 0; i < 4; i++) if (c.pop[i] && c.contact[i] && c.cpt && c.cpt[i] && Math.random() < dt * 30) {
        const p = c.cpt[i];
        G.particles.push({ x: p[0], y: p[1] + .1, z: p[2], vx: -c.vel[0] * .2 + rnd(-3, 3), vy: rnd(1, 4), vz: -c.vel[2] * .2 + rnd(-3, 3), life: .3, max: .3, col: '#ffcf5a', s: .14, emis: 1 });
      }
      if (c.coatT > 0 && c.coat && Math.random() < dt * 14) G.particles.push({ x: c.x, y: c.y - .4, z: c.z, vx: rnd(-1, 1), vy: rnd(0, 1), vz: rnd(-1, 1), life: .6, max: .6, col: { mud: '#4a2f1b', ice: '#e4f6ff', glue: '#e8a91c', sand: '#d9b26a' }[c.coat] || '#888', s: .3 });
      c.lean += ((c.aiming ? 1 : 0) - c.lean) * Math.min(1, dt * 9);   // the co-driver leans out to aim, and back in
      if (c.remote) { c.koT = Math.max(0, (c.koT || 0) - dt); c.flashT = Math.max(0, (c.flashT || 0) - dt); }
    }
    flush();
  }

  // events from the other machines
  function onEvent(e) {
    if (!e || typeof e !== 'object') return;
    const arr3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
    switch (e.k) {
      case 'hit': { const c = G.cars[e.car]; if (c && c.local && e.h && typeof e.h === 'object') applyHit(c, e.h); break; }
      case 'shell':
        if (arr3(e.p) && arr3(e.v) && (e.kind === 'grenade' || e.kind === 'rocket')) { W.shells.push({ kind: e.kind, p: e.p, v: e.v, life: e.kind === 'grenade' ? 1.7 : 2.6, real: false, by: -1 }); SFX[e.kind === 'grenade' ? 'grenade' : 'rpg'](); }
        break;
      case 'shot':
        if (arr3(e.a) && arr3(e.b)) { W.tracers.push({ a: e.a, b: e.b, col: String(e.col || '#fff').slice(0, 9), w: Math.min(.2, +e.w || .07), life: Math.min(.5, +e.life || .1) }); if (Math.hypot(e.a[0] - G.eye[0], e.a[2] - G.eye[2]) < 90) SFX.pistol(); }
        break;
      case 'rope': if (G.cars[e.a]) W.ropes.push(arr3(e.bp) ? { a: e.a, bp: e.bp, life: .4 } : { a: e.a, b: e.b, life: 1.4 }); break;
    }
  }

  // ---- AI: lean out, aim at a wheel or a head, and fire ----
  function ai(car, t, dt) {
    const out = { aim: false, fire: false };
    const a = car.ai, g = car.gun;
    if (!a || !g || !car.alive || car.finished || G.phase !== 'race' || car.cokoT > 0 || car.koT > 0) return out;
    const range = Math.min(GUNS[g.type].range, g.type === 'sniper' ? 160 : g.type === 'shotgun' ? 26 : 70);
    a.shootT = (a.shootT ?? rnd(2, 5)) - dt;
    const fw = qrot(car.q, [0, 0, 1]);
    let tg = null, bd = range;
    for (const c of G.cars) {
      if (c === car || !c.alive || c.finished) continue;
      const d = v3.sub(c.pos, car.pos), l = v3.len(d);
      if (l < bd && l > 4 && (d[0] * fw[0] + d[2] * fw[2]) / (Math.hypot(d[0], d[2]) || 1) > .7) { bd = l; tg = c; }
    }
    if (!tg) { a.shootT = Math.max(a.shootT, .4); return out; }
    if (a.shootT < .6) { out.aim = true; out.aimPt = tg.pos; }
    if (a.shootT <= 0) {
      a.shootT = rnd(2.2, 5.5) / a.caution;
      const u = Math.random(), from = gunPos(car);
      let P;   // a wheel, a head, or just the car
      if (u < .4) { const wh = WHEELS[Math.random() * 4 | 0]; P = v3.add(tg.pos, qrot(tg.q, [wh[0], wh[1] - .1, wh[2]])); }
      else if (u < .6) P = v3.add(tg.pos, qrot(tg.q, crewHeads(tg)[0]));
      else P = v3.add(tg.pos, [0, .3, 0]);
      P = v3.add(P, v3.mul(tg.vel, v3.len(v3.sub(P, from)) / (g.type === 'rpg' ? 70 : g.type === 'grenade' ? 34 : 400)));
      const err = bd * (g.type === 'sniper' ? .006 : .02) * (1.6 - a.caution);
      P = v3.add(P, [rnd(-err, err), rnd(-err, err), rnd(-err, err)]);
      out.fire = true; out.o = from; out.d = v3.norm(v3.sub(P, from)); out.aimPt = P;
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
      if (s.kind === 'grenade') GL.draw('sphere', M4.TRS(...s.p, 0, .55, .45, .55), '#4a6b3a', 1, (G.clock * 8 | 0) % 2 ? .6 : 0, 4);
      else {
        const d = v3.norm(s.v), R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))));
        GL.draw('cyl', M4.mul(R, M4.S(.3, 1.2, .3)), '#4a6b3a', 1, 0, 4);
        GL.draw('cone', M4.mul(R, M4.TRS(0, .85, 0, 0, .34, .5, .34)), '#8a8f98', 1, 0, 4);
        GL.draw('sphere', M4.mul(R, M4.TRS(0, -.8, 0, 0, .45, .7, .45)), '#ffb02a', 1, 1, 0, false);
      }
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

  return { W, arm, give, step, frame, draw, ai, onEvent, hit, applyHit, damage, reset, flush, fire, ray, gunPos };
})();
