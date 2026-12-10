'use strict';
// Stages: geometry, blast zones, hazards and painted backgrounds.
function mkC(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function grad(c, w, h, stops) { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
function stageBase(o) {
  const st = Object.assign({ plats: [], hazard: null, respawnY: -380, spawns: [[-240, 0], [240, 0], [-90, 0], [90, 0]], blast: { l: -1150, r: 1150, t: -900, b: 640 } }, o);
  for (const p of st.plats) p.plat = true; st.ledges = []; for (const s of st.solids) if (s.ledge !== false) { st.ledges.push({ x: s.x, y: s.y, side: -1, solid: s }, { x: s.x + s.w, y: s.y, side: 1, solid: s }); }
  return st;
}
// painting helpers for stage geometry
function drawSolid(c, s, top, side, under, trim) {
  c.save(); poly(c, [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w - 20, s.y + s.h * 0.45], [s.x + s.w * 0.6, s.y + s.h], [s.x + s.w * 0.4, s.y + s.h], [s.x + 20, s.y + s.h * 0.45]], side, 6);
  c.fillStyle = under; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(s.x + 30, s.y + 30); c.lineTo(s.x + s.w - 30, s.y + 30); c.lineTo(s.x + s.w * 0.55, s.y + s.h - 10); c.lineTo(s.x + s.w * 0.45, s.y + s.h - 10); c.fill(); c.globalAlpha = 1;
  rr(c, s.x - 6, s.y - 4, s.w + 12, 22, 8); fillOut(c, top, 6); if (trim) { c.fillStyle = trim; c.fillRect(s.x + 4, s.y + 12, s.w - 8, 4); }
  c.restore();
}
function drawPlat(c, p, top, edge) { rr(c, p.x, p.y - 4, p.w, 14, 6); fillOut(c, top, 5); c.fillStyle = edge; c.fillRect(p.x + 6, p.y + 6, p.w - 12, 3); }

const STAGES = [
  // ------------------------------------------------ Sky Citadel
  () => stageBase({
    id: 'citadel', name: 'SKY CITADEL', sub: 'Three platforms above the clouds',
    solids: [{ x: -420, y: 0, w: 840, h: 220 }], plats: [{ x: -330, y: -130, w: 200 }, { x: 130, y: -130, w: 200 }, { x: -100, y: -260, w: 200 }],
    paint() { const c0 = mkC(VW, VH), c = c0.getContext('2d'), R = rng(3); grad(c, VW, VH, ['#2a3a7a', '#7a5ab8', '#ff9a7a', '#ffd8a0']); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 900, 480, 260, 'rgba(255,220,150,0.6)'); c.restore();
      for (let i = 0; i < 6; i++) { const x = R() * VW, y = 300 + R() * 300, w = 60 + R() * 50, hh = 160 + R() * 200; c.fillStyle = `rgba(60,40,90,${0.35 + R() * 0.2})`; c.fillRect(x, y - hh, w, hh); c.beginPath(); c.moveTo(x - 6, y - hh); c.lineTo(x + w / 2, y - hh - 70); c.lineTo(x + w + 6, y - hh); c.fill(); c.beginPath(); c.ellipse(x + w / 2, y + 10, w, 24, 0, 0, TAU); c.fill(); }
      for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.3})`; const x = R() * VW, y = 450 + R() * 260; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + k * 34, y + Math.sin(k) * 8, 30 + R() * 20, 0, TAU); c.fill(); } }
      return c0; },
    drawStage(c) { for (const s of this.solids) drawSolid(c, s, '#e8dcc0', '#8a7a9a', '#5a4a7a', '#c8a040'); for (const p of this.plats) drawPlat(c, p, '#e8dcc0', '#c8a040'); },
  }),
  // ------------------------------------------------ Hive Ruins
  () => stageBase({
    id: 'hive', name: 'HIVE RUINS', sub: 'A gothic factory city, and a platform that never stops moving',
    solids: [{ x: -480, y: 0, w: 960, h: 200 }], plats: [{ x: -440, y: -140, w: 170 }, { x: 270, y: -140, w: 170 }, { x: -90, y: -250, w: 180, mover: true }],
    blast: { l: -1250, r: 1250, t: -920, b: 640 },
    update() { const p = this.plats[2], t = B.frame / 60; const nx = -90 + Math.sin(t * 0.7) * 170, ny = -250 + Math.sin(t * 1.4) * 40; p.vx = nx - p.x; p.vy = ny - p.y; p.x = nx; p.y = ny; },
    paint() { const c0 = mkC(VW, VH), c = c0.getContext('2d'), R = rng(7); grad(c, VW, VH, ['#1a0a0e', '#4a1a1a', '#8a3a1a', '#3a1a14']);
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 10; i++) { const x = i * 140 + R() * 60 - 40, w = 70 + R() * 70, hh = 200 + R() * 260 - layer * 80, y = VH; c.fillStyle = layer ? '#1a0a0a' : 'rgba(50,20,20,0.9)'; c.fillRect(x, y - hh, w, hh); c.beginPath(); c.moveTo(x, y - hh); c.lineTo(x + w / 2, y - hh - 60 - R() * 60); c.lineTo(x + w, y - hh); c.fill(); if (layer) for (let k = 0; k < 5; k++) { c.fillStyle = R() < 0.5 ? 'rgba(255,150,60,0.8)' : 'rgba(40,10,10,1)'; c.fillRect(x + 10 + R() * (w - 20), y - hh + 40 + R() * (hh - 80), 8, 14); } }
      for (let i = 0; i < 5; i++) { const x = R() * VW; c.fillStyle = 'rgba(30,20,20,0.6)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + k * 20, 120 - k * 18, 30 + k * 8, 0, TAU); c.fill(); } }
      return c0; },
    drawStage(c) { for (const s of this.solids) drawSolid(c, s, '#6a6460', '#3a3236', '#1a1214', '#b8402a'); for (const p of this.plats) drawPlat(c, p, p.mover ? '#c8a040' : '#6a6460', '#b8402a'); const p = this.plats[2]; c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x + p.w / 2, p.y + 16, 40, 'rgba(255,140,60,0.5)'); c.restore(); },
  }),
  // ------------------------------------------------ Orbital Station
  () => stageBase({
    id: 'orbital', name: 'ORBITAL STATION', sub: 'Watch for the defence laser',
    solids: [{ x: -380, y: 0, w: 760, h: 160 }], plats: [{ x: -600, y: 70, w: 160 }, { x: 440, y: 70, w: 160 }, { x: -110, y: -150, w: 220 }],
    hazardInfo: 'Defence laser sweeps every 25s',
    update() { if (!B.hazards) return; const t = B.frame % 1500; this.laser = t > 1380 ? { warn: t < 1470, y: -80 } : null; if (t === 1470) { Audio_.boom(); B.shake = 10; for (const f of B.fighters) if (f.canBeHit()) { const b = f.hurt(); if (b.y < -68 && b.y + b.h > -92) f.takeHit(null, { dmg: 14, kb: 8, kg: 0.7, ang: 60, dir: sign(f.x) || 1, hitstop: 6, col: '#ff4a4a' }); } } },
    paint() { const c0 = mkC(VW, VH), c = c0.getContext('2d'), R = rng(11); grad(c, VW, VH, ['#02030a', '#0a1028', '#160a2a']); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(230,240,255,${R()})`; c.fillRect(R() * VW, R() * VH, 1.5, 1.5); }
      const g = c.createRadialGradient(300, 820, 100, 300, 820, 520); g.addColorStop(0, '#5ac8ff'); g.addColorStop(0.6, '#2a5ab8'); g.addColorStop(1, '#0a1a4a'); c.fillStyle = g; c.beginPath(); c.arc(300, 820, 500, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(200 + R() * 300, 420 + R() * 200, 80 + R() * 80, 10, -0.2, 0, TAU); c.fill(); }
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(120,200,255,0.5)'; c.lineWidth = 12; c.beginPath(); c.arc(300, 820, 506, 0, TAU); c.stroke(); c.restore();
      c.fillStyle = '#1a2030'; c.fillRect(800, 80, 400, 14); c.fillRect(980, 20, 40, 200); for (let i = 0; i < 6; i++) { c.fillStyle = '#2a3450'; c.fillRect(820 + i * 64, 60, 40, 54); }
      return c0; },
    drawStage(c) { for (const s of this.solids) drawSolid(c, s, '#c8d0e0', '#3a4460', '#1a2030', '#5ae8ff'); for (const p of this.plats) drawPlat(c, p, '#c8d0e0', '#5ae8ff');
      if (this.laser) { const y = this.laser.y; c.save(); if (this.laser.warn) { c.globalAlpha = 0.3 + (B.frame % 10 < 5 ? 0.3 : 0); c.fillStyle = '#ff4a4a'; c.fillRect(-2000, y - 2, 4000, 4); } else { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,60,60,0.6)'; c.fillRect(-2000, y - 18, 4000, 36); c.fillStyle = '#fff'; c.fillRect(-2000, y - 5, 4000, 10); } c.restore(); } },
  }),
  // ------------------------------------------------ Magma Forge
  () => stageBase({
    id: 'magma', name: 'MAGMA FORGE', sub: 'Lava geysers erupt through the floor',
    solids: [{ x: -440, y: 0, w: 880, h: 180 }], plats: [{ x: -300, y: -140, w: 160 }, { x: 140, y: -140, w: 160 }],
    hazardInfo: 'Lava geysers every 12s',
    update() { if (!B.hazards) { this.geyser = null; return; } const t = B.frame % 720; if (t === 600) this.geyser = { x: rand(-380, 380), t: 0 }; if (this.geyser) { const g = this.geyser; g.t++; if (g.t === 80) { Audio_.boom(); B.shake = 10; } if (g.t >= 80 && g.t < 130) for (const f of B.fighters) if (f.canBeHit() && Math.abs(f.x - g.x) < 50 && f.y > -420 && !(f.var.geyserHit === B.frame - 1)) { if (!f.var.gHit || f.var.gHit < B.frame - 60) { f.var.gHit = B.frame; f.takeHit(null, { dmg: 12, kb: 9, kg: 0.7, ang: 86, dir: sign(f.x - g.x) || 1, hitstop: 6, col: '#ff7a2a' }); } } if (g.t > 140) this.geyser = null; } },
    paint() { const c0 = mkC(VW, VH), c = c0.getContext('2d'), R = rng(5); grad(c, VW, VH, ['#1a0402', '#3a0a04', '#8a2a0a', '#ff6a1a']);
      for (let i = 0; i < 7; i++) { const x = i * 200 + R() * 80 - 60; c.fillStyle = '#1a0604'; c.beginPath(); c.moveTo(x, VH); c.lineTo(x + 60 + R() * 60, 260 + R() * 160); c.lineTo(x + 180 + R() * 60, VH); c.fill(); }
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) glow(c, R() * VW, VH - 40, 160, 'rgba(255,120,30,0.35)'); c.restore();
      for (let i = 0; i < 4; i++) { const x = 160 + i * 300; c.strokeStyle = '#2a0a04'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 180 + R() * 80); c.stroke(); c.fillStyle = '#2a0a04'; c.fillRect(x - 30, 200 + R() * 60, 60, 50); }
      return c0; },
    drawBelow(c) { const y = 300; c.save(); const g = c.createLinearGradient(0, y - 40, 0, y + 400); g.addColorStop(0, '#ffd060'); g.addColorStop(0.2, '#ff6a1a'); g.addColorStop(1, '#5a0a02'); c.fillStyle = g; c.beginPath(); c.moveTo(-3000, y + 400); for (let x = -3000; x <= 3000; x += 60) c.lineTo(x, y + Math.sin(x * 0.01 + B.frame * 0.05) * 10); c.lineTo(3000, y + 400); c.fill(); c.restore(); },
    drawStage(c) { for (const s of this.solids) drawSolid(c, s, '#5a4a44', '#2a1a16', '#1a0a06', '#ff7a2a'); for (const p of this.plats) drawPlat(c, p, '#5a4a44', '#ff7a2a');
      const g = this.geyser; if (g) { c.save(); if (g.t < 80) { for (let i = 0; i < 3; i++) circle(c, g.x + rand(-30, 30), -6 - rand(0, 14), rand(4, 9), '#ff7a2a', 2); } else { const hh = Math.min(1, (g.t - 80) / 8) * 460 * (g.t > 120 ? 1 - (g.t - 120) / 20 : 1); c.globalCompositeOperation = 'lighter'; const gr = c.createLinearGradient(0, -hh, 0, 0); gr.addColorStop(0, 'rgba(255,200,80,0)'); gr.addColorStop(0.3, 'rgba(255,140,40,0.9)'); gr.addColorStop(1, '#fff0a0'); c.fillStyle = gr; c.fillRect(g.x - 46, -hh, 92, hh); } c.restore(); } },
  }),
  // ------------------------------------------------ Final Edge
  () => stageBase({
    id: 'edge', name: 'FINAL EDGE', sub: 'One flat stage. No platforms. No excuses.',
    solids: [{ x: -460, y: 0, w: 920, h: 140 }],
    paint() { const c0 = mkC(VW, VH), c = c0.getContext('2d'), R = rng(13); grad(c, VW, VH, ['#04020a', '#1a0a3a', '#3a0a4a', '#0a0414']); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${R() * 0.9})`; c.fillRect(R() * VW, R() * VH, 1.6, 1.6); }
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glow(c, R() * VW, R() * VH * 0.7, 260, `rgba(${100 + R() * 150 | 0},60,${180 + R() * 70 | 0},0.25)`); c.translate(VW / 2, 260); for (let k = 0; k < 4; k++) { c.rotate(0.6); c.strokeStyle = `rgba(200,150,255,${0.2 - k * 0.04})`; c.lineWidth = 30; c.beginPath(); c.ellipse(0, 0, 400 - k * 60, 80, 0, 0, TAU); c.stroke(); } c.restore();
      return c0; },
    drawStage(c) { for (const s of this.solids) drawSolid(c, s, '#2a1a4a', '#140a24', '#0a0414', '#c080ff'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(200,140,255,0.6)'; c.fillRect(-460, -2, 920, 3); c.restore(); },
  }),
];
