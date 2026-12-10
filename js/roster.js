'use strict';
// The eight original fighters of OMNICLASH: their stats, moves, specials and art.
const h = (s, e, x, y, r, dmg, kb, kg, ang, o = {}) => Object.assign({ s, e, x, y, r, dmg, kb, kg, ang }, o);
function stdNormals(R = 1, D = 1, T = 1) { // a shared moveset, scaled by reach (R), damage (D) and speed (T)
  const F = (n) => Math.round(n * T), H = (s, e, x, y, r, dmg, kb, kg, ang, o) => h(F(s), F(e), x * R, y, r * R, Math.round(dmg * D * 10) / 10, kb, kg, ang, o);
  return {
    jab: { pose: 'jab', f: F(16), hits: [H(3, 5, 38, -56, 22, 4, 2.5, 0.3, 45)], iasa: F(10) },
    ftilt: { pose: 'swing', f: F(30), hits: [H(8, 11, 50, -54, 30, 10, 6, 0.95, 36)] },
    utilt: { pose: 'up', f: F(28), hits: [H(7, 11, 16, -100, 32, 8, 5.5, 0.9, 86)] },
    dtilt: { pose: 'low', f: F(22), hits: [H(6, 8, 48, -12, 22, 7, 4, 0.6, 22)] },
    dash: { pose: 'lunge', f: F(32), keepVx: true, slide: 0.95, hits: [H(6, 12, 34, -46, 30, 9, 6, 0.7, 48)], update: (f, mf) => { if (mf > 12) f.vx *= 0.88; } },
    nair: { pose: 'nair', f: F(30), air: true, land: 8, hits: [H(5, 14, 0, -46, 42, 8, 4, 0.75, 45)] },
    fair: { pose: 'fair', f: F(34), air: true, land: 14, hits: [H(9, 12, 46, -54, 32, 12, 6, 1.0, 40)] },
    bair: { pose: 'bair', f: F(28), air: true, land: 10, hits: [H(7, 10, -48, -44, 28, 12, 7, 1.05, 40, { back: true })] },
    uair: { pose: 'uair', f: F(28), air: true, land: 8, hits: [H(6, 10, 8, -104, 32, 9, 5, 0.9, 88)] },
    dair: { pose: 'dair', f: F(36), air: true, land: 18, hits: [H(12, 15, 4, 6, 30, 13, 4, 0.9, -80, { spike: true })] },
    grab: { pose: 'grab', f: F(28), swing: false, hits: [h(6, 8, 36 * R, -50, 26, 0, 0, 0, 0, { grab: true })] },
    getup: { pose: 'swing', f: 24, hits: [h(7, 11, 40, -34, 38, 7, 5, 0.5, 40)] },
  };
}
const projs = (p) => B.projs.push(p);
function shot(f, o) { const p = new Proj(f, Object.assign({ x: f.x + f.face * (o.dx || 40), y: f.y + (o.dy || -54) }, o)); projs(p); return p; }
function torso(c, R, wTop, wBot, col, fn) { // a torso from hip to shoulder in the rig's leaning frame
  const { hip, P, ch } = R; c.save(); c.translate(hip[0], hip[1]); c.rotate(P.lean);
  const L = ch.torso; poly(c, [[-wBot / 2, 6], [wBot / 2, 6], [wTop / 2 + 2, -L + 6], [wTop / 2 - 4, -L - 4], [-wTop / 2 + 4, -L - 4], [-wTop / 2 - 2, -L + 6]], col, 5);
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-80, -L - 10, 80 - wTop * 0.18, L + 30); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(-80, -L - 10, 160, 9); c.fillRect(wTop * 0.15, -L, 5, L); c.restore();
  if (fn) fn(c, L); c.restore();
}
const nearestFoe = (f) => { let best = null, bd = 1e9; for (const g of B.fighters) if (g !== f && g.state !== 'dead' && (!f.team || g.team !== f.team)) { const d = Math.hypot(g.x - f.x, g.cy - f.cy); if (d < bd) { bd = d; best = g; } } return best; };
const rise = (vy, o = {}) => Object.assign({ pose: 'rise', f: 36, helpless: true, ledgeOk: true, grav: 0.55, start: (f) => { f.var.rs = 0; }, update: (f, mf, p) => { if (mf === (o.at || 5)) { f.vy = -vy; f.ground = null; f.vx = (Math.abs(p.x) > 0.3 ? p.x : 0) * (o.steer || 3); dust(f.x, f.y, 5); Audio_.jump(); } if (o.trail && mf > (o.at || 5) && mf < 20) o.trail(f, mf); } }, o);

// ================================================================== AUREX
const AUREX = {
  id: 'aurex', name: 'AUREX', title: 'The Iron Paladin', cols: ['#b8202a', '#e8b030', '#ffcf5a'],
  blurb: 'Heavy power-armoured crusader. Chain-blade, bolt pistol, jump pack.',
  w: 54, h: 104, leg: 44, torso: 38, neck: 20, arm: 44, limbW: 15, weight: 1.35, walk: 3, run: 6.6, acc: 0.55, air: 4.3, airAcc: 0.35, jump: 14.5, djump: 13.5, grav: 0.8, fall: 12.5, ff: 17, jumps: 1,
  legCol: ['#7a1018', '#5a0c12'], armCol: ['#b8202a', '#8a1820'], handCol: '#3a3a42', footCol: '#3a3a42', reachVis: 46, slashCol: '#ffcf5a',
  drawBack(c, R) { const { sh, P } = R; c.save(); c.translate(sh[0] - 22, sh[1] + 10); c.rotate(P.lean); rr(c, -14, -10, 22, 46, 6); fillOut(c, '#4a4a52'); for (const x of [-10, -1]) { rr(c, x, 34, 8, 10, 3); fillOut(c, '#2a2a30', 3); }
    if (R.f.move && (R.f.moveName === 's_up') && R.f.mf > 4 && R.f.mf < 22) { c.globalCompositeOperation = 'lighter'; for (const x of [-6, 3]) { const L = 30 + Math.random() * 20; const g = c.createLinearGradient(0, 44, 0, 44 + L); g.addColorStop(0, '#fff6c0'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 4, 44); c.lineTo(x + 4, 44); c.lineTo(x, 44 + L); c.fill(); } } c.restore(); },
  drawTorso(c, R) { torso(c, R, 46, 34, '#b8202a', (c, L) => { poly(c, [[-14, -L + 8], [14, -L + 8], [10, -L + 30], [0, -L + 36], [-10, -L + 30]], '#e8b030', 3); circle(c, 0, -L + 20, 5, '#ffcf5a', 2); rr(c, -18, -6, 36, 10, 3); fillOut(c, '#3a3a42', 3); });
    const { sh, P } = R; c.save(); c.translate(sh[0] + 2, sh[1] + 2); c.rotate(P.lean); c.beginPath(); c.ellipse(0, 0, 25, 19, 0, 0, TAU); fillOut(c, '#b8202a'); c.beginPath(); c.ellipse(0, 4, 25, 8, 0, 0, Math.PI); c.lineWidth = 4; c.strokeStyle = '#e8b030'; c.stroke(); c.restore(); },
  drawHead(c) { rr(c, -15, -18, 30, 32, 10); fillOut(c, '#c8c8d0'); poly(c, [[-4, -18], [4, -18], [2, -34], [-14, -30]], '#b8202a', 3); rr(c, 2, -8, 14, 6, 2); fillOut(c, '#ffcf5a', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 10, -5, 16, 'rgba(255,200,80,0.6)'); c.restore(); for (let i = 0; i < 3; i++) { c.fillStyle = INK; c.fillRect(4 + i * 4, 4, 2, 6); } },
  drawWeapon(c, R) { // a long chain-blade
    rr(c, -6, -4, 14, 8, 3); fillOut(c, '#3a3a42', 3); rr(c, 8, -7, 58, 14, 4); fillOut(c, '#c8ccd4', 4); c.fillStyle = '#e8b030'; c.fillRect(8, -3, 56, 3);
    c.fillStyle = INK; const o = (B.frame * (R.P.slash ? 3 : 0.5)) % 8; for (let x = 10 + o; x < 64; x += 8) { c.beginPath(); c.moveTo(x, 7); c.lineTo(x + 4, 7); c.lineTo(x + 2, 12); c.fill(); }
  },
  moves: Object.assign(stdNormals(1.15, 1.12, 1.1), {
    s_neutral: { pose: 'shoot', f: 32, update: (f, mf) => { if ([8, 13, 18].includes(mf)) { Audio_.shoot(); shot(f, { vx: f.face * 19, r: 7, dmg: 3, kb: 2, kg: 0.2, ang: 30, life: 40, col: '#ffcf5a', dx: 70, dy: -62, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 18, 'rgba(255,200,80,0.8)'); c.restore(); rr(c, p.x - 9, p.y - 4, 18, 8, 3); fillOut(c, '#ffe080', 3); } }); f.vx -= f.face * 0.8; } } },
    s_side: { pose: 'lunge', f: 40, once: true, grav: 0.2, noDrift: true, keepVx: true, hits: [h(6, 24, 50, -54, 34, 2, 1.5, 0, 25, { g: 0, rehit: 5 }), h(26, 29, 56, -54, 38, 6, 7, 0.85, 38, { g: 1 })], update: (f, mf) => { if (mf >= 6 && mf <= 24) { f.vx = f.face * 11; if (!f.ground) f.vy = Math.min(f.vy, 1); if (mf % 3 === 0) sparks(f.x + f.face * 70, f.y - 54, 2, '#ffcf5a', 5); } else if (mf > 24) f.vx *= 0.8; } },
    s_up: rise(19, { at: 6, steer: 4, hits: [h(6, 14, 0, -60, 46, 8, 6, 0.7, 80)], trail: (f) => sparks(f.x - f.face * 22, f.y - 30, 2, '#ffb040', 4) }),
    s_down: { pose: 'pound', f: 46, ledgeOk: false, hits: [h(18, 22, 46, -10, 56, 15, 8, 0.95, 62), h(18, 22, -46, -10, 56, 15, 8, 0.95, 62, { back: true })],
      start: (f) => { f.var.plunge = !f.ground; if (f.var.plunge) { f.vy = -6; f.move = Object.assign({}, f.move, { hits: [h(10, 999, 0, 0, 34, 12, 5, 0.8, -75, { spike: true })], f: 999, grav: 1.6, onLand: (g) => { g.move = AUREX.moves.s_down; g.mf = 16; g.vy = 0; } }); } },
      update: (f, mf) => { if (mf === 18 && f.ground) { B.shake = 14; Audio_.boom(); ring(f.x, f.y, '#ffcf5a', 90, 18); dust(f.x - 40, f.y, 6, -1); dust(f.x + 40, f.y, 6, 1); } } },
  }),
};

// ================================================================== ROOK
const ROOK = {
  id: 'rook', name: 'ROOK', title: 'The Drop Trooper', cols: ['#2f4a6a', '#ff8a1a', '#ffb040'],
  blurb: 'Orbital shock trooper. Rifle bursts, frag grenades and an orbital strike beacon.',
  w: 46, h: 94, leg: 42, torso: 34, neck: 18, arm: 40, limbW: 12, weight: 1.0, walk: 3.6, run: 7.6, acc: 0.7, air: 5, airAcc: 0.45, jump: 15.5, djump: 14, grav: 0.78, fall: 12.5, ff: 18, jumps: 1,
  legCol: ['#3a3e44', '#2a2e34'], armCol: ['#2f4a6a', '#3a3e44'], handCol: '#2a2e34', footCol: '#1e2024',
  drawBack(c, R) { const { sh, P } = R; c.save(); c.translate(sh[0] - 18, sh[1] + 6); c.rotate(P.lean); rr(c, -10, -6, 18, 36, 4); fillOut(c, '#3a3e44'); line2(c, -2, -6, -6, -34, '#2a2e34'); circle(c, -6, -36, 3, B.frame % 30 < 15 ? '#ff3a1a' : '#5a1a10', 2);
    if (R.f.moveName === 's_up' && R.f.move && R.f.mf < 24) { c.globalCompositeOperation = 'lighter'; const L = 26 + Math.random() * 18, g = c.createLinearGradient(0, 30, 0, 30 + L); g.addColorStop(0, '#d8f0ff'); g.addColorStop(1, 'rgba(80,160,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, 30); c.lineTo(4, 30); c.lineTo(-1, 30 + L); c.fill(); } c.restore(); },
  drawTorso(c, R) { torso(c, R, 38, 30, '#2f4a6a', (c, L) => { rr(c, -15, -L + 4, 30, 18, 4); fillOut(c, '#3a3e44', 3); for (let i = 0; i < 3; i++) { rr(c, -12 + i * 9, -16, 7, 12, 2); fillOut(c, '#ff8a1a', 2); } }); },
  drawHead(c) { c.beginPath(); c.arc(0, -4, 16, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(16, 10); c.lineTo(-14, 10); c.closePath(); fillOut(c, '#3a3e44'); poly(c, [[2, -6], [17, -6], [17, -1], [10, -1], [10, 8], [5, 8], [5, -1], [2, -1]], '#ff8a1a', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 11, -3, 14, 'rgba(255,150,40,0.5)'); c.restore(); rr(c, -16, -10, 6, 14, 2); fillOut(c, '#2f4a6a', 3); },
  drawWeapon(c) { rr(c, -10, -5, 20, 10, 2); fillOut(c, '#3a3e44', 3); rr(c, 8, -5, 44, 8, 2); fillOut(c, '#4a4e54', 3); rr(c, 50, -3, 14, 4, 1); fillOut(c, '#2a2e34', 2); rr(c, 14, 3, 8, 12, 2); fillOut(c, '#2a2e34', 2); rr(c, 22, -10, 14, 5, 1); fillOut(c, '#ff8a1a', 2); },
  moves: Object.assign(stdNormals(1, 1, 1), {
    s_neutral: { pose: 'shoot', f: 34, start: (f) => (f.var.aim = 0), update: (f, mf) => { if ([8, 11, 14, 17].includes(mf)) { Audio_.shoot(); shot(f, { vx: f.face * 23, vy: rand(-0.6, 0.6), r: 6, dmg: 2.5, kb: 1.5, kg: 0.15, ang: 25, life: 36, dx: 76, dy: -58, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffd080'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 1.2, p.y - p.vy); c.stroke(); c.restore(); } }); } } },
    s_side: { pose: 'throw', f: 30, hits: [], act: 12, update: (f, mf) => { if (mf === 12) shot(f, { vx: f.face * 9 + f.vx * 0.3, vy: -8, grav: 0.45, bounce: 0.45, r: 9, dmg: 1, kb: 0, kg: 0, life: 75, dx: 20, dy: -80, onHit: (p) => p.end(), onEnd: (p) => explode(f, p.x, p.y, 72, 12, 6, 0.9, '#ffb040', 's_side'), drawFn: (c, p) => { circle(c, p.x, p.y, 9, '#4a5a3a', 3); c.fillStyle = p.t % 10 < 5 ? '#ff3a1a' : '#5a1a10'; c.fillRect(p.x - 2, p.y - 12, 4, 4); } }); } },
    s_up: Object.assign(rise(0, { at: 99 }), { pose: 'rise', f: 40, grav: 0.3, hits: [h(4, 24, 0, 10, 26, 2, 1, 0.1, -60, { rehit: 6 })], update: (f, mf, p) => { if (mf === 4) { f.ground = null; Audio_.jump(); } if (mf >= 4 && mf < 24) { f.vy = Math.max(f.vy - 1.6, -13); f.vx = clamp(f.vx + p.x * 0.6, -5, 5); } } }),
    s_down: { pose: 'throw', f: 34, act: 10, update: (f, mf) => {
      if (mf !== 10 || f.var.beacon) return;
      const b = shot(f, { vx: f.face * 7, vy: -6, grav: 0.5, r: 8, dmg: 0, life: 260, dx: 20, dy: -80, solid: false, drawFn: (c, p) => { circle(c, p.x, p.y, 8, '#3a3e44', 3); const on = p.t % 12 < 6; c.fillStyle = on ? '#ff3a1a' : '#5a1a10'; c.beginPath(); c.arc(p.x, p.y - 2, 3, 0, TAU); c.fill(); if (p.landed && on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 30, 'rgba(255,60,30,0.6)'); c.globalAlpha = 0.25; c.fillStyle = '#ff3a1a'; c.fillRect(p.x - 40, -2000, 80, 2000 + p.y); c.restore(); } } });
      b.canHitFighters = false; b.update = function () { this.t++; if (!this.landed) { this.vy += this.grav; this.x += this.vx; this.y += this.vy; const s = solidAt(this.x, this.y + 6) || B.stage.plats.find((q) => this.x > q.x && this.x < q.x + q.w && Math.abs(this.y - q.y) < 10 && this.vy > 0); if (s) { this.landed = true; this.y = s.y - 6; this.lt = this.t; } if (this.y > B.stage.blast.b) { this.dead = true; f.var.beacon = null; } } else if (this.t - this.lt === 55) { Audio_.boom(); B.shake = 16; fxAdd({ kind: 'beam', x: this.x, y0: -2000, y1: this.y + 8, w: 90, col: 'rgba(255,140,60,0.9)', life: 22 }); for (const g of B.fighters) if (g !== f && g.canBeHit() && Math.abs(g.x - this.x) < 54 && g.y > this.y - 900 && g.y < this.y + 60) g.takeHit(f, { dmg: 18, kb: 8, kg: 1.0, ang: 80, dir: sign(g.x - this.x) || 1, hitstop: 8, col: '#ffb040', tag: 's_down' }); sparks(this.x, this.y, 30, '#ffb040', 12); this.dead = true; f.var.beacon = null; } };
      f.var.beacon = b;
    } },
  }),
};
function line2(c, x0, y0, x1, y1, col) { c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

// ================================================================== ZIPPA
const ZIPPA = {
  id: 'zippa', name: 'ZIPPA', title: 'The Lightning Courier', cols: ['#7a3ad8', '#ffe23a', '#fff27a'],
  blurb: 'The fastest fighter alive. Rocket skates, spark shots and blinding dashes.',
  w: 40, h: 86, leg: 42, torso: 30, neck: 16, arm: 36, limbW: 10, weight: 0.8, walk: 4.5, run: 12, acc: 1.1, air: 6.2, airAcc: 0.6, jump: 16, djump: 14, grav: 0.85, fall: 13.5, ff: 19, jumps: 1,
  legCol: ['#2a1a4a', '#2a1a4a'], armCol: ['#7a3ad8', '#e8d0b8'], handCol: '#ffe23a', slashCol: '#fff27a',
  drawFoot(c, R) { rr(c, -9, -6, 24, 11, 4); fillOut(c, '#ffe23a', 3); c.fillStyle = INK; c.fillRect(-6, 5, 4, 4); c.fillRect(8, 5, 4, 4); if (R.f.state === 'run' || R.f.moveName === 's_side') { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, -12, 0, 14, 'rgba(255,240,120,0.8)'); c.restore(); } },
  drawBack(c, R) { const { sh, P, f } = R; c.save(); c.translate(sh[0], sh[1] - 4); const wv = Math.sin(B.frame * 0.4) * 4, sp = clamp(Math.abs(f.vx) / 6, 0.4, 2); poly(c, [[-4, -4], [-30 * sp, -8 + wv], [-22 * sp, 0 + wv], [-40 * sp, 4 - wv], [-6, 6]], '#ffe23a', 3); c.restore(); },
  drawTorso(c, R) { torso(c, R, 30, 26, '#7a3ad8', (c, L) => { poly(c, [[-4, -L + 6], [4, -L + 12], [-2, -L + 16], [6, -L + 24]], '#ffe23a', 0); c.lineWidth = 3; c.strokeStyle = '#ffe23a'; c.beginPath(); c.moveTo(-2, -L + 4); c.lineTo(4, -L + 12); c.lineTo(-3, -L + 16); c.lineTo(5, -L + 26); c.stroke(); }); },
  drawHead(c) { c.beginPath(); c.arc(0, -4, 14, 0, TAU); fillOut(c, '#e8d0b8'); poly(c, [[-14, -6], [-2, -20], [14, -12], [12, -2], [-6, -8], [-26, 2], [-30, -6]], '#ff6ac8', 3); rr(c, -4, -10, 20, 9, 4); fillOut(c, '#2a1a4a', 3); c.fillStyle = '#5ae8ff'; c.fillRect(2, -8, 12, 4); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(6, 4); c.lineTo(12, 3); c.stroke(); },
  moves: Object.assign(stdNormals(0.9, 0.85, 0.8), {
    s_neutral: { pose: 'cast', f: 22, update: (f, mf) => { if (mf === 8) { Audio_.shoot(); shot(f, { vx: f.face * 20, r: 10, dmg: 4, kb: 2, kg: 0.3, ang: 30, life: 30, dx: 50, dy: -56, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 22, 'rgba(255,240,100,0.9)'); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); for (let i = 1; i < 5; i++) c.lineTo(p.x - p.vx * i * 0.4, p.y + (i % 2 ? 6 : -6)); c.stroke(); c.restore(); } }); } } },
    s_side: { pose: 'lunge', f: 30, once: true, grav: 0, noDrift: true, keepVx: true, hits: [h(5, 18, 20, -48, 34, 9, 6, 0.75, 35)], update: (f, mf) => { if (mf >= 5 && mf <= 18) { f.vx = f.face * 20; f.vy = 0; fxAdd({ kind: 'spark', x: f.x, y: f.cy + rand(-20, 20), vx: -f.face * 2, vy: 0, col: '#fff27a', life: 14, r: 6 }); } else if (mf > 18) { f.vx *= 0.75; } } },
    s_up: rise(18, { at: 5, steer: 5, spinRise: true, hits: [h(5, 20, 0, -50, 40, 2, 1, 0.05, 85, { rehit: 4 }), h(21, 24, 0, -80, 40, 5, 6, 0.8, 85, { g: 1 })] }),
    s_down: { pose: 'spin', f: 36, hits: [h(4, 26, 0, -40, 44, 1.5, 1, 0.05, 50, { rehit: 4 }), h(28, 31, 0, -40, 50, 5, 6, 0.65, 70, { g: 1 })],
      start: (f) => { if (!f.ground) { f.move = { pose: 'stomp', f: 999, air: true, hits: [h(4, 999, 18, 4, 30, 9, 5, 0.7, 45)], noDrift: true, grav: 0, update: (g, mf) => { if (mf === 4) { g.vx = g.face * 12; g.vy = 16; } }, onLand: (g) => { g.move = null; g.vy = -8; g.vx = -g.face * 4; g.ground = null; g.set('air'); dust(g.x, g.y, 6); } }; } } },
  }),
};

// ================================================================== BOPPO
const BOPPO = {
  id: 'boppo', name: 'BOPPO', title: 'The Bounce Bot', cols: ['#e83a3a', '#f4f0e8', '#5ae8ff'],
  blurb: 'A cheerful spring-loaded robot. Triple jump, bouncing balls and a stretchy punch.',
  w: 50, h: 78, leg: 26, torso: 30, neck: 14, arm: 34, limbW: 12, weight: 0.95, walk: 3.4, run: 7, acc: 0.7, air: 5.2, airAcc: 0.55, jump: 17, djump: 15, grav: 0.8, fall: 12, ff: 17, jumps: 2,
  legCol: ['#b8b4ac', '#8a8680'], armCol: ['#b8b4ac', '#8a8680'], footCol: '#e83a3a',
  drawHand(c, hand) { circle(c, hand.e[0], hand.e[1], 10, '#e83a3a', 4); },
  drawHandB(c, hand) { circle(c, hand.e[0], hand.e[1], 9, '#a82a2a', 4); },
  drawTorso(c, R) { const { hip, P } = R; c.save(); c.translate(hip[0], hip[1] - 14); c.rotate(P.lean * 0.5); c.beginPath(); c.ellipse(0, -6, 28, 26, 0, 0, TAU); fillOut(c, '#e83a3a'); c.beginPath(); c.ellipse(-6, -14, 8, 6, -0.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill(); rr(c, -14, 4, 28, 10, 4); fillOut(c, '#f4f0e8', 3); c.restore(); },
  drawHead(c, R) { const f = R.f; rr(c, -16, -20, 34, 26, 8); fillOut(c, '#f4f0e8'); rr(c, -10, -16, 26, 18, 5); fillOut(c, '#1a2a3a', 3); const hurt = R.P.hurt, blink = B.frame % 140 < 6; c.fillStyle = '#5ae8ff'; if (hurt) { text(c, '× ×', 3, -7, 12, '#5ae8ff', 'center', 'sans-serif', 0); } else if (blink) c.fillRect(-4, -8, 16, 2); else { c.fillRect(-4, -12, 5, 9); c.fillRect(7, -12, 5, 9); } line2(c, 0, -20, -4, -32, INK); circle(c, -4, -34, 4, f.var.coil ? '#ffe23a' : '#5ae8ff', 3); },
  drawFront(c, R) { const f = R.f; if (f.moveName === 's_side' && f.move) { const mf = f.mf, ext = mf < 10 ? mf / 10 : mf < 20 ? 1 : Math.max(0, 1 - (mf - 20) / 12); const L = 20 + ext * 80, sy = R.sh[1] + 6; c.lineWidth = 4; c.strokeStyle = '#8a8680'; c.beginPath(); for (let i = 0; i <= 16; i++) { const x = 10 + (i / 16) * L, y = sy + (i % 2 ? -6 : 6); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); circle(c, 16 + L, sy, 16, '#e83a3a', 4); c.fillStyle = '#fff'; c.fillRect(10 + L, sy - 10, 6, 6); } },
  moves: Object.assign(stdNormals(0.95, 0.95, 0.95), {
    s_neutral: { pose: 'throw', f: 26, act: 9, update: (f, mf) => { if (mf === 9) { Audio_.jump(); shot(f, { vx: f.face * 8, vy: -4, grav: 0.5, bounce: 0.85, r: 13, dmg: 6, kb: 3, kg: 0.45, ang: 45, life: 110, dx: 30, dy: -60, drawFn: (c, p) => { circle(c, p.x, p.y, 13, '#5ae8ff', 4); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x - 4, p.y - 4, 4, 0, TAU); c.fill(); } }); } } },
    s_side: { pose: 'jab', f: 40, hits: [h(12, 17, 104, -44, 26, 14, 8, 0.95, 35)], posefn: (f, P) => { P.aF = [1.6, 0]; P.lean = 0.2; } },
    s_up: rise(21, { at: 4, steer: 3, hits: [h(4, 10, 0, -84, 36, 10, 7, 0.8, 86)] }),
    s_down: { pose: 'pound', f: 999, air: true, start: (f) => { if (f.ground) { f.vy = -10; f.ground = null; } }, hits: [h(10, 999, 0, 6, 32, 10, 5, 0.6, -70, { spike: true })], grav: 0.5, update: (f, mf) => { if (mf === 10) f.vy = 24; if (mf > 10) f.vy = 24; },
      onLand: (f) => { f.move = null; Audio_.boom(); B.shake = 8; ring(f.x, f.y, '#5ae8ff', 60, 14); for (const g of B.fighters) if (g !== f && g.canBeHit() && Math.abs(g.x - f.x) < 80 && Math.abs(g.y - f.y) < 40) g.takeHit(f, { dmg: 8, kb: 6, kg: 0.6, ang: 70, dir: sign(g.x - f.x) || 1, tag: 's_down' }); f.vy = -11; f.ground = null; f.set('air'); } },
  }),
};

// ================================================================== GRUMM
const GRUMM = {
  id: 'grumm', name: 'GRUMM', title: 'The Stone Titan', cols: ['#7a7468', '#6ac850', '#8affc0'],
  blurb: 'A walking mountain. Slow, enormous and almost impossible to launch.',
  w: 62, h: 112, leg: 44, torso: 44, neck: 16, arm: 52, limbW: 20, weight: 1.6, walk: 2.6, run: 5.8, acc: 0.45, air: 3.8, airAcc: 0.3, jump: 14, djump: 12.5, grav: 0.85, fall: 13, ff: 17, jumps: 1, throwMul: 1.3,
  legCol: ['#6a645a', '#5a544a'], armCol: ['#7a7468', '#6a645a'], footCol: '#4a443a', slashCol: '#8affc0',
  drawHand(c, hand) { circle(c, hand.e[0], hand.e[1], 15, '#8a8478', 5); },
  drawHandB(c, hand) { circle(c, hand.e[0], hand.e[1], 14, '#5a544a', 5); },
  drawTorso(c, R) { torso(c, R, 66, 46, '#7a7468', (c, L) => { poly(c, [[-30, -L + 4], [-6, -L - 6], [12, -L], [4, -L + 10]], '#6ac850', 3); c.lineWidth = 3; c.strokeStyle = '#4a443a'; c.beginPath(); c.moveTo(-14, -L + 20); c.lineTo(-4, -L + 30); c.lineTo(-10, -12); c.moveTo(12, -L + 16); c.lineTo(18, -10); c.stroke(); c.save(); c.globalCompositeOperation = 'lighter'; const k = 0.6 + Math.sin(B.frame * 0.1) * 0.2; c.strokeStyle = `rgba(140,255,190,${k})`; c.lineWidth = 3; c.beginPath(); c.arc(0, -L + 26, 9, 0, TAU); c.moveTo(0, -L + 17); c.lineTo(0, -L + 35); c.stroke(); c.restore(); }); },
  drawHead(c) { poly(c, [[-16, 8], [-18, -12], [-6, -22], [14, -18], [18, -4], [14, 10]], '#8a8478', 5); poly(c, [[-14, -14], [0, -24], [10, -20]], '#6ac850', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 8, -6, 14, 'rgba(140,255,190,0.7)'); c.restore(); c.fillStyle = '#c8ffe0'; c.fillRect(4, -8, 10, 4); },
  moves: Object.assign(stdNormals(1.25, 1.3, 1.25), {
    s_neutral: { pose: 'throw', f: 44, act: 20, update: (f, mf) => { if (mf === 20) shot(f, { vx: f.face * 10, vy: -7, grav: 0.45, r: 22, dmg: 13, kb: 7, kg: 0.85, ang: 40, life: 90, dx: 20, dy: -120, onEnd: (p) => { sparks(p.x, p.y, 12, '#a89c88', 8); dust(p.x, p.y, 6); }, drawFn: (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.t * 0.2 * p.face); poly(c, [[-20, -6], [-10, -20], [12, -18], [22, 0], [10, 18], [-14, 16]], '#8a8478', 5); c.restore(); } }); } },
    s_side: { pose: 'lunge', f: 46, once: true, keepVx: true, noDrift: true, hits: [h(10, 30, 36, -60, 42, 13, 8, 0.9, 40)], update: (f, mf) => { if (mf === 6) f.armor = 26; if (mf >= 10 && mf <= 30) { f.vx = f.face * 11; if (mf % 4 === 0) dust(f.x, f.y, 2, -f.face); } else if (mf > 30) f.vx *= 0.8; } },
    s_up: rise(17, { f: 46, at: 8, steer: 2, hits: [h(4, 12, 0, 10, 50, 10, 6, 0.8, 80)], start: (f) => { if (f.ground) { const x = f.x, y = f.y; fxAdd({ kind: 'draw', life: 40, fn: (c, o, k) => { const hh = 120 * Math.min(1, o.t / 6); c.globalAlpha = 1 - k; poly(c, [[x - 30, y], [x - 24, y - hh], [x + 24, y - hh], [x + 30, y]], '#7a7468', 5); } }); } } }),
    s_down: { pose: 'pound', f: 50, hits: [h(22, 25, 70, -10, 70, 16, 8, 1.0, 70), h(22, 25, -70, -10, 70, 16, 8, 1.0, 70, { back: true })],
      start: (f) => { if (!f.ground) { f.move = Object.assign({}, GRUMM.moves.s_down, { f: 999, grav: 1.4, hits: [h(4, 999, 0, 4, 36, 14, 5, 0.8, -75, { spike: true })], onLand: (g) => { g.move = GRUMM.moves.s_down; g.mf = 20; } }); } },
      update: (f, mf) => { if (mf === 22 && f.ground) { B.shake = 18; Audio_.boom(); dust(f.x - 60, f.y, 8, -1); dust(f.x + 60, f.y, 8, 1); ring(f.x, f.y, '#a89c88', 110, 20); } } },
  }),
};

// ================================================================== SAYA
const SAYA = {
  id: 'saya', name: 'SAYA', title: 'The Wandering Blade', cols: ['#2a2a4a', '#e84a6a', '#ff9ac0'],
  blurb: 'A swordswoman with the longest reach. Wind slashes, flash steps and a deadly counter.',
  w: 42, h: 92, leg: 42, torso: 32, neck: 18, arm: 40, limbW: 11, weight: 0.92, walk: 4, run: 9, acc: 0.9, air: 5.4, airAcc: 0.55, jump: 16, djump: 14.5, grav: 0.8, fall: 12.5, ff: 18, jumps: 1,
  legCol: ['#1a1a2a', '#1a1a2a'], armCol: ['#2a2a4a', '#e8d0b8'], handCol: '#e8d0b8', footCol: '#3a2a1a', reachVis: 60, slashCol: '#ff9ac0',
  drawBack(c, R) { const { sh, P } = R; c.save(); c.translate(sh[0] - 6, sh[1]); const wv = Math.sin(B.frame * 0.15) * 4; poly(c, [[0, -4], [-28, 20 + wv], [-20, 50 + wv], [-4, 36]], '#121222', 3); c.restore(); },
  drawTorso(c, R) { torso(c, R, 34, 34, '#2a2a4a', (c, L) => { poly(c, [[-18, 8], [18, 8], [22, 22], [-22, 22]], '#2a2a4a', 4); poly(c, [[-4, -L], [6, -L], [-2, -6], [-10, -6]], '#e84a6a', 3); rr(c, -18, -12, 36, 8, 3); fillOut(c, '#e84a6a', 3); }); },
  drawHead(c) { c.beginPath(); c.arc(0, -4, 14, 0, TAU); fillOut(c, '#e8d0b8'); c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-16, -22, 4, -20); c.quadraticCurveTo(16, -18, 14, -8); c.lineTo(2, -12); c.quadraticCurveTo(-6, -6, -14, 0); fillOut(c, '#121222', 4); const wv = Math.sin(B.frame * 0.15) * 3; poly(c, [[-12, -10], [-34, -4 + wv], [-36, 4 + wv], [-14, -2]], '#121222', 3); rr(c, -4, -14, 18, 4, 2); fillOut(c, '#e84a6a', 2); c.fillStyle = INK; c.fillRect(6, -4, 5, 2); },
  drawWeapon(c) { rr(c, -10, -3, 18, 6, 2); fillOut(c, '#3a1a1a', 3); rr(c, 6, -6, 6, 12, 2); fillOut(c, '#e8b030', 2); c.beginPath(); c.moveTo(12, -3); c.lineTo(76, -4); c.quadraticCurveTo(84, -2, 82, 2); c.lineTo(12, 3); fillOut(c, '#e8eef8', 3); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(14, -1); c.lineTo(76, -2); c.stroke(); },
  moves: Object.assign(stdNormals(1.25, 1.0, 0.92), {
    s_neutral: { pose: 'swing', f: 30, hold: [8, 40], holdBtn: 'spc', hits: [], act: 12, update: (f, mf) => { if (mf === 12) { const ch = f.charge; Audio_.swing(); shot(f, { vx: f.face * (13 + ch * 0.2), r: 22 + ch * 0.2, dmg: 6 + ch * 0.2, kb: 4, kg: 0.5 + ch * 0.008, ang: 35, life: 40, pierce: true, dx: 50, dy: -56, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(p.x, p.y); c.scale(p.face, 1); c.strokeStyle = '#ff9ac0'; c.lineWidth = 8; c.beginPath(); c.arc(-p.r * 0.6, 0, p.r, -1.1, 1.1); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.restore(); } }); } } },
    s_side: { pose: 'lunge', f: 34, once: true, grav: 0.1, noDrift: true, act: 8, hits: [], update: (f, mf) => { if (mf === 6) f.intang = 6; if (mf === 8) { const x0 = f.x, y = f.y - 50; let x1 = f.x + f.face * 230; f.x = x1; f.vx = f.face * 3; if (!f.ground) f.vy = -2; Audio_.swing(); fxAdd({ kind: 'draw', life: 18, fn: (c, o, k) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ff9ac0'; c.lineWidth = 14 * (1 - k); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4 * (1 - k); c.stroke(); c.restore(); } }); for (const g of B.fighters) { if (g === f || !g.canBeHit()) continue; const b = g.hurt(); if (y > b.y - 20 && y < b.y + b.h + 20 && g.x > Math.min(x0, x1) - 20 && g.x < Math.max(x0, x1) + 20) g.takeHit(f, { dmg: 11, kb: 7, kg: 0.85, ang: 40, dir: f.face, hitstop: 8, col: '#ff9ac0' }); } } } },
    s_up: rise(17, { at: 6, steer: 4, spinRise: true, hits: [h(6, 18, 20, -60, 44, 2, 1, 0.05, 85, { rehit: 4 }), h(19, 22, 20, -90, 46, 6, 7, 0.8, 85, { g: 1 })] }),
    s_down: { pose: 'guard', f: 44, update: (f, mf) => { f.counter = mf >= 4 && mf <= 26 ? 1 : 0; if (mf === 27) f.counter = 0; } },
  }),
};

// ================================================================== HEXA
const HEXA = {
  id: 'hexa', name: 'HEXA', title: 'The Ember Witch', cols: ['#3a1a5a', '#ff7a2a', '#ffb060'],
  blurb: 'A floaty fire witch. Charged ember orbs, seeking hexes, blinks and rune traps.',
  w: 42, h: 96, leg: 40, torso: 32, neck: 16, arm: 38, limbW: 10, weight: 0.82, walk: 3.4, run: 7, acc: 0.6, air: 5.2, airAcc: 0.5, jump: 15, djump: 14, grav: 0.6, fall: 10, ff: 15, jumps: 2,
  legCol: ['#1a0a2a', '#1a0a2a'], armCol: ['#3a1a5a', '#3a1a5a'], handCol: '#d8c0e8', footCol: '#1a0a2a', reachVis: 60, slashCol: '#ffb060',
  drawTorso(c, R) { torso(c, R, 30, 50, '#3a1a5a', (c, L) => { poly(c, [[-25, 6], [25, 6], [30, 30], [-30, 30]], '#3a1a5a', 4); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,140,60,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, 22); c.lineTo(24, 22); c.stroke(); c.restore(); rr(c, -14, -10, 28, 7, 3); fillOut(c, '#ff7a2a', 3); }); },
  drawHead(c) { c.beginPath(); c.arc(0, -2, 13, 0, TAU); fillOut(c, '#d8c0e8'); c.beginPath(); c.moveTo(-14, 6); c.quadraticCurveTo(-20, -10, -8, -12); c.lineTo(14, -10); c.lineTo(8, 6); fillOut(c, '#ff7a2a', 4); poly(c, [[-26, -10], [26, -12], [14, -18], [-4, -48], [-22, -44], [-10, -40], [-14, -18]], '#2a0a4a', 4); rr(c, -14, -20, 28, 6, 2); fillOut(c, '#ff7a2a', 3); c.fillStyle = '#ffd060'; c.fillRect(4, -4, 5, 4); },
  drawWeapon(c) { rr(c, -30, -3, 90, 6, 3); fillOut(c, '#5a3a1a', 3); c.save(); c.translate(64, 0); poly(c, [[-6, -8], [6, -8], [10, 0], [6, 8], [-6, 8]], '#3a1a5a', 3); c.globalCompositeOperation = 'lighter'; glow(c, 6, 0, 22 + Math.sin(B.frame * 0.3) * 4, 'rgba(255,140,40,0.9)'); circle(c, 6, 0, 5, '#fff0c0', 0); c.restore(); },
  moves: Object.assign(stdNormals(1.1, 0.95, 1.0), {
    s_neutral: { pose: 'cast', f: 40, hold: [10, 50], holdBtn: 'spc', act: 16, update: (f, mf) => { if (mf === 16) { const ch = f.charge, r = 14 + ch * 0.3; Audio_.boom(); shot(f, { vx: f.face * (5 + ch * 0.06), r, dmg: 8 + ch * 0.25, kb: 5, kg: 0.65 + ch * 0.008, ang: 40, life: 130, dx: 50, dy: -58, update2: (p) => { p.y += Math.sin(p.t * 0.2) * 1; if (p.t % 3 === 0) fxAdd({ kind: 'spark', x: p.x, y: p.y, vx: rand(-1, 1), vy: rand(-2, 0), col: '#ff7a2a', life: 14, r: 4 }); }, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, p.r * 2.2, 'rgba(255,120,40,0.8)'); circle(c, p.x, p.y, p.r * 0.6, '#fff0c0', 0); c.restore(); } }); } } },
    s_side: { pose: 'cast', f: 30, act: 10, update: (f, mf) => { if (mf === 10) { Audio_.shoot(); shot(f, { vx: f.face * 9, r: 11, dmg: 7, kb: 4, kg: 0.5, ang: 40, life: 90, dx: 50, dy: -56, update2: (p) => { const g = nearestFoe(f); if (!g) return; const a = Math.atan2(g.cy - p.y, g.x - p.x), cur = Math.atan2(p.vy, p.vx); let d = a - cur; d = Math.atan2(Math.sin(d), Math.cos(d)); const na = cur + clamp(d, -0.06, 0.06); p.vx = Math.cos(na) * 9; p.vy = Math.sin(na) * 9; }, drawFn: (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 24, 'rgba(200,90,255,0.8)'); c.translate(p.x, p.y); c.rotate(p.t * 0.3); c.strokeStyle = '#f0c0ff'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 2.513; c.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); } c.closePath(); c.stroke(); c.restore(); } }); } } },
    s_up: { pose: 'cast', f: 30, helpless: true, ledgeOk: true, grav: 0, noDrift: true, act: 8, update: (f, mf, p) => { if (mf < 8) { f.vx *= 0.7; f.vy *= 0.7; } if (mf === 4) f.intang = 12; if (mf === 8) { let dx = p.x, dy = p.y; if (Math.hypot(dx, dy) < 0.4) { dx = 0; dy = -1; } const a = Math.atan2(dy, dx); sparks(f.x, f.cy, 16, '#c080ff', 8); f.x += Math.cos(a) * 200; f.y += Math.sin(a) * 200; f.ground = null; f.vx = Math.cos(a) * 3; f.vy = Math.sin(a) * 3; sparks(f.x, f.cy, 16, '#ff7a2a', 8); Audio_.ui(); } if (mf > 8) f.vy = Math.min(f.vy + 0.3, 4); } },
    s_down: { pose: 'cast', f: 30, act: 12, update: (f, mf) => { if (mf !== 12) return; if (f.var.rune && !f.var.rune.dead) f.var.rune.end(); let y = f.y; const s = solidAt(f.x + f.face * 50, f.y + 4) || B.stage.plats.find((q) => f.x + f.face * 50 > q.x && f.x + f.face * 50 < q.x + q.w && Math.abs(q.y - f.y) < 6); if (!s && !f.ground) y = f.y; const r = shot(f, { x: f.x + f.face * 50, y: y - 4, vx: 0, r: 26, dmg: 0, life: 900, solid: false, dx: 0, dy: 0 });
      r.update = function () { this.t++; if (this.t < 30) return; for (const g of B.fighters) if (g !== f && g.canBeHit() && circleRect(this.x, this.y, this.r, g.hurt())) { explode(f, this.x, this.y - 10, 70, 12, 7, 0.85, '#ff7a2a', 's_down'); this.dead = true; return; } if (this.t > this.life) this.dead = true; };
      r.drawFn = (c, p) => { c.save(); c.globalAlpha = p.t < 30 ? 0.4 : 0.8 + Math.sin(p.t * 0.2) * 0.2; c.translate(p.x, p.y); c.scale(1, 0.3); c.strokeStyle = '#ff7a2a'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 28, 0, TAU); c.stroke(); c.rotate(p.t * 0.05); c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 2.513; c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); } c.closePath(); c.stroke(); c.restore(); };
      f.var.rune = r; } },
  }),
};

// ================================================================== KESTREL
const KESTREL = {
  id: 'kestrel', name: 'KESTREL', title: 'The Sky Ranger', cols: ['#2a5a3a', '#d8c070', '#a8ff7a'],
  blurb: 'A hooded archer. Charged arrows, a grappling hook and a rain of arrows from above.',
  w: 42, h: 92, leg: 42, torso: 32, neck: 16, arm: 40, limbW: 10, weight: 0.9, walk: 3.8, run: 8.6, acc: 0.8, air: 5.6, airAcc: 0.55, jump: 16, djump: 14.5, grav: 0.78, fall: 12, ff: 18, jumps: 1,
  legCol: ['#3a2a1a', '#3a2a1a'], armCol: ['#2a5a3a', '#d8c070'], handCol: '#5a3a1a', footCol: '#3a2a1a',
  drawBack(c, R) { const { sh } = R; c.save(); c.translate(sh[0] - 8, sh[1] + 4); rr(c, -8, -14, 12, 36, 4); fillOut(c, '#5a3a1a', 3); for (let i = 0; i < 3; i++) line2(c, -4 + i * 3, -14, -2 + i * 3, -24, '#d8c070'); const wv = Math.sin(B.frame * 0.12) * 4; poly(c, [[6, -6], [-20, 30 + wv], [-6, 54 + wv], [10, 20]], '#1e4a2a', 3); c.restore(); },
  drawTorso(c, R) { torso(c, R, 30, 28, '#2a5a3a', (c, L) => { line2(c, -12, -L + 4, 12, -8, '#5a3a1a'); rr(c, -15, -8, 30, 7, 3); fillOut(c, '#d8c070', 3); }); },
  drawHead(c) { c.beginPath(); c.moveTo(-16, 10); c.quadraticCurveTo(-18, -20, 2, -22); c.quadraticCurveTo(18, -18, 16, 4); c.lineTo(6, 10); fillOut(c, '#2a5a3a'); c.beginPath(); c.arc(4, -2, 10, -1.2, 1.6); c.lineTo(0, 4); fillOut(c, '#d8b898', 3); rr(c, 2, 0, 14, 8, 3); fillOut(c, '#1e2a1e', 3); c.fillStyle = '#a8ff7a'; c.fillRect(6, -6, 6, 3); },
  drawWeapon(c, R) { const f = R.f, bowing = f.move && (f.move.pose === 'bow' || f.moveName === 's_up'); if (!bowing) { rr(c, -2, -2, 26, 4, 2); fillOut(c, '#c8ccd4', 2); return; }
    c.save(); c.rotate(-Math.PI / 2); c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, 30, 40, 0); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#8a5a2a'; c.stroke(); const pull = f.charge ? Math.min(1, f.charge / 60) * 24 : 0; c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-40, 0); c.lineTo(0, -pull); c.lineTo(40, 0); c.stroke(); c.restore(); },
  moves: Object.assign(stdNormals(1.0, 0.95, 0.95), {
    s_neutral: { pose: 'bow', f: 30, hold: [10, 60], holdBtn: 'spc', act: 14, start: (f) => (f.var.aim = 0), update: (f, mf, p) => { f.var.aim = -p.y * 0.4; if (mf === 14) { const ch = f.charge, sp = 14 + ch * 0.25, a = -f.var.aim; Audio_.shoot(); shot(f, { vx: f.face * Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 0.14 - ch * 0.0015, r: 8, dmg: 5 + ch * 0.17, kb: 3, kg: 0.4 + ch * 0.009, ang: 35, life: 90, dx: 50, dy: -58, drawFn: arrowDraw }); } } },
    s_side: { pose: 'throw', f: 40, act: 10, update: (f, mf) => { if (mf === 10) { const hk = shot(f, { vx: f.face * 18, r: 12, dmg: 4, kb: 0, kg: 0, ang: 0, life: 20, dx: 40, dy: -56, onHit: (p, g) => { g.hitstun = 26; g.vx = (f.x + f.face * 50 - g.x) / 10; g.vy = -4; }, drawFn: (c, p) => { c.lineWidth = 2; c.strokeStyle = '#d8c070'; c.beginPath(); c.moveTo(f.x + f.face * 30, f.y - 56); c.lineTo(p.x, p.y); c.stroke(); circle(c, p.x, p.y, 7, '#c8ccd4', 3); } }); } } },
    s_up: rise(18, { at: 5, steer: 3, update: undefined }),
    s_down: { pose: 'bow', f: 40, act: 14, start: (f) => (f.var.aim = 1.3), update: (f, mf) => { f.var.aim = 1.3; if (mf === 14) { Audio_.shoot(); const tx = f.x + f.face * 180; fxAdd({ kind: 'spark', x: f.x, y: f.y - 80, vx: 0, vy: -20, col: '#a8ff7a', life: 20, r: 5 }); const ctl = shot(f, { x: tx, y: -900, r: 1, dmg: 0, life: 70, solid: false }); ctl.update = function () { this.t++; if (this.t > 26 && this.t % 6 === 0) shot(f, { tag: 's_down', x: tx + rand(-120, 120), y: B.cam.y - 500, vx: 0, vy: 17, r: 9, dmg: 4, kb: 2, kg: 0.3, ang: 60, life: 90, dx: 0, dy: 0, drawFn: arrowDraw }); if (this.t > 64) this.dead = true; }; ctl.drawFn = () => {}; } } },
  }),
};
KESTREL.moves.s_up = Object.assign(rise(18, { at: 5, steer: 3 }), { update: (f, mf, p) => { if (mf === 5) { f.vy = -18; f.ground = null; f.vx = -f.face * 2 + p.x * 3; Audio_.jump(); } if (mf === 14) { Audio_.shoot(); shot(f, { vx: 0, vy: 18, r: 9, dmg: 6, kb: 4, kg: 0.5, ang: -70, spike: true, life: 40, dx: 0, dy: -10, drawFn: arrowDraw }); } } });
function arrowDraw(c, p) { const a = Math.atan2(p.vy, p.vx); c.save(); c.translate(p.x, p.y); c.rotate(a); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(-26, 0); c.lineTo(8, 0); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#c8a060'; c.stroke(); poly(c, [[8, -5], [18, 0], [8, 5]], '#c8ccd4', 2); poly(c, [[-26, 0], [-32, -6], [-22, 0], [-32, 6]], '#a8ff7a', 2); c.restore(); }

const ROSTER = [AUREX, ROOK, ZIPPA, BOPPO, GRUMM, SAYA, HEXA, KESTREL];
for (const ch of ROSTER) { ch.scale = 1; for (const k in ch.moves) { const m = ch.moves[k]; if (k.startsWith('s_') && m.air === undefined && m.f < 999) m.land = m.land || 12; } }
// air normals must count as aerials for landing lag
for (const ch of ROSTER) for (const k of ['nair', 'fair', 'bair', 'uair', 'dair']) ch.moves[k].air = true;
