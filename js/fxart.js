'use strict';
// Projectile, impact and swing art, take two. Every shot gets a lit core, a trail and its own impact.

function trailOf(s, n = 8) { const tr = s.tr || (s.tr = []); tr.push(s.x, s.y); if (tr.length > n * 2) tr.splice(0, 2); return tr; }
function trailLine(tr, w, col, alpha = 1, add = false) {
  if (tr.length < 4) return;
  ctx.save(); if (add) ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = tr.length / 2;
  for (let i = 1; i < n; i++) { const k = i / n; ctx.beginPath(); ctx.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); ctx.lineTo(tr[i * 2], tr[i * 2 + 1]); ctx.lineWidth = w * k; ctx.strokeStyle = col; ctx.globalAlpha = alpha * k; ctx.stroke(); }
  ctx.restore();
}
function hotGlow(x, y, r, col) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r, col); ctx.restore(); }

function drawShot(s) {
  ctx.lineCap = 'round';
  const a = Math.atan2(s.vy, s.vx), tr = trailOf(s, s.kind === 'slug' ? 6 : s.kind === 'micro' || s.kind === 'grenade' ? 14 : 9);
  switch (s.kind) {
    case 'grav': {
      const R = s.well ? (s.big ? 70 : 52) * (0.8 + Math.sin(s.t * 30) * 0.06) : 13;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, s.x, s.y, R * 2.4, 'rgba(140,100,255,0.5)');
      if (s.well) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(s.x, s.y, R * (1.6 - i * 0.35), s.t * (6 + i * 3), s.t * (6 + i * 3) + 4.2); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(200,180,255,${0.7 - i * 0.15})`; ctx.stroke(); }
      ctx.restore();
      circ(ctx, s.x, s.y, s.well ? R * 0.45 : R, '#0a0614', 3);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.well ? R * 0.45 : R, 0, TAU); ctx.lineWidth = 2.4; ctx.strokeStyle = '#c8b0ff'; ctx.stroke();
      break;
    }
    case 'bolt': { // a mass-reactive bolt: brass casing, steel tip, rocket flare and a smoke wake
      trailLine(tr, s.splash ? 9 : 7, 'rgba(190,180,165,0.9)', 0.45);
      trailLine(tr, 4, 'rgba(255,170,60,1)', 0.8, true);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
      const fl = 9 + Math.random() * 6;
      star(ctx, -9, 0, fl, 3, 6, Math.random() * 6, '#ffb030'); star(ctx, -8, 0, fl * 0.5, 1.6, 5, Math.random() * 6, '#fff6c0');
      cel(ctx, [[-7, -3.4], [4, -3.4], [4, 3.4], [-7, 3.4]], '#e8b850', '#8a5a18', { seed: 2001, lw: 1.8, j: 0.05 });
      cel(ctx, [[4, -3.4], [8, -2.6], [12, 0], [8, 2.6], [4, 3.4]], '#c8ccd4', '#5a5f68', { seed: 2002, lw: 1.8, j: 0.05 });
      line(ctx, [[-2, -3.4], [-2, 3.4]], 1.2, '#7a1a08', 2003, 0);
      ctx.restore();
      hotGlow(s.x, s.y, s.splash ? 34 : 22, 'rgba(255,190,90,0.7)');
      break;
    }
    case 'slug': { // gatling tracer
      trailLine(tr, 5, 'rgba(255,200,90,1)', 0.9, true);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 2.6, 0, 0, TAU); ctx.fillStyle = '#fff6d0'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore(); hotGlow(s.x, s.y, 16, 'rgba(255,200,100,0.7)');
      break;
    }
    case 'pellet': { // molten shrapnel
      trailLine(tr, 4, 'rgba(255,120,40,1)', 0.9, true);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a + s.t * 30);
      shp(ctx, [[-4, -2], [3, -3], [5, 1], [-1, 3]], '#ffd36a', { seed: 2010 + (s.x | 0) % 7, lw: 1.6, j: 0.3 });
      ctx.restore(); hotGlow(s.x, s.y, 12, 'rgba(255,140,50,0.7)');
      break;
    }
    case 'flame': { // layered, flickering promethium
      const k = s.life / 0.55, r = s.size * (0.6 + (1 - k) * 1.2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (k < 0.35) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 * (k / 0.35 + 0.3); circ(ctx, s.x, s.y - (1 - k) * 10, r * 1.2, '#3a2a24', 0); }
      else {
        for (let i = 0; i < 3; i++) { const ox = Math.sin(s.t * 40 + i * 2) * r * 0.3, oy = Math.cos(s.t * 33 + i) * r * 0.3 - i * 3; ctx.globalAlpha = 0.6; circ(ctx, s.x + ox, s.y + oy, r * (1 - i * 0.22), i === 0 ? '#ff5a1a' : i === 1 ? '#ffa030' : '#fff0b0', 0); }
        glow(ctx, s.x, s.y, r * 2.2, 'rgba(255,120,40,0.35)');
      }
      ctx.restore();
      break;
    }
    case 'grenade': { // a spiked censer-shell with a sputtering fuse and incense smoke
      trailLine(tr, 6, 'rgba(200,190,170,0.9)', 0.35);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot || 0);
      const R = s.small ? 7 : 10;
      for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; shp(ctx, [[Math.cos(q - 0.25) * R, Math.sin(q - 0.25) * R], [Math.cos(q) * (R + 5), Math.sin(q) * (R + 5)], [Math.cos(q + 0.25) * R, Math.sin(q + 0.25) * R]], '#8a6a2a', { seed: 2020 + i, lw: 1.6, j: 0.1 }); }
      gfill(ctx, ePts(0, 0, R, R, 10), ['#ffe2a0', '#d39a42', '#6a4410'], -R, -R, R, R, { seed: 2026, smooth: true, lw: 2.6 });
      line(ctx, [[-R, 0], [R, 0]], 1.6, '#6a4410', 2027, 0.1);
      drawGooseSkull(ctx, -1, -2, 0.3, '#5a3a10', '#5a3a10');
      ctx.restore();
      if (Math.random() < 0.8) star(ctx, s.x + rand(-3, 3), s.y - (s.small ? 9 : 13), 5 + Math.random() * 3, 1.6, 5, Math.random() * 6, '#ffe27a');
      hotGlow(s.x, s.y - 10, 18, 'rgba(255,200,100,0.5)');
      break;
    }
    case 'stake': { // a blessed silver bolt, fletched in crimson
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(s.x - Math.cos(a) * 110, s.y - Math.sin(a) * 110, s.x, s.y); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,240,200,0.7)');
      ctx.strokeStyle = g; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s.x - Math.cos(a) * 110, s.y - Math.sin(a) * 110); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
      gfill(ctx, [[-24, -2.4], [10, -2.4], [12, -4], [24, 0], [12, 4], [10, 2.4], [-24, 2.4]], ['#ffffff', '#c8ccd4', '#5a5f68'], 0, -4, 0, 4, { seed: 2030, lw: 2, j: 0.05 });
      for (const sy of [-1, 1]) shp(ctx, [[-24, sy * 2], [-32, sy * 8], [-18, sy * 2]], '#c42a20', { seed: 2031 + sy, lw: 1.6, j: 0.1 });
      line(ctx, [[-6, -2.4], [-6, 2.4]], 2, '#dcae42', 2033, 0);
      ctx.restore(); hotGlow(s.x, s.y, 20, 'rgba(255,240,200,0.5)');
      break;
    }
    case 'micro': { // a hymnal micro-missile with a smoke corkscrew
      trailLine(tr, 7, 'rgba(210,200,190,0.9)', 0.4);
      trailLine(tr.slice(-8), 4, 'rgba(255,170,60,1)', 0.9, true);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
      star(ctx, -12, 0, 7 + Math.random() * 4, 2.5, 5, Math.random() * 6, '#ffb030');
      gfill(ctx, [[-9, -3.4], [5, -3.4], [11, 0], [5, 3.4], [-9, 3.4]], ['#ff6a4a', '#c42a20', '#5a0a08'], 0, -3.4, 0, 3.4, { seed: 2040, lw: 1.8, j: 0.05 });
      line(ctx, [[-3, -3.4], [-3, 3.4]], 1.6, '#dcae42', 2041, 0);
      for (const sy of [-1, 1]) shp(ctx, [[-9, sy * 3], [-13, sy * 7], [-5, sy * 3]], '#3a3436', { seed: 2042 + sy, lw: 1.4, j: 0.1 });
      ctx.restore(); hotGlow(s.x - Math.cos(s.a) * 12, s.y - Math.sin(s.a) * 12, 16, 'rgba(255,170,60,0.6)');
      break;
    }
    case 'saw': { // a whirling ripper-disc with motion blur and a spark spray
      ctx.save(); ctx.translate(s.x, s.y);
      ctx.globalAlpha = 0.3; for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(-Math.cos(a) * i * 8, -Math.sin(a) * i * 8, 16, 0, TAU); ctx.fillStyle = '#c8ccd4'; ctx.fill(); } ctx.globalAlpha = 1;
      ctx.rotate(s.spin || 0);
      star(ctx, 0, 0, 18, 12, 14, 0, '#e8ecf2'); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
      star(ctx, 0, 0, 12, 9, 14, 0.1, '#9aa2ae'); circ(ctx, 0, 0, 5, '#dcae42', 2); for (let i = 0; i < 3; i++) { const q = i * 2.1; circ(ctx, Math.cos(q) * 8, Math.sin(q) * 8, 1.6, INK, 0); }
      ctx.restore();
      if (Math.random() < 0.6) P({ kind: 'spark', x: s.x, y: s.y + 10, vx: -s.vx * 0.2 + rand(-120, 120), vy: rand(-200, 60), life: 0.18, size: 2, col: '#ffd36a', add: true });
      break;
    }
    case 'plasma': { // a roiling blue sun with a corona and an ionised wake
      trailLine(tr, 16, 'rgba(110,190,255,1)', 0.55, true);
      hotGlow(s.x, s.y, 58, 'rgba(110,190,255,0.75)');
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 9);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 16 + i * 2, 7 - i, i * 1.05, 0, TAU); ctx.lineWidth = 2.4; ctx.strokeStyle = i ? '#9ad8ff' : '#dff4ff'; ctx.stroke(); }
      ctx.restore();
      circ(ctx, s.x, s.y, 10 + Math.sin(s.t * 40) * 1.5, '#bfe8ff', 2.6); circ(ctx, s.x, s.y, 5.5, '#ffffff', 0);
      break;
    }
    case 'toll': {
      const k = s.life / 0.5;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(-10, 0, s.r + 8, -1.1, 1.1); ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(255,210,120,0.25)'; ctx.stroke(); ctx.restore();
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-i * 12, 0, s.r - i * 6, -1.0, 1.0); ctx.lineWidth = 12 - i * 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 7 - i * 2; ctx.strokeStyle = i ? '#ffd36a' : '#fff2c0'; ctx.stroke(); }
      ctx.restore();
      break;
    }
    case 'slashwave': { // a crescent of holy light with afterimages
      const k = s.life / 0.38, d = sgn(s.vx) || 1;
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(d, 1);
      for (let i = 2; i >= 0; i--) {
        ctx.globalAlpha = Math.min(1, k * 2) * (i ? 0.25 : 1);
        ctx.beginPath(); ctx.arc(-20 - i * 18, 0, 40, -1.15, 1.15); ctx.arc(-36 - i * 18, 0, 36, 1.05, -1.05, true); ctx.closePath();
        if (!i) { const g = ctx.createLinearGradient(-40, 0, 20, 0); g.addColorStop(0, 'rgba(255,200,110,0.9)'); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke(); }
        else { ctx.fillStyle = '#ffe2a0'; ctx.fill(); }
      }
      ctx.restore(); hotGlow(s.x, s.y, 50, 'rgba(255,210,120,0.4)');
      break;
    }
    case 'sun': {
      const r = (s.mini ? 9 : 17) + Math.sin(s.t * 30) * 2;
      star(ctx, s.x, s.y, r * 1.8, r * 0.8, 10, s.t * 4, '#ffcf6a'); circ(ctx, s.x, s.y, r, '#fff6d0', 3);
      break;
    }
    case 'rocket': {
      trailLine(tr, 8, 'rgba(200,190,180,0.9)', 0.4);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
      cel(ctx, [[-16, -5], [6, -5], [14, 0], [6, 5], [-16, 5]], '#c42a20', '#7a120c', { seed: 270, lw: 2.6, j: 0.3 });
      star(ctx, -24, 0, 10 + Math.random() * 6, 4, 6, Math.random() * 6, '#ffd36a');
      ctx.restore();
      break;
    }
    default: {
      trailLine(tr, 5, 'rgba(255,180,60,1)', 0.9, true); circ(ctx, s.x, s.y, 4, '#fff6d0', 2);
    }
  }
}

// ---------- impacts ----------
// A shot-specific burst, drawn by drawFx through FX_DRAW.
const FX_DRAW = {
  killpop(f, k) { // k = time remaining (1..0): a white burst, a ring and a spray of light rays
    const q = 1 - k, r = f.r * (0.6 + q * 1.4);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (q < 0.35) { ctx.globalAlpha = 1 - q / 0.35; glow(ctx, f.x, f.y, f.r * 2.2, 'rgba(255,240,210,0.9)'); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.lineWidth = 6 * k; ctx.strokeStyle = `rgba(255,236,200,${k})`; ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = f.a + (i / 8) * TAU, r0 = r * 0.7, r1 = r * (1.1 + (i % 2) * 0.5); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.lineWidth = 4 * k; ctx.strokeStyle = `rgba(255,220,160,${k})`; ctx.lineCap = 'round'; ctx.stroke(); }
    ctx.restore();
  },
  slash(f, k) { // a tapered, glowing cut across the target
    const c = f.col || [255, 236, 190], q = 1 - k, l = f.len * (0.45 + q * 0.7), w = 16 * k;
    const cut = (ang, L, W) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
      ctx.beginPath(); ctx.moveTo(-ca * L, -sa * L); ctx.quadraticCurveTo(nx * W * 1.6, ny * W * 1.6, ca * L, sa * L); ctx.quadraticCurveTo(nx * W * 0.2, ny * W * 0.2, -ca * L, -sa * L); ctx.closePath();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = W * 2 + 8; ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.3 * k})`; ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.save(); ctx.clip(); ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.75)`; ctx.translate(nx * W * 0.5, ny * W * 0.5); ctx.fill(); ctx.restore();
    };
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = Math.min(1, k * 2);
    cut(f.a, l, w);
    if (f.heavy) cut(f.a + 1.2, l * 0.6, w * 0.6);
    ctx.restore();
  },
  impact(f, k) {
    const a = f.a, c = f.col || '255,200,100', r = f.r * (0.4 + (1 - k) * 0.9);
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, r * 2.2, `rgba(${c},${0.6 * k})`);
    ctx.globalAlpha = k;
    for (let i = 0; i < (f.n || 7); i++) { const q = a + Math.PI + (hash(f.seed + i) * 1.6) - 0.8, l = r * (0.8 + Math.abs(hash(f.seed + i + 9)) * 0.9); ctx.beginPath(); ctx.moveTo(Math.cos(q) * r * 0.25, Math.sin(q) * r * 0.25); ctx.lineTo(Math.cos(q) * l, Math.sin(q) * l); ctx.lineWidth = 3 * k + 0.6; ctx.strokeStyle = `rgb(${c})`; ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, TAU); ctx.lineWidth = 4 * k; ctx.strokeStyle = `rgba(255,250,230,${k})`; ctx.stroke();
    ctx.restore();
  },
  blast(f, k) { // a cel-shaded explosion: jagged fireball, then rolling smoke
    const r = f.r, q = 1 - k;
    ctx.save(); ctx.translate(f.x, f.y);
    if (k > 0.45) {
      const s = 0.65 + q * 0.9;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, r * 2, `rgba(${f.col || '255,160,60'},0.7)`); ctx.restore();
      star(ctx, 0, 0, r * s, r * s * 0.62, 11, f.seed + q, f.col ? `rgb(${f.col})` : '#ff6a1a'); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke();
      star(ctx, 0, 0, r * s * 0.72, r * s * 0.45, 9, f.seed + 1 + q, f.hot || '#ffd36a');
      star(ctx, 0, 0, r * s * 0.4, r * s * 0.26, 7, f.seed + 2, '#fff8e0');
    } else {
      ctx.globalAlpha = k / 0.45;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + f.seed, d = r * (0.5 + q * 0.5); const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8 - q * 26; ctx.beginPath(); ctx.arc(x, y, r * (0.3 + q * 0.22), 0, TAU); ctx.fillStyle = i % 2 ? '#4a403c' : '#5e5450'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(0, 0, r * (0.7 + q * 0.9), 0, TAU); ctx.lineWidth = 5 * k; ctx.strokeStyle = `rgba(255,240,210,${k})`; ctx.stroke();
    ctx.restore();
  },
};
function impactFx(x, y, a, r, col, n) { G.fx.push({ type: 'impact', x, y, a, r, col, n, seed: Math.random() * 99, t: 0, max: 0.16 }); }
function blastFx(x, y, r, col, hot) { G.fx.push({ type: 'blast', x, y, r, col, hot, seed: Math.random() * 6, t: 0, max: 0.42 }); }

// ---------- melee: the swing smear ----------
function drawSmear(ctx, p, bob) {
  const tr = p.trail; if (!tr || tr.length < 2) return;
  const def = MELEE[p.melee || 'chainsword'], [r0, r1] = def.reach, c = SMEAR_COL[p.melee || 'chainsword'] || [255, 236, 190];
  ctx.save(); ctx.translate(2, -41 + bob);
  const now = p.anim, life = 0.13;
  const pt = (e, r) => [Math.cos(e.a) * (r + 16 + e.ext), Math.sin(e.a) * (r + 16 + e.ext)];
  // body of the sweep, brightest at the cutting edge
  for (let i = 1; i < tr.length; i++) {
    const A = tr[i - 1], B = tr[i], age = (now - B.t) / life; if (age >= 1) continue;
    const al = 1 - age, rm = r0 + (r1 - r0) * 0.55;
    const p1 = pt(A, r1), p2 = pt(B, r1), p3 = pt(B, rm), p4 = pt(A, rm), p5 = pt(B, r0), p6 = pt(A, r0);
    ctx.beginPath(); ctx.moveTo(p4[0], p4[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p5[0], p5[1]); ctx.lineTo(p6[0], p6[1]); ctx.closePath();
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.28 * al})`; ctx.fill();
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.closePath();
    ctx.fillStyle = `rgba(${Math.min(255, c[0] + 40)},${Math.min(255, c[1] + 40)},${Math.min(255, c[2] + 40)},${0.8 * al})`; ctx.fill();
  }
  // a glowing razor edge
  const edge = []; for (const e of tr) if ((now - e.t) / life < 1) edge.push(pt(e, r1 + 2));
  if (edge.length > 1) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); edge.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,14,11,0.7)'; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 10; ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},0.35)`; ctx.stroke(); ctx.restore();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }
  ctx.restore();
}
