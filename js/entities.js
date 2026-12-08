'use strict';
// World state shared by everything.
const G = {
  player: null, enemies: [], shots: [], eshots: [], parts: [], decals: [], pickups: [], shrines: [], signs: [], braziers: [],
  texts: [], fx: [], arenas: [], boss: null, bossArena: null, exits: [],
  cam: { x: 0, y: 0 }, camLock: null, shakeAmt: 0, time: 0, freeze: 0, slow: 1, flash: 0, flashCol: '#fff',
  stats: { kills: 0, deaths: 0, time: 0, score: 0, bestCombo: 0 }, combo: 0, comboT: 0, checkpoint: null, bannerObj: null,
  kickX: 0, kickY: 0,
  kick(a, m) { if (typeof Opts !== 'undefined' && !Opts.d.shake) m *= 0.2; this.kickX -= Math.cos(a) * m; this.kickY -= Math.sin(a) * m; },
  addShake(a) { if (typeof Opts !== 'undefined' && !Opts.d.shake) a *= 0.15; this.shakeAmt = Math.min(26, Math.max(this.shakeAmt, a)); },
  text(x, y, s, col = '#fff', size = 26, o = {}) { this.texts.push({ x, y, s, col, size, t: 0, max: o.max || 1.1, vy: o.vy === undefined ? -60 : o.vy, rot: o.rot || rand(-0.12, 0.12), font: o.font || F_HUD }); },
  banner(title, sub, dur = 3.2) { this.bannerObj = { title, sub, t: 0, max: dur }; },
};
const KILL_WORDS = ['RIPPED!', 'TORN!', 'SPLATTERED!', 'BANISHED!', 'GIBBED!', 'BACK TO HELL!', 'RAZED!', 'BURN, DEMON!', 'UNMADE!', 'DEVOURED!'];
const SWAN_BARKS = ['HRRRAAGH!', 'Meat walks in!', 'Flesh for the pit!', 'The Warden!', 'Tear him open!', 'Skin him!'];
const PIGEON_BARKS = ['Hostile!', 'Open fire!', 'Gnnhh...', 'Spotted!', 'He looks angry...'];
const SERVO_BARKS = ['SKREEE!', 'Ssskkt!', 'Kkkrrrr...'];

// ---------- particles ----------
function P(o) {
  if (G.parts.length > 1100) G.parts.splice(0, 100);
  const p = Object.assign({ vx: 0, vy: 0, life: 1, size: 4, rot: 0, vr: 0, grav: 0, drag: 0, col: '#fff', bounce: 0, add: false, kind: 'dot', seed: (Math.random() * 1e6) | 0 }, o);
  p.max = p.life; G.parts.push(p); return p;
}
function blood(x, y, n, dir = 0, col = '#a3160e') {
  for (let i = 0; i < n; i++) P({ kind: 'blood', x, y, vx: dir * rand(80, 380) + rand(-160, 160), vy: rand(-420, -60), life: rand(0.6, 1.4), size: rand(2.5, 5.5), grav: 1500, col });
}
function feathers(x, y, n, col = '#f4efe2') {
  for (let i = 0; i < Math.ceil(n * 0.6); i++) P({ kind: 'gib', gib: 'feather', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-220, 220), vy: rand(-320, -60), life: rand(0.9, 1.7), size: rand(3, 5), rot: rand(TAU), vr: rand(-6, 6), grav: 260, drag: 2.4, col, sway: rand(TAU) });
}
function gib(x, y, type, o = {}) {
  return P(Object.assign({ kind: 'gib', gib: type, x, y, vx: rand(-300, 300), vy: rand(-620, -280), life: rand(3, 5), size: rand(4, 8), rot: rand(TAU), vr: rand(-12, 12), grav: 1700, bounce: 0.45, col: '#8e1a12' }, o));
}
function sparks(x, y, n, col = '#ffd36a', spd = 420) {
  for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.3, 1) * spd; P({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.15, 0.4), size: rand(1.5, 3), grav: 600, col, add: true }); }
}
function smoke(x, y, n, size = 14, col = 'rgba(60,50,45,') {
  for (let i = 0; i < n; i++) P({ kind: 'smoke', x: x + rand(-8, 8), y: y + rand(-8, 8), vx: rand(-50, 50), vy: rand(-90, -20), life: rand(0.6, 1.2), size: rand(size * 0.6, size), drag: 1.5, col });
}
function dust(x, y, n) {
  for (let i = 0; i < n; i++) P({ kind: 'smoke', x: x + rand(-10, 10), y: y - 3, vx: rand(-120, 120), vy: rand(-60, -10), life: rand(0.3, 0.6), size: rand(5, 10), drag: 4, col: 'rgba(120,100,80,' });
}
function fire(x, y, n, spread = 20, size = 16) {
  for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(40, 260); P({ kind: 'fire', x: x + rand(-spread, spread), y: y + rand(-spread, spread), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: rand(0.25, 0.6), size: rand(size * 0.5, size), drag: 3, add: true }); }
}
function decal(x, y, r, col = 'rgba(115,14,9,0.85)') {
  if (G.decals.length > 260) G.decals.shift();
  const pts = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, rr = r * (0.6 + Math.random() * 0.6); pts.push([x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr * 0.45]); }
  G.decals.push({ pts, col });
}
function updateParts(dt) {
  for (const p of G.parts) {
    p.life -= dt;
    if (p.kind === 'ring' || p.kind === 'light') continue;
    p.vy += p.grav * dt;
    if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
    if (p.sway !== undefined) { p.sway += dt * 4; p.x += Math.sin(p.sway) * 30 * dt; }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (p.kind === 'blood') {
      const c = tilePx(nx, ny);
      if (isSolidT(c) || c === '=') { decal(nx, Math.floor(ny / TS) * TS + (p.vy > 0 ? 2 : TS - 2), p.size * 1.4); p.life = 0; continue; }
    } else if (p.bounce && (p.kind === 'gib')) {
      if (solidPx(nx, ny) || (p.vy > 0 && tilePx(nx, ny) === '=' && !solidPx(p.x, p.y))) {
        if (solidPx(nx, p.y)) { p.vx *= -p.bounce; } else { p.vy *= -p.bounce; p.vx *= 0.7; p.vr *= 0.6; if (Math.abs(p.vy) < 60) { p.vy = 0; p.grav = 0; p.vx *= 0.8; p.vr = 0; } }
        continue;
      }
    }
    p.x = nx; p.y = ny; p.rot += p.vr * dt;
  }
  G.parts = G.parts.filter((p) => p.life > 0);
}

// ---------- the Penitent Goose ----------
class Player {
  constructor(x, y, lo = {}) { this.w = 30; this.h = 60; this.maxHp = typeof diff === 'function' ? diff().hp : 8; this.hp = this.maxHp; this.zeal = 0; this.ranged = lo.ranged || 'bolter'; this.melee = lo.melee || 'chainsword'; this.ammo = {}; for (const k in AMMO) this.ammo[k] = AMMO[k].start; this.armor = 0; this.maxArmor = 4; this.spawn(x, y); }
  owned() { const lv = typeof Game !== 'undefined' && typeof Game.level === 'number' ? Game.level : 99, c = Math.max(Save.d.cleared || 0, lv); return Object.keys(RANGED).filter((k) => RANGED[k].unlock <= c); }
  hasAmmo(w) { const a = ammoOf(w); return !a || this.ammo[a[0]] >= a[1]; }
  spend(w) { const a = ammoOf(w); if (a && !(this.rage > 0)) this.ammo[a[0]] = Math.max(0, this.ammo[a[0]] - a[1]); }
  switchTo(w) { if (w === this.ranged || !RANGED[w]) return; this.ranged = w; Save.d.ranged = w; this.charge = 0; this.spin = 0; this.shootCd = 0.18; this.swapT = 0.35; Sfx.clank(); G.text(this.cx, this.y - 40, RANGED[w].short || RANGED[w].name, '#ffd36a', 22, { max: 0.7 }); }
  cycle(d) { const o = this.owned(); if (o.length < 2) return; let i = o.indexOf(this.ranged); for (let k = 0; k < o.length; k++) { i = (i + d + o.length) % o.length; if (this.hasAmmo(o[i])) { this.switchTo(o[i]); return; } } }
  giveAmmo(type, n) { const A = AMMO[type]; if (!A) return 0; const before = this.ammo[type]; this.ammo[type] = Math.min(A.max, before + n); return this.ammo[type] - before; }
  spawn(x, y) {
    Object.assign(this, {
      x: x - this.w / 2, y: y - this.h, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, flaps: 1, glide: false, flapT: 0,
      dashT: 0, dashCd: 0, dashDir: 1, airDash: true, iframes: 1.2, heat: 0, overheat: false, shootCd: 0, coolDelay: 0,
      meleeT: 0, meleeStep: 0, meleeCd: 0, comboWin: 0, honkCd: 0, honkT: 0, rage: 0, aim: 0, anim: 0, runPhase: 0, sqx: 1, sqy: 1,
      muzzle: 0, dead: false, hurtFlash: 0, liquidT: 0, dropT: 0, dropThrough: false, jumpCut: false, stepT: 0,
      spin: 0, spinPhase: 0, charge: 0, chargeSnd: 0, flameSnd: 0, recoil: 0, mstep: null, mActive: false, mT: 0, mIdx: 0, swordA: undefined, swordExt: 0, trail: [], mQueued: false,
    });
    this.safe = { x: this.x, y: this.y }; this.dashHit = new Set(); this.meleeHit = new Set(); this.hp = this.maxHp;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  shoulder() { return { x: this.cx + this.face * 6, y: this.y + this.h - 55 }; }
  head() { return { x: this.cx + this.face * 6, y: this.y + this.h - 84 }; }
  update(dt) {
    const I = Input;
    this.anim += dt;
    const ax = I.axisX();
    const sh = this.shoulder(), pa = I.padAim();
    if (!I.mouseActive && pa === null && ax && !this.mActive && this.dashT <= 0) this.face = sgn(ax);
    if (pa !== null) this.aim = pa;
    else if (I.mouseActive) this.aim = Math.atan2(I.my + G.cam.y - sh.y, I.mx + G.cam.x - sh.x);
    else {
      let dx = this.face, dy = 0;
      if (I.down('up')) { dy = -1; if (!ax) dx = this.face * 0.15; }
      else if (I.down('down') && !this.onGround) { dy = 1; if (!ax) dx = this.face * 0.15; }
      this.aim = Math.atan2(dy, dx);
    }
    if (!this.mActive && this.dashT <= 0) { const c = Math.cos(this.aim); if (Math.abs(c) > 0.08) this.face = c > 0 ? 1 : -1; }

    const rageMul = this.rage > 0 ? 1.15 : 1;
    this.inLiquid = tilePx(this.cx, this.y + this.h - 6) === '~';
    const liq = this.inLiquid ? 0.55 : 1;
    if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.dashDir * 980; this.vy = 0;
      this.sqx = 1.3; this.sqy = 0.82; this.ghostT = (this.ghostT || 0) - dt;
      if (this.ghostT <= 0) { this.ghostT = 0.025; P({ kind: 'ghost', x: this.cx, y: this.y + this.h, face: this.face, life: 0.28, snap: { aim: this.aim, n: this.ghostN = (this.ghostN || 0) + 1 } }); }
      for (let k = 0; k < 2; k++) P({ kind: 'streak', x: this.cx - this.dashDir * rand(10, 40), y: this.y + rand(4, this.h - 4), vx: -this.dashDir * rand(200, 500), vy: 0, life: rand(0.12, 0.22), size: rand(40, 110), col: Math.random() < 0.5 ? '#ffe9a8' : '#ffffff', add: true });
      if (Math.random() < 0.35) feathers(this.cx - this.dashDir * 16, this.y + rand(10, 40), 1);
      if (this.onGround && Math.random() < 0.5) dust(this.cx - this.dashDir * 14, this.y + this.h, 1);
      if (this.dashT <= 0) { dust(this.cx, this.y + this.h, 6); P({ kind: 'ring', x: this.cx + this.dashDir * 20, y: this.cy, life: 0.18, size: 34, col: '#ffe9a8' }); }
      for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !this.dashHit.has(e.id) && overlap(this, e)) {
        this.dashHit.add(e.id); e.hurt(2 * (this.rage > 0 ? 2 : 1), this.dashDir * 600, -300, 'dash'); e.stunned(0.6); G.freeze = 0.04; G.addShake(5);
      }
    } else {
      this.vx = approach(this.vx, ax * 360 * rageMul * liq, (this.onGround ? 3200 : 2000) * dt);
      this.vy += 2300 * dt;
      this.glide = false; // no gliding: the Warden double-jumps instead
      this.vy = Math.min(this.vy, this.inLiquid ? 240 : 950);
    }
    // jumping, flapping, dropping through girders
    if (this.onGround) { this.coyote = 0.1; this.flaps = 1; this.airDash = true; } else this.coyote -= dt;
    if (I.hit('jump')) this.jumpBuf = 0.13; else this.jumpBuf -= dt;
    if (this.jumpBuf > 0 && this.dashT <= 0) {
      if (I.down('down') && this.onGround && this.onGirder()) { this.dropT = 0.22; this.jumpBuf = 0; this.y += 2; }
      else if (this.coyote > 0) {
        this.vy = this.inLiquid ? -700 : -820; this.coyote = 0; this.jumpBuf = 0; this.jumpCut = true; this.jumpT = 0; this.sqx = 0.72; this.sqy = 1.32;
        Sfx.jump(); dust(this.cx, this.y + this.h, 6);
      } else if (this.flaps > 0) {
        this.flaps--; this.vy = -760; this.jumpBuf = 0; this.jumpCut = true; this.jumpT = 0; this.flapT = 0.32; this.djump = 0.3; P({ kind: 'ring', x: this.cx, y: this.y + this.h, life: 0.25, size: 40, col: '#ff9a4a' }); fire(this.cx, this.y + this.h, 6, 8, 10);
        Sfx.flap(); feathers(this.cx - this.face * 10, this.y + 14, 6);
      }
    }
    this.jumpT = (this.jumpT || 0) + dt;
    if (this.jumpCut && this.jumpT > 0.1 && !I.down('jump') && this.vy < -300) { this.vy *= 0.5; this.jumpCut = false; }
    if (this.vy >= 0) this.jumpCut = false;
    this.flapT = Math.max(0, this.flapT - dt); this.djump = Math.max(0, (this.djump || 0) - dt);
    this.dropT -= dt; this.dropThrough = this.dropT > 0;
    // dash
    this.dashCd -= dt;
    if (false && I.hit('dash') && this.dashCd <= 0 && (this.onGround || this.airDash)) { // no dashing in HELLWARD
      if (!this.onGround) this.airDash = false;
      this.dashT = 0.19; this.dashCd = 0.5; this.dashDir = ax ? sgn(ax) : this.face; this.face = this.dashDir; this.dashHit.clear();
      Sfx.dash(); G.addShake(4); dust(this.cx, this.y + this.h, 8); this.ghostT = 0;
      P({ kind: 'ring', x: this.cx - this.dashDir * 10, y: this.cy, life: 0.25, size: 60, col: '#ffe9a8' });
      P({ kind: 'light', x: this.cx, y: this.cy, life: 0.2, size: 140, col: 'rgba(255,215,120,0.7)' });
      for (let k = 0; k < 10; k++) { const a = Math.PI * (this.dashDir > 0 ? 1 : 0) + rand(-0.7, 0.7); P({ kind: 'spark', x: this.cx, y: this.cy + rand(-14, 14), vx: Math.cos(a) * rand(300, 600), vy: Math.sin(a) * rand(300, 600), life: rand(0.15, 0.3), size: 2.5, col: '#ffe27a', add: true }); }
    }
    // ---- ranged ----
    this.shootCd -= dt; this.boltT = Math.max(0, (this.boltT || 0) - dt); this.coolDelay -= dt; this.muzzle -= dt; this.recoil = Math.max(0, this.recoil - dt * 7);
    const cool = this.overheat ? 0.6 : this.coolDelay <= 0 ? 1.0 : 0.12;
    this.heat = Math.max(0, this.heat - cool * dt);
    if (this.overheat && this.heat <= 0.2) this.overheat = false;
    this.swapT = Math.max(0, (this.swapT || 0) - dt);
    { const o = this.owned(); for (let k = 0; k < Math.min(9, o.length); k++) if (I.hits.has('Digit' + (k + 1))) this.switchTo(o[k]); }
    if (I.hit('swap') || I.wheel > 0) this.cycle(1); if (I.wheel < 0) this.cycle(-1); I.wheel = 0;
    const W = this.ranged, dry = !this.hasAmmo(W);
    if (dry && (I.hit('shoot') || (I.down('shoot') && this.swapT <= 0))) { Sfx.click(); G.text(this.cx, this.y - 40, 'NO ' + AMMO[ammoOf(W)[0]].name, '#ff6a4a', 22, { max: 0.8 }); this.cycle(1); }
    const trig = I.down('shoot') && !this.mActive && !dry && this.swapT <= 0;
    if (W === 'lance') {
      if (trig && !this.overheat) {
        this.charge = Math.min(1, this.charge + dt / 0.85); this.coolDelay = 0.3;
        this.chargeSnd -= dt; if (this.chargeSnd <= 0) { this.chargeSnd = 0.1; Sfx.charge(this.charge); }
        if (Math.random() < this.charge) { const sh2 = this.shoulder(), a2 = this.aim; P({ kind: 'spark', x: sh2.x + Math.cos(a2) * 96 + rand(-12, 12), y: sh2.y + Math.sin(a2) * 96 + rand(-12, 12), vx: rand(-60, 60), vy: rand(-60, 60), life: 0.15, size: 2, col: '#bfe8ff', add: true }); }
      } else if (this.charge > 0) { if (this.charge > 0.12) this.fireLance(); this.charge = 0; }
    } else {
      if (W === 'gatling') { this.spin = trig && !this.overheat ? Math.min(1, this.spin + dt * 1.1) : Math.max(0, this.spin - dt * 1.4); this.spinPhase += this.spin * dt * 30; }
      if (trig && this.shootCd <= 0 && !this.overheat && (W !== 'gatling' || this.spin > 0.12)) this.fire();
    }
    // ---- melee ----
    this.comboWin -= dt;
    if (I.hit('melee') && this.dashT <= 0) {
      if (!this.mstep) this.startMelee(this.comboWin > 0 ? this.mIdx + 1 : 0);
      else this.mQueued = true;
    }
    if (this.mstep) this.updateMelee(dt);
    else this.mLean = lerp(this.mLean || 0, 0, 1 - Math.exp(-dt * 15));
    if (!this.mstep && this.swordA !== undefined) {
      const rest = MELEE[this.melee].rest;
      this.swordA += (rest - this.swordA) * (1 - Math.exp(-dt * 12)); this.swordExt *= Math.exp(-dt * 12);
      if (Math.abs(rest - this.swordA) < 0.03) this.swordA = undefined;
    }
    // HONK
    this.honkCd -= dt; this.honkT -= dt;
    if (I.hit('honk') && this.honkCd <= 0) this.honk();
    if (I.hit('holy')) this.holyHonk();
    if (this.rage > 0) { this.rage -= dt; if (Math.random() < 0.4) P({ kind: 'spark', x: this.cx + rand(-16, 16), y: this.y + rand(0, this.h), vx: 0, vy: -rand(60, 160), life: 0.5, size: 2, col: '#ffd36a', add: true }); }
    // movement + landing
    const wasAir = !this.onGround, vyBefore = this.vy;
    moveBody(this, dt);
    if (this.onGround && wasAir && vyBefore > 300) { this.sqx = 1.28; this.sqy = 0.76; Sfx.land(); dust(this.cx, this.y + this.h, 6); }
    this.sqx = lerp(this.sqx, 1, 1 - Math.exp(-dt * 12)); this.sqy = lerp(this.sqy, 1, 1 - Math.exp(-dt * 12));
    if (this.onGround) {
      this.runPhase += Math.abs(this.vx) * dt * 0.045;
      if (Math.abs(this.vx) > 60) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.26; Sfx.step(); } }
      const fl = tileAt(Math.floor((this.x + 2) / TS), Math.floor((this.y + this.h + 2) / TS)), fr = tileAt(Math.floor((this.x + this.w - 2) / TS), Math.floor((this.y + this.h + 2) / TS));
      if (!this.inLiquid && fl === '#' && fr === '#') this.safe = { x: this.x, y: this.y };
    }
    this.iframes -= dt; this.hurtFlash -= dt; this.mercyT = (this.mercyT || 0) - dt; this.pipeGlow = Math.max(0, (this.pipeGlow || 0) - dt);
    // hazards
    if (this.inLiquid) {
      this.liquidT -= dt;
      if (Math.random() < 0.3) P({ kind: 'smoke', x: this.cx + rand(-14, 14), y: this.y + this.h - 10, vx: 0, vy: -50, life: 0.6, size: 7, col: 'rgba(140,200,60,' });
      if (this.liquidT <= 0) { this.liquidT = 0.6; this.hurt(1, this.cx, false); }
    } else this.liquidT = 0;
    if (this.touchSpikes()) {
      if (this.iframes <= 0) this.hurt(2, this.cx, false);
      if (!this.dead) { this.x = this.safe.x; this.y = this.safe.y; this.vx = this.vy = 0; this.iframes = Math.max(this.iframes, 0.8); }
    }
    if (this.y < -60) { this.y = -60; this.vy = Math.max(this.vy, 0); }
  }
  onGirder() { const ty = Math.floor((this.y + this.h + 2) / TS); return tileAt(Math.floor(this.cx / TS), ty) === '='; }
  touchSpikes() {
    const ty = Math.floor((this.y + this.h - 4) / TS);
    for (let tx = Math.floor((this.x + 4) / TS); tx <= Math.floor((this.x + this.w - 4) / TS); tx++)
      if (tileAt(tx, ty) === '^' && this.y + this.h > ty * TS + 22) return true;
    return false;
  }
  fire() {
    const rage = this.rage > 0, W = this.ranged, sh = this.shoulder();
    if (!(W === 'gatling' && upLevel(W) >= 3 && this.spin > 0.9 && (this.altShot = !this.altShot))) this.spend(W);
    const spec = { twin: [0.95, 0], siege: [0.85, 0], bolter: [0.32, 0], pistols: [0.085, 0.04], scatter: [0.55, 0.2], flamer: [0.035, 0.02], mortar: [0.7, 0.26], arbalest: [0.62, 0.24], gatling: [lerp(0.13, 0.036, this.spin), 0.013], tesla: [0.24, 0.12], swarm: [0.6, 0.22], saw: [0.42, 0.16], melta: [0.7, 0.3], storm: [0.32, 0.12], inferno: [0.42, 0.2], exitus: [0.9, 0.3], grav: [0.85, 0.3], volkite: [0.42, 0.17], plasma: [0.11, 0], organ: [0.095, 0.03], bell: [0.8, 0.22] }[W];
    const up = upLevel(W), perk = up >= 3, um = 1 + 0.2 * Math.min(up, 2);
    this.shootCd = spec[0] * (rage ? 0.55 : 1) * (1 - 0.05 * Math.min(up, 2));
    this.heat = 0; // no heat in HELLWARD: ammo is the limit
    this.coolDelay = 0.35;
    if (this.heat >= 1) { this.heat = 1; this.overheat = true; Sfx.overheat(); G.text(this.cx, this.y - 30, 'OVERHEAT!', '#ff8a3a', 24); smoke(this.cx, this.y, 6); }
    const a = this.aim, dm = (rage ? 1.5 : 1) * um;
    let mx = sh.x + Math.cos(a) * 82, my = sh.y + Math.sin(a) * 82;
    if (!los(sh.x, sh.y, mx, my)) { mx = sh.x; my = sh.y; }
    const flash = (size, n = 1) => { P({ kind: 'flash', x: mx, y: my, a, life: 0.06, size, add: true }); smoke(mx + Math.cos(a) * 10, my + Math.sin(a) * 10, n, 9, 'rgba(130,120,110,'); };
    const shell = () => P({ kind: 'gib', gib: 'shell', x: sh.x, y: sh.y, vx: -this.face * rand(80, 180), vy: rand(-320, -200), life: 1.2, rot: 0, vr: rand(-20, 20), grav: 1500, bounce: 0.4 });
    switch (W) {
      case 'scatter':
        for (let i = 0; i < 7; i++) G.shots.push(new Shot('pellet', mx, my, a + rand(-0.26, 0.26), { speed: rand(950, 1300), dmg: 1.3 * dm, burn: perk ? 1.6 : 0 }));
        this.vx -= Math.cos(a) * 300; if (!this.onGround) this.vy -= Math.sin(a) * 260;
        this.muzzle = 0.08; this.recoil = 1; Sfx.blunder(); G.addShake(7); G.kick(a, 18); flash(95, 4); smoke(mx, my, 5, 14); shell(); shell();
        break;
      case 'flamer':
        G.shots.push(new Shot('flame', mx, my, a + rand(-0.1, 0.1), perk ? { speed: rand(760, 920), dmg: 0.45 * dm, life: 0.72, burn: 4.4 } : { speed: rand(700, 860), dmg: 0.45 * dm }));
        this.recoil = 0.15; G.kick(a, 1.2); this.flameSnd -= 0.035; if (this.flameSnd <= 0) { this.flameSnd = 0.1; Sfx.flame(); }
        break;
      case 'rocket':
        G.shots.push(new Shot('rocket', mx, my, a, { dmg: 3 * dm }));
        this.vx -= Math.cos(a) * 140; this.muzzle = 0.1; this.recoil = 1; Sfx.rocket(); G.addShake(4);
        smoke(sh.x - Math.cos(a) * 34, sh.y - Math.sin(a) * 34, 6, 14);
        break;
      case 'pistols': {
        this.alt = !this.alt; const off = this.alt ? -5 : 5;
        const px = mx + Math.cos(a + Math.PI / 2) * off, py = my + Math.sin(a + Math.PI / 2) * off;
        G.shots.push(new Shot('slug', px, py, a + rand(-0.04, 0.04), perk ? { dmg: 1.25 * dm, speed: 1500, pierce: true, maxHits: 2 } : { dmg: 1.25 * dm, speed: 1500 }));
        this.vx -= Math.cos(a) * 20; this.muzzle = 0.05; this.recoil = 0.45; Sfx.pistol(); G.addShake(1.6); G.kick(a, 4);
        P({ kind: 'flash', x: px, y: py, a, life: 0.05, size: 40, add: true }); shell();
        break;
      }
      case 'mortar':
        G.shots.push(new Shot('grenade', mx, my, a - 0.18, { dm: 7 * dm, cluster: perk }));
        this.vx -= Math.cos(a) * 90; this.muzzle = 0.09; this.recoil = 1; Sfx.mortar(); G.addShake(4); G.kick(a, 10); flash(70, 3);
        break;
      case 'arbalest':
        G.shots.push(new Shot('stake', mx, my, a, { dmg: 6 * dm, boom: perk }));
        this.vx -= Math.cos(a) * 120; this.muzzle = 0.05; this.recoil = 1; Sfx.arbalest(); G.addShake(5); G.kick(a, 14);
        break;
      case 'tesla':
        fireTesla(this, mx, my, a, perk ? 5 : 3, 2.4 * dm);
        this.muzzle = 0.05; this.recoil = 0.5; Sfx.zap(0.5); G.addShake(2.5); G.kick(a, 5);
        P({ kind: 'light', x: mx, y: my, life: 0.1, size: 160, col: 'rgba(150,210,255,0.8)' });
        break;
      case 'twin':
        for (let i = 0; i < 14; i++) G.shots.push(new Shot('pellet', mx, my, a + rand(-0.34, 0.34), { speed: rand(950, 1350), dmg: 1.45 * dm, pierce: perk && i % 3 === 0 }));
        this.vx -= Math.cos(a) * 520; if (!this.onGround) this.vy -= Math.sin(a) * 420;
        this.muzzle = 0.1; this.recoil = 1.3; Sfx.blunder(); Sfx.blunder(); G.addShake(11); G.kick(a, 26); flash(130, 6); smoke(mx, my, 8, 16); shell(); shell();
        break;
      case 'siege': {
        const r = new Shot('rocket', mx, my, a, { speed: 980 }); r.dmgMul = dm; r.split = perk; G.shots.push(r);
        this.vx -= Math.cos(a) * 160; this.muzzle = 0.12; this.recoil = 1.1; Sfx.rocket(); G.addShake(6); G.kick(a, 14); flash(90, 6); smoke(mx, my, 6, 14);
        break;
      }
      case 'swarm': {
        const n = perk ? 5 : 3;
        for (let i = 0; i < n; i++) G.shots.push(new Shot('micro', mx, my, a + (i - (n - 1) / 2) * 0.28 + rand(-0.05, 0.05), { dmg: 1.6 * dm, speed: rand(320, 420) }));
        this.vx -= Math.cos(a) * 80; this.muzzle = 0.08; this.recoil = 0.8; Sfx.rocket(); G.addShake(3); G.kick(a, 7); flash(60, 4);
        break;
      }
      case 'saw':
        G.shots.push(new Shot('saw', mx, my, a, { dmg: 2.5 * dm, bounces: perk ? 6 : 3 }));
        this.vx -= Math.cos(a) * 60; this.muzzle = 0.05; this.recoil = 0.7; Sfx.sawShot(); G.addShake(2.5); G.kick(a, 6);
        break;
      case 'melta':
        fireMelta(this, a, 9 * dm, perk ? 640 : 330);
        this.vx -= Math.cos(a) * 160; this.muzzle = 0.12; this.recoil = 1; Sfx.flame(); Sfx.zap(0.7); G.addShake(7); G.kick(a, 16);
        break;
      case 'plasma':
        { const s = new Shot('plasma', mx, my, a + rand(-0.03, 0.03), { dmg: 1.35 * dm, dm, speed: 1250, r: 9 }); s.arc = perk; s.small = true; G.shots.push(s); }
        this.muzzle = 0.06; this.recoil = 0.4; Sfx.zap(0.35); G.addShake(1.5); G.kick(a, 4);
        P({ kind: 'light', x: mx, y: my, life: 0.15, size: 260, col: 'rgba(120,200,255,0.9)' });
        break;
      case 'organ': {
        // one pipe at a time, rippling down the rank from top to bottom, then back to the top
        const n = 5, k = this.organI = ((this.organI || 0) + 1) % n, off = (k - (n - 1) / 2) * 4.2;
        const px = mx + Math.cos(a + Math.PI / 2) * off, py = my + Math.sin(a + Math.PI / 2) * off;
        const chord = perk && k === n - 1;
        G.shots.push(new Shot('bolt', px, py, a + rand(-0.03, 0.03), chord ? { dmg: 3 * dm, splash: true, speed: 1450 } : { dmg: 1.45 * dm, speed: 1400 }));
        this.vx -= Math.cos(a) * 22; this.muzzle = 0.05; this.pipeGlow = 0.09; this.recoil = 0.35; G.addShake(chord ? 3 : 1.4); G.kick(a, chord ? 7 : 3);
        if (k === 0 || chord) Sfx.bell(); Sfx.shot();
        P({ kind: 'flash', x: px, y: py, a, life: 0.05, size: chord ? 56 : 36, add: true }); if (k % 2) shell();
        break;
      }
      case 'bell': {
        const toll = () => { G.shots.push(new Shot('toll', mx, my, a, { dmg: 3 * dm })); Sfx.bell(); G.addShake(6); P({ kind: 'ring', x: mx, y: my, life: 0.35, size: 90, col: '#ffe2a0' }); };
        toll(); if (perk) setTimeout(toll, 160);
        this.vx -= Math.cos(a) * 200; this.muzzle = 0.1; this.recoil = 1; G.kick(a, 16);
        break;
      }
      case 'storm': {
        const n = perk ? 3 : 2;
        for (let k = 0; k < n; k++) setTimeout(() => { if (G.player !== this || this.dead) return; const sh = this.shoulder(), aa = this.aim + rand(-0.04, 0.04), off = k % 2 ? -4 : 4; const bx = sh.x + Math.cos(aa) * 82 + Math.cos(aa + Math.PI / 2) * off, by = sh.y + Math.sin(aa) * 82 + Math.sin(aa + Math.PI / 2) * off; G.shots.push(new Shot('bolt', bx, by, aa, { dmg: 2 * dm })); this.muzzle = 0.06; this.recoil = 0.7; Sfx.shot(); G.kick(aa, 6); shell(); P({ kind: 'flash', x: bx, y: by, a: aa, life: 0.05, size: 56, add: true }); }, k * 60);
        this.vx -= Math.cos(a) * 60; G.addShake(3);
        break;
      }
      case 'inferno':
        fireMelta(this, a, 7 * dm, perk ? 420 : 210);
        this.vx -= Math.cos(a) * 90; this.muzzle = 0.1; this.recoil = 0.8; Sfx.flame(); Sfx.zap(0.5); G.addShake(4); G.kick(a, 10);
        break;
      case 'grav':
        G.shots.push(new Shot('grav', mx, my, a, { crush: 9 * dm, big: perk }));
        this.vx -= Math.cos(a) * 120; this.muzzle = 0.1; this.recoil = 1; Sfx.zap(0.6); Sfx.whirr(); G.addShake(4); G.kick(a, 12);
        P({ kind: 'ring', x: mx, y: my, life: 0.2, size: 40, col: '#b8a0ff' });
        break;
      case 'volkite':
        fireVolkite(this, a, 3.4 * dm, perk);
        this.vx -= Math.cos(a) * 50; this.muzzle = 0.08; this.recoil = 0.6; Sfx.zap(0.4); Sfx.flame(); G.addShake(2.5); G.kick(a, 6);
        break;
      case 'exitus':
        fireSnipe(this, a, 9 * dm, perk);
        this.vx -= Math.cos(a) * 200; this.muzzle = 0.12; this.recoil = 1; this.boltT = 0.9; Sfx.snipe(); G.addShake(6); G.kick(a, 22); flash(130, 4); smoke(mx, my, 4, 12);
        setTimeout(() => { if (G.player === this && !this.dead) { Sfx.clank(); shell(); } }, 380);
        setTimeout(() => { if (G.player === this && !this.dead) Sfx.clank(); }, 600);
        break;
      case 'gatling':
        G.shots.push(new Shot('slug', mx, my, a + rand(-0.07, 0.07), { dmg: dm }));
        this.vx -= Math.cos(a) * 12; this.muzzle = 0.04; this.recoil = 0.35; Sfx.gat(); G.addShake(1.6); G.kick(a, 3.5); flash(48); shell();
        break;
      default:
        G.shots.push(new Shot('bolt', mx, my, a + rand(-0.035, 0.035), { dmg: 2 * dm, splash: perk }));
        this.vx -= Math.cos(a) * 50; this.muzzle = 0.06; this.recoil = 0.7; Sfx.shot(); G.addShake(2.4); G.kick(a, 7); flash(62, 1); shell();
    }
    if (W !== 'flamer' && W !== 'arbalest' && W !== 'tesla' && W !== 'melta' && W !== 'plasma' && W !== 'bell') P({ kind: 'light', x: mx, y: my, life: 0.07, size: W === 'scatter' ? 220 : 140, col: 'rgba(255,200,100,0.7)' });
  }
  fireLance() {
    const pw = this.charge; this.spend('lance');
    fireBeam(this, this.aim, pw);
    this.heat = 0;
    if (this.heat >= 1) { this.heat = 1; this.overheat = true; Sfx.overheat(); }
    this.coolDelay = 0.4; this.muzzle = 0.1; this.recoil = 1; Sfx.zap(pw); G.kick(this.aim, 8 + pw * 14);
  }
  startMelee(i) {
    const W = MELEE[this.melee];
    this.mIdx = ((i % W.steps.length) + W.steps.length) % W.steps.length; this.mstep = W.steps[this.mIdx];
    this.mT = 0; this.mActive = true; this.meleeHit.clear(); this.multiT = 0; this.lunged = false; this.slammed = false; this.finalDone = false; this.mQueued = false; this.trail = [];
    const ax = Input.axisX();
    if (ax) this.face = sgn(ax); else if (Input.mouseActive && Math.cos(this.aim) * this.face < 0) this.face *= -1;
    this.mDir = sgn(this.mstep.to - this.mstep.wind) || 1;
    Sfx.swing(this.melee, this.mIdx);
  }
  relic() { return upLevel(this.melee) >= 3 ? MELEE_RELIC[this.melee] : null; }
  updateMelee(dt) {
    const s = this.mstep, W = MELEE[this.melee], mup = upLevel(this.melee), RL = this.relic();
    if (RL && RL.pull && s.spin && this.mT >= s.t0 && this.mT <= s.t1) for (const e of G.enemies) if (!e.dead && e.spawnT <= 0) { const dx = this.cx - e.cx, d = Math.abs(dx); if (d < RL.pull && d > 30 && Math.abs(e.cy - this.cy) < 140) e.x += sgn(dx) * Math.min(d - 30, 420 * dt); }
    this.mT += dt * (1 + 0.08 * Math.min(mup, 2)); const t = this.mT;
    const pose = meleePose(s, t); this.swordA = pose.a; this.swordExt = pose.ext;
    const leanT = s.spin ? 0 : s.thrust ? 0.16 : 0.13 * this.mDir;
    if (t < s.t0) { this.sqy = lerp(this.sqy, 0.9, 0.3); this.sqx = lerp(this.sqx, 1.07, 0.3); } else if (t < s.t1) { this.sqx = lerp(this.sqx, 1.1, 0.4); this.sqy = lerp(this.sqy, 0.96, 0.4); }
    this.mLean = lerp(this.mLean || 0, t >= s.t0 - 0.04 && t <= s.t1 + 0.08 ? leanT : t < s.t0 ? -leanT * 0.4 : 0, 1 - Math.exp(-dt * 25));
    if (t >= s.t0 && !this.lunged) {
      this.lunged = true;
      this.vx = this.face * (this.onGround ? s.lunge : s.lunge * 0.5) + this.vx * 0.3;
      if (!this.onGround && this.vy > 0) this.vy = -140;
      if (s.leap) { this.vy = s.leap; this.onGround = false; }
      if (this.onGround) dust(this.cx - this.face * 10, this.y + this.h, s.heavy ? 8 : 4);
      if (s.heavy) { G.addShake(3); Sfx.whoosh(true); } else Sfx.whoosh(false);
      if (s.zap) { sparks(this.cx + this.face * 40, this.cy - 10, 8, '#bfe8ff', 300); Sfx.zap(0.2); }
      const R = this.relic();
      if (R && R.onFinish && this.mIdx === W.steps.length - 1) { R.onFinish(this, s); Sfx.slash(); }
    }
    if (t >= s.t0 - 0.02 && t <= s.t1 + 0.07) { this.trail.push({ a: pose.a, ext: pose.ext, t: this.anim }); if (this.trail.length > 24) this.trail.shift(); }
    if (t >= s.t0 && t <= s.t1 + 0.03) {
      if (s.multi) {
        this.multiT -= dt;
        if (this.multiT <= 0) { this.multiT = s.multi * (RL && RL.multi ? RL.multi : 1); this.meleeHit.clear(); this.meleeHits(s, s.dmg, 30, -40, true); }
        if (Math.random() < 0.6) { const hb = this.meleeRect(s); P({ kind: 'spark', x: this.face > 0 ? hb.x + hb.w - 10 : hb.x + 10, y: hb.y + hb.h / 2 + rand(-8, 8), vx: -this.face * rand(100, 400), vy: rand(-300, 50), life: 0.2, size: 2.2, col: '#ffd36a', add: true }); }
      } else this.meleeHits(s, s.dmg, s.kx, s.ky, false);
    }
    if (s.multi && t > s.t1 && !this.finalDone) { this.finalDone = true; this.meleeHit.clear(); this.meleeHits(s, s.final, s.kx, s.ky, false); }
    if (s.slam && t >= s.t1 && !this.slammed) { this.slammed = true; this.hammerSlam(s.slam); }
    if (this.mQueued && t >= s.t1 + 0.02 && this.mIdx < W.steps.length - 1) { this.startMelee(this.mIdx + 1); return; }
    if (t >= s.dur) { this.mstep = null; this.mActive = false; this.comboWin = this.mIdx < W.steps.length - 1 ? 0.32 : 0; if (this.mQueued) { this.mQueued = false; this.startMelee(0); } }
  }
  meleeRect(s) { const [bx, by, w, h] = s.box, feet = this.y + this.h; if (s.spin) return { x: this.cx - w / 2, y: feet + by, w, h }; return { x: this.face > 0 ? this.cx + bx : this.cx - bx - w, y: feet + by, w, h }; }
  meleeHits(s, dmg, kx, ky, light) {
    const hb = this.meleeRect(s), rage = (this.rage > 0 ? 2 : 1) * (1 + 0.2 * Math.min(upLevel(this.melee), 2)), src = s.heavy ? 'heavy' : 'melee';
    let any = false;
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !this.meleeHit.has(e.id) && overlap(hb, e)) {
      this.meleeHit.add(e.id); any = true;
      if (!light && !e.cage && e.hp <= e.maxHp * 0.25 && e.hp > 0) { execute(this, e); continue; }
      e.hurt(dmg * rage, (s.spin ? sgn(e.cx - this.cx) || this.face : this.face) * kx, ky, src);
      const RL = this.relic(); if (RL && RL.onHit) RL.onHit(this, e, s, this.mIdx === MELEE[this.melee].steps.length - 1, light);
      sparks(e.cx, e.cy, light ? 3 : 9, s.heavy ? '#bfe8ff' : '#ffcf6a');
      if (!light) { const sa = (this.face > 0 ? this.swordA : Math.PI - this.swordA) + Math.PI / 2; G.fx.push({ type: 'slash', x: e.cx, y: e.cy, a: sa, len: 60 + dmg * 7, col: SMEAR_COL[this.melee], heavy: !!s.heavy, t: 0, max: 0.18 }); P({ kind: 'flash', x: e.cx, y: e.cy, a: 0, life: 0.08, size: 28 + dmg * 5, add: true, burst: true }); }
      if (!light) this.zeal = Math.min(1, this.zeal + 0.03);
      if (light && !e.dead) { e.vx = this.vx; e.knockT = 0.1; }
    }
    if (G.boss && G.boss.alive() && !this.meleeHit.has('boss') && G.boss.hitRect(hb)) {
      this.meleeHit.add('boss'); any = true; G.boss.hurt(dmg * rage * (s.heavy ? 1.2 : 1));
      sparks(hb.x + hb.w / 2, hb.y + hb.h / 2, light ? 3 : 9);
    }
    if (any) { G.kick(this.face > 0 ? Math.PI : 0, light ? 2 : s.heavy ? 14 : 7); G.freeze = Math.max(G.freeze, s.hs * (light ? 0.5 : 1)); G.addShake(light ? 1.5 : s.shake); if (light) Sfx.grind(); else Sfx.meleeHit(s.heavy); }
    for (const pr of World.props.values()) {
      const key = 'p' + pr.tx + ',' + pr.ty;
      if (!this.meleeHit.has(key) && overlap(hb, { x: pr.tx * TS, y: pr.ty * TS + pr.py, w: TS, h: TS })) { this.meleeHit.add(key); damageProp(pr, s.heavy ? 3 : 2); }
    }
    for (const sh of G.eshots) if (sh.reflectable && sh.owner !== 'p' && ptInRect(sh.x, sh.y, hb, sh.r)) {
      sh.reflect(this.aim); Sfx.parry(); G.text(sh.x, sh.y - 20, 'PARRY!', '#9fe6ff', 22); this.zeal = Math.min(1, this.zeal + 0.05); G.freeze = Math.max(G.freeze, 0.05);
    }
  }
  hammerSlam(sl0) {
    const RL = this.relic(), sl = Object.assign({}, sl0, RL && RL.slam ? { r: sl0.r * RL.slam } : {});
    const x = this.cx + this.face * 84, y = this.y + this.h, rage = this.rage > 0 ? 2 : 1;
    if (RL && RL.onSlam) RL.onSlam(this, x, y);
    const plain = sl.style === 'rend', holy = sl.style === 'holy'; // chainblades thud, the Crozius rings gold; only the hammer calls lightning
    if (!plain && !holy) G.fx.push({ type: 'lightning', x, y, t: 0, max: 0.4 });
    P({ kind: 'ring', x, y: y - 10, life: 0.35, size: sl.r, col: plain ? '#ffd0a0' : holy ? '#ffe9a0' : '#bfe8ff' });
    if (holy) P({ kind: 'ring', x, y: y - 10, life: 0.5, size: sl.r * 1.5, col: '#fff6c0' });
    P({ kind: 'light', x, y: y - 40, life: 0.3, size: plain ? 220 : 320, col: plain ? 'rgba(255,170,90,0.8)' : holy ? 'rgba(255,220,130,0.9)' : 'rgba(150,210,255,0.9)' });
    sparks(x, y - 10, 26, plain ? '#ffd36a' : holy ? '#fff2b0' : '#bfe8ff', 600); dust(x, y, 14);
    if (plain) blood(x, y - 20, 6);
    for (let i = 0; i < 6; i++) gib(x + rand(-40, 40), y - 6, 'stone', { size: rand(4, 8), life: 1.5 });
    decal(x, y + 1, 26, 'rgba(20,12,8,0.85)');
    if (plain) { Sfx.boom(1.1); Sfx.slash(); } else if (holy) { Sfx.boom(1.1); Sfx.bell(); } else Sfx.thunder(); G.addShake(15); G.freeze = Math.max(G.freeze, 0.08);
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, x, y - 30) < sl.r + e.w / 2) { e.hurt(sl.dmg * rage, sgn(e.cx - x) * 520, -580, 'heavy'); e.stunned(0.8); }
    if (G.boss && G.boss.alive() && G.boss.hitRect({ x: x - sl.r, y: y - sl.r, w: sl.r * 2, h: sl.r })) G.boss.hurt(sl.dmg * rage);
    for (const pr of [...World.props.values()]) if (dist((pr.tx + 0.5) * TS, (pr.ty + 0.5) * TS, x, y) < sl.r) damageProp(pr, 3);
  }
  honk() {
    this.honkCd = 1.8; this.honkT = 0.35;
    const h = this.head(), a = this.aim;
    Sfx.honk(false); G.addShake(5);
    G.fx.push({ type: 'honk', x: h.x, y: h.y, a, t: 0, max: 0.45 });
    G.text(h.x + Math.cos(a) * 30, h.y - 30, 'ROAR!', '#ffffff', 40, { font: F_TITLE });
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const dx = e.cx - h.x, dy = e.cy - h.y, d = Math.hypot(dx, dy), ea = Math.atan2(dy, dx);
      if (d < 320 && (d < 60 || Math.abs(angDiff(a, ea)) < 0.95)) {
        e.stunned(1.7); e.hurt(1, Math.cos(ea) * 560, -280 + Math.sin(ea) * 150, 'honk');
      }
    }
    for (const s of G.eshots) {
      if (!s.reflectable || s.owner === 'p') continue;
      const dx = s.x - h.x, dy = s.y - h.y, d = Math.hypot(dx, dy);
      if (d < 340 && (d < 70 || Math.abs(angDiff(a, Math.atan2(dy, dx))) < 1.0)) s.reflect(Math.atan2(dy, dx));
    }
    if (G.boss && G.boss.alive() && dist(h.x, h.y, G.boss.x, G.boss.y) < 420) { G.boss.hurt(10); }
  }
  holyHonk() {
    if (this.zeal < 1) { G.text(this.cx, this.y - 40, 'NOT ENOUGH FURY', '#9a8f86', 20); return; }
    this.zeal = 0; this.rage = 7; this.honkT = 0.8; this.iframes = Math.max(this.iframes, 0.8);
    Sfx.honk(true); Sfx.sting();
    G.flash = 0.7; G.flashCol = '#ffd76a'; G.addShake(18); G.freeze = 0.18;
    G.banner('FURY UNLEASHED!', 'Infinite ammo. Nothing can stop you.', 2.2);
    const h = this.head();
    G.fx.push({ type: 'holy', x: h.x, y: h.y, t: 0, max: 0.9 });
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, h.x, h.y) < 950) { e.stunned(2); e.hurt(10, sgn(e.cx - h.x) * 700, -450, 'holy'); }
    for (const s of G.eshots) if (s.owner !== 'p' && dist(s.x, s.y, h.x, h.y) < 950) s.dead = true;
    if (G.boss && G.boss.alive()) { G.boss.hurt(45); G.boss.staggerNow(); }
  }
  hurt(d, fromX, ignoreIframes) {
    if (this.dead) return;
    if (!ignoreIframes && (this.iframes > 0 || this.dashT > 0)) return;
    if (typeof diff === 'function') d = Math.ceil(d * diff().dmg);
    if (this.armor > 0) { const soak = Math.min(this.armor, d); this.armor -= soak; d -= soak; sparks(this.cx, this.cy, 10, '#7ac8ff', 300); Sfx.clank(); }
    this.hp -= d; this.iframes = 1.1; this.hurtFlash = 0.12;
    this.vx = (sgn(this.cx - fromX) || -this.face) * 380; this.vy = -420;
    Sfx.hurt(); G.addShake(10); G.freeze = 0.09; G.flash = 0.3; G.flashCol = '#a01010';
    blood(this.cx, this.cy, 10, sgn(this.cx - fromX)); feathers(this.cx, this.cy, 5);
    G.combo = 0; G.comboT = 0;
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; this.hp = 0;
    Sfx.squelch(); Sfx.boom(0.8); Sfx.honk(false);
    G.addShake(16); G.freeze = 0.2; G.slow = 0.35;
    blood(this.cx, this.cy, 30, 0); feathers(this.cx, this.cy, 30);
    gib(this.cx, this.y + 10, 'goosehead', { vy: -700 });
    for (let i = 0; i < 4; i++) gib(this.cx, this.cy, 'plate', { size: rand(5, 9) });
    gib(this.cx, this.cy, 'chunk', { col: '#8e1a12' });
    G.stats.deaths++;
  }
}

// ---------- projectiles ----------
class EShot {
  constructor(kind, x, y, a, speed, o = {}) {
    Object.assign(this, { kind, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, speed, life: 4, dead: false, owner: 'e', dmg: 1, r: 6, t: 0, reflectable: true, grav: 0, hp: 0, shootable: false });
    const k = {
      crumb: { r: 11, grav: 260 }, orb: { r: 15, hp: 2, shootable: true, life: 6.5, turn: 1.8 }, missile: { r: 11, hp: 1, shootable: true, life: 5, turn: 2.6 },
      wave: { reflectable: false, r: 0 }, rock: { reflectable: false, r: 20, warn: 0.75, life: 5 }, bomb: { r: 10, grav: 900, life: 4 }, flask: { r: 9, grav: 900, life: 4 },
      cleaver: { r: 17, life: 3.2 }, hex: { r: 9, hp: 1, shootable: true, life: 4.5, turn: 1.3 }, shell: { r: 11, grav: 850, life: 4 }, feather: { r: 9, life: 3.5 }, ring: { reflectable: false, r: 0, life: 2.4, rad: 20 }, flamepatch: { reflectable: false, r: 0, life: 1.6 }, gas: { reflectable: false, r: 0, life: 3.2 }, bile: { r: 10, grav: 900, life: 3 }, pillar: { reflectable: false, r: 0, life: 2.4, warn: 0.95 },
    }[kind];
    Object.assign(this, k || {}, o);
  }
  reflect(a) {
    const sp = Math.max(520, Math.hypot(this.vx, this.vy) * 1.5);
    this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp; this.owner = 'p'; this.dmg = 4; this.life = 2;
    this.grav = this.kind === 'bomb' || this.kind === 'shell' ? 300 : 0;
    sparks(this.x, this.y, 8, '#9fe6ff');
  }
  burst() {
    this.dead = true; sparks(this.x, this.y, 10, this.kind === 'missile' ? '#ffd36a' : '#e07aff');
    smoke(this.x, this.y, 3, 12, this.kind === 'missile' ? 'rgba(80,70,60,' : 'rgba(120,60,140,'); Sfx.pop();
    if (this.kind === 'missile') fire(this.x, this.y, 6, 6, 12);
  }
  boom(r, pd, ed) {
    this.dead = true;
    fire(this.x, this.y, 12, 10, 20); smoke(this.x, this.y, 6, 18); sparks(this.x, this.y, 10);
    P({ kind: 'light', x: this.x, y: this.y, life: 0.15, size: r * 2.5, col: 'rgba(255,170,70,0.8)' });
    P({ kind: 'ring', x: this.x, y: this.y, life: 0.2, size: r, col: '#ffe2a0' });
    Sfx.boom(0.6); G.addShake(5);
    const p = G.player;
    if (this.owner === 'p') {
      for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, this.x, this.y) < r + e.w / 2) e.hurt(ed, sgn(e.cx - this.x) * 400, -300, 'boom');
      if (G.boss && G.boss.alive() && G.boss.hitRect({ x: this.x - r, y: this.y - r, w: r * 2, h: r * 2 })) G.boss.hurt(ed);
    } else if (!p.dead && dist(p.cx, p.cy, this.x, this.y) < r) p.hurt(pd, this.x);
  }
  shatter() { // Grenadier's fire-flask
    this.dead = true; fire(this.x, this.y, 14, 18, 18); sparks(this.x, this.y, 8, '#ffb040'); Sfx.pop(); Sfx.flame();
    for (let k = 0; k < 6; k++) gib(this.x, this.y, 'stone', { col: '#e8c8a0', size: rand(2, 4), life: 0.8 });
    if (this.owner === 'p') { for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, this.x, this.y) < 70) { e.hurt(4, 0, -200, 'boom'); e.burn = Math.max(e.burn || 0, 2); } return; }
    let gy = this.y; for (let k = 0; k < 4 && !solidPx(this.x, gy + 4); k++) gy += 8;
    for (const dx of [-30, 0, 30]) if (solidPx(this.x + dx, gy + 6) && !solidPx(this.x + dx, gy - 6)) G.eshots.push(new EShot('flamepatch', this.x + dx, gy, 0, 0, { life: 2.6 }));
    const p = G.player; if (!p.dead && dist(p.cx, p.cy, this.x, this.y) < 50) p.hurt(1, this.x);
  }
  update(dt) {
    this.t += dt; this.life -= dt;
    if (this.kind === 'flask' && this.life <= 0) { this.shatter(); return; }
    if (this.life <= 0) { if (this.kind === 'bomb' || this.kind === 'shell') this.boom(70, 1, 6); this.dead = true; return; }
    const p = G.player;
    if (this.turn && this.owner !== 'p' && !p.dead) {
      const want = Math.atan2(p.cy - this.y, p.cx - this.x), cur = Math.atan2(this.vy, this.vx);
      const na = cur + clamp(angDiff(cur, want), -this.turn * dt, this.turn * dt);
      this.vx = Math.cos(na) * this.speed; this.vy = Math.sin(na) * this.speed;
      if (this.kind === 'missile' && Math.random() < 0.5) P({ kind: 'smoke', x: this.x, y: this.y, vx: 0, vy: -20, life: 0.5, size: 6, drag: 2, col: 'rgba(130,120,110,' });
    }
    if (this.kind === 'rock' && this.warn > 0) { this.warn -= dt; return; }
    if (this.kind === 'gas') {
      this.gT = (this.gT || 0) - dt;
      if (Math.random() < 0.4) P({ kind: 'smoke', x: this.x + rand(-60, 60), y: this.y + rand(-50, 20), vx: rand(-20, 20), vy: -rand(5, 25), life: 1.2, size: rand(14, 24), drag: 1, col: 'rgba(140,190,60,' });
      if (!p.dead && dist(p.cx, p.cy, this.x, this.y) < 75 && this.gT <= 0 && p.dashT <= 0) { this.gT = 0.6; p.hurt(1, this.x, true); }
      return;
    }
    if (this.kind === 'flamepatch') {
      if (Math.random() < 0.5) P({ kind: 'fire', x: this.x + rand(-16, 16), y: this.y - rand(0, 10), vx: rand(-10, 10), vy: -rand(80, 160), life: rand(0.3, 0.5), size: rand(8, 13), drag: 1, add: true });
      if (!p.dead && Math.abs(p.cx - this.x) < 22 && p.y + p.h > this.y - 30) p.hurt(1, this.x);
      return;
    }
    if (this.kind === 'pillar') {
      this.warn -= dt;
      if (this.warn > 0) { this.life = Math.max(this.life, this.warn + 0.6); return; }
      if (!this.lit) { this.lit = true; this.life = 0.6; Sfx.boom(0.4); G.addShake(4); }
      for (let i = 0; i < 2; i++) P({ kind: 'fire', x: this.x + rand(-22, 22), y: this.y - rand(0, 280), vx: rand(-20, 20), vy: -rand(100, 300), life: rand(0.2, 0.4), size: rand(12, 20), drag: 1, add: true });
      if (!p.dead && Math.abs(p.cx - this.x) < 30 && p.y < this.y && p.y + p.h > this.y - 290) p.hurt(1, this.x);
      return;
    }
    if (this.kind === 'ring') {
      this.rad += 400 * dt;
      const d = dist(p.cx, p.cy, this.x, this.y);
      if (!p.dead && p.dashT <= 0 && Math.abs(d - this.rad) < 24) p.hurt(1, this.x);
      return;
    }
    if (this.kind === 'wave') {
      this.x += this.vx * dt;
      if (Math.random() < 0.6) P({ kind: 'gib', gib: this.style === 'dark' ? 'feather' : 'crumb', col: '#2a222c', x: this.x, y: this.y - 4, vx: rand(-60, 60), vy: rand(-400, -200), life: 0.7, size: rand(3, 6), grav: 1500, rot: rand(TAU), vr: 8 });
      if (solidPx(this.x + sgn(this.vx) * 20, this.y - 20)) { this.dead = true; dust(this.x, this.y, 8); return; }
      if (!p.dead && overlap({ x: this.x - 18, y: this.y - 46, w: 36, h: 46 }, p)) p.hurt(1, this.x - this.vx);
      return;
    }
    if (this.kind === 'cleaver' && this.owner !== 'p' && this.home && this.t > 0.6) {
      const h = this.home, hx = h.x + (h.w || 0) / 2, hy = h.y + (h.h || 0) * 0.4, a = Math.atan2(hy - this.y, hx - this.x);
      this.vx = lerp(this.vx, Math.cos(a) * 760, 1 - Math.exp(-dt * 6)); this.vy = lerp(this.vy, Math.sin(a) * 760, 1 - Math.exp(-dt * 6));
      if (dist(this.x, this.y, hx, hy) < 50 || h.dead) { this.dead = true; return; }
    }
    this.vy += this.grav * dt;
    for (let i = 0; i < 3; i++) {
      this.x += (this.vx * dt) / 3; this.y += (this.vy * dt) / 3;
      const c = tilePx(this.x, this.y);
      if (isSolidT(c) || ((this.kind === 'rock' || this.kind === 'bomb' || this.kind === 'shell') && c === '=' && this.vy > 0)) {
        if (this.kind === 'cleaver' && this.owner !== 'p') { this.t = Math.max(this.t, 0.6); this.x -= (this.vx * dt) / 3; this.y -= (this.vy * dt) / 3; sparks(this.x, this.y, 4, '#fff', 200); Sfx.clank(); break; }
        if (this.kind === 'bomb' || this.kind === 'shell') { this.boom(this.kind === 'shell' ? 85 : 70, 1, 6); return; }
        if (this.kind === 'flask') { this.y -= (this.vy * dt) / 3; this.shatter(); return; }
        if (this.kind === 'bile') { this.dead = true; G.eshots.push(new EShot('gas', this.x, this.y - 30, 0, 0, { life: 2.2 })); Sfx.squelch(); return; }
        this.dead = true; sparks(this.x, this.y, 5, '#ffb060', 200);
        if (this.kind === 'rock') { for (let k = 0; k < 6; k++) gib(this.x, this.y - 6, this.style === 'dark' ? 'stone' : 'crumb', { size: rand(4, 8), life: 1.2 }); G.addShake(4); Sfx.pop(); dust(this.x, this.y, 5); }
        if (c === 'C' || c === 'B') { const pr = World.props.get(Math.floor(this.x / TS) + ',' + Math.floor(this.y / TS)); if (pr) damageProp(pr, 1); }
        return;
      }
      if (this.owner === 'p') {
        for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && ptInRect(this.x, this.y, e, this.r)) {
          if (this.kind === 'bomb' || this.kind === 'shell') { this.boom(80, 0, 8); return; }
          if (this.kind === 'flask') { this.shatter(); return; }
          e.hurt(this.dmg, sgn(this.vx) * 300, -160, 'reflect'); this.dead = true; sparks(this.x, this.y, 8, '#9fe6ff'); return;
        }
        if (G.boss && G.boss.alive() && G.boss.hit(this.x, this.y)) { if (this.kind === 'bomb' || this.kind === 'shell') { this.boom(80, 0, 10); return; } G.boss.hurt(this.dmg + 2); this.dead = true; sparks(this.x, this.y, 10, '#9fe6ff'); return; }
      } else if (!p.dead && ptInRect(this.x, this.y, p, this.r - 2)) {
        if (this.kind === 'bomb' || this.kind === 'shell') { if (p.dashT <= 0 && p.iframes <= 0) { this.boom(70, 1, 0); return; } continue; }
        if (this.kind === 'flask') { if (p.dashT <= 0) { this.shatter(); return; } continue; }
        const was = p.iframes;
        p.hurt(this.dmg, this.x - this.vx);
        if (was <= 0 && p.dashT <= 0 && this.kind !== 'cleaver') { this.dead = true; return; }
      }
    }
  }
}

// ---------- heretics ----------
let EID = 0;
class Enemy {
  constructor(x, y, w, h, hp) {
    Object.assign(this, { w, h, x: x - w / 2, y: y - h, vx: 0, vy: 0, hp, maxHp: hp, face: -1, dead: false, stun: 0, flash: 0, onGround: false, t: Math.random() * 5,
      state: 'patrol', st: 0, id: ++EID, spawnT: 0, aggro: false, bark: null, barkT: 0, contactCd: 0, knockT: 0, knockMul: 1, liquidT: 0, grav: true, muzzle: 0, score: 100, burn: 0, burnT: 0 });
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  hurt(d, kx, ky, src) {
    if (this.dead || this.spawnT > 0) return;
    if (this.wardT > 0 && src !== 'burn') { d *= 0.5; this.wardHit = G.time; if (Math.random() < 0.5) sparks(this.cx, this.cy, 4, '#c070ff', 200); }
    if (this.sunderT && this.sunderT > G.time) d *= 2;
    this.hp -= d; this.flash = 0.09;
    if (kx || ky) {
      this.vx = kx * this.knockMul; if (ky) { this.vy = ky * this.knockMul; this.onGround = false; }
      this.knockT = 0.22;
    }
    this.aggro = true;
    if (src !== 'burn') { blood(this.cx, this.cy, Math.min(14, 3 + d * 2), sgn(kx), this.bloodCol || '#a3160e'); Sfx.hit(); }
    if (this.hp <= 0) this.kill(src);
  }
  kill(src) { this.dead = true; G.onKill(this, src); this.gibs(); Sfx.squelch(); }
  gibs() {}
  stunned(t) { if (this.dead) return; this.stun = Math.max(this.stun, t * (this.stunMul || 1)); }
  say(list, chance = 0.6) { if (this.barkT <= 0 && Math.random() < chance) { this.bark = pick(list); this.barkT = 2.4; } }
  canSee(p, range, ydist = 180) { return !p.dead && Math.abs(p.cx - this.cx) < range && Math.abs(p.cy - this.cy) < ydist && los(this.cx, this.y + 12, p.cx, p.y + 16); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.barkT -= dt; this.contactCd -= dt; this.knockT -= dt; this.muzzle -= dt; this.wardT = (this.wardT || 0) - dt;
    if (this.spawnT > 0) { this.spawnT -= dt; if (this.spawnT <= 0) { sparks(this.cx, this.cy, 14, '#e07aff'); smoke(this.cx, this.cy, 6, 18, 'rgba(90,40,100,'); } return; }
    if (this.burn > 0) {
      this.burn -= dt; this.burnT -= dt;
      if (Math.random() < 0.5) P({ kind: 'fire', x: this.cx + rand(-this.w / 2, this.w / 2), y: this.y + rand(0, this.h), vx: rand(-20, 20), vy: -rand(60, 140), life: rand(0.25, 0.5), size: rand(8, 14), drag: 1, add: true });
      if (this.burnT <= 0) { this.burnT = 0.3; this.hurt(0.6, 0, 0, 'burn'); if (this.dead) return; }
    }
    this.frenzyT = (this.frenzyT || 0) - dt;
    const fz = this.frenzyT > 0 ? 1.35 : 1;
    if (this.stun > 0) { this.stun -= dt; if (this.knockT <= 0) this.vx = approach(this.vx, 0, 1400 * dt); if (!this.grav) this.vy = approach(this.vy, 0, 1400 * dt); }
    else this.ai(dt * fz);
    if (fz > 1 && Math.random() < 0.15) P({ kind: 'spark', x: this.cx + rand(-10, 10), y: this.y + rand(0, this.h), vx: 0, vy: -80, life: 0.4, size: 2, col: '#ff5a3a', add: true });
    if (this.knockT > 0 && this.onGround) this.vx = approach(this.vx, 0, 900 * dt);
    if (this.grav) this.vy = Math.min(this.vy + 2300 * dt, 1000);
    moveBody(this, dt * (this.frenzyT > 0 ? 1.2 : 1));
    const feet = tilePx(this.cx, this.y + this.h - 4);
    if (feet === '^' && this.y + this.h > Math.floor((this.y + this.h - 4) / TS) * TS + 20) { this.hurt(99, 0, -300, 'spikes'); }
    else if (this.grav && (feet === '~' || tilePx(this.cx, this.y + this.h - 10) === '~')) { this.liquidT -= dt; if (this.liquidT <= 0) { this.liquidT = 0.4; this.hurt(2, 0, -200, 'sludge'); } }
    const p = G.player;
    if (this.contact && this.contact() && !p.dead && overlap(this, p) && this.contactCd <= 0 && this.stun <= 0) { p.hurt(this.contactDmg || 1, this.cx); this.contactCd = 0.8; }
  }
}
class Swan extends Enemy {
  constructor(x, y) { super(x, y, 30, 58, 7); this.type = 'swan'; this.face = Math.random() < 0.5 ? -1 : 1; this.score = 120; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, dy = p.cy - this.cy, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 460, 150)) { this.aggro = true; this.say(SWAN_BARKS); if (Math.random() < 0.5) Sfx.hiss(); }
    if (p.dead) this.aggro = false;
    switch (this.state) {
      case 'patrol':
        if (this.aggro) { this.state = 'chase'; break; }
        if (this.knockT <= 0) { this.vx = this.face * 65; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; }
        break;
      case 'chase':
        if (!this.aggro) { this.state = 'patrol'; break; }
        if (ad > 6) this.face = sgn(dx);
        if (this.knockT <= 0) this.vx = safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 235 : 0;
        if (ad < 92 && Math.abs(dy) < 70) { this.state = 'windup'; this.st = 0.42; }
        break;
      case 'windup':
        this.vx = approach(this.vx, 0, 2200 * dt); this.st -= dt;
        if (this.st <= 0) { this.state = 'lunge'; this.st = 0.22; this.vx = this.face * 560; this.hitDone = false; Sfx.slash(); }
        break;
      case 'lunge': {
        this.st -= dt;
        const hb = { x: this.face > 0 ? this.x + this.w - 4 : this.x - 52, y: this.y + 4, w: 56, h: 46 };
        if (!this.hitDone && !p.dead && overlap(hb, p)) { p.hurt(1, this.cx); this.hitDone = true; }
        if (!safeFloorAhead(this, this.face)) this.vx = 0;
        if (this.st <= 0) { this.state = 'recover'; this.st = 0.55; }
        break;
      }
      case 'recover':
        this.vx = approach(this.vx, 0, 2400 * dt); this.st -= dt;
        if (this.st <= 0) this.state = 'chase';
        break;
    }
  }
  gibs() {
    feathers(this.cx, this.cy, 16); blood(this.cx, this.cy, 18, 0);
    gib(this.cx, this.y + 4, 'swanhead', { vy: rand(-760, -520) });
    gib(this.cx, this.cy, 'cleaver');
    for (let i = 0; i < 3; i++) gib(this.cx, this.cy, 'chunk', { col: i ? '#8e1a12' : C.robe });
  }
}
class Pigeon extends Enemy {
  constructor(x, y) { super(x, y, 36, 44, 4); this.type = 'pigeon'; this.cd = rand(0.8, 1.6); this.hopCd = 0; this.aimA = Math.PI; this.burst = 0; this.score = 140; this.bloodCol = '#9a1a14'; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    const sees = this.canSee(p, 700, 320);
    if (sees && !this.aggro) { this.aggro = true; this.say(PIGEON_BARKS); Sfx.coo(); }
    if (p.dead) this.aggro = false;
    if (this.knockT <= 0) this.vx = approach(this.vx, 0, 1600 * dt);
    this.hopCd -= dt;
    if (!this.aggro) { this.aimA = this.face > 0 ? 0 : Math.PI; return; }
    this.face = sgn(dx) || this.face;
    this.aimA = Math.atan2(p.y + 18 - (this.y + 18), p.cx - this.cx);
    if (ad < 150 && this.onGround && this.hopCd <= 0 && safeFloorAhead(this, -this.face)) { this.vy = -480; this.vx = -this.face * 280; this.knockT = 0.45; this.hopCd = 1.6; }
    switch (this.state) {
      case 'patrol': this.cd -= dt; if (this.cd <= 0 && sees) { this.state = 'aim'; this.st = 0.55; } break;
      case 'aim': this.st -= dt; if (this.st <= 0) { this.state = 'fire'; this.burst = 3; this.st = 0; } break;
      case 'fire':
        this.st -= dt;
        if (this.st <= 0) {
          if (this.burst-- <= 0) { this.state = 'patrol'; this.cd = rand(1.6, 2.4); break; }
          this.st = 0.14;
          const a = this.aimA + rand(-0.07, 0.07), mx = this.cx + Math.cos(a) * 34, my = this.y + 18 + Math.sin(a) * 34;
          G.eshots.push(new EShot('bullet', mx, my, a, 430)); this.muzzle = 0.06; Sfx.enemyShot();
          P({ kind: 'light', x: mx, y: my, life: 0.06, size: 60, col: 'rgba(255,170,80,0.6)' });
        }
        break;
    }
  }
  gibs() {
    feathers(this.cx, this.cy, 18, '#9aa2b0'); blood(this.cx, this.cy, 14, 0);
    gib(this.cx, this.y, 'pighead', { vy: rand(-700, -480) }); gib(this.cx, this.cy, 'gun');
    gib(this.cx, this.cy, 'chunk');
  }
}
class Rat extends Enemy {
  constructor(x, y) { super(x, y, 22, 16, 1); this.type = 'rat'; this.pounceCd = rand(0.5, 1.5); this.score = 40; }
  contact() { return true; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && !p.dead && ad < 520 && Math.abs(p.cy - this.cy) < 200) { this.aggro = true; if (Math.random() < 0.3) Sfx.squeak(); }
    if (p.dead) this.aggro = false;
    this.pounceCd -= dt;
    if (this.knockT > 0) return;
    if (!this.aggro) { this.vx = this.face * 50; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; return; }
    if (ad > 4) this.face = sgn(dx);
    if (this.onGround) {
      this.vx = safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 250 : 0;
      if (ad < 170 && this.pounceCd <= 0) { this.vy = -480; this.vx = this.face * 400; this.knockT = 0.5; this.pounceCd = rand(1, 1.8); Sfx.squeak(); }
    }
  }
  gibs() { blood(this.cx, this.cy, 10, 0); gib(this.cx, this.cy, 'chunk', { col: '#6e4c3b' }); gib(this.cx, this.cy, 'chunk'); }
}
class Servo extends Enemy {
  constructor(x, y) { super(x, y, 30, 26, 3); this.type = 'servo'; this.grav = false; this.homeX = x; this.homeY = y - 13; this.cd = rand(1.5, 2.5); this.knockMul = 0.6; this.score = 150; this.bloodCol = '#3a2a20'; }
  contact() { return true; }
  ai(dt) {
    const p = G.player, d = dist(this.cx, this.cy, p.cx, p.cy);
    if (!this.aggro && !p.dead && d < 560 && los(this.cx, this.cy, p.cx, p.cy)) { this.aggro = true; this.say(SERVO_BARKS, 0.5); Sfx.whirr(); }
    if (p.dead) this.aggro = false;
    if (this.knockT > 0) { this.vy = approach(this.vy, 0, 1200 * dt); return; }
    let tx = this.homeX + Math.sin(this.t * 0.8) * 60, ty = this.homeY + Math.sin(this.t * 2) * 10;
    if (this.aggro) { const side = this.cx > p.cx ? 1 : -1; tx = p.cx + side * 150; ty = p.y - 110 + Math.sin(this.t * 3) * 14; this.face = -side; }
    switch (this.state) {
      case 'patrol':
        this.vx = approach(this.vx, clamp((tx - this.cx) * 2.6, -260, 260), 900 * dt);
        this.vy = approach(this.vy, clamp((ty - this.cy) * 2.6, -260, 260), 900 * dt);
        if (this.aggro) { this.cd -= dt; if (this.cd <= 0 && d < 440) { this.state = 'windup'; this.st = 0.5; } }
        break;
      case 'windup': this.vx *= 0.9; this.vy *= 0.9; this.st -= dt; if (this.st <= 0) { const a = Math.atan2(p.cy - this.cy, p.cx - this.cx); this.vx = Math.cos(a) * 560; this.vy = Math.sin(a) * 560; this.state = 'swoop'; this.st = 0.55; Sfx.dash(); } break;
      case 'swoop': this.st -= dt; if (this.st <= 0 || this.hitWall) { this.state = 'patrol'; this.cd = rand(1.8, 2.8); } break;
    }
  }
  gibs() {
    for (let i = 0; i < 4; i++) gib(this.cx, this.cy, 'gear', { size: rand(4, 7) });
    for (let i = 0; i < 3; i++) gib(this.cx, this.cy, 'bone');
    sparks(this.cx, this.cy, 14); fire(this.cx, this.cy, 6, 8, 12); smoke(this.cx, this.cy, 4); Sfx.pop();
    feathers(this.cx, this.cy, 6, '#80858e');
  }
}
const BRUTE_BARKS = ['CRUSH HIM!', 'Behind my shield, coward!', 'GRAAAH!', 'For the Baron!'];
const CROW_BARKS = ['SKREE! Embers away!', 'Burn, burn!', 'SKREEEE!'];
class Brute extends Enemy {
  constructor(x, y) { super(x, y, 44, 76, 26); this.type = 'brute'; this.score = 400; this.knockMul = 0.3; this.stunMul = 0.8; this.face = Math.random() < 0.5 ? -1 : 1; this.shieldDown = 0; this.chargeCd = rand(1, 2); }
  contact() { return this.state === 'charge'; }
  front(kx) { return kx && sgn(kx) === -this.face; }
  blocks(shot) { return this.shieldDown <= 0 && this.stun <= 0 && sgn(shot.vx) === -this.face && (shot.kind === 'bolt' || shot.kind === 'pellet' || shot.kind === 'slug'); }
  hurt(d, kx, ky, src) {
    if (this.shieldDown <= 0 && this.stun <= 0 && this.front(kx) && src === 'melee') { d *= 0.35; sparks(this.cx + this.face * 26, this.cy, 8, '#fff'); Sfx.clank(); kx *= 0.3; ky = 0; }
    if (src === 'heavy') { this.shieldDown = Math.max(this.shieldDown, 1.2); }
    if (src === 'honk') this.shieldDown = Math.max(this.shieldDown, 1.8);
    super.hurt(d, kx, ky, src);
  }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    this.shieldDown -= dt; this.chargeCd -= dt;
    if (!this.aggro && this.canSee(p, 520, 160)) { this.aggro = true; this.say(BRUTE_BARKS); Sfx.grunt(); }
    if (p.dead) this.aggro = false;
    switch (this.state) {
      case 'patrol':
        if (this.aggro) { this.state = 'chase'; break; }
        if (this.knockT <= 0) { this.vx = this.face * 40; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; }
        break;
      case 'chase':
        if (!this.aggro) { this.state = 'patrol'; break; }
        if (ad > 8) this.face = sgn(dx);
        if (this.knockT <= 0) this.vx = safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 85 : 0;
        if (ad < 110 && Math.abs(p.cy - this.cy) < 90) { this.state = 'smashWind'; this.st = 0.65; }
        else if (ad > 200 && ad < 480 && this.chargeCd <= 0 && this.onGround && Math.abs(p.cy - this.cy) < 80) { this.state = 'chargeWind'; this.st = 0.6; Sfx.grunt(); this.say(BRUTE_BARKS, 0.4); }
        break;
      case 'smashWind':
        this.vx = approach(this.vx, 0, 2000 * dt); this.st -= dt;
        if (this.st <= 0) {
          this.state = 'smash'; this.st = 0.18; Sfx.boom(0.5); G.addShake(7);
          const hb = { x: this.face > 0 ? this.x + this.w - 10 : this.x - 90, y: this.y + 10, w: 100, h: 70 };
          if (!p.dead && overlap(hb, p)) p.hurt(2, this.cx);
          dust(this.cx + this.face * 60, this.y + this.h, 10);
        }
        break;
      case 'smash': this.st -= dt; if (this.st <= 0) { this.state = 'recover'; this.st = 0.8; this.shieldDown = 0.8; } break;
      case 'chargeWind':
        this.vx = 0; this.st -= dt; this.face = sgn(dx) || this.face;
        if (Math.random() < 0.3) dust(this.cx - this.face * 16, this.y + this.h, 1);
        if (this.st <= 0) { this.state = 'charge'; this.st = 1.1; }
        break;
      case 'charge':
        this.st -= dt; this.vx = this.face * 470;
        if (Math.random() < 0.5) dust(this.cx - this.face * 16, this.y + this.h, 1);
        if (this.hitWall || !safeFloorAhead(this, this.face)) {
          this.vx = 0; this.state = 'patrol';
          if (this.hitWall) { this.stunned(1.6); this.shieldDown = 1.6; G.addShake(8); Sfx.clank(); Sfx.boom(0.4); sparks(this.cx + this.face * 26, this.cy, 12, '#fff'); this.aggro = true; }
          this.chargeCd = 2.5;
        } else if (this.st <= 0) { this.state = 'recover'; this.st = 0.6; this.chargeCd = 2.5; }
        break;
      case 'recover': this.vx = approach(this.vx, 0, 2000 * dt); this.st -= dt; if (this.st <= 0) this.state = this.aggro ? 'chase' : 'patrol'; break;
    }
    if (this.state === 'patrol' && this.aggro) this.state = 'chase';
  }
  gibs() {
    feathers(this.cx, this.cy, 20); blood(this.cx, this.cy, 24, 0);
    gib(this.cx, this.y + 4, 'swanhead', { vy: rand(-760, -520), size: 8 });
    for (let i = 0; i < 4; i++) gib(this.cx, this.cy, 'plate', { size: rand(7, 11) });
    for (let i = 0; i < 3; i++) gib(this.cx, this.cy, 'chunk', { col: i ? '#8e1a12' : '#45293f', size: rand(6, 10) });
    G.addShake(6);
  }
}
class Crow extends Enemy {
  constructor(x, y) { super(x, y, 34, 26, 3); this.type = 'crow'; this.grav = false; this.score = 160; this.bombCd = rand(1.2, 2.2); this.homeX = x; this.homeY = y - 13; this.knockMul = 0.6; this.bloodCol = '#5a0a0a'; }
  ai(dt) {
    const p = G.player, d = dist(this.cx, this.cy, p.cx, p.cy);
    if (!this.aggro && !p.dead && d < 640) { this.aggro = true; this.say(CROW_BARKS, 0.5); Sfx.caw(); }
    if (p.dead) this.aggro = false;
    if (this.knockT > 0) { this.vy = approach(this.vy, 0, 1200 * dt); return; }
    let tx = this.homeX + Math.sin(this.t * 0.7) * 80, ty = this.homeY + Math.sin(this.t * 2) * 12;
    if (this.aggro) { tx = p.cx + Math.sin(this.t * 0.9 + this.id) * 150; ty = Math.max(30, p.y - 200 + Math.sin(this.t * 2.3) * 20); }
    this.face = sgn(tx - this.cx) || this.face;
    this.vx = approach(this.vx, clamp((tx - this.cx) * 2.2, -240, 240), 700 * dt);
    this.vy = approach(this.vy, clamp((ty - this.cy) * 2.2, -240, 240), 700 * dt);
    this.bombCd -= dt;
    if (this.aggro && Math.abs(p.cx - this.cx) < 170 && this.cy < p.y && this.bombCd <= 0) {
      this.bombCd = rand(1.5, 2.3);
      G.eshots.push(new EShot('bomb', this.cx, this.cy + 14, Math.PI / 2, 40, { vx: this.vx * 0.5 }));
      if (Math.random() < 0.4) Sfx.caw();
    }
  }
  gibs() { feathers(this.cx, this.cy, 16, '#2a2430'); blood(this.cx, this.cy, 10, 0, '#5a0a0a'); gib(this.cx, this.cy, 'chunk', { col: '#2a2430' }); if (Math.random() < 0.5) G.eshots.push(new EShot('bomb', this.cx, this.cy, Math.PI / 2, 60)); }
}
class Duck extends Enemy {
  constructor(x, y) { super(x, y, 24, 26, 2); this.type = 'duck'; this.score = 90; this.fuse = 0; this.face = -1; this.quackT = rand(0.5, 2); }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && !p.dead && ad < 520 && Math.abs(p.cy - this.cy) < 200) { this.aggro = true; Sfx.quack(); }
    if (p.dead) this.aggro = false;
    this.quackT -= dt; if (this.aggro && this.quackT <= 0) { this.quackT = rand(0.6, 1.4); Sfx.quack(); }
    if (this.fuse > 0) { this.fuse -= dt; this.vx = approach(this.vx, 0, 1500 * dt); if (this.fuse <= 0) this.selfDestruct(); return; }
    if (this.knockT > 0) return;
    if (!this.aggro) { this.vx = this.face * 40; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; return; }
    if (ad > 4) this.face = sgn(dx);
    if (this.onGround) {
      if (wallAhead(this, this.face)) { this.vy = -620; }
      this.vx = safeFloorAhead(this, this.face) || !this.onGround ? this.face * 310 : 0;
    }
    if (ad < 56 && Math.abs(p.cy - this.cy) < 60) { this.fuse = 0.4; Sfx.fuse(); }
  }
  selfDestruct() { if (this.dead) return; this.dead = true; feathers(this.cx, this.cy, 10, '#f4d23a'); explode(this.cx, this.cy, 90, { enemy: 8, player: 2, boss: 6 }); }
  kill(src) { if (this.dead) return; this.dead = true; G.onKill(this, src); feathers(this.cx, this.cy, 10, '#f4d23a'); explode(this.cx, this.cy, 90, { enemy: 8, player: 2, boss: 6 }); }
}
const PREACHER_BARKS = ['The gate is open!', 'The Crown sees you!', 'Burn the Warden!', 'Kneel to the Crown!'];
const ZEALOT_BARKS = ['PAIN IS POWER!', 'FLAY HIM!', 'BLEED FOR THE PIT!'];
class Preacher extends Enemy {
  constructor(x, y) { super(x, y, 32, 66, 10); this.type = 'preacher'; this.score = 320; this.castCd = rand(1.2, 2.2); this.face = -1; this.knockMul = 0.7; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 620, 260)) { this.aggro = true; this.say(PREACHER_BARKS); Sfx.chant(); }
    if (p.dead) this.aggro = false;
    for (const e of G.enemies) if (e !== this && !e.dead && dist(e.cx, e.cy, this.cx, this.cy) < 240) e.wardT = 0.25;
    if (this.knockT > 0) return;
    if (!this.aggro) { this.vx = approach(this.vx, 0, 600 * dt); return; }
    this.face = sgn(dx) || this.face;
    if (this.state === 'cast') {
      this.vx = approach(this.vx, 0, 900 * dt); this.st -= dt;
      if (Math.random() < 0.5) sparks(this.cx + this.face * 18, this.y - 6, 1, '#c070ff', 120);
      if (this.st <= 0) {
        this.state = 'patrol'; this.castCd = rand(2.4, 3.2);
        const ox = this.cx + this.face * 20, oy = this.y - 4, base = Math.atan2(p.cy - oy, p.cx - ox);
        for (let i = -1; i <= 1; i++) G.eshots.push(new EShot('hex', ox, oy, base + i * 0.5, 240));
        Sfx.hex();
      }
      return;
    }
    const want = ad < 260 ? -this.face : ad > 520 ? this.face : 0;
    this.vx = want && safeFloorAhead(this, want) && !wallAhead(this, want) ? want * 70 : approach(this.vx, 0, 600 * dt);
    this.castCd -= dt;
    if (this.castCd <= 0 && this.canSee(p, 700, 320)) { this.state = 'cast'; this.st = 0.8; Sfx.chant(); }
  }
  gibs() { feathers(this.cx, this.cy, 16); blood(this.cx, this.cy, 16, 0); gib(this.cx, this.y, 'swanhead', { vy: -700 }); for (let i = 0; i < 3; i++) gib(this.cx, this.cy, 'chunk', { col: C.robe }); sparks(this.cx, this.cy, 16, '#c070ff', 400); }
}
class Zealot extends Enemy {
  constructor(x, y) { super(x, y, 28, 58, 5); this.type = 'zealot'; this.score = 150; this.leapCd = rand(0.5, 1.5); this.face = -1; }
  contact() { return this.state === 'leap'; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 520, 200)) { this.aggro = true; this.say(ZEALOT_BARKS); Sfx.grunt(); }
    if (p.dead) this.aggro = false;
    this.leapCd -= dt;
    switch (this.state) {
      case 'leap': if (this.onGround && this.knockT <= 0) { this.state = 'patrol'; dust(this.cx, this.y + this.h, 5); } break;
      case 'flail': this.st -= dt; this.vx = approach(this.vx, 0, 2000 * dt);
        if (this.st <= 0.12 && !this.hitDone) { this.hitDone = true; Sfx.slash(); const hb = { x: this.face > 0 ? this.x + this.w - 6 : this.x - 56, y: this.y, w: 62, h: 56 }; if (!p.dead && overlap(hb, p)) p.hurt(1, this.cx); }
        if (this.st <= 0) this.state = 'patrol'; break;
      default:
        if (this.knockT > 0) break;
        if (!this.aggro) { this.vx = this.face * 60; if (!safeFloorAhead(this, this.face) || wallAhead(this, this.face)) this.face *= -1; break; }
        if (ad > 6) this.face = sgn(dx);
        this.vx = safeFloorAhead(this, this.face) && !wallAhead(this, this.face) ? this.face * 270 : 0;
        if (ad < 64 && Math.abs(p.cy - this.cy) < 60) { this.state = 'flail'; this.st = 0.35; this.hitDone = false; }
        else if (ad > 130 && ad < 260 && this.onGround && this.leapCd <= 0) { this.state = 'leap'; this.vy = -560; this.vx = this.face * 460; this.knockT = 0.5; this.leapCd = rand(1.6, 2.4); Sfx.whoosh(false); }
    }
  }
  gibs() { feathers(this.cx, this.cy, 14); blood(this.cx, this.cy, 20, 0); gib(this.cx, this.y, 'swanhead', { vy: -700 }); gib(this.cx, this.cy, 'chunk'); gib(this.cx, this.cy, 'chunk', { col: '#e8d0c0' }); }
}
const BEARER_BARKS = ['RALLY TO THE CROWN!', 'Fight, you wretches!', 'For the Legion!'];
class Marksman extends Enemy {
  constructor(x, y) { super(x, y, 34, 44, 4); this.type = 'marksman'; this.score = 220; this.cd = rand(1, 2); this.aimT = 0; this.aimA = Math.PI; this.face = -1; }
  ai(dt) {
    const p = G.player;
    const sees = !p.dead && Math.abs(p.cx - this.cx) < 950 && los(this.cx, this.y + 16, p.cx, p.cy);
    if (sees && !this.aggro) { this.aggro = true; Sfx.coo(); }
    if (p.dead) this.aggro = false;
    if (this.knockT <= 0) this.vx = approach(this.vx, 0, 1600 * dt);
    if (!this.aggro) return;
    this.face = sgn(p.cx - this.cx) || this.face;
    if (this.state === 'aim') {
      this.aimT -= dt;
      const want = Math.atan2(p.cy - (this.y + 16), p.cx - this.cx);
      if (this.aimT > 0.3) this.aimA = this.aimA + angDiff(this.aimA, want) * Math.min(1, dt * 6);
      if (!sees && this.aimT > 0.3) { this.state = 'patrol'; this.cd = 1; }
      if (this.aimT <= 0) {
        this.state = 'patrol'; this.cd = rand(2.2, 3);
        const mx = this.cx + Math.cos(this.aimA) * 40, my = this.y + 16 + Math.sin(this.aimA) * 40;
        G.eshots.push(new EShot('bullet', mx, my, this.aimA, 1400, { dmg: 2, r: 7 })); this.muzzle = 0.08; Sfx.shot(); G.addShake(2);
        P({ kind: 'light', x: mx, y: my, life: 0.1, size: 120, col: 'rgba(255,90,60,0.8)' });
      }
    } else { this.cd -= dt; if (this.cd <= 0 && sees) { this.state = 'aim'; this.aimT = 1.15; this.aimA = Math.atan2(p.cy - (this.y + 16), p.cx - this.cx); } }
  }
  gibs() { feathers(this.cx, this.cy, 16, '#9aa2b0'); blood(this.cx, this.cy, 14, 0); gib(this.cx, this.y, 'pighead', { vy: -600 }); gib(this.cx, this.cy, 'gun'); }
}
class Gargoyle extends Enemy {
  constructor(x, y) { super(x, y, 40, 36, 8); this.type = 'gargoyle'; this.grav = true; this.score = 260; this.state = 'perch'; this.st = 0; this.knockMul = 0.3; this.face = -1; this.bloodCol = '#6a6a70'; }
  hurt(d, kx, ky, src) { if (this.state === 'perch' && src !== 'heavy' && src !== 'boom') { d *= 0.25; sparks(this.cx, this.cy, 5, '#ddd', 200); if (src !== 'burn') Sfx.clank(); } super.hurt(d, this.state === 'perch' ? 0 : kx, this.state === 'perch' ? 0 : ky, src); }
  contact() { return this.state === 'dive'; }
  ai(dt) {
    const p = G.player, d = dist(this.cx, this.cy, p.cx, p.cy);
    this.contactDmg = 2;
    switch (this.state) {
      case 'perch': this.grav = true; this.vx = 0; this.st -= dt; if (!p.dead && d < 430 && this.st <= 0 && los(this.cx, this.cy, p.cx, p.cy)) { this.state = 'rise'; this.st = 0.5; this.grav = false; this.vy = -380; Sfx.whirr(); this.aggro = true; } break;
      case 'rise': this.grav = false; this.vy = approach(this.vy, 0, 900 * dt); this.vx = 0; this.st -= dt; this.face = sgn(p.cx - this.cx) || this.face; if (this.st <= 0) { const a = Math.atan2(p.cy - this.cy, p.cx - this.cx); this.vx = Math.cos(a) * 640; this.vy = Math.sin(a) * 640; this.state = 'dive'; this.st = 0.9; Sfx.dash(); } break;
      case 'dive': this.grav = false; this.st -= dt; if (Math.random() < 0.6) P({ kind: 'streak', x: this.cx, y: this.cy, vx: -this.vx * 0.3, vy: 0, life: 0.15, size: 50, col: '#c8c8d0', add: true }); if (this.st <= 0 || this.hitWall || (this.vy > 0 && this.onGround)) { this.state = 'perch'; this.st = 1.4; this.grav = true; this.vx = 0; this.stunned(0.8); G.addShake(4); dust(this.cx, this.y + this.h, 8); } break;
    }
  }
  gibs() { for (let i = 0; i < 6; i++) gib(this.cx, this.cy, 'stone', { size: rand(5, 9), col: '#7a7a82' }); dust(this.cx, this.cy, 10); Sfx.boom(0.4); }
}
class Bearer extends Enemy {
  constructor(x, y) { super(x, y, 32, 62, 8); this.type = 'bearer'; this.score = 280; this.face = -1; }
  ai(dt) {
    const p = G.player, dx = p.cx - this.cx, ad = Math.abs(dx);
    if (!this.aggro && this.canSee(p, 560, 220)) { this.aggro = true; this.say(BEARER_BARKS, 0.8); Sfx.chant(); }
    if (p.dead) this.aggro = false;
    for (const e of G.enemies) if (e !== this && !e.dead && dist(e.cx, e.cy, this.cx, this.cy) < 260) e.frenzyT = 0.25;
    if (this.knockT > 0) return;
    if (!this.aggro) { this.vx = 0; return; }
    this.face = sgn(dx) || this.face;
    const want = ad < 220 ? -this.face : ad > 420 ? this.face : 0;
    this.vx = want && safeFloorAhead(this, want) && !wallAhead(this, want) ? want * 80 : 0;
  }
  gibs() { feathers(this.cx, this.cy, 14); blood(this.cx, this.cy, 16, 0); gib(this.cx, this.y, 'swanhead', { vy: -600 }); gib(this.cx, this.y, 'wood', { size: 14 }); gib(this.cx, this.y, 'chunk', { col: C.robe, size: 12 }); }
}
function spawnEnemy(type, x, y) {
  const out = [];
  if (type === 'swan') out.push(new Swan(x, y));
  else if (type === 'pigeon') out.push(new Pigeon(x, y));
  else if (type === 'servo') out.push(new Servo(x, y));
  else if (type === 'rats') for (let i = 0; i < 4; i++) { const r = new Rat(x + (i - 1.5) * 26, y); r.t = i; out.push(r); }
  else if (type === 'rat') out.push(new Rat(x, y));
  else if (type === 'brute') out.push(new Brute(x, y));
  else if (type === 'crow') out.push(new Crow(x, y));
  else if (type === 'duck') out.push(new Duck(x, y));
  else if (type === 'preacher') out.push(new Preacher(x, y));
  else if (type === 'zealot') out.push(new Zealot(x, y));
  else if (type === 'bomber') out.push(new Grenadier(x, y));
  else if (type === 'flagellant') out.push(new Flagellant(x, y));
  else if (type === 'banshee') out.push(new Banshee(x, y));
  else if (type === 'bloater') return spawnEnemy(pick(['bomber', 'flagellant', 'banshee']), x, y);
  else if (type === 'marksman') out.push(new Marksman(x, y));
  else if (type === 'gargoyle') out.push(new Gargoyle(x, y));
  else if (type === 'bearer') out.push(new Bearer(x, y));
  else if (type === 'cage') out.push(new Cage(x, y));
  for (const en of out) { dressHeretic(en); if (typeof diff === 'function' && !en.cage) { const k = diff().ehp; en.maxHp = en.hp = Math.max(1, Math.round(en.hp * k)); } }
  G.enemies.push(...out);
  return out;
}
// Cult colours: every level musters heretics from a few different cults, and a rare few are Champions.
const CULTS = {
  crimson: null,
  black: { '#5c1a1e': '#2c2832', '#2a0a0e': '#121016', '#b3261e': '#8a2a9a', '#2a1c24': '#16141a' },
  violet: { '#5c1a1e': '#4e2a62', '#2a0a0e': '#1e0e2a', '#b3261e': '#d0409a', '#2a1c24': '#2a1838' },
  bone: { '#5c1a1e': '#aa9f86', '#2a0a0e': '#5e5644', '#b3261e': '#7a1a10', '#2a1c24': '#4a4234' },
  plague: { '#5c1a1e': '#4c5a2c', '#2a0a0e': '#1e2810', '#b3261e': '#9aaa20', '#2a1c24': '#2a3018' },
  ash: { '#5c1a1e': '#5c5c64', '#2a0a0e': '#2a2a30', '#b3261e': '#d0601a', '#2a1c24': '#2e2e34' },
};
const CULT_KEYS = Object.keys(CULTS);
function dressHeretic(e) {
  if (e.cage) return;
  const lv = typeof Game !== 'undefined' && typeof Game.level === 'number' ? Game.level : 20;
  const pool = [CULT_KEYS[lv % 6], CULT_KEYS[(lv * 7 + 2) % 6], 'crimson'];
  e.remap = CULTS[pick(pool)];
}

// ---------- crates & promethium barrels ----------
function damageProp(pr, d) {
  if (!World.props.has(pr.tx + ',' + pr.ty)) return;
  pr.hp -= d; pr.flash = 0.08;
  if (pr.kind === 'C') { for (let i = 0; i < 2; i++) gib((pr.tx + 0.5) * TS, (pr.ty + 0.5) * TS + pr.py, 'wood', { size: rand(5, 9), life: 1.5 }); Sfx.hit(); }
  if (pr.hp <= 0) destroyProp(pr);
}
function destroyProp(pr) {
  World.props.delete(pr.tx + ',' + pr.ty);
  World.g[pr.ty][pr.tx] = ' ';
  const x = (pr.tx + 0.5) * TS, y = (pr.ty + 0.5) * TS + pr.py;
  if (pr.kind === 'C') {
    for (let i = 0; i < 7; i++) gib(x, y, 'wood', { size: rand(6, 12), life: 2 });
    dust(x, y + 20, 8); Sfx.pop();
    const r = Math.random();
    if (r < 0.3) G.pickups.push(new Pickup(x, y, 'bread')); else if (r < 0.5) G.pickups.push(new Pickup(x, y, 'zeal'));
  } else {
    explode(x, y, 135, { enemy: 9, player: 2, boss: 12 });
  }
}
function updateProps(dt) {
  for (const pr of [...World.props.values()]) {
    pr.flash -= dt;
    const below = tileAt(pr.tx, pr.ty + 1);
    if (below === ' ' || pr.py > 0) {
      pr.vy += 2300 * dt; pr.py += pr.vy * dt;
      if (pr.py >= TS) {
        if (tileAt(pr.tx, pr.ty + 1) !== ' ') { pr.py = 0; pr.vy = 0; continue; }
        World.props.delete(pr.tx + ',' + pr.ty); World.g[pr.ty][pr.tx] = ' ';
        pr.ty++; pr.py -= TS; World.g[pr.ty][pr.tx] = pr.kind; World.props.set(pr.tx + ',' + pr.ty, pr);
        if (tileAt(pr.tx, pr.ty + 1) !== ' ') { pr.py = 0; pr.vy = 0; dust((pr.tx + 0.5) * TS, (pr.ty + 1) * TS, 4); }
      }
    }
  }
}
function explode(x, y, r, o) {
  blastFx(x, y, r * 0.75, o && o.col, o && o.hot);
  fire(x, y, 26, 26, 30); smoke(x, y, 14, 30); sparks(x, y, 22, '#ffd36a', 700);
  for (let i = 0; i < 6; i++) gib(x, y, 'stone', { size: rand(4, 8), life: 2 });
  P({ kind: 'ring', x, y, life: 0.3, size: r, col: '#ffe2a0' });
  P({ kind: 'light', x, y, life: 0.25, size: r * 2.6, col: 'rgba(255,170,70,0.8)' });
  Sfx.boom(r / 110); G.addShake(r / 8); G.freeze = Math.max(G.freeze, 0.05);
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = dist(e.cx, e.cy, x, y);
    if (d < r + e.w / 2) e.hurt(Math.ceil(o.enemy * (1 - (d / (r * 1.6)))), sgn(e.cx - x) * 620, -480, 'boom');
  }
  const p = G.player;
  if (o.player && !p.dead && dist(p.cx, p.cy, x, y) < r * 0.75) p.hurt(o.player, x);
  if (o.boss && G.boss && G.boss.alive() && dist(G.boss.x, G.boss.y, x, y) < r + G.boss.rx) G.boss.hurt(o.boss);
  const near = [...World.props.values()].filter((pr) => dist((pr.tx + 0.5) * TS, (pr.ty + 0.5) * TS, x, y) < r);
  setTimeout(() => near.forEach((pr) => damageProp(pr, 3)), 90);
  decal(x, Math.floor(y / TS + 1) * TS, 22, 'rgba(20,12,8,0.8)');
}

// ---------- pickups, shrines, signs ----------
// Execution: a melee blow on a staggered demon (a quarter health or less) tears it apart and showers ammo and health
function execute(p, e) {
  e.hurt(9999, p.face * 600, -500, 'execute');
  G.freeze = Math.max(G.freeze, 0.12); G.slow = Math.min(G.slow, 0.45); G.zoomP = Math.max(G.zoomP || 0, 1.2); G.addShake(12);
  p.iframes = Math.max(p.iframes, 0.6);
  blood(e.cx, e.cy, 40, p.face); blood(e.cx, e.cy, 20, -p.face); Sfx.squelch(); Sfx.meleeHit(true);
  G.text(e.cx, e.y - 30, pick(['EXECUTED!', 'TORN ASUNDER!', 'RIPPED!', 'UNMADE!']), '#ff5a3a', 34, { font: F_TITLE });
  const n = p.melee === 'chainsword' ? 5 : 2;
  for (let i = 0; i < n; i++) G.pickups.push(new Pickup(e.cx + rand(-20, 20), e.cy, 'ammo'));
  G.pickups.push(new Pickup(e.cx, e.cy, 'bread'));
  p.zeal = Math.min(1, p.zeal + 0.12);
}
class Pickup {
  constructor(x, y, kind) { this.x = x; this.y = y; this.kind = kind; this.vx = rand(-60, 60); this.vy = -260; this.dead = false; this.t = 0; }
  update(dt) {
    this.t += dt;
    const p = G.player;
    const d = dist(this.x, this.y, p.cx, p.cy);
    if (!p.dead && d < 120 && this.t > 0.4) { const a = Math.atan2(p.cy - this.y, p.cx - this.x); this.x += Math.cos(a) * 420 * dt; this.y += Math.sin(a) * 420 * dt; }
    else {
      this.vy = Math.min(this.vy + 1400 * dt, 600);
      const ny = this.y + this.vy * dt;
      if (solidPx(this.x, ny + 14) || (this.vy > 0 && tilePx(this.x, ny + 14) === '=')) { this.vy = 0; this.vx = 0; } else this.y = ny;
      this.x += this.vx * dt;
    }
    if (!p.dead && d < 34) {
      this.dead = true; Sfx.pickup(); sparks(this.x, this.y, 12, '#ffe27a');
      if (this.kind === 'bread') { p.hp = Math.min(p.maxHp, p.hp + (this.small ? 1 : 2)); G.text(this.x, this.y - 20, this.small ? 'HEALTH +1' : 'MEDKIT +2', '#ff6a5a', 22); }
      else if (this.kind === 'ammo') { // the ammo your guns are hungriest for
        const types = [...new Set(p.owned().map(ammoOf).filter(Boolean).map((a) => a[0]))];
        if (!types.length) types.push('shells');
        types.sort((a, b) => p.ammo[a] / AMMO[a].max - p.ammo[b] / AMMO[b].max);
        const tp = Math.random() < 0.7 ? types[0] : pick(types), got = p.giveAmmo(tp, AMMO[tp].give);
        G.text(this.x, this.y - 20, got ? `+${got} ${AMMO[tp].name}` : 'FULL', AMMO[tp].col, 20, { max: 0.7 });
      }
      else if (this.kind === 'armor') { p.armor = Math.min(p.maxArmor, (p.armor || 0) + 1); G.text(this.x, this.y - 20, 'ARMOUR +1', '#7ac8ff', 22); }
      else { p.zeal = Math.min(1, p.zeal + 0.35); G.text(this.x, this.y - 20, 'FURY SHARD', '#ffb03a', 24); }
    }
  }
}
class Shrine {
  constructor(x, y) { this.x = x; this.y = y; this.lit = false; }
  update() {
    const p = G.player;
    if (!this.lit && !p.dead && Math.abs(p.cx - this.x) < 44 && Math.abs(p.y + p.h - this.y) < 90) {
      for (const s of G.shrines) s.lit = false;
      this.lit = true; G.checkpoint = { x: this.x, y: this.y };
      p.hp = p.maxHp; Sfx.bell();
      G.banner('WARDSTONE', 'Wardstone lit. You will rise here.');
      for (let i = 0; i < 24; i++) P({ kind: 'spark', x: this.x + rand(-30, 30), y: this.y - rand(0, 60), vx: rand(-40, 40), vy: -rand(60, 200), life: rand(0.6, 1.2), size: 2.5, col: '#ffe27a', add: true });
    }
  }
}

// ---------- arenas ----------
class Arena {
  constructor(def) { Object.assign(this, def); this.state = 'idle'; this.wave = -1; this.wait = 0; this.alive = []; }
  update(dt) {
    const p = G.player;
    if (this.state === 'idle') {
      if (!p.dead && p.cx > (this.x0 + 1.6) * TS && p.cx < this.x1 * TS) this.start();
    } else if (this.state === 'active' && this.hold) { // hold the line: endless heretics until the timer runs out
      this.alive = this.alive.filter((e) => !e.dead); this.holdT -= dt; this.wait -= dt;
      if (this.holdT <= 0) { for (const e of this.alive) e.hurt(999, 0, -300, 'heavy'); this.finish(); return; }
      if (this.alive.length < 4 && this.wait <= 0) { this.wait = 2.2; this.spawnWave((this.wave + 1) % this.waves.length, true); }
    } else if (this.state === 'active') {
      this.alive = this.alive.filter((e) => !e.dead);
      if (this.alive.length === 0) {
        this.wait -= dt;
        if (this.wait <= 0) { if (this.wave + 1 < this.waves.length) this.spawnWave(this.wave + 1); else this.finish(); }
      } else this.wait = 1.2;
    }
  }
  start() {
    this.state = 'active'; setGates(this.gates, true); Sfx.gate(); G.addShake(8);
    G.banner(this.title, this.sub); G.camLock = { x0: this.x0 * TS, x1: (this.x1 + 1) * TS }; this.wait = 1.4; if (this.hold) this.holdT = this.hold;
  }
  spawnWave(i, quiet) {
    this.wave = i;
    const rw = this.rewards && this.rewards[i - 1];
    if (rw) G.pickups.push(new Pickup((rw.x + 0.5) * TS, rw.y * TS, rw.kind));
    let k = 0;
    for (const s of this.waves[i]) for (const e of spawnEnemy(s.t, (s.x + 0.5) * TS, (s.y + 1) * TS)) { e.spawnT = 0.8 + k++ * 0.1; e.aggro = true; this.alive.push(e); G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: e.spawnT }); }
    if (!quiet) G.text(G.cam.x + 640, G.cam.y + 200, `WAVE ${i + 1} / ${this.waves.length}`, '#e07aff', 40, { vy: -20, max: 1.6, rot: 0, font: F_TITLE });
    Sfx.gate();
  }
  finish() {
    this.state = 'done'; setGates(this.gates, false); G.camLock = null;
    G.banner(this.doneTitle, this.doneSub); Sfx.bell();
    G.pickups.push(new Pickup(((this.x0 + this.x1) / 2) * TS, 10 * TS, 'zeal'));
  }
  reset() {
    if (this.state !== 'active') return;
    for (const e of this.alive) e.dead = true;
    G.enemies = G.enemies.filter((e) => !this.alive.includes(e));
    this.alive = []; this.state = 'idle'; this.wave = -1; setGates(this.gates, false); G.camLock = null; this.holdT = this.hold;
  }
}
