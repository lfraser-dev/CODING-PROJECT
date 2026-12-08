'use strict';
// MOR'KRUMB, THE LEAVENED ONE: Daemon-Crust of the Ninefold Bakery.
class Krumb {
  constructor(A) {
    this.A = A; this.name = 'Mor\u2019Krumb, the Leavened One'; this.sub = 'Daemon-Crust of the Ninefold Bakery'; this.col = ['#d060e0', '#6a1a7a']; this.x = A.spawnX * TS; this.y = -260; this.ty = A.spawnY;
    this.rx = 128; this.ry = 92; this.hp = this.maxHp = 520;
    this.state = 'intro'; this.st = 3.2; this.t = 0; this.flash = 0; this.stagger = 0; this.mouth = 0; this.look = 0;
    this.atkCd = 1.2; this.vx = 0; this.vy = 0; this.dead = false; this.deathT = 0; this.last = ''; this.phase = 1; this.phaseShown = 1;
    this.contactCd = 0; this.roared = false; this.boomT = 0;
  }
  alive() { return !this.dead && this.state !== 'intro' && this.state !== 'dying'; }
  hit(px, py, pad = 0) { const dx = (px - this.x) / (this.rx + pad), dy = (py - this.y) / (this.ry + pad); return dx * dx + dy * dy <= 1; }
  hitRect(r) { return this.hit(clamp(this.x, r.x, r.x + r.w), clamp(this.y, r.y, r.y + r.h)); }
  hurt(d) {
    if (!this.alive()) return;
    d *= 1.4; // the Gander's weapons bite deep into daemon-crust
    if (this.state === 'stagger') d *= 1.6;
    G.stats.score += Math.round(Math.min(d, Math.max(0, this.hp)) * 10); this.hp -= d; this.flash = 0.07;
    if (Math.random() < 0.5) gib(this.x + rand(-60, 60), this.y + rand(-40, 40), 'crumb', { size: rand(3, 7), life: 1.5 });
    if (this.hp <= 0) { this.hp = 0; this.die(); }
  }
  staggerNow() { if (!this.alive()) return; this.state = 'stagger'; this.stagger = 2.6; G.text(this.x, this.y - this.ry - 30, 'STAGGERED!', '#ffe27a', 34); }
  die() {
    this.state = 'dying'; this.deathT = 0; Sfx.roar(); G.freeze = 0.3; G.slow = 0.4; G.addShake(20);
    for (const s of G.eshots) s.dead = true;
    for (const e of G.enemies) if (!e.dead) e.hurt(99, 0, -400, 'boss');
    G.banner('DEMON SLAIN', 'The Gorge-Mother is unmade', 3);
  }
  left() { return (this.A.x0 + 1) * TS + this.rx; }
  right() { return this.A.x1 * TS - this.rx; }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A;
    this.look = Math.atan2(p.cy - this.y, p.cx - this.x);
    const f = this.hp / this.maxHp;
    this.phase = f > 0.6 ? 1 : f > 0.3 ? 2 : 3;
    if (this.alive() && this.phase > this.phaseShown && this.state !== 'slamFall') {
      this.phaseShown = this.phase; this.state = 'roar'; this.st = 1.3; Sfx.roar(); G.addShake(16); bossPhaseFx(this.x, this.y);
      G.text(this.x, this.y - this.ry - 40, this.phase === 2 ? 'THE HIDE SPLITS!' : 'IT RISES AGAIN!', '#e07aff', 40, { font: F_TITLE, max: 1.6 });
    }
    switch (this.state) {
      case 'intro':
        this.y = lerp(this.y, this.ty, 1 - Math.exp(-dt * 1.5)); this.st -= dt;
        if (this.st < 1.6 && !this.roared) { this.roared = true; Sfx.roar(); G.addShake(14); }
        this.mouth = this.roared ? 1 : 0.2;
        if (this.st <= 0) this.state = 'idle';
        break;
      case 'roar':
        this.mouth = 1; this.st -= dt; G.addShake(3);
        if (Math.random() < 0.3) gib(this.x + rand(-40, 40), this.y + 20, 'crumb', { size: rand(3, 6), life: 1.2 });
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 0.5; }
        break;
      case 'idle': {
        const tx = clamp(p.cx, this.left(), this.right()), max = 200 + this.phase * 50;
        this.vx = approach(this.vx, clamp((tx - this.x) * 1.4, -max, max), 650 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        this.y = lerp(this.y, this.ty + Math.sin(this.t * 1.7) * 24, 1 - Math.exp(-dt * 3));
        this.mouth = approach(this.mouth, 0.12, dt * 2);
        this.atkCd -= dt * (this.phase === 3 ? 1.45 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'spitWind':
        this.mouth = approach(this.mouth, 1, dt * 4); this.st -= dt; this.vx *= 0.9;
        if (this.st <= 0) { this.state = 'spit'; this.st = 0; this.volleys = this.phase + 1; }
        break;
      case 'spit':
        this.st -= dt;
        if (this.st <= 0) {
          if (this.volleys-- <= 0) { this.state = 'idle'; this.atkCd = 1.5; break; }
          this.st = 0.45;
          const n = 3 + this.phase * 2, base = Math.atan2(p.cy - (this.y + 22), p.cx - this.x), spread = 0.17;
          for (let i = 0; i < n; i++) G.eshots.push(new EShot('crumb', this.x, this.y + 22, base + (i - (n - 1) / 2) * spread + rand(-0.03, 0.03), 330 + this.phase * 40));
          Sfx.enemyShot(); Sfx.pop(); G.addShake(3);
        }
        break;
      case 'slamRise': {
        this.st -= dt; this.mouth = 0.5;
        this.y = lerp(this.y, this.ty - 100, 1 - Math.exp(-dt * 5));
        this.x = lerp(this.x, clamp(p.cx, this.left(), this.right()), 1 - Math.exp(-dt * 4));
        if (this.st <= 0) { this.state = 'slamFall'; this.vy = 0; }
        break;
      }
      case 'slamFall': {
        this.vy += 4200 * dt; this.y += this.vy * dt;
        const fy = A.floorY - this.ry * 0.86 + 6;
        if (this.y >= fy) {
          this.y = fy; this.state = 'slamStay'; this.st = 0.75;
          G.addShake(20); Sfx.boom(2); dust(this.x - 90, A.floorY, 10); dust(this.x + 90, A.floorY, 10);
          for (let i = 0; i < 12; i++) gib(this.x + rand(-100, 100), A.floorY - 10, 'crumb', { size: rand(4, 9), life: 1.6 });
          const sp = 480 + this.phase * 60;
          for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.x + d * this.rx * 0.8, A.floorY, d > 0 ? 0 : Math.PI, sp));
          if (this.phase === 3) setTimeout(() => { if (this.alive()) for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.x + d * this.rx * 0.8, A.floorY, d > 0 ? 0 : Math.PI, sp)); }, 450);
        }
        break;
      }
      case 'slamStay':
        this.st -= dt; this.mouth = 0.8;
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.3; }
        break;
      case 'summon':
        this.mouth = 1; this.st -= dt;
        if (!this.summoned && this.st < 0.8) {
          this.summoned = true;
          const list = this.phase === 3 ? ['servo', 'servo', 'rats'] : ['servo', 'servo'];
          list.forEach((tp, i) => {
            const x = clamp(this.x + (i - (list.length - 1) / 2) * 160, (A.x0 + 2) * TS, (A.x1 - 1) * TS);
            const y = tp === 'rats' ? A.floorY : this.y + 40;
            for (const e of spawnEnemy(tp, x, y)) { e.spawnT = 0.5; e.aggro = true; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.5 }); }
          });
          G.text(this.x, this.y - this.ry - 30, 'THE SPAWN DRAW NEAR!', '#e07aff', 26, { max: 1.6 });
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 2; }
        break;
      case 'orbs':
        this.mouth = 1; this.st -= dt; this.orbT -= dt;
        if (this.orbsLeft > 0 && this.orbT <= 0) {
          this.orbT = 0.28; this.orbsLeft--;
          G.eshots.push(new EShot('orb', this.x, this.y + 22, -Math.PI / 2 + rand(-1.2, 1.2), 210));
          Sfx.whirr();
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.6; }
        break;
      case 'rain':
        this.mouth = 0.7; this.st -= dt; this.rainT -= dt;
        if (this.rainT <= 0 && this.st > 0.8) {
          this.rainT = 0.24;
          const x = Math.random() < 0.45 ? p.cx + rand(-40, 40) : rand((A.x0 + 2) * TS, (A.x1 - 1) * TS);
          G.eshots.push(new EShot('rock', x, G.cam.y - 30, Math.PI / 2, 60, { grav: 1500 }));
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.4; }
        break;
      case 'stagger':
        this.stagger -= dt; this.vx = 0; this.mouth = 0.6;
        this.y = lerp(this.y, A.floorY - this.ry - 10, 1 - Math.exp(-dt * 3));
        if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.8; }
        break;
      case 'dying':
        this.deathT += dt; this.mouth = 1; this.flash = Math.sin(this.deathT * 30) > 0 ? 0.05 : 0;
        this.boomT -= dt;
        if (this.boomT <= 0) {
          this.boomT = 0.16;
          const ex = this.x + rand(-this.rx, this.rx) * 0.8, ey = this.y + rand(-this.ry, this.ry) * 0.8;
          fire(ex, ey, 10, 14, 24); smoke(ex, ey, 4, 22); Sfx.boom(0.8); G.addShake(8);
          for (let i = 0; i < 4; i++) gib(ex, ey, 'crumb', { size: rand(4, 10) });
        }
        if (this.deathT > 3.2 && !this.dead) {
          this.dead = true; G.flash = 1; G.flashCol = '#fff2c0'; G.addShake(26);
          explode(this.x, this.y, 220, { enemy: 0 });
          for (let i = 0; i < 60; i++) gib(this.x + rand(-80, 80), this.y + rand(-60, 60), 'crumb', { size: rand(5, 14), vx: rand(-700, 700), vy: rand(-1100, -200) });
          for (let i = 0; i < 4; i++) G.pickups.push(new Pickup(this.x + (i - 1.5) * 50, this.y, i % 2 ? 'bread' : 'zeal'));
          G.onBossDead(this);
        }
        break;
    }
    if (this.alive() && !p.dead && this.contactCd <= 0 && this.hitRect(p)) { p.hurt(this.state === 'slamFall' ? 2 : 1, this.x); this.contactCd = 0.6; }
  }
  choose() {
    const minions = G.enemies.filter((e) => !e.dead).length;
    let opts = ['spit', 'slam', 'spit', 'slam'];
    if (this.phase >= 2) { opts.push('orbs'); if (minions < 3) opts.push('summon'); }
    if (this.phase >= 3) opts.push('rain', 'rain', 'slam');
    opts = opts.filter((o) => o !== this.last);
    const a = pick(opts); this.last = a;
    switch (a) {
      case 'spit': this.state = 'spitWind'; this.st = 0.55; break;
      case 'slam': this.state = 'slamRise'; this.st = 0.8; G.text(this.x, this.y - this.ry - 20, '!!', '#ff5a3a', 40, { max: 0.7 }); break;
      case 'summon': this.state = 'summon'; this.st = 1.4; this.summoned = false; Sfx.roar(); break;
      case 'orbs': this.state = 'orbs'; this.st = 1.6; this.orbsLeft = 3 + this.phase; this.orbT = 0.3; break;
      case 'rain': this.state = 'rain'; this.st = 2.8; this.rainT = 0.3; Sfx.roar(); G.text(this.x, this.y - this.ry - 30, 'THE CEILING CRUMBLES!', '#ff9a5a', 28); break;
    }
  }
}

function bossPhaseFx(x, y) {
  G.flash = 0.45; G.flashCol = '#fff0e0'; G.slow = 0.35; G.freeze = Math.max(G.freeze, 0.12);
  G.fx.push({ type: 'phase', x, y, t: 0, max: 0.8 });
  for (const s of G.eshots) if (s.owner !== 'p') s.dead = true;
  sparks(x, y, 30, '#e07aff', 700);
}
// ---------- shared boss behaviour for the new bosses ----------
class BossBase {
  constructor(A, hp) {
    Object.assign(this, { A, hp, maxHp: hp, t: 0, flash: 0, state: 'intro', st: 0, dead: false, deathT: 0, boomT: 0, contactCd: 0, phase: 1, phaseShown: 1, face: -1, vx: 0, vy: 0, atkCd: 1.2, last: '', stagger: 0 });
  }
  alive() { return !this.dead && this.state !== 'intro' && this.state !== 'dying'; }
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  hit(px, py) { return ptInRect(px, py, this.box()); }
  hitRect(r) { return overlap(r, this.box()); }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  hurt(d) {
    if (!this.alive()) return;
    d *= 1.4; if (this.state === 'stagger') d *= 1.6;
    this.hp -= d; this.flash = 0.07; G.stats.score += Math.round(d * 10);
    if (this.hp <= 0) { this.hp = 0; this.die(); }
  }
  staggerNow() { if (!this.alive()) return; this.state = 'stagger'; this.stagger = 2.3; G.text(this.cx, this.y - 30, 'STAGGERED!', '#ffe27a', 34); }
  die() {
    this.state = 'dying'; this.deathT = 0; Sfx.roar(); G.freeze = 0.3; G.slow = 0.4; G.addShake(20);
    for (const s of G.eshots) s.dead = true;
    for (const e of G.enemies) if (!e.dead) e.hurt(99, 0, -400, 'boss');
    if (this.inTwin) { G.banner('A SISTER FALLS', 'The other is enraged!', 2.2); this.sibling && (this.sibling.enraged = true); }
    else G.banner(this.A.endsLevel ? 'DEMON SLAIN' : 'CHAMPION SLAIN', this.name + ' is no more', 3);
  }
  phaseCheck(t2, t3, msgs) {
    const f = this.hp / this.maxHp;
    this.phase = f > t2 ? 1 : f > t3 ? 2 : 3;
    if (this.alive() && this.phase > this.phaseShown) {
      this.phaseShown = this.phase; Sfx.roar(); G.addShake(16); bossPhaseFx(this.cx, this.cy);
      G.text(this.cx, this.y - 50, msgs[this.phase - 2], '#ff5a3a', 38, { font: F_TITLE, max: 1.6 });
      this.onPhase && this.onPhase(this.phase);
    }
  }
  dyingUpdate(dt) {
    this.deathT += dt; this.flash = Math.sin(this.deathT * 30) > 0 ? 0.05 : 0; this.boomT -= dt;
    if (this.boomT <= 0) {
      this.boomT = 0.17;
      const b = this.box(), ex = b.x + rand(b.w), ey = b.y + rand(b.h);
      fire(ex, ey, 10, 14, 24); smoke(ex, ey, 4, 22); Sfx.boom(0.8); G.addShake(8);
      this.dyingGib && this.dyingGib(ex, ey);
    }
    if (this.deathT > 2.6 && !this.dead) {
      this.dead = true; G.flash = 1; G.flashCol = '#fff2c0'; G.addShake(26);
      explode(this.cx, this.cy, 200, { enemy: 0 });
      this.finalGibs && this.finalGibs();
      for (let i = 0; i < 3; i++) G.pickups.push(new Pickup(this.cx + (i - 1) * 50, this.cy, i === 1 ? 'zeal' : 'bread'));
      if (!this.inTwin) G.onBossDead(this);
    }
  }
  contactCheck(dmg = 1) {
    const p = G.player;
    if (this.alive() && !p.dead && this.contactCd <= 0 && this.hitRect(p)) { p.hurt(dmg, this.cx); this.contactCd = 0.7; }
  }
  left() { return (this.A.x0 + 1.5) * TS; }
  right() { return (this.A.x1 - 0.5) * TS - this.w; }
}

// ---------- ABBESS SWANHILDE, the Cleaver Abbess (miniboss) ----------
class Abbess extends BossBase {
  constructor(A) {
    super(A, 280); this.name = 'Abbess Swanhilde'; this.sub = 'The Cleaver Abbess'; this.col = ['#e0e0e0', '#5a5a64'];
    this.w = 60; this.h = 122; this.x = A.spawnX * TS - 30; this.y = -200; this.face = -1; this.pose = 'idle'; this.onGround = false;
    this.st = 1.6;
  }
  dyingGib(x, y) { feathers(x, y, 6); blood(x, y, 6); }
  finalGibs() { feathers(this.cx, this.cy, 40); blood(this.cx, this.cy, 30); gib(this.cx, this.y, 'swanhead', { size: 10, vy: -900 }); gib(this.cx, this.cy, 'cleaver'); gib(this.cx, this.cy, 'cleaver'); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A, floor = A.floorY - this.h;
    this.phaseCheck(0.5, 0, ['SHE BECOMES WRATH!']);
    const grounded = () => { this.vy = Math.min(this.vy + 2600 * dt, 1400); this.y += this.vy * dt; if (this.y >= floor) { if (this.vy > 600) { G.addShake(10); dust(this.cx, A.floorY, 12); Sfx.boom(0.6); } this.y = floor; this.vy = 0; this.onGround = true; } else this.onGround = false; };
    switch (this.state) {
      case 'intro':
        grounded(); this.st -= dt; this.pose = 'idle';
        if (this.onGround && !this.landed) { this.landed = true; Sfx.hiss(); G.text(this.cx, this.y - 30, 'I WILL WEAR YOUR SKIN!', '#ff5a3a', 26, { max: 1.6 }); }
        if (this.st <= 0) this.state = 'idle';
        break;
      case 'idle': {
        grounded(); this.pose = 'walk';
        const want = p.cx > this.cx ? 1 : -1; this.face = want;
        const d = Math.abs(p.cx - this.cx);
        this.vx = approach(this.vx, d > 220 ? want * (150 + this.phase * 40) : d < 140 ? -want * 120 : 0, 900 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        this.atkCd -= dt * (this.phase === 2 ? 1.5 : 1) * (this.enraged ? 1.4 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'dashWind':
        grounded(); this.pose = 'windup'; this.vx = 0; this.st -= dt;
        if (Math.random() < 0.4) sparks(this.cx + rand(-20, 20), this.y + rand(0, 40), 1, '#ff5a3a', 100);
        if (this.st <= 0) { this.state = 'dash'; this.st = 0.55; this.vx = this.face * 980; Sfx.dash(); Sfx.slash(); this.hitDone = false; }
        break;
      case 'dash':
        grounded(); this.pose = 'lunge'; this.st -= dt;
        this.x += this.vx * dt;
        if (Math.random() < 0.8) P({ kind: 'streak', x: this.cx, y: this.y + rand(10, this.h - 10), vx: -this.face * 300, vy: 0, life: 0.18, size: 90, col: '#ff8a7a', add: true });
        if (!this.hitDone && !p.dead && overlap(this.box(), p)) { p.hurt(2, this.cx); this.hitDone = true; }
        if (this.x < this.left() || this.x > this.right() || this.st <= 0) { this.x = clamp(this.x, this.left(), this.right()); this.state = 'recover'; this.st = 0.6; if (this.combo > 0) { this.combo--; this.state = 'dashWind'; this.st = 0.25; this.face *= -1; } }
        break;
      case 'throw':
        grounded(); this.pose = this.st > 0.5 ? 'windup' : 'lunge'; this.st -= dt; this.vx = 0;
        if (this.st <= 0.5 && !this.thrown) {
          this.thrown = true; Sfx.slash();
          const n = this.phase === 2 ? 3 : 2, base = Math.atan2(p.cy - (this.y + 30), p.cx - this.cx);
          for (let i = 0; i < n; i++) G.eshots.push(new EShot('cleaver', this.cx, this.y + 30, base + (i - (n - 1) / 2) * 0.35, 620, { home: this }));
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.3; }
        break;
      case 'leap':
        this.pose = 'windup'; this.vy += 2600 * dt; this.y += this.vy * dt; this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        if (this.y >= floor && this.vy > 0) {
          this.y = floor; this.vy = 0; this.state = 'recover'; this.st = 0.7; G.addShake(16); Sfx.boom(1.2); dust(this.cx, A.floorY, 14);
          for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.cx + d * 30, A.floorY, d > 0 ? 0 : Math.PI, 520));
        }
        break;
      case 'recover': grounded(); this.pose = 'recover'; this.vx = approach(this.vx, 0, 2000 * dt); this.st -= dt; if (this.st <= 0) { this.state = 'idle'; this.atkCd = 0.9; } break;
      case 'stagger': grounded(); this.pose = 'idle'; this.stagger -= dt; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': grounded(); this.dyingUpdate(dt); break;
    }
    this.contactCheck(1);
  }
  choose() {
    let opts = ['dash', 'throw', 'leap', 'dash'].filter((o) => o !== this.last);
    const a = pick(opts); this.last = a;
    if (a === 'dash') { this.state = 'dashWind'; this.st = 0.55; this.combo = this.phase === 2 ? 2 : 0; G.text(this.cx, this.y - 20, '!', '#ff5a3a', 44, { max: 0.5 }); }
    if (a === 'throw') { this.state = 'throw'; this.st = 0.9; this.thrown = false; }
    if (a === 'leap') { const p = G.player; this.state = 'leap'; this.vy = -1250; this.vx = clamp((p.cx - this.cx) / 0.95, -700, 700); this.leapX = clamp(this.cx + this.vx * 0.96, this.left() + 25, this.right() + 25); Sfx.jump(); }
  }
}

// ---------- THE COO-TTLE WALKER (miniboss) ----------
class Walker extends BossBase {
  constructor(A) {
    super(A, 380); this.name = 'The Coo-ttle Walker'; this.sub = 'Piloted by Field-Marshal Coo'; this.col = ['#e0a050', '#7a4a1a'];
    this.w = 150; this.h = 200; this.x = A.spawnX * TS - 75; this.y = A.floorY - this.h; this.face = -1; this.walkPh = 0; this.aimA = Math.PI; this.muzzle = 0; this.gmuzzle = 0; this.spin = 0;
    this.state = 'intro'; this.st = 2.2; this.xFrom = A.x1 * TS + 100; this.xTo = this.x; this.x = this.xFrom;
  }
  box() { return { x: this.x + 10, y: this.y + 20, w: this.w - 20, h: this.h - 20 }; }
  dyingGib(x, y) { gib(x, y, 'gear', { size: rand(5, 9) }); sparks(x, y, 10); }
  finalGibs() { for (let i = 0; i < 12; i++) gib(this.cx, this.cy, 'gear', { size: rand(6, 12) }); for (let i = 0; i < 6; i++) gib(this.cx, this.cy, 'plate', { size: rand(8, 14) }); feathers(this.cx, this.y + 30, 20, '#9aa2b0'); gib(this.cx, this.y + 20, 'pighead', { vy: -1000 }); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt; this.muzzle -= dt; this.gmuzzle -= dt;
    const p = G.player, A = this.A;
    this.phaseCheck(0.5, 0, ['OVERDRIVE ENGAGED!']);
    const want = Math.atan2(p.cy - (this.y + 40), p.cx - (this.cx + this.face * 70));
    this.aimA = this.aimA + angDiff(this.aimA, want) * Math.min(1, dt * 4);
    if (Math.random() < 0.15) smoke(this.cx - this.face * 38, this.y - 30, 1, 14, 'rgba(70,60,55,');
    switch (this.state) {
      case 'intro':
        this.st -= dt; this.x = lerp(this.xFrom, this.xTo, 1 - Math.max(0, this.st - 0.4) / 1.8); this.vx = -60; this.walkPh += dt * 4;
        if (Math.floor(this.walkPh / Math.PI) !== Math.floor((this.walkPh - dt * 4) / Math.PI)) { G.addShake(5); Sfx.boom(0.3); }
        if (this.st <= 0) { this.state = 'idle'; this.vx = 0; Sfx.coo(); G.text(this.cx, this.y - 20, 'STRIDER ONLINE. KILL.', '#ff9a3a', 26, { max: 1.8 }); }
        break;
      case 'idle': {
        this.face = p.cx > this.cx ? 1 : -1;
        const tx = clamp(p.cx - this.w / 2 - this.face * 260, this.left(), this.right());
        this.vx = approach(this.vx, clamp(tx - this.x, -1, 1) * (70 + this.phase * 30), 300 * dt);
        if (Math.abs(tx - this.x) < 10) this.vx = approach(this.vx, 0, 400 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        if (Math.abs(this.vx) > 10) { const before = Math.floor(this.walkPh / Math.PI); this.walkPh += dt * 4; if (Math.floor(this.walkPh / Math.PI) !== before) { G.addShake(3); Sfx.boom(0.2); } }
        this.atkCd -= dt * (this.phase === 2 ? 1.4 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'cannon':
        this.st -= dt; this.vx = 0;
        if (this.st <= 0) {
          if (this.shots-- <= 0) { this.state = 'idle'; this.atkCd = 1.2; break; }
          this.st = 0.5;
          const mx = this.cx + this.face * 130, my = this.y + 40, dx = p.cx - mx, tFlight = clamp(Math.abs(dx) / 500, 0.6, 1.3);
          G.eshots.push(new EShot('shell', mx, my, 0, 0, { vx: dx / tFlight, vy: (p.cy - my - 0.5 * 850 * tFlight * tFlight) / tFlight, tx: p.cx, ty: groundBelow(p.cx) }));
          this.muzzle = 0.1; Sfx.boom(0.5); G.addShake(5); smoke(mx, my, 5, 16);
        }
        break;
      case 'gatling':
        this.st -= dt; this.vx = 0; this.spin += dt * 3;
        if (this.st < 2.0) {
          this.gT -= dt;
          if (this.gT <= 0) {
            this.gT = this.phase === 2 ? 0.06 : 0.09;
            const mx = this.cx - this.face * -20, my = this.y + 92;
            const a = Math.atan2(p.cy - my, p.cx - mx) + Math.sin(this.t * 6) * 0.25;
            G.eshots.push(new EShot('bullet', mx + Math.cos(a) * 80, my + Math.sin(a) * 80, a, 470)); this.gmuzzle = 0.04; Sfx.enemyShot();
          }
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.4; }
        break;
      case 'stomp':
        this.st -= dt; this.vx = 0;
        if (this.st <= 0.4 && !this.stomped) {
          this.stomped = true; G.addShake(16); Sfx.boom(1.4); dust(this.cx, A.floorY, 16);
          for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.cx + d * 70, A.floorY, d > 0 ? 0 : Math.PI, 560));
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1; }
        break;
      case 'missiles':
        this.st -= dt; this.vx = 0; this.mT -= dt;
        if (this.mT <= 0 && this.mLeft > 0) { this.mLeft--; this.mT = 0.25; G.eshots.push(new EShot('missile', this.cx - this.face * 38, this.y - 20, -Math.PI / 2 + rand(-0.5, 0.5), 300)); Sfx.rocket(); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.5; }
        break;
      case 'stagger': this.stagger -= dt; this.vx = 0; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); break;
    }
    this.contactCheck(1);
  }
  choose() {
    const p = G.player, close = Math.abs(p.cx - this.cx) < 180;
    let opts = close ? ['stomp', 'stomp', 'gatling'] : ['cannon', 'gatling', 'stomp'];
    if (this.phase === 2) opts.push('missiles');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if (a === 'cannon') { this.state = 'cannon'; this.st = 0.5; this.shots = this.phase === 2 ? 4 : 3; }
    if (a === 'gatling') { this.state = 'gatling'; this.st = 2.6; this.gT = 0; Sfx.whirr(); }
    if (a === 'stomp') { this.state = 'stomp'; this.st = 0.9; this.stomped = false; G.text(this.cx, this.y - 10, '!!', '#ff5a3a', 40, { max: 0.6 }); }
    if (a === 'missiles') { this.state = 'missiles'; this.st = 1.6; this.mLeft = 4; this.mT = 0.2; }
  }
}

// ---------- LORD CYGNAR, THE BLACK SWAN (final boss) ----------
class BlackSwan extends BossBase {
  constructor(A) {
    super(A, 760); this.name = 'Lord Cygnar, the Black Swan'; this.sub = 'King of the Heretic Flock'; this.col = ['#b04ad0', '#3a0a4a'];
    this.w = 160; this.h = 130; this.x = A.spawnX * TS; this.y = -300; this.ty = 10.4 * TS; this.st = 3.4; this.face = -1;
  }
  box() { return { x: this.x - 70, y: this.y - 52, w: 140, h: 104 }; }
  get cx() { return this.x; }
  get cy() { return this.y; }
  left() { return (this.A.x0 + 4) * TS; }
  right() { return (this.A.x1 - 3) * TS; }
  dyingGib(x, y) { feathers(x, y, 8, '#2a222c'); }
  finalGibs() { feathers(this.x, this.y, 80, '#2a222c'); blood(this.x, this.y, 30, 0, '#3a0a4a'); for (let i = 0; i < 6; i++) gib(this.x, this.y, 'gear', { size: rand(5, 9), col: C.gold }); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A;
    this.phaseCheck(0.65, 0.3, ['THE SKY DARKENS!', 'HIS HYMN UNMAKES ALL!']);
    if (this.state !== 'dive') this.face = p.cx > this.x ? 1 : -1;
    if (Math.random() < 0.3) P({ kind: 'gib', gib: 'feather', col: '#2a222c', x: this.x + rand(-120, 120), y: this.y + rand(-40, 40), vx: rand(-40, 40), vy: rand(20, 80), life: 2, size: rand(4, 7), rot: rand(TAU), vr: rand(-4, 4), grav: 80, drag: 1.5, sway: rand(TAU) });
    switch (this.state) {
      case 'intro':
        this.y = lerp(this.y, this.ty, 1 - Math.exp(-dt * 1.4)); this.st -= dt;
        if (this.st < 1.8 && !this.roared) { this.roared = true; Sfx.roar(); Sfx.caw(); G.addShake(16); G.text(this.x, this.y - 140, 'KNEEL, WARDEN!', '#e07aff', 34, { font: F_TITLE, max: 2 }); }
        if (this.st <= 0) this.state = 'idle';
        break;
      case 'idle': {
        const tx = clamp(p.cx - this.face * 220, this.left(), this.right());
        this.vx = approach(this.vx, clamp((tx - this.x) * 1.4, -260, 260), 600 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        this.y = lerp(this.y, this.ty + Math.sin(this.t * 1.8) * 30, 1 - Math.exp(-dt * 3));
        this.atkCd -= dt * (this.phase === 3 ? 1.2 : this.phase === 2 ? 1.05 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'feathers':
        this.st -= dt;
        if (this.st <= 0) {
          if (this.vol-- <= 0) { this.state = 'idle'; this.atkCd = 1.9; break; }
          this.st = 0.55;
          const n = 3 + this.phase, hx = this.x + this.face * 60, hy = this.y - 95, base = Math.atan2(p.cy - hy, p.cx - hx);
          for (let i = 0; i < n; i++) G.eshots.push(new EShot('feather', hx, hy, base + (i - (n - 1) / 2) * 0.17, 360 + this.phase * 20));
          Sfx.slash(); Sfx.caw();
        }
        break;
      case 'diveWind':
        this.st -= dt; this.y = lerp(this.y, A.floorY - 70, 1 - Math.exp(-dt * 5));
        this.x = lerp(this.x, this.diveFrom, 1 - Math.exp(-dt * 5));
        if (this.st <= 0) { this.state = 'dive'; this.vx = this.face * (900 + this.phase * 100); Sfx.dash(); Sfx.roar(); }
        break;
      case 'dive':
        this.x += this.vx * dt;
        if (Math.random() < 0.9) P({ kind: 'streak', x: this.x, y: this.y + rand(-50, 50), vx: -this.face * 300, vy: 0, life: 0.2, size: 140, col: '#c070e0', add: true });
        if ((this.face > 0 && this.x > this.right()) || (this.face < 0 && this.x < this.left())) { this.state = 'idle'; this.atkCd = 1.7; if (this.dives-- > 0) { this.state = 'diveWind'; this.st = 0.45; this.face *= -1; this.diveFrom = this.x; } }
        this.contactCheck(1);
        break;
      case 'summon':
        this.st -= dt;
        if (!this.summoned && this.st < 0.6) {
          this.summoned = true;
          const list = this.phase >= 2 ? ['brute', 'swan'] : ['swan', 'crow'];
          list.forEach((tp, i) => { const x = clamp(this.x + (i - 1) * 220, (A.x0 + 3) * TS, (A.x1 - 2) * TS); for (const e of spawnEnemy(tp, x, A.floorY)) { e.spawnT = 0.6; e.aggro = true; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.6 }); } });
          G.text(this.x, this.y - 140, 'RISE, MY LEGION!', '#e07aff', 30);
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 2; }
        break;
      case 'rain':
        this.st -= dt; this.rT -= dt;
        if (this.rT <= 0 && this.st > 0.6) { this.rT = 0.42; const x = Math.random() < 0.4 ? p.cx + rand(-50, 50) : rand((A.x0 + 2) * TS, (A.x1 - 1) * TS); G.eshots.push(new EShot('rock', x, G.cam.y - 30, Math.PI / 2, 60, { grav: 1500, style: 'dark' })); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.4; }
        break;
      case 'hymn':
        this.st -= dt; this.y = lerp(this.y, this.ty - 30, 1 - Math.exp(-dt * 3));
        if (this.st <= 1.6 && !this.sang) { this.sang = true; for (let i = 0; i < 2; i++) setTimeout(() => { if (this.alive()) { G.eshots.push(new EShot('ring', this.x, this.y, 0, 0)); Sfx.roar(); G.addShake(8); } }, i * 900); G.text(this.x, this.y - 150, 'DASH THROUGH THE HYMN!', '#ffe27a', 24, { max: 2 }); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.2; }
        break;
      case 'stagger': this.stagger -= dt; this.y = lerp(this.y, A.floorY - 90, 1 - Math.exp(-dt * 3)); if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); this.y += 40 * dt; break;
    }
    if (this.state !== 'dive') this.contactCheck(1);
  }
  choose() {
    const minions = G.enemies.filter((e) => !e.dead).length;
    let opts = ['feathers', 'dive', 'feathers'];
    if (minions < 3) opts.push('summon');
    if (this.phase >= 2) opts.push('rain', 'dive');
    if (this.phase >= 3) opts.push('hymn');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if (a === 'feathers') { this.state = 'feathers'; this.st = 0.6; this.vol = 1 + Math.ceil(this.phase / 2); }
    if (a === 'dive') { const p = G.player; this.face = p.cx > this.x ? 1 : -1; this.diveFrom = this.face > 0 ? this.left() : this.right(); this.state = 'diveWind'; this.st = 1.0; this.dives = Math.min(1, this.phase - 1); G.text(this.x, this.y - 140, '!!', '#ff5a3a', 44, { max: 0.7 }); }
    if (a === 'summon') { this.state = 'summon'; this.st = 1.3; this.summoned = false; Sfx.roar(); }
    if (a === 'rain') { this.state = 'rain'; this.st = 2.2; this.rT = 0.3; G.text(this.x, this.y - 140, 'THE SKY FALLS!', '#ff9a5a', 28); }
    if (a === 'hymn') { this.state = 'hymn'; this.st = 2.6; this.sang = false; }
  }
}
// ---------- SISTER IGNATIA, the Pyre Abbess (miniboss) ----------
class Ignatia extends Abbess {
  constructor(A) { super(A); this.name = 'Sister Ignatia'; this.sub = 'The Pyre Abbess'; this.col = ['#ff8a3a', '#7a1a08']; this.hp = this.maxHp = 340; this.fire = true; this.trailT = 0; }
  update(dt) {
    super.update(dt);
    if (Math.random() < 0.5) P({ kind: 'fire', x: this.cx + rand(-20, 20), y: this.y + rand(10, this.h), vx: rand(-20, 20), vy: -rand(60, 160), life: rand(0.3, 0.6), size: rand(8, 14), drag: 1, add: true });
    if (this.state === 'dash') { this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.07; G.eshots.push(new EShot('flamepatch', this.cx, this.A.floorY, 0, 0)); } }
  }
}
// ---------- HERESIARCH HERONIMUS, Prophet of the Broken Halo (final boss) ----------
class Heron extends BossBase {
  constructor(A) {
    super(A, 800); this.name = 'Heresiarch Heronimus'; this.sub = 'Prophet of the Broken Halo'; this.col = ['#e0583a', '#5a0a10'];
    this.w = 86; this.h = 262; this.x = A.spawnX * TS - 43; this.y = A.floorY - this.h; this.face = -1; this.st = 2.8; this.alpha = 0; this.walkPh = 0;
  }
  box() { return { x: this.x + 6, y: this.y + 50, w: this.w - 12, h: this.h - 50 }; }
  dyingGib(x, y) { feathers(x, y, 6, '#d8d0c0'); sparks(x, y, 8, '#c070ff'); }
  finalGibs() { feathers(this.cx, this.cy, 60, '#d8d0c0'); blood(this.cx, this.cy, 30, 0); for (let i = 0; i < 5; i++) gib(this.cx, this.cy, 'chunk', { col: C.robe, size: rand(8, 12) }); sparks(this.cx, this.cy, 40, '#c070ff', 700); }
  staffTip() { return { x: this.cx + this.face * 56, y: this.y - 34 }; }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A;
    this.phaseCheck(0.6, 0.3, ['THE HALO SHATTERS!', 'WITNESS THE TRUE FAITH!']);
    if (Math.random() < 0.25) { const s = this.staffTip(); P({ kind: 'smoke', x: s.x + rand(-6, 6), y: s.y + 20, vx: rand(-20, 20), vy: -40, life: 1.2, size: 10, drag: 1, col: 'rgba(170,110,200,' }); }
    switch (this.state) {
      case 'intro':
        this.st -= dt; this.alpha = clamp(1 - (this.st - 1.2) / 1.2, 0, 1);
        if (Math.random() < 0.6) smoke(this.cx + rand(-40, 40), this.y + rand(40, this.h), 1, 24, 'rgba(120,60,140,');
        if (this.st < 1.2 && !this.spoke) { this.spoke = true; Sfx.chant(); G.text(this.cx, this.y - 30, 'YOUR ORDER IS DUST, WARDEN.', '#e080ff', 28, { font: F_TITLE, max: 2 }); }
        if (this.st <= 0) this.state = 'idle';
        break;
      case 'idle': {
        this.face = p.cx > this.cx ? 1 : -1;
        const d = Math.abs(p.cx - this.cx), want = d > 420 ? this.face : d < 240 ? -this.face : 0;
        this.vx = approach(this.vx, want * (80 + this.phase * 20), 300 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        if (Math.abs(this.vx) > 10) this.walkPh += dt * 4;
        this.atkCd -= dt * (this.phase === 3 ? 1.25 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'sweepWind': this.st -= dt; this.vx = 0; if (this.st <= 0) { this.state = 'sweep'; this.st = 0.3; Sfx.whoosh(true); this.hitDone = false; } break;
      case 'sweep': {
        this.st -= dt;
        const hb = { x: this.face > 0 ? this.cx : this.cx - 210, y: this.y + 30, w: 210, h: this.h - 30 };
        if (!this.hitDone && !p.dead && overlap(hb, p)) { p.hurt(2, this.cx); this.hitDone = true; }
        if (this.st <= 0) { this.state = 'recover'; this.st = 0.7; G.addShake(6); for (const d of [this.face]) G.eshots.push(new EShot('wave', this.cx + d * 120, A.floorY, d > 0 ? 0 : Math.PI, 500, { style: 'dark' })); }
        break;
      }
      case 'pillars':
        this.st -= dt; this.vx = 0;
        if (!this.cast && this.st < 0.5) {
          this.cast = true; Sfx.chant(); const n = 3 + this.phase;
          for (let i = 0; i < n; i++) { const x = clamp(p.cx + (i - (n - 1) / 2) * 150 + rand(-20, 20), (A.x0 + 2) * TS, (A.x1 - 1) * TS); G.eshots.push(new EShot('pillar', x, A.floorY, 0, 0, { warn: 0.95 + i * 0.08 })); }
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.6; }
        break;
      case 'hex':
        this.st -= dt; this.vx = 0;
        if (!this.cast && this.st < 0.4) {
          this.cast = true; Sfx.hex(); const s = this.staffTip(), n = 3 + this.phase, base = Math.atan2(p.cy - s.y, p.cx - s.x);
          for (let i = 0; i < n; i++) G.eshots.push(new EShot('hex', s.x, s.y, base + (i - (n - 1) / 2) * 0.3, 220));
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.5; }
        break;
      case 'vanish':
        this.st -= dt; this.alpha = clamp(this.st / 0.4, 0, 1);
        if (this.st <= 0) {
          this.x = clamp(p.cx + (p.cx < (A.x0 + A.x1) * TS / 2 ? 320 : -320) - this.w / 2, this.left(), this.right());
          smoke(this.cx, this.cy, 14, 30, 'rgba(120,60,140,'); this.state = 'appear'; this.st = 0.4; Sfx.whoosh(true);
        }
        break;
      case 'appear': this.st -= dt; this.alpha = 1 - clamp(this.st / 0.4, 0, 1); if (this.st <= 0) { this.alpha = 1; this.state = 'hex'; this.st = 0.7; this.cast = false; } break;
      case 'summon':
        this.st -= dt;
        if (!this.cast && this.st < 0.6) {
          this.cast = true; Sfx.chant();
          for (const [tp, dx] of [['zealot', -200], ['preacher', 200]]) { const x = clamp(this.cx + dx, (A.x0 + 3) * TS, (A.x1 - 2) * TS); for (const e of spawnEnemy(tp, x, A.floorY)) { e.spawnT = 0.6; e.aggro = true; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.6 }); } }
          G.text(this.cx, this.y - 30, 'RISE, DAMNED!', '#e080ff', 28);
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 2; }
        break;
      case 'recover': this.st -= dt; if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.1; } break;
      case 'stagger': this.stagger -= dt; this.vx = 0; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); break;
    }
    if (this.alpha > 0.5) this.contactCheck(1);
  }
  alive() { return super.alive() && this.state !== 'vanish' && this.state !== 'appear'; }
  choose() {
    const p = G.player, close = Math.abs(p.cx - this.cx) < 230;
    let opts = close ? ['sweep', 'sweep', 'vanish'] : ['pillars', 'hex', 'vanish'];
    if (this.phase >= 3) opts.push('pillars');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if (a === 'sweep') { this.state = 'sweepWind'; this.st = 0.65; this.face = p.cx > this.cx ? 1 : -1; }
    if (a === 'pillars') { this.state = 'pillars'; this.st = 1.0; this.cast = false; G.text(this.cx, this.y - 20, 'BURN!', '#ff6a5a', 32, { max: 0.8 }); }
    if (a === 'hex') { this.state = 'hex'; this.st = 0.8; this.cast = false; }
    if (a === 'vanish') { this.state = 'vanish'; this.st = 0.4; smoke(this.cx, this.cy, 14, 30, 'rgba(120,60,140,'); }
    if (a === 'summon') { this.state = 'summon'; this.st = 1.2; this.cast = false; }
  }
}
// ---------- champions & bosses of Acts II and III ----------
class Warlord extends BossBase {
  constructor(A) {
    super(A, 440); this.name = 'Gorehorn the Warlord'; this.sub = 'Brute-King of the Foundry'; this.col = ['#c8a050', '#5a3a10'];
    this.w = 80; this.h = 136; this.x = A.spawnX * TS - 40; this.y = -200; this.face = -1; this.st = 1.4; this.onGround = false; this.vy = 0;
  }
  dyingGib(x, y) { blood(x, y, 6); gib(x, y, 'plate', { size: rand(8, 12) }); }
  finalGibs() { feathers(this.cx, this.cy, 40); blood(this.cx, this.cy, 40, 0); for (let i = 0; i < 8; i++) gib(this.cx, this.cy, 'plate', { size: rand(9, 15) }); gib(this.cx, this.y, 'swanhead', { size: 12, vy: -900 }); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt; this.shieldT = (this.shieldT || 0) - dt;
    const p = G.player, A = this.A, floor = A.floorY - this.h;
    this.phaseCheck(0.5, 0, [this.alt ? 'SKULLHORN IS ENRAGED!' : 'GOREHORN IS ENRAGED!']);
    const ground = () => { this.vy = Math.min(this.vy + 2600 * dt, 1500); this.y += this.vy * dt; if (this.y >= floor) { if (this.vy > 500) { G.addShake(14); Sfx.boom(1); dust(this.cx, A.floorY, 14); } this.y = floor; this.vy = 0; this.onGround = true; } };
    ground();
    switch (this.state) {
      case 'intro': this.st -= dt; if (this.onGround && !this.roared) { this.roared = true; Sfx.roar(); Sfx.grunt(); G.text(this.cx, this.y - 30, 'I WILL BREAK THEE!', '#ff5a3a', 30, { max: 1.6 }); } if (this.st <= 0 && this.onGround) this.state = 'idle'; break;
      case 'idle': {
        this.face = p.cx > this.cx ? 1 : -1;
        const d = Math.abs(p.cx - this.cx);
        this.vx = approach(this.vx, d > 140 ? this.face * (90 + this.phase * 30) : 0, 600 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        this.walkT = (this.walkT || 0) + Math.abs(this.vx) * dt;
        this.atkCd -= dt * (this.phase === 2 ? 1.4 : 1);
        if (this.atkCd <= 0 && !p.dead) { const opts = d < 200 ? ['smash', 'smash', 'charge'] : ['charge', 'leap', 'smash']; const a = pick(opts.filter((o) => o !== this.last)); this.last = a;
          if (a === 'smash') { this.state = 'smashWind'; this.st = 0.7; }
          if (a === 'charge') { this.state = 'chargeWind'; this.st = 0.8; Sfx.grunt(); }
          if (a === 'leap') { this.state = 'leap'; this.vy = -1200; this.vx = clamp((p.cx - this.cx) / 1.0, -650, 650); this.onGround = false; this.leapX = clamp(this.cx + this.vx, this.left() + 40, this.right() + 40); Sfx.jump(); } }
        break;
      }
      case 'smashWind': this.vx = 0; this.st -= dt; if (this.st <= 0) { this.state = 'recover'; this.st = 0.9; G.addShake(16); Sfx.boom(1.3); dust(this.cx + this.face * 80, A.floorY, 14);
        const hb = { x: this.face > 0 ? this.cx : this.cx - 150, y: this.y, w: 150, h: this.h }; if (!p.dead && overlap(hb, p)) p.hurt(2, this.cx);
        for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.cx + d * 60, A.floorY, d > 0 ? 0 : Math.PI, 540)); } break;
      case 'chargeWind': this.vx = 0; this.st -= dt; this.face = p.cx > this.cx ? 1 : -1; if (Math.random() < 0.4) dust(this.cx - this.face * 30, A.floorY, 1); if (this.st <= 0) { this.state = 'charge'; this.vx = this.face * (620 + this.phase * 80); } break;
      case 'charge':
        this.x += this.vx * dt; if (Math.random() < 0.6) dust(this.cx - this.face * 30, A.floorY, 1);
        if (!p.dead && this.contactCd <= 0 && overlap(this.box(), p)) { p.hurt(2, this.cx); this.contactCd = 0.8; }
        if (this.x <= this.left() || this.x >= this.right()) { this.x = clamp(this.x, this.left(), this.right()); this.state = 'dazed'; this.st = 1.8; G.addShake(18); Sfx.boom(1.2); Sfx.clank(); sparks(this.cx + this.face * 40, this.cy, 20, '#fff'); G.text(this.cx, this.y - 20, 'DAZED!', '#ffe27a', 34); for (let i = 0; i < 4; i++) G.eshots.push(new EShot('rock', clamp(p.cx + (i - 1.5) * 160, this.left(), this.right() + this.w), G.cam.y - 30, Math.PI / 2, 60, { grav: 1500, style: 'dark', warn: 0.6 })); }
        break;
      case 'dazed': this.vx = 0; this.st -= dt; if (this.st <= 0) { this.state = 'idle'; this.atkCd = 0.8; } break;
      case 'leap': this.x = clamp(this.x + this.vx * dt, this.left(), this.right()); if (this.onGround) { this.state = 'recover'; this.st = 0.7; for (const d of [-1, 1]) G.eshots.push(new EShot('wave', this.cx + d * 50, A.floorY, d > 0 ? 0 : Math.PI, 560)); } break;
      case 'recover': this.vx = 0; this.st -= dt; if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.1; } break;
      case 'stagger': this.stagger -= dt; this.vx = 0; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); break;
    }
    if (this.state !== 'charge') this.contactCheck(1);
  }
  hurt(d) { super.hurt(this.state === 'dazed' ? d * 1.5 : d); }
}
class WalkerMk2 extends Walker {
  constructor(A) { super(A); this.name = 'Coo-ttle Walker Mk. II'; this.sub = 'Now with more guns'; this.col = ['#ffd36a', '#8c6a1e']; this.hp = this.maxHp = 520; this.mk2 = true; }
  choose() { super.choose(); if (this.state === 'cannon') this.shots = 4; if (this.state === 'gatling') this.st = 2.2; if (Math.random() < 0.3 && this.state !== 'missiles') { this.state = 'missiles'; this.st = 1.6; this.mLeft = 3; this.mT = 0.2; } }
}
class HeronShade extends Heron {
  constructor(A) { super(A); this.name = 'The Heresiarch\u2019s Echo'; this.sub = 'A prophet that will not stay dead'; this.col = ['#b080ff', '#3a1a6a']; this.hp = this.maxHp = 460; this.shade = true; }
  choose() { super.choose(); if (this.state === 'summon') { this.state = 'hex'; this.st = 0.8; this.cast = false; } }
}
class Twins {
  constructor(A) {
    this.A = A; this.name = 'The Cleaver Sisters'; this.sub = 'Swanhilde and Ignatia, risen together'; this.col = ['#f0d0c0', '#7a1a08'];
    const a = new Abbess(A), b = new Ignatia(A); a.x -= 260; b.x += 260; b.st = 2.2;
    a.inTwin = b.inTwin = true; a.sibling = b; b.sibling = a; a.hp = a.maxHp = 300; b.hp = b.maxHp = 300;
    this.subs = [a, b]; this.maxHp = 600; this.dead = false; this.t = 0; this.last = a;
  }
  get hp() { return this.subs.reduce((s, b) => s + Math.max(0, b.hp), 0); }
  get state() { return this.subs.every((b) => b.state === 'intro') ? 'intro' : this.subs.every((b) => b.dead || b.state === 'dying') ? 'dying' : 'idle'; }
  get flash() { return Math.max(...this.subs.map((b) => b.flash)); }
  get phase() { return this.subs.filter((b) => b.alive()).length === 1 ? 2 : 1; }
  get cx() { const al = this.subs.filter((b) => !b.dead); return al.length ? al.reduce((s, b) => s + b.cx, 0) / al.length : this.subs[0].cx; }
  get cy() { return this.subs[0].cy; }
  get x() { return this.cx; }
  get y() { return this.subs[0].y; }
  alive() { return this.subs.some((b) => b.alive()); }
  hit(x, y) { for (const b of this.subs) if (b.alive() && b.hit(x, y)) { this.last = b; return true; } return false; }
  hitRect(r) { for (const b of this.subs) if (b.alive() && b.hitRect(r)) { this.last = b; return true; } return false; }
  hurt(d) { if (this.last && this.last.alive()) this.last.hurt(d); }
  staggerNow() { this.subs.forEach((b) => b.staggerNow()); }
  update(dt) {
    this.t += dt;
    for (const b of this.subs) if (!b.dead) b.update(dt);
    if (!this.dead && this.subs.every((b) => b.dead)) { this.dead = true; G.banner('DEMON SLAIN', 'The Matron Sisters are no more', 3); G.onBossDead(this); }
  }
}
// ---------- THE HOLLOW GOD-GANDER (final boss) ----------
class GodGander extends BossBase {
  constructor(A) {
    super(A, 1300); this.name = 'The Hollow God-Gander'; this.sub = 'The heresy\u2019s final lie: a god with nothing inside'; this.col = ['#ffd36a', '#6a1a7a'];
    this.x = A.spawnX * TS; this.y = -400; this.ty = A.floorY - 430; this.st = 3.6; this.rx = 110; this.ry = 90;
    const hy = A.floorY - 240;
    this.hands = [-1, 1].map((s) => ({ s, x: this.x + s * 300, y: hy, tx: this.x + s * 300, ty: hy, state: 'hover', st: 0, vx: 0 }));
    this.beam = null;
  }
  get cx() { return this.x; }
  get cy() { return this.y; }
  box() { return { x: this.x - this.rx, y: this.y - this.ry, w: this.rx * 2, h: this.ry * 2 }; }
  hit(px, py) { const dx = (px - this.x) / this.rx, dy = (py - this.y) / this.ry; return dx * dx + dy * dy <= 1; }
  hitRect(r) { return this.hit(clamp(this.x, r.x, r.x + r.w), clamp(this.y, r.y, r.y + r.h)); }
  left() { return (this.A.x0 + 3) * TS; }
  right() { return (this.A.x1 - 2) * TS; }
  dyingGib(x, y) { gib(x, y, 'stone', { size: rand(6, 12), col: C.gold }); sparks(x, y, 10, '#ffd36a'); }
  finalGibs() { for (let i = 0; i < 30; i++) gib(this.x + rand(-100, 100), this.y + rand(-80, 80), 'stone', { size: rand(8, 18), vx: rand(-800, 800), vy: rand(-1000, -200) }); sparks(this.x, this.y, 60, '#ffd36a', 900); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A, fl = A.floorY;
    this.phaseCheck(0.65, 0.3, ['THE GOLD CRACKS!', 'THERE WAS NEVER ANYTHING INSIDE!']);
    const hoverY = this.ty + (this.phase === 3 ? 70 : 0) + Math.sin(this.t * 1.3) * 18;
    if (this.state !== 'dying') { this.y = lerp(this.y, this.state === 'intro' ? this.ty : hoverY, 1 - Math.exp(-dt * (this.state === 'intro' ? 1.2 : 2.5))); this.x = lerp(this.x, clamp(p.cx, this.left() + 200, this.right() - 200), 1 - Math.exp(-dt * 0.4)); }
    if (Math.random() < 0.2) P({ kind: 'spark', x: this.x + rand(-80, 80), y: this.y + rand(-60, 60), vx: rand(-20, 20), vy: -rand(40, 100), life: 0.8, size: 2, col: '#c070ff', add: true });
    // hands
    for (const h of this.hands) {
      h.st -= dt;
      switch (h.state) {
        case 'hover': h.tx = this.x + h.s * 300; h.ty = fl - 250 + Math.sin(this.t * 2 + h.s) * 20; h.x = lerp(h.x, h.tx, 1 - Math.exp(-dt * 4)); h.y = lerp(h.y, h.ty, 1 - Math.exp(-dt * 4)); break;
        case 'slamUp': h.x = lerp(h.x, clamp(p.cx, this.left(), this.right()), 1 - Math.exp(-dt * 6)); h.y = lerp(h.y, fl - 380, 1 - Math.exp(-dt * 6)); if (h.st <= 0) { h.state = 'slamDown'; h.vy = 0; } break;
        case 'slamDown': h.vy += 5000 * dt; h.y += h.vy * dt; if (!p.dead && Math.abs(p.cx - h.x) < 70 && p.y + p.h > h.y - 40 && p.y < h.y + 40) p.hurt(2, h.x); if (h.y >= fl - 50) { h.y = fl - 50; h.state = 'rest'; h.st = 0.7; G.addShake(18); Sfx.boom(1.3); dust(h.x, fl, 16); for (const d of [-1, 1]) G.eshots.push(new EShot('wave', h.x + d * 60, fl, d > 0 ? 0 : Math.PI, 560 + this.phase * 40)); } break;
        case 'sweepSet': h.x = lerp(h.x, h.s < 0 ? this.left() - 40 : this.right() + 40, 1 - Math.exp(-dt * 6)); h.y = lerp(h.y, fl - 50, 1 - Math.exp(-dt * 6)); if (h.st <= 0) { h.state = 'sweep'; h.vx = -h.s * (820 + this.phase * 80); Sfx.whoosh(true); } break;
        case 'sweep': h.x += h.vx * dt; if (Math.random() < 0.7) dust(h.x, fl, 1); if (!p.dead && p.dashT <= 0 && Math.abs(p.cx - h.x) < 60 && p.y + p.h > fl - 90) p.hurt(1, h.x); if ((h.vx > 0 && h.x > this.right() + 40) || (h.vx < 0 && h.x < this.left() - 40)) { h.state = 'hover'; } break;
        case 'rest': if (h.st <= 0) h.state = 'hover'; break;
      }
    }
    if (!this.beam || this.beam.t < this.beam.charge - 0.5) this.face = p.cx >= this.x ? 1 : -1;
    if (this.beam) {
      const b = this.beam; b.t += dt;
      const ex = this.x + (this.face || 1) * 40, ey = this.y - 10;
      if (b.t < b.charge - 0.3) b.a = b.a + angDiff(b.a, Math.atan2(p.cy - ey, p.cx - ex)) * Math.min(1, dt * 5);
      b.x0 = ex; b.y0 = ey;
      if (b.t >= b.charge && !b.fired) { b.fired = true; Sfx.zap(1); Sfx.roar(); G.addShake(10); }
      if (b.fired && !p.dead && p.dashT <= 0) { const dx = p.cx - ex, dy = p.cy - ey, along = dx * Math.cos(b.a) + dy * Math.sin(b.a), perp = Math.abs(-dx * Math.sin(b.a) + dy * Math.cos(b.a)); if (along > 0 && perp < 30) p.hurt(2, ex); }
      if (b.t >= b.charge + 0.4) this.beam = null;
    }
    switch (this.state) {
      case 'intro': this.st -= dt; if (this.st < 1.6 && !this.roared) { this.roared = true; Sfx.roar(); Sfx.bell(); G.addShake(18); G.text(this.x, this.y + 130, 'KNEEL BEFORE THE COLOSSUS.', '#ffd36a', 34, { font: F_TITLE, max: 2.2 }); } if (this.st <= 0) this.state = 'idle'; break;
      case 'idle':
        this.atkCd -= dt * (this.phase === 3 ? 1.35 : this.phase === 2 ? 1.15 : 1);
        if (this.atkCd <= 0 && !p.dead && !this.beam) this.choose();
        break;
      case 'halo':
        this.st -= dt;
        if (this.st <= 0.3 && !this.cast) { this.cast = true; Sfx.bell(); const n = 8 + this.phase * 2, off = rand(TAU); for (let i = 0; i < n; i++) G.eshots.push(new EShot('feather', this.x, this.y - 110, off + (i / n) * TAU, 230, { style: 'gold' })); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.6; }
        break;
      case 'summon':
        this.st -= dt;
        if (!this.cast && this.st < 0.5) { this.cast = true; for (const dx of [-260, 260]) for (const e of spawnEnemy('gargoyle', clamp(this.x + dx, this.left(), this.right()), fl - 200)) { e.spawnT = 0.6; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.6 }); } }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.8; }
        break;
      case 'stagger': this.stagger -= dt; this.y = lerp(this.y, fl - 260, 1 - Math.exp(-dt * 3)); if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); this.y += 30 * dt; for (const h of this.hands) h.y += 80 * dt; break;
    }
    this.contactCheck(1);
  }
  choose() {
    const p = G.player, freeHand = this.hands.find((h) => h.state === 'hover');
    let opts = ['beam', 'halo'];
    if (freeHand) opts.push('slam', 'slam', 'sweep');
    if (this.phase >= 2 && G.enemies.filter((e) => !e.dead).length < 2) opts.push('summon');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if (a === 'slam') { const h = this.hands.reduce((b, h) => (h.state === 'hover' && (!b || Math.abs(h.x - p.cx) < Math.abs(b.x - p.cx)) ? h : b), null); h.state = 'slamUp'; h.st = 0.85; this.atkCd = this.phase === 3 ? 0.9 : 1.3; if (this.phase === 3) { const o = this.hands.find((x) => x !== h && x.state === 'hover'); if (o) { o.state = 'slamUp'; o.st = 1.3; } } }
    if (a === 'sweep') { const h = freeHand; h.state = 'sweepSet'; h.st = 0.9; this.atkCd = 1.6; }
    if (a === 'beam') { this.beam = { t: 0, charge: 1.1, a: Math.atan2(p.cy - this.y, p.cx - this.x), fired: false }; this.atkCd = 2.0; Sfx.charge(0.5); }
    if (a === 'halo') { this.state = 'halo'; this.st = 0.9; this.cast = false; }
    if (a === 'summon') { this.state = 'summon'; this.st = 1.1; this.cast = false; Sfx.roar(); }
  }
}
// ---------- THE ORGAN OF UNMAKING ----------
class Organ extends BossBase {
  constructor(A) {
    super(A, 820); this.name = 'The Organ of Unmaking'; this.sub = 'It plays the hymn that ends the world'; this.col = ['#c8a050', '#3a1a2a'];
    this.w = 360; this.h = 440; this.x = A.spawnX * TS - 180; this.y = A.floorY - 440; this.st = 2.6; this.face = -1; this.lit = 0; this.pipeGlow = new Array(9).fill(0);
  }
  box() { return { x: this.x + 40, y: this.y + 130, w: 280, h: 260 }; }
  dyingGib(x, y) { gib(x, y, 'gear', { size: rand(6, 10) }); sparks(x, y, 10); }
  finalGibs() { for (let i = 0; i < 20; i++) gib(this.cx, this.cy, i % 2 ? 'gear' : 'plate', { size: rand(8, 14) }); }
  pipe(i) { return { x: this.x + 30 + i * 37.5, y: this.y + 40 + Math.abs(i - 4) * 14 }; }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A;
    for (let i = 0; i < 9; i++) this.pipeGlow[i] = Math.max(0, this.pipeGlow[i] - dt * 2);
    this.phaseCheck(0.6, 0.3, ['THE HYMN SWELLS!', 'THE FINAL MOVEMENT!']);
    switch (this.state) {
      case 'intro': this.st -= dt; if (this.st < 1.6 && !this.played) { this.played = true; Sfx.sting(); Sfx.roar(); G.addShake(12); } if (this.st <= 0) this.state = 'idle'; break;
      case 'idle': this.atkCd -= dt * (this.phase === 3 ? 1.35 : this.phase === 2 ? 1.15 : 1); if (this.atkCd <= 0 && !p.dead) this.choose(); break;
      case 'notes':
        this.st -= dt; this.nT -= dt;
        if (this.nT <= 0 && this.n > 0) {
          this.nT = 0.22; this.n--; const i = (this.n * 3 + this.seq) % 9, pp = this.pipe(i); this.pipeGlow[i] = 1;
          G.eshots.push(new EShot('hex', pp.x, pp.y, Math.atan2(p.cy - pp.y, p.cx - pp.x) + rand(-0.2, 0.2), 230 + this.phase * 20, { turn: 0.6 })); Sfx.hex();
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.5; }
        break;
      case 'keys':
        this.st -= dt;
        if (!this.cast && this.st < 0.9) {
          this.cast = true; const n = 5 + this.phase, x0 = (A.x0 + 2) * TS, x1 = (A.x1 - 1) * TS, rev = Math.random() < 0.5;
          for (let i = 0; i < n; i++) { const k = rev ? n - 1 - i : i; G.eshots.push(new EShot('pillar', lerp(x0, x1, (k + 0.5) / n) + rand(-20, 20), A.floorY, 0, 0, { warn: 0.8 + i * 0.22 })); }
          this.pipeGlow.fill(1); Sfx.chant();
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.9; }
        break;
      case 'chord':
        this.st -= dt;
        if (!this.cast && this.st < 0.5) { this.cast = true; this.pipeGlow.fill(1); Sfx.roar(); G.addShake(10); G.eshots.push(new EShot('ring', this.cx, this.y + 220, 0, 0)); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.8; }
        break;
      case 'summon':
        this.st -= dt;
        if (!this.cast && this.st < 0.5) { this.cast = true; for (const [tp, dx] of [['zealot', -320], ['zealot', 320]]) for (const e of spawnEnemy(tp, this.cx + dx, A.floorY)) { e.spawnT = 0.6; e.aggro = true; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.6 }); } G.text(this.cx, this.y, 'SCREAM, MY CHOIR!', '#e080ff', 28); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 2; }
        break;
      case 'stagger': this.stagger -= dt; if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); break;
    }
  }
  choose() {
    let opts = ['notes', 'keys', 'notes'];
    if (this.phase >= 2) opts.push('chord'); if (this.phase >= 2 && G.enemies.filter((e) => !e.dead).length < 2) opts.push('summon');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    if (a === 'notes') { this.state = 'notes'; this.n = 6 + this.phase * 2; this.nT = 0.3; this.st = this.n * 0.22 + 0.4; this.seq = randi(0, 8); }
    if (a === 'keys') { this.state = 'keys'; this.st = 1.2; this.cast = false; }
    if (a === 'chord') { this.state = 'chord'; this.st = 0.9; this.cast = false; }
    if (a === 'summon') { this.state = 'summon'; this.st = 1.1; this.cast = false; }
  }
}

// ---------- Act IV ----------
class Skullhorn extends Warlord {
  constructor(A) { super(A); this.name = 'Skullhorn the Unbroken'; this.sub = 'Gorehorn’s elder brother'; this.col = ['#e0e0e8', '#3a3a44']; this.hp = this.maxHp = 560; this.alt = true; }
  update(dt) { super.update(dt * (this.state === 'idle' ? 1.15 : 1)); }
}
class CathedralEngine extends WalkerMk2 {
  constructor(A) { super(A); this.name = 'The Cathedral Engine'; this.sub = 'A walking chapel of war'; this.col = ['#e8e0d0', '#5a1a10']; this.hp = this.maxHp = 640; this.mk3 = true; this.phase = 2; }
  phaseCheck() { super.phaseCheck(0.5, 0, ['ALL GUNS, ALL HYMNS!']); this.phase = Math.max(2, this.phase); }
}
// ---------- SAINT CORVINA, Mother of Crows ----------
class Corvina extends BossBase {
  constructor(A) {
    super(A, 680); this.name = 'Saint Corvina'; this.sub = 'Mother of Crows, Abbess of the Rookery'; this.col = ['#ff5a3a', '#2a0a10'];
    this.w = 150; this.h = 120; this.x = A.spawnX * TS; this.y = -300; this.ty = 10.7 * TS; this.st = 3.2; this.face = -1;
  }
  box() { return { x: this.x - 60, y: this.y - 50, w: 120, h: 110 }; }
  get cx() { return this.x; }
  get cy() { return this.y; }
  left() { return (this.A.x0 + 4) * TS; }
  right() { return (this.A.x1 - 3) * TS; }
  dyingGib(x, y) { feathers(x, y, 8, '#1a1418'); }
  finalGibs() { feathers(this.x, this.y, 70, '#1a1418'); blood(this.x, this.y, 30, 0); gib(this.x, this.y, 'swanhead', { size: 12, vy: -900 }); for (let i = 0; i < 5; i++) gib(this.x, this.y, 'gear', { size: rand(5, 9), col: C.gold }); }
  update(dt) {
    this.t += dt; this.flash -= dt; this.contactCd -= dt;
    const p = G.player, A = this.A;
    this.phaseCheck(0.6, 0.28, ['THE MURDER GATHERS!', 'SHE BECOMES THE STORM!']);
    if (this.state !== 'swoop') this.face = p.cx > this.x ? 1 : -1;
    switch (this.state) {
      case 'intro':
        this.y = lerp(this.y, this.ty, 1 - Math.exp(-dt * 1.5)); this.st -= dt;
        if (this.st < 1.7 && !this.roared) { this.roared = true; Sfx.caw(); Sfx.roar(); G.addShake(14); G.text(this.x, this.y - 130, 'MY CHILDREN ARE HUNGRY.', '#ff5a3a', 32, { font: F_TITLE, max: 2 }); }
        if (this.st <= 0) this.state = 'idle';
        break;
      case 'idle': {
        const tx = clamp(p.cx - this.face * 260, this.left(), this.right());
        this.vx = approach(this.vx, clamp((tx - this.x) * 1.5, -300, 300), 700 * dt);
        this.x = clamp(this.x + this.vx * dt, this.left(), this.right());
        this.y = lerp(this.y, this.ty + Math.sin(this.t * 2.2) * 26, 1 - Math.exp(-dt * 3));
        this.atkCd -= dt * (this.phase === 3 ? 1.3 : this.phase === 2 ? 1.1 : 1);
        if (this.atkCd <= 0 && !p.dead) this.choose();
        break;
      }
      case 'quills':
        this.st -= dt;
        if (this.st <= 0) {
          if (this.vol-- <= 0) { this.state = 'idle'; this.atkCd = 1.6; break; }
          this.st = 0.5;
          const n = 4 + this.phase, hx = this.x + this.face * 50, hy = this.y - 40, base = Math.atan2(p.cy - hy, p.cx - hx);
          for (let i = 0; i < n; i++) G.eshots.push(new EShot('feather', hx, hy, base + (i - (n - 1) / 2) * 0.15, 380));
          Sfx.slash(); Sfx.caw();
        }
        break;
      case 'swoopWind':
        this.st -= dt; this.y = lerp(this.y, this.ty - 60, 1 - Math.exp(-dt * 4)); this.x = lerp(this.x, this.sx0, 1 - Math.exp(-dt * 5));
        if (this.st <= 0) { this.state = 'swoop'; this.st = 0; this.sy0 = this.y; Sfx.dash(); Sfx.caw(); }
        break;
      case 'swoop': {
        this.st += dt / 1.05; const u = Math.min(1, this.st);
        const nx = lerp(this.sx0, this.sx1, u), ny = lerp(this.sy0, this.sy0, u) + Math.sin(u * Math.PI) * (A.floorY - 70 - this.sy0);
        this.face = sgn(this.sx1 - this.sx0) || 1; this.x = nx; this.y = ny;
        if (Math.random() < 0.9) P({ kind: 'streak', x: this.x, y: this.y + rand(-40, 40), vx: -this.face * 300, vy: 0, life: 0.2, size: 120, col: '#ff6a4a', add: true });
        this.contactCheck(1);
        if (u >= 1) { if (this.swoops-- > 0) { this.state = 'swoopWind'; this.st = 0.35; const t0 = this.sx1; this.sx1 = this.sx0; this.sx0 = t0; } else { this.state = 'idle'; this.atkCd = 1.5; } }
        break;
      }
      case 'murder':
        this.st -= dt;
        if (!this.cast && this.st < 0.6) {
          this.cast = true; Sfx.caw(); Sfx.roar();
          const n = this.phase >= 2 ? 3 : 2;
          for (let i = 0; i < n; i++) for (const e of spawnEnemy('crow', clamp(this.x + (i - (n - 1) / 2) * 180, this.left(), this.right()), this.y - 40)) { e.spawnT = 0.5; e.aggro = true; G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: 0.5 }); }
          G.text(this.x, this.y - 120, 'FEAST, CHILDREN!', '#ff5a3a', 28);
        }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.8; }
        break;
      case 'storm':
        this.st -= dt; this.rT -= dt; this.y = lerp(this.y, this.ty - 40, 1 - Math.exp(-dt * 3));
        if (this.rT <= 0 && this.st > 0.5) { this.rT = this.phase === 3 ? 0.12 : 0.18; const x = Math.random() < 0.35 ? p.cx + rand(-60, 60) : rand((A.x0 + 2) * TS, (A.x1 - 1) * TS); G.eshots.push(new EShot('feather', x, G.cam.y - 20, Math.PI / 2 + rand(-0.15, 0.15), 300)); }
        if (this.st <= 0) { this.state = 'idle'; this.atkCd = 1.4; }
        break;
      case 'stagger': this.stagger -= dt; this.y = lerp(this.y, A.floorY - 90, 1 - Math.exp(-dt * 3)); if (this.stagger <= 0) { this.state = 'idle'; this.atkCd = 0.6; } break;
      case 'dying': this.dyingUpdate(dt); this.y += 40 * dt; break;
    }
    if (this.state !== 'swoop') this.contactCheck(1);
  }
  choose() {
    const minions = G.enemies.filter((e) => !e.dead).length;
    let opts = ['quills', 'swoop', 'quills'];
    if (minions < 3) opts.push('murder');
    if (this.phase >= 2) opts.push('storm', 'swoop');
    opts = opts.filter((o) => o !== this.last); const a = pick(opts); this.last = a;
    const p = G.player;
    if (a === 'quills') { this.state = 'quills'; this.st = 0.5; this.vol = 1 + this.phase; }
    if (a === 'swoop') { const fromLeft = p.cx > (this.left() + this.right()) / 2 ? true : false; this.sx0 = fromLeft ? this.left() : this.right(); this.sx1 = fromLeft ? this.right() : this.left(); this.state = 'swoopWind'; this.st = 0.9; this.swoops = this.phase - 1; G.text(this.x, this.y - 120, '!!', '#ff5a3a', 44, { max: 0.7 }); }
    if (a === 'murder') { this.state = 'murder'; this.st = 1.2; this.cast = false; }
    if (a === 'storm') { this.state = 'storm'; this.st = 2.4; this.rT = 0.4; G.text(this.x, this.y - 120, 'A STORM OF BONES!', '#ff9a5a', 28); }
  }
}
const BOSS_TYPES = { krumb: Krumb, abbess: Abbess, walker: Walker, blackswan: BlackSwan, ignatia: Ignatia, heron: Heron, warlord: Warlord, walker2: WalkerMk2, shade: HeronShade, twins: Twins, organ: Organ, godgander: GodGander, skullhorn: Skullhorn, engine: CathedralEngine, corvina: Corvina };
