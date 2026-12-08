'use strict';
// Level objectives beyond "clear the waves": rescue caged geese, hunt marked captains,
// outrun a collapse, survive trap gauntlets, and hold the line against endless heretics.

// ---------- rescue: a cage holding one of the faithful ----------
class Cage extends Enemy {
  constructor(x, y) { super(x, y, 40, 58, 6); this.type = 'cage'; this.score = 0; this.cage = true; this.aggro = false; }
  contact() { return false; }
  ai() { this.vx = 0; }
  hurt(d) { if (this.dead) return; this.hp -= d; this.flash = 0.09; sparks(this.cx, this.cy, 4, '#c9ced6', 240); Sfx.clank(); if (this.hp <= 0) this.kill(); }
  kill(src) {
    if (this.dead) return;
    this.dead = true; G.obj && G.obj.freed++;
    sparks(this.cx, this.cy, 14, '#c9ced6', 380); Sfx.clank(); Sfx.honk && Sfx.honk();
    for (let i = 0; i < 4; i++) gib(this.cx, this.cy, 'gear', { size: rand(4, 7), col: '#6b6e78' });
    G.freedGeese.push({ x: this.cx, y: this.y + this.h, vx: 260, vy: -300, t: 0 });
    G.text(this.cx, this.y - 20, 'FREED!', '#9ad87a', 30, { font: F_TITLE });
    G.pickups.push(new Pickup(this.cx, this.cy, 'zeal'));
  }
}
function drawCage(ctx, e) {
  const X = e.cx, Y = e.y + e.h, t = e.t || 0;
  ART.flash = e.flash > 0;
  // the prisoner: a little goose, shaking
  ctx.save(); ctx.translate(X + Math.sin(t * 20) * 0.8, Y - 6); drawGoose(ctx, { anim: t, face: 1, vx: 0, vy: 0, onGround: true, runPhase: 0, aim: 0.6, sqx: 1, sqy: 1, muzzle: 0, hurtFlash: 0, ranged: 'pistols', melee: 'chainsword', bare: true }, 0, 0, 0.5); ctx.restore();
  // bars
  cel(ctx, [[X - 24, Y], [X + 24, Y], [X + 22, Y - 6], [X - 22, Y - 6]], '#3a3a42', '#1a1a20', { seed: 2201, lw: 2.6 });
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(X + k * 10, Y - 4); ctx.lineTo(X + k * 10, Y - 60); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = colr('#7a7f88'); ctx.stroke(); }
  cel(ctx, [[X - 26, Y - 58], [X + 26, Y - 58], [X + 18, Y - 70], [X - 18, Y - 70]], '#3a3a42', '#1a1a20', { seed: 2202, lw: 2.6 });
  cel(ctx, [[X - 6, Y - 34], [X + 6, Y - 34], [X + 6, Y - 22], [X - 6, Y - 22]], C.brass, C.brassS, { seed: 2203, lw: 2, j: 0.1 }); // padlock
  drawSigil(ctx, X, Y - 64, 0.5, '#b3261e', 1.4);
  ART.flash = false;
  if (Math.sin(t * 3) > 0.6) txt(ctx, 'HELP!', X, Y - 88, 16, '#fff2d0', 'center');
}
function updateFreed(dt) {
  for (const g of G.freedGeese) { g.t += dt; g.vy += 600 * dt; g.x += g.vx * dt; g.y += g.vy * dt; if (g.t > 0.5) { g.vy = Math.min(g.vy, -200); } }
  G.freedGeese = G.freedGeese.filter((g) => g.t < 3);
}
function drawFreed(ctx) {
  for (const g of G.freedGeese) { ctx.save(); ctx.translate(g.x, g.y); drawGoose(ctx, { anim: g.t * 3, face: 1, vx: 300, vy: g.vy, onGround: false, runPhase: g.t * 12, aim: 0.6, sqx: 1, sqy: 1, muzzle: 0, hurtFlash: 0, ranged: 'pistols', melee: 'chainsword', bare: true }, 0, 0, 0.5); ctx.restore(); }
}

// ---------- hunt: marked captains ----------
function markHeretic(e) {
  e.marked = true; if (!e.elite) { e.elite = true; e.maxHp = e.hp = Math.ceil(e.hp * 2.2); const fx = e.x + e.w / 2, fy = e.y + e.h; e.w = Math.round(e.w * 1.2); e.h = Math.round(e.h * 1.2); e.x = fx - e.w / 2; e.y = fy - e.h; }
  e.aggro = false;
}

// ---------- objective bookkeeping ----------
function initObjectives(L) {
  G.freedGeese = []; G.traps = [];
  G.obj = { kind: L.kind || null, freed: 0, cages: 0, marks: 0 };
  G.chase = L.chase ? { x: -900, speed: L.chase, on: false } : null;
}
function objLeft() {
  const cages = G.enemies.filter((e) => e.cage && !e.dead).length, marks = G.enemies.filter((e) => e.marked && !e.dead).length;
  return { cages, marks, total: cages + marks };
}
function objectiveText() {
  const o = G.obj; if (!o) return '';
  const l = objLeft();
  if (o.cages) return `FREE THE WARDENS  ${o.cages - l.cages} / ${o.cages}`;
  if (o.marks) return `MARKED CAPTAINS SLAIN  ${o.marks - l.marks} / ${o.marks}`;
  return '';
}

// ---------- the collapse that chases you ----------
function updateChase(dt) {
  const c = G.chase, p = G.player; if (!c) return;
  if (!c.on) { if (p.cx > 12 * TS) { c.on = true; c.x = p.cx - 900; G.banner('THE ABYSS COLLAPSES', 'Run, Warden. Do not look back.', 2); Sfx.boom(1.4); G.addShake(14); } return; }
  if (p.dead) return; // the wall waits while you respawn
  const gap = p.cx - c.x, sp = c.speed * (gap > 1100 ? 1.8 : gap > 800 ? 1.25 : 1);
  c.x = Math.min(c.x + sp * dt, World.W * TS);
  if (!p.dead && p.cx < c.x + 20) { p.iframes = 0; p.hurt(99, c.x - 100); }
  for (const e of G.enemies) if (!e.dead && e.cx < c.x) e.hurt(999, 400, -300, 'fire');
  if (Math.random() < 0.5) P({ kind: 'fire', x: c.x + rand(-30, 20), y: G.cam.y + rand(0, VH), vx: rand(40, 160), vy: rand(-120, 20), life: rand(0.3, 0.6), size: rand(16, 34), drag: 2, add: true, col: Math.random() < 0.5 ? '#ff7a2a' : '#c070ff' });
  if (Math.random() < 0.08) { const rx = c.x + rand(100, 600); gib(rx, G.cam.y - 10, 'stone', { size: rand(6, 12), vy: 200 }); }
  G.shakeAmt = Math.max(G.shakeAmt, 2.5);
}
function drawChase(ctx) {
  const c = G.chase; if (!c || !c.on) return;
  const t = G.time, x = c.x, top = G.cam.y - 40, bot = G.cam.y + VH + 40;
  ctx.save();
  ctx.fillStyle = '#0a0410'; ctx.fillRect(x - 2400, top, 2400, bot - top);
  ctx.beginPath(); ctx.moveTo(x - 2400, top);
  for (let y = top; y <= bot; y += 24) ctx.lineTo(x + Math.sin(y * 0.04 + t * 9) * 26 + Math.sin(y * 0.11 - t * 13) * 12, y);
  ctx.lineTo(x - 2400, bot); ctx.closePath();
  ctx.fillStyle = '#1a0624'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, G.cam.y + VH * 0.3, 260, 'rgba(255,110,40,0.45)'); glow(ctx, x, G.cam.y + VH * 0.75, 260, 'rgba(180,80,255,0.45)');
  for (let i = 0; i < 9; i++) { const y = top + ((i * 97 + t * 160) % (bot - top)); star(ctx, x + Math.sin(i + t * 5) * 18, y, 34 + Math.sin(t * 9 + i) * 10, 14, 7, t * 4 + i, i % 2 ? '#ff8a2a' : '#c070ff'); }
  ctx.restore();
}

// ---------- traps ----------
class Trap {
  constructor(kind, x, y, ph) { this.kind = kind; this.x = x; this.y = y; this.t = ph || 0; this.hitCd = 0; }
  update(dt) {
    this.t += dt; this.hitCd -= dt;
    const p = G.player; if (p.dead || this.hitCd > 0) return;
    const hit = this.hurtBox(); if (!hit) return;
    if (p.x < hit.x + hit.w && p.x + p.w > hit.x && p.y < hit.y + hit.h && p.y + p.h > hit.y) { p.hurt(this.kind === 'crusher' ? 3 : 2, this.x); this.hitCd = 0.6; G.addShake(6); }
  }
  pend() { const L = 6.6 * TS, a = Math.sin(this.t * 1.7) * 1.15; return { a, bx: this.x + Math.sin(a) * L, by: this.y + Math.cos(a) * L }; }
  crush() { // 0..1 drop amount, plus phase
    const c = this.t % 2.8;
    if (c < 1.4) return { d: 0, ph: 'up' }; if (c < 1.8) return { d: 0.04 * Math.sin(c * 60), ph: 'warn' };
    if (c < 1.92) return { d: (c - 1.8) / 0.12, ph: 'slam' }; if (c < 2.3) return { d: 1, ph: 'down' }; return { d: 1 - (c - 2.3) / 0.5, ph: 'rise' };
  }
  jet() { const c = this.t % 2.6; return c < 1.2 ? 'idle' : c < 1.6 ? 'warn' : 'fire'; }
  hurtBox() {
    if (this.kind === 'pendulum') { const { bx, by } = this.pend(); return { x: bx - 34, y: by - 20, w: 68, h: 46 }; }
    if (this.kind === 'crusher') { const c = this.crush(); if (c.ph !== 'slam' && c.ph !== 'down') return null; const by = this.y - 6 * TS + c.d * (6 * TS - 50); return { x: this.x - 46, y: by, w: 92, h: 50 }; }
    if (this.kind === 'jet') { if (this.jet() !== 'fire') return null; return { x: this.x - 18, y: this.y - 4 * TS, w: 36, h: 4 * TS }; }
    return null;
  }
  draw(ctx) {
    const t = this.t;
    if (this.kind === 'pendulum') {
      const { a, bx, by } = this.pend();
      line(ctx, [[this.x, this.y - 60], [bx, by]], 4, '#3a3436', 2300, 0.1);
      chainLine(ctx, this.x, this.y - 60, this.x + (bx - this.x) * 0.3, this.y + (by - this.y) * 0.3, 0, 2301);
      circ(ctx, this.x, this.y - 60, 8, C.brass, 3);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-a);
      gfill(ctx, [[-44, -8], [-30, 10], [0, 22], [30, 10], [44, -8], [30, 0], [0, 6], [-30, 0]], ['#ffffff', '#b8bec8', '#5a606a'], 0, -8, 0, 22, { seed: 2302, lw: 3.4 });
      line(ctx, [[-40, -4], [-28, 12], [0, 22], [28, 12], [40, -4]], 2, '#ffffff', 2303, 0.2);
      drawGooseSkull(ctx, 0, -2, 0.7, C.bone, C.boneS);
      ctx.restore();
    } else if (this.kind === 'crusher') {
      const c = this.crush(), top = this.y - 6 * TS, by = top + c.d * (6 * TS - 50) + (c.ph === 'warn' ? Math.sin(t * 70) * 2 : 0);
      cel(ctx, [[this.x - 14, top - 240], [this.x + 14, top - 240], [this.x + 14, by], [this.x - 14, by]], '#6b6e78', '#2a2a30', { seed: 2310, lw: 3 });
      gfill(ctx, [[this.x - 48, by - 6], [this.x + 48, by - 6], [this.x + 48, by + 34], [this.x - 48, by + 34]], ['#7a7a84', '#4a4a52', '#22222a'], 0, by - 6, 0, by + 34, { seed: 2311, lw: 3.6 });
      spikeRow(ctx, [-36, -18, 0, 18, 36].map((dx) => [this.x + dx, by + 34, Math.PI / 2]), 16, '#e8ecf2', C.steelS, 2312, 2);
      ctx.save(); ctx.beginPath(); ctx.rect(this.x - 48, by + 6, 96, 12); ctx.clip(); for (let i = -6; i < 12; i++) { ctx.beginPath(); ctx.moveTo(this.x - 48 + i * 14, by + 18); ctx.lineTo(this.x - 40 + i * 14, by + 6); ctx.lineTo(this.x - 33 + i * 14, by + 6); ctx.lineTo(this.x - 41 + i * 14, by + 18); ctx.fillStyle = i % 2 ? '#1a1410' : '#e8b630'; ctx.fill(); } ctx.restore();
      if (c.ph === 'warn') txt(ctx, '!', this.x, by - 24, 30, '#ff5a3a', 'center', F_TITLE);
      if (c.ph === 'slam' && c.d > 0.9 && !this.dusted) { this.dusted = true; dust(this.x, this.y, 10); Sfx.boom(0.6); G.addShake(5); } else if (c.ph !== 'slam') this.dusted = false;
    } else if (this.kind === 'jet') {
      const st = this.jet();
      cel(ctx, [[this.x - 20, this.y], [this.x + 20, this.y], [this.x + 16, this.y - 10], [this.x - 16, this.y - 10]], '#3a3436', '#14100e', { seed: 2320, lw: 2.6 });
      for (let k = -1; k <= 1; k++) line(ctx, [[this.x + k * 8, this.y - 9], [this.x + k * 8, this.y - 2]], 2, INK, 2321 + k, 0.1);
      if (st === 'warn') { if (Math.random() < 0.6) P({ kind: 'fire', x: this.x + rand(-8, 8), y: this.y - 12, vx: rand(-20, 20), vy: -rand(60, 140), life: 0.25, size: 8, drag: 2, add: true, col: '#ff8a2a' }); }
      if (st === 'fire') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) { const y = this.y - 14 - i * 26, r = 22 - i * 1.6 + Math.sin(t * 30 + i) * 4; circ(ctx, this.x + Math.sin(t * 25 + i * 2) * 6, y, r, i < 2 ? '#fff0b0' : i < 4 ? '#ffa030' : '#ff5a1a', 0); }
        glow(ctx, this.x, this.y - 90, 110, 'rgba(255,120,40,0.5)');
        ctx.restore();
      }
    }
  }
}
