'use strict';
// Main loop, camera, world rendering. Menus and HUD live in ui.js.
const VW = 1280, VH = 720, STEP = 1 / 120;
const Game = { state: 'title', t: 0, deadT: 0, endT: 0, sel: 0, clearInfo: null };
let canvas, ctx, S = 1, OX = 0, OY = 0, DPR = 1;
const weather = Array.from({ length: 70 }, () => ({ x: rand(VW), y: rand(VH), s: rand(1, 2.6), v: rand(20, 60), ph: rand(TAU), z: rand(0.3, 1.2) }));

// ---------- save data ----------
const Save = {
  d: { cleared: 0, best: {}, ranged: 'bolter', melee: 'chainsword', tithes: 0, upg: {} },
  load() {
    try { Object.assign(this.d, JSON.parse(localStorage.getItem('gf-save') || '{}')); } catch (e) { /* fresh save */ }
    if (new URLSearchParams(location.search).has('unlockall')) { this.d.cleared = LEVELS.length; this.d.tithes = Math.max(this.d.tithes || 0, 3000); }
    if (typeof this.d.tithes !== 'number') this.d.tithes = 0; if (!this.d.upg || typeof this.d.upg !== 'object') this.d.upg = {};
    if (!RANGED[this.d.ranged] || RANGED[this.d.ranged].unlock > this.d.cleared) this.d.ranged = 'bolter';
    if (!MELEE[this.d.melee] || MELEE[this.d.melee].unlock > this.d.cleared) this.d.melee = 'chainsword';
  },
  write() { try { localStorage.setItem('gf-save', JSON.stringify(this.d)); } catch (e) { /* private mode */ } },
};

function resize() { // size to the area the player can actually see (phones hide part of 100vh behind browser bars)
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const vv = window.visualViewport, w = Math.round(vv ? vv.width : innerWidth), h = Math.round(vv ? vv.height : innerHeight);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.width = Math.floor(w * DPR); canvas.height = Math.floor(h * DPR);
  S = Math.min(canvas.width / VW, canvas.height / VH);
  OX = Math.floor((canvas.width - VW * S) / 2); OY = Math.floor((canvas.height - VH * S) / 2);
}
const toLogical = (cx, cy) => { const r = canvas.getBoundingClientRect(), kx = canvas.width / (r.width || 1), ky = canvas.height / (r.height || 1); return { x: ((cx - r.left) * kx - OX) / S, y: ((cy - r.top) * ky - OY) / S }; };

function startLevel(i) {
  if (typeof i === 'number') Game.mode = null;
  buildLevel(i); EID = 0;
  Object.assign(G, { enemies: [], shots: [], eshots: [], parts: [], decals: [], pickups: [], shrines: [], signs: [], braziers: [], texts: [], fx: [], arenas: [], boss: null, exits: [],
    camLock: null, cine: null, kickX: 0, kickY: 0, shakeAmt: 0, freeze: 0, slow: 1, flash: 0, combo: 0, comboT: 0, bannerObj: null, time: 0, winT: 0, exitT: 0 });
  G.stats = { kills: 0, deaths: 0, time: 0, score: 0, bestCombo: 0 };
  initObjectives(levelDef(i));
  for (const e of World.ents) {
    const px = (e.x + 0.5) * TS, py = (e.y + 1) * TS;
    switch (e.type) {
      case 'player': G.player = new Player(px, py, Save.d); G.checkpoint = { x: px, y: py }; break;
      case 'sign': G.signs.push({ x: px, y: py, text: e.text, a: 0 }); break;
      case 'brazier': G.braziers.push({ x: px, y: py }); break;
      case 'shrine': G.shrines.push(new Shrine(px, py)); break;
      case 'exit': G.exits.push({ x: px, y: py }); break;
      case 'bread': case 'zeal': { const pk = new Pickup(px, py - 24, e.type); pk.vy = 0; pk.vx = 0; G.pickups.push(pk); break; }
      case 'barrel': break;
      case 'pendulum': case 'crusher': case 'jet': G.traps.push(new Trap(e.type, px, e.type === 'pendulum' ? e.y * TS : py, e.ph)); break;
      default: for (const en of spawnEnemy(e.type, px, py)) if (e.marked) markHeretic(en);
    }
  }
  G.obj.cages = G.enemies.filter((e) => e.cage).length; G.obj.marks = G.enemies.filter((e) => e.marked).length;
  G.arenas = World.arenas.map((a) => new Arena(a));
  G.bossArena = World.boss ? Object.assign({}, World.boss, { state: 'idle' }) : null;
  Music.boss = false; Music.setLevel(i);
  G.cam.x = G.player.cx - 520; G.cam.y = World.H * TS - VH;
  Game.deadT = 0; Game.state = 'play'; Game.level = i;
  const L = levelDef(i);
  setBackgrounds(L.theme);
  G.banner(L.name.toUpperCase(), L.sub, 3.4);
}
G.onKill = function (e, src) {
  G.stats.kills++;
  if (src !== 'execute' && !e.cage) { const ch = (e.burn > 0 ? 0.55 : 0.32) + (e.maxHp >= 8 ? 0.2 : 0); if (Math.random() < ch) G.pickups.push(new Pickup(e.cx, e.cy, 'ammo')); if (Math.random() < 0.08) G.pickups.push(new Pickup(e.cx, e.cy, 'armor')); if (Math.random() < 0.12) { const hp = new Pickup(e.cx, e.cy, 'bread'); hp.small = true; G.pickups.push(hp); } }
  G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 3;
  G.stats.bestCombo = Math.max(G.stats.bestCombo, G.combo);
  G.stats.score += e.score * Math.min(G.combo, 10);
  G.player.zeal = Math.min(1, G.player.zeal + 0.12);
  if (Math.random() < (G.player.hp <= 3 ? 0.14 : 0.06)) G.pickups.push(new Pickup(e.cx, e.cy, 'bread'));
  const w = { spikes: 'IMPALED!', sludge: 'DISSOLVED!', boom: 'KABOOM!', honk: 'ROARED APART!', reflect: 'RETURN TO SENDER!', dash: 'BODIED!', burn: 'CREMATED!', flame: 'CREMATED!', beam: 'LANCED!', heavy: 'FLATTENED!', rocket: 'GIBBED!' }[src] || pick(KILL_WORDS);
  const big = G.combo >= 5;
  G.text(e.cx, e.y - 10, w, big ? '#ffd36a' : '#ff5a3a', big ? 36 : 28, { font: F_TITLE });
  G.addShake(4);
  // juice: a white kill-pop, a sliver of hit-stop, slow-motion on multi-kills, callouts on combo milestones
  G.fx.push({ type: 'killpop', x: e.cx, y: e.cy, r: Math.max(e.w, e.h) * 0.9, t: 0, max: 0.28, a: Math.random() * TAU });
  G.freeze = Math.max(G.freeze, 0.03);
  G.recentKills = (G.recentKills || []).filter((k) => G.time - k < 0.35); G.recentKills.push(G.time);
  if (G.recentKills.length === 3) { G.slow = Math.min(G.slow, 0.3); G.zoomP = Math.max(G.zoomP || 0, 1); G.text(G.player.cx, G.player.y - 70, 'MULTI-KILL!', '#ffe27a', 34, { font: F_TITLE, max: 1.2 }); Sfx.bell(); }
  const CALL = { 5: 'BRUTAL!', 10: 'SAVAGE!', 15: 'UNSTOPPABLE!', 20: 'MERCILESS!', 30: 'HELL TREMBLES!', 50: 'RIP AND TEAR... ALL OF IT!' }[G.combo];
  if (CALL) { G.callout = { text: CALL, t: 0 }; G.zoomP = Math.max(G.zoomP || 0, 0.8); Sfx.sting && Sfx.sting(); }
};
G.onBossDead = function (b) {
  const B = G.bossArena; Music.boss = false;
  if (Game.mode) { B.state = 'won'; modeBossDead(); setTimeout(() => { if (G.boss === b) G.boss = null; }, 2500); return; }
  if (B.endsLevel) { G.winT = 4; B.state = 'won'; }
  else { B.state = 'won'; setGates(B.gates, false); G.camLock = null; Sfx.gate(); setTimeout(() => { if (G.boss === b) G.boss = null; }, 3000); }
};
function completeLevel() {
  const i = Game.level, s = G.stats;
  const rank = s.deaths === 0 ? 'S' : s.deaths <= 1 ? 'A' : s.deaths <= 3 ? 'B' : 'C';
  const before = Save.d.cleared;
  Save.d.cleared = Math.max(Save.d.cleared, i + 1);
  const prev = Save.d.best[i];
  const order = 'CBAS';
  if (!prev || s.score > prev.score || order.indexOf(rank) > order.indexOf(prev.rank)) Save.d.best[i] = { rank: !prev || order.indexOf(rank) > order.indexOf(prev.rank) ? rank : prev.rank, score: Math.max(s.score, prev ? prev.score : 0) };
  const tithe = Math.round((i >= before ? 1 : 0.4) * (60 + i * 6 + s.kills * 2 + { S: 80, A: 50, B: 25, C: 0 }[rank] + (LEVELS[i].boss ? 100 : 0)));
  Save.d.tithes = (Save.d.tithes || 0) + tithe;
  Save.write();
  const unlocks = before === 0 ? ['The Armoury'] : [];
  for (const [k, w] of Object.entries(RANGED)) if (w.unlock > before && w.unlock <= Save.d.cleared) unlocks.push(w.name);
  for (const [k, w] of Object.entries(MELEE)) if (w.unlock > before && w.unlock <= Save.d.cleared) unlocks.push(w.name);
  Game.clearInfo = { rank, unlocks, tithe, final: i === LEVELS.length - 1, stats: Object.assign({}, s) };
  Game.state = 'clear'; Game.endT = 0; Game.sel = Math.min(i + 1, LEVELS.length - 1);
  Sfx.fanfare(); Music.target = 0;
}
function respawn() {
  for (const a of G.arenas) a.reset();
  const B = G.bossArena;
  if (B && B.state === 'active') {
    B.state = 'idle'; setGates(B.gates, false); G.boss = null; G.camLock = null; Music.boss = false;
    G.enemies = G.enemies.filter((e) => e.cx < B.x0 * TS);
  }
  G.eshots = []; G.shots = []; G.cine = null;
  const c = G.checkpoint, z = G.player.zeal;
  if (G.chase && G.chase.on) G.chase.x = c.x - 900;
  G.player.spawn(c.x, c.y); G.player.zeal = z;
  G.slow = 1; G.freeze = 0; Game.state = 'play'; Game.deadT = 0;
  G.cam.x = G.player.cx - 600;
  smoke(G.player.cx, G.player.cy, 10, 20, 'rgba(255,220,150,');
  Sfx.bell();
}

// ---------- update ----------
function update(dt) {
  Game.t += dt;
  if (Input.hit('mute')) Sfx.toggleMute();
  if (portrait()) return; // the game waits while a phone is held upright
  switch (Game.state) {
    case 'device': updateDevice(); break;
    case 'title': updateTitle(dt); break;
    case 'map': updateMap(dt); break;
    case 'brief': updateBrief(dt); break;
    case 'armoury': updateArmoury(dt); break;
    case 'play': updatePlay(dt); break;
    case 'modeover': updateModeOver(dt); break;
    case 'pause': {
      const btn = uiRects.find((r) => r.act === 'pausebtn' && clickIn(r));
      if (btn && btn.kind === 'restart') { if (Game.mode) startMode(Game.mode); else startLevel(Game.level); break; }
      if (btn && btn.kind === 'quit') { Game.mode = null; Game.state = Save.d.cleared ? 'map' : 'title'; Music.boss = false; Music.target = 0; break; }
      if (btn && btn.kind === 'resume') { Game.state = 'play'; break; }
      if (Input.hit('pause') || Input.hit('confirm')) Game.state = 'play';
      if (Input.keys.has('KeyR') && Input.hits.has('KeyR')) { if (Game.mode) startMode(Game.mode); else startLevel(Game.level); }
      if (Input.hits.has('KeyX')) { Game.mode = null; Game.state = Save.d.cleared ? 'map' : 'title'; Music.boss = false; Music.target = 0; }
      break;
    }
    case 'dead':
      Game.endT += dt; G.time += dt; updateParts(dt);
      if (Game.endT > 0.6 && (Input.hit('confirm') || Input.mLHit || Input.hit('jump'))) respawn();
      if (Input.hits.has('KeyX')) { Game.state = Save.d.cleared ? 'map' : 'title'; Music.boss = false; }
      break;
    case 'clear':
      Game.endT += dt; G.time += dt; updateParts(dt); updateFx(dt);
      if (Math.random() < 0.2) feathers(G.cam.x + rand(VW), G.cam.y - 20, 1, '#ffe7a0');
      if (Game.endT > 1.5 && (Input.hit('confirm') || Input.mLHit)) { Music.boss = false; Game.panel = null; if (Game.clearInfo.final) showEnding(); else Game.state = 'map'; }
      break;
  }
}
function updatePlay(dt) {
  if (isPhone()) Input.mouseActive = false;
  if (Game.mode) updateMode(dt);
  const p = G.player;
  if (Input.hit('pause')) { Game.state = 'pause'; return; }
  G.time += dt;
  if (!G.bossArena || G.bossArena.state !== 'won') G.stats.time += dt;
  G.flash = Math.max(0, G.flash - dt * 1.5);
  if (G.freeze > 0) { G.freeze -= dt; return; }
  const realDt = dt;
  G.slow = approach(G.slow, 1, dt * 0.7); dt *= G.slow;
  if (G.cine) {
    G.cine.t += realDt; if (G.cine.t >= G.cine.max) G.cine = null;
    p.anim += dt; p.vx = approach(p.vx, 0, 3000 * dt); p.vy = Math.min(p.vy + 2300 * dt, 950); p.mstep = null; p.mActive = false; moveBody(p, dt);
  } else if (!p.dead) p.update(dt);
  else { Game.deadT += realDt; if (Game.deadT > 1.6) { if (Game.mode) modeOver(false); else { Game.state = 'dead'; Game.endT = 0; } } }
  const camMid = G.cam.x + VW / 2;
  for (const e of G.enemies) if (Math.abs(e.cx - camMid) < 1500 || e.aggro) e.update(dt);
  G.enemies = G.enemies.filter((e) => !e.dead);
  if (G.boss) G.boss.update(dt);
  for (const s of G.shots) s.update(dt);
  G.shots = G.shots.filter((s) => !s.dead);
  for (const s of G.eshots) s.update(dt);
  G.eshots = G.eshots.filter((s) => !s.dead);
  updateParts(dt); updateProps(dt);
  for (const pk of G.pickups) pk.update(dt);
  G.pickups = G.pickups.filter((pk) => !pk.dead);
  for (const s of G.shrines) s.update();
  for (const a of G.arenas) a.update(dt);
  const B = G.bossArena;
  if (B && B.state === 'idle' && !p.dead && p.cx > B.trigger * TS) {
    B.state = 'active'; setGates(B.gates, true); Sfx.gate(); G.addShake(8);
    G.camLock = { x0: B.x0 * TS, x1: (B.x1 + 1) * TS };
    G.boss = new BOSS_TYPES[B.type](B); scaleBossBox(G.boss); G.boss.maxHp = G.boss.hp = Math.round(G.boss.maxHp * diff().bhp); Music.boss = true;
    G.cine = { t: 0, max: 4.2, b: G.boss, key: B.type }; Sfx.roar(); Sfx.sting();
  }
  for (const tr of G.traps) tr.update(dt);
  updateChase(dt); updateFreed(dt);
  const locked = objLeft().total > 0;
  for (const ex of G.exits) if (!p.dead && p.cx > ex.x - 50 && p.y + p.h > ex.y - 320 && p.y + p.h < ex.y + 60 && G.exitT <= 0) {
    if (locked) { if ((G.lockMsgT || 0) <= G.time) { G.lockMsgT = G.time + 2; G.text(ex.x, ex.y - 140, G.obj.cages ? 'FREE THE CAGED WARDENS FIRST' : 'THE MARKED CAPTAINS STILL LIVE', '#ff9a6a', 26); } continue; }
    G.exitT = 1.2; Sfx.bell(); G.banner('ONWARD', 'The path is clear', 1.4);
    for (let i = 0; i < 30; i++) P({ kind: 'spark', x: ex.x + rand(-40, 40), y: ex.y - rand(0, 180), vx: rand(-60, 60), vy: -rand(80, 240), life: rand(0.6, 1.2), size: 2.5, col: '#ffe27a', add: true });
  }
  if (G.exitT > 0) { G.exitT -= realDt; if (G.exitT <= 0) { completeLevel(); return; } }
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
  G.zoomP = Math.max(0, (G.zoomP || 0) - dt * 3); if (G.callout) { G.callout.t += dt; if (G.callout.t > 1.4) G.callout = null; }
  for (const s of G.signs) s.a = approach(s.a, !p.dead && Math.abs(p.cx - s.x) < 120 && Math.abs(p.y + p.h - s.y) < 120 ? 1 : 0, dt * 5);
  for (const b of G.braziers) if (Math.abs(b.x - camMid) < 800 && Math.random() < 0.7) P({ kind: 'fire', x: b.x + rand(-9, 9), y: b.y - 40, vx: rand(-20, 20), vy: rand(-140, -60), life: rand(0.3, 0.6), size: rand(8, 14), drag: 1, add: true });
  updateFx(dt);
  updateCam(dt);
  const fighting = G.enemies.some((e) => e.aggro && Math.abs(e.cx - p.cx) < 900) || G.arenas.some((a) => a.state === 'active');
  Music.target = fighting ? 1 : 0;
  if (G.winT > 0) { G.winT -= dt; if (G.winT <= 0) completeLevel(); }
}
function updateFx(dt) {
  for (const t of G.texts) { t.t += dt; t.y += t.vy * dt; t.vy *= Math.exp(-dt * 2); }
  G.texts = G.texts.filter((t) => t.t < t.max);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < f.max);
  if (G.bannerObj) { G.bannerObj.t += dt; if (G.bannerObj.t > G.bannerObj.max) G.bannerObj = null; }
}
function drawLaserSight(p, t) {
  const sh = p.shoulder(), a = p.aim, ca = Math.cos(a), sa = Math.sin(a);
  const x0 = sh.x + ca * 104, y0 = sh.y + sa * 104; let x = x0, y = y0, onFoe = false;
  for (let d = 0; d < 1900; d += 12) {
    x += ca * 12; y += sa * 12;
    if (solidPx(x, y)) break;
    let hitE = false; for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && ptInRect(x, y, e, 0)) { hitE = true; break; }
    if (hitE || (G.boss && G.boss.alive() && G.boss.hit(x, y))) { onFoe = true; break; }
  }
  const ready = !(p.boltT > 0), al = ready ? 0.55 : 0.18;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y);
  ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,30,20,${al * 0.35})`; ctx.stroke();
  ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(255,70,50,${al})`; ctx.stroke();
  const r = onFoe ? 9 + Math.sin(t * 14) * 2 : 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = `rgba(255,60,40,${al + 0.2})`; ctx.fill();
  if (onFoe && ready) { ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,90,70,0.9)'; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + t * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(q) * 14, y + Math.sin(q) * 14); ctx.lineTo(x + Math.cos(q) * 22, y + Math.sin(q) * 22); ctx.stroke(); } }
  ctx.restore();
}
function updateCam(dt) {
  const p = G.player, c = G.cam;
  const snipe = p.ranged === 'exitus';
  let lx = p.face * (snipe ? 230 : 110);
  if (Input.mouseActive) lx = snipe ? clamp((Input.mx - VW / 2) * 0.55, -320, 320) : clamp((Input.mx - VW / 2) * 0.28, -170, 170);
  const bossCam = G.boss && !G.boss.dead && G.bossArena && G.bossArena.state === 'active';
  let tx = p.cx + lx - VW / 2, ty = bossCam ? 250 : p.cy - 430;
  if (G.cine) { const b = G.cine.b; tx = (b.cx !== undefined ? b.cx : b.x) - VW / 2; }
  c.x = lerp(c.x, tx, 1 - Math.exp(-dt * 5));
  c.y = lerp(c.y, ty, 1 - Math.exp(-dt * 4));
  let minX = 0, maxX = World.W * TS - VW;
  if (G.camLock) {
    minX = Math.max(minX, G.camLock.x0); maxX = Math.min(maxX, G.camLock.x1 - VW);
    if (maxX < minX) minX = maxX = (G.camLock.x0 + G.camLock.x1) / 2 - VW / 2;
  }
  c.x = clamp(c.x, minX, maxX); c.y = clamp(c.y, 0, World.H * TS - VH);
  G.shakeAmt = Math.max(0, G.shakeAmt - dt * 40);
  const kd = Math.exp(-dt * 18); G.kickX *= kd; G.kickY *= kd;
}

// ---------- rendering ----------
// No clip() here on purpose: clipping to the scaled play area makes Chrome split the clip into two
// triangles, and pixels along that diagonal seam miss the tint/vignette, showing as pale slivers.
// Instead the letterbox margins are painted over with solid black bars after the frame is drawn.
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(S, 0, 0, S, OX, OY);
  ctx.save();
  renderFrame();
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000';
  const w = Math.ceil(VW * S), h = Math.ceil(VH * S);
  if (OX > 0) { ctx.fillRect(0, 0, OX, canvas.height); ctx.fillRect(OX + w, 0, canvas.width - OX - w, canvas.height); }
  if (OY > 0) { ctx.fillRect(0, 0, canvas.width, OY); ctx.fillRect(0, OY + h, canvas.width, canvas.height - OY - h); }
  if (portrait()) { ctx.save(); ctx.setTransform(S, 0, 0, S, OX, OY); drawRotate(); ctx.restore(); }
}
function renderFrame() {
  if (Game.state === 'device') { drawDevice(); return; }
  if (Game.state === 'map') { drawMap(); return; }
  if (Game.state === 'brief') { drawBrief(); return; }
  if (Game.state === 'armoury') { drawArmoury(); return; }
  if (Game.state === 'title') { drawTitle(); return; }
  ART.boil = Math.floor(G.time * 9);
  const cx = G.cam.x, cy = G.cam.y;
  drawBackground(cx, cy);
  const sk = G.shakeAmt, sx = hash(Math.floor(G.time * 60)) * sk, sy = hash(Math.floor(G.time * 60) + 999) * sk;
  ctx.save();
  if (G.cine) { // intro: push the camera in on the boss
    const c = G.cine, b = c.b, zk = Math.min(1, c.t / 0.9, (c.max - c.t) / 0.5), z = 1 + 0.2 * (zk * zk * (3 - 2 * zk));
    const bx = (b.cx !== undefined ? b.cx : b.x) - cx, by = VH - 60; // zoom from the floor line so feet stay in frame
    ctx.translate(bx, by); ctx.scale(z, z); ctx.translate(-bx, -by);
  }
  if (G.zoomP > 0.01 && !G.cine) { const z = 1 + 0.045 * G.zoomP * G.zoomP, px = G.player.cx - cx, py = G.player.cy - cy; ctx.translate(px, py); ctx.scale(z, z); ctx.translate(-px, -py); }
  ctx.translate(-Math.round(cx) + sx + G.kickX, -Math.round(cy) + sy + G.kickY);
  drawWorld(); drawChase(ctx);
  ctx.restore();
  drawLighting(cx, cy, sx + G.kickX, sy + G.kickY);
  drawHaze(cx);
  drawForeground(cx);
  postFx();
  if (Game.state === 'title') drawTitle();
  else {
    drawHUD(); TouchPad.draw();
    if (Game.state === 'pause') drawPause();
    if (Game.state === 'dead') drawDead();
    if (Game.state === 'modeover') drawModeOver();
    if (Game.state === 'clear') drawClear();
  }

}
function drawLayer(img, fx, fy, yo, cx, cy) {
  const w = img.width;
  let x = -((cx * fx) % w); if (x > 0) x -= w;
  const y = yo - (cy - 336) * fy;
  for (let xx = x; xx < VW; xx += w) ctx.drawImage(img, Math.round(xx), Math.round(y));
}
function drawBackground(cx, cy) {
  ctx.drawImage(BG.sky, Math.round(-clamp(cx * 0.025, 0, 300)), Math.round(-120 - (cy - 336) * 0.03));
  drawLayer(BG.spires, 0.1, 0.08, -244, cx, cy);
  ctx.fillStyle = 'rgba(120,64,30,0.22)'; ctx.fillRect(0, 0, VW, VH);
  if (World.theme.overlay) { ctx.fillStyle = World.theme.overlay; ctx.fillRect(0, 0, VW, VH); }
  drawLayer(BG.cath, 0.3, 0.2, -204, cx, cy);
  if (BG.cathGlow && !lowFx()) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + Math.sin(G.time * 1.3) * 0.08; drawLayer(BG.cathGlow, 0.3, 0.2, -204, cx, cy); ctx.restore(); }
  const g = ctx.createLinearGradient(0, 300, 0, VH);
  g.addColorStop(0, 'rgba(60,30,20,0)'); g.addColorStop(1, 'rgba(70,40,25,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  drawGodRays(cx, cy);
  drawLayer(BG.near, 0.55, 0.4, -40, cx, cy);
  if (World.theme.overlay) { ctx.fillStyle = World.theme.overlay; ctx.fillRect(0, 0, VW, VH); }
}
function drawForeground(cx) {
  if (G.boss && G.camLock) return; // keep boss fights unobstructed
  const step = 2300, p = G.player;
  for (let i = 0; i < 8; i++) {
    const x = i * step + 2600 - cx * 1.3;
    if (x < -120 || x > VW + 120) continue;
    const near = p && Math.abs(x - (p.cx - cx)) < 90 ? 0.45 : 0.92;
    ctx.fillStyle = `rgba(8,5,5,${near})`;
    ctx.fillRect(x - 34, 0, 68, VH);
    ctx.fillRect(x - 46, VH - 70, 92, 70); ctx.fillRect(x - 46, 40, 92, 26);
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 6;
    for (let y = 66; y < 300; y += 16) { ctx.beginPath(); ctx.ellipse(x + 52, y, (y / 16) % 2 ? 3 : 6, 8, 0, 0, TAU); ctx.stroke(); }
  }
}
function visRange() {
  const cx = G.cam.x, cy = G.cam.y;
  return { tx0: Math.max(0, Math.floor(cx / TS) - 1), tx1: Math.min(World.W - 1, Math.floor((cx + VW) / TS) + 1), ty0: Math.max(0, Math.floor(cy / TS) - 1), ty1: Math.min(World.H - 1, Math.floor((cy + VH) / TS) + 1) };
}
const ENEMY_DRAW = { cage: drawCage, swan: drawSwan, pigeon: drawPigeon, rat: drawRat, servo: drawServo, brute: drawBrute, crow: drawCrow, duck: drawDuck, preacher: drawPreacher, zealot: drawZealot, bomber: drawBomber, flagellant: drawFlagellant, banshee: drawBanshee, marksman: drawMarksman, gargoyle: drawGargoyle, bearer: drawBearer };
// Bosses are drawn (and hit) larger than their movement bodies, scaled about their feet,
// or about their centre for the fliers, so they tower over the goose.
function bossScale(b) {
  if (b instanceof Krumb || b instanceof Organ || b instanceof GodGander || b.noFX) return null;
  if (b instanceof BlackSwan || b instanceof Corvina) return { s: 1.35, ax: b.x, ay: b.y - 120 };
  const s = b instanceof Abbess ? 1.75 : b instanceof Warlord ? 1.7 : b instanceof Walker ? 1.3 : b instanceof Heron ? 1.35 : 1;
  return { s, ax: b.x + b.w / 2, ay: b.y + b.h };
}
function scaleBossBox(b) { // wrap box() so hitboxes grow with the art
  if (b.subs) { for (const s of b.subs) scaleBossBox(s); return; }
  if (b._boxWrapped || !bossScale(b)) return;
  const ob = b.box.bind(b); b._boxWrapped = true;
  b.box = () => { const r = ob(), k = bossScale(b); if (!k) return r; const s = 1 + (k.s - 1) * 0.6; return { x: k.ax + (r.x - k.ax) * s, y: k.ay + (r.y - k.ay) * s, w: r.w * s, h: r.h * s }; };
}
function drawBossAny(b) {
  if (b.subs) { for (const s of b.subs) if (!s.dead) drawBossScaled(s, () => drawAbbess(ctx, s)); return; }
  drawBossScaled(b, () => drawBossRaw(b));
}
function drawBossScaled(b, fn) {
  const k = bossScale(b);
  renderBossFX(b, () => {
    if (!k || k.s === 1) { fn(); return; }
    ctx.save(); ctx.translate(k.ax, k.ay); ctx.scale(k.s, k.s); ctx.translate(-k.ax, -k.ay); fn(); ctx.restore();
  });
}
function drawBossRaw(b) {
  if (b instanceof Krumb) drawBoss(ctx, b);
  else if (b instanceof Abbess) drawAbbess(ctx, b);
  else if (b instanceof Walker) drawWalker(ctx, b);
  else if (b instanceof BlackSwan) drawBlackSwan(ctx, b);
  else if (b instanceof Heron) drawHeron(ctx, b);
  else if (b instanceof Warlord) drawWarlord(ctx, b);
  else if (b instanceof Organ) drawOrgan(ctx, b);
  else if (b instanceof GodGander) drawGodGander(ctx, b);
  else if (b instanceof Twins) { for (const s of b.subs) if (!s.dead) drawAbbess(ctx, s); }
  else if (b instanceof Corvina) drawCorvina(ctx, b);
  else if (b instanceof Hydra) drawHydra(ctx, b);
  else if (b instanceof Threnody) drawThrenody(ctx, b);
}
function drawWorld() {
  const t = G.time, V = visRange(), T = World.theme;
  drawSetpieces(ctx, t);
  for (const tr of G.traps) if (Math.abs(tr.x - G.cam.x - VW / 2) < 900) tr.draw(ctx);
  for (const b of G.braziers) if (b.x > G.cam.x - 60 && b.x < G.cam.x + VW + 60) drawBrazier(ctx, b.x, b.y);
  for (const s of G.shrines) if (Math.abs(s.x - G.cam.x - VW / 2) < 800) drawShrine(ctx, s, t);
  for (const s of G.signs) if (Math.abs(s.x - G.cam.x - VW / 2) < 800) drawSign(ctx, s);
  for (const ex of G.exits) if (Math.abs(ex.x - G.cam.x - VW / 2) < 900) drawExit(ctx, ex.x, ex.y, t);
  const i0 = Math.floor(G.cam.x / CHW), i1 = Math.floor((G.cam.x + VW) / CHW);
  for (let i = i0; i <= i1; i++) ctx.drawImage(getChunk(i), i * CHW, 0);
  for (let ty = V.ty0; ty <= V.ty1; ty++) for (let tx = V.tx0; tx <= V.tx1; tx++) {
    if (tileAt(tx, ty) !== '~') continue;
    const X = tx * TS, Y = ty * TS, surf = tileAt(tx, ty - 1) !== '~';
    ctx.fillStyle = T.liquid[0]; ctx.fillRect(X, Y + (surf ? 10 : 0), TS + 0.5, TS - (surf ? 10 : 0) + 0.5);
    if (surf) {
      ctx.beginPath(); ctx.moveTo(X, Y + 48);
      for (let k = 0; k <= 8; k++) { const xx = X + k * 6; ctx.lineTo(xx, Y + 9 + Math.sin(xx * 0.06 + t * 3) * 3); }
      ctx.lineTo(X + TS, Y + 48); ctx.closePath(); ctx.fillStyle = T.liquid[1]; ctx.fill();
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) { const xx = X + k * 6; ctx[k ? 'lineTo' : 'moveTo'](xx, Y + 9 + Math.sin(xx * 0.06 + t * 3) * 3); }
      ctx.lineWidth = 3.5; ctx.strokeStyle = T.liquid[2]; ctx.stroke();
      if (Math.random() < 0.02) P({ kind: 'smoke', x: X + rand(TS), y: Y + 10, vx: 0, vy: -30, life: 0.8, size: 6, col: 'rgba(200,220,150,' });
    }
  }
  for (const d of G.decals) { ctx.beginPath(); d.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = d.col; ctx.fill(); }
  for (const pr of World.props.values()) {
    const X = pr.tx * TS, Y = pr.ty * TS + pr.py;
    if (X < G.cam.x - TS || X > G.cam.x + VW) continue;
    if (pr.kind === 'C') drawCrate(ctx, X, Y, pr.hp, pr.flash); else drawBarrel(ctx, X, Y, pr.flash, t);
  }
  for (let ty = V.ty0; ty <= V.ty1; ty++) for (let tx = V.tx0; tx <= V.tx1; tx++) if (tileAt(tx, ty) === 'G') drawGateTile(ctx, tx * TS, ty * TS, tileAt(tx, ty + 1) !== 'G');
  for (const pk of G.pickups) drawPickup(ctx, pk, t);
  for (const e of G.enemies) {
    if (e.cx < G.cam.x - 120 || e.cx > G.cam.x + VW + 120 || e.spawnT > 0) continue;
    ctx.save();
    const fx = e.cx, fy = e.y + e.h, vs = e.elite ? 1.0 : 1.12; // champions already have a bigger body
    if (e.onGround && e.type !== 'crow') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(fx, fy - 1, e.w * 0.7 + 6, 5, 0, 0, TAU); ctx.fill(); }
    if (e.marked) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, fx, e.cy, e.h * 1.1, 'rgba(255,60,40,0.3)'); ctx.restore(); }
    ctx.translate(fx, fy); ctx.scale(vs * (e.elite ? 1.2 : 1), vs * (e.elite ? 1.2 : 1)); if (e.flash > 0) ctx.scale(1.14, 0.9); ctx.translate(-fx, -fy);
    if (e.elite) { const sx = e.x, sy = e.y, sw = e.w, sh = e.h; e.w /= 1.2; e.h /= 1.2; e.x = fx - e.w / 2; e.y = fy - e.h; ART.remap = e.remap; ENEMY_DRAW[e.type](ctx, e); e.x = sx; e.y = sy; e.w = sw; e.h = sh; }
    else { ART.remap = e.remap; ENEMY_DRAW[e.type](ctx, e); }
    ART.remap = null;
    ctx.restore();
    if (e.wardT > 0 && e.type !== 'preacher') drawWard(e, t);
    if (e.burn > 0) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#ff6a1a'; ctx.fillRect(e.x, e.y, e.w, e.h); ctx.restore(); }
    if (e.bark && e.barkT > 0) drawBark(e);
  }
  drawFreed(ctx);
  if (G.boss && !G.boss.dead) { drawTelegraphs(G.boss, t); drawBossAny(G.boss); }
  const p = G.player;
  if (!p.dead && Game.state !== 'title') {
    const blink = p.iframes > 0 && p.iframes < 1.0 && p.dashT <= 0 && Math.floor(p.iframes * 16) % 2 === 0;
    if (!blink) drawGoose(ctx, p, p.cx, p.y + p.h);
    if (p.ranged === 'exitus' && !p.bare && (p.mT || 0) <= 0) drawLaserSight(p, t);
  }
  for (const s of G.shots) drawShot(s);
  for (const s of G.eshots) drawEShot(s, t);
  for (const q of G.parts) {
    if (q.add || q.kind === 'light' || q.kind === 'fire' || q.kind === 'spark' || q.kind === 'streak' || q.kind === 'flash') continue;
    const k = q.life / q.max;
    if (q.kind === 'blood') { ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU); ctx.fillStyle = q.col; ctx.fill(); }
    else if (q.kind === 'gib') drawGib(ctx, q);
    else if (q.kind === 'smoke') { ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.8 - k * 0.8), 0, TAU); ctx.fillStyle = q.col + (0.5 * k).toFixed(3) + ')'; ctx.fill(); }
    else if (q.kind === 'ring') { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.1, q.size * (1 - k * 0.7)), 0, TAU); ctx.lineWidth = 8 * k; ctx.strokeStyle = q.col; ctx.stroke(); }
    else if (q.kind === 'ghost') { ctx.save(); ctx.globalAlpha = 0.55 * k * k; const s = Object.assign({}, p, { hurtFlash: 1, ghostCol: q.snap.n % 2 ? '#ffd36a' : '#fff1c4', aim: q.snap.aim, face: q.face, x: 0, sqx: 1.3 + (1 - k) * 0.3, sqy: 0.82, dashT: 1, muzzle: 0, mActive: false, swordA: undefined }); drawGoose(ctx, s, q.x, q.y); ctx.restore(); }
  }
  drawFx(t);
  // light pass
  ctx.globalCompositeOperation = 'lighter';
  for (const b of G.braziers) if (Math.abs(b.x - G.cam.x - VW / 2) < 800) glow(ctx, b.x, b.y - 46, 170 + Math.sin(t * 13 + b.x) * 10, 'rgba(255,130,40,0.42)');
  for (const s of G.shrines) if (s.lit) glow(ctx, s.x, s.y - 50, 140 + Math.sin(t * 3) * 10, 'rgba(255,210,110,0.45)');
  for (const pk of G.pickups) glow(ctx, pk.x, pk.y - 6, 60, 'rgba(255,210,110,0.5)');
  for (const s of G.shots) {
    if (s.kind === 'flame') { const k = s.life / 0.55; glow(ctx, s.x, s.y, s.size * 2.2, `rgba(255,${(110 + k * 120) | 0},40,${0.7 * k})`); }
    else if (s.kind === 'sun') glow(ctx, s.x, s.y, s.mini ? 70 : 150, 'rgba(255,220,120,0.8)'); else glow(ctx, s.x, s.y, s.kind === 'rocket' ? 70 : s.kind === 'bolt' ? 46 : s.kind === 'saw' ? 30 : 24, 'rgba(255,190,80,0.7)');
  }
  for (const s of G.eshots) {
    if (s.kind === 'wave' || s.kind === 'ring' || s.kind === 'pillar' || s.kind === 'flamepatch' || s.kind === 'gas' || (s.kind === 'rock' && s.warn > 0)) continue;
    glow(ctx, s.x, s.y, s.kind === 'orb' ? 60 : 34, s.owner === 'p' ? 'rgba(120,220,255,0.7)' : s.kind === 'orb' || s.kind === 'feather' || s.kind === 'hex' ? 'rgba(220,80,255,0.6)' : 'rgba(255,140,50,0.6)');
  }
  for (const e of G.enemies) if (e.spawnT <= 0 && Math.abs(e.cx - G.cam.x - VW / 2) < 760) {
    if (e.type === 'servo') { glow(ctx, e.cx, e.cy + 18, 40, 'rgba(120,200,255,0.35)'); glow(ctx, e.cx + e.face * 3, e.cy - 3, e.state === 'windup' ? 34 : 18, 'rgba(255,40,20,0.8)'); }
    else if (e.type === 'swan') glow(ctx, e.cx, e.y - 22, 16, 'rgba(255,50,20,0.5)');
    else if (e.type === 'rat') glow(ctx, e.cx + e.face * 14, e.y + 6, 12, 'rgba(255,40,20,0.6)');
    else if (e.type === 'duck') glow(ctx, e.cx - e.face * 10, e.y - 12, e.fuse > 0 ? 60 : 20, 'rgba(255,200,80,0.7)');
    else if (e.type === 'crow') glow(ctx, e.cx + e.face * 14, e.cy - 10, 14, 'rgba(255,40,20,0.6)');
    else if (e.type === 'brute') glow(ctx, e.cx + e.face * 23, e.y - 18, 16, 'rgba(255,40,20,0.6)');
  }
  const b = G.boss;
  if (b && !b.dead) {
    if (b instanceof Krumb) { glow(ctx, b.x, b.y, 300, `rgba(190,60,220,${0.16 + b.phase * 0.07})`); glow(ctx, b.x, b.y + 22, 70 + b.mouth * 60, 'rgba(255,90,230,0.5)'); }
    else if (b instanceof BlackSwan) { glow(ctx, b.x, b.y - 20, 380, `rgba(170,60,230,${0.32 + b.phase * 0.06})`); glow(ctx, b.x + b.face * 60, b.y - 106, 36, 'rgba(255,40,20,0.8)'); }
    else if (b instanceof Walker) { glow(ctx, b.cx + b.face * 18, b.y + 28, 50, 'rgba(255,160,60,0.4)'); }
    else if (b instanceof GodGander) { glow(ctx, b.x, b.y, 420, `rgba(255,200,90,${0.18 + b.phase * 0.05})`); glow(ctx, b.x + (b.face || 1) * 40, b.y - 10, 60, 'rgba(200,100,255,0.8)'); }
    else if (b instanceof Organ) { glow(ctx, b.cx, b.y + 225, 160, 'rgba(200,90,255,0.3)'); }
    else if (b instanceof Heron) { const st = b.staffTip(); glow(ctx, st.x, st.y, 90 * b.alpha, 'rgba(220,90,255,0.6)'); glow(ctx, b.cx, b.cy, 220 * b.alpha, 'rgba(160,40,120,0.25)'); }
    else glow(ctx, b.cx, b.cy - 30, 120, 'rgba(255,60,40,0.25)');
  }
  if (!p.dead && p.rage > 0) glow(ctx, p.cx, p.cy - 10, 110, `rgba(255,200,80,${0.3 + Math.sin(t * 10) * 0.1})`);
  if (!p.dead && p.ranged === 'lance' && p.charge > 0) { const sh = p.shoulder(); glow(ctx, sh.x + Math.cos(p.aim) * 96, sh.y + Math.sin(p.aim) * 96, 30 + p.charge * 60, 'rgba(150,220,255,0.6)'); }
  for (let ty = V.ty0; ty <= V.ty1; ty++) for (let tx = V.tx0; tx <= V.tx1; tx += 2) if (tileAt(tx, ty) === '~' && tileAt(tx, ty - 1) !== '~') glow(ctx, tx * TS + TS, ty * TS + 12, 80, T.liquid[3]);
  for (const q of G.parts) {
    const k = q.life / q.max;
    if (q.kind === 'light') glow(ctx, q.x, q.y, q.size, q.col, k);
    else if (q.kind === 'fire') { const r = q.size * (0.4 + k); glow(ctx, q.x, q.y, r * 1.6, `rgba(255,${(120 + k * 100) | 0},40,${0.75 * k})`); }
    else if (q.kind === 'streak') { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - sgn(q.vx) * q.size * k, q.y); ctx.lineWidth = 3 * k + 1; ctx.strokeStyle = q.col; ctx.lineCap = 'round'; ctx.globalAlpha = k; ctx.stroke(); ctx.globalAlpha = 1; }
    else if (q.kind === 'flash') {
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a || 0); ctx.globalAlpha = Math.min(1, k * 1.6);
      if (q.burst) star(ctx, 0, 0, q.size * (1.3 - k * 0.5), q.size * 0.3, 8, ART.boil, '#ffe9b0');
      else { ctx.scale(1.6, 0.8); star(ctx, q.size * 0.3, 0, q.size, q.size * 0.32, 7, ART.boil * 0.7, '#ffcf6a'); star(ctx, q.size * 0.25, 0, q.size * 0.5, q.size * 0.18, 7, ART.boil, '#fffbe8'); }
      ctx.restore();
    }
    else if (q.kind === 'spark') { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03); ctx.lineWidth = q.size; ctx.strokeStyle = q.col; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, k * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const s of G.signs) if (s.a > 0.01) drawSignText(s);
  for (const tx of G.texts) {
    const k = tx.t / tx.max, sc = tx.t < 0.18 ? easeOutBack(tx.t / 0.18) : 1;
    ctx.save(); ctx.translate(tx.x, tx.y); ctx.rotate(tx.rot); ctx.scale(sc, sc); ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
    txt(ctx, tx.s, 0, 0, tx.size, tx.col, 'center', tx.font); ctx.restore();
  }
}
function drawTelegraphs(b, t) {
  if (b instanceof Twins) { for (const s of b.subs) if (!s.dead) drawTelegraphs(s, t); return; }
  const A = b.A, fl = A.floorY, pulse = 0.45 + Math.sin(t * 25) * 0.25;
  const band = (y, h, dir, x0) => { const g = ctx.createLinearGradient(x0, 0, x0 + dir * 900, 0); g.addColorStop(0, `rgba(255,40,30,${0.4 * pulse})`); g.addColorStop(1, 'rgba(255,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x0 + dir * 1400), y - h / 2, 1400, h); ctx.strokeStyle = `rgba(255,80,60,${pulse})`; ctx.lineWidth = 3; ctx.setLineDash([16, 10]); ctx.strokeRect(Math.min(x0, x0 + dir * 1400), y - h / 2, 1400, h); ctx.setLineDash([]); };
  const ring = (x, w) => { ctx.beginPath(); ctx.ellipse(x, fl - 3, w, w * 0.18, 0, 0, TAU); ctx.fillStyle = `rgba(255,40,30,${0.25 * pulse})`; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,70,50,${pulse})`; ctx.stroke(); };
  if (b instanceof Krumb && (b.state === 'slamRise' || b.state === 'slamFall')) ring(b.x, b.rx * 1.1);
  if (b instanceof Abbess) { if (b.state === 'dashWind') band(b.y + b.h * 0.55, 60, b.face, b.cx); if (b.state === 'leap' && b.leapX) ring(b.leapX, 70); }
  if (b instanceof Walker && b.state === 'stomp' && !b.stomped) ring(b.cx, 140 + (0.9 - b.st) * 120);
  if (b instanceof Warlord) { if (b.state === 'chargeWind') band(b.y + b.h * 0.6, 100, b.face, b.cx); if (b.state === 'leap' && b.leapX) ring(b.leapX, 90); if (b.state === 'smashWind') ring(b.cx + b.face * 80, 120); }
  if (b instanceof GodGander) {
    for (const h of b.hands) { if (h.state === 'slamUp') ring(h.x, 90); if (h.state === 'sweepSet') band(fl - 45, 90, -h.s, h.s < 0 ? b.left() - 40 : b.right() + 40); }
    if (b.beam) { const bm = b.beam, L = 1600; ctx.save(); ctx.lineCap = 'round';
      if (!bm.fired) { ctx.globalAlpha = 0.4 + pulse * 0.5; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(bm.x0, bm.y0); ctx.lineTo(bm.x0 + Math.cos(bm.a) * L, bm.y0 + Math.sin(bm.a) * L); ctx.lineWidth = bm.t > bm.charge - 0.3 ? 6 : 3; ctx.strokeStyle = '#ff4a2a'; ctx.stroke(); ctx.setLineDash([]); }
      else { for (const [lw, c] of [[70, 'rgba(120,40,160,0.5)'], [44, '#c070ff'], [18, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(bm.x0, bm.y0); ctx.lineTo(bm.x0 + Math.cos(bm.a) * L, bm.y0 + Math.sin(bm.a) * L); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); } }
      ctx.restore(); }
  }
  if (b instanceof Heron && b.state === 'sweepWind') { ctx.save(); ctx.beginPath(); ctx.moveTo(b.cx, b.y + 40); ctx.arc(b.cx, b.y + 40, 220, b.face > 0 ? -0.6 : Math.PI - 0.9, b.face > 0 ? 0.9 : Math.PI + 0.6); ctx.closePath(); ctx.fillStyle = `rgba(255,40,30,${0.22 * pulse})`; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,80,60,${pulse})`; ctx.stroke(); ctx.restore(); }
  if (b instanceof Corvina && b.state === 'swoopWind') band(fl - 80, 130, sgn(b.sx1 - b.sx0) || 1, b.sx0);
  if (b instanceof BlackSwan) { if (b.state === 'diveWind') band(fl - 70, 120, b.face, b.x); if (b.state === 'hymn' && !b.sang) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.x, b.y, 260 + Math.sin(t * 20) * 30, 'rgba(200,80,255,0.5)'); ctx.restore(); } }
}
function drawBark(e) {
  ctx.save();
  ctx.font = `18px ${F_HUD}`;
  const w = ctx.measureText(e.bark).width + 20, x = e.cx, y = e.y - (e.type === 'swan' ? 58 : e.type === 'brute' ? 70 : 30);
  ctx.globalAlpha = Math.min(1, e.barkT * 3);
  shp(ctx, [[x - w / 2, y - 16], [x + w / 2, y - 16], [x + w / 2, y + 10], [x + 6, y + 10], [x - 2, y + 20], [x - 4, y + 10], [x - w / 2, y + 10]], '#f6ecd2', { seed: e.id, lw: 2.5, j: 0.5 });
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.bark, x, y - 3);
  ctx.restore();
}
function drawSignText(s) {
  ctx.save(); ctx.globalAlpha = s.a;
  ctx.font = `21px ${F_HUD}`;
  const lines = wrapText(ctx, s.text, 330), h = lines.length * 25 + 26, w = 370;
  const x = clamp(s.x, G.cam.x + w / 2 + 10, G.cam.x + VW - w / 2 - 10), y = s.y - 90 - h - (1 - s.a) * 12;
  cel(ctx, [[x - w / 2, y], [x + w / 2, y - 3], [x + w / 2 + 4, y + h], [x - w / 2 - 2, y + h + 3]], C.parch, C.parchS, { seed: 444, lw: 3.5, j: 0.8 });
  ctx.fillStyle = '#2a180c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x, y + 25 + i * 25));
  circ(ctx, x + w / 2 - 8, y + h - 4, 9, C.red, 2.5);
  ctx.restore();
}
function groundBelow(x) {
  for (let y = Math.max(0, G.cam.y); y < World.H * TS; y += 12) { const c = tilePx(x, y); if (isSolidT(c) || c === '=') return Math.floor(y / TS) * TS; }
  return World.H * TS;
}
function drawEShot(s, t) {
  const mine = s.owner === 'p';
  switch (s.kind) {
    case 'flask': drawFlask(s, t); break;
    case 'bullet': circ(ctx, s.x, s.y, 6, mine ? '#9fe6ff' : '#ff9a3a', 2.6); circ(ctx, s.x - 1.5, s.y - 1.5, 2, '#fff', 0); break;
    case 'crumb':
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 8);
      cel(ctx, ePts(0, 0, 11, 9, 7), mine ? '#9fe6ff' : C.crust, mine ? '#4a8aa0' : C.crustS, { seed: 980, lw: 2.8, j: 1 });
      ctx.restore(); break;
    case 'orb': {
      const r = 14 + Math.sin(t * 10) * 1.5;
      circ(ctx, s.x, s.y, r, mine ? '#9fe6ff' : '#b04ad0', 3); circ(ctx, s.x, s.y, r * 0.55, '#f4e35a', 2);
      ctx.beginPath(); ctx.ellipse(s.x + Math.cos(s.t * 3) * 2, s.y, 2, r * 0.42, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); break;
    }
    case 'hex': {
      const r = 9 + Math.sin(t * 14) * 1.5;
      circ(ctx, s.x, s.y, r, mine ? '#9fe6ff' : '#7a1a9a', 2.6); drawSigil(ctx, s.x, s.y, 0.5, mine ? '#ffffff' : '#ff90ff', 1.6);
      break;
    }
    case 'missile':
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
      cel(ctx, [[-12, -4], [6, -4], [12, 0], [6, 4], [-12, 4]], mine ? '#9fe6ff' : '#6b6b73', '#3c3c44', { seed: 981, lw: 2.4, j: 0.3 });
      star(ctx, -15, 0, 7 + Math.random() * 4, 3, 5, Math.random() * 6, '#ffd36a');
      ctx.restore(); break;
    case 'wave': {
      const d = sgn(s.vx), dark = s.style === 'dark';
      shp(ctx, [[s.x - 22, s.y], [s.x - 14 * d, s.y - 30], [s.x, s.y - 46], [s.x + 12 * d, s.y - 26], [s.x + 24, s.y]], dark ? '#2a222c' : C.crust, { seed: 990 + ART.boil, lw: 3.5, j: 2 });
      ctx.beginPath(); ctx.arc(s.x, s.y, 40, Math.PI, TAU); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(224,90,255,0.8)'; ctx.stroke(); break;
    }
    case 'rock':
      if (s.warn > 0) {
        const gy = groundBelow(s.x), a = 0.5 + Math.sin(t * 30) * 0.3;
        ctx.save(); ctx.globalAlpha = a;
        ctx.beginPath(); ctx.ellipse(s.x, gy - 3, 26, 7, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4a2a'; ctx.stroke();
        txt(ctx, '!', s.x, gy - 26, 30, '#ff4a2a'); ctx.restore();
      } else {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 4);
        if (s.style === 'dark') cel(ctx, ePts(0, 0, 18, 18, 7), '#3a2a44', '#1a1020', { seed: 996, lw: 3.5, j: 1.4 });
        else cel(ctx, ePts(0, 0, 20, 16, 8), C.crust, C.crustS, { seed: 995, lw: 3.5, j: 1.4 });
        ctx.restore();
      }
      break;
    case 'bomb': case 'shell':
      if (s.kind === 'shell' && s.owner !== 'p' && s.tx !== undefined) { const pu = 0.5 + Math.sin(t * 25) * 0.3; ctx.save(); ctx.globalAlpha = pu; ctx.beginPath(); ctx.ellipse(s.tx, s.ty - 3, 40, 9, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4a2a'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(s.tx - 14, s.ty - 3); ctx.lineTo(s.tx + 14, s.ty - 3); ctx.moveTo(s.tx, s.ty - 9); ctx.lineTo(s.tx, s.ty + 3); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 6);
      circ(ctx, 0, 0, s.kind === 'shell' ? 10 : 9, mine ? '#4a8aa0' : '#1e1a1c', 2.6);
      circ(ctx, -3, -3, 2.5, '#6a6a70', 0);
      ctx.restore();
      star(ctx, s.x + 5, s.y - 9, 5 + Math.random() * 3, 2, 5, t * 20, '#ffd36a');
      break;
    case 'cleaver':
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 16);
      cel(ctx, [[-14, -10], [10, -11], [12, 6], [-12, 7]], mine ? '#9fe6ff' : '#8f8a82', '#5b4f45', { seed: 982, lw: 2.8, j: 0.4 });
      shp(ctx, [[-14, -2], [-24, -2], [-24, 2], [-14, 2]], C.wood, { lw: 2, j: 0.2 });
      ctx.restore(); break;
    case 'feather':
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 5, 0, 0, TAU); ctx.fillStyle = mine ? '#9fe6ff' : s.style === 'gold' ? C.gold : '#2a222c'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = mine ? INK : s.style === 'gold' ? INK : '#c070e0'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore(); break;
    case 'gas': { const k = Math.min(1, s.life / 0.6); ctx.save(); ctx.globalAlpha = 0.22 * k; ctx.beginPath(); ctx.arc(s.x, s.y, 75, 0, TAU); ctx.fillStyle = '#8ac040'; ctx.fill(); ctx.globalAlpha = 0.5 * k; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.strokeStyle = '#c8ff5a'; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); break; }
    case 'bile': circ(ctx, s.x, s.y, 9, mine ? '#9fe6ff' : '#9ac040', 2.4); circ(ctx, s.x - 2, s.y - 2, 3, '#e0ff9a', 0); break;
    case 'flamepatch': { const k = Math.min(1, s.life / 0.4); ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.ellipse(s.x, s.y - 2, 22, 6, 0, 0, TAU); ctx.fillStyle = '#ff7a2a'; ctx.fill(); ctx.restore(); break; }
    case 'pillar':
      if (s.warn > 0) {
        const pu = 0.5 + Math.sin(t * 25) * 0.3;
        ctx.save(); ctx.globalAlpha = pu; ctx.beginPath(); ctx.ellipse(s.x, s.y - 3, 30, 8, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#e050ff'; ctx.stroke();
        ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(s.x - 28, s.y); ctx.lineTo(s.x - 28, s.y - 290); ctx.moveTo(s.x + 28, s.y); ctx.lineTo(s.x + 28, s.y - 290); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
        drawSigil(ctx, s.x, s.y - 18, 0.9, '#e050ff'); ctx.restore();
      } else {
        const g = ctx.createLinearGradient(s.x - 30, 0, s.x + 30, 0); g.addColorStop(0, 'rgba(255,60,160,0)'); g.addColorStop(0.3, 'rgba(255,90,200,0.85)'); g.addColorStop(0.5, '#fff0ff'); g.addColorStop(0.7, 'rgba(255,90,200,0.85)'); g.addColorStop(1, 'rgba(255,60,160,0)');
        ctx.fillStyle = g; ctx.fillRect(s.x - 30, s.y - 300, 60, 300);
      }
      break;
    case 'ring': {
      const k = s.life / (s.life0 || 2.4);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.rad, 0, TAU); ctx.lineWidth = 26; ctx.strokeStyle = `rgba(30,10,40,${0.5 * k})`; ctx.stroke();
      ctx.lineWidth = 10; ctx.strokeStyle = `rgba(200,90,255,${0.9 * k})`; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.stroke();
      break;
    }
  }
}
function drawFx(t) {
  for (const f of G.fx) {
    const k = f.t / f.max;
    if (FX_DRAW[f.type]) { FX_DRAW[f.type](f, 1 - k); continue; }
    if (f.type === 'honk') {
      for (let i = 0; i < 3; i++) {
        const r = 30 + k * 280 - i * 40; if (r < 10) continue;
        ctx.beginPath(); ctx.arc(f.x, f.y, r, f.a - 0.75, f.a + 0.75);
        ctx.lineWidth = 12 * (1 - k); ctx.strokeStyle = INK; ctx.stroke();
        ctx.lineWidth = 7 * (1 - k); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
      }
    } else if (f.type === 'holy') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, f.x, f.y, 900 * k, `rgba(255,210,110,${0.5 * (1 - k)})`); ctx.restore();
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(1, 1000 * k - i * 80), 0, TAU); ctx.lineWidth = 22 * (1 - k); ctx.strokeStyle = i ? '#fff4c0' : '#ffd36a'; ctx.stroke(); }
    } else if (f.type === 'warp') {
      const w = 34 * (1 - k * 0.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, f.y - 260, 0, f.y);
      g.addColorStop(0, 'rgba(200,60,255,0)'); g.addColorStop(1, 'rgba(220,100,255,0.7)');
      ctx.fillStyle = g; ctx.fillRect(f.x - w / 2, f.y - 260, w, 260);
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(f.x, f.y - 2, 30 + k * 10, 7, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#e07aff'; ctx.stroke();
    } else if (f.type === 'phase') {
      for (let i = 0; i < 3; i++) { const r = Math.max(1, k * 1100 - i * 90); ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.lineWidth = 30 * (1 - k); ctx.strokeStyle = i === 1 ? 'rgba(255,240,220,0.9)' : 'rgba(224,90,255,0.8)'; ctx.stroke(); }
    } else if (f.type === 'zap') {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const [lw, c] of [[9 * (1 - k) + 2, INK], [5 * (1 - k) + 1, '#7ac8ff'], [2, '#ffffff']]) {
        ctx.beginPath();
        for (let i = 0; i < f.pts.length - 1; i++) {
          const [ax, ay] = f.pts[i], [bx, by] = f.pts[i + 1], n = 6;
          if (i === 0) ctx.moveTo(ax, ay);
          for (let j = 1; j <= n; j++) { const q = j / n, jit = j < n ? 14 : 0; ctx.lineTo(lerp(ax, bx, q) + hash(ART.boil * 13 + i * 7 + j) * jit, lerp(ay, by, q) + hash(ART.boil * 17 + i * 5 + j + 3) * jit); }
        }
        ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke();
      }
      ctx.restore();
    } else if (f.type === 'slash') {
      const l = f.len * (0.4 + k * 0.6), w = 14 * (1 - k), ca = Math.cos(f.a), sa = Math.sin(f.a);
      ctx.save(); ctx.translate(f.x, f.y);
      for (const [lw, c] of [[w + 6, INK], [w, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(-ca * l, -sa * l); ctx.quadraticCurveTo(-sa * 6, ca * 6, ca * l, sa * l); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
      ctx.restore();
    } else if (f.type === 'hit') {
      const r = 6 + k * 8;
      for (const [lw, c] of [[5, INK], [2.5, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(f.x - r, f.y - r); ctx.lineTo(f.x - r * 0.4, f.y - r * 0.4); ctx.moveTo(f.x + r, f.y - r); ctx.lineTo(f.x + r * 0.4, f.y - r * 0.4); ctx.moveTo(f.x - r, f.y + r); ctx.lineTo(f.x - r * 0.4, f.y + r * 0.4); ctx.moveTo(f.x + r, f.y + r); ctx.lineTo(f.x + r * 0.4, f.y + r * 0.4); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
    } else if (f.type === 'tracer') {
      const k2 = Math.min(1, k * 4), w = 7 * (1 - k2) + 1.5, a = 1 - k;
      ctx.save(); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1);
      if (k2 < 1) { ctx.lineWidth = w + 6; ctx.strokeStyle = `rgba(0,0,0,${0.9 * (1 - k2)})`; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = '#fff4c8'; ctx.stroke(); }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 3 + 10 * a; ctx.strokeStyle = `rgba(255,190,120,${0.28 * a})`; ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(255,255,255,${0.7 * a})`; ctx.stroke();
      for (const [hx, hy] of f.hits) { const r = 10 + k * 40; ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.lineWidth = 4 * a; ctx.strokeStyle = `rgba(255,240,200,${a})`; ctx.stroke(); }
      ctx.restore();
    } else if (f.type === 'melta') {
      const w = 26 * (1 - k * 0.7), n = 14, dx = (f.x1 - f.x0) / n, dy = (f.y1 - f.y0) / n, L = Math.hypot(f.x1 - f.x0, f.y1 - f.y0) || 1, px = -(f.y1 - f.y0) / L, py = (f.x1 - f.x0) / L;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); for (let i = 1; i <= n; i++) { const wob = i < n ? Math.sin(i * 1.7 + G.time * 60) * 5 : 0; ctx.lineTo(f.x0 + dx * i + px * wob, f.y0 + dy * i + py * wob); }
      ctx.lineWidth = w + 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = w; ctx.strokeStyle = '#ff6a1a'; ctx.stroke();
      ctx.lineWidth = w * 0.55; ctx.strokeStyle = '#ffd36a'; ctx.stroke();
      ctx.lineWidth = w * 0.2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = w * 3; ctx.strokeStyle = `rgba(255,120,40,${0.35 * (1 - k)})`; ctx.stroke();
      ctx.restore();
    } else if (f.type === 'beam') {
      const w = f.w * (1 - k);
      ctx.save(); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1);
      ctx.lineWidth = w + 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = w; ctx.strokeStyle = f.col || '#7ac8ff'; ctx.stroke();
      ctx.lineWidth = w * 0.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = w * 3; ctx.strokeStyle = `rgba(${f.glow || '120,200,255'},${0.3 * (1 - k)})`; ctx.stroke();
      ctx.restore();
    } else if (f.type === 'lightning') {
      ctx.save(); ctx.lineJoin = 'round';
      const pts = [[f.x + hash(1 + ART.boil) * 20, f.y - 700]];
      for (let i = 1; i <= 10; i++) pts.push([f.x + hash(i * 7 + ART.boil) * 30 * (1 - i / 10), f.y - 700 + i * 70]);
      for (const [lw, c] of [[16 * (1 - k), INK], [9 * (1 - k), '#7ac8ff'], [3, '#fff']]) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, f.x, f.y - 40, 260 * (1 - k), 'rgba(120,200,255,0.6)');
      ctx.restore();
    }
  }
}
function postFx() {
  const T = World.theme;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = T.tint; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  drawWeather(T.weather);
  const v = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,2,2,0.72)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
  const p = G.player;
  if (p && !p.dead && Game.state === 'play') {
    if (p.hp <= 2) { const a = 0.25 + Math.sin(G.time * 6) * 0.12; const r = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.4, VW / 2, VH / 2, VH); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(160,10,10,${a})`); ctx.fillStyle = r; ctx.fillRect(0, 0, VW, VH); }
    if (p.rage > 0) { ctx.lineWidth = 18; ctx.strokeStyle = `rgba(255,200,80,${0.25 + Math.sin(G.time * 12) * 0.1})`; ctx.strokeRect(0, 0, VW, VH); }
  }
  if (G.flash > 0 && !Opts.d.noflash) { ctx.globalAlpha = Math.min(1, G.flash); ctx.fillStyle = G.flashCol; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
  const ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0;
  for (let x = -ox; x < VW; x += 256) for (let y = -oy; y < VH; y += 256) ctx.drawImage(BG.grain, x, y);
}
function drawWeather(kind) {
  const add = kind === 'embers' || kind === 'spores';
  if (add) ctx.globalCompositeOperation = 'lighter';
  for (const e of weather) {
    let col;
    if (kind === 'embers') { e.y -= e.v * 0.016 * e.z; e.x += Math.sin(e.ph) * 0.4 - 0.15; col = `rgba(255,${150 + ((e.ph * 20) % 60) | 0},60,${0.5 * e.z})`; }
    else if (kind === 'spores') { e.y -= e.v * 0.006 * e.z; e.x += Math.sin(e.ph) * 0.6; col = `rgba(220,120,255,${0.45 * e.z})`; }
    else if (kind === 'ash') { e.y += e.v * 0.01 * e.z; e.x += Math.sin(e.ph) * 0.5 - 0.2; col = `rgba(170,160,150,${0.5 * e.z})`; }
    else if (kind === 'snow') { e.y += e.v * 0.025 * e.z; e.x += Math.sin(e.ph) * 0.8 - 0.4; col = `rgba(240,245,255,${0.75 * e.z})`; }
    else { e.y += e.v * 0.12 * e.z; col = `rgba(150,200,120,${0.4 * e.z})`; }
    e.ph += 0.03;
    const x = ((e.x - G.cam.x * 0.2 * e.z) % VW + VW) % VW, y = ((e.y - G.cam.y * 0.2 * e.z) % VH + VH) % VH;
    ctx.fillStyle = col;
    if (kind === 'drips') ctx.fillRect(x, y, 1.5, 10 * e.z);
    else ctx.fillRect(x, y, e.s * (kind === 'snow' ? 1.4 : 1), e.s * (kind === 'snow' ? 1.4 : 1));
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- boot ----------
let lastTs = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0); lastTs = ts;
  acc += dt;
  Input.pollPad();
  let first = true;
  while (acc >= STEP) { update(STEP); acc -= STEP; if (first) { Input.endFrame(); first = false; } }
  render();
}
function boot() {
  canvas = document.getElementById('c'); ctx = canvas.getContext('2d');
  resize(); addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  addEventListener('orientationchange', () => { setTimeout(resize, 250); setTimeout(resize, 700); });
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 100));
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  Input.init(canvas, toLogical);
  Save.load(); Opts.load(); applyKeyBinds(); applyColourVision(); TouchPad.init(canvas, toLogical);
  setBackgrounds('cathedral');
  buildLevel(0); G.player = new Player(200, 912, Save.d); G.cam.y = World.H * TS - VH;
  const q = new URLSearchParams(location.search);
  if (q.has('level')) { startLevel(clamp(+q.get('level') - 1, 0, LEVELS.length - 1)); if (q.has('warp')) { const x = +q.get('warp'); G.checkpoint = { x: (x + 0.5) * TS, y: 19 * TS }; G.player.spawn(G.checkpoint.x, G.checkpoint.y); G.cam.x = G.player.cx - 600; } }
  if (q.has('phone')) Opts.d.device = 'phone'; else if (q.has('pc') || q.has('unlockall') || q.has('level')) Opts.d.device = Opts.d.device || 'pc';
  if (!Opts.d.device) { Game.state = 'device'; Device.sel = looksLikePhone() ? 0 : 1; }
  TouchPad.on = isPhone();
  window.__gf = { G, Game, World, Input, Save, startLevel, respawn, completeLevel };
  requestAnimationFrame(frame);
}
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load(`40px ${F_TITLE}`), document.fonts.load(`20px ${F_HUD}`)]), new Promise((r) => setTimeout(r, 1500))]).then(boot, boot);
else addEventListener('load', boot);
