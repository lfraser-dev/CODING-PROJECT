'use strict';
// Cards/pieces (placed freely: any position, any angle), the World (track + pieces),
// terrain meshes, hazards, knock-back toys and physics queries.

const PIECES = {
  saw:      { name: 'Buzz Saw',     icon: '⚙️', lw: 16, ld: 3,  kind: 'deadly', weight: 6, desc: 'A huge blade sliding side to side.' },
  spikes:   { name: 'Spike Trap',   icon: '🔺', lw: 8,  ld: 8,  kind: 'deadly', weight: 6, desc: 'Pops up, drops down. Time it.' },
  crusher:  { name: 'Crusher',      icon: '🔨', lw: 8,  ld: 8,  kind: 'deadly', weight: 5, desc: 'Slams down every few seconds.' },
  cannon:   { name: 'Cannon',       icon: '🎯', lw: 4,  ld: 4,  kind: 'deadly', weight: 5, desc: 'Fires cannonballs the way it faces.', dir: true, block: true },
  pit:      { name: 'Pit',          icon: '🕳️', lw: 8,  ld: 8,  kind: 'deadly', weight: 5, desc: 'A hole in the road. Long way down.', block: true },
  tnt:      { name: 'TNT',          icon: '🧨', lw: 6,  ld: 6,  kind: 'deadly', weight: 6, desc: 'Touch it and it blows. Throws everyone nearby.' },
  wrecking: { name: 'Wrecking Ball',icon: '⛓️', lw: 18, ld: 4,  kind: 'knock',  weight: 7, desc: 'A giant swinging ball. Sends cars flying.' },
  windmill: { name: 'Windmill',     icon: '🌬️', lw: 15, ld: 15, kind: 'knock',  weight: 7, desc: 'Spinning arms that swat cars away.' },
  fan:      { name: 'Wind Fan',     icon: '💨', lw: 8,  ld: 20, kind: 'knock',  weight: 6, desc: 'Blows cars sideways. Off the edge?', dir: true },
  bumper:   { name: 'Bumper',       icon: '🔵', lw: 4,  ld: 4,  kind: 'knock',  weight: 6, desc: 'Launches cars away hard.', block: true },
  wall:     { name: 'Block',        icon: '🧱', lw: 4,  ld: 4,  kind: 'block',  weight: 5, desc: 'A solid block. Crash into it.', block: true },
  wall2:    { name: 'Long Wall',    icon: '🧱', lw: 12, ld: 4,  kind: 'block',  weight: 5, desc: 'Three blocks wide.', block: true },
  oil:      { name: 'Oil Slick',    icon: '🛢️', lw: 12, ld: 12, kind: 'block',  weight: 5, desc: 'Zero grip. Spin out.' },
  mud:      { name: 'Mud',          icon: '🟫', lw: 12, ld: 8,  kind: 'block',  weight: 4, desc: 'Bogs you right down.' },
  boost:    { name: 'Boost Pad',    icon: '⏩', lw: 8,  ld: 8,  kind: 'help',   weight: 7, desc: 'Fires you the way the arrows point.', dir: true },
  ramp:     { name: 'Ramp',         icon: '📐', lw: 8,  ld: 8,  kind: 'help',   weight: 6, desc: 'Big air. Aim it well.', dir: true },
  spring:   { name: 'Spring Pad',   icon: '🦘', lw: 6,  ld: 6,  kind: 'help',   weight: 6, desc: 'Bounces you sky high.' },
  bomb:     { name: 'Bomb',         icon: '💣', lw: 14, ld: 14, kind: 'bomb',   weight: 6, desc: 'Clears every piece it lands on.' },
};
const MAX_PIECES = 22;

let _pid = 1;
function makePiece(type, x, z, yaw, owner, by = 0) {
  const d = PIECES[type];
  const p = { id: _pid++, type, x, z, cx: x, cz: z, yaw, owner, by, lw: d.lw, ld: d.ld,
    ph: Math.random() * 10, spinDir: Math.random() < .5 ? 1 : -1, born: performance.now() / 1000, hitT: -9, lastShot: null };
  p.cos = Math.cos(yaw); p.sin = Math.sin(yaw);
  p.reach = Math.hypot(p.lw, p.ld) / 2 + 2;
  return p;
}
function toWorld(p, lx, lz) { return [p.x + lx * p.cos + lz * p.sin, p.z - lx * p.sin + lz * p.cos]; }
function toLocal(p, x, z) { const dx = x - p.x, dz = z - p.z; return [dx * p.cos - dz * p.sin, dx * p.sin + dz * p.cos]; }
function inRect(p, x, z, m = 0) { const [lx, lz] = toLocal(p, x, z); return Math.abs(lx) < p.lw / 2 + m && Math.abs(lz) < p.ld / 2 + m; }
function corners(p, m = 0) { const a = p.lw / 2 + m, b = p.ld / 2 + m; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => toWorld(p, u, v)); }
// do two rotated rectangles overlap (with an extra gap m around the first)?
function rectsOverlap(a, b, m = 0) {
  const ca = corners(a, m), cb = corners(b);
  for (const p of [a, b]) for (const [ax, az] of [[p.cos, -p.sin], [p.sin, p.cos]]) {
    const pa = ca.map(([x, z]) => x * ax + z * az), pb = cb.map(([x, z]) => x * ax + z * az);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}

const Haz = {
  sawX(p, t) { return Math.sin(t * 1.2 + p.ph) * (p.lw / 2 - 2.6); },
  spikeH(p, t) { const u = (t + p.ph) % 3; return u < 1.2 ? 1 : u < 1.4 ? 1 - (u - 1.2) / .2 : u > 2.6 ? .22 : 0; },
  crushY(p, t) {
    const u = (t + p.ph) % 3.4;
    if (u < 2.2) return 6; if (u < 2.32) return 6 - (u - 2.2) / .12 * 5.3;
    if (u < 2.75) return .7; return .7 + (u - 2.75) / .65 * 5.3;
  },
  crushShake(p, t) { const u = (t + p.ph) % 3.4; return u > 1.7 && u < 2.2; },
  cannonIdx(p, t) { return Math.floor((t + p.ph) / 3); },
  wreck(p, t) { const k = t * 1.2 + p.ph; return { a: Math.sin(k), w: 1.2 * Math.cos(k) }; },
  mill(p, t) { return p.spinDir * 1.25 * t + p.ph; },
};
const WRECK_L = 10, WRECK_TOP = 12.8, MILL_R = 7.5;
function wreckBall(p, t) {
  const { a, w } = Haz.wreck(p, t);
  const lx = Math.sin(a) * WRECK_L, ly = WRECK_TOP - Math.cos(a) * WRECK_L;
  const [x, z] = toWorld(p, lx, 0);
  const vl = Math.cos(a) * WRECK_L * w, vy = Math.sin(a) * WRECK_L * w;
  return { x, y: p.by + ly, z, vx: vl * p.cos, vy, vz: -vl * p.sin };
}

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let k = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; k = Math.max(0, Math.min(1, k));
  return Math.hypot(px - ax - k * dx, pz - az - k * dz);
}
function hash2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

// ---------------- World ----------------
class World {
  constructor(track) {
    this.track = track; this.map = track;
    this.pieces = []; this.balls = []; this.trees = new Map(); this.meshes = {};
    this.buildDecor();
    this.addFixtures();
    this.rebuild(true);
  }
  addFixtures() {
    const T = this.track;
    for (const [type, f, lat, deg] of T.fixtures) {
      let s = f * T.L;
      for (let k = 0; k < 20 && T.jumpS.some(s0 => s > s0 - KICK - 14 && s < s0 + GAP + 16); k++) s += 10;
      const p = T.sampleAt(s), x = p.x + p.tz * lat * p.w, z = p.z - p.tx * lat * p.w;
      const pc = makePiece(type, x, z, p.ang + deg * Math.PI / 180, null);
      pc.by = T.height(x, z); pc.perm = true; pc.born = -9;
      this.pieces.push(pc);
    }
  }
  rebuild(terrain) {
    const T = this.track;
    this.hash = new Map();
    for (const p of this.pieces) {
      const c0 = Math.floor((p.x - p.reach) / CELL), c1 = Math.floor((p.x + p.reach) / CELL);
      const r0 = Math.floor((p.z - p.reach) / CELL), r1 = Math.floor((p.z + p.reach) / CELL);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const k = c + r * 4096; let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(p);
      }
    }
    this.block = Array.from({ length: T.h }, () => new Uint8Array(T.w));
    for (const p of this.pieces) if (PIECES[p.type].block) for (const [c, r] of this.cellsUnder(p, .6)) this.block[r][c] = 1;
    this.dist = this.distanceField();
    if (terrain) this.buildTerrain();
  }
  near(x, z) { return this.hash.get(Math.floor(x / CELL) + Math.floor(z / CELL) * 4096) || []; }
  cellsUnder(p, m) {
    const out = [], T = this.track;
    const c0 = Math.max(0, Math.floor((p.x - p.reach) / CELL)), c1 = Math.min(T.w - 1, Math.floor((p.x + p.reach) / CELL));
    const r0 = Math.max(0, Math.floor((p.z - p.reach) / CELL)), r1 = Math.min(T.h - 1, Math.floor((p.z + p.reach) / CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (inRect(p, (c + .5) * CELL, (r + .5) * CELL, m)) out.push([c, r]);
    return out;
  }
  passable(c, r) { return this.track.walkable(c, r) && !this.block[r][c]; }

  routeExists(extra) {
    const T = this.track, seen = new Uint8Array(T.w * T.h), q = [];
    const ok = (c, r) => this.passable(c, r) && !(extra && extra.has(c + ',' + r));
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.type[r][c] === 'S' && ok(c, r)) { q.push([c, r]); seen[r * T.w + c] = 1; }
    while (q.length) {
      const [c, r] = q.shift();
      if (T.at(c, r) === 'F') return true;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= T.w || nr >= T.h || seen[nr * T.w + nc] || !ok(nc, nr)) continue;
        seen[nr * T.w + nc] = 1; q.push([nc, nr]);
      }
    }
    return false;
  }

  // '' when the piece can go there, otherwise the reason it can't
  checkPlace(type, x, z, yaw) {
    const T = this.track, def = PIECES[type], tmp = makePiece(type, x, z, yaw, null);
    const ci = T.info(x, z);
    if (!ci || !ci.inside) return 'Off the track';
    if (type === 'bomb') return '';
    const nx = Math.max(2, Math.ceil(def.lw / 2)), nz = Math.max(2, Math.ceil(def.ld / 2));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const [px, pz] = toWorld(tmp, (i / nx - .5) * def.lw * .96, (j / nz - .5) * def.ld * .96);
      const inf = T.info(px, pz);
      if (!inf || !inf.inside) return 'Off the track';
      if (T.noBuildS(inf.s)) return 'No building near the start, finish or jumps';
    }
    for (const p of this.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > p.reach + tmp.reach + 10) continue;
      const both = def.kind === 'deadly' && PIECES[p.type].kind === 'deadly';
      if (rectsOverlap(tmp, p, both ? 7 : .3)) return rectsOverlap(tmp, p, .3) ? 'Something is already there' : 'Too close to another trap';
    }
    if (def.block && !this.routeExists(new Set(this.cellsUnder(tmp, .6).map(([c, r]) => c + ',' + r)))) return 'That would block the only way through';
    return '';
  }

  place(type, x, z, yaw, owner) {
    const T = this.track;
    if (type === 'bomb') {
      const b = makePiece('bomb', x, z, yaw, owner);
      const gone = this.pieces.filter(p => !p.perm && rectsOverlap(b, p, 0));
      this.pieces = this.pieces.filter(p => !gone.includes(p));
      this.rebuild(gone.some(p => p.type === 'pit'));
      return { bomb: true, x, z, y: T.height(x, z), gone: gone.length };
    }
    const p = makePiece(type, x, z, yaw, owner);
    p.by = T.height(x, z);
    this.pieces.push(p);
    const removed = [];
    let own = this.pieces.filter(q => !q.perm);
    while (own.length > MAX_PIECES) { const old = own.shift(); removed.push(old); this.pieces = this.pieces.filter(q => q !== old); }
    this.rebuild(type === 'pit' || removed.some(q => q.type === 'pit'));
    p.removed = removed;
    return p;
  }
  removePieces(list) {
    this.pieces = this.pieces.filter(p => !list.includes(p));
    this.rebuild(list.some(p => p.type === 'pit'));
  }
  resetForRace() {
    this.balls = [];
    for (const p of this.pieces) { p.lastShot = null; p.exploded = false; p.fuse = 0; }
  }

  // ---- physics queries ----
  groundAt(x, z) {
    const inf = this.track.info(x, z);
    if (!inf || !inf.inside) return -Infinity;
    let h = inf.y;
    for (const p of this.near(x, z)) {
      if (p.type === 'pit' && inRect(p, x, z)) return -Infinity;
      if (p.type === 'ramp') { const [lx, lz] = toLocal(p, x, z); if (Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2) h = Math.max(h, p.by + (lz + p.ld / 2) / p.ld * 2.6); }
    }
    return h;
  }
  normalAt(x, z) {
    const e = .7, T = this.track;
    const g = (a, b) => { const v = this.groundAt(a, b); return isFinite(v) ? v : T.height(a, b); };
    const dx = (g(x + e, z) - g(x - e, z)) / (2 * e), dz = (g(x, z + e) - g(x, z - e)) / (2 * e);
    const l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  surfaceAt(x, z) {
    for (const p of this.near(x, z)) {
      if ((p.type === 'oil' || p.type === 'mud') && inRect(p, x, z)) return { type: p.type };
      if (p.type === 'boost' && inRect(p, x, z)) return { type: 'boost', dx: p.sin, dz: p.cos };
    }
    const inf = this.track.info(x, z);
    return inf && !inf.road ? { type: 'grass' } : null;
  }
  // horizontal push-out for a point at (x, y, z), or null
  pointSolid(x, y, z) {
    const T = this.track, inf = T.info(x, z);
    // low rails along the edges (none near the finish)
    if (inf && !inf.gap && !inf.inside && inf.p.rail && inf.al < inf.p.E + 2.5 && !(inf.b === 0 || inf.b === T.S.length - 1)) {
      const top = inf.y + 1.1;
      if (y < top && y > top - 5) {
        const sg = Math.sign(inf.lat) || 1;
        return { nx: -sg * inf.p.tz, nz: sg * inf.p.tx, pen: inf.al - inf.p.E + .05 };
      }
    }
    for (const p of this.near(x, z)) {
      const ry = y - p.by;
      if ((p.type === 'wall' || p.type === 'wall2') && ry < 3.3) {
        const [lx, lz] = toLocal(p, x, z), hx = p.lw / 2 - .1, hz = p.ld / 2 - .1;
        if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
          const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
          let nlx = 0, nlz = 0, pen;
          if (px < pz) { nlx = Math.sign(lx) || 1; pen = px; } else { nlz = Math.sign(lz) || 1; pen = pz; }
          return { nx: nlx * p.cos + nlz * p.sin, nz: -nlx * p.sin + nlz * p.cos, pen };
        }
      }
      const circ = [];
      if (p.type === 'bumper') circ.push([p.x, p.z, 1.8, 2, p]);
      else if (p.type === 'cannon') circ.push([p.x, p.z, 1.6, 2.6]);
      else if (p.type === 'windmill') circ.push([p.x, p.z, 1.1, 9]);
      else if (p.type === 'wrecking') for (const s of [-1, 1]) { const [a, b] = toWorld(p, s * (p.lw / 2 - .5), 0); circ.push([a, b, .7, 14]); }
      else if (p.type === 'fan') { const [a, b] = toWorld(p, 0, -p.ld / 2 + 1.6); circ.push([a, b, 2, 5]); }
      else if (p.type === 'crusher') for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const [a, b] = toWorld(p, i * (p.lw / 2 - .3), j * (p.ld / 2 - .3)); circ.push([a, b, .35, 9]); }
      for (const [cx, cz, rad, top, bump] of circ) {
        if (ry > top) continue;
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d < rad && d > 1e-5) return { nx: dx / d, nz: dz / d, pen: rad - d, bump };
      }
    }
    const tr = this.trees.get(Math.floor(x / CELL) + Math.floor(z / CELL) * 4096);
    if (tr) { const dx = x - tr[0], dz = z - tr[1], d = Math.hypot(dx, dz); if (d < .8 && d > 1e-5) return { nx: dx / d, nz: dz / d, pen: .8 - d }; }
    return null;
  }

  // what kills a car whose centre is at (x, y, z) at race time t; '' if nothing
  deadlyAt(x, z, y, t, ahead = 0) {
    for (const p of this.near(x, z)) {
      const [lx, lz] = toLocal(p, x, z), ry = y - p.by;
      switch (p.type) {
        case 'saw': if (ry < 4.5 && ry > -1 && Math.hypot(lx - Haz.sawX(p, t), lz) < 3.4) return 'SAWED IN HALF'; break;
        case 'spikes': if (ry < 1.8 && Haz.spikeH(p, t) > .5 && Math.abs(lx) < p.lw / 2 + .6 && Math.abs(lz) < p.ld / 2 + .6) return 'SPIKED'; break;
        case 'crusher': if (Haz.crushY(p, t) < 2.2 && ry < 2.2 && Math.abs(lx) < p.lw / 2 - .4 && Math.abs(lz) < p.ld / 2 - .4) return 'CRUSHED'; break;
        case 'tnt': if (ahead && !p.exploded && Math.hypot(lx, lz) < 4.5 && ry < 3) return 'BLOWN UP'; break;
      }
    }
    for (const b of this.balls) {
      const bx = b.x + b.vx * ahead, bz = b.z + b.vz * ahead;
      if (Math.hypot(bx - x, bz - z) < 2 && Math.abs(y - b.y) < 2.2) return 'CANNONBALLED';
    }
    return '';
  }

  // knock-back toys and launch pads; fx(kind, piece, car) reports events to the game
  interact(car, t, dt, fx) {
    car.cd = car.cd || {};
    for (const p of this.near(car.x, car.z)) {
      const [lx, lz] = toLocal(p, car.x, car.z), ry = car.y - p.by, cd = car.cd[p.id] || 0;
      switch (p.type) {
        case 'wrecking': {
          const b = wreckBall(p, t), dx = car.x - b.x, dy = car.y - b.y, dz = car.z - b.z, d = Math.hypot(dx, dy, dz);
          if (d < 3.6 && t > cd) {
            const n = [dx / d, dy / d, dz / d];
            car.vel = [car.vel[0] + n[0] * 14 + b.vx * 1.1, car.vel[1] + 7 + Math.max(0, n[1]) * 6, car.vel[2] + n[2] * 14 + b.vz * 1.1];
            car.w = [car.w[0] + (Math.random() - .5) * 6, car.w[1] + (Math.random() - .5) * 6, car.w[2] + (Math.random() - .5) * 6];
            car.cd[p.id] = t + .6; p.hitT = performance.now() / 1000; fx && fx('knock', p, car);
          }
          break;
        }
        case 'windmill': {
          if (ry > 3.4 || t < cd) break;
          const a = Haz.mill(p, t);
          for (let k = 0; k < 3; k++) {
            const ca = Math.cos(a + k * 2.094), sa = Math.sin(a + k * 2.094);
            if (segDist(lx, lz, 0, 0, ca * MILL_R, sa * MILL_R) < 1.7) {
              const along = Math.max(1, lx * ca + lz * sa), tl = [-sa * p.spinDir, ca * p.spinDir];
              const wx = tl[0] * p.cos + tl[1] * p.sin, wz = -tl[0] * p.sin + tl[1] * p.cos;
              const rx = ca * p.cos + sa * p.sin, rz = -ca * p.sin + sa * p.cos, sp = 10 + along * 2;
              car.vel = [car.vel[0] + wx * sp + rx * 4, car.vel[1] + 5, car.vel[2] + wz * sp + rz * 4];
              car.w = [car.w[0], car.w[1] + p.spinDir * 3, car.w[2]];
              car.cd[p.id] = t + .45; fx && fx('knock', p, car);
              break;
            }
          }
          break;
        }
        case 'fan':
          if (Math.abs(lx) < p.lw / 2 && lz > -p.ld / 2 + 3 && lz < p.ld / 2 + 2 && ry < 7) {
            const k = 44 * dt * (1 - (lz + p.ld / 2) / (p.ld + 2) * .45);
            car.vel = [car.vel[0] + p.sin * k, car.vel[1], car.vel[2] + p.cos * k];
          }
          break;
        case 'spring':
          if (Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 && ry < 1.9 && t > cd) {
            car.vel = [car.vel[0] * 1.05, Math.max(car.vel[1], 24), car.vel[2] * 1.05];
            car.cd[p.id] = t + .8; p.hitT = performance.now() / 1000; fx && fx('spring', p, car);
          }
          break;
        case 'tnt':
          if (!p.exploded && Math.hypot(lx, lz) < 3.4 && ry < 3) { p.exploded = true; fx && fx('tnt', p, car); }
          break;
      }
    }
  }

  updateHazards(t, dt, fx) {
    for (const p of this.pieces) {
      if (p.type === 'cannon') {
        const i = Haz.cannonIdx(p, t);
        if (p.lastShot === null) p.lastShot = i;
        if (i !== p.lastShot) {
          p.lastShot = i; p.fired = t;
          const [x, z] = toWorld(p, 0, 2.4);
          this.balls.push({ x, z, y: p.by + 1.8, vx: p.sin * 22, vz: p.cos * 22, life: 5 });
          fx && fx('cannon', p, null, [x, p.by + 1.8, z]);
        }
      }
      if (p.type === 'tnt' && p.fuse > 0 && !p.exploded) { p.fuse -= dt; if (p.fuse <= 0) { p.exploded = true; fx && fx('tnt', p, null); } }
    }
    for (const b of this.balls) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      for (const p of this.near(b.x, b.z)) if ((p.type === 'wall' || p.type === 'wall2' || p.type === 'bumper') && inRect(p, b.x, b.z)) b.life = 0;
      const g = this.groundAt(b.x, b.z); if (isFinite(g)) b.y += (g + 1.6 - b.y) * Math.min(1, dt * 8); else b.y -= 20 * dt;
    }
    this.balls = this.balls.filter(b => b.life > 0);
  }

  distanceField() {
    const T = this.track, D = Array.from({ length: T.h }, () => new Float64Array(T.w).fill(Infinity));
    const cost = Array.from({ length: T.h }, (_, r) => Float32Array.from({ length: T.w }, (_, c) => T.at(c, r) === ',' ? 2.2 : 1));
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.isRoad(c, r)) {
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) if (T.at(c + dc, r + dr) === ',') { cost[r][c] += .35; break; }
    }
    for (const k of this.trees.keys()) { const c = ((k % 4096) + 4096) % 4096, r = Math.round((k - c) / 4096); if (r >= 0 && r < T.h && c >= 0 && c < T.w) cost[r][c] += 40; }
    const ADD = { saw: [5, 3], spikes: [4, 2], crusher: [4, 2], tnt: [8, 4], pit: [0, 2], cannon: [0, 1.5], wrecking: [3, 1], windmill: [3, 1.5],
      fan: [1.2, 0], bumper: [0, 2], wall: [0, 1.2], wall2: [0, 1.2], oil: [2.5, 0], mud: [3, 0], boost: [-.6, 0], ramp: [1.2, 0], spring: [-.2, 0] };
    for (const p of this.pieces) {
      const [inner, ring] = ADD[p.type] || [0, 0];
      for (const [c, r] of this.cellsUnder(p, 3)) cost[r][c] += ring;
      for (const [c, r] of this.cellsUnder(p, 0)) cost[r][c] = Math.max(.4, cost[r][c] + inner);
    }
    const heap = [];
    const push = (d, c, r) => { heap.push([d, c, r]); let i = heap.length - 1; while (i > 0) { const pi = (i - 1) >> 1; if (heap[pi][0] <= heap[i][0]) break; [heap[pi], heap[i]] = [heap[i], heap[pi]]; i = pi; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, rr = l + 1; let m = i;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.type[r][c] === 'F') { D[r][c] = 0; push(0, c, r); }
    while (heap.length) {
      const [d, c, r] = pop();
      if (d > D[r][c]) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= T.h || nc >= T.w || !this.passable(nc, nr)) continue;
        if (dr && dc && !(this.passable(c + dc, r) && this.passable(c, r + dr))) continue;
        const nd = d + cost[nr][nc] * (dr && dc ? 1.414 : 1);
        if (nd < D[nr][nc]) { D[nr][nc] = nd; push(nd, nc, nr); }
      }
    }
    return D;
  }
  distAt(x, z) {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (r < 0 || r >= this.track.h || c < 0 || c >= this.track.w) return 9999;
    const v = this.dist[r][c]; return isFinite(v) ? v : 9999;
  }

  // ---------------- meshes ----------------
  buildTerrain() {
    const T = this.track, S = T.S, N = S.length;
    const road = { p: [], n: [], c: [] }, ground = { p: [], n: [], c: [] };
    const pits = this.pieces.filter(p => p.type === 'pit');
    const quad = (d, a, b, c2, e, col, want) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * want[0] + ny * want[1] + nz * want[2] < 0) { [b, e] = [e, b]; nx = -nx; ny = -ny; nz = -nz; }
      d.p.push(...a, ...b, ...c2, ...a, ...c2, ...e);
      for (let i = 0; i < 6; i++) { d.n.push(nx, ny, nz); d.c.push(col[0], col[1], col[2]); }
    };
    const pt = (p, lat, dy = 0) => [p.x + p.tz * lat, p.y - lat * p.bank + dy, p.z - p.tx * lat];
    const asphalt = hexRGB('#3a3f49'), white = hexRGB('#eceff2'), red = hexRGB('#e8323f'), dark = hexRGB('#16181d');
    const g1 = hexRGB('#5aa844'), g2 = hexRGB('#63b34b'), dirt = hexRGB('#6b4d33'), dirt2 = hexRGB('#4b3626'), lip = hexRGB('#4f9a3d');
    const yel = hexRGB('#f0b429'), blk = hexRGB('#2a2d33'), dash = hexRGB('#d9dde2');
    for (let i = 0; i < N - 1; i++) {
      const a = S[i], b = S[i + 1];
      if (a.gap || b.gap) continue;
      const M = Math.ceil(2 * Math.max(a.E, b.E));
      for (let k = 0; k < M; k++) {
        const f0 = k / M - .5, f1 = (k + 1) / M - .5;
        const A0 = pt(a, f0 * 2 * a.E), A1 = pt(a, f1 * 2 * a.E), B0 = pt(b, f0 * 2 * b.E), B1 = pt(b, f1 * 2 * b.E);
        const mx = (A0[0] + B1[0]) / 2, mz = (A0[2] + B1[2]) / 2;
        if (pits.some(p => inRect(p, mx, mz))) continue;
        const lat = (f0 + f1) * (a.E + b.E) / 2, al = Math.abs(lat), w = (a.w + b.w) / 2, s = a.s + 1;
        let col;
        if (al > w) col = hash2(i, k) < .5 ? g1 : g2;
        else if (s > T.L - 8 && s < T.L - 2) col = ((Math.floor(s / 2) + Math.floor((lat + 100) / 2)) % 2) ? dark : white;
        else if (al > w - 1.4) col = (Math.floor(s / 4) % 2) ? red : white;
        else if (al > w - 2.3 && al < w - 1.8) col = white;
        else if (al < .5 && Math.floor(s / 6) % 2 === 0 && s > 8) col = dash;
        else if (Math.abs(s - 8) < 1) col = white;
        else if (a.kick) col = (Math.floor(s / 2) % 2) ? yel : blk;
        else col = asphalt;
        quad(al > w ? ground : road, A0, B0, B1, A1, col, [0, 1, 0]);
      }
      for (const sg of [-1, 1]) {
        const At = pt(a, sg * a.E), Bt = pt(b, sg * b.E), out = [sg * a.tz, 0, -sg * a.tx];
        const Am = [At[0], At[1] - .7, At[2]], Bm = [Bt[0], Bt[1] - .7, Bt[2]];
        const dep = 6 + hash2(i, sg) * 3;
        quad(ground, At, Bt, Bm, Am, lip, out);
        quad(ground, Am, Bm, [Bt[0], b.y - dep, Bt[2]], [At[0], a.y - dep, At[2]], dirt, out);
      }
      quad(ground, pt(a, -a.E, -6.5), pt(b, -b.E, -6.5), pt(b, b.E, -6.5), pt(a, a.E, -6.5), dirt2, [0, -1, 0]);
      const cap = (p, dir) => quad(ground, pt(p, -p.E), pt(p, p.E), pt(p, p.E, -7), pt(p, -p.E, -7), dirt, [p.tx * dir, 0, p.tz * dir]);
      if (i === 0) cap(a, -1);
      if (i === N - 2) cap(b, 1);
      if (S[i + 2] && S[i + 2].gap) cap(b, 1);
      if (i > 0 && S[i - 1].gap) cap(a, -1);
    }
    this.meshes.road = GL.upload(road, this.meshes.road);
    this.meshes.ground = GL.upload(ground, this.meshes.ground);
  }

  buildDecor() {
    const T = this.track, d = { p: [], n: [], c: [] }, S = T.S, N = S.length;
    const add = (name, m, col) => GL.addPrim(d, name, m, col);
    for (let i = 0; i < N - 1; i++) {
      const a = S[i], b = S[i + 1];
      if (a.gap || b.gap) continue;
      for (const sg of [-1, 1]) {
        const la = sg * (a.E - .15), lb = sg * (b.E - .15);
        const ax = a.x + a.tz * la, az = a.z - a.tx * la, ay = a.y - la * a.bank;
        const bx = b.x + b.tz * lb, bz = b.z - b.tx * lb, by = b.y - lb * b.bank;
        if (a.rail) {
          const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
          add('box', M4.chain(M4.T((ax + bx) / 2, (ay + by) / 2 + .8, (az + bz) / 2), M4.RY(yaw), M4.RZ(Math.atan2(by - ay, len)), M4.S(len + .05, .35, .3)), (i >> 1) % 2 ? '#ff4d5e' : '#f2f2f2');
          if (i % 2 === 0) add('box', M4.TRS(ax, ay + .4, az, 0, .22, .8, .22), '#9aa3b2');
        }
        if (hash2(i * 1.7, sg) < .06 && a.s > 20) {
          const tl = sg * (a.w + 2.6 + hash2(i, sg * 3) * 1.6), x = a.x + a.tz * tl, z = a.z - a.tx * tl, y = a.y - tl * a.bank, s = .8 + hash2(sg, i) * .6;
          add('cyl', M4.TRS(x, y + 1.2 * s, z, 0, .6 * s, 2.4 * s, .6 * s), '#7a5232');
          add('cone', M4.TRS(x, y + 3.6 * s, z, 0, 3.6 * s, 3.4 * s, 3.6 * s), '#2f8a46');
          add('cone', M4.TRS(x, y + 5.4 * s, z, 0, 2.6 * s, 2.8 * s, 2.6 * s), '#38a052');
          this.trees.set(Math.floor(x / CELL) + Math.floor(z / CELL) * 4096, [x, z]);
        }
      }
      if (hash2(i, 9) < .12) {
        const lat = (hash2(i, 10) - .5) * a.E * 1.6, x = a.x + a.tz * lat, z = a.z - a.tx * lat, s = 3 + hash2(i, 11) * 6;
        add('cone', M4.chain(M4.T(x, a.y - 7 - s * .9, z), M4.RX(Math.PI), M4.S(s * .9, s * 2, s * .9)), '#5a4330');
      }
    }
    const gate = (p, banner) => {
      for (const sg of [-1, 1]) { const x = p.x + p.tz * sg * (p.E + 1.5), z = p.z - p.tx * sg * (p.E + 1.5); add('box', M4.TRS(x, p.y + 3, z, p.ang, 1.2, 14, 1.2), '#e9ecf1'); }
      const n = 14;
      for (let i = 0; i < n; i++) {
        const f = (i + .5) / n * 2 - 1, x = p.x + p.tz * f * (p.E + 1.5), z = p.z - p.tx * f * (p.E + 1.5);
        add('box', M4.TRS(x, p.y + 9.6, z, p.ang, (p.E + 1.5) * 2 / n + .02, 1.8, .6), banner(i));
      }
    };
    gate(S[0], i => i % 2 ? '#2f8cff' : '#ffd23a');
    gate(T.sampleAt(T.L - 8), i => i % 2 ? '#111' : '#f4f4f4');
    const cx = T.w * CELL / 2, cz = T.h * CELL / 2, R = Math.max(T.w, T.h) * CELL * .75;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + hash2(i, 1), rr = R + 40 + hash2(i, 2) * 160;
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, y = T.midY - 30 + hash2(i, 3) * 70, s = 14 + hash2(i, 4) * 26;
      add('cone', M4.chain(M4.T(x, y - s * .9, z), M4.RX(Math.PI), M4.S(s * 2, s * 1.8, s * 2)), '#6b4d33');
      add('cyl', M4.TRS(x, y, z, 0, s * 2.05, 1.2, s * 2.05), '#5aa844');
      for (let k = 0; k < 4; k++) {
        const tx = x + (hash2(i, k + 5) - .5) * s, tz = z + (hash2(k, i + 9) - .5) * s, ts = s * .12;
        add('cone', M4.TRS(tx, y + ts * 3, tz, 0, ts * 3, ts * 5, ts * 3), '#2f8a46');
      }
    }
    this.meshes.decor = GL.upload(d);
    const cl = { p: [], n: [], c: [] };
    for (let i = 0; i < 60; i++) {
      const x = cx + (hash2(i, 11) - .5) * R * 3.2, z = cz + (hash2(i, 12) - .5) * R * 3.2, y = T.minY - 45 + hash2(i, 13) * 30, s = 12 + hash2(i, 14) * 22;
      for (let k = 0; k < 3; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(x + (k - 1) * s * .7, y + (k === 1 ? s * .15 : 0), z + hash2(i, k) * 6, 0, s * 1.3, s * .45, s), '#ffffff');
    }
    this.meshes.clouds = GL.upload(cl);
  }
}

// ---------------- drawing pieces ----------------
const PAL = { metal: '#4a5160', dark: '#262a33', red: '#ff2a3d', hot: '#ff6b2a', yellow: '#ffd23a', cyan: '#33e6ff', steel: '#c9d1dc' };
function easeBack(k) { k = Math.min(1, Math.max(0, k)); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); }
function drawBeam(x1, z1, x2, z2, y, th, col, alpha, emis = 1, y2) {
  y2 = y2 ?? y;
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
  GL.draw('box', M4.TRS((x1 + x2) / 2, (y + y2) / 2, (z1 + z2) / 2, Math.atan2(-dz, dx), L, th, th), col, alpha, emis, 0, false);
}
function stripes(D, L, w, lz, ly, h, n) {
  for (let i = 0; i < n; i++) D('box', L((i + .5) / n * w - w / 2, ly, lz, w / n + .01, h, .12), i % 2 ? '#1b1b1b' : PAL.yellow);
}

function drawPiece(p, t, alpha = 1, now = 0) {
  const pop = alpha < 1 ? 1 : easeBack((now - p.born) / .35);
  const yaw = p.yaw, by = p.by;
  const L = (lx, ly, lz, sx, sy, sz, ry = 0) => {
    const [x, z] = toWorld(p, lx * pop, lz * pop);
    return M4.TRS(x, by + ly * pop, z, yaw + ry, sx * pop, sy * pop, sz * pop);
  };
  const D = (mesh, m, col, emis = 0, a = 1, mat = 0) => GL.draw(mesh, m, col, Math.min(alpha, a), emis, mat);
  const base = M4.TRS(p.x, by, p.z, yaw, pop, pop, pop);
  const B = (...ms) => M4.chain(base, ...ms);
  const hw = p.lw / 2, hd = p.ld / 2;
  switch (p.type) {
    case 'saw': {
      D('box', L(0, .1, 0, p.lw, .2, 2.2), '#2b2f38');
      D('box', L(0, .12, 0, p.lw - 1, .2, .7), '#0c0d10');
      for (const s of [-1, 1]) D('box', L(s * (hw - .4), .5, 0, .8, 1, 2.4), PAL.yellow);
      const m = B(M4.T(Haz.sawX(p, t), 2.6, 0), M4.RX(Math.PI / 2), M4.RY(t * 14));
      D('cyl', M4.mul(m, M4.S(5.2, .25, 5.2)), PAL.steel, 0, 1, 4);
      D('cyl', M4.mul(m, M4.S(1.4, .5, 1.4)), PAL.red, .3, 1, 4);
      for (let i = 0; i < 14; i++) D('box', M4.chain(m, M4.RY(i / 14 * Math.PI * 2), M4.T(2.7, 0, 0), M4.RY(.6), M4.S(.7, .22, .45)), '#eef2f6', 0, 1, 4);
      break;
    }
    case 'spikes': {
      const h = Haz.spikeH(p, t);
      D('box', L(0, .1, 0, p.lw, .2, p.ld), PAL.dark);
      stripes(D, L, p.lw, hd - .1, .25, .12, 8); stripes(D, L, p.lw, -hd + .1, .25, .12, 8);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
        D('cone', L(i * 1.45, h * .8, j * 1.45, .8, h * 1.6 + .02, .8), h > .5 ? '#e6ebf2' : '#8a93a3', h > .5 ? .1 : 0, 1, 4);
      break;
    }
    case 'crusher': {
      const y = Haz.crushY(p, t), warn = Haz.crushShake(p, t), sh = warn ? Math.sin(t * 90) * .15 : 0;
      for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) D('box', L(i * (hw - .3), 4.3, j * (hd - .3), .6, 8.6, .6), PAL.metal, 0, 1, 4);
      D('box', L(0, 8.6, 0, p.lw + .2, .6, p.ld + .2), PAL.metal, 0, 1, 4);
      D('box', L(0, 9.1, 0, .8, .4, .8), warn ? PAL.red : '#5a1018', warn ? 1 : 0);
      D('cyl', L(0, (y + 9.6) / 2, 0, 1.2, Math.max(.1, 8.6 - y - 1), 1.2), PAL.steel, 0, 1, 4);
      D('box', L(sh, y + 1, 0, p.lw - 1.2, 2, p.ld - 1.2), '#3a3f4a', 0, 1, 4);
      D('box', L(sh, y + .2, 0, p.lw - 1, .4, p.ld - 1), PAL.yellow);
      D('box', L(0, .06, 0, p.lw - 1, .12, p.ld - 1), '#1b1b1b');
      break;
    }
    case 'cannon': {
      const kick = Math.max(0, 1 - (t - (p.fired ?? -9)) * 5) * .7;
      D('box', L(0, .3, 0, 3.6, .6, 3.6), PAL.dark);
      for (const s of [-1, 1]) D('cyl', B(M4.T(s * 1.5, 1, -.3), M4.RZ(Math.PI / 2), M4.S(1.6, .4, 1.6)), '#6b4a2b');
      D('sphere', L(0, 1.6, -.4, 2.2, 1.9, 2.4), '#1f232b', 0, 1, 4);
      D('cyl', B(M4.T(0, 1.9, 1 - kick), M4.RX(Math.PI / 2), M4.S(1.2, 3, 1.2)), '#1a1d24', 0, 1, 4);
      D('cyl', B(M4.T(0, 1.9, 2.6 - kick), M4.RX(Math.PI / 2), M4.S(1.5, .4, 1.5)), PAL.metal, 0, 1, 4);
      break;
    }
    case 'pit': {
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        D('box', L(sx * hw, -3, sz * hd, sx ? .3 : p.lw, 6, sz ? .3 : p.ld), '#120f0e');
        D('box', L(sx * (hw + .2), .08, sz * (hd + .2), sx ? .5 : p.lw + .8, .16, sz ? .5 : p.ld + .8), sx ? PAL.yellow : '#222');
      }
      break;
    }
    case 'tnt': {
      if (p.exploded) { D('cyl', L(0, .05, 0, 6, .1, 6), '#1a1512'); break; }
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
        const c = i === 0 && j === 0, h = c ? 3.4 : 2.2, y = h / 2;
        D('cyl', L(i * 1.35, y, j * 1.35, 1.9, h, 1.9), '#d6262e', 0, 1, 4);
        D('cyl', L(i * 1.35, y + h * .3, j * 1.35, 1.95, .18, 1.95), '#1b1b1b');
        D('cyl', L(i * 1.35, y - h * .3, j * 1.35, 1.95, .18, 1.95), '#1b1b1b');
      }
      D('cyl', L(0, 3.8, 0, .15, .9, .15), '#c9b07a');
      D('sphere', L(0, 4.3, 0, .35, .35, .35), PAL.hot, (now * 6 | 0) % 2 ? 1 : .3);
      break;
    }
    case 'wrecking': {
      const b = wreckBall(p, t);
      for (const s of [-1, 1]) {
        D('box', L(s * (hw - .5), 7, 0, 1, 14, 1), '#d9b84a', 0, 1, 4);
        D('box', L(s * (hw - .5), 6, 1.6, .5, 12, .5), '#b8973a');
        D('box', L(s * (hw - .5), 6, -1.6, .5, 12, .5), '#b8973a');
        D('box', L(s * (hw - .5), .3, 0, 2, .6, 4), PAL.dark);
      }
      D('box', L(0, 14, 0, p.lw, 1, 1.2), '#d9b84a', 0, 1, 4);
      const [px, pz] = toWorld(p, 0, 0), top = by + WRECK_TOP * pop;
      for (let k = 0; k < 14; k++) {
        const f = (k + .5) / 14;
        D('sphere', M4.TRS(px + (b.x - px) * f, top + (b.y - top) * f, pz + (b.z - pz) * f, 0, .55, .75, .55), '#5a606c', 0, 1, 4);
      }
      D('sphere', M4.TRS(b.x, b.y, b.z, 0, 4.4 * pop, 4.4 * pop, 4.4 * pop), '#25282f', 0, 1, 4);
      D('sphere', M4.TRS(b.x, b.y + 2.1 * pop, b.z, 0, 1, 1, 1), PAL.metal);
      break;
    }
    case 'windmill': {
      const a = Haz.mill(p, t);
      D('cyl', L(0, .2, 0, 3.6, .4, 3.6), PAL.dark);
      D('cyl', L(0, 1.5, 0, 2, 3, 2), '#e9ecf1', 0, 1, 4);
      D('cyl', L(0, 3.1, 0, 2.6, .4, 2.6), PAL.red, .1, 1, 4);
      for (let k = 0; k < 3; k++) {
        const ang = a + k * 2.094;
        for (let s = 0; s < 4; s++) {
          const r0 = 1.4 + s * 1.55 + .75;
          D('box', L(Math.cos(ang) * r0, 1.3, Math.sin(ang) * r0, 1.6, 1.3, .7, -ang), s % 2 ? '#ffffff' : PAL.red, 0, 1, 4);
        }
      }
      break;
    }
    case 'fan': {
      D('box', L(0, .05, 2, p.lw - .5, .1, p.ld - 4), '#7fd6ff', .5, .18);
      for (let k = 0; k < 5; k++) {
        const u = (t * 1.6 + k / 5) % 1, lz = -hd + 3 + u * (p.ld - 3);
        for (const lx of [-2.4, 0, 2.4]) D('box', L(lx + Math.sin(k * 7 + lx) * .6, 1 + (k % 3) * .9, lz, .12, .12, 2.6), '#ffffff', 1, .5 * (1 - u));
      }
      const hub = B(M4.T(0, 2.4, -hd + 1.6), M4.RX(Math.PI / 2));
      D('cyl', M4.mul(hub, M4.S(5.4, 1.2, 5.4)), '#2f3542', 0, 1, 4);
      D('cyl', M4.mul(hub, M4.S(4.8, 1.3, 4.8)), '#0b0d12');
      for (let k = 0; k < 4; k++) D('box', M4.chain(hub, M4.RY(t * 18 + k * Math.PI / 2), M4.T(1.1, .2, 0), M4.RX(.5), M4.S(2, .1, .9)), PAL.steel, 0, 1, 4);
      D('box', L(0, .6, -hd + 1.6, 3, 1.2, 2), PAL.dark);
      break;
    }
    case 'bumper': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 4);
      D('cyl', L(0, .15, 0, 4, .3, 4), PAL.dark);
      D('cyl', L(0, 1, 0, 3.6 + sq * .9, 1.5, 3.6 + sq * .9), '#ff4fa3', .15 + sq * .8, 1, 4);
      D('cyl', L(0, 1.85, 0, 2.6, .3, 2.6), '#ffffff', sq);
      break;
    }
    case 'wall': case 'wall2': {
      const n = Math.round(p.lw / 4);
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * 4;
        D('box', L(lx, 1.6, 0, 3.8, 3.2, p.ld - .2), i % 2 ? '#c2563a' : '#cf6442');
        D('box', L(lx, 3.25, 0, 4, .2, p.ld), '#8e3a26');
      }
      stripes(D, L, p.lw, hd + .02, 1.6, .5, n * 4); stripes(D, L, p.lw, -hd - .02, 1.6, .5, n * 4);
      break;
    }
    case 'oil': {
      D('cyl', L(0, .05, 0, p.lw - 1, .08, p.ld - 1), '#120f1a', 0, 1, 4);
      for (const [i, j, s] of [[-2.5, -2, 4], [2.6, 2.4, 3.6], [1.6, -3, 2.6], [-2.4, 3, 3], [0, 0, 5]])
        D('cyl', L(i, .1, j, s, .06, s * .8), '#3a2a5a', .35, 1, 4);
      D('cyl', L(4, .9, -4, 1.4, 1.8, 1.4), '#2a3b8f', 0, 1, 4);
      break;
    }
    case 'mud': {
      D('cyl', L(0, .06, 0, p.lw - .6, .1, p.ld - .6), '#5b3b22');
      for (const [i, j, s] of [[-3.5, -1, 2], [3, 1.2, 2.4], [0, 0, 1.7], [-1.2, 1.8, 1.4], [4.5, -2, 1.3], [-4.6, 2.2, 1.2]])
        D('sphere', L(i, .12, j, s, .5, s), '#6e4a2c');
      break;
    }
    case 'boost': {
      const g = .5 + .5 * Math.sin(now * 8);
      D('box', L(0, .08, 0, p.lw - .4, .16, p.ld - .4), '#0c3c4a');
      for (let k = 0; k < 3; k++) {
        const z = -2.4 + k * 2.1 + ((now * 3) % 1) * .6;
        for (const s of [-1, 1]) D('box', L(s * 1.05, .2, z, 2.6, .08, .5, s * .7), PAL.cyan, .6 + g * .4);
      }
      break;
    }
    case 'ramp': {
      D('wedge', M4.mul(base, M4.chain(M4.T(0, 1.3, 0), M4.S(p.lw - .3, 2.6, p.ld))), PAL.yellow, 0, 1, 4);
      for (let k = 0; k < 3; k++) {
        const lz = -2 + k * 2.2, ly = (lz + hd) / p.ld * 2.6;
        D('box', M4.mul(base, M4.chain(M4.T(0, ly + .03, lz), M4.RX(-Math.atan2(2.6, p.ld)), M4.S(p.lw - .5, .05, .6))), '#1a1a1a');
      }
      break;
    }
    case 'spring': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 3), h = 1.2 + sq * 1.6;
      D('cyl', L(0, .15, 0, p.lw, .3, p.ld), PAL.dark);
      for (let k = 0; k < 4; k++) D('cyl', L(0, .4 + k * h / 4, 0, 3.4, .22, 3.4), PAL.steel, 0, 1, 4);
      D('cyl', L(0, .5 + h, 0, p.lw - .4, .35, p.ld - .4), '#3ddc84', .2 + sq * .6, 1, 4);
      break;
    }
    case 'bomb': {
      D('sphere', L(0, 2.2, 0, 4.2, 4.2, 4.2), '#1b1d22', 0, 1, 4);
      D('cyl', L(0, 4.4, 0, .6, .8, .6), PAL.metal);
      D('sphere', L(0, 4.9, 0, .7, .7, .7), PAL.hot, 1);
      break;
    }
  }
}
