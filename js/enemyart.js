'use strict';
// Redrawn heretics. Same names as the originals, so loading this after art.js/art2.js replaces them.
// Shared kit: shaded, rim-lit robes and metal, long S-curved swan necks, glowing eyes, horned cowls.
const RC = (c) => (ART.remap ? rc(c) : c);
function rob(ctx, pts, seed, y0, y1, o = {}) {
  gfill(ctx, pts, [RC(o.a || C.robe), RC(o.b || C.robe), RC(o.c || C.robeS)], 0, y0, 0, y1, Object.assign({ seed, lw: 2.8, rim: 'rgba(255,205,170,0.45)', rdx: -2.5, rdy: 2.5, rw: 3.5 }, o));
}
function metal(ctx, pts, seed, y0, y1, o = {}) {
  gfill(ctx, pts, o.cols || ['#d0d4dc', '#80858f', '#3a3e46'], 0, y0, 0, y1, Object.assign({ seed, lw: 2.6, rim: 'rgba(255,255,255,0.55)', rdx: -2, rdy: 2, rw: 2.5 }, o));
}
function swanNeck(ctx, pts, w, seed) {
  limb(ctx, pts, w, C.white, seed);
  for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; line(ctx, [[x - w * 0.15, y], [x + w * 0.25, y - 1.5]], 1.2, colr(C.whiteS), seed + 40 + i, 0.2); }
}
function cultHead(ctx, hx, hy, seed, o = {}) {
  const s = o.s || 1, op = (o.open || 0) * 6, eye = o.eye || '#ff3a1a';
  ctx.save(); ctx.translate(hx, hy); ctx.scale(s, s);
  if (o.hood === 'horn' || o.hood === 'cowl') { // cowl falls behind the head
    cel(ctx, [[-13, 10], [-14, -4], [-8, -13], [3, -14], [9, -9], [4, 2], [-4, 12]], RC(o.hc || '#2a1c24'), '#100810', { seed: seed + 1, lw: 2.4, j: 0.4 });
  }
  cel(ctx, [[-9, 4], [-9, -4], [-4, -9], [4, -9], [9, -5], [10, 2], [5, 7], [-4, 7]], C.white, C.whiteS, { seed: seed + 2, smooth: true, lw: 2.4 });
  if (op > 0.5) shp(ctx, [[7, -1], [20, 2 + op * 0.5], [19, 4 + op], [7, 4]], '#4a0a08', { seed: seed + 3, lw: 0 });
  cel(ctx, [[6, 1], [19, 3 + op], [18, 6 + op], [6, 5]], '#c8481a', '#7a2a08', { seed: seed + 4, lw: 2, j: 0.2 });
  cel(ctx, [[6, -5], [18, -2], [22, 1], [18, 3], [6, 2]], '#e8601e', '#8e2a10', { seed: seed + 5, lw: 2, j: 0.2 });
  shp(ctx, [[19, -1.5], [22, 1], [19, 2.6]], '#2a1408', { seed: seed + 6, lw: 0 });
  cel(ctx, ePts(2, -2, 3.4, 3, 8), '#100608', '#000', { seed: seed + 7, smooth: true, lw: 1.4 });
  eyeGlow(ctx, 2.4, -2, 1.9, eye, '#fff0c0');
  line(ctx, [[-3, -6], [6, -4]], 2.2, INK, seed + 8, 0.2);
  if (o.hood === 'horn') { // cowl front edge + a pair of curling horns
    cel(ctx, [[-12, 6], [-11, -7], [-5, -12], [5, -12.5], [8, -9], [-1, -8], [-6, -3], [-7, 6]], RC(o.hc || '#2a1c24'), '#100810', { seed: seed + 9, lw: 2.2, j: 0.3 });
    horn(ctx, -4, -11, 0.42, -2.2, C.bone, C.boneS, seed + 10); horn(ctx, 3, -12, 0.36, -1.3, C.bone, C.boneS, seed + 11);
  } else if (o.hood === 'iron') {
    metal(ctx, [[-11, 4], [-11, -7], [-4, -12], [8, -11], [11, -4], [9, 0], [-2, -1], [-4, 4]], seed + 12, -12, 4, { lw: 2.2 });
    line(ctx, [[0, -4], [9, -4]], 2.4, INK, seed + 13, 0.1); eyeGlow(ctx, 4, -4, 1.6, eye, '#fff0c0');
  } else if (o.hood === 'mitre') {
    cel(ctx, [[-9, -6], [6, -8], [3, -24], [-2, -30], [-7, -24]], RC('#5c1a1e'), RC('#2a0a0e'), { seed: seed + 14, lw: 2.2, j: 0.3 });
    line(ctx, [[-9, -7], [6, -9]], 2.4, colr(C.gold), seed + 15, 0.1); drawSigil(ctx, -2, -17, 0.45, colr(C.gold), 1.4);
  }
  ctx.restore();
}
function feet(ctx, x, y, seed, col = '#e8701e') { shp(ctx, [[x - 6, y - 3], [x + 7, y - 3.5], [x + 10, y + 0.5], [x - 7, y + 1]], col, { seed, lw: 2, j: 0.2 }); }
function rustCleaver(ctx, seed, s = 1) {
  ctx.save(); ctx.scale(s, s);
  cel(ctx, [[-2, -2.5], [12, -2.5], [12, 2.5], [-2, 2.5]], C.wood, C.woodS, { seed: seed + 1, lw: 2, j: 0.2 });
  metal(ctx, [[10, -4], [34, -6], [36, 14], [12, 12]], seed + 2, -6, 14, { cols: ['#c8c4bc', '#8a8070', '#4a3e34'] });
  circ(ctx, 16, 0, 2.2, INK, 0);
  for (const [x, y] of [[24, 12.5], [30, 13]]) shp(ctx, [[x - 2, y], [x + 2, y], [x, y - 3]], '#3a2e24', { seed: seed + x, lw: 0 });
  ctx.save(); ctx.globalAlpha = 0.7; shp(ctx, [[22, -4], [33, -5], [34, 3], [28, 6], [24, 1]], '#7a1008', { seed: seed + 3, lw: 0 }); ctx.restore();
  ctx.restore();
}

// ---------- the cultist: horned cowl, tattered robe, a rusted cleaver ----------
function drawSwan(ctx, e) {
  const f = e.face, t = e.t, st = e.state;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * 14, fo = run ? Math.sin(ph) * 8 : 0, bob = run ? -Math.abs(Math.sin(ph)) * 2.5 : Math.sin(t * 2.4) * 0.8;
  let lean = run ? 0.1 : 0; if (st === 'windup') lean = -0.16 + Math.sin(t * 60) * 0.02; else if (st === 'lunge') lean = 0.32; else if (st === 'recover') lean = 0.12;
  for (const s of [-1, 1]) { const o = s * fo; limb(ctx, [[s * 4, -20], [s * 3 + o * 0.6, -10], [s * 2 + o, -3]], 6, '#2a2026', e.id + 1 + s); feet(ctx, s * 2 + o + 2, 0, e.id + 3 + s); }
  ctx.save(); ctx.rotate(lean); ctx.translate(0, bob);
  // back arm: a fist wrapped in prayer-chain
  limb(ctx, [[-6, -40], [-12, -30], [-10, -22]], 6.5, RC(C.robeS), e.id + 5);
  // robe with a ragged, swaying hem
  const hem = (i) => Math.sin(t * 6 + i * 1.7) * (run ? 3 : 1.2);
  rob(ctx, [[-11, -46], [9, -48], [14, -32], [16, -12], [17 + hem(0), -2], [10, -6], [5, -1 + hem(1)], [-1, -6], [-6, -1 + hem(2)], [-11, -5], [-16 + hem(3), -2], [-15, -18], [-14, -34]], e.id + 6, -48, 0);
  // tabard with the broken-halo sigil
  cel(ctx, [[-2, -44], [8, -45], [9, -12], [3, -8], [-3, -12]], RC(C.red), RC('#5c1a1e'), { seed: e.id + 7, lw: 2.2, j: 0.3 });
  drawSigil(ctx, 3, -30, 0.55, '#ffd36a', 1.4);
  // rope belt, a dangling bone charm
  line(ctx, [[-14, -22], [0, -20], [15, -22]], 3.2, colr('#a88a5a'), e.id + 8, 0.3);
  line(ctx, [[-8, -21], [-10, -14]], 1.4, colr('#a88a5a'), e.id + 9, 0.2); drawGooseSkull(ctx, -11, -12, 0.28, C.bone, C.boneS);
  // spiked leather pauldron
  cel(ctx, ePts(-2, -44, 10, 6, 8, -0.2), '#4a3428', '#22160e', { seed: e.id + 10, smooth: true, lw: 2.4 });
  for (let i = 0; i < 3; i++) shp(ctx, [[-8 + i * 5, -48], [-6 + i * 5, -48], [-8 + i * 5, -55 - (i === 1 ? 2 : 0)]], C.steel, { seed: e.id + 11 + i, lw: 1.4, j: 0.1 });
  // neck: a long S-curve rising from a spiked collar
  const np = [[2, -46], [9, -55], [3, -64], [9, -72]];
  swanNeck(ctx, np, 8, e.id + 14);
  line(ctx, [[-5, -47], [9, -48]], 3.4, colr('#3a2a20'), e.id + 15, 0.2);
  cultHead(ctx, np[3][0] + 1, np[3][1] - 2, e.id + 20, { hood: 'horn', open: st === 'windup' || st === 'lunge' ? 1 : 0 });
  // cleaver arm
  let aa = 0.9 + Math.sin(t * 2.6) * 0.06;
  if (st === 'windup') aa = -2.3 + Math.sin(t * 60) * 0.08; else if (st === 'lunge') aa = 1.1; else if (st === 'recover') aa = 1.3; else if (run) aa = 0.6 + Math.sin(ph) * 0.3;
  ctx.save(); ctx.translate(4, -42); ctx.rotate(aa);
  limb(ctx, [[0, 0], [8, 1], [15, 0]], 7, RC(C.robe), e.id + 30);
  circ(ctx, 16, 0, 3.6, C.white, 1.8);
  ctx.translate(16, 0); ctx.rotate(-0.15); rustCleaver(ctx, e.id + 31, 0.95);
  ctx.restore();
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 30, t);
}

// ---------- the pigeon gunner: flak-armoured, iridescent, a drum-fed stubber ----------
function pigeonBody(ctx, e, bob, cloak) {
  const id = e.id;
  shp(ctx, [[-8, -4], [-2, -4], [0, 0], [-10, 0]], '#d98a8a', { lw: 2.2, j: 0.3, seed: id + 1 }); shp(ctx, [[2, -4], [8, -4], [10, 0], [0, 0]], '#d98a8a', { lw: 2.2, j: 0.3, seed: id + 2 });
  cel(ctx, [[-16, -18 + bob], [-32, -28 + bob], [-34, -22 + bob], [-30, -12 + bob]], '#4a4f5c', '#2a2e36', { seed: id + 3, lw: 2.4 }); // tail fan
  gfill(ctx, ePts(0, -20 + bob, 20, 17, 12), ['#b8c0cc', '#8a92a0', '#4a505c'], 0, -37 + bob, 0, -3 + bob, { seed: id + 4, smooth: true, lw: 2.8, rim: 'rgba(255,255,255,0.5)', rdx: -2, rdy: 2 });
  // iridescent neck
  ctx.save(); ctx.beginPath(); ctx.ellipse(8, -32 + bob, 9, 7, 0.3, 0, TAU); const g = ctx.createLinearGradient(0, -38 + bob, 14, -26 + bob); g.addColorStop(0, ART.flash ? '#fff' : '#4ab08a'); g.addColorStop(1, ART.flash ? '#fff' : '#8a4ab0'); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  if (cloak) rob(ctx, [[-22, -40 + bob], [6, -44 + bob], [12, -24 + bob], [-4, -6 + bob], [-24, -12 + bob]], id + 5, -44 + bob, -6 + bob, { a: '#3a3a44', b: '#2a2a32', c: '#141418' });
  else {
    rob(ctx, [[-18, -34 + bob], [-2, -38 + bob], [4, -28 + bob], [0, -10 + bob], [-18, -12 + bob]], id + 5, -38 + bob, -10 + bob); // flak vest
    for (let i = 0; i < 3; i++) line(ctx, [[-16, -30 + i * 7 + bob], [0, -32 + i * 7 + bob]], 1.6, colr('#140608'), id + 6 + i, 0.1);
    drawSigil(ctx, -9, -22 + bob, 0.55, '#e0583a', 1.4);
  }
  line(ctx, [[-12, -34 + bob], [12, -6 + bob]], 5, colr('#4a2e1a'), id + 10, 0.2); // bandolier
  for (let i = 0; i < 5; i++) { const k = 0.1 + i * 0.18; cel(ctx, [[lerp(-12, 12, k) - 1.6, lerp(-34, -6, k) + bob - 3], [lerp(-12, 12, k) + 1.6, lerp(-34, -6, k) + bob - 3], [lerp(-12, 12, k) + 1.6, lerp(-34, -6, k) + bob + 3], [lerp(-12, 12, k) - 1.6, lerp(-34, -6, k) + bob + 3]], C.brass, C.brassS, { seed: id + 11 + i, lw: 1.2, j: 0 }); }
}
function pigeonHead(ctx, e, bob, hood, eyeBig) {
  const id = e.id, hx = 11, hy = -42 + bob;
  gfill(ctx, ePts(hx, hy, 10, 9, 10), ['#c8d0dc', '#929aa9', '#5c6270'], 0, hy - 9, 0, hy + 9, { seed: id + 20, smooth: true, lw: 2.6, rim: 'rgba(255,255,255,0.5)', rdx: -2 });
  shp(ctx, [[19, hy - 1], [28, hy + 2], [19, hy + 4]], '#3a3436', { seed: id + 21, lw: 2, j: 0.2 }); circ(ctx, 20, hy - 2, 2, '#eee', 1);
  if (hood) heretichood(ctx, hx, hy + 2, id + 22, hood[0], hood[1], true, 0.9);
  else { metal(ctx, [[hx - 10, hy - 2], [hx - 8, hy - 10], [hx + 6, hy - 12], [hx + 11, hy - 6], [hx + 4, hy - 4]], id + 23, hy - 12, hy - 2, { cols: ['#8a8070', '#5a5040', '#2a2418'] }); }
  // goggles / monocle
  circ(ctx, hx + 4, hy - 1, eyeBig ? 4.6 : 3.8, colr(C.brass), 1.8); eyeGlow(ctx, hx + 4, hy - 1, eyeBig ? 2.8 : 2.2, '#ff3a1a', '#fff0c0');
}
function drawPigeon(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const bob = Math.sin(t * 4) * 1.2;
  pigeonBody(ctx, e, bob, false);
  pigeonHead(ctx, e, bob, null, false);
  ctx.save(); ctx.translate(6, -24 + bob);
  let aa = e.aimA || 0; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); ctx.rotate(clamp(aa, -1.2, 1.2));
  metal(ctx, [[-6, -6], [28, -7], [30, 4], [-6, 4]], e.id + 30, -7, 4, { cols: ['#5a5450', '#36312e', '#1a1716'] });
  metal(ctx, [[28, -5], [46, -5], [46, 2], [28, 2]], e.id + 31, -5, 2);
  for (const x of [32, 37, 42]) line(ctx, [[x, -5], [x, 2]], 1.2, INK, e.id + 32 + x, 0);
  cel(ctx, ePts(10, 7, 7, 6.5, 10), C.brass, C.brassS, { seed: e.id + 35, smooth: true, lw: 2.2 }); circ(ctx, 10, 7, 2.4, '#5a3a10', 0); // drum
  if (e.state === 'aim' && Math.sin(t * 40) > 0) star(ctx, 49, -1.5, 12, 3, 4, t * 4, '#fff6a0');
  if (e.muzzle > 0) { star(ctx, 51, -1.5, 18, 5, 6, ART.boil, '#ffd36a'); star(ctx, 51, -1.5, 9, 3, 5, ART.boil + 2, '#fff6d0'); }
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 18, t);
}
function drawMarksman(ctx, e) {
  const f = e.face, t = e.t;
  if (e.state === 'aim') {
    const ox = e.cx + Math.cos(e.aimA) * 40, oy = e.y + 16 + Math.sin(e.aimA) * 40;
    let x = ox, y = oy; for (let d = 0; d < 1100 && !solidPx(x, y); d += 12) { x += Math.cos(e.aimA) * 12; y += Math.sin(e.aimA) * 12; }
    const lock = e.aimT < 0.3, a = lock ? (Math.sin(t * 60) > 0 ? 1 : 0.3) : 0.5;
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.lineWidth = lock ? 5 : 3; ctx.strokeStyle = 'rgba(255,40,20,0.35)'; ctx.stroke(); ctx.lineWidth = lock ? 2 : 1.2; ctx.strokeStyle = '#ff3a1a'; ctx.stroke();
    circ(ctx, x, y, lock ? 6 : 4, '#ff2a1a', 0); ctx.restore();
  }
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  pigeonBody(ctx, e, 0, true);
  pigeonHead(ctx, e, 0, ['#2a2a32', '#141418'], true);
  ctx.save(); ctx.translate(4, -24);
  let aa = e.aimA || 0; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); ctx.rotate(clamp(aa, -1.3, 1.3));
  cel(ctx, [[-10, -3], [14, -5], [34, -4], [34, 3], [-8, 5]], C.wood, C.woodS, { seed: e.id + 40, lw: 2.2 });
  metal(ctx, [[30, -2.5], [70, -2.5], [70, 1], [30, 1]], e.id + 41, -2.5, 1, { lw: 1.8 });
  metal(ctx, [[12, -11], [32, -11], [32, -6], [12, -6]], e.id + 42, -11, -6, { cols: ['#5a5450', '#2a2622', '#100e0c'], lw: 1.8 });
  circ(ctx, 32, -8.5, 2.4, '#ff3a1a', 1.2);
  line(ctx, [[50, 1], [46, 10]], 1.6, INK, e.id + 43, 0.1); line(ctx, [[52, 1], [56, 10]], 1.6, INK, e.id + 44, 0.1); // bipod
  if (e.muzzle > 0) star(ctx, 74, -1, 22, 6, 6, ART.boil, '#ffd36a');
  ctx.restore();
  ART.flash = false; ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 20, t);
}

// ---------- the Brute: an armoured hulk behind a door-shield ----------
function drawBrute(ctx, e) {
  const f = e.face, t = e.t, st = e.state;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 20 && e.onGround, ph = t * (st === 'charge' ? 18 : 8);
  const fo = walk ? Math.sin(ph) * 8 : 0, bob = walk ? -Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2) * 0.8;
  for (const s of [-1, 1]) { const o = s * fo; limb(ctx, [[s * 9, -24], [s * 10 + o * 0.5, -12], [s * 10 + o, -4]], 12, s > 0 ? '#3a2a34' : '#24161e', e.id + 1 + s); metal(ctx, [[s * 10 + o - 11, -8], [s * 10 + o + 12, -8], [s * 10 + o + 14, 1], [s * 10 + o - 13, 1]], e.id + 3 + s, -8, 1, { cols: ['#5a5460', '#36323a', '#1a161c'] }); }
  // club arm (behind)
  let ca = -0.6 + Math.sin(t * 2) * 0.04;
  if (st === 'smashWind') ca = -2.6 + Math.sin(t * 50) * 0.05; else if (st === 'smash') ca = 1.2; else if (st === 'recover') ca = 0.9;
  ctx.save(); ctx.translate(-12, -64 + bob); ctx.rotate(ca);
  limb(ctx, [[0, 0], [12, 1], [20, 0]], 12, '#3e2638', e.id + 5);
  cel(ctx, [[16, -4], [46, -5], [46, 5], [16, 4]], C.wood, C.woodS, { seed: e.id + 6, lw: 2.6 });
  for (const x of [22, 34]) line(ctx, [[x, -5], [x, 5]], 2.4, colr('#4a4a52'), e.id + 7 + x, 0.1);
  metal(ctx, ePts(54, 0, 14, 12, 10), e.id + 8, -12, 12, { smooth: true, cols: ['#8a8590', '#55505a', '#2a262e'] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; shp(ctx, [[54 + Math.cos(a - 0.25) * 11, Math.sin(a - 0.25) * 11], [54 + Math.cos(a) * 22, Math.sin(a) * 22], [54 + Math.cos(a + 0.25) * 11, Math.sin(a + 0.25) * 11]], '#d0d4dc', { seed: e.id + 9 + i, lw: 1.8, j: 0.1 }); }
  if (st === 'smashWind' && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 54, 0, 34, 'rgba(255,90,40,0.5)'); ctx.restore(); }
  ctx.restore();
  // hulking hunched torso
  rob(ctx, [[-28, -62 + bob], [-10, -74 + bob], [14, -72 + bob], [28, -52 + bob], [26, -18], [-26, -16], [-34, -40 + bob]], e.id + 10, -74 + bob, -16, { a: '#5a3450', b: '#45293f', c: '#1e0e18' });
  metal(ctx, [[-20, -58 + bob], [12, -62 + bob], [20, -42 + bob], [14, -26], [-18, -26], [-24, -42 + bob]], e.id + 11, -62 + bob, -26, { cols: ['#a8acb4', '#6a6e78', '#30343c'] });
  for (let i = 0; i < 4; i++) circ(ctx, -16 + i * 10, -56 + bob + i * -0.8, 1.8, INK, 0);
  drawSigil(ctx, -2, -44 + bob, 0.9, RC(C.red), 2.2);
  line(ctx, [[-28, -22], [26, -24]], 6, colr('#3a2418'), e.id + 12, 0.3);
  for (let i = 0; i < 3; i++) drawGooseSkull(ctx, -16 + i * 14, -22, 0.32, C.bone, C.boneS);
  // great spiked pauldron
  metal(ctx, ePts(-8, -66 + bob, 22, 13, 12, -0.15), e.id + 13, -79 + bob, -53 + bob, { smooth: true });
  for (let i = 0; i < 4; i++) shp(ctx, [[-22 + i * 9, -74 + bob], [-25 + i * 9, -92 + bob - (i === 1 || i === 2 ? 6 : 0)], [-16 + i * 9, -75 + bob]], '#d8dce4', { seed: e.id + 14 + i, lw: 2, j: 0.15 });
  // neck + iron-masked head with great horns
  swanNeck(ctx, [[4, -66 + bob], [13, -78 + bob], [12, -90 + bob]], 13, e.id + 20);
  cultHead(ctx, 16, -96 + bob, e.id + 30, { s: 1.35, hood: 'iron', open: st === 'smashWind' ? 1 : 0 });
  horn(ctx, 8, -108 + bob, 0.75, -2.4, C.bone, C.boneS, e.id + 31); horn(ctx, 18, -110 + bob, 0.6, -1.2, C.bone, C.boneS, e.id + 32);
  // the door-shield
  const down = e.shieldDown > 0 || e.stun > 0;
  ctx.save(); ctx.translate(26, -42 + bob);
  if (down) { ctx.translate(-4, 22); ctx.rotate(0.9); } else if (st === 'charge') ctx.rotate(-0.1);
  metal(ctx, [[-7, -40], [13, -42], [16, 38], [-7, 40]], e.id + 40, -42, 40, { cols: ['#9a9aa6', '#62626e', '#2a2a32'], lw: 3.4 });
  line(ctx, [[-5, -30], [14, -31]], 3, colr('#3a3a44'), e.id + 41, 0.1); line(ctx, [[-5, 28], [15, 27]], 3, colr('#3a3a44'), e.id + 42, 0.1);
  for (const [rx, ry] of [[-2, -36], [10, -36], [-2, 34], [10, 34]]) circ(ctx, rx, ry, 2, '#c9b48a', 1);
  drawGooseSkull(ctx, 4, -12, 0.65, C.bone, C.boneS);
  drawSigil(ctx, 4, 12, 1.1, RC(C.red), 2.4);
  if (st === 'charge' && !ART.flash) for (let i = 0; i < 3; i++) line(ctx, [[22, -20 + i * 18], [34 + i * 4, -20 + i * 18]], 2, 'rgba(255,240,220,0.7)', e.id + 43 + i, 0.2);
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 40, t);
}

// ---------- the Preacher: mitred, robed, a sigil-staff burning with the hex ----------
function drawPreacher(ctx, e) {
  const f = e.face, t = e.t, cast = e.state === 'cast';
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 15, bob = walk ? -Math.abs(Math.sin(t * 9)) * 2 : Math.sin(t * 2) * 1;
  // staff (behind)
  const sa = cast ? -1.9 + Math.sin(t * 30) * 0.05 : -1.45;
  ctx.save(); ctx.translate(10, -40 + bob); ctx.rotate(sa);
  cel(ctx, [[-30, -2.5], [42, -2.5], [42, 2.5], [-30, 2.5]], '#3a2418', '#1e120a', { seed: e.id + 1, lw: 2.2, j: 0.2 });
  ctx.translate(48, 0); ctx.rotate(-sa);
  circ(ctx, 0, 0, 9, colr(C.gold), 2); drawSigil(ctx, 0, 0, 0.9, cast ? '#f0a0ff' : RC(C.red), 2);
  if (cast && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 40, 'rgba(210,110,255,0.7)'); ctx.restore(); }
  ctx.restore();
  // long layered vestments
  rob(ctx, [[-14, -52 + bob], [12, -54 + bob], [18, -30], [23, -2], [-23, 0], [-19, -30]], e.id + 2, -54, 0);
  cel(ctx, [[-4, -52 + bob], [6, -52 + bob], [9, -2], [-7, -2]], '#e8dcc4', '#a8987c', { seed: e.id + 3, lw: 2.2 }); // stole
  for (let i = 0; i < 3; i++) drawSigil(ctx, 1, -42 + i * 12 + bob, 0.45, colr(C.gold), 1.4);
  line(ctx, [[-17, -30], [19, -31]], 3, colr(C.gold), e.id + 4, 0.3);
  for (let i = 0; i < 3; i++) { const x = -14 + i * 4; line(ctx, [[x, -30], [x - 1, -18 - i * 2]], 1.2, colr(C.gold), e.id + 5 + i, 0.1); circ(ctx, x - 1, -17 - i * 2, 1.8, colr(C.gold), 1); } // censer chains
  swanNeck(ctx, [[2, -52 + bob], [8, -62 + bob], [4, -72 + bob], [10, -80 + bob]], 8, e.id + 10);
  cultHead(ctx, 11, -82 + bob, e.id + 20, { hood: 'mitre', open: cast ? 1 : 0, eye: cast ? '#e080ff' : '#ff3a1a' });
  // raised hand
  limb(ctx, [[4, -46 + bob], [14, -50 + bob], [cast ? 22 : 16, cast ? -60 : -44]], 5.5, RC(C.robe), e.id + 30);
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 40, t);
}

// ---------- the Zealot: a flayed penitent with twin flails ----------
function drawZealot(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * 16, fo = run ? Math.sin(ph) * 7 : 0;
  for (const s of [-1, 1]) { const o = s * fo; limb(ctx, [[s * 4, -20], [s * 4 + o * 0.6, -10], [s * 5 + o, -3]], 5, '#c8a090', e.id + 1 + s); feet(ctx, s * 5 + o + 2, 0, e.id + 3 + s); }
  ctx.rotate(run ? 0.15 : e.state === 'leap' ? 0.3 : 0);
  rob(ctx, [[-11, -23], [11, -23], [13, -8], [6, -4], [0, -9], [-6, -4], [-13, -8]], e.id + 5, -23, -4, { a: '#5a3a2a', b: '#4a2a20', c: '#200e08' });
  gfill(ctx, [[-11, -47], [9, -49], [12, -24], [-10, -22]], ['#f0d8c4', '#d8b8a0', '#8a6850'], 0, -49, 0, -22, { seed: e.id + 6, lw: 2.6, rim: 'rgba(255,240,220,0.6)', rdx: -2 });
  for (let i = 0; i < 4; i++) line(ctx, [[-9 + i * 5, -45], [-3 + i * 5, -28]], 1.6, colr('#a01c14'), e.id + 7 + i, 0.4);
  line(ctx, [[-10, -40], [10, -42]], 2, colr('#3a2a20'), e.id + 11, 0.2); // a rope of nails across the chest
  for (let i = 0; i < 4; i++) shp(ctx, [[-8 + i * 5, -41], [-6 + i * 5, -41], [-7 + i * 5, -36]], C.steel, { seed: e.id + 12 + i, lw: 1, j: 0 });
  swanNeck(ctx, [[0, -47], [6, -57], [2, -65], [8, -72]], 7, e.id + 16);
  cultHead(ctx, 9, -74, e.id + 20, { hood: 'cowl', hc: '#4a2a20', open: e.state === 'flail' ? 1 : 0 });
  cel(ctx, [[3, -79], [16, -78], [17, -73], [4, -73]], '#4a2a20', '#200e08', { seed: e.id + 25, lw: 1.8 }); // blindfold
  const sw = e.state === 'flail' ? (1 - e.st / 0.35) * 5 : t * 9;
  for (const [ax, k] of [[-6, 0], [6, Math.PI]]) {
    const a = sw + k, bx = ax + Math.cos(a) * 22, by = -40 + Math.sin(a) * 22;
    flailChain(ctx, ax, -40, bx, by, 4, '#8a8f98');
    star(ctx, bx, by, 6.5, 3.5, 6, a, colr('#6b6b73')); circ(ctx, bx, by, 3.6, '#a8aab0', 1.6);
  }
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 30, t);
}

// ---------- the Standard-Bearer: rallying banner, chainmail ----------
function drawBearer(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  cel(ctx, [[-14, -146], [-9, -146], [-9, -2], [-14, -2]], '#3a2418', '#1e120a', { seed: e.id + 1, lw: 2.4, j: 0.2 });
  cel(ctx, [[-20, -140], [-3, -140], [-3, -136], [-20, -136]], C.gold, C.goldS, { seed: e.id + 2, lw: 2, j: 0.1 });
  const wv = (k) => Math.sin(t * 4 + k) * 5;
  rob(ctx, [[-10, -136], [-64, -134 + wv(0)], [-68, -80 + wv(1)], [-54, -90 + wv(2)], [-40, -72 + wv(3)], [-26, -86 + wv(2)], [-10, -76]], e.id + 3, -136, -72, { a: '#a5241a', b: '#7a1a14', c: '#3a0806' });
  line(ctx, [[-12, -128], [-62, -126 + wv(0)]], 2.4, colr(C.gold), e.id + 4, 0.2);
  drawSigil(ctx, -38, -108 + wv(1) * 0.5, 1.5, colr(C.gold), 2.8);
  drawGooseSkull(ctx, -12, -154, 0.85, C.bone, C.boneS);
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, -12, -154, 30, `rgba(255,80,40,${0.4 + Math.sin(t * 6) * 0.15})`); ctx.restore(); }
  const walk = Math.abs(e.vx) > 10 ? Math.sin(t * 10) * 5 : 0;
  feet(ctx, -2 + walk, 0, e.id + 5, '#2a2026'); feet(ctx, 6 - walk, 0, e.id + 6, '#2a2026');
  rob(ctx, [[-13, -48], [11, -50], [16, -26], [18, -2], [-16, -2], [-16, -26]], e.id + 7, -50, -2);
  metal(ctx, [[-12, -46], [10, -48], [13, -30], [-13, -28]], e.id + 8, -48, -28, { cols: ['#a8acb4', '#6a6e78', '#30343c'], lw: 2.2 }); // mail
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) circ(ctx, -9 + c * 5 + (r % 2) * 2.5, -44 + r * 4.5, 1.1, 'rgba(20,20,26,0.6)', 0);
  line(ctx, [[-14, -28], [16, -29]], 3.4, colr(C.gold), e.id + 9, 0.3);
  swanNeck(ctx, [[2, -48], [9, -60], [3, -70], [10, -80]], 8, e.id + 10);
  cultHead(ctx, 11, -82, e.id + 20, { hood: 'horn', open: Math.sin(t * 3) > 0.7 ? 1 : 0 });
  limb(ctx, [[0, -42], [-8, -46], [-11, -52]], 6, RC(C.robe), e.id + 30);
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 40, t);
}

// ---------- small fry ----------
function drawRat(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const sc = Math.sin(t * 30) * 2;
  line(ctx, [[-10, -6], [-20, -10 + Math.sin(t * 8) * 3], [-28, -6]], 2.4, colr('#c88a8a'), e.id + 1, 0.3); // tail
  for (const s of [-1, 1]) line(ctx, [[s * 4, -4], [s * 4 + sc * s, 0]], 2, INK, e.id + 2 + s, 0.1);
  gfill(ctx, ePts(0, -7, 12, 6.5, 10), ['#8a6a5a', '#5a4034', '#2a1a14'], 0, -14, 0, 0, { seed: e.id + 4, smooth: true, lw: 2.2, rim: 'rgba(255,220,200,0.45)' });
  for (let i = 0; i < 4; i++) shp(ctx, [[-8 + i * 4, -12], [-6 + i * 4, -12], [-8 + i * 4, -17]], '#4a3028', { seed: e.id + 5 + i, lw: 1.2, j: 0.1 }); // mangy spines
  cel(ctx, [[8, -10], [16, -7], [9, -3]], '#7a5a4a', '#4a3028', { seed: e.id + 9, lw: 2, j: 0.2 });
  circ(ctx, 6, -12, 2.6, '#c88a8a', 1.4);
  eyeGlow(ctx, 10, -8.5, 1.4, '#ff3a1a', '#fff0c0');
  ART.flash = false;
  ctx.restore();
}
function drawServo(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = Math.sin(t * 32) * 0.7;
  for (const [ox, k] of [[-2, -1], [2, 1]]) {
    ctx.save(); ctx.translate(ox - 4, -4); ctx.rotate(fl * k * 0.6 - 0.3);
    metal(ctx, [[0, 0], [-16, -16], [-28, -12], [-22, -5], [-26, 0], [-12, 3]], e.id + (k > 0 ? 1 : 2), -16, 3, { cols: ['#b0b4bc', '#80858e', '#4f535b'], lw: 2.2 });
    ctx.restore();
  }
  line(ctx, [[-4, 8], [-6 + Math.sin(t * 3) * 3, 20], [-3, 27]], 2, INK, e.id + 3, 0.3);
  line(ctx, [[3, 8], [5 + Math.sin(t * 3 + 1) * 3, 18]], 2, colr('#c04020'), e.id + 4, 0.3);
  metal(ctx, [[-10, 3], [9, 3], [7, 12], [-8, 12]], e.id + 5, 3, 12, { cols: ['#e8b850', '#c48c3a', '#7a5420'] });
  gfill(ctx, ePts(0, -3, 11.5, 9.5, 10), ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -12, 0, 6, { seed: e.id + 6, smooth: true, lw: 2.4, rim: 'rgba(255,255,240,0.6)' });
  cel(ctx, [[8, -6], [24, -2], [8, 3]], C.bone, C.boneS, { seed: e.id + 7, lw: 2.2, j: 0.3 });
  circ(ctx, -4, -4, 3.4, '#140808', 0);
  circ(ctx, 3, -4, 5, colr(C.brass), 1.6); eyeGlow(ctx, 3, -4, e.state === 'windup' ? 3.4 : 2.4, '#ff2a1a', '#fff0c0');
  for (let i = 0; i < 3; i++) shp(ctx, [[-8 + i * 5, -10], [-10 + i * 5, -20 - (i % 2) * 4], [-5 + i * 5, -11]], C.steel, { seed: e.id + 20 + i, lw: 1.4, j: 0.2 });
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 12, t);
}
function drawCrow(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = Math.sin(t * 18);
  const wing = (k, sc) => { ctx.save(); ctx.translate(-4, -6); ctx.rotate(k); ctx.scale(1, sc); for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(-2.4 + i * 0.18); featherShape(ctx, 34 - i * 4, 9, e.id + i * 3 + (sc < 0 ? 20 : 0), ['#4a4256', '#241e2c', '#0a080e'], 'rgba(200,150,255,0.35)'); ctx.restore(); } ctx.restore(); };
  wing(-0.2 + fl * 0.8, 1);
  line(ctx, [[-2, 12], [-4, 20]], 2.5, colr('#d9a030'), e.id + 2, 0.2); line(ctx, [[4, 12], [5, 20]], 2.5, colr('#d9a030'), e.id + 3, 0.2);
  cel(ctx, [[-18, 2], [-30, -4], [-28, 4], [-32, 8], [-20, 8]], '#2a2430', '#141018', { seed: e.id + 4, lw: 2.2 });
  gfill(ctx, ePts(0, 2, 16, 11, 10), ['#4a4256', '#2e2834', '#0e0a12'], 0, -9, 0, 13, { seed: e.id + 5, smooth: true, lw: 2.6, rim: 'rgba(200,160,255,0.45)' });
  metal(ctx, [[-6, 4], [6, 4], [6, 13], [-6, 13]], e.id + 6, 4, 13, { cols: ['#8a6a3a', '#6b4a2a', '#3e2a16'], lw: 2 }); // bomb sling
  circ(ctx, 0, 16, 5, '#1a1410', 2); star(ctx, 0, 10, 3, 1.5, 5, t * 20, '#ffd36a');
  gfill(ctx, ePts(12, -8, 9, 8, 9), ['#4a4256', '#2e2834', '#0e0a12'], 0, -16, 0, 0, { seed: e.id + 7, smooth: true, lw: 2.4 });
  cel(ctx, [[6, -14], [18, -16], [22, -8], [16, -2], [8, -4]], C.bone, C.boneS, { seed: e.id + 80, lw: 2, j: 0.3 }); // skull mask
  shp(ctx, [[18, -10], [31, -6], [18, -3]], '#e0b030', { seed: e.id + 8, lw: 2, j: 0.2 });
  eyeGlow(ctx, 14, -9, 1.6, '#ff3a1a', '#fff0c0');
  wing(0.3 - fl * 0.8, -1);
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 12, t);
}
function drawDuck(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  const lit = e.fuse > 0;
  ART.flash = e.flash > 0 || (lit && Math.sin(t * 60) > 0);
  const run = Math.abs(e.vx) > 20, ph = t * 24, l = run ? Math.sin(ph) * 5 : 0;
  feet(ctx, -3 + l, 0, e.id + 1); feet(ctx, 4 - l, 0, e.id + 2);
  for (let i = 0; i < 3; i++) gfill(ctx, [[-17 + i * 5, -27], [-12 + i * 5, -27], [-12 + i * 5, -8], [-17 + i * 5, -8]], ['#e84a30', '#c42a20', '#5a0a08'], -17 + i * 5, 0, -12 + i * 5, 0, { seed: e.id + 3 + i, lw: 1.8 });
  line(ctx, [[-17, -20], [-3, -20]], 2, colr('#3a2a1e'), e.id + 6, 0.1);
  line(ctx, [[-11, -27], [-14, -33], [-10, -37]], 1.8, INK, e.id + 7, 0.4);
  star(ctx, -10, -38, lit ? 10 : 5, 2, 5, t * 20, lit ? '#ffffff' : '#ffd36a');
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, -10, -38, lit ? 30 : 14, 'rgba(255,200,80,0.7)'); ctx.restore(); }
  gfill(ctx, ePts(0, -13, 13, 10, 10), ['#fff07a', '#f4d23a', '#a87a10'], 0, -23, 0, -3, { seed: e.id + 8, smooth: true, lw: 2.4, rim: 'rgba(255,255,220,0.7)' });
  gfill(ctx, ePts(8, -25, 8.5, 8, 9), ['#fff07a', '#f4d23a', '#a87a10'], 0, -33, 0, -17, { seed: e.id + 9, smooth: true, lw: 2.4 });
  heretichood(ctx, 7, -24, e.id + 90, C.robe, C.robeS, true, 0.7);
  shp(ctx, [[14, -25], [25, -23], [25, -20], [14, -20]], '#f28a22', { seed: e.id + 10, lw: 2, j: 0.2 });
  eyeGlow(ctx, 11, -26, 1.6, lit ? '#ffffff' : '#ff3a1a', '#fff0c0');
  line(ctx, [[8, -31], [14, -29]], 2.2, INK, e.id + 11, 0.2);
  ART.flash = false;
  ctx.restore();
}
function drawGargoyle(ctx, e) {
  const f = e.face, t = e.t, perch = e.state === 'perch';
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = perch ? 0.2 : Math.sin(t * 22) * 0.8, stone = ['#a8a8b0', '#7a7a82', '#3a3a42'];
  for (const k of [-1, 1]) { ctx.save(); ctx.translate(-6, -8); ctx.scale(1, k); ctx.rotate(perch ? -0.9 : -0.3 + fl * 0.6);
    gfill(ctx, [[0, 0], [-14, -22], [-38, -32], [-30, -20], [-42, -14], [-26, -8], [-32, -1], [-10, 4]], stone, 0, -32, 0, 4, { seed: e.id + (k > 0 ? 1 : 2), lw: 2.4, rim: 'rgba(255,255,255,0.35)' });
    for (const [x0, y0] of [[-14, -20], [-30, -18], [-26, -7]]) line(ctx, [[-2, 0], [x0, y0]], 1.4, colr('#3a3a42'), e.id + 3 + x0, 0.1);
    ctx.restore(); }
  gfill(ctx, ePts(0, 2, 18, 14, 10), stone, 0, -12, 0, 16, { seed: e.id + 6, smooth: true, lw: 2.8, rim: 'rgba(255,255,255,0.4)' });
  line(ctx, [[-10, -4], [-4, 4], [-8, 10]], 1.4, colr('#3a3a42'), e.id + 7, 0.3); // cracks
  gfill(ctx, ePts(14, -10, 11, 9, 9), stone, 0, -19, 0, -1, { seed: e.id + 8, smooth: true, lw: 2.4 });
  cel(ctx, [[20, -12], [36, -8], [32, -4], [20, -4]], '#6a6a72', '#34343a', { seed: e.id + 9, lw: 2, j: 0.2 });
  for (let i = 0; i < 3; i++) shp(ctx, [[22 + i * 4, -4.5], [24 + i * 4, -4.5], [23 + i * 4, -1.5]], '#e8e8e0', { seed: e.id + 10 + i, lw: 0.8, j: 0 });
  for (const hx of [8, 15]) horn(ctx, hx, -17, 0.4, -2.0 + hx * 0.06, C.bone, C.boneS, e.id + 14 + hx);
  if (perch) circ(ctx, 16, -11, 2.4, '#5a2a20', 1.2); else eyeGlow(ctx, 16, -11, 2.4, '#ff6a1a', '#fff0c0');
  if (perch) { line(ctx, [[-10, 6], [-14, 16]], 3, INK, e.id + 20, 0.2); line(ctx, [[8, 6], [12, 16]], 3, INK, e.id + 21, 0.2); }
  ART.flash = false; ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 14, t);
}
