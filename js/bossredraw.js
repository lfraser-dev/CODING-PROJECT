'use strict';
// Ground-up redraws of three bosses: Heresiarch Heronimus (and his Echo), Lord Cygnar the Black Swan,
// and Saint Corvina. Same names as the originals in bossart.js, so loading this afterwards replaces them.

// ---------- HERESIARCH HERONIMUS: a towering heron-prophet in layered vestments ----------
function drawHeron(ctx, b) {
  const f = b.face, t = b.t, st = b.state, shade = !!b.shade;
  const casting = st === 'hex' || st === 'pillars' || st === 'summon' || st === 'intro';
  const al = (b.alpha === undefined ? 1 : b.alpha) * (shade ? 0.72 + Math.sin(t * 7) * 0.1 : 1);
  if (al <= 0.01) return;
  const X = b.x + b.w / 2, Y = b.y + b.h, walk = Math.abs(b.vx) > 10, wp = (b.walkPh || 0);
  const V = shade ? ['#8a7ad8', '#4a3a9a', '#160a3a'] : ['#7a3aa8', '#4a1a6a', '#14061e'];
  ctx.save(); ctx.globalAlpha = al;
  bossShadow(ctx, X, b.A.floorY - 2, 80, 0.45);
  aura(ctx, X, Y - 160, 240, shade ? 'rgba(150,110,255,0.42)' : 'rgba(170,60,230,0.32)');
  if (casting && !ART.flash) { // summoning circle under his feet
    ctx.save(); ctx.translate(X, b.A.floorY - 4); ctx.scale(1, 0.25); ctx.rotate(t * 1.5);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(220,120,255,0.8)';
    ctx.beginPath(); ctx.arc(0, 0, 130, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate((i / 8) * TAU); drawSigil(ctx, 113, 0, 0.7, 'rgba(240,170,255,0.9)', 3); ctx.restore(); }
    ctx.restore();
  }
  ctx.save(); ctx.translate(X, Y); ctx.scale(f, 1);
  ART.flash = b.flash > 0;
  const bob = walk ? -Math.abs(Math.sin(wp)) * 4 : Math.sin(t * 1.8) * 2;
  // a plume-cloak of long grey heron feathers falling from the shoulders
  for (let k = 0; k < 8; k++) { ctx.save(); ctx.translate(-24 + k * 3, -210 + bob); ctx.rotate(2.5 - k * 0.12 + Math.sin(t * 2 + k) * 0.03); featherShape(ctx, 190 - k * 8, 26, 9000 + k, shade ? ['#b8b0f0', '#6a60b0', '#22184a'] : ['#a8b0c0', '#5a6274', '#1e222c'], 'rgba(220,210,255,0.5)'); ctx.restore(); }
  // stilt legs with taloned feet, glimpsed under the split robe
  for (const s of [-1, 1]) {
    const sw = walk ? Math.sin(wp + (s > 0 ? 0 : Math.PI)) * 16 : 0;
    line(ctx, [[s * 10, -60], [s * 12 + sw * 0.5, -30], [s * 10 + sw, -4]], 6, colr('#3a3448'), 9010 + s, 0.1);
    for (const a of [-0.5, 0, 0.6]) line(ctx, [[s * 10 + sw, -4], [s * 10 + sw + Math.cos(a) * 16, Math.sin(a) * 3]], 3, colr('#2a2430'), 9012 + s, 0.1);
  }
  // long layered vestments: outer robe, gold-hemmed underskirt, a hanging stole of sigils
  gfill(ctx, [[-44, -186 + bob], [36, -190 + bob], [52, -120], [60, -40], [48, -10], [22, -24], [8, -6], [-10, -22], [-30, -8], [-54, -20], [-60, -70], [-54, -140]], V, 0, -190, 0, -6, { seed: 9020, lw: 4.5, rim: 'rgba(230,180,255,0.5)', rdx: -3, rdy: 3, rw: 5 });
  line(ctx, [[60, -40], [48, -10], [22, -24], [8, -6], [-10, -22], [-30, -8], [-54, -20]], 4, colr(C.gold), 9021, 0.3);
  cel(ctx, [[-6, -184 + bob], [14, -186 + bob], [20, -30], [6, -14], [-10, -30]], '#e8dcc4', '#a8987c', { seed: 9022, lw: 3 });
  for (let i = 0; i < 5; i++) drawSigil(ctx, 5, -160 + i * 26 + bob * 0.5, 0.7, colr('#7a1a8a'), 2);
  line(ctx, [[-50, -110], [0, -100], [50, -112]], 5, colr(C.gold), 9023, 0.3);
  for (let i = 0; i < 5; i++) drawGooseSkull(ctx, -36 + i * 18, -104 + Math.abs(i - 2) * 2, 0.5, C.bone, C.boneS); // a girdle of skulls
  // the high bone collar he holds court behind
  for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.36; shp(ctx, [[Math.cos(a - 0.12) * 34, -196 + bob + Math.sin(a - 0.12) * 20], [Math.cos(a) * 62, -206 + bob + Math.sin(a) * 40], [Math.cos(a + 0.12) * 34, -196 + bob + Math.sin(a + 0.12) * 20]], C.bone, { seed: 9030 + i, lw: 2.6, j: 0.2 }); }
  gfill(ctx, ePts(0, -192 + bob, 46, 16, 12), [V[0], V[1], V[2]], 0, -208 + bob, 0, -176 + bob, { seed: 9040, smooth: true, lw: 4 });
  // the staff (back hand): broken-halo finial hung with censers
  let sa = -1.4 + Math.sin(t * 1.4) * 0.05; if (st === 'sweepWind') sa = -2.5; else if (st === 'sweep') sa = 0.1; else if (casting) sa = -1.75;
  ctx.save(); ctx.translate(-30, -150 + bob); ctx.rotate(sa);
  line(ctx, [[-60, 0], [130, 0]], 7, colr('#2a1a14'), 9050, 0.1); line(ctx, [[-60, 0], [130, 0]], 3, colr('#5a3a24'), 9051, 0.1);
  for (const x of [20, 70]) cel(ctx, [[x, -5], [x + 8, -5], [x + 8, 5], [x, 5]], C.gold, C.goldS, { seed: 9052 + x, lw: 2, j: 0.1 });
  ctx.translate(138, 0); ctx.rotate(-sa);
  ctx.beginPath(); ctx.arc(0, 0, 22, 0.5, TAU - 0.5); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = colr(C.gold); ctx.stroke();
  drawSigil(ctx, 0, 0, 1, casting ? '#f0a0ff' : colr('#b3261e'), 2.6);
  for (const s of [-1, 1]) { const cx = s * 16, sw = Math.sin(t * 3 + s) * 4; line(ctx, [[cx, 14], [cx + sw, 34]], 1.4, colr(C.gold), 9055 + s, 0); cel(ctx, ePts(cx + sw, 40, 5, 6, 8), C.brass, C.brassS, { seed: 9057 + s, smooth: true, lw: 2 }); }
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, casting ? 70 : 34, casting ? 'rgba(220,120,255,0.7)' : 'rgba(255,90,60,0.35)'); ctx.restore(); }
  if (st === 'sweep' && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 120, 'rgba(230,120,255,0.5)'); ctx.restore(); }
  ctx.restore();
  // neck: a long heron S-curve, blue-grey feathered
  const nk = [[6, -196 + bob], [26, -214 + bob], [10, -232 + bob], [24, -248 + bob]];
  limb(ctx, nk, 18, shade ? '#c8c0f0' : '#b8c0cc', 9060);
  for (let i = 1; i < 3; i++) line(ctx, [[nk[i][0] - 4, nk[i][1]], [nk[i][0] + 6, nk[i][1] - 3]], 1.6, colr('#6a7280'), 9061 + i, 0.2);
  // head: crest plumes, a dagger beak, three eyes, the split mitre and a hovering broken halo
  ctx.save(); ctx.translate(28, -258 + bob);
  ctx.save(); ctx.translate(-10, -30); ctx.rotate(-0.25 + Math.sin(t) * 0.04); ctx.beginPath(); ctx.ellipse(0, 0, 50, 14, 0, 0.4, TAU - 0.6); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = colr(C.gold); ctx.stroke(); ctx.restore();
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(-14, -4); ctx.rotate(-2.6 - k * 0.2); featherShape(ctx, 46 - k * 8, 8, 9070 + k, ['#e8e8f0', '#9aa2b0', '#3a3e48'], null); ctx.restore(); }
  gfill(ctx, ePts(0, 0, 20, 15, 12), shade ? ['#f0ecff', '#c8c0f0', '#6a60a0'] : ['#f0f2f6', '#c8ccd4', '#6a7280'], 0, -15, 0, 15, { seed: 9080, smooth: true, lw: 3.4, rim: 'rgba(255,255,255,0.8)', rdx: -2 });
  const open = casting || st === 'sweepWind' ? 6 : 0;
  cel(ctx, [[14, 2], [92, 8 + open], [16, 12]], '#a87a28', '#5a3e10', { seed: 9081, lw: 3 });
  cel(ctx, [[14, -8], [100, 2], [92, 6], [16, 4]], '#e0b048', '#8a6418', { seed: 9082, lw: 3 });
  for (const [ex, ey, er, c] of [[4, -4, 3.6, '#ff3a1a'], [-6, -8, 2.6, '#c080ff'], [0, -14, 2.8, '#ffd36a']]) eyeGlow(ctx, ex, ey, er, casting ? '#e080ff' : c, '#fff6e0');
  gfill(ctx, [[-16, -10], [12, -14], [10, -50], [2, -64], [-4, -48], [-8, -62], [-14, -48]], [V[0], V[1], V[2]], 0, -64, 0, -10, { seed: 9083, lw: 3.4 }); // split mitre
  line(ctx, [[-16, -12], [12, -16]], 3.4, colr(C.gold), 9084, 0.1); drawSigil(ctx, -2, -32, 0.7, colr(C.gold), 1.8);
  ctx.restore();
  // casting hand with a crackling hex orb
  const ca = casting ? -1.0 + Math.sin(t * 8) * 0.06 : 0.6 + Math.sin(t * 2) * 0.05;
  ctx.save(); ctx.translate(26, -174 + bob); ctx.rotate(ca);
  limb(ctx, [[0, 0], [22, 2], [42, 0]], 13, V[1], 9090);
  for (let k = 0; k < 3; k++) line(ctx, [[42, 0], [54, -6 + k * 6]], 3, colr('#d8d0e8'), 9091 + k, 0.1);
  if (casting) { circ(ctx, 62, 0, 12, '#3a0a5a', 3); if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 62, 0, 60, 'rgba(220,120,255,0.8)'); ctx.restore(); } drawSigil(ctx, 62, 0, 0.6, '#ffd0ff', 1.8); }
  ctx.restore();
  ART.flash = false;
  ctx.restore();
  ctx.restore();
  if (st === 'stagger') stunStars(ctx, X, b.y - 30, t);
}

// ---------- LORD CYGNAR, THE BLACK SWAN: an armoured swan-king on vast black wings ----------
function drawBlackSwan(ctx, b) {
  const f = b.face, t = b.t, dive = b.state === 'dive' || b.state === 'diveWind', hymn = b.state === 'hymn' || b.state === 'intro';
  const flap = dive ? 0 : Math.sin(t * 5);
  aura(ctx, b.x, b.y, 280, 'rgba(170,60,230,0.34)');
  aura(ctx, b.x, b.y - 40, 130, 'rgba(255,40,60,0.2)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1);
  if (dive) ctx.rotate(0.35);
  ART.flash = b.flash > 0;
  // far wing
  ctx.save(); ctx.translate(-10, -30); swanWing(ctx, dive ? 0.9 : -0.3 + flap * 0.45, dive ? 0 : 1, false, 9100, t, 'black'); ctx.restore();
  // tail plumes
  for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(-60, 6); ctx.rotate(Math.PI - 0.3 + k * 0.15); featherShape(ctx, 70 - k * 6, 18, 9110 + k, ['#3a2e48', '#1a1022', '#060408'], 'rgba(220,140,255,0.5)'); ctx.restore(); }
  // the body: black plumage under gilded black plate
  gfill(ctx, ePts(-6, 4, 74, 44, 14), ['#3a2e48', '#1c1226', '#060408'], 0, -40, 0, 48, { seed: 9120, smooth: true, lw: 5, rim: 'rgba(220,150,255,0.55)', rdx: -4, rdy: 4, rw: 6 });
  gfill(ctx, [[-40, -24], [30, -32], [50, -6], [36, 22], [-26, 28], [-48, 6]], ['#4a4458', '#26202e', '#0c0a10'], 0, -32, 0, 28, { seed: 9121, lw: 4, rim: 'rgba(255,255,255,0.4)', rdx: -3 });
  line(ctx, [[-40, -24], [30, -32], [50, -6]], 4, colr(C.gold), 9122, 0.3);
  drawSigil(ctx, 2, -2, 1.5, '#ff3a3a', 3.4);
  cel(ctx, [[-10, 24], [12, 22], [14, 50], [2, 42], [-8, 52]], '#8a1a1a', '#3a0606', { seed: 9123, lw: 3 }); // war-tabard
  for (let i = 0; i < 3; i++) chainLine(ctx, -30 + i * 22, 26, -34 + i * 22 + Math.sin(t * 2 + i) * 6, 60, 12, 9124 + i, '#8a7a5a');
  // talons
  for (const s of [-1, 1]) { const tx = s * 18 + 4, ty = dive ? 54 : 44; line(ctx, [[tx, 30], [tx + 6, ty]], 6, colr('#1a141e'), 9130 + s, 0.1); for (const a of [-0.4, 0.2, 0.8]) line(ctx, [[tx + 6, ty], [tx + 6 + Math.cos(a) * 14, ty + Math.sin(a) * 10]], 3.4, colr(C.gold), 9132 + s, 0.1); }
  // the long, proud neck and crowned head
  const sing = hymn ? Math.sin(t * 10) * 3 : 0;
  limb(ctx, [[40, -20], [70, -60], [56, -100], [76, -130]], 26, '#2a2034', 9140);
  for (let i = 0; i < 4; i++) line(ctx, [[56 + i * 4, -50 - i * 20], [70 + i * 4, -54 - i * 20]], 2, 'rgba(200,150,255,0.35)', 9141 + i, 0.2);
  ctx.save(); ctx.translate(80, -140);
  gfill(ctx, ePts(0, 0, 26, 20, 12), ['#4a3e58', '#241a2e', '#080510'], 0, -20, 0, 20, { seed: 9150, smooth: true, lw: 4, rim: 'rgba(230,170,255,0.7)', rdx: -3 });
  const op = hymn ? 8 + sing : dive ? 4 : 0;
  cel(ctx, [[18, 4], [64, 10 + op], [62, 16 + op], [20, 14]], '#a8201a', '#5a0a08', { seed: 9151, lw: 3 });
  cel(ctx, [[18, -10], [70, -2], [76, 4], [66, 8], [20, 6]], '#d8341e', '#7a1408', { seed: 9152, lw: 3 });
  cel(ctx, ePts(16, -8, 9, 7, 9), '#100410', '#000', { seed: 9153, smooth: true, lw: 2.4 }); // the black knob
  eyeGlow(ctx, 4, -4, 5, '#ff2a2a', '#fff0d0');
  // crown of black iron spikes set with red stones
  metal(ctx, [[-20, -14], [16, -18], [18, -24], [-20, -20]], 9154, -24, -14, { cols: ['#6a6070', '#3a3440', '#141018'] });
  for (let i = 0; i < 5; i++) { const x = -17 + i * 8; shp(ctx, [[x - 3, -20 - i * 0.6], [x + 3, -20 - i * 0.6], [x, -38 - (i === 2 ? 10 : i % 2 ? 2 : 6)]], '#3a3440', { seed: 9155 + i, lw: 2.2, j: 0.1 }); circ(ctx, x, -22, 2.2, '#ff2a2a', 1); }
  ctx.restore();
  // near wing
  ctx.save(); ctx.translate(-4, -24); swanWing(ctx, dive ? 0.95 : -0.2 + flap * 0.5, dive ? 0 : 1, true, 9160, t, 'black'); ctx.restore();
  if (hymn && !ART.flash) for (let i = 0; i < 3; i++) { const r = ((t * 80 + i * 40) % 120); ctx.save(); ctx.globalAlpha = 1 - r / 120; ctx.beginPath(); ctx.arc(150, -130, r * 0.6, -0.6, 0.6); ctx.lineWidth = 4; ctx.strokeStyle = '#e080ff'; ctx.stroke(); ctx.restore(); }
  ART.flash = false;
  ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - 80, t);
}

// ---------- SAINT CORVINA: a crow-saint in a red habit, skull-masked, on black wings ----------
function drawCorvina(ctx, b) {
  const f = b.face, t = b.t, st = b.state, swoop = st === 'swoop' || st === 'swoopWind';
  const flap = swoop ? 0 : Math.sin(t * 6);
  aura(ctx, b.x, b.y, 250, 'rgba(255,70,40,0.26)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1);
  if (st === 'swoop') ctx.rotate(0.4); else if (st === 'swoopWind') ctx.rotate(-0.2);
  ART.flash = b.flash > 0;
  ctx.save(); ctx.translate(-14, -40); swanWing(ctx, swoop ? 1.0 : -0.4 + flap * 0.5, swoop ? 0 : 1, false, 9200, t, 'crow'); ctx.restore();
  // thorned halo behind the head
  ctx.save(); ctx.translate(20, -112);
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = colr(C.gold); ctx.stroke();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.3; shp(ctx, [[Math.cos(a - 0.08) * 46, Math.sin(a - 0.08) * 46], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a + 0.08) * 46, Math.sin(a + 0.08) * 46]], C.gold, { seed: 9210 + i, lw: 1.6, j: 0 }); }
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 90, 'rgba(255,170,90,0.3)'); }
  ctx.restore();
  // the habit: a blood-red robe trimmed in gold, tattered at the hem
  const hm = (i) => Math.sin(t * 5 + i * 1.7) * (swoop ? 8 : 4);
  gfill(ctx, [[-30, -80], [26, -84], [40, -30], [46, 30 + hm(0)], [30, 22], [20, 40 + hm(1)], [4, 26], [-10, 42 + hm(2)], [-24, 24], [-40, 34 + hm(3)], [-44, -20]], ['#e0402e', '#a5241a', '#3a0806'], 0, -84, 0, 40, { seed: 9220, lw: 4.5, rim: 'rgba(255,200,170,0.5)', rdx: -3, rdy: 3, rw: 5 });
  line(ctx, [[46, 30 + hm(0)], [30, 22], [20, 40 + hm(1)], [4, 26], [-10, 42 + hm(2)], [-24, 24], [-40, 34 + hm(3)]], 3.4, colr(C.gold), 9221, 0.3);
  cel(ctx, [[-10, -80], [12, -82], [16, 10], [0, 22], [-14, 10]], '#f0e6d0', '#a89878', { seed: 9222, lw: 3 }); // scapular
  drawSigil(ctx, 2, -40, 1.1, colr('#a5241a'), 2.6);
  for (let i = 0; i < 3; i++) chainLine(ctx, -24 + i * 14, -60, -28 + i * 14, -10, 12, 9223 + i, '#c9a050');
  // a crow-feather mantle over the shoulders
  for (let k = 0; k < 7; k++) { ctx.save(); ctx.translate(-30 + k * 9, -82); ctx.rotate(1.4 + (k - 3) * 0.12); featherShape(ctx, 36, 12, 9230 + k, ['#3a3236', '#1a1416', '#060404'], 'rgba(255,110,80,0.5)'); ctx.restore(); }
  // a reliquary lantern in her hand
  ctx.save(); ctx.translate(30, -50); ctx.rotate(swoop ? -0.6 : 0.5 + Math.sin(t * 2) * 0.1);
  limb(ctx, [[0, 0], [16, 4], [28, 2]], 9, '#8a1a14', 9240);
  line(ctx, [[30, 2], [30, 18]], 1.6, colr(C.gold), 9241, 0);
  cel(ctx, [[22, 18], [38, 18], [36, 40], [24, 40]], C.brass, C.brassS, { seed: 9242, lw: 2.4 }); ctx.fillStyle = ART.flash ? ART.flashCol : '#ff8a3a'; ctx.fillRect(26, 22, 8, 14);
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 30, 30, 40, 'rgba(255,140,60,0.6)'); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  // talons beneath the hem when swooping
  if (swoop) for (const s of [-1, 1]) { line(ctx, [[s * 10, 30], [s * 10 + 8, 56]], 5, colr('#1a1416'), 9250 + s, 0.1); for (const a of [-0.3, 0.3, 0.9]) line(ctx, [[s * 10 + 8, 56], [s * 10 + 8 + Math.cos(a) * 14, 56 + Math.sin(a) * 10]], 3, colr('#e8e0d0'), 9252 + s, 0.1); }
  // hood and crow-skull mask with a long beak
  ctx.save(); ctx.translate(18, -108);
  gfill(ctx, [[-36, 26], [-36, -10], [-20, -40], [10, -42], [30, -24], [26, 14], [-4, 30]], ['#c4342a', '#8a1a14', '#2a0604'], 0, -42, 0, 30, { seed: 9260, lw: 4, rim: 'rgba(255,190,160,0.5)', rdx: -2 });
  gfill(ctx, [[-16, -16], [14, -24], [32, -12], [100, 8], [106, 16], [80, 20], [30, 18], [-14, 14]], ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -24, 0, 20, { seed: 9261, lw: 3.6, rim: 'rgba(255,255,240,0.7)', rdx: -2 });
  for (const x of [46, 62, 78]) circ(ctx, x, 10, 2.6, INK, 0);
  line(ctx, [[30, 14], [96, 14]], 1.6, colr('#8a7e62'), 9262, 0.1);
  cel(ctx, ePts(6, -4, 12, 10, 10), '#0a0404', '#000', { seed: 9263, smooth: true, lw: 2.6 });
  eyeGlow(ctx, 6, -4, 5.5, '#ff3a1a', '#fff0c0');
  for (let i = 0; i < 3; i++) shp(ctx, [[-20 + i * 10, -36], [-16 + i * 10, -36], [-20 + i * 10, -52 - (i === 1 ? 6 : 0)]], '#1a1416', { seed: 9264 + i, lw: 2, j: 0.1 }); // crow-quill crest
  ctx.restore();
  ctx.save(); ctx.translate(-10, -36); swanWing(ctx, swoop ? 1.05 : -0.3 + flap * 0.55, swoop ? 0 : 1, true, 9270, t, 'crow'); ctx.restore();
  ART.flash = false;
  ctx.restore();
  if (st === 'stagger') stunStars(ctx, b.x, b.y - 140, t);
}
