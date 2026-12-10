'use strict';
// Card pieces: what they are, where they can go, what they do and how they look.

const PIECES = {
  laser:   { name: 'Laser Gate',  icon: '⚡', w: 3, d: 1, kind: 'deadly', weight: 10, desc: 'A beam across the road that blinks on and off.' },
  spin:    { name: 'Spin Laser',  icon: '🌀', w: 1, d: 1, kind: 'deadly', weight: 7,  desc: 'Two laser arms sweeping round and round.' },
  saw:     { name: 'Buzz Saw',    icon: '⚙️', w: 3, d: 1, kind: 'deadly', weight: 8,  desc: 'A blade that slides side to side.' },
  spikes:  { name: 'Spike Trap',  icon: '🔺', w: 1, d: 1, kind: 'deadly', weight: 8,  desc: 'Pops up, drops down. Time it.' },
  crusher: { name: 'Crusher',     icon: '🔨', w: 1, d: 1, kind: 'deadly', weight: 6,  desc: 'Slams down every few seconds.' },
  cannon:  { name: 'Cannon',      icon: '🎯', w: 1, d: 1, kind: 'deadly', weight: 6,  desc: 'Fires cannonballs the way it faces.', block: true, dir: true },
  pit:     { name: 'Pit',         icon: '🕳️', w: 1, d: 1, kind: 'deadly', weight: 7,  desc: 'A hole in the road. Long way down.', block: true },
  wall:    { name: 'Block',       icon: '🧱', w: 1, d: 1, kind: 'block',  weight: 7,  desc: 'A solid block in the way.', block: true },
  wall2:   { name: 'Long Wall',   icon: '🧱', w: 2, d: 1, kind: 'block',  weight: 6,  desc: 'Two blocks wide.', block: true },
  bumper:  { name: 'Bumper',      icon: '🔵', w: 1, d: 1, kind: 'block',  weight: 6,  desc: 'Bounces cars away hard.', block: true },
  oil:     { name: 'Oil Slick',   icon: '🛢️', w: 2, d: 2, kind: 'block',  weight: 6,  desc: 'No grip. Good luck steering.' },
  mud:     { name: 'Mud',         icon: '🟫', w: 2, d: 1, kind: 'block',  weight: 5,  desc: 'Slows you right down.' },
  boost:   { name: 'Boost Pad',   icon: '⏩', w: 1, d: 1, kind: 'help',   weight: 7,  desc: 'Fires you the way the arrows point.', dir: true },
  ramp:    { name: 'Ramp',        icon: '📐', w: 1, d: 1, kind: 'help',   weight: 6,  desc: 'Jump over pits. Or off the edge.', dir: true },
  bomb:    { name: 'Bomb',        icon: '💣', w: 2, d: 2, kind: 'bomb',   weight: 6,  desc: 'Clears every piece it lands on.' },
};

function dims(type, rot) {
  const p = PIECES[type];
  return rot % 2 ? [p.d, p.w] : [p.w, p.d];
}
function footprint(type, c, r, rot) {
  const [W, D] = dims(type, rot), out = [];
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) out.push([c + i, r + j]);
  return out;
}

function makePiece(type, c, r, rot, owner) {
  const [W, D] = dims(type, rot);
  const p = { type, c, r, rot, owner, W, D, ph: Math.random() * 10, spinDir: Math.random() < .5 ? 1 : -1,
    cx: (c + W / 2) * CELL, cz: (r + D / 2) * CELL, born: performance.now() / 1000, hitT: -9, lastShot: null };
  p.cos = Math.cos(rot * Math.PI / 2); p.sin = Math.sin(rot * Math.PI / 2);
  return p;
}
// piece-local (lx, lz) <-> world (x, z). Local +z is the piece's "forward".
function toWorld(p, lx, lz) { return [p.cx + lx * p.cos + lz * p.sin, p.cz - lx * p.sin + lz * p.cos]; }
function toLocal(p, x, z) { const dx = x - p.cx, dz = z - p.cz; return [dx * p.cos - dz * p.sin, dx * p.sin + dz * p.cos]; }

// ---- hazard timing (t = race clock) ----
const Haz = {
  laser(p, t) { const u = (t + p.ph) % 3.2; return { on: u < 1.6, warn: u > 2.75 }; },
  spinA(p, t) { return p.spinDir * 1.4 * t + p.ph; },
  sawX(p, t) { return Math.sin(t * 1.5 + p.ph) * (1.5 * CELL - 1.7); },
  spikeH(p, t) { const u = (t + p.ph) % 2.6; return u < 1.2 ? 1 : u < 1.4 ? 1 - (u - 1.2) / .2 : u > 2.25 ? .22 : 0; },
  crushY(p, t) {
    const u = (t + p.ph) % 3;
    if (u < 1.9) return 5; if (u < 2.02) return 5 - (u - 1.9) / .12 * 4.4;
    if (u < 2.45) return .6; return .6 + (u - 2.45) / .55 * 4.4;
  },
  crushShake(p, t) { const u = (t + p.ph) % 3; return u > 1.45 && u < 1.9; },
  cannonIdx(p, t) { return Math.floor((t + p.ph) / 2.6); },
};

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let k = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; k = Math.max(0, Math.min(1, k));
  return Math.hypot(px - ax - k * dx, pz - az - k * dz);
}

// ---------------- World: the course plus everything placed on it ----------------
class World {
  constructor(map) {
    this.map = map;
    this.pieces = [];
    this.balls = [];
    this.grid = [];
    this.rebuild();
  }
  rebuild() {
    const m = this.map;
    this.grid = Array.from({ length: m.h }, () => new Array(m.w).fill(null));
    for (const p of this.pieces) for (const [c, r] of footprint(p.type, p.c, p.r, p.rot)) this.grid[r][c] = p;
    this.dist = this.distanceField();
  }
  pieceAt(c, r) { return (r < 0 || r >= this.map.h || c < 0 || c >= this.map.w) ? null : this.grid[r][c]; }
  passable(c, r) { if (!this.map.isRoad(c, r)) return false; const p = this.pieceAt(c, r); return !(p && PIECES[p.type].block); }

  // Is there still a road from the start to the finish?
  routeExists(extraBlocked) {
    const m = this.map, seen = new Set(), q = [];
    const ok = (c, r) => this.passable(c, r) && !(extraBlocked && extraBlocked.has(c + ',' + r));
    for (const [c, r] of m.starts) if (ok(c, r)) { q.push([c, r]); seen.add(c + ',' + r); }
    while (q.length) {
      const [c, r] = q.shift();
      if (m.at(c, r) === 'F') return true;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const k = (c + dc) + ',' + (r + dr);
        if (!seen.has(k) && ok(c + dc, r + dr)) { seen.add(k); q.push([c + dc, r + dr]); }
      }
    }
    return false;
  }

  // returns '' when the piece can go there, otherwise the reason it can't
  checkPlace(type, c, r, rot) {
    const m = this.map, cells = footprint(type, c, r, rot), def = PIECES[type];
    if (type === 'bomb') return cells.some(([x, y]) => m.isRoad(x, y)) ? '' : 'Off the road';
    for (const [x, y] of cells) {
      const t = m.at(x, y);
      if (t === ' ') return 'Off the road';
      if (t === 'S' || t === 'F') return 'Not on the start or finish';
      if (m.starts.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) <= 2)) return 'Too close to the start';
      if (this.pieceAt(x, y)) return 'Something is already there';
    }
    if (def.block && !this.routeExists(new Set(cells.map(([x, y]) => x + ',' + y)))) return 'That would block the only way through';
    return '';
  }

  place(type, c, r, rot, owner) {
    if (type === 'bomb') {
      const cells = new Set(footprint(type, c, r, rot).map(([x, y]) => x + ',' + y));
      const gone = this.pieces.filter(p => footprint(p.type, p.c, p.r, p.rot).some(([x, y]) => cells.has(x + ',' + y)));
      this.pieces = this.pieces.filter(p => !gone.includes(p));
      this.rebuild();
      return { bomb: true, x: (c + 1) * CELL, z: (r + 1) * CELL, gone: gone.length };
    }
    const p = makePiece(type, c, r, rot, owner);
    this.pieces.push(p);
    this.rebuild();
    return p;
  }

  // ---- physics queries ----
  groundAt(x, z) {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (!this.map.isRoad(c, r)) return -Infinity;
    const p = this.pieceAt(c, r);
    if (!p) return 0;
    if (p.type === 'pit') return -Infinity;
    if (p.type === 'ramp') { const [, lz] = toLocal(p, x, z); return Math.max(0, Math.min(1, (lz + CELL / 2) / CELL)) * 1.8; }
    return 0;
  }
  surfaceAt(x, z) {
    const p = this.pieceAt(Math.floor(x / CELL), Math.floor(z / CELL));
    if (!p) return null;
    if (p.type === 'oil' || p.type === 'mud') return { type: p.type };
    if (p.type === 'boost') return { type: 'boost', dx: p.sin, dz: p.cos };
    return null;
  }
  // what kills a car standing at (x, z, y) at race time t; '' if nothing
  deadlyAt(x, z, y, t, ahead = 0) {
    const c0 = Math.floor(x / CELL), r0 = Math.floor(z / CELL), seen = new Set();
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const p = this.pieceAt(c0 + dc, r0 + dr);
      if (!p || seen.has(p)) continue; seen.add(p);
      const [lx, lz] = toLocal(p, x, z);
      switch (p.type) {
        case 'laser': if (Haz.laser(p, t).on && y < 2.3 && Math.abs(lz) < .95 && Math.abs(lx) < 1.5 * CELL - .3) return 'LASERED'; break;
        case 'spin': { if (y > 2.3) break; const a = Haz.spinA(p, t), L = 6.4, ca = Math.cos(a), sa = Math.sin(a);
          if (segDist(lx, lz, -ca * L, -sa * L, ca * L, sa * L) < .95) return 'LASERED'; break; }
        case 'saw': if (y < 3 && Math.hypot(lx - Haz.sawX(p, t), lz) < 2.3) return 'SAWED IN HALF'; break;
        case 'spikes': if (y < 1 && Haz.spikeH(p, t) > .5 && Math.abs(lx) < CELL / 2 + .5 && Math.abs(lz) < CELL / 2 + .5) return 'SPIKED'; break;
        case 'crusher': if (Haz.crushY(p, t) < 1.9 && y < 1.5 && Math.abs(lx) < CELL / 2 - .1 && Math.abs(lz) < CELL / 2 - .1) return 'CRUSHED'; break;
      }
    }
    for (const b of this.balls) {
      const bx = b.x + b.vx * ahead, bz = b.z + b.vz * ahead;
      if (Math.hypot(bx - x, bz - z) < 1.75 && Math.abs(y - 1) < 2) return 'CANNONBALLED';
    }
    return '';
  }

  updateHazards(t, dt, fx) {
    for (const p of this.pieces) if (p.type === 'cannon') {
      const i = Haz.cannonIdx(p, t);
      if (p.lastShot === null) p.lastShot = i;
      if (i !== p.lastShot) {
        p.lastShot = i; p.fired = t;
        const [x, z] = toWorld(p, 0, 1.8);
        this.balls.push({ x, z, vx: p.sin * 20, vz: p.cos * 20, life: 5 });
        fx && fx('cannon', x, z);
      }
    }
    for (const b of this.balls) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      const c = Math.floor(b.x / CELL), r = Math.floor(b.z / CELL), p = this.pieceAt(c, r);
      if (p && (p.type === 'wall' || p.type === 'wall2' || p.type === 'bumper' || (p.type === 'cannon' && b.life < 4.8))) b.life = 0;
      if (b.x < -20 || b.z < -20 || b.x > this.map.w * CELL + 20 || b.z > this.map.h * CELL + 20) b.life = 0;
    }
    this.balls = this.balls.filter(b => b.life > 0);
  }

  // Dijkstra from the finish, used by the AI to drive and to rank racers
  distanceField() {
    const m = this.map, D = Array.from({ length: m.h }, () => new Array(m.w).fill(Infinity));
    const cost = Array.from({ length: m.h }, () => new Array(m.w).fill(1));
    for (const p of this.pieces) {
      const add = { laser: 5, spin: 5, saw: 5, spikes: 4, crusher: 4, oil: 2, mud: 2.5, boost: -.5, ramp: 3 }[p.type] || 0;
      for (const [c, r] of footprint(p.type, p.c, p.r, p.rot)) cost[r][c] = Math.max(.4, cost[r][c] + add);
      if (p.type === 'spin') for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r = p.r + dr, c = p.c + dc; if (r >= 0 && r < m.h && c >= 0 && c < m.w) cost[r][c] += 2.5;
      }
      if (p.type === 'cannon') for (let k = 1; k < 30; k++) {
        const c = p.c + Math.round(p.sin * k), r = p.r + Math.round(p.cos * k);
        if (!m.isRoad(c, r)) break; cost[r][c] += 1.2;
      }
    }
    const open = [];
    for (const [c, r] of m.finish) { D[r][c] = 0; open.push([0, c, r]); }
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, c, r] = open.splice(bi, 1)[0];
      if (d > D[r][c]) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc, nr = r + dr;
        if (!this.passable(nc, nr)) continue;
        if (dr && dc && !(this.passable(c + dc, r) && this.passable(c, r + dr))) continue;
        const nd = d + cost[nr][nc] * (dr && dc ? 1.414 : 1);
        if (nd < D[nr][nc]) { D[nr][nc] = nd; open.push([nd, nc, nr]); }
      }
    }
    return D;
  }
  distAt(x, z) {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (r < 0 || r >= this.map.h || c < 0 || c >= this.map.w) return 999;
    return this.dist[r][c];
  }
}

// ---------------- drawing ----------------
const PAL = { metal: '#4a5160', dark: '#262a33', red: '#ff2a3d', hot: '#ff6b2a', yellow: '#ffd23a', cyan: '#33e6ff' };

function easeBack(k) { k = Math.min(1, Math.max(0, k)); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); }

function drawBeam(x1, z1, x2, z2, y, th, col, alpha, emis = 1) {
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
  GL.draw('box', M4.TRS((x1 + x2) / 2, y, (z1 + z2) / 2, Math.atan2(-dz, dx), L, th, th), col, alpha, emis);
}

// draw piece p at race time t. alpha < 1 for placement ghosts.
function drawPiece(p, t, alpha = 1, now = 0) {
  const pop = alpha < 1 ? 1 : easeBack((now - p.born) / .35);
  const yaw = p.rot * Math.PI / 2;
  // local -> model matrix
  const L = (lx, ly, lz, sx, sy, sz, ry = 0) => {
    const [x, z] = toWorld(p, lx * pop, lz * pop);
    return M4.TRS(x, ly * pop, z, yaw + ry, sx * pop, sy * pop, sz * pop);
  };
  const D = (mesh, m, col, emis = 0, a = 1) => GL.draw(mesh, m, col, Math.min(alpha, a), emis);
  const half = CELL / 2;
  switch (p.type) {
    case 'laser': {
      const ex = 1.5 * CELL - .4, st = Haz.laser(p, t);
      D('box', L(0, .04, 0, 3 * CELL - .4, .08, .9), PAL.dark);
      for (const s of [-1, 1]) {
        D('box', L(s * ex, 1.3, 0, .7, 2.6, .7), PAL.metal);
        D('box', L(s * ex, 2.65, 0, .8, .2, .8), st.on ? PAL.red : '#5a1018', st.on ? 1 : 0);
      }
      const [x1, z1] = toWorld(p, -ex, 0), [x2, z2] = toWorld(p, ex, 0);
      if (st.on) { drawBeam(x1, z1, x2, z2, .7, .28, PAL.red, Math.min(alpha, 1)); drawBeam(x1, z1, x2, z2, 1.5, .28, PAL.red, Math.min(alpha, 1));
        drawBeam(x1, z1, x2, z2, 1.1, 1.3, PAL.red, Math.min(alpha, .18)); }
      else drawBeam(x1, z1, x2, z2, 1.1, .08, PAL.red, Math.min(alpha, st.warn && (t * 12 | 0) % 2 ? .8 : .18));
      break;
    }
    case 'spin': {
      D('cyl', L(0, .9, 0, 1.5, 1.8, 1.5), PAL.metal);
      D('cyl', L(0, 1.9, 0, 1.0, .25, 1.0), PAL.red, 1);
      const a = Haz.spinA(p, t), Ln = 6.4 * pop;
      const [x1, z1] = toWorld(p, -Math.cos(a) * Ln, -Math.sin(a) * Ln), [x2, z2] = toWorld(p, Math.cos(a) * Ln, Math.sin(a) * Ln);
      drawBeam(x1, z1, x2, z2, 1.1, .32, PAL.red, Math.min(alpha, 1));
      drawBeam(x1, z1, x2, z2, 1.1, 1.1, PAL.red, Math.min(alpha, .16));
      break;
    }
    case 'saw': {
      D('box', L(0, .03, 0, 3 * CELL - .4, .06, .7), '#111318');
      const sx = Haz.sawX(p, t), [x, z] = toWorld(p, sx * pop, 0);
      const base = M4.chain(M4.TRS(x, 1.4 * pop, z, yaw, pop, pop, pop), M4.RX(Math.PI / 2), M4.RY(t * 14));
      D('cyl', M4.mul(base, M4.S(3, .22, 3)), '#c9d1dc');
      D('cyl', M4.mul(base, M4.S(.9, .4, .9)), PAL.metal);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2;
        D('box', M4.chain(base, M4.RY(a), M4.T(1.55, 0, 0), M4.RY(.6), M4.S(.5, .2, .35)), '#e8edf3');
      }
      break;
    }
    case 'spikes': {
      const h = Haz.spikeH(p, t);
      D('box', L(0, .05, 0, CELL - .3, .1, CELL - .3), PAL.dark);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
        D('cone', L(i * 1.15, h * .65 - .05, j * 1.15, .6, h * 1.3 + .02, .6), h > .5 ? '#dfe5ee' : '#8a93a3');
      break;
    }
    case 'crusher': {
      let y = Haz.crushY(p, t); const shake = Haz.crushShake(p, t) ? Math.sin(t * 90) * .12 : 0;
      for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) D('box', L(i * (half - .3), 3.4, j * (half - .3), .4, 6.8, .4), PAL.metal);
      D('box', L(0, 6.8, 0, CELL - .2, .4, CELL - .2), PAL.metal);
      D('box', L(shake, y + .75, 0, CELL - 1, 1.5, CELL - 1), '#3a3f4a');
      D('box', L(shake, y + .2, 0, CELL - .9, .35, CELL - .9), PAL.yellow);
      D('box', L(0, .02, 0, CELL - 1, .04, CELL - 1), '#000', 0, .15 + (5 - y) / 5 * .5);
      break;
    }
    case 'cannon': {
      const kick = Math.max(0, 1 - (t - (p.fired ?? -9)) * 5) * .5;
      D('cyl', L(0, .5, 0, 2.6, 1, 2.6), PAL.metal);
      D('sphere', L(0, 1.3, 0, 1.9, 1.6, 1.9), PAL.dark);
      const [x, z] = toWorld(p, 0, (.9 - kick) * pop);
      D('cyl', M4.chain(M4.TRS(x, 1.5 * pop, z, yaw, pop, pop, pop), M4.RX(Math.PI / 2), M4.S(.9, 2.2, .9)), '#1a1d24');
      D('sphere', L(0, 1.5, 2.0 - kick, .75, .75, .75), PAL.hot, 1);
      break;
    }
    case 'pit': {
      D('box', L(0, -.4, 0, CELL - .05, .8, CELL - .05), '#05060a');
      for (let i = 0; i < 4; i++) {
        const k = i * Math.PI / 2, ox = Math.sin(k) * (half - .15), oz = Math.cos(k) * (half - .15);
        D('box', L(ox, .05, oz, i % 2 ? .3 : CELL, .1, i % 2 ? CELL : .3), PAL.yellow);
      }
      break;
    }
    case 'wall': case 'wall2': {
      for (let i = 0; i < (p.type === 'wall2' ? 2 : 1); i++) {
        const lx = p.type === 'wall2' ? (i - .5) * CELL : 0;
        D('box', L(lx, 1.3, 0, CELL - .3, 2.6, CELL - .3), '#c2563a');
        D('box', L(lx, 2.65, 0, CELL - .1, .2, CELL - .1), '#8e3a26');
        D('box', L(lx, .9, 0, CELL - .2, .12, CELL - .2), '#9b442d');
        D('box', L(lx, 1.8, 0, CELL - .2, .12, CELL - .2), '#9b442d');
      }
      break;
    }
    case 'bumper': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 4);
      D('cyl', L(0, .15, 0, 3, .3, 3), PAL.dark);
      D('cyl', L(0, .75, 0, 2.8 + sq * .6, 1.0, 2.8 + sq * .6), '#ff4fa3', sq * .8);
      D('cyl', L(0, 1.3, 0, 2.2, .3, 2.2), '#ffffff', sq);
      break;
    }
    case 'oil': {
      D('box', L(0, .03, 0, 2 * CELL - .8, .06, 2 * CELL - .8), '#16121f', 0, .9);
      for (const [i, j, s] of [[-1.5, -1, 3.4], [1.6, 1.4, 3], [1, -1.8, 2.2], [-1.4, 2, 2.4]])
        D('cyl', L(i, .07, j, s, .06, s * .8), '#2b2140', .3);
      break;
    }
    case 'mud': {
      D('box', L(0, .04, 0, 2 * CELL - .4, .08, CELL - .4), '#5b3b22');
      for (const [i, j, s] of [[-2.5, -.6, 1.6], [2.2, .7, 1.9], [0, 0, 1.3], [-1, 1.1, 1], [3.2, -1, 1]])
        D('sphere', L(i, .1, j, s, .4, s), '#6e4a2c');
      break;
    }
    case 'boost': {
      const g = .5 + .5 * Math.sin(now * 8);
      D('box', L(0, .05, 0, CELL - .5, .1, CELL - .5), '#0c3c4a');
      for (let k = 0; k < 2; k++) {
        const z = -.8 + k * 1.4;
        for (const s of [-1, 1]) D('box', L(s * .55, .13, z, 1.4, .08, .35, s * .7), PAL.cyan, .6 + g * .4);
      }
      break;
    }
    case 'ramp': {
      const ang = Math.atan2(1.8, CELL), hyp = Math.hypot(1.8, CELL);
      const [x, z] = toWorld(p, 0, 0);
      const base = M4.TRS(x, 0, z, yaw, pop, pop, pop);
      D('box', M4.chain(base, M4.T(0, .9 - .12, 0), M4.RX(-ang), M4.S(CELL - .4, .25, hyp)), PAL.yellow);
      for (const s of [-1, 1]) D('box', M4.chain(base, M4.T(s * (half - .3), .45, .6), M4.S(.25, .9, CELL - 1.8)), PAL.metal);
      for (let k = 0; k < 3; k++) D('box', M4.chain(base, M4.T(0, .9, 0), M4.RX(-ang), M4.T(0, .14, -1.2 + k * 1.2), M4.S(CELL - .6, .02, .35)), '#1a1a1a');
      break;
    }
    case 'bomb': {
      D('sphere', L(0, 1.6, 0, 3, 3, 3), '#1b1d22');
      D('cyl', L(0, 3.2, 0, .5, .6, .5), PAL.metal);
      D('sphere', L(0, 3.6, 0, .5, .5, .5), PAL.hot, 1);
      break;
    }
  }
}
