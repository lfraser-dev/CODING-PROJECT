'use strict';
// Weapons, new heretics, minibosses, the Black Swan and the exit gate.

const SMEAR_COL = { chainfist: [255, 200, 140], chainsword: [255, 236, 190], hammer: [190, 228, 255], halberd: [255, 220, 150], talons: [255, 250, 230], greataxe: [255, 170, 150], sabre: [170, 225, 255], flail: [255, 210, 140], powerfist: [160, 210, 255], powersword: [140, 200, 255], crozius: [255, 225, 150], chainaxe: [255, 190, 150], eviscerator: [255, 200, 170], glaive: [255, 140, 120] };
// ---------- new heretics ----------
function drawBrute(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 20 && e.onGround, ph = t * (e.state === 'charge' ? 18 : 8);
  const fo = walk ? Math.sin(ph) * 8 : 0, bob = walk ? -Math.abs(Math.sin(ph)) * 3 : 0;
  limb(ctx, [[-8, -22], [-10 + fo, -2]], 11, '#2a1c24', e.id + 1);
  limb(ctx, [[8, -22], [10 - fo, -2]], 11, '#2a1c24', e.id + 2);
  shp(ctx, [[-20 + fo, -6], [-2 + fo, -6], [0 + fo, 1], [-22 + fo, 1]], '#1a1216', { lw: 2.5, j: 0.3 });
  shp(ctx, [[0 - fo, -6], [18 - fo, -6], [20 - fo, 1], [-2 - fo, 1]], '#1a1216', { lw: 2.5, j: 0.3 });
  // club arm (behind shield)
  let ca = -0.6;
  if (e.state === 'smashWind') ca = -2.6 + Math.sin(t * 50) * 0.05;
  else if (e.state === 'smash') ca = 1.2;
  else if (e.state === 'recover') ca = 0.9;
  ctx.save(); ctx.translate(-10, -62 + bob); ctx.rotate(ca);
  limb(ctx, [[0, 0], [18, 0]], 11, '#3e2638', e.id + 3);
  cel(ctx, [[16, -4], [44, -5], [44, 5], [16, 4]], C.wood, C.woodS, { seed: e.id + 4, lw: 2.6 });
  cel(ctx, ePts(50, 0, 12, 10, 8), '#5b5560', '#36323a', { seed: e.id + 5, smooth: true });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; shp(ctx, [[50 + Math.cos(a) * 10, Math.sin(a) * 10 - 2], [50 + Math.cos(a) * 18, Math.sin(a) * 18], [50 + Math.cos(a + 0.3) * 10, Math.sin(a + 0.3) * 10]], '#8a8590', { lw: 1.6, j: 0.2 }); }
  ctx.restore();
  cel(ctx, [[-26, -64 + bob], [12, -70 + bob], [26, -48 + bob], [24, -18], [-26, -16], [-32, -40 + bob]], '#45293f', '#26131f', { seed: e.id + 6 });
  line(ctx, [[-26, -24], [24, -26]], 5, colr('#5a3a22'), e.id + 7, 0.3);
  for (let i = 0; i < 3; i++) drawGooseSkull(ctx, -16 + i * 14, -24, 0.3);
  cel(ctx, ePts(-8, -64 + bob, 20, 12, 10, -0.15), C.steel, C.steelS, { seed: e.id + 8, smooth: true });
  for (let i = 0; i < 3; i++) shp(ctx, [[-20 + i * 9, -72 + bob], [-24 + i * 9, -88 + bob - (i === 1 ? 6 : 0)], [-15 + i * 9, -73 + bob]], C.steel, { seed: e.id + 72 + i, lw: 2, j: 0.2 });
  limb(ctx, [[4, -64 + bob], [12, -76 + bob], [12, -88 + bob]], 13, C.white, e.id + 9);
  const hx = 16, hy = -94 + bob;
  cel(ctx, ePts(hx, hy, 13, 10, 9), C.white, C.whiteS, { seed: e.id + 10, smooth: true });
  cel(ctx, [[hx - 13, hy - 2], [hx - 10, hy - 12], [hx + 8, hy - 14], [hx + 14, hy - 4]], C.steel, C.steelS, { seed: e.id + 11, lw: 2.6 });
  line(ctx, [[hx + 2, hy - 5], [hx + 11, hy - 5]], 3, INK, e.id + 12, 0.2);
  cel(ctx, [[hx - 10, hy - 8], [hx - 22, hy - 18], [hx - 30, hy - 34], [hx - 18, hy - 22], [hx - 6, hy - 13]], C.bone, C.boneS, { seed: e.id + 70, lw: 2.4, j: 0.3 });
  cel(ctx, [[hx + 2, hy - 13], [hx + 6, hy - 26], [hx + 2, hy - 40], [hx + 12, hy - 26], [hx + 10, hy - 12]], C.bone, C.boneS, { seed: e.id + 71, lw: 2.4, j: 0.3 });
  circ(ctx, hx + 7, hy - 5, 2.4, '#ff3a1a', 0);
  cel(ctx, [[hx + 10, hy - 3], [hx + 27, hy + 1], [hx + 26, hy + 5], [hx + 10, hy + 5]], '#d8451d', '#8e2a10', { seed: e.id + 13, lw: 2.6 });
  // the door-shield
  const down = e.shieldDown > 0 || e.stun > 0;
  ctx.save(); ctx.translate(26, -40 + bob);
  if (down) { ctx.translate(-4, 22); ctx.rotate(0.9); }
  else if (e.state === 'charge') ctx.rotate(-0.1);
  cel(ctx, [[-6, -38], [12, -40], [14, 36], [-6, 38]], '#6e6e78', '#3c3c44', { seed: e.id + 14, lw: 3.5 });
  for (const [rx, ry] of [[0, -32], [8, -32], [0, 30], [8, 30]]) circ(ctx, rx, ry, 2, INK, 0);
  drawSigil(ctx, 4, 0, 1.3, '#e0583a');
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 34, t);
}
function drawCrow(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = Math.sin(t * 18);
  ctx.save(); ctx.translate(-4, -6); ctx.rotate(-0.4 + fl * 0.8);
  cel(ctx, [[0, 0], [-14, -22], [-34, -26], [-28, -16], [-38, -12], [-24, -6], [-30, 0], [-10, 4]], '#2a2430', '#141018', { seed: e.id + 1, lw: 2.6 });
  ctx.restore();
  line(ctx, [[-2, 12], [-4, 20]], 2.5, '#d9a030', e.id + 2, 0.2); line(ctx, [[4, 12], [5, 20]], 2.5, '#d9a030', e.id + 3, 0.2);
  cel(ctx, [[-18, 2], [-28, -2], [-26, 6]], '#2a2430', '#141018', { seed: e.id + 4, lw: 2.4 });
  cel(ctx, ePts(0, 2, 16, 11, 10), '#2e2834', '#16121a', { seed: e.id + 5, smooth: true });
  cel(ctx, [[-6, 4], [6, 4], [6, 14], [-6, 14]], '#6b4a2a', '#3e2a16', { seed: e.id + 6, lw: 2.2 });
  circ(ctx, 0, 16, 5, '#1a1410', 2);
  cel(ctx, ePts(12, -8, 9, 8, 9), '#2e2834', '#16121a', { seed: e.id + 7, smooth: true });
  shp(ctx, [[18, -10], [30, -6], [18, -3]], '#e0b030', { seed: e.id + 8, lw: 2.2, j: 0.2 });
  cel(ctx, [[6, -14], [18, -16], [22, -8], [16, -2], [8, -4]], C.bone, C.boneS, { seed: e.id + 80, lw: 2.2, j: 0.3 });
  cel(ctx, [[8, -14], [2, -24], [-4, -26], [4, -18]], C.bone, C.boneS, { seed: e.id + 81, lw: 2, j: 0.2 });
  circ(ctx, 14, -9, 3.4, '#ff3a1a', 1.6);
  ctx.save(); ctx.translate(-4, -6); ctx.rotate(0.3 - fl * 0.8); ctx.scale(1, -1);
  cel(ctx, [[0, 0], [-12, -18], [-30, -22], [-24, -12], [-32, -8], [-14, 2]], '#3a3440', '#1c1820', { seed: e.id + 9, lw: 2.6 });
  ctx.restore();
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
  line(ctx, [[-3, -6], [-4 + l, 0]], 3, '#f28a22', e.id + 1, 0.2); line(ctx, [[3, -6], [4 - l, 0]], 3, '#f28a22', e.id + 2, 0.2);
  for (let i = 0; i < 3; i++) cel(ctx, [[-16 + i * 5, -26], [-12 + i * 5, -26], [-12 + i * 5, -8], [-16 + i * 5, -8]], '#c42a20', '#7a120c', { seed: e.id + 3 + i, lw: 2, j: 0.3 });
  line(ctx, [[-11, -26], [-14, -32], [-10, -36]], 1.8, INK, e.id + 6, 0.4);
  star(ctx, -10, -37, lit ? 9 : 5, 2, 5, t * 20, lit ? '#ffffff' : '#ffd36a');
  cel(ctx, ePts(0, -13, 13, 10, 10), '#f4d23a', '#c49a1a', { seed: e.id + 7, smooth: true });
  cel(ctx, ePts(8, -25, 8.5, 8, 9), '#f4d23a', '#c49a1a', { seed: e.id + 8, smooth: true });
  heretichood(ctx, 7, -24, e.id + 90, C.robe, C.robeS, true, 0.7);
  shp(ctx, [[14, -25], [24, -23], [24, -20], [14, -20]], '#f28a22', { seed: e.id + 10, lw: 2.2, j: 0.2 });
  circ(ctx, 11, -26, 2, INK, 0);
  line(ctx, [[8, -31], [14, -29]], 2.2, INK, e.id + 11, 0.2);
  ART.flash = false;
  ctx.restore();
}

function drawPreacher(ctx, e) {
  const f = e.face, t = e.t, cast = e.state === 'cast';
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 15, bob = walk ? -Math.abs(Math.sin(t * 9)) * 2 : 0;
  // staff (behind)
  const sa = cast ? -1.9 + Math.sin(t * 30) * 0.05 : -1.45;
  ctx.save(); ctx.translate(10, -40 + bob); ctx.rotate(sa);
  cel(ctx, [[-30, -2.5], [40, -2.5], [40, 2.5], [-30, 2.5]], '#3a2418', '#1e120a', { seed: e.id + 1, lw: 2.4, j: 0.3 });
  ctx.translate(44, 0); ctx.rotate(-sa);
  drawSigil(ctx, 0, 0, 1.1, cast ? '#e080ff' : '#c0302a');
  ctx.restore();
  cel(ctx, [[-14, -52 + bob], [12, -54 + bob], [18, -30], [22, -2], [-22, 0], [-18, -30]], C.robe, C.robeS, { seed: e.id + 2 });
  cel(ctx, [[-3, -52 + bob], [5, -52 + bob], [8, -2], [-6, -2]], '#1e1a22', '#0e0a10', { seed: e.id + 3, lw: 2.2 });
  for (let i = 0; i < 3; i++) drawSigil(ctx, 1, -40 + i * 13 + bob, 0.5, C.gold, 1.6);
  line(ctx, [[-16, -30], [18, -31]], 3, colr(C.gold), e.id + 4, 0.3);
  const np = [[2, -52 + bob], [8, -62 + bob], [4, -72 + bob], [10, -82 + bob]];
  limb(ctx, np, 8, C.white, e.id + 5);
  const hx = np[3][0], hy = np[3][1];
  cel(ctx, ePts(hx, hy, 9.5, 7.5, 9), C.white, C.whiteS, { seed: e.id + 6, smooth: true });
  cel(ctx, [[hx + 8, hy - 4], [hx + 22, hy - 1], [hx + 21, hy + 3], [hx + 8, hy + 3]], '#d8451d', '#8e2a10', { seed: e.id + 7, lw: 2.4, j: 0.3 });
  cel(ctx, [[hx - 10, hy + 2], [hx - 8, hy - 16], [hx - 2, hy - 34], [hx + 6, hy - 16], [hx + 6, hy - 2]], C.robe, C.robeS, { seed: e.id + 8, lw: 2.6, j: 0.3 });
  line(ctx, [[hx - 9, hy - 8], [hx + 6, hy - 8]], 2.4, colr(C.gold), e.id + 9, 0.2);
  for (const m of [-1, 1]) cel(ctx, [[hx - 2 + m * 4, hy - 20], [hx - 2 + m * 14, hy - 30], [hx - 2 + m * 12, hy - 22]], C.bone, C.boneS, { seed: e.id + 10 + m, lw: 2, j: 0.2 });
  circ(ctx, hx + 2, hy - 1, 2.8, cast ? '#e080ff' : '#ff3a1a', 1.4);
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 40, t);
}
function drawZealot(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * 16, fo = run ? Math.sin(ph) * 7 : 0;
  line(ctx, [[-4, -20], [-6 + fo, 0]], 5, '#c8a090', e.id + 1, 0.3); line(ctx, [[4, -20], [6 - fo, 0]], 5, '#c8a090', e.id + 2, 0.3);
  ctx.rotate(run ? 0.15 : e.state === 'leap' ? 0.3 : 0);
  cel(ctx, [[-10, -22], [10, -22], [12, -10], [-12, -8]], '#4a2a20', '#2a1410', { seed: e.id + 3, lw: 2.4 });
  cel(ctx, [[-11, -46], [9, -48], [12, -24], [-10, -22]], '#e8c8b4', '#a88470', { seed: e.id + 4 });
  for (let i = 0; i < 3; i++) line(ctx, [[-8 + i * 5, -44], [-2 + i * 5, -28]], 1.6, colr('#a01c14'), e.id + 5 + i, 0.4);
  const np = [[0, -46], [6, -56], [2, -64], [8, -72]];
  limb(ctx, np, 7, C.white, e.id + 9);
  const hx = np[3][0], hy = np[3][1];
  cel(ctx, ePts(hx, hy, 10, 8.5, 9), '#7a5a3a', '#4a3420', { seed: e.id + 10, smooth: true });
  line(ctx, [[hx - 10, hy + 4], [hx + 8, hy + 4]], 2, INK, e.id + 11, 0.3);
  circ(ctx, hx + 3, hy - 2, 2.6, '#ff3a1a', 1.4);
  cel(ctx, [[hx + 8, hy - 1], [hx + 20, hy + 2], [hx + 8, hy + 5]], '#d8451d', '#8e2a10', { seed: e.id + 12, lw: 2, j: 0.2 });
  const sw = e.state === 'flail' ? (1 - e.st / 0.35) * 5 : t * 9;
  for (const [ax, k] of [[-6, 0], [6, Math.PI]]) {
    const a = sw + k, bx = ax + Math.cos(a) * 22, by = -40 + Math.sin(a) * 22;
    line(ctx, [[ax, -40], [(ax + bx) / 2, (by - 40) / 2 - 4], [bx, by]], 1.8, INK, e.id + 13, 0.4);
    star(ctx, bx, by, 6, 3.5, 6, a, colr('#6b6b73')); circ(ctx, bx, by, 3.5, '#8a8f98', 1.6);
  }
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 30, t);
}

function drawMarksman(ctx, e) {
  const f = e.face, t = e.t;
  if (e.state === 'aim') {
    const ox = e.cx + Math.cos(e.aimA) * 40, oy = e.y + 16 + Math.sin(e.aimA) * 40;
    let x = ox, y = oy; for (let d = 0; d < 1100 && !solidPx(x, y); d += 12) { x += Math.cos(e.aimA) * 12; y += Math.sin(e.aimA) * 12; }
    const lock = e.aimT < 0.3, a = lock ? (Math.sin(t * 60) > 0 ? 1 : 0.3) : 0.5;
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.lineWidth = lock ? 3 : 1.5; ctx.strokeStyle = '#ff2a1a'; ctx.stroke();
    circ(ctx, x, y, lock ? 6 : 4, '#ff2a1a', 0); ctx.restore();
  }
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  shp(ctx, [[-8, -4], [-2, -4], [0, 0], [-10, 0]], '#d98a8a', { lw: 2, j: 0.3 }); shp(ctx, [[2, -4], [8, -4], [10, 0], [0, 0]], '#d98a8a', { lw: 2, j: 0.3 });
  cel(ctx, [[-20, -36], [16, -38], [20, -10], [10, -2], [-14, -2], [-24, -14]], '#2a2a30', '#141418', { seed: e.id + 1 });
  cel(ctx, ePts(0, -22, 17, 15, 10), C.pig, C.pigS, { seed: e.id + 2, smooth: true, lw: 2.6 });
  cel(ctx, [[-22, -38], [6, -42], [12, -22], [-8, -6], [-24, -14]], C.robe, C.robeS, { seed: e.id + 3, lw: 2.6 });
  drawSigil(ctx, -10, -24, 0.6, '#e0583a');
  cel(ctx, ePts(10, -40, 9, 8, 9), C.pig, C.pigS, { seed: e.id + 4, smooth: true });
  heretichood(ctx, 10, -40, e.id + 5, '#2a2a30', '#141418', true, 0.85);
  circ(ctx, 14, -41, 4, '#ff3a1a', 1.8); circ(ctx, 14, -41, 1.6, '#fff', 0);
  shp(ctx, [[18, -40], [26, -37], [18, -35]], '#3a3436', { lw: 2, j: 0.2 });
  ctx.save(); ctx.translate(4, -24);
  let aa = e.aimA || 0; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); ctx.rotate(clamp(aa, -1.3, 1.3));
  cel(ctx, [[-8, -4], [34, -4], [34, 3], [-8, 4]], C.wood, C.woodS, { seed: e.id + 6, lw: 2.4 });
  cel(ctx, [[30, -2.5], [66, -2.5], [66, 1], [30, 1]], C.steel, C.steelS, { seed: e.id + 7, lw: 2, j: 0.2 });
  cel(ctx, [[14, -10], [30, -10], [30, -5], [14, -5]], C.brass, C.brassS, { seed: e.id + 8, lw: 1.8, j: 0.2 });
  if (e.muzzle > 0) star(ctx, 70, -1, 20, 6, 6, ART.boil, '#ffd36a');
  ctx.restore();
  ART.flash = false; ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 20, t);
}
function drawGargoyle(ctx, e) {
  const f = e.face, t = e.t, perch = e.state === 'perch';
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = perch ? 0.2 : Math.sin(t * 22) * 0.8;
  for (const k of [-1, 1]) { ctx.save(); ctx.translate(-6, -8); ctx.scale(1, k); ctx.rotate(perch ? -0.9 : -0.3 + fl * 0.6);
    cel(ctx, [[0, 0], [-14, -22], [-36, -30], [-28, -18], [-40, -12], [-24, -6], [-30, 0], [-10, 4]], '#6a6a72', '#3a3a42', { seed: e.id + (k > 0 ? 1 : 2), lw: 2.6 }); ctx.restore(); }
  cel(ctx, ePts(0, 2, 18, 14, 10), '#7a7a82', '#45454c', { seed: e.id + 3, smooth: true, lw: 3 });
  cel(ctx, ePts(14, -10, 11, 9, 9), '#7a7a82', '#45454c', { seed: e.id + 4, smooth: true });
  cel(ctx, [[20, -12], [34, -8], [20, -4]], '#5a5a62', '#34343a', { seed: e.id + 5, lw: 2.2, j: 0.2 });
  for (const hx of [8, 15]) cel(ctx, [[hx, -17], [hx - 6, -30], [hx + 2, -19]], C.bone, C.boneS, { seed: e.id + 6 + hx, lw: 1.8, j: 0.2 });
  circ(ctx, 16, -11, 2.8, perch ? '#6a2a20' : '#ff3a1a', 1.4);
  if (perch) { line(ctx, [[-10, 6], [-14, 16]], 3, INK, e.id + 9, 0.2); line(ctx, [[8, 6], [12, 16]], 3, INK, e.id + 10, 0.2); }
  ART.flash = false; ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 14, t);
}
function drawBearer(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  // banner pole + flag (behind)
  cel(ctx, [[-14, -140], [-9, -140], [-9, -2], [-14, -2]], '#3a2418', '#1e120a', { seed: e.id + 1, lw: 2.4, j: 0.3 });
  const wv = (k) => Math.sin(t * 4 + k) * 5;
  cel(ctx, [[-10, -134], [-60, -132 + wv(0)], [-64, -80 + wv(1)], [-50, -88 + wv(2)], [-36, -72 + wv(3)], [-22, -84 + wv(2)], [-10, -76]], '#7a1a14', '#3a0806', { seed: e.id + 2, lw: 3 });
  drawSigil(ctx, -36, -108 + wv(1) * 0.5, 1.4, C.gold, 2.6);
  drawGooseSkull(ctx, -14, -148, 0.8, C.bone, C.boneS);
  const walk = Math.abs(e.vx) > 10 ? Math.sin(t * 10) * 5 : 0;
  shp(ctx, [[-8 + walk, -3], [4 + walk, -3], [6 + walk, 1], [-9 + walk, 1]], INK, { lw: 0 });
  shp(ctx, [[0 - walk, -3], [12 - walk, -3], [14 - walk, 1], [-1 - walk, 1]], INK, { lw: 0 });
  cel(ctx, [[-13, -46], [11, -48], [16, -26], [18, -2], [-16, -2], [-16, -26]], C.robe, C.robeS, { seed: e.id + 3 });
  line(ctx, [[-14, -32], [16, -33]], 3, colr(C.gold), e.id + 4, 0.3);
  const np = [[2, -46], [9, -58], [3, -70], [10, -80]];
  limb(ctx, np, 8, C.white, e.id + 5);
  const [hx, hy] = np[3];
  cel(ctx, ePts(hx, hy, 9.5, 7.5, 9), C.white, C.whiteS, { seed: e.id + 6, smooth: true });
  cel(ctx, [[hx + 8, hy - 4], [hx + 22, hy - 1], [hx + 21, hy + 3], [hx + 8, hy + 3]], '#d8451d', '#8e2a10', { seed: e.id + 7, lw: 2.4, j: 0.3 });
  heretichood(ctx, hx, hy, e.id + 8);
  circ(ctx, hx + 2, hy - 1, 2.8, '#ff3a1a', 1.4);
  limb(ctx, [[0, -40], [-10, -46]], 6, C.robe, e.id + 9);
  ART.flash = false; ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 40, t);
}

// ---------- minibosses + final boss ----------
function drawExit(ctx, x, y, t) {
  const g = ctx.createLinearGradient(0, y - 180, 0, y);
  g.addColorStop(0, '#fff2c0'); g.addColorStop(1, '#d4a73c');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 90, 200 + Math.sin(t * 3) * 10, 'rgba(255,210,120,0.35)'); ctx.restore();
  pathPts(ctx, [[x - 52, y], [x - 52, y - 120], [x, y - 186], [x + 52, y - 120], [x + 52, y]], 1, 0, false, true);
  ctx.fillStyle = g; ctx.fill();
  for (let i = 0; i < 6; i++) { const yy = y - ((t * 60 + i * 34) % 180); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 30 + hash(i) * 30, yy, 3, 3); }
  ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = '#7d6c56'; ctx.stroke();
  drawHeraldry(ctx, x, y - 206, 0.6, C.gold, C.goldS);
  txt(ctx, 'ONWARD', x, y - 60, 22, '#3a2410', 'center', F_HUD, 0);
}
