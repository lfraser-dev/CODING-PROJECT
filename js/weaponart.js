'use strict';
// Weapon art, take two: chunky, ornate, readable at a glance. Guns are drawn in the arm's frame
// (+x along the barrel, the gauntlet at (9,0)); melee weapons with the hand at the origin, blade along +x.

const MT = { gun: ['#5a5560', '#36313a', '#1a171c'], steel: ['#eef1f5', '#a2a8b2', '#555b66'], brass: ['#ffe2a0', '#d39a42', '#7a5420'], gold: ['#fff0b0', '#dcae42', '#8c6a1e'], wood: ['#b07a48', '#7a4e2a', '#4a2c16'], bone: ['#fff8e8', '#e3d9bd', '#a69c80'] };
// Sanctification tiers: each upgrade re-forges the weapon in better materials.
//  0 Standard-issue (iron and grey)  1 Blessed (gunmetal and brass)  2 Master-crafted (crimson lacquer and gold)  3 Relic (black and radiant gold, bone grips)
const TIERS = [
  { name: 'Standard-issue', body: ['#77737d', '#4a4650', '#221f26'], trim: ['#c4c8d0', '#8a8f98', '#4a4f58'], wood: ['#8a6a4a', '#5e4630', '#3a2a1c'], brass: ['#c8a878', '#8a6a44', '#4a3820'], edge: '#e8ecf2' },
  { name: 'Blessed', body: ['#5e6a78', '#38424e', '#171c22'], trim: ['#ffe2a0', '#d39a42', '#7a5420'], wood: ['#b07a48', '#7a4e2a', '#4a2c16'], brass: ['#ffe2a0', '#d39a42', '#7a5420'], edge: '#f4f6fa' },
  { name: 'Master-crafted', body: ['#d04a34', '#8e1c14', '#3a0806'], trim: ['#fff0b0', '#dcae42', '#8c6a1e'], wood: ['#6a4430', '#3e2618', '#1a0e08'], brass: ['#fff0b0', '#dcae42', '#8c6a1e'], edge: '#ffffff' },
  { name: 'Relic', body: ['#46404e', '#221e28', '#0a080c'], trim: ['#fffbe0', '#ffd36a', '#a07a28'], wood: ['#fff8e8', '#e3d9bd', '#a69c80'], brass: ['#fffbe0', '#ffd36a', '#a07a28'], edge: '#fffbe0' },
];
let WT = TIERS[0], WG = TIERS[0].trim[1], WGS = TIERS[0].trim[2];
function setTier(lv) { WT = TIERS[clamp(lv | 0, 0, 3)]; WG = WT.trim[1]; WGS = WT.trim[2]; }
function mt(ctx, pts, kind, seed, o = {}) {
  const pal = kind === 'gun' ? WT.body : kind === 'gold' ? WT.trim : kind === 'wood' ? WT.wood : kind === 'brass' ? WT.brass : (MT[kind] || kind);
  const ys = pts.map((p) => p[1]); gfill(ctx, pts, pal, 0, Math.min(...ys), 0, Math.max(...ys), Object.assign({ seed, lw: 2.6, j: 0.3 }, o));
}
function gunGrip(ctx, seed, x = 8) {
  mt(ctx, [[x - 2, 0], [x + 10, 0], [x + 8, 15], [x - 2, 15]], 'wood', seed);
  for (let i = 0; i < 3; i++) line(ctx, [[x, 4 + i * 4], [x + 7, 4 + i * 4]], 1, 'rgba(40,20,10,0.6)', seed + i, 0.1);
  circ(ctx, 9, 0, 6, C.armour, 3); circ(ctx, 9, 0, 2.4, WG, 1.2);
}
function flash(ctx, x, y, mz, s = 1, col = '#ffe27a') {
  if (mz <= 0) return;
  const k = Math.min(1, mz / 0.06 + 0.35);
  star(ctx, x, y, 30 * s * k, 9 * s, 7, ART.boil, col); star(ctx, x - 2, y, 15 * s * k, 5 * s, 6, ART.boil + 0.5, '#ffffff');
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 44 * s, 'rgba(255,210,120,0.6)'); ctx.restore(); }
}
function tinySeal(ctx, x, y, t, seed) {
  const sw = Math.sin(t * 3 + seed) * 0.25;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  cel(ctx, [[-2.5, 0], [2.5, 0], [3, 16], [0, 13], [-3, 16]], C.parch, C.parchS, { seed, lw: 1.4, j: 0.2 });
  ctx.restore();
  circ(ctx, x, y, 4.2, '#b3261e', 1.6);
}
function vents(ctx, x, y, n, gap = 5, h = 5) { for (let i = 0; i < n; i++) { ctx.fillStyle = INK; ctx.fillRect(x + i * gap, y, 2.4, h); } }

function drawGun(ctx, kind, p) {
  const mz = p.muzzle || 0, t = p.anim || 0, cd = p.shootCd || 0;
  switch (kind) {
    case 'pistols': { // a brace of bolt pistols
      const pistol = (dx, dy, back) => {
        ctx.save(); ctx.translate(dx, dy);
        mt(ctx, [[2, -11], [34, -12], [38, -7], [38, 3], [20, 4], [18, 15], [8, 15], [6, 4], [2, 3]], back ? ['#3a3540', '#1a171c', '#0a080c'] : 'gun', 281 + dx, { lw: 2.8 });
        mt(ctx, [[36, -9], [46, -9], [46, -2], [36, -2]], 'steel', 282 + dx, { lw: 2 });
        cel(ctx, [[44, -10], [50, -10], [50, -1], [44, -1]], '#3a3540', '#1a171c', { seed: 283 + dx, lw: 1.8, j: 0.1 });
        mt(ctx, [[18, 3], [26, 3], [27, 13], [22, 16], [18, 11]], ['#4a4550', '#26222a'], 284 + dx, { lw: 1.8 }); // sickle mag
        line(ctx, [[4, -11], [34, -11]], 1.8, colr(WG), 285 + dx, 0.1);
        drawGooseSkull(ctx, 24, -5, 0.34, C.bone, C.boneS);
        flash(ctx, 56, -5.5, mz, 0.6);
        ctx.restore();
      };
      pistol(-3, 10, true); pistol(0, 0, false);
      circ(ctx, 9, 0, 6, C.armour, 3);
      break;
    }
    case 'scatter':
      mt(ctx, [[-10, -4], [8, -7], [10, 8], [-8, 10]], 'wood', 201);
      gunGrip(ctx, 205);
      mt(ctx, [[8, -10], [40, -10], [40, 4], [8, 4]], 'brass', 202, { lw: 3 });
      for (const x of [16, 30]) line(ctx, [[x, -10], [x, 4]], 2.2, colr(WGS), 206 + x, 0.2);
      mt(ctx, [[38, -9], [60, -19], [66, -17], [66, 11], [60, 13], [38, 3]], 'brass', 203, { lw: 3, rim: 'rgba(255,250,220,0.7)' });
      ctx.beginPath(); ctx.ellipse(65, -3, 4, 14, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
      drawGooseSkull(ctx, 24, -3, 0.45, WGS, '#4a3410');
      line(ctx, [[42, -6], [58, -14]], 1.6, colr('#fff0c0'), 207, 0.2);
      tinySeal(ctx, 18, 6, t, 208);
      if (mz > 0) { flash(ctx, 76, -3, mz, 1.5); smokeStar(ctx, 80, -12, mz); }
      break;
    case 'flamer': {
      // fuel tank slung under
      mt(ctx, [[2, 4], [34, 4], [38, 10], [34, 20], [2, 20], [-2, 12]], ['#ff6a4a', '#b3261e', '#5e160e'], 211, { lw: 2.8 });
      ctx.save(); ctx.beginPath(); ctx.rect(4, 9, 30, 6); ctx.clip(); for (let i = -1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(4 + i * 6, 15); ctx.lineTo(8 + i * 6, 9); ctx.lineTo(11 + i * 6, 9); ctx.lineTo(7 + i * 6, 15); ctx.fillStyle = colr(i % 2 ? '#1a1410' : '#e8b630'); ctx.fill(); } ctx.restore();
      line(ctx, [[36, 12], [46, 8], [48, 0]], 3.4, colr('#3a3436'), 212, 0.3);
      mt(ctx, [[6, -10], [44, -10], [46, 3], [6, 3]], 'gun', 213, { lw: 3 });
      vents(ctx, 14, -8, 5, 5, 6);
      mt(ctx, [[44, -7], [66, -6], [68, -2], [66, 1], [44, 2]], 'steel', 214, { lw: 2.4 });
      cel(ctx, [[62, -9], [70, -9], [70, 4], [62, 4]], WG, WGS, { seed: 215, lw: 2, j: 0.2 });
      gunGrip(ctx, 216);
      const fl = 5 + Math.sin(t * 40) * 1.6;
      star(ctx, 75, -2.5, fl, 2.4, 6, t * 9, '#7ac8ff'); star(ctx, 75, -2.5, fl * 0.5, 1.2, 5, t * 9, '#ffe27a');
      break;
    }
    case 'mortar':
      mt(ctx, [[-8, -6], [12, -12], [14, 10], [-6, 10]], 'wood', 291);
      gunGrip(ctx, 295);
      mt(ctx, [[10, -17], [46, -20], [52, -14], [52, 10], [46, 15], [10, 12]], 'brass', 292, { lw: 3.2, rim: 'rgba(255,250,220,0.6)' });
      for (const x of [20, 34]) { line(ctx, [[x, -18], [x, 13]], 3, colr(WGS), 296 + x, 0.2); }
      for (let i = 0; i < 6; i++) circ(ctx, 14 + i * 6, -16, 1.6, INK, 0);
      ctx.beginPath(); ctx.ellipse(52, -2, 5, 15, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
      drawGooseSkull(ctx, 30, -2, 0.55, C.bone, C.boneS);
      { const sw = Math.sin(t * 2.5) * 0.4; chainLine(ctx, 26, 12, 26 + Math.sin(sw) * 16, 12 + Math.cos(sw) * 16, 1, 293); cel(ctx, ePts(26 + Math.sin(sw) * 20, 12 + Math.cos(sw) * 20, 5, 6, 8), WG, WGS, { seed: 294, smooth: true, lw: 1.8 }); }
      if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.4; circ(ctx, 56 + Math.sin(t * 2) * 3, -22 - (t * 20) % 14, 4 + (t * 6) % 4, '#c8b8a8', 0); ctx.restore(); }
      if (mz > 0) { flash(ctx, 62, -2, mz, 1.2); smokeStar(ctx, 66, -14, mz); }
      break;
    case 'arbalest': {
      mt(ctx, [[-14, -4], [46, -5], [50, -2], [46, 4], [-14, 5]], 'wood', 301, { lw: 3 });
      gunGrip(ctx, 305);
      line(ctx, [[0, -5], [40, -5]], 1.8, colr(WG), 306, 0.2);
      const drawn = cd <= 0.1;
      // recurved iron limbs
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(40, 0); ctx.quadraticCurveTo(30, s * 18, 42, s * 32); ctx.quadraticCurveTo(46, s * 34, 44, s * 28); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4.4; ctx.strokeStyle = colr('#9aa2ae'); ctx.stroke(); }
      cel(ctx, [[36, -6], [46, -6], [46, 6], [36, 6]], WG, WGS, { seed: 307, lw: 2.2, j: 0.2 });
      ctx.beginPath(); ctx.moveTo(43, -30); ctx.lineTo(drawn ? 8 : 34, 0); ctx.lineTo(43, 30); ctx.lineWidth = 1.8; ctx.strokeStyle = colr('#e8dcc0'); ctx.stroke();
      if (drawn) { mt(ctx, [[8, -2.6], [60, -2.6], [72, 0], [60, 2.6], [8, 2.6]], 'steel', 302, { lw: 2.2 }); shp(ctx, [[10, -2], [2, -8], [5, 0], [2, 8], [10, 2]], C.red, { lw: 1.6, j: 0.2 }); }
      tinySeal(ctx, 22, 5, t, 308);
      break;
    }
    case 'gatling': {
      // ammo drum + belt
      mt(ctx, ePts(14, 14, 12, 10, 10), 'brass', 241, { smooth: true });
      for (let i = 0; i < 5; i++) cel(ctx, [[22 + i * 4, 8 - i * 2], [25 + i * 4, 8 - i * 2], [25 + i * 4, 13 - i * 2], [22 + i * 4, 13 - i * 2]], WG, WGS, { seed: 247 + i, lw: 1.2, j: 0.1 });
      mt(ctx, [[2, -13], [32, -13], [32, 7], [2, 7]], 'gun', 242, { lw: 3 });
      drawSigil(ctx, 16, -3, 0.6, WG, 1.6);
      const ph = ((p.spinPhase || 0) * 16) % 18;
      ctx.save(); ctx.beginPath(); ctx.rect(31, -14, 40, 22); ctx.clip();
      for (let i = -1; i < 5; i++) { const y = -13 + ((i * 4.6 + ph) % 18 + 18) % 18; ctx.fillStyle = colr(i % 2 ? '#c9ced6' : '#6b6e78'); ctx.fillRect(31, y, 38, 4); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.strokeRect(31, y, 38, 4); }
      ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(31, -14, 38, 21);
      for (const x of [44, 64]) cel(ctx, [[x, -16], [x + 6, -16], [x + 6, 9], [x, 9]], WG, WGS, { seed: 243 + x, lw: 2.2, j: 0.2 });
      gunGrip(ctx, 244);
      if ((p.spinPhase || 0) > 0 && mz > 0) flash(ctx, 78, -3, mz, 0.8);
      break;
    }
    case 'tesla': {
      mt(ctx, [[2, -9], [28, -10], [30, 6], [2, 6]], 'gun', 341, { lw: 3 });
      for (const x of [8, 16, 24]) { cel(ctx, [[x - 2, -14], [x + 2, -14], [x + 2, -9], [x - 2, -9]], WG, WGS, { seed: 342 + x, lw: 1.6, j: 0.1 }); }
      // the thurible cage + orb
      const cx = 42, cy = -2;
      aura(ctx, cx, cy, 30, 'rgba(150,220,255,0.6)');
      circ(ctx, cx, cy, 8 + Math.sin(t * 20) * 1, '#dff4ff', 2);
      for (const a of [-1, -0.33, 0.33, 1]) { ctx.beginPath(); ctx.ellipse(cx, cy, 13 * Math.abs(Math.cos(a + t * 2)) + 1, 13, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = colr(WG); ctx.stroke(); }
      mt(ctx, [[54, -6], [64, -8], [66, 4], [54, 2]], 'steel', 343, { lw: 2.2 });
      for (let i = 0; i < 3; i++) { const a = hash(ART.boil * 3 + i) * Math.PI, r = 18; line(ctx, [[cx, cy], [cx + Math.cos(a) * r * 0.5 + hash(i + ART.boil) * 5, cy + Math.sin(a) * r * 0.5], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.8, '#bfe8ff', 344 + i + ART.boil, 1.5); }
      gunGrip(ctx, 345);
      if (mz > 0) flash(ctx, 70, -2, mz, 0.8, '#dff4ff');
      break;
    }
    case 'swarm': {
      mt(ctx, [[-8, -20], [44, -20], [48, -14], [48, 8], [-8, 8]], 'gun', 351, { lw: 3.2, rim: 'rgba(255,200,255,0.5)' });
      line(ctx, [[-6, -20], [44, -20]], 2.6, colr(WG), 352, 0.2); line(ctx, [[-6, 8], [46, 8]], 2.6, colr(WG), 353, 0.2);
      drawSigil(ctx, 10, -6, 0.75, WG, 1.8);
      const ready = cd <= 0.2;
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = 48, y = -16 + c * 8 + r * 2; ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 3.6, 3.4, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); ctx.restore(); if (ready) { cel(ctx, [[x - 2, y - 2.4], [x + 5 + r * 2, y - 2], [x + 8 + r * 2, y], [x + 5 + r * 2, y + 2], [x - 2, y + 2.4]], '#c42a20', '#6a120c', { seed: 354 + r * 3 + c, lw: 1.4, j: 0.1 }); } }
      tinySeal(ctx, 30, 9, t, 356);
      gunGrip(ctx, 357);
      if (mz > 0) smokeStar(ctx, -12, -8, mz);
      break;
    }
    case 'saw': {
      mt(ctx, [[0, -10], [36, -10], [38, 7], [0, 7]], 'gun', 361, { lw: 3 });
      vents(ctx, 6, -8, 4, 6, 6);
      cel(ctx, ePts(14, -14, 7, 5, 8), '#4a4a52', '#2a2a30', { seed: 362, smooth: true, lw: 2 }); // motor
      // loaded blade
      ctx.save(); ctx.translate(50, -2); ctx.rotate(t * (cd > 0.2 ? 2 : 16));
      if (cd <= 0.25) { star(ctx, 0, 0, 17, 12, 14, 0, colr('#e8ecf2')); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke(); star(ctx, 0, 0, 12, 9, 14, 0.1, colr('#9aa2ae')); circ(ctx, 0, 0, 4.4, WG, 1.8); for (let i = 0; i < 3; i++) { const a = i * 2.1; circ(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 1.6, INK, 0); } }
      ctx.restore();
      mt(ctx, [[30, -15], [44, -15], [44, -10], [30, -10]], 'steel', 363, { lw: 2 });
      mt(ctx, [[30, 7], [44, 7], [44, 11], [30, 11]], 'steel', 364, { lw: 2 });
      gunGrip(ctx, 365);
      if (mz > 0) flash(ctx, 66, -2, mz, 0.6);
      break;
    }
    case 'storm': { // twin-linked bolters, stacked, with a shared drum and a skull
      mt(ctx, [[2, -16], [40, -17], [44, -12], [44, 9], [26, 10], [24, 18], [14, 18], [12, 10], [2, 9]], 'gun', 4101, { lw: 3.2, rim: 'rgba(220,220,240,0.35)' });
      for (const y of [-13, -3]) { mt(ctx, [[42, y - 3.5], [62, y - 3.5], [62, y + 3.5], [42, y + 3.5]], 'steel', 4102 + y, { lw: 2.2 }); cel(ctx, [[60, y - 5], [67, y - 5], [67, y + 5], [60, y + 5]], '#3a3540', '#1a171c', { seed: 4104 + y, lw: 2, j: 0.1 }); ctx.fillStyle = INK; ctx.fillRect(62, y - 1, 5, 2); }
      mt(ctx, [[22, 8], [34, 8], [36, 20], [30, 25], [22, 19]], ['#4a4550', '#26222a'], 4106, { lw: 2.2 });
      line(ctx, [[4, -16], [40, -16]], 2.2, colr(WG), 4107, 0.1);
      vents(ctx, 10, -11, 4, 5, 5);
      drawGooseSkull(ctx, 30, -6, 0.5, C.bone, C.boneS);
      tinySeal(ctx, 6, 9, t, 4108);
      gunGrip(ctx, 4109);
      if (mz > 0) { flash(ctx, 72, -13, mz, 0.8); flash(ctx, 72, -3, mz, 0.8); }
      break;
    }
    case 'inferno': { // a stubby melta-pistol with a glowing finned muzzle
      mt(ctx, [[2, -10], [26, -11], [28, 6], [2, 7]], 'gun', 4111, { lw: 3 });
      mt(ctx, ePts(14, 10, 8, 5, 8), ['#ffb050', '#c8701a', '#6a3008'], 4112, { smooth: true, lw: 2.2 });
      mt(ctx, [[26, -9], [40, -11], [42, 8], [26, 6]], 'steel', 4113, { lw: 2.6 });
      for (const x of [29, 34]) cel(ctx, [[x, -13], [x + 3, -13], [x + 3, 10], [x, 10]], '#4a4a52', '#22222a', { seed: 4114 + x, lw: 1.4, j: 0.1 });
      const heat = 0.6 + Math.sin(t * 10) * 0.2 + (mz > 0 ? 0.5 : 0);
      ctx.beginPath(); ctx.ellipse(42, -1.5, 3, 10, 0, 0, TAU); ctx.fillStyle = colr('#1a0a04'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(42, -1.5, 2, 7 * heat, 0, 0, TAU); ctx.fillStyle = colr('#ff8a2a'); ctx.fill();
      aura(ctx, 42, -2, 18 + heat * 10, `rgba(255,120,40,${0.55 * heat})`);
      gunGrip(ctx, 4115);
      break;
    }
    case 'grav': { // a bulky graviton projector: coil rings around a dark lens, a glowing violet core
      mt(ctx, [[-8, -12], [26, -14], [30, 10], [-8, 10]], 'gun', 4301, { lw: 3.2, rim: 'rgba(220,220,255,0.35)' });
      cel(ctx, [[0, -18], [20, -18], [20, -13], [0, -13]], '#3a2a5a', '#1a1030', { seed: 4302, lw: 2, j: 0.1 });
      mt(ctx, [[26, -10], [62, -12], [62, 10], [26, 8]], ['#5a5f68', '#2a2e36'], 4303, { lw: 2.8 });
      const pul = 0.6 + Math.sin(t * 7) * 0.25 + (mz > 0 ? 0.6 : 0);
      for (const x of [32, 42, 52]) { ctx.beginPath(); ctx.ellipse(x, -1, 4, 15, 0, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 3.4; ctx.strokeStyle = colr(WG); ctx.stroke(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,130,255,${0.45 * pul})`; ctx.fillRect(28, -6, 34, 10); ctx.restore();
      mt(ctx, [[60, -16], [72, -18], [74, 16], [60, 14]], ['#8a8f98', '#4a4f58', '#22262e'], 4304, { lw: 3 });
      ctx.beginPath(); ctx.ellipse(73, -1, 4.4, 14, 0, 0, TAU); ctx.fillStyle = colr('#0a0614'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(73, -1, 2.6, 9 * pul, 0, 0, TAU); ctx.fillStyle = colr('#b090ff'); ctx.fill();
      aura(ctx, 73, -1, 22 + pul * 14, `rgba(150,110,255,${0.5 * pul})`);
      drawSigil(ctx, 12, -2, 0.7, colr(WG), 1.6);
      gunGrip(ctx, 4305);
      if (mz > 0) { aura(ctx, 80, -1, 40, 'rgba(180,150,255,0.8)'); }
      break;
    }
    case 'volkite': { // a long brass deflagration-caliver with heat fins and a ruby focusing lens
      mt(ctx, [[-20, -4], [4, -7], [6, 7], [-18, 9]], 'wood', 4311, { lw: 3 });
      mt(ctx, [[2, -11], [36, -12], [38, 7], [2, 8]], 'brass', 4312, { lw: 3, rim: 'rgba(255,240,200,0.5)' });
      mt(ctx, [[36, -7], [86, -6], [86, 3], [36, 4]], 'gun', 4313, { lw: 2.6 });
      for (let i = 0; i < 6; i++) { const x = 42 + i * 7; cel(ctx, [[x, -12], [x + 3, -12], [x + 3, 8], [x, 8]], WG, WGS, { seed: 4314 + i, lw: 1.4, j: 0.1 }); }
      const hot = 0.5 + Math.sin(t * 8) * 0.2 + (mz > 0 ? 0.6 : 0);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,110,40,${0.35 * hot})`; ctx.fillRect(40, -5, 46, 6); ctx.restore();
      mt(ctx, [[84, -10], [94, -10], [96, 7], [84, 7]], 'brass', 4320, { lw: 2.6 });
      circ(ctx, 95, -1.5, 4.4, colr('#e02a1a'), 2); circ(ctx, 94, -3, 1.6, '#ffd0c0', 0);
      aura(ctx, 96, -2, 16 + hot * 12, `rgba(255,90,40,${0.5 * hot})`);
      line(ctx, [[8, -12], [16, -20], [30, -20], [34, -12]], 3.4, colr('#3a2a1e'), 4321, 0.2); // carry handle
      drawGooseSkull(ctx, 18, -2, 0.42, C.bone, C.boneS);
      gunGrip(ctx, 4322);
      if (mz > 0) flash(ctx, 100, -2, mz, 0.9);
      break;
    }
    case 'exitus': { // a long assassin's rifle with a scope and a skull stock
      mt(ctx, [[-22, -4], [6, -8], [8, 6], [-20, 9]], 'wood', 4121, { lw: 3 });
      mt(ctx, [[4, -9], [40, -9], [42, 4], [4, 5]], 'gun', 4122, { lw: 3 });
      mt(ctx, [[40, -6], [96, -5], [96, 1], [40, 2]], 'steel', 4123, { lw: 2.4 });
      cel(ctx, [[92, -8], [102, -8], [102, 4], [92, 4]], '#3a3540', '#1a171c', { seed: 4124, lw: 2, j: 0.1 });
      for (const x of [56, 74]) line(ctx, [[x, -5], [x, 1]], 2, colr(WG), 4125 + x, 0.1);
      // scope
      mt(ctx, [[12, -20], [38, -20], [38, -13], [12, -13]], ['#4a4550', '#1a171c'], 4127, { lw: 2.2 });
      ctx.beginPath(); ctx.ellipse(38, -16.5, 2.4, 4, 0, 0, TAU); ctx.fillStyle = colr('#ff3a2a'); ctx.fill();
      aura(ctx, 38, -16, 10, 'rgba(255,60,40,0.5)');
      line(ctx, [[18, -13], [18, -9]], 2, INK, 4128, 0); line(ctx, [[32, -13], [32, -9]], 2, INK, 4129, 0);
      drawGooseSkull(ctx, -10, 2, 0.45, C.bone, C.boneS);
      { // bolt handle: racks back and forward while cycling
        const bt = p && p.boltT ? p.boltT : 0, u = bt > 0.62 ? 0 : bt > 0.32 ? (0.62 - bt) / 0.3 : bt / 0.32, back = u * 16, lift = bt > 0.25 && bt < 0.7 ? 4 : 0;
        line(ctx, [[30 - back, -2], [30 - back, 6 + lift * 0]], 3, INK, 4131, 0);
        line(ctx, [[30 - back, -3], [36 - back - lift, 8 - lift]], 3.4, colr('#9aa0aa'), 4132, 0.1);
        circ(ctx, 36 - back - lift, 9 - lift, 3.4, colr(WG), 1.8);
        if (back > 6) { ctx.fillStyle = '#100c0c'; ctx.fillRect(18, -8, back, 4); }
      }
      gunGrip(ctx, 4130);
      if (mz > 0) flash(ctx, 108, -2, mz, 1.1);
      break;
    }
    case 'melta': {
      // the classic: stubby receiver, fuel flasks, a flared heat-sink barrel glowing at the mouth
      mt(ctx, ePts(18, 13, 11, 7, 10), ['#ffb050', '#c8701a', '#6a3008'], 371, { smooth: true, lw: 2.6 });
      line(ctx, [[10, 13], [26, 13]], 2, colr('#3a2010'), 372, 0.2);
      mt(ctx, [[-6, -13], [30, -14], [34, -9], [34, 7], [-6, 8]], 'gun', 373, { lw: 3.2, rim: 'rgba(220,220,240,0.35)' });
      cel(ctx, [[2, -16], [22, -17], [22, -13], [2, -13]], '#b3261e', '#6a120c', { seed: 374, lw: 2, j: 0.2 });
      drawGooseSkull(ctx, 16, -3, 0.45, C.bone, C.boneS);
      // finned barrel
      mt(ctx, [[34, -9], [58, -11], [58, 8], [34, 7]], 'steel', 375, { lw: 2.8 });
      for (const x of [38, 44, 50]) cel(ctx, [[x, -15], [x + 3.4, -15], [x + 3.4, 12], [x, 12]], '#4a4a52', '#22222a', { seed: 376 + x, lw: 1.6, j: 0.1 });
      mt(ctx, [[56, -12], [68, -16], [70, 13], [56, 9]], ['#8a8f98', '#4a4f58', '#22262e'], 379, { lw: 3 });
      const heat = 0.55 + Math.sin(t * 9) * 0.2 + (mz > 0 ? 0.5 : 0);
      ctx.beginPath(); ctx.ellipse(69, -1.5, 4, 14, 0, 0, TAU); ctx.fillStyle = colr('#1a0a04'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(69, -1.5, 2.6, 10 * heat, 0, 0, TAU); ctx.fillStyle = colr('#ff8a2a'); ctx.fill();
      aura(ctx, 69, -2, 26 + heat * 14, `rgba(255,120,40,${0.55 * heat})`);
      tinySeal(ctx, 4, 8, t, 380);
      gunGrip(ctx, 381);
      if (mz > 0 && !ART.flash) { ctx.save(); ctx.globalAlpha = 0.5; circ(ctx, 74, -16, 7, '#8a7a6a', 0); ctx.restore(); }
      break;
    }
    case 'plasma': {
      mt(ctx, [[-8, -12], [38, -14], [42, -8], [42, 6], [-8, 8]], ['#6a7a9a', '#3a4660', '#1a2030'], 381, { lw: 3.2 });
      // coolant coils
      for (let i = 0; i < 4; i++) { const x = 4 + i * 9; cel(ctx, [[x, -18], [x + 6, -18], [x + 6, 10], [x, 10]], '#2a3a5a', '#10182a', { seed: 382 + i, lw: 1.8, j: 0.1 }); }
      const heat = p.heat || 0, hot = 0.6 + Math.sin(t * 10) * 0.2 + heat * 0.4;
      aura(ctx, 22, -3, 34, `rgba(120,200,255,${0.4 * hot})`);
      ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = colr(`rgba(160,230,255,${0.6 + 0.3 * hot})`); ctx.fillRect(4, -6, 36, 5); ctx.restore();
      mt(ctx, [[40, -10], [62, -8], [66, -3], [62, 3], [40, 6]], 'steel', 383, { lw: 2.6 });
      for (const x of [46, 54]) circ(ctx, x, -2, 2.4, '#bfe8ff', 1.2);
      cel(ctx, [[62, -12], [70, -12], [70, 8], [62, 8]], WG, WGS, { seed: 384, lw: 2, j: 0.2 });
      gunGrip(ctx, 385);
      if (mz > 0) flash(ctx, 76, -2, mz, 1.2, '#bfe8ff');
      break;
    }
    case 'organ': {
      // a carved gothic organ-case with a stepped rank of five brass pipes, fired one at a time
      mt(ctx, [[-10, 14], [-10, -12], [-2, -22], [10, -26], [22, -22], [30, -14], [30, 14]], 'wood', 391, { lw: 3.2, rim: 'rgba(255,220,170,0.4)' });
      line(ctx, [[-8, -12], [0, -20], [10, -23], [20, -20], [28, -13]], 2.2, colr(WG), 392, 0.3);
      cel(ctx, [[4, -18], [16, -18], [16, -6], [10, -10], [4, -6]], '#3a1a6a', '#1a0a30', { seed: 393, lw: 2 }); // stained-glass lancet
      drawGooseSkull(ctx, 8, 4, 0.5, C.bone, C.boneS);
      const live = p.organI !== undefined ? p.organI : Math.floor(t * 9) % 5, glowOn = p.pipeGlow !== undefined ? p.pipeGlow > 0 : true;
      for (let i = 0; i < 5; i++) {
        const y = -15 + i * 7.2, len = 44 - i * 4, x1 = 26 + len, hot = glowOn && i === live;
        mt(ctx, [[26, y - 2.8], [x1, y - 3], [x1, y + 3], [26, y + 2.8]], hot ? ['#fff4c0', '#ffd36a', '#a07a28'] : 'brass', 394 + i, { lw: 2 });
        cel(ctx, [[x1 - 1, y - 4.2], [x1 + 4, y - 4.6], [x1 + 4, y + 4.6], [x1 - 1, y + 4.2]], WG, WGS, { seed: 400 + i, lw: 1.8, j: 0.1 });
        ctx.beginPath(); ctx.ellipse(x1 + 4, y, 1.6, 3.6, 0, 0, TAU); ctx.fillStyle = hot ? '#fff2c0' : INK; ctx.fill();
        if (hot) { aura(ctx, x1 + 5, y, 16, 'rgba(255,220,120,0.8)'); if (mz > 0) flash(ctx, x1 + 9, y, mz, 0.55); }
      }
      line(ctx, [[30, -19], [30, 17]], 3, colr(WGS), 406, 0.2); // pipe clamp
      tinySeal(ctx, 0, 14, t, 407);
      gunGrip(ctx, 408);
      break;
    }
    case 'bell': {
      mt(ctx, [[-10, -6], [16, -8], [18, 8], [-10, 8]], 'wood', 411, { lw: 3 });
      // a great bronze bell on its side
      mt(ctx, [[14, -10], [30, -14], [46, -20], [60, -26], [64, -24], [64, 22], [60, 24], [46, 18], [30, 12], [14, 8]], ['#e8c070', '#a8742a', '#5a3a10'], 412, { lw: 3.4, rim: 'rgba(255,240,200,0.6)' });
      ctx.beginPath(); ctx.ellipse(64, -1, 5, 24, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
      line(ctx, [[30, -13], [30, 11]], 2.4, colr('#5a3a10'), 413, 0.2); line(ctx, [[46, -19], [46, 17]], 2.4, colr('#5a3a10'), 414, 0.2);
      drawSigil(ctx, 38, -1, 0.7, '#5a3a10', 1.6);
      const sw = Math.sin(t * 6) * 3; circ(ctx, 62 + sw * 0.2, 14 + sw, 4.6, '#3a3436', 2);
      gunGrip(ctx, 415);
      if (mz > 0 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(72 + i * 10, -1, 6 + i * 4, 24 + i * 8, 0, -1.2, 1.2); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,220,160,${0.8 - i * 0.2})`; ctx.stroke(); } ctx.restore(); }
      break;
    }
    default: { // the Honk-Bolter
      mt(ctx, [[4, -12], [42, -13], [48, -8], [48, 4], [28, 5], [26, 14], [16, 14], [14, 5], [2, 4]], 'gun', 31, { lw: 3.2, rim: 'rgba(220,220,240,0.35)' });
      // curved sickle magazine
      mt(ctx, [[28, 4], [36, 4], [38, 16], [32, 22], [26, 16]], ['#4a4550', '#26222a'], 36, { lw: 2.4 });
      // gilded carry handle with goose wings
      line(ctx, [[12, -13], [16, -19], [36, -19], [40, -13]], 3.4, INK, 37, 0.2); line(ctx, [[12, -13], [16, -19], [36, -19], [40, -13]], 1.8, colr(WG), 38, 0.2);
      for (const s of [-1, 1]) shp(ctx, [[26, -19], [26 + s * 10, -26], [26 + s * 6, -20]], WG, { seed: 39 + s, lw: 1.4, j: 0.2 });
      vents(ctx, 18, -10, 4, 5, 5);
      mt(ctx, [[46, -9], [62, -9], [62, -1], [46, -1]], 'steel', 32, { lw: 2.6 });
      cel(ctx, [[60, -11], [68, -11], [68, 1], [60, 1]], '#3a3540', '#1a171c', { seed: 33, lw: 2.2, j: 0.2 });
      for (const y of [-8, -4]) { ctx.fillStyle = INK; ctx.fillRect(62, y, 6, 1.6); }
      line(ctx, [[6, -12], [42, -12]], 2.2, colr(WG), 34, 0.2);
      drawGooseSkull(ctx, 32, -4, 0.45, C.bone, C.boneS);
      tinySeal(ctx, 10, 5, t, 35);
      gunGrip(ctx, 40);
      flash(ctx, 72, -5, mz, 1);
    }
  }
}
function drawBolter(ctx, muzzle) { drawGun(ctx, 'bolter', { muzzle }); }
function smokeStar(ctx, x, y, k) { ctx.save(); ctx.globalAlpha = 0.6; circ(ctx, x, y, 10 + (1 - k) * 8, '#8a8070', 0); ctx.restore(); }

// ---------- melee ----------
function hilt(ctx, seed, len = 14, guardW = 10, pommel = true) {
  mt(ctx, [[-len, -3.6], [8, -3.6], [8, 3.6], [-len, 3.6]], ['#5a3a24', '#3a2418', '#1e120a'], seed);
  for (let x = -len + 3; x < 6; x += 4) line(ctx, [[x, -3.6], [x + 2, 3.6]], 1.2, 'rgba(200,160,100,0.5)', seed + x, 0.1);
  mt(ctx, [[6, -guardW], [12, -guardW], [12, guardW], [6, guardW]], 'gold', seed + 1, { lw: 2.4 });
  shp(ctx, [[12, -guardW], [16, -guardW - 4], [12, -guardW + 3]], WG, { lw: 1.4, j: 0.1 }); shp(ctx, [[12, guardW], [16, guardW + 4], [12, guardW - 3]], WG, { lw: 1.4, j: 0.1 });
  if (pommel) cel(ctx, ePts(-len - 2, 0, 5, 5, 8), WG, WGS, { seed: seed + 2, smooth: true, lw: 2 });
}
// A proper chain: the belt of teeth runs along the top edge, wraps round the rounded tip and
// races back along the bottom, every tooth raked forward and pointing outward.
function chainBlade(ctx, x0, x1, hw, rev, toothH, seed, speed = 60) {
  const L = x1 - x0, arc = Math.PI * hw, P = 2 * L + arc, sp = toothH * 1.25;
  // guide bar
  const bar = [[x0, -hw + 2]]; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; bar.push([x1 + Math.cos(a) * (hw - 2), Math.sin(a) * (hw - 2)]); } bar.push([x0, hw - 2]);
  gfill(ctx, bar, ['#f2f5f9', '#a8afba', '#59606b'], 0, -hw, 0, hw, { seed, lw: 2.8, j: 0.15, rim: 'rgba(255,255,255,0.6)' });
  line(ctx, [[x0 + 4, 0], [x1 - 4, 0]], 1.4, 'rgba(40,44,52,0.55)', seed + 1, 0.05);
  for (let x = x0 + 8; x < x1 - 6; x += 12) circ(ctx, x, 0, 1.6, '#3a3e46', 0);
  // the chain belt
  ctx.beginPath(); ctx.moveTo(x0, -hw); ctx.lineTo(x1, -hw); ctx.arc(x1, 0, hw, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0, hw);
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = colr('#4a4e58'); ctx.stroke();
  // teeth
  const at = (d) => { d = ((d % P) + P) % P; if (d < L) return [x0 + d, -hw, 0, -1]; if (d < L + arc) { const a = -Math.PI / 2 + (d - L) / hw; return [x1 + Math.cos(a) * hw, Math.sin(a) * hw, Math.cos(a), Math.sin(a)]; } const e = d - L - arc; return [x1 - e, hw, 0, 1]; };
  const off = (rev * speed) % sp;
  ctx.beginPath();
  for (let d = off; d < P; d += sp) {
    const [x, y, nx, ny] = at(d); if (x < x0 + 1) continue;
    const tx = -ny, ty = nx, b = sp * 0.42;
    ctx.moveTo(x - tx * b, y - ty * b);
    ctx.lineTo(x + nx * toothH + tx * toothH * 0.55, y + ny * toothH + ty * toothH * 0.55);
    ctx.lineTo(x + tx * b, y + ty * b);
  }
  ctx.fillStyle = colr(WT.edge); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
  // blood-red tips on master-crafted and relic blades
  if (WT !== TIERS[0] && WT !== TIERS[1] && !ART.flash) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = WT === TIERS[3] ? '#ffd36a' : '#b3261e'; for (let d = off; d < P; d += sp * 3) { const [x, y, nx, ny] = at(d); if (x < x0 + 1) continue; ctx.beginPath(); ctx.arc(x + nx * toothH * 0.7, y + ny * toothH * 0.7, 1.4, 0, TAU); ctx.fill(); } ctx.restore(); }
}
function drawChainsword(ctx, rev) {
  hilt(ctx, 41, 13, 11);
  // motor housing with exhaust and the trigger guard
  mt(ctx, [[12, -11], [30, -12], [32, -6], [32, 9], [12, 10]], 'gun', 44, { lw: 2.8, rim: 'rgba(255,255,255,0.3)' });
  vents(ctx, 16, -8, 3, 4, 4); drawGooseSkull(ctx, 22, 4, 0.3, WG, WGS);
  cel(ctx, [[16, -16], [22, -16], [23, -11], [15, -11]], '#3a3a42', '#1a1a20', { seed: 45, lw: 1.8, j: 0.1 });
  chainBlade(ctx, 30, 72, 7.5, rev, 5.2, 43);
}
function drawMeleeWeapon(ctx, kind, rev, active) {
  const t = rev;
  if (kind === 'hammer') {
    mt(ctx, [[-12, -4], [58, -4], [58, 4], [-12, 4]], 'wood', 251);
    for (const x of [0, 22, 44]) cel(ctx, [[x, -5.4], [x + 6, -5.4], [x + 6, 5.4], [x, 5.4]], WG, WGS, { seed: 252 + x, lw: 2, j: 0.2 });
    cel(ctx, ePts(-14, 0, 6, 6, 8), WG, WGS, { seed: 255, smooth: true, lw: 2 });
    mt(ctx, [[54, -24], [90, -24], [96, -16], [96, 16], [90, 24], [54, 24], [50, 16], [50, -16]], 'gold', 256, { lw: 3.4, rim: 'rgba(255,255,220,0.7)' });
    mt(ctx, [[60, -18], [86, -18], [86, 18], [60, 18]], 'steel', 257, { lw: 2.6 });
    shp(ctx, [[75, -14], [67, 1], [73, 1], [68, 14], [80, -2], [73, -2], [78, -14]], '#7ac8ff', { seed: 258, lw: 1.8, j: 0.3 });
    spikeRow(ctx, [[96, -8, 0], [96, 8, 0]], 9, '#e8ecf2', C.steelS, 259, 1.6);
    aura(ctx, 73, 0, active ? 60 : 26, 'rgba(120,200,255,0.45)');
    if (active) for (let i = 0; i < 3; i++) { const a = hash(ART.boil * 7 + i) * Math.PI, r = 34; line(ctx, [[73, 0], [73 + Math.cos(a) * r * 0.5 + hash(i + ART.boil) * 6, Math.sin(a) * r * 0.5], [73 + Math.cos(a) * r, Math.sin(a) * r]], 2.2, '#bfe8ff', i + ART.boil, 2); }
  } else if (kind === 'sabre') { // a curved duelling sabre crackling with lightning
    hilt(ctx, 381, 10, 9);
    ctx.beginPath(); ctx.arc(6, 0, 13, -1.7, 1.7); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = colr(WG); ctx.stroke();
    aura(ctx, 56, -2, active ? 58 : 26, 'rgba(140,210,255,0.5)');
    const bl = [[12, -4], [46, -7], [76, -8], [96, -3], [88, 1], [56, 2], [12, 4]];
    gfill(ctx, bl, ['#f4faff', '#bcd4ee', '#5a7898'], 0, -8, 0, 4, { seed: 383, lw: 2.6, j: 0.2, rim: 'rgba(255,255,255,0.7)' });
    line(ctx, [[16, -2], [80, -5]], 1.2, 'rgba(60,90,140,0.6)', 384, 0.2);
    if (!ART.flash) for (let i = 0; i < (active ? 3 : 1); i++) line(ctx, [[22 + i * 24, -6], [30 + i * 24, -14 - hash(ART.boil + i) * 4], [38 + i * 24, -6]], 1.8, '#dff4ff', 385 + i + ART.boil, 2);
  } else if (kind === 'flail') {
    mt(ctx, [[-14, -3.6], [22, -3.6], [22, 3.6], [-14, 3.6]], 'wood', 391);
    mt(ctx, [[20, -6], [28, -6], [28, 6], [20, 6]], 'gold', 392, { lw: 2 });
    const sag = active ? 0 : 14;
    chainLine(ctx, 28, 0, 92, 0, sag, 393, '#9aa2ae');
    ctx.save(); ctx.translate(104, sag * 0.2); ctx.rotate(t * 0.5);
    spikeRow(ctx, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * TAU; return [Math.cos(a) * 12, Math.sin(a) * 12, a]; }), 9, '#c9ced6', C.steelS, 394, 1.8);
    mt(ctx, ePts(0, 0, 14, 14, 10), 'brass', 395, { smooth: true, lw: 2.8 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circ(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 2, INK, 0); }
    aura(ctx, 0, 0, 30, 'rgba(255,170,80,0.55)');
    ctx.restore();
    if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.45; for (let i = 0; i < 3; i++) circ(ctx, 98 - i * 10, -10 - i * 8 - (t * 8) % 8, 5 + i * 3, '#c8b8a8', 0); ctx.restore(); }
  } else if (kind === 'powerfist') {
    // an armoured gauntlet wreathed in a crackling power field
    mt(ctx, [[-14, -12], [20, -14], [22, 14], [-14, 12]], 'gun', 421, { lw: 3 });
    for (const x of [-8, 4]) line(ctx, [[x, -12], [x, 12]], 2.4, colr(WG), 422 + x, 0.2);
    // power cables
    line(ctx, [[-12, -12], [-4, -20], [14, -18]], 5, INK, 424, 0.3); line(ctx, [[-12, -12], [-4, -20], [14, -18]], 2.6, colr('#3a6aa0'), 425, 0.3);
    // knuckle housing
    mt(ctx, [[18, -22], [48, -24], [56, -16], [56, 18], [48, 24], [18, 22]], ['#8a8f98', '#5a5f68', '#2a2e36'], 426, { lw: 3.6, rim: 'rgba(200,230,255,0.6)' });
    drawSigil(ctx, 34, 0, 0.9, '#b3261e', 2);
    // four armoured fingers curled into a fist
    for (let i = 0; i < 4; i++) { const y = -20 + i * 11; mt(ctx, [[54, y], [70, y - 1], [74, y + 4], [70, y + 10], [54, y + 10]], ['#9aa0aa', '#5a5f68', '#2a2e36'], 430 + i, { lw: 2.4 }); line(ctx, [[64, y], [64, y + 9]], 1.4, INK, 434 + i, 0.1); }
    mt(ctx, [[30, 20], [50, 24], [54, 32], [34, 30]], ['#9aa0aa', '#4a4f58'], 438, { lw: 2.4 }); // thumb
    // the power field
    aura(ctx, 60, 0, active ? 66 : 34, 'rgba(120,190,255,0.55)');
    for (let i = 0; i < (active ? 4 : 2); i++) { const a = hash(ART.boil * 5 + i) * Math.PI * 2, r = active ? 36 : 24; line(ctx, [[60, 0], [60 + Math.cos(a) * r * 0.5 + hash(i + ART.boil) * 6, Math.sin(a) * r * 0.5], [60 + Math.cos(a) * r, Math.sin(a) * r]], 2, '#dff4ff', 439 + i + ART.boil, 2); }
  } else if (kind === 'chainfist') {
    // a power fist whose knuckles house a roaring chainblade
    mt(ctx, [[-14, -12], [20, -14], [22, 14], [-14, 12]], 'gun', 4401, { lw: 3 });
    line(ctx, [[-12, -12], [-4, -20], [14, -18]], 5, INK, 4402, 0.3); line(ctx, [[-12, -12], [-4, -20], [14, -18]], 2.6, colr('#a03a20'), 4403, 0.3);
    mt(ctx, [[18, -24], [52, -26], [60, -18], [60, 20], [52, 26], [18, 24]], ['#9a8f86', '#5a5248', '#2a2620'], 4404, { lw: 3.6, rim: 'rgba(255,230,190,0.5)' });
    for (const y of [-14, 14]) { line(ctx, [[22, y], [56, y]], 3, '#e8c040', 4405 + y, 0.1); for (let i = 0; i < 4; i++) line(ctx, [[24 + i * 9, y - 3], [28 + i * 9, y + 3]], 2.4, INK, 4406 + i + y, 0); } // hazard stripes
    drawGooseSkull(ctx, 36, 0, 0.6, C.bone, C.boneS);
    chainBlade(ctx, 58, 108, 9, t, 6, 4410, active ? 110 : 40);
    mt(ctx, [[54, -12], [62, -12], [62, 12], [54, 12]], 'gold', 4411, { lw: 2.2 });
    if (active) aura(ctx, 84, 0, 50, 'rgba(255,170,90,0.4)');
  } else if (kind === 'powersword') { // a straight blade sheathed in a crackling blue power field
    hilt(ctx, 4201, 14, 13);
    cel(ctx, [[12, -4], [18, -4], [18, 4], [12, 4]], WG, WGS, { seed: 4202, lw: 1.8, j: 0.1 });
    const bl = [[18, -6], [84, -6], [96, 0], [84, 6], [18, 6]];
    aura(ctx, 58, 0, active ? 70 : 34, 'rgba(110,190,255,0.55)');
    gfill(ctx, bl, ['#e8f6ff', '#9ad0ff', '#3a7ac0'], 0, -6, 0, 6, { seed: 4203, lw: 2.8, j: 0.2, rim: 'rgba(255,255,255,0.7)' });
    line(ctx, [[20, 0], [88, 0]], 1.6, 'rgba(20,50,100,0.6)', 4204, 0.1);
    drawSigil(ctx, 30, 0, 0.45, '#1a3a70', 1.2);
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < (active ? 4 : 2); i++) { const x0 = 24 + hash(ART.boil * 5 + i) * 60, sg = i % 2 ? -1 : 1; ctx.beginPath(); ctx.moveTo(x0, sg * 6); ctx.lineTo(x0 + 5, sg * 13); ctx.lineTo(x0 + 10, sg * 7); ctx.lineTo(x0 + 15, sg * 12); ctx.lineWidth = 1.8; ctx.strokeStyle = '#dff4ff'; ctx.stroke(); } ctx.restore(); }
  } else if (kind === 'crozius') { // the Chaplain's mace: a winged skull on a black haft
    mt(ctx, [[-16, -3.6], [58, -3.6], [58, 3.6], [-16, 3.6]], ['#3a3440', '#1c1822', '#0a080c'], 4211);
    for (const x of [-6, 20, 44]) cel(ctx, [[x, -5], [x + 5, -5], [x + 5, 5], [x, 5]], WG, WGS, { seed: 4212 + x, lw: 1.8, j: 0.1 });
    cel(ctx, ePts(-18, 0, 6, 6, 8), WG, WGS, { seed: 4215, smooth: true, lw: 2 });
    ctx.save(); ctx.translate(74, 0);
    for (const s of [-1, 1]) { ctx.save(); ctx.scale(1, s); for (let k = 0; k < 4; k++) { ctx.save(); ctx.rotate(-0.9 + k * 0.28); featherShape(ctx, 36 - k * 4, 11, 4216 + k, [WT.trim[0], WT.trim[1], WT.trim[2]], null); ctx.restore(); } ctx.restore(); }
    gfill(ctx, ePts(0, 0, 15, 14, 10), ['#fff8e8', '#e3d9bd', '#8a7e62'], -15, -14, 15, 14, { seed: 4220, smooth: true, lw: 3 });
    cel(ctx, ePts(-4, -3, 4, 4.5, 7), INK, INK, { seed: 4221, smooth: true, lw: 0 }); cel(ctx, ePts(5, -3, 4, 4.5, 7), INK, INK, { seed: 4222, smooth: true, lw: 0 });
    shp(ctx, [[-2, 4], [2, 4], [0, 8]], INK, { lw: 0, j: 0.1 });
    for (let k = 0; k < 4; k++) line(ctx, [[-6 + k * 4, 9], [-6 + k * 4, 13]], 1.6, INK, 4223 + k, 0);
    if (active) aura(ctx, 0, 0, 48, 'rgba(255,220,130,0.5)');
    ctx.restore();
  } else if (kind === 'chainaxe') { // an axe whose bit is ringed with screaming teeth
    mt(ctx, [[-16, -4], [66, -4], [66, 4], [-16, 4]], 'wood', 4231);
    mt(ctx, [[34, -8], [52, -8], [52, 8], [34, 8]], 'gun', 4232, { lw: 2.6 }); vents(ctx, 37, -5, 3, 4, 4);
    const head = [[52, -10], [64, -30], [86, -34], [92, -14], [92, 14], [86, 34], [64, 30], [52, 10]];
    mt(ctx, head, 'steel', 4233, { lw: 3.2, rim: 'rgba(255,255,255,0.6)' });
    // teeth running around the bit
    const off = (t * 50) % 6;
    ctx.beginPath(); for (let a = -1.25 + off * 0.03; a < 1.25; a += 0.17) { const r = 34, cx = 62 + Math.cos(a) * r, cy = Math.sin(a) * r, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx; ctx.moveTo(cx - tx * 3, cy - ty * 3); ctx.lineTo(cx + nx * 7 + tx * 3, cy + ny * 7 + ty * 3); ctx.lineTo(cx + tx * 3, cy + ty * 3); }
    ctx.fillStyle = colr(WT.edge); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    drawGooseSkull(ctx, 72, 0, 0.6, WG, WGS);
    if (active) aura(ctx, 80, 0, 46, 'rgba(255,170,90,0.4)');
  } else if (kind === 'talons') { // lightning claws: an armoured gauntlet with three long curved blades
    mt(ctx, [[-12, -12], [18, -14], [22, 14], [-12, 12]], 'gun', 311, { lw: 3 });
    line(ctx, [[-10, -12], [16, -13]], 2.2, colr(WG), 312, 0.1); drawGooseSkull(ctx, 4, 0, 0.42, WG, WGS);
    aura(ctx, 50, 0, active ? 60 : 28, 'rgba(120,190,255,0.5)');
    for (let i = 0; i < 3; i++) { const y = -9 + i * 9; gfill(ctx, [[18, y - 3], [44, y - 5], [70, y - 10 + i * 3], [76, y - 9 + i * 3], [46, y + 2], [18, y + 3]], ['#f4faff', '#a8c8ee', '#4a6a9a'], 0, y - 10, 0, y + 3, { seed: 313 + i, lw: 2.4, j: 0.2, rim: 'rgba(255,255,255,0.6)' }); }
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < (active ? 4 : 2); i++) { const x0 = 26 + hash(ART.boil * 7 + i) * 40, y0 = -14 + hash(ART.boil + i * 3) * 28; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 6, y0 - 5); ctx.lineTo(x0 + 11, y0 + 1); ctx.lineWidth = 1.8; ctx.strokeStyle = '#dff4ff'; ctx.stroke(); } ctx.restore(); }
  } else if (kind === 'greataxe') {
    ctx.scale(0.92, 0.92);
    mt(ctx, [[-22, -4], [82, -4], [82, 4], [-22, 4]], 'wood', 321);
    for (const x of [-14, 20, 54]) cel(ctx, [[x, -5.4], [x + 5, -5.4], [x + 5, 5.4], [x, 5.4]], WG, WGS, { seed: 322 + x, lw: 1.8, j: 0.2 });
    // double-bitted head
    gfill(ctx, [[64, -5], [76, -46], [100, -40], [110, -8], [110, 8], [100, 40], [76, 46], [64, 5]], ['#c8ccd6', '#6b6e78', '#2e3038'], 64, -46, 110, 46, { seed: 325, lw: 3.6, rim: 'rgba(255,255,255,0.6)', rdx: 3 });
    gfill(ctx, [[64, -5], [56, -26], [48, -22], [52, 0], [48, 22], [56, 26], [64, 5]], ['#a8acb6', '#4a4c56'], 48, 0, 64, 0, { seed: 328, lw: 3 });
    line(ctx, [[100, -39], [110, -8], [110, 8], [100, 39]], 3, colr('#ffffff'), 326, 0.4);
    shp(ctx, [[82, -16], [92, -20], [94, -8], [86, -2], [94, 6], [84, 18]], '#b0443a', { seed: 327, lw: 1.6, j: 0.3 });
    drawGooseSkull(ctx, 78, 0, 0.6, C.bone, C.boneS);
    if (active) aura(ctx, 90, 0, 54, 'rgba(255,80,60,0.45)');
  } else if (kind === 'halberd') { // a relic guardian-halberd: crescent axe, spear point and a war-banner
    mt(ctx, [[-38, -3.6], [100, -3.6], [100, 3.6], [-38, 3.6]], ['#5a3a2a', '#3a2418', '#1a0e08'], 261);
    for (const x of [-30, 10, 50]) cel(ctx, [[x, -5.4], [x + 6, -5.4], [x + 6, 5.4], [x, 5.4]], WG, WGS, { seed: 262 + x, lw: 1.8, j: 0.1 });
    tatters(ctx, 66, 84, 4, 30, '#8a1a14', '#4a0a08', 266, t * 0.2, { n: 3, sway: 4, lw: 2 });
    drawSigil(ctx, 75, 18, 0.5, '#e8c060', 1.4);
    gfill(ctx, [[84, -4], [100, -4], [112, -24], [104, -46], [88, -40], [92, -24]], ['#f2f5f9', '#a8afba', '#59606b'], 84, -46, 112, -4, { seed: 263, lw: 3, rim: 'rgba(255,255,255,0.6)' });
    line(ctx, [[104, -44], [112, -24], [100, -5]], 2, colr(WT.edge), 264, 0.2);
    gfill(ctx, [[88, 4], [98, 4], [92, 20]], MT.steel, 0, 4, 0, 20, { seed: 267, lw: 2.2 });
    gfill(ctx, [[98, -6], [118, -8], [138, 0], [118, 8], [98, 6]], ['#ffffff', '#c8ccd4', '#5a5f68'], 0, -8, 0, 8, { seed: 265, lw: 2.6 });
    cel(ctx, [[96, -8], [102, -8], [102, 8], [96, 8]], WG, WGS, { seed: 268, lw: 2, j: 0.1 });
    circ(ctx, -38, 0, 5, WG, 2);
  } else if (kind === 'eviscerator') {
    hilt(ctx, 421, 28, 15);
    mt(ctx, [[-30, -4], [-14, -4], [-14, 4], [-30, 4]], 'wood', 427); // second grip
    mt(ctx, [[12, -15], [40, -16], [44, -9], [44, 14], [12, 15]], 'gun', 422, { lw: 3, rim: 'rgba(255,255,255,0.3)' });
    vents(ctx, 18, -11, 4, 5, 6); drawSigil(ctx, 30, 7, 0.55, WG, 1.4);
    cel(ctx, [[18, -26], [28, -26], [30, -16], [16, -16]], '#4a4a52', '#2a2a30', { seed: 423, lw: 2 }); // exhaust stack
    if (!ART.flash && active) { ctx.save(); ctx.globalAlpha = 0.5; circ(ctx, 23 - (t * 30) % 20, -32 - (t * 30) % 14, 5 + (t * 20) % 6, '#7a7068', 0); ctx.restore(); }
    chainBlade(ctx, 42, 112, 11, t, 7, 424, 80);
    drawGooseSkull(ctx, 64, 0, 0.55, WG, WGS);
    if (active) aura(ctx, 80, 0, 50, 'rgba(255,200,120,0.35)');
  } else if (kind === 'glaive') {
    mt(ctx, [[-60, -3.4], [60, -3.4], [60, 3.4], [-60, 3.4]], ['#4a4550', '#2a2630', '#14121a'], 431);
    cel(ctx, [[-8, -6], [8, -6], [8, 6], [-8, 6]], WG, WGS, { seed: 432, lw: 2.2, j: 0.2 });
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, s);
      mt(ctx, [[54, -6], [62, -6], [62, 6], [54, 6]], 'gold', 433 + s, { lw: 2 });
      gfill(ctx, [[60, -4], [92, -14], [112, -6], [118, 2], [92, 6], [60, 4]], ['#ffe0d0', '#e85a4a', '#7a1a10'], 0, -14, 0, 6, { seed: 435 + s, lw: 2.8, j: 0.3, rim: 'rgba(255,240,220,0.7)', rdx: 0, rdy: 3 });
      aura(ctx, 90, -2, active ? 40 : 16, 'rgba(255,90,60,0.5)');
      ctx.restore();
    }
  } else {
    drawChainsword(ctx, rev);
    if (active) for (let i = 0; i < 2; i++) star(ctx, 32 + ((rev * 300 + i * 17) % 40), -12, 4.5, 1.6, 4, rev * 20 + i, '#ffe27a');
  }
}

// ---------- Sanctification: every upgrade level visibly changes the weapon ----------
function ribbon(ctx, x, y, t, seed) { // a pair of crimson prayer-ribbons tied on
  for (const k of [0, 1]) { const sw = Math.sin(t * 3 + k * 1.3 + seed) * 4; cel(ctx, [[x - 2 + k * 3, y], [x + 2 + k * 3, y], [x + 3 + k * 3 + sw, y + 14 + k * 3], [x + k * 3 + sw * 0.8, y + 11 + k * 3], [x - 2 + k * 3 + sw, y + 15 + k * 3]], k ? '#8a1a14' : '#c42a20', '#5a0a08', { seed: seed + k, lw: 1.4, j: 0.2 }); }
  cel(ctx, ePts(x + 1.5, y, 3, 2.4, 6), WG, WGS, { seed: seed + 3, smooth: true, lw: 1.2 });
}
// anchors: [body x, body top y, muzzle/tip x, muzzle y]
const GUN_ANCHOR = { grav: [14, -12, 62, -2], volkite: [20, -9, 84, -2], storm: [20, -16, 64, -8], inferno: [12, -10, 40, -2], exitus: [20, -9, 98, -2], bolter: [24, -13, 66, -5], pistols: [22, -9, 50, -4], scatter: [24, -10, 64, -3], flamer: [24, -10, 66, -2], mortar: [30, -19, 50, -2], arbalest: [22, -5, 44, 0], gatling: [16, -13, 68, -3], tesla: [14, -10, 64, -2], swarm: [18, -20, 46, -6], saw: [18, -10, 42, -2], melta: [14, -14, 66, -2], plasma: [16, -14, 68, -2], organ: [10, -26, 70, -1], bell: [22, -8, 62, -1] };
const MELEE_TIP = { chainfist: 108, powersword: 94, crozius: 88, chainaxe: 90, chainsword: 76, hammer: 96, talons: 54, halberd: 126, greataxe: 98, sabre: 92, flail: 70, powerfist: 72, eviscerator: 120, glaive: 116 };
function scroll(ctx, x, y, w, seed) { // gilded scrollwork
  ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k <= 12; k++) { const u = k / 12; ctx.lineTo(x + w * u, y + Math.sin(u * Math.PI * 3) * 2.2); } ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = colr(WG); ctx.stroke(); ctx.restore();
}
function runes(ctx, x, y, n, t, col = '255,220,120') { // a row of small glowing inset gems
  if (ART.flash) return;
  for (let k = 0; k < n + 1; k++) { const cx = x + k * 7, a = 0.6 + Math.sin(t * 3 + k * 1.7) * 0.3; ctx.save(); ctx.translate(cx, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = INK; ctx.fillRect(-2.6, -2.6, 5.2, 5.2); ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(-1.6, -1.6, 3.2, 3.2); ctx.restore(); }
}
const RELIC_FIELD = { chainfist: '255,170,90', powersword: '120,190,255', crozius: '255,220,130', chainaxe: '255,170,90', chainsword: '255,200,110', hammer: '140,200,255', talons: '255,240,200', halberd: '255,210,140', greataxe: '255,110,80', sabre: '150,215,255', flail: '255,170,90', powerfist: '140,200,255', eviscerator: '255,190,110', glaive: '255,120,100' };
function upgradeDecor(ctx, key, melee, t) {
  const lv = typeof upLevel === 'function' ? upLevel(key) : 0; if (!lv) return;
  if (!melee) {
    const [bx, by, mx, my] = GUN_ANCHOR[key] || [20, -10, 60, -3];
    // Blessed: a brass muzzle band and a purity seal
    cel(ctx, [[mx - 11, my - 8], [mx - 6, my - 8], [mx - 6, my + 7], [mx - 11, my + 7]], WG, WGS, { seed: 1960, lw: 1.8, j: 0.1 });
    seal(ctx, bx - 4, by + 1, 0.42, t, 1961);
    if (lv >= 2) { // Master-crafted: a gilded goose-wing crest, scrollwork and prayer-ribbons
      line(ctx, [[bx - 12, by + 1.5], [mx - 12, by + 1.5]], 1.8, colr(WT.trim[0]), 1963, 0.05); // gilded top edge
      ribbon(ctx, mx - 9, my + 6, t, 1964);
    }
    if (lv >= 3) { // Relic: a laurelled skull, burning runes and a holy glow
      aura(ctx, (bx + mx) / 2, by + 6, 46, 'rgba(255,220,120,0.38)');
      runes(ctx, bx + 4, by + 8, 2, t);
      if (!ART.flash) for (let i = 0; i < 3; i++) { const k = (t * 1.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - k; star(ctx, bx + (mx - bx) * (i / 2), by - 4 - k * 18, 3.2, 1, 4, t * 4 + i, '#fff6c0'); ctx.restore(); }
    }
  } else {
    const L = MELEE_TIP[key] || 80;
    // Blessed: a brass collar and a purity seal
    cel(ctx, [[2, -6], [8, -6], [8, 6], [2, 6]], WG, WGS, { seed: 1970, lw: 1.8, j: 0.1 });
    seal(ctx, 0, 6, 0.45, t, 1971);
    if (lv >= 2) { // Master-crafted: gilded spine-work and prayer-ribbons
      ribbon(ctx, 4, 5, t, 1972);
    }
    if (lv >= 3) { // Relic: a crackling power field and burning runes
      const c = RELIC_FIELD[key] || '255,220,120';
      aura(ctx, L * 0.62, 0, 58, `rgba(${c},0.42)`);
      runes(ctx, L * 0.42, 0, 2, t, c);
      if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x0 = L * (0.3 + hash(ART.boil * 3 + i) * 0.55), y0 = (i % 2 ? -1 : 1) * 9; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 5, y0 + (i % 2 ? -6 : 6)); ctx.lineTo(x0 + 10, y0 + (i % 2 ? -2 : 2)); ctx.lineWidth = 1.8; ctx.strokeStyle = `rgba(${c},0.9)`; ctx.stroke(); } ctx.restore(); }
      if (!ART.flash) for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - k; star(ctx, L * (0.35 + i * 0.25), -6 - k * 22, 3.4, 1.1, 4, t * 4 + i, `rgb(${c})`); ctx.restore(); }
    }
  }
}
const _drawGunBase = drawGun, _drawMeleeBase = drawMeleeWeapon;
const weaponTier = (k, p) => (p && p.previewTier !== undefined ? p.previewTier : typeof upLevel === 'function' ? upLevel(k) : 0);
drawGun = function (ctx, kind, p) { setTier(weaponTier(kind, p)); _drawGunBase(ctx, kind, p); upgradeDecor(ctx, kind, false, p.anim || 0); setTier(0); };
drawMeleeWeapon = function (ctx, kind, rev, active) { setTier(weaponTier(kind)); _drawMeleeBase(ctx, kind, rev, active); upgradeDecor(ctx, kind, true, (typeof G !== 'undefined' && G.time) || rev * 0.2); setTier(0); };
