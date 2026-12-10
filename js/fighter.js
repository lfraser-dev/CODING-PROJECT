'use strict';
// The battle simulation: fighters, moves, hits, knockback, shields, dodges, ledges, projectiles and effects.
// World units: pixels, y points down, the main stage's top surface sits at y = 0. One step = 1/60 s.
const B = { fighters: [], projs: [], fx: [], stage: null, frame: 0, shake: 0, slow: 0, cam: { x: 0, y: -200, z: 1 }, over: false, timeLeft: 0, flash: 0 };

// ---------------- effects ----------------
function fxAdd(o) { B.fx.push(Object.assign({ t: 0, life: 20 }, o)); }
function sparks(x, y, n, col, sp = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rand(sp * 0.3, sp); fxAdd({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col, life: rand(12, 24), r: rand(2, 4) }); } }
function dust(x, y, n = 4, dir = 0) { for (let i = 0; i < n; i++) fxAdd({ kind: 'dust', x: x + rand(-10, 10), y: y - 4, vx: rand(-2, 2) + dir * 2, vy: rand(-2, -0.5), life: rand(16, 28), r: rand(6, 12) }); }
function ring(x, y, col, r = 50, life = 14) { fxAdd({ kind: 'ring', x, y, col, r, life }); }
function popText(x, y, s, col = '#fff', size = 28) { fxAdd({ kind: 'text', x, y, s, col, size, life: 50, vy: -1.5 }); }
function updateFx() {
  for (const f of B.fx) { f.t++; if (f.vx !== undefined) { f.x += f.vx; f.y += f.vy || 0; if (f.kind === 'spark') { f.vx *= 0.9; f.vy = f.vy * 0.9 + 0.3; } if (f.kind === 'dust') { f.vx *= 0.92; f.vy *= 0.92; } } else if (f.vy) f.y += f.vy; }
  B.fx = B.fx.filter((f) => f.t < f.life);
}
function drawFx(c) {
  for (const f of B.fx) {
    const k = f.t / f.life;
    c.save(); c.globalAlpha = 1 - k;
    if (f.kind === 'spark') { c.globalCompositeOperation = 'lighter'; c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * 0.5), 0, TAU); c.fill(); }
    else if (f.kind === 'dust') { c.fillStyle = 'rgba(230,220,210,0.7)'; c.beginPath(); c.arc(f.x, f.y, f.r * (0.6 + k), 0, TAU); c.fill(); }
    else if (f.kind === 'ring') { c.lineWidth = 8 * (1 - k) + 1; c.strokeStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + k), 0, TAU); c.stroke(); }
    else if (f.kind === 'text') { c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; text(c, f.s, f.x, f.y, f.size, f.col); }
    else if (f.kind === 'slash') { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineWidth = f.w * (1 - k); c.strokeStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r, f.a0, f.a1, f.ccw); c.stroke(); }
    else if (f.kind === 'beam') { c.globalCompositeOperation = 'lighter'; c.fillStyle = f.col; c.fillRect(f.x - f.w / 2 * (1 - k), f.y0, f.w * (1 - k), f.y1 - f.y0); c.fillStyle = '#fff'; c.fillRect(f.x - f.w / 6 * (1 - k), f.y0, f.w / 3 * (1 - k), f.y1 - f.y0); }
    else if (f.kind === 'ko') { c.globalCompositeOperation = 'lighter'; c.translate(f.x, f.y); c.rotate(f.a); const g = c.createLinearGradient(0, 0, 900, 0); g.addColorStop(0, f.col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(1400, -160 * (1 - k)); c.lineTo(1400, 160 * (1 - k)); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(1400, -40 * (1 - k)); c.lineTo(1400, 40 * (1 - k)); c.fill(); }
    else if (f.kind === 'draw') f.fn(c, f, k);
    else if (f.kind === 'burst') { c.globalCompositeOperation = 'lighter'; c.translate(f.x, f.y); c.fillStyle = f.col; c.globalAlpha = (1 - k) * 0.9; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr2 = (i % 2 ? 0.35 : 1) * f.r * (0.6 + k * 0.8); c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.fill(); c.fillStyle = '#fff'; c.globalAlpha = 1 - k; c.beginPath(); c.arc(0, 0, f.r * 0.3 * (1 - k), 0, TAU); c.fill(); }
    c.restore();
  }
}

// ---------------- projectiles ----------------
class Proj {
  constructor(owner, o) { Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, r: 12, dmg: 5, kb: 3, kg: 0.4, ang: 35, life: 60, grav: 0, t: 0, dead: false, pierce: false, solid: true, hitset: new Set() }, o); this.owner = owner; this.face = o.face !== undefined ? o.face : owner.face; if (this.tag === undefined) this.tag = owner && owner.state === 'move' ? owner.moveName : null; }
  update() {
    this.t++; this.vy += this.grav; this.x += this.vx; this.y += this.vy;
    if (this.update2) this.update2(this);
    if (this.t >= this.life) this.end();
    if (this.solid && !this.dead) { const s = solidAt(this.x, this.y, this.r * 0.5); if (s) { if (this.bounce && this.vy > 0 && this.y - this.vy <= s.y + 2) { this.y = s.y - this.r * 0.5; this.vy = -Math.abs(this.vy) * this.bounce; if (Math.abs(this.vy) < 3) this.vy = -7; } else this.end(); } }
    if (this.dead) return;
    for (const f of B.fighters) {
      if (f === this.owner || !f.canBeHit() || this.hitset.has(f) || (this.owner.team && f.team === this.owner.team)) continue;
      if (circleRect(this.x, this.y, this.r, f.hurt())) {
        if (f.reflectT > 0) { this.owner = f; this.vx = -this.vx * 1.2; this.vy = -this.vy * 0.5; this.face = -this.face; this.hitset = new Set([f]); this.t = Math.max(0, this.t - 20); this.dmg *= 1.2; this.tag = 's_down'; Audio_.shield(); ring(this.x, this.y, '#9ad8ff', 40, 10); return; }
        this.hitset.add(f);
        const dir = this.ang === 'away' ? sign(f.x - this.x) || this.face : sign(this.vx) || this.face;
        f.takeHit(this.owner, { dmg: this.dmg, kb: this.kb, kg: this.kg, ang: this.ang === 'away' ? 40 : this.ang, dir, hitstop: 3, proj: true, col: this.col, tag: this.tag, spike: this.spike });
        if (this.onHit) this.onHit(this, f);
        if (!this.pierce) { this.end(); return; }
      }
    }
  }
  end() { if (this.dead) return; this.dead = true; if (this.onEnd) this.onEnd(this); }
  draw(c) { if (this.drawFn) this.drawFn(c, this); else circle(c, this.x, this.y, this.r, this.col || '#fff', 3); }
}
function explode(owner, x, y, r, dmg, kb, kg, col = '#ffb040', tag = null) {
  Audio_.boom(); B.shake = Math.max(B.shake, 10); sparks(x, y, 24, col, 12); ring(x, y, col, r * 1.2, 16); ring(x, y, '#fff', r * 0.7, 10);
  for (const f of B.fighters) { if (!f.canBeHit() || (owner && f === owner && !owner.selfHurt)) continue; const h = f.hurt(); if (circleRect(x, y, r, h)) { const a = Math.atan2(-((h.y + h.h / 2) - y), Math.abs(f.x - x) + 1) * 180 / Math.PI; f.takeHit(owner, { dmg, kb, kg, ang: clamp(a, 25, 80), dir: sign(f.x - x) || 1, hitstop: 5, tag }); } }
}
function circleRect(cx, cy, r, b) { const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h); return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r; }
function solidAt(x, y, pad = 0) { for (const s of B.stage.solids) if (x > s.x - pad && x < s.x + s.w + pad && y > s.y - pad && y < s.y + s.h + pad) return s; return null; }

// ---------------- fighters ----------------
const LAND_LAG = 4;
class Fighter {
  constructor(ch, slot, pad, opts = {}) {
    this.ch = ch; this.slot = slot; this.pad = pad; this.cpu = pad.src === 'cpu'; this.level = opts.level || 5; this.team = 0;
    this.col = opts.col || ch.cols; this.stocks = opts.stocks || 3; this.pct = 0; this.kos = 0; this.falls = 0; this.dmgDone = 0; this.lastHitBy = null;
    this.w = ch.w; this.h = ch.h; this.human = pad.src !== 'cpu';
    this.loadout = Object.assign({ neutral: 0, side: 0, up: 0, down: 0 }, opts.loadout || {}); this.moves = Object.assign({}, ch.moves);
    if (typeof LOADOUTS !== 'undefined' && LOADOUTS[ch.id]) for (const k in this.loadout) { const o = LOADOUTS[ch.id][k][this.loadout[k]]; if (o) this.moves['s_' + k] = o.move; }
    this.respawnAt(slot); this.face = this.x < 0 ? 1 : -1; this.invuln = 0;
  }
  respawnAt(slot) { const sp = B.stage.spawns[slot % B.stage.spawns.length]; this.x = sp[0]; this.y = sp[1]; this.vx = 0; this.vy = 0; this.state = 'air'; this.st = 0; this.ground = null; this.jumps = this.ch.jumps; this.resetMisc(); }
  resetMisc() { this.move = null; this.mf = 0; this.hitstun = 0; this.hitlag = 0; this.launched = false; this.helpless = false; this.airdodged = false; this.ledge = null; this.ledgeCd = 0; this.intang = 0; this.shieldHP = 60; this.ff = false; this.hitsets = {}; this.grabbed = null; this.grabber = null; this.armor = 0; this.charge = 0; this.counter = 0; this.var = {}; this.buffT = 0; this.reflectT = 0; this.flashT = 0; this.sqT = 0; this.sqK = 0; this.lastTag = null; }
  get cy() { return this.y - this.h / 2; }
  hurt() { const crouch = this.state === 'crouch' ? 0.65 : 1, hh = this.h * crouch; return { x: this.x - this.w / 2, y: this.y - hh, w: this.w, h: hh }; }
  canBeHit() { return this.state !== 'dead' && this.state !== 'respawn' && this.intang <= 0 && this.invuln <= 0; }
  set(state) { this.state = state; this.st = 0; }
  onGround() { return !!this.ground; }

  // ---------- one simulation step ----------
  step() {
    const p = this.pad.read(), ch = this.ch;
    this.in = p;
    if (this.state === 'dead') { this.st++; if (this.st > 70 && this.stocks > 0) { this.respawnAt(this.slot); this.x = 0 + (this.slot - 1.5) * 60; this.y = B.stage.respawnY; this.set('respawn'); this.invuln = 0; } return; }
    if (this.state === 'respawn') { this.st++; this.vx = 0; this.vy = 0; if (this.st > 200 || (this.st > 20 && (Math.abs(p.x) > 0.5 || p.y > 0.5 || p.jump || p.atk || p.spc))) { this.set('air'); this.invuln = 120; } return; }
    if (this.hitlag > 0) { this.hitlag--; if (this.flashT > 0) this.flashT--; return; }
    this.st++; if (this.buffT > 0) this.buffT--; if (this.reflectT > 0) this.reflectT--; if (this.flashT > 0) this.flashT--; if (this.sqT > 0) this.sqT--; if (this.intang > 0) this.intang--; if (this.invuln > 0) this.invuln--; if (this.ledgeCd > 0) this.ledgeCd--; if (this.armor > 0) this.armor--;
    if (this.state !== 'shield' && this.shieldHP < 60) this.shieldHP = Math.min(60, this.shieldHP + 0.12);
    const S = this.state;
    if (S === 'grabbed') return;
    if (S === 'hitstun') {
      this.hitstun--; this.vx *= this.launched ? 0.96 : 0.9; if (!this.ground) this.vy = Math.min(this.vy + ch.grav, ch.fall * 1.3);
      if (this.launched && B.frame % 2 === 0) fxAdd({ kind: 'spark', x: this.x, y: this.cy, vx: 0, vy: 0, col: 'rgba(255,255,255,0.6)', life: 18, r: 6 });
      if (this.hitstun <= 0) { this.launched = false; this.set(this.ground ? 'idle' : 'air'); }
    } else if (S === 'shieldbreak') { this.vx *= 0.85; if (this.st > 150) { this.shieldHP = 30; this.set('idle'); } }
    else if (S === 'ledge') this.ledgeStep(p);
    else if (S === 'ledgeclimb') { if (this.st >= 14) { const L = this.ledge; this.x = L.x + L.side * -1 * (this.w / 2 + 6); this.y = L.y; this.ground = L.solid; this.ledge = null; this.set(this.var.getupAtk ? 'idle' : 'idle'); if (this.var.getupAtk) { this.var.getupAtk = false; this.doMove('getup'); } } return; }
    else if (S === 'move') this.moveStep(p);
    else if (S === 'grabbing') this.grabStep(p);
    else this.control(p);
    this.physics(p);
  }

  control(p) {
    const ch = this.ch, g = !!this.ground, S = this.state;
    if (S === 'land' && this.st < this.var.lag) { this.vx *= 0.8; return; }
    if (S === 'land') this.set('idle');
    if (['roll', 'spotdodge', 'airdodge', 'jumpsquat', 'shieldstun'].includes(S)) return this.timedState(p);
    const hitAtk = this.pad.hit('atk'), hitSpc = this.pad.hit('spc'), hitJump = this.pad.hit('jump'), hitShd = this.pad.hit('shd');
    const dirX = Math.abs(p.x) > 0.5 ? sign(p.x) : 0, dirY = Math.abs(p.y) > 0.55 ? sign(p.y) : 0;
    if (S === 'shield') {
      if (!p.shd) { this.set('idle'); this.var.lag = 6; this.set('land'); return; }
      this.shieldHP -= 0.18; if (this.shieldHP <= 0) return this.breakShield();
      if (hitAtk) return this.doMove('grab');
      if (hitJump) { this.set('jumpsquat'); return; }
      const tx = this.pad.tapX(), ty = this.pad.tapY();
      if (tx) { this.face = -tx; this.set('roll'); this.var.rollDir = tx; this.intang = 16; return; }
      if (ty === 1) { this.set('spotdodge'); this.intang = 16; return; }
      return;
    }
    if (g) {
      if (hitShd || (p.shd && S !== 'shield' && (S === 'idle' || S === 'walk' || S === 'run' || S === 'crouch'))) { if (p.shd) { this.set('shield'); Audio_.shield(); return; } }
      if (hitJump || (p.jump && this.var.bufJump)) { this.set('jumpsquat'); this.var.bufJump = false; return; }
      if (hitSpc) return this.special(dirX, dirY);
      if (hitAtk) {
        if (dirY < 0) return this.doMove('utilt');
        if (dirY > 0) return this.doMove('dtilt');
        if (dirX) { this.face = dirX; return this.doMove(S === 'run' && this.moves.dash ? 'dash' : 'ftilt'); }
        return this.doMove('jab');
      }
      if (dirY > 0 && this.ground.plat && this.pad.tapY() === 1) { this.ground = null; this.y += 4; this.var.dropT = 10; this.set('air'); return; }
      if (dirY > 0 && !dirX) { if (S !== 'crouch') this.set('crouch'); this.vx *= 0.8; return; }
      if (dirX) {
        const run = Math.abs(p.x) > 0.85 || S === 'run';
        if (dirX !== this.face) { this.face = dirX; if (S === 'run') this.vx *= 0.3; }
        const tgt = dirX * (run ? ch.run : ch.walk); this.vx += clamp(tgt - this.vx, -ch.acc * 2, ch.acc * 2);
        if (run && S !== 'run') { this.set('run'); dust(this.x, this.y, 3, -dirX); } else if (!run && S !== 'walk') this.set('walk');
      } else { this.vx *= 0.78; if (Math.abs(this.vx) < 0.3) this.vx = 0; if (S !== 'idle') this.set('idle'); }
    } else {
      if (S !== 'air' && S !== 'helpless') this.set('air');
      if (hitShd && !this.airdodged && S !== 'helpless') { this.set('airdodge'); this.airdodged = true; this.intang = 22; const mx = p.x, my = p.y; if (Math.hypot(mx, my) > 0.5) { const a = Math.atan2(my, mx); this.vx = Math.cos(a) * 11; this.vy = Math.sin(a) * 11; this.var.dirDodge = true; } else { this.vx *= 0.5; this.vy *= 0.3; this.var.dirDodge = false; } return; }
      if (S === 'helpless') { this.drift(p, 0.6); return; }
      if (hitJump && this.jumps > 0) { this.jumps--; this.vy = -ch.djump; this.ff = false; if (dirX) this.vx = dirX * ch.air; ring(this.x, this.y, 'rgba(255,255,255,0.7)', 30, 12); Audio_.jump(); this.var.djT = 18; }
      if (hitSpc) return this.special(dirX, dirY);
      if (hitAtk) {
        if (dirY < 0) return this.doMove('uair');
        if (dirY > 0) return this.doMove('dair');
        if (dirX) return this.doMove(dirX === this.face ? 'fair' : 'bair');
        return this.doMove('nair');
      }
      this.drift(p, 1);
    }
  }
  drift(p, k) { const ch = this.ch, dx = Math.abs(p.x) > 0.25 ? p.x : 0; if (dx) this.vx = clamp(this.vx + dx * ch.airAcc * k, -ch.air * Math.max(k, 0.6), ch.air * Math.max(k, 0.6)); else this.vx *= 0.97; if (this.vy > 0 && this.pad.tapY() === 1 && !this.ff) { this.ff = true; this.vy = this.ch.ff; } }
  timedState(p) {
    const S = this.state, ch = this.ch;
    if (S === 'jumpsquat') { if (this.st >= 4) { const full = p.jump || p.y < -0.6; this.vy = -(full ? ch.jump : ch.jump * 0.66); this.ground = null; this.set('air'); if (Math.abs(p.x) > 0.4) this.vx = clamp(this.vx + p.x * 2, -ch.air * 1.1, ch.air * 1.1); dust(this.x, this.y, 4); Audio_.jump(); this.sqT = 10; this.sqK = 1; } return; }
    if (S === 'roll') { this.vx = this.st < 18 ? this.var.rollDir * 9 : this.vx * 0.6; if (this.st >= 24) { this.face = this.var.rollDir; this.set('idle'); } return; }
    if (S === 'spotdodge') { this.vx *= 0.7; if (this.st >= 20) this.set('idle'); return; }
    if (S === 'shieldstun') { this.vx *= 0.85; if (this.st >= this.var.ss) this.set(p.shd ? 'shield' : 'idle'); return; }
    if (S === 'airdodge') { if (this.var.dirDodge) { this.vx *= 0.88; this.vy *= 0.88; } if (this.st >= 30) this.set('air'); return; }
  }
  breakShield() { this.set('shieldbreak'); this.vy = -14; this.ground = null; Audio_.boom(); popText(this.x, this.y - this.h - 30, 'SHIELD BREAK!', '#ff6a6a', 30); sparks(this.x, this.cy, 30, '#9ad8ff', 12); }

  special(dx, dy) {
    if (dx) this.face = dx;
    const k = dy < 0 ? 'up' : dy > 0 ? 'down' : dx ? 'side' : 'neutral';
    if (this.moves['s_' + k]) this.doMove('s_' + k);
  }
  doMove(name) {
    const m = this.moves[name]; if (!m) return;
    if (m.once && this.var['used_' + name] && !this.ground) return;
    if (m.once) this.var['used_' + name] = true;
    this.move = m; this.moveName = name; this.mf = 0; this.hitsets = {}; this.charge = 0; this.set('move');
    if (m.start) m.start(this);
    if (m.swing !== false) Audio_.swing();
  }
  moveStep(p) {
    const m = this.move, ch = this.ch; this.mf++;
    if (m.hold && this.mf === m.hold[0] && (m.holdBtn === 'spc' ? p.spc : p.atk) && this.charge < m.hold[1]) { this.mf--; this.charge++; } // charging
    if (m.update) m.update(this, this.mf, p);
    if (this.state !== 'move' || this.move !== m) return;
    if (m.hits) for (const hb of m.hits) if (this.mf >= hb.s && this.mf <= hb.e) this.applyHitbox(hb, m);
    if (!this.ground && !m.noDrift) this.drift(p, m.drift !== undefined ? m.drift : 0.8);
    else if (this.ground && !m.keepVx) this.vx *= m.slide || 0.82;
    if (m.iasa && this.mf >= m.iasa && (this.pad.hit('atk') || this.pad.hit('spc') || this.pad.hit('jump'))) { this.endMove(); this.control(p); return; }
    if (this.mf >= m.f) this.endMove();
  }
  endMove() { const m = this.move; this.move = null; this.armor = 0; if (m && m.helpless && !this.ground) this.set('helpless'); else this.set(this.ground ? 'idle' : 'air'); }
  applyHitbox(hb, m) {
    const grp = hb.g || 0; this.hitsets[grp] = this.hitsets[grp] || new Set();
    const hx = this.x + hb.x * this.face, hy = this.y + hb.y;
    for (const f of B.fighters) {
      if (f === this || !f.canBeHit() || this.hitsets[grp].has(f) || (this.team && f.team === this.team)) continue;
      if (!circleRect(hx, hy, hb.r, f.hurt())) continue;
      this.hitsets[grp].add(f);
      if (hb.grab) { if (hb.grabAir || f.state === 'shield' || f.ground) { this.startGrab(f); if (m.autoThrow) this.var.autoThrow = m.autoThrow; return; } continue; }
      if (hb.rehit) setTimeout(() => {}, 0);
      const ang = hb.ang === undefined ? 40 : hb.ang;
      const res = f.takeHit(this, { dmg: hb.dmg, kb: hb.kb, kg: hb.kg, ang, dir: hb.back ? -this.face : this.face, hitstop: hb.hs, col: hb.col || this.col[2], spike: hb.spike, tag: this.moveName });
      if (res !== 'countered') { this.hitlag = res === 'shield' ? 3 : Math.floor(4 + hb.dmg * 0.35); if (m.onHit) m.onHit(this, f, hb); }
    }
    if (hb.rehit && B.frame % hb.rehit === 0) this.hitsets[grp] = new Set();
  }
  takeHit(src, h) {
    if (this.counter > 0 && src && !h.proj) { // a counter stance: strike back
      this.counter = 0; Audio_.hit(1); B.slow = 30; popText(this.x, this.y - this.h - 20, 'COUNTER!', '#9ad8ff', 32);
      src.takeHit(this, { dmg: Math.max(10, h.dmg * (this.var.counterMul || 1.3)), kb: 9, kg: 1.0, ang: 38, dir: sign(src.x - this.x) || this.face, hitstop: 10, col: '#9ad8ff', tag: 's_down' });
      this.hitlag = 10; this.move = this.moves.s_down; this.mf = 30; return 'countered';
    }
    if (this.state === 'shield' && h.dmg < 99) {
      this.shieldHP -= h.dmg * 1.25; Audio_.shield(); sparks(this.x + sign(src ? src.x - this.x : 1) * 20, this.cy, 6, '#9ad8ff', 6);
      this.vx = h.dir * Math.min(8, 1 + h.dmg * 0.25); this.var.ss = Math.floor(3 + h.dmg * 0.4); this.set('shieldstun'); this.hitlag = 3;
      if (this.shieldHP <= 0) this.breakShield();
      return 'shield';
    }
    if (this.state === 'grabbed' && this.grabber) this.grabber.release();
    if (this.state === 'grabbing') this.release();
    if (h.tag === undefined) h.tag = src && src.state === 'move' ? src.moveName : null;
    let dm = 1, km = 1;
    if (src && src.buffT > 0) { dm *= 1.25; km *= 1.12; }
    if (src && !src.human && this.human) { const lv = src.level || 5; dm *= 0.6 + lv * 0.05; km *= 0.72 + lv * 0.032; } // low-level CPUs hit softer
    const dmg = h.dmg * dm;
    this.pct = Math.min(999, this.pct + dmg); this.lastHitBy = src; this.lastTag = h.tag; if (src) src.dmgDone += dmg;
    let L = (h.kb + h.kg * this.pct * (0.25 + dmg * 0.02)) * 0.6 / (0.6 + 0.4 * this.ch.weight) * km;
    if (this.armor > 0 && L < 14) { this.hitlag = Math.floor(4 + h.dmg * 0.3); sparks(this.x, this.cy, 6, '#ffd070', 6); return 'armor'; }
    if (this.ground && this.state === 'crouch') L *= 0.8;
    let a = h.ang * Math.PI / 180;
    if (this.human && this.pad.cur && L > 10) { // directional influence: hold a direction to bend the launch angle a little
      const ix = this.pad.cur.x * h.dir, iy = -this.pad.cur.y; a += clamp(ix * Math.sin(a) * -0.2 + iy * Math.cos(a) * 0.2, -0.22, 0.22); }
    this.vx = Math.cos(a) * L * h.dir; this.vy = -Math.sin(a) * L;
    if (h.spike) this.vy = Math.abs(this.vy) + 4;
    if (this.vy < -1.5 || h.spike) this.ground = null;
    this.hitstun = Math.min(90, Math.floor(L * 1.6 + 6)); this.launched = L > 20; this.move = null; this.ledge = null; this.ff = false; this.helpless = false; this.airdodged = false; this.jumps = Math.min(this.jumps, this.ch.jumps); this.set('hitstun');
    this.hitlag = h.hitstop !== undefined ? h.hitstop + Math.floor(dmg * 0.35) : Math.floor(4 + dmg * 0.35); this.flashT = Math.min(this.hitlag, 5);
    const strong = clamp(L / 30, 0, 1);
    Audio_.hit(strong); sparks(this.x - h.dir * 10, this.cy, 6 + (strong * 20 | 0), h.col || '#ffd070', 6 + strong * 10); ring(this.x, this.cy, h.col || '#fff', 30 + strong * 50, 12);
    B.shake = Math.max(B.shake, 3 + strong * 14); if (L > 32) { B.slow = 14; B.flash = 4; B.punch = 1; } if (strong > 0.5) fxAdd({ kind: 'burst', x: this.x, y: this.cy, col: h.col || '#fff', life: 10, r: 40 + strong * 50 });
    return 'hit';
  }
  // ---------- grabs ----------
  startGrab(f) { this.var.autoThrow = null; this.grabbed = f; f.grabber = this; f.move = null; f.set('grabbed'); f.vx = 0; f.vy = 0; this.set('grabbing'); this.var.gt = 0; Audio_.hit(0); }
  release() { const f = this.grabbed; if (f) { f.grabber = null; if (f.state === 'grabbed') { f.set(f.ground ? 'idle' : 'air'); f.vx = -this.face * 4; } } this.grabbed = null; if (this.state === 'grabbing') this.set('idle'); }
  grabStep(p) {
    const f = this.grabbed; if (!f || f.state !== 'grabbed') { this.grabbed = null; this.set('idle'); return; }
    this.var.gt++; this.vx *= 0.7; f.x = this.x + this.face * (this.w / 2 + f.w / 2 - 6); f.y = this.y - 4; f.face = -this.face;
    const dx = Math.abs(p.x) > 0.5 ? sign(p.x) : 0, dy = Math.abs(p.y) > 0.5 ? sign(p.y) : 0;
    const at = this.var.autoThrow;
    if (at && this.var.gt > 10) { f.grabber = null; this.grabbed = null; f.state = 'idle'; this.var.autoThrow = null; f.takeHit(this, { dmg: at.dmg, kb: at.kb, kg: at.kg, ang: at.ang, dir: this.face, hitstop: 8, col: at.col, tag: at.tag }); ring(f.x, f.cy, at.col || this.col[1], 80, 16); B.shake = 10; this.var.lag = 12; this.set('land'); return; }
    if (this.var.gt > 8 && (dx || dy || this.var.gt > 70)) {
      let ang = 40, dir = this.face, dmg = 9, kb = 6, kg = 0.75;
      if (dy < 0) { ang = 88; dmg = 8; } else if (dy > 0) { ang = 70; dmg = 6; kb = 5; kg = 0.6; } else if (dx === -this.face) { dir = -this.face; ang = 40; dmg = 10; kg = 0.85; }
      if (dx === -this.face) this.face = -this.face;
      const t = this.ch.throwMul || 1; f.grabber = null; this.grabbed = null; f.state = 'idle';
      f.takeHit(this, { dmg: dmg * t, kb, kg: kg * t, ang, dir, hitstop: 4 }); this.var.lag = 14; this.set('land');
      ring(f.x, f.cy, this.col[1], 60, 14);
    }
  }
  // ---------- ledges ----------
  tryLedge() {
    if (this.ledgeCd > 0 || this.ground || this.state === 'hitstun' || this.state === 'grabbed' || this.vy < -2) return false;
    if (this.state === 'move' && !this.move.ledgeOk) return false;
    for (const L of B.stage.ledges) {
      if (L.busy && L.busy !== this && L.busy.state === 'ledge') continue;
      const out = L.side; // -1 = a left ledge (hang off its left), +1 = right
      const hx = this.x - out * this.w / 2, top = this.y - this.h;
      if (out * (this.x - L.x) > -6 && Math.abs(hx - L.x) < 50 && top > L.y - 50 && top < L.y + 60) {
        this.ledge = L; L.busy = this; this.move = null; this.set('ledge'); this.vx = 0; this.vy = 0; this.face = -out; this.jumps = this.ch.jumps; this.airdodged = false; this.helpless = false; this.ff = false; this.var.ledgeT = 0;
        this.intang = this.var.ledgeTimes > 2 ? 8 : 36; this.var.ledgeTimes = (this.var.ledgeTimes || 0) + 1; this.ch.usedReset && this.ch.usedReset(this); for (const k in this.var) if (k.startsWith('used_')) this.var[k] = false;
        this.x = L.x + out * (this.w / 2 - 4); this.y = L.y + this.h * 0.82; return true;
      }
    }
    return false;
  }
  ledgeStep(p) {
    const L = this.ledge; this.vx = 0; this.vy = 0; this.var.ledgeT++;
    const let_go = () => { this.ledge = null; L.busy = null; this.ledgeCd = 30; this.set('air'); };
    if (this.var.ledgeT < 8) return;
    if (this.pad.hit('jump') || (p.y < -0.6 && this.pad.tapY() === -1)) { if (this.pad.hit('jump')) { let_go(); this.vy = -this.ch.jump; this.jumps = this.ch.jumps; Audio_.jump(); return; } this.set('ledgeclimb'); this.intang = 14; L.busy = null; return; }
    if (this.pad.hit('atk') || this.pad.hit('spc')) { this.var.getupAtk = true; this.set('ledgeclimb'); this.intang = 14; L.busy = null; return; }
    if (this.pad.tapY() === 1 || (Math.abs(p.x) > 0.5 && sign(p.x) === L.side) || this.var.ledgeT > 300) { let_go(); return; }
    if (this.pad.hit('shd') || (Math.abs(p.x) > 0.5 && sign(p.x) === -L.side)) { this.set('ledgeclimb'); this.intang = 20; L.busy = null; }
  }

  // ---------- physics and collision ----------
  physics(p) {
    const ch = this.ch;
    if (this.state === 'ledge' || this.state === 'ledgeclimb') return;
    const g0 = !!this.ground;
    if (!this.ground) {
      const grav = this.move && this.move.grav !== undefined ? this.move.grav : ch.grav;
      if (!(this.state === 'airdodge' && this.var.dirDodge && this.st < 20)) this.vy = Math.min(this.vy + grav, this.ff ? ch.ff : ch.fall);
    } else if (this.ground.mover) { this.x += this.ground.vx || 0; this.y = this.ground.y; }
    if (this.var.dropT > 0) this.var.dropT--;
    this.x += this.vx; const oy = this.y; this.y += this.vy;
    // solids
    for (const s of B.stage.solids) {
      const l = this.x - this.w / 2, r = this.x + this.w / 2, t = this.y - this.h;
      if (r <= s.x || l >= s.x + s.w || this.y <= s.y || t >= s.y + s.h) continue;
      if (oy <= s.y + 1 && this.vy >= 0) { this.land(s); continue; }
      if (oy - this.h >= s.y + s.h - 2 && this.vy < 0) { this.y = s.y + s.h + this.h; this.vy = 0; continue; }
      if (this.x < s.x + s.w / 2) this.x = s.x - this.w / 2; else this.x = s.x + s.w + this.w / 2;
      if (this.state === 'hitstun' && this.launched) { this.vx = -this.vx * 0.5; sparks(this.x, this.cy, 8, '#fff', 6); }
      else this.vx = 0;
    }
    // pass-through platforms
    if (!this.ground && this.vy >= 0 && !(this.var.dropT > 0) && !(p.y > 0.7 && this.state !== 'hitstun' && this.ff)) {
      for (const pl of B.stage.plats) if (this.x > pl.x - 4 && this.x < pl.x + pl.w + 4 && oy <= pl.y + (pl.vy > 0 ? pl.vy + 1 : 1) && this.y >= pl.y) { this.land(pl); break; }
    }
    // walking off an edge
    if (this.ground) { const s = this.ground; if (this.x < s.x - 2 || this.x > s.x + (s.w) + 2 || Math.abs(this.y - s.y) > 2 && !s.mover) { this.ground = null; if (this.state !== 'hitstun' && this.state !== 'move') this.set('air'); } }
    if (!this.ground && g0 && (this.state === 'idle' || this.state === 'walk' || this.state === 'run' || this.state === 'crouch')) this.set('air');
    if (!this.ground && (this.state === 'air' || this.state === 'helpless' || (this.state === 'move' && this.move.ledgeOk))) this.tryLedge();
    // blast zones
    const bz = B.stage.blast;
    if (this.x < bz.l || this.x > bz.r || this.y > bz.b || (this.y < bz.t && (this.state === 'hitstun' || this.y < bz.t - 200))) this.die();
  }
  land(s) {
    const S = this.state, hard = this.vy > 6; if (this.vy > 3 && S !== 'hitstun') { this.sqT = 8; this.sqK = -clamp(this.vy / 14, 0.4, 1); }
    this.y = s.y; this.ground = s; this.jumps = this.ch.jumps; this.ff = false; this.airdodged = false; this.var.ledgeTimes = 0; for (const k in this.var) if (k.startsWith('used_')) this.var[k] = false;
    if (S === 'hitstun') { if (this.launched && this.vy > 9) { this.vy = -this.vy * 0.45; this.ground = null; sparks(this.x, this.y, 10, '#fff', 6); B.shake = Math.max(B.shake, 6); Audio_.land(); return; } this.vy = 0; return; }
    this.vy = 0;
    if (S === 'move') { const m = this.move; if (m.onLand) { m.onLand(this); return; } if (m.air) { this.var.lag = m.land || 10; this.move = null; this.set('land'); dust(this.x, this.y, 4); Audio_.land(); } return; }
    if (S === 'helpless') { this.var.lag = 16; this.set('land'); dust(this.x, this.y, 6); Audio_.land(); return; }
    if (S === 'airdodge') { this.var.lag = 10; this.set('land'); return; }
    if (S === 'air' || S === 'shieldbreak') { if (S === 'air') { this.var.lag = LAND_LAG; this.set('land'); } if (hard) { dust(this.x, this.y, 5); Audio_.land(); } }
  }
  die() {
    if (this.state === 'dead') return;
    const bz = B.stage.blast, a = this.x < bz.l ? 0 : this.x > bz.r ? Math.PI : this.y > bz.b ? -Math.PI / 2 : Math.PI / 2;
    fxAdd({ kind: 'ko', x: clamp(this.x, bz.l, bz.r), y: clamp(this.y, bz.t, bz.b), a, col: this.col[1], life: 40 });
    Audio_.ko(); B.shake = 22; B.flash = 6;
    if (this.grabbed) this.release(); if (this.grabber) this.grabber.release();
    if (this.ledge) this.ledge.busy = null;
    this.stocks--; this.falls++; if (this.lastHitBy && this.lastHitBy !== this) { this.lastHitBy.kos++; if (typeof onKO === 'function') onKO(this.lastHitBy, this, this.lastTag); }
    this.lastHitBy = null; this.pct = 0; this.resetMisc(); this.set('dead'); this.vx = 0; this.vy = 0; this.x = 0; this.y = -2000;
  }
}
