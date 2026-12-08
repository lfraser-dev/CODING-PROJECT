'use strict';
// The Armoury. "unlock" = number of levels you need to have cleared.
const RANGED = {
  bolter: { name: 'Hellbore Pistol', short: 'Hellbore', ammo: null, desc: 'A heavy sidearm firing explosive slugs. Never runs dry.', unlock: 0, stats: [2, 3, 3], perk: 'Slugs burst in a small blast on impact.' },
  scatter: { name: 'Breacher Shotgun', short: 'Breacher', ammo: ['shells', 1], desc: 'A pump-action slab of iron. Point it at a demon and pull.', unlock: 0, stats: [4, 1, 2], perk: 'Pellets set demons alight.' },
  twin: { name: 'Twin-Bore Scattergun', short: 'Twin-Bore', ammo: ['shells', 2], desc: 'Both barrels at once. Empties a room, empties your shells.', unlock: 2, stats: [5, 1, 1], perk: 'A third of the pellets punch straight through.' },
  gatling: { name: 'Rotary Cannon', short: 'Rotary', ammo: ['bullets', 1], desc: 'Four barrels that spin up into a wall of lead.', unlock: 4, stats: [3, 3, 5], perk: 'At full spin it stops using ammo for every other round.' },
  siege: { name: 'Siege Launcher', short: 'Siege', ammo: ['rockets', 1], desc: 'Fires one heavy rocket. Mind the blast.', unlock: 6, stats: [5, 4, 1], perk: 'Rockets split into three on impact.' },
  plasma: { name: 'Arc Rifle', short: 'Arc', ammo: ['cells', 1], desc: 'Spits searing bolts of contained lightning. Fast and hot.', unlock: 8, stats: [3, 4, 4], perk: 'Bolts chain lightning to a nearby demon.' },
  flamer: { name: 'Hellfire Projector', short: 'Hellfire', ammo: ['fuel', 1], desc: 'A gout of liquid fire. Burning demons drop more ammo.', unlock: 10, stats: [2, 2, 5], perk: 'The flame reaches further and burns longer.' },
  exitus: { name: 'Lancer Railgun', short: 'Lancer', ammo: ['cells', 8], desc: 'A hitscan slug that pierces every demon in the line. Laser-sighted.', unlock: 13, stats: [5, 5, 1], perk: 'Triple damage to bosses and armoured demons.' },
  grav: { name: 'Singularity Cannon', short: 'Singularity', ammo: ['cells', 20], desc: 'A tiny black star that drags demons together, then crushes them.', unlock: 16, stats: [5, 3, 1], perk: 'The singularity is far larger and crushes twice.' },
  lance: { name: 'Sunbreaker', short: 'Sunbreaker', ammo: ['cells', 30], desc: 'Hold to charge, release to burn a line through the world.', unlock: 20, stats: [5, 5, 1], perk: 'The beam is twice as wide.' },
};
// ammunition: what each type looks like, how much you can carry, and what a pickup gives
const AMMO = {
  shells: { name: 'SHELLS', col: '#ff5a3a', max: 50, give: 8, start: 16 },
  bullets: { name: 'BULLETS', col: '#ffd36a', max: 300, give: 50, start: 100 },
  rockets: { name: 'ROCKETS', col: '#ff9a3a', max: 24, give: 3, start: 5 },
  cells: { name: 'CELLS', col: '#6ac8ff', max: 300, give: 40, start: 80 },
  fuel: { name: 'FUEL', col: '#ffb03a', max: 200, give: 40, start: 60 },
};
function ammoOf(w) { return RANGED[w] && RANGED[w].ammo; }
const UP_COST = [120, 240, 400];
function upLevel(key) { return (Save.d.upg && Save.d.upg[key]) || 0; }
function upText(lvl, melee) { return lvl < 3 ? (melee ? '+20% damage, faster swings' : '+20% damage, -12% heat') : 'RELIC PERK'; }
const STAT_NAMES = ['POWER', 'RANGE', 'RATE'];
// Relic perks: unlocked at Sanctification III, a different one for every blade.
function arcZap(x, y, n, dmg, skip) {
  const pts = [[x, y]], hit = new Set(skip ? [skip] : []); let cx = x, cy = y;
  for (let j = 0; j < n; j++) {
    let best = null, bd = 260;
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !hit.has(e.id)) { const d = dist(cx, cy, e.cx, e.cy); if (d < bd) { bd = d; best = e; } }
    if (!best) break;
    hit.add(best.id); best.hurt(dmg, sgn(best.cx - cx) * 200, -160, 'zap'); best.stunned && best.stunned(0.3); cx = best.cx; cy = best.cy; pts.push([cx, cy]);
  }
  if (pts.length > 1) { G.fx.push({ type: 'zap', pts, t: 0, max: 0.16 }); Sfx.zap(0.4); }
}
const MELEE_RELIC = {
  chainsword: { name: 'Bleeder', text: 'Hits make demons bleed, and the grinding thrust chews twice as fast.', onHit: (p, e) => { e.burn = Math.max(e.burn || 0, 2.2); blood(e.cx, e.cy, 3); }, multi: 0.5 },
  hammer: { name: 'Wrath of the Storm', text: 'The thunder slam is far wider and lightning leaps to four more demons.', slam: 1.6, onSlam: (p, x, y) => arcZap(x, y - 30, 4, 6) },
  talons: { name: 'Mercy Rip', text: 'A finishing rip that lands heals one heart (once every 4 seconds).', onHit: (p, e, s, fin) => { if (fin && (p.mercyT || 0) <= 0 && p.hp < p.maxHp) { p.hp++; p.mercyT = 4; G.text(p.cx, p.y - 30, '+1 MERCY', '#ffe27a', 22); Sfx.bell(); } } },
  halberd: { name: 'Spear of Light', text: 'The finishing sweep hurls a piercing blade of light.', onFinish: (p, s) => G.shots.push(new Shot('slashwave', p.cx + p.face * 30, p.y + p.h - 40, p.face > 0 ? 0 : Math.PI, { dmg: 7, speed: 1150, life: 0.5 })) },
  greataxe: { name: "Executioner's Draw", text: 'The whirlwind drags every demon nearby into the blades.', pull: 260 },
  sabre: { name: 'Arc Duelist', text: 'Every cut arcs lightning to another demon.', onHit: (p, e, s, fin, light) => { if (!light) arcZap(e.cx, e.cy, 1, 3, e.id); } },
  flail: { name: 'Hellfire Edge', text: 'Every strike sets demons ablaze.', onHit: (p, e) => { e.burn = Math.max(e.burn || 0, 3); } },
  powerfist: { name: 'Seismic Pound', text: 'The pound is twice as wide and sends shockwaves racing along the floor.', slam: 1.8, onSlam: (p, x, y) => { for (const d of [0, Math.PI]) G.shots.push(new Shot('slashwave', x + Math.cos(d) * 30, y - 30, d, { dmg: 6, speed: 900, life: 0.45 })); } },
  eviscerator: { name: 'Execution Protocol', text: 'The roaring finisher instantly slays any demon below half health.', onHit: (p, e, s, fin) => { if (fin && !e.dead && e.hp < e.maxHp * 0.5) { e.hurt(999, p.face * 400, -400, 'heavy'); G.text(e.cx, e.y - 20, 'EXECUTED!', '#ff5a3a', 24); } } },
  powersword: { name: 'Ember Arc', text: 'The lunging thrust hurls a blade of burning light.', onFinish: (p) => G.shots.push(new Shot('slashwave', p.cx + p.face * 30, p.y + p.h - 44, p.face > 0 ? 0 : Math.PI, { dmg: 8, speed: 1250, life: 0.5 })) },
  crozius: { name: 'Shockwave', text: 'The shockwave is wider and stuns every demon it touches.', slam: 1.6, onSlam: (p, x, y) => { for (const e of G.enemies) if (!e.dead && Math.abs(e.cx - x) < 240 && Math.abs(e.cy - y) < 160) e.stunned && e.stunned(1.4); } },
  chainfist: { name: 'Breach-Grinder', text: 'The grinding thrust shreds armour: every demon it chews takes double damage for 3 seconds.', onHit: (p, e) => { e.sunderT = G.time + 3; } },
  chainaxe: { name: 'Gore Harvest', text: 'Every demon it kills feeds your Fury.', onHit: (p, e) => { if (e.dead) p.zeal = Math.min(100, (p.zeal || 0) + 8); } },
  glaive: { name: 'Twin Gale', text: 'The spinning finisher hurls blade-waves in both directions.', onFinish: (p) => { for (const d of [0, Math.PI]) G.shots.push(new Shot('slashwave', p.cx + Math.cos(d) * 30, p.y + p.h - 40, d, { dmg: 6 })); } },
};
// Melee steps: angles are in the goose's local frame (0 = forward, -PI/2 = straight up).
// from -> wind (anticipation) -> to (the swing). box = [x offset forward, y offset from feet, width, height].
const MELEE = {
  chainsword: {
    name: 'Ripsaw', desc: 'A roaring chainsaw. The grinding thrust chews through anything, and executions with it rain ammo.', unlock: 0, rest: -2.45, reach: [26, 78], stats: [3, 2, 5],
    steps: [
      { dur: 0.30, t0: 0.06, t1: 0.15, from: -2.0, wind: -2.6, to: 0.75, box: [-8, -92, 96, 98], dmg: 3, kx: 260, ky: -150, lunge: 160, hs: 0.045, shake: 4 },
      { dur: 0.30, t0: 0.05, t1: 0.14, from: 0.8, wind: 1.35, to: -1.1, box: [-8, -104, 96, 104], dmg: 3, kx: 180, ky: -460, lunge: 120, hs: 0.045, shake: 4 },
      { dur: 0.50, t0: 0.10, t1: 0.40, from: 0.3, wind: 0.6, to: 0.02, ext: 22, box: [0, -64, 104, 44], dmg: 1.2, multi: 0.06, final: 5, kx: 600, ky: -260, lunge: 380, hs: 0.025, shake: 2, thrust: true },
    ],
  },
  hammer: {
    name: 'Crusher Hammer', desc: 'A two-handed maul. The overhead slam cracks the floor and everything standing on it.', unlock: 2, rest: -2.25, reach: [44, 92], stats: [5, 3, 1],
    steps: [
      { dur: 0.62, t0: 0.24, t1: 0.34, from: -2.25, wind: -2.95, to: 0.95, box: [-12, -110, 112, 116], dmg: 9, kx: 660, ky: -380, lunge: 140, hs: 0.09, shake: 10, heavy: true },
      { dur: 0.80, t0: 0.30, t1: 0.40, from: 0.6, wind: -3.05, to: 1.0, box: [0, -116, 116, 120], dmg: 7, kx: 320, ky: -320, lunge: 90, hs: 0.1, shake: 9, heavy: true, slam: { r: 140, dmg: 10 } },
    ],
  },
  powerfist: {
    name: 'Breaker Gauntlet', desc: 'An armoured fist with a piston in the knuckles. Two jabs, then a pound that shakes the room.', unlock: 12, rest: 0.55, reach: [6, 70], stats: [6, 2, 3],
    steps: [
      { dur: 0.34, t0: 0.1, t1: 0.18, from: 0.4, wind: 0.6, to: 0.05, ext: 26, box: [0, -76, 110, 52], dmg: 7, kx: 640, ky: -200, lunge: 360, hs: 0.08, shake: 8, thrust: true, heavy: true, zap: true },
      { dur: 0.42, t0: 0.12, t1: 0.22, from: 0.9, wind: 1.4, to: -1.3, box: [-6, -130, 104, 136], dmg: 8, kx: 220, ky: -760, lunge: 140, hs: 0.09, shake: 9, heavy: true, zap: true },
      { dur: 0.66, t0: 0.28, t1: 0.36, from: -1.2, wind: -2.6, to: 1.4, box: [-10, -110, 120, 116], dmg: 10, kx: 520, ky: -420, lunge: 80, hs: 0.12, shake: 14, heavy: true, slam: { r: 150, dmg: 9 } },
    ],
  },
  powersword: {
    name: 'Ember Blade', desc: 'A long blade kept white-hot by a furnace in the hilt. Fast cuts and a lunging thrust.', unlock: 5, rest: -2.3, reach: [26, 92], stats: [4, 4, 4],
    steps: [
      { dur: 0.26, t0: 0.05, t1: 0.13, from: -2.0, wind: -2.5, to: 0.85, box: [-8, -96, 108, 102], dmg: 3.6, kx: 280, ky: -160, lunge: 170, hs: 0.04, shake: 4, zap: true },
      { dur: 0.26, t0: 0.05, t1: 0.13, from: 0.9, wind: 1.4, to: -1.2, box: [-8, -108, 108, 108], dmg: 3.6, kx: 220, ky: -420, lunge: 150, hs: 0.04, shake: 4, zap: true },
      { dur: 0.42, t0: 0.1, t1: 0.2, from: 0.25, wind: 0.5, to: 0.0, ext: 30, box: [0, -70, 132, 50], dmg: 7, kx: 640, ky: -220, lunge: 420, hs: 0.08, shake: 7, thrust: true, zap: true, heavy: true },
    ],
  },
};
function unlockedRanged(cleared) { return Object.keys(RANGED).filter((k) => RANGED[k].unlock <= cleared); }
function unlockedMelee(cleared) { return Object.keys(MELEE).filter((k) => MELEE[k].unlock <= cleared); }

function meleePose(s, t) {
  let a, ext = 0;
  if (t < s.t0) { const k = t / s.t0; a = lerp(s.from, s.wind, 1 - (1 - k) * (1 - k)); ext = s.thrust ? -8 * k : 0; }
  else if (t < s.t1) { const k = (t - s.t0) / (s.t1 - s.t0), e = 1 - Math.pow(1 - k, 3); a = lerp(s.wind, s.to, e); ext = (s.ext || 0) * Math.min(1, k * 2.5); if (s.thrust && s.multi) ext += Math.sin(t * 90) * 3; }
  else { const k = (t - s.t1) / (s.dur - s.t1); a = s.to + Math.sin(k * Math.PI) * 0.1 * sgn(s.to - s.wind); ext = (s.ext || 0) * (1 - k); }
  return { a, ext };
}

// ---------- player projectiles ----------
function gravWellAt(s) { s.well = true; s.vx = s.vy = 0; s.life = s.big ? 0.95 : 0.75; s.crushes = s.big ? 2 : 1; s.wt = 0; Sfx.whirr(); Sfx.zap(0.3); }
function gravCrush(s) {
  const R = s.big ? 170 : 120;
  for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.intangible && dist(e.cx, e.cy, s.x, s.y) < R + e.w / 2) { e.hurt(s.crush, 0, 260, 'heavy'); e.stunned(0.8); }
  if (G.boss && G.boss.alive() && G.boss.hitRect({ x: s.x - R, y: s.y - R, w: R * 2, h: R * 2 })) G.boss.hurt(s.crush * 0.8);
  P({ kind: 'ring', x: s.x, y: s.y, life: 0.3, size: R, col: '#b8a0ff' }); P({ kind: 'light', x: s.x, y: s.y, life: 0.2, size: R * 2.4, col: 'rgba(150,120,255,0.8)' });
  sparks(s.x, s.y, 18, '#d8c8ff', 500); dust(s.x, s.y, 8); G.addShake(8); Sfx.boom(0.7);
}
class Shot {
  constructor(kind, x, y, a, o = {}) {
    const base = {
      bolt: { speed: 1400, dmg: 2, life: 0.8, r: 5 },
      pellet: { speed: 1150, dmg: 1.3, life: 0.3, r: 5 },
      slug: { speed: 1550, dmg: 1, life: 0.6, r: 4 },
      flame: { speed: 780, dmg: 0.45, life: 0.55, r: 18, pierce: true, burn: 2.2 },
      grenade: { speed: 760, dmg: 0, life: 1.5, r: 9, grav: 1400, bounces: 3 },
      micro: { speed: 380, dmg: 1.5, life: 1.8, r: 7 },
      saw: { speed: 950, dmg: 2.5, life: 2.4, r: 15, pierce: true, bounces: 3 },
      sun: { speed: 620, dmg: 3, life: 1.3, r: 20, pierce: true },
      slashwave: { speed: 980, dmg: 4, life: 0.38, r: 30, pierce: true },
      stake: { speed: 1850, dmg: 6, life: 0.7, r: 7, pierce: true, maxHits: 4 },
      plasma: { speed: 900, dmg: 5, life: 1.0, r: 13 },
      toll: { speed: 760, dmg: 2.5, life: 0.5, r: 34, pierce: true },
      grav: { speed: 620, dmg: 0, life: 0.75, r: 12, pierce: true },
      rocket: { speed: 980, dmg: 0, life: 1.6, r: 10 },
        }[kind];
    Object.assign(this, base, o);
    this.kind = kind; this.x = x; this.y = y; this.a = a;
    this.vx = Math.cos(a) * this.speed; this.vy = Math.sin(a) * this.speed;
    this.dead = false; this.hit = new Set(); this.t = 0; this.size = 6;
  }
  gravUpdate(dt) {
    this.t += dt; this.life -= dt;
    if (!this.well) {
      for (let i = 0; i < 3; i++) {
        this.x += this.vx * dt / 3; this.y += this.vy * dt / 3;
        if (solidPx(this.x, this.y)) { this.x -= this.vx * dt / 3; this.y -= this.vy * dt / 3; gravWellAt(this); return; }
        for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.intangible && ptInRect(this.x, this.y, e, 10)) { gravWellAt(this); return; }
        if (G.boss && G.boss.alive() && G.boss.hit(this.x, this.y)) { gravWellAt(this); return; }
      }
      if (this.life <= 0) gravWellAt(this);
      return;
    }
    this.wt += dt; const R = this.big ? 300 : 220;
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0 || e.intangible || e.cage) continue;
      const dx = this.x - e.cx, dy = this.y - e.cy, d = Math.hypot(dx, dy);
      if (d > R || d < 4) continue;
      const pull = 900 * (1 - d / R) + 180; e.knockT = Math.max(e.knockT, 0.12);
      e.vx = approach(e.vx, (dx / d) * pull, 4000 * dt); if (!e.grav || Math.abs(dy) > 30) { e.vy = approach(e.vy, (dy / d) * pull, 4000 * dt); e.onGround = false; }
    }
    if (Math.random() < 0.9) { const a = Math.random() * TAU, r = R * (0.5 + Math.random() * 0.5); P({ kind: 'spark', x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, life: 0.35, size: 2.4, col: '#c8b8ff', add: true }); }
    if (this.crushes > 1 && this.life < 0.45 && !this.mid) { this.mid = true; gravCrush(this); }
    if (this.life <= 0) { gravCrush(this); this.dead = true; }
  }
  update(dt) {
    if (this.kind === 'grav') { this.gravUpdate(dt); return; }
    this.life -= dt; this.t += dt;
    if (this.life <= 0) { if (this.kind === 'rocket') this.pop(); this.dead = true; return; }
    if (this.kind === 'micro') {
      this.seekT = (this.seekT || 0) - dt;
      if (this.seekT <= 0) { this.seekT = 0.1; let best = null, bd = 650; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = dist(e.cx, e.cy, this.x, this.y); if (d < bd) { bd = d; best = { x: e.cx, y: e.cy }; } } if (G.boss && G.boss.alive()) { const bx = G.boss.cx !== undefined ? G.boss.cx : G.boss.x, by = G.boss.cy !== undefined ? G.boss.cy : G.boss.y; if (dist(bx, by, this.x, this.y) < bd) best = { x: bx, y: by }; } this.tgt = best; }
      const sp = Math.min(1150, Math.hypot(this.vx, this.vy) + 1800 * dt);
      let a = Math.atan2(this.vy, this.vx);
      if (this.tgt && this.t > 0.12) a += clamp(angDiff(a, Math.atan2(this.tgt.y - this.y, this.tgt.x - this.x)), -7 * dt, 7 * dt);
      this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp; this.a = a;
      if (Math.random() < 0.7) P({ kind: 'smoke', x: this.x, y: this.y, vx: 0, vy: -10, life: 0.4, size: 5, drag: 2, col: 'rgba(200,190,180,' });
    }
    if (this.kind === 'saw') {
      this.spin = (this.spin || 0) + dt * 30;
      for (let i = 0; i < 4; i++) {
        const nx = this.x + (this.vx * dt) / 4, ny = this.y + (this.vy * dt) / 4;
        if (solidPx(nx, ny)) {
          if (solidPx(nx, this.y)) this.vx *= -1; else this.vy *= -1;
          if (--this.bounces < 0) { this.pop(); return; }
          this.hit.clear(); sparks(this.x, this.y, 8, '#ffe9b0', 350); Sfx.clank(); break;
        }
        this.x = nx; this.y = ny;
        for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !this.hit.has(e.id) && ptInRect(this.x, this.y, e, this.r)) { this.hit.add(e.id); e.hurt(this.dmg, sgn(this.vx) * 220, -120, 'saw'); sparks(this.x, this.y, 6, '#ffd36a'); G.fx.push({ type: 'hit', x: this.x, y: this.y, t: 0, max: 0.12 }); }
        if (G.boss && G.boss.alive() && G.boss.hit(this.x, this.y)) { this.bossT = (this.bossT || 0) - dt / 4; if (this.bossT <= 0) { this.bossT = 0.15; G.boss.hurt(this.dmg); sparks(this.x, this.y, 6, '#ffd36a'); } }
      }
      return;
    }
    if (this.kind === 'grenade') {
      this.vy += this.grav * dt; this.rot = (this.rot || 0) + this.vx * dt * 0.05;
      if (Math.random() < 0.5) P({ kind: 'smoke', x: this.x, y: this.y, vx: rand(-15, 15), vy: -30, life: 0.7, size: 7, drag: 1.5, col: 'rgba(220,205,170,' });
      for (let i = 0; i < 3; i++) {
        const nx = this.x + (this.vx * dt) / 3, ny = this.y + (this.vy * dt) / 3;
        const solidN = (x, y) => solidPx(x, y) || (tilePx(x, y) === '=' && this.vy > 0 && Math.floor(y / TS) !== Math.floor(this.y / TS));
        if (solidN(nx, ny)) {
          if (solidN(nx, this.y)) this.vx *= -0.55; else { this.vy *= -0.5; this.vx *= 0.75; }
          if (--this.bounces < 0 || Math.abs(this.vy) < 60) { this.pop(); return; }
          Sfx.clank(); break;
        }
        this.x = nx; this.y = ny;
        for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && ptInRect(this.x, this.y, e, this.r)) { this.pop(); return; }
        if (G.boss && G.boss.alive() && G.boss.hit(this.x, this.y)) { this.pop(); return; }
      }
      return;
    }
    if (this.kind === 'flame') { const k = Math.exp(-dt * 2.6); this.vx *= k; this.vy *= k; this.vy -= 120 * dt; this.size += dt * 70; }
    if (this.kind === 'rocket') {
      const sp = Math.min(1350, Math.hypot(this.vx, this.vy) + 2600 * dt);
      this.vx = Math.cos(this.a) * sp; this.vy = Math.sin(this.a) * sp;
      P({ kind: 'smoke', x: this.x - this.vx * 0.02, y: this.y - this.vy * 0.02, vx: rand(-20, 20), vy: rand(-30, 10), life: rand(0.5, 0.9), size: rand(8, 13), drag: 2, col: 'rgba(150,140,130,' });
      if (Math.random() < 0.6) P({ kind: 'fire', x: this.x - this.vx * 0.015, y: this.y - this.vy * 0.015, vx: 0, vy: 0, life: 0.12, size: 10, add: true });
    }
    if (this.kind === 'toll') { this.r += dt * 90; for (const s of G.eshots) if (!s.dead && s.owner !== 'p' && dist(s.x, s.y, this.x, this.y) < this.r + 10) { s.dead = true; sparks(s.x, s.y, 5, '#ffe2a0', 200); } }
    if (this.kind === 'plasma' && Math.random() < 0.9) P({ kind: 'fire', x: this.x + rand(-5, 5), y: this.y + rand(-5, 5), vx: -this.vx * 0.1, vy: -this.vy * 0.1, life: 0.25, size: 12, drag: 2, add: true, col: '#7ac8ff' });
    if (this.kind === 'sun' && Math.random() < 0.8) P({ kind: 'fire', x: this.x + rand(-8, 8), y: this.y + rand(-8, 8), vx: -this.vx * 0.1, vy: -this.vy * 0.1, life: 0.3, size: this.mini ? 10 : 18, drag: 2, add: true });
    if (this.kind === 'bolt' && Math.random() < 0.5) P({ kind: 'smoke', x: this.x, y: this.y, vx: 0, vy: -10, life: 0.3, size: 5, drag: 2, col: 'rgba(160,150,140,' });
    for (let i = 0; i < 4; i++) { this.x += (this.vx * dt) / 4; this.y += (this.vy * dt) / 4; if (this.check()) return; }
  }
  check() {
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0 || e.intangible || this.hit.has(e.id) || !ptInRect(this.x, this.y, e, this.r)) continue;
      if (e.blocks && e.blocks(this)) { sparks(this.x, this.y, 8, '#fff', 300); Sfx.clank(); this.dead = true; return true; }
      e.hurt(this.dmg * (this.exitus && e.elite ? 3 : 1), this.kind === 'flame' ? 0 : sgn(this.vx) * (this.kind === 'pellet' ? 260 : this.kind === 'toll' ? 700 : 200), this.kind === 'flame' ? 0 : this.kind === 'toll' ? -320 : -110, this.kind);
      if (this.kind !== 'flame') G.fx.push({ type: 'hit', x: this.x, y: this.y, t: 0, max: 0.12 });
      if (this.burn) e.burn = Math.max(e.burn || 0, this.burn);
      if (this.kind === 'sun' || this.kind === 'slashwave') sparks(this.x, this.y, 6, '#ffe9b0', 260);
      if (this.pierce) { this.hit.add(e.id); if (this.maxHits && this.hit.size >= this.maxHits) { this.pop(); return true; } continue; }
      this.pop(); return true;
    }
    const B = G.boss;
    if (B && B.alive() && !this.hit.has('boss') && B.hit(this.x, this.y)) {
      B.hurt(this.dmg * (this.exitus ? 3 : 1));
      if (this.pierce) this.hit.add('boss'); else { this.pop(); return true; }
    }
    for (const s of G.eshots) if (s.hp && s.shootable && !s.dead && s.owner !== 'p' && dist(s.x, s.y, this.x, this.y) < s.r + 6) { s.hp--; if (s.hp <= 0) s.burst(); if (!this.pierce) { this.pop(); return true; } }
    const tx = Math.floor(this.x / TS), ty = Math.floor(this.y / TS), c = tileAt(tx, ty);
    if (c === 'C' || c === 'B') { const pr = World.props.get(tx + ',' + ty); if (pr && !this.hit.has('p' + tx + ',' + ty)) { damageProp(pr, this.kind === 'flame' ? 0.15 : 1); this.hit.add('p' + tx + ',' + ty); } if (this.kind !== 'flame') { this.pop(); return true; } }
    if (isSolidT(c) && this.kind === 'toll') return false;
    if (isSolidT(c)) { if (this.kind === 'flame') { this.dead = true; if (Math.random() < 0.3) smoke(this.x, this.y, 1, 10); } else this.pop(); return true; }
    return false;
  }
  pop() {
    this.dead = true;
    if (this.kind === 'rocket') { explode(this.x, this.y, 125, { enemy: 10 * (this.dmgMul || 1), player: 0, boss: 10 * (this.dmgMul || 1) }); if (this.split) for (const d of [-0.6, 0, 0.6]) { const s2 = new Shot('micro', this.x, this.y, -Math.PI / 2 + d, { dmg: 3, speed: 420 }); G.shots.push(s2); } return; }
    if (this.kind === 'flame') return;
    if (this.kind === 'micro') { blastFx(this.x, this.y, 34); fire(this.x, this.y, 6, 6, 14); sparks(this.x, this.y, 6); Sfx.pop(); for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, this.x, this.y) < 50) e.hurt(this.dmg, sgn(e.cx - this.x) * 200, -150, 'boom'); return; }
    if (this.kind === 'saw') { impactFx(this.x, this.y, Math.atan2(this.vy, this.vx), 26, '255,230,170', 10); sparks(this.x, this.y, 14, '#ffe9b0', 400); for (let i = 0; i < 4; i++) gib(this.x, this.y, 'stone', { size: rand(2, 4), col: '#aaa', life: 1 }); return; }
    if (this.kind === 'slashwave') { sparks(this.x, this.y, 8, '#fff2cc', 300); return; }
    if (this.kind === 'toll') return;
    if (this.kind === 'plasma' && this.small) { sparks(this.x, this.y, 6, '#9ad8ff', 260); P({ kind: 'light', x: this.x, y: this.y, life: 0.1, size: 90, col: 'rgba(120,200,255,0.8)' }); if (this.arc) arcZap(this.x, this.y, 1, 1.2); return; }
    if (this.kind === 'plasma') { explode(this.x, this.y, 90, { enemy: 5 * (this.dm || 1), player: 0, boss: 5 * (this.dm || 1), col: '120,200,255', hot: '#dff4ff' }); P({ kind: 'light', x: this.x, y: this.y, life: 0.25, size: 260, col: 'rgba(120,200,255,0.9)' }); P({ kind: 'ring', x: this.x, y: this.y, life: 0.3, size: 100, col: '#bfe8ff' }); return; }
    if (this.kind === 'sun') {
      explode(this.x, this.y, this.mini ? 70 : 125, { enemy: this.mini ? 4 : 9, player: 0, boss: this.mini ? 4 : 9 });
      P({ kind: 'light', x: this.x, y: this.y, life: 0.3, size: 300, col: 'rgba(255,240,170,0.9)' });
      if (this.split) for (let i = 0; i < 4; i++) G.shots.push(new Shot('sun', this.x, this.y, -Math.PI / 4 - i * Math.PI / 2 + Math.PI, { speed: 420, life: 0.45, r: 12, dmg: 2, mini: true }));
      return;
    }
    if (this.kind === 'grenade' && this.cluster) for (let i = 0; i < 3; i++) G.shots.push(new Shot('grenade', this.x, this.y - 6, -Math.PI / 2 + (i - 1) * 0.7, { speed: 380, life: 0.55, r: 7, bounces: 0, dm: 3, small: true }));
    if (this.kind === 'grenade') { explode(this.x, this.y, this.small ? 60 : 100, { enemy: this.dm || 7, player: 0, boss: this.small ? 3 : 7 }); P({ kind: 'ring', x: this.x, y: this.y, life: 0.4, size: 120, col: '#f4e6c0' }); smoke(this.x, this.y, 8, 26, 'rgba(220,205,170,'); return; }
    if (this.kind === 'stake') {
      impactFx(this.x, this.y, this.a, 34, '255,240,200', 9); sparks(this.x, this.y, 12, '#ffd36a', 420); Sfx.clank(); G.addShake(3);
      if (this.boom && solidPx(this.x, this.y)) explode(this.x, this.y, 85, { enemy: 6, player: 0, boss: 6 });
      if (solidPx(this.x, this.y)) P({ kind: 'gib', gib: 'stake', x: this.x - Math.cos(this.a) * 14, y: this.y - Math.sin(this.a) * 14, rot: this.a, vx: 0, vy: 0, life: 4, grav: 0 });
      return;
    }
    if (this.splash) { fire(this.x, this.y, 5, 6, 14); for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.cx, e.cy, this.x, this.y) < 55 && !this.hit.has(e.id)) e.hurt(1.5, sgn(e.cx - this.x) * 150, -80, 'boom'); }
    const big = this.kind === 'bolt', ang = Math.atan2(this.vy, this.vx);
    impactFx(this.x, this.y, ang, big ? 30 : this.kind === 'slug' ? 18 : 14, this.kind === 'pellet' ? '255,140,50' : '255,200,100', big ? 8 : 5);
    sparks(this.x, this.y, big ? 10 : 4, '#ffd36a', big ? 380 : 240);
    P({ kind: 'flash', x: this.x, y: this.y, a: Math.atan2(this.vy, this.vx) + Math.PI, life: 0.07, size: big ? 46 : 24, add: true, burst: true });
    if (solidPx(this.x, this.y)) { for (let i = 0; i < (big ? 3 : 1); i++) gib(this.x - sgn(this.vx) * 6, this.y, 'stone', { size: rand(2, 4), life: 0.8, vx: -sgn(this.vx) * rand(80, 260), vy: rand(-300, -100) }); }
    if (big) { smoke(this.x, this.y, 3, 12); P({ kind: 'light', x: this.x, y: this.y, life: 0.1, size: 110, col: 'rgba(255,190,90,0.7)' }); P({ kind: 'ring', x: this.x, y: this.y, life: 0.2, size: 34, col: '#ffe2a0' }); Sfx.pop(); }
  }
}
function fireMelta(p, a, dmg, range) {
  const sh = p.shoulder();
  let x = sh.x + Math.cos(a) * 88, y = sh.y + Math.sin(a) * 88;
  const x0 = x, y0 = y, hit = new Set();
  for (let d = 0; d < range; d += 8) {
    x += Math.cos(a) * 8; y += Math.sin(a) * 8;
    if (solidPx(x, y)) { const c = tilePx(x, y); if (c === 'C' || c === 'B') { const pr = World.props.get(Math.floor(x / TS) + ',' + Math.floor(y / TS)); if (pr) damageProp(pr, 4); } fire(x, y, 6, 8, 16); sparks(x, y, 10, '#ffb040', 380); break; }
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !hit.has(e.id) && ptInRect(x, y, e, 16)) { hit.add(e.id); e.hurt(dmg * (1.15 - d / range * 0.4), Math.cos(a) * 340, -160, 'burn'); e.burn = Math.max(e.burn || 0, 1.2); fire(x, y, 6, 8, 16); }
    if (G.boss && G.boss.alive() && !hit.has('boss') && G.boss.hit(x, y)) { hit.add('boss'); G.boss.hurt(dmg); fire(x, y, 8, 10, 20); }
    for (const s of G.eshots) if (!s.dead && s.owner !== 'p' && dist(s.x, s.y, x, y) < (s.r || 8) + 10) { if (s.burst) s.burst(); else s.dead = true; }
  }
  G.fx.push({ type: 'melta', x0, y0, x1: x, y1: y, t: 0, max: 0.2 });
  P({ kind: 'light', x: (x0 + x) / 2, y: (y0 + y) / 2, life: 0.18, size: 260, col: 'rgba(255,150,60,0.85)' });
}
function fireSnipe(p, a, dmg, perk) { // Exitus: a hypersonic round that pierces every body in the line until it meets stone
  const sh = p.shoulder();
  let x = sh.x + Math.cos(a) * 104, y = sh.y + Math.sin(a) * 104;
  const x0 = x, y0 = y, hit = new Set(), hits = [];
  for (let d = 0; d < 1900; d += 6) {
    x += Math.cos(a) * 6; y += Math.sin(a) * 6;
    if (solidPx(x, y)) { const c = tilePx(x, y); if (c === 'C' || c === 'B') { const pr = World.props.get(Math.floor(x / TS) + ',' + Math.floor(y / TS)); if (pr) damageProp(pr, 8); } sparks(x, y, 14, '#fff2c0', 520); smoke(x, y, 4, 12); break; }
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !hit.has(e.id) && ptInRect(x, y, e, 6)) {
      hit.add(e.id); hits.push([x, y]);
      e.hurt(dmg * (perk && e.elite ? 3 : 1), Math.cos(a) * 520, -200, 'snipe');
      blood(x, y, 14, Math.cos(a)); sparks(x, y, 6, '#ffffff', 600);
      P({ kind: 'ring', x, y, life: 0.22, size: 46, col: '#ffffff' });
    }
    if (G.boss && G.boss.alive() && !hit.has('boss') && G.boss.hit(x, y)) { hit.add('boss'); hits.push([x, y]); G.boss.hurt(dmg * (perk ? 3 : 1)); sparks(x, y, 16, '#ffffff', 600); P({ kind: 'ring', x, y, life: 0.25, size: 70, col: '#ffffff' }); }
    for (const s of G.eshots) if (!s.dead && s.owner !== 'p' && dist(s.x, s.y, x, y) < (s.r || 8) + 6) { if (s.burst) s.burst(); else s.dead = true; }
  }
  G.fx.push({ type: 'tracer', x0, y0, x1: x, y1: y, hits, t: 0, max: 0.55 });
  const L = Math.hypot(x - x0, y - y0);
  for (let d = 30; d < L; d += 46) smoke(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d, 1, 7, 'rgba(200,190,175,');
  if (hits.length >= 2) G.addShake(4 + hits.length);
  return hits.length;
}
function deflagrate(x, y, dmg, depth, perk) { // a volkite kill bursts and ignites the heretics around it
  fire(x, y, 14, 22, 20); P({ kind: 'light', x, y, life: 0.16, size: 200, col: 'rgba(255,120,40,0.8)' }); P({ kind: 'ring', x, y, life: 0.22, size: 70, col: '#ffb060' }); Sfx.pop(); G.addShake(2);
  setTimeout(() => {
    if (G.player && G.player.dead) return;
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.intangible && dist(e.cx, e.cy, x, y) < 95 + e.w / 2) {
      e.hurt(dmg, sgn(e.cx - x) * 260, -200, 'boom'); e.burn = Math.max(e.burn || 0, perk ? 2.5 : 1.4);
      if (e.dead && (perk || depth < 3)) deflagrate(e.cx, e.cy, dmg, depth + 1, perk);
    }
  }, 70);
}
function fireVolkite(p, a, dmg, perk) {
  const sh = p.shoulder();
  let x = sh.x + Math.cos(a) * 92, y = sh.y + Math.sin(a) * 92;
  const x0 = x, y0 = y, hit = new Set(); let n = 0;
  for (let d = 0; d < 820 && n < 3; d += 8) {
    x += Math.cos(a) * 8; y += Math.sin(a) * 8;
    if (solidPx(x, y)) { const c = tilePx(x, y); if (c === 'C' || c === 'B') { const pr = World.props.get(Math.floor(x / TS) + ',' + Math.floor(y / TS)); if (pr) damageProp(pr, 4); } sparks(x, y, 10, '#ffb060', 380); break; }
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.intangible && !hit.has(e.id) && ptInRect(x, y, e, 6)) {
      hit.add(e.id); n++; e.hurt(dmg, Math.cos(a) * 300, -140, 'beam'); sparks(x, y, 8, '#ffd080', 300);
      if (e.dead) deflagrate(e.cx, e.cy, dmg * 0.8, 0, perk);
    }
    if (G.boss && G.boss.alive() && !hit.has('boss') && G.boss.hit(x, y)) { hit.add('boss'); n = 3; G.boss.hurt(dmg); sparks(x, y, 12, '#ffd080'); }
  }
  G.fx.push({ type: 'beam', x0, y0, x1: x, y1: y, w: 9, t: 0, max: 0.18, col: '#ff7a2a', glow: '255,120,40' });
  P({ kind: 'light', x: x0, y: y0, life: 0.12, size: 160, col: 'rgba(255,130,50,0.8)' });
}
function fireBeam(p, a, power) {
  const sh = p.shoulder(), dmg = 3 + 12 * power;
  let x = sh.x + Math.cos(a) * 92, y = sh.y + Math.sin(a) * 92;
  const x0 = x, y0 = y, hit = new Set();
  for (let d = 0; d < 1500; d += 10) {
    x += Math.cos(a) * 10; y += Math.sin(a) * 10;
    if (solidPx(x, y)) {
      const c = tilePx(x, y);
      if (c === 'C' || c === 'B') { const pr = World.props.get(Math.floor(x / TS) + ',' + Math.floor(y / TS)); if (pr) damageProp(pr, 3); }
      sparks(x, y, 12, '#bfe8ff', 400); break;
    }
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !hit.has(e.id) && ptInRect(x, y, e, 8 + power * 8)) { hit.add(e.id); e.hurt(dmg, Math.cos(a) * 300, -150, 'beam'); sparks(x, y, 6, '#bfe8ff'); }
    if (G.boss && G.boss.alive() && !hit.has('boss') && G.boss.hit(x, y)) { hit.add('boss'); G.boss.hurt(dmg); sparks(x, y, 10, '#bfe8ff'); }
    for (const s of G.eshots) if (s.shootable && !s.dead && dist(s.x, s.y, x, y) < s.r + 8) s.burst();
  }
  G.fx.push({ type: 'beam', x0, y0, x1: x, y1: y, w: 6 + power * 16, t: 0, max: 0.22 });
  P({ kind: 'light', x: x0, y: y0, life: 0.15, size: 120 + power * 120, col: 'rgba(160,220,255,0.8)' });
  G.addShake(3 + power * 7);
  p.vx -= Math.cos(a) * 200 * power;
}

function fireTesla(p, x0, y0, a, jumps, dmg) {
  const pts = [[x0, y0]], hitIds = new Set();
  let cx = x0, cy = y0, target = null, bd = 420;
  const consider = (tx, ty, ref, range, cone) => {
    const d = dist(cx, cy, tx, ty); if (d > range) return;
    if (cone && Math.abs(angDiff(a, Math.atan2(ty - cy, tx - cx))) > 0.55) return;
    if (!los(cx, cy, tx, ty)) return;
    if (d < bd) { bd = d; target = { x: tx, y: ty, ref }; }
  };
  for (let j = 0; j <= jumps; j++) {
    target = null; bd = j === 0 ? 420 : 240;
    for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !hitIds.has(e.id)) consider(e.cx, e.cy, e, bd, j === 0);
    if (G.boss && G.boss.alive() && !hitIds.has('boss')) consider(G.boss.cx !== undefined ? G.boss.cx : G.boss.x, G.boss.cy !== undefined ? G.boss.cy : G.boss.y, 'boss', bd, j === 0);
    if (!target) break;
    pts.push([target.x, target.y]);
    if (target.ref === 'boss') { hitIds.add('boss'); G.boss.hurt(dmg); }
    else { hitIds.add(target.ref.id); target.ref.hurt(dmg, 0, 0, 'tesla'); if (!target.ref.dead) target.ref.stunned(0.25); }
    sparks(target.x, target.y, 8, '#bfe8ff', 300); P({ kind: 'light', x: target.x, y: target.y, life: 0.12, size: 120, col: 'rgba(150,210,255,0.8)' });
    cx = target.x; cy = target.y; dmg *= 0.85;
  }
  if (pts.length === 1) { let x = x0, y = y0; for (let d = 0; d < 260 && !solidPx(x, y); d += 10) { x += Math.cos(a) * 10; y += Math.sin(a) * 10; } pts.push([x, y]); }
  G.fx.push({ type: 'zap', pts, t: 0, max: 0.14 });
}
