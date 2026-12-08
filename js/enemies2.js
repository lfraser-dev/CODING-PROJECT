'use strict';
// New heretics: the Grenadier (lobs fire-flasks), the Flagellant (a whirling frenzy of chains),
// and the Warp-Banshee (a phasing spirit whose shriek rolls out in rings). Also the Preacher's ward.

const GRENADIER_BARKS = ['Light ’em up!', 'Burn, Warden!', 'Catch!'];
const FLAGELLANT_BARKS = ['CHAINS FOR THE WARDEN!', 'SCOURGE HIM!', 'PAIN! GLORIOUS PAIN!'];
const BANSHEE_BARKS = ['...hungry...', 'Bloooorp...', 'Ssspit...'];

class Grenadier extends Enemy {
  constructor(x, y) { super(x, y, 32, 60, 6); this.type = 'bomber'; this.score = 240; this.cd = rand(1, 2); this.face = -1; this.throwT = 0; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 600, 260)) { this.aggro = true; this.say(GRENADIER_BARKS); Sfx.grunt(); }
    if (p.dead) this.aggro = false;
    this.throwT -= dt;
    if (this.knockT > 0) return;
    if (!this.aggro) { this.vx = this.face * 40; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; return; }
    this.face = sgn(dx) || this.face;
    const want = ad < 230 ? -this.face : ad > 430 ? this.face : 0; // keep a lobbing distance
    this.vx = want && safeFloorAhead(this, want) && !wallAhead(this, want) ? want * 110 : approach(this.vx, 0, 900 * dt);
    this.cd -= dt;
    if (this.cd <= 0 && ad < 560 && this.canSee(p, 600, 300)) {
      this.cd = rand(2, 2.8); this.throwT = 0.35;
      const tF = 0.75, ox = this.cx + this.face * 10, oy = this.y + 4;
      G.eshots.push(new EShot('flask', ox, oy, 0, 0, { vx: (p.cx - ox) / tF, vy: (p.y + p.h - 10 - oy - 0.5 * 900 * tF * tF) / tF }));
      Sfx.whoosh(false);
    }
  }
  kill(src) { if (this.dead) return; super.kill(src); if (Math.random() < 0.6) { fire(this.cx, this.cy, 10, 10, 18); G.eshots.push(new EShot('flamepatch', this.cx, this.y + this.h, 0, 0, { life: 2 })); } }
  gibs() { feathers(this.cx, this.cy, 14); blood(this.cx, this.cy, 16, 0); gib(this.cx, this.y, 'swanhead', { vy: -700 }); gib(this.cx, this.cy, 'chunk', { col: '#5a3a24' }); }
}
class Flagellant extends Enemy {
  constructor(x, y) { super(x, y, 30, 60, 8); this.type = 'flagellant'; this.score = 280; this.cd = rand(0.6, 1.4); this.face = -1; this.spin = 0; this.knockMul = 0.6; this.contactDmg = 1; }
  contact() { return this.state === 'frenzy'; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 560, 220)) { this.aggro = true; this.say(FLAGELLANT_BARKS); Sfx.grunt(); }
    if (p.dead) this.aggro = false;
    this.spin += dt * (this.state === 'frenzy' ? 22 : 5);
    this.cd -= dt;
    switch (this.state) {
      case 'frenzy':
        this.st -= dt; this.face = sgn(dx) || this.face;
        this.vx = approach(this.vx, safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 300 : 0, 1600 * dt);
        if (Math.random() < 0.3) blood(this.cx, this.y + 20, 1, rand(-1, 1));
        if (Math.random() < 0.08) Sfx.slash();
        if (this.st <= 0) { this.state = 'spent'; this.st = 1.0; this.vx = 0; }
        break;
      case 'spent': // on his knees, scourging himself: the opening
        this.st -= dt; this.vx = approach(this.vx, 0, 1600 * dt);
        if (this.st <= 0) { this.state = 'patrol'; this.cd = rand(0.8, 1.4); }
        break;
      default:
        if (this.knockT > 0) break;
        if (!this.aggro) { this.vx = this.face * 50; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; break; }
        if (ad > 6) this.face = sgn(dx);
        this.vx = safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 150 : 0;
        if (ad < 240 && Math.abs(p.cy - this.cy) < 90 && this.cd <= 0) { this.state = 'frenzy'; this.st = 1.7; this.say(FLAGELLANT_BARKS, 0.5); Sfx.chain(); }
    }
  }
  hurt(d, kx, ky, src) { super.hurt(this.state === 'spent' ? d * 1.5 : d, kx, ky, src); }
  gibs() { blood(this.cx, this.cy, 24, 0); gib(this.cx, this.y, 'swanhead', { vy: -700 }); for (let i = 0; i < 3; i++) gib(this.cx, this.cy, 'chunk', { col: i ? '#c8b8a8' : '#4a4a52' }); }
}
class Banshee extends Enemy {
  constructor(x, y) { super(x, y, 34, 50, 5); this.type = 'banshee'; this.grav = false; this.score = 300; this.homeX = x; this.homeY = y - 120; this.state = 'haunt'; this.st = rand(1.6, 2.4); this.cd = rand(0.8, 1.6); this.knockMul = 0.5; this.bloodCol = '#7a4aa0'; this.vis = 1; this.y = y - 140; }
  get intangible() { return this.state === 'fade'; }
  hurt(d, kx, ky, src) { if (this.intangible) return; super.hurt(d, kx, ky, src); }
  ai(dt) {
    const p = G.player, d = dist(this.cx, this.cy, p.cx, p.cy);
    if (!this.aggro && !p.dead && d < 620) { this.aggro = true; this.say(BANSHEE_BARKS, 0.7); Sfx.hiss(); }
    if (p.dead) this.aggro = false;
    this.vis = approach(this.vis, this.state === 'fade' ? 0.12 : 1, dt * 4);
    if (this.knockT > 0) { this.vx = approach(this.vx, 0, 900 * dt); this.vy = approach(this.vy, 0, 900 * dt); return; }
    let tx = this.homeX + Math.sin(this.t * 0.6) * 90, ty = this.homeY + Math.sin(this.t * 1.7) * 18;
    if (this.aggro) { const side = Math.sin(this.t * 0.4 + this.id) > 0 ? 1 : -1; tx = p.cx + side * 240; ty = Math.max(40, p.y - 120 + Math.sin(this.t * 2) * 30); }
    this.face = sgn(p.cx - this.cx) || this.face;
    const sp = this.state === 'fade' ? 340 : this.state === 'shriek' ? 40 : 170;
    this.vx = approach(this.vx, clamp((tx - this.cx) * 2, -sp, sp), 600 * dt);
    this.vy = approach(this.vy, clamp((ty - this.cy) * 2, -sp, sp), 600 * dt);
    this.st -= dt;
    if (this.state === 'haunt') {
      this.cd -= dt;
      if (this.aggro && this.cd <= 0 && d < 520) { this.state = 'shriek'; this.st = 0.7; this.fired = false; }
      else if (this.st <= 0) { this.state = 'fade'; this.st = 1.4; Sfx.hiss(); }
    } else if (this.state === 'shriek') {
      if (!this.fired && this.st < 0.25) { this.fired = true; G.eshots.push(new EShot('ring', this.cx, this.cy, 0, 0, { life: 0.9, life0: 0.9, rad: 16 })); Sfx.roar(); G.addShake(2); }
      if (this.st <= 0) { this.state = 'haunt'; this.st = rand(1.6, 2.4); this.cd = rand(1.8, 2.6); }
    } else if (this.state === 'fade' && this.st <= 0) { this.state = 'haunt'; this.st = rand(1.8, 2.6); sparks(this.cx, this.cy, 10, '#c890ff', 260); }
  }
  gibs() { for (let i = 0; i < 18; i++) P({ kind: 'smoke', x: this.cx + rand(-20, 20), y: this.cy + rand(-20, 20), vx: rand(-80, 80), vy: rand(-120, 0), life: rand(0.6, 1.2), size: rand(10, 20), drag: 1, col: 'rgba(150,100,220,' }); sparks(this.cx, this.cy, 16, '#c890ff', 400); gib(this.cx, this.y, 'stone', { col: '#e8e0d0', size: 8 }); Sfx.hiss(); }
}

// ---------- art ----------
function drawBomber(ctx, e) {
  const f = e.face, t = e.t, thr = e.throwT > 0;
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const walk = Math.abs(e.vx) > 15 && e.onGround, ph = t * 12, fo = walk ? Math.sin(ph) * 6 : 0;
  line(ctx, [[-5, -20], [-6 + fo, 0]], 6, '#3a2a20', e.id + 1, 0.3); line(ctx, [[5, -20], [6 - fo, 0]], 6, '#3a2a20', e.id + 2, 0.3);
  cel(ctx, [[-9 + fo, -4], [-1 + fo, -4], [0 + fo, 1], [-11 + fo, 1]], '#1e1614', '#0e0a08', { seed: e.id + 3, lw: 2 });
  // fuel tank on the back with a pilot flame
  cel(ctx, [[-22, -50], [-10, -52], [-8, -22], [-20, -20]], '#7a3a1a', '#3a1a0a', { seed: e.id + 4, lw: 2.4 });
  line(ctx, [[-21, -42], [-9, -43]], 2, colr(C.brass), e.id + 5, 0.2);
  // leather coat + apron
  cel(ctx, [[-14, -52], [12, -54], [16, -18], [-16, -16]], '#5a3a24', '#2e1c10', { seed: e.id + 6 });
  cel(ctx, [[-6, -44], [10, -46], [12, -14], [-8, -12]], '#8a6a4a', '#5a4028', { seed: e.id + 7, lw: 2.2 });
  // bandolier of fire-flasks
  line(ctx, [[-12, -50], [12, -24]], 3.4, '#2a1a10', e.id + 8, 0.2);
  for (let i = 0; i < 3; i++) { const bx = -6 + i * 7, by = -44 + i * 7; cel(ctx, [[bx - 2.5, by - 4], [bx + 2.5, by - 4], [bx + 3, by + 4], [bx - 3, by + 4]], '#c0501a', '#7a2a08', { seed: e.id + 9 + i, lw: 1.6, j: 0.1 }); }
  // arm: winds up then hurls
  const aa = thr ? -2.4 + (1 - e.throwT / 0.35) * 3 : -0.4 + Math.sin(t * 3) * 0.1;
  ctx.save(); ctx.translate(6, -46); ctx.rotate(aa);
  limb(ctx, [[0, 0], [10, 2], [20, 0]], 6, '#5a3a24', e.id + 12);
  if (!thr || e.throwT > 0.22) { cel(ctx, [[18, -5], [26, -5], [27, 6], [17, 6]], '#c0501a', '#7a2a08', { seed: e.id + 13, lw: 2 }); fireGlow(ctx, 22, -9, 5, t); }
  ctx.restore();
  // neck and gas-masked head
  const np = [[2, -52], [8, -60], [4, -68], [10, -76]];
  limb(ctx, np, 7, C.white, e.id + 14);
  const hx = np[3][0], hy = np[3][1];
  cel(ctx, ePts(hx, hy, 10, 8.5, 9), '#4a4a52', '#26262c', { seed: e.id + 15, smooth: true });
  for (const gx of [hx + 2, hx - 6]) { circ(ctx, gx, hy - 2, 4, colr(C.brass), 1.6); circ(ctx, gx, hy - 2, 2.4, '#ff8a2a', 0); }
  cel(ctx, [[hx + 6, hy + 1], [hx + 15, hy + 3], [hx + 15, hy + 9], [hx + 6, hy + 8]], '#3a3a40', '#1a1a1e', { seed: e.id + 16, lw: 2 }); // respirator
  for (let k = 0; k < 2; k++) line(ctx, [[hx + 15, hy + 4 + k * 3], [hx + 17, hy + 4 + k * 3]], 1.4, INK, e.id + 17 + k, 0);
  cel(ctx, [[hx - 11, hy - 3], [hx - 8, hy - 11], [hx + 4, hy - 13], [hx + 9, hy - 7]], '#5a3a24', '#2e1c10', { seed: e.id + 19, lw: 2.2 }); // leather cap
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 30, t);
}
function flailChain(ctx, x0, y0, x1, y1, sag, col) { // a fine chain: a thin dark line beaded with links
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = colr(col); ctx.stroke();
  for (let i = 1; i < 6; i++) { const u = i / 6, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1; circ(ctx, x, y, 1.6, colr(col), 1); }
}
function fireGlow(ctx, x, y, s, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const k = 1 + Math.sin(t * 30) * 0.2;
  circ(ctx, x, y - 2 * k, s * 1.4 * k, 'rgba(255,120,30,0.55)', 0); circ(ctx, x, y - 1, s * 0.8, 'rgba(255,230,120,0.9)', 0);
  ctx.restore();
}
function drawFlagellant(ctx, e) {
  const f = e.face, t = e.t, fz = e.state === 'frenzy', spent = e.state === 'spent';
  ctx.save(); ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  const run = Math.abs(e.vx) > 30 && e.onGround, ph = t * (fz ? 20 : 12), fo = run ? Math.sin(ph) * 7 : 0;
  if (spent) ctx.translate(0, 12);
  line(ctx, [[-4, -20], [spent ? -12 : -6 + fo, spent ? -6 : 0]], 5, '#b8a898', e.id + 1, 0.3); line(ctx, [[4, -20], [spent ? 10 : 6 - fo, spent ? -2 : 0]], 5, '#b8a898', e.id + 2, 0.3);
  ctx.rotate(spent ? 0.5 : fz ? 0.12 : 0.05);
  cel(ctx, [[-11, -24], [11, -24], [13, -8], [-13, -8]], '#3a2a24', '#1a120e', { seed: e.id + 3, lw: 2.4 }); // loincloth
  line(ctx, [[-12, -22], [12, -22]], 3, '#5a5a62', e.id + 4, 0.1); // iron belt
  // gaunt bare torso, scourged
  cel(ctx, [[-11, -50], [10, -52], [12, -24], [-11, -24]], '#d8c8b8', '#9a8878', { seed: e.id + 5 });
  for (let i = 0; i < 4; i++) line(ctx, [[-9, -46 + i * 6], [7, -42 + i * 6]], 1.6, colr('#9a1a12'), e.id + 6 + i, 0.5);
  for (let i = 0; i < 3; i++) line(ctx, [[-6, -38 + i * 4], [6, -38 + i * 4]], 1, '#9a8878', e.id + 10 + i, 0.2); // ribs
  // spiked iron collar
  line(ctx, [[-10, -51], [10, -53]], 4, '#4a4a52', e.id + 13, 0.1);
  for (let i = 0; i < 4; i++) shp(ctx, [[-8 + i * 5, -52], [-6 + i * 5, -52], [-7 + i * 5, -58]], '#8a8f98', { seed: e.id + 14 + i, lw: 1.2, j: 0.1 });
  // neck and iron penitent's mask
  const np = [[0, -52], [5, -60], [2, -68], [8, -76]];
  limb(ctx, np, 7, '#e8e0d4', e.id + 18);
  const hx = np[3][0], hy = np[3][1];
  cel(ctx, [[hx - 10, hy + 6], [hx - 10, hy - 10], [hx + 10, hy - 12], [hx + 12, hy + 6]], '#5a5a62', '#2a2a30', { seed: e.id + 19, lw: 2.4 });
  line(ctx, [[hx - 2, hy - 4], [hx + 10, hy - 5]], 2.4, INK, e.id + 20, 0.1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; circ(ctx, hx + 6, hy - 4.5, 2.4, fz ? '#ff3a1a' : '#ff8a5a', 0); ctx.restore();
  for (let i = 0; i < 3; i++) circ(ctx, hx - 6, hy - 8 + i * 6, 1.2, '#8a8f98', 0); // rivets
  cel(ctx, [[hx + 10, hy], [hx + 20, hy + 2], [hx + 10, hy + 5]], '#d8451d', '#8e2a10', { seed: e.id + 21, lw: 1.8, j: 0.2 }); // beak poking out
  // candle on the head, dripping wax
  cel(ctx, [[hx - 3, hy - 12], [hx + 3, hy - 12], [hx + 3, hy - 22], [hx - 3, hy - 22]], '#f0e6c8', '#b9a888', { seed: e.id + 22, lw: 1.6 });
  fireGlow(ctx, hx, hy - 26, 3, t);
  // two scourges: lazy swing at rest, a whirling blur in frenzy
  for (const [ax, k] of [[-6, 0], [6, Math.PI]]) {
    const a = (spent ? -2.4 + Math.sin(t * 9) * 0.8 : e.spin) + k, L = fz ? 34 : 26;
    const bx = ax + Math.cos(a) * L, by = -42 + Math.sin(a) * L;
    if (fz) { ctx.save(); ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(ax, -42, L, a - 1.2, a); ctx.lineWidth = 6; ctx.strokeStyle = '#c8c8d0'; ctx.stroke(); ctx.restore(); }
    flailChain(ctx, ax, -42, bx, by, fz ? 0 : 6, '#8a8f98');
    star(ctx, bx, by, 7, 4, 7, a, colr('#7a7a82')); circ(ctx, bx, by, 4, '#a8aab0', 1.6);
  }
  ART.flash = false;
  ctx.restore();
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 30, t);
}
function drawBanshee(ctx, e) {
  const f = e.face, t = e.t, sh = e.state === 'shriek';
  ctx.save(); ctx.globalAlpha = e.vis;
  ctx.translate(e.cx, e.y + e.h); ctx.scale(f, 1);
  ART.flash = e.flash > 0;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -28, 60, 'rgba(150,90,230,0.35)'); ctx.restore();
  // trailing tattered shroud
  // tapering, tattered shroud that dissolves into smoke
  const pts = [[-14, -50], [12, -52], [20, -30], [16, -8]];
  for (let i = 0; i <= 6; i++) { const u = i / 6, x = 16 - u * 32 - Math.sin(t * 3) * 4 * u, y = (i % 2 ? 2 : 22 - Math.abs(u - 0.5) * 18) + Math.sin(t * 7 + i * 1.7) * 5; pts.push([x - 8 * u * u, y]); }
  pts.push([-20, -14], [-20, -34]);
  gfill(ctx, pts, ['rgba(170,130,230,0.95)', 'rgba(90,50,150,0.9)', 'rgba(40,16,70,0.35)'], 0, -50, 0, 24, { seed: e.id + 1, lw: 2.4 });
  for (let i = 0; i < 3; i++) line(ctx, [[-10 + i * 9, -30], [-12 + i * 9 + Math.sin(t * 5 + i) * 3, -8], [-14 + i * 9 + Math.sin(t * 5 + i) * 6, 12]], 1.4, 'rgba(230,200,255,0.5)', e.id + 2 + i, 0.3);
  flailChain(ctx, -12, -24, -18 + Math.sin(t * 2) * 4, 0, 4, '#8a8f98'); flailChain(ctx, 12, -26, 16 + Math.sin(t * 2.3) * 4, -2, 4, '#8a8f98');
  circ(ctx, -18 + Math.sin(t * 2) * 4, 2, 3.4, '#6b6b73', 1.6); circ(ctx, 16 + Math.sin(t * 2.3) * 4, 0, 3.4, '#6b6b73', 1.6);
  // reaching arms
  for (const s of [-1, 1]) { const a = sh ? -0.9 * s - 0.4 : 0.5 + Math.sin(t * 2 + s) * 0.3; ctx.save(); ctx.translate(s * 10, -40); ctx.rotate(a); limb(ctx, [[0, 0], [14, 4], [26, 2]], 5, '#6a4aa8', e.id + 6 + s); for (let k = 0; k < 3; k++) line(ctx, [[26, 2], [32, -2 + k * 3]], 1.4, '#e8e0d0', e.id + 8 + k, 0.1); ctx.restore(); }
  // hood + swan skull face
  const hx = 4, hy = -56;
  cel(ctx, [[hx - 16, hy + 12], [hx - 14, hy - 10], [hx - 2, hy - 20], [hx + 12, hy - 14], [hx + 16, hy + 6], [hx + 6, hy + 14]], '#4a2a7a', '#1a0a30', { seed: e.id + 12, lw: 2.6 });
  cel(ctx, ePts(hx + 2, hy, 9, 8, 9), '#e8e0d0', '#9a9080', { seed: e.id + 13, smooth: true, lw: 2.2 });
  const o = sh ? 7 : 1;
  cel(ctx, [[hx + 8, hy - 3], [hx + 22, hy - 1], [hx + 9, hy + 1]], '#e8e0d0', '#9a9080', { seed: e.id + 14, lw: 1.8, j: 0.2 });
  cel(ctx, [[hx + 8, hy + 2], [hx + 19, hy + 2 + o], [hx + 8, hy + 5]], '#d8d0c0', '#8a8070', { seed: e.id + 15, lw: 1.8, j: 0.2 });
  circ(ctx, hx + 2, hy - 2, 3.4, '#0a0410', 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; circ(ctx, hx + 2, hy - 2, 2.2, '#d8b0ff', 0); if (sh) glow(ctx, hx + 22, hy + 2, 30, 'rgba(200,150,255,0.5)'); ctx.restore();
  ART.flash = false;
  ctx.restore();
  // wisps
  if (Math.random() < 0.3 * e.vis) P({ kind: 'smoke', x: e.cx + rand(-14, 14), y: e.y + e.h + rand(-6, 6), vx: rand(-20, 20), vy: rand(10, 40), life: 0.7, size: rand(6, 11), drag: 1, col: 'rgba(140,90,210,' });
  if (e.stun > 0) stunStars(ctx, e.cx, e.y - 20, t);
}
function drawFlask(s, t) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 12);
  cel(ctx, [[-4, -2], [4, -2], [6, 8], [-6, 8]], s.owner === 'p' ? '#7ac8ff' : '#c0501a', '#6a2a08', { seed: 6100, lw: 2, j: 0.1 });
  cel(ctx, [[-2, -8], [2, -8], [2, -2], [-2, -2]], '#e8e0c8', '#a89878', { seed: 6101, lw: 1.6, j: 0.1 });
  ctx.restore();
  fireGlow(ctx, s.x, s.y - 4, 5, s.t);
}

// ---------- the Preacher's ward: a runic hex-shield, tethered to its caster ----------
function drawWard(e, t) {
  const rx = e.w * 0.9 + 10, ry = e.h * 0.62 + 10, cx = e.cx, cy = e.cy, hit = Math.max(0, (e.wardHit || 0) - G.time + 0.25) / 0.25;
  ctx.save();
  // tether from the nearest preacher's sigil
  let pr = null, bd = 260; for (const q of G.enemies) if (q.type === 'preacher' && !q.dead && dist(q.cx, q.cy, cx, cy) < bd) { bd = dist(q.cx, q.cy, cx, cy); pr = q; }
  ctx.globalCompositeOperation = 'lighter';
  if (pr) {
    const sx = pr.cx + pr.face * 30, sy = pr.y - 18, mx = (sx + cx) / 2, my = Math.min(sy, cy) - 50;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, cx, cy - ry);
    ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 60; ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(200,120,255,0.55)'; ctx.stroke(); ctx.setLineDash([]);
  }
  // soft inner fill + bright rim
  const g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.3, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, 'rgba(150,60,220,0)'); g.addColorStop(0.75, `rgba(150,60,220,${0.08 + hit * 0.2})`); g.addColorStop(1, `rgba(210,140,255,${0.32 + hit * 0.4})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
  // hex lattice clipped to the bubble, shimmering
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.clip();
  const hs = 9, a0 = 0.1 + 0.08 * Math.sin(t * 4 + e.id) + hit * 0.4;
  ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(220,170,255,${a0})`;
  ctx.beginPath();
  for (let row = -6; row <= 6; row++) for (let col = -5; col <= 5; col++) {
    const hx = cx + col * hs * 1.75 + (row & 1 ? hs * 0.87 : 0), hy = cy + row * hs * 1.5;
    for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, px = hx + Math.cos(a) * hs, py = hy + Math.sin(a) * hs; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  }
  ctx.stroke();
  // sweeping highlight band
  const sy = cy - ry + ((t * 0.8 + e.id * 0.37) % 1) * ry * 2;
  const bg = ctx.createLinearGradient(0, sy - 10, 0, sy + 10); bg.addColorStop(0, 'rgba(230,190,255,0)'); bg.addColorStop(0.5, 'rgba(230,190,255,0.35)'); bg.addColorStop(1, 'rgba(230,190,255,0)');
  ctx.fillStyle = bg; ctx.fillRect(cx - rx, sy - 10, rx * 2, 20);
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.lineWidth = 2.4 + hit * 2; ctx.strokeStyle = `rgba(230,180,255,${0.7 + hit * 0.3})`; ctx.stroke();
  // three orbiting runes
  for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * TAU / 3, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; circ(ctx, x, y, 5.5, 'rgba(120,40,180,0.8)', 0); drawSigil(ctx, x, y, 0.42, '#f0d0ff', 1.2); }
  ctx.restore();
}
