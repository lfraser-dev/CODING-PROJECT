'use strict';
// Boss art, take two: bigger, layered, lit. Every boss gets a backlight aura, a ground shadow,
// gradient-shaded hulls with rim light, glowing eyes and lots of grim ornament.

// ---------- helpers ----------
function gfill(ctx, pts, stops, x0, y0, x1, y1, o = {}) {
  pathPts(ctx, pts, o.seed || 1, o.j === undefined ? 0.7 : o.j, !!o.smooth);
  if (ART.flash) ctx.fillStyle = ART.flashCol;
  else { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; }
  ctx.fill();
  if (o.rim && !ART.flash) { ctx.save(); ctx.clip(); ctx.translate(o.rdx || 3, o.rdy || 3); pathPts(ctx, pts, o.seed || 1, o.j === undefined ? 0.7 : o.j, !!o.smooth); ctx.lineWidth = o.rw || 5; ctx.strokeStyle = o.rim; ctx.stroke(); ctx.restore(); pathPts(ctx, pts, o.seed || 1, o.j === undefined ? 0.7 : o.j, !!o.smooth); }
  if (o.lw !== 0) { ctx.lineWidth = o.lw || 3.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function bossShadow(ctx, x, y, w, a = 0.45) { if (typeof BFX !== 'undefined' && BFX.sink) { bfxCapture('shadow', x, y, w, null, a); return; } ctx.save(); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
function aura(ctx, x, y, r, col, a = 1) { if (ART.flash) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r, col, a); ctx.restore(); }
function eyeGlow(ctx, x, y, r, col = '#ff3a1a', core = '#fff2c0') {
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 4, col, 0.9); ctx.restore(); }
  circ(ctx, x, y, r, col, 2); circ(ctx, x + r * 0.2, y - r * 0.2, r * 0.45, core, 0);
}
function rivet(ctx, x, y, r = 2.6) { circ(ctx, x, y, r, '#c9b48a', 1.4); }
function seal(ctx, x, y, s, t, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sw = Math.sin(t * 2.2 + seed) * 0.12;
  for (const [dx, len] of [[-4, 30], [3, 24]]) { ctx.save(); ctx.translate(dx, 4); ctx.rotate(sw + dx * 0.02); cel(ctx, [[-3, 0], [3, 0], [3.5, len], [0, len - 4], [-3.5, len]], C.parch, C.parchS, { seed: seed + dx, lw: 1.8, j: 0.3 }); for (let k = 6; k < len - 6; k += 5) line(ctx, [[-1.8, k], [1.8, k]], 1, 'rgba(60,30,10,0.7)', seed + k, 0.2); ctx.restore(); }
  cel(ctx, ePts(0, 0, 8, 8, 9), '#b3261e', '#6a120c', { seed, smooth: true, lw: 2.2 });
  drawGooseSkull(ctx, -1, 0, 0.32, '#e8b0a0', '#e8b0a0');
  ctx.restore();
}
function chainLine(ctx, x0, y0, x1, y1, sag, seed, col = '#7a7f88') {
  const n = Math.max(3, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 9));
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag; ctx.beginPath(); ctx.ellipse(x, y, i % 2 ? 4.5 : 2.2, i % 2 ? 2.2 : 4.5, Math.atan2(y1 - y0, x1 - x0), 0, TAU); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = colr(col); ctx.stroke(); }
}
// cloth hanging from a top edge, with a torn, swaying hem
function tatters(ctx, x0, x1, y0, len, base, shade, seed, t, o = {}) {
  const n = o.n || 8, pts = [[x0, y0], [x1, y0]];
  for (let i = n; i >= 0; i--) { const u = i / n, x = x0 + (x1 - x0) * u, l = len * (0.78 + Math.abs(hash(seed + i)) * 0.32), sw = Math.sin(t * (o.spd || 2.4) + u * 3 + seed) * (o.sway || 5) * u; pts.push([x + sw + (i % 2 ? 3 : -3), y0 + l * (i % 2 ? 1 : 0.86)]); }
  cel(ctx, pts, base, shade, { seed, lw: o.lw || 3.4, j: 0.8, dx: o.dx, dy: o.dy });
}
function spikeRow(ctx, pts, len, col, shade, seed, lw = 2.2) {
  for (let i = 0; i < pts.length; i++) { const [x, y, a] = pts[i], w = len * 0.3; cel(ctx, [[x - Math.sin(a) * w, y + Math.cos(a) * w], [x + Math.cos(a) * len, y + Math.sin(a) * len], [x + Math.sin(a) * w, y - Math.cos(a) * w]], col, shade, { seed: seed + i, lw, j: 0.2 }); }
}
function horn(ctx, x, y, s, a, base = C.bone, shade = C.boneS, seed = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  cel(ctx, [[-6, 4], [-2, -10], [6, -22], [20, -30], [34, -30], [24, -24], [14, -14], [8, 0], [6, 6]], base, shade, { seed, lw: 2.6 / s, j: 0.3, smooth: true });
  for (let i = 0; i < 4; i++) line(ctx, [[-2 + i * 6, -6 - i * 6], [4 + i * 7, -2 - i * 6]], 1.4 / s, 'rgba(60,40,20,0.6)', seed + i, 0.2);
  ctx.restore();
}
function cleaverBlade(ctx, s, seed, hot, t) {
  ctx.save(); ctx.scale(s, s);
  cel(ctx, [[-14, -4], [10, -4], [10, 4], [-14, 4]], '#3a2418', '#1e120a', { seed: seed + 1, lw: 2.6, j: 0.3 });
  for (const x of [-10, -4, 2]) line(ctx, [[x, -4], [x + 3, 4]], 1.6, 'rgba(200,170,120,0.6)', seed + x, 0.1);
  cel(ctx, [[8, -8], [14, -8], [14, 8], [8, 8]], C.gold, C.goldS, { seed: seed + 2, lw: 2.2, j: 0.2 });
  const bl = [[14, -10], [60, -14], [74, -10], [78, 2], [74, 26], [66, 30], [40, 28], [30, 26], [24, 30], [14, 22]];
  gfill(ctx, bl, hot ? ['#ffe0a0', '#ff8a3a', '#7a1a08'] : ['#e8ecf2', '#9aa2ae', '#4a505a'], 0, -14, 0, 30, { seed: seed + 3, lw: 3, j: 0.4 });
  if (!ART.flash) {
    line(ctx, [[72, -6], [76, 6], [72, 24], [64, 28]], 3, hot ? '#fff2c0' : '#ffffff', seed + 4, 0.3);
    ctx.fillStyle = hot ? 'rgba(255,240,180,0.9)' : 'rgba(120,10,6,0.8)'; ctx.beginPath(); ctx.ellipse(56, 18, 7, 3, 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(66, 6, 4, 2, 0.5, 0, TAU); ctx.fill();
  }
  circ(ctx, 26, -2, 4.5, '#1a1214', 2);
  drawSigil(ctx, 44, 8, 0.65, hot ? '#fff2c0' : '#b3261e', 1.6);
  if (hot && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 50, 8, 46, 'rgba(255,120,40,0.45)'); ctx.restore(); }
  ctx.restore();
}

// ---------- Abbess Swanhilde / Sister Ignatia (and the Cleaver Sisters) ----------
function drawAbbess(ctx, b) {
  const t = b.t, f = b.face, fire = !!b.fire, pose = b.state === 'intro' ? (b.st > 1.4 ? 'idle' : 'windup') : b.pose || 'idle';
  const R = fire ? ['#8a2410', '#3a0a04', '#ff6a2a'] : ['#2a2230', '#0e0a12', '#7a2030'];
  const walk = pose === 'walk' && Math.abs(b.vx) > 20, ph = t * 9;
  const bob = walk ? Math.abs(Math.sin(ph)) * -3 : Math.sin(t * 2) * 1.2;
  const crouch = pose === 'windup' ? 0.93 : pose === 'recover' ? 0.95 : 1;
  const lean = pose === 'lunge' ? 0.22 : pose === 'windup' ? -0.1 : walk ? 0.06 : 0;
  const X = b.x + b.w / 2, Y = b.y + b.h;
  if (b.onGround !== false) bossShadow(ctx, X, b.A.floorY - 2, 56);
  aura(ctx, X, Y - 70, 150, fire ? 'rgba(255,110,40,0.35)' : 'rgba(160,30,50,0.28)');
  const S = b.h / 104; ctx.save(); ctx.translate(X, Y); ctx.scale(f * S, crouch * S); ctx.rotate(lean); ctx.translate(0, bob);
  ART.flash = b.flash > 0;
  // arm angles per pose
  const front = { idle: 1.05 + Math.sin(t * 2) * 0.05, walk: 0.95 + Math.sin(ph) * 0.15, windup: -2.5, lunge: 0.55, recover: 0.9 }[pose] ?? 1.05;
  const back = { idle: 1.75, walk: 1.7 - Math.sin(ph) * 0.15, windup: -2.0, lunge: 1.2, recover: 1.8 }[pose] ?? 1.75;
  // back arm + cleaver (behind body)
  ctx.save(); ctx.translate(-12, -88); ctx.rotate(back);
  limb(ctx, [[0, 0], [16, 4], [30, 0]], 9, R[1], 81);
  ctx.translate(32, 0); cleaverBlade(ctx, 0.8, 700, fire, t);
  ctx.restore();
  // veil streaming behind
  tatters(ctx, -20, -4, -128, 70, '#141016', '#060406', 720, t, { n: 4, sway: 8, lw: 3 });
  // habit
  const hem = (i) => Math.sin(t * 3 + i) * (walk ? 5 : 2);
  gfill(ctx, [[-24, -96], [22, -96], [32, -60], [42, -20], [48 + hem(1), 0], [30, -6], [18, 2 + hem(2)], [4, -5], [-10, 2 + hem(3)], [-24, -5], [-40 + hem(4), 0], [-36, -30], [-30, -66]], [R[0], R[0], R[1]], 0, -96, 0, 0, { seed: 721, lw: 4, rim: fire ? 'rgba(255,200,120,0.7)' : 'rgba(200,120,160,0.45)', rdx: -4 });
  // red lining flashes at the slit
  cel(ctx, [[14, -40], [22, -40], [30, -2], [20, 0]], fire ? '#ffb040' : '#8a1a20', fire ? '#c04010' : '#4a0a10', { seed: 722, lw: 2.4, j: 0.4 });
  // white tabard with the goose skull
  cel(ctx, [[-10, -92], [12, -92], [14, -24], [2, -14], [-10, -24]], '#efe7d4', '#b9ad92', { seed: 723, lw: 2.8 });
  line(ctx, [[-10, -92], [-10, -24], [2, -14], [14, -24], [12, -92]], 2.2, colr(C.gold), 724, 0.3);
  drawSigil(ctx, 1, -62, 1.05, fire ? '#d04010' : '#b3261e', 2.6);
  // gold hem trim
  line(ctx, [[-38, -4], [-24, -6], [-10, 0], [4, -6], [18, 0], [30, -6], [46, -2]], 3, colr(C.gold), 725, 0.6);
  // feet
  for (const s of [-1, 1]) { const fx = s * 12 + (walk ? Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 10 : 0); shp(ctx, [[fx - 8, -2], [fx + 12, -3], [fx + 20, 1], [fx - 10, 2]], C.beak, { seed: 726 + s, lw: 2.4, j: 0.3 }); }
  // belt, censer, seals
  line(ctx, [[-28, -52], [-6, -48], [24, -52]], 5, colr('#3a2a1e'), 727, 0.4);
  cel(ctx, ePts(-2, -49, 6, 5, 7), C.gold, C.goldS, { seed: 728, smooth: true, lw: 2.2 });
  const cs = Math.sin(t * 2.6) * 0.4;
  chainLine(ctx, -22, -50, -22 + Math.sin(cs) * 26, -50 + Math.cos(cs) * 26, 2, 729);
  ctx.save(); ctx.translate(-22 + Math.sin(cs) * 30, -50 + Math.cos(cs) * 30);
  cel(ctx, ePts(0, 0, 8, 9, 8), C.brass, C.brassS, { seed: 730, smooth: true, lw: 2.4 }); circ(ctx, 0, 0, 3, fire ? '#ffd36a' : '#e080ff', 0);
  ctx.restore();
  seal(ctx, 20, -48, 0.7, t, 731);
  // breastplate + spiked pauldrons
  gfill(ctx, [[-22, -100], [20, -100], [24, -82], [10, -70], [-14, -70], [-26, -82]], ['#c9ced6', '#7a808a', '#3e434c'], 0, -100, 0, -70, { seed: 732, lw: 3.4 });
  for (const s of [-1, 1]) { line(ctx, [[0, -94], [s * 14, -88], [s * 20, -80]], 2.4, colr(C.gold), 733 + s, 0.3); }
  drawGooseSkull(ctx, 0, -86, 0.55, C.gold, C.goldS);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 22, -96);
    gfill(ctx, ePts(0, 0, 13, 10, 9), ['#d4d8de', '#6a707a'], 0, -10, 0, 10, { seed: 735 + s, smooth: true, lw: 3 });
    spikeRow(ctx, [[-6, -6, -1.9], [2, -9, -1.5], [9, -6, -1.1]], 12, '#d9dee6', C.steelS, 737 + s * 5, 1.8);
    ctx.restore();
  }
  // neck + head
  const hx = 20 + (pose === 'lunge' ? 10 : 0), hy = -134 + (pose === 'windup' ? 4 : 0);
  limb(ctx, [[2, -100], [14, -112], [8, -124], [hx - 4, hy + 4]], 12, '#f0ebe0', 740);
  shp(ctx, [[-8, -104], [-4, -112], [0, -105], [4, -113], [8, -105], [12, -112], [16, -103], [4, -98]], '#efe7d4', { seed: 741, lw: 2.4, j: 0.5 });
  // wimple + black veil hood
  cel(ctx, [[hx - 22, hy + 10], [hx - 20, hy - 12], [hx - 8, hy - 22], [hx + 8, hy - 20], [hx + 10, hy - 6], [hx - 2, hy + 16], [hx - 16, hy + 20]], '#141016', '#060406', { seed: 742, lw: 3 });
  cel(ctx, [[hx - 12, hy + 8], [hx - 11, hy - 8], [hx - 2, hy - 15], [hx + 9, hy - 12], [hx + 12, hy], [hx + 4, hy + 10]], '#f4efe2', '#b9b1a0', { seed: 743, lw: 2.6, smooth: true });
  // beak (open when attacking)
  const open = pose === 'windup' || pose === 'lunge';
  if (open) { shp(ctx, [[hx + 8, hy - 1], [hx + 30, hy + 6], [hx + 26, hy + 10], [hx + 8, hy + 5]], '#4a0a08', { lw: 0, seed: 744 }); cel(ctx, [[hx + 6, hy - 6], [hx + 34, hy - 8], [hx + 36, hy - 3], [hx + 8, hy]], '#e0582a', '#8a2a10', { seed: 745, lw: 2.6, j: 0.3 }); cel(ctx, [[hx + 6, hy + 2], [hx + 28, hy + 10], [hx + 26, hy + 13], [hx + 6, hy + 7]], '#e0582a', '#8a2a10', { seed: 746, lw: 2.6, j: 0.3 }); }
  else { cel(ctx, [[hx + 6, hy - 6], [hx + 32, hy - 2], [hx + 36, hy + 2], [hx + 30, hy + 5], [hx + 6, hy + 4]], '#e0582a', '#8a2a10', { seed: 745, lw: 2.6, j: 0.3 }); line(ctx, [[hx + 9, hy + 0.5], [hx + 31, hy + 1.6]], 1.4, INK, 747, 0.15); }
  cel(ctx, ePts(hx + 7, hy - 5, 4, 3.5, 7), INK, INK, { seed: 748, smooth: true, lw: 0 });
  eyeGlow(ctx, hx + 2, hy - 3, 3.4, fire ? '#ff9a2a' : '#ff2a1a');
  line(ctx, [[hx - 6, hy - 10], [hx + 8, hy - 6]], 3.4, INK, 749, 0.2);
  // crown: a circlet of blades (a brazier for Ignatia)
  cel(ctx, [[hx - 14, hy - 16], [hx + 8, hy - 20], [hx + 9, hy - 25], [hx - 14, hy - 22]], C.gold, C.goldS, { seed: 750, lw: 2.4, j: 0.2 });
  for (let i = 0; i < 5; i++) { const x = hx - 12 + i * 5; cel(ctx, [[x - 2.5, hy - 22 - i * 0.6], [x + 2.5, hy - 22 - i * 0.6], [x + 0.5, hy - 36 - (i === 2 ? 8 : i % 2 ? 2 : 5)]], fire ? '#ffe0a0' : '#d9dee6', fire ? '#ff8a3a' : C.steelS, { seed: 751 + i, lw: 1.8, j: 0.2 }); }
  if (fire && !ART.flash) for (let i = 0; i < 3; i++) { const fl = 10 + Math.sin(t * 14 + i * 2) * 4; star(ctx, hx - 8 + i * 8, hy - 38 - fl * 0.3, fl * 0.5, fl * 0.2, 5, t * 6 + i, i === 1 ? '#fff2a0' : '#ff8a2a'); }
  // front arm + the great cleaver
  ctx.save(); ctx.translate(10, -90); ctx.rotate(front);
  limb(ctx, [[0, 0], [18, 3], [32, 0]], 10, R[0], 760);
  cel(ctx, ePts(4, 0, 10, 8, 8), '#c9ced6', '#5a606a', { seed: 761, smooth: true, lw: 2.6 });
  ctx.translate(34, 0); cleaverBlade(ctx, 1.12, 770, fire, t);
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (fire && !ART.flash) aura(ctx, X, Y - 10, 70, 'rgba(255,120,30,0.3)');
  if (b.state === 'stagger') stunStars(ctx, X, b.y - 40, t);
}

// ---------- the Coo-ttle Walker (and Mk. II) ----------
function drawWalker(ctx, b) {
  const f = b.face, t = b.t, mk2 = !!b.mk2;
  const P = b.mk3 ? ['#ece4d2', '#b0a690', '#5a5040'] : mk2 ? ['#e0b850', '#a07a28', '#5a3e10'] : ['#9a6040', '#6a3e24', '#3a2012'];
  const X = b.x + b.w / 2, Y = b.y + b.h;
  const mv = Math.abs(b.vx) > 10, ph = b.walkPh || 0;
  const lift = b.state === 'stomp' ? (b.st > 0.4 ? clamp((0.9 - b.st) / 0.4, 0, 1) : 0) : 0;
  const bob = mv ? Math.abs(Math.sin(ph)) * -6 : Math.sin(t * 3) * 1.5;
  bossShadow(ctx, X, b.A.floorY - 2, 120);
  aura(ctx, X, Y - 150, 200, mk2 ? 'rgba(255,200,80,0.22)' : 'rgba(255,120,40,0.18)');
  ctx.save(); ctx.translate(X, Y); ctx.scale(f, 1);
  ART.flash = b.flash > 0;
  const tilt = -lift * 0.08;
  // banner pole at the back
  ctx.save(); ctx.translate(-70, -200 + bob); ctx.rotate(tilt - 0.08);
  line(ctx, [[0, 0], [0, -110]], 6, colr('#2a2022'), 780, 0.2);
  tatters(ctx, 0, -48, -104, 92, '#8a1a14', '#4a0a08', 781, t, { n: 5, sway: 10, spd: 3 });
  drawSigil(ctx, -24, -70, 1.4, '#e8c060', 3);
  cel(ctx, [[-6, -116], [6, -116], [0, -132]], C.gold, C.goldS, { seed: 782, lw: 2.2 });
  ctx.restore();
  // legs
  const leg = (side, far) => {
    const off = far ? Math.PI : 0;
    const sw = mv ? Math.sin(ph + off) : 0, up = mv ? Math.max(0, Math.cos(ph + off)) * 22 : 0;
    const stompUp = !far ? lift * 60 : 0;
    const hx = side * 34, hy = -118 + bob, fx = side * 40 + sw * 24 + (stompUp ? 20 : 0), fy = -up - stompUp;
    const kx = (hx + fx) / 2 + 34, ky = (hy + fy) / 2 - 18, ax = fx - 14, ay = fy - 30;
    const cA = far ? P[1] : P[0], cB = far ? P[2] : P[1];
    limb(ctx, [[hx, hy], [kx, ky]], 24, cA, 790 + side);
    limb(ctx, [[kx, ky], [ax, ay]], 18, cB, 792 + side);
    line(ctx, [[hx + 10, hy + 4], [ax + 8, ay - 6]], 4, colr('#c9ced6'), 793 + side, 0.2); // hydraulic piston
    line(ctx, [[hx + 10, hy + 4], [ax + 8, ay - 6]], 1.4, INK, 794 + side, 0.2);
    gfill(ctx, [[hx - 20, hy - 14], [hx + 22, hy - 16], [kx + 14, ky - 6], [kx - 4, ky + 10]], [P[0], P[2]], hx, hy - 14, kx, ky + 10, { seed: 795 + side, lw: 3.4 });
    cel(ctx, ePts(kx, ky, 15, 15, 10), '#6b6e78', '#34363e', { seed: 796 + side, smooth: true, lw: 3.2 });
    circ(ctx, kx, ky, 5, C.brass, 2);
    // ankle + clawed foot
    cel(ctx, ePts(ax, ay, 10, 10, 8), '#4a4a52', '#2a2a30', { seed: 797 + side, smooth: true, lw: 2.8 });
    gfill(ctx, [[ax - 30, fy], [ax - 22, ay + 10], [ax + 24, ay + 8], [ax + 44, fy - 4], [ax + 52, fy + 2], [ax + 30, fy + 2]], ['#5a5a64', '#2a2a30'], 0, ay, 0, fy, { seed: 798 + side, lw: 3 });
    for (let k = 0; k < 3; k++) cel(ctx, [[ax + 30 + k * 8, fy - 6], [ax + 40 + k * 8, fy - 8], [ax + 50 + k * 8, fy + 2], [ax + 34 + k * 8, fy + 2]], '#d9dee6', C.steelS, { seed: 799 + k + side, lw: 2, j: 0.3 });
  };
  ctx.save(); ctx.rotate(tilt);
  leg(-1, true);
  // missile pod (Mk II, or any walker in its second phase)
  if (mk2 || b.phase >= 2) {
    ctx.save(); ctx.translate(-50, -226 + bob);
    gfill(ctx, [[-30, -8], [24, -10], [28, 26], [-30, 28]], ['#5a5a64', '#2a2a30'], 0, -10, 0, 28, { seed: 800, lw: 3 });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -20 + c * 16, y = 2 + r * 12, live = b.state !== 'missiles' || (r * 3 + c) < (b.mLeft || 0) + 2; circ(ctx, x, y, 5.5, '#140e0b', 2); if (live) circ(ctx, x, y, 3.6, '#c42a20', 0); }
    ctx.restore();
  }
  // smokestacks
  for (const [sx, sh] of [[-62, 46], [-40, 36]]) {
    gfill(ctx, [[sx - 8, -200 + bob], [sx + 8, -200 + bob], [sx + 10, -200 - sh + bob], [sx - 10, -200 - sh + bob]], ['#4a4a52', '#1a1a20'], sx - 10, 0, sx + 10, 0, { seed: 810 + sx, lw: 3 });
    cel(ctx, [[sx - 13, -204 - sh + bob], [sx + 13, -204 - sh + bob], [sx + 13, -196 - sh + bob], [sx - 13, -196 - sh + bob]], C.brass, C.brassS, { seed: 811 + sx, lw: 2.4, j: 0.2 });
    if (!ART.flash) for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i * 0.25 + sx * 0.01) % 1; ctx.save(); ctx.globalAlpha = 0.5 * (1 - k); circ(ctx, sx - k * 30, -210 - sh - k * 70 + bob, 8 + k * 16, '#5a5048', 0); ctx.restore(); }
  }
  // hull
  const H = [[-96, -186], [-74, -214], [30, -218], [72, -200], [100, -168], [104, -132], [82, -106], [-70, -104], [-100, -128]].map(([x, y]) => [x, y + bob]);
  gfill(ctx, H, [lighten(P[0]) || P[0], P[0], P[1], P[2]], 0, -218 + bob, 0, -104 + bob, { seed: 820, lw: 5, rim: 'rgba(255,220,160,0.5)', rdx: 4, rdy: 4, rw: 6 });
  // armour plate seams, rivets, hazard band
  line(ctx, [[-98, -150 + bob], [102, -152 + bob]], 3, INK, 821, 0.4);
  line(ctx, [[-20, -214 + bob], [-24, -106 + bob]], 2.4, 'rgba(20,14,11,0.7)', 822, 0.4);
  for (let i = 0; i < 9; i++) rivet(ctx, -86 + i * 22, -160 + bob);
  for (let i = 0; i < 6; i++) rivet(ctx, -60 + i * 22, -208 + bob, 2.2);
  ctx.save(); pathPts(ctx, H, 820, 0.7, false); ctx.clip();
  ctx.beginPath(); ctx.rect(-110, -150 + bob, 230, 16); ctx.clip();
  for (let i = -6; i < 14; i++) { ctx.beginPath(); ctx.moveTo(-110 + i * 18, -134 + bob); ctx.lineTo(-98 + i * 18, -150 + bob); ctx.lineTo(-89 + i * 18, -150 + bob); ctx.lineTo(-101 + i * 18, -134 + bob); ctx.fillStyle = colr(i % 2 ? '#1a1410' : '#e8b630'); ctx.fill(); }
  ctx.restore();
  // rust streaks
  if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { const x = -80 + i * 30 + hash(i) * 8; ctx.fillStyle = '#4a1a08'; ctx.fillRect(x, -132 + bob, 3, 20 + Math.abs(hash(i + 4)) * 14); } ctx.restore(); }
  // furnace grate
  const fg = 0.6 + Math.sin(t * 6) * 0.25;
  cel(ctx, [[-90, -146 + bob], [-56, -146 + bob], [-56, -112 + bob], [-90, -112 + bob]], '#1a1214', '#0a0606', { seed: 823, lw: 3 });
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, -73, -129 + bob, 46, `rgba(255,120,30,${fg})`); ctx.restore(); }
  for (let i = 0; i < 4; i++) line(ctx, [[-86 + i * 9, -144 + bob], [-86 + i * 9, -114 + bob]], 3, colr('#3a3436'), 824 + i, 0.1);
  // trophy skulls on chains
  for (let i = 0; i < 3; i++) { const x = -40 + i * 26, sw = Math.sin(t * 3 + i) * 3; chainLine(ctx, x, -106 + bob, x + sw, -86 + bob, 1, 830 + i); drawGooseSkull(ctx, x + sw, -80 + bob, 0.7, C.bone, C.boneS); }
  seal(ctx, 46, -120 + bob, 0.8, t, 835);
  // heretic sigil plate
  drawSigil(ctx, -46, -180 + bob, 1.6, mk2 ? '#7a1a08' : '#e8c060', 3.4);
  // cockpit porthole with the pilot
  const cx0 = 8, cy0 = -176 + bob;
  circ(ctx, cx0, cy0, 28, '#1a1416', 5);
  ctx.save(); ctx.beginPath(); ctx.arc(cx0, cy0, 25, 0, TAU); ctx.clip();
  ctx.fillStyle = colr('#2a3a44'); ctx.fillRect(cx0 - 30, cy0 - 30, 60, 60);
  cel(ctx, ePts(cx0 - 2, cy0 + 8, 17, 16, 9), C.pig, C.pigS, { seed: 840, smooth: true });
  for (const ex of [-8, 6]) { circ(ctx, cx0 + ex, cy0 + 2, 6, '#6a5a48', 2.4); circ(ctx, cx0 + ex, cy0 + 2, 3.5, '#ff9a3a', 0); }
  line(ctx, [[cx0 - 16, cy0 + 2], [cx0 + 16, cy0 + 2]], 2.4, INK, 841, 0.2);
  shp(ctx, [[cx0 + 10, cy0 + 12], [cx0 + 22, cy0 + 15], [cx0 + 10, cy0 + 18]], '#3a3436', { lw: 2, j: 0.2 });
  if (!ART.flash) { ctx.fillStyle = 'rgba(200,240,255,0.25)'; ctx.beginPath(); ctx.ellipse(cx0 - 8, cy0 - 10, 14, 6, -0.6, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx0, cy0, 28, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = colr(C.brass); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; rivet(ctx, cx0 + Math.cos(a) * 28, cy0 + Math.sin(a) * 28, 2.2); }
  // headlamps
  eyeGlow(ctx, 92, -150 + bob, 5, '#ff2a1a'); eyeGlow(ctx, 96, -132 + bob, 4, '#ff2a1a');
  // aim
  let aa = b.state === 'intro' ? (f < 0 ? Math.PI + 0.6 : -0.6) : b.aimA || 0; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); aa = clamp(aa, -0.9, 0.9);
  // gatling under the chin
  ctx.save(); ctx.translate(20, -108 + bob); ctx.rotate(b.state === 'gatling' ? aa : 0.3);
  gfill(ctx, [[-12, -14], [26, -14], [30, 14], [-12, 14]], ['#6b6e78', '#2a2a30'], 0, -14, 0, 14, { seed: 850, lw: 3 });
  ctx.save(); ctx.beginPath(); ctx.rect(28, -13, 54, 26); ctx.clip();
  for (let i = -1; i < 5; i++) { const y = -12 + ((i * 6 + (b.spin || 0) * 50) % 24 + 24) % 24; ctx.fillStyle = colr(i % 2 ? '#c9ced6' : '#6b6e78'); ctx.fillRect(28, y, 52, 4.4); ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.strokeRect(28, y, 52, 4.4); }
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(28, -13, 52, 26);
  cel(ctx, [[78, -15], [86, -15], [86, 15], [78, 15]], C.brass, C.brassS, { seed: 851, lw: 2.4, j: 0.2 });
  if (b.gmuzzle > 0) { star(ctx, 96, 0, 22, 7, 7, ART.boil, '#ffd36a'); star(ctx, 94, 0, 10, 4, 6, ART.boil + 1, '#fff'); }
  ctx.restore();
  // shoulder cannon
  ctx.save(); ctx.translate(64, -172 + bob); ctx.rotate(aa);
  gfill(ctx, ePts(0, 0, 22, 20, 10), ['#7a808a', '#2a2a30'], 0, -20, 0, 20, { seed: 860, smooth: true, lw: 3.4 });
  gfill(ctx, [[0, -15], [70, -13], [70, 13], [0, 15]], ['#5a5a64', '#34363e', '#1a1a20'], 0, -15, 0, 15, { seed: 861, lw: 3.4 });
  for (const x of [20, 44]) cel(ctx, [[x, -16], [x + 7, -16], [x + 7, 16], [x, 16]], C.brass, C.brassS, { seed: 862 + x, lw: 2.2, j: 0.2 });
  cel(ctx, [[68, -20], [92, -18], [92, 18], [68, 20]], '#4a4a52', '#22222a', { seed: 864, lw: 3.2 });
  for (const y of [-12, 0, 12]) { ctx.fillStyle = INK; ctx.fillRect(74, y - 2, 14, 4); }
  ctx.beginPath(); ctx.ellipse(92, 0, 4, 12, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  drawGooseSkull(ctx, 34, -2, 0.55, C.bone, C.boneS);
  if (b.muzzle > 0) { star(ctx, 110, 0, 46, 14, 9, ART.boil, '#ffd36a'); star(ctx, 106, 0, 22, 8, 7, ART.boil + 1, '#fff'); }
  ctx.restore();
  leg(1, false);
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, X, b.y - 40, t);
}

// ---------- Lord Cygnar, the Black Swan ----------
function featherShape(ctx, len, w, seed, cols, rim) {
  const pts = [[0, -w * 0.5], [len * 0.4, -w * 0.62], [len * 0.85, -w * 0.4], [len, 0], [len * 0.84, w * 0.36], [len * 0.4, w * 0.52], [0, w * 0.45]];
  gfill(ctx, pts, cols, 0, 0, len, 0, { seed, lw: 2.4, j: 0.5, rim, rdx: 0, rdy: 2, rw: 3 });
  line(ctx, [[2, 0], [len * 0.9, 0]], 1.2, 'rgba(10,6,12,0.8)', seed + 1, 0.2);
}
const WING_PAL = {
  black: { n: ['#4a3a58', '#2a1e34', '#0c0810'], f: ['#2e2238', '#180f20', '#08050a'], rn: 'rgba(220,140,255,0.55)', rf: 'rgba(160,90,200,0.35)', cn: ['#5a4868', '#2a1e34'], cf: ['#3a2c46', '#1a1222'], kn: '#3e3050', kf: '#261a30' },
  crow: { n: ['#3a3236', '#1a1416', '#060404'], f: ['#241e22', '#100c0e', '#040202'], rn: 'rgba(255,110,80,0.6)', rf: 'rgba(200,70,50,0.4)', cn: ['#4a3e42', '#1a1416'], cf: ['#2e2628', '#120e10'], kn: '#2e2628', kf: '#1a1416' },
  gold: { n: ['#ffffff', '#f0e6d0', '#b8a888'], f: ['#e8dcc4', '#c8b898', '#8a7a5e'], rn: 'rgba(255,220,120,0.8)', rf: 'rgba(255,200,100,0.5)', cn: ['#fff0b0', '#c89a3a'], cf: ['#e0c070', '#8c6a1e'], kn: '#f4e8d0', kf: '#d0c0a0' },
};
function swanWing(ctx, ang, spread, near, seed, t, palKey = 'black') {
  // shoulder at origin; wing extends to -x (behind) and upward with ang
  ctx.save(); ctx.rotate(ang);
  const W = WING_PAL[palKey];
  const cols = near ? W.n : W.f;
  const rim = near ? W.rn : W.rf;
  // primaries fan from the wrist
  const wx = -120, wy = -60;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + 0.55 - i * (0.16 + spread * 0.05), len = 150 - Math.abs(i - 2) * 9;
    ctx.save(); ctx.translate(wx + i * 9, wy + i * 7); ctx.rotate(a); featherShape(ctx, len, 22, seed + i * 3, cols, rim); ctx.restore();
  }
  // secondaries along the forearm
  for (let i = 0; i < 7; i++) {
    const u = i / 6, x = wx + (0 - wx) * u * 0.9, y = wy + (0 - wy) * u * 0.9;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI * 0.62 - u * 0.25); featherShape(ctx, 96 - u * 30, 22, seed + 40 + i * 3, cols, rim); ctx.restore();
  }
  // leading edge / coverts
  gfill(ctx, [[10, 10], [-20, -26], [-70, -56], [-126, -74], [-142, -60], [-110, -40], [-60, -14], [-20, 14]], near ? W.cn : W.cf, 0, -74, 0, 14, { seed: seed + 80, lw: 3.4, rim, rdx: 0, rdy: 3 });
  for (let i = 0; i < 6; i++) { const x = -24 - i * 18, y = -18 - i * 9; cel(ctx, [[x, y], [x - 16, y + 4], [x - 10, y + 18], [x + 6, y + 12]], near ? W.kn : W.kf, cols[2], { seed: seed + 90 + i, lw: 2, j: 0.4 }); }
  // bone spurs on the wrist
  spikeRow(ctx, [[-128, -72, -2.2], [-112, -66, -1.9]], 20, C.bone, C.boneS, seed + 99, 2);
  ctx.restore();
}
function drawBlackSwan(ctx, b) {
  const f = b.face, t = b.t;
  const dive = b.state === 'dive' || b.state === 'diveWind', hymn = b.state === 'hymn' || b.state === 'intro';
  const flap = dive ? 0 : Math.sin(t * 5);
  aura(ctx, b.x, b.y, 260, 'rgba(170,60,230,0.32)');
  aura(ctx, b.x, b.y - 40, 120, 'rgba(255,40,60,0.18)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1);
  if (dive) ctx.rotate(0.35);
  ART.flash = b.flash > 0;
  // trailing wisps
  if (!ART.flash) for (let i = 0; i < 6; i++) { const k = (t * 1.2 + i / 6) % 1; ctx.save(); ctx.globalAlpha = 0.35 * (1 - k); circ(ctx, -60 - k * 140, 20 + Math.sin(i * 2 + t * 3) * 20, 10 + k * 18, '#3a1a4a', 0); ctx.restore(); }
  // far wing
  ctx.save(); ctx.translate(-6, -30); swanWing(ctx, dive ? -0.05 : 0.6 + flap * 0.4, 1, false, 860, t); ctx.restore();
  // tail
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-70, 8); ctx.rotate(Math.PI - 0.4 + i * 0.16); featherShape(ctx, 64 - Math.abs(i - 2) * 8, 18, 880 + i, ['#3a2c46', '#120c18'], 'rgba(200,120,240,0.4)'); ctx.restore(); }
  // trailing feet
  for (const s of [0, 1]) { const fx = -30 + s * 16, fy = 46; limb(ctx, [[fx + 10, 30], [fx, fy], [fx - 14, fy + 8]], 5, '#1a1214', 885 + s); shp(ctx, [[fx - 14, fy + 2], [fx - 32, fy + 6], [fx - 30, fy + 14], [fx - 12, fy + 12]], '#2a1e24', { seed: 887 + s, lw: 2, j: 0.3 }); }
  // body
  const B = ePts(0, 0, 84, 58, 14);
  gfill(ctx, B, ['#5a4868', '#2e2238', '#0e0812'], 0, -58, 0, 58, { seed: 890, smooth: true, lw: 5, rim: 'rgba(230,150,255,0.6)', rdx: -4, rdy: 4, rw: 7 });
  // breast feathers scale pattern
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 10 + c * 16 - r * 6, y = -10 + r * 16; ctx.beginPath(); ctx.arc(x, y, 9, 0.2, Math.PI - 0.2); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(200,140,240,0.35)'; ctx.stroke(); }
  // gilded gorget + chains + sash
  gfill(ctx, [[22, -40], [62, -36], [70, -10], [56, 14], [30, 8], [16, -14]], ['#fff0b0', C.gold, C.goldS], 0, -40, 0, 14, { seed: 891, lw: 3.4 });
  drawSigil(ctx, 44, -12, 1.1, '#7a1a08', 2.6);
  for (let i = 0; i < 3; i++) chainLine(ctx, 20 - i * 4, -10 + i * 8, -40 - i * 6, 8 + i * 12, 8, 892 + i, '#c9a050');
  line(ctx, [[-60, -20], [-10, 20], [40, 30]], 9, colr('#8a1a14'), 895, 0.6);
  // neck + head
  const nk = dive ? [[56, -22], [100, -30], [140, -32], [176, -30]] : hymn ? [[56, -30], [76, -80], [70, -130], [96, -168]] : [[52, -30], [80, -76], [56, -118], [84, -150]];
  limb(ctx, nk, 26, '#3a2c46', 896);
  pathPts(ctx, nk, 896, 0.5, true, false); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(220,150,255,0.55)'; ctx.save(); ctx.translate(-6, 0); ctx.stroke(); ctx.restore();
  const [hx, hy] = nk[3];
  ctx.save(); ctx.translate(hx, hy); if (dive) ctx.rotate(0.05); else if (hymn) ctx.rotate(-0.45);
  // broken dark halo
  if (!dive) { ctx.save(); ctx.rotate(-0.2); ctx.beginPath(); ctx.ellipse(-6, -34, 30, 9, 0, 0.4, Math.PI * 2 - 0.9); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = colr('#7a2a9a'); ctx.stroke(); ctx.restore(); }
  gfill(ctx, ePts(0, 0, 28, 20, 10, -0.1), ['#4a3a58', '#18101e'], 0, -20, 0, 20, { seed: 897, smooth: true, lw: 4, rim: 'rgba(230,150,255,0.6)', rdx: -3, rdy: 3 });
  // crimson beak with black knob
  if (hymn) { shp(ctx, [[18, -2], [56, 6], [50, 14], [18, 8]], '#3a0610', { lw: 0, seed: 898 }); cel(ctx, [[18, -10], [60, -14], [62, -8], [20, -2]], '#d02a20', '#7a1008', { seed: 899, lw: 3, j: 0.3 }); cel(ctx, [[18, 4], [52, 14], [48, 18], [18, 10]], '#d02a20', '#7a1008', { seed: 900, lw: 3, j: 0.3 }); }
  else { cel(ctx, [[18, -9], [60, -2], [66, 4], [58, 9], [18, 9]], '#d02a20', '#7a1008', { seed: 899, lw: 3, j: 0.3 }); line(ctx, [[22, 2], [60, 4]], 1.6, INK, 901, 0.2); }
  cel(ctx, ePts(20, -12, 8, 7, 8), '#140e12', '#000', { seed: 902, smooth: true, lw: 2 });
  shp(ctx, [[56, -2], [62, -1], [60, 3]], '#f4efe2', { lw: 1.2, j: 0.1 });
  eyeGlow(ctx, 6, -5, 5.5, '#ff2a1a', '#fff6d0');
  line(ctx, [[-6, -14], [16, -8]], 4, INK, 903, 0.2);
  // iron crown
  cel(ctx, [[-18, -14], [12, -18], [13, -26], [-18, -23]], '#3a3a44', '#16161c', { seed: 904, lw: 2.6, j: 0.2 });
  for (let i = 0; i < 5; i++) { const x = -15 + i * 7; cel(ctx, [[x - 3, -23 - i * 0.6], [x + 3, -23 - i * 0.6], [x + 0.5, -42 - (i === 2 ? 12 : i % 2 ? 4 : 8)]], '#4a4a54', '#16161c', { seed: 905 + i, lw: 2, j: 0.2 }); circ(ctx, x, -24, 1.8, '#ff3a2a', 0); }
  ctx.restore();
  // near wing
  ctx.save(); ctx.translate(4, -22); swanWing(ctx, dive ? -0.15 : 0.45 + flap * 0.5, 1, true, 920, t); ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - 100, t);
}

// ---------- Heresiarch Heronimus (and his Echo) ----------
function drawHeron(ctx, b) {
  const f = b.face, t = b.t, st = b.state, shade = !!b.shade;
  const casting = st === 'hex' || st === 'pillars' || st === 'summon' || st === 'intro';
  const al = (b.alpha === undefined ? 1 : b.alpha) * (shade ? 0.7 + Math.sin(t * 7) * 0.1 : 1);
  if (al <= 0.01) return;
  const X = b.x + b.w / 2, Y = b.y + b.h;
  ctx.save(); ctx.globalAlpha = al;
  bossShadow(ctx, X, b.A.floorY - 2, 70, 0.4);
  aura(ctx, X, Y - 150, 230, shade ? 'rgba(150,100,255,0.4)' : 'rgba(170,60,230,0.3)');
  if (casting && !ART.flash) { // summoning circle under his feet
    ctx.save(); ctx.translate(X, b.A.floorY - 4); ctx.scale(1, 0.25); ctx.rotate(t * 1.5);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(220,120,255,0.8)';
    ctx.beginPath(); ctx.arc(0, 0, 120, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 90, 0, TAU); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); ctx.lineTo(Math.cos(a + 2.1) * 90, Math.sin(a + 2.1) * 90); ctx.stroke(); }
    ctx.restore();
  }
  ctx.save(); ctx.translate(X, Y); ctx.scale(f, 1);
  ART.flash = b.flash > 0;
  const ph = b.walkPh || 0, mv = Math.abs(b.vx) > 10, sway = Math.sin(t * 1.6) * 3;
  const RB = shade ? ['#4a3a7a', '#2a1a4a', '#100820'] : ['#3a2240', '#1e1024', '#0a050c'];
  const IN = shade ? ['#8a70d0', '#4a3a8a'] : ['#8a1a20', '#4a0a10'];
  // floating tome, behind
  const tx = -70 + Math.sin(t * 1.3) * 10, ty = -200 + Math.sin(t * 2.1) * 8;
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(-0.25 + Math.sin(t) * 0.1);
  cel(ctx, [[-26, -4], [0, -10], [26, -4], [26, 14], [0, 8], [-26, 14]], '#4a2418', '#2a120a', { seed: 1001, lw: 3 });
  cel(ctx, [[-22, -6], [0, -12], [22, -6], [22, 8], [0, 3], [-22, 8]], '#e8dcb8', '#b0a07a', { seed: 1002, lw: 2.4 });
  for (let i = 0; i < 3; i++) { line(ctx, [[-18, -4 + i * 4], [-4, -8 + i * 4]], 1.2, 'rgba(120,20,40,0.8)', 1003 + i, 0.3); line(ctx, [[4, -8 + i * 4], [18, -4 + i * 4]], 1.2, 'rgba(120,20,40,0.8)', 1006 + i, 0.3); }
  aura(ctx, 0, -6, 40, 'rgba(255,120,220,0.4)');
  ctx.restore();
  // stilt legs below the hem
  for (const s of [-1, 1]) {
    const sw = mv ? Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 16 : 0, fx = s * 10 + sw;
    limb(ctx, [[s * 8, -80], [fx - 6, -40], [fx, -4]], 6, s > 0 ? '#b8a888' : '#8a7a5e', 1010 + s);
    shp(ctx, [[fx - 12, -2], [fx + 20, -4], [fx + 24, 0], [fx - 14, 2]], '#b8a888', { seed: 1012 + s, lw: 2, j: 0.3 });
    shp(ctx, [[fx - 2, -2], [fx - 16, -6], [fx - 14, -2]], '#b8a888', { seed: 1014 + s, lw: 1.8, j: 0.2 });
  }
  // staff (held out front)
  let sa = 0; if (st === 'sweepWind') sa = -0.8; else if (st === 'sweep') sa = 1.3; else if (casting) sa = -0.3 + Math.sin(t * 22) * 0.04;
  ctx.save(); ctx.translate(36, -170); ctx.rotate(sa);
  gfill(ctx, [[-4, -110], [4, -110], [5, 168], [-5, 168]], ['#5a3420', '#2a160a'], -5, 0, 5, 0, { seed: 1020, lw: 3 });
  for (const y of [-60, 0, 60]) cel(ctx, [[-7, y], [7, y], [7, y + 8], [-7, y + 8]], C.gold, C.goldS, { seed: 1021 + y, lw: 2, j: 0.2 });
  // caged warp crystal + broken halo crown
  ctx.save(); ctx.translate(0, -132); ctx.rotate(-sa);
  ctx.beginPath(); ctx.arc(0, -6, 30, 0.5, Math.PI * 2 - 1.1); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = colr(C.gold); ctx.stroke();
  const cg = casting ? 1 : 0.55 + Math.sin(t * 4) * 0.15;
  aura(ctx, 0, -4, 70 * cg + 20, shade ? 'rgba(160,140,255,0.8)' : 'rgba(230,110,255,0.75)');
  cel(ctx, [[0, -26], [12, -4], [0, 18], [-12, -4]], '#f4c0ff', '#a040d0', { seed: 1025, lw: 2.6, j: 0.3 });
  for (const a of [-0.9, 0, 0.9]) line(ctx, [[Math.sin(a) * 16, -24], [Math.sin(a) * 20, -4], [Math.sin(a) * 14, 16]], 2.6, colr('#3a3436'), 1026 + a, 0.2);
  ctx.restore();
  const cs = Math.sin(t * 2.5) * 0.5;
  chainLine(ctx, 0, -100, Math.sin(cs) * 30, -100 + Math.cos(cs) * 30, 2, 1028, '#c9a050');
  ctx.save(); ctx.translate(Math.sin(cs) * 36, -100 + Math.cos(cs) * 36); cel(ctx, ePts(0, 0, 9, 10, 8), C.brass, C.brassS, { seed: 1029, smooth: true, lw: 2.4 }); aura(ctx, 0, 0, 24, 'rgba(255,170,90,0.5)'); ctx.restore();
  if (st === 'sweep' && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -140, 110, 'rgba(230,120,255,0.5)'); ctx.restore(); }
  ctx.restore();
  // outer cloak
  const hem = (i) => Math.sin(t * 2 + i) * (mv ? 6 : 3);
  gfill(ctx, [[-30, -214], [26, -218], [40, -180], [52, -120], [60 + hem(1), -70], [40, -78], [26, -66 + hem(2)], [10, -78], [-6, -64 + hem(3)], [-22, -78], [-40, -66 + hem(4)], [-58, -74], [-54, -130], [-44, -180]], RB, 0, -218, 0, -64, { seed: 1030, lw: 4.5, rim: shade ? 'rgba(200,180,255,0.6)' : 'rgba(230,140,255,0.45)', rdx: -4 });
  // crimson inner robe + gold stole
  cel(ctx, [[-10, -200], [16, -200], [22, -120], [18, -76], [-14, -76], [-18, -120]], IN[0], IN[1], { seed: 1031, lw: 3 });
  for (const s of [-1, 1]) { cel(ctx, [[s * 6 - 5, -204], [s * 6 + 5, -204], [s * 9 + 6, -84], [s * 9 - 6, -84]], C.gold, C.goldS, { seed: 1032 + s, lw: 2.2, j: 0.3 }); for (let i = 0; i < 3; i++) drawSigil(ctx, s * 8, -170 + i * 30, 0.55, '#6a0a10', 1.6); }
  // skull rosary
  for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.5; drawGooseSkull(ctx, -26 + i * 13, -146 + Math.sin(a) * 6, 0.42, C.bone, C.boneS); }
  // feather mantle
  for (let i = 0; i < 9; i++) { const x = -40 + i * 9, y = -212 + Math.abs(i - 4) * 3; cel(ctx, [[x, y], [x + 12, y - 2], [x + 8, y + 26 + (i % 2) * 6], [x - 2, y + 22]], shade ? '#8a80b0' : '#8a8a90', shade ? '#4a4070' : '#4a4a52', { seed: 1040 + i, lw: 2.2, j: 0.4 }); }
  // claw hand on the staff
  ctx.save(); ctx.translate(36, -170); ctx.rotate(sa);
  limb(ctx, [[-30, -10], [-10, 0], [-2, 2]], 9, RB[1], 1045);
  for (let i = 0; i < 3; i++) line(ctx, [[-2, -4 + i * 4], [8, -8 + i * 5], [6, 2 + i * 3]], 3, colr('#b8a888'), 1046 + i, 0.2);
  ctx.restore();
  // neck + head
  const lunge = st === 'sweep' ? 14 : 0;
  const np = [[2, -208], [18, -224 + sway * 0.3], [8, -244], [26 + lunge, -262 + sway]];
  limb(ctx, np, 12, shade ? '#b8b0e0' : '#d8d0c0', 1050);
  const [hx, hy] = np[3];
  // crest plumes
  for (let i = 0; i < 3; i++) { const a = Math.PI + 0.25 + i * 0.12 + Math.sin(t * 3 + i) * 0.05; line(ctx, [[hx - 6, hy - 4], [hx - 6 + Math.cos(a) * 30, hy - 4 + Math.sin(a) * 30 + 6], [hx - 6 + Math.cos(a) * 58, hy + Math.sin(a) * 50 + 18]], 3.4, colr('#1a1418'), 1051 + i, 0.4); }
  cel(ctx, ePts(hx, hy, 15, 11, 9), shade ? '#c8c0f0' : '#e0d8c8', shade ? '#7a70b0' : '#9a9080', { seed: 1054, smooth: true, lw: 3 });
  // dagger beak
  cel(ctx, [[hx + 10, hy - 5], [hx + 76, hy + 1], [hx + 10, hy + 6]], '#c8a048', '#7a5a18', { seed: 1055, lw: 2.8, j: 0.3 });
  line(ctx, [[hx + 12, hy + 0.6], [hx + 70, hy + 1.2]], 1.4, INK, 1056, 0.2);
  // three burning eyes
  eyeGlow(ctx, hx + 4, hy - 2, 3.6, shade ? '#b0a0ff' : '#e060ff');
  eyeGlow(ctx, hx - 4, hy - 4, 2.6, shade ? '#b0a0ff' : '#e060ff');
  eyeGlow(ctx, hx, hy - 12, 2.8, '#ff3a2a');
  // horned mitre
  gfill(ctx, [[hx - 14, hy - 8], [hx + 10, hy - 10], [hx + 6, hy - 44], [hx - 2, hy - 54], [hx - 10, hy - 44]], [IN[0], IN[1]], 0, hy - 54, 0, hy - 8, { seed: 1060, lw: 2.8 });
  line(ctx, [[hx - 12, hy - 12], [hx + 8, hy - 14]], 3, colr(C.gold), 1061, 0.2);
  drawSigil(ctx, hx - 2, hy - 32, 0.8, C.gold, 2);
  horn(ctx, hx - 12, hy - 14, 0.75, -2.3, C.bone, C.boneS, 1062);
  ctx.save(); ctx.scale(-1, 1); horn(ctx, -(hx + 8), hy - 16, 0.75, -2.3, C.bone, C.boneS, 1063); ctx.restore();
  ART.flash = false;
  ctx.restore();
  ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, X, b.y - 40, t);
}

// ---------- Gorehorn the Warlord ----------
function drawWarlord(ctx, b) {
  const f = b.face, t = b.t, st = b.state;
  const X = b.x + b.w / 2, Y = b.y + b.h;
  const walk = st === 'idle' && Math.abs(b.vx) > 10, ph = (b.walkT || 0) * 0.05;
  const crouch = st === 'chargeWind' ? 0.9 : st === 'recover' ? 0.92 : 1;
  const lean = st === 'charge' ? 0.32 : st === 'chargeWind' ? 0.2 : st === 'smashWind' ? -0.12 : st === 'dazed' ? Math.sin(t * 6) * 0.12 : 0;
  const bob = walk ? -Math.abs(Math.sin(ph)) * 5 : Math.sin(t * 2.4) * 1.5;
  if (b.onGround) bossShadow(ctx, X, b.A.floorY - 2, 80);
  aura(ctx, X, Y - 90, 170, st === 'chargeWind' || b.phase >= 2 ? 'rgba(255,60,30,0.32)' : 'rgba(255,140,40,0.2)');
  ctx.save(); ctx.translate(X, Y); ctx.scale(f, crouch);
  ART.flash = b.flash > 0;
  // trophy rack + banner on his back
  ctx.save(); ctx.translate(-30, -150 + bob); ctx.rotate(-0.15 + lean * 0.5);
  line(ctx, [[0, 30], [0, -90]], 6, colr('#3a2418'), 1100, 0.2); line(ctx, [[-26, -70], [26, -70]], 5, colr('#3a2418'), 1101, 0.2);
  for (const x of [-22, 0, 22]) drawGooseSkull(ctx, x, -84, 0.75, C.bone, C.boneS);
  tatters(ctx, -24, 0, -66, 70, '#5a1a10', '#2a0a04', 1102, t, { n: 4, sway: 8 });
  drawSigil(ctx, -12, -36, 1, '#e8b630', 2.4);
  ctx.restore();
  // legs
  for (const s of [-1, 1]) {
    const sw = walk ? Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 14 : st === 'charge' ? Math.sin(t * 20 + (s > 0 ? 0 : Math.PI)) * 18 : 0;
    const fx = s * 18 + sw, up = walk ? Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI))) * 8 : 0;
    limb(ctx, [[s * 14, -62 + bob], [fx + 10, -32], [fx, -6 - up]], 18, s > 0 ? '#4a4a52' : '#2a2a30', 1110 + s);
    gfill(ctx, [[fx - 16, -22 - up], [fx + 18, -24 - up], [fx + 20, -4 - up], [fx - 18, -4 - up]], ['#6b6e78', '#2a2a30'], 0, -24, 0, -4, { seed: 1112 + s, lw: 3 });
    shp(ctx, [[fx - 12, -2 - up], [fx + 26, -4 - up], [fx + 32, 2 - up], [fx - 14, 2 - up]], C.beak, { seed: 1114 + s, lw: 2.6, j: 0.3 });
  }
  ctx.save(); ctx.rotate(lean); ctx.translate(0, bob);
  // the shield arm (back)
  ctx.save(); ctx.translate(-30, -100); ctx.rotate(st === 'charge' || st === 'chargeWind' ? -1.2 : 0.3);
  limb(ctx, [[0, 0], [22, 10]], 14, '#3a3a42', 1120);
  ctx.translate(30, 10); ctx.rotate(Math.PI / 2);
  gfill(ctx, [[-34, -16], [34, -16], [40, 4], [0, 32], [-40, 4]], ['#8a2a1a', '#4a0a08'], 0, -16, 0, 32, { seed: 1121, lw: 3.6 });
  line(ctx, [[-34, -16], [34, -16], [40, 4], [0, 32], [-40, 4], [-34, -16]], 3, colr('#c9ced6'), 1122, 0.3);
  drawGooseSkull(ctx, -2, 2, 1.1, C.bone, C.boneS);
  spikeRow(ctx, [[-30, -14, -1.9], [0, -16, -1.57], [30, -14, -1.2]], 14, '#d9dee6', C.steelS, 1123, 2);
  ctx.restore();
  // torso armour
  const ALT = !!b.alt;
  gfill(ctx, [[-42, -138], [34, -142], [54, -112], [50, -70], [30, -54], [-34, -54], [-52, -76], [-54, -112]], ALT ? ['#f0ecdf', '#b8b09c', '#5a5244'] : ['#8a8f98', '#5a5f68', '#2a2e36'], 0, -142, 0, -54, { seed: 1130, lw: 5, rim: 'rgba(255,190,120,0.5)', rdx: 4 });
  // belly plate + red war paint
  gfill(ctx, [[-28, -100], [30, -102], [38, -70], [24, -56], [-24, -56], [-36, -72]], ALT ? ['#3a3a44', '#16161c'] : ['#a5241a', '#5e130e'], 0, -102, 0, -56, { seed: 1131, lw: 3.4 });
  drawSigil(ctx, 2, -80, 1.3, '#e8c060', 3);
  for (let i = 0; i < 5; i++) rivet(ctx, -36 + i * 18, -108);
  line(ctx, [[-50, -64], [50, -66]], 9, colr('#3a2a1e'), 1132, 0.4);
  cel(ctx, ePts(0, -65, 12, 9, 8), C.gold, C.goldS, { seed: 1133, smooth: true, lw: 2.6 }); drawGooseSkull(ctx, -2, -65, 0.45, C.goldS, '#4a3410');
  // loincloth
  tatters(ctx, -20, 22, -60, 40, '#5a1a10', '#2a0a04', 1134, t, { n: 4, sway: walk ? 8 : 3 });
  // huge spiked pauldron (front)
  ctx.save(); ctx.translate(30, -130);
  gfill(ctx, ePts(0, 0, 34, 24, 12, -0.2), ['#b0b5be', '#5a5f68', '#2a2e36'], 0, -24, 0, 24, { seed: 1135, smooth: true, lw: 4 });
  spikeRow(ctx, [[-18, -16, -2.0], [0, -22, -1.6], [18, -18, -1.2], [28, -4, -0.6]], 26, '#e8ecf2', C.steelS, 1136, 2.2);
  line(ctx, [[-28, 10], [0, 18], [28, 6]], 3, colr(C.gold), 1140, 0.3);
  ctx.restore();
  // neck + helm
  const hx = 34 + (st === 'charge' ? 14 : 0), hy = -162 + (st === 'chargeWind' || st === 'charge' ? 18 : 0);
  limb(ctx, [[10, -138], [22, -150], [hx - 6, hy + 6]], 16, '#e8e2d4', 1141);
  gfill(ctx, [[hx - 26, hy + 14], [hx - 28, hy - 14], [hx - 12, hy - 30], [hx + 14, hy - 28], [hx + 30, hy - 12], [hx + 34, hy + 6], [hx + 18, hy + 18]], ['#9a9fa8', '#4a4f58', '#22262e'], 0, hy - 30, 0, hy + 18, { seed: 1142, lw: 4 });
  // eye slit
  cel(ctx, [[hx - 6, hy - 8], [hx + 26, hy - 10], [hx + 24, hy - 2], [hx - 4, hy]], '#100808', '#000', { seed: 1143, lw: 2.4, j: 0.2 });
  eyeGlow(ctx, hx + 8, hy - 5, 4, st === 'chargeWind' || b.phase >= 2 ? '#ff2a1a' : '#ff8a2a');
  eyeGlow(ctx, hx + 18, hy - 6, 3, st === 'chargeWind' || b.phase >= 2 ? '#ff2a1a' : '#ff8a2a');
  // tusks / beak-guard
  cel(ctx, [[hx + 26, hy + 2], [hx + 52, hy + 8], [hx + 30, hy + 14]], '#e8e2d4', '#a89c80', { seed: 1144, lw: 2.6, j: 0.3 });
  for (const s of [0, 1]) cel(ctx, [[hx + 10 + s * 10, hy + 12], [hx + 16 + s * 10, hy + 12], [hx + 18 + s * 10, hy + 30]], C.bone, C.boneS, { seed: 1145 + s, lw: 2, j: 0.2 });
  // great horns
  horn(ctx, hx - 16, hy - 22, ALT ? 2.0 : 1.7, -2.6, ALT ? '#3a3436' : '#d8cfb0', ALT ? '#14100e' : '#8a7c58', 1147);
  if (ALT) horn(ctx, hx - 4, hy - 30, 1.2, -1.9, '#3a3436', '#14100e', 1149);
  horn(ctx, hx + 8, hy - 26, 1.4, -1.0, '#e8dfc0', '#9a8c68', 1148);
  // the maul arm (front)
  let ma = 0.8 + Math.sin(t * 2) * 0.03; if (st === 'intro') ma = -2.2 + Math.sin(t * 20) * 0.03; else if (st === 'smashWind') ma = -2.4 + Math.sin(t * 30) * 0.03; else if (st === 'recover') ma = 1.2; else if (st === 'charge') ma = 1.6; else if (st === 'leap') ma = -2.0; else if (walk) ma = 0.6 + Math.sin(ph) * 0.2;
  ctx.save(); ctx.translate(36, -124); ctx.rotate(ma);
  limb(ctx, [[0, 0], [22, 2], [42, 0]], 15, '#4a4a52', 1150);
  cel(ctx, ePts(42, 0, 11, 10, 8), '#6b6e78', '#2a2a30', { seed: 1151, smooth: true, lw: 2.8 });
  ctx.translate(44, 0);
  gfill(ctx, [[-14, -6], [96, -6], [96, 6], [-14, 6]], ['#5a3420', '#2a160a'], 0, -6, 0, 6, { seed: 1152, lw: 3 });
  for (const x of [10, 40, 70]) cel(ctx, [[x, -8], [x + 6, -8], [x + 6, 8], [x, 8]], C.gold, C.goldS, { seed: 1153 + x, lw: 2, j: 0.2 });
  // maul head: a brick of iron with spikes and a skull
  gfill(ctx, [[86, -34], [134, -34], [140, -26], [140, 26], [134, 34], [86, 34], [82, 26], [82, -26]], ['#8a8f98', '#4a4f58', '#22262e'], 82, 0, 140, 0, { seed: 1156, lw: 4 });
  spikeRow(ctx, [[110, -34, -1.57], [96, -34, -1.9], [124, -34, -1.25], [110, 34, 1.57], [140, 0, 0]], 18, '#e8ecf2', C.steelS, 1157, 2);
  drawGooseSkull(ctx, 108, 0, 1.1, C.bone, C.boneS);
  if (st === 'smashWind' && !ART.flash) aura(ctx, 110, 0, 70, 'rgba(255,90,40,0.5)');
  ctx.restore();
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (st === 'dazed' || st === 'stagger') stunStars(ctx, X, b.y - 50, t);
}

// ---------- the Organ of Unmaking ----------
function drawOrgan(ctx, b) {
  const t = b.t, X = b.x, Y = b.y, st = b.state;
  const loud = st === 'chord' || st === 'notes' || st === 'keys' || st === 'intro';
  bossShadow(ctx, X + 180, b.A.floorY - 2, 220, 0.5);
  aura(ctx, X + 180, Y + 160, 330, loud ? 'rgba(220,90,255,0.4)' : 'rgba(170,60,230,0.25)');
  ART.flash = b.flash > 0;
  // the gothic case
  const caseP = [[X - 24, Y + 440], [X - 24, Y + 60], [X + 20, Y - 10], [X + 90, Y - 50], [X + 180, Y - 110], [X + 270, Y - 50], [X + 340, Y - 10], [X + 384, Y + 60], [X + 384, Y + 440]];
  gfill(ctx, caseP, ['#4a2a1c', '#2a160c', '#140a06'], 0, Y - 110, 0, Y + 440, { seed: 1200, lw: 5, rim: 'rgba(255,180,120,0.35)', rdx: 4 });
  // spire finials
  for (const [fx, fy, s] of [[X + 180, Y - 110, 1.3], [X + 20, Y - 10, 0.9], [X + 340, Y - 10, 0.9]]) { cel(ctx, [[fx - 10 * s, fy + 4], [fx + 10 * s, fy + 4], [fx, fy - 46 * s]], '#3a2014', '#1e0e08', { seed: 1201 + fx, lw: 3 }); circ(ctx, fx, fy - 48 * s, 6 * s, C.gold, 2.4); }
  // rose window behind the pipes
  const rx = X + 180, ry = Y + 70;
  ctx.save(); ctx.beginPath(); ctx.arc(rx, ry, 96, 0, TAU); ctx.clip();
  for (let i = 0; i < 12; i++) { const a0 = (i / 12) * TAU + t * 0.05, a1 = a0 + TAU / 12; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.arc(rx, ry, 96, a0, a1); ctx.closePath(); ctx.fillStyle = colr(['#7a1a3a', '#3a1a6a', '#a03a20', '#2a3a7a'][i % 4]); ctx.fill(); }
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, rx, ry, 100, loud ? 'rgba(255,150,255,0.6)' : 'rgba(255,120,200,0.35)'); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  ctx.beginPath(); ctx.arc(rx, ry, 96, 0, TAU); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = colr('#5a3a24'); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.05; line(ctx, [[rx + Math.cos(a) * 24, ry + Math.sin(a) * 24], [rx + Math.cos(a) * 94, ry + Math.sin(a) * 94]], 4, INK, 1210 + i, 0.2); }
  circ(ctx, rx, ry, 24, '#2a160c', 4); drawSigil(ctx, rx, ry, 1.6, '#e0583a', 3);
  // pipes
  for (let i = 0; i < 9; i++) {
    const pp = b.pipe(i), h = 300 - Math.abs(i - 4) * 28, gl = b.pipeGlow[i], w = 15 + (i === 4 ? 3 : 0);
    const lit = gl > 0.1;
    gfill(ctx, [[pp.x - w, pp.y], [pp.x + w, pp.y], [pp.x + w, pp.y + h], [pp.x - w, pp.y + h]], lit ? ['#a07a3a', '#fff0b0', '#ffe080', '#8a6020'] : ['#5a3e14', '#e8c070', '#c48c3a', '#4a3010'], pp.x - w, 0, pp.x + w, 0, { seed: 1220 + i, lw: 3.4 });
    for (const yy of [0.2, 0.75]) line(ctx, [[pp.x - w, pp.y + h * yy], [pp.x + w, pp.y + h * yy]], 3, colr(C.goldS), 1230 + i, 0.2);
    // screaming mouth
    const my = pp.y + h * 0.5, mo = lit ? 1 : 0.4 + Math.sin(t * 3 + i) * 0.1;
    cel(ctx, [[pp.x - w * 0.7, my], [pp.x, my - 6], [pp.x + w * 0.7, my], [pp.x + w * 0.5, my + 10 + mo * 12], [pp.x, my + 14 + mo * 16], [pp.x - w * 0.5, my + 10 + mo * 12]], '#1a0610', '#0a0206', { seed: 1240 + i, lw: 2.4, j: 0.4 });
    for (const ex of [-0.4, 0.4]) circ(ctx, pp.x + ex * w, my - 16, 3, lit ? '#ffe0ff' : '#1a0610', 1.4);
    // flared cap
    cel(ctx, [[pp.x - w - 5, pp.y], [pp.x + w + 5, pp.y], [pp.x + w + 2, pp.y + 10], [pp.x - w - 2, pp.y + 10]], C.gold, C.goldS, { seed: 1250 + i, lw: 2.6, j: 0.2 });
    ctx.beginPath(); ctx.ellipse(pp.x, pp.y, w + 5, 5, 0, 0, TAU); ctx.fillStyle = lit ? '#ffb0ff' : INK; ctx.fill();
    if (lit) { aura(ctx, pp.x, pp.y, 80 * gl, 'rgba(230,130,255,0.85)'); aura(ctx, pp.x, my + 8, 40 * gl, 'rgba(255,200,255,0.7)'); }
  }
  // candelabras
  for (const cx of [X - 6, X + 366]) {
    line(ctx, [[cx, Y + 300], [cx, Y + 210]], 5, colr(C.goldS), 1260 + cx, 0.2);
    for (const dx of [-16, 0, 16]) {
      const cy = Y + 196 + (dx ? 10 : 0);
      cel(ctx, [[cx + dx - 4, cy], [cx + dx + 4, cy], [cx + dx + 4, cy + 20], [cx + dx - 4, cy + 20]], '#efe7d4', '#b9ad92', { seed: 1262 + dx + cx, lw: 2, j: 0.2 });
      if (!ART.flash) { const fl = 7 + Math.sin(t * 12 + dx + cx) * 2; star(ctx, cx + dx, cy - 6, fl, fl * 0.35, 5, t * 5 + dx, '#ffb040'); circ(ctx, cx + dx, cy - 4, 2.4, '#fff6c0', 0); aura(ctx, cx + dx, cy - 6, 26, 'rgba(255,170,80,0.5)'); }
    }
    line(ctx, [[cx - 18, Y + 220], [cx + 18, Y + 220]], 4, colr(C.goldS), 1270 + cx, 0.2);
  }
  // the face: a cracked porcelain swan-angel mask under a hood of brass
  const fx = X + 180, fy = Y + 225, mo = loud ? 0.9 : 0.15 + Math.sin(t * 2) * 0.05;
  gfill(ctx, [[fx - 96, fy + 70], [fx - 100, fy - 40], [fx - 60, fy - 96], [fx, fy - 112], [fx + 60, fy - 96], [fx + 100, fy - 40], [fx + 96, fy + 70]], ['#6a4a2a', '#2a160c'], 0, fy - 112, 0, fy + 70, { seed: 1280, lw: 4.5 });
  const mask = [[fx - 70, fy - 50], [fx - 40, fy - 84], [fx, fy - 92], [fx + 40, fy - 84], [fx + 70, fy - 50], [fx + 74, fy + 10], [fx + 50, fy + 66], [fx, fy + 86], [fx - 50, fy + 66], [fx - 74, fy + 10]];
  gfill(ctx, mask, ['#fffaf0', '#e6dcc6', '#a89c80'], fx - 40, fy - 90, fx + 40, fy + 86, { seed: 1281, smooth: true, lw: 4.5 });
  // gilded brow + cheek filigree
  line(ctx, [[fx - 64, fy - 42], [fx - 30, fy - 58], [fx, fy - 50], [fx + 30, fy - 58], [fx + 64, fy - 42]], 5, colr(C.gold), 1282, 0.4);
  for (const s of [-1, 1]) line(ctx, [[fx + s * 60, fy - 10], [fx + s * 50, fy + 20], [fx + s * 58, fy + 40]], 3, colr(C.gold), 1283 + s, 0.4);
  // cracks leaking warp-light
  for (const cr of [[[fx - 20, fy - 90], [fx - 12, fy - 60], [fx - 26, fy - 40], [fx - 16, fy - 20]], [[fx + 60, fy + 10], [fx + 40, fy + 24], [fx + 48, fy + 46]], [[fx - 66, fy + 20], [fx - 46, fy + 30]]]) { line(ctx, cr, 5, INK, 1285 + cr[0][0], 0.6); line(ctx, cr, 2, colr('#e080ff'), 1286 + cr[0][0], 0.6); }
  // hollow eyes with burning pupils + tears of light
  for (const ex of [-32, 32]) {
    cel(ctx, ePts(fx + ex, fy - 22, 22, 15, 10, ex > 0 ? -0.2 : 0.2), '#140a10', '#000', { seed: 1290 + ex, smooth: true, lw: 3 });
    eyeGlow(ctx, fx + ex, fy - 22, 7 + Math.sin(t * 4) * 1.5 + (loud ? 3 : 0), '#e070ff', '#fff0ff');
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(230,140,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx + ex, fy - 10); ctx.quadraticCurveTo(fx + ex * 1.05, fy + 20, fx + ex * 0.9, fy + 40 + Math.sin(t * 2 + ex) * 4); ctx.stroke(); ctx.restore(); }
  }
  // the beak-mouth
  const mh = 10 + mo * 44;
  cel(ctx, [[fx - 40, fy + 20], [fx, fy + 14], [fx + 40, fy + 20], [fx + 28, fy + 24 + mh], [fx, fy + 30 + mh], [fx - 28, fy + 24 + mh]], '#2a0a20', '#10020a', { seed: 1295, lw: 3.4 });
  if (loud) aura(ctx, fx, fy + 30 + mh * 0.4, 60, 'rgba(255,120,255,0.6)');
  for (let i = 0; i < 6; i++) { const x = fx - 30 + i * 12; shp(ctx, [[x - 5, fy + 19], [x + 5, fy + 19], [x, fy + 30 + mo * 6]], '#f2e7c2', { seed: 1296 + i, lw: 1.8, j: 0.2 }); }
  // crown of wire and thorns
  for (let i = 0; i < 7; i++) { const a = Math.PI + 0.35 + i * 0.4; spikeRow(ctx, [[fx + Math.cos(a) * 70, fy - 70 + Math.sin(a) * 24, a]], 22, '#3a3436', '#14100e', 1300 + i, 2); }
  // console + manuals
  gfill(ctx, [[X - 20, Y + 300], [X + 380, Y + 300], [X + 392, Y + 440], [X - 32, Y + 440]], ['#5a3420', '#2a160a', '#140a04'], 0, Y + 300, 0, Y + 440, { seed: 1310, lw: 5 });
  for (let row = 0; row < 2; row++) {
    const ky = Y + 316 + row * 32, n = 14;
    cel(ctx, [[X + 6, ky - 4], [X + 354, ky - 4], [X + 354, ky + 26], [X + 6, ky + 26]], '#1a1214', '#0a0606', { seed: 1311 + row, lw: 3 });
    for (let i = 0; i < n; i++) { const kx = X + 10 + i * 24.5, bk = i % 7 !== 2 && i % 7 !== 6 && i < n - 1, down = st === 'keys' && Math.sin(t * 18 + i * 1.7 + row) > 0.6 ? 4 : 0; cel(ctx, [[kx, ky + down], [kx + 22, ky + down], [kx + 22, ky + 22], [kx, ky + 22]], '#f2e7c2', '#a89c80', { seed: 1313 + i + row * 20, lw: 1.8, j: 0.2 }); }
    for (let i = 0; i < n - 1; i++) { const kx = X + 10 + i * 24.5; if (i % 7 !== 2 && i % 7 !== 6) cel(ctx, [[kx + 17, ky - 2], [kx + 27, ky - 2], [kx + 27, ky + 12], [kx + 17, ky + 12]], '#1a1416', '#000', { seed: 1350 + i + row * 20, lw: 1.6, j: 0.2 }); }
  }
  // stop knobs
  for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const kx = s ? X + 366 : X - 8, ky = Y + 316 + i * 14; circ(ctx, kx, ky, 5, ['#b3261e', '#efe7d4', C.gold, '#3a1a6a', '#efe7d4'][i], 2); }
  // bellows
  const bp = Math.sin(t * (loud ? 6 : 2)) * 8;
  for (const s of [-1, 1]) { const bx = X + 180 + s * 120; ctx.save(); ctx.translate(bx, Y + 412); for (let k = 0; k < 4; k++) cel(ctx, [[-40, -k * (8 + bp * 0.25)], [40, -k * (8 + bp * 0.25)], [34, -k * (8 + bp * 0.25) - 8], [-34, -k * (8 + bp * 0.25) - 8]], k % 2 ? '#5a1a10' : '#3a0a08', '#1a0404', { seed: 1370 + k + s, lw: 2.4, j: 0.3 }); ctx.restore(); }
  // a bone organist's hands, playing
  if (loud) for (const s of [-1, 1]) { const hx = X + 180 + s * 80 + Math.sin(t * 9 + s) * 30, hy = Y + 300 + Math.abs(Math.sin(t * 12 + s)) * -10; for (let k = 0; k < 4; k++) line(ctx, [[hx, hy], [hx - 12 + k * 8, hy + 14], [hx - 12 + k * 8, hy + 22]], 3, colr(C.bone), 1380 + k + s, 0.3); cel(ctx, ePts(hx, hy - 4, 10, 7, 8), C.bone, C.boneS, { seed: 1390 + s, smooth: true, lw: 2 }); }
  ART.flash = false;
  if (st === 'stagger') stunStars(ctx, fx, Y + 100, t);
}

// ---------- the Hollow God-Gander ----------
function voidCrack(ctx, pts, seed, t) { line(ctx, pts, 9, INK, seed, 0.8); line(ctx, pts, 5, colr('#1a0626'), seed, 0.8); line(ctx, pts, 2, colr('#e090ff'), seed + 1, 0.8); }
function godHand(ctx, h, t) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.s, 1);
  const fist = h.state === 'slamDown' || h.state === 'rest' || h.state === 'slamUp';
  const sweep = h.state === 'sweep' || h.state === 'sweepSet';
  aura(ctx, 0, 0, 130, 'rgba(255,200,90,0.25)');
  if (sweep) ctx.rotate(-h.s * 0.4);
  // wrist cuff + void sleeve
  ctx.scale(1.3, 1.3);
  if (!ART.flash) for (let i = 0; i < 8; i++) { const k = i / 8, w = 34 - k * 22 + Math.sin(t * 3 + i) * 3; ctx.save(); ctx.globalAlpha = 0.85 - k * 0.8; ctx.fillStyle = i % 2 ? '#2a0a3a' : '#1a0626'; ctx.beginPath(); ctx.ellipse(Math.sin(t * 2 + i * 0.7) * 6 * k, -56 - i * 16, w, 14, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  gfill(ctx, [[-36, -52], [36, -52], [40, -30], [-40, -30]], ['#fff0b0', C.gold, C.goldS], 0, -52, 0, -30, { seed: 1401, lw: 3.6 });
  for (let i = 0; i < 5; i++) rivet(ctx, -28 + i * 14, -41, 2.6);
  // fingers
  for (let i = 0; i < 4; i++) {
    const x = -27 + i * 18, curl = fist ? 1 : 0.15 + Math.sin(t * 2 + i) * 0.05;
    ctx.save(); ctx.translate(x, 34); ctx.rotate(-0.05 + (i - 1.5) * 0.08);
    const s1 = 34 - Math.abs(i - 1.5) * 4, s2 = 26;
    gfill(ctx, [[-8, 0], [8, 0], [7, s1], [-7, s1]], ['#fff0b0', C.gold, C.goldS], -8, 0, 8, 0, { seed: 1410 + i, lw: 3 });
    ctx.translate(0, s1); ctx.rotate(curl * 1.4);
    gfill(ctx, [[-7, 0], [7, 0], [5, s2], [0, s2 + 10], [-5, s2]], ['#fff0b0', C.gold, C.goldS], -7, 0, 7, 0, { seed: 1415 + i, lw: 3 });
    if (i === 2) cel(ctx, ePts(0, 6, 9, 5, 8), '#b3261e', '#6a120c', { seed: 1419, smooth: true, lw: 2 }); // a ring
    ctx.restore();
  }
  // thumb
  ctx.save(); ctx.translate(36, 10); ctx.rotate(fist ? 1.2 : 0.5);
  gfill(ctx, [[-8, 0], [8, 0], [6, 40], [0, 48], [-6, 40]], ['#fff0b0', C.gold, C.goldS], -8, 0, 8, 0, { seed: 1420, lw: 3 });
  ctx.restore();
  // palm with the stigmata
  gfill(ctx, ePts(0, 0, 46, 42, 12), ['#fff6c8', C.gold, C.goldS], -30, -40, 30, 40, { seed: 1421, smooth: true, lw: 4.5, rim: 'rgba(255,255,220,0.7)', rdx: -3 });
  cel(ctx, ePts(0, 4, 13, 15, 10), '#1a0626', '#000', { seed: 1422, smooth: true, lw: 3 });
  eyeGlow(ctx, 0, 4, 6 + Math.sin(t * 5) * 1.5, '#c070ff', '#fff0ff');
  voidCrack(ctx, [[-30, -20], [-16, -10], [-20, 8]], 1423, t);
  voidCrack(ctx, [[22, 18], [34, 30]], 1425, t);
  // engraved spiral
  ctx.save(); ctx.globalAlpha = 0.5; ctx.beginPath(); for (let a = 0; a < 9; a += 0.2) ctx.lineTo(Math.cos(a) * (14 + a * 2.6), 4 + Math.sin(a) * (14 + a * 2.6) * 0.9); ctx.lineWidth = 1.6; ctx.strokeStyle = colr('#8a6018'); ctx.stroke(); ctx.restore();
  ctx.restore();
}
function drawGodGander(ctx, b) {
  const t = b.t, F = b.face || 1;
  ART.flash = b.flash > 0;
  // void cloak beneath the head
  if (!ART.flash) { ctx.save(); for (let i = 0; i < 7; i++) { const k = (t * 0.6 + i / 7) % 1, x = b.x + Math.sin(i * 2.4 + t) * 90, y = b.y + 80 + k * 260; ctx.globalAlpha = 0.5 * (1 - k); circ(ctx, x, y, 30 + k * 40, '#1a0626', 0); } ctx.restore(); }
  aura(ctx, b.x, b.y, 380, 'rgba(255,200,90,0.28)');
  aura(ctx, b.x, b.y + 20, 200, 'rgba(170,60,230,0.35)');
  // the broken halo, spinning feather-blades
  ctx.save(); ctx.translate(b.x, b.y - 120); ctx.rotate(Math.sin(t * 0.5) * 0.08);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.4; if (Math.sin(a) > 0) continue; ctx.save(); ctx.translate(Math.cos(a) * 200, Math.sin(a) * 62); ctx.rotate(a); featherShape(ctx, 48, 14, 1430 + i, ['#fff0b0', C.gold, C.goldS], null); ctx.restore(); }
  for (const [a0, a1] of [[0.25, Math.PI - 0.25], [Math.PI + 0.45, TAU - 0.55]]) { ctx.beginPath(); ctx.ellipse(0, 0, 176, 54, 0, a0, a1); ctx.lineWidth = 22; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = colr(C.gold); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = colr('#fff6c0'); ctx.stroke(); }
  ctx.restore();
  // the head: a colossal gilded goose mask, hollow inside
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(F, 1);
  const skull = [[-110, 30], [-118, -20], [-96, -70], [-50, -100], [10, -104], [60, -84], [92, -50], [104, -14], [96, 30], [70, 62], [20, 82], [-40, 84], [-90, 66]];
  gfill(ctx, skull, ['#fff6c8', '#f0c860', C.gold, '#6a4a10'], -40, -104, 20, 84, { seed: 1440, smooth: true, lw: 6, rim: 'rgba(255,255,220,0.7)', rdx: -5, rdy: 5, rw: 8 });
  // the missing chunk: a window into the void
  ctx.save(); pathPts(ctx, skull, 1440, 0.7, true); ctx.clip();
  const hole = [[-110, -10], [-80, -40], [-50, -30], [-56, 0], [-30, 20], [-60, 50], [-100, 60]];
  pathPts(ctx, hole, 1441, 1, false); ctx.fillStyle = colr('#0a0212'); ctx.fill();
  if (!ART.flash) { ctx.save(); ctx.clip(); for (let i = 0; i < 18; i++) { const sx = -100 + Math.abs(hash(i)) * 70, sy = -36 + Math.abs(hash(i + 9)) * 90, tw = 0.5 + Math.sin(t * 3 + i) * 0.5; ctx.fillStyle = `rgba(255,220,255,${tw})`; ctx.fillRect(sx, sy, 2.4, 2.4); } ctx.globalCompositeOperation = 'lighter'; glow(ctx, -76, 12, 70, 'rgba(170,60,230,0.6)'); ctx.restore(); }
  pathPts(ctx, hole, 1441, 1, false); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  // engraved filigree
  line(ctx, [[-40, -92], [0, -70], [50, -80]], 3, colr('#8a6018'), 1442, 0.5);
  line(ctx, [[-10, 60], [30, 50], [60, 54]], 3, colr('#8a6018'), 1443, 0.5);
  voidCrack(ctx, [[10, -100], [18, -70], [4, -48], [16, -28]], 1444, t);
  voidCrack(ctx, [[70, 58], [56, 40], [66, 22]], 1446, t);
  // beak (opens while the beam fires)
  const open = b.beam ? (b.beam.fired ? 1 : clamp(b.beam.t / b.beam.charge, 0, 1) * 0.6) : 0.05;
  cel(ctx, [[86, 6 + open * 20], [190, 30 + open * 50], [180, 44 + open * 54], [86, 34 + open * 16]], '#c8701a', '#7a3a08', { seed: 1450, lw: 4 });
  if (open > 0.1) shp(ctx, [[88, 4], [184, 26 + open * 30], [184, 32 + open * 46], [88, 20 + open * 14]], '#1a0626', { lw: 0, seed: 1451 });
  gfill(ctx, [[86, -30], [200, -8], [214, 6], [196, 18], [86, 12]], ['#ffb050', '#e8801a', '#9a4a08'], 0, -30, 0, 18, { seed: 1452, lw: 4.5 });
  line(ctx, [[94, -10], [196, 4]], 2.4, INK, 1453, 0.3);
  cel(ctx, ePts(96, -30, 22, 12, 9, -0.2), '#1a1214', '#000', { seed: 1454, smooth: true, lw: 3 });
  // the eye: where the beam is born (at x+40, y-10 in world space)
  const ex = 40, ey = -10;
  cel(ctx, ePts(ex, ey, 30, 24, 10), '#0a0212', '#000', { seed: 1455, smooth: true, lw: 5 });
  const ch = b.beam ? clamp(b.beam.t / b.beam.charge, 0, 1) : 0;
  eyeGlow(ctx, ex, ey, 11 + Math.sin(t * 5) * 2 + ch * 8, b.beam ? '#ffffff' : '#c070ff', '#ffffff');
  if (ch > 0 && !ART.flash) aura(ctx, ex, ey, 60 + ch * 120, 'rgba(230,150,255,0.7)');
  line(ctx, [[ex - 34, ey - 28], [ex + 28, ey - 20]], 9, INK, 1456, 0.4); line(ctx, [[ex - 32, ey - 28], [ex + 26, ey - 21]], 4, colr('#6a4a10'), 1457, 0.4);
  // ruff of golden feathers below
  for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(-80 + i * 20, 74 + Math.abs(i - 4) * -2); ctx.rotate(Math.PI / 2 + (i - 4) * 0.12); featherShape(ctx, 46, 18, 1460 + i, ['#fff0b0', C.gold, C.goldS], null); ctx.restore(); }
  ctx.restore();
  // hands
  for (const h of b.hands) godHand(ctx, h, t);
  ART.flash = false;
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - 180, t);
}

// ---------- Mor'Krumb, the Leavened One ----------
function drawBoss(ctx, b) {
  const t = b.t, rx = b.rx, ry = b.ry;
  aura(ctx, b.x, b.y, 300, b.phase >= 2 ? 'rgba(230,80,255,0.38)' : 'rgba(210,90,240,0.26)');
  ctx.save(); ctx.translate(b.x, b.y);
  const sq = 1 + Math.sin(t * 3) * 0.035; ctx.scale(sq, 2 - sq);
  ART.flash = b.flash > 0;
  // twisted dough horns + a halo of bread-knives behind
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.34 + Math.sin(t * 1.4 + i) * 0.03; ctx.save(); ctx.translate(Math.cos(a) * (rx - 10), Math.sin(a) * (ry - 6)); ctx.rotate(a); cel(ctx, [[0, -5], [44, -4], [60, 0], [44, 4], [0, 5]], '#d9dee6', C.steelS, { seed: 1500 + i, lw: 2.6, j: 0.3 }); cel(ctx, [[-14, -5], [2, -5], [2, 5], [-14, 5]], C.wood, C.woodS, { seed: 1510 + i, lw: 2, j: 0.3 }); ctx.restore(); }
  for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); horn(ctx, rx * 0.55, -ry * 0.72, 2.2, -1.6, C.crust, C.crustS, 1520); ctx.restore(); }
  ART.flash = false; ctx.restore();
  drawKrumbBody(ctx, b);
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sq, 2 - sq);
  ART.flash = b.flash > 0;
  // flour dusting + burnt patches
  if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 14; i++) { const x = hash(i * 3) * rx * 0.8, y = -ry * 0.6 + Math.abs(hash(i * 5)) * ry * 0.4; ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(x, y, 6 + Math.abs(hash(i)) * 8, 3, hash(i + 2), 0, TAU); ctx.fill(); } ctx.globalAlpha = 0.4; for (let i = 0; i < 5; i++) { ctx.fillStyle = '#3a1a08'; ctx.beginPath(); ctx.ellipse(hash(i + 30) * rx * 0.7, ry * 0.2 + hash(i + 31) * 20, 14, 6, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
  // jam drips from the mouth
  for (let i = 0; i < 4; i++) { const x = -60 + i * 40, l = 14 + ((t * 20 + i * 13) % 26); cel(ctx, [[x - 5, 40], [x + 5, 40], [x + 4, 40 + l], [x, 46 + l], [x - 4, 40 + l]], '#b01a5a', '#5a0a2a', { seed: 1530 + i, lw: 2, j: 0.2 }); }
  // a crown of baked heretic-bread
  cel(ctx, [[-50, -ry - 4], [50, -ry - 4], [46, -ry - 22], [-46, -ry - 22]], C.gold, C.goldS, { seed: 1540, lw: 3 });
  for (let i = 0; i < 5; i++) { const x = -40 + i * 20; cel(ctx, [[x - 7, -ry - 20], [x + 7, -ry - 20], [x, -ry - 44 - (i === 2 ? 14 : 0)]], C.gold, C.goldS, { seed: 1541 + i, lw: 2.4, j: 0.2 }); circ(ctx, x, -ry - 13, 3.4, i % 2 ? '#c42a20' : '#7a2aa0', 1.6); }
  ART.flash = false;
  ctx.restore();
}

// ---------- Saint Corvina, Mother of Crows ----------
function drawCorvina(ctx, b) {
  const f = b.face, t = b.t, st = b.state;
  const swoop = st === 'swoop' || st === 'swoopWind', flap = swoop ? 0 : Math.sin(t * 6);
  aura(ctx, b.x, b.y, 250, 'rgba(255,70,40,0.25)');
  aura(ctx, b.x, b.y - 60, 120, 'rgba(255,200,120,0.2)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1); if (swoop) ctx.rotate(0.25);
  ART.flash = b.flash > 0;
  ctx.save(); ctx.translate(-10, -36); swanWing(ctx, swoop ? -0.1 : 0.65 + flap * 0.45, 1, false, 1600, t, 'crow'); ctx.restore();
  // tail
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(-50, 20); ctx.rotate(Math.PI - 0.6 + i * 0.2); featherShape(ctx, 70 - Math.abs(i - 2.5) * 8, 18, 1620 + i, ['#2e2628', '#0a0606'], 'rgba(255,110,80,0.4)'); ctx.restore(); }
  // taloned feet clutching a reliquary
  for (const s of [0, 1]) { const fx = -8 + s * 22, fy = 54; limb(ctx, [[fx, 30], [fx + 2, fy]], 6, '#3a3436', 1630 + s); for (let k = 0; k < 3; k++) line(ctx, [[fx + 2, fy], [fx - 8 + k * 9, fy + 12], [fx - 6 + k * 9, fy + 18]], 3.4, colr('#d8cfb0'), 1632 + k + s * 3, 0.2); }
  cel(ctx, [[-4, 62], [26, 62], [24, 84], [-2, 84]], C.gold, C.goldS, { seed: 1640, lw: 2.6 }); drawGooseSkull(ctx, 10, 72, 0.6, C.bone, C.boneS);
  // body: a crimson habit over black plumage
  gfill(ctx, ePts(0, 0, 64, 50, 12), ['#3a3236', '#1a1416', '#060404'], 0, -50, 0, 50, { seed: 1641, smooth: true, lw: 5, rim: 'rgba(255,120,90,0.55)', rdx: -4, rdy: 4, rw: 6 });
  gfill(ctx, [[-30, -40], [40, -44], [52, -10], [44, 30], [10, 48], [-26, 36], [-40, 0]], ['#c42a20', '#8a1a14', '#3a0806'], 0, -44, 0, 48, { seed: 1642, lw: 3.6 });
  line(ctx, [[-36, 2], [-26, 36], [10, 48], [44, 30]], 3, colr(C.gold), 1643, 0.4);
  drawSigil(ctx, 8, 4, 1.2, C.gold, 2.6);
  for (let i = 0; i < 3; i++) chainLine(ctx, -20 + i * 18, -30, -24 + i * 18, 20, 6, 1644 + i, '#c9a050');
  // neck + crow-skull mask
  const nk = swoop ? [[36, -20], [70, -26], [100, -24]] : [[34, -30], [50, -62], [56, -88]];
  limb(ctx, nk, 22, '#2a2226', 1650);
  const [hx, hy] = nk[2];
  ctx.save(); ctx.translate(hx, hy);
  // red cowl
  cel(ctx, [[-30, 16], [-30, -12], [-16, -30], [6, -32], [20, -20], [16, 4], [0, 20]], '#a5241a', '#4a0a08', { seed: 1651, lw: 3.4 });
  // bone mask with a long cruel beak
  gfill(ctx, [[-14, -18], [8, -22], [20, -12], [74, 2], [80, 8], [62, 10], [18, 12], [-12, 10]], ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -22, 0, 12, { seed: 1652, lw: 3.4 });
  line(ctx, [[20, 0], [74, 5]], 1.6, INK, 1653, 0.2);
  for (const x of [30, 44, 58]) circ(ctx, x, 0, 1.8, INK, 0);
  cel(ctx, ePts(4, -6, 9, 7, 8), '#0a0404', '#000', { seed: 1654, smooth: true, lw: 2.4 });
  eyeGlow(ctx, 4, -6, 4.4, '#ff3a1a', '#fff0c0');
  // halo of nails
  ctx.save(); ctx.translate(-6, -30); ctx.rotate(-0.15);
  ctx.beginPath(); ctx.ellipse(0, -10, 30, 9, 0, 0, TAU); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = colr(C.gold); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t; if (Math.sin(a) > 0.2) continue; line(ctx, [[Math.cos(a) * 30, -10 + Math.sin(a) * 9], [Math.cos(a) * 42, -22 + Math.sin(a) * 12]], 2.4, colr('#c9ced6'), 1655 + i, 0.1); }
  ctx.restore();
  ctx.restore();
  ctx.save(); ctx.translate(2, -28); swanWing(ctx, swoop ? -0.2 : 0.5 + flap * 0.55, 1, true, 1700, t, 'crow'); ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (st === 'stagger') stunStars(ctx, b.x, b.y - 100, t);
}

