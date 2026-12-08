'use strict';
// Boss render pass: each boss is painted into an offscreen buffer at screen resolution, then
// composited with a thick ink outline, top-down lighting, a coloured rim light and a rage tint.
// Glows and ground shadows drawn during the pass are captured and replayed outside the outline.
const BFX = { a: null, b: null, sink: null };
function bfxCanvas(k, w, h) {
  let c = BFX[k];
  if (!c) { c = BFX[k] = document.createElement('canvas'); c.g = c.getContext('2d'); }
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  return c;
}
function bossBounds(b) {
  let r;
  try { r = b.box ? b.box() : null; } catch (e) { r = null; }
  if (!r) r = { x: b.x - (b.rx || 80), y: b.y - (b.ry || 80), w: (b.rx || 80) * 2, h: (b.ry || 80) * 2 };
  const k = typeof bossScale === 'function' ? bossScale(b) : null, s = k ? k.s : 1;
  return { cx: r.x + r.w / 2, cy: r.y + r.h / 2 - r.h * 0.3 * s, R: Math.max(r.w, r.h) * 0.7 * s + 170 };
}
function bossRim(b) {
  if (b.phase >= 2) return '#ff7a50';
  const c = b.col && b.col[0];
  return c || '#ffe2b0';
}
function renderBossFX(b, drawFn) {
  if (b.noFX || window.NOBFX || (typeof Opts !== 'undefined' && Opts.d && Opts.d.lowfx)) { drawFn(); return; }
  const T = ctx.getTransform(), px0 = Math.hypot(T.a, T.b);
  const { cx, cy, R } = bossBounds(b);
  const px = Math.min(px0 * 0.85, 1000 / (2 * R)), W = Math.ceil(2 * R * px);
  const A = bfxCanvas('a', W, W), B = bfxCanvas('b', W, W), ga = A.g, gb = B.g;
  // 1. paint the boss into A
  ga.setTransform(1, 0, 0, 1, 0, 0); ga.globalCompositeOperation = 'source-over'; ga.globalAlpha = 1; ga.filter = 'none'; ga.clearRect(0, 0, W + 2, W + 2);
  ga.setTransform(px, 0, 0, px, -(cx - R) * px, -(cy - R) * px);
  const old = ctx; ctx = ga; BFX.sink = [];
  try { drawFn(); } finally { ctx = old; }
  const sink = BFX.sink; BFX.sink = null;
  if (b.phase >= 2 && b.alive && b.alive() && Math.random() < 0.35 && b.box) { const r = b.box(); P({ kind: 'fire', x: r.x + Math.random() * r.w, y: r.y + Math.random() * r.h, vx: rand(-20, 20), vy: -rand(60, 160), life: rand(0.4, 0.8), size: rand(5, 9), drag: 1, add: true }); }
  ga.setTransform(1, 0, 0, 1, 0, 0);
  const o = Math.max(2, 3.2 * px);
  // 2. rim light: silhouette tinted, minus itself shifted down-right -> a lit crescent on the top-left edges
  gb.setTransform(1, 0, 0, 1, 0, 0); gb.globalCompositeOperation = 'source-over'; gb.globalAlpha = 1; gb.clearRect(0, 0, W + 2, W + 2);
  gb.drawImage(A, 0, 0); gb.globalCompositeOperation = 'source-in'; gb.fillStyle = bossRim(b); gb.fillRect(0, 0, W, W);
  gb.globalCompositeOperation = 'destination-out'; gb.drawImage(A, o * 1.4, o * 1.4);
  // 3. light and shade A in place: warm from above, cold dark below, then the rim on top
  ga.globalCompositeOperation = 'source-atop';
  const top = (cy - R) * px, gr = ga.createLinearGradient(0, 0, 0, W);
  gr.addColorStop(0, 'rgba(255,230,190,0.16)'); gr.addColorStop(0.45, 'rgba(255,230,190,0)'); gr.addColorStop(0.75, 'rgba(20,6,30,0.18)'); gr.addColorStop(1, 'rgba(10,2,16,0.45)');
  ga.fillStyle = gr; ga.fillRect(0, 0, W, W);
  if (b.phase >= 2 && !(b.flash > 0)) { ga.fillStyle = `rgba(255,40,20,${0.07 + 0.05 * Math.sin(G.time * 6)})`; ga.fillRect(0, 0, W, W); }
  ga.globalAlpha = 0.75; ga.drawImage(B, 0, 0); ga.globalAlpha = 1;
  if (b.flash > 0) { ga.fillStyle = 'rgba(255,255,255,0.55)'; ga.fillRect(0, 0, W, W); }
  ga.globalCompositeOperation = 'source-over';
  // 4. ink outline into B: the silhouette stamped around a ring, filled near-black
  gb.globalCompositeOperation = 'source-over'; gb.clearRect(0, 0, W + 2, W + 2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; gb.drawImage(A, Math.cos(a) * o, Math.sin(a) * o); }
  gb.globalCompositeOperation = 'source-in'; gb.fillStyle = '#0a0608'; gb.fillRect(0, 0, W, W); gb.globalCompositeOperation = 'source-over';
  // 5. composite onto the screen
  const sx = T.a * (cx - R) + T.c * (cy - R) + T.e, sy = T.b * (cx - R) + T.d * (cy - R) + T.f, sw = W * (px0 / px);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const s of sink) if (s.shadow) { ctx.fillStyle = `rgba(0,0,0,${s.a})`; ctx.beginPath(); ctx.ellipse(sx + s.x * (px0 / px), sy + s.y * (px0 / px), s.r * (px0 / px), s.r * 0.16 * (px0 / px), 0, 0, TAU); ctx.fill(); }
  const big = (s) => s.r / px > 90;
  const replay = (s) => {
    ctx.globalCompositeOperation = s.op; const x = sx + s.x * (px0 / px), y = sy + s.y * (px0 / px), r = s.r * (px0 / px);
    if (r > 2) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, s.c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = Math.min(1, s.a); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = 'source-over';
  };
  for (const s of sink) if (!s.shadow && big(s)) replay(s);
  ctx.drawImage(B, 0, 0, W, W, sx, sy, sw, sw);
  ctx.drawImage(A, 0, 0, W, W, sx, sy, sw, sw);
  for (const s of sink) if (!s.shadow && !big(s)) replay(s);
  ctx.restore();
}
// called by glow()/bossShadow() while a boss is being painted offscreen
function bfxCapture(kind, x, y, r, c, a) {
  const m = ctx.getTransform(), k = Math.hypot(m.a, m.b);
  BFX.sink.push({ shadow: kind === 'shadow', x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, r: r * k, c, a, op: ctx.globalCompositeOperation });
}
