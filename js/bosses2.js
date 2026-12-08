'use strict';
// HELLWARD's bosses: original demon art replacing the engine's old bosses. Each draw function keeps the
// old one's anchor and reads the same state fields, so the fight logic is unchanged.

// ---------- shared pieces ----------
function batWing(ctx, ang, k, seed, t, cols = ['#5a2a2a', '#2e1214', '#0e0406'], size = 1) { // a bony membrane wing, hinged at the origin, sweeping back
  ctx.save(); ctx.rotate(ang); ctx.scale(size, size);
  const ex = -60, ey = -50 - k * 10, tips = [];
  for (let i = 0; i < 4; i++) { const a = -1.9 - i * 0.42 + k * 0.1 * i, L = 150 - i * 18; tips.push([ex + Math.cos(a) * L, ey + Math.sin(a) * L]); }
  const pts = [[0, 0], [ex, ey], ...tips.flatMap((p, i) => { const nx = i < 3 ? tips[i + 1] : [-30, 40]; return [p, [(p[0] + nx[0]) / 2 + 10, (p[1] + nx[1]) / 2 + 12]]; }), [-30, 40], [0, 24]];
  gfill(ctx, pts, cols, 0, ey - 150, 0, 40, { seed, lw: 3.4, rim: 'rgba(255,140,100,0.45)', rdx: -3, rdy: 3, rw: 4 });
  if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.35; for (const [x, y] of tips) line(ctx, [[ex, ey], [(ex + x) / 2, (ey + y) / 2 + 6], [x, y]], 1.4, '#ff6a4a', seed + x, 0.4); ctx.restore(); }
  limb(ctx, [[0, 0], [ex * 0.5, ey * 0.6], [ex, ey]], 9, '#d8c8b0', seed + 1);
  for (const [x, y] of tips) { line(ctx, [[ex, ey], [x, y]], 4.4, '#d8c8b0', seed + 2 + x, 0.2); shp(ctx, [[x - 3, y], [x + 3, y], [x + Math.sign(x - ex) * 8, y + Math.sign(y - ey) * 8]], '#efe6d2', { seed: seed + 3 + y, lw: 1.4, j: 0.1 }); }
  shp(ctx, [[ex - 4, ey], [ex + 4, ey], [ex + 2, ey - 16]], '#efe6d2', { seed: seed + 9, lw: 1.6, j: 0.1 }); // the thumb-claw
  ctx.restore();
}
function demonHead(ctx, s, seed, o = {}) { // a heavy horned demon skull-face, facing +x, centred on the brow
  const skin = o.skin || ['#9a3a2a', '#5a1a12', '#1e0604'], open = o.open || 0, eye = o.eye || '#ffb01a';
  ctx.save(); ctx.scale(s, s);
  if (o.horns !== false) { horn(ctx, -10, -18, 1.1, -2.5, '#e8dcc4', '#7a6a50', seed); horn(ctx, 8, -20, 0.9, -1.2, '#e8dcc4', '#7a6a50', seed + 1); }
  gfill(ctx, [[-26, 18], [-30, -6], [-18, -26], [8, -28], [26, -14], [32, 4], [28, 20], [10, 30 + open], [-14, 28]], skin, 0, -28, 0, 30, { seed: seed + 2, smooth: true, lw: 3.4, rim: 'rgba(255,170,120,0.5)', rdx: -2 });
  shp(ctx, [[6, 12], [30, 10], [28, 18 + open], [8, 22 + open]], '#1a0204', { seed: seed + 3, lw: 2 });
  for (let k = 0; k < 4; k++) { shp(ctx, [[8 + k * 5.5, 11], [12 + k * 5.5, 11], [10 + k * 5.5, 16]], '#efe6d2', { seed: seed + 4 + k, lw: 0.8, j: 0 }); shp(ctx, [[8 + k * 5.5, 21 + open], [12 + k * 5.5, 21 + open], [10 + k * 5.5, 16 + open * 0.6]], '#efe6d2', { seed: seed + 8 + k, lw: 0.8, j: 0 }); }
  line(ctx, [[-4, -6], [22, -10]], 5, INK, seed + 12, 0.2); // a heavy brow ridge
  demonEyes(ctx, [[16, -2], [4, -2]], eye, 3);
  ctx.restore();
}

// ---------- VEXA, THE FLAYING MATRON (and PYRA, her burning sister) ----------
function drawAbbess(ctx, b) {
  const t = b.t, f = b.face, fire = !!b.fire, pose = b.state === 'intro' ? (b.st > 1.4 ? 'idle' : 'windup') : b.pose || 'idle';
  const walk = pose === 'walk' && Math.abs(b.vx) > 20, ph = t * 9;
  const bob = walk ? Math.abs(Math.sin(ph)) * -3 : Math.sin(t * 2) * 1.2;
  const crouch = pose === 'windup' ? 0.93 : pose === 'recover' ? 0.95 : 1, lean = pose === 'lunge' ? 0.22 : pose === 'windup' ? -0.1 : walk ? 0.06 : 0;
  const X = b.x + b.w / 2, Y = b.y + b.h, SK = fire ? ['#e86a2a', '#9a2a0a', '#3a0802'] : ['#b8a8a8', '#7a5a62', '#2a1a20'];
  if (b.onGround !== false) bossShadow(ctx, X, b.A.floorY - 2, 56);
  aura(ctx, X, Y - 70, 150, fire ? 'rgba(255,110,40,0.35)' : 'rgba(160,30,50,0.28)');
  const S = b.h / 104; ctx.save(); ctx.translate(X, Y); ctx.scale(f * S, crouch * S); ctx.rotate(lean); ctx.translate(0, bob);
  ART.flash = b.flash > 0;
  const front = { idle: 1.05 + Math.sin(t * 2) * 0.05, walk: 0.95 + Math.sin(ph) * 0.15, windup: -2.5, lunge: 0.55, recover: 0.9 }[pose] ?? 1.05;
  const back = { idle: 1.75, walk: 1.7 - Math.sin(ph) * 0.15, windup: -2.0, lunge: 1.2, recover: 1.8 }[pose] ?? 1.75;
  const hook = (a, x, y, seed) => { // a long arm ending in a curved flaying hook
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    limb(ctx, [[0, 0], [14, 2], [28, 0]], 6.5, SK[1], seed);
    cel(ctx, [[26, -3], [34, -3], [34, 3], [26, 3]], '#3a2a22', '#1a100c', { seed: seed + 1, lw: 1.8, j: 0.1 });
    gfill(ctx, [[34, -2], [56, -8], [70, -2], [74, 10], [66, 4], [56, 0], [34, 3]], ['#e8e4dc', '#9a9690', '#3a3836'], 0, -8, 0, 10, { seed: seed + 2, lw: 2.4, rim: 'rgba(255,255,255,0.8)' });
    if (fire) ember(ctx, 66, 2, 2.6, t, 1.2); else if (!ART.flash) line(ctx, [[46, -2], [60, -4]], 1.6, '#a01a1a', seed + 3, 0.2);
    ctx.restore();
  };
  hook(back, -6, -70, 8010);
  for (const s of [-1, 1]) { const sw = walk ? Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 10 : 0; limb(ctx, [[s * 6, -44], [s * 8 + sw * 0.5, -22], [s * 6 + sw, -2]], 7, s > 0 ? SK[1] : SK[2], 8020 + s); shp(ctx, [[s * 6 + sw - 2, -4], [s * 6 + sw + 10, -2], [s * 6 + sw + 12, 2], [s * 6 + sw - 4, 2]], '#1a100c', { seed: 8022 + s, lw: 1.6 }); }
  // a long stitched leather apron, tattered and dark with old blood
  const hm = (i) => Math.sin(t * 4 + i * 1.7) * (walk ? 4 : 2);
  gfill(ctx, [[-16, -66], [14, -68], [20, -30], [22, -8 + hm(0)], [10, -12], [2, -4 + hm(1)], [-8, -12], [-20, -6 + hm(2)], [-18, -34]], ['#5a3a2a', '#3a2418', '#120804'], 0, -68, 0, -4, { seed: 8030, lw: 3 });
  for (let i = 0; i < 3; i++) line(ctx, [[-12, -56 + i * 14], [14, -58 + i * 14]], 1.2, '#1a0c06', 8031 + i, 0.4);
  if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.6; cel(ctx, ePts(4, -36, 7, 9, 8), '#6a0a0a', '#3a0404', { seed: 8034, smooth: true, lw: 0 }); ctx.restore(); }
  // a gaunt torso with jutting ribs and a spine-ridge
  gfill(ctx, [[-14, -98], [12, -100], [18, -80], [14, -64], [-14, -64], [-18, -80]], SK, 0, -100, 0, -64, { seed: 8035, lw: 3, rim: fire ? 'rgba(255,200,120,0.7)' : 'rgba(255,190,170,0.45)' });
  for (let i = 0; i < 3; i++) line(ctx, [[-10, -92 + i * 7], [12, -94 + i * 7]], 1.4, SK[2], 8036 + i, 0.3);
  for (let i = 0; i < 4; i++) shp(ctx, [[-16, -96 + i * 8], [-16, -90 + i * 8], [-24, -95 + i * 8]], '#e8dcc4', { seed: 8040 + i, lw: 1.2, j: 0.1 });
  if (fire) cracks(ctx, [[[-6, -94], [0, -84], [-4, -72]], [[6, -90], [10, -78]]], t, 8044);
  // a long narrow head, swept-back horns, a lipless grin and a blindfold of stitched hide
  ctx.save(); ctx.translate(6, -112);
  horn(ctx, -6, -8, 0.9, -2.8, '#e8dcc4', '#7a6a50', 8050); horn(ctx, 2, -10, 0.75, -2.5, '#e8dcc4', '#7a6a50', 8051);
  gfill(ctx, [[-10, 10], [-12, -6], [-4, -14], [8, -14], [16, -6], [18, 6], [12, 14], [0, 16]], SK, 0, -14, 0, 16, { seed: 8052, smooth: true, lw: 2.6 });
  cel(ctx, [[-12, -6], [18, -6], [18, 0], [-12, 1]], '#3a2418', '#1a0c06', { seed: 8053, lw: 1.6, j: 0.1 });
  for (let k = 0; k < 4; k++) line(ctx, [[-6 + k * 6, -7], [-5 + k * 6, 2]], 1, '#c8b89a', 8054 + k, 0);
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 10, -3, 10, fire ? 'rgba(255,170,60,0.8)' : 'rgba(255,60,40,0.7)'); ctx.restore(); }
  const o = pose === 'windup' || pose === 'lunge' ? 4 : 1;
  shp(ctx, [[2, 6], [18, 5], [16, 9 + o], [3, 10 + o]], '#1a0204', { seed: 8058, lw: 1.4 });
  for (let k = 0; k < 4; k++) shp(ctx, [[3 + k * 3.6, 5.6], [5.6 + k * 3.6, 5.6], [4.3 + k * 3.6, 8.6]], '#efe6d2', { seed: 8059 + k, lw: 0.5, j: 0 });
  if (fire && !ART.flash) for (let k = 0; k < 4; k++) { const fx = -8 + k * 6, fh = 10 + Math.sin(t * 20 + k * 2) * 4; ctx.save(); ctx.globalCompositeOperation = 'lighter'; shp(ctx, [[fx - 3, -12], [fx + 3, -12], [fx, -12 - fh]], 'rgba(255,150,50,0.85)', { seed: 8063 + k, lw: 0, j: 0.2 }); ctx.restore(); }
  ctx.restore();
  hook(front, 6, -92, 8070);
  ART.flash = false; ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, X, b.y - 40, t);
}

// ---------- BARON MALGRATH: a winged horned lord of the first breach ----------
function drawBlackSwan(ctx, b) {
  const f = b.face, t = b.t, dive = b.state === 'dive' || b.state === 'diveWind', hymn = b.state === 'hymn' || b.state === 'intro';
  const flap = dive ? 0 : Math.sin(t * 5), C1 = ['#b83a22', '#6a1a0e', '#200604'];
  aura(ctx, b.x, b.y, 280, 'rgba(255,80,40,0.3)'); aura(ctx, b.x, b.y - 40, 130, 'rgba(255,40,30,0.2)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1); if (dive) ctx.rotate(0.35);
  ART.flash = b.flash > 0;
  ctx.save(); ctx.translate(-14, -50); batWing(ctx, dive ? 0.5 : -0.1 + flap * 0.35, flap, 9100, t, undefined, 1.25); ctx.restore();
  // a barbed tail
  const tl = [[-40, 30], [-80, 50 + Math.sin(t * 3) * 10], [-120, 40 + Math.sin(t * 3 + 1) * 16], [-150, 54 + Math.sin(t * 3 + 2) * 18]];
  limb(ctx, tl, 12, C1[1], 9105); const [tx, ty] = tl[3]; shp(ctx, [[tx, ty - 8], [tx - 22, ty], [tx, ty + 8]], '#e8dcc4', { seed: 9106, lw: 2, j: 0.1 });
  // hooved legs drawn up beneath the body
  for (const s of [-1, 1]) { limb(ctx, [[s * 16, 20], [s * 22 + 10, 48], [s * 14 + (dive ? 18 : 4), 66]], 13, s > 0 ? C1[1] : C1[2], 9110 + s); cel(ctx, ePts(s * 14 + (dive ? 18 : 4), 70, 9, 6, 8), '#1a0c08', '#000', { seed: 9112 + s, smooth: true, lw: 2 }); }
  // a barrel chest of red hide under black iron plate
  gfill(ctx, [[-50, 30], [-60, -20], [-40, -70], [20, -84], [60, -60], [64, -10], [50, 34], [0, 46]], C1, 0, -84, 0, 46, { seed: 9120, smooth: true, lw: 5, rim: 'rgba(255,170,120,0.55)', rdx: -4, rdy: 4, rw: 6 });
  gfill(ctx, [[-30, -40], [36, -52], [48, -20], [32, 20], [-24, 24], [-40, -4]], ['#5a5458', '#2e2a2e', '#0c0a0c'], 0, -52, 0, 24, { seed: 9121, lw: 4, rim: 'rgba(255,255,255,0.35)', rdx: -3 });
  for (let i = 0; i < 3; i++) shp(ctx, [[-22 + i * 22, -44 - i * 3], [-14 + i * 22, -46 - i * 3], [-20 + i * 22, -60 - i * 3]], '#e8dcc4', { seed: 9122 + i, lw: 1.8, j: 0.1 });
  cracks(ctx, [[[-36, 10], [-26, 20], [-34, 30]], [[40, -2], [46, 14]]], t, 9125);
  for (let i = 0; i < 3; i++) chainLine(ctx, -26 + i * 22, 22, -30 + i * 22 + Math.sin(t * 2 + i) * 6, 56, 12, 9128 + i, '#6b6b73');
  // the great arms: one clenched, one raised when it calls fire
  for (const s of [-1, 1]) { const up = hymn && s > 0; ctx.save(); ctx.translate(s * 34 + 10, -60); ctx.rotate(up ? -2.2 + Math.sin(t * 6) * 0.1 : dive ? 0.4 : 1.0 + Math.sin(t * 2 + s) * 0.08);
    limb(ctx, [[0, 0], [24, 4], [46, 0]], 16, s > 0 ? C1[1] : C1[2], 9132 + s); cel(ctx, ePts(52, 0, 11, 10, 9), C1[1], C1[2], { seed: 9134 + s, smooth: true, lw: 2.6 });
    for (let k = 0; k < 3; k++) shp(ctx, [[58, -6 + k * 6], [58, -2 + k * 6], [70, -4 + k * 6]], '#efe6d2', { seed: 9136 + k + s, lw: 1.2, j: 0.1 });
    if (up) ember(ctx, 56, 0, 5, t, 1.4); ctx.restore(); }
  // the head: a bull-wide skull under a crown of iron spikes
  ctx.save(); ctx.translate(54, -104);
  demonHead(ctx, 1.7, 9140, { open: hymn ? 6 + Math.sin(t * 10) * 3 : dive ? 4 : 0, eye: '#ff3a1a' });
  for (let i = 0; i < 5; i++) { const x = -26 + i * 11; shp(ctx, [[x - 4, -40], [x + 4, -40], [x, -60 - (i === 2 ? 12 : i % 2 ? 2 : 6)]], '#2a2428', { seed: 9155 + i, lw: 2.2, j: 0.1 }); }
  metal(ctx, [[-30, -36], [28, -40], [30, -48], [-30, -44]], 9154, -48, -36, { cols: ['#6a6070', '#3a3440', '#141018'] });
  ctx.restore();
  ctx.save(); ctx.translate(-4, -54); batWing(ctx, dive ? 0.55 : flap * 0.4, flap, 9160, t, ['#7a3a32', '#3e1a1a', '#120606'], 1.3); ctx.restore();
  if (hymn && !ART.flash) for (let i = 0; i < 3; i++) { const r = ((t * 80 + i * 40) % 120); ctx.save(); ctx.globalAlpha = 1 - r / 120; ctx.beginPath(); ctx.arc(110, -104, r * 0.6, -0.6, 0.6); ctx.lineWidth = 4; ctx.strokeStyle = '#ff8a3a'; ctx.stroke(); ctx.restore(); }
  ART.flash = false; ctx.restore();
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - 80, t);
}

// ---------- PROPHET XUL: a towering many-eyed demon priest (and his echo) ----------
function drawHeron(ctx, b) {
  const f = b.face, t = b.t, st = b.state, shade = !!b.shade;
  const casting = st === 'hex' || st === 'pillars' || st === 'summon' || st === 'intro';
  const al = (b.alpha === undefined ? 1 : b.alpha) * (shade ? 0.72 + Math.sin(t * 7) * 0.1 : 1);
  if (al <= 0.01) return;
  const X = b.x + b.w / 2, Y = b.y + b.h, walk = Math.abs(b.vx) > 10, wp = (b.walkPh || 0);
  const V = shade ? ['#7aa8d8', '#3a5a9a', '#0a163a'] : ['#3a5a3a', '#1e3220', '#081008'], EYE = shade ? '#9ad8ff' : '#9aff6a';
  ctx.save(); ctx.globalAlpha = al;
  bossShadow(ctx, X, b.A.floorY - 2, 80, 0.45);
  aura(ctx, X, Y - 160, 240, shade ? 'rgba(110,170,255,0.42)' : 'rgba(110,230,90,0.28)');
  if (casting && !ART.flash) {
    ctx.save(); ctx.translate(X, b.A.floorY - 4); ctx.scale(1, 0.25); ctx.rotate(t * 1.5); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 5; ctx.strokeStyle = shade ? 'rgba(140,200,255,0.8)' : 'rgba(150,255,110,0.8)';
    ctx.beginPath(); ctx.arc(0, 0, 130, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate((i / 8) * TAU); drawSigil(ctx, 113, 0, 0.7, shade ? 'rgba(170,220,255,0.9)' : 'rgba(170,255,140,0.9)', 3); ctx.restore(); }
    ctx.restore();
  }
  ctx.save(); ctx.translate(X, Y); ctx.scale(f, 1);
  ART.flash = b.flash > 0;
  const bob = walk ? -Math.abs(Math.sin(wp)) * 4 : Math.sin(t * 1.8) * 2;
  // long digitigrade legs
  for (const s of [-1, 1]) { const sw = walk ? Math.sin(wp + (s > 0 ? 0 : Math.PI)) * 16 : 0; limb(ctx, [[s * 12, -120], [s * 16 + 18 + sw * 0.4, -62], [s * 10 + sw - 6, -26], [s * 12 + sw, 0]], 11, s > 0 ? '#4a3a3a' : '#2a1e20', 9010 + s); for (const a of [-0.2, 0.3]) line(ctx, [[s * 12 + sw, 0], [s * 12 + sw + 14 * Math.cos(a), -2 + 4 * Math.sin(a)]], 3, '#e8dcc4', 9012 + s, 0.1); }
  // a split robe of rotting green hung with bone charms
  const hm = (i) => Math.sin(t * 3 + i * 1.5) * (walk ? 6 : 3);
  gfill(ctx, [[-40, -220 + bob], [36, -224 + bob], [54, -150], [62, -96 + hm(0)], [40, -104], [30, -88 + hm(1)], [-28, -88 + hm(2)], [-44, -100], [-60, -92 + hm(3)], [-52, -150]], V, 0, -224, 0, -88, { seed: 9020, lw: 4.5, rim: shade ? 'rgba(200,230,255,0.6)' : 'rgba(200,255,170,0.35)', rdx: -3 });
  cel(ctx, [[-8, -220 + bob], [10, -222 + bob], [14, -90], [-12, -90]], '#3a1a14', '#1a0806', { seed: 9021, lw: 3 });
  for (let i = 0; i < 5; i++) { const y = -200 + i * 22 + bob; circ(ctx, 1, y, 3.6, '#e8dcc4', 1.4); }
  for (let i = 0; i < 4; i++) { const x = -34 + i * 22, y = -150 + (i % 2) * 10; line(ctx, [[x, y], [x + 2, y + 18 + Math.sin(t * 3 + i) * 3]], 1.4, '#8a7a5a', 9025 + i, 0.2); cel(ctx, ePts(x + 2, y + 22, 4, 5, 7), '#e8dcc4', '#a89878', { seed: 9026 + i, smooth: true, lw: 1.4 }); }
  // the staff: a long spine of vertebrae crowned with an eye in a cage of horns
  const sa = casting ? -0.3 + Math.sin(t * 8) * 0.05 : 0.08;
  ctx.save(); ctx.translate(40, -170 + bob); ctx.rotate(sa);
  for (let k = 0; k < 12; k++) cel(ctx, ePts(0, -60 + k * 16, 5, 7, 7), '#e8dcc4', '#9a8e72', { seed: 9030 + k, smooth: true, lw: 1.8 });
  for (const s of [-1, 1]) horn(ctx, s * 4, -70, 0.9, s > 0 ? -1.0 : -2.2, '#e8dcc4', '#7a6a50', 9045 + s);
  cel(ctx, ePts(0, -84, 11, 11, 10), '#f0ead8', '#9a9070', { seed: 9047, smooth: true, lw: 2.6 }); eyeGlow(ctx, 2, -84, casting ? 7 : 5, EYE, '#ffffff');
  if (casting && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -84, 60, shade ? 'rgba(140,200,255,0.5)' : 'rgba(150,255,110,0.5)'); ctx.restore(); }
  ctx.restore();
  limb(ctx, [[20, -210 + bob], [36, -190 + bob], [40, -172 + bob]], 12, V[1], 9048);
  // shoulders and the head: a long hooded skull split down the middle into a crown of eyes
  for (const s of [-1, 1]) cel(ctx, [[s * 44, -214 + bob], [s * 22, -232 + bob], [s * 6, -224 + bob], [s * 30, -198 + bob]], '#e8dcc4', '#9a8e72', { seed: 9050 + s, lw: 3, j: 0.3 });
  ctx.save(); ctx.translate(6, -252 + bob);
  gfill(ctx, [[-30, 26], [-34, -14], [-18, -44], [16, -46], [32, -16], [30, 24], [0, 34]], V, 0, -46, 0, 34, { seed: 9060, smooth: true, lw: 4, rim: 'rgba(255,255,255,0.25)' }); // hood
  gfill(ctx, [[-16, 20], [-18, -10], [-6, -30], [10, -30], [20, -10], [20, 18], [2, 28]], ['#efe6d2', '#c8b89a', '#5a4a30'], 0, -30, 0, 28, { seed: 9061, smooth: true, lw: 3 });
  line(ctx, [[2, -30], [0, -8], [4, 10], [2, 28]], 3, INK, 9062, 0.2);
  for (const [ex, ey, er] of [[-6, -14, 3.6], [10, -16, 3.6], [-8, -2, 2.6], [12, -2, 2.6], [2, -22, 3], [-2, 6, 2.2], [8, 8, 2.2]]) { cel(ctx, ePts(ex, ey, er + 1.6, er + 1.2, 8), '#0a0404', '#000', { seed: 9063 + ex * 3 + ey, smooth: true, lw: 1.4 }); eyeGlow(ctx, ex, ey, er * 0.7, EYE, '#ffffff'); }
  shp(ctx, [[-8, 16], [12, 16], [10, 24], [-6, 24]], '#1a0204', { seed: 9070, lw: 1.6 });
  for (let k = 0; k < 4; k++) shp(ctx, [[-6 + k * 4.5, 16.5], [-3 + k * 4.5, 16.5], [-4.5 + k * 4.5, 20]], '#efe6d2', { seed: 9071 + k, lw: 0.5, j: 0 });
  for (const s of [-1, 1]) horn(ctx, s * 14, -36, 1.0, s > 0 ? -1.1 : -2.1, '#e8dcc4', '#7a6a50', 9075 + s);
  ctx.restore();
  ART.flash = false; ctx.restore(); ctx.restore();
  if (st === 'stagger') stunStars(ctx, X, b.y - 30, t);
}

// ---------- THE HOLLOW COLOSSUS: a vast iron war-mask, hollow inside, with two gauntleted hands ----------
function drawGodGander(ctx, b) {
  const t = b.t, F = b.face || 1;
  ART.flash = b.flash > 0;
  if (!ART.flash) { ctx.save(); for (let i = 0; i < 7; i++) { const k = (t * 0.6 + i / 7) % 1, x = b.x + Math.sin(i * 2.4 + t) * 90, y = b.y + 80 + k * 260; ctx.globalAlpha = 0.5 * (1 - k); circ(ctx, x, y, 30 + k * 40, '#1a0604', 0); } ctx.restore(); }
  aura(ctx, b.x, b.y, 380, 'rgba(255,120,40,0.28)'); aura(ctx, b.x, b.y + 20, 200, 'rgba(255,60,20,0.3)');
  // a ring of chained blades hanging behind
  ctx.save(); ctx.translate(b.x, b.y - 100); ctx.rotate(Math.sin(t * 0.5) * 0.06);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.3; if (Math.sin(a) > 0.1) continue; ctx.save(); ctx.translate(Math.cos(a) * 200, Math.sin(a) * 70); ctx.rotate(a + Math.PI / 2); cel(ctx, [[-8, 0], [8, 0], [4, 50], [0, 62], [-4, 50]], '#9a9690', '#3a3836', { seed: 1430 + i, lw: 3, j: 0.2 }); ctx.restore(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 196, 66, 0, Math.PI, TAU); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#5a5458'; ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(F, 1);
  for (const s of [-1, 1]) horn(ctx, s * 70, -80, 4.2, s > 0 ? -1.0 : -2.15, '#e8dcc4', '#7a6a50', 1438 + s);
  const mask = [[-110, 30], [-120, -30], [-100, -80], [-50, -108], [50, -108], [100, -80], [120, -30], [110, 30], [80, 70], [40, 96], [-40, 96], [-80, 70]];
  gfill(ctx, mask, ['#8a847e', '#5a544e', '#2a2624', '#0e0c0a'], -40, -108, 20, 96, { seed: 1440, smooth: true, lw: 6, rim: 'rgba(255,200,160,0.6)', rdx: -5, rdy: 5, rw: 8 });
  // the broken cheek: a window into the burning hollow behind
  ctx.save(); pathPts(ctx, mask, 1440, 0.7, true); ctx.clip();
  const hole = [[-112, -6], [-84, -40], [-56, -30], [-60, 0], [-34, 22], [-62, 52], [-104, 58]];
  pathPts(ctx, hole, 1441, 1, false); ctx.fillStyle = colr('#1a0402'); ctx.fill();
  if (!ART.flash) { ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const sx = -100 + Math.abs(hash(i)) * 70, sy = -30 + ((Math.abs(hash(i + 9)) * 90 - t * 30) % 90 + 90) % 90; circ(ctx, sx, sy, 2 + (i % 3), `rgba(255,${120 + i * 10},40,0.8)`, 0); } glow(ctx, -76, 10, 60, 'rgba(255,90,30,0.5)'); ctx.restore(); }
  pathPts(ctx, hole, 1441, 1, false); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  for (const [x0, y0] of [[-70, -90], [70, -90], [-90, 40], [90, 40]]) rivet(ctx, x0, y0, 5);
  line(ctx, [[-60, -100], [0, -74], [60, -100]], 6, INK, 1442, 0.3); // the brow plate
  cracks(ctx, [[[10, -104], [18, -70], [4, -48]], [[70, 58], [56, 40], [66, 22]]], t, 1444);
  // the jaw-grille that drops open for the beam
  const open = b.beam ? (b.beam.fired ? 1 : clamp(b.beam.t / b.beam.charge, 0, 1) * 0.6) : 0.05;
  cel(ctx, [[-50, 54], [60, 54], [56, 66 + open * 40], [-46, 66 + open * 40]], '#1a0402', '#000', { seed: 1450, lw: 4 });
  for (let i = 0; i < 7; i++) line(ctx, [[-42 + i * 15, 52], [-42 + i * 15, 66 + open * 40]], 4, '#5a5458', 1451 + i, 0.1);
  if (open > 0.2 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 4, 70 + open * 20, 50 + open * 60, 'rgba(255,140,50,0.6)'); ctx.restore(); }
  // the eye: where the beam is born (at x+40, y-10 in world space)
  const ex = 40, ey = -10, ch = b.beam ? clamp(b.beam.t / b.beam.charge, 0, 1) : 0;
  cel(ctx, [[ex - 34, ey - 18], [ex + 34, ey - 22], [ex + 30, ey + 14], [ex - 30, ey + 16]], '#0a0202', '#000', { seed: 1455, lw: 5 });
  cel(ctx, [[-ex - 34, ey - 22], [-ex + 34, ey - 18], [-ex + 30, ey + 16], [-ex - 30, ey + 14]], '#0a0202', '#000', { seed: 1458, lw: 5 });
  eyeGlow(ctx, ex, ey, 11 + Math.sin(t * 5) * 2 + ch * 8, b.beam ? '#ffffff' : '#ff6a1a', '#ffffff');
  eyeGlow(ctx, -ex, ey, 8, '#ff6a1a', '#fff0c0');
  if (ch > 0 && !ART.flash) aura(ctx, ex, ey, 60 + ch * 120, 'rgba(255,170,90,0.7)');
  ctx.restore();
  for (const h of b.hands) godHand(ctx, h, t);
  ART.flash = false;
  if (b.state === 'stagger') stunStars(ctx, b.x, b.y - 180, t);
}
function godHand(ctx, h, t) { // an iron gauntlet the size of a door
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.s, 1);
  const fist = h.state === 'slamDown' || h.state === 'rest' || h.state === 'slamUp', sweep = h.state === 'sweep' || h.state === 'sweepSet';
  aura(ctx, 0, 0, 130, 'rgba(255,120,40,0.22)');
  if (sweep) ctx.rotate(-h.s * 0.4);
  ctx.scale(1.3, 1.3);
  if (!ART.flash) for (let i = 0; i < 6; i++) { const k = i / 6; ctx.save(); ctx.globalAlpha = 0.8 - k * 0.7; circ(ctx, Math.sin(t * 3 + i) * 6, -60 - i * 16, 30 - k * 18, i % 2 ? '#2a0a06' : '#1a0604', 0); ctx.restore(); }
  gfill(ctx, [[-36, -52], [36, -52], [40, -30], [-40, -30]], ['#8a847e', '#4a4440', '#1a1614'], 0, -52, 0, -30, { seed: 1401, lw: 3.6 });
  for (let i = 0; i < 5; i++) rivet(ctx, -28 + i * 14, -41, 2.6);
  for (let i = 0; i < 4; i++) {
    const x = -27 + i * 18, L = fist ? 20 : 44 - Math.abs(i - 1.5) * 6;
    gfill(ctx, [[x - 8, -30], [x + 8, -30], [x + 7, -30 + L], [x, -30 + L + 10], [x - 7, -30 + L]], ['#7a746e', '#3e3a36', '#141210'], 0, -30, 0, -30 + L, { seed: 1410 + i, lw: 3 });
    line(ctx, [[x - 7, -30 + L * 0.5], [x + 7, -30 + L * 0.5]], 2.4, INK, 1415 + i, 0.1);
    shp(ctx, [[x - 4, -30 + L + 6], [x + 4, -30 + L + 6], [x, -30 + L + 18]], '#efe6d2', { seed: 1420 + i, lw: 1.6, j: 0.1 });
  }
  gfill(ctx, [[-40, -30], [40, -30], [36, fist ? -4 : 0], [-36, fist ? -4 : 0]], ['#6a645e', '#3a3632', '#141210'], 0, -30, 0, 0, { seed: 1425, lw: 3.4 });
  if (!ART.flash) cracks(ctx, [[[-20, -24], [-10, -14]], [[14, -26], [8, -12]]], t, 1426);
  ctx.restore();
}

// ---------- MOTHER CARRION: a bone-winged demon queen of the iron age ----------
function drawCorvina(ctx, b) {
  const f = b.face, t = b.t, st = b.state, swoop = st === 'swoop' || st === 'swoopWind';
  const flap = swoop ? 0 : Math.sin(t * 6), SK = ['#7a8a7a', '#4a5a4e', '#16201a'];
  aura(ctx, b.x, b.y, 250, 'rgba(160,255,120,0.18)');
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f, 1);
  if (st === 'swoop') ctx.rotate(0.4); else if (st === 'swoopWind') ctx.rotate(-0.2);
  ART.flash = b.flash > 0;
  ctx.save(); ctx.translate(-14, -60); batWing(ctx, swoop ? 0.6 : -0.15 + flap * 0.4, flap, 9200, t, ['#4a5a3a', '#26301e', '#0a0e06'], 1.1); ctx.restore();
  // a crown of thorns, haloed in sick green fire
  ctx.save(); ctx.translate(20, -118);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.2; shp(ctx, [[Math.cos(a - 0.1) * 40, Math.sin(a - 0.1) * 40], [Math.cos(a) * 58, Math.sin(a) * 58], [Math.cos(a + 0.1) * 40, Math.sin(a + 0.1) * 40]], '#2a2420', { seed: 9210 + i, lw: 2, j: 0.1 }); }
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#3a3430'; ctx.stroke();
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 90, 'rgba(150,255,110,0.25)'); }
  ctx.restore();
  // a long ragged shroud over a ribbed body
  const hm = (i) => Math.sin(t * 5 + i * 1.7) * (swoop ? 8 : 4);
  gfill(ctx, [[-30, -80], [26, -84], [40, -30], [46, 30 + hm(0)], [30, 22], [20, 40 + hm(1)], [4, 26], [-10, 42 + hm(2)], [-24, 24], [-40, 34 + hm(3)], [-44, -20]], ['#3a3a30', '#22221a', '#080806'], 0, -84, 0, 42, { seed: 9220, lw: 4, rim: 'rgba(200,255,170,0.3)' });
  gfill(ctx, [[-14, -80], [16, -82], [20, -30], [0, -14], [-18, -30]], SK, 0, -82, 0, -14, { seed: 9222, lw: 3 });
  for (let i = 0; i < 4; i++) line(ctx, [[-14, -72 + i * 11], [16, -74 + i * 11]], 2, '#e8dcc4', 9223 + i, 0.3);
  for (let i = 0; i < 3; i++) chainLine(ctx, -24 + i * 14, -60, -28 + i * 14, -10, 12, 9227 + i, '#6b6b73');
  // a long arm swinging a cage-lantern of trapped souls
  ctx.save(); ctx.translate(30, -50); ctx.rotate(swoop ? -0.6 : 0.5 + Math.sin(t * 2) * 0.1);
  limb(ctx, [[0, 0], [16, 4], [28, 2]], 9, SK[1], 9240);
  line(ctx, [[30, 2], [30, 18]], 1.6, '#6b6b73', 9241, 0);
  cel(ctx, [[22, 18], [38, 18], [36, 42], [24, 42]], '#3a3632', '#141210', { seed: 9242, lw: 2.4 }); ctx.fillStyle = ART.flash ? ART.flashCol : '#9aff6a'; ctx.fillRect(26, 22, 8, 16);
  for (let k = 0; k < 3; k++) line(ctx, [[25 + k * 4, 18], [25 + k * 4, 42]], 1.2, INK, 9243 + k, 0);
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 30, 30, 40, 'rgba(150,255,110,0.6)'); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  if (swoop) for (const s of [-1, 1]) { line(ctx, [[s * 10, 30], [s * 10 + 8, 56]], 5, colr(SK[2]), 9250 + s, 0.1); for (const a of [-0.3, 0.3, 0.9]) line(ctx, [[s * 10 + 8, 56], [s * 10 + 8 + Math.cos(a) * 14, 56 + Math.sin(a) * 14]], 2.6, '#e8dcc4', 9252 + s, 0.1); }
  // a hooded, eyeless skull-face with a lower jaw of long needle teeth
  ctx.save(); ctx.translate(18, -112);
  gfill(ctx, [[-36, 26], [-36, -10], [-20, -40], [10, -42], [30, -24], [26, 14], [-4, 30]], ['#3a3a30', '#22221a', '#080806'], 0, -42, 0, 30, { seed: 9260, lw: 4, rim: 'rgba(200,255,170,0.4)', rdx: -2 });
  gfill(ctx, [[-14, 12], [-16, -12], [-2, -28], [16, -26], [26, -10], [24, 10], [8, 18]], ['#efe6d2', '#c8b89a', '#5a4a30'], 0, -28, 0, 18, { seed: 9261, smooth: true, lw: 3 });
  for (const [ex, ey] of [[0, -10], [16, -10]]) { cel(ctx, ePts(ex, ey, 5, 6, 8), '#0a0404', '#000', { seed: 9262 + ex, smooth: true, lw: 1.6 }); eyeGlow(ctx, ex, ey, 2.4, '#9aff6a', '#f0ffe0'); }
  const o = swoop ? 8 : 3 + Math.sin(t * 4) * 2;
  shp(ctx, [[-4, 10], [24, 8], [22, 14 + o], [-2, 16 + o]], '#0a0204', { seed: 9265, lw: 2 });
  for (let k = 0; k < 6; k++) shp(ctx, [[-2 + k * 4.4, 9], [0.5 + k * 4.4, 9], [-0.8 + k * 4.4, 16 + o * 0.8]], '#efe6d2', { seed: 9266 + k, lw: 0.5, j: 0 });
  ctx.restore();
  ctx.save(); ctx.translate(-10, -56); batWing(ctx, swoop ? 0.62 : flap * 0.45, flap, 9270, t, ['#5a6a4a', '#2e3a24', '#0e1208'], 1.15); ctx.restore();
  ART.flash = false; ctx.restore();
  if (st === 'stagger') stunStars(ctx, b.x, b.y - 140, t);
}

// ---------- THE THOUSAND-MAW: serpent heads bursting from the floor ----------
function drawHydraHead(ctx, b, h, t) {
  const fl = b.A.floorY, flash = b.flash > 0 || h.hitT > 0;
  if (h.st === 'rear' && !ART.flash) {
    const a = 0.4 + Math.sin(t * 30) * 0.25;
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(h.tx, fl - 3, 70, 13, 0, 0, TAU); ctx.fillStyle = 'rgba(255,40,30,0.35)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4a2a'; ctx.stroke();
    ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, fl - 10); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.fillStyle = '#0a0406'; ctx.beginPath(); ctx.ellipse(h.bx, fl + 2, 64, 15, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, h.bx, fl, 90, 'rgba(255,170,60,0.35)'); ctx.restore();
  for (let k = 0; k < 6; k++) { const x = h.bx - 60 + k * 24; cel(ctx, [[x - 10, fl + 4], [x + 2, fl - 10 - (k % 2) * 10], [x + 12, fl + 4]], '#5a4a44', '#2a2024', { seed: 7000 + k + h.i * 10, lw: 2.4, j: 0.6 }); }
  const x0 = h.bx, y0 = fl + 30, c1x = h.bx, c1y = fl - 160, c2x = h.x + (h.bx - h.x) * 0.2, c2y = h.y + 150, N = 14, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([v * v * v * x0 + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * h.x, v * v * v * y0 + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * h.y]); }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stroke = (w, c) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
  stroke(64, INK); stroke(56, flash ? '#ffffff' : '#5a1a14'); stroke(36, flash ? '#ffffff' : '#8a2a1a'); stroke(12, flash ? '#ffffff' : 'rgba(255,150,80,0.3)');
  ctx.restore();
  for (let i = 1; i < N; i++) { // plated segments, a row of back-spines, glowing seams
    const [x, y] = pts[i], [nx, ny] = pts[Math.min(N, i + 1)], a = Math.atan2(ny - y, nx - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, 0, 4, 27, 0, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    if (!flash) { ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,${120 + (i % 3) * 30},40,0.8)`; ctx.stroke(); }
    shp(ctx, [[-6, -24], [6, -24], [-2, -42 - (i % 2) * 6]], '#e8dcc4', { seed: 7100 + i, lw: 2, j: 0.1 });
    ctx.restore();
  }
  const f = h.face || -1, tilt = h.st === 'rear' ? -0.45 : h.st === 'strike' || h.st === 'stuck' ? 0.7 : h.st === 'wail' ? -0.3 : Math.sin(t * 1.3 + h.ph) * 0.08;
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(f, 1); ctx.rotate(tilt); ctx.scale(1.6, 1.6);
  ART.flash = flash;
  const o = h.open * 16;
  for (const s of [-1, 1]) horn(ctx, -10 + s * 6, -18, 0.9, s > 0 ? -1.4 : -2.4, '#e8dcc4', '#7a6a50', 7200 + s + h.i * 7);
  // the upper jaw: a long armoured snout
  gfill(ctx, [[-30, 10], [-32, -12], [-14, -26], [20, -22], [60, -10], [80, -2], [74, 6], [24, 8]], ['#b84a2a', '#7a2214', '#2a0804'], 0, -26, 0, 10, { seed: 7210 + h.i, smooth: true, lw: 4, rim: 'rgba(255,190,140,0.7)', rdx: -3 });
  shp(ctx, [[20, 6], [78, 4], [74, 14 + o], [22, 18 + o]], '#2a0204', { seed: 7211, lw: 0 });
  for (let k = 0; k < 7; k++) { const x = 24 + k * 7.5; shp(ctx, [[x, 5], [x + 3, 5], [x + 1.5, 11]], '#efe6d2', { seed: 7212 + k, lw: 1, j: 0 }); shp(ctx, [[x + 2, 17 + o * (k / 7)], [x + 5, 17 + o * (k / 7)], [x + 3.5, 11 + o * (k / 7)]], '#efe6d2', { seed: 7219 + k, lw: 1, j: 0 }); }
  gfill(ctx, [[18, 16 + o * 0.2], [76, 12 + o], [70, 22 + o], [18, 26 + o * 0.4]], ['#8a2a1a', '#5a1a10', '#1a0604'], 0, 12, 0, 26 + o, { seed: 7226, lw: 3.4 }); // the lower jaw
  if (o > 4 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 50, 12 + o * 0.5, 20 + o, 'rgba(255,140,50,0.6)'); ctx.restore(); }
  for (const [ex, ey, er] of [[6, -10, 5], [-6, -14, 3.6], [18, -14, 3]]) { cel(ctx, ePts(ex, ey, er + 2, er + 1.6, 8), '#0a0404', '#000', { seed: 7230 + ex, smooth: true, lw: 1.6 }); eyeGlow(ctx, ex, ey, er * 0.8, h.glow > 0.3 ? '#ffffff' : '#ffb030', '#fff6d0'); }
  ART.flash = false; ctx.restore();
  if (h.st === 'stuck' && !ART.flash) stunStars(ctx, h.x, h.y - 60, t);
}

// ---------- THE HOLLOW CROWN: the demon at the bottom of everything ----------
function drawThrenody(ctx, b) {
  const t = b.t, X = b.bx, Y = b.by, fl = b.A.floorY, flash = b.flash > 0;
  if (b.state === 'beamCharge' && !ART.flash) { ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t * 30) * 0.2; ctx.fillStyle = 'rgba(255,100,40,0.35)'; ctx.fillRect(Math.min(b.beamFrom, b.beamTo), fl - 64, Math.abs(b.beamTo - b.beamFrom), 60); ctx.restore(); }
  // vast torn wings of black membrane behind
  ctx.save(); ctx.globalAlpha = 0.92;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(X + s * 100, Y - 60); ctx.scale(s * 2.6, 2.6); batWing(ctx, -0.2 + Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.8), 7500 + s, t, ['#3a1418', '#1a080a', '#050102']); ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y, 420, 'rgba(255,80,30,0.24)'); ctx.restore();
  for (const hd of b.hands) if (hd.st === 'rest') drawThrenodyHand(ctx, b, hd, t);
  ART.flash = flash;
  { // torso dissolving into the abyss
    const tp = [[-100, 340], [-130, 120], [-150, 20], [-120, -40], [-50, -80], [50, -80], [120, -40], [150, 20], [130, 120], [100, 340]].map(([x, y]) => [X + x, Y + y]);
    const g = ctx.createLinearGradient(0, Y - 80, 0, Y + 340); g.addColorStop(0, flash ? '#fff' : '#4a1a16'); g.addColorStop(0.45, flash ? '#fff' : '#22080a'); g.addColorStop(1, 'rgba(10,2,2,0)');
    ctx.beginPath(); tp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); tp.slice(1, -1).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255,150,100,0.5)'; ctx.stroke();
  }
  // a cage of iron ribs bolted over the chest
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = Y + 10 + i * 34; line(ctx, [[X + s * 10, y], [X + s * 70, y + 8], [X + s * 96, y + 34]], 6, '#5a5458', 7610 + i + s * 5, 0.3); }
  line(ctx, [[X, Y - 30], [X, Y + 170]], 9, '#5a5458', 7620, 0.2);
  // three screaming mouths in the chest
  b.mouths.forEach((o, i) => {
    const mx = X + (i - 1) * 54, my = Y + 70 + (i === 1 ? 30 : 0), h = 6 + o * 22;
    cel(ctx, ePts(mx, my, 20, h, 10), '#3a0404', '#1a0000', { seed: 7630 + i, smooth: true, lw: 3.4 });
    for (let k = 0; k < 4; k++) shp(ctx, [[mx - 14 + k * 8, my - h + 2], [mx - 10 + k * 8, my - h + 2], [mx - 12 + k * 8, my - h + 10]], '#f0e6d0', { seed: 7640 + k, lw: 1, j: 0 });
    if (o > 0.5 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, 60, 'rgba(255,120,50,0.6)'); ctx.restore(); }
  });
  limb(ctx, [[X, Y - 60], [X + 16, Y - 110], [X + 10, Y - 150]], 46, flash ? '#fff' : '#2a0c0a', 7650);
  // the head: a colossal horned skull wearing a hollow iron crown
  ctx.save(); ctx.translate(X + 10, Y - 180);
  for (const s of [-1, 1]) horn(ctx, s * 40, -40, 3.4, s > 0 ? -0.9 : -2.25, '#e8dcc4', '#7a6a50', 7655 + s);
  gfill(ctx, [[-62, 30], [-70, -10], [-46, -54], [0, -62], [46, -54], [70, -10], [62, 30], [30, 56], [-30, 56]], ['#5a2a24', '#2a0e0c', '#0a0202'], 0, -62, 0, 56, { seed: 7660, smooth: true, lw: 5, rim: 'rgba(255,170,130,0.7)', rdx: -4 });
  gfill(ctx, [[-40, 34], [40, 34], [34, 60 + (b.state === 'beam' ? 12 : 0)], [-34, 60 + (b.state === 'beam' ? 12 : 0)]], ['#3a1a14', '#1a0604', '#000'], 0, 34, 0, 72, { seed: 7661, lw: 4 });
  for (let k = 0; k < 7; k++) shp(ctx, [[-32 + k * 10, 34], [-26 + k * 10, 34], [-29 + k * 10, 46]], '#efe6d2', { seed: 7662 + k, lw: 1.2, j: 0 });
  const cg = `rgba(255,170,90,${0.5 + b.crack * 0.25})`;
  line(ctx, [[-30, -50], [-14, -24], [-24, 4], [-8, 28]], 2.4 + b.crack, cg, 7670, 0.2);
  if (b.crack > 0.5) line(ctx, [[20, -54], [10, -28], [26, -4], [16, 30]], 3, cg, 7671, 0.2);
  if (b.crack > 1.2) line(ctx, [[-56, 0], [-20, 10], [10, -6], [50, 4]], 3.4, cg, 7672, 0.2);
  for (const [ex, ey] of [[-24, -12], [24, -12]]) { cel(ctx, [[ex - 16, ey - 6], [ex + 14, ey - 10], [ex + 12, ey + 10], [ex - 14, ey + 8]], '#000', '#000', { seed: 7675 + ex, lw: 3 }); eyeGlow(ctx, ex, ey, 7, b.state === 'beamCharge' || b.state === 'beam' ? '#ffffff' : '#ff4a1a', '#fff0c0'); }
  if (b.state === 'beam' && b.beamX != null && !ART.flash) {
    ctx.restore(); ctx.save();
    const ex = X + 10, ey = Y - 190;
    for (const [w, c] of [[30, 'rgba(255,100,40,0.35)'], [14, '#ffb070'], [5, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(b.beamX, fl - 4); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.beamX, fl - 10, 90, 'rgba(255,150,80,0.7)');
    ctx.restore(); ctx.save(); ctx.translate(X + 10, Y - 180);
  }
  // the hollow crown: a ring of black iron spikes, cracking as it weakens
  ctx.save(); ctx.translate(0, -70); ctx.rotate(Math.sin(t * 0.7) * 0.04);
  const gap = b.crack * 0.3;
  metal(ctx, [[-70, 6], [70, 6], [64, -10], [-64, -10]], 7680, -10, 6, { cols: ['#6a6468', '#3a3438', '#141012'] });
  for (let i = 0; i < 7; i++) { const x = -60 + i * 20, hh = 34 + (i === 3 ? 26 : i % 2 ? 4 : 16) - (i < 2 ? gap * 30 : 0); shp(ctx, [[x - 7, -8], [x + 7, -8], [x, -8 - hh]], '#3a3438', { seed: 7681 + i, lw: 3, j: 0.1 }); if (i % 2 === 0) circ(ctx, x, -2, 4, '#ff3a1a', 1.6); }
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -20, 140, 'rgba(255,90,40,0.22)'); }
  ctx.restore();
  ctx.restore();
  ART.flash = false;
  for (const hd of b.hands) if (hd.st !== 'rest') drawThrenodyHand(ctx, b, hd, t);
  if (b.state === 'stagger') stunStars(ctx, X, Y - 280, t);
}
// recolour the Hollow Crown's hands from violet glass to scorched bone and ember
(function () {
  const H0 = drawThrenodyHand;
  drawThrenodyHand = function (ctx, b, hd, t) { ctx.save(); ctx.filter = ART.flash ? 'none' : 'hue-rotate(110deg) saturate(1.2)'; H0(ctx, b, hd, t); ctx.restore(); };
})();

// ---------- THE GORGE-MOTHER: Mor'Krumb's dough becomes a mound of swollen flesh ----------
(function () {
  const K0 = drawBoss;
  drawBoss = function (ctx, b) { ctx.save(); if (!ART.flash && !(b.flash > 0)) ctx.filter = 'hue-rotate(-35deg) saturate(1.5) brightness(0.8)'; K0(ctx, b); ctx.restore(); };
})();
// ---------- the Siege-Strider: the walker's pilot becomes a horned demon in the porthole ----------
(function () {
  const W0 = drawWalker;
  drawWalker = function (ctx, b) {
    W0(ctx, b);
    // paint over the porthole with the new pilot (same anchor as the original: (8,-176) in walker space)
    const t = b.t, mk2 = !!b.mk2, f = b.face, X = b.x + b.w / 2, Y = b.y + b.h;
    const mv = Math.abs(b.vx) > 10, bob = mv ? Math.abs(Math.sin(b.walkPh || 0)) * -6 : Math.sin(t * 3) * 1.5;
    ctx.save(); ctx.translate(X, Y); ctx.scale(f, 1);
    const cx0 = 8, cy0 = -176 + bob;
    ctx.save(); ctx.beginPath(); ctx.arc(cx0, cy0, 25, 0, TAU); ctx.clip();
    ctx.fillStyle = '#2a0a06'; ctx.fillRect(cx0 - 30, cy0 - 30, 60, 60);
    ctx.translate(cx0 - 4, cy0 + 4); demonHead(ctx, 0.75, 845, { eye: '#ffd23a' });
    if (!ART.flash) { ctx.fillStyle = 'rgba(255,200,160,0.18)'; ctx.beginPath(); ctx.ellipse(-4, -14, 14, 6, -0.6, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx0, cy0, 28, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = mk2 ? '#8a2a1a' : '#5a5458'; ctx.stroke();
    ctx.restore();
  };
})();
