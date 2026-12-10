'use strict';
// A track is a smooth centre line (x, z, height, half-width). The road is a continuous ribbon
// around it with grass verges, banked corners, jumps (some of them big drops) and special sections:
// icy bobsled halfpipes, wall-ride banks, the rocking spinning tube and log rollers you drive on top of.
// A coarse grid (4-unit cells) is kept for the AI's route map and fast lookups.

const CELL = 4;
const SHOULDER = 6, KICK = 20, KICK_H = 4.2, GAP = 12;

// jumps: [where 0..1, how far the road drops after the gap]
// sections: [type, from 0..1, to 0..1]  type = ice (icy bobsled halfpipe) | wallride | spin (rocking tube) | roller (giant log you drive on top of)
const TRACKS = [
  {
    name: 'Skyway', desc: 'Log roller, wall ride, spinning tube and a long icy bobsled. Three jumps.',
    pts: [[0,0,0,15],[0,90,2,15],[20,180,8,15],[80,240,12,16],[170,250,12,16],[240,210,8,15],[260,140,4,15],[300,80,0,16],
      [370,60,0,16],[440,90,6,15],[470,160,10,15],[450,240,14,15],[400,300,16,16],[320,330,16,16],[230,340,14,15],[150,360,12,15]],
    jumps: [[.35, 0], [.62, 7], [.89, 0]],
    sections: [['roller', .15, 0], ['wallride', .27, .33], ['spin', .5, 0], ['ice', .66, .85]],
  },
  {
    name: 'Twin Peaks', desc: 'Two huge climbs, a log roller, an icy bobsled, a wall ride and a drop.',
    pts: [[0,0,0,16],[0,90,6,16],[-25,170,16,14],[10,240,26,14],[80,270,32,15],[160,250,30,15],[200,180,20,16],[205,100,10,17],
      [240,40,6,16],[310,20,8,15],[370,60,16,14],[390,140,26,14],[360,220,32,15],[380,300,24,16],[450,330,14,16],[520,320,8,16]],
    jumps: [[.38, 0], [.68, 9], [.9, 0]],
    sections: [['roller', .2, 0], ['ice', .42, .57], ['spin', .62, 0], ['wallride', .76, .82]],
  },
  {
    name: 'The Big Drop', desc: 'Starts way up high. Three cliff drops, an icy bobsled and a log roller.',
    pts: [[0,0,120,18],[0,80,118,18],[30,150,108,20],[90,190,100,22],[160,190,94,22],[210,150,86,18],[220,80,80,16],[260,20,74,16],
      [330,10,70,18],[390,50,68,18],[400,130,62,18],[370,200,56,18],[300,240,50,18],[230,270,46,18],[170,320,40,20],[200,390,34,20],[280,410,30,20]],
    jumps: [[.2, 14], [.46, 30], [.7, 12], [.9, 0]],
    sections: [['ice', .25, .42], ['roller', .6, 0], ['spin', .8, 0]],
  },
  {
    name: 'Ice Caves', desc: 'Three icy bobsled runs, a spinning tube and a log roller.',
    pts: [[0,0,0,15],[0,80,0,15],[40,150,-4,15],[110,170,-8,15],[170,130,-10,14],[180,60,-12,14],[230,0,-14,15],[310,-10,-14,15],
      [360,40,-10,15],[360,120,-6,15],[320,190,-4,15],[350,260,-2,16],[430,270,0,16],[490,230,2,16]],
    jumps: [[.35, 0], [.6, 5], [.9, 0]],
    sections: [['ice', .06, .3], ['ice', .38, .56], ['spin', .66, 0], ['roller', .76, 0], ['ice', .8, .88]],
  },
  {
    name: 'Canyon Rush', desc: 'A narrow bridge, a log roller, a wall ride, an icy bobsled and a drop.',
    pts: [[0,0,10,16],[0,90,10,16],[50,160,14,16],[130,170,18,12],[200,140,22,8],[250,80,22,8],[300,30,18,14],[370,20,14,16],
      [430,70,10,16],[440,150,8,16],[400,220,6,15],[330,250,4,15],[270,300,2,16],[290,370,0,16],[360,400,0,16]],
    jumps: [[.25, 0], [.47, 10], [.66, 0]],
    sections: [['roller', .12, 0], ['wallride', .33, .38], ['spin', .56, 0], ['ice', .69, .86]],
  },
];

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

function buildTrack(def) {
  // 1. dense spline, then resample every 2 units
  const P = def.pts, raw = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 30; k++) {
    const t = k / 30, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    raw.push([0, 1, 2, 3].map(j => catmull(a[j], b[j], c[j], d[j], t)));
  }
  raw.push(P[P.length - 1].slice());
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[cum.length - 1], S = [];
  let j = 0;
  for (let s = 0; s <= L; s += 2) {
    while (j < raw.length - 2 && cum[j + 1] < s) j++;
    const k = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    S.push({ s, x: raw[j][0] + (raw[j + 1][0] - raw[j][0]) * k, z: raw[j][1] + (raw[j + 1][1] - raw[j][1]) * k,
      y: raw[j][2] + (raw[j + 1][2] - raw[j][2]) * k, w: raw[j][3] + (raw[j + 1][3] - raw[j][3]) * k,
      gap: false, kick: false, surf: null, tunnel: 0, spin: -1, roller: -1, pipe: 0, bankMul: 1 });
  }
  const N = S.length;
  S.forEach((p, i) => p.i = i);
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l; S[i].ang = Math.atan2(S[i].tx, S[i].tz);
  }
  const turnOver = (i0, i1) => { let t = 0; for (let k = Math.max(1, i0); k < Math.min(N - 1, i1); k++) t += Math.abs(angDiff(S[k].ang, S[k - 1].ang)); return t; };
  const idx = f => Math.max(0, Math.min(N - 1, Math.round(f * L / 2)));

  // 2. jumps on the straightest bit of road near where they were asked for
  const jumps = def.jumps.map(([f, drop]) => {
    const c = idx(f); let best = c, bt = Infinity;
    for (let i = Math.max(30, c - 35); i <= Math.min(N - 40, c + 35); i++) { const t = turnOver(i - 25, i + 25 + drop) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
    return { s: S[best].s, drop };
  });
  const jumpS = jumps.map(j => j.s);
  const nearJump = (s, before, after) => jumpS.some(s0 => s > s0 - before && s < s0 + after);

  // 3. sections
  T0: for (const [type, f0, f1] of def.sections || []) {
    if (type === 'spin' || type === 'roller') {
      const c = idx(f0), len = 34; let best = -1, bt = Infinity;
      for (let i = Math.max(40, c - 60); i <= Math.min(N - 60, c + 60); i++) {
        if (nearJump(S[i].s, KICK + 50, GAP + 30) || nearJump(S[i + len].s, KICK + 50, GAP + 30)) continue;
        let busy = false; for (let k = i - 12; k <= i + len + 12; k++) if (S[k] && (S[k].spin >= 0 || S[k].roller >= 0)) busy = true;
        if (busy) continue;
        const t = turnOver(i, i + len) + Math.abs(i - c) * .001; if (t < bt) { bt = t; best = i; }
      }
      if (best < 0) continue T0;
      for (let i = best; i <= best + len; i++) S[i][type] = 0;
      continue;
    }
    for (let i = idx(f0); i <= idx(f1); i++) {
      const p = S[i];
      if (type === 'ice') { p.surf = 'ice'; p.pipe = 1; }
      if (type === 'tunnel') p.tunnel = 1;
      if (type === 'wallride') p.bankMul = 3.2;
    }
  }

  // 4. banking: lean into the corners (inside of the bend lower); wall-ride sections lean a lot
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 6)], b = S[Math.min(N - 1, i + 6)];
    const curv = angDiff(b.ang, a.ang) / Math.max(2, b.s - a.s);
    S[i].bank = Math.max(-.2 * S[i].bankMul, Math.min(.2 * S[i].bankMul, curv * 7 * S[i].bankMul));
  }
  for (let k = 0; k < 4; k++) for (let i = 1; i < N - 1; i++) S[i].bank = (S[i - 1].bank + S[i].bank * 2 + S[i + 1].bank) / 4;

  // 5. jump kickers, gaps, and drops (the road after a drop is lower)
  for (const { s: s0, drop } of jumps) for (const p of S) {
    if (p.s > s0 - KICK && p.s <= s0) { p.y += KICK_H * Math.pow((p.s - (s0 - KICK)) / KICK, 1.8); p.kick = true; }
    if (p.s > s0 && p.s < s0 + GAP + drop * .35) p.gap = true;
    if (p.s >= s0 + GAP + drop * .35) p.y -= drop;
    if (Math.abs(p.s - s0) < 30) { p.bank *= Math.min(1, Math.abs(p.s - s0) / 30); p.tunnel = 0; }
    if (p.s > s0 - KICK - 4 && p.s < s0 + GAP + drop * .35 + 4) p.tunnel = 0;
  }
  for (const p of S) { p.E = p.w + SHOULDER; p.rail = p.s < L - 30 && p.spin < 0; if (p.spin >= 0 || p.roller >= 0) p.bank = 0; if (p.gap || p.kick) p.pipe = 0; }
  // halfpipe walls grow and shrink smoothly at each end
  const raw01 = S.map(p => p.pipe);
  for (let i = 0; i < N; i++) if (raw01[i]) {
    let d = 0; while (d < 12 && raw01[i - d - 1] && raw01[i + d + 1]) d++;
    S[i].pipe = Math.min(1, (d + 1) / 12); S[i].bank *= 1 - S[i].pipe;
  }

  // 6. shift so the grid starts at 0,0
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of S) { minX = Math.min(minX, p.x - p.E); minZ = Math.min(minZ, p.z - p.E); maxX = Math.max(maxX, p.x + p.E); maxZ = Math.max(maxZ, p.z + p.E); }
  const M = 16;
  for (const p of S) { p.x += M - minX; p.z += M - minZ; }
  const W = Math.ceil((maxX - minX + 2 * M) / CELL), H = Math.ceil((maxZ - minZ + 2 * M) / CELL);
  const T = { name: def.name, w: W, h: H, S, L, jumpS, jumps, fixtures: [], time: 0 };

  // spinning tube: a straight-ish piece of road that rocks side to side around its own axis
  T.spins = [];
  for (let i = 0; i < N; i++) if (S[i].spin >= 0 && (i === 0 || S[i - 1].spin < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].spin >= 0) e++;
    const a = S[i], b = S[e], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const sp = { i0: i, i1: e, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: (a.z + b.z) / 2 };
    for (let k = i; k <= e; k++) S[k].spin = T.spins.length;
    T.spins.push(sp);
  }
  T.spinPhi = t => .34 * Math.sin(t * 1.1);
  // the floor twists: full tilt in the middle, none at either end, so both ends always line up with the road
  T.spinBank = (p, t) => { const sp = T.spins[p.spin], u = (p.i - sp.i0) / Math.max(1, sp.i1 - sp.i0); return -Math.sin(T.spinPhi(t)) * Math.sin(Math.PI * u); };
  // log rollers: a giant drum lying along the road, spinning; you drive along its top
  T.rollers = [];
  for (let i = 0; i < N; i++) if (S[i].roller >= 0 && (i === 0 || S[i - 1].roller < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].roller >= 0) e++;
    const a = S[i], b = S[e], R = 22;
    const ax = a.x, ay = a.y - R, az = a.z, bx = b.x, by = b.y - R, bz = b.z, l = Math.hypot(bx - ax, by - ay, bz - az) || 1;
    const ro = { i0: i, i1: e, R, ax, ay, az, bx, by, bz, len: l, tx: (bx - ax) / l, ty: (by - ay) / l, tz: (bz - az) / l,
      cx: (ax + bx) / 2, cy: (ay + by) / 2, cz: (az + bz) / 2, w: (T.rollers.length % 2 ? 1 : -1) * .28 };
    for (let k = i; k <= e; k++) S[k].roller = T.rollers.length;
    T.rollers.push(ro);
  }
  // height of the road surface across a sample (banking, halfpipe walls)
  T.prof = (p, lat, bank) => {
    let y = -lat * bank;
    if (p.pipe) { // a proper U: flat floor, then walls curving up to nearly vertical
      const Rw = 12, flat = Math.max(2, p.E - Rw * .97), a = Math.min(Rw * .97, Math.max(0, Math.abs(lat) - flat));
      y += p.pipe * (Rw - Math.sqrt(Rw * Rw - a * a));
    }
    return y;
  };

  // 7. nearest sample for every cell (seed for fast local searches)
  const si = [];
  for (let r = 0; r < H; r++) {
    si.push(new Int32Array(W));
    for (let c = 0; c < W; c++) {
      const x = (c + .5) * CELL, z = (r + .5) * CELL;
      let best = 0, bd = Infinity;
      for (let i = 0; i < N; i++) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
      si[r][c] = best;
    }
  }
  T.si = si;

  // where is (x, z) relative to the road?
  T.info = (x, z) => {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (c < 0 || r < 0 || c >= W || r >= H) return null;
    let b = si[r][c], bd = Infinity;
    const lo = Math.max(0, b - 9), hi = Math.min(N - 1, b + 9);
    for (let i = lo; i <= hi; i++) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } }
    const p = S[b], dx = x - p.x, dz = z - p.z;
    const along = dx * p.tx + dz * p.tz, lat = dx * p.tz - dz * p.tx, al = Math.abs(lat);
    const q = along > 0 ? S[Math.min(N - 1, b + 1)] : S[Math.max(0, b - 1)];
    const f = Math.min(1, Math.abs(along) / 2), yc = p.y + (q.y - p.y) * f;
    const bank = p.spin >= 0 ? T.spinBank(p, T.time) : p.bank + (q.bank - p.bank) * f;
    const ends = (b === 0 && along < -1) || (b === N - 1 && along > 1);
    let gap = p.gap || (q.gap && f > .5), y = yc + T.prof(p, lat, bank);
    if (p.roller >= 0) {
      const ro = T.rollers[p.roller], u = Math.max(0, Math.min(1, ((x - ro.ax) * ro.tx + (z - ro.az) * ro.tz) / Math.max(1, ro.len * Math.hypot(ro.tx, ro.tz))));
      if (al > ro.R * .52) gap = true;
      else y = ro.ay + (ro.by - ro.ay) * u + Math.sqrt(ro.R * ro.R - al * al);
    }
    return { b, p, s: p.s + along, lat, al, along, y, inside: !ends && !gap && al < p.E, road: !ends && !gap && al < p.w, gap };
  };
  T.height = (x, z) => { const i = T.info(x, z); return i ? i.y : 0; };
  T.sampleAt = s => S[Math.max(0, Math.min(N - 1, Math.round(s / 2)))];
  T.noBuildS = s => s < 45 || s > L - 18 || jumps.some(j => s > j.s - KICK - 8 && s < j.s + GAP + j.drop * .35 + 14) || T.sampleAt(s).spin >= 0 || T.sampleAt(s).roller >= 0 || T.sampleAt(s).pipe > 0;

  // 8. coarse cell types for the AI route map
  const type = [];
  for (let r = 0; r < H; r++) {
    type.push(new Array(W).fill(' '));
    for (let c = 0; c < W; c++) {
      const i = T.info((c + .5) * CELL, (r + .5) * CELL);
      if (!i) continue;
      const ends = (i.b === 0 && i.along < -1) || (i.b === N - 1 && i.along > 1);
      if (ends || i.al >= i.p.E) continue;
      if (i.gap) { if (i.al < i.p.w) type[r][c] = 'J'; continue; }
      type[r][c] = i.al < i.p.w ? (i.s < 8 ? 'S' : i.s > L - 8 ? 'F' : '.') : ',';
    }
  }
  T.type = type;
  T.at = (c, r) => (r < 0 || r >= H || c < 0 || c >= W) ? ' ' : type[r][c];
  T.walkable = (c, r) => T.at(c, r) !== ' ';
  T.isRoad = (c, r) => { const t = T.at(c, r); return t === '.' || t === 'S' || t === 'F'; };

  const st = S[3];
  T.grid = [-.55, -.18, .18, .55].map(f => ({ x: st.x + st.tz * f * st.w, z: st.z - st.tx * f * st.w, h: st.ang }));
  T.minY = Math.min(...S.map(s => s.y));
  T.midY = S.reduce((a, s) => a + s.y, 0) / N;
  return T;
}
