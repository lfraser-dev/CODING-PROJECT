'use strict';
// A track is a smooth centre line (x, z, height, half-width). The road is a continuous ribbon
// around it with grass verges, banked corners, jumps (some of them big drops) and special sections:
// icy bobsled halfpipes, wall-ride banks, the rocking spinning tube and log rollers you drive on top of.
// A coarse grid (4-unit cells) is kept for the AI's route map and fast lookups.

const CELL = 4;
const SHOULDER = 6, KICK = 20, KICK_H = 4.2, GAP = 12;

// jumps: [where 0..1, how far the road drops after the gap]
// sections: [type, from 0..1, to 0..1]
//   ice (icy bobsled halfpipe) | wallride | spin (twisting tube) | roller (giant log you drive on top of)
//   drawbridge (two halves that lift up and drop back down: time it, or jump it) | bouncy (a bouncy castle you hop along)
//   boulder (a giant boulder that keeps rolling down the hill at you)
// Every track is scaled up by MAP_SCALE when it's built.
const MAP_SCALE = 1.3;
const DAY = { sky: ['#3478d1', '#cfe6ff'], sun: [1.05, .98, .88], grass: ['#5aa844', '#63b34b'], lip: '#4f9a3d', dirt: ['#6b4d33', '#4b3626'], tree: ['#2f8a46', '#38a052', '#45b35d'], trunk: '#7a5232', rail: '#ff4d5e', back: 'islands' };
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
    sections: [['ice', .06, .3], ['roller', .42, 0], ['ice', .52, .62], ['spin', .7, 0], ['ice', .8, .88]],
  },
  {
    name: 'Canyon Rush', desc: 'A narrow bridge, a log roller, a wall ride, an icy bobsled and a drop.',
    pts: [[0,0,10,16],[0,90,10,16],[50,160,14,16],[130,170,18,12],[200,140,22,8],[250,80,22,8],[300,30,18,14],[370,20,14,16],
      [430,70,10,16],[440,150,8,16],[400,220,6,15],[330,250,4,15],[270,300,2,16],[290,370,0,16],[360,400,0,16]],
    jumps: [[.25, 0], [.47, 10], [.66, 0]],
    sections: [['roller', .12, 0], ['wallride', .33, .38], ['spin', .56, 0], ['ice', .69, .86]],
  },
  {
    name: 'Castle Rampage', desc: 'Two drawbridges over the moat, a bouncy castle, a log roller and a boulder chasing you down the hill.',
    pts: [[0,0,10,15],[0,110,12,15],[50,190,18,15],[140,220,26,15],[230,190,27,15],[260,110,37,15],[330,60,48,15],[420,80,44,15],[460,160,34,15],
      [420,240,24,15],[340,280,16,16],[280,350,12,16],[330,420,10,16],[430,430,8,16]],
    jumps: [[.21, 0], [.5, 6], [.93, 0]],
    sections: [['drawbridge', .12, 0], ['bouncy', .3, .38], ['roller', .44, 0], ['boulder', .56, .75], ['drawbridge', .83, 0]],
  },
  {
    name: 'Rolling Hills', desc: 'Green hills with a boulder run, a bouncy castle, two drawbridges and the twisting tube.',
    pts: [[0,0,30,15],[0,100,24,15],[40,180,30,15],[110,230,40,15],[200,240,46,15],[290,210,40,15],[340,140,30,15],[330,60,22,15],[400,0,20,15],
      [490,10,24,15],[550,80,30,15],[540,170,22,15],[480,240,14,15],[500,320,8,16],[580,350,4,16]],
    jumps: [[.27, 0], [.72, 0], [.94, 0]],
    sections: [['drawbridge', .14, 0], ['boulder', .38, .56], ['bouncy', .61, .69], ['drawbridge', .79, 0], ['spin', .87, 0]],
  },
  {
    name: 'Express Junction', desc: 'One big railway loop weaves through the sky and crosses the road three times. Three express trains run round it non-stop: the barriers drop, the lights flash, and you had better not be on the line.',
    pts: [[0,0,4,16],[0,100,4,16],[30,190,6,16],[100,240,8,16],[190,250,8,16],[270,220,6,16],[320,150,4,16],[330,70,4,16],[380,10,6,16],[460,0,8,16],
      [520,50,10,16],[530,140,8,16],[490,220,6,16],[430,290,4,16],[450,370,4,16],[530,400,4,16]],
    jumps: [[.32, 0], [.88, 0]],
    sections: [['train', .2, 0], ['train', .5, 0], ['train', .74, 0]],
  },
  {
    name: 'Pinball Palace', desc: 'You are the ball. Four giant neon pinball tables: dodge the steel balls rolling down at you, spin the spinners, get batted by the flippers, then drop off the end onto giant bumpers that bounce you across the gap',
    pts: [[0,0,30,16],[0,90,30,16],[20,180,28,17],[80,250,26,18],[170,270,24,18],[250,240,22,18],[290,170,20,17],[280,90,18,17],[330,30,16,17],
      [410,20,14,18],[470,70,12,18],[480,160,10,18],[440,240,8,17],[470,320,6,16],[550,340,4,16]],
    jumps: [],
    sections: [['pinball', .07, .26], ['pingap', .26, .32], ['pinball', .32, .5], ['pingap', .5, .56], ['pinball', .56, .74], ['pingap', .74, .8], ['pinball', .8, .93]],
  },
  {
    name: 'Updraft Gorge', desc: 'The road just stops at two huge gorges. Giant fans in the gorge blow a column of air that carries you across.',
    pts: [[0,0,40,16],[0,100,42,16],[50,170,40,16],[130,190,38,16],[210,160,36,16],[250,90,34,16],[320,50,32,16],[400,70,30,16],
      [440,140,30,16],[420,220,28,16],[350,270,26,16],[300,340,26,16],[350,410,24,16],[440,420,22,16]],
    jumps: [[.15, 0], [.9, 0]],
    sections: [['updraft', .32, .4], ['updraft', .62, .71], ['ice', .78, .85]],
  },
];

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

function buildTrack(def) {
  // 1. dense spline, then resample every 2 units
  const P = def.pts.map(q => [q[0] * MAP_SCALE, q[1] * MAP_SCALE, q[2] * 1.1, q[3] + 1]), raw = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))];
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
      gap: false, kick: false, surf: null, tunnel: 0, spin: -1, roller: -1, db: -1, bouncy: 0, pipe: 0, bankMul: 1, pin: 0, updraft: 0, train: -1, pinGap: -1 });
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
  const boulders = [], trains = [];
  // stretches of road (ice, wall rides, bouncy castles) go down first, then the rides find a clear spot that doesn't overlap them
  const PLACED = ['spin', 'roller', 'drawbridge'];
  const order = (def.sections || []).slice().sort((a, b) => PLACED.includes(a[0]) - PLACED.includes(b[0]));
  T0: for (const [type, f0, f1] of order) {
    if (type === 'boulder') { boulders.push({ s0: f0 * L, s1: f1 * L }); continue; }
    if (type === 'train') { // a level crossing on the straightest bit of road nearby, away from jumps
      const c = idx(f0); let best = -1, bt = Infinity;
      for (let i = Math.max(40, c - 40); i <= Math.min(N - 40, c + 40); i++) { if (nearJump(S[i].s, KICK + 40, GAP + 30)) continue; const t = turnOver(i - 12, i + 12) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
      if (best >= 0) { trains.push({ i: best }); for (let k = best - 10; k <= best + 10; k++) if (S[k]) S[k].train = trains.length - 1; }
      continue;
    }
    if (type === 'spin' || type === 'roller' || type === 'drawbridge') {
      const key = type === 'drawbridge' ? 'db' : type;
      const c = idx(f0), len = type === 'drawbridge' ? 18 : 34; let best = -1, bt = Infinity;
      for (let i = Math.max(40, c - 60); i <= Math.min(N - 60, c + 60); i++) {
        if (nearJump(S[i].s, KICK + 50, GAP + 30) || nearJump(S[i + len].s, KICK + 50, GAP + 30)) continue;
        let busy = false;
        for (let k = i - 16; k <= i + len + 16; k++) { const q = S[k]; if (q && (q.spin >= 0 || q.roller >= 0 || q.db >= 0 || q.pipe || q.bouncy || q.bankMul > 1)) busy = true; }
        if (busy) continue;
        const t = turnOver(i, i + len) + Math.abs(i - c) * .001; if (t < bt) { bt = t; best = i; }
      }
      if (best < 0) continue T0;
      for (let i = best; i <= best + len; i++) S[i][key] = 0;
      continue;
    }
    for (let i = idx(f0); i <= idx(f1); i++) {
      const p = S[i];
      if (type === 'ice') { p.surf = 'ice'; p.pipe = 1; }
      if (type === 'tunnel') p.tunnel = 1;
      if (type === 'wallride') p.bankMul = 3.2;
      if (type === 'bouncy') p.bouncy = 1;
      if (type === 'pinball') p.pin = 1;
      if (type === 'pingap') { p.pin = 1; p.gap = true; p.pinGap = 1; }
      if (type === 'updraft') p.updraft = 1;
    }
  }

  // the pinball tables are much wider than the road, easing out and back in
  for (let i = 0; i < N; i++) if (S[i].pin) { let d = 0; while (d < 14 && S[i - d - 1] && S[i - d - 1].pin && S[i + d + 1] && S[i + d + 1].pin) d++; const f = Math.min(1, (d + 1) / 14); S[i].w *= 1 + .75 * f * f * (3 - 2 * f); }
  for (let i = 0; i < N; i++) if (!S[i].pin) for (let k = 1; k <= 14; k++) { const q = S[i - k] || {}, r = S[i + k] || {}; if (q.pin || r.pin) { const f = (15 - k) / 15 * .1; S[i].w *= 1 + f; break; } }
  // 4. banking: lean into the corners (inside of the bend lower); wall-ride sections lean a lot
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 6)], b = S[Math.min(N - 1, i + 6)];
    const curv = angDiff(b.ang, a.ang) / Math.max(2, b.s - a.s);
    S[i].bank = Math.max(-.2 * S[i].bankMul, Math.min(.2 * S[i].bankMul, curv * 7 * S[i].bankMul));
  }
  for (let k = 0; k < 4; k++) for (let i = 1; i < N - 1; i++) S[i].bank = (S[i - 1].bank + S[i].bank * 2 + S[i + 1].bank) / 4;
  for (const p of S) if (p.pin || p.train >= 0 || p.updraft) p.bank = 0;   // level crossings, tables and gorges are dead flat
  for (const p of S) if (p.updraft) p.gap = true;

  // 5. jump kickers, gaps, and drops (the road after a drop is lower)
  for (const { s: s0, drop } of jumps) for (const p of S) {
    if (p.s > s0 - KICK && p.s <= s0) { p.y += KICK_H * Math.pow((p.s - (s0 - KICK)) / KICK, 1.8); p.kick = true; }
    if (p.s > s0 && p.s < s0 + GAP + drop * .35) p.gap = true;
    if (p.s >= s0 + GAP + drop * .35) p.y -= drop;
    if (Math.abs(p.s - s0) < 30) { p.bank *= Math.min(1, Math.abs(p.s - s0) / 30); p.tunnel = 0; }
    if (p.s > s0 - KICK - 4 && p.s < s0 + GAP + drop * .35 + 4) p.tunnel = 0;
  }
  for (const p of S) { p.E = p.w + SHOULDER; p.rail = p.s < L - 30 && p.spin < 0; if (p.spin >= 0 || p.roller >= 0) p.bank = 0; if (p.gap || p.kick) p.pipe = p.bouncy = 0; }
  // drawbridges: dead level, the road eases into them, and the leaves hinge at each end
  const DB = [];
  for (let i = 0; i < N; i++) if (S[i].db >= 0 && (i === 0 || S[i - 1].db < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].db >= 0) e++;
    const y = (S[i].y + S[e].y) / 2;
    for (let k = Math.max(0, i - 14); k <= Math.min(N - 1, e + 14); k++) {
      const f = k < i ? (i - k) / 14 : k > e ? (k - e) / 14 : 0, sm = f * f * (3 - 2 * f);
      S[k].y = S[k].y * sm + y * (1 - sm); S[k].bank *= sm;
      if (k >= i && k <= e) { S[k].db = DB.length; S[k].rail = false; }
    }
    DB.push({ i0: i, i1: e, s0: S[i].s, s1: S[e].s, y });
  }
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
  const T = { name: def.name, w: W, h: H, S, L, jumpS, jumps, fixtures: [], time: 0, theme: DAY, tts: [], dbs: DB, boulders, trains };
  for (const tr of trains) { const p = S[tr.i]; Object.assign(tr, { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, dx: p.tz, dz: -p.tx, R: p.E + 70, E0: p.E }); }
  // how far each drawbridge is lifted (radians): shut, lifts, holds, drops. T.time < 0 means 'all shut'
  T.dbA = (k, t) => t < 0 ? 0 : .6 * Math.max(0, Math.min(1, (Math.sin(t * .5 + k * 2.1) + .15) * 1.8));

  // spinning tube: a straight-ish piece of road that rocks side to side around its own axis
  T.spins = [];
  for (let i = 0; i < N; i++) if (S[i].spin >= 0 && (i === 0 || S[i - 1].spin < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].spin >= 0) e++;
    const a = S[i], b = S[e], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const sp = { i0: i, i1: e, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: (a.z + b.z) / 2 };
    for (let k = i; k <= e; k++) S[k].spin = T.spins.length;
    T.spins.push(sp);
  }
  T.SPIN_MAX = .55;
  T.spinPhi = t => T.SPIN_MAX * Math.sin(t * 1.25);   // rocks about 31 degrees each way
  // the floor twists: full tilt in the middle, none at either end, so both ends always line up with the road
  // the twist eases in over the first 40% and out over the last 40% (smoothly, with no kink at the joins), full tilt in between
  T.spinBank = (p, t) => { const sp = T.spins[p.spin], u = (p.i - sp.i0) / Math.max(1, sp.i1 - sp.i0), e = Math.max(0, Math.min(1, u / .4, (1 - u) / .4)); return -Math.sin(T.spinPhi(t)) * e * e * (3 - 2 * e); };
  T.tubeR = p => p.E / Math.cos(T.SPIN_MAX) + .9;   // wide enough that the tilted floor's edges stay inside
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
    const along = dx * p.tx + dz * p.tz; let lat = dx * p.tz - dz * p.tx, al = Math.abs(lat);
    const q = along > 0 ? S[Math.min(N - 1, b + 1)] : S[Math.max(0, b - 1)];
    const f = Math.min(1, Math.abs(along) / 2), yc = p.y + (q.y - p.y) * f;
    const bank = p.spin >= 0 ? T.spinBank(p, T.time) : p.bank + (q.bank - p.bank) * f;
    const ends = (b === 0 && along < -1) || (b === N - 1 && along > 1);
    let gap = p.gap || (q.gap && f > .5), y = yc + T.prof(p, lat, bank);
    if (p.db >= 0) { // a drawbridge: two leaves hinged at the ends
      const d = T.dbs[p.db], ss = p.s + along, a = T.dbA(p.db, T.time), Lf = (d.s1 - d.s0) / 2, reach = Lf * Math.cos(a), ta = Math.tan(a);
      const u0 = ss - d.s0, u1 = d.s1 - ss;
      if (al > p.E - .2) gap = true;
      else if (u0 >= 0 && u0 < reach) y = d.y + u0 * ta;
      else if (u1 >= 0 && u1 < reach) y = d.y + u1 * ta;
      else if (u0 >= 0 && u1 >= 0) gap = true;
    }
    if (p.roller >= 0) { // the drum is a straight cylinder: measure everything from its own axis, not the road's centre line
      const ro = T.rollers[p.roller], hl = Math.hypot(ro.tx, ro.tz), ux = ro.tx / hl, uz = ro.tz / hl, Lh = ro.len * hl;
      const ax = (x - ro.ax) * ux + (z - ro.az) * uz, d = (x - ro.ax) * uz - (z - ro.az) * ux, u = Math.max(0, Math.min(1, ax / Lh));
      if (ax >= 0 && ax <= Lh) {   // past either end it's just the road leading on and off
        lat = d; al = Math.abs(d);
        if (al > ro.R * .52) gap = true;
        else y = ro.ay + (ro.by - ro.ay) * u + Math.sqrt(ro.R * ro.R - al * al);
      }
    }
    return { b, p, s: p.s + along, lat, al, along, y, inside: !ends && !gap && al < p.E, road: !ends && !gap && al < p.w, gap };
  };
  T.height = (x, z) => { const i = T.info(x, z); return i ? i.y : 0; };
  // the nearest bit of road's own height (for aiming at empty air)
  T.baseY = (x, z) => { const i = T.info(x, z); return i ? i.p.y : T.midY; };
  T.sampleAt = s => S[Math.max(0, Math.min(N - 1, Math.round(s / 2)))];
  T.noBuildS = s => s < 45 || s > L - 18 || jumps.some(j => s > j.s - KICK - 8 && s < j.s + GAP + j.drop * .35 + 14) || T.sampleAt(s).spin >= 0 || T.sampleAt(s).roller >= 0 || T.sampleAt(s).pipe > 0 || T.sampleAt(s).db >= 0 || T.sampleAt(s).train >= 0 || T.sampleAt(s).updraft > 0 || (T.pinGaps || []).some(g => s > g.pad0 - 30 && s < S[g.land].s + 12);

  // pinball launch gaps: the last stretch of each table before a gap is a mega launch bumper that fires you to the next table
  T.pinGaps = [];
  for (let i = 1; i < N; i++) if (S[i].pinGap >= 0 && S[i - 1].pinGap < 0) {
    let e = i; while (e + 1 < N && S[e + 1].pinGap >= 0) e++;
    for (let k = i; k <= e; k++) S[k].pinGap = T.pinGaps.length;
    T.pinGaps.push({ i0: i, i1: e, pad0: S[i - 6].s, pad1: S[i - 1].s + 1, land: Math.min(N - 1, e + 8) });
  }
  // the railway: one closed loop through every level crossing, up on a viaduct between them, high over any road it passes
  T.rail = null;
  if (trains.length >= 2) {
    const X = trains.slice().sort((a, b) => a.i - b.i), ST = 34;   // straight run each side of the road's edge
    const half = tr => tr.E0 + ST;
    const herm = (P0, T0, P1, T1, u) => { const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2; return [h1 * P0[0] + h2 * P1[0] + h3 * T0[0] + h4 * T1[0], h1 * P0[1] + h2 * P1[1] + h3 * T0[1] + h4 * T1[1]]; };
    // the bend from crossing a (going sa) to crossing b (going sb): points, and how high it has to arch to clear the road
    const bend = (a, sa, b, sb) => {
      const P0 = [a.x + a.dx * sa * half(a), a.z + a.dz * sa * half(a)], P1 = [b.x - b.dx * sb * half(b), b.z - b.dz * sb * half(b)];
      const D = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), m = Math.max(60, D * 1.1);
      const T0 = [a.dx * sa * m, a.dz * sa * m], T1 = [b.dx * sb * m, b.dz * sb * m], pts = [];
      let len = 0, prev = P0, H = 0, bad = 0;
      const n = Math.ceil(D / 3) + 30;
      for (let k = 0; k <= n; k++) { const u = k / n, q = herm(P0, T0, P1, T1, u); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; pts.push([q[0], q[1], u]); }
      for (const [x, z, u] of pts) {
        const inf = T.info(x, z); if (!inf || inf.al > inf.p.E + 14) continue;
        const base = a.y + (b.y - a.y) * u, sn = Math.sin(Math.PI * u), need = inf.p.y + 16 - base;
        if (need <= 0) continue;
        if (sn < .12) { bad++; continue; }
        H = Math.max(H, need / sn);
      }
      return { pts, len, H: Math.min(90, Math.max(18, H)), bad, a, b };
    };
    let best = null;
    for (let mask = 0; mask < 1 << X.length; mask++) {
      const sg = X.map((_, k) => mask >> k & 1 ? 1 : -1);
      let cost = 0; const bends = [];
      for (let k = 0; k < X.length; k++) { const b = bend(X[k], sg[k], X[(k + 1) % X.length], sg[(k + 1) % X.length]); bends.push(b); cost += b.len + b.bad * 5000 + b.H * 4; }
      if (!best || cost < best.cost) best = { cost, sg, bends };
    }
    // walk the loop: straight through crossing k, then the bend to crossing k + 1
    const P = [];
    const push = (x, y, z) => { const l = P[P.length - 1]; if (l && Math.hypot(x - l[0], z - l[2], y - l[1]) < 1.5) return; P.push([x, y, z]); };
    X.forEach((tr, k) => {
      const sgn = best.sg[k], h = half(tr);
      tr.sg = sgn;
      for (let r = -h; r <= h; r += 2) push(tr.x + tr.dx * sgn * r, tr.y, tr.z + tr.dz * sgn * r);
      const bd = best.bends[k], a = bd.a, b = bd.b;
      for (const [x, z, u] of bd.pts) { const e = u * u * (3 - 2 * u); push(x, a.y + (b.y - a.y) * e + bd.H * Math.pow(Math.sin(Math.PI * u), .8), z); }
    });
    // smooth the heights a bit so the climbs flow, but keep the crossings flat
    const n = P.length, flat = P.map(q => X.some(tr => Math.hypot(q[0] - tr.x, q[2] - tr.z) < half(tr) - 4));
    for (let it = 0; it < 30; it++) { const y = P.map(q => q[1]); for (let k = 0; k < n; k++) if (!flat[k]) P[k][1] = (y[(k - 1 + n) % n] + y[k] * 2 + y[(k + 1) % n]) / 4; }
    const cum = [0]; for (let k = 1; k <= n; k++) { const a = P[k - 1], b = P[k % n]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
    const RL = cum[n];
    const at = s0 => { // position and direction along the loop at distance s0
      let s1 = ((s0 % RL) + RL) % RL, lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s1) lo = m; else hi = m; }
      const a = P[lo], b = P[(lo + 1) % n], f = (s1 - cum[lo]) / Math.max(1e-6, cum[lo + 1] - cum[lo]), l = cum[lo + 1] - cum[lo] || 1;
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dz: (b[2] - a[2]) / l };
    };
    // where along the loop each crossing's centre is
    for (const tr of X) { let bk = 0, bd = Infinity; for (let k = 0; k < n; k++) { const d = Math.hypot(P[k][0] - tr.x, P[k][2] - tr.z); if (d < bd) { bd = d; bk = k; } } tr.sc = cum[bk]; tr.dx *= tr.sg; tr.dz *= tr.sg; }
    T.rail = { P, cum, L: RL, at, n: 3, spd: 38, Lt: 41 };
  }

  // 8. coarse cell types for the AI route map (with the drawbridges shut)
  const type = [];
  T.time = -1;
  for (let r = 0; r < H; r++) {
    type.push(new Array(W).fill(' '));
    for (let c = 0; c < W; c++) {
      const i = T.info((c + .5) * CELL, (r + .5) * CELL);
      if (!i) continue;
      const ends = (i.b === 0 && i.along < -1) || (i.b === N - 1 && i.along > 1);
      if (ends || i.al >= i.p.E) continue;
      if (i.gap) { if (i.al < i.p.w) type[r][c] = 'J'; continue; }
      type[r][c] = i.s > L - 8 ? 'F' : i.al < i.p.w ? (i.s < 8 ? 'S' : '.') : ',';
    }
  }
  T.time = 0;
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
