'use strict';
// (registered into BOSS_TYPES at the bottom)
// The two bosses that replace the Swan-Emperor:
//  - The Thousand-Throat (level 24): a three-headed choir-hydra that bursts up through the floor.
//  - Threnody, the Hollow Song (level 30): the daemon beneath the hive, a colossus whose hands slam the arena.

// ================= THE THOUSAND-THROAT =================
class Hydra extends BossBase {
  constructor(A) {
    super(A, 1150); this.name = 'The Thousand-Throat'; this.sub = 'Choir-Beast of the Hollow Song'; this.col = ['#ffd36a', '#3a0a2a'];
    this.noFX = true;
    const L = A.x0 * TS, W = (A.x1 - A.x0) * TS; this.L = L; this.W = W;
    this.x = L; this.w = W; this.h = 560; this.y = A.floorY - this.h; this.st = 3.6; this.face = -1;
    this.heads = [12, 20, 28].map((tx, i) => ({ i, bx: (A.x0 + tx) * TS, x: (A.x0 + tx) * TS, y: A.floorY + 200, st: 'hidden', s: 0, cd: 1.2 + i * 1.1, open: 0, glow: 0, tx: 0, ty: 0, hitT: 0, ph: i * 2.1 }));
  }
  get cx() { return this.heads ? this.heads[1].x : this.x + this.w / 2; }
  get cy() { return this.A.floorY - 300; }
  box() { const a = this.heads.map((h) => h.x), y = Math.min(...this.heads.map((h) => h.y)); return { x: Math.min(...a) - 60, y: y - 60, w: Math.max(...a) - Math.min(...a) + 120, h: this.A.floorY - y + 60 }; }
  rest(h) { const fl = this.A.floorY; return { x: h.bx + Math.sin(this.t * 0.9 + h.ph) * 46, y: fl - 300 - (h.i === 1 ? 60 : 0) + Math.sin(this.t * 1.7 + h.ph) * 22 }; }
  headHit(px, py, pad = 0) { for (const h of this.heads) if (h.st !== 'hidden' && dist(px, py, h.x, h.y) < 44 + pad) return h; return null; }
  hit(px, py) { const h = this.headHit(px, py); if (h) this.lastHead = h; return !!h; }
  hitRect(r) { for (const h of this.heads) if (h.st !== 'hidden' && dist(clamp(h.x, r.x, r.x + r.w), clamp(h.y, r.y, r.y + r.h), h.x, h.y) < 46) { this.lastHead = h; return true; } return false; }
  hurt(d) {
    const h = this.lastHead; if (h) { h.hitT = 0.12; if (h.st === 'stuck') d *= 1.8; }
    super.hurt(d);
  }
  dyingGib(x, y) { feathers(x, y, 6, '#1a1016'); gib(x, y, 'stone', { col: '#e8e0d0', size: rand(6, 10) }); sparks(x, y, 8, '#ffd36a'); }
  finalGibs() { for (const h of this.heads) { feathers(h.x, h.y, 30, '#1a1016'); blood(h.x, h.y, 30, 0, '#5a0a3a'); gib(h.x, h.y, 'swanhead', { size: 16, vy: -900 }); for (let i = 0; i < 6; i++) gib(h.x, h.y, 'stone', { col: C.gold, size: rand(6, 12) }); } }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A, fl = A.floorY;
    this.phaseCheck(0.66, 0.33, ['THE THROATS SCREAM!', 'A THOUSAND VOICES!']);
    const sp = this.phase === 3 ? 1.45 : this.phase === 2 ? 1.2 : 1;
    if (this.state === 'intro') {
      this.st -= dt;
      this.heads.forEach((h, i) => { if (this.st < 3.0 - i * 0.5) { if (h.st === 'hidden') { h.st = 'emerge'; G.addShake(14); Sfx.boom(1); Sfx.roar(); for (let k = 0; k < 14; k++) gib(h.bx + rand(-50, 50), fl - 6, 'stone', { size: rand(6, 12), vy: -rand(400, 900), life: 1.6 }); dust(h.bx, fl, 14); } } });
      for (const h of this.heads) if (h.st === 'emerge') { const r = this.rest(h); h.x = lerp(h.x, r.x, 1 - Math.exp(-dt * 3)); h.y = lerp(h.y, r.y, 1 - Math.exp(-dt * 3)); h.open = approach(h.open, 1, dt * 3); }
      if (this.st <= 0) { this.state = 'idle'; for (const h of this.heads) h.st = 'idle'; }
      return;
    }
    if (this.state === 'dying') { for (const h of this.heads) { h.y += Math.sin(this.deathT * 20 + h.i) * 2; h.open = 1; } this.dyingUpdate(dt); return; }
    const busy = this.heads.filter((h) => h.st !== 'idle').length, maxBusy = this.phase === 1 ? 1 : 2;
    for (const h of this.heads) {
      h.hitT -= dt; h.s -= dt * sp; if (h.st !== 'strike' && h.st !== 'stuck') h.face = (h.st === 'rear' ? h.tx : p.cx) >= h.x ? 1 : -1; h.glow = approach(h.glow, h.st === 'rear' || h.st === 'spit' || h.st === 'wail' ? 1 : 0, dt * 4);
      const r = this.rest(h);
      switch (h.st) {
        case 'idle':
          h.x = lerp(h.x, r.x, 1 - Math.exp(-dt * 4)); h.y = lerp(h.y, r.y, 1 - Math.exp(-dt * 4)); h.open = approach(h.open, 0.15 + Math.max(0, Math.sin(this.t * 3 + h.ph)) * 0.15, dt * 3);
          h.cd -= dt * sp;
          if (h.cd <= 0 && busy < maxBusy && !p.dead) this.choose(h);
          break;
        case 'rear': {
          const k = 1 - Math.max(0, h.s) / h.s0;
          if (k < 0.65) { h.tx = clamp(p.cx, this.L + 2 * TS, this.L + this.W - 2 * TS); h.ty = fl - 34; }
          h.x = lerp(h.x, r.x + (h.x < h.tx ? -60 : 60), 1 - Math.exp(-dt * 5)); h.y = lerp(h.y, r.y - 90, 1 - Math.exp(-dt * 5)); h.open = approach(h.open, 1, dt * 4);
          if (h.s <= 0) { h.st = 'strike'; h.s = 0.16; h.sx = h.x; h.sy = h.y; Sfx.whoosh(true); }
          break;
        }
        case 'strike': {
          const k = clamp(1 - h.s / 0.16, 0, 1);
          h.x = lerp(h.sx, h.tx, k * k); h.y = lerp(h.sy, h.ty, k * k);
          if (h.s <= 0) {
            h.st = 'stuck'; h.s = 1.15; h.x = h.tx; h.y = h.ty; h.open = 0.2;
            G.addShake(18); Sfx.boom(1.2); dust(h.x, fl, 16); for (let k2 = 0; k2 < 8; k2++) gib(h.x + rand(-40, 40), fl - 6, 'stone', { size: rand(5, 9), vy: -rand(300, 700) });
            if (!p.dead && Math.abs(p.cx - h.x) < 80 && p.y + p.h > fl - 120) p.hurt(2, h.x);
            if (this.phase >= 2) for (const d of [-1, 1]) G.eshots.push(new EShot('wave', h.x + d * 50, fl, d > 0 ? 0 : Math.PI, 560));
          }
          break;
        }
        case 'stuck': h.y = h.ty + Math.sin(this.t * 30) * 1.5; if (h.s <= 0) { h.st = 'retract'; h.s = 0.6; } break;
        case 'retract': h.x = lerp(h.x, r.x, 1 - Math.exp(-dt * 6)); h.y = lerp(h.y, r.y, 1 - Math.exp(-dt * 6)); if (h.s <= 0) { h.st = 'idle'; h.cd = rand(1.4, 2.2); } break;
        case 'spit':
          h.x = lerp(h.x, r.x, 1 - Math.exp(-dt * 4)); h.y = lerp(h.y, r.y - 30, 1 - Math.exp(-dt * 4)); h.open = approach(h.open, 1, dt * 5);
          if (!h.fired && h.s < 0.45) {
            h.fired = true; Sfx.hex(); const n = this.phase >= 3 ? 5 : 3, a0 = Math.atan2(p.cy - h.y, p.cx - h.x);
            for (let k2 = 0; k2 < n; k2++) G.eshots.push(new EShot('hex', h.x + Math.cos(a0) * 40, h.y + Math.sin(a0) * 40, a0 + (k2 - (n - 1) / 2) * 0.35, 260));
          }
          if (h.s <= 0) { h.st = 'idle'; h.cd = rand(1.6, 2.4); }
          break;
        case 'wail':
          h.x = lerp(h.x, r.x, 1 - Math.exp(-dt * 4)); h.y = lerp(h.y, r.y - 50, 1 - Math.exp(-dt * 4)); h.open = approach(h.open, 1, dt * 6);
          if (!h.fired && h.s < 0.5) { h.fired = true; G.eshots.push(new EShot('ring', h.x, h.y, 0, 0, { life: 1.3, life0: 1.3, rad: 30 })); Sfx.roar(); G.addShake(6); }
          if (h.s <= 0) { h.st = 'idle'; h.cd = rand(1.8, 2.6); }
          break;
      }
    }
    // a head on the floor or striking hurts to touch
    for (const h of this.heads) if ((h.st === 'stuck' || h.st === 'strike') && !p.dead && this.contactCd <= 0 && dist(p.cx, p.cy, h.x, h.y) < 60) { p.hurt(1, h.x); this.contactCd = 0.7; }
  }
  choose(h) {
    const p = G.player, near = Math.abs(p.cx - h.bx) < 520;
    let opts = near ? ['rear', 'rear', 'spit'] : ['spit', 'rear'];
    if (this.phase >= 2) opts.push('wail');
    opts = opts.filter((o) => o !== h.last); const a = pick(opts); h.last = a; h.fired = false;
    if (a === 'rear') { h.st = 'rear'; h.s0 = h.s = this.phase >= 3 ? 0.7 : 0.9; Sfx.hiss(); }
    if (a === 'spit') { h.st = 'spit'; h.s = 1.0; }
    if (a === 'wail') { h.st = 'wail'; h.s = 1.1; }
  }
}
function drawHydraHead(ctx, b, h, t) {
  const fl = b.A.floorY, flash = b.flash > 0 || h.hitT > 0;
  // telegraph: target on the floor while rearing
  if (h.st === 'rear' && !ART.flash) {
    const a = 0.4 + Math.sin(t * 30) * 0.25;
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(h.tx, fl - 3, 70, 13, 0, 0, TAU); ctx.fillStyle = 'rgba(255,40,30,0.35)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4a2a'; ctx.stroke();
    ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, fl - 10); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  // the crater it bursts from
  ctx.save(); ctx.fillStyle = '#0a0406'; ctx.beginPath(); ctx.ellipse(h.bx, fl + 2, 64, 15, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, h.bx, fl, 90, 'rgba(255,170,60,0.35)'); ctx.restore();
  for (let k = 0; k < 6; k++) { const x = h.bx - 60 + k * 24; cel(ctx, [[x - 10, fl + 4], [x + 2, fl - 10 - (k % 2) * 10], [x + 12, fl + 4]], '#5a4a44', '#2a2024', { seed: 7000 + k + h.i * 10, lw: 2.4, j: 0.6 }); }
  // the neck: a bezier from the crater to the head, black-feathered and ringed with gold
  const x0 = h.bx, y0 = fl + 30, c1x = h.bx, c1y = fl - 160, c2x = h.x + (h.bx - h.x) * 0.2, c2y = h.y + 150, N = 14, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([v * v * v * x0 + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * h.x, v * v * v * y0 + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * h.y]); }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stroke = (w, c) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
  stroke(64, INK); stroke(56, flash ? '#ffffff' : '#2a1a26'); stroke(36, flash ? '#ffffff' : '#3e2838'); stroke(10, flash ? '#ffffff' : 'rgba(255,200,230,0.12)');
  ctx.restore();
  for (let i = 1; i < N; i++) { // overlapping feather-scales down the neck, a gilded spine, gold collars near the head
    const [x, y] = pts[i], [nx, ny] = pts[Math.min(N, i + 1)], a = Math.atan2(ny - y, nx - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (!flash) for (const s of [-1, 1]) { ctx.save(); ctx.rotate(Math.PI + s * 0.5); featherShape(ctx, 34, 13, 7100 + i * 2 + s, ['#5a3a52', '#2a1626', '#0a0408'], 'rgba(255,150,210,0.45)'); ctx.restore(); }
    circ(ctx, 0, 0, 5, colr(C.gold), 2);
    if (i >= N - 3) { ctx.beginPath(); ctx.ellipse(0, 0, 5, 26, 0, 0, TAU); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = colr(C.gold); ctx.stroke(); }
    ctx.restore();
  }
  // the head: a gilded swan skull with three eyes and a mouthful of needle teeth
  const f = h.face || -1, tilt = h.st === 'rear' ? -0.45 : h.st === 'strike' || h.st === 'stuck' ? 0.7 : h.st === 'wail' ? -0.3 : Math.sin(t * 1.3 + h.ph) * 0.08;
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(f, 1); ctx.rotate(tilt); ctx.scale(1.6, 1.6);
  ART.flash = flash;
  for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(-26, -14); ctx.rotate(-2.4 - k * 0.22); featherShape(ctx, 56 - k * 6, 14, 7200 + k + h.i * 7, ['#3a2a36', '#160e14', '#050304'], 'rgba(255,150,220,0.5)'); ctx.restore(); }
  const o = h.open * 16;
  gfill(ctx, [[-30, 14], [-34, -10], [-16, -28], [12, -26], [30, -12], [36, 4], [24, 18], [-6, 24]], ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -28, 0, 24, { seed: 7210 + h.i, smooth: true, lw: 4, rim: 'rgba(255,240,200,0.8)', rdx: -3 });
  shp(ctx, [[26, 2], [80, 8 + o * 0.6], [76, 14 + o], [26, 16]], '#3a0410', { seed: 7211, lw: 0 });
  for (let k = 0; k < 6; k++) { const x = 32 + k * 8; shp(ctx, [[x, 3 + k * 0.3], [x + 3, 3 + k * 0.3], [x + 1.5, 9 + k * 0.3]], '#fff8e8', { seed: 7212 + k, lw: 1, j: 0 }); shp(ctx, [[x + 2, 14 + o * (k / 6)], [x + 5, 14 + o * (k / 6)], [x + 3.5, 8 + o * (k / 6)]], '#fff8e8', { seed: 7218 + k, lw: 1, j: 0 }); }
  cel(ctx, [[24, 10], [84, 14 + o], [78, 22 + o], [22, 20]], '#c8902a', '#6a4410', { seed: 7224, lw: 3.4, j: 0.3 });
  gfill(ctx, [[22, -14], [70, -6], [96, 2], [84, 8], [24, 8]], ['#ffe6a0', '#dcae42', '#8c6a1e'], 0, -14, 0, 8, { seed: 7225, lw: 3.4, rim: 'rgba(255,255,220,0.8)' });
  cel(ctx, ePts(-2, -6, 13, 11, 10), '#14080e', '#000', { seed: 7226, smooth: true, lw: 3 });
  for (const [ex, ey, er] of [[0, -6, 6], [-14, -14, 4], [10, -18, 4]]) eyeGlow(ctx, ex, ey, er, h.glow > 0.3 ? '#ff3a1a' : '#ffb030', '#fff6d0');
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(-8 + k * 9, -26); ctx.rotate(-0.3 + k * 0.3); cel(ctx, [[-3, 0], [3, 0], [0, -16 - (k === 1 ? 8 : 0)]], C.gold, C.goldS, { seed: 7230 + k, lw: 2, j: 0.1 }); ctx.restore(); }
  ART.flash = false;
  ctx.restore();
  if (h.st === 'stuck' && !ART.flash) { stunStars(ctx, h.x, h.y - 60, t); }
}
function drawHydra(ctx, b) {
  const t = b.t;
  // a dark gilded mass heaving beneath the floor between the heads
  if (b.state !== 'intro' || b.st < 2.6) {
    const fl = b.A.floorY;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.heads[1].bx, fl + 20, 520, 'rgba(255,120,40,0.16)'); ctx.restore();
  }
  const order = [...b.heads].sort((a, c) => (a.st === 'stuck' || a.st === 'strike' ? 1 : 0) - (c.st === 'stuck' || c.st === 'strike' ? 1 : 0));
  for (const h of order) if (h.st !== 'hidden') drawHydraHead(ctx, b, h, t);
}

// ================= THRENODY, THE HOLLOW SONG =================
class Threnody extends BossBase {
  constructor(A) {
    super(A, 2100); this.name = 'Threnody, the Hollow Song'; this.sub = 'The Daemon Beneath the Hive'; this.col = ['#d08aff', '#1a0626'];
    this.noFX = true; this.L = A.x0 * TS; this.W = (A.x1 - A.x0) * TS;
    this.bx = A.spawnX * TS; this.by = A.floorY + 420; this.ty = A.floorY - 340; this.st = 4; this.face = -1; this.w = 220; this.h = 240;
    this.hands = [-1, 1].map((s) => ({ s, x: this.bx + s * 300, y: A.floorY + 200, st: 'rest', k: 0, hitT: 0 }));
    this.mouths = [0, 0, 0]; this.crack = 0;
  }
  get x() { return this.bx - this.w / 2; } set x(v) {}
  get y() { return this.by - 120; } set y(v) {}
  box() { return { x: this.bx - 110, y: this.by - 130, w: 220, h: 260 }; }
  handRest(hd) { return { x: this.bx + hd.s * (330 + Math.sin(this.t * 1.1 + hd.s) * 20), y: this.by + 120 + Math.sin(this.t * 1.6 + hd.s * 2) * 16 }; }
  partHit(px, py, pad = 0) {
    for (const hd of this.hands) if (Math.abs(px - hd.x) < 95 + pad && py > hd.y - 75 - pad && py < hd.y + 70 + pad) return hd;
    if (ptInRect(px, py, this.box())) return 'core';
    return null;
  }
  hit(px, py) { const r = this.partHit(px, py); this.lastPart = r; return !!r; }
  hitRect(r) { const cx = clamp(this.bx, r.x, r.x + r.w), cy = clamp(this.by, r.y, r.y + r.h); if (ptInRect(cx, cy, this.box())) { this.lastPart = 'core'; return true; } for (const hd of this.hands) if (overlap(r, { x: hd.x - 95, y: hd.y - 75, w: 190, h: 145 })) { this.lastPart = hd; return true; } return false; }
  hurt(d) {
    const part = this.lastPart;
    if (part && part !== 'core') { part.hitT = 0.12; d *= part.st === 'down' ? 1.4 : 0.6; }
    else d *= this.phase >= 3 ? 1 : 0.7;
    super.hurt(d);
  }
  dyingGib(x, y) { gib(x, y, 'stone', { col: '#1a1020', size: rand(8, 14) }); sparks(x, y, 10, '#d08aff'); }
  finalGibs() { for (let i = 0; i < 30; i++) gib(this.bx + rand(-100, 100), this.by + rand(-100, 100), 'stone', { col: i % 3 ? '#1a1020' : C.gold, size: rand(8, 18), vy: -rand(300, 900) }); feathers(this.bx, this.by, 60, '#1a1020'); G.flashCol = '#e8d0ff'; }
  contactHands(dmg) { const p = G.player; if (p.dead || this.contactCd > 0) return; for (const hd of this.hands) if ((hd.st === 'drop' || hd.st === 'sweep') && overlap(p, { x: hd.x - 80, y: hd.y - 50, w: 160, h: 110 })) { p.hurt(dmg, hd.x); this.contactCd = 0.8; } }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A, fl = A.floorY;
    this.phaseCheck(0.7, 0.35, ['THE HALO SHATTERS!', 'THE SONG UNMAKES!']);
    const sp = this.phase === 3 ? 1.35 : this.phase === 2 ? 1.15 : 1;
    this.crack = approach(this.crack, this.phase - 1, dt);
    for (let i = 0; i < 3; i++) this.mouths[i] = approach(this.mouths[i], this.state === 'choir' ? 1 : 0.1 + Math.max(0, Math.sin(this.t * 2 + i * 2)) * 0.15, dt * 4);
    // the colossus drifts to keep the goose in reach
    if (this.state !== 'intro' && this.state !== 'dying') this.bx = lerp(this.bx, clamp(p.cx, this.L + 9 * TS, this.L + this.W - 9 * TS), 1 - Math.exp(-dt * 0.5));
    this.by = lerp(this.by, this.ty + Math.sin(this.t * 1.2) * 14, 1 - Math.exp(-dt * (this.state === 'intro' ? 0.9 : 3)));
    for (const hd of this.hands) { hd.hitT -= dt; hd.k -= dt * sp; this.handUpdate(hd, dt, sp); }
    switch (this.state) {
      case 'intro': this.st -= dt; if (this.st < 1.4 && !this.roared) { this.roared = true; Sfx.roar(); Sfx.bell(); G.addShake(24); } if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.2; } break;
      case 'idle':
        this.atkCd -= dt * sp;
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      case 'choir':
        this.st -= dt;
        for (const at of [1.2, 0.6]) if (this.st < at && this.fired < (at === 1.2 ? 1 : 2)) { this.fired++; G.eshots.push(new EShot('ring', this.bx, this.by + 60, 0, 0, { life: 1.6, life0: 1.6, rad: 40 })); Sfx.roar(); Sfx.bell(); G.addShake(8);
          if (this.phase >= 2) for (let k = 0; k < 4; k++) G.eshots.push(new EShot('hex', this.bx, this.by + 60, Math.PI * 0.25 + k * Math.PI * 0.17, 240)); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.2; }
        break;
      case 'shards':
        this.st -= dt;
        if (!this.cast) { this.cast = true; Sfx.chant(); Sfx.bell(); const n = 5 + this.phase; for (let k = 0; k < n; k++) { const x = clamp(p.cx + (k - (n - 1) / 2) * 120 + rand(-30, 30), this.L + 2 * TS, this.L + this.W - 2 * TS); G.eshots.push(new EShot('rock', x, 260, Math.PI / 2, 1000, { warn: 0.8 + k * 0.08, style: 'dark', r: 18 })); } G.text(this.bx, this.by - 160, 'THE WALLS BLEED', '#d08aff', 28); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.0; }
        break;
      case 'beamCharge':
        this.st -= dt; if (this.st <= 0) { this.state = 'beam'; this.st = 1.6; this.bt = 0; Sfx.zap(1); G.addShake(10); }
        break;
      case 'beam': {
        this.st -= dt; this.bt += dt; const u = clamp(this.bt / 1.6, 0, 1);
        this.beamX = lerp(this.beamFrom, this.beamTo, u);
        if (Math.random() < 0.8) { fire(this.beamX, fl - 6, 2, 10, 14); sparks(this.beamX, fl - 4, 2, '#e0b0ff', 300); }
        if (!p.dead && Math.abs(p.cx - this.beamX) < 34 && p.y + p.h > fl - 60 && p.dashT <= 0) p.hurt(1, this.beamX);
        G.addShake(2);
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.2; this.beamX = null; }
        break;
      }
      case 'stagger': this.stagger -= dt; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); for (const hd of this.hands) { hd.y = lerp(hd.y, fl + 200, 1 - Math.exp(-dt)); } this.ty = fl + 100; break;
    }
    this.contactHands(this.phase >= 3 ? 2 : 1);
  }
  handUpdate(hd, dt, sp) {
    const p = G.player, fl = this.A.floorY, r = this.handRest(hd), ease = (k) => 1 - Math.exp(-dt * k);
    switch (hd.st) {
      case 'rest': hd.x = lerp(hd.x, r.x, ease(4)); hd.y = lerp(hd.y, this.state === 'intro' ? r.y + 60 : r.y, ease(this.state === 'intro' ? 1 : 4)); break;
      case 'raise': // hover over the goose, then drop
        hd.tx = clamp(p.cx, this.L + 2 * TS, this.L + this.W - 2 * TS);
        hd.x = lerp(hd.x, hd.tx, ease(5)); hd.y = lerp(hd.y, fl - 380, ease(5));
        if (hd.k <= 0) { hd.st = 'drop'; hd.vy = 400; Sfx.whoosh(true); }
        break;
      case 'drop':
        hd.vy += 5200 * dt; hd.y += hd.vy * dt;
        if (hd.y >= fl - 70) {
          hd.y = fl - 70; hd.st = 'down'; hd.k = 1.4; G.addShake(22); Sfx.boom(1.4); dust(hd.x, fl, 22);
          for (let k = 0; k < 10; k++) gib(hd.x + rand(-60, 60), fl - 6, 'stone', { size: rand(5, 10), vy: -rand(300, 800) });
          if (!p.dead && Math.abs(p.cx - hd.x) < 90 && p.y + p.h > fl - 140) p.hurt(2, hd.x);
          for (const d of [-1, 1]) G.eshots.push(new EShot('wave', hd.x + d * 70, fl, d > 0 ? 0 : Math.PI, this.phase >= 2 ? 640 : 540));
        }
        break;
      case 'down': if (hd.k <= 0) { hd.st = 'rest'; } break;
      case 'sweepWind': hd.x = lerp(hd.x, hd.sx0, ease(5)); hd.y = lerp(hd.y, fl - 66, ease(5)); if (hd.k <= 0) { hd.st = 'sweep'; hd.k = 1.2; Sfx.whoosh(true); } break;
      case 'sweep': { const u = clamp(1 - hd.k / 1.2, 0, 1); hd.x = lerp(hd.sx0, hd.sx1, u * u * (3 - 2 * u)); hd.y = fl - 66; if (Math.random() < 0.6) dust(hd.x, fl, 2); if (hd.k <= 0) { hd.st = 'rest'; } break; }
    }
  }
  choose() {
    const p = G.player, free = this.hands.filter((h) => h.st === 'rest');
    let opts = ['slam', 'slam', 'choir'];
    if (this.phase >= 2) opts.push('sweep', 'shards');
    if (this.phase >= 3) opts.push('beam', 'slam');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if ((a === 'slam' || a === 'sweep') && !free.length) { this.atkCd = 0.4; return; }
    if (a === 'slam') {
      const hd = free.sort((u, v) => Math.abs(u.x - p.cx) - Math.abs(v.x - p.cx))[0]; hd.st = 'raise'; hd.k = this.phase >= 3 ? 0.75 : 0.95;
      if (this.phase >= 2 && free.length > 1) { const o = free.find((h) => h !== hd); setTimeout(() => { if (o.st === 'rest' && this.alive()) { o.st = 'raise'; o.k = 0.8; } }, 700); }
      this.atkCd = this.phase >= 2 ? 2.2 : 2.6;
    }
    if (a === 'sweep') { const hd = free[0], fromLeft = p.cx > this.bx; hd.sx0 = fromLeft ? this.L + 2 * TS : this.L + this.W - 2 * TS; hd.sx1 = fromLeft ? this.L + this.W - 2 * TS : this.L + 2 * TS; hd.st = 'sweepWind'; hd.k = 0.9; this.atkCd = 2.6; G.text(this.bx, this.by - 160, 'JUMP!', '#ffb07a', 26, { max: 0.8 }); }
    if (a === 'choir') { this.state = 'choir'; this.st = 1.8; this.fired = 0; }
    if (a === 'shards') { this.state = 'shards'; this.st = 1.4; this.cast = false; }
    if (a === 'beam') { this.state = 'beamCharge'; this.st = 1.1; const l = this.L + 2 * TS, r = this.L + this.W - 2 * TS, fromLeft = p.cx > (l + r) / 2; this.beamFrom = fromLeft ? l : r; this.beamTo = fromLeft ? r : l; Sfx.charge(1); G.text(this.bx, this.by - 160, 'THE CROWN UNMAKES', '#e0b0ff', 30); }
  }
}
function drawThrenodyHand(ctx, b, hd, t) {
  const fl = b.A.floorY, flash = b.flash > 0 || hd.hitT > 0;
  // telegraphs
  if (!ART.flash && (hd.st === 'raise')) { const k = 0.5 + Math.sin(t * 30) * 0.3; ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.ellipse(hd.x, fl - 3, 100, 16, 0, 0, TAU); ctx.fillStyle = 'rgba(160,60,255,0.35)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#e0a0ff'; ctx.stroke(); ctx.restore(); }
  if (!ART.flash && hd.st === 'sweepWind') { ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 30) * 0.25; ctx.fillStyle = 'rgba(255,80,60,0.4)'; ctx.fillRect(Math.min(hd.sx0, hd.sx1), fl - 86, Math.abs(hd.sx1 - hd.sx0), 80); ctx.restore(); }
  // ghostly arm from the shoulder
  const sx = b.bx + hd.s * 120, sy = b.by + 60;
  ctx.save(); ctx.globalAlpha = 0.85; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + hd.s * 140, (sy + hd.y) / 2 - 80, hd.x, hd.y - 30);
  ctx.lineWidth = 50; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 42; ctx.strokeStyle = flash ? '#fff' : '#1e1028'; ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = flash ? '#fff' : 'rgba(200,140,255,0.25)'; ctx.stroke();
  ctx.restore();
  // the hand: a palm of black glass and four long golden-ringed claws
  ctx.save(); ctx.translate(hd.x, hd.y); ctx.scale(hd.s * -1.5, 1.5);
  ART.flash = flash;
  const curl = hd.st === 'drop' || hd.st === 'down' ? 0.6 : hd.st === 'sweep' ? 0.2 : 0.1 + Math.sin(t * 2 + hd.s) * 0.08;
  for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.6, len = i === 0 ? 56 : 80 - Math.abs(i - 2) * 6;
    ctx.save(); ctx.translate(Math.cos(a) * 30, Math.sin(a) * 18 + 10); ctx.rotate(a + Math.PI / 2 + curl);
    gfill(ctx, [[-9, 0], [9, 0], [7, len * 0.6], [2, len], [-3, len * 0.6]], ['#6a5090', '#2a1640'], 0, 0, 0, len, { seed: 7400 + i, lw: 3.4, rim: 'rgba(220,170,255,0.6)' });
    line(ctx, [[-8, len * 0.35], [8, len * 0.35]], 4, colr(C.gold), 7410 + i, 0.1);
    cel(ctx, [[-4, len * 0.92], [4, len * 0.92], [1, len + 16]], '#f0e6d0', '#8a7e62', { seed: 7420 + i, lw: 2, j: 0.1 });
    ctx.restore();
  }
  gfill(ctx, ePts(0, 0, 50, 40, 12), ['#7a60a0', '#3a2056', '#140820'], 0, -40, 0, 40, { seed: 7430 + hd.s, smooth: true, lw: 5, rim: 'rgba(220,170,255,0.7)', rdx: -4 });
  eyeGlow(ctx, 0, 2, 9, '#c060ff', '#fff0ff'); // an eye in the palm
  drawSigil(ctx, 0, -22, 0.8, colr(C.gold), 2);
  ART.flash = false;
  ctx.restore();
  if (hd.st === 'down' && !ART.flash) stunStars(ctx, hd.x, hd.y - 70, t);
}
function drawThrenody(ctx, b) {
  const t = b.t, X = b.bx, Y = b.by, fl = b.A.floorY, flash = b.flash > 0;
  // beam telegraph and the beam itself
  if (b.state === 'beamCharge' && !ART.flash) { ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t * 30) * 0.2; ctx.fillStyle = 'rgba(220,120,255,0.35)'; ctx.fillRect(Math.min(b.beamFrom, b.beamTo), fl - 64, Math.abs(b.beamTo - b.beamFrom), 60); ctx.restore(); }
  // the vast shadow wings behind
  ctx.save(); ctx.globalAlpha = 0.9;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(X + s * 80, Y - 40); ctx.scale(s, 1); for (let k = 0; k < 9; k++) { ctx.save(); ctx.rotate(-2.3 + k * 0.2 + Math.sin(t * 0.8 + k) * 0.03); featherShape(ctx, 440 - k * 24, 64, 7500 + k, ['#7a5aa8', '#3a2060', '#120620'], 'rgba(230,170,255,0.8)'); ctx.restore(); } ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y, 420, 'rgba(150,60,230,0.28)'); ctx.restore();
  // hands behind the body when resting, in front when attacking
  for (const hd of b.hands) if (hd.st === 'rest') drawThrenodyHand(ctx, b, hd, t);
  ART.flash = flash;
  // torso dissolving into the abyss
  { // torso: a dark mass that dissolves into the abyss, outlined only where it is solid
    const tp = [[-100, 340], [-130, 120], [-140, 20], [-110, -40], [-50, -80], [50, -80], [110, -40], [140, 20], [130, 120], [100, 340]].map(([x, y]) => [X + x, Y + y]);
    const g = ctx.createLinearGradient(0, Y - 80, 0, Y + 340); g.addColorStop(0, flash ? '#fff' : '#3a2650'); g.addColorStop(0.45, flash ? '#fff' : '#1c0e2a'); g.addColorStop(1, 'rgba(10,4,16,0)');
    ctx.beginPath(); tp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); tp.slice(1, -1).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(220,170,255,0.6)'; ctx.stroke();
  }
  // golden ribcage
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = Y + 10 + i * 34; line(ctx, [[X + s * 10, y], [X + s * 70, y + 8], [X + s * 96, y + 34]], 5, colr(C.gold), 7610 + i + s * 5, 0.3); }
  line(ctx, [[X, Y - 30], [X, Y + 170]], 8, colr(C.gold), 7620, 0.2);
  // three choir mouths on the chest
  b.mouths.forEach((o, i) => {
    const mx = X + (i - 1) * 54, my = Y + 70 + (i === 1 ? 30 : 0), h = 6 + o * 22;
    cel(ctx, ePts(mx, my, 20, h, 10), '#3a0418', '#1a0008', { seed: 7630 + i, smooth: true, lw: 3.4 });
    for (let k = 0; k < 4; k++) { shp(ctx, [[mx - 14 + k * 8, my - h + 2], [mx - 10 + k * 8, my - h + 2], [mx - 12 + k * 8, my - h + 10]], '#f0e6d0', { seed: 7640 + k, lw: 1, j: 0 }); }
    if (o > 0.5 && !ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, 60, 'rgba(220,140,255,0.6)'); ctx.restore(); }
  });
  // neck + black-glass swan-skull mask
  limb(ctx, [[X, Y - 60], [X + 20, Y - 110], [X + 10, Y - 150]], 40, flash ? '#fff' : '#1e1028', 7650);
  ctx.save(); ctx.translate(X + 10, Y - 175);
  gfill(ctx, [[-60, 30], [-66, -10], [-40, -50], [10, -56], [48, -30], [56, 10], [36, 40], [-10, 52]], ['#4a3a5a', '#1a0e24', '#06020a'], 0, -56, 0, 52, { seed: 7660, smooth: true, lw: 5, rim: 'rgba(230,190,255,0.8)', rdx: -4 });
  gfill(ctx, [[40, -18], [150, 6], [160, 18], [44, 22]], ['#3a2a4a', '#140a1c'], 0, -18, 0, 22, { seed: 7661, lw: 4, rim: 'rgba(230,190,255,0.7)' });
  // cracks that glow brighter as it weakens
  const cg = `rgba(230,170,255,${0.5 + b.crack * 0.25})`;
  line(ctx, [[-30, -46], [-14, -20], [-24, 6], [-8, 30]], 2.4 + b.crack, cg, 7662, 0.2);
  if (b.crack > 0.5) line(ctx, [[20, -50], [10, -24], [26, 0], [16, 40]], 3, cg, 7663, 0.2);
  if (b.crack > 1.2) line(ctx, [[-50, 0], [-20, 10], [10, -6], [44, 4]], 3.4, cg, 7664, 0.2);
  for (const [ex, ey] of [[-16, -14], [18, -16]]) { cel(ctx, ePts(ex, ey, 14, 11, 9), '#000', '#000', { seed: 7665 + ex, smooth: true, lw: 3 }); eyeGlow(ctx, ex, ey, 7, b.state === 'beamCharge' || b.state === 'beam' ? '#ff60ff' : '#c080ff', '#ffffff'); }
  if (b.state === 'beam' && b.beamX != null && !ART.flash) { // the halo-beam pouring from its eyes
    ctx.restore(); ctx.save();
    const ex = X + 10, ey = Y - 190;
    for (const [w, c] of [[30, 'rgba(200,100,255,0.35)'], [14, '#e0a0ff'], [5, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(b.beamX, fl - 4); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.beamX, fl - 10, 90, 'rgba(230,150,255,0.7)');
    ctx.restore(); ctx.save(); ctx.translate(X + 10, Y - 175);
  }
  // Saint Cygnus's stolen halo, cracked and tilted
  ctx.save(); ctx.translate(-6, -84); ctx.rotate(-0.2 + Math.sin(t * 0.7) * 0.05);
  const gap = b.crack * 0.4;
  for (const [a0, a1] of [[0.2 + gap, Math.PI - 0.1], [Math.PI + 0.1 + gap, TAU - 0.1]]) { ctx.beginPath(); ctx.ellipse(0, 0, 96, 26, 0, a0, a1); ctx.lineWidth = 18; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = flash ? '#fff' : colr(C.gold); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff6c0'; ctx.stroke(); }
  if (!ART.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 140, 'rgba(255,210,120,0.25)'); }
  ctx.restore();
  ctx.restore();
  ART.flash = false;
  for (const hd of b.hands) if (hd.st !== 'rest') drawThrenodyHand(ctx, b, hd, t);
  if (b.state === 'stagger') stunStars(ctx, X, Y - 280, t);
}

BOSS_TYPES.hydra = Hydra; BOSS_TYPES.threnody = Threnody;
