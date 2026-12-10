'use strict';
// Cars: a rigid body with raycast suspension, tyre grip, drifting, airtime and impact impulses.
// Plus the AI driver and the car model.

const PH = { G: 26, K: 50, DAMP: 6.5, REST: .75, MAXF: 80, ENGINE: 9.5, VMAX: 55, BRAKE: 13, MU: 1.7, MU_REAR: 1.95, GRIPK: 11, WR: .45 };
const HALF = [1.0, .5, 2.1];
const WHEELS = [[-.95, -.25, 1.35, 1], [.95, -.25, 1.35, 1], [-.95, -.25, -1.35, 0], [.95, -.25, -1.35, 0]];
const IINV = [1 / 1.8, 1 / 2.0, 1 / 1.1];

const SKILL = {
  easy:   { caution: .5, speed: .8, noise: .18 },
  normal: { caution: .8, speed: .9, noise: .08 },
  hard:   { caution: .96, speed: 1.0, noise: .02 },
};

// ---- vector / quaternion helpers ----
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
function qrot(q, v) {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
function qconj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function qyaw(h) { return [0, Math.sin(h / 2), 0, Math.cos(h / 2)]; }
function Iw(car, v) { const b = qrot(qconj(car.q), v); return qrot(car.q, [b[0] * IINV[0], b[1] * IINV[1], b[2] * IINV[2]]); }

function makeCar(id, name, color, human, skill) {
  const s = SKILL[skill] || SKILL.normal;
  return {
    id, name, color, human, score: 0,
    ai: human ? null : { ...s, speed: s.speed * (.95 + Math.random() * .07), offset: (Math.random() - .5) * 2.4,
      think: 0, brakeT: 0, goT: 0, stuck: 0, reverse: 0, seed: Math.random() * 100 },
  };
}

function resetCar(car, x, z, h, world) {
  const g = world.groundAt(x, z);
  Object.assign(car, {
    pos: [x, (isFinite(g) ? g : 0) + .9, z], vel: [0, 0, 0], q: qyaw(h), w: [0, 0, 0],
    comp: [0, 0, 0, 0], contact: [false, false, false, false], wspin: [0, 0, 0, 0], slip: [0, 0, 0, 0], cpt: [null, null, null, null],
    steer: 0, alive: true, finished: false, dead: '', finishT: 0, boostT: 0, downT: 0, hit: 0, throttle: 0, handbrake: false, contacts: 0, cd: {},
  });
  car.x = x; car.z = z; car.y = car.pos[1];
}

function heading(car) { const f = qrot(car.q, [0, 0, 1]); return Math.atan2(f[0], f[2]); }
function speedOf(car) { return Math.hypot(car.vel[0], car.vel[2]); }

function applyImpulse(car, r, J) {
  car.vel = v3.add(car.vel, J);
  car.w = v3.add(car.w, Iw(car, v3.cross(r, J)));
}
// contact against something static at world point P with normal n
function contact(car, P, n, pen, e, mu) {
  car.pos = v3.add(car.pos, v3.mul(n, Math.min(pen, .5) * .7));
  const r = v3.sub(P, car.pos), vp = v3.add(car.vel, v3.cross(car.w, r)), vn = v3.dot(vp, n);
  if (vn >= 0) return 0;
  const k = 1 + v3.dot(n, v3.cross(Iw(car, v3.cross(r, n)), r));
  const j = -(1 + e) * vn / k;
  applyImpulse(car, r, v3.mul(n, j));
  const vt = v3.sub(vp, v3.mul(n, vn)), lt = v3.len(vt);
  if (lt > 1e-3) {
    const t = v3.mul(vt, 1 / lt), kt = 1 + v3.dot(t, v3.cross(Iw(car, v3.cross(r, t)), r));
    applyImpulse(car, r, v3.mul(t, -Math.min(lt / kt, mu * j)));
  }
  return -vn;
}

const CORNERS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x * HALF[0], y * HALF[1], z * HALF[2]]);
const SIDEPTS = [[-HALF[0], 0, 0], [HALF[0], 0, 0], [0, 0, HALF[2]], [0, 0, -HALF[2]], [-HALF[0], 0, HALF[2] * .5], [HALF[0], 0, HALF[2] * .5], [-HALF[0], 0, -HALF[2] * .5], [HALF[0], 0, -HALF[2] * .5]];

// one physics step. inp = {throttle -1..1, steer -1..1 (+ = right), handbrake}
function stepCar(car, inp, world, dt, now) {
  const up = qrot(car.q, [0, 1, 0]), fw = qrot(car.q, [0, 0, 1]);
  let F = [0, 0, 0], Tq = [0, 0, 0];
  const sp = v3.len(car.vel);
  // steering: quick to turn in, quicker to centre, less lock at speed
  const sIn = inp.steer, back = !sIn || Math.sign(sIn) !== Math.sign(car.steer);
  car.steer += (sIn - car.steer) * Math.min(1, dt * (back ? 16 : 10));
  car.throttle = inp.throttle; car.handbrake = !!inp.handbrake;
  const steerA = -car.steer * (.6 - .38 * Math.min(1, sp / 42));
  const surf = world.surfaceAt(car.pos[0], car.pos[2]);
  // latGrip: sideways grip, lonGrip: grip for speeding up/braking
  let latGrip = 1, lonGrip = 1, drive = 1, drag = 0, vmax = PH.VMAX, roll = .025;
  if (surf) {
    if (surf.type === 'grass') { latGrip = lonGrip = .82; drag = .5; }
    if (surf.type === 'ice') { latGrip = .1; lonGrip = .7; drive = 1.15; vmax = PH.VMAX * 1.25; roll = .004; }
    if (surf.type === 'mud') { latGrip = .3; lonGrip = .75; drive = .9; }
    if (surf.type === 'sand') { latGrip = .85; lonGrip = .9; drive = .4; drag = 1.7; }
  }
  car.onIce = surf && surf.type === 'ice';
  const sv = world.surfaceVel ? world.surfaceVel(car.pos[0], car.pos[2]) : null;
  car.boostT = Math.max(0, car.boostT - dt);
  let contacts = 0;
  for (let i = 0; i < 4; i++) {
    const wh = WHEELS[i], r = qrot(car.q, [wh[0], wh[1], wh[2]]), A = v3.add(car.pos, r);
    car.contact[i] = false;
    const g = world.groundAt(A[0], A[2]);
    if (!isFinite(g) || up[1] < .15) { car.comp[i] *= .8; continue; }
    const n = world.normalAt(A[0], A[2]), un = v3.dot(up, n);
    if (un < .2) { car.comp[i] *= .8; continue; }
    const d = (A[1] - g) * n[1] / un;     // distance along the suspension to the (sloped) ground
    if (d > PH.REST || d < -.8) { car.comp[i] *= .8; continue; }
    const c = PH.REST - d;
    car.comp[i] = c; car.contact[i] = true; contacts++;
    let vp = v3.add(car.vel, v3.cross(car.w, r));
    const fs = Math.max(0, Math.min(PH.MAXF, PH.K * c - PH.DAMP * v3.dot(vp, up)));
    if (sv) vp = v3.sub(vp, sv); // tyres grip the moving drum
    let wf = fw;
    if (wh[3]) { const ca = Math.cos(steerA), sa = Math.sin(steerA), cu = v3.cross(up, fw); wf = v3.add(v3.mul(fw, ca), v3.mul(cu, sa)); }
    wf = v3.norm(v3.sub(wf, v3.mul(n, v3.dot(wf, n))));
    const ws = v3.cross(n, wf);
    const vf = v3.dot(vp, wf), vs = v3.dot(vp, ws);
    let mu = (wh[3] ? PH.MU : PH.MU_REAR);
    let mLat = mu * latGrip * fs, mLon = mu * lonGrip * fs;
    if (car.handbrake && !wh[3]) mLat *= .38;
    let lat = -vs * PH.GRIPK, lon = 0;
    const th = inp.throttle;
    if (th > 0) lon = vf < -1 ? PH.BRAKE : PH.ENGINE * th * drive * Math.max(0, 1 - vf / vmax);
    else if (th < 0) lon = vf > 1 ? -PH.BRAKE : PH.ENGINE * th * .6 * Math.max(0, 1 + vf / 15);
    if (car.handbrake && !wh[3]) lon = -Math.sign(vf) * Math.min(PH.BRAKE, Math.abs(vf) * 20);
    lon -= vf * roll;
    // friction ellipse
    const e = Math.hypot(lat / Math.max(1e-3, mLat), lon / Math.max(1e-3, mLon));
    if (e > 1) { lat /= e; lon /= e; }
    const Ft = v3.add(v3.mul(wf, lon), v3.mul(ws, lat));
    const Fs = v3.mul(up, fs);
    F = v3.add(F, v3.add(Ft, Fs));
    Tq = v3.add(Tq, v3.add(v3.cross(r, Fs), v3.cross(v3.add(r, v3.mul(up, .15)), Ft)));
    car.slip[i] = Math.abs(vs) > 5.5 || (car.handbrake && !wh[3] && Math.abs(vf) > 6) ? Math.min(1, Math.abs(vs) / 12 + .3) : 0;
    car.cpt[i] = [A[0] - up[0] * d, g, A[2] - up[2] * d];
    car.wspin[i] += vf * dt / PH.WR;
  }
  car.contacts = contacts;
  car.airT = contacts ? 0 : (car.airT || 0) + dt;
  F[1] -= PH.G * (contacts ? 1 : .72);   // floatier jumps
  // stability: damp spinning when you're not asking to turn (unless drifting)
  if (contacts >= 3 && !car.handbrake) {
    const yawRate = v3.dot(car.w, up), fdir = Math.sign(v3.dot(car.vel, fw)) || 1, want = -car.steer * fdir * Math.min(1, sp / 8) * 1.6;
    Tq = v3.add(Tq, v3.mul(up, (want - yawRate) * (Math.abs(inp.steer) ? .5 : 1.4)));
  }
  if (surf && surf.type === 'boost' && contacts) { F = v3.add(F, [surf.dx * 70, 0, surf.dz * 70]); car.boostT = .7; }
  // air drag, ground drag, downforce
  F = v3.sub(F, v3.mul(car.vel, sp * (car.onIce ? .0035 : .0055) + drag));
  if (contacts) F = v3.sub(F, v3.mul(up, Math.min(sp * sp * .004, 9)));
  else {
    // a little air control, and a gentle self-righting
    const rt = qrot(car.q, [1, 0, 0]);
    Tq = v3.add(Tq, v3.mul(rt, inp.throttle * 3.4));
    Tq = v3.add(Tq, v3.mul(up, -inp.steer * 3.4));
    Tq = v3.add(Tq, v3.mul(v3.cross(up, [0, 1, 0]), 3));
    // on your side or roof: rock it back over with the steering
    if (car.touch && up[1] < .6 && inp.steer) { Tq = v3.add(Tq, v3.mul(fw, inp.steer * 30)); car.vel[1] += (up[1] < 0 ? 9 : 4) * dt; }
  }
  car.vel = v3.add(car.vel, v3.mul(F, dt));
  car.w = v3.add(car.w, v3.mul(Iw(car, Tq), dt));
  car.w = v3.mul(car.w, Math.exp(-(contacts ? 1.6 : 1.1) * dt));
  car.pos = v3.add(car.pos, v3.mul(car.vel, dt));
  const [qx, qy, qz, qw] = car.q, [wx, wy, wz] = car.w, h = .5 * dt;
  let q = [qx + h * (wx * qw + wy * qz - wz * qy), qy + h * (wy * qw + wz * qx - wx * qz), qz + h * (wz * qw + wx * qy - wy * qx), qw + h * (-wx * qx - wy * qy - wz * qz)];
  const ql = Math.hypot(...q); car.q = q.map(v => v / ql);

  // body vs ground
  car.hit = 0; car.touch = false;
  for (const c of CORNERS) {
    const P = v3.add(car.pos, qrot(car.q, c)), g = world.groundAt(P[0], P[2]);
    if (isFinite(g) && P[1] < g + .05 && P[1] > g - 2) { car.touch = true; if (P[1] < g) car.hit = Math.max(car.hit, contact(car, P, world.normalAt(P[0], P[2]), g - P[1], .1, .55)); }
  }
  // body vs walls, rails, posts, bumpers, trees
  for (const c of SIDEPTS.concat(CORNERS)) {
    const P = v3.add(car.pos, qrot(car.q, c)), s = world.pointSolid(P[0], P[1], P[2]);
    if (!s) continue;
    const imp = contact(car, P, [s.nx, s.ny || 0, s.nz], s.pen, .25, .25);
    car.hit = Math.max(car.hit, imp);
    if (s.bump) { car.vel = v3.add(car.vel, [s.nx * 24, 4, s.nz * 24]); s.bump.hitT = gameClock(); car.bumped = true; }
  }
  car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];

  // upside down or on its side for too long = out
  const upNow = qrot(car.q, [0, 1, 0]);
  if (upNow[1] < .35) car.downT += dt; else car.downT = Math.max(0, car.downT - dt * 2);
}

// cars as three spheres each
function collideCars(cars) {
  const pts = c => [-1.3, 0, 1.3].map(z => v3.add(c.pos, qrot(c.q, [0, 0, z])));
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!a.alive || !b.alive || a.finished || b.finished || (a.remote && b.remote)) continue;
    if (Math.hypot(a.x - b.x, a.z - b.z) > 6) continue;
    const pa = pts(a), pb = pts(b), R = 1.1;
    for (const p of pa) for (const q of pb) {
      const d = v3.sub(q, p), l = v3.len(d);
      if (l >= R * 2 || l < 1e-5) continue;
      const n = v3.mul(d, 1 / l), pen = R * 2 - l;
      const fa = a.remote ? 0 : b.remote ? 1 : .5, fb = 1 - fa;
      a.pos = v3.sub(a.pos, v3.mul(n, pen * fa)); b.pos = v3.add(b.pos, v3.mul(n, pen * fb));
      const ra = v3.sub(p, a.pos), rb = v3.sub(q, b.pos);
      const va = v3.add(a.vel, v3.cross(a.w, ra)), vb = v3.add(b.vel, v3.cross(b.w, rb));
      const vn = v3.dot(v3.sub(vb, va), n);
      if (vn >= 0) continue;
      const k = 2 + v3.dot(n, v3.cross(Iw(a, v3.cross(ra, n)), ra)) + v3.dot(n, v3.cross(Iw(b, v3.cross(rb, n)), rb));
      const jj = -(1.35) * vn / k;
      if (!a.remote) applyImpulse(a, ra, v3.mul(n, b.remote ? -jj * 1.4 : -jj));
      if (!b.remote) applyImpulse(b, rb, v3.mul(n, a.remote ? jj * 1.4 : jj));
      a.hit = Math.max(a.hit, -vn); b.hit = Math.max(b.hit, -vn); a.bonked = b.bonked = -vn;
    }
  }
}

// ---------------- AI driver ----------------
function aiWalk(car, world, steps) {
  const D = world.dist, T = world.track;
  let c = Math.floor(car.x / CELL), r = Math.floor(car.z / CELL);
  const val = (c, r) => (r < 0 || r >= T.h || c < 0 || c >= T.w) ? Infinity : D[r][c];
  if (!isFinite(val(c, r))) {
    let best = null, bd = Infinity;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (val(c + dc, r + dr) < bd) { bd = val(c + dc, r + dr); best = [c + dc, r + dr]; }
    if (best) [c, r] = best;
  }
  const pts = [];
  for (let s = 0; s < steps; s++) {
    let best = null, bd = val(c, r);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      if (dr && dc && !(world.passable(c + dc, r) && world.passable(c, r + dr))) continue;
      if (val(c + dc, r + dr) < bd) { bd = val(c + dc, r + dr); best = [c + dc, r + dr]; }
    }
    if (!best) break;
    [c, r] = best; pts.push([(c + .5) * CELL, (r + .5) * CELL, T.at(c, r)]);
  }
  return pts;
}
function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

function aiDrive(car, world, t, dt) {
  const ai = car.ai, sp = speedOf(car), h = heading(car);
  const near = 3 + Math.min(7, Math.floor(sp / 6));
  const pts = aiWalk(car, world, near + 8);
  if (!pts.length) return { throttle: .5, steer: 0 };
  const pick = k => pts[Math.min(pts.length - 1, k)];
  const a = pick(near - 2), b = pick(near - 1);
  let tx = (a[0] + b[0]) / 2, tz = (a[1] + b[1]) / 2;
  let dx = tx - car.x, dz = tz - car.z; const dl = Math.hypot(dx, dz) || 1;
  tx += -dz / dl * ai.offset; tz += dx / dl * ai.offset;
  dx = tx - car.x; dz = tz - car.z;
  const diff = wrapA(Math.atan2(dx, dz) - h);
  let steer = -Math.max(-1, Math.min(1, diff * 2.6 / (1 + sp / 22))) + car.w[1] * .3 + Math.sin(t * 2.1 + ai.seed) * ai.noise;
  const here = world.track.info(car.x, car.z);
  if (here && here.p.roller >= 0) { // stay on top of the log
    const ro = world.track.rollers[here.p.roller], hl = Math.hypot(ro.tx, ro.tz);
    const latV = car.vel[0] * ro.tz / hl - car.vel[2] * ro.tx / hl;
    steer = Math.max(-1, Math.min(1, here.lat * .22 + latV * .12 + (-diff * .5)));
  }
  // how sharp is the road ahead?
  const far = pick(pts.length - 1), vh = sp > 3 ? Math.atan2(car.vel[0], car.vel[2]) : h;
  const bend = Math.abs(wrapA(Math.atan2(far[0] - car.x, far[1] - car.z) - vh));
  const jump = pts.slice(0, near + 6).some(p => p[2] === 'J');
  let target = Math.max(13, Math.min(48, 50 - bend * 40)) * ai.speed;
  if (jump) target = 46;
  let throttle = sp < target ? 1 : sp > target + 4 ? -.7 : .25;
  if (Math.abs(diff) > 1.2 && sp > 10) throttle = -.4;

  ai.think -= dt; ai.brakeT -= dt; ai.goT -= dt;
  if (ai.think <= 0) {
    ai.think = .07;
    if (Math.random() < ai.caution) {
      const v = Math.max(sp, 12), ux = dx / (Math.hypot(dx, dz) || 1), uz = dz / (Math.hypot(dx, dz) || 1);
      let ahead = false, here = false;
      for (const k of [.12, .25, .4, .55, .75, .95, 1.15]) {
        if (world.deadlyAt(car.x + ux * (v * k + 2), car.z + uz * (v * k + 2), car.y, t + k, k)) ahead = true;
        if (world.deadlyAt(car.x, car.z, car.y, t + k, k)) here = true;
      }
      if (ahead && !here) ai.brakeT = .12;
      if (here) ai.goT = .2;
    }
  }
  if (qrot(car.q, [0, 1, 0])[1] < .6) return { throttle: 0, steer: 1 }; // flipped: rock it back
  if (!car.contacts) { // in the air: keep it level
    const f = qrot(car.q, [0, 0, 1]);
    return { throttle: f[1] < -.12 ? -.6 : f[1] > .2 ? .6 : 0, steer: 0 };
  }
  let waiting = false;
  if (ai.goT > 0) throttle = 1;
  else if (ai.brakeT > 0) { throttle = sp > 2 ? -1 : 0; waiting = true; }
  if (!waiting && sp < 2.5) ai.stuck += dt; else ai.stuck = 0;
  if (ai.stuck > 1.0) { ai.reverse = 1.1 + Math.random() * .5; ai.stuck = 0; }
  if (ai.reverse > 0) { ai.reverse -= dt; throttle = -1; steer = -steer; }
  return { throttle, steer: Math.max(-1, Math.min(1, steer)), handbrake: false };
}

// ---------------- drawing ----------------
function shade(hex, f) { const c = hexRGB(hex); return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; }
const CAR_STYLES = ['Sport', 'Muscle', 'Buggy', 'Van'];

function drawWheel(base, car, i, r, wide) {
  const wh = WHEELS[i], y = wh[1] - (PH.REST - car.comp[i]) + PH.WR;
  const steer = wh[3] ? -car.steer * (.5 - .3 * Math.min(1, speedOf(car) / 40)) : 0;
  const m = M4.chain(base, M4.T(wh[0] * 1.08, y, wh[2]), M4.RY(steer), M4.RX(car.wspin[i]), M4.RZ(Math.PI / 2));
  GL.draw('cyl', M4.mul(m, M4.S(r * 2, wide, r * 2)), '#15171c');
  GL.draw('cyl', M4.mul(m, M4.S(r * 1.25, wide + .03, r * 1.25)), '#2a2e36');
  GL.draw('cyl', M4.mul(m, M4.S(r * 1.05, wide + .05, r * 1.05)), '#c4ccd8', 1, 0, 4);
  for (let k = 0; k < 5; k++) GL.draw('box', M4.chain(m, M4.RY(k * 1.2566), M4.T(r * .3, 0, 0), M4.S(r * .6, wide + .08, .12)), '#8a93a3', 1, 0, 4);
}

// smooth car shells (built once): [z, centreY, halfHeight, halfWidth, topTaper]
const CAR_SHAPES = [
  { // Sport
    body: [[-2.15, .02, .28, .96, .85], [-2.0, .05, .36, 1.03, .85], [-1.5, .07, .40, 1.06, .82], [-.6, .05, .40, 1.05, .85], [.4, .02, .37, 1.05, .88],
      [1.2, -.03, .32, 1.04, .9], [1.8, -.08, .25, 1.0, .9], [2.15, -.12, .17, .93, .88], [2.25, -.14, .1, .8, .85]],
    glass: [[-1.35, .5, .06, .7, .8], [-1.1, .57, .2, .74, .72], [-.5, .62, .24, .76, .72], [.2, .58, .2, .78, .75], [.6, .48, .1, .8, .8], [.8, .42, .03, .8, .8]],
  },
  { // Muscle
    body: [[-2.25, .05, .32, .98, .92], [-2.1, .07, .42, 1.06, .92], [-1.2, .08, .44, 1.08, .92], [0, .07, .44, 1.08, .93], [1.2, .05, .42, 1.08, .94],
      [1.95, .02, .38, 1.06, .94], [2.25, -.02, .3, 1.0, .92], [2.32, -.05, .2, .9, .9]],
    glass: [[-1.25, .58, .05, .76, .8], [-1.0, .67, .2, .8, .75], [-.3, .72, .24, .82, .75], [.25, .66, .18, .84, .78], [.5, .55, .06, .85, .8]],
  },
  { // Buggy
    body: [[-1.95, -.05, .25, .82, .9], [-1.7, -.02, .34, .9, .92], [.3, -.02, .34, .9, .92], [1.3, -.08, .27, .82, .9], [1.95, -.15, .16, .62, .85], [2.05, -.17, .1, .5, .8]],
    glass: null,
  },
  { // Van
    body: [[-2.2, .4, .78, 1.0, .92], [-2.1, .42, .86, 1.06, .93], [.9, .42, .86, 1.07, .93], [1.35, .3, .74, 1.07, .92], [1.85, .1, .5, 1.05, .92],
      [2.2, 0, .4, 1.0, .9], [2.28, -.02, .3, .92, .9]],
    glass: null,
  },
];
let CAR_MESH = null;
function carMeshes() {
  if (!CAR_MESH) CAR_MESH = CAR_SHAPES.map(sh => ({ body: GL.loft(sh.body), glass: sh.glass ? GL.loft(sh.glass) : null }));
  return CAR_MESH;
}

function drawCar(car, world) {
  if (!car.alive) return;
  const base = M4.fromQuat(car.q, car.pos[0], car.pos[1], car.pos[2]);
  const P = (x, y, z, sx, sy, sz, rx = 0, ry = 0) => rx ? M4.chain(base, M4.T(x, y, z), M4.RX(rx), M4.S(sx, sy, sz)) : M4.mul(base, M4.TRS(x, y, z, ry, sx, sy, sz));
  const paint = car.color, dk = shade(car.color, .5), glass = '#101a28', chrome = '#d7dde6', black = '#14171d';
  const B = (m, col, mat = 4, emis = 0) => GL.draw('box', m, col, 1, emis, mat);
  const C = (m, col, mat = 4, emis = 0) => GL.draw('cyl', m, col, 1, emis, mat);
  const style = car.style || 0, mesh = carMeshes()[style];
  GL.draw(mesh.body, base, paint, 1, 0, GL.MAT.GLOSS);
  if (mesh.glass) GL.draw(mesh.glass, base, glass, 1, 0, GL.MAT.GLOSS);
  B(P(0, -.36, 0, 1.7, .12, 3.6), black, 0);                                   // underbody
  // lights: lenses plus a soft glow
  const brake = car.throttle < 0;
  const lights = (zf, zr, y, xs, w = .42) => {
    for (const s of [-1, 1]) {
      B(P(s * xs, y, zf, w, .14, .08), '#fff8d6', 4, 1);
      GL.draw('sphere', P(s * xs, y, zf + .12, w * 1.5, .35, .2), '#fff2b0', .25, 1, 0, false);
      B(P(s * xs, y, zr, w + .05, .12, .08), '#ff2a2a', 4, brake ? 1 : .5);
      if (brake) GL.draw('sphere', P(s * xs, y, zr - .12, w * 1.6, .35, .2), '#ff3030', .3, 1, 0, false);
    }
  };
  // racing roundel on both doors
  const side = (z, y, w) => { for (const s of [-1, 1]) C(M4.chain(base, M4.T(s * (w + .01), y, z), M4.RZ(Math.PI / 2), M4.S(.78, .04, .78)), '#f4f4f4', 4); };
  const mirrors = (z, y, w) => { for (const s of [-1, 1]) B(P(s * (w + .12), y, z, .22, .14, .16), black, 4); };
  switch (style) {
    case 0: { // Sport
      side(-.35, .12, 1.05);
      C(M4.chain(base, M4.T(1.06, .12, -.35), M4.RZ(Math.PI / 2), M4.S(.5, .05, .5)), dk, 4); C(M4.chain(base, M4.T(-1.06, .12, -.35), M4.RZ(Math.PI / 2), M4.S(.5, .05, .5)), dk, 4);
      B(P(0, .49, -.2, .34, .02, 3.6), '#ffffff', 4);                              // stripe
      for (const s of [-1, 1]) B(P(s * .72, .72, -1.95, .1, .42, .14), black, 4);
      B(P(0, .95, -2.0, 2.15, .07, .5), dk, 4); for (const s of [-1, 1]) B(P(s * 1.05, .9, -2.0, .06, .22, .55), dk, 4);
      B(P(0, -.22, 2.2, 1.3, .14, .1), black, 0);                               // grille
      mirrors(.55, .45, .95);
      for (const s of [-1, 1]) C(M4.chain(base, M4.T(s * .45, -.25, -2.2), M4.RX(Math.PI / 2), M4.S(.18, .2, .18)), chrome, 4);
      lights(2.12, -2.12, .08, .62);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .42, .42);
      break;
    }
    case 1: { // Muscle
      side(-.3, .15, 1.08);
      B(P(0, .54, 1.25, .7, .12, 1.1), black, 4);                                // hood scoop
      for (const s of [-1, 1]) B(P(s * .3, .52, 0, .22, .02, 4.4), '#ffffff', 4);   // twin stripes
      B(P(0, -.25, 2.3, 2.1, .2, .12), chrome, 4); B(P(0, -.25, -2.28, 2.1, .2, .12), chrome, 4);
      B(P(0, .02, 2.3, 1.4, .22, .06), black, 0);
      mirrors(.45, .52, 1.0);
      for (const s of [-1, 1]) C(M4.chain(base, M4.T(s * .6, -.4, -2.3), M4.RX(Math.PI / 2), M4.S(.2, .35, .2)), chrome, 4);
      lights(2.27, -2.27, .08, .7, .36);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .46, .52);
      break;
    }
    case 2: { // Buggy
      B(P(0, .2, -.2, .9, .5, .8), black, 0);                                   // seat
      const bar = '#e6e9ee';
      for (const sx of [-1, 1]) {
        B(P(sx * .72, .82, .35, .1, 1.2, .1), bar); B(P(sx * .72, .82, -.85, .1, 1.2, .1), bar);
        B(P(sx * .72, 1.42, -.25, .1, .1, 1.3), bar);
        B(M4.chain(base, M4.T(sx * .72, .95, .9), M4.RX(.6), M4.S(.1, .1, 1.3)), bar, 4);
      }
      B(P(0, 1.42, .35, 1.54, .1, .1), bar); B(P(0, 1.42, -.85, 1.54, .1, .1), bar);
      for (let k = -1; k <= 1; k++) B(P(k * .45, 1.55, .37, .32, .2, .12), '#fff8d6', 4, 1);
      C(M4.chain(base, M4.T(0, .45, -1.95), M4.RX(Math.PI / 2), M4.S(1.1, .35, 1.1)), black, 0);   // spare wheel
      B(P(0, -.1, 2.05, 1.2, .2, .15), dk, 4);
      lights(1.98, -1.9, -.02, .5, .3);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .52, .62);
      break;
    }
    default: { // Van
      for (const s of [-1, 1]) { B(P(s * 1.075, .82, .3, .03, .5, 1.0), glass, 4); B(P(s * 1.075, .82, -1.0, .03, .5, 1.6), glass, 4); }
      B(M4.chain(base, M4.T(0, .95, 1.35), M4.RX(-.55), M4.S(1.9, .7, .06)), glass, 4);
      B(P(0, .82, -2.24, 1.6, .5, .04), glass, 4);
      side(-.4, .35, 1.07);
      B(P(0, 1.33, -.4, 1.7, .06, 2.6), '#2a2e36', 0);
      for (const z of [-1.5, -.4, .7]) B(P(0, 1.42, z, 1.8, .08, .08), '#9aa3b2', 4);
      B(P(0, -.25, 2.25, 2.0, .25, .14), black, 0);
      mirrors(1.05, .75, 1.05);
      lights(2.25, -2.25, .1, .7, .36);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .46, .5);
      break;
    }
  }
  if (car.boostT > 0) for (const s of [-1, 1]) {
    const f = M4.chain(base, M4.T(s * .5, -.05, -2.5 - Math.random() * .4), M4.RX(-Math.PI / 2), M4.S(.55, 1.6 + Math.random() * .8, .55));
    GL.draw('cone', f, '#ff8a1f', .9, 1, 0, false);
  }
}
