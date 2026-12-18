'use strict';
// Cars: a rigid body with raycast suspension, tyre grip, drifting, airtime and impact impulses.
// Plus the AI driver and the car model.

const PH = { G: 26, K: 50, DAMP: 6.5, REST: .75, MAXF: 80, ENGINE: 9.5, VMAX: 55, BRAKE: 13, MU: 1.7, MU_REAR: 1.95, GRIPK: 11, WR: .45 };
const HALF = [1.0, .5, 2.1];
const WHEELS = [[-.95, -.25, 1.35, 1], [.95, -.25, 1.35, 1], [-.95, -.25, -1.35, 0], [.95, -.25, -1.35, 0]];
const IINV = [1 / 1.8, 1 / 2.0, 1 / 1.1];
// Each car has its own feel, but they're balanced: every gain is paid for somewhere else, so buying one isn't buying a win.
// acc: pick-up, top: top speed, grip: front grip (turn-in), rear: rear grip (low = tail-happy, easy to drift),
// turn: steering lock, rough: how little grass/mud/sand slows it
const HANDLING = [
  { acc: 1.00, top: 1.00, grip: 1.00, rear: 1.00, turn: 1.00, rough: 0 },    // GT Coupe: the all-rounder
  { acc: 1.07, top: 1.03, grip: .94, rear: .88, turn: .94, rough: 0 },       // Muscle: big shove, lazy nose, loves to slide
  { acc: 1.03, top: .95, grip: 1.00, rear: .96, turn: 1.07, rough: .7 },     // Buggy: slow at the top, shrugs off grass and mud
  { acc: .98, top: 1.00, grip: 1.04, rear: 1.07, turn: .98, rough: .15 },    // Saloon: planted and forgiving
  { acc: 1.02, top: 1.05, grip: 1.05, rear: 1.02, turn: .95, rough: 0 },     // Hypercar: fastest flat out, wide turning
  { acc: 1.06, top: 1.01, grip: 1.03, rear: .95, turn: 1.04, rough: 0 },     // Supercar: punchy and pointy, a nervous tail
  { acc: 1.01, top: .97, grip: .99, rear: .9, turn: 1.06, rough: .5 },       // Rally: drifts on demand, fine off the road
  { acc: .99, top: .99, grip: 1.06, rear: 1.03, turn: 1.03, rough: .1 },     // Touring: corners on rails
  { acc: .99, top: .94, grip: .96, rear: .98, turn: .93, rough: .9 },       // Monster Truck: heavy, bouncy, goes over anything
  { acc: .96, top: 1.02, grip: 1.02, rear: 1.02, turn: .86, rough: 0 },     // Stretch Limo: fast and smooth, turns like a boat
  { acc: .97, top: .95, grip: 1.0, rear: 1.0, turn: .94, rough: .6 },       // Battle Wagon: heavy and tough
  { acc: 1.05, top: 1.02, grip: 1.03, rear: 1.04, turn: .97, rough: .1 },   // Police Interceptor: quick off the line, stable at speed
  { acc: .97, top: .96, grip: .97, rear: 1.02, turn: .96, rough: .3 },      // Ice Cream Van: tippy, but nobody minds
  { acc: 1.08, top: .93, grip: 1.05, rear: 1.0, turn: 1.12, rough: .1 },    // Bubble Car: darts round corners, runs out of puff
  { acc: 1.03, top: .99, grip: 1.0, rear: 1.0, turn: .93, rough: .5 },      // Wedge Truck: strong, wide in the corners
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
    ai: human ? null : (() => {
      // a temperament: aggressive drivers hunt down the car in front and lean on it, careful ones brake early and keep their distance
      const r = Math.random(), mood = r < .3 ? 'aggro' : r < .55 ? 'careful' : 'steady';
      return { ...s, mood, speed: s.speed * (.95 + Math.random() * .07) * (mood === 'aggro' ? 1.03 : mood === 'careful' ? .965 : 1),
        caution: Math.min(.99, s.caution * (mood === 'aggro' ? .88 : mood === 'careful' ? 1.12 : 1)),
        offset: (Math.random() - .5) * 2.4, think: 0, brakeT: 0, goT: 0, stuck: 0, reverse: 0, seed: Math.random() * 100 };
    })(),
  };
}

function resetCar(car, x, z, h, world) {
  // big cars: wheels further apart (and the limo's much longer wheelbase), a bigger body to bump into
  const M0 = (typeof MODELS !== 'undefined' && MODELS[car.style || 0]) || {}, ks = M0.scale || 1, wz = (M0.wz || 1.35) * ks;
  car.size = ks; car.wh = ks === 1 && !M0.wz ? WHEELS : WHEELS.map(w => [w[0] * ks, w[1], Math.sign(w[2]) * wz, w[3]]);
  car.cpz = M0.wz ? [-2.9, -1.45, 0, 1.45, 2.9].map(z => z * ks) : [-1.3, 0, 1.3].map(z => z * ks);
  car.rest = PH.REST; car.rightT = 0; car.downT = 0;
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
  const HD = HANDLING[car.style || 0] || HANDLING[0];
  const steerA = -car.steer * (.6 - .38 * Math.min(1, sp / 42)) * HD.turn;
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
    if (surf.type === 'water') { latGrip *= .72; drive *= .78; drag = 1.4; }   // splashing through the ford
  }
  if (surf && HD.rough && surf.type !== 'ice') { latGrip += (1 - latGrip) * HD.rough * .5; lonGrip += (1 - lonGrip) * HD.rough * .5; drag *= 1 - HD.rough * .6; if (drive < 1) drive += (1 - drive) * HD.rough * .5; }
  drive *= HD.acc; vmax *= HD.top;
  if (coated === 'mud' || coated === 'ice') latGrip *= .55;
  if (coated === 'oil') { latGrip *= .32; drive *= .8; }
  if (coated === 'glue') { drive *= .65; drag = .8; }
  if (coated === 'sand') drive *= .8;
  if (car.frzT > 0) { latGrip *= .22; lonGrip *= .35; drive *= .3; }   // frozen solid: a fridge on ice
  car.onIce = surf && surf.type === 'ice';
  const sv = world.surfaceVel ? world.surfaceVel(car.pos[0], car.pos[2]) : null;
  car.boostT = Math.max(0, car.boostT - dt); if (car.solarT) car.solarT = Math.max(0, car.solarT - dt);
  let contacts = 0;
  for (let i = 0; i < 4; i++) {
    const wh = WH[i], r = qrot(car.q, [wh[0], wh[1], wh[2]]), A = v3.add(car.pos, r), popped = car.pop && car.pop[i];
    car.contact[i] = false;
    const g = world.groundAt(A[0], A[2], A[1]);
    if (!isFinite(g) || up[1] < .15) { car.comp[i] *= .8; continue; }
    const n = world.normalAt(A[0], A[2], A[1]), un = v3.dot(up, n);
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
    let mu = (wh[3] ? PH.MU * HD.grip : PH.MU_REAR * HD.rear) * (off ? .5 : popped ? .45 : 1);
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
    // past the limit the tyre is sliding, and a sliding tyre grips a bit less than one that's just hanging on:
    // so a car breaks away progressively and holds a drift instead of snapping straight
    if (e > 1) { const sl = car.human && latGrip > .5 ? Math.min(1, (e - 1) * 1.5) : 0; lat /= e; lon /= e; lat *= 1 - .1 * sl; lon *= 1 - .06 * sl; }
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
  F[1] -= PH.G * (world.track.grav || 1) * (contacts ? 1 : .72);   // floatier jumps (and the Moon is floatier still)
  // stability: damp spinning when you're not asking to turn (unless drifting)
  if (contacts >= 3 && !car.handbrake) {
    const yawRate = v3.dot(car.w, up), fdir = Math.sign(v3.dot(car.vel, fw)) || 1, want = -car.steer * fdir * Math.min(1, sp / 8) * 1.6;
    Tq = v3.add(Tq, v3.mul(up, (want - yawRate) * (car.ai ? (Math.abs(inp.steer) ? .5 : 1.4) : 1.4 - .9 * Math.min(1, Math.abs(car.steer) * 3))));   // steady the yaw: firmly when the wheel is straight, gently while turning
  }
  if (surf && surf.type === 'boost' && contacts) { F = v3.add(F, [surf.dx * 70, 0, surf.dz * 70]); car.boostT = .7; }
  if (world.track.currents && world.track.currents.length) { // an undersea current sweeping across the road
    const inf = world.track.info(car.x, car.z), cu = inf ? world.track.currentAt(inf.s, world.track.time) : 0;
    if (cu) { F = v3.add(F, [inf.p.tz * cu * 13, 0, -inf.p.tx * cu * 13]); car.currentT = .3; }
  }
  if (surf && surf.type === 'solar' && contacts) { F = v3.add(F, [surf.dx * 26, 0, surf.dz * 26]); car.boostT = Math.max(car.boostT, .25); car.solarT = .3; }   // a solar surge: a steady shove along the wing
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
    const P = v3.add(car.pos, qrot(car.q, c)), g = world.groundAt(P[0], P[2], P[1] + .5);
    if (isFinite(g) && P[1] < g + .05 && P[1] > g - 1) { car.touch = true; if (P[1] < g) touches.push([P, world.normalAt(P[0], P[2], P[1] + .5), g - P[1], .1, .55]); }
  }
  // body vs rails, the boom gate and the spinning tube's wall
  for (const c of SIDEPTS.concat(CORNERS)) {
    const P = v3.add(car.pos, qrot(car.q, c)), s = world.pointSolid(P[0], P[1], P[2]);
    if (s) { touches.push([P, [s.nx, s.ny || 0, s.nz], Math.max(0, s.pen), .25, .25]); car.touchRail = .12; car.rub = .3; if (typeof G !== 'undefined' && G.dbgHit) G.dbgHit(car, 'edge', P, s); }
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
  const hitAt = (lx, lz, nx, nz, pen, bump, src) => {
    const P = [car.pos[0] + rx * lx + fx * lz, car.pos[1], car.pos[2] + rz * lx + fz * lz];
    if (typeof G !== 'undefined' && G.dbgHit) G.dbgHit(car, 'solid', P, src);
    car.hit = Math.max(car.hit, contact(car, P, [nx, 0, nz], Math.min(pen, 1.2), .25, .25)); car.touchRail = .12; car.rub = .3;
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
    hitAt(qx, qz, nlx * rx + nlz * fx, nlx * rz + nlz * fz, pen, bump, [cx, cz, r, y0, y1]);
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
    hitAt(bl[0], bl[1], best.n[0], best.n[1], best.ov, undefined, b);
  }
}

// cars as three spheres each. collideCars.hits lists every bump this step: [a, b, speed, normal a->b]
function collideCars(cars) {
  collideCars.hits = [];
  const pts = c => (c.cpz || [-1.3, 0, 1.3]).map(z => v3.add(c.pos, qrot(c.q, [0, 0, z])));
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!a.alive || !b.alive || a.finished || b.finished || (a.remote && b.remote) || a.fly || b.fly) continue;   // cars bouncing across a bumper bridge pass through each other
    if (Math.hypot(a.x - b.x, a.z - b.z) > 6 * Math.max(a.size || 1, b.size || 1) + (a.cpz && a.cpz.length > 3 || b.cpz && b.cpz.length > 3 ? 3 : 0)) continue;
    const pa = pts(a), pb = pts(b), RR = 1.1 * ((a.size || 1) + (b.size || 1));
    for (const p of pa) for (const q of pb) {
      const d = v3.sub(q, p), l = v3.len(d);
      if (l >= RR || l < 1e-5) continue;
      const n = v3.mul(d, 1 / l), pen = RR - l;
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
    if (!onLog && world.track.lift && ai.cage != null) { const Lt = world.track.lift, rx = car.x - Lt.x, rz = car.z - Lt.z, al = rx * Lt.tx + rz * Lt.tz;
      const lt2 = rx * Lt.tz - rz * Lt.tx, hs = world.track.info(car.x, car.z), shaft = Math.abs(al) < Lt.len / 2 + 2 && Math.abs(lt2) < Lt.w + 1 && car.y < Lt.top + 4 && car.y > Lt.bot - 3;
      if (shaft || Math.abs(lt2) < Lt.w + 20 && hs && hs.s > Lt.s0 - 70 && hs.s < Lt.s1 + 4 && al > -Lt.len / 2 - 60 && al < Lt.len / 2 + 6 && Math.abs(car.y - Lt.top) < 8) {
        const lat = (ai.cage ? 1 : -1) * Lt.w / 2, ahead2 = Math.min(Lt.len / 2 + 14, al + 14); tx = Lt.x + Lt.tx * ahead2 + Lt.tz * lat; tz = Lt.z + Lt.tz * ahead2 - Lt.tx * lat; }
      if (al > Lt.len / 2 + 30) ai.cage = null;
    }
    if (!onLog && tin && tin.p.traffic && world.trafficNow) { // the motorway: steer for the lane with the most room before the next oncoming vehicle
      const T = world.track, hi = T.info(car.x, car.z), cs = hi ? hi.s : 0, best = [0, 0, 0];
      for (let j = 0; j < 3; j++) best[j] = 99;
      for (const v of world.trafficNow(t)) { const ds = (v.s - v.len / 2 - 2 - cs) / (Math.max(sp, 8) + v.v); if (ds > -.3 && ds < best[v.lane + 1]) best[v.lane + 1] = ds; }   // seconds until we meet it
      let j = ai.lane ?? 1; if (best[j] < 2.6) { let bj = j; for (let q = 0; q < 3; q++) if (best[q] > best[bj] + .3 && (Math.abs(q - j) < 2 || best[1] > 1.2)) bj = q; j = bj; }
      ai.lane = j; const p = tin.p, lat = (j - 1) * p.w * .62; tx = p.x + p.tz * lat; tz = p.z - p.tx * lat;
    }
    if (!onLog && tin && world.track.boulders.length) for (let k = 0; k < world.track.boulders.length; k++) { // the temple ball coming down at us: pass it on the other side
      const B = world.track.boulders[k]; if (!B.rev) continue;
      const T = world.track, b = world.boulderAt(k, t), hi = T.info(car.x, car.z); if (!b || !hi) continue;
      const bi = T.info(b.x, b.z); if (!bi) continue; const ds = bi.s - hi.s; if (ds < -3 || ds > 90) continue;
      const bs = (B.s1 - B.s0) / ((B.per || 11) - 2.5), b2 = world.boulderAt(k, t + Math.max(0, ds) / (Math.max(sp, 8) + bs)), i2 = b2 ? T.info(b2.x, b2.z) : bi;
      const side = (i2 ? i2.lat : bi.lat) > 0 ? -1 : 1, p = tin.p, lat = side * p.w * .7; tx = p.x + p.tz * lat; tz = p.z - p.tx * lat;
    }
    if (!onLog && tin && tin.p.street) { const side = (ai.seed | 0) % 2 ? 1 : -1, p = tin.p, lat = side * p.w * .55; tx = p.x + p.tz * lat; tz = p.z - p.tx * lat; }
  }
  const here1 = world.track.info(car.x, car.z), plainRoad = !onLog && here1 && !here1.p.pipe && !here1.p.ledge && !here1.p.street && !here1.p.gap && here1.p.spin < 0 && here1.p.db < 0;
  if (plainRoad && typeof G !== 'undefined' && G.cars && sp > 12) {
    const fx = Math.sin(h), fz = Math.cos(h);
    let prey = null, pd = 1e9;
    for (const o of G.cars) {
      if (o === car || !o.alive || o.finished || !o.pos) continue;
      const rx = o.x - car.x, rz = o.z - car.z, fwd = rx * fx + rz * fz, side = rx * fz - rz * fx;
      if (ai.mood === 'aggro' && fwd > 3 && fwd < 20 && Math.abs(side) < 5.5 && fwd < pd) { prey = o; pd = fwd; }
      if (ai.mood === 'careful' && fwd > -2 && fwd < 12 && Math.abs(side) < 3.2) { tx += -fz * (side > 0 ? -3 : 3); tz += fx * (side > 0 ? -3 : 3); }   // give them room
    }
    if (prey) { // go for them, but as a shoulder-barge: closing in fast, aim alongside rather than into their back
      const fxp = Math.sin(h), fzp = Math.cos(h), closing = (car.vel[0] - prey.vel[0]) * fxp + (car.vel[2] - prey.vel[2]) * fzp;
      const side = ((prey.x - car.x) * fzp - (prey.z - car.z) * fxp) >= 0 ? 1 : -1, off = closing > 5 ? 3.2 : 1.2;
      const px = prey.x + prey.vel[0] * .25 - fzp * side * off, pz = prey.z + prey.vel[2] * .25 + fxp * side * off, k = .6;
      tx += (px - tx) * k; tz += (pz - tz) * k;
      if (closing > 9 && Math.hypot(prey.x - car.x, prey.z - car.z) < 9) ai.brakeT = Math.max(ai.brakeT || 0, .15);   // ease off rather than plough into them
    }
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
  if (here && here.p.pipe > .5 && here.p.roller < 0) { // the icy halfpipe: steer like a bobsled, off where you are across it and how fast you're sliding
    const p = here.p, latV = car.vel[0] * p.tz - car.vel[2] * p.tx, dAx = wrapA(Math.atan2(p.tx, p.tz) - h);
    const exiting = !ahead || ahead.p.pipe < .5, kl = exiting ? 2.2 : 1;   // the walls run out soon: get back down to the middle first
    steer = Math.max(-1, Math.min(1, here.lat * .09 * kl + latV * .05 * kl - dAx * 1.5));
  }
  // how sharp is the road ahead?
  const far = pick(pts.length - 1), vh = sp > 3 ? Math.atan2(car.vel[0], car.vel[2]) : h;
  const bend = Math.abs(wrapA(Math.atan2(far[0] - car.x, far[1] - car.z) - vh));
  const jump = pts.slice(0, near + 6).some(p => p[2] === 'J');
  let target = Math.max(13, Math.min(48, 50 - bend * (ai.mood === 'careful' ? 46 : 40))) * ai.speed;
  if (jump) target = 46;
  if (here && here.p.pipe > .5) target = ahead && ahead.p.pipe < .5 && Math.abs(here.lat) > here.p.w * .5 ? Math.min(target, 22) : Math.max(target, 26);   // keep the speed up in the halfpipe: the walls hold you in, crawling just slides you down them
  let throttle = sp < target ? 1 : sp > target + 4 ? -.7 : .25;
  if (Math.abs(diff) > 1.2 && sp > 10) throttle = -.4;
  // drawbridges: either hit them fast enough to jump the gap, or wait for them to come down
  if (here && here.p.db >= 0 && world.track.dbs[here.p.db].clp) throttle = 1;
  if (here && world.track.dbs.length) for (let k = 0; k < world.track.dbs.length; k++) {
    const d = world.track.dbs[k], ahead = d.s0 - here.s;
    if (ahead > 0 && ahead < 45 && here.p.db < 0) {
      const T = world.track, v = Math.max(sp, 22), a = T.dbA(k, T.time), a2 = T.dbA(k, T.time + ahead / v), a3 = T.dbA(k, T.time + (ahead + d.s1 - d.s0) / v);
      const risky = a > .05 || a2 > .05 || a3 > .05;
      if (d.clp) { // a crumbling bridge can't be jumped: only go if it'll stay whole the whole way over, otherwise wait just short of it
        const vA = Math.max(sp, 17), tIn = Math.max(0, ahead - 4) / vA, tEnd = (ahead + d.s1 - d.s0 + 6) / vA + .5; let bad = false;
        for (let q = tIn; q <= tEnd; q += .15) if (T.dbA(k, T.time + q) > .05) { bad = true; break; }
        if (bad) throttle = ahead < 16 ? (sp > 1.5 ? -1 : 0) : Math.min(throttle, sp > 10 ? -.6 : .4); else throttle = 1;
        continue; }
      if (risky && sp < 28) throttle = ahead < 20 ? -1 : Math.min(throttle, 0);
      else if (!risky) throttle = 1;
    }
  }

  // lava surges: only go if it'll stay dry while we cross, otherwise wait well back from it
  if (here && world.track.flows && world.track.flows.length) for (let k = 0; k < world.track.flows.length; k++) {
    if (world.track.flows[k].wave) continue;
    const T = world.track, fs = T.S[T.flows[k].i].s, ahead = fs - here.s;
    if (ahead > -3 && ahead < 55) {
      const v = Math.max(sp, 18), tIn = Math.max(0, ahead - 8) / v, tOut = (ahead + 10) / v;
      let wet = false; for (let q = tIn; q <= tOut + .35; q += .1) if (T.flowAt(k, T.time + q) > 0) wet = true;
      if (ahead < 4) { if (wet) throttle = 1; }                        // already on it: floor it
      else if (wet) throttle = ahead < 24 ? (sp > 3 ? -1 : 0) : Math.min(throttle, sp > 14 ? -.5 : 0);
    }
  }
  // the freight lift: pick the cage that'll be waiting soonest, stop at its gate if it isn't there, ride it down still, then go
  const Lt = world.track.lift;
  if (Lt) { const T = world.track, rx = car.x - Lt.x, rz = car.z - Lt.z, al = rx * Lt.tx + rz * Lt.tz, lt = rx * Lt.tz - rz * Lt.tx, hl = Lt.len / 2;
    const inShaft = Math.abs(al) < hl + .5 && Math.abs(lt) < Lt.w + .5 && car.y < Lt.top + 4 && car.y > Lt.bot - 3, ds = -hl - al;   // ds: how far to the shaft edge
    if (inShaft) { const k = lt > 0 ? 1 : 0, c = T.cage(k, T.time); ai.cage = k; const fwd = car.vel[0] * Math.sin(h) + car.vel[2] * Math.cos(h); if (c.inBot) throttle = 1; else if (c.inTop && al < 1) throttle = fwd > 6 ? 0 : .7; else throttle = fwd > .5 ? -1 : fwd < -.5 ? .6 : 0;   // drive right on, hold still on the way down; at the bottom, go
      const lat = (k ? 1 : -1) * Lt.w / 2, ah = al + 12, px = Lt.x + Lt.tx * ah + Lt.tz * lat, pz = Lt.z + Lt.tz * ah - Lt.tx * lat;   // straight out along the cage, back to its middle
      steer = -Math.max(-1, Math.min(1, wrapA(Math.atan2(px - car.x, pz - car.z) - h) * 2.4)); }
    else if (here && ds > -1 && ds < 80 && Math.abs(car.y - Lt.top) < 6 && Math.abs(lt) < Lt.w + 20 && here.s > Lt.s0 - 100 && here.s < Lt.s0 + 5) {
      const v = Math.max(sp, 12), tArr = Math.max(0, ds - 2) / v, wait = [0, 0];
      for (let k = 0; k < 2; k++) { let w2 = 99; for (let q = 0; q < 12; q += .1) { const a2 = T.cage(k, T.time + tArr + q), b2 = T.cage(k, T.time + tArr + q + .8); if (a2.openTop && b2.openTop) { w2 = q; break; } } wait[k] = w2; }
      const k = ai.cage != null && ds < 25 ? ai.cage : (wait[0] <= wait[1] ? 0 : 1); ai.cage = k;
      const here2 = T.cage(k, T.time);
      if (ds < 3.5 && here2.inTop) throttle = 1;   // right at the edge and the cage is still here: get on
      else if (wait[k] > .05) { if (ds < 3.5) throttle = -1; else if (ds < 16) throttle = sp > .6 ? -1 : 0; else if (ds < 40) throttle = Math.min(throttle, sp > 10 ? -.7 : .4); }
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
  // grinding against something at speed without getting anywhere (wheels spinning against a tree, scraping a post): back off too
  if (here && !waiting && ai.reverse <= 0) {
    if (ai.gs === undefined || here.s > ai.gs + 4 || here.s < ai.gs - 60) { ai.gs = here.s; ai.gt = 0; } else ai.gt += dt;
    car.rub = Math.max(0, (car.rub || 0) - dt);
    if (ai.gt > 1.6 && car.rub > 0) { ai.reverse = .9 + Math.random() * .4; ai.gt = 0; ai.gs = undefined; }
  }
  if (ai.reverse > 0) { ai.reverse -= dt; throttle = -1; steer = -steer; }
  // properly wedged (reversing hasn't helped for 5 s): hop back towards the middle of the road
  ai.wedged = sp < 1.2 ? (ai.wedged || 0) + dt : 0;
  if (ai.wedged > 5) {
    const inf = world.track.info(car.x, car.z);
    if (inf) { const p = inf.p, sg = -Math.sign(inf.lat) || 1; car.vel = [p.tz * sg * 5 + p.tx * 4, 6, -p.tx * sg * 5 + p.tz * 4]; }
    ai.wedged = 0;
  }
  // grinding along a rail on the verge without getting anywhere (jammed against a tree or post): same hop back to the road
  if (here && Math.abs(here.lat) > here.p.w) {
    if (ai.ps === undefined || here.s > ai.ps + 5 || here.s < ai.ps - 60) { ai.ps = here.s; ai.pt = 0; } else ai.pt += dt;
    if (ai.pt > 7) { const p = here.p, sg = -Math.sign(here.lat) || 1; car.vel = [p.tz * sg * 6 + p.tx * 3, 6, -p.tx * sg * 6 + p.tz * 3]; ai.pt = 0; ai.ps = undefined; }
  } else ai.ps = undefined;
  return { throttle, steer: Math.max(-1, Math.min(1, steer)), handbrake: false };
}

// (the car models and drawCar are in carmodel.js)
function shade(hex, f) { const c = hexRGB(hex); return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; }
