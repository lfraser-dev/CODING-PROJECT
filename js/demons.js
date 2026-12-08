'use strict';
// HELLWARD's bestiary: original demons. Each replaces the drawing (and, where noted, the behaviour)
// of an engine enemy type. All face +x and stand on (0,0) at their feet unless they fly.
const SKIN = ['#b8a898', '#7a6a5e', '#2e241e'], ASH = ['#6a6460', '#3a3634', '#141212'], MOLT = ['#ffb060', '#e05a1a', '#5a1408'];
function hgf(ctx, pts, cols, seed, o = {}) { const ys = pts.map((q) => q[1]); gfill(ctx, pts, cols, 0, Math.min(...ys), 0, Math.max(...ys), Object.assign({ seed, lw: 2.6, rim: 'rgba(255,170,120,0.45)', rdx: -2, rdy: 2, rw: 3 }, o)); }
function ember(ctx, x, y, r, t, k = 1) { if (ART.flash) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 4, `rgba(255,120,40,${0.5 * k})`); circ(ctx, x, y, r, '#ffd28a', 0); ctx.restore(); }
function demonEyes(ctx, pts, col = '#ff4a1a', r = 1.8) { for (const [x, y] of pts) eyeGlow(ctx, x, y, r, col, '#fff0c0'); }
function cracks(ctx, segs, t, seed) { if (ART.flash) return; const k = 0.6 + Math.sin(t * 5 + seed) * 0.25; for (let i = 0; i < segs.length; i++) line(ctx, segs[i], 1.4, `rgba(255,${130 + i * 10},50,${k})`, seed + i, 0.3); }
function stand(ctx, e) { ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(e.face, 1); ART.flash = e.flash > 0; }
function done(ctx, e, sy = 30) { ART.flash = false; ctx.restore(); if (e.stun > 0) stunStars(ctx, e.cx, e.y - sy, e.t); if (e.hp > 0 && e.hp <= e.maxHp * 0.25 && !e.dead && !e.cage) staggerMark(ctx, e); }
function staggerMark(ctx, e) { // an execution-ready demon pulses orange
  const k = 0.5 + Math.sin(e.t * 12) * 0.5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, e.cx, e.cy, Math.max(e.w, e.h) * 0.9, `rgba(255,130,30,${0.25 + k * 0.25})`); ctx.restore();
  txt(ctx, '!', e.cx, e.y - 18 - k * 4, 22, '#ffb03a', 'center', F_TITLE);
}

// ---------- Ghoul: a hunched damned soul with a bone-blade arm ----------
function drawSwan(ctx, e) {
  const t = e.t, st = e.state; stand(ctx, e);
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * 13, fo = run ? Math.sin(ph) * 8 : 0;
  for (const s of [-1, 1]) limb(ctx, [[s * 4, -22], [s * 5 + fo * s * 0.6, -11], [s * 3 + fo * s, 0]], 5.5, s > 0 ? SKIN[1] : SKIN[2], e.id + s);
  ctx.rotate(st === 'windup' ? -0.15 : st === 'lunge' ? 0.35 : run ? 0.2 : 0.1);
  hgf(ctx, [[-9, -24], [-6, -18], [6, -18], [9, -24], [8, -6], [-8, -6]], ['#3a2e2a', '#2a201c', '#100a08'], e.id + 3); // rags
  hgf(ctx, [[-10, -50], [8, -54], [13, -38], [10, -22], [-10, -22], [-14, -36]], SKIN, e.id + 4);
  for (let i = 0; i < 3; i++) line(ctx, [[-7, -44 + i * 6], [8, -46 + i * 6]], 1.2, '#4a3a30', e.id + 5 + i, 0.2); // ribs
  cracks(ctx, [[[-6, -40], [-2, -34], [-4, -28]], [[4, -48], [6, -40]]], t, e.id + 9);
  // head: hairless, jaw hanging open, two ember eyes
  ctx.save(); ctx.translate(8, -60);
  hgf(ctx, [[-9, 4], [-9, -6], [-2, -11], [8, -9], [11, -2], [9, 6], [2, 9], [-6, 8]], SKIN, e.id + 12, { smooth: true });
  const o = st === 'windup' || st === 'lunge' ? 6 : 2;
  shp(ctx, [[2, 4], [11, 4], [10, 6 + o], [2, 7 + o]], '#2a0806', { seed: e.id + 13, lw: 1.6 });
  for (let k = 0; k < 3; k++) shp(ctx, [[3 + k * 3, 4], [5 + k * 3, 4], [4 + k * 3, 6.5]], '#e8dcc4', { seed: e.id + 14 + k, lw: 0.6, j: 0 });
  demonEyes(ctx, [[5, -3], [-1, -3]], '#ff5a1a', 1.6);
  ctx.restore();
  // the bone-blade arm
  let aa = 0.8 + Math.sin(t * 2.4) * 0.08; if (st === 'windup') aa = -2.3; else if (st === 'lunge') aa = 1.15; else if (st === 'recover') aa = 1.3; else if (run) aa = 0.5 + Math.sin(ph) * 0.3;
  ctx.save(); ctx.translate(4, -46); ctx.rotate(aa);
  limb(ctx, [[0, 0], [9, 1], [16, 0]], 5.5, SKIN[1], e.id + 20);
  cel(ctx, [[14, -3], [44, -1], [48, 2], [16, 4]], '#efe6d2', '#a89878', { seed: e.id + 21, lw: 2.2, j: 0.3 });
  for (let k = 0; k < 4; k++) shp(ctx, [[20 + k * 6, -2], [23 + k * 6, -2], [21 + k * 6, -6]], '#efe6d2', { seed: e.id + 22 + k, lw: 1, j: 0 });
  ctx.restore();
  done(ctx, e);
}
// ---------- Husk Trooper: a possessed soldier in a cracked gas mask ----------
function huskBody(ctx, e, cloak) {
  const t = e.t, id = e.id, bob = Math.sin(t * 4) * 1;
  for (const s of [-1, 1]) limb(ctx, [[s * 5, -18], [s * 6, -9], [s * 5, 0]], 6.5, s > 0 ? '#3a3e34' : '#24281e', id + s);
  hgf(ctx, [[-12, -40 + bob], [10, -42 + bob], [13, -20], [-12, -18]], cloak ? ['#4a3a3a', '#2a2020', '#0e0a0a'] : ['#5a6248', '#3a4230', '#161a10'], id + 3);
  hgf(ctx, [[-10, -38 + bob], [6, -40 + bob], [8, -26 + bob], [-9, -25 + bob]], ['#6a6e72', '#3e4246', '#16181a'], id + 4, { lw: 2 }); // flak plate
  cracks(ctx, [[[-6, -34 + bob], [-1, -30 + bob], [-3, -27 + bob]]], t, id + 5);
  line(ctx, [[-12, -22], [13, -23]], 3.4, '#2a2018', id + 6, 0.2);
  ctx.save(); ctx.translate(2, -50 + bob);
  hgf(ctx, [[-8, 6], [-9, -4], [-4, -10], [6, -10], [9, -3], [8, 6]], ['#8a8a7a', '#5a5a4e', '#22221c'], id + 7, { smooth: true }); // helmet
  cel(ctx, [[0, -2], [10, -2], [12, 4], [8, 9], [2, 8]], '#3a3a36', '#181816', { seed: id + 8, lw: 2, j: 0.2 }); // mask
  for (const [x, y] of [[4, 0], [9, 0]]) { circ(ctx, x, y, 2.6, '#18120e', 1.2); eyeGlow(ctx, x, y, 1.5, '#ff3a1a', '#fff0c0'); }
  cel(ctx, ePts(7, 8, 3, 3, 8), '#5a5a52', '#2a2a26', { seed: id + 9, smooth: true, lw: 1.4 });
  line(ctx, [[-6, -6], [-2, 0], [-5, 4]], 1.2, '#ff7a2a', id + 10, 0.2);
  ctx.restore();
  return bob;
}
function drawPigeon(ctx, e) {
  const t = e.t; stand(ctx, e);
  const bob = huskBody(ctx, e, false);
  ctx.save(); ctx.translate(2, -34 + bob);
  let aa = e.aimA || 0; if (e.face < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); ctx.rotate(clamp(aa, -1.2, 1.2));
  limb(ctx, [[-2, 0], [10, 2]], 6, '#3a4230', e.id + 30);
  hgf(ctx, [[2, -5], [30, -5], [32, 3], [2, 4]], ['#6a6e72', '#3e4246', '#16181a'], e.id + 31, { lw: 2 });
  hgf(ctx, [[30, -3], [44, -3], [44, 1], [30, 1]], ['#5a5650', '#34302c', '#141210'], e.id + 32, { lw: 1.6 });
  cel(ctx, [[12, 3], [18, 3], [16, 12], [11, 12]], '#2a2622', '#100e0c', { seed: e.id + 33, lw: 1.6, j: 0.1 }); // magazine
  if (e.state === 'aim' && Math.sin(t * 40) > 0) star(ctx, 47, -1, 10, 3, 4, t * 4, '#ffb060');
  if (e.muzzle > 0) { star(ctx, 49, -1, 16, 5, 6, ART.boil, '#ffb060'); star(ctx, 49, -1, 8, 3, 5, ART.boil + 2, '#fff6d0'); }
  ctx.restore();
  done(ctx, e, 20);
}
// ---------- Hexeye: a lanky stalk-eyed sniper with a bone longrifle ----------
function drawMarksman(ctx, e) {
  const t = e.t;
  if (e.state === 'aim') {
    const ox = e.cx + Math.cos(e.aimA) * 40, oy = e.y + 16 + Math.sin(e.aimA) * 40;
    let x = ox, y = oy; for (let d = 0; d < 1100 && !solidPx(x, y); d += 12) { x += Math.cos(e.aimA) * 12; y += Math.sin(e.aimA) * 12; }
    const lock = e.aimT < 0.3, a = lock ? (Math.sin(t * 60) > 0 ? 1 : 0.3) : 0.5;
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.lineWidth = lock ? 5 : 3; ctx.strokeStyle = 'rgba(120,255,90,0.35)'; ctx.stroke(); ctx.lineWidth = lock ? 2 : 1.2; ctx.strokeStyle = '#9aff6a'; ctx.stroke(); circ(ctx, x, y, lock ? 6 : 4, '#9aff6a', 0); ctx.restore();
  }
  stand(ctx, e);
  for (const s of [-1, 1]) limb(ctx, [[s * 4, -20], [s * 7, -10], [s * 4, 0]], 4.5, ASH[1], e.id + s);
  hgf(ctx, [[-12, -42], [8, -44], [12, -20], [-4, -6], [-14, -16]], ['#4a3a4a', '#2a2030', '#0e0a12'], e.id + 3); // tattered mantle
  // the eye-stalk
  line(ctx, [[0, -42], [-4, -54], [4, -62]], 4.5, ASH[1], e.id + 4, 0.2);
  cel(ctx, ePts(5, -64, 8, 7, 10), '#e8e0c8', '#9a8e72', { seed: e.id + 5, smooth: true, lw: 2.4 });
  eyeGlow(ctx, 8, -64, 3.4, '#9aff6a', '#f0ffe0'); circ(ctx, 9, -64, 1.4, '#000', 0);
  ctx.save(); ctx.translate(4, -30);
  let aa = e.aimA || 0; if (e.face < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); ctx.rotate(clamp(aa, -1.3, 1.3));
  cel(ctx, [[-10, -3], [16, -4], [62, -2], [62, 2], [-8, 4]], '#e8dcc4', '#a89878', { seed: e.id + 6, lw: 2.2, j: 0.3 }); // bone longrifle
  for (let k = 0; k < 4; k++) circ(ctx, 18 + k * 10, -1, 1.4, '#6a5a40', 0);
  circ(ctx, 64, 0, 2.6, '#9aff6a', 1);
  if (e.muzzle > 0) star(ctx, 68, 0, 20, 6, 6, ART.boil, '#c8ff9a');
  ctx.restore();
  done(ctx, e, 20);
}
// ---------- Bulwark: a hulking demon behind a shield of fused bone ----------
function drawBrute(ctx, e) {
  const t = e.t, st = e.state; stand(ctx, e);
  const walk = Math.abs(e.vx) > 20 && e.onGround, ph = t * (st === 'charge' ? 18 : 8), fo = walk ? Math.sin(ph) * 8 : 0, bob = walk ? -Math.abs(Math.sin(ph)) * 3 : 0;
  for (const s of [-1, 1]) { limb(ctx, [[s * 9, -26], [s * 11 + fo * s * 0.5, -13], [s * 10 + fo * s, -2]], 13, s > 0 ? '#5a2a22' : '#3a1a16', e.id + s); hgf(ctx, [[s * 10 + fo * s - 10, -6], [s * 10 + fo * s + 12, -6], [s * 10 + fo * s + 13, 1], [s * 10 + fo * s - 11, 1]], ASH, e.id + 3 + s); }
  let ca = -0.6; if (st === 'smashWind') ca = -2.6 + Math.sin(t * 50) * 0.05; else if (st === 'smash') ca = 1.2; else if (st === 'recover') ca = 0.9;
  ctx.save(); ctx.translate(-14, -66 + bob); ctx.rotate(ca); // the maul, behind
  limb(ctx, [[0, 0], [12, 1], [20, 0]], 13, '#5a2a22', e.id + 5);
  cel(ctx, [[18, -3], [46, -4], [46, 4], [18, 3]], '#3a2418', '#1e120a', { seed: e.id + 6, lw: 2.4 });
  hgf(ctx, [[42, -13], [64, -13], [66, 13], [42, 13]], ASH, e.id + 7, { lw: 3 });
  for (const y of [-8, 0, 8]) shp(ctx, [[66, y - 3], [74, y], [66, y + 3]], '#e8dcc4', { seed: e.id + 8 + y, lw: 1.4, j: 0.1 });
  if (st === 'smashWind') ember(ctx, 54, 0, 4, t);
  ctx.restore();
  hgf(ctx, [[-30, -62 + bob], [-10, -78 + bob], [16, -74 + bob], [30, -52 + bob], [26, -18], [-26, -16], [-36, -40 + bob]], ['#8a3a2a', '#5a2218', '#200a06'], e.id + 10, { lw: 3.4 }); // the hulk
  cracks(ctx, [[[-20, -56 + bob], [-12, -46 + bob], [-16, -34 + bob]], [[6, -66 + bob], [12, -54 + bob]], [[-4, -30], [2, -22]]], t, e.id + 11);
  for (let i = 0; i < 4; i++) shp(ctx, [[-22 + i * 9, -74 + bob], [-25 + i * 9, -90 + bob - (i % 2) * 5], [-16 + i * 9, -75 + bob]], '#e8dcc4', { seed: e.id + 14 + i, lw: 2, j: 0.15 }); // back spines
  // a low horned head sunk between the shoulders
  ctx.save(); ctx.translate(14, -78 + bob);
  hgf(ctx, [[-12, 8], [-12, -6], [-4, -12], [10, -10], [16, -2], [12, 8]], ['#8a3a2a', '#5a2218', '#200a06'], e.id + 20, { smooth: true });
  horn(ctx, -6, -10, 0.7, -2.4, '#e8dcc4', '#8a7a60', e.id + 21); horn(ctx, 4, -11, 0.6, -1.4, '#e8dcc4', '#8a7a60', e.id + 22);
  shp(ctx, [[6, 4], [16, 3], [14, 9], [6, 9]], '#1a0604', { seed: e.id + 23, lw: 1.6 });
  for (let k = 0; k < 3; k++) shp(ctx, [[7 + k * 3, 4], [9 + k * 3, 4], [8 + k * 3, 7]], '#e8dcc4', { seed: e.id + 24 + k, lw: 0.6, j: 0 });
  demonEyes(ctx, [[8, -3], [2, -3]], st === 'chargeWind' ? '#ffffff' : '#ffb01a', 2);
  ctx.restore();
  // the bone shield
  const down = e.shieldDown > 0 || e.stun > 0;
  ctx.save(); ctx.translate(28, -44 + bob); if (down) { ctx.translate(-4, 24); ctx.rotate(0.9); } else if (st === 'charge') ctx.rotate(-0.1);
  hgf(ctx, [[-8, -42], [10, -44], [16, -20], [16, 30], [6, 42], [-8, 40]], ['#efe6d2', '#c8b89a', '#6a5a40'], e.id + 30, { lw: 3.4 });
  for (let k = 0; k < 4; k++) line(ctx, [[-6, -30 + k * 18], [14, -32 + k * 18]], 2, '#8a7a5a', e.id + 31 + k, 0.4); // fused ribs
  cel(ctx, ePts(4, -6, 9, 10, 10), '#e8dcc4', '#a89878', { seed: e.id + 36, smooth: true, lw: 2.2 }); circ(ctx, 2, -8, 2.4, '#1a0604', 0); circ(ctx, 7, -8, 2.4, '#1a0604', 0); // a skull boss
  if (st === 'charge' && !ART.flash) for (let i = 0; i < 3; i++) line(ctx, [[22, -20 + i * 18], [36, -20 + i * 18]], 2, 'rgba(255,220,180,0.7)', e.id + 40 + i, 0.2);
  ctx.restore();
  done(ctx, e, 40);
}
// ---------- Cinderling: a small hunched leaper with molten cracks and raking claws ----------
function drawZealot(ctx, e) {
  const t = e.t; stand(ctx, e);
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * 16, fo = run ? Math.sin(ph) * 7 : 0;
  for (const s of [-1, 1]) limb(ctx, [[s * 4, -18], [s * 7 + fo * s * 0.6, -9], [s * 4 + fo * s, 0]], 5, ASH[1], e.id + s);
  ctx.rotate(run ? 0.3 : e.state === 'leap' ? 0.5 : 0.2);
  hgf(ctx, [[-10, -40], [8, -42], [12, -24], [6, -14], [-8, -14], [-14, -26]], ASH, e.id + 3, { rim: 'rgba(255,140,60,0.7)' });
  cracks(ctx, [[[-6, -36], [0, -30], [-3, -22]], [[4, -38], [7, -28], [3, -18]], [[-10, -28], [-6, -20]]], t, e.id + 4);
  ctx.save(); ctx.translate(8, -46);
  hgf(ctx, [[-8, 5], [-8, -4], [0, -9], [9, -6], [11, 1], [6, 6]], ASH, e.id + 8, { smooth: true, rim: 'rgba(255,140,60,0.7)' });
  horn(ctx, -4, -7, 0.32, -2.3, '#3a3634', '#141212', e.id + 9);
  demonEyes(ctx, [[4, -2]], '#ffd23a', 2);
  shp(ctx, [[3, 3], [11, 2], [9, 5]], '#ffb060', { seed: e.id + 10, lw: 1, j: 0.1 });
  ctx.restore();
  const sw = e.state === 'flail' ? (1 - e.st / 0.35) * 5 : t * 3;
  for (const [ax, k] of [[-2, 0], [4, 1]]) { ctx.save(); ctx.translate(ax, -32); ctx.rotate(Math.sin(sw + k * 2) * 0.9 + 0.3); limb(ctx, [[0, 0], [10, 2], [18, 0]], 4.5, ASH[1], e.id + 12 + k); for (let c = 0; c < 3; c++) line(ctx, [[18, 0], [25, -3 + c * 3]], 1.6, '#ffd28a', e.id + 14 + c, 0); ctx.restore(); }
  ember(ctx, -2, -30, 1.6, t, 0.6);
  done(ctx, e);
}
// ---------- Herald: a demon bearing a war-banner of hide ----------
function drawBearer(ctx, e) {
  const t = e.t; stand(ctx, e);
  cel(ctx, [[-14, -146], [-9, -146], [-9, -2], [-14, -2]], '#3a2418', '#1e120a', { seed: e.id + 1, lw: 2.4, j: 0.2 });
  const wv = (k) => Math.sin(t * 4 + k) * 5;
  hgf(ctx, [[-10, -136], [-64, -134 + wv(0)], [-68, -80 + wv(1)], [-54, -90 + wv(2)], [-40, -72 + wv(3)], [-26, -86 + wv(2)], [-10, -76]], ['#c8a888', '#8a6a4e', '#3a2618'], e.id + 3);
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(-38, -108 + wv(1) * 0.5, 12, 0, TAU); ctx.moveTo(-38, -122 + wv(1) * 0.5); ctx.lineTo(-38, -94 + wv(1) * 0.5); ctx.moveTo(-52, -108); ctx.lineTo(-24, -108); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,90,40,${0.7 + Math.sin(t * 6) * 0.2})`; ctx.stroke(); ctx.restore(); }
  cel(ctx, ePts(-12, -152, 6, 6, 8), '#e8dcc4', '#a89878', { seed: e.id + 5, smooth: true, lw: 2 });
  const walk = Math.abs(e.vx) > 10 ? Math.sin(t * 10) * 5 : 0;
  for (const s of [-1, 1]) limb(ctx, [[s * 5, -24], [s * 6 + walk * s, -12], [s * 5 + walk * s, 0]], 6.5, ASH[1], e.id + 6 + s);
  hgf(ctx, [[-13, -50], [11, -52], [16, -26], [18, -2], [-16, -2], [-16, -26]], ['#6a2a22', '#4a1a14', '#1a0604'], e.id + 8);
  cracks(ctx, [[[-8, -44], [-2, -36], [-6, -28]]], t, e.id + 9);
  ctx.save(); ctx.translate(6, -62);
  hgf(ctx, [[-9, 6], [-9, -5], [-2, -11], [8, -9], [11, -2], [8, 7]], ['#6a2a22', '#4a1a14', '#1a0604'], e.id + 10, { smooth: true });
  horn(ctx, -4, -9, 0.6, -2.5, '#e8dcc4', '#8a7a60', e.id + 11); horn(ctx, 4, -10, 0.5, -1.3, '#e8dcc4', '#8a7a60', e.id + 12);
  demonEyes(ctx, [[5, -2], [0, -2]], '#ff5a1a', 1.7);
  ctx.restore();
  limb(ctx, [[0, -44], [-8, -48], [-11, -54]], 6, '#4a1a14', e.id + 13);
  done(ctx, e, 40);
}
// ---------- Hexpriest: an antler-crowned demon priest who throws wards over the horde ----------
function drawPreacher(ctx, e) {
  const t = e.t, cast = e.state === 'cast'; stand(ctx, e);
  const bob = Math.sin(t * 2) * 1;
  const sa = cast ? -1.9 + Math.sin(t * 30) * 0.05 : -1.45;
  ctx.save(); ctx.translate(10, -40 + bob); ctx.rotate(sa);
  cel(ctx, [[-30, -2.5], [42, -2.5], [42, 2.5], [-30, 2.5]], '#2a1a14', '#120a06', { seed: e.id + 1, lw: 2.2, j: 0.2 });
  ctx.translate(48, 0); ctx.rotate(-sa);
  cel(ctx, ePts(0, 0, 7, 8, 8), '#e8dcc4', '#a89878', { seed: e.id + 2, smooth: true, lw: 2 }); circ(ctx, -2, -1, 1.6, '#000', 0); circ(ctx, 2, -1, 1.6, '#000', 0);
  if (cast) ember(ctx, 0, 0, 3, t, 1.2);
  ctx.restore();
  hgf(ctx, [[-14, -52 + bob], [12, -54 + bob], [18, -30], [23, -2], [-23, 0], [-19, -30]], ['#3a2a3a', '#22182a', '#0a060e'], e.id + 3);
  cel(ctx, [[-4, -52 + bob], [6, -52 + bob], [8, -2], [-6, -2]], '#6a1a14', '#3a0806', { seed: e.id + 4, lw: 2 });
  for (let i = 0; i < 3; i++) { if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = cast ? '#e090ff' : 'rgba(255,110,50,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(1, -42 + i * 12 + bob, 3, 0, TAU); ctx.stroke(); ctx.restore(); } }
  ctx.save(); ctx.translate(6, -64 + bob);
  hgf(ctx, [[-8, 6], [-8, -6], [-2, -10], [8, -8], [10, 0], [6, 8]], ['#5a4a5a', '#3a2a3a', '#120a14'], e.id + 5, { smooth: true });
  for (const [x, a, s] of [[-4, -2.4, 0.55], [2, -1.6, 0.5], [-1, -2.0, 0.65]]) horn(ctx, x, -8, s, a, '#c8b89a', '#6a5a40', e.id + 6 + x);
  demonEyes(ctx, [[5, -2], [0, -2], [2.5, -6]], cast ? '#e080ff' : '#ff5a1a', 1.4);
  ctx.restore();
  limb(ctx, [[4, -46 + bob], [14, -50 + bob], [cast ? 22 : 16, cast ? -60 : -44]], 5.5, '#3a2a3a', e.id + 9);
  done(ctx, e, 40);
}
// ---------- small fry ----------
function drawRat(ctx, e) { // Gnawer: a hell-mite with a split jaw
  const t = e.t; stand(ctx, e);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) line(ctx, [[-4 + k * 5, -5], [-6 + k * 5 + Math.sin(t * 30 + k) * 2 * s, 0]], 1.6, INK, e.id + k, 0.1);
  hgf(ctx, ePts(0, -7, 12, 6.5, 10), ['#8a3a2a', '#5a2218', '#200a06'], e.id + 4, { smooth: true });
  cracks(ctx, [[[-6, -9], [0, -6], [5, -9]]], t, e.id + 5);
  shp(ctx, [[8, -10], [16, -9], [10, -6]], '#e8dcc4', { seed: e.id + 6, lw: 1.4, j: 0.1 }); shp(ctx, [[8, -5], [16, -4], [10, -2]], '#e8dcc4', { seed: e.id + 7, lw: 1.4, j: 0.1 });
  demonEyes(ctx, [[6, -9], [3, -10]], '#ffd23a', 1.1);
  done(ctx, e, 10);
}
function drawServo(ctx, e) { // Wisp: a burning eye-moth
  const t = e.t; ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(e.face, 1); ART.flash = e.flash > 0;
  const fl = Math.sin(t * 34);
  for (const k of [-1, 1]) { ctx.save(); ctx.translate(-2, -2); ctx.scale(1, k); ctx.rotate(-0.4 + fl * 0.5); hgf(ctx, [[0, 0], [-10, -16], [-24, -18], [-18, -6]], ['rgba(255,170,80,0.9)', 'rgba(220,70,20,0.8)', 'rgba(90,10,0,0.6)'], e.id + (k > 0 ? 1 : 2), { lw: 2 }); ctx.restore(); }
  hgf(ctx, ePts(0, 0, 9, 7, 10), ['#4a3a34', '#2a201c', '#100a08'], e.id + 3, { smooth: true });
  cel(ctx, ePts(4, -1, 5, 5, 10), '#efe6d2', '#a89878', { seed: e.id + 4, smooth: true, lw: 1.8 }); eyeGlow(ctx, 5, -1, e.state === 'windup' ? 3 : 2.2, '#ff3a1a', '#fff0c0');
  ember(ctx, -6, 2, 2, t, 0.8);
  done(ctx, e, 12);
}
function drawCrow(ctx, e) { // Ashbat: a burning bat-demon that drops embers
  const t = e.t; ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(e.face, 1); ART.flash = e.flash > 0;
  const fl = Math.sin(t * 16);
  const wing = (k) => { ctx.save(); ctx.translate(-2, -4); ctx.scale(1, k); ctx.rotate(-0.3 + fl * 0.8 * k); hgf(ctx, [[0, 0], [-8, -14], [-20, -20], [-34, -16], [-26, -10], [-30, -2], [-18, -2], [-14, 4]], ASH, e.id + (k > 0 ? 1 : 2), { lw: 2.2, rim: 'rgba(255,130,60,0.7)' }); ctx.restore(); };
  wing(1);
  hgf(ctx, ePts(0, 2, 13, 10, 10), ASH, e.id + 3, { smooth: true, rim: 'rgba(255,130,60,0.7)' });
  cracks(ctx, [[[-6, 0], [0, 4], [6, 1]]], t, e.id + 4);
  hgf(ctx, ePts(10, -6, 8, 7, 9), ASH, e.id + 5, { smooth: true });
  for (const x of [6, 12]) shp(ctx, [[x - 2, -12], [x + 2, -12], [x, -19]], '#3a3634', { seed: e.id + 6 + x, lw: 1.4, j: 0.1 });
  demonEyes(ctx, [[13, -7], [9, -7]], '#ffd23a', 1.3);
  circ(ctx, 0, 16, 5, '#1a1410', 2); ember(ctx, 0, 16, 2.4, t);
  wing(-1);
  done(ctx, e, 12);
}
function drawDuck(ctx, e) { // Bloatling: a pustulent little demon that bursts
  const t = e.t, lit = e.fuse > 0; stand(ctx, e); ART.flash = e.flash > 0 || (lit && Math.sin(t * 60) > 0);
  const run = Math.abs(e.vx) > 20, l = run ? Math.sin(t * 24) * 5 : 0;
  limb(ctx, [[-4, -8], [-4 + l, 0]], 5, '#6a5a2a', e.id + 1); limb(ctx, [[4, -8], [4 - l, 0]], 5, '#6a5a2a', e.id + 2);
  const sw = 1 + (lit ? Math.sin(t * 30) * 0.08 : 0);
  ctx.save(); ctx.scale(sw, sw);
  hgf(ctx, ePts(0, -16, 14, 12, 12), ['#d8d06a', '#9a8a2a', '#3a3008'], e.id + 3, { smooth: true, rim: 'rgba(255,255,160,0.6)' });
  for (const [x, y, r] of [[-6, -20, 3.4], [5, -24, 2.6], [8, -12, 3], [-3, -10, 2.2]]) { cel(ctx, ePts(x, y, r, r, 8), '#f0e070', '#8a7a1a', { seed: e.id + x, smooth: true, lw: 1.4 }); if (lit) ember(ctx, x, y, r * 0.5, t); }
  ctx.restore();
  demonEyes(ctx, [[8, -20], [4, -21]], lit ? '#ffffff' : '#ff5a1a', 1.4);
  shp(ctx, [[6, -14], [13, -15], [11, -11]], '#3a0806', { seed: e.id + 9, lw: 1.2 });
  done(ctx, e, 20);
}
function drawBomber(ctx, e) { // Brander: a demon that hurls hellfire flasks
  const t = e.t, thr = e.throwT > 0; stand(ctx, e);
  const walk = Math.abs(e.vx) > 15 && e.onGround, fo = walk ? Math.sin(t * 12) * 6 : 0;
  for (const s of [-1, 1]) limb(ctx, [[s * 5, -20], [s * 6 + fo * s, 0]], 6, '#4a1a14', e.id + s);
  hgf(ctx, [[-14, -52], [12, -54], [16, -18], [-16, -16]], ['#6a2a22', '#4a1a14', '#1a0604'], e.id + 3);
  for (let i = 0; i < 3; i++) { const bx = -6 + i * 7, by = -44 + i * 7; cel(ctx, [[bx - 2.5, by - 4], [bx + 2.5, by - 4], [bx + 3, by + 4], [bx - 3, by + 4]], '#e05a1a', '#7a2a08', { seed: e.id + 9 + i, lw: 1.6, j: 0.1 }); }
  const aa = thr ? -2.4 + (1 - e.throwT / 0.35) * 3 : -0.4 + Math.sin(t * 3) * 0.1;
  ctx.save(); ctx.translate(6, -46); ctx.rotate(aa); limb(ctx, [[0, 0], [10, 2], [20, 0]], 6, '#4a1a14', e.id + 12);
  if (!thr || e.throwT > 0.22) { cel(ctx, [[18, -5], [26, -5], [27, 6], [17, 6]], '#e05a1a', '#7a2a08', { seed: e.id + 13, lw: 2 }); ember(ctx, 22, -8, 2.2, t); }
  ctx.restore();
  ctx.save(); ctx.translate(6, -62);
  hgf(ctx, [[-9, 6], [-9, -5], [-2, -11], [8, -9], [11, -2], [8, 7]], ['#6a2a22', '#4a1a14', '#1a0604'], e.id + 14, { smooth: true });
  horn(ctx, -3, -9, 0.45, -2.2, '#e8dcc4', '#8a7a60', e.id + 15);
  demonEyes(ctx, [[5, -2], [0, -2]], '#ffd23a', 1.6);
  shp(ctx, [[3, 3], [11, 2], [9, 6], [3, 6]], '#1a0604', { seed: e.id + 16, lw: 1.2 });
  ctx.restore();
  done(ctx, e);
}
function drawFlagellant(ctx, e) { // Flayer: a chained demon that whirls hooked chains
  const t = e.t, fz = e.state === 'frenzy', spent = e.state === 'spent'; stand(ctx, e);
  const run = Math.abs(e.vx) > 30 && e.onGround, fo = run ? Math.sin(t * (fz ? 20 : 12)) * 7 : 0;
  if (spent) ctx.translate(0, 12);
  for (const s of [-1, 1]) limb(ctx, [[s * 4, -20], [s * 6 + fo * s, 0]], 5, SKIN[1], e.id + s);
  ctx.rotate(spent ? 0.5 : fz ? 0.12 : 0.05);
  hgf(ctx, [[-11, -50], [10, -52], [12, -22], [-11, -22]], SKIN, e.id + 3);
  for (let i = 0; i < 4; i++) line(ctx, [[-9, -46 + i * 6], [7, -42 + i * 6]], 1.6, '#8a1a10', e.id + 4 + i, 0.5);
  chainLine(ctx, -10, -50, 10, -26, 6, e.id + 8, '#6b6b73');
  ctx.save(); ctx.translate(6, -60);
  hgf(ctx, [[-8, 6], [-9, -6], [6, -9], [10, -2], [8, 6]], ASH, e.id + 9, { smooth: true }); // an iron cage-mask
  for (let k = 0; k < 3; k++) line(ctx, [[-4 + k * 4, -7], [-3 + k * 4, 5]], 1.4, '#9a9a9a', e.id + 10 + k, 0);
  demonEyes(ctx, [[4, -1]], fz ? '#ff3a1a' : '#ff8a5a', 1.8);
  ctx.restore();
  for (const [ax, k] of [[-6, 0], [6, Math.PI]]) {
    const a = (spent ? -2.4 + Math.sin(t * 9) * 0.8 : e.spin) + k, L = fz ? 34 : 26, bx = ax + Math.cos(a) * L, by = -42 + Math.sin(a) * L;
    if (fz) { ctx.save(); ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(ax, -42, L, a - 1.2, a); ctx.lineWidth = 6; ctx.strokeStyle = '#c8c8d0'; ctx.stroke(); ctx.restore(); }
    flailChain(ctx, ax, -42, bx, by, fz ? 0 : 6, '#8a8f98');
    shp(ctx, [[bx - 4, by - 4], [bx + 6, by], [bx - 4, by + 4], [bx - 1, by]], '#c8c8d0', { seed: e.id + 20 + k, lw: 1.6, j: 0.1 }); // hook
  }
  done(ctx, e);
}
// ---------- GLOOMSAC: a bloated, half-translucent floating sac crowned with bone spines ----------
function drawBanshee(ctx, e) {
  const t = e.t, sp = e.state === 'shriek', puff = 1 + Math.sin(t * 3) * 0.04 + (sp ? 0.08 : 0);
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(e.face, 1); ART.flash = e.flash > 0;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 80, 'rgba(120,220,160,0.22)'); ctx.restore();
  // trailing tendrils
  for (let k = 0; k < 6; k++) { const x0 = -16 + k * 6.5, w = Math.sin(t * 3 + k * 1.3) * 6; line(ctx, [[x0, 16], [x0 + w * 0.5, 30], [x0 + w, 44 + (k % 2) * 8]], 2.6, ART.flash ? ART.flashCol : 'rgba(110,70,120,0.85)', e.id + k, 0.3); }
  ctx.save(); ctx.scale(puff * 1.35, puff * 1.35);
  // the bell of the sac: translucent, veined, lit from within
  gfill(ctx, [[-26, 12], [-30, -6], [-20, -24], [0, -30], [20, -24], [30, -6], [26, 12], [10, 20], [-10, 20]], ['rgba(190,230,200,0.92)', 'rgba(110,160,140,0.85)', 'rgba(50,60,70,0.9)'], 0, -30, 0, 20, { seed: e.id + 10, smooth: true, lw: 3, rim: 'rgba(230,255,240,0.7)', rdx: -2, rdy: 2, rw: 3 });
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 2, -2, 20, `rgba(180,255,170,${0.35 + Math.sin(t * 5) * 0.1})`); ctx.restore(); for (let k = 0; k < 4; k++) line(ctx, [[-18 + k * 12, -18], [-12 + k * 10, -4], [-16 + k * 11, 10]], 1.2, 'rgba(120,40,80,0.6)', e.id + 11 + k, 0.4); }
  // a crown of bone spines
  for (let k = 0; k < 5; k++) { const a = -2.5 + k * 0.28, x = Math.cos(a) * 24, y = Math.sin(a) * 24 - 2; shp(ctx, [[x - 3, y + 2], [x + 3, y + 2], [x + Math.cos(a) * 12, y + Math.sin(a) * 12]], '#e8dcc4', { seed: e.id + 20 + k, lw: 1.8, j: 0.1 }); }
  // a cluster of small eyes on top
  for (const [x, y, r] of [[-6, -20, 2.6], [2, -23, 3.2], [10, -19, 2.4], [-1, -15, 2], [7, -13, 1.8]]) { cel(ctx, ePts(x, y, r + 1, r + 1, 8), '#2a1a20', '#000', { seed: e.id + 30 + x, smooth: true, lw: 1.2 }); eyeGlow(ctx, x, y, r * 0.6, sp ? '#ffffff' : '#ffd23a', '#fff6d0'); }
  // the toothed slit-mouth on its belly
  const o = sp ? 7 : 2 + Math.sin(t * 4) * 1;
  cel(ctx, ePts(4, 12, 13, o, 10), '#3a0a1a', '#14040a', { seed: e.id + 40, smooth: true, lw: 2.2 });
  for (let k = 0; k < 6; k++) { shp(ctx, [[-7 + k * 4, 12 - o + 0.5], [-5 + k * 4, 12 - o + 0.5], [-6 + k * 4, 12 - o + 4]], '#efe6d2', { seed: e.id + 41 + k, lw: 0.6, j: 0 }); shp(ctx, [[-7 + k * 4, 12 + o - 0.5], [-5 + k * 4, 12 + o - 0.5], [-6 + k * 4, 12 + o - 4]], '#efe6d2', { seed: e.id + 47 + k, lw: 0.6, j: 0 }); }
  if (sp && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 6, 14, 26, 'rgba(160,255,120,0.6)'); ctx.restore(); }
  ctx.restore();
  done(ctx, e, 50);
}
// Gloomsac behaviour: it stays solid (no phasing) and spits three bile globs instead of shrieking
(function () {
  const ai0 = Banshee.prototype.ai;
  Object.defineProperty(Banshee.prototype, 'intangible', { get() { return false; } });
  Banshee.prototype.ai = function (dt) {
    if (this.state === 'fade') { this.state = 'haunt'; this.st = rand(1.6, 2.4); }
    if (this.state === 'shriek' && !this.fired && this.st < 0.27) {
      this.fired = true; const p = G.player, a = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      for (const d of [-0.25, 0, 0.25]) G.eshots.push(new EShot('bile', this.cx + Math.cos(a) * 24, this.cy + 14, a + d, 330));
      Sfx.squelch(); this.st = Math.min(this.st, 0.24);
    }
    ai0.call(this, dt);
  };
})();
// demons do not moult: what used to be a burst of feathers is now gore and embers
feathers = function (x, y, n) { blood(x, y, Math.ceil(n * 0.4)); sparks(x, y, Math.ceil(n * 0.3), '#ff8a3a', 220); };
