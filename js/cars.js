'use strict';
// Cars: a rigid body with raycast suspension, tyre grip, drifting, airtime and impact impulses.
// Plus the AI driver and the car model.

const PH = { G: 26, K: 50, DAMP: 6.5, REST: .75, MAXF: 80, ENGINE: 9.5, VMAX: 55, BRAKE: 13, MU: 1.7, MU_REAR: 1.95, GRIPK: 11, WR: .45 };
const HALF = [1.0, .5, 2.1];
const WHEELS = [[-.95, -.25, 1.35, 1], [.95, -.25, 1.35, 1], [-.95, -.25, -1.35, 0], [.95, -.25, -1.35, 0]];
const IINV = [1 / 1.8, 1 / 2.0, 1 / 1.1];
// the monster truck sits on long legs and huge wheels
const MONSTER_WHEELS = [[-1.15, -.5, 1.45, 1], [1.15, -.5, 1.45, 1], [-1.15, -.5, -1.4, 0], [1.15, -.5, -1.4, 0]];
// spd: top speed, acc: pick-up, grip, wt: weight (heavier = harder to knock about), hp: how much damage it takes
// every car drives exactly the same: the garage is looks only
const CAR_STATS = [
  { price: 0,   desc: 'The classic. Low, sleek and pointy.' },
  { price: 0,   desc: 'A big lump of American steel with a bonnet scoop.' },
  { price: 0,   desc: 'Roll cage, fat tyres, no roof.' },
  { price: 0,   desc: 'A boxy van. Room for the whole crew.' },
  { price: 350, desc: 'Massive wheels and a pickup bed.' },
  { price: 450, desc: 'A long thin race car. Your co-driver rides on the back.' },
  { price: 250, desc: 'Giant cone on the roof. Press H for the tune.' },
];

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
  car.wh = WHEELS; car.rest = PH.REST; car.rightT = 0; car.downT = 0;
  const g = world.groundAt(x, z);
  Object.assign(car, {
    pos: [x, (isFinite(g) ? g : 0) + .9, z], vel: [0, 0, 0], q: qyaw(h), w: [0, 0, 0],
    comp: [0, 0, 0, 0], contact: [false, false, false, false], wspin: [0, 0, 0, 0], slip: [0, 0, 0, 0], cpt: [null, null, null, null],
    steer: 0, alive: true, finished: false, dead: '', finishT: 0, boostT: 0, downT: 0, hit: 0, throttle: 0, handbrake: false, contacts: 0, cd: {}, fly: null,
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
  // people get a slightly softer wheel than the AI: it winds on over about a fifth of a second (less at speed) and springs back quickly
  const sIn = inp.steer, back = !sIn || Math.sign(sIn) !== Math.sign(car.steer);
  const rIn = car.ai ? 10 : 7.5 - 2.5 * Math.min(1, sp0(car) / 45), rBack = car.ai ? 16 : 12;
  car.steer += (sIn - car.steer) * Math.min(1, dt * (back ? rBack : rIn));
  car.throttle = inp.throttle; car.handbrake = !!inp.handbrake;
  const steerA = -car.steer * (.6 - .38 * Math.min(1, sp / 42));
  let surf = world.surfaceAt(car.pos[0], car.pos[2]);
  const WH = car.wh || WHEELS, REST = car.rest || PH.REST;
  // splashes stick to your tyres for a bit after you leave them
  if (surf && (surf.type === 'mud' || surf.type === 'ice' || surf.type === 'glue' || surf.type === 'sand')) { car.coat = surf.type; car.coatT = 2.5; }
  const coated = !surf && car.coatT > 0 ? car.coat : null;
  if (surf && surf.type === 'lava') car.fireT = Math.max(car.fireT || 0, 3);
  // latGrip: sideways grip, lonGrip: grip for speeding up/braking
  let latGrip = 1, lonGrip = 1, drive = 1, drag = 0, vmax = PH.VMAX, roll = .025;
  if (surf) {
    if (surf.type === 'grass') { latGrip *= .82; lonGrip = .82; drag = .5; }
    if (surf.type === 'ice') { latGrip = .1; lonGrip = .7; drive *= 1.15; vmax *= 1.25; roll = .004; }
    if (surf.type === 'mud') { latGrip = .3; lonGrip = .75; drive *= .9; }
    if (surf.type === 'sand') { latGrip *= .85; lonGrip = .9; drive *= .4; drag = 1.7; }
    if (surf.type === 'glue') { drive *= .3; drag = 2.6; }
    if (surf.type === 'lava') { drive *= .55; drag = 1.2; }
    if (surf.type === 'bouncy') { latGrip *= .8; }
  }
  if (coated === 'mud' || coated === 'ice') latGrip *= .55;
  if (coated === 'glue') { drive *= .65; drag = .8; }
  if (coated === 'sand') drive *= .8;
  if (car.frzT > 0) { latGrip *= .22; lonGrip *= .35; drive *= .3; }   // frozen solid: a fridge on ice
  car.onIce = surf && surf.type === 'ice';
  const sv = world.surfaceVel ? world.surfaceVel(car.pos[0], car.pos[2]) : null;
  car.boostT = Math.max(0, car.boostT - dt);
  let contacts = 0;
  for (let i = 0; i < 4; i++) {
    const wh = WH[i], r = qrot(car.q, [wh[0], wh[1], wh[2]]), A = v3.add(car.pos, r), popped = car.pop && car.pop[i];
    car.contact[i] = false;
    const g = world.groundAt(A[0], A[2]);
    if (!isFinite(g) || up[1] < .15) { car.comp[i] *= .8; continue; }
    const n = world.normalAt(A[0], A[2]), un = v3.dot(up, n);
    if (un < .2) { car.comp[i] *= .8; continue; }
    const d = (A[1] - g) * n[1] / un;     // distance along the suspension to the (sloped) ground
    const off = car.wOff === i, rest = REST - (off ? .36 : popped ? .2 : 0);   // a flat tyre sits low; no wheel at all drags on the hub
    if (d > rest || d < -.8) { car.comp[i] *= .8; continue; }
    const c = rest - d;
    car.comp[i] = c; car.contact[i] = true; contacts++;
    let vp = v3.add(car.vel, v3.cross(car.w, r));
    const fs = Math.max(0, Math.min(PH.MAXF, PH.K * c - PH.DAMP * v3.dot(vp, up)));
    if (sv) vp = v3.sub(vp, sv); // tyres grip the moving drum
    let wf = fw;
    if (wh[3]) { const ca = Math.cos(steerA), sa = Math.sin(steerA), cu = v3.cross(up, fw); wf = v3.add(v3.mul(fw, ca), v3.mul(cu, sa)); }
    wf = v3.norm(v3.sub(wf, v3.mul(n, v3.dot(wf, n))));
    const ws = v3.cross(n, wf);
    const vf = v3.dot(vp, wf), vs = v3.dot(vp, ws);
    let mu = (wh[3] ? PH.MU : PH.MU_REAR) * (off ? .5 : popped ? .45 : 1);
    let mLat = mu * latGrip * fs, mLon = mu * lonGrip * fs;
    if (car.handbrake && !wh[3]) mLat *= .38;
    let lat = -vs * PH.GRIPK, lon = 0;
    const th = inp.throttle;
    if (th > 0) lon = vf < -1 ? PH.BRAKE : PH.ENGINE * th * drive * (off ? 0 : popped ? .7 : 1) * Math.max(0, 1 - vf / vmax);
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
  // the bouncy castle: every time you touch down it throws you back up
  car.bounceT = (car.bounceT || 0) - dt;
  if (surf && surf.type === 'bouncy' && contacts && car.bounceT <= 0) {
    car.vel = [car.vel[0], Math.max(car.vel[1], 6.5), car.vel[2]];
    car.bounceT = .75;
    if (typeof G !== 'undefined' && car === G.follow && typeof SFX !== 'undefined') SFX.boing();
  }
  car.airT = contacts ? 0 : (car.airT || 0) + dt;
  F[1] -= PH.G * (contacts ? 1 : .72);   // floatier jumps
  // stability: damp spinning when you're not asking to turn (unless drifting)
  if (contacts >= 3 && !car.handbrake) {
    const yawRate = v3.dot(car.w, up), fdir = Math.sign(v3.dot(car.vel, fw)) || 1, want = -car.steer * fdir * Math.min(1, sp / 8) * 1.6;
    Tq = v3.add(Tq, v3.mul(up, (want - yawRate) * (car.ai ? (Math.abs(inp.steer) ? .5 : 1.4) : 1.4 - .9 * Math.min(1, Math.abs(car.steer) * 3))));   // steady the yaw: firmly when the wheel is straight, gently while turning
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
  // every touching point gets its bounce, but the car is only pushed back out once, by the deepest one:
  // pushing out once per point added up and made the car jump forwards on dips and along rails
  const touches = [];
  for (const c of CORNERS) {
    const P = v3.add(car.pos, qrot(car.q, c)), g = world.groundAt(P[0], P[2]);
    if (isFinite(g) && P[1] < g + .05 && P[1] > g - 1) { car.touch = true; if (P[1] < g) touches.push([P, world.normalAt(P[0], P[2]), g - P[1], .1, .55]); }
  }
  // body vs rails, the boom gate and the spinning tube's wall
  for (const c of SIDEPTS.concat(CORNERS)) {
    const P = v3.add(car.pos, qrot(car.q, c)), s = world.pointSolid(P[0], P[1], P[2]);
    if (s) { touches.push([P, [s.nx, s.ny || 0, s.nz], Math.max(0, s.pen), .25, .25]); car.touchRail = .12; }
  }
  if (touches.length) {
    let deep = touches[0]; for (const t of touches) if (t[2] > deep[2]) deep = t;
    car.pos = v3.add(car.pos, v3.mul(deep[1], Math.min(deep[2], .5) * .7));
    for (const [P, n, , e, mu] of touches) car.hit = Math.max(car.hit, contact(car, P, n, 0, e, mu));
  }
  bodyVsSolids(car, world);
  car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];

  // upside down or on its side for too long = out
  const upNow = qrot(car.q, [0, 1, 0]);
  if (upNow[1] < .35) car.downT += dt; else car.downT = Math.max(0, car.downT - dt * 2);
  // stuck on your roof or side: after a moment the car hops up and rolls itself back onto its wheels
  if (car.rightT > 0) {
    car.rightT -= dt;
    const ax = v3.cross(upNow, [0, 1, 0]), al = v3.len(ax), err = Math.acos(Math.max(-1, Math.min(1, upNow[1])));
    const axis = al > .05 ? v3.mul(ax, 1 / al) : qrot(car.q, [0, 0, 1]);      // flat on the roof: roll about the nose
    car.w = v3.mul(axis, Math.min(8, err * 6 + .5));
    if (upNow[1] > .93) { car.rightT = 0; car.w = v3.mul(car.w, .2); }
  } else if (car.downT > 1 && car.touch && v3.len(car.vel) < 7) {
    car.rightT = 1.1; car.vel = [car.vel[0] * .3, 7.5, car.vel[2] * .3];
  }
}

// the car's footprint (a box seen from above) against posts, poles, trees, trap bases and blocks.
// Done as whole shapes, so nothing thin can slip between test points and end up inside the car.
function bodyVsSolids(car, world) {
  if (!world.solidsNear) return;
  const f3 = qrot(car.q, [0, 0, 1]), fl = Math.hypot(f3[0], f3[2]);
  if (fl < .3) return;                                   // nose straight up or down: leave it to the ground
  const fx = f3[0] / fl, fz = f3[2] / fl, rx = fz, rz = -fx, HX = HALF[0] + .05, HZ = HALF[2] + .05;
  const yLo = car.pos[1] - .55, yHi = car.pos[1] + .8;
  const { circ, boxes } = world.solidsNear(car.pos[0], car.pos[2], fx, fz);
  const hitAt = (lx, lz, nx, nz, pen, bump) => {
    const P = [car.pos[0] + rx * lx + fx * lz, car.pos[1], car.pos[2] + rz * lx + fz * lz];
    car.hit = Math.max(car.hit, contact(car, P, [nx, 0, nz], Math.min(pen, 1.2), .25, .25)); car.touchRail = .12;
    if (bump) { const k = bump.perm ? 16 : 34; car.vel = v3.add(car.vel, [nx * k, 7, nz * k]); bump.hitT = gameClock(); car.bumped = true; }
  };
  for (const [cx, cz, r, y0, y1, bump] of circ) {
    if (yHi < y0 || yLo > y1) continue;
    const dx = cx - car.pos[0], dz = cz - car.pos[2];
    if (dx * dx + dz * dz > (r + 2.6) * (r + 2.6)) continue;
    const lx = dx * rx + dz * rz, lz = dx * fx + dz * fz;    // the circle's centre in the car's frame
    const qx = Math.max(-HX, Math.min(HX, lx)), qz = Math.max(-HZ, Math.min(HZ, lz));
    let ex = qx - lx, ez = qz - lz, d = Math.hypot(ex, ez), pen, nlx, nlz;
    if (d > 1e-4) { if (d >= r) continue; pen = r - d; nlx = ex / d; nlz = ez / d; }
    else { // the centre is inside the car: push out the short way
      const px = HX - Math.abs(lx), pz = HZ - Math.abs(lz);
      if (px < pz) { nlx = -Math.sign(lx) || 1; nlz = 0; pen = px + r; } else { nlz = -Math.sign(lz) || 1; nlx = 0; pen = pz + r; }
    }
    hitAt(qx, qz, nlx * rx + nlz * fx, nlx * rz + nlz * fz, pen, bump);
  }
  for (const b of boxes) {
    if (yHi < b.y0 || yLo > b.y1 - .25) continue;            // above the top: you're driving on it
    // separating axes: the car's two and the block's two
    const bx = [b.cos, -b.sin], bz = [b.sin, b.cos], D = [b.x - car.pos[0], b.z - car.pos[2]];
    const axes = [[rx, rz], [fx, fz], bx, bz];
    let best = null;
    for (const a of axes) {
      const ra = HX * Math.abs(rx * a[0] + rz * a[1]) + HZ * Math.abs(fx * a[0] + fz * a[1]);
      const rb = b.hx * Math.abs(bx[0] * a[0] + bx[1] * a[1]) + b.hz * Math.abs(bz[0] * a[0] + bz[1] * a[1]);
      const dist = D[0] * a[0] + D[1] * a[1], ov = ra + rb - Math.abs(dist);
      if (ov <= 0) { best = null; break; }
      if (!best || ov < best.ov) best = { ov, n: dist > 0 ? [-a[0], -a[1]] : [a[0], a[1]] };   // n points from the block to the car
    }
    if (!best) continue;
    // touch at the car corner pushed deepest into the block
    let bl = null, bd = Infinity;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const lx = sx * HX, lz = sz * HZ, wx = rx * lx + fx * lz, wz = rz * lx + fz * lz, k = wx * best.n[0] + wz * best.n[1];
      if (k < bd) { bd = k; bl = [lx, lz]; }
    }
    hitAt(bl[0], bl[1], best.n[0], best.n[1], best.ov);
  }
}

// the garage mods on the body: livery, spoiler, underglow, exhausts
function drawMods(car, base, style, paint) {
  const acc = car.accent || '#ffffff', LK = carLook(style), B = (m, col, mat = 4, e = 0) => GL.draw('box', m, col, 1, e, mat);
  const P = (x, y, z, sx, sy, sz) => M4.mul(base, M4.TRS(x, y, z, 0, sx, sy, sz));
  const along = (z0, z1, n, fn) => { for (let k = 0; k < n; k++) { const za = z0 + (z1 - z0) * k / n, zb = z0 + (z1 - z0) * (k + 1) / n; fn(za, zb, shapeAt(style, za), shapeAt(style, zb)); } };
  const topSeg = (za, zb, ya, yb, x, w, col) => { const L = Math.hypot(zb - za, yb - ya); B(M4.chain(base, M4.T(x, (ya + yb) / 2, (za + zb) / 2), M4.RX(-Math.atan2(yb - ya, zb - za)), M4.S(w, .015, L + .01)), col, GL.MAT.CAR); };
  const lv = car.livery || 'none', open = style === 2 || style === 5;
  if (lv === 'stripes' && !open) along(-LK.front + .1, LK.front - .1, 16, (za, zb, a, b) => { for (const sx of [-.22, .22]) topSeg(za, zb, a.cy + a.hh + .012, b.cy + b.hh + .012, sx, .2, acc); });
  if (lv === 'twotone' && !open) for (const sg of [-1, 1]) along(-LK.front + .15, LK.front - .15, 12, (za, zb, a) => B(P(sg * (a.hw + .008), a.cy - a.hh * .45, (za + zb) / 2, .012, a.hh * .7, zb - za + .01), acc, GL.MAT.CAR));
  if (lv === 'checker' && !open) for (const sg of [-1, 1]) along(-LK.front + .4, LK.front - .4, 18, (za, zb, a) => { for (const row of [0, 1]) B(P(sg * (a.hw + .009), a.cy + .02 + row * .13, (za + zb) / 2, .012, .13, zb - za), ((Math.round(za * 4.4) + row) % 2) ? '#14171d' : '#f4f4f4', 4); });
  if (lv === 'flames' && !open) for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) { // tongues of flame licking back from the front wheels
    const z = LK.front - .5, sh = shapeAt(style, z - .8), len = 1.3 + (k % 2) * .7 + (2 - Math.abs(k - 2)) * .35, y = sh.cy - sh.hh * .1 + (k - 2) * .13;
    GL.draw('cone', M4.chain(base, M4.T(sg * (sh.hw + .012), y, z - len / 2), M4.RX(-Math.PI / 2), M4.S(.025, len, .36 - Math.abs(k - 2) * .05)), k % 2 ? acc : '#ff8a1f', 1, .2, 4);
    GL.draw('cone', M4.chain(base, M4.T(sg * (sh.hw + .02), y, z - len * .35), M4.RX(-Math.PI / 2), M4.S(.025, len * .65, .2 - Math.abs(k - 2) * .03)), '#ffd23a', 1, .3, 4);
  }
  if (lv === 'number') { // a white roundel on the bonnet with your number in it
    const z = (LK.bon[0] + LK.bon[1]) / 2, sh = shapeAt(style, z), y = sh.cy + sh.hh + .015, n = (car.id % 9) + 1;
    GL.draw('cyl', M4.mul(base, M4.TRS(0, y, z, 0, .8, .02, .8)), '#f4f4f4', 1, 0, 4);
    const SEG = [[0, .12, .14, .03], [.065, .06, .03, .13], [.065, -.06, .03, .13], [0, -.12, .14, .03], [-.065, -.06, .03, .13], [-.065, .06, .03, .13], [0, 0, .14, .03]];
    const ON = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f][n];
    SEG.forEach(([x, zz, w, d], i) => { if (ON & (1 << i)) B(P(x * 1.6, y + .012, z - zz * 1.6, w * 1.6, .01, d * 1.6), '#14171d', 4); });
  }
  // spoilers sit on the tail
  const sp = car.spoiler || 'none';
  if (sp !== 'none' && style !== 5 && style !== 2) {
    const z = -LK.front + .3, sh = shapeAt(style, z), top = sh.cy + sh.hh, w = sh.hw * sh.tp * 1.9;
    if (sp === 'lip') B(M4.chain(base, M4.T(0, top + .05, z - .1), M4.RX(-.35), M4.S(w, .05, .3)), paint, GL.MAT.CAR);
    if (sp === 'duck') B(M4.chain(base, M4.T(0, top + .1, z - .05), M4.RX(-.6), M4.S(w + .05, .08, .45)), paint, GL.MAT.CAR);
    if (sp === 'wing') { for (const sx of [-1, 1]) B(P(sx * w * .32, top + .28, z + .05, .07, .5, .18), '#22252c'); B(M4.chain(base, M4.T(0, top + .55, z - .05), M4.RX(.12), M4.S(w + .25, .07, .5)), acc, GL.MAT.CAR); for (const sx of [-1, 1]) B(P(sx * (w / 2 + .13), top + .52, z - .05, .04, .26, .56), '#22252c'); }
  }
  // underglow: a neon strip and a pool of light on the road
  if (car.glow && GLOW_COL[car.glow] && style !== 5) {
    const col = GLOW_COL[car.glow], pulse = .75 + Math.sin(G.clock * 4 + car.id) * .12;
    B(P(0, -.3, 0, 1.75, .04, 3.7), col, 0, 1);
    GL.draw('sphere', M4.mul(base, M4.TRS(0, -.62, 0, 0, 3.4, .06, 5.8)), col, .32 * pulse, 1, 0, false);
  }
  // exhausts
  const ex = car.exhaust || 'std';
  if (ex !== 'std' && style !== 5) {
    const z = -LK.front - .05, y = -.22;
    for (const sx of [-.45, .45]) {
      GL.draw('cyl', M4.chain(base, M4.T(sx, y, z), M4.RX(Math.PI / 2), M4.S(.26, .3, .26)), '#d7dde6', 1, 0, GL.MAT.GLOSS);
      GL.draw('cyl', M4.chain(base, M4.T(sx, y, z - .1), M4.RX(Math.PI / 2), M4.S(.17, .12, .17)), '#0b0d12', 1, 0, 4);
      if (ex === 'flames' && car.popT > 0) GL.draw('cone', M4.chain(base, M4.T(sx, y, z - .45 - Math.random() * .2), M4.RX(-Math.PI / 2), M4.S(.28, .8 + Math.random() * .5, .28)), Math.random() < .5 ? '#ff8a1f' : '#ffd23a', .9, 1, 0, false);
    }
  }
}

// cars as three spheres each. collideCars.hits lists every bump this step: [a, b, speed, normal a->b]
function collideCars(cars) {
  collideCars.hits = [];
  const pts = c => [-1.3, 0, 1.3].map(z => v3.add(c.pos, qrot(c.q, [0, 0, z])));
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!a.alive || !b.alive || a.finished || b.finished || (a.remote && b.remote) || a.fly || b.fly) continue;   // cars bouncing across a bumper bridge pass through each other
    if (Math.hypot(a.x - b.x, a.z - b.z) > 6) continue;
    const pa = pts(a), pb = pts(b), R = 1.1;
    for (const p of pa) for (const q of pb) {
      const d = v3.sub(q, p), l = v3.len(d);
      if (l >= R * 2 || l < 1e-5) continue;
      const n = v3.mul(d, 1 / l), pen = R * 2 - l;
      const ima = a.im || 1, imb = b.im || 1;
      const fa = a.remote ? 0 : b.remote ? 1 : ima / (ima + imb), fb = 1 - fa;
      a.pos = v3.sub(a.pos, v3.mul(n, pen * fa)); b.pos = v3.add(b.pos, v3.mul(n, pen * fb));
      const ra = v3.sub(p, a.pos), rb = v3.sub(q, b.pos);
      const va = v3.add(a.vel, v3.cross(a.w, ra)), vb = v3.add(b.vel, v3.cross(b.w, rb));
      const vn = v3.dot(v3.sub(vb, va), n);
      if (vn >= 0) continue;
      const k = ima + imb + v3.dot(n, v3.cross(Iw(a, v3.cross(ra, n)), ra)) * ima + v3.dot(n, v3.cross(Iw(b, v3.cross(rb, n)), rb)) * imb;
      const jj = -(1.35) * vn / k;
      if (!a.remote) applyImpulse(a, ra, v3.mul(n, (b.remote ? -jj * 1.4 : -jj) * ima));
      if (!b.remote) applyImpulse(b, rb, v3.mul(n, (a.remote ? jj * 1.4 : jj) * imb));
      a.hit = Math.max(a.hit, -vn); b.hit = Math.max(b.hit, -vn); a.bonked = b.bonked = -vn;
      collideCars.hits.push([a, b, -vn, n]);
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

function sp0(car) { return Math.hypot(car.vel[0], car.vel[2]); }
function aiDrive(car, world, t, dt) {
  const ai = car.ai, sp = speedOf(car), h = heading(car);
  const near = 3 + Math.min(7, Math.floor(sp / 6));
  const pts = aiWalk(car, world, near + 8);
  if (!pts.length) return { throttle: .5, steer: 0 };
  const pick = k => pts[Math.min(pts.length - 1, k)];
  const a = pick(near - 2), b = pick(near - 1);
  let tx = (a[0] + b[0]) / 2, tz = (a[1] + b[1]) / 2;
  let dx = tx - car.x, dz = tz - car.z; const dl = Math.hypot(dx, dz) || 1;
  const ahead = world.track.info(pick(pts.length - 1)[0], pick(pts.length - 1)[1]), here0 = world.track.info(car.x, car.z);
  const onLog = (ahead && ahead.p.roller >= 0) || (here0 && here0.p.roller >= 0);
  if (!onLog) { tx += -dz / dl * ai.offset; tz += dx / dl * ai.offset; }
  else { // line up with the log's own axis well before getting on, and aim along it
    const ro = world.track.rollers[(ahead && ahead.p.roller >= 0 ? ahead : here0).p.roller], hl = Math.hypot(ro.tx, ro.tz), ux = ro.tx / hl, uz = ro.tz / hl;
    const along = Math.max(0, Math.min(ro.len * hl, (car.x - ro.ax) * ux + (car.z - ro.az) * uz + 14));
    tx = ro.ax + ux * along; tz = ro.az + uz * along;
  }
  { // the station street: keep well to one side of the rails in the middle, the express comes straight down them
    const tin = world.track.info(tx, tz);
    if (!onLog && tin && tin.p.ledge && !tin.p.gap) { const p = tin.p, lat = p.ledge * p.w * .5; tx = p.x + p.tz * lat; tz = p.z - p.tx * lat; }   // ledges: hug the cliff, away from the drop
    if (!onLog && tin && tin.p.street) { const side = (ai.seed | 0) % 2 ? 1 : -1, p = tin.p, lat = side * p.w * .55; tx = p.x + p.tz * lat; tz = p.z - p.tx * lat; }
  }
  dx = tx - car.x; dz = tz - car.z;
  const diff = wrapA(Math.atan2(dx, dz) - h);
  let steer = -Math.max(-1, Math.min(1, diff * 2.6 / (1 + sp / 22))) + car.w[1] * .3 + Math.sin(t * 2.1 + ai.seed) * ai.noise;
  const here = world.track.info(car.x, car.z);
  if (here && here.p.roller >= 0) { // stay on top of the log
    const ro = world.track.rollers[here.p.roller], hl = Math.hypot(ro.tx, ro.tz);
    const latV = car.vel[0] * ro.tz / hl - car.vel[2] * ro.tx / hl;
    const dAx = wrapA(Math.atan2(ro.tx, ro.tz) - h);   // line up with the drum itself, not the road under it
    steer = Math.max(-1, Math.min(1, here.lat * .3 + latV * .2 - dAx * 1.2));
  }
  // how sharp is the road ahead?
  const far = pick(pts.length - 1), vh = sp > 3 ? Math.atan2(car.vel[0], car.vel[2]) : h;
  const bend = Math.abs(wrapA(Math.atan2(far[0] - car.x, far[1] - car.z) - vh));
  const jump = pts.slice(0, near + 6).some(p => p[2] === 'J');
  let target = Math.max(13, Math.min(48, 50 - bend * 40)) * ai.speed;
  if (jump) target = 46;
  let throttle = sp < target ? 1 : sp > target + 4 ? -.7 : .25;
  if (Math.abs(diff) > 1.2 && sp > 10) throttle = -.4;
  // drawbridges: either hit them fast enough to jump the gap, or wait for them to come down
  if (here && world.track.dbs.length) for (let k = 0; k < world.track.dbs.length; k++) {
    const d = world.track.dbs[k], ahead = d.s0 - here.s;
    if (ahead > 0 && ahead < 45 && here.p.db < 0) {
      const T = world.track, v = Math.max(sp, 22), a = T.dbA(k, T.time), a2 = T.dbA(k, T.time + ahead / v), a3 = T.dbA(k, T.time + (ahead + d.s1 - d.s0) / v);
      const risky = a > .05 || a2 > .05 || a3 > .05;
      if (risky && sp < 28) throttle = ahead < 20 ? -1 : Math.min(throttle, 0);
      else if (!risky) throttle = 1;
    }
  }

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
  // properly wedged (reversing hasn't helped for 5 s): hop back towards the middle of the road
  ai.wedged = sp < 1.2 ? (ai.wedged || 0) + dt : 0;
  if (ai.wedged > 5) {
    const inf = world.track.info(car.x, car.z);
    if (inf) { const p = inf.p, sg = -Math.sign(inf.lat) || 1; car.vel = [p.tz * sg * 5 + p.tx * 4, 6, -p.tx * sg * 5 + p.tz * 4]; }
    ai.wedged = 0;
  }
  return { throttle, steer: Math.max(-1, Math.min(1, steer)), handbrake: false };
}

// ---------------- drawing ----------------
function shade(hex, f) { const c = hexRGB(hex); return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; }
const CAR_STYLES = ['Sport', 'Muscle', 'Buggy', 'Van', 'Monster Truck', 'Formula', 'Ice Cream Van'];

function drawWheel(base, car, i, r, wide) {
  if (car.wOff === i) { // just the bare hub and a stub of axle
    const WH = car.wh || WHEELS, wh = WH[i];
    GL.draw('cyl', M4.chain(base, M4.T(wh[0] * .95, wh[1] - (car.rest || PH.REST) + .2 + r * .6, wh[2]), M4.RZ(Math.PI / 2), M4.S(.32, .3, .32)), '#7a808a', 1, 0, 4);
    return;
  }
  const WH = car.wh || WHEELS, wh = WH[i], popped = car.pop && car.pop[i];
  if (popped) r *= .74;
  const y = wh[1] - ((car.rest || PH.REST) - (popped ? .2 : 0) - car.comp[i]) + r;
  const steer = wh[3] ? -car.steer * (.5 - .3 * Math.min(1, speedOf(car) / 40)) : 0;
  const m = M4.chain(base, M4.T(wh[0] * 1.08, y, wh[2]), M4.RY(steer), M4.RX(car.wspin[i]), M4.RZ(Math.PI / 2));
  if (!popped) GL.draw('cyl', M4.mul(m, M4.S(r * 2, wide, r * 2)), '#15171c');
  else for (let k = 0; k < 5; k++) GL.draw('box', M4.chain(m, M4.RY(k * 1.25), M4.T(r * 1.05, 0, 0), M4.S(.25, wide * .9, .35)), '#15171c'); // shredded rubber
  if (!popped) for (let k = 0; k < 10; k++) GL.draw('box', M4.chain(m, M4.RY(k * .6283), M4.T(r * .99, 0, 0), M4.S(.06, wide * .92, r * .34)), '#22252b');   // tread blocks
  GL.draw('cyl', M4.mul(m, M4.S(r * 1.5, wide + .02, r * 1.5)), popped ? '#7a808a' : '#2c3038');                     // sidewall
  GL.draw('cyl', M4.mul(m, M4.S(r * 1.22, wide + .04, r * 1.22)), car.rim === 'gold' ? '#ffd86a' : car.rim === 'black' ? '#3a3f49' : '#dfe5ee', 1, 0, GL.MAT.GLOSS);   // rim lip
  GL.draw('cyl', M4.mul(m, M4.S(r * 1.06, wide + .05, r * 1.06)), '#3a3f49', 1, 0, 4);                               // dark inside the rim
  const rim = car.rim || 'std', metal = rim === 'gold' ? '#ffcf4a' : rim === 'black' ? '#2a2d33' : '#c9d0db', cap = car.accent || car.paint || car.color;
  if (rim === 'mesh') for (let k = 0; k < 10; k++) GL.draw('box', M4.chain(m, M4.RY(k * .6283), M4.T(r * .28, 0, 0), M4.RY(.5), M4.S(r * .6, wide + .07, r * .06)), metal, 1, 0, GL.MAT.GLOSS);
  else if (rim === 'tri') for (let k = 0; k < 3; k++) GL.draw('box', M4.chain(m, M4.RY(k * 2.094), M4.T(r * .3, 0, 0), M4.S(r * .6, wide + .07, r * .34)), metal, 1, 0, GL.MAT.GLOSS);
  else if (rim === 'dish') { GL.draw('cyl', M4.mul(m, M4.S(r * 1.1, wide + .06, r * 1.1)), '#e8edf3', 1, 0, GL.MAT.GLOSS); for (let k = 0; k < 8; k++) GL.draw('box', M4.chain(m, M4.RY(k * .785), M4.T(r * .2, 0, 0), M4.S(r * .4, wide + .08, r * .1)), '#9aa3b2', 1, 0, GL.MAT.GLOSS); }
  else for (let k = 0; k < 5; k++) GL.draw('box', M4.chain(m, M4.RY(k * 1.2566), M4.T(r * .28, 0, 0), M4.S(r * .56, wide + .07, r * .22)), metal, 1, 0, GL.MAT.GLOSS);
  GL.draw('cyl', M4.mul(m, M4.S(r * .34, wide + .09, r * .34)), cap, 1, 0, GL.MAT.GLOSS);         // centre cap in your accent colour
  if (r < .7) GL.draw('box', M4.chain(base, M4.T(wh[0] * 1.08 - Math.sign(wh[0]) * wide * .2, y + r * .35, wh[2] + r * .25), M4.S(.08, r * .42, r * .5)), '#e2262f', 1, .1, 4);   // brake caliper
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
  { // Monster Truck: a pickup up on stilts
    body: [[-2.3, .55, .3, 1.02, .95], [-2.2, .58, .36, 1.1, .95], [-.6, .6, .36, 1.1, .95], [-.45, .75, .5, 1.1, .95], [.75, .78, .5, 1.1, .95], [.95, .62, .36, 1.1, .95],
      [2.1, .55, .32, 1.08, .94], [2.35, .5, .24, 1.0, .9]],
    glass: [[-.45, 1.25, .04, .92, .85], [-.35, 1.32, .2, .95, .8], [.55, 1.3, .2, .95, .8], [.8, 1.2, .05, .95, .85]],
  },
  { // Formula: a long thin nose, open cockpit
    body: [[-2.15, .02, .2, .55, .8], [-1.9, .06, .3, .62, .82], [-.9, .08, .32, .72, .82], [-.3, .06, .3, .62, .8], [.6, .02, .22, .38, .8], [1.6, -.06, .14, .26, .8], [2.3, -.1, .08, .2, .8]],
    glass: null,
  },
  { // Ice Cream Van
    body: [[-2.25, .55, .9, 1.04, .95], [-2.15, .58, .98, 1.08, .96], [.7, .58, .98, 1.08, .96], [1.15, .32, .72, 1.08, .94], [1.85, .1, .5, 1.05, .92],
      [2.2, 0, .4, 1.0, .9], [2.28, -.02, .3, .92, .9]],
    glass: null,
  },
];
// the body's shape at a point along it: centre height, half height, half width, top taper
function shapeAt(style, z) {
  const B = CAR_SHAPES[style] ? CAR_SHAPES[style].body : CAR_SHAPES[0].body;
  if (z <= B[0][0]) return { cy: B[0][1], hh: B[0][2], hw: B[0][3], tp: B[0][4] };
  for (let i = 0; i < B.length - 1; i++) if (z <= B[i + 1][0]) {
    const a = B[i], b = B[i + 1], f = (z - a[0]) / (b[0] - a[0] || 1), L = k => a[k] + (b[k] - a[k]) * f;
    return { cy: L(1), hh: L(2), hw: L(3), tp: L(4) };
  }
  const e = B[B.length - 1]; return { cy: e[1], hh: e[2], hw: e[3], tp: e[4] };
}
// where the breakable panels sit on each style: bonnet [z0, z1], door centre, mirror z, bumper z
const LOOKS = [{ bon: [.85, 1.95], door: -.3, mir: .55, front: 2.33 }, { bon: [.6, 2.05], door: -.3, mir: .45, front: 2.33 }, { bon: [.9, 1.8], door: -.2, mir: 0, front: 2.33 },
  { bon: [1.45, 2.1], door: .4, mir: 1.05, front: 2.33 }, { bon: [1.0, 2.2], door: .2, mir: .9, front: 2.45 }, { bon: [.8, 1.8], door: -.3, mir: 0, front: 2.33 }, { bon: [1.25, 2.1], door: .3, mir: 1.05, front: 2.33 }];
const carLook = st => LOOKS[st] || LOOKS[0];
// garage mods: [name, price]. All looks: nothing changes how a car drives
const MODS = {
  rim: { std: ['Sport 5-spoke', 0], mesh: ['Mesh', 60], dish: ['Deep Dish', 80], tri: ['Tri-spoke', 60], black: ['Stealth Black', 70], gold: ['Gold', 150] },
  livery: { none: ['Plain', 0], stripes: ['Racing Stripes', 50], flames: ['Flames', 120], checker: ['Checker Band', 90], twotone: ['Two-tone', 80], number: ['Race Number', 40] },
  spoiler: { none: ['None', 0], lip: ['Lip', 40], duck: ['Ducktail', 70], wing: ['GT Wing', 100] },
  glow: { none: ['None', 0], blue: ['Blue', 80], pink: ['Pink', 80], green: ['Green', 80], gold: ['Gold', 120] },
  exhaust: { std: ['Standard', 0], twin: ['Big Twins', 50], flames: ['Flame Pops', 90] },
};
const ACCENTS = ['#ffffff', '#14171d', '#ff4d5e', '#ffd23a', '#3ddc84', '#2f8cff', '#ff8a1f', '#a14bff', '#c9d0db'];
const GLOW_COL = { blue: '#33b4ff', pink: '#ff3ccf', green: '#3dff8a', gold: '#ffc533' };
let CAR_MESH = null;
function carMeshes() {
  // the sections are smoothed with a curve through them (3 extra between each pair) and lofted with more sides, so the bodies are rounder
  const smooth = st => { const out = [];
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < 4; k++) {
      const t = k / 4, a = st[Math.max(0, i - 1)], b = st[i], c = st[i + 1], d = st[Math.min(st.length - 1, i + 2)];
      out.push(b.map((_, j) => .5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
    out.push(st[st.length - 1]); return out; };
  if (!CAR_MESH) CAR_MESH = CAR_SHAPES.map(sh => ({ body: GL.loft(smooth(sh.body), 36), glass: sh.glass ? GL.loft(smooth(sh.glass), 32) : null }));
  return CAR_MESH;
}

function drawCar(car, world) {
  if (!car.alive) return;
  const base = M4.fromQuat(car.q, car.pos[0], car.pos[1], car.pos[2]);
  const P = (x, y, z, sx, sy, sz, rx = 0, ry = 0) => rx ? M4.chain(base, M4.T(x, y, z), M4.RX(rx), M4.S(sx, sy, sz)) : M4.mul(base, M4.TRS(x, y, z, ry, sx, sy, sz));
  const paint = car.paint || car.color, dk = shade(paint, .5), glass = '#101a28', chrome = '#d7dde6', black = '#14171d';
  const B = (m, col, mat = 4, emis = 0) => GL.draw('box', m, col, 1, emis, mat);
  const C = (m, col, mat = 4, emis = 0) => GL.draw('cyl', m, col, 1, emis, mat);
  const style = car.style || 0, mesh = carMeshes()[style];
  const gold = paint === '#ffd23b';
  if (car === G.follow && G.fpMode === 'car') { drawCrew(car, base); return; }   // in the driver's seat: just the cockpit (drawn with the crew), not the shell around your head
  GL.draw(mesh.body, base, paint, 1, gold ? .25 : 0, GL.MAT.CAR);
  if (mesh.glass) GL.draw(mesh.glass, base, '#9fc4e8', .32, 0, GL.MAT.GLOSS, false);
  if (style !== 5) B(P(0, -.36, 0, 1.7, .12, 3.6), black, 0);                    // underbody
  drawCrew(car, base);
  // damage: scorch marks, and bumpers that fall off
  const parts = car.parts || 0, dmg = car.dmg || 0, LK = carLook(style);
  if (parts >= 1) for (const [x, z, sz] of [[.9, .8, .9], [-.95, -.9, 1.1]]) { const sh = shapeAt(style, z); B(P(Math.sign(x) * (sh.hw + .005), sh.cy, z, .03, sh.hh * .9, sz), '#15161a', 0); }   // scorch marks
  if (!(dmg & 1) && style !== 5) B(P(0, -.18, LK.front, 1.95, .22, .16), parts >= 1 ? '#4a4f59' : '#2a2d33', 4);
  if (!(dmg & 2) && style !== 5) B(P(0, -.18, -LK.front, 1.95, .22, .16), '#2a2d33', 4);
  if (dmg & 4) { // the bonnet's gone: you can see the engine
    const z = (LK.bon[0] + LK.bon[1]) / 2, len = LK.bon[1] - LK.bon[0], sh = shapeAt(style, z), top = sh.cy + sh.hh, w = sh.hw * 1.6 * sh.tp;
    B(P(0, top + .005, z, w, .03, len), '#1b1d22', 0);
    B(P(0, top + .1, z - .05, w * .5, .2, len * .55), '#5a606b', 4);                               // engine block
    for (const sx of [-1, 1]) C(M4.chain(base, M4.T(sx * w * .3, top + .22, z), M4.RX(Math.PI / 2), M4.S(.12, len * .5, .12)), chrome, 4);
    C(M4.chain(base, M4.T(0, top + .25, z + len * .25), M4.S(.3, .06, .3)), '#e2262f', 4);
  }
  for (const [bit, sg] of [[8, 1], [16, -1]]) if (dmg & bit) { // a door's gone: a dark hole with the seat showing
    const sh = shapeAt(style, LK.door);
    B(P(sg * (sh.hw + .006), sh.cy - sh.hh * .05, LK.door, .02, sh.hh * 1.1, 1.25), '#16181d', 0);
    B(P(sg * (sh.hw - .05), sh.cy - sh.hh * .2, LK.door - .2, .04, sh.hh * .5, .5), '#4a4f59', 0);
  }
  // lights: lenses plus a soft glow
  const brake = car.throttle < 0;
  const lights = (zf, zr, y, xs, w = .42) => {
    for (const s of [-1, 1]) {
      B(P(s * xs, y, zf - .03, w + .1, .22, .07), chrome, GL.MAT.GLOSS); B(P(s * xs, y, zr + .03, w + .13, .2, .07), '#2a2d33', 4);
      B(P(s * xs, y, zf, w, .14, .08), '#fff8d6', 4, 1);
      GL.draw('sphere', P(s * xs, y, zf + .12, w * 1.5, .35, .2), '#fff2b0', .25, 1, 0, false);
      B(P(s * xs, y, zr, w + .05, .12, .08), '#ff2a2a', 4, brake ? 1 : .5);
      if (brake) GL.draw('sphere', P(s * xs, y, zr - .12, w * 1.6, .35, .2), '#ff3030', .3, 1, 0, false);
    }
  };
  // racing roundel on both doors
  const side = (z, y, w) => { for (const s of [-1, 1]) if (!(car.dmg & (s > 0 ? 8 : 16))) C(M4.chain(base, M4.T(s * (w + .01), y, z), M4.RZ(Math.PI / 2), M4.S(.78, .04, .78)), '#f4f4f4', 4); };
  const mirrors = (z, y, w) => { for (const s of [-1, 1]) if (!(car.dmg & (s > 0 ? 32 : 64))) B(P(s * (w + .12), y, z, .22, .14, .16), black, 4); };
  switch (style) {
    case 0: { // Sport
      side(-.35, .12, 1.05);
      for (const s of [-1, 1]) if (!(car.dmg & (s > 0 ? 8 : 16))) C(M4.chain(base, M4.T(s * 1.06, .12, -.35), M4.RZ(Math.PI / 2), M4.S(.5, .05, .5)), dk, 4);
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
    case 4: { // Monster Truck
      B(P(0, .2, 0, 1.6, .25, 3.2), black, 0);                                   // chassis
      for (const s of [-1, 1]) { B(P(s * .6, -.05, 1.4, .2, .7, .2), '#c9d1dc'); B(P(s * .6, -.05, -1.4, .2, .7, .2), '#c9d1dc'); }
      B(P(0, 1.08, -1.6, 1.9, .1, 1.1), dk, 4);                                   // bed cover
      for (let k = 0; k < 4; k++) B(P(-.6 + k * .4, 1.42, .2, .26, .14, .16), '#fff8d6', 4, 1); // roof lights
      for (const s of [-1, 1]) B(M4.chain(base, M4.T(s * 1.12, .7, 0), M4.S(.06, .4, 3.8)), '#ff6a1f', 4);
      lights(2.3, -2.3, .55, .65, .34);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .8, .85);
      break;
    }
    case 5: { // Formula
      B(P(0, .1, 2.25, 2.3, .06, .5), dk, 4); for (const s of [-1, 1]) B(P(s * 1.12, .2, 2.25, .06, .3, .6), paint, 4); // front wing
      B(P(0, .95, -2.1, 2.2, .08, .55), dk, 4); for (const s of [-1, 1]) B(P(s * 1.05, .75, -2.1, .06, .5, .65), paint, 4); B(P(0, .6, -2, .2, .6, .2), black); // rear wing
      for (const s of [-1, 1]) B(P(s * .78, .05, -.3, .5, .32, 1.6), paint, 4);  // side pods
      B(P(0, .42, -.95, .5, .5, .9), black, 4);                                   // air box
      B(P(0, .4, .2, .6, .05, .1), '#9fc4e8', 4);
      for (const s of [-1, 1]) { B(P(s * .62, .05, 1.35, .55, .05, .08), '#9aa3b2'); B(P(s * .62, .05, -1.35, .55, .05, .08), '#9aa3b2'); }
      B(P(0, -.12, -2.25, .4, .12, .1), '#ff2a2a', 4, car.throttle < 0 ? 1 : .4);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, i < 2 ? .42 : .48, i < 2 ? .5 : .62);
      break;
    }
    case 6: { // Ice Cream Van
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) B(P(s * 1.09, .1 + (k % 2) * .14, -1.9 + k * .52, .03, .12, .48), k % 2 ? '#ff9ec7' : '#9ee7ff', 4);
      B(P(1.09, .95, -.6, .03, .6, 1.3), '#1b2230', 4); B(P(1.11, .62, -.6, .1, .06, 1.4), '#ffffff', 4);   // serving hatch
      GL.draw('box', M4.chain(base, M4.T(0, 1.05, 1.15), M4.RX(-.55), M4.S(1.9, .6, .06)), '#9fc4e8', .32, 0, GL.MAT.GLOSS, false);
      C(P(0, 1.65, -.6, .35, .3, .35), '#7a5232', 4);
      GL.draw('cone', M4.chain(base, M4.T(0, 2.05, -.6), M4.RX(Math.PI), M4.S(.9, 1.1, .9)), '#e0b070', 1, 0, 4);
      GL.draw('sphere', M4.mul(base, M4.TRS(0, 2.55, -.6, 0, 1.15, .9, 1.15)), '#ffb3d1', 1, 0, 4);
      GL.draw('sphere', M4.mul(base, M4.TRS(.1, 3.0, -.55, 0, .3, .3, .3)), '#ff3b4f', 1, .2, 4);
      B(P(0, -.25, 2.25, 2.0, .25, .14), chrome, 4);
      mirrors(1.05, .75, 1.05);
      lights(2.25, -2.25, .1, .7, .36);
      for (let i = 0; i < 4; i++) drawWheel(base, car, i, .46, .5);
      break;
    }
    default: { // Van
      const Gw = m => GL.draw('box', m, '#9fc4e8', .32, 0, GL.MAT.GLOSS, false);
      for (const s of [-1, 1]) { Gw(P(s * 1.075, .82, .3, .03, .5, 1.0)); B(P(s * 1.075, .82, -1.0, .03, .5, 1.6), glass, 4); }
      Gw(M4.chain(base, M4.T(0, .95, 1.35), M4.RX(-.55), M4.S(1.9, .7, .06)));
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
  if (style !== 2 && style !== 5) { // shared detailing, placed from the body's own shape
    const trim = shade(paint, .38), WH = car.wh || WHEELS, wr = style === 4 ? .8 : style === 1 ? .46 : style === 0 ? .42 : .46;
    for (let i = 0; i < 4; i++) { // flared arches over each wheel
      const wh = WH[i], sg = Math.sign(wh[0]), sh = shapeAt(style, wh[2]), yc = wh[1] - (car.rest || PH.REST) * .55 + wr * .9, ra = wr + .16;
      for (let k = 0; k <= 6; k++) {
        const a = k / 6 * Math.PI, zz = wh[2] + Math.cos(a) * ra, yy = yc + Math.sin(a) * ra;
        if (yy > sh.cy + sh.hh - .05) continue;
        B(M4.chain(base, M4.T(sg * (shapeAt(style, zz).hw + .03), yy, zz), M4.RX(-a + Math.PI / 2), M4.S(.12, .1, ra * .55)), trim, 4);
      }
    }
    const zA = WH[0][2] - wr - .3, zB = WH[2][2] + wr + .3, sm = shapeAt(style, 0);
    for (const sg of [-1, 1]) {
      B(P(sg * (sm.hw + .02), sm.cy - sm.hh + .07, (zA + zB) / 2, .08, .12, zA - zB), trim, 4);                          // side skirt
      if (style !== 4) B(P(sg * (sm.hw + .012), sm.cy + sm.hh * .28, 0, .015, .035, 3.4), shade(paint, 1.45), GL.MAT.GLOSS);   // pin stripe
      const LK2 = carLook(style);
      for (const dz of [-.66, .66]) { const z = LK2.door + dz, sd = shapeAt(style, z); if (!(car.dmg & (sg > 0 ? 8 : 16))) B(P(sg * (sd.hw + .006), sd.cy + sd.hh * .05, z, .01, sd.hh * 1.3, .025), shade(paint, .5), 0); }   // door shut lines
    }
  }
  drawMods(car, base, style, paint);
  if (car.boostT > 0) for (const s of [-1, 1]) {
    const f = M4.chain(base, M4.T(s * .5, -.05, -2.5 - Math.random() * .4), M4.RX(-Math.PI / 2), M4.S(.55, 1.6 + Math.random() * .8, .55));
    GL.draw('cone', f, '#ff8a1f', .9, 1, 0, false);
  }
}
