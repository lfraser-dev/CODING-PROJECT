'use strict';
// Atmosphere: a dynamic light map (a darkness layer with lights cut out of it), god rays falling
// from the windows, drifting dust in the shafts, and a low haze along the floor. Tuned per theme.
const LIGHT = { c: null };
// per theme: darkness [r,g,b,a], god-ray colour, haze colour
const MOOD = {
  cathedral: { dark: [18, 10, 22, 0.46], ray: '255,214,150', haze: '255,170,110' },
  forge: { dark: [26, 8, 4, 0.36], ray: '255,150,80', haze: '255,110,50' },
  bakery: { dark: [22, 6, 28, 0.42], ray: '240,170,255', haze: '210,120,255' },
  sewer: { dark: [6, 16, 10, 0.54], ray: '170,255,150', haze: '120,220,90' },
  spire: { dark: [8, 14, 30, 0.38], ray: '190,225,255', haze: '170,210,255' },
  crypt: { dark: [10, 8, 16, 0.58], ray: '200,190,255', haze: '170,150,220' },
  library: { dark: [24, 10, 4, 0.42], ray: '255,190,110', haze: '255,140,60' },
  sanctum: { dark: [16, 6, 26, 0.5], ray: '220,160,255', haze: '190,110,255' },
  garden: { dark: [10, 16, 6, 0.44], ray: '220,255,150', haze: '170,220,90' },
  docks: { dark: [6, 12, 20, 0.5], ray: '170,215,255', haze: '120,180,230' },
  ossuary: { dark: [14, 10, 8, 0.56], ray: '255,230,190', haze: '220,190,150' },
  void: { dark: [10, 4, 20, 0.56], ray: '200,140,255', haze: '170,90,255' },
  throne: { dark: [22, 6, 10, 0.44], ray: '255,200,120', haze: '255,120,90' },
};
const h01 = (n) => (hash(n) + 1) / 2;
function themeKey() { if (World._tk && THEMES[World._tk] === World.theme) return World._tk; for (const k in THEMES) if (THEMES[k] === World.theme) return (World._tk = k); return 'cathedral'; }
function mood() { return MOOD[themeKey()] || MOOD.cathedral; }
function lowFx() { return typeof Opts !== 'undefined' && Opts.d && Opts.d.lowfx; }

function collectLights() {
  const L = [], p = G.player, add = (x, y, r, a = 1) => { if (r > 4 && a > 0.02 && Number.isFinite(x) && Number.isFinite(y)) L.push(x, y, r, a); };
  if (p && !p.dead) {
    add(p.cx, p.cy - 10, 330, 1);
    if (p.muzzle > 0) { const sh = p.shoulder(); add(sh.x + Math.cos(p.aim) * 90, sh.y + Math.sin(p.aim) * 90, 300, 0.9); }
    if (p.rage > 0) add(p.cx, p.cy, 260, 0.6);
  }
  let fires = 0;
  for (const q of G.parts) {
    const k = q.life / q.max;
    if (q.kind === 'light') add(q.x, q.y, q.size * 1.3, k);
    else if (q.kind === 'fire' && fires < 50 && (q.seed & 1)) { fires++; add(q.x, q.y, 110 * (0.4 + k), 0.6 * k); }
  }
  for (const s of G.shots) add(s.x, s.y, s.kind === 'flame' ? 120 : s.kind === 'plasma' || s.kind === 'grav' ? 170 : 90, 0.7);
  for (const s of G.eshots) if (s.kind !== 'gas') add(s.x, s.y, s.kind === 'ring' ? 0 : s.kind === 'flamepatch' || s.kind === 'pillar' ? 150 : 80, 0.6);
  for (const b of G.braziers) add(b.x, b.y - 46, 300 + Math.sin(G.time * 13 + b.x) * 14, 0.95);
  for (const s of G.shrines) add(s.x, s.y - 40, s.lit ? 260 : 150, s.lit ? 0.9 : 0.5);
  for (const e of G.exits) add(e.x, e.y - 60, 260, 0.8);
  for (const k of G.pickups) add(k.x, k.y, 90, 0.6);
  for (const e of G.enemies) if (!e.dead && (e.type === 'preacher' || e.type === 'banshee' || e.type === 'bomber' || e.burn > 0 || e.marked)) add(e.cx, e.cy, e.burn > 0 ? 130 : 110, 0.5);
  const b = G.boss;
  if (b && !b.dead) {
    const bx = b.bx !== undefined ? b.bx : b.cx, by = b.by !== undefined ? b.by : b.cy;
    add(bx, by, 520, 0.85);
    if (b.heads) for (const h of b.heads) add(h.x, h.y, 230, 0.8);
    if (b.hands) for (const h of b.hands) add(h.x, h.y, 220, 0.7);
    if (b.beamX != null) add(b.beamX, b.A.floorY - 30, 260, 1);
  }
  return L;
}
function drawLighting(cx, cy, ox, oy) {
  if (lowFx()) return;
  const S = 0.5, W = Math.ceil(VW * S), H = Math.ceil(VH * S);
  let c = LIGHT.c; if (!c) { c = LIGHT.c = document.createElement('canvas'); c.width = W; c.height = H; c.g = c.getContext('2d'); }
  const g = c.g, M = mood(), d = M.dark;
  let dark = d[3] * 0.8; if (G.boss && G.camLock) dark *= 0.85;
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  g.fillStyle = `rgba(${d[0]},${d[1]},${d[2]},${dark})`; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-out';
  const L = collectLights();
  for (let i = 0; i < L.length; i += 4) {
    const x = (L[i] - cx + ox) * S, y = (L[i + 1] - cy + oy) * S, r = L[i + 2] * S, a = Math.min(1, L[i + 3]);
    if (x < -r || x > W + r || y < -r || y > H + r) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  ctx.drawImage(c, 0, 0, W, H, 0, 0, VW, VH);
  // bloom: the biggest lights tint the air around them with the theme's light colour
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let n = 0;
  for (let i = 0; i < L.length && n < 24; i += 4) {
    const r = L[i + 2]; if (r < 200) continue;
    const x = L[i] - cx + ox, y = L[i + 1] - cy + oy; if (x < -r || x > VW + r || y < -r || y > VH + r) continue;
    n++; const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 0.7); gr.addColorStop(0, `rgba(${M.ray},${0.1 * Math.min(1, L[i + 3])})`); gr.addColorStop(1, `rgba(${M.ray},0)`);
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
// god rays + motes, drawn over the background before the world
function drawGodRays(cx, cy) {
  if (lowFx()) return;
  const M = mood(), t = G.time, par = 0.3, span = 760;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const off = -((cx * par) % span);
  for (let i = -1; i < VW / span + 2; i++) {
    const seedI = Math.floor((cx * par) / span) + i, h = h01(seedI * 7.13);
    if (h < 0.25) continue; // not every bay has a lit window
    const x = off + i * span + 120 + h * 260, w = 70 + h * 70, slant = 260, fl = 0.75 + Math.sin(t * 0.7 + seedI) * 0.15 + Math.sin(t * 2.3 + seedI * 3) * 0.05;
    const gr = ctx.createLinearGradient(0, 0, 0, VH);
    gr.addColorStop(0, `rgba(${M.ray},${0.26 * fl})`); gr.addColorStop(0.55, `rgba(${M.ray},${0.1 * fl})`); gr.addColorStop(1, `rgba(${M.ray},0)`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w + slant + w, VH); ctx.lineTo(x + slant, VH); ctx.closePath(); ctx.fill();
    // dust drifting in the shaft
    for (let k = 0; k < 14; k++) {
      const u = (h01(seedI * 31 + k) + t * 0.02 * (0.5 + h01(k))) % 1, yy = u * VH, xx = x + (w * h01(seedI + k * 3.1)) + slant * u + w * u;
      ctx.fillStyle = `rgba(${M.ray},${0.6 * fl * Math.sin(u * Math.PI)})`; ctx.fillRect(xx + Math.sin(t + k) * 6, yy, 2.5, 2.5);
    }
  }
  ctx.restore();
}
// low haze hugging the bottom of the screen, scrolling slowly
function drawHaze(cx) {
  if (lowFx()) return;
  const M = mood(), t = G.time;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createLinearGradient(0, VH - 200, 0, VH);
  gr.addColorStop(0, `rgba(${M.haze},0)`); gr.addColorStop(1, `rgba(${M.haze},0.09)`);
  ctx.fillStyle = gr; ctx.fillRect(0, VH - 200, VW, 200);
  for (let i = 0; i < 6; i++) {
    const x = ((i * 380 - cx * 0.6 + t * 14 * (1 + i % 3)) % (VW + 600)) - 300, y = VH - 60 - (i % 3) * 30;
    const g2 = ctx.createRadialGradient(x, y, 0, x, y, 260); g2.addColorStop(0, `rgba(${M.haze},0.05)`); g2.addColorStop(1, `rgba(${M.haze},0)`);
    ctx.fillStyle = g2; ctx.fillRect(x - 260, y - 260, 520, 520);
  }
  ctx.restore();
}
