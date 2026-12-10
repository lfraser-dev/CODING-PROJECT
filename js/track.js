'use strict';
// A track is a smooth centre line (x, z, height, half-width). The road is a continuous ribbon
// around it with grass verges, banked corners and jump gaps. A coarse grid (4-unit cells) is kept
// only for the AI's route map and for fast lookups.

const CELL = 4;
const SHOULDER = 6, KICK = 18, KICK_H = 3.2, GAP = 12;

// fixtures: the track's own hazards. [type, position along track 0..1, sideways -1..1 of road width, extra turn in degrees]
const TRACKS = [
  {
    name: 'Skyway', desc: 'Windmills, a crosswind and a wrecking ball. Two big jumps.',
    pts: [[0,0,0,15],[0,70,0,15],[15,140,5,15],[60,185,9,16],[125,195,9,16],[175,165,5,15],[190,105,0,15],
      [225,55,-2,16],[285,45,0,16],[330,85,5,15],[340,150,9,15],[315,215,12,15],[255,250,12,16],[190,265,10,16]],
    jumps: [.44, .77],
    fixtures: [['windmill', .15, -.45, 0], ['windmill', .22, .45, 0], ['boost', .31, 0, 0], ['fan', .37, 0, 90],
      ['wrecking', .56, 0, 0], ['spring', .65, .45, 0], ['windmill', .66, -.45, 0], ['wrecking', .9, 0, 0]],
  },
  {
    name: 'Twin Peaks', desc: 'Boost up the hills, dodge the wrecking balls. Three jumps.',
    pts: [[0,0,0,16],[0,80,4,16],[-20,150,12,14],[20,210,20,14],[90,225,22,15],[150,190,16,15],[155,120,8,17],
      [165,55,4,17],[205,10,0,16],[265,20,2,15],[295,90,10,14],[275,160,14,15],[300,230,6,16],[360,250,2,16]],
    jumps: [.3, .58, .86],
    fixtures: [['boost', .1, -.3, 0], ['boost', .1, .3, 0], ['wrecking', .2, 0, 0], ['windmill', .42, .4, 0],
      ['spring', .47, -.4, 0], ['wrecking', .7, 0, 0], ['fan', .76, 0, -90], ['boost', .93, 0, 0]],
  },
  {
    name: 'The Big Drop', desc: 'Downhill and wide. Crosswinds, windmills and TNT.',
    pts: [[0,0,40,18],[0,60,38,18],[30,120,30,22],[90,150,24,26],[150,140,20,26],[200,100,14,20],[210,40,8,16],
      [250,-10,6,16],[310,-10,2,16],[350,40,0,18],[350,110,0,18],[330,170,-2,16]],
    jumps: [.33, .6, .84],
    fixtures: [['fan', .14, 0, 90], ['windmill', .22, -.5, 0], ['windmill', .26, .5, 0], ['tnt', .45, -.55, 0],
      ['tnt', .48, .55, 0], ['wrecking', .53, 0, 0], ['fan', .72, 0, -90], ['spring', .78, 0, 0]],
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
      y: raw[j][2] + (raw[j + 1][2] - raw[j][2]) * k, w: raw[j][3] + (raw[j + 1][3] - raw[j][3]) * k, gap: false, kick: false });
  }
  const N = S.length;
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l; S[i].ang = Math.atan2(S[i].tx, S[i].tz);
  }
  // banking: lean into the corners (inside of the bend lower)
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 6)], b = S[Math.min(N - 1, i + 6)];
    const curv = angDiff(b.ang, a.ang) / Math.max(2, b.s - a.s);
    S[i].bank = Math.max(-.2, Math.min(.2, curv * 7));
  }
  for (let k = 0; k < 3; k++) for (let i = 1; i < N - 1; i++) S[i].bank = (S[i - 1].bank + S[i].bank * 2 + S[i + 1].bank) / 4;

  // 2. jumps on the straightest bit of road near where they were asked for
  const turnAt = i => { let t = 0; for (let k = Math.max(1, i - 25); k < Math.min(N - 1, i + 10); k++) t += Math.abs(angDiff(S[k].ang, S[k - 1].ang)); return t; };
  const jumpS = def.jumps.map(f => {
    const c = Math.round(f * L / 2); let best = c, bt = Infinity;
    for (let i = Math.max(30, c - 35); i <= Math.min(N - 30, c + 35); i++) { const t = turnAt(i) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
    return S[best].s;
  });
  for (const p of S) for (const s0 of jumpS) {
    if (p.s > s0 - KICK && p.s <= s0) { p.y += KICK_H * Math.pow((p.s - (s0 - KICK)) / KICK, 1.8); p.kick = true; p.bank = 0; }
    if (p.s > s0 && p.s < s0 + GAP) p.gap = true;
    if (Math.abs(p.s - s0) < 30) p.bank *= Math.min(1, Math.abs(p.s - s0) / 30);
  }
  for (const p of S) { p.E = p.w + SHOULDER; p.rail = p.s < L - 30; }

  // 3. shift so the grid starts at 0,0
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of S) { minX = Math.min(minX, p.x - p.E); minZ = Math.min(minZ, p.z - p.E); maxX = Math.max(maxX, p.x + p.E); maxZ = Math.max(maxZ, p.z + p.E); }
  const M = 16;
  for (const p of S) { p.x += M - minX; p.z += M - minZ; }
  const W = Math.ceil((maxX - minX + 2 * M) / CELL), H = Math.ceil((maxZ - minZ + 2 * M) / CELL);
  const T = { name: def.name, w: W, h: H, S, L, jumpS, fixtures: def.fixtures || [] };

  // 4. nearest sample for every cell (seed for fast local searches)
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
    const f = Math.min(1, Math.abs(along) / 2), yc = p.y + (q.y - p.y) * f, bank = p.bank + (q.bank - p.bank) * f;
    const ends = (b === 0 && along < -1) || (b === N - 1 && along > 1);
    const gap = p.gap || (q.gap && f > .5);
    return { b, p, s: p.s + along, lat, al, along, y: yc - lat * bank, inside: !ends && !gap && al < p.E, road: !ends && !gap && al < p.w, gap };
  };
  T.height = (x, z) => { const i = T.info(x, z); return i ? i.y : 0; };
  T.noBuildS = s => s < 45 || s > L - 18 || jumpS.some(s0 => s > s0 - KICK - 8 && s < s0 + GAP + 12);

  // 5. coarse cell types for the AI route map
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
  T.sampleAt = s => S[Math.max(0, Math.min(N - 1, Math.round(s / 2)))];
  T.minY = Math.min(...S.map(s => s.y));
  T.midY = S.reduce((a, s) => a + s.y, 0) / N;
  return T;
}
