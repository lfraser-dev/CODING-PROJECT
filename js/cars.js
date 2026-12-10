'use strict';
// Cars: arcade driving physics, collisions, the AI driver and drawing.

const CAR = { R: 1.05, MAX: 24, ACC: 30, BRAKE: 48, REV: 10, GRAV: 34, STEER: 2.7 };

const SKILL = {
  easy:   { caution: .45, speed: .84, noise: .22 },
  normal: { caution: .78, speed: .93, noise: .1 },
  hard:   { caution: .96, speed: 1.0, noise: .03 },
};

function makeCar(id, name, color, human, skill) {
  const s = SKILL[skill] || SKILL.normal;
  return {
    id, name, color, human, score: 0,
    ai: human ? null : { ...s, speed: s.speed * (.96 + Math.random() * .06), offset: (Math.random() - .5) * 1.6,
      think: 0, brakeT: 0, stuck: 0, reverse: 0, goT: 0, seed: Math.random() * 100 },
  };
}

function resetCar(car, x, z) {
  Object.assign(car, { x, z, y: 0, vx: 0, vz: 0, vy: 0, h: 0, alive: true, finished: false, falling: false,
    air: false, dead: '', finishT: 0, steerV: 0, wheel: 0, boostT: 0, oilT: 0, pitch: 0, roll: 0, throttle: 0, landT: 0 });
}

function collideBox(car, x0, z0, x1, z1, bounce = .25) {
  const R = CAR.R, px = Math.max(x0, Math.min(x1, car.x)), pz = Math.max(z0, Math.min(z1, car.z));
  let dx = car.x - px, dz = car.z - pz; const d2 = dx * dx + dz * dz;
  if (d2 > R * R) return false;
  let nx, nz, pen;
  if (d2 < 1e-8) {
    const o = [[car.x - x0, -1, 0], [x1 - car.x, 1, 0], [car.z - z0, 0, -1], [z1 - car.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    nx = o[1]; nz = o[2]; pen = o[0] + R;
  } else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = R - d; }
  push(car, nx, nz, pen, bounce);
  return true;
}
function collideCircle(car, cx, cz, r, bounce = .25, kick = 0) {
  const dx = car.x - cx, dz = car.z - cz, d = Math.hypot(dx, dz), R = CAR.R + r;
  if (d > R || d < 1e-6) return false;
  push(car, dx / d, dz / d, R - d, bounce);
  if (kick) { car.vx += dx / d * kick; car.vz += dz / d * kick; }
  return true;
}
function push(car, nx, nz, pen, bounce) {
  car.x += nx * pen; car.z += nz * pen;
  const vn = car.vx * nx + car.vz * nz;
  if (vn < 0) { car.vx -= (1 + bounce) * vn * nx; car.vz -= (1 + bounce) * vn * nz; car.vx *= .92; car.vz *= .92; car.bonk = Math.max(car.bonk || 0, -vn); }
}

function collideWorld(car, world, now) {
  const c0 = Math.floor(car.x / CELL), r0 = Math.floor(car.z / CELL), m = world.map, seen = new Set();
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const c = c0 + dc, r = r0 + dr, x0 = c * CELL, z0 = r * CELL;
    if (!m.isRoad(c, r)) { if (car.y < 1.0 && !car.falling) collideBox(car, x0, z0, x0 + CELL, z0 + CELL); continue; }
    const p = world.pieceAt(c, r);
    if (!p) continue;
    if ((p.type === 'wall' || p.type === 'wall2') && car.y < 2.6) collideBox(car, x0 + .15, z0 + .15, x0 + CELL - .15, z0 + CELL - .15);
    if (seen.has(p) || car.y > 2.2) continue; seen.add(p);
    if (p.type === 'bumper') { if (collideCircle(car, p.cx, p.cz, 1.4, .2, 20)) { p.hitT = now; car.bumped = true; } }
    else if (p.type === 'cannon') collideCircle(car, p.cx, p.cz, 1.3);
    else if (p.type === 'spin') collideCircle(car, p.cx, p.cz, .75);
    else if (p.type === 'laser') for (const s of [-1, 1]) { const [x, z] = toWorld(p, s * (1.5 * CELL - .4), 0); collideCircle(car, x, z, .45); }
  }
}

// one physics step. inp = {throttle -1..1, steer -1..1} (steer +1 = right)
function stepCar(car, inp, world, dt, now) {
  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  let vF = car.vx * fx + car.vz * fz, vL = car.vx * fz - car.vz * fx;
  const g = world.groundAt(car.x, car.z);
  const onGround = !car.air && !car.falling && isFinite(g);
  car.boostT = Math.max(0, car.boostT - dt);
  car.throttle = inp.throttle;
  if (onGround) {
    const surf = world.surfaceAt(car.x, car.z);
    const max = CAR.MAX * (car.ai ? car.ai.speed : 1) * (surf && surf.type === 'mud' ? .45 : 1);
    if (inp.throttle > 0) { if (vF < max) vF = Math.min(max, vF + inp.throttle * CAR.ACC * dt); }
    else if (inp.throttle < 0) { if (vF > .5) vF += inp.throttle * CAR.BRAKE * dt; else vF = Math.max(-CAR.REV, vF + inp.throttle * 18 * dt); }
    else vF *= Math.exp(-1.1 * dt);
    if (vF > max) vF *= Math.exp(-2.5 * dt);
    let grip = 10;
    if (surf && surf.type === 'oil') { grip = .35; car.oilT = .5; }
    car.oilT = Math.max(0, car.oilT - dt);
    vL *= Math.exp(-grip * dt);
    car.steerV += (inp.steer - car.steerV) * Math.min(1, dt * 12);
    const turn = CAR.STEER * Math.max(-1, Math.min(1, vF / 7)) * (car.oilT > 0 ? .6 : 1);
    car.h -= car.steerV * turn * dt;
    const nfx = Math.sin(car.h), nfz = Math.cos(car.h);
    car.vx = vF * nfx + vL * nfz; car.vz = vF * nfz - vL * nfx;
    if (surf && surf.type === 'boost') {
      car.vx += surf.dx * 90 * dt; car.vz += surf.dz * 90 * dt; car.boostT = .6;
      const sp = Math.hypot(car.vx, car.vz); if (sp > 40) { car.vx *= 40 / sp; car.vz *= 40 / sp; }
    }
  } else {
    car.steerV *= .9;
    car.h -= inp.steer * .8 * dt;
  }

  // move, but a ramp's tall side acts like a wall
  const nx = car.x + car.vx * dt, nz = car.z + car.vz * dt, g2 = world.groundAt(nx, nz);
  if (isFinite(g2) && g2 > car.y + .55) { car.vx *= -.3; car.vz *= -.3; }
  else { car.x = nx; car.z = nz; }

  const gNow = world.groundAt(car.x, car.z);
  if (onGround) {
    if (isFinite(gNow) && gNow >= car.y - .3) { car.vy = (gNow - car.y) / dt; car.y = gNow; }
    else { car.air = true; car.vy = Math.min(car.vy, 14); }
  }
  if (car.air || car.falling) {
    car.vy -= CAR.GRAV * dt; car.y += car.vy * dt;
    if (isFinite(gNow) && car.y <= gNow && !car.falling) {
      if (car.y > gNow - 1.2) { car.y = gNow; car.landT = Math.min(1, -car.vy / 20); car.vy = 0; car.air = false; }
      else car.falling = true;
    }
    if (!isFinite(gNow) && car.y < -.4) car.falling = true;
  } else if (!onGround && !isFinite(gNow)) car.air = true;
  if (!car.air && !car.falling) car.vy = 0;

  collideWorld(car, world, now);
  car.wheel += vF * dt / .45;
  car.pitch += ((car.air ? -car.vy * .025 : 0) - car.pitch) * Math.min(1, dt * 8);
  car.roll += (car.steerV * Math.min(1, Math.abs(vF) / 20) * .08 - car.roll) * Math.min(1, dt * 8);
  car.landT = Math.max(0, car.landT - dt * 3);
}

function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!a.alive || !b.alive || a.finished || b.finished || Math.abs(a.y - b.y) > 1.5) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), R = CAR.R * 2;
    if (d >= R || d < 1e-6) continue;
    const nx = dx / d, nz = dz / d, pen = (R - d) / 2;
    a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen;
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel < 0) { const k = -rel * .8; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; a.bonk = b.bonk = k; }
  }
}

// ---------------- AI driver ----------------
function aiTarget(car, world) {
  const D = world.dist, m = world.map;
  let c = Math.floor(car.x / CELL), r = Math.floor(car.z / CELL);
  const val = (c, r) => (r < 0 || r >= m.h || c < 0 || c >= m.w) ? Infinity : D[r][c];
  if (!isFinite(val(c, r))) {
    let best = null, bd = Infinity;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (val(c + dc, r + dr) < bd) { bd = val(c + dc, r + dr); best = [c + dc, r + dr]; }
    if (best) [c, r] = best;
  }
  const pts = [];
  for (let s = 0; s < 3; s++) {
    let best = null, bd = val(c, r);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      if (dr && dc && !(world.passable(c + dc, r) && world.passable(c, r + dr))) continue;
      if (val(c + dc, r + dr) < bd) { bd = val(c + dc, r + dr); best = [c + dc, r + dr]; }
    }
    if (!best) break;
    [c, r] = best; pts.push([(c + .5) * CELL, (r + .5) * CELL]);
  }
  if (!pts.length) return [(c + .5) * CELL, (r + 1.5) * CELL];
  // aim between the 1st and 2nd step for smoother lines
  const a = pts[0], b = pts[1] || pts[0];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function aiDrive(car, world, t, dt) {
  const ai = car.ai;
  let [tx, tz] = aiTarget(car, world);
  let dx = tx - car.x, dz = tz - car.z; const dl = Math.hypot(dx, dz) || 1;
  // small personal line offset, perpendicular to travel
  tx += -dz / dl * ai.offset * .5; tz += dx / dl * ai.offset * .5;
  dx = tx - car.x; dz = tz - car.z;
  const want = Math.atan2(dx, dz);
  let diff = want - car.h; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
  let steer = -Math.max(-1, Math.min(1, diff * 2.4)) + Math.sin(t * 2.3 + ai.seed) * ai.noise;
  let throttle = Math.abs(diff) > 1.1 ? .3 : Math.abs(diff) > .55 ? .7 : 1;

  ai.think -= dt; ai.brakeT -= dt; ai.goT -= dt;
  if (ai.think <= 0) {
    ai.think = .07;
    if (Math.random() < ai.caution) {
      const sp = Math.max(Math.hypot(car.vx, car.vz), 10), ux = dx / (Math.hypot(dx, dz) || 1), uz = dz / (Math.hypot(dx, dz) || 1);
      let ahead = false, here = false;
      for (const k of [.12, .25, .4, .55, .75]) {
        if (world.deadlyAt(car.x + ux * (sp * k + 1.2), car.z + uz * (sp * k + 1.2), car.y, t + k, k)) ahead = true;
        if (world.deadlyAt(car.x, car.z, car.y, t + k, k)) here = true;
      }
      if (ahead && !here) ai.brakeT = .12;
      if (here) ai.goT = .2;
    }
  }
  const vF = car.vx * Math.sin(car.h) + car.vz * Math.cos(car.h);
  let waiting = false;
  if (ai.goT > 0) throttle = 1;
  else if (ai.brakeT > 0) { throttle = vF > 1 ? -1 : 0; waiting = true; }

  // stuck against something: back up
  if (!waiting && Math.hypot(car.vx, car.vz) < 1.5 && !car.air) ai.stuck += dt; else ai.stuck = 0;
  if (ai.stuck > .9) { ai.reverse = .7; ai.stuck = 0; }
  if (ai.reverse > 0) { ai.reverse -= dt; throttle = -1; steer = -steer; }
  return { throttle, steer: Math.max(-1, Math.min(1, steer)) };
}

// ---------------- drawing ----------------
function drawCar(car, world, alpha = 1) {
  if (!car.alive) return;
  const base = M4.chain(M4.TRS(car.x, car.y, car.z, car.h, 1, 1 - car.landT * .15, 1), M4.RX(car.pitch), M4.RZ(car.roll));
  const P = (x, y, z, sx, sy, sz) => M4.mul(base, M4.TRS(x, y, z, 0, sx, sy, sz));
  const dark = '#1a1f2b';
  GL.draw('box', P(0, .72, .1, 2.1, .62, 3.6), car.color, alpha);
  GL.draw('box', P(0, .95, 1.45, 1.9, .3, .8), car.color, alpha);
  GL.draw('box', P(0, 1.28, -.3, 1.65, .55, 1.7), '#16202e', alpha);
  GL.draw('box', P(0, 1.58, -.4, 1.4, .06, 1.3), car.color, alpha);
  GL.draw('box', P(0, 1.42, -1.75, 2.2, .1, .55), dark, alpha);
  for (const s of [-1, 1]) {
    GL.draw('box', P(s * .7, 1.15, -1.7, .12, .45, .2), dark, alpha);
    GL.draw('box', P(s * .62, .82, 1.92, .5, .2, .06), '#fff6c8', alpha, 1);
    GL.draw('box', P(s * .7, .82, -1.67, .55, .18, .06), '#ff2a2a', alpha, car.throttle < 0 ? 1 : .4);
  }
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const steer = sz > 0 ? -car.steerV * .45 : 0;
    const w = M4.chain(base, M4.T(sx * 1.08, .45, sz * 1.2), M4.RY(steer), M4.RX(car.wheel), M4.RZ(Math.PI / 2));
    GL.draw('cyl', M4.mul(w, M4.S(.9, .42, .9)), '#111318', alpha);
    GL.draw('cyl', M4.mul(w, M4.S(.45, .44, .45)), '#9aa3b2', alpha);
  }
  if (car.boostT > 0) {
    const f = M4.chain(base, M4.T(0, .7, -2.3 - Math.random() * .3), M4.RX(-Math.PI / 2), M4.S(.8, 1.4 + Math.random() * .6, .8));
    GL.draw('cone', f, '#ff8a2a', .85, 1);
  }
  const g = world.groundAt(car.x, car.z);
  if (isFinite(g) && !car.falling) {
    const k = Math.max(0, 1 - (car.y - g) / 8);
    GL.draw('box', M4.TRS(car.x, g + .03, car.z, car.h, 2.5 * k, .02, 4 * k), '#000000', .35 * k);
  }
}
