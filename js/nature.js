'use strict';
// Natural shapes built triangle by triangle instead of from boxes and cones:
// floating islands with jagged layered rock undersides, and trees with ragged, shaded foliage.
// Everything appends into a merged mesh { p, n, c } (the same format GL.addPrim fills).

const Nature = (() => {
  // ---- smooth value noise
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const sm = t => t * t * (3 - 2 * t);
  function vn(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(xi + i, yi + j, zi + k);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
  }
  const fbm = (x, y, z) => vn(x, y, z) * .55 + vn(x * 2.1, y * 2.1, z * 2.1) * .3 + vn(x * 4.3, y * 4.3, z * 4.3) * .15;
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mul = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // one triangle, wound so it faces `out` (a direction), flat or with given vertex normals; colours per vertex
  function tri(d, A, B, C, out, cA, cB = cA, cC = cA, nA, nB, nC) {
    const fn = norm(cross(sub(B, A), sub(C, A)));
    let P = [[A, cA, nA], [B, cB, nB], [C, cC, nC]];
    if (fn[0] * out[0] + fn[1] * out[1] + fn[2] * out[2] < 0) P = [P[0], P[2], P[1]];
    const f2 = norm(cross(sub(P[1][0], P[0][0]), sub(P[2][0], P[0][0])));
    for (const [p, c, n] of P) { d.p.push(p[0], p[1], p[2]); const nn = n || f2; d.n.push(nn[0], nn[1], nn[2]); d.c.push(c[0], c[1], c[2]); }
  }

  // ---- a floating island: lumpy turf on top, an earth band, and a rocky underside hanging in jagged points
  // opts: { grass: [c1, c2], dirt: [c1, c2], rock: [c...], snow, sand, depth, K }
  function island(d, x, y, z, sz, seed, o) {
    const K = o.K || (sz > 25 ? 40 : sz > 10 ? 28 : 16), sd = seed * 7.31;
    const G1 = rgb(o.grass[0]), G2 = rgb(o.grass[1]), D1 = rgb(o.dirt[0]), D2 = rgb(o.dirt[1]), RK = o.rock.map(rgb), SN = o.snow ? rgb('#f4f8fc') : null;
    const outline = a => sz * (1 + .22 * (fbm(Math.cos(a) * 1.3 + sd, Math.sin(a) * 1.3, sd) - .5) * 2 + .06 * Math.sin(a * 5 + sd));
    const ang = k => k / K * Math.PI * 2, rim = []; for (let k = 0; k < K; k++) rim.push(outline(ang(k)));
    const P = (k, r, yy) => [x + Math.cos(ang(k)) * r, yy, z + Math.sin(ang(k)) * r * .92];
    // the turf: rings in from the rim, gently domed and lumpy
    const TR = 4, top = (k, j) => { const f = 1 - j / TR, r = rim[k % K] * f, a = ang(k);
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * .92;
      return [px, y + sz * .05 * (1 - f * f) + (fbm(px * .08, pz * .08, sd) - .5) * sz * .08 * (1 - f * .6), pz]; };
    const gs = 2.2 / sz, grassC = (p) => { const t = fbm((p[0] - x) * gs + sd, (p[2] - z) * gs, sd + 3) * .7 + h3(Math.round(p[0] * 3), Math.round(p[2] * 3), sd) * .3; let c = mul(mixc(G1, G2, Math.min(1, Math.max(0, t * 1.6 - .3))), .78 + .32 * fbm((p[0] - x) * gs * 2.7, sd, (p[2] - z) * gs * 2.7)); c = mixc(c, [.42, .45, .22], Math.max(0, fbm((p[0] - x) * gs * 1.3, 5, (p[2] - z) * gs * 1.3) - .5) * .9); if (SN) c = mixc(c, SN, .85); return c; };
    for (let k = 0; k < K; k++) for (let j = 0; j < TR; j++) {
      const a = top(k, j), b = top(k + 1, j), c = top(k + 1, j + 1), e = top(k, j + 1);
      if (j < TR - 1) { tri(d, a, b, c, [0, 1, 0], grassC(a), grassC(b), grassC(c), [0, 1, 0], [0, 1, 0], [0, 1, 0]); tri(d, a, c, e, [0, 1, 0], grassC(a), grassC(c), grassC(e), [0, 1, 0], [0, 1, 0], [0, 1, 0]); }
      else tri(d, a, b, c, [0, 1, 0], grassC(a), grassC(b), grassC(c), [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    }
    // the sides and underside: rings going down, pulled in, each point jittered so it reads as broken rock
    const depth = sz * (o.depth || 1.9), NR = sz > 10 ? 9 : 6, rings = [];
    // ring 0 = the turf edge, 1 = a lip of grass hanging over, 2 = bottom of the earth band
    rings.push(rim.map((r, k) => top(k, 0)));
    rings.push(rim.map((r, k) => P(k, r * 1.01, y - sz * .06)));
    rings.push(rim.map((r, k) => P(k, r * (.97 - .04 * h3(k, sd, 1)), y - sz * (.2 + .06 * h3(k, sd, 2)))));
    // several hanging points: each angle gets a depth from a few lobes
    const lobes = []; for (let l = 0; l < 4; l++) lobes.push([h3(l, sd, 3) * 6.28, .45 + h3(l, sd, 4) * .55]);
    const lobeAt = a => { let m = .35; for (const [la, ld] of lobes) { let da = Math.abs(a - la); da = Math.min(da, 6.28 - da); m = Math.max(m, ld * Math.exp(-da * da * 3)); } return m; };
    for (let j = 1; j <= NR; j++) {
      const t = j / NR, R = [];
      for (let k = 0; k < K; k++) {
        const a = ang(k), lb = lobeAt(a), drop = Math.pow(t, 1.15) * depth * (.45 + lb);
        const pull = Math.pow(1 - t, .7 + (1 - lb) * .5) * (.95 - .1 * t);
        const jit = 1 + (h3(k, j, sd) - .5) * .32 * (j < NR ? 1 : 0);
        R.push(P(k, rim[k] * pull * jit, y - sz * .24 - drop + (h3(k, j + 9, sd) - .5) * sz * .12));
      }
      rings.push(R);
    }
    const tip = [x + (h3(sd, 1, 1) - .5) * sz * .3, y - sz * .24 - depth * 1.05, z + (h3(sd, 2, 1) - .5) * sz * .3];
    const colAt = (p, ri) => {
      if (ri <= 1) return mixc(G1, G2, .5).map((v, i) => v * .78 + (SN ? .2 : 0));      // turf lip
      if (ri === 2) return mixc(D1, D2, h3(Math.round(p[0]), Math.round(p[2]), 5));   // earth
      const band = ((y - p[1]) / sz * 2.2 + fbm(p[0] * .06, p[1] * .1, p[2] * .06) * 2.2), i = Math.floor(band) % RK.length;
      const c = mixc(RK[(i + RK.length) % RK.length], RK[(i + 1) % RK.length], band - Math.floor(band));
      return mul(c, .7 + .3 * Math.max(0, 1 - (y - p[1]) / (depth * 1.2)));            // darker deeper down, out of the sun
    };
    for (let ri = 0; ri < rings.length - 1; ri++) for (let k = 0; k < K; k++) {
      const A = rings[ri][k], B = rings[ri][(k + 1) % K], C = rings[ri + 1][(k + 1) % K], E = rings[ri + 1][k];
      const m = [(A[0] + B[0] + C[0] + E[0]) / 4, (A[1] + B[1] + C[1] + E[1]) / 4, (A[2] + B[2] + C[2] + E[2]) / 4];
      const out = norm([m[0] - x, ri >= 2 ? -.4 : 0, m[2] - z]), c1 = colAt(m, ri);
      tri(d, A, B, C, out, c1); tri(d, A, C, E, out, mul(c1, .96));
    }
    const last = rings[rings.length - 1];
    for (let k = 0; k < K; k++) { const A = last[k], B = last[(k + 1) % K]; tri(d, A, B, tip, [A[0] - x, -1, A[2] - z], mul(RK[k % RK.length], .62)); }
    if (sz > 6 && !o.bare) { // bushes round the edge and a couple of boulders
      const nb = Math.round(sz / 3);
      for (let b = 0; b < nb; b++) { const a = h3(b, sd, 11) * 6.28, f = .55 + h3(b, sd, 12) * .38, k = Math.round(a / 6.28 * K) % K, r = rim[k] * f, bs = sz * (.035 + h3(b, sd, 13) * .035);
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * .92;
        if (h3(b, sd, 14) < .7) blob(d, px, y + bs * .5, pz, bs * 1.3, bs, bs * 1.2, sd + b, SN ? [.92, .95, 1] : mixc(G2, [.25, .45, .2], .5), mixc(G1, [.1, .2, .08], .6), .3);
        else blob(d, px, y + bs * .3, pz, bs * 1.2, bs * .8, bs, sd + b, mul(RK[0], 1.15), mul(RK[2], .7), .35); }
    }
    return { rim, top: (a, f) => { const k = Math.round(a / (Math.PI * 2) * K), r = rim[((k % K) + K) % K] * f; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r * .92]; } };
  }

  // a jagged rock spike hanging down (under the track's own island)
  function spike(d, x, y, z, w, len, seed, cols) {
    const K = 7, RK = cols.map(rgb), sd = seed * 3.7, rings = [];
    for (let j = 0; j < 4; j++) { const t = j / 4, R = [];
      for (let k = 0; k < K; k++) { const a = k / K * 6.28 + sd, r = w * (1 - t) * (.8 + h3(k, j, sd) * .45); R.push([x + Math.cos(a) * r + t * (h3(j, sd, 2) - .5) * w * .5, y - len * t * (.9 + h3(k, j, 3) * .2), z + Math.sin(a) * r]); }
      rings.push(R); }
    const tipP = [x + (h3(sd, 4, 4) - .5) * w * .6, y - len, z];
    for (let j = 0; j < 3; j++) for (let k = 0; k < K; k++) {
      const A = rings[j][k], B = rings[j][(k + 1) % K], C = rings[j + 1][(k + 1) % K], E = rings[j + 1][k], c = mul(RK[(j + k) % RK.length], .9 - j * .08);
      const out = [A[0] - x, -.2, A[2] - z]; tri(d, A, B, C, out, c); tri(d, A, C, E, out, c);
    }
    for (let k = 0; k < K; k++) tri(d, rings[3][k], rings[3][(k + 1) % K], tipP, [rings[3][k][0] - x, -1, rings[3][k][2] - z], mul(RK[k % RK.length], .65));
  }

  // ---- trees
  // a lumpy blob of leaves: a subdivided octahedron pushed about by noise, darker underneath
  const OCT = (() => { let F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 0, 1], [-1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, 0, -1], [0, -1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]]];
    for (let s = 0; s < 2; s++) { const G2 = []; for (const [a, b, c] of F) { const ab = norm(mul([a[0] + b[0], a[1] + b[1], a[2] + b[2]], .5)), bc = norm(mul([b[0] + c[0], b[1] + c[1], b[2] + c[2]], .5)), ca = norm(mul([c[0] + a[0], c[1] + a[1], c[2] + a[2]], .5));
      G2.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); } F = G2; }
    return F; })();
  function blob(d, cx, cy, cz, rx, ry, rz, seed, cTop, cBot, rough = .28) {
    const P = v => { const n = fbm(v[0] * 1.6 + seed, v[1] * 1.6 + seed * .7, v[2] * 1.6), r = 1 + (n - .5) * 2 * rough; return [cx + v[0] * rx * r, cy + v[1] * ry * r, cz + v[2] * rz * r]; };
    const C = v => { const t = Math.min(1, Math.max(0, v[1] * .5 + .5)), j = .9 + h3(Math.round(v[0] * 9), Math.round(v[2] * 9), seed) * .2; return mul(mixc(cBot, cTop, t), j); };
    for (const [a, b, c] of OCT) { const A = P(a), B = P(b), E = P(c), m = [(a[0] + b[0] + c[0]), (a[1] + b[1] + c[1]), (a[2] + b[2] + c[2])];
      tri(d, A, B, E, m, C(a), C(b), C(c), norm(a), norm(b), norm(c)); }
  }
  // one pine tier: a star of drooping branch tips round a centre, darker underneath
  function pineTier(d, x, y, z, r, h, rot, seed, cTop, cBot) {
    const K = 9, apex = [x, y + h, z], ring = [], mid = [];
    for (let k = 0; k < K * 2; k++) {
      const a = k / (K * 2) * 6.28 + rot, out = k % 2 === 0, rr = r * (out ? .95 + h3(k, seed, 1) * .2 : .55 + h3(k, seed, 2) * .1);
      ring.push([x + Math.cos(a) * rr, y - (out ? h * (.12 + h3(k, seed, 3) * .1) : -h * .05), z + Math.sin(a) * rr]);   // tips droop, the notches sit higher
      mid.push([x + Math.cos(a) * rr * .45, y + h * .45, z + Math.sin(a) * rr * .45]);
    }
    const n = ring.length, under = [x, y + h * .12, z];
    for (let k = 0; k < n; k++) {
      const A = ring[k], B = ring[(k + 1) % n], MA = mid[k], MB = mid[(k + 1) % n], jit = .92 + h3(k, seed, 5) * .16;
      const cT = mul(cTop, jit), cM = mul(mixc(cTop, cBot, .45), jit), cB = mul(cBot, jit);
      const o = [A[0] - x, .6, A[2] - z];
      tri(d, MA, MB, apex, o, cM, cM, cT); tri(d, A, B, MB, o, cB, cB, cM); tri(d, A, MB, MA, o, cB, cM, cM);
      tri(d, A, B, under, [0, -1, 0], mul(cBot, .55));
    }
  }
  function cylinder(d, x, y, z, r0, r1, h, col, lean = [0, 0], K = 7) {
    const c = rgb(col);
    for (let k = 0; k < K; k++) { const a0 = k / K * 6.28, a1 = (k + 1) / K * 6.28;
      const p = (a, r, t) => [x + Math.cos(a) * r + lean[0] * t * h, y + t * h, z + Math.sin(a) * r + lean[1] * t * h];
      const A = p(a0, r0, 0), B = p(a1, r0, 0), C = p(a1, r1, 1), E = p(a0, r1, 1), o = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      tri(d, A, B, C, o, mul(c, .8), mul(c, .8), c, o, o, o); tri(d, A, C, E, o, mul(c, .8), c, c, o, o, o); }
  }
  // kind: pine | snowpine | round | poplar. s: size (1 = about 9 m tall for a pine)
  function tree(d, x, y, z, s, kind, k, cols, trunk) {
    const leaf = cols.map(rgb), v = .86 + h3(k, 71, 1) * .28, L = leaf.map(c => mul(c, v)), dark = mul(L[0], .55);
    const rot = h3(k, 74, 1) * 6.28, ln = (h3(k, 73, 1) - .5) * .08, lean = [Math.sin(rot) * ln, Math.cos(rot) * ln];
    if (kind === 'pine' || kind === 'snowpine') {
      const H = (8 + h3(k, 75, 1) * 3) * s, snow = kind === 'snowpine';
      cylinder(d, x, y, z, .38 * s, .16 * s, H * .5, trunk, lean);
      const tiers = 5;
      for (let j = 0; j < tiers; j++) {
        const f = j / tiers, r = (2.7 - 2.2 * f) * s * (.92 + h3(k, j, 2) * .16), hh = (2.3 - 1 * f) * s;
        const ty = y + H * (.18 + f * .7);
        pineTier(d, x + lean[0] * ty * 0, ty, z, r, hh, rot + j * 1.7, k * 13 + j, snow ? mixc(L[2], [.96, .98, 1], .75) : mul(L[2], 1.05), snow ? L[0] : dark);
      }
      pineTier(d, x, y + H * .9, z, .55 * s, 1.5 * s, rot, k * 13 + 9, snow ? [.95, .97, 1] : L[2], L[0]);
    } else if (kind === 'round') {
      const H = (3.2 + h3(k, 75, 1)) * s;
      cylinder(d, x, y, z, .45 * s, .28 * s, H + .6 * s, trunk, lean);
      for (const sb of [-1, 1]) cylinder(d, x + lean[0] * H * .7, y + H * .7, z + lean[1] * H * .7, .2 * s, .1 * s, 1.5 * s, trunk, [Math.cos(rot) * sb * .7, -Math.sin(rot) * sb * .7], 5);
      const cx = x + lean[0] * H, cy = y + H + 1.6 * s, cz = z + lean[1] * H;
      blob(d, cx, cy, cz, 2.5 * s, 2.0 * s, 2.4 * s, k * 3.1, mul(L[2], 1.08), dark);
      for (let j = 0; j < 3; j++) { const a = j / 3 * 6.28 + rot, r = 1.7 * s;
        blob(d, cx + Math.cos(a) * r, cy + (h3(j, k, 6) - .45) * 1.2 * s, cz + Math.sin(a) * r, (1.4 + h3(k, j, 7) * .5) * s, (1.2 + h3(k, j, 8) * .4) * s, (1.4 + h3(k, j, 9) * .5) * s, k * 3.1 + j * 5.3, L[(j + 1) % 3], dark); }
    } else if (kind === 'jungle') {   // a tall rainforest giant: buttress roots, a pale straight trunk, a broad flat crown in layers, vines hanging down
      const H = (11 + h3(k, 75, 1) * 6) * s, tc = mixc(rgb(trunk), [.78, .74, .66], .35), tcs = '#' + tc.map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join('');
      cylinder(d, x, y, z, .62 * s, .4 * s, H, tcs, lean, 8);
      for (let j = 0; j < 4; j++) { const a = rot + j * 1.57, ox = Math.cos(a), oz = Math.sin(a);   // buttress roots: thin fins flaring out at the foot
        for (const sd of [1, -1]) tri(d, [x + ox * .3 * s, y + 3.2 * s, z + oz * .3 * s], [x + ox * 2.2 * s, y - .1, z + oz * 2.2 * s], [x + ox * .3 * s, y - .1, z + oz * .3 * s], [-oz * sd, 0, ox * sd], mul(tc, .8), mul(tc, .7), mul(tc, .75)); }
      const cx = x + lean[0] * H, cy = y + H, cz = z + lean[1] * H;
      blob(d, cx, cy + .6 * s, cz, 3.2 * s, 2.4 * s, 3.1 * s, k * 3.7, mul(L[2], 1.05), dark, .32);   // a big billowing crown of clumps
      for (let j = 0; j < 5; j++) { const a = rot + j * 1.26 + h3(k, j, 2) * .5, rr = (2.6 + h3(j, k, 3) * 1.2) * s;
        blob(d, cx + Math.cos(a) * rr, cy + (h3(k, j, 5) - .3) * 1.6 * s, cz + Math.sin(a) * rr, (1.9 + h3(k, j, 7) * .8) * s, (1.5 + h3(k, j, 8) * .6) * s, (1.9 + h3(k, j, 9) * .8) * s, k * 3.7 + j * 5.3, L[j % 3], dark, .3); }
      for (let j = 0; j < 7; j++) { const a = rot + j * .9 + h3(k, j, 4), rr = (1.8 + h3(j, k, 5) * 2.6) * s, vl = (4 + h3(k, j, 6) * 7) * s;   // lianas hanging from the crown
        cylinder(d, cx + Math.cos(a) * rr, cy - vl - .2 * s, cz + Math.sin(a) * rr, .05 * s, .07 * s, vl + .6 * s, '#3b5f2a', [(h3(j, k, 9) - .5) * .06, 0], 3); }
    } else if (kind === 'fern') {   // a low clump of big leaves (for the forest floor)
      for (let j = 0; j < 7; j++) { const a = rot + j * .9, len = (1.6 + h3(k, j, 8) * 1.2) * s, tip = [x + Math.cos(a) * len, y + .5 * s, z + Math.sin(a) * len];
        tri(d, [x, y + .1, z], [x + Math.cos(a + .25) * len * .55, y + .9 * s, z + Math.sin(a + .25) * len * .55], tip, [0, 1, 0], dark, L[1], L[2]);
        tri(d, [x, y + .1, z], tip, [x + Math.cos(a - .25) * len * .55, y + .9 * s, z + Math.sin(a - .25) * len * .55], [0, 1, 0], dark, L[2], L[1]); }
    } else if (kind === 'kelp') {   // a clump of tall kelp: long ribbons swaying up towards the light, little floats along them
      const n = 4 + (h3(k, 77, 1) * 3 | 0);
      for (let j = 0; j < n; j++) { const a = rot + j * 2.4, r = h3(k, j, 4) * 1.4 * s, H = (10 + h3(k, j, 5) * 14) * s, x0 = x + Math.cos(a) * r, z0 = z + Math.sin(a) * r;
        let px = x0, py = y, pz = z0; const segs = 5;
        for (let q = 0; q < segs; q++) { const sl = H / segs, bend = Math.sin(q * 1.3 + j) * .25, lx = Math.cos(a + 1.6) * bend, lz = Math.sin(a + 1.6) * bend;
          cylinder(d, px, py, pz, (.38 - q * .05) * s, (.33 - q * .05) * s, sl, q % 2 ? '#3f8a3a' : '#4a9a42', [lx, lz], 4);
          px += lx * sl; py += sl; pz += lz * sl;
          if (q % 2 === 0) blob(d, px, py, pz, .35 * s, .35 * s, .35 * s, k + j + q, rgb('#d9b24a'), rgb('#a27a2a'), .15); } }
    } else if (kind === 'coral') {   // branching coral in bright reef colours
      const cc = ['#ff6a5a', '#ff9a3a', '#e85aa8', '#9a6aff', '#ffd23a'][(h3(k, 78, 1) * 5) | 0];
      for (let j = 0; j < 7; j++) { const a = rot + j * 2.1, H = (2 + h3(k, j, 6) * 3) * s, ln = .25 + h3(j, k, 7) * .35;
        cylinder(d, x, y, z, .45 * s, .2 * s, H, cc, [Math.cos(a) * ln, Math.sin(a) * ln], 5);
        const tx = x + Math.cos(a) * ln * H, tz = z + Math.sin(a) * ln * H;
        for (let q = 0; q < 2; q++) { const a2 = a + (q - .5) * 1.4; cylinder(d, tx, y + H, tz, .2 * s, .08 * s, H * .5, cc, [Math.cos(a2) * .5, Math.sin(a2) * .5], 4); blob(d, tx + Math.cos(a2) * .25 * H, y + H * 1.5, tz + Math.sin(a2) * .25 * H, .3 * s, .3 * s, .3 * s, k + j + q, rgb(cc), rgb(cc).map(v => v * .7), .2); } }
    } else if (kind === 'dead') {   // a bare, twisted dead tree: a leaning trunk and crooked branches, no leaves at all
      const H = (6 + h3(k, 75, 1) * 3) * s, tc = trunk, tl = [lean[0] * 3, lean[1] * 3];
      cylinder(d, x, y, z, .45 * s, .18 * s, H, tc, tl, 6);
      for (let j = 0; j < 5; j++) { const f = .45 + j * .11, a = rot + j * 2.3, len = (2.6 - j * .3) * s, bx = x + tl[0] * H * f, by = y + H * f, bz = z + tl[1] * H * f, out = [Math.cos(a) * .8, Math.sin(a) * .8];
        cylinder(d, bx, by, bz, .17 * s, .05 * s, len, tc, out, 4);
        const tx = bx + out[0] * len, ty = by + len, tz = bz + out[1] * len, a2 = a + (h3(k, j, 3) - .5) * 2;
        cylinder(d, tx, ty, tz, .06 * s, .02 * s, len * .6, tc, [Math.cos(a2) * 1.1, Math.sin(a2) * 1.1], 3); }
    } else if (kind === 'blade') {   // a clump of giant grass blades (you're the size of an ant here)
      const n = 5 + (h3(k, 76, 1) * 3 | 0);
      for (let j = 0; j < n; j++) { const a = rot + j * 2.4, r = h3(k, j, 4) * 1.6 * s, H = (9 + h3(k, j, 5) * 9) * s, ln = .12 + h3(j, k, 6) * .18;
        cylinder(d, x + Math.cos(a) * r, y, z + Math.sin(a) * r, .55 * s, .03 * s, H, '#' + L[j % 3].map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join(''), [Math.cos(a) * ln, Math.sin(a) * ln], 3); }
    } else if (kind === 'poplar') {
      const H = (6 + h3(k, 75, 1) * 2) * s;
      cylinder(d, x, y, z, .35 * s, .2 * s, H * .5, trunk, lean);
      blob(d, x, y + H * .58, z, 1.5 * s, H * .42, 1.45 * s, k * 2.3, mul(L[2], 1.05), dark, .22);
      blob(d, x + .5 * s, y + H * .42, z + .3 * s, 1.2 * s, H * .25, 1.2 * s, k * 2.3 + 4, L[1], dark, .25);
    }
  }
  return { island, spike, tree, blob, fbm };
})();
