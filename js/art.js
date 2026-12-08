'use strict';
// Hand-drawn cartoon look: thick ink outlines, cel shading and "boiling" lines
// (vertices jitter a few times a second, like hand-animated frames).
const ART = { boil: 0, flash: false, flashCol: '#fff6e6' };
const INK = '#140e0b';
const F_TITLE = "'UnifrakturCook','Pirata One',Georgia,serif";
const F_HUD = "'Pirata One',Georgia,serif";
const C = {
  armour: '#56607a', armourS: '#2f3546', gold: '#dcae42', goldS: '#8c6a1e', white: '#f4efe2', whiteS: '#b9b1a0',
  beak: '#f28a22', beakS: '#b45a10', cape: '#a5241a', capeS: '#5e130e', parch: '#e6d6a6', parchS: '#a8946a',
  red: '#b3261e', robe: '#5c1a1e', robeS: '#2a0a0e', pig: '#929aa9', pigS: '#5c6270', bone: '#e3d9bd', boneS: '#a69c80',
  brass: '#c48c3a', brassS: '#7a5420', steel: '#959aa3', steelS: '#565b64', gun: '#36312e', gunS: '#1c1917',
  rust: '#7f4c2c', rustS: '#4a2a18', wood: '#8d5c33', woodS: '#553620', crust: '#c47c3a', crustS: '#7a441e',
};
const rc = (c) => (ART.remap && ART.remap[c]) || c; // per-heretic colour variants
const colr = (c) => (ART.flash ? ART.flashCol : rc(c));

function pathPts(ctx, pts, seed, amt, smooth, closed = true) {
  const n = pts.length, P = new Array(n);
  for (let i = 0; i < n; i++) {
    const s = seed * 97 + i * 13 + ART.boil * 7919;
    P[i] = [pts[i][0] + hash(s) * amt, pts[i][1] + hash(s + 5) * amt];
  }
  ctx.beginPath();
  if (!smooth) {
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(P[i][0], P[i][1]);
  } else if (closed) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s0 = mid(P[n - 1], P[0]); ctx.moveTo(s0[0], s0[1]);
    for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1]); }
  } else {
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < n - 1; i++) { const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; ctx.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1]); }
    ctx.lineTo(P[n - 1][0], P[n - 1][1]);
  }
  if (closed) ctx.closePath();
}
// cel-shaded filled shape with ink outline
const _hiCache = {};
function lighten(c) {
  if (c in _hiCache) return _hiCache[c];
  if (c[0] !== '#' || c.length !== 7) return (_hiCache[c] = null);
  const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const L = (v, w) => Math.max(0, Math.min(255, Math.round(v + (255 - v) * 0.38 + w)));
  return (_hiCache[c] = `rgb(${L(r, 10)},${L(g, 4)},${L(b, -6)})`);
}
function cel(ctx, pts, base, shade, o = {}) {
  if (ART.remap) { base = rc(base); shade = rc(shade); }
  const seed = o.seed || 1, j = o.j === undefined ? 0.9 : o.j, sm = !!o.smooth;
  const dx = o.dx === undefined ? -2.5 : o.dx, dy = o.dy === undefined ? -4 : o.dy;
  const hi = !ART.flash && o.hi !== false && lighten(base);
  ctx.save();
  pathPts(ctx, pts, seed, j, sm); ctx.fillStyle = colr(shade); ctx.fill(); ctx.clip();
  ctx.translate(dx, dy);
  pathPts(ctx, pts, seed, j, sm); ctx.fillStyle = hi || colr(base); ctx.fill();
  if (hi) {
    ctx.clip(); ctx.translate(1.8, 2.8);
    pathPts(ctx, pts, seed, j, sm); ctx.fillStyle = base; ctx.fill();
  }
  ctx.restore();
  if (o.lw !== 0) { pathPts(ctx, pts, seed, j, sm); ctx.lineWidth = o.lw || 3.2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function shp(ctx, pts, fill, o = {}) {
  pathPts(ctx, pts, o.seed || 1, o.j === undefined ? 0.8 : o.j, !!o.smooth, true);
  if (fill) { ctx.fillStyle = colr(fill); ctx.fill(); }
  if (o.lw !== 0) { ctx.lineWidth = o.lw || 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function line(ctx, pts, lw, c, seed = 1, j = 0.6) {
  pathPts(ctx, pts, seed, j, pts.length > 2, false);
  ctx.lineWidth = lw; ctx.strokeStyle = c || INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function limb(ctx, pts, w, c, seed = 3) {
  pathPts(ctx, pts, seed, 0.5, pts.length > 2, false);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = w + 6; ctx.stroke();
  ctx.strokeStyle = colr(c); ctx.lineWidth = w; ctx.stroke();
}
function circ(ctx, x, y, r, fill, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  if (fill) { ctx.fillStyle = colr(fill); ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
}
function ePts(cx, cy, rx, ry, n = 10, rot = 0) {
  const p = [], cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + x * cr - y * sr, cy + x * sr + y * cr]); }
  return p;
}
// Soft light. Filled as a circle rather than a square: Chrome can rasterise a gradient-filled
// rect as two triangles and occasionally drop one, leaving stray right-angled "triangle" shards.
function glow(ctx, x, y, r, c, a = 1) {
  if (!(r > 2) || !(a > 0.01) || !isFinite(x) || !isFinite(y)) return;
  if (typeof BFX !== 'undefined' && BFX.sink) { bfxCapture('glow', x, y, r, c, a * ctx.globalAlpha); return; }
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
function txt(ctx, s, x, y, size, fill = '#f4e6c0', align = 'center', font = F_HUD, ow) {
  ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const lw = ow === undefined ? Math.max(3, size * 0.2) : ow;
  if (lw > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function wrapText(ctx, s, maxW) {
  const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur);
  return lines;
}
function star(ctx, x, y, r1, r2, n, rot, fill) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + (i / (n * 2)) * TAU; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

// ---------- iconography ----------
// the heretics' mark: a broken halo pierced by a blade, crowned with three spikes
function drawSigil(ctx, x, y, s, col = '#c0302a', lw = 2.4) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, 0, 7, -1.1, Math.PI + 1.1); ctx.moveTo(0, -12); ctx.lineTo(0, 10);
  ctx.moveTo(-4, -8); ctx.lineTo(-8, -13); ctx.moveTo(4, -8); ctx.lineTo(8, -13);
  ctx.lineCap = 'round'; ctx.lineWidth = (lw + 2.2) / s; ctx.strokeStyle = INK; ctx.stroke();
  ctx.lineWidth = lw / s; ctx.strokeStyle = colr(col); ctx.stroke();
  circ(ctx, 0, 1, 2, colr(col), 0);
  ctx.restore();
}
function heretichood(ctx, hx, hy, seed, robe = C.robe, robeS = C.robeS, horns = true, s = 1) {
  ctx.save(); ctx.translate(hx, hy); ctx.scale(s, s);
  if (horns) {
    cel(ctx, [[-7, -9], [-14, -18], [-22, -22], [-16, -14], [-11, -6]], C.bone, C.boneS, { seed: seed + 1, lw: 2.2, j: 0.3 });
    cel(ctx, [[0, -11], [1, -21], [-3, -30], [5, -22], [5, -11]], C.bone, C.boneS, { seed: seed + 2, lw: 2.2, j: 0.3 });
  }
  cel(ctx, [[-13, 8], [-14, -4], [-8, -13], [2, -14], [8, -8], [5, -3], [-1, 1], [-3, 9]], robe, robeS, { seed: seed + 3, lw: 2.8, j: 0.6 });
  ctx.restore();
}
function drawGooseSkull(ctx, x, y, s, base = C.bone, shade = C.boneS) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, [[-9, -2], [-6, -9], [3, -10], [8, -5], [20, -3], [22, 0], [9, 3], [4, 8], [-5, 8], [-10, 4]], base, shade, { seed: 501, smooth: true, lw: 3 / s, j: 0.3 });
  circ(ctx, 0, -2, 3.2, INK, 0);
  line(ctx, [[9, -1], [19, -1]], 1.6 / s, INK, 502, 0.2);
  ctx.restore();
}
// double-headed goose heraldry (banners, rose windows, title)
function drawHeraldry(ctx, x, y, s, base, shade) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const m of [-1, 1]) {
    ctx.save(); ctx.scale(m, 1);
    cel(ctx, [[2, -4], [18, -22], [40, -28], [34, -18], [44, -16], [34, -8], [40, -4], [24, 2], [8, 8]], base, shade, { seed: 520, j: 0.4 });
    limb(ctx, [[2, -10], [8, -22], [6, -30]], 5, base, 521);
    cel(ctx, [[3, -36], [10, -38], [20, -34], [10, -29], [4, -30]], base, shade, { seed: 522, j: 0.3, lw: 2.5 });
    ctx.restore();
  }
  cel(ctx, [[-7, -12], [7, -12], [8, 8], [0, 18], [-8, 8]], base, shade, { seed: 523, j: 0.3 });
  ctx.restore();
}

// ---------- the Penitent Goose (player) ----------
function drawWing(ctx, x, y, ang, seed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + ang);
  cel(ctx, [[2, 2], [-10, -16], [-36, -30], [-66, -34], [-56, -25], [-70, -21], [-56, -14], [-66, -8], [-46, -4], [-54, 2], [-26, 6]], C.white, C.whiteS, { seed: seed || 60, j: 0.7, dy: 4, dx: 2 });
  line(ctx, [[-14, -8], [-50, -22]], 2, 'rgba(20,14,11,0.5)', 61);
  line(ctx, [[-16, 0], [-44, -6]], 2, 'rgba(20,14,11,0.5)', 62);
  ctx.restore();
}
// The Warden's helm: a bone-white skull faceplate under an iron crest, one burning visor slit, swept horns.
function drawGooseHead(ctx, hx, hy, open, angry = true) {
  const EM = '#ff7a2a';
  // swept-back horns
  for (const [ox, sc, a] of [[-6, 0.9, -2.6], [-2, 0.7, -2.2]]) horn ? horn(ctx, hx + ox, hy - 7, sc * 0.55, a, '#e8dcc4', '#8a7a60', 31 + ox) : 0;
  // iron helm shell
  cel(ctx, [[hx - 11, hy + 6], [hx - 12, hy - 5], [hx - 6, hy - 12], [hx + 4, hy - 13], [hx + 10, hy - 8], [hx + 12, hy + 1], [hx + 9, hy + 9], [hx - 4, hy + 10]], '#4a4440', '#221e1c', { seed: 21, smooth: true, lw: 3 });
  line(ctx, [[hx - 9, hy - 9], [hx - 1, hy - 14], [hx + 7, hy - 11]], 2.6, colr('#7a6e66'), 22, 0.1); // crest ridge
  // skull faceplate: brow, cheekbones, a jaw of iron teeth
  cel(ctx, [[hx - 2, hy - 8], [hx + 9, hy - 8], [hx + 12, hy - 2], [hx + 11, hy + 4], [hx + 7, hy + 9], [hx + 1, hy + 9], [hx - 1, hy + 3]], '#efe6d2', '#a89878', { seed: 23, lw: 2.6, j: 0.3 });
  // the visor slit, burning
  cel(ctx, [[hx, hy - 3.5], [hx + 12, hy - 3.8], [hx + 11.5, hy - 0.8], [hx + 0.5, hy - 0.6]], '#140a06', '#000', { seed: 24, lw: 1.6, j: 0.1 });
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = open ? '#ffd9a0' : EM; ctx.fillRect(hx + 1.5, hy - 3, 9.5, 1.8); glow(ctx, hx + 7, hy - 2.2, open ? 16 : 10, open ? 'rgba(255,190,90,0.9)' : 'rgba(255,120,40,0.7)'); ctx.restore(); }
  for (let k = 0; k < 4; k++) line(ctx, [[hx + 3 + k * 2.2, hy + 4], [hx + 3 + k * 2.2, hy + 8]], 1, INK, 25 + k, 0); // jaw grille
  line(ctx, [[hx + 6, hy - 8], [hx + 4, hy - 4]], 1.2, '#8a7a60', 29, 0.1); // a crack in the bone
  if (angry) line(ctx, [[hx - 1, hy - 6], [hx + 11, hy - 5]], 1.6, '#221e1c', 30, 0.1);
}
// ceramite: blue-grey power armour, shaded top to bottom with a cold rim light
function ceramite(ctx, pts, seed, y0, y1, o = {}) {
  if (typeof gfill !== 'function') { cel(ctx, pts, C.armour, C.armourS, { seed, smooth: o.smooth, lw: o.lw }); return; }
  gfill(ctx, pts, o.cols || ['#98a4c4', '#5c6684', '#262c3e'], 0, y0, 0, y1, { seed, smooth: o.smooth, lw: o.lw || 3, rim: 'rgba(210,228,255,0.7)', rdx: -2, rdy: 2, rw: 3 });
}
function drawGoose(ctx, p, X, Y, S = 1) { // the Warden
  if (p.onGround && !ART.flash) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(X, Y - 1, 26 * S, 6 * S, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const t = p.anim, f = p.face, IRON = ['#7a726c', '#4a4440', '#1c1816'], EM = '#ff7a2a';
  ctx.save(); ctx.translate(X, Y); ctx.scale(f * S * 1.15 * (p.sqx || 1), S * 1.15 * (p.sqy || 1));
  ART.flash = p.hurtFlash > 0; ART.flashCol = p.ghostCol || '#fff6e6';
  const moving = p.onGround && Math.abs(p.vx) > 40, rp = p.runPhase || 0;
  const bob = moving ? -Math.abs(Math.sin(rp)) * 3.5 : Math.sin(t * 2.4) * 1, ub = bob - 5;
  let aa = p.aim; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); aa = clamp(aa, -1.55, 1.55);
  ctx.rotate((p.mLean || 0) - (p.recoil || 0) * 0.07 + (moving ? 0.07 * Math.sign(p.vx * f) : 0));
  const sway = clamp(p.vx * f, -200, 420) / 420, air = p.onGround ? 0 : clamp(p.vy, -400, 400) / 400, rage = p.rage > 0;
  const iron = (pts, seed, y0, y1, o = {}) => gfill(ctx, pts, o.cols || IRON, 0, y0, 0, y1, { seed, smooth: o.smooth, lw: o.lw || 3, rim: 'rgba(255,170,110,0.55)', rdx: -2, rdy: 2, rw: 3 });
  const rune = (x, y, s) => { if (ART.flash) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const k = 0.55 + Math.sin(t * 4 + x) * 0.2 + (rage ? 0.35 : 0); ctx.strokeStyle = `rgba(255,${120 + (rage ? 40 : 0)},40,${k})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s * 1.4); ctx.lineTo(x, y + s * 1.4); ctx.stroke(); ctx.restore(); };
  // ---- the chained cape: black outside, blood-red within, torn at the hem ----
  const cw = (k) => Math.sin(t * 9 + k) * 3 - sway * 10 - air * 5;
  const capePts = [[-6, -58 + ub], [6, -56 + ub], [0, -28 + ub], [-4 + cw(1) * 0.3, -6], [-10, -1 + cw(5) * 0.3], [-15, -8 + cw(2) * 0.4], [-21, 0 + cw(6) * 0.4], [-28 + cw(3), -8 + cw(2)], [-33 + cw(4) * 0.6, -30], [-20, -52 + ub]];
  gfill(ctx, capePts, ['#3a1418', '#1a1012', '#060404'], 0, -58, -30, 0, { seed: 8, lw: 3, rim: 'rgba(255,90,60,0.45)', rdx: -2, rdy: 2, rw: 3 });
  line(ctx, [capePts[3], capePts[4], capePts[5], capePts[6], capePts[7]].map(([x, y]) => [x, y - 2]), 2.2, colr('#7a0a0a'), 9, 0.4);
  // ---- legs: plated thighs, spiked knees, heavy sabatons ----
  let la = 0.05, lb = -0.05, bend = 0.15;
  if (moving) { la = Math.sin(rp) * 0.75; lb = -la; bend = 0.35; } else if (!p.onGround) { la = 0.55; lb = -0.25; bend = 0.9; }
  const leg = (hx, ang, front) => {
    const hy = -27 + bob * 0.5, kx = hx + Math.sin(ang) * 13.5, ky = hy + Math.cos(ang) * 13.5, fx = kx + Math.sin(ang - bend) * 13.5, fy = ky + Math.cos(ang - bend) * 13.5;
    const cols = front ? IRON : ['#5a524c', '#34302c', '#141210'];
    limb(ctx, [[hx, hy], [kx, ky], [fx, fy]], 10.5, front ? '#2a2522' : '#1a1614', front ? 71 : 72);
    ctx.save(); ctx.translate((hx + kx) / 2, (hy + ky) / 2); ctx.rotate(Math.atan2(ky - hy, kx - hx) - Math.PI / 2); iron([[-7, -6], [7, -6], [6, 6], [-6, 7]], front ? 70 : 69, -6, 7, { lw: 2.4, cols }); ctx.restore();
    ctx.save(); ctx.translate((kx + fx) / 2, (ky + fy) / 2); ctx.rotate(Math.atan2(fy - ky, fx - kx) - Math.PI / 2); iron([[-6, -6], [6, -6], [7, 5], [-6, 6]], front ? 78 : 79, -6, 6, { lw: 2.2, cols }); if (front) rune(0, 0, 2.2); ctx.restore();
    cel(ctx, ePts(kx + 1, ky, 5.5, 5, 8), '#e8dcc4', '#a89878', { seed: front ? 76 : 77, smooth: true, lw: 2.4 });
    shp(ctx, [[kx + 3, ky - 3], [kx + 11, ky - 1], [kx + 3, ky + 2]], '#e8dcc4', { seed: front ? 80 : 81, lw: 1.8, j: 0.1 }); // knee spike
    iron([[fx - 8, fy - 7], [fx + 6, fy - 8], [fx + 13, fy - 2], [fx + 13, fy + 1], [fx - 8, fy + 1]], front ? 73 : 74, fy - 8, fy + 1, { lw: 2.4, cols });
  };
  leg(-4, lb, false);
  // ---- melee arm, behind the body unless swinging ----
  const mk = p.melee || 'chainsword', mActive = !!p.mActive;
  const sa = p.swordA !== undefined ? p.swordA : MELEE[mk].rest + Math.sin(t * 2) * 0.04, sext = p.swordExt || 0;
  const drawMeleeArm = () => {
    ctx.save(); ctx.translate(mActive ? 2 : -2, -46 + ub); ctx.rotate(sa);
    limb(ctx, [[0, 0], [13 + sext, 0]], 10, mActive ? '#2a2522' : '#1a1614', 75);
    iron([[4 + sext * 0.5, -6], [13 + sext, -6.5], [14 + sext, 6.5], [4 + sext * 0.5, 6]], 66, -6, 6, { lw: 2, cols: mActive ? IRON : ['#5a524c', '#34302c', '#141210'] });
    ctx.translate(16 + sext, 0);
    if (mActive && (p.mDir || 0) > 0) ctx.scale(1, -1);
    drawMeleeWeapon(ctx, mk, p.anim * (mActive ? 5 : 0.4), mActive);
    circ(ctx, 0, 0, 6, '#34302c', 2.6);
    ctx.restore();
  };
  if (!mActive && !p.bare) drawMeleeArm();
  // ---- torso: a great iron breastplate with a burning ward-rune, bone-plated gut, a shell belt ----
  iron([[-18, -58 + ub], [9, -61 + ub], [20, -48 + ub], [19, -34 + ub], [14, -25], [3, -20], [-14, -21], [-21, -38 + ub]], 11, -61 + ub, -20, { smooth: true });
  for (let i = 0; i < 3; i++) cel(ctx, [[-11 + i, -33 + i * 4], [12 - i, -34 + i * 4], [11 - i, -30 + i * 4], [-10 + i, -29 + i * 4]], '#e8dcc4', '#a89878', { seed: 190 + i, lw: 1.6, j: 0.2 }); // ribs of bone plate
  iron([[-8, -55 + ub], [10, -57 + ub], [16, -46 + ub], [12, -38 + ub], [-5, -37 + ub]], 18, -57 + ub, -37 + ub, { smooth: true, lw: 2.4, cols: ['#8a827c', '#5a524c', '#24201e'] });
  rune(4, -47 + ub, 4.6);
  for (const [x0, y0, x1, y1] of [[-14, -50, -8, -42], [12, -52, 16, -44]]) if (!ART.flash) line(ctx, [[x0, y0 + ub], [x1, y1 + ub]], 1.4, rage ? '#ffb060' : EM, 194 + x0, 0.4); // ember cracks
  line(ctx, [[-17, -25], [17, -26]], 5.5, colr('#2a1c14'), 12, 0.3);
  for (let i = 0; i < 5; i++) cel(ctx, [[-13 + i * 6, -28], [-10 + i * 6, -28], [-10 + i * 6, -23], [-13 + i * 6, -23]], '#b3261e', '#5a0a08', { seed: 20 + i, lw: 1.4, j: 0 }); // shells
  { const tw = Math.sin(t * 6) * 1.2 - sway * 2; cel(ctx, [[1, -23], [12, -23], [11 + tw, -5], [6.5 + tw, -8], [2 + tw, -4]], '#2a1416', '#100808', { seed: 13, lw: 2.6 }); line(ctx, [[2, -22], [2.5 + tw, -5]], 1.4, colr('#7a0a0a'), 29, 0.2); }
  chainLine(ctx, -18, -56 + ub, -24, -40 + ub, 6, 31, '#8a8078'); // cape chain
  leg(4, la, true);
  // ---- gorget and helm ----
  iron([[-9, -55 + ub], [-7, -62 + ub], [12, -63 + ub], [15, -56 + ub], [3, -52 + ub]], 15, -63 + ub, -52 + ub, { lw: 2.6 });
  const roar = p.honkT > 0, hx = 4 + (roar ? 3 : 0), hy = -72 + ub + (moving ? Math.sin(rp * 2) * 1 : 0);
  ctx.save(); ctx.translate(hx, hy); ctx.scale(1.25, 1.25); drawGooseHead(ctx, 0, 0, roar || rage); ctx.restore();
  // ---- gun arm ----
  if (mActive) aa = lerp(aa, 1.15, 0.8);
  ctx.save(); ctx.translate(5, -39 + ub); ctx.rotate(aa); ctx.translate(-(p.recoil || 0) * 12, 0);
  limb(ctx, [[-6, -8], [2, -2], [12, 1]], 11, '#2a2522', 16);
  iron([[1, -6], [11, -5], [12, 6], [1, 5]], 161, -6, 6, { lw: 2 });
  ctx.scale(1.08, 1.08);
  if (!p.bare) drawGun(ctx, p.ranged || 'bolter', p);
  ctx.restore();
  // ---- the great horned pauldron ----
  const pb = -1 + ub;
  ctx.save(); ctx.translate(-3, -52 + pb); ctx.scale(0.9, 0.9);
  horn(ctx, -8, -8, 0.9, -2.5, '#e8dcc4', '#8a7a60', 172);
  iron([[-15, -2], [-8, -11], [4, -14], [14, -8], [17, 3], [12, 11], [-4, 13], [-16, 8]], 17, -14, 13, { smooth: true, lw: 3.4, cols: ['#8a827c', '#4a4440', '#1a1614'] });
  line(ctx, [[-16, 7], [-4, 12], [12, 10], [17, 2]], 3, colr('#7a0a0a'), 35, 0.3);
  for (const [sx, sy] of [[-10, 7], [0, 10], [10, 8]]) circ(ctx, sx, sy, 1.6, '#c8b8a0', 0.8);
  rune(2, 0, 3.6);
  ctx.restore();
  if (mActive) {
    drawSmear(ctx, p, bob);
    const tr = p.trail || [];
    for (const [back, al] of [[7, 0.18], [3, 0.32]]) {
      const e = tr[tr.length - 1 - back]; if (!e || p.anim - e.t > 0.09) continue;
      ctx.save(); ctx.globalAlpha = al; ctx.translate(2, -46 + ub); ctx.rotate(e.a); ctx.translate(16 + e.ext, 0);
      if ((p.mDir || 0) > 0) ctx.scale(1, -1);
      const fl = ART.flash, fc = ART.flashCol; ART.flash = true; ART.flashCol = '#ffd0a0';
      drawMeleeWeapon(ctx, mk, p.anim * 5, false);
      ART.flash = fl; ART.flashCol = fc; ctx.restore();
    }
    drawMeleeArm();
  }
  if (p.djump > 0 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 40, `rgba(255,120,40,${p.djump * 2})`); ctx.restore(); }
  ART.flash = false;
  ctx.restore();
}

// ---------- heretics ----------
function stunStars(ctx, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + (i * TAU) / 3;
    star(ctx, x + Math.cos(a) * 16, y + Math.sin(a) * 5, 6, 2.5, 5, a, '#ffe27a');
  }
}
function drawSwan(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 20 && e.onGround, ph = t * 13;
  const fo = walk ? Math.sin(ph) * 6 : 0;
  shp(ctx, [[-10 + fo, -3], [2 + fo, -3], [4 + fo, 1], [-11 + fo, 1]], INK, { lw: 0 });
  shp(ctx, [[-2 - fo, -3], [10 - fo, -3], [12 - fo, 1], [-3 - fo, 1]], INK, { lw: 0 });
  const bob = walk ? -Math.abs(Math.sin(ph)) * 2 : 0;
  cel(ctx, [[-13, -46 + bob], [11, -48 + bob], [15, -30], [19, -4], [13, -1], [8, -5], [2, 0], [-4, -4], [-10, 0], [-18, -3], [-16, -28]], C.robe, C.robeS, { seed: e.id * 3 + 1 });
  drawSigil(ctx, 1, -22, 0.9, '#e0583a');
  line(ctx, [[-15, -36], [15, -37]], 3, colr('#3a3a40'), e.id, 0.4);
  for (let i = 0; i < 3; i++) circ(ctx, -10 + i * 9, -36.5, 2.4, C.steel, 1.4);
  const sway = Math.sin(t * 2.2) * 3;
  let lean = 0;
  if (e.state === 'windup') lean = -7 + Math.sin(t * 60) * 1.5;
  else if (e.state === 'lunge') lean = 10;
  const np = [[2, -45 + bob], [10 + sway * 0.3 + lean * 0.3, -57 + bob], [3 + sway + lean * 0.7, -69 + bob], [10 + sway + lean, -82 + bob]];
  limb(ctx, np, 8, C.white, e.id + 7);
  cel(ctx, ePts(0, -46 + bob, 15, 8, 10), '#2a2a30', '#141418', { seed: e.id + 9, smooth: true });
  for (let i = 0; i < 5; i++) { const a = Math.PI + 0.3 + i * 0.6; shp(ctx, [[Math.cos(a) * 12, -46 + bob + Math.sin(a) * 5], [Math.cos(a) * 20, -48 + bob + Math.sin(a) * 9], [Math.cos(a + 0.25) * 12, -46 + bob + Math.sin(a + 0.25) * 5]], C.steel, { seed: e.id + 40 + i, lw: 1.6, j: 0.2 }); }
  const hx = np[3][0], hy = np[3][1];
  cel(ctx, ePts(hx, hy, 9.5, 7.5, 9, -0.1), C.white, C.whiteS, { seed: e.id + 11, smooth: true });
  shp(ctx, [[hx + 3, hy - 5], [hx + 9, hy - 5], [hx + 9, hy + 3], [hx + 3, hy + 3]], INK, { lw: 0, j: 0.3 });
  cel(ctx, [[hx + 8, hy - 4], [hx + 23, hy - 1], [hx + 22, hy + 3], [hx + 8, hy + 3]], '#d8451d', '#8e2a10', { seed: e.id + 13, lw: 2.5, j: 0.3 });
  circ(ctx, hx + 9, hy - 5, 3.2, INK, 0);
  heretichood(ctx, hx, hy, e.id + 30);
  circ(ctx, hx + 2, hy - 1, 2.8, '#ff3a1a', 1.4);
  line(ctx, [[hx - 3, hy - 6], [hx + 6, hy - 3]], 3, INK, e.id + 15, 0.3);
  // cleaver arm
  let armA = 0.7 + Math.sin(t * 3) * 0.08;
  if (e.state === 'windup') armA = -2.3 + Math.sin(t * 60) * 0.08;
  else if (e.state === 'lunge') armA = 1.1;
  else if (e.state === 'recover') armA = 1.3;
  ctx.save(); ctx.translate(5, -37 + bob); ctx.rotate(armA);
  limb(ctx, [[0, 0], [14, 0]], 7, C.robe, e.id + 17);
  shp(ctx, [[13, -2.5], [24, -2.5], [24, 2.5], [13, 2.5]], C.wood, { lw: 2.2, j: 0.3 });
  cel(ctx, [[21, -14], [42, -15], [44, 5], [23, 6]], '#8f8a82', '#5b4f45', { seed: e.id + 19, lw: 2.8, j: 0.5 });
  circ(ctx, 37, -9, 2.2, '#5e1a12', 0);
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 34, t);
}
function drawPigeon(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const bob = Math.sin(t * 4) * 1.2;
  shp(ctx, [[-8, -4], [-2, -4], [0, 0], [-10, 0]], '#d98a8a', { lw: 2.2, j: 0.3 });
  shp(ctx, [[2, -4], [8, -4], [10, 0], [0, 0]], '#d98a8a', { lw: 2.2, j: 0.3 });
  shp(ctx, [[-16, -18 + bob], [-31, -27 + bob], [-33, -19 + bob], [-28, -12 + bob]], '#5d6371', { seed: e.id + 1 });
  cel(ctx, ePts(0, -21 + bob, 21, 18, 12), C.pig, C.pigS, { seed: e.id + 2, smooth: true });
  ctx.save(); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(6, -15 + bob, 11, 9, 0, 0, TAU); ctx.fillStyle = colr('#b3bac6'); ctx.fill(); ctx.restore();
  cel(ctx, ePts(-5, -21 + bob, 12, 8, 8, 0.35), '#737a89', '#4c5160', { seed: e.id + 3, smooth: true });
  line(ctx, [[-12, -33 + bob], [12, -6 + bob]], 6, colr('#5a3a22'), e.id + 4, 0.3);
  for (let i = 0; i < 4; i++) { const k = 0.2 + i * 0.2; circ(ctx, lerp(-12, 12, k), lerp(-33, -6, k) + bob, 2.4, C.brass, 1.4); }
  line(ctx, [[1, -35 + bob], [12, -31 + bob]], 7, colr('#3f8f6a'), e.id + 5, 0.3);
  line(ctx, [[2, -32 + bob], [11, -28 + bob]], 3, colr('#8a4a9a'), e.id + 6, 0.3);
  cel(ctx, ePts(10, -42 + bob, 10, 9, 9), C.pig, C.pigS, { seed: e.id + 7, smooth: true });

  shp(ctx, [[18, -43 + bob], [27, -40 + bob], [18, -37 + bob]], '#3a3436', { lw: 2.2, j: 0.3 });
  circ(ctx, 19, -44 + bob, 2, '#eee', 1);
  heretichood(ctx, 10, -40 + bob, e.id + 50, C.robe, C.robeS, true, 0.9);
  circ(ctx, 14, -41 + bob, 3, '#ff3a1a', 1.6);
  cel(ctx, [[-20, -36 + bob], [-4, -40 + bob], [2, -30 + bob], [-6, -8 + bob], [-22, -12 + bob]], C.robe, C.robeS, { seed: e.id + 60, lw: 2.6 });
  drawSigil(ctx, -9, -24 + bob, 0.7, '#e0583a');
  ctx.save(); ctx.translate(6, -24 + bob);
  let aa = e.aimA || 0; if (f < 0) aa = Math.PI - aa; aa = Math.atan2(Math.sin(aa), Math.cos(aa)); aa = clamp(aa, -1.2, 1.2);
  ctx.rotate(aa);
  cel(ctx, [[-4, -6], [30, -7], [30, 4], [-4, 4]], C.gun, C.gunS, { seed: e.id + 9, lw: 2.8, j: 0.4 });
  cel(ctx, [[30, -4], [45, -4], [45, 1], [30, 1]], C.steel, C.steelS, { seed: e.id + 10, lw: 2.4, j: 0.3 });
  circ(ctx, 11, 6, 6.5, C.brass, 2.6);
  if (e.state === 'aim' && Math.sin(t * 40) > 0) star(ctx, 48, -2, 12, 3, 4, t * 4, '#fff6a0');
  if (e.muzzle > 0) star(ctx, 50, -2, 16, 5, 6, ART.boil, '#ffd36a');
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 18, t);
}
function drawRat(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const ph = t * 24;
  limb(ctx, [[-10, -8], [-22, -11 + Math.sin(ph) * 3], [-32, -5]], 2.5, '#c98a8a', e.id + 1);
  const l = Math.sin(ph) * 4;
  line(ctx, [[-5, -5], [-6 + l, 0]], 3, INK, e.id + 2, 0.2); line(ctx, [[5, -5], [6 - l, 0]], 3, INK, e.id + 3, 0.2);
  cel(ctx, ePts(0, -9, 13, 8, 10), '#6e4c3b', '#43291f', { seed: e.id + 4, smooth: true });
  cel(ctx, [[7, -15], [21, -9], [22, -6], [9, -3]], '#6e4c3b', '#43291f', { seed: e.id + 5, lw: 2.6 });
  circ(ctx, 7, -16, 4.2, '#c98a8a', 2.2);
  circ(ctx, 14, -10, 2.8, '#ff2a1a', 1.4);
  for (let i = 0; i < 3; i++) shp(ctx, [[-8 + i * 6, -15], [-9 + i * 6, -23], [-4 + i * 6, -15]], C.boneS, { seed: e.id + 30 + i, lw: 1.6, j: 0.2 });
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 10, t);
}
function drawServo(ctx, e) {
  const f = e.face, t = e.t;
  ctx.save(); ctx.translate(e.cx, e.cy); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const fl = Math.sin(t * 32) * 0.7;
  for (const [ox, k] of [[-2, -1], [2, 1]]) {
    ctx.save(); ctx.translate(ox - 4, -4); ctx.rotate(fl * k * 0.6 - 0.3);
    cel(ctx, [[0, 0], [-16, -16], [-28, -12], [-22, -5], [-26, 0], [-12, 3]], '#80858e', '#4f535b', { seed: e.id + (k > 0 ? 1 : 2), lw: 2.4 });
    ctx.restore();
  }
  line(ctx, [[-4, 8], [-6 + Math.sin(t * 3) * 3, 20], [-3, 27]], 2, INK, e.id + 3, 0.3);
  line(ctx, [[3, 8], [5 + Math.sin(t * 3 + 1) * 3, 18]], 2, INK, e.id + 4, 0.3);
  cel(ctx, [[-10, 3], [9, 3], [7, 12], [-8, 12]], C.brass, C.brassS, { seed: e.id + 5, lw: 2.6 });
  cel(ctx, ePts(0, -3, 11.5, 9.5, 10), C.bone, C.boneS, { seed: e.id + 6, smooth: true });
  cel(ctx, [[8, -6], [24, -2], [8, 3]], C.bone, C.boneS, { seed: e.id + 7, lw: 2.6, j: 0.3 });
  circ(ctx, 2, -4, 4.6, INK, 0);
  circ(ctx, 3, -4, e.state === 'windup' ? 3.4 : 2.4, '#ff2a1a', 0);
  for (let i = 0; i < 3; i++) shp(ctx, [[-8 + i * 5, -10], [-10 + i * 5, -20 - (i % 2) * 4], [-5 + i * 5, -11]], C.steel, { seed: e.id + 20 + i, lw: 1.6, j: 0.2 });
  drawSigil(ctx, -3, 8, 0.45, '#ff5a3a', 1.6);
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 10, t);
}

// ---------- Mor'Krumb, the Leavened One ----------
function drawKrumbBody(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  const sq = 1 + Math.sin(b.t * 3) * 0.035;
  ctx.scale(sq, 2 - sq);
  ART.flash = b.flash > 0;
  const rx = b.rx, ry = b.ry;
  // orbiting crumbs (behind)
  for (let i = 0; i < 7; i++) {
    const a = b.t * 0.8 + (i * TAU) / 7, ox = Math.cos(a) * (rx + 26), oy = Math.sin(a) * (ry * 0.45) - 10;
    if (Math.sin(a) < 0) cel(ctx, ePts(ox, oy, 7, 6, 6, a), C.crust, C.crustS, { seed: 950 + i, lw: 2.5, j: 0.8 });
  }
  const pts = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU, lump = 1 + hash(i * 7 + 3) * 0.07 + (Math.sin(a) < 0 ? 0.05 : 0);
    let y = Math.sin(a) * ry * lump; if (y > 0) y *= 0.86;
    pts.push([Math.cos(a) * rx * lump, y]);
  }
  cel(ctx, pts, C.crust, C.crustS, { seed: 900, smooth: true, j: 1.6, lw: 5.5, dx: -7, dy: -12 });
  // crust top + scoring
  ctx.save(); pathPts(ctx, pts, 900, 1.6, true); ctx.clip();
  ctx.fillStyle = colr('#8f4f22'); ctx.beginPath(); ctx.ellipse(0, -ry * 0.92, rx * 1.05, ry * 0.5, 0, 0, TAU); ctx.fill();
  ctx.restore();
  for (let i = -1; i <= 1; i++) {
    const x = i * 52;
    shp(ctx, [[x - 22, -ry * 0.62], [x + 14, -ry * 0.86], [x + 22, -ry * 0.8], [x - 14, -ry * 0.55]], '#eab06a', { seed: 910 + i, lw: 3, j: 0.6 });
  }
  // warp cracks
  const crack = b.phase >= 2 ? 1 : 0.4;
  ctx.save(); ctx.globalAlpha = crack;
  line(ctx, [[-rx * 0.8, -10], [-rx * 0.6, 8], [-rx * 0.66, 30]], 4, colr('#e05aff'), 920, 1);
  line(ctx, [[rx * 0.7, -30], [rx * 0.55, -6], [rx * 0.72, 18]], 4, colr('#e05aff'), 921, 1);
  if (b.phase >= 3) line(ctx, [[-20, -ry * 0.5], [6, -ry * 0.3], [-8, -ry * 0.12]], 4, colr('#ff7ae0'), 922, 1);
  ctx.restore();
  // mouth
  const mo = clamp(b.mouth, 0, 1), mw = 92, mh = 6 + mo * 44, my = 22;
  const mpts = [[-mw, my], [-mw * 0.5, my - mh * 0.55], [0, my - mh * 0.62], [mw * 0.5, my - mh * 0.55], [mw, my], [mw * 0.5, my + mh * 0.6], [0, my + mh * 0.7], [-mw * 0.5, my + mh * 0.6]];
  pathPts(ctx, mpts, 930, 1, true);
  const g = ctx.createRadialGradient(0, my, 2, 0, my, mw);
  g.addColorStop(0, ART.flash ? '#fff' : '#ff6ae0'); g.addColorStop(0.35, ART.flash ? '#fff' : '#7a1a7a'); g.addColorStop(1, ART.flash ? '#fff' : '#22051f');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const x = -mw * 0.82 + i * (mw * 1.64 / 8), topY = my - mh * 0.55 * (1 - Math.abs(x / mw) * 0.6), botY = my + mh * 0.58 * (1 - Math.abs(x / mw) * 0.6);
    const th = 8 + mo * 9 + hash(i * 3) * 3;
    shp(ctx, [[x - 7, topY - 1], [x + 7, topY - 1], [x + hash(i) * 2, topY + th]], '#f2e7c2', { seed: 940 + i, lw: 2.2, j: 0.4 });
    if (i % 2 === 0) shp(ctx, [[x - 6, botY + 1], [x + 6, botY + 1], [x, botY - th * 0.8]], '#f2e7c2', { seed: 960 + i, lw: 2.2, j: 0.4 });
  }
  // eyes
  const eyes = [[-78, -24, 13], [-30, -48, 16], [34, -50, 15], [82, -20, 12], [2, -16, 10]];
  eyes.forEach(([ex, ey, er], i) => {
    const bl = Math.max(0, Math.sin(b.t * 0.9 + i * 1.7) * 30 - 29);
    const open = 1 - bl;
    ctx.save(); ctx.translate(ex, ey); ctx.scale(1, Math.max(0.12, open));
    circ(ctx, 0, 0, er, '#f4e35a', 3.4);
    const lx = Math.cos(b.look) * er * 0.4, ly = Math.sin(b.look) * er * 0.4;
    ctx.beginPath(); ctx.ellipse(lx, ly, er * 0.2, er * 0.7, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  });
  // orbiting crumbs (front)
  for (let i = 0; i < 7; i++) {
    const a = b.t * 0.8 + (i * TAU) / 7, ox = Math.cos(a) * (rx + 26), oy = Math.sin(a) * (ry * 0.45) - 10;
    if (Math.sin(a) >= 0) cel(ctx, ePts(ox, oy, 7, 6, 6, a), C.crust, C.crustS, { seed: 950 + i, lw: 2.5, j: 0.8 });
  }
  ART.flash = false;
  ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - b.ry - 20, b.t);
}

// ---------- props ----------
function drawCrate(ctx, X, Y, hp, flash) {
  ART.flash = flash > 0;
  cel(ctx, [[X + 2, Y + 3], [X + 46, Y + 2], [X + 46, Y + 47], [X + 2, Y + 47]], C.wood, C.woodS, { seed: X + Y, j: 0.8 });
  line(ctx, [[X + 4, Y + 17], [X + 44, Y + 17]], 2, INK, X, 0.5);
  line(ctx, [[X + 4, Y + 32], [X + 44, Y + 32]], 2, INK, X + 1, 0.5);
  line(ctx, [[X + 6, Y + 6], [X + 42, Y + 44]], 3, INK, X + 2, 0.6);
  ctx.save(); ctx.globalAlpha = 0.45; drawGooseSkull(ctx, X + 22, Y + 24, 0.8, '#2a1a10', '#2a1a10'); ctx.restore();
  if (hp < 3) line(ctx, [[X + 30, Y + 6], [X + 26, Y + 18], [X + 34, Y + 26]], 2, INK, X + 3, 0.6);
  ART.flash = false;
}
function drawBarrel(ctx, X, Y, flash, t) {
  ART.flash = flash > 0;
  cel(ctx, [[X + 7, Y + 4], [X + 41, Y + 4], [X + 44, Y + 24], [X + 41, Y + 47], [X + 7, Y + 47], [X + 4, Y + 24]], '#a52c1c', '#5e160e', { seed: X + 7, smooth: false, j: 0.6 });
  ctx.save(); ctx.beginPath(); ctx.rect(X + 4, Y + 18, 40, 12); ctx.clip();
  for (let i = -2; i < 8; i++) { ctx.beginPath(); ctx.moveTo(X + i * 8, Y + 30); ctx.lineTo(X + i * 8 + 12, Y + 18); ctx.lineTo(X + i * 8 + 16, Y + 18); ctx.lineTo(X + i * 8 + 4, Y + 30); ctx.fillStyle = colr(i % 2 ? '#1a1410' : '#e8b630'); ctx.fill(); }
  ctx.restore();
  line(ctx, [[X + 5, Y + 18], [X + 43, Y + 18]], 2.5, INK, X + 1, 0.3);
  line(ctx, [[X + 5, Y + 30], [X + 43, Y + 30]], 2.5, INK, X + 2, 0.3);
  shp(ctx, [[X + 24, Y + 34], [X + 29, Y + 42], [X + 24, Y + 45], [X + 19, Y + 42]], '#ffcf5a', { lw: 1.6, j: 0.3 });
  ctx.beginPath(); ctx.ellipse(X + 24, Y + 5, 17, 4, 0, 0, TAU); ctx.fillStyle = colr('#6e1a10'); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ART.flash = false;
}
function drawGateTile(ctx, X, Y, bottom) {
  ctx.fillStyle = 'rgba(10,6,6,0.35)'; ctx.fillRect(X + 4, Y, 40, TS);
  for (let i = 0; i < 3; i++) {
    const x = X + 8 + i * 16;
    cel(ctx, [[x - 3.5, Y - 1], [x + 3.5, Y - 1], [x + 3.5, Y + TS + 1], [x - 3.5, Y + TS + 1]], '#4a4a52', '#2a2a30', { seed: X + i, lw: 2.6, j: 0.3 });
    if (bottom) shp(ctx, [[x - 4, Y + TS - 2], [x + 4, Y + TS - 2], [x, Y + TS + 10]], '#6b6b73', { lw: 2.2, j: 0.2 });
  }
  cel(ctx, [[X + 2, Y + 18], [X + 46, Y + 18], [X + 46, Y + 26], [X + 2, Y + 26]], '#4a4a52', '#2a2a30', { seed: X + Y, lw: 2.6, j: 0.3 });
}
function drawBrazier(ctx, x, y) {
  line(ctx, [[x - 14, y], [x - 4, y - 26]], 4, INK, x, 0.4);
  line(ctx, [[x + 14, y], [x + 4, y - 26]], 4, INK, x + 1, 0.4);
  line(ctx, [[x, y], [x, y - 26]], 4, INK, x + 2, 0.4);
  cel(ctx, [[x - 18, y - 38], [x + 18, y - 38], [x + 12, y - 24], [x - 12, y - 24]], '#4a3a30', '#2a1f18', { seed: x, lw: 3 });
  drawGooseSkull(ctx, x - 2, y - 31, 0.4, '#d9c28a', '#8a7448');
}
function drawShrine(ctx, s, t) {
  const x = s.x, y = s.y;
  cel(ctx, [[x - 26, y], [x + 26, y], [x + 22, y - 30], [x - 22, y - 30]], '#6b5d4e', '#3e342b', { seed: x, lw: 3.5 });
  cel(ctx, [[x - 30, y - 30], [x + 30, y - 30], [x + 30, y - 38], [x - 30, y - 38]], '#857462', '#4e4236', { seed: x + 1, lw: 3 });
  drawGooseSkull(ctx, x - 4, y - 16, 0.7, '#c9b48a', '#7a6a4a');
  // the little golden gander
  ctx.save(); ctx.translate(x, y - 38); ctx.scale(0.55, 0.55);
  cel(ctx, ePts(0, -24, 18, 20, 10), C.gold, C.goldS, { seed: 801, smooth: true });
  limb(ctx, [[4, -40], [8, -56], [12, -66]], 8, C.gold, 802);
  cel(ctx, ePts(14, -70, 9, 7, 8), C.gold, C.goldS, { seed: 803, smooth: true });
  shp(ctx, [[20, -72], [32, -69], [20, -66]], C.goldS, { lw: 2.5 });
  ctx.beginPath(); ctx.ellipse(10, -80, 16, 6, -0.2, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = s.lit ? '#fff0b0' : '#8c6a1e'; ctx.stroke();
  ctx.restore();
  for (const cx of [x - 20, x + 20]) {
    cel(ctx, [[cx - 4, y - 38], [cx + 4, y - 38], [cx + 4, y - 52], [cx - 4, y - 52]], '#efe3c4', '#b5a681', { seed: cx, lw: 2.2 });
    if (s.lit) { const fl = Math.sin(t * 20 + cx) * 1.5; shp(ctx, [[cx, y - 66 + fl], [cx + 4, y - 56], [cx, y - 52], [cx - 4, y - 56]], '#ffd36a', { lw: 1.6, smooth: true, j: 0.6 }); }
  }
}
function drawSign(ctx, s) {
  const x = s.x, y = s.y;
  line(ctx, [[x, y], [x, y - 40]], 6, C.woodS, x, 0.4);
  cel(ctx, [[x - 22, y - 58], [x + 22, y - 60], [x + 24, y - 38], [x - 20, y - 36]], C.parch, C.parchS, { seed: x, lw: 3 });
  line(ctx, [[x - 14, y - 52], [x + 14, y - 53]], 2, '#6a4a2a', x + 1, 0.6);
  line(ctx, [[x - 14, y - 46], [x + 10, y - 47]], 2, '#6a4a2a', x + 2, 0.6);
  circ(ctx, x + 16, y - 40, 4, C.red, 2);
}
function drawPickup(ctx, p, t) {
  const bob = Math.sin(t * 4 + p.x) * 3, x = p.x, y = p.y + bob;
  const halo = (c, r) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r, c); ctx.restore(); };
  if (p.kind === 'bread') { // a stoppered flask of red vitae
    const s = p.small ? 0.7 : 1; halo('rgba(255,60,50,0.45)', 34 * s);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    cel(ctx, [[-4, -14], [4, -14], [4, -8], [10, -2], [10, 10], [-10, 10], [-10, -2], [-4, -8]], '#d8e4ec', '#7a8a96', { seed: 501, lw: 2.4, j: 0.2 });
    cel(ctx, [[-8, 0], [8, 0], [8, 8], [-8, 8]], '#e8302a', '#7a0a08', { seed: 502, lw: 0, j: 0.1 });
    cel(ctx, [[-4, -18], [4, -18], [4, -13], [-4, -13]], '#6a4428', '#3a2414', { seed: 503, lw: 2, j: 0.1 });
    line(ctx, [[-6, -2], [-6, 6]], 1.6, 'rgba(255,255,255,0.7)', 504, 0);
    ctx.restore();
  } else if (p.kind === 'ammo') { // an iron ammo crate with a hazard band
    halo('rgba(255,200,90,0.35)', 30);
    cel(ctx, [[x - 12, y - 9], [x + 12, y - 9], [x + 12, y + 9], [x - 12, y + 9]], '#5a564e', '#2a2824', { seed: 511, lw: 2.4, j: 0.2 });
    cel(ctx, [[x - 12, y - 2], [x + 12, y - 2], [x + 12, y + 3], [x - 12, y + 3]], '#e8a030', '#8a5a10', { seed: 512, lw: 1.6, j: 0.1 });
    for (const sx of [-7, 7]) circ(ctx, x + sx, y - 6, 1.4, '#c8c0b0', 0);
  } else if (p.kind === 'armor') { // a blue ward-shard
    halo('rgba(90,170,255,0.5)', 34);
    cel(ctx, [[x, y - 14], [x + 9, y - 2], [x + 4, y + 12], [x - 4, y + 12], [x - 9, y - 2]], '#8ad0ff', '#2a5a9a', { seed: 521, lw: 2.4, j: 0.2 });
    line(ctx, [[x, y - 10], [x, y + 8]], 1.4, 'rgba(255,255,255,0.8)', 522, 0);
  } else { // a fury shard
    halo('rgba(255,150,40,0.5)', 36);
    star(ctx, x, y, 12, 5, 4, t * 2, '#ffb03a'); circ(ctx, x, y, 4, '#fff0c0', 0);
  }
}
function drawGib(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
  const a = p.life < 0.5 ? p.life / 0.5 : 1; ctx.globalAlpha = a;
  switch (p.gib) {
    case 'feather': { // a soft, curved downy feather that drifts and fades
      const L = p.size * 2.2, W = p.size * 0.7;
      ctx.globalAlpha = a * 0.85;
      ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L * 0.2, -W * 1.6, L, -W * 0.2); ctx.quadraticCurveTo(-L * 0.1, W * 1.2, -L, 0); ctx.closePath();
      ctx.fillStyle = p.col; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(40,30,30,0.35)'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-L * 1.2, W * 0.15); ctx.quadraticCurveTo(0, -W * 0.3, L * 0.95, -W * 0.2); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(120,100,90,0.6)'; ctx.stroke();
      break;
    }
    case 'chunk': cel(ctx, ePts(0, 0, p.size, p.size * 0.8, 6), p.col, '#4a0a06', { seed: p.seed, lw: 2.2, j: 0.8, dx: -1, dy: -2 }); break;
    case 'swanhead': drawGooseSkull(ctx, 0, 0, 1.15, C.bone, C.boneS); break;
    case 'goosehead': drawGooseHead(ctx, 0, 0, true, false); break;
    case 'pighead':
      cel(ctx, ePts(0, 0, 9, 8, 8), C.pig, C.pigS, { seed: p.seed, smooth: true, lw: 2.4 });
      shp(ctx, [[7, -2], [15, 1], [7, 4]], '#3a3436', { lw: 2, j: 0.2 });
      line(ctx, [[-1, -5], [4, 0]], 2, INK, 3, 0); line(ctx, [[4, -5], [-1, 0]], 2, INK, 4, 0);
      break;
    case 'cleaver': cel(ctx, [[-10, -7], [10, -8], [11, 4], [-9, 5]], '#8f8a82', '#5b4f45', { seed: p.seed, lw: 2.4 }); break;
    case 'gun': cel(ctx, [[-14, -4], [14, -4], [14, 3], [-14, 3]], C.gun, C.gunS, { seed: p.seed, lw: 2.4 }); break;
    case 'gear':
      star(ctx, 0, 0, p.size + 3, p.size, 8, 0, colr(C.brass)); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      circ(ctx, 0, 0, p.size * 0.35, INK, 0);
      break;
    case 'bone': cel(ctx, [[-8, -2], [8, -2], [8, 2], [-8, 2]], C.bone, C.boneS, { seed: p.seed, lw: 2, j: 0.3 }); break;
    case 'plate': cel(ctx, ePts(0, 0, p.size, p.size * 0.7, 6), C.armour, C.armourS, { seed: p.seed, lw: 2.4, j: 0.6 }); break;
    case 'wood': cel(ctx, [[-p.size, -3], [p.size, -4], [p.size, 3], [-p.size, 4]], C.wood, C.woodS, { seed: p.seed, lw: 2, j: 0.4 }); break;
    case 'stone': if (p.size < 5) { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.8, 0, TAU); ctx.fillStyle = (World.theme && World.theme.stone && World.theme.stone[1]) || '#3e342b'; ctx.fill(); } else cel(ctx, ePts(0, 0, p.size, p.size * 0.8, 7), '#5a4e42', '#2e261f', { seed: p.seed, lw: 2, j: 0.4, hi: false }); break;
    case 'crumb': cel(ctx, ePts(0, 0, p.size, p.size * 0.8, 6), C.crust, C.crustS, { seed: p.seed, lw: 2.2, j: 0.8 }); break;
    case 'stake': cel(ctx, [[-22, -2.5], [12, -2.5], [20, 0], [12, 2.5], [-22, 2.5]], '#8a8f98', '#4a4f58', { seed: 330, lw: 2.2, j: 0.2 }); shp(ctx, [[-22, -2.5], [-28, -7], [-26, 0], [-28, 7], [-22, 2.5]], C.red, { lw: 1.6, j: 0.2 }); break;
    case 'shell': ctx.fillStyle = C.brass; ctx.fillRect(-3, -1.5, 6, 3); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(-3, -1.5, 6, 3); break;
  }
  ctx.restore();
}

// ---------- pre-rendered parallax backgrounds (one set per theme) ----------
let BG = {};
const BG_CACHE = {};
// pull the bright, saturated pixels (stained glass, lamps) out of a layer and blur them into a glow map
function emissiveOf(src) {
  try {
    const q = 4, w = Math.ceil(src.width / q), h = Math.ceil(src.height / q), s = mkCanvas(w, h), sx = s.getContext('2d');
    sx.drawImage(src, 0, 0, w, h);
    const d = sx.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const k = a[i + 3] > 0 && mx > 95 && mx - mn > 45 ? Math.min(1, (mx - 95) / 90) : 0;
      a[i] = Math.min(255, r * 1.3); a[i + 1] = Math.min(255, g * 1.3); a[i + 2] = Math.min(255, b * 1.3); a[i + 3] = k * 255;
    }
    sx.putImageData(d, 0, 0);
    const out = mkCanvas(src.width, src.height), ox = out.getContext('2d');
    ox.filter = 'blur(10px)'; ox.drawImage(s, 0, 0, src.width, src.height);
    ox.filter = 'blur(3px)'; ox.globalAlpha = 0.8; ox.drawImage(s, 0, 0, src.width, src.height);
    return out;
  } catch (e) { return null; }
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const BG_PAL = {
  cathedral: { sky: ['#120a0c', '#2e1817', '#6e3a1e', '#9a5624', '#3a2016'], sun: 'rgba(255,190,90,0.28)', sun2: 'rgba(255,225,150,0.35)', sil: '#26161a', spire: '#2f1c1d', cath: '#1e1416', near: '#150d0e', glass: ['#7a1c14', '#a5571c', '#2c4a5a', '#6a4a12', '#5a1a3a'], rose: 'rgba(255,215,140,0.75)', banner: '#3e0d0b', smog: 'rgba(60,30,20,', win: [255, 170, 80], statue: 'gander' },
  forge: { sky: ['#140604', '#3a1206', '#8a2e0c', '#d4601a', '#3a1408'], sun: 'rgba(255,110,30,0.4)', sun2: 'rgba(255,190,90,0.4)', sil: '#2a0e08', spire: '#2a120c', cath: '#1c0c08', near: '#120806', glass: ['#9a2a0c', '#d4601a', '#7a1a08', '#c48a1a', '#5a1408'], rose: 'rgba(255,160,70,0.85)', banner: '#4a1206', smog: 'rgba(80,30,10,', win: [255, 120, 40], statue: 'gander', chimneys: true },
  bakery: { sky: ['#120814', '#2a1230', '#5a2a5a', '#9a5070', '#2a1426'], sun: 'rgba(230,110,255,0.3)', sun2: 'rgba(255,190,240,0.3)', sil: '#22122a', spire: '#2a1630', cath: '#1c0e20', near: '#140a16', glass: ['#6a1a7a', '#a54a9a', '#3a2a6a', '#c46a4a', '#5a1a4a'], rose: 'rgba(240,170,255,0.8)', banner: '#3a0a3a', smog: 'rgba(60,20,60,', win: [230, 140, 255], statue: 'loaf' },
  sewer: { sky: ['#040806', '#0a1610', '#163024', '#24442e', '#0a140e'], sun: 'rgba(110,220,110,0.18)', sun2: 'rgba(170,255,170,0.15)', sil: '#0e1a12', spire: '#122018', cath: '#0c1610', near: '#08100a', glass: ['#1a4a2a', '#3a6a2a', '#1a3a3a', '#4a5a1a', '#1a2a1a'], rose: 'rgba(170,255,150,0.45)', banner: '#0e2a14', smog: 'rgba(20,50,30,', win: [140, 230, 120], statue: null, arches: true },
  spire: { sky: ['#03050c', '#0a1230', '#1e2c58', '#4a5c8e', '#121a30'], sun: 'rgba(190,215,255,0.25)', sun2: 'rgba(235,245,255,0.5)', sil: '#121a2c', spire: '#182036', cath: '#10142a', near: '#0a0c1a', glass: ['#1a3a6a', '#4a7aa0', '#2a2a5a', '#8aa0c0', '#1a2a4a'], rose: 'rgba(200,225,255,0.7)', banner: '#14244a', smog: 'rgba(30,40,70,', win: [170, 210, 255], statue: 'gander', moon: true, snow: true },
  ossuary: { sky: ['#080504', '#1e140c', '#4a3220', '#8a6a44', '#24180e'], sun: 'rgba(255,200,140,0.3)', sun2: 'rgba(255,235,200,0.35)', sil: '#1e160e', spire: '#2a1e14', cath: '#1c140c', near: '#120c08', glass: ['#8a6a44', '#c4a070', '#6a2a1a', '#e8d0a0', '#4a3020'], rose: 'rgba(255,220,170,0.5)', banner: '#5a1a10', smog: 'rgba(80,50,30,', win: [255, 210, 150], statue: 'gander', moon: true },
  crypt: { sky: ['#030606', '#0a1614', '#18302a', '#2a4a40', '#0a1412'], sun: 'rgba(150,240,200,0.2)', sun2: 'rgba(220,255,240,0.35)', sil: '#0e1a18', spire: '#14221e', cath: '#0e1816', near: '#0a100e', glass: ['#1a4a40', '#3a7a6a', '#1a3a4a', '#6a8a7a', '#1a2a2a'], rose: 'rgba(200,255,230,0.5)', banner: '#122a24', smog: 'rgba(30,60,50,', win: [160, 240, 210], statue: 'gander', moon: true },
  library: { sky: ['#120604', '#3a1406', '#7a2a0a', '#c4501a', '#3a1608'], sun: 'rgba(255,120,40,0.4)', sun2: 'rgba(255,200,120,0.4)', sil: '#2a1008', spire: '#2a140c', cath: '#1e0e08', near: '#140a06', glass: ['#c4501a', '#9a2a0a', '#e08a2a', '#6a1a08', '#c4a03a'], rose: 'rgba(255,170,80,0.8)', banner: '#4a1a08', smog: 'rgba(90,40,15,', win: [255, 150, 60], statue: 'gander', chimneys: true },
  sanctum: { sky: ['#06020a', '#1a0624', '#3a0a40', '#6a1a4a', '#1a0420'], sun: 'rgba(220,60,160,0.32)', sun2: 'rgba(255,150,220,0.3)', sil: '#14061a', spire: '#1c0a22', cath: '#14061a', near: '#0c0410', glass: ['#6a0a4a', '#a51a5a', '#3a0a6a', '#c43a6a', '#4a0a2a'], rose: 'rgba(255,110,190,0.7)', banner: '#2a0420', smog: 'rgba(50,10,50,', win: [255, 90, 180], statue: 'swan' },
  garden: { sky: ['#050a04', '#102010', '#2a4a1a', '#5a7a2a', '#142410'], sun: 'rgba(200,255,120,0.25)', sun2: 'rgba(240,255,200,0.3)', sil: '#122010', spire: '#16281a', cath: '#0e1a0c', near: '#0a1208', glass: ['#3a6a1a', '#7a9a2a', '#2a4a3a', '#a0b03a', '#1a3a1a'], rose: 'rgba(220,255,150,0.6)', banner: '#1a3a10', smog: 'rgba(30,60,20,', win: [200, 255, 120], statue: 'gander' },
  docks: { sky: ['#04060a', '#0e1420', '#22304a', '#4a5a7a', '#141c2a'], sun: 'rgba(255,150,60,0.3)', sun2: 'rgba(255,200,140,0.3)', sil: '#10141c', spire: '#161c26', cath: '#10141c', near: '#0a0e14', glass: ['#2a3a5a', '#4a6a8a', '#7a4a1a', '#2a2a4a', '#a06a2a'], rose: 'rgba(255,180,100,0.6)', banner: '#14243a', smog: 'rgba(30,40,60,', win: [255, 170, 80], statue: null, chimneys: true },
  void: { sky: ['#0a0604', '#24140a', '#5a3a14', '#c4902a', '#2a1a08'], sun: 'rgba(255,210,100,0.45)', sun2: 'rgba(255,240,190,0.5)', sil: '#1e1208', spire: '#24160a', cath: '#1a1008', near: '#120a04', glass: ['#c4902a', '#e0b84a', '#7a1a8a', '#a06a1a', '#5a0a6a'], rose: 'rgba(255,220,130,0.85)', banner: '#3a240a', smog: 'rgba(60,40,15,', win: [255, 210, 110], statue: 'gander' },
  throne: { sky: ['#080102', '#2a0408', '#5e0a10', '#9a1c14', '#2a0406'], sun: 'rgba(255,50,40,0.32)', sun2: 'rgba(255,140,120,0.3)', sil: '#160406', spire: '#22070a', cath: '#180508', near: '#0e0306', glass: ['#7a0a10', '#a51a14', '#3a0a2a', '#c4401a', '#4a0a14'], rose: 'rgba(255,120,100,0.7)', banner: '#2a040a', smog: 'rgba(50,5,10,', win: [255, 80, 60], statue: 'swan' },
};
function setBackgrounds(key) { if (!BG_CACHE[key]) BG_CACHE[key] = buildBackgrounds(key); BG = BG_CACHE[key]; }
function buildBackgrounds(key = 'cathedral') {
  const P = BG_PAL[key], out = {};
  ART.boil = 0;
  // sky + colossus
  {
    const c = mkCanvas(1600, 900), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 900);
    g.addColorStop(0, P.sky[0]); g.addColorStop(0.35, P.sky[1]); g.addColorStop(0.62, P.sky[2]); g.addColorStop(0.75, P.sky[3]); g.addColorStop(1, P.sky[4]);
    x.fillStyle = g; x.fillRect(0, 0, 1600, 900);
    if (P.moon) {
      for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + Math.abs(hash(i)) * 0.7})`; x.fillRect(Math.abs(hash(i * 3)) * 1600, Math.abs(hash(i * 7)) * 500, 1.5, 1.5); }
      glow(x, 1010, 250, 300, P.sun); x.beginPath(); x.arc(1010, 250, 74, 0, TAU); x.fillStyle = '#e8eefc'; x.fill();
      x.fillStyle = 'rgba(160,175,210,0.5)'; for (const [mx, my, mr] of [[990, 230, 14], [1035, 270, 10], [1000, 285, 7]]) { x.beginPath(); x.arc(mx, my, mr, 0, TAU); x.fill(); }
    } else { glow(x, 1010, 330, 420, P.sun); glow(x, 1010, 300, 160, P.sun2); }
    if (P.statue && !P.moon) {
      x.save(); x.globalAlpha = 0.18; x.translate(1018, 268);
      for (let i = 0; i < 28; i++) { x.rotate(TAU / 28); x.fillStyle = '#ffe0a0'; x.beginPath(); x.moveTo(0, -60); x.lineTo(6, -260 - (i % 3) * 40); x.lineTo(-6, -260 - (i % 3) * 40); x.closePath(); x.fill(); }
      x.restore();
    }
    const S = P.sil;
    x.fillStyle = S; x.strokeStyle = 'rgba(255,200,130,0.15)'; x.lineWidth = 2;
    const fp = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); x.stroke(); };
    if (P.statue) {
      fp([[860, 900], [1160, 900], [1100, 560], [920, 560]]);
      for (const [sx, h] of [[880, 300], [1140, 300], [840, 220], [1180, 220]]) fp([[sx - 24, 900], [sx + 24, 900], [sx + 14, 900 - h], [sx, 900 - h - 80], [sx - 14, 900 - h]]);
    }
    if (P.statue === 'gander' || P.statue === 'swan') {
      const big = P.statue === 'swan';
      for (const m of [-1, 1]) {
        x.save(); x.translate(1000, 0); x.scale(m * (big ? 1.25 : 1), 1); x.translate(-1000, 0);
        fp([[980, 420], [900, 330], [780, 250], [690, 220], [730, 260], [660, 270], [720, 300], [650, 320], [730, 345], [680, 380], [800, 400], [880, 450]]);
        x.restore();
      }
      x.beginPath(); x.ellipse(1000, 470, 80, 100, 0, 0, TAU); x.fill(); x.stroke();
      x.lineWidth = 34; x.lineCap = 'round'; x.strokeStyle = S;
      x.beginPath(); x.moveTo(1000, 400); x.quadraticCurveTo(1030, 340, 1000, 310); x.quadraticCurveTo(985, 285, 1015, 272); x.stroke();
      x.beginPath(); x.ellipse(1020, 268, 26, 18, -0.15, 0, TAU); x.fillStyle = S; x.fill();
      fp([[1040, 262], [1088, 270], [1040, 282]]);
      if (big) { for (let i = 0; i < 5; i++) fp([[1000 + i * 9, 254], [1008 + i * 9, 254], [1004 + i * 9, 226 - (i === 2 ? 14 : 0)]]); x.fillStyle = 'rgba(255,40,30,0.8)'; x.beginPath(); x.arc(1024, 264, 4, 0, TAU); x.fill(); }
      else { x.beginPath(); x.ellipse(1012, 236, 50, 16, -0.12, 0, TAU); x.lineWidth = 6; x.strokeStyle = 'rgba(255,225,150,0.55)'; x.stroke(); }
    } else if (P.statue === 'loaf') {
      x.beginPath(); x.ellipse(1000, 430, 190, 130, 0, 0, TAU); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,120,240,0.35)'; x.beginPath(); x.ellipse(1000, 460, 110, 26, 0, 0, TAU); x.fill();
      for (const [ex, ey] of [[920, 380], [990, 350], [1070, 370]]) { x.fillStyle = 'rgba(255,230,90,0.6)'; x.beginPath(); x.arc(ex, ey, 12, 0, TAU); x.fill(); }
    }
    for (let i = 0; i < 14; i++) { x.fillStyle = P.smog + (0.12 + (i % 3) * 0.04) + ')'; x.beginPath(); x.ellipse(hash(i) * 800 + 800, 600 + hash(i + 50) * 120, 400, 40, 0, 0, TAU); x.fill(); }
    out.sky = c;
  }
  // distant spires / chimneys / sewer arches (tileable)
  {
    const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
    const col = P.spire;
    const spire = (sx, w, h) => {
      x.fillStyle = col;
      if (P.chimneys && hash(sx) > -0.2) {
        x.fillRect(sx - w * 0.3, 900 - h - 60, w * 0.6, h + 60); x.fillRect(sx - w * 0.4, 900 - h - 70, w * 0.8, 16);
        for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(60,40,30,${0.25 - k * 0.04})`; x.beginPath(); x.ellipse(sx + k * 18, 900 - h - 90 - k * 40, 24 + k * 10, 18 + k * 6, 0, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(255,130,40,0.5)'; x.fillRect(sx - w * 0.3, 900 - h - 64, w * 0.6, 4);
        return;
      }
      x.beginPath(); x.moveTo(sx - w / 2, 900); x.lineTo(sx - w / 2, 900 - h); x.lineTo(sx - w * 0.3, 900 - h - 30); x.lineTo(sx, 900 - h - 120 - w); x.lineTo(sx + w * 0.3, 900 - h - 30); x.lineTo(sx + w / 2, 900 - h); x.lineTo(sx + w / 2, 900); x.fill();
      if (P.snow) { x.fillStyle = 'rgba(230,240,255,0.55)'; x.beginPath(); x.moveTo(sx - w * 0.18, 900 - h - 90); x.lineTo(sx, 900 - h - 120 - w); x.lineTo(sx + w * 0.18, 900 - h - 90); x.fill(); x.fillStyle = col; }
      for (let k = 0; k < 3; k++) { const bw = w * (0.8 - k * 0.15), by = 900 - h * (0.3 + k * 0.25); x.fillRect(sx - bw, by, bw * 2, 14); if (P.snow) { x.fillStyle = 'rgba(230,240,255,0.5)'; x.fillRect(sx - bw, by - 3, bw * 2, 4); x.fillStyle = col; } }
      for (let k = 0; k < 18; k++) { const wx = sx + hash(sx + k) * w * 0.4, wy = 900 - h * Math.abs(hash(sx * 3 + k)); x.fillStyle = `rgba(${P.win[0]},${P.win[1] + (k % 3) * 15},${P.win[2]},${0.35 + Math.abs(hash(k + sx)) * 0.4})`; x.fillRect(wx, wy, 3, 4); x.fillStyle = col; }
    };
    if (P.arches) {
      x.fillStyle = col;
      for (let i = 0; i <= 4; i++) {
        const ax = i * 512;
        x.fillRect(ax - 60, 0, 120, 900);
        x.beginPath(); x.moveTo(ax + 60, 900); x.lineTo(ax + 60, 380); x.quadraticCurveTo(ax + 256, 120, ax + 452, 380); x.lineTo(ax + 452, 900); x.lineTo(ax + 512, 900); x.lineTo(ax + 512, 0); x.lineTo(ax, 0); x.closePath(); x.fill();
        for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(140,200,120,0.25)'; x.fillRect(ax + 120 + k * 50, 300 + Math.abs(hash(i * 9 + k)) * 300, 3, 400); x.fillStyle = col; }
      }
    } else for (let i = 0; i < 16; i++) {
      const sx = (i / 16) * W + hash(i * 11) * 50, w = 50 + Math.abs(hash(i * 5)) * 70, h = 260 + Math.abs(hash(i * 9)) * 330;
      for (const off of [-W, 0, W]) spire(sx + off, w, h);
    }
    x.fillStyle = col; x.fillRect(0, 820, W, 80);
    out.spires = c;
  }
  // cathedral colonnade with stained glass
  {
    const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
    const S = P.cath, step = 512;
    x.fillStyle = S;
    for (let i = 0; i <= W / step; i++) {
      const px = i * step;
      x.fillRect(px - 50, 120, 100, 780);
      x.fillRect(px - 64, 110, 128, 26); x.fillRect(px - 64, 760, 128, 40);
      x.beginPath(); x.moveTo(px - 40, 120); x.lineTo(px, 20); x.lineTo(px + 40, 120); x.fill();
      x.beginPath(); x.moveTo(px + 50, 260); x.quadraticCurveTo(px + step / 2, 40, px + step - 50, 260); x.lineTo(px + step - 50, 200); x.quadraticCurveTo(px + step / 2, 0, px + 50, 200); x.fill();
      if (P.snow) { x.fillStyle = 'rgba(220,232,255,0.45)'; x.fillRect(px - 64, 106, 128, 6); x.fillRect(px - 64, 756, 128, 6); x.fillStyle = S; }
    }
    for (let i = 0; i < W / step; i++) {
      const cx = i * step + step / 2, top = 250, bot = 660, hw = 70;
      x.save();
      x.beginPath(); x.moveTo(cx - hw, bot); x.lineTo(cx - hw, top + 60); x.quadraticCurveTo(cx - hw, top - 20, cx, top - 50); x.quadraticCurveTo(cx + hw, top - 20, cx + hw, top + 60); x.lineTo(cx + hw, bot); x.closePath();
      x.clip();
      for (let yy = top - 60; yy < bot; yy += 28) for (let xx = cx - hw; xx < cx + hw; xx += 24) {
        x.fillStyle = P.glass[Math.abs((xx * 7 + yy * 3 + i * 5) | 0) % P.glass.length]; x.globalAlpha = 0.55 + Math.abs(hash(xx * 3 + yy)) * 0.3; x.fillRect(xx, yy, 24, 28);
      }
      x.globalAlpha = 1;
      x.strokeStyle = S; x.lineWidth = 4;
      for (let yy = top - 60; yy < bot; yy += 28) { x.beginPath(); x.moveTo(cx - hw, yy); x.lineTo(cx + hw, yy); x.stroke(); }
      for (let xx = cx - hw; xx < cx + hw; xx += 24) { x.beginPath(); x.moveTo(xx, top - 60); x.lineTo(xx, bot); x.stroke(); }
      x.fillStyle = P.rose; x.beginPath(); x.arc(cx, top + 70, 44, 0, TAU); x.fill();
      x.restore();
      ART.boil = i;
      drawHeraldry(x, cx, top + 80, 0.85, '#2a1a14', '#1a0f0c');
      x.lineWidth = 10; x.strokeStyle = S; x.beginPath(); x.moveTo(cx - hw, bot); x.lineTo(cx - hw, top + 60); x.quadraticCurveTo(cx - hw, top - 20, cx, top - 50); x.quadraticCurveTo(cx + hw, top - 20, cx + hw, top + 60); x.lineTo(cx + hw, bot); x.stroke();
      x.fillStyle = S; x.fillRect(cx - hw - 12, bot, hw * 2 + 24, 20);
    }
    x.fillStyle = S; x.fillRect(0, 780, W, 120);
    out.cath = c; out.cathGlow = emissiveOf(c);
  }
  // near layer: chains, pipes, banners
  {
    const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
    const S = P.near;
    x.fillStyle = S; x.strokeStyle = S;
    x.fillRect(0, 70, W, 34);
    for (let i = 0; i < 9; i++) { const px = i * 240 + 40; x.fillRect(px, 62, 26, 50); }
    for (let i = 0; i < 6; i++) {
      const bx = 160 + i * 340;
      x.fillStyle = P.banner;
      x.beginPath(); x.moveTo(bx - 50, 104); x.lineTo(bx + 50, 104); x.lineTo(bx + 50, 380); x.lineTo(bx + 30, 350); x.lineTo(bx + 12, 395); x.lineTo(bx - 8, 352); x.lineTo(bx - 28, 392); x.lineTo(bx - 50, 360); x.closePath(); x.fill();
      x.strokeStyle = '#6a5218'; x.lineWidth = 4; x.stroke();
      ART.boil = i + 20;
      if (P.statue === 'swan') drawGooseSkull(x, bx - 8, 230, 2.2, '#8a6a22', '#5a4412'); else drawHeraldry(x, bx, 230, 0.95, '#8a6a22', '#5a4412');
      x.fillStyle = S;
    }
    for (let i = 0; i < 12; i++) {
      const cx = 60 + i * 175 + hash(i) * 40, len = 120 + Math.abs(hash(i * 3)) * 260;
      x.strokeStyle = S; x.lineWidth = 5;
      for (let y = 104; y < 104 + len; y += 14) { x.beginPath(); x.ellipse(cx, y, (y / 14) % 2 ? 2.5 : 5, 7, 0, 0, TAU); x.stroke(); }
      if (i % 3 === 0) { x.fillStyle = S; x.beginPath(); x.moveTo(cx - 16, 104 + len); x.lineTo(cx + 16, 104 + len); x.lineTo(cx + 10, 104 + len + 26); x.lineTo(cx - 10, 104 + len + 26); x.fill(); }
    }
    out.near = c;
  }
  if (!BG_CACHE.grain) {
    const c = mkCanvas(256, 256), x = c.getContext('2d'), id = x.createImageData(256, 256);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 22; }
    x.putImageData(id, 0, 0); BG_CACHE.grain = c;
  }
  out.grain = BG_CACHE.grain;
  return out;
}
