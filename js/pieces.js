'use strict';
// Cards/pieces, the World (track + placed pieces), terrain meshes, hazards and physics queries.

const PIECES = {
  laser:   { name: 'Laser Gate',  icon: '⚡', w: 5, d: 1, kind: 'deadly', weight: 7, desc: 'A beam across the road that blinks on and off.' },
  spin:    { name: 'Spin Laser',  icon: '🌀', w: 1, d: 1, kind: 'deadly', weight: 5, desc: 'Two long laser arms sweeping round.' },
  saw:     { name: 'Buzz Saw',    icon: '⚙️', w: 4, d: 1, kind: 'deadly', weight: 6, desc: 'A big blade sliding side to side.' },
  spikes:  { name: 'Spike Trap',  icon: '🔺', w: 2, d: 2, kind: 'deadly', weight: 6, desc: 'Pops up, drops down. Time it.' },
  crusher: { name: 'Crusher',     icon: '🔨', w: 2, d: 2, kind: 'deadly', weight: 5, desc: 'Slams down every few seconds.' },
  cannon:  { name: 'Cannon',      icon: '🎯', w: 1, d: 1, kind: 'deadly', weight: 5, desc: 'Fires cannonballs the way it faces.', dir: true, block: true },
  pit:     { name: 'Pit',         icon: '🕳️', w: 2, d: 2, kind: 'deadly', weight: 5, desc: 'A hole in the road. Long way down.', block: true },
  wall:    { name: 'Block',       icon: '🧱', w: 1, d: 1, kind: 'block',  weight: 7, desc: 'A solid block. Crash into it.', block: true },
  wall2:   { name: 'Long Wall',   icon: '🧱', w: 3, d: 1, kind: 'block',  weight: 6, desc: 'Three blocks wide.', block: true },
  bumper:  { name: 'Bumper',      icon: '🔵', w: 1, d: 1, kind: 'block',  weight: 7, desc: 'Launches cars away. Into traps, ideally.', block: true },
  oil:     { name: 'Oil Slick',   icon: '🛢️', w: 3, d: 3, kind: 'block',  weight: 6, desc: 'Zero grip. Spin out.' },
  mud:     { name: 'Mud',         icon: '🟫', w: 3, d: 2, kind: 'block',  weight: 5, desc: 'Bogs you right down.' },
  boost:   { name: 'Boost Pad',   icon: '⏩', w: 2, d: 2, kind: 'help',   weight: 8, desc: 'Fires you the way the arrows point.', dir: true },
  ramp:    { name: 'Ramp',        icon: '📐', w: 2, d: 2, kind: 'help',   weight: 7, desc: 'Big air. Aim it well.', dir: true },
  bomb:    { name: 'Bomb',        icon: '💣', w: 3, d: 3, kind: 'bomb',   weight: 7, desc: 'Clears every piece it lands on.' },
};
const MAX_PIECES = 24, TRAP_GAP = 2;

function dims(type, rot) { const p = PIECES[type]; return rot % 2 ? [p.d, p.w] : [p.w, p.d]; }
function footprint(type, c, r, rot) {
  const [W, D] = dims(type, rot), out = [];
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) out.push([c + i, r + j]);
  return out;
}
let _pid = 1;
function makePiece(type, c, r, rot, owner, by = 0) {
  const [W, D] = dims(type, rot);
  const p = { id: _pid++, type, c, r, rot, owner, W, D, by, ph: Math.random() * 10, spinDir: Math.random() < .5 ? 1 : -1,
    cx: (c + W / 2) * CELL, cz: (r + D / 2) * CELL, lw: PIECES[type].w * CELL, ld: PIECES[type].d * CELL,
    born: performance.now() / 1000, hitT: -9, lastShot: null };
  p.cos = Math.cos(rot * Math.PI / 2); p.sin = Math.sin(rot * Math.PI / 2);
  return p;
}
function toWorld(p, lx, lz) { return [p.cx + lx * p.cos + lz * p.sin, p.cz - lx * p.sin + lz * p.cos]; }
function toLocal(p, x, z) { const dx = x - p.cx, dz = z - p.cz; return [dx * p.cos - dz * p.sin, dx * p.sin + dz * p.cos]; }

const Haz = {
  laser(p, t) { const u = (t + p.ph) % 3.6; return { on: u < 1.5, warn: u > 3.0 }; },
  spinA(p, t) { return p.spinDir * 1.1 * t + p.ph; },
  sawX(p, t) { return Math.sin(t * 1.2 + p.ph) * (p.lw / 2 - 2.2); },
  spikeH(p, t) { const u = (t + p.ph) % 3; return u < 1.2 ? 1 : u < 1.4 ? 1 - (u - 1.2) / .2 : u > 2.6 ? .22 : 0; },
  crushY(p, t) {
    const u = (t + p.ph) % 3.4;
    if (u < 2.2) return 6; if (u < 2.32) return 6 - (u - 2.2) / .12 * 5.3;
    if (u < 2.75) return .7; return .7 + (u - 2.75) / .65 * 5.3;
  },
  crushShake(p, t) { const u = (t + p.ph) % 3.4; return u > 1.7 && u < 2.2; },
  cannonIdx(p, t) { return Math.floor((t + p.ph) / 3); },
};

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
    this.pieces = []; this.balls = []; this.trees = new Map();
    this.meshes = {};
    this.buildDecor();
    this.rebuild(true);
  }
  rebuild(terrain) {
    const T = this.track;
    this.grid = Array.from({ length: T.h }, () => new Array(T.w).fill(null));
    for (const p of this.pieces) for (const [c, r] of footprint(p.type, p.c, p.r, p.rot)) this.grid[r][c] = p;
    this.dist = this.distanceField();
    if (terrain) this.buildTerrain();
  }
  pieceAt(c, r) { return (r < 0 || r >= this.track.h || c < 0 || c >= this.track.w) ? null : this.grid[r][c]; }
  passable(c, r) { if (!this.track.walkable(c, r)) return false; const p = this.pieceAt(c, r); return !(p && PIECES[p.type].block); }

  routeExists(extra) {
    const T = this.track, seen = new Set(), q = [];
    const ok = (c, r) => this.passable(c, r) && !(extra && extra.has(c + ',' + r));
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.type[r][c] === 'S' && ok(c, r)) { q.push([c, r]); seen.add(c + ',' + r); }
    while (q.length) {
      const [c, r] = q.shift();
      if (T.at(c, r) === 'F') return true;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const k = (c + dc) + ',' + (r + dr);
        if (!seen.has(k) && ok(c + dc, r + dr)) { seen.add(k); q.push([c + dc, r + dr]); }
      }
    }
    return false;
  }

  checkPlace(type, c, r, rot) {
    const T = this.track, cells = footprint(type, c, r, rot), def = PIECES[type];
    if (type === 'bomb') return cells.some(([x, y]) => T.walkable(x, y)) ? '' : 'Off the track';
    for (const [x, y] of cells) {
      const t = T.at(x, y);
      if (t === ' ' || t === 'J') return 'Off the track';
      if (t === 'S' || t === 'F') return 'Not on the start or finish';
      if (T.noBuild[y][x]) return 'No building near the start, finish or jumps';
      if (this.pieceAt(x, y)) return 'Something is already there';
    }
    if (def.kind === 'deadly') {
      for (const p of this.pieces) if (PIECES[p.type].kind === 'deadly') {
        const fp = footprint(p.type, p.c, p.r, p.rot);
        if (cells.some(([x, y]) => fp.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= TRAP_GAP))) return 'Too close to another trap';
      }
    }
    if (def.block && !this.routeExists(new Set(cells.map(([x, y]) => x + ',' + y)))) return 'That would block the only way through';
    return '';
  }

  place(type, c, r, rot, owner) {
    let terrain = false;
    if (type === 'bomb') {
      const cells = new Set(footprint(type, c, r, rot).map(([x, y]) => x + ',' + y));
      const gone = this.pieces.filter(p => footprint(p.type, p.c, p.r, p.rot).some(([x, y]) => cells.has(x + ',' + y)));
      if (gone.some(p => p.type === 'pit')) terrain = true;
      this.pieces = this.pieces.filter(p => !gone.includes(p));
      this.rebuild(terrain);
      const x = (c + 1.5) * CELL, z = (r + 1.5) * CELL;
      return { bomb: true, x, z, y: this.track.baseHeight(x, z), gone: gone.length };
    }
    const [W, D] = dims(type, rot);
    const p = makePiece(type, c, r, rot, owner, 0);
    p.by = this.track.baseHeight(p.cx, p.cz);
    this.pieces.push(p);
    const removed = [];
    while (this.pieces.length > MAX_PIECES) { const old = this.pieces.shift(); removed.push(old); if (old.type === 'pit') terrain = true; }
    this.rebuild(terrain || type === 'pit');
    p.removed = removed;
    return p;
  }
  removePieces(list) {
    const pit = list.some(p => p.type === 'pit');
    this.pieces = this.pieces.filter(p => !list.includes(p));
    this.rebuild(pit);
  }

  // ---- physics queries ----
  groundAt(x, z) {
    const T = this.track, c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (!T.isLand(c, r)) return -Infinity;
    const p = this.pieceAt(c, r);
    if (p && p.type === 'pit') return -Infinity;
    let h = T.baseHeight(x, z);
    if (p && p.type === 'ramp') {
      const [, lz] = toLocal(p, x, z), k = Math.max(0, Math.min(1, (lz + p.ld / 2) / p.ld));
      h = Math.max(h, p.by + k * 2.6);
    }
    return h;
  }
  normalAt(x, z) {
    const e = .7, T = this.track;
    const g = (a, b) => { const v = this.groundAt(a, b); return isFinite(v) ? v : T.baseHeight(a, b); };
    const dx = (g(x + e, z) - g(x - e, z)) / (2 * e), dz = (g(x, z + e) - g(x, z - e)) / (2 * e);
    const l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  surfaceAt(x, z) {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL), p = this.pieceAt(c, r);
    if (p) {
      if (p.type === 'oil' || p.type === 'mud') return { type: p.type };
      if (p.type === 'boost') return { type: 'boost', dx: p.sin, dz: p.cos };
    }
    return this.track.at(c, r) === ',' ? { type: 'grass' } : null;
  }
  // horizontal push-out for a point at (x, y, z), or null
  pointSolid(x, y, z) {
    const T = this.track, c0 = Math.floor(x / CELL), r0 = Math.floor(z / CELL);
    // sky-edge rails and wall blocks are boxes the size of a cell
    const boxHit = (c, r, top) => {
      if (y > top || y < top - 6) return null;
      const x0 = c * CELL, z0 = r * CELL;
      const o = [[x - x0, -1, 0], [x0 + CELL - x, 1, 0], [z - z0, 0, -1], [z0 + CELL - z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      return { nx: o[1], nz: o[2], pen: o[0] };
    };
    if (c0 >= 0 && r0 >= 0 && c0 < T.w && r0 < T.h) {
      const rt = T.railTop[r0][c0];
      if (!isNaN(rt)) { const h = boxHit(c0, r0, rt); if (h) return h; }
    }
    const here = this.pieceAt(c0, r0);
    if (here && (here.type === 'wall' || here.type === 'wall2')) { const h = boxHit(c0, r0, here.by + 3.2); if (h) return h; }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const c = c0 + dc, r = r0 + dr, p = this.pieceAt(c, r);
      const tree = this.trees.get(c + ',' + r);
      const circ = [];
      if (tree) circ.push([tree[0], tree[1], .7, 99, null]);
      if (p && p.c === c && p.r === r) {
        if (p.type === 'bumper') circ.push([p.cx, p.cz, 1.7, p.by + 1.8, p]);
        if (p.type === 'cannon') circ.push([p.cx, p.cz, 1.5, p.by + 2.4, null]);
        if (p.type === 'spin') circ.push([p.cx, p.cz, .9, p.by + 2.6, null]);
        if (p.type === 'laser') for (const s of [-1, 1]) { const [px, pz] = toWorld(p, s * (p.lw / 2 - .4), 0); circ.push([px, pz, .5, p.by + 3, null]); }
        if (p.type === 'crusher') for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const [px, pz] = toWorld(p, i * (p.lw / 2 - .3), j * (p.ld / 2 - .3)); circ.push([px, pz, .3, p.by + 8, null]); }
      }
      for (const [cx, cz, rad, top, bump] of circ) {
        if (y > top) continue;
        const ddx = x - cx, ddz = z - cz, d = Math.hypot(ddx, ddz);
        if (d < rad && d > 1e-5) return { nx: ddx / d, nz: ddz / d, pen: rad - d, bump };
      }
    }
    return null;
  }

  // what kills a car whose centre is at (x, y, z) at race time t; '' if nothing
  deadlyAt(x, z, y, t, ahead = 0) {
    const c0 = Math.floor(x / CELL), r0 = Math.floor(z / CELL), seen = new Set();
    for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) {
      const p = this.pieceAt(c0 + dc, r0 + dr);
      if (!p || seen.has(p)) continue; seen.add(p);
      const [lx, lz] = toLocal(p, x, z), ry = y - p.by;
      switch (p.type) {
        case 'laser': if (Haz.laser(p, t).on && ry < 2.7 && ry > -1 && Math.abs(lz) < .95 && Math.abs(lx) < p.lw / 2 - .3) return 'LASERED'; break;
        case 'spin': { if (ry > 2.7 || ry < -1) break; const a = Haz.spinA(p, t), L = 8.5, ca = Math.cos(a), sa = Math.sin(a);
          if (segDist(lx, lz, -ca * L, -sa * L, ca * L, sa * L) < 1.0) return 'LASERED'; break; }
        case 'saw': if (ry < 4 && ry > -1 && Math.hypot(lx - Haz.sawX(p, t), lz) < 2.9) return 'SAWED IN HALF'; break;
        case 'spikes': if (ry < 1.8 && Haz.spikeH(p, t) > .5 && Math.abs(lx) < p.lw / 2 + .6 && Math.abs(lz) < p.ld / 2 + .6) return 'SPIKED'; break;
        case 'crusher': if (Haz.crushY(p, t) < 2.2 && ry < 2.2 && Math.abs(lx) < p.lw / 2 - .4 && Math.abs(lz) < p.ld / 2 - .4) return 'CRUSHED'; break;
      }
    }
    for (const b of this.balls) {
      const bx = b.x + b.vx * ahead, bz = b.z + b.vz * ahead;
      if (Math.hypot(bx - x, bz - z) < 2 && Math.abs(y - b.y) < 2.2) return 'CANNONBALLED';
    }
    return '';
  }

  updateHazards(t, dt, fx) {
    for (const p of this.pieces) if (p.type === 'cannon') {
      const i = Haz.cannonIdx(p, t);
      if (p.lastShot === null) p.lastShot = i;
      if (i !== p.lastShot) {
        p.lastShot = i; p.fired = t;
        const [x, z] = toWorld(p, 0, 2);
        this.balls.push({ x, z, y: p.by + 1.5, vx: p.sin * 22, vz: p.cos * 22, life: 5 });
        fx && fx('cannon', x, p.by + 1.5, z);
      }
    }
    for (const b of this.balls) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      const c = Math.floor(b.x / CELL), r = Math.floor(b.z / CELL), p = this.pieceAt(c, r);
      if (p && (p.type === 'wall' || p.type === 'wall2' || p.type === 'bumper' || (p.type === 'cannon' && b.life < 4.85))) b.life = 0;
      const g = this.groundAt(b.x, b.z); if (isFinite(g)) b.y += (g + 1.5 - b.y) * Math.min(1, dt * 8);
      if (!isNaN(this.track.railTop[r] ? this.track.railTop[r][c] : NaN)) b.life = 0;
    }
    this.balls = this.balls.filter(b => b.life > 0);
  }

  distanceField() {
    const T = this.track, D = Array.from({ length: T.h }, () => new Float64Array(T.w).fill(Infinity));
    const cost = Array.from({ length: T.h }, (_, r) => Float32Array.from({ length: T.w }, (_, c) => T.at(c, r) === ',' ? 2.2 : 1));
    // stay away from the edge of the road a bit
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.isRoad(c, r)) {
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) if (T.at(c + dc, r + dr) === ',') { cost[r][c] += .35; break; }
    }
    for (const k of this.trees.keys()) { const [c, r] = k.split(',').map(Number); cost[r][c] += 40; }
    const bump = (c, r, v) => { if (r >= 0 && r < T.h && c >= 0 && c < T.w) cost[r][c] = Math.max(.4, cost[r][c] + v); };
    for (const p of this.pieces) {
      const add = { laser: 5, spin: 5, saw: 5, spikes: 4, crusher: 4, oil: 2.5, mud: 3, boost: -.6, ramp: 2 }[p.type] || 0;
      for (const [c, r] of footprint(p.type, p.c, p.r, p.rot)) bump(c, r, add);
      if (p.type === 'spin') for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) bump(p.c + dc, p.r + dr, 3);
      if (PIECES[p.type].block) for (let dr = -1; dr <= p.D; dr++) for (let dc = -1; dc <= p.W; dc++) bump(p.c + dc, p.r + dr, 1.2);
      if (PIECES[p.type].kind === 'deadly' && p.type !== 'pit') for (let dr = -1; dr <= p.D; dr++) for (let dc = -1; dc <= p.W; dc++) bump(p.c + dc, p.r + dr, 3);
      if (p.type === 'cannon') for (let k = 1; k < 30; k++) {
        const c = p.c + Math.round(p.sin * k), r = p.r + Math.round(p.cos * k);
        if (!T.walkable(c, r)) break; bump(c, r, 1.2);
      }
    }
    // binary heap dijkstra from the finish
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
        if (!this.passable(nc, nr)) continue;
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
    const T = this.track, C = CELL, S = T.S;
    const road = { p: [], n: [], c: [] }, ground = { p: [], n: [], c: [] };
    const isPit = (c, r) => { const p = this.pieceAt(c, r); return p && p.type === 'pit'; };
    const solid = (c, r) => T.isLand(c, r) && !isPit(c, r);
    const quad = (d, a, b, c2, e, col) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      d.p.push(...a, ...b, ...c2, ...a, ...c2, ...e);
      for (let i = 0; i < 6; i++) { d.n.push(nx, ny, nz); d.c.push(col[0], col[1], col[2]); }
    };
    const H = (x, z) => T.baseHeight(x, z);
    const near = (c, r, x, z) => {
      let best = T.si[r][c], bd = Infinity;
      for (let i = Math.max(0, best - 8); i <= Math.min(S.length - 1, best + 8); i++) { const d = (x - S[i].x) ** 2 + (z - S[i].z) ** 2; if (d < bd) { bd = d; best = i; } }
      const p = S[best]; return [p, (x - p.x) * p.tz - (z - p.z) * p.tx];
    };
    const asphalt = hexRGB('#3a3f49'), white = hexRGB('#eceff2'), red = hexRGB('#e8323f'), dark = hexRGB('#16181d');
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) {
      if (!solid(c, r)) continue;
      const t = T.type[r][c], x0 = c * C, z0 = r * C;
      {
        const n = 4, st = C / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const ax = x0 + i * st, az = z0 + j * st, mx = ax + st / 2, mz = az + st / 2;
          const [p, lat] = near(c, r, mx, mz), al = Math.abs(lat);
          let col = asphalt;
          if (al > p.w) { const k = hash2(ax, az); col = hexRGB(k < .5 ? '#5aa844' : '#63b34b'); }
          else if (t === 'F') col = ((Math.floor(p.s / 2) + Math.floor((lat + 100) / 2)) % 2) ? dark : white;
          else if (al > p.w - 1.4) col = (Math.floor(p.s / 4) % 2) ? red : white;
          else if (al > p.w - 2.3 && al < p.w - 1.8) col = white;
          else if (al < .35 && Math.floor(p.s / 6) % 2 === 0 && t === '.') col = hexRGB('#d9dde2');
          else if (t === 'S' && Math.abs(p.s - 8) < .8) col = white;
          const kick = T.jumpS.some(s0 => p.s > s0 - KICK && p.s <= s0);
          if (kick && col === asphalt && al <= p.w) col = (Math.floor(p.s / 2) % 2) ? hexRGB('#f0b429') : hexRGB('#2a2d33');
          quad(road, [ax, H(ax, az), az], [ax, H(ax, az + st), az + st], [ax + st, H(ax + st, az + st), az + st], [ax + st, H(ax + st, az), az], col);
        }
      }
      // cliff sides wherever the land ends
      const e = T.elev[r][c];
      const sides = [[1, 0, [x0 + C, z0], [x0 + C, z0 + C]], [-1, 0, [x0, z0 + C], [x0, z0]], [0, 1, [x0 + C, z0 + C], [x0, z0 + C]], [0, -1, [x0, z0], [x0 + C, z0]]];
      for (const [dc, dr, A, B] of sides) {
        const nc = c + dc, nr = r + dr;
        if (solid(nc, nr)) continue;
        const pit = isPit(nc, nr) || (isPit(c, r));
        const ya = H(A[0], A[1]), yb = H(B[0], B[1]);
        const depth = pit ? 4 : 5 + hash2(c, r) * 4;
        const colT = pit ? hexRGB('#2a2522') : hexRGB('#6b4d33'), colB = pit ? hexRGB('#151312') : hexRGB('#4b3626');
        const mid = Math.min(ya, yb) - .7;
        quad(ground, [B[0], yb, B[1]], [B[0], mid, B[1]], [A[0], mid, A[1]], [A[0], ya, A[1]], pit ? colT : hexRGB('#4f9a3d'));
        quad(ground, [B[0], mid, B[1]], [B[0], e - depth, B[1]], [A[0], e - depth, A[1]], [A[0], mid, A[1]], pit ? colB : colT);
      }
      // underside
      const bd = e - 5 - hash2(c, r) * 4;
      quad(ground, [x0, bd, z0], [x0 + C, bd, z0], [x0 + C, bd, z0 + C], [x0, bd, z0 + C], hexRGB('#3d2c1f'));
    }
    this.meshes.road = GL.upload(road, this.meshes.road);
    this.meshes.ground = GL.upload(ground, this.meshes.ground);
  }

  buildDecor() {
    const T = this.track, d = { p: [], n: [], c: [] }, S = T.S, C = CELL;
    const add = (name, m, col) => GL.addPrim(d, name, m, col);
    // rails on the edges that face the sky
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) {
      if (!T.isLand(c, r)) continue;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        if (T.at(c + dc, r + dr) !== ' ') continue;
        const x = (c + .5) * C + dc * (C / 2 - .2), z = (r + .5) * C + dr * (C / 2 - .2), y = T.baseHeight(x, z);
        const col = (c + r) % 2 ? '#ff4d5e' : '#f2f2f2';
        add('box', M4.TRS(x, y + .95, z, 0, dc ? .35 : C, .5, dr ? .35 : C), col);
        add('box', M4.TRS(x - (dr ? C / 2 - .1 : 0), y + .55, z - (dc ? C / 2 - .1 : 0), 0, .25, 1.1, .25), '#9aa3b2');
      }
      // hanging rocks under the island
      if (hash2(c * 3.1, r * 7.7) < .07) {
        const x = (c + .5) * C, z = (r + .5) * C, e = T.elev[r][c], s = 3 + hash2(c, r) * 5;
        add('cone', M4.chain(M4.T(x, e - 6 - s * .9, z), M4.RX(Math.PI), M4.S(s * .9, s * 2, s * .9)), '#5a4330');
      }
      // trees on the grass
      if (T.at(c, r) === ',' && hash2(c * 1.7, r * 2.3) < .07) {
        const x = (c + .5) * C + (hash2(c, r * 3) - .5) * 2, z = (r + .5) * C + (hash2(c * 5, r) - .5) * 2, y = T.baseHeight(x, z), s = .8 + hash2(r, c) * .6;
        add('cyl', M4.TRS(x, y + 1.2 * s, z, 0, .6 * s, 2.4 * s, .6 * s), '#7a5232');
        add('cone', M4.TRS(x, y + 3.6 * s, z, 0, 3.6 * s, 3.4 * s, 3.6 * s), '#2f8a46');
        add('cone', M4.TRS(x, y + 5.4 * s, z, 0, 2.6 * s, 2.8 * s, 2.6 * s), '#38a052');
        this.trees.set(c + ',' + r, [x, z]);
      }
    }
    // start gantry and finish arch, lined up with the road
    const gate = (p, banner) => {
      const yaw = Math.atan2(p.tx, p.tz), y = p.y;
      for (const s of [-1, 1]) {
        const x = p.x + p.tz * s * (p.w + 2), z = p.z - p.tx * s * (p.w + 2);
        add('box', M4.TRS(x, y + 5, z, yaw, 1.2, 10, 1.2), '#e9ecf1');
      }
      const n = 12;
      for (let i = 0; i < n; i++) {
        const f = (i + .5) / n * 2 - 1, x = p.x + p.tz * f * (p.w + 2), z = p.z - p.tx * f * (p.w + 2);
        add('box', M4.TRS(x, y + 9.4, z, yaw, (p.w + 2) * 2 / n + .02, 1.6, .6), banner(i));
      }
    };
    gate(S[0], i => i % 2 ? '#2f8cff' : '#ffd23a');
    gate(T.sampleAt(T.L - 8), i => i % 2 ? '#111' : '#f4f4f4');
    // distant floating islands
    const cx = T.w * C / 2, cz = T.h * C / 2, R = Math.max(T.w, T.h) * C * .75;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + hash2(i, 1), rr = R + 40 + hash2(i, 2) * 160;
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, y = -30 + hash2(i, 3) * 70, s = 14 + hash2(i, 4) * 26;
      add('cone', M4.chain(M4.T(x, y - s * .9, z), M4.RX(Math.PI), M4.S(s * 2, s * 1.8, s * 2)), '#6b4d33');
      add('cyl', M4.TRS(x, y, z, 0, s * 2.05, 1.2, s * 2.05), '#5aa844');
      for (let k = 0; k < 4; k++) {
        const tx = x + (hash2(i, k + 5) - .5) * s, tz = z + (hash2(k, i + 9) - .5) * s, ts = s * .12;
        add('cone', M4.TRS(tx, y + ts * 3, tz, 0, ts * 3, ts * 5, ts * 3), '#2f8a46');
      }
    }
    this.meshes.decor = GL.upload(d);
    // clouds are separate so they don't cast shadows
    const cl = { p: [], n: [], c: [] };
    for (let i = 0; i < 60; i++) {
      const x = cx + (hash2(i, 11) - .5) * R * 3.2, z = cz + (hash2(i, 12) - .5) * R * 3.2, y = -45 + hash2(i, 13) * 30, s = 12 + hash2(i, 14) * 22;
      for (let k = 0; k < 3; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(x + (k - 1) * s * .7, y + (k === 1 ? s * .15 : 0), z + hash2(i, k) * 6, 0, s * 1.3, s * .45, s), '#ffffff');
    }
    this.meshes.clouds = GL.upload(cl);
  }
}

// ---------------- drawing pieces ----------------
const PAL = { metal: '#4a5160', dark: '#262a33', red: '#ff2a3d', hot: '#ff6b2a', yellow: '#ffd23a', cyan: '#33e6ff' };
function easeBack(k) { k = Math.min(1, Math.max(0, k)); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); }
function drawBeam(x1, z1, x2, z2, y, th, col, alpha, emis = 1, y2) {
  y2 = y2 ?? y;
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
  GL.draw('box', M4.TRS((x1 + x2) / 2, (y + y2) / 2, (z1 + z2) / 2, Math.atan2(-dz, dx), L, th, th), col, alpha, emis, 0, false);
}

function drawPiece(p, t, alpha = 1, now = 0) {
  const pop = alpha < 1 ? 1 : easeBack((now - p.born) / .35);
  const yaw = p.rot * Math.PI / 2, by = p.by;
  const L = (lx, ly, lz, sx, sy, sz, ry = 0) => {
    const [x, z] = toWorld(p, lx * pop, lz * pop);
    return M4.TRS(x, by + ly * pop, z, yaw + ry, sx * pop, sy * pop, sz * pop);
  };
  const D = (mesh, m, col, emis = 0, a = 1, mat = 0) => GL.draw(mesh, m, col, Math.min(alpha, a), emis, mat);
  const hw = p.lw / 2, hd = p.ld / 2;
  switch (p.type) {
    case 'laser': {
      const ex = hw - .4, st = Haz.laser(p, t);
      D('box', L(0, .05, 0, p.lw - .4, .12, 1), PAL.dark);
      for (const s of [-1, 1]) {
        D('box', L(s * ex, 1.5, 0, .8, 3, .8), PAL.metal, 0, 1, 4);
        D('box', L(s * ex, 3.1, 0, 1, .25, 1), st.on ? PAL.red : '#5a1018', st.on ? 1 : 0);
      }
      const [x1, z1] = toWorld(p, -ex, 0), [x2, z2] = toWorld(p, ex, 0), a = Math.min(alpha, 1);
      if (st.on) { for (const y of [.7, 1.5, 2.3]) drawBeam(x1, z1, x2, z2, by + y, .26, PAL.red, a); drawBeam(x1, z1, x2, z2, by + 1.5, 2.2, PAL.red, Math.min(alpha, .16)); }
      else drawBeam(x1, z1, x2, z2, by + 1.5, .1, PAL.red, Math.min(alpha, st.warn && (t * 12 | 0) % 2 ? .9 : .2));
      break;
    }
    case 'spin': {
      D('cyl', L(0, 1.1, 0, 1.8, 2.2, 1.8), PAL.metal, 0, 1, 4);
      D('cyl', L(0, 2.3, 0, 1.2, .3, 1.2), PAL.red, 1);
      const a = Haz.spinA(p, t), Ln = 8.5 * pop;
      const [x1, z1] = toWorld(p, -Math.cos(a) * Ln, -Math.sin(a) * Ln), [x2, z2] = toWorld(p, Math.cos(a) * Ln, Math.sin(a) * Ln);
      drawBeam(x1, z1, x2, z2, by + 1.3, .34, PAL.red, Math.min(alpha, 1));
      drawBeam(x1, z1, x2, z2, by + 1.3, 1.4, PAL.red, Math.min(alpha, .15));
      break;
    }
    case 'saw': {
      D('box', L(0, .04, 0, p.lw - .4, .08, .8), '#111318');
      const sx = Haz.sawX(p, t), [x, z] = toWorld(p, sx * pop, 0);
      const base = M4.chain(M4.TRS(x, by + 2 * pop, z, yaw, pop, pop, pop), M4.RX(Math.PI / 2), M4.RY(t * 14));
      D('cyl', M4.mul(base, M4.S(4, .25, 4)), '#c9d1dc', 0, 1, 4);
      D('cyl', M4.mul(base, M4.S(1.1, .45, 1.1)), PAL.metal);
      for (let i = 0; i < 12; i++) D('box', M4.chain(base, M4.RY(i / 12 * Math.PI * 2), M4.T(2.05, 0, 0), M4.RY(.6), M4.S(.6, .22, .4)), '#e8edf3');
      break;
    }
    case 'spikes': {
      const h = Haz.spikeH(p, t);
      D('box', L(0, .06, 0, p.lw - .3, .12, p.ld - .3), PAL.dark);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
        D('cone', L(i * 1.45, h * .8 - .05, j * 1.45, .75, h * 1.6 + .02, .75), h > .5 ? '#dfe5ee' : '#8a93a3', 0, 1, 4);
      break;
    }
    case 'crusher': {
      const y = Haz.crushY(p, t), sh = Haz.crushShake(p, t) ? Math.sin(t * 90) * .15 : 0;
      for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) D('box', L(i * (hw - .3), 4, j * (hd - .3), .5, 8, .5), PAL.metal);
      D('box', L(0, 8, 0, p.lw - .1, .5, p.ld - .1), PAL.metal);
      D('box', L(sh, y + 1, 0, p.lw - 1.2, 2, p.ld - 1.2), '#3a3f4a', 0, 1, 4);
      D('box', L(sh, y + .2, 0, p.lw - 1, .4, p.ld - 1), PAL.yellow);
      break;
    }
    case 'cannon': {
      const kick = Math.max(0, 1 - (t - (p.fired ?? -9)) * 5) * .6;
      D('cyl', L(0, .6, 0, 3, 1.2, 3), PAL.metal);
      D('sphere', L(0, 1.6, 0, 2.2, 1.9, 2.2), PAL.dark, 0, 1, 4);
      const [x, z] = toWorld(p, 0, (1 - kick) * pop);
      D('cyl', M4.chain(M4.TRS(x, by + 1.8 * pop, z, yaw, pop, pop, pop), M4.RX(Math.PI / 2), M4.S(1.1, 2.6, 1.1)), '#1a1d24', 0, 1, 4);
      D('sphere', L(0, 1.8, 2.3 - kick, .8, .8, .8), PAL.hot, 1);
      break;
    }
    case 'pit': {
      for (let i = 0; i < 4; i++) {
        const k = i * Math.PI / 2, ox = Math.sin(k) * (hw - .2), oz = Math.cos(k) * (hd - .2);
        D('box', L(ox, .08, oz, i % 2 ? .4 : p.lw, .16, i % 2 ? p.ld : .4), (i % 2) ? PAL.yellow : '#222');
      }
      break;
    }
    case 'wall': case 'wall2': {
      const n = PIECES[p.type].w;
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * CELL;
        D('box', L(lx, 1.6, 0, CELL - .3, 3.2, CELL - .3), '#c2563a');
        D('box', L(lx, 3.25, 0, CELL - .1, .2, CELL - .1), '#8e3a26');
        for (const y of [1, 2.1]) D('box', L(lx, y, 0, CELL - .2, .12, CELL - .2), '#9b442d');
      }
      break;
    }
    case 'bumper': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 4);
      D('cyl', L(0, .15, 0, 3.6, .3, 3.6), PAL.dark);
      D('cyl', L(0, .9, 0, 3.4 + sq * .8, 1.3, 3.4 + sq * .8), '#ff4fa3', sq * .8, 1, 4);
      D('cyl', L(0, 1.6, 0, 2.6, .3, 2.6), '#ffffff', sq);
      break;
    }
    case 'oil': {
      D('box', L(0, .05, 0, p.lw - 1, .08, p.ld - 1), '#120f1a', 0, 1, 4);
      for (const [i, j, s] of [[-2.5, -2, 4], [2.6, 2.4, 3.6], [1.6, -3, 2.6], [-2.4, 3, 3], [0, 0, 5]])
        D('cyl', L(i, .1, j, s, .06, s * .8), '#2b2140', .25, 1, 4);
      break;
    }
    case 'mud': {
      D('box', L(0, .06, 0, p.lw - .6, .1, p.ld - .6), '#5b3b22');
      for (const [i, j, s] of [[-3.5, -1, 2], [3, 1.2, 2.4], [0, 0, 1.7], [-1.2, 1.8, 1.4], [4.5, -2, 1.3], [-4.6, 2.2, 1.2]])
        D('sphere', L(i, .12, j, s, .5, s), '#6e4a2c');
      break;
    }
    case 'boost': {
      const g = .5 + .5 * Math.sin(now * 8);
      D('box', L(0, .06, 0, p.lw - .6, .12, p.ld - .6), '#0c3c4a');
      for (let k = 0; k < 3; k++) {
        const z = -2.4 + k * 2.1;
        for (const s of [-1, 1]) D('box', L(s * 1.05, .16, z + (((now * 3) % 1) * .6), 2.6, .08, .5, s * .7), PAL.cyan, .6 + g * .4);
      }
      break;
    }
    case 'ramp': {
      const [x, z] = toWorld(p, 0, 0);
      const base = M4.TRS(x, by, z, yaw, pop, pop, pop);
      D('wedge', M4.mul(base, M4.chain(M4.T(0, 1.3, 0), M4.S(p.lw - .3, 2.6, p.ld))), PAL.yellow);
      for (let k = 0; k < 3; k++) {
        const lz = -2 + k * 2.2, ly = (lz + hd) / p.ld * 2.6;
        D('box', M4.mul(base, M4.chain(M4.T(0, ly + .03, lz), M4.RX(-Math.atan2(2.6, p.ld)), M4.S(p.lw - .5, .05, .6))), '#1a1a1a');
      }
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
