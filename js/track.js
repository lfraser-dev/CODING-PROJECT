'use strict';
// Tracks are a curvy centre line (x, z, height, half-width) turned into a grid of 4-unit cells.
// Cell types: ' ' sky, '.' road, ',' grass shoulder, 'J' jump gap, 'S' start, 'F' finish.

const CELL = 4;
const SHOULDER = 6, KICK = 16, KICK_H = 3.0, GAP = 12;

const TRACKS = [
  {
    name: 'Skyway', desc: 'A long sweeping S with two big jumps.',
    pts: [[0,0,0,15],[0,70,0,15],[15,140,5,15],[60,185,9,16],[125,195,9,16],[175,165,5,15],[190,105,0,15],
      [225,55,-2,16],[285,45,0,16],[330,85,5,15],[340,150,9,15],[315,215,12,15],[255,250,12,16],[190,265,10,16]],
    jumps: [.44, .77],
  },
  {
    name: 'Twin Peaks', desc: 'Climb, drop, climb again. Three jumps.',
    pts: [[0,0,0,16],[0,80,4,16],[-20,150,12,14],[20,210,20,14],[90,225,22,15],[150,190,16,15],[155,120,8,17],
      [165,55,4,17],[205,10,0,16],[265,20,2,15],[295,90,10,14],[275,160,14,15],[300,230,6,16],[360,250,2,16]],
    jumps: [.3, .58, .86],
  },
  {
    name: 'The Big Drop', desc: 'Downhill, fast and wide. Hold on.',
    pts: [[0,0,40,18],[0,60,38,18],[30,120,30,22],[90,150,24,26],[150,140,20,26],[200,100,14,20],[210,40,8,16],
      [250,-10,6,16],[310,-10,2,16],[350,40,0,18],[350,110,0,18],[330,170,-2,16]],
    jumps: [.33, .6, .84],
  },
];

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}

function buildTrack(def) {
  // 1. dense spline
  const P = def.pts, raw = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 30; k++) {
    const t = k / 30, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    raw.push([0, 1, 2, 3].map(j => catmull(a[j], b[j], c[j], d[j], t)));
  }
  raw.push(P[P.length - 1].slice());
  // 2. resample every 2 units of distance
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[cum.length - 1], S = [];
  let j = 0;
  for (let s = 0; s <= L; s += 2) {
    while (j < raw.length - 2 && cum[j + 1] < s) j++;
    const k = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    S.push({ s, x: raw[j][0] + (raw[j + 1][0] - raw[j][0]) * k, z: raw[j][1] + (raw[j + 1][1] - raw[j][1]) * k,
      y: raw[j][2] + (raw[j + 1][2] - raw[j][2]) * k, w: raw[j][3] + (raw[j + 1][3] - raw[j][3]) * k, gap: false });
  }
  for (let i = 0; i < S.length; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l;
  }
  // 3. jumps: a kicker ramp, then a gap
  // put each jump on the straightest bit of road near where it was asked for
  const turnAt = i => { let t = 0; for (let k = Math.max(1, i - 25); k < Math.min(S.length - 1, i + 10); k++) {
    let d = Math.atan2(S[k].tx, S[k].tz) - Math.atan2(S[k - 1].tx, S[k - 1].tz); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; t += Math.abs(d); } return t; };
  const jumpS = def.jumps.map(f => {
    const c = Math.round(f * L / 2); let best = c, bt = Infinity;
    for (let i = Math.max(30, c - 35); i <= Math.min(S.length - 30, c + 35); i++) { const t = turnAt(i) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
    return S[best].s;
  });
  for (const p of S) for (const s0 of jumpS) {
    if (p.s > s0 - KICK && p.s <= s0) p.y += KICK_H * Math.pow((p.s - (s0 - KICK)) / KICK, 1.8);
    if (p.s > s0 && p.s < s0 + GAP) p.gap = true;
  }
  // 4. shift everything so the grid starts at 0,0
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of S) { minX = Math.min(minX, p.x - p.w); minZ = Math.min(minZ, p.z - p.w); maxX = Math.max(maxX, p.x + p.w); maxZ = Math.max(maxZ, p.z + p.w); }
  const M = 16;
  for (const p of S) { p.x += M - minX; p.z += M - minZ; }
  const W = Math.ceil((maxX - minX + 2 * M) / CELL), H = Math.ceil((maxZ - minZ + 2 * M) / CELL);

  // 5. classify cells by nearest centre-line sample
  const T = { name: def.name, w: W, h: H, S, L, jumpS, cells: [] };
  const type = [], si = [], elev = [], lat = [], noBuild = [], jz = [];
  for (let r = 0; r < H; r++) {
    type.push(new Array(W).fill(' ')); si.push(new Int32Array(W)); elev.push(new Float32Array(W));
    lat.push(new Float32Array(W)); noBuild.push(new Uint8Array(W)); jz.push(new Uint8Array(W));
    for (let c = 0; c < W; c++) {
      const x = (c + .5) * CELL, z = (r + .5) * CELL;
      let best = -1, bd = Infinity;
      for (let i = 0; i < S.length; i++) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
      const p = S[best], d = Math.sqrt(bd);
      const along = (x - p.x) * p.tx + (z - p.z) * p.tz;
      si[r][c] = best; elev[r][c] = p.y; lat[r][c] = (x - p.x) * p.tz - (z - p.z) * p.tx;
      if ((best === 0 && along < -1) || (best === S.length - 1 && along > 1)) continue;
      if (d < p.w) type[r][c] = p.gap ? 'J' : p.s < 8 ? 'S' : p.s > L - 8 ? 'F' : '.';
      else if (d < p.w + SHOULDER && !p.gap) { type[r][c] = ','; elev[r][c] = p.y - .05; }
      if (jumpS.some(s0 => p.s > s0 - KICK - 36 && p.s < s0 + GAP + 4)) jz[r][c] = 1;
      const nb = p.s < 40 || p.s > L - 12 || jumpS.some(s0 => p.s > s0 - KICK - 6 && p.s < s0 + GAP + 12);
      if (nb) noBuild[r][c] = 1;
    }
  }
  T.type = type; T.jumpZone = jz; T.si = si; T.elev = elev; T.lat = lat; T.noBuild = noBuild;
  T.at = (c, r) => (r < 0 || r >= H || c < 0 || c >= W) ? ' ' : type[r][c];
  T.isLand = (c, r) => { const t = T.at(c, r); return t !== ' ' && t !== 'J'; };
  T.isRoad = (c, r) => { const t = T.at(c, r); return t === '.' || t === 'S' || t === 'F'; };
  T.walkable = (c, r) => T.at(c, r) !== ' ';

  // 6. corner heights (average of the land cells touching each corner)
  const CH = new Float32Array((W + 1) * (H + 1));
  for (let r = 0; r <= H; r++) for (let c = 0; c <= W; c++) {
    let s = 0, n = 0;
    for (const [dc, dr] of [[-1,-1],[0,-1],[-1,0],[0,0]]) if (T.isLand(c + dc, r + dr)) { s += elev[r + dr][c + dc]; n++; }
    if (!n) for (const [dc, dr] of [[-1,-1],[0,-1],[-1,0],[0,0]]) { const cc = c + dc, rr = r + dr; if (rr >= 0 && rr < H && cc >= 0 && cc < W && type[rr][cc] === 'J') { s += elev[rr][cc]; n++; } }
    CH[r * (W + 1) + c] = n ? s / n : 0;
  }
  T.CH = CH;
  T.corner = (c, r) => CH[r * (W + 1) + c];
  T.baseHeight = (x, z) => {
    const fc = x / CELL, fr = z / CELL, c = Math.floor(fc), r = Math.floor(fr);
    if (c < 0 || r < 0 || c >= W || r >= H) return 0;
    const u = fc - c, v = fr - r;
    const a = T.corner(c, r), b = T.corner(c + 1, r), d = T.corner(c, r + 1), e = T.corner(c + 1, r + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + d * (1 - u) * v + e * u * v;
  };
  // rails: sky cells next to land are solid up to railTop
  T.railTop = Array.from({ length: H }, () => new Float32Array(W).fill(NaN));
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (type[r][c] !== ' ') continue;
    let top = -Infinity;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (T.isLand(c + dc, r + dr)) top = Math.max(top, elev[r + dr][c + dc]);
    if (top > -Infinity) T.railTop[r][c] = top + 1.3;
  }
  // start grid: 4 slots across the road a little after the line
  const st = S[3];
  T.grid = [-.55, -.18, .18, .55].map(f => ({ x: st.x + st.tz * f * st.w * 1.0, z: st.z - st.tx * f * st.w * 1.0, h: Math.atan2(st.tx, st.tz) }));
  T.sampleAt = s => S[Math.max(0, Math.min(S.length - 1, Math.round(s / 2)))];
  return T;
}
