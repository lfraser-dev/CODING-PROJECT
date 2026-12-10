'use strict';
// A library of special-move templates. Every fighter's alternative specials are built from these,
// tinted and tuned per fighter. Each template returns a move object for the Fighter move system.

// ---------- projectile art ----------
const PD = {
  orb: (col) => (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, p.r * 2.4, col); circle(c, p.x, p.y, p.r * 0.55, '#fff', 0); c.restore(); },
  bolt: (col) => (c, p) => { const a = Math.atan2(p.vy, p.vx); c.save(); c.translate(p.x, p.y); c.rotate(a); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, p.r * 2.2, col); c.fillStyle = '#fff'; rr(c, -p.r * 1.6, -p.r * 0.35, p.r * 2.4, p.r * 0.7, p.r * 0.35); c.fill(); c.restore(); },
  fire: () => (c, p) => { const k = p.t / p.life; c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, p.r * (1.6 + k * 1.5), `rgba(255,${160 - k * 100 | 0},40,${0.9 - k * 0.6})`); c.restore(); },
  rock: (col) => (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.t * 0.2); poly(c, [[-p.r, -p.r * 0.3], [-p.r * 0.4, -p.r], [p.r * 0.6, -p.r * 0.8], [p.r, p.r * 0.1], [p.r * 0.4, p.r * 0.9], [-p.r * 0.7, p.r * 0.7]], col, 4); c.restore(); },
  blade: (col) => (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.t * 0.5); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); poly(c, [[0, -3], [p.r * 1.3, -6], [p.r * 1.5, 0], [0, 4]], col, 3); } circle(c, 0, 0, 5, '#fff', 2); c.restore(); },
  bomb: (col) => (c, p) => { circle(c, p.x, p.y, p.r, col, 4); c.fillStyle = p.t % 10 < 5 ? '#ff3a1a' : '#fff'; c.beginPath(); c.arc(p.x + 3, p.y - p.r, 3, 0, TAU); c.fill(); },
  wave: (col) => (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(p.x, p.y); c.scale(p.face, 1); const g = c.createLinearGradient(-50, 0, 20, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.moveTo(-60, 14); c.quadraticCurveTo(0, -36, 20, 14); c.fill(); c.restore(); },
};
const SP = {};
const tagOf = (f) => f.moveName;
// ---------- neutral / side projectiles ----------
SP.bolt = (o) => ({ pose: o.pose || 'cast', f: o.f || 28, act: o.at || 9, update: (f, mf) => {
  const n = o.n || 1; for (let k = 0; k < n; k++) if (mf === (o.at || 9) + k * (o.gap || 4)) {
    if (o.sfx !== false) (o.boom ? Audio_.boom() : Audio_.shoot());
    const spread = o.spread || [0]; const tag = tagOf(f);
    for (const sa of spread) { const a = sa + (o.jitter ? rand(-o.jitter, o.jitter) : 0) + (o.up || 0), sp = o.spd || 14;
      const p = shot(f, { vx: f.face * Math.cos(a) * sp, vy: -Math.sin(a) * sp + (o.vy || 0), grav: o.grav || 0, bounce: o.bounce, r: o.r || 10, dmg: o.dmg || 5, kb: o.kb || 3, kg: o.kg || 0.35, ang: o.ang || 35, life: o.life || 50, pierce: o.pierce, col: o.col, tag, dx: o.dx || 50, dy: o.dy || -56, drawFn: (o.draw || PD.orb)(o.col),
        update2: o.home ? (q) => { const g = nearestFoe(f); if (!g) return; const s = Math.hypot(q.vx, q.vy), a1 = Math.atan2(g.cy - q.y, g.x - q.x), cur = Math.atan2(q.vy, q.vx); let d = Math.atan2(Math.sin(a1 - cur), Math.cos(a1 - cur)); const na = cur + clamp(d, -o.home, o.home); q.vx = Math.cos(na) * s; q.vy = Math.sin(na) * s; } : o.trail ? (q) => { if (q.t % 2 === 0) fxAdd({ kind: 'spark', x: q.x, y: q.y, vx: 0, vy: 0, col: o.col, life: 12, r: q.r * 0.5 }); } : null,
        onHit: o.boomR ? (q) => q.end() : null, onEnd: o.boomR ? (q) => explode(f, q.x, q.y, o.boomR, o.boomDmg || 10, 6, 0.85, o.col, tag) : null });
      if (o.boomR) { p.dmg = 1; p.kb = 0; p.kg = 0; }
    }
    if (o.recoil) f.vx -= f.face * o.recoil;
  } } });
SP.charge = (o) => { const m = SP.bolt(Object.assign({}, o, { at: o.at || 14 })); m.hold = [(o.at || 14) - 2, o.max || 50]; m.holdBtn = 'spc'; m.pose = o.pose || 'charge';
  const up = m.update; m.update = (f, mf) => { if (mf === (o.at || 14)) { const k = f.charge / (o.max || 50); const save = { r: o.r, dmg: o.dmg, kg: o.kg, spd: o.spd }; o.r = (save.r || 10) * (1 + k * 1.2); o.dmg = (save.dmg || 5) * (1 + k * 1.6); o.kg = (save.kg || 0.4) * (1 + k * 0.9); o.spd = (save.spd || 12) * (1 + k * 0.3); up(f, mf); Object.assign(o, save); } }; return m; };
SP.beam = (o) => ({ pose: o.pose || 'shoot', f: o.f || 44, act: o.at || 20, start: (f) => (f.var.aim = 0), update: (f, mf) => {
  if (mf < (o.at || 20)) { if (mf % 3 === 0) fxAdd({ kind: 'spark', x: f.x + f.face * 60 + rand(-14, 14), y: f.y - 58 + rand(-14, 14), vx: -f.face * 1.5, vy: 0, col: o.col, life: 10, r: 4 }); return; }
  if (mf !== (o.at || 20)) return;
  const x0 = f.x + f.face * 60, y = f.y - 58, L = o.len || 520, x1 = x0 + f.face * L; Audio_.boom(); B.shake = Math.max(B.shake, 6);
  fxAdd({ kind: 'draw', life: 16, fn: (c, q, k) => { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = o.col; c.fillRect(Math.min(x0, x1), y - 16 * (1 - k), L, 32 * (1 - k)); c.fillStyle = '#fff'; c.fillRect(Math.min(x0, x1), y - 5 * (1 - k), L, 10 * (1 - k)); c.restore(); } });
  for (const g of B.fighters) { if (g === f || !g.canBeHit()) continue; const b = g.hurt(); if (y > b.y - 14 && y < b.y + b.h + 14 && g.x > Math.min(x0, x1) - 20 && g.x < Math.max(x0, x1) + 20) g.takeHit(f, { dmg: o.dmg || 12, kb: o.kb || 5, kg: o.kg || 0.8, ang: o.ang || 30, dir: f.face, hitstop: 6, col: o.col, proj: true, tag: f.moveName }); }
} });
SP.spray = (o) => ({ pose: o.pose || 'shoot', f: o.f || 42, start: (f) => (f.var.aim = 0), update: (f, mf) => { if (mf >= 8 && mf <= (o.dur || 28) && mf % 2 === 0) { if (mf % 6 === 0) Audio_.noise(0.08, 0.1, 900);
  shot(f, { vx: f.face * (o.spd || 9) + f.vx * 0.3, vy: rand(-1.4, 1.4) + (o.vy || 0), r: o.r || 14, dmg: o.dmg || 1.4, kb: 1.2, kg: mf > (o.dur || 28) - 4 ? 0.5 : 0.05, ang: 30, life: o.life || 20, pierce: true, col: o.col, tag: tagOf(f), dx: 60, dy: -56, solid: false, drawFn: (o.draw || PD.fire)(o.col) }); } } });
SP.nova = (o) => ({ pose: 'cast', f: o.f || 38, act: o.at || 14, posefn: (f, P, mf) => { if (mf > (o.at || 14)) { P.aF = [2.4, 0.1]; P.aB = [-2.4, 0.1]; } }, update: (f, mf) => { if (mf === (o.at || 14)) { explode(f, f.x, f.cy, o.r || 80, o.dmg || 10, o.kb || 6, o.kg || 0.75, o.col, f.moveName); } else if (mf < (o.at || 14) && mf % 2 === 0) fxAdd({ kind: 'ring', x: f.x, y: f.cy, col: o.col, r: 30, life: 8 }); } });
SP.boomerang = (o) => ({ pose: 'throw', f: o.f || 32, act: 10, update: (f, mf) => { if (mf !== 10 || (f.var.boom && !f.var.boom.dead)) return; Audio_.swing();
  const p = shot(f, { vx: f.face * (o.spd || 15), r: o.r || 14, dmg: o.dmg || 7, kb: 4, kg: 0.5, ang: 40, life: 140, pierce: true, solid: false, col: o.col, dx: 40, dy: -58, drawFn: (o.draw || PD.blade)(o.col) });
  p.update2 = (q) => { if (!q.back) { q.vx -= q.face * 0.5; if (sign(q.vx) !== q.face) { q.back = true; q.hitset = new Set(); } } else { const a = Math.atan2(f.cy - q.y, f.x - q.x), s = Math.min(16, Math.hypot(q.vx, q.vy) + 0.6); q.vx = Math.cos(a) * s; q.vy = Math.sin(a) * s; if (Math.hypot(f.x - q.x, f.cy - q.y) < 40) q.dead = true; } };
  f.var.boom = p; } });
SP.wave = (o) => ({ pose: 'pound', f: o.f || 36, act: 14, update: (f, mf) => { if (mf !== 14) return; const y = f.ground ? f.ground.y : f.y; B.shake = Math.max(B.shake, 6); Audio_.boom(); dust(f.x, y, 6);
  for (const d of o.both ? [-1, 1] : [f.face]) { const p = shot(f, { x: f.x + d * 30, y: y - 16, vx: d * (o.spd || 11), r: 22, dmg: o.dmg || 9, kb: 5, kg: 0.6, ang: 70, life: o.life || 40, pierce: true, solid: false, col: o.col, face: d, drawFn: PD.wave(o.col) }); p.update2 = (q) => { if (q.t % 3 === 0) dust(q.x, y, 1); }; } } });
SP.mine = (o) => ({ pose: 'cast', f: 30, act: 12, update: (f, mf) => { if (mf !== 12) return; if (f.var.mine && !f.var.mine.dead) f.var.mine.end(); const y = f.ground ? f.ground.y : f.y;
  const r = shot(f, { x: f.x + f.face * 40, y: y - 8, vx: 0, r: 22, dmg: 0, life: 900, solid: false, col: o.col, tag: f.moveName });
  r.update = function () { this.t++; if (!f.ground && this.t < 2) this.y = y - 8; if (this.t < 30) return;
    if (o.turret) { if (this.t % 45 === 0) { const g = nearestFoe(f); if (g) { const a = Math.atan2(g.cy - this.y + 10, g.x - this.x); Audio_.shoot(); const q = shot(f, { x: this.x, y: this.y - 20, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, r: 7, dmg: 3, kb: 2, kg: 0.2, ang: 35, life: 50, col: o.col, tag: this.tag, drawFn: PD.bolt(o.col) }); } } if (this.t > 420) this.dead = true; return; }
    for (const g of B.fighters) if (g !== f && g.canBeHit() && circleRect(this.x, this.y, this.r, g.hurt())) { explode(f, this.x, this.y - 10, o.r || 70, o.dmg || 12, 7, 0.85, o.col, this.tag); this.dead = true; return; }
    if (this.t > this.life) this.dead = true; };
  r.drawFn = o.turret ? (c, p) => { rr(c, p.x - 16, p.y - 6, 32, 12, 3); fillOut(c, '#4a4e54', 3); rr(c, p.x - 6, p.y - 28, 12, 22, 3); fillOut(c, '#3a3e44', 3); circle(c, p.x, p.y - 30, 7, o.col, 3); } : (c, p) => { c.save(); c.globalAlpha = p.t < 30 ? 0.4 : 0.75 + Math.sin(p.t * 0.25) * 0.25; circle(c, p.x, p.y, 11, '#3a3a3a', 3); c.fillStyle = o.col; c.beginPath(); c.arc(p.x, p.y - 2, 5, 0, TAU); c.fill(); c.restore(); };
  f.var.mine = r; } });
// ---------- movement / melee specials ----------
SP.dash = (o) => ({ pose: o.pose || 'lunge', f: o.f || 38, once: true, grav: 0.15, noDrift: true, keepVx: true,
  hits: o.multi ? [h(6, 22, 30, -50, 36, 2, 1.5, 0.02, 25, { rehit: 4 }), h(24, 27, 40, -50, 40, o.dmg || 7, 7, o.kg || 0.85, 40, { g: 1 })] : [h(6, 20, 30, -50, 38, o.dmg || 11, 7, o.kg || 0.85, o.ang || 38)],
  update: (f, mf) => { if (mf === 4 && o.armor) f.armor = 18; if (mf >= 6 && mf <= (o.multi ? 22 : 20)) { f.vx = f.face * (o.spd || 13); if (!f.ground) f.vy = Math.min(f.vy, 1); if (mf % 2 === 0) fxAdd({ kind: 'spark', x: f.x - f.face * 10, y: f.cy + rand(-24, 24), vx: -f.face * 3, vy: 0, col: o.col, life: 14, r: 5 }); } else if (mf > 20) f.vx *= 0.8; } });
SP.blink = (o) => ({ pose: 'lunge', f: 34, once: true, grav: 0.1, noDrift: true, act: 8, update: (f, mf) => { if (mf === 5) f.intang = 8; if (mf !== 8) return;
  const x0 = f.x, y = f.y - 50, x1 = f.x + f.face * (o.dist || 220); sparks(f.x, f.cy, 12, o.col, 7); f.x = x1; f.vx = f.face * 2; if (!f.ground) f.vy = -2; f.ground = null; Audio_.swing();
  fxAdd({ kind: 'draw', life: 18, fn: (c, q, k) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = o.col; c.lineWidth = 14 * (1 - k); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore(); } });
  for (const g of B.fighters) { if (g === f || !g.canBeHit()) continue; const b = g.hurt(); if (y > b.y - 20 && y < b.y + b.h + 20 && g.x > Math.min(x0, x1) - 20 && g.x < Math.max(x0, x1) + 20) g.takeHit(f, { dmg: o.dmg || 10, kb: 6, kg: 0.8, ang: 40, dir: f.face, hitstop: 8, col: o.col }); } } });
SP.cmdGrab = (o) => ({ pose: 'grab', f: 40, once: true, noDrift: true, keepVx: true, grav: 0.3, autoThrow: { dmg: o.dmg || 14, kb: 8, kg: o.kg || 0.95, ang: o.ang || 50, col: o.col, tag: 's_side' },
  hits: [h(8, 20, 36, -50, 32, 0, 0, 0, 0, { grab: true, grabAir: true })], update: (f, mf) => { if (mf >= 8 && mf <= 20) { f.vx = f.face * (o.spd || 10); if (mf % 3 === 0) fxAdd({ kind: 'spark', x: f.x + f.face * 40, y: f.cy, vx: 0, vy: 0, col: o.col, life: 10, r: 8 }); } else f.vx *= 0.8; } });
SP.lash = (o) => ({ pose: 'jab', f: 36, hits: [h(12, 15, 80, -54, 26, 4, 3, 0.3, 30), h(14, 17, o.reach || 150, -54, 30, o.dmg || 11, 7, 0.9, o.ang || 35, { g: 1 })], posefn: (f, P) => { P.aF = [1.6, 0]; },
  update: (f, mf) => { if (mf === 12) { const fx = f.x, fy = f.y - 56, d = f.face, L = o.reach || 150; fxAdd({ kind: 'draw', life: 12, fn: (c, q, k) => { c.save(); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.moveTo(fx + d * 30, fy); for (let i = 0; i <= 10; i++) c.lineTo(fx + d * (30 + i * L / 10), fy + Math.sin(i + k * 6) * 6 * (1 - i / 10)); c.stroke(); c.lineWidth = 5; c.strokeStyle = o.col; c.stroke(); c.restore(); } }); } } });
SP.spin = (o) => ({ pose: 'spin', f: o.f || 40, hits: [h(6, 28, 0, -46, o.r || 52, 1.6, 1, 0.03, 50, { rehit: 4 }), h(30, 33, 0, -46, (o.r || 52) + 6, o.dmg || 6, 7, 0.75, 60, { g: 1 })], update: (f, mf) => { if (!f.ground) f.vy = Math.min(f.vy, 2); if (mf % 3 === 0 && mf < 28) ring(f.x, f.cy, o.col, o.r || 52, 6); } });
// ---------- recoveries ----------
SP.rise = (o) => Object.assign(rise(o.vy || 18, { at: o.at || 5, steer: o.steer || 4, spinRise: o.spin, hits: o.spin ? [h(5, 18, 0, -50, 42, 2, 1, 0.05, 85, { rehit: 4 }), h(19, 22, 0, -80, 44, o.dmg || 6, 7, 0.8, 85, { g: 1 })] : [h(5, 12, 0, -60, 44, o.dmg || 8, 6, 0.75, 82)], trail: (f) => sparks(f.x, f.y - 10, 2, o.col, 4) }),
  o.boom ? { start: (f) => { explode(f, f.x, f.y + 10, 70, 10, 6, 0.7, o.col, 's_up'); } } : {});
SP.teleUp = (o) => ({ pose: 'cast', f: 30, helpless: true, ledgeOk: true, grav: 0, noDrift: true, act: 8, update: (f, mf, p) => { if (mf < 8) { f.vx *= 0.7; f.vy *= 0.7; } if (mf === 4) f.intang = 12;
  if (mf === 8) { let dx = p.x, dy = p.y; if (Math.hypot(dx, dy) < 0.4) { dx = 0; dy = -1; } const a = Math.atan2(dy, dx); sparks(f.x, f.cy, 16, o.col, 8); f.x += Math.cos(a) * (o.dist || 210); f.y += Math.sin(a) * (o.dist || 210); f.ground = null; f.vx = Math.cos(a) * 3; f.vy = Math.sin(a) * 3; sparks(f.x, f.cy, 16, o.col, 8); Audio_.ui(); if (o.dmg) explode(f, f.x, f.cy, 60, o.dmg, 5, 0.6, o.col, 's_up'); }
  if (mf > 8) f.vy = Math.min(f.vy + 0.3, 4); } });
SP.hover = (o) => ({ pose: 'rise', f: o.f || 80, helpless: true, ledgeOk: true, noDrift: true, grav: 0, hits: o.dmg ? [h(6, 70, 0, -40, 40, 1.5, 1, 0.02, 80, { rehit: 8 })] : [],
  update: (f, mf, p) => { f.ground = null; if (mf < 34) f.vy = Math.max(f.vy - 1.1, -(o.lift || 8)); else f.vy = Math.min(f.vy + 0.15, 1.6); f.vx = clamp(f.vx + p.x * 0.5, -6, 6) * 0.98; if (mf % 3 === 0) fxAdd({ kind: 'spark', x: f.x + rand(-16, 16), y: f.y + 4, vx: 0, vy: 3, col: o.col, life: 14, r: 5 }); } });
// ---------- down specials ----------
SP.slam = (o) => { const ground = { pose: 'pound', f: 46, hits: [h(18, 22, 50, -10, o.r || 60, o.dmg || 13, 8, 0.9, 62), h(18, 22, -50, -10, o.r || 60, o.dmg || 13, 8, 0.9, 62, { back: true })],
  update: (f, mf) => { if (mf === 18 && f.ground) { B.shake = 12; Audio_.boom(); ring(f.x, f.y, o.col, 90, 16); dust(f.x - 40, f.y, 6, -1); dust(f.x + 40, f.y, 6, 1); } } };
  ground.start = (f) => { if (!f.ground) { f.vy = -5; f.move = Object.assign({}, ground, { start: null, f: 999, grav: 1.5, hits: [h(10, 999, 0, 2, 32, 11, 5, 0.8, -75, { spike: true })], onLand: (g) => { g.move = ground; g.mf = 16; g.vy = 0; } }); } }; return ground; };
SP.counter = (o) => ({ pose: 'guard', f: 44, update: (f, mf) => { f.var.counterMul = o.mul || 1.3; f.counter = mf >= 4 && mf <= (o.window || 24) ? 1 : 0; } });
SP.reflect = (o) => ({ pose: 'guard', f: 36, update: (f, mf) => { if (mf === 4) { f.reflectT = 22; Audio_.shield(); } } , posefn: (f, P) => { P.aF = [1.6, 0.4]; } });
SP.heal = (o) => ({ pose: 'charge', f: 60, act: 30, update: (f, mf) => { if (mf < 30 && mf % 4 === 0) fxAdd({ kind: 'spark', x: f.x + rand(-20, 20), y: f.y - rand(0, f.h), vx: 0, vy: -2, col: o.col, life: 18, r: 5 });
  if (mf === 30) { if ((f.var.healAt || -9999) + 900 < B.frame) { f.var.healAt = B.frame; const amt = o.amt || 12; f.pct = Math.max(0, f.pct - amt); popText(f.x, f.y - f.h - 20, '-' + amt + '%', '#8aff8a', 28); ring(f.x, f.cy, o.col, 70, 18); Audio_.ok(); } else { popText(f.x, f.y - f.h - 20, 'NOT READY', '#aaa', 18); } } } });
SP.buff = (o) => ({ pose: 'charge', f: 40, act: 20, update: (f, mf) => { if (mf === 20) { if ((f.var.buffAt || -9999) + 900 < B.frame) { f.var.buffAt = B.frame; f.buffT = 420; f.buffCol = o.col; popText(f.x, f.y - f.h - 20, 'POWER UP!', o.col, 26); ring(f.x, f.cy, o.col, 80, 18); Audio_.ok(); } else popText(f.x, f.y - f.h - 20, 'NOT READY', '#aaa', 18); } } });

// ---------- every fighter's loadout: 3 options per special slot ----------
const REQ = { neutral: 3, side: 3, up: 2, down: 3 }; // KOs with the previous option needed to unlock the next
const LOADOUTS = {};
function opt(name, desc, move) { return { name, desc, move }; }
function buildLoadouts() {
  const L = (ch, n, s, u, d) => { LOADOUTS[ch.id] = { neutral: n, side: s, up: u, down: d }; for (const k in LOADOUTS[ch.id]) LOADOUTS[ch.id][k].forEach((o) => (o.move.land = o.move.land || 12)); };
  const base = (ch, k, name, desc) => opt(name, desc, ch.moves['s_' + k]);
  L(AUREX,
    [base(AUREX, 'neutral', 'Bolt Volley', 'Three explosive bolts'), opt('Plasma Shot', 'Hold to charge a searing plasma orb', SP.charge({ col: 'rgba(90,170,255,0.9)', dmg: 7, r: 12, spd: 11, kg: 0.6, max: 50 })), opt('Purging Flame', 'A short, roaring cone of fire', SP.spray({ col: 'orange', dmg: 1.6 }))],
    [base(AUREX, 'side', 'Chain Rush', 'Lunge with a grinding blade'), opt('Shield Bash', 'An armoured charge that shrugs off hits', SP.dash({ col: '#ffcf5a', armor: true, dmg: 12, spd: 11 })), opt('Krak Grenade', 'Lob a grenade that bursts on contact', SP.bolt({ pose: 'throw', col: '#ffb040', spd: 10, up: 0.6, grav: 0.45, bounce: 0.4, r: 9, boomR: 80, boomDmg: 13, life: 70, draw: PD.bomb }))],
    [base(AUREX, 'up', 'Jump-Pack Ascent', 'A burning vertical boost'), opt('Crusader Spin', 'A spinning rise that shreds anyone above', SP.rise({ vy: 17, spin: true, col: '#ffcf5a' })), opt('Burst Ignition', 'An explosive launch that blasts the ground below', SP.rise({ vy: 20, boom: true, col: '#ff8a3a' }))],
    [base(AUREX, 'down', 'Aegis Slam', 'Plunge and smash a shockwave'), opt('Iron Halo', 'A shield that reflects projectiles', SP.reflect({ col: '#ffcf5a' })), opt('Battle Hymn', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#ffcf5a' }))]);
  L(ROOK,
    [base(ROOK, 'neutral', 'Rifle Burst', 'A four-round burst'), opt('Railshot', 'A charged beam across the whole stage', SP.beam({ col: 'rgba(110,200,255,0.9)', dmg: 13, len: 700 })), opt('Breacher', 'A five-pellet shotgun blast', SP.bolt({ pose: 'shoot', col: 'rgba(255,200,80,0.9)', spread: [-0.24, -0.12, 0, 0.12, 0.24], spd: 15, r: 6, dmg: 2.4, life: 16, kb: 3, kg: 0.35, draw: PD.bolt, recoil: 4 }))],
    [base(ROOK, 'side', 'Frag Grenade', 'Bouncing grenade, big blast'), opt('Napalm Shell', 'A heavier shell with a wider blast', SP.bolt({ pose: 'throw', col: '#ff6a1a', spd: 11, up: 0.4, grav: 0.5, r: 10, boomR: 110, boomDmg: 11, life: 70, draw: PD.bomb })), opt('Combat Slide', 'Slide in low and launch them', SP.dash({ col: '#ffb040', dmg: 10, spd: 14, ang: 70, pose: 'low' }))],
    [base(ROOK, 'up', 'Jet Booster', 'Steerable thrust'), opt('Grapple Launch', 'Fire a grapple and zip upward', SP.teleUp({ col: '#ffb040', dist: 230 })), opt('Hellpod Hop', 'A huge spring jump with an explosion', SP.rise({ vy: 21, boom: true, col: '#ff8a1a' }))],
    [base(ROOK, 'down', 'Orbital Beacon', 'Call down a strike from orbit'), opt('Sentry Turret', 'Deploy a turret that shoots at enemies', SP.mine({ col: '#ff8a1a', turret: true })), opt('Stim Shot', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#8aff8a' }))]);
  L(ZIPPA,
    [base(ZIPPA, 'neutral', 'Spark Shot', 'A fast zap'), opt('Chain Lightning', 'A seeking bolt of lightning', SP.bolt({ col: 'rgba(255,240,100,0.9)', spd: 10, home: 0.07, dmg: 6, life: 80, trail: true })), opt('Thunderclap', 'A burst of lightning all around you', SP.nova({ col: '#fff27a', r: 80, dmg: 9 }))],
    [base(ZIPPA, 'side', 'Bolt Dash', 'Blinding tackle'), opt('Blink Strike', 'Teleport through enemies', SP.blink({ col: '#fff27a', dmg: 9, dist: 240 })), opt('Static Disc', 'A boomerang disc of lightning', SP.boomerang({ col: '#ffe23a', dmg: 6 }))],
    [base(ZIPPA, 'up', 'Updraft Kick', 'A spinning rising kick'), opt('Lightning Leap', 'Teleport in any direction', SP.teleUp({ col: '#fff27a', dist: 230 })), opt('Cyclone', 'A whirling, hovering climb', SP.hover({ col: '#fff27a', dmg: true, lift: 9 }))],
    [base(ZIPPA, 'down', 'Static Drill', 'Spin drill / dive kick'), opt('Overcharge', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#fff27a' })), opt('Ground Spark', 'Send a spark racing along the floor', SP.wave({ col: 'rgba(255,240,100,0.9)', spd: 14 }))]);
  L(BOPPO,
    [base(BOPPO, 'neutral', 'Bounce Ball', 'A ball that keeps bouncing'), opt('Rocket Fist', 'Fire your fist like a rocket', SP.bolt({ pose: 'jab', col: '#e83a3a', spd: 15, r: 14, dmg: 9, kb: 5, kg: 0.7, draw: (col) => (c, p) => { circle(c, p.x, p.y, 14, col, 4); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x - p.face * 18, p.y, 16, 'rgba(255,160,60,0.8)'); c.restore(); } })), opt('Bubble Shield', 'Reflect projectiles back', SP.reflect({ col: '#5ae8ff' }))],
    [base(BOPPO, 'side', 'Spring Punch', 'A stretchy long punch'), opt('Wheel Roll', 'Roll through foes as a wheel', SP.dash({ col: '#5ae8ff', multi: true, spd: 12, pose: 'pound' })), opt('Magnet Grab', 'Dash, grab and hurl', SP.cmdGrab({ col: '#5ae8ff', dmg: 12 }))],
    [base(BOPPO, 'up', 'Coil Launch', 'A big spring jump'), opt('Propeller', 'Hover with a head propeller', SP.hover({ col: '#5ae8ff', lift: 8, f: 90 })), opt('Super Spring', 'The highest jump in the game', SP.rise({ vy: 24, col: '#5ae8ff', steer: 2 }))],
    [base(BOPPO, 'down', 'Ground Pound', 'Bounce off the ground'), opt('Bolt Mine', 'Drop a proximity mine', SP.mine({ col: '#5ae8ff' })), opt('Reboot', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#5ae8ff' }))]);
  L(GRUMM,
    [base(GRUMM, 'neutral', 'Boulder Toss', 'Hurl a huge rock'), opt('Crystal Shards', 'Three sharp crystals', SP.bolt({ pose: 'throw', col: '#8affc0', spread: [0.2, 0, -0.2], spd: 12, r: 10, dmg: 5, draw: PD.rock })), opt('Rock Wave', 'Shockwaves in both directions', SP.wave({ col: 'rgba(170,160,140,0.95)', both: true, dmg: 10 }))],
    [base(GRUMM, 'side', 'Landslide Charge', 'An armoured charge'), opt('Titan Grip', 'Grab and slam', SP.cmdGrab({ col: '#8affc0', dmg: 17, kg: 1.05 })), opt('Rolling Boulder', 'Curl up and roll over them', SP.dash({ col: '#a89c88', multi: true, armor: true, spd: 10, pose: 'pound' }))],
    [base(GRUMM, 'up', 'Pillar Rise', 'Ride a stone pillar'), opt('Geyser Leap', 'Blast upward on a geyser', SP.rise({ vy: 19, boom: true, col: '#8affc0' })), opt('Tremor Spin', 'A spinning rocky climb', SP.rise({ vy: 16, spin: true, col: '#a89c88' }))],
    [base(GRUMM, 'down', 'Quake Stomp', 'A huge earthquake'), opt('Stone Skin', 'Counter and crush the attacker', SP.counter({ mul: 1.6 })), opt('Moss Mend', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#6ac850' }))]);
  L(SAYA,
    [base(SAYA, 'neutral', 'Wind Slash', 'A chargeable flying cut'), opt('Iai Beam', 'An instant, stage-long slash', SP.beam({ col: 'rgba(255,150,200,0.9)', dmg: 12, len: 560, at: 16, pose: 'swing' })), opt('Petal Storm', 'A stream of razor petals', SP.spray({ col: 'rgba(255,150,200,0.9)', draw: PD.orb, dmg: 1.4, spd: 11 }))],
    [base(SAYA, 'side', 'Flash Step', 'Teleport slash'), opt('Crescent Dash', 'A flurry of cuts on the run', SP.dash({ col: '#ff9ac0', multi: true, spd: 12 })), opt('Blade Toss', 'A spinning blade that returns', SP.boomerang({ col: '#e8eef8', dmg: 8 }))],
    [base(SAYA, 'up', 'Rising Moon', 'A spinning upward slash'), opt('Shadow Step', 'Vanish and reappear', SP.teleUp({ col: '#ff9ac0', dist: 220 })), opt('Falcon Rise', 'A fast climb with a strong strike', SP.rise({ vy: 19, col: '#ff9ac0', dmg: 11 }))],
    [base(SAYA, 'down', 'Counter', 'Parry and strike back'), opt('Mirror Stance', 'Reflect projectiles', SP.reflect({ col: '#ff9ac0' })), opt('Focus', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#ff9ac0' }))]);
  L(HEXA,
    [base(HEXA, 'neutral', 'Ember Orb', 'A chargeable fireball'), opt('Fire Spray', 'A stream of flame', SP.spray({ col: 'orange', dmg: 1.5 })), opt('Meteor', 'A heavy, arcing meteor that explodes', SP.bolt({ pose: 'throw', col: '#ff7a2a', spd: 9, up: 0.5, grav: 0.4, r: 16, boomR: 90, boomDmg: 14, life: 90, draw: PD.rock }))],
    [base(HEXA, 'side', 'Hex Bolt', 'A seeking hex'), opt('Flame Wheel', 'A burning wheel that returns', SP.boomerang({ col: '#ff7a2a', draw: PD.orb })), opt('Cursed Grasp', 'Snatch them and blast them away', SP.cmdGrab({ col: '#c080ff', dmg: 13 }))],
    [base(HEXA, 'up', 'Blink', 'Teleport in any direction'), opt('Broom Ride', 'A long, floaty hover', SP.hover({ col: '#ff7a2a', f: 100, lift: 8 })), opt('Fire Pillar', 'A flaming spin upward', SP.rise({ vy: 17, spin: true, col: '#ff7a2a' }))],
    [base(HEXA, 'down', 'Rune Trap', 'An exploding rune'), opt('Fire Ring', 'A burst of flame around you', SP.nova({ col: '#ff7a2a', r: 90, dmg: 11 })), opt('Witch Brew', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#c080ff' }))]);
  L(KESTREL,
    [base(KESTREL, 'neutral', 'Charged Arrow', 'Hold to power up, aim up or down'), opt('Triple Shot', 'Three arrows at once', SP.bolt({ pose: 'bow', col: '#a8ff7a', spread: [0.15, 0, -0.15], spd: 15, r: 8, dmg: 4, draw: () => arrowDraw })), opt('Piercing Bolt', 'A beam of wind straight through', SP.beam({ col: 'rgba(168,255,122,0.9)', dmg: 11, pose: 'bow' }))],
    [base(KESTREL, 'side', 'Hook Shot', 'Pull foes in'), opt('Boomerang Blade', 'A curved blade that returns', SP.boomerang({ col: '#d8c070' })), opt('Smoke Dash', 'Vanish in smoke and strike', SP.blink({ col: '#a8ff7a', dist: 200 }))],
    [base(KESTREL, 'up', 'Gale Leap', 'Leap and fire down'), opt('Wind Rider', 'Glide on the wind', SP.hover({ col: '#a8ff7a', lift: 9 })), opt('Cyclone Kick', 'A spinning, rising kick', SP.rise({ vy: 17, spin: true, col: '#a8ff7a' }))],
    [base(KESTREL, 'down', 'Arrow Rain', 'Arrows fall from the sky'), opt('Snare Trap', 'A hidden exploding trap', SP.mine({ col: '#a8ff7a' })), opt('Eagle Eye', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#a8ff7a' }))]);
  for (const ch of NEW_FIGHTERS) L(ch, ...ch.loadout());
}
