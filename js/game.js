'use strict';
// ROAD WORKS: game flow (menu -> draft -> place -> race -> results), cameras, HUD, effects and input.

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const FAST = Math.max(1, +QS.get('fast') || 1);
const COLORS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533'];
const BOTS = ['Bolt', 'Nitro', 'Rusty', 'Zippy', 'Dash', 'Turbo', 'Sprocket', 'Vroomba', 'Gravel', 'Skid'];
const KIND_COL = { deadly: '#ff3346', block: '#9aa3b2', help: '#3ddc84', bomb: '#ff8a1f' };
const RACE_TIME = 75, PICK_TIME = 12, PLACE_TIME = 20, STEP = 1 / 240;
const SKY = { top: hexRGB('#3478d1'), hor: hexRGB('#cfe6ff'), sun: [1.05, .98, .88] };

const G = {
  phase: 'menu', mapIdx: 0, skill: 'normal', target: 10, spectate: false,
  world: null, cars: [], round: 0, clock: 0, hz: 0, phaseT: 0, acc: 0,
  deck: [], pickers: [], pickIdx: 0, placers: [], finishers: [], dry: 0,
  cursor: null, rot: 0, mouse: [0, 0], particles: [], skids: [],
  cam: { eye: [0, 80, -80], look: [0, 0, 0], yaw: 0, fov: 1 }, pc: null,
  keys: new Set(), follow: null, endT: 0, msgT: 0,
};
window.G = G;

// ---------------- setup ----------------
function init() {
  try { GL.init($('game')); }
  catch (e) { const d = document.createElement('div'); d.id = 'err'; d.textContent = 'ROAD WORKS needs WebGL2. ' + e.message; document.body.appendChild(d); return; }
  buildMenu();
  loadMap(G.mapIdx);
  bindInput();
  if (QS.has('auto')) startGame(true);
  requestAnimationFrame(frame);
}

function buildMenu() {
  const mk = (box, items, get, set) => {
    $(box).innerHTML = '';
    items.forEach(([label, val]) => {
      const b = document.createElement('button'); b.textContent = label;
      b.className = get() === val ? 'on' : '';
      b.onclick = () => { set(val); SFX.init(); SFX.hover(); buildMenu(); };
      $(box).appendChild(b);
    });
  };
  mk('mapBtns', TRACKS.map((m, i) => [m.name, i]), () => G.mapIdx, v => { G.mapIdx = v; loadMap(v); });
  mk('skillBtns', [['Easy', 'easy'], ['Normal', 'normal'], ['Hard', 'hard']], () => G.skill, v => G.skill = v);
  mk('ptsBtns', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  $('mapDesc').textContent = TRACKS[G.mapIdx].desc;
}

function loadMap(i) {
  const T = buildTrack(TRACKS[i]);
  T.minY = Math.min(...T.S.map(s => s.y));
  T.midY = T.S.reduce((a, s) => a + s.y, 0) / T.S.length;
  G.world = new World(T);
  G.skids = [];
}

function startGame(spectate) {
  SFX.init();
  G.spectate = spectate;
  loadMap(G.mapIdx);
  const names = BOTS.slice().sort(() => Math.random() - .5);
  G.cars = [];
  for (let i = 0; i < 4; i++) {
    const human = !spectate && i === 0;
    G.cars.push(makeCar(i, human ? 'YOU' : names[i], COLORS[i], human, G.skill));
  }
  G.round = 1; G.finishers = []; G.dry = 0;
  $('feed').innerHTML = '';
  show('menu', false); show('win', false);
  goDraft(shuffle(G.cars.slice()), 'Opening draft: everyone gets a card');
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function show(id, on) { $(id).classList.toggle('hide', !on); }
function human() { return G.cars.find(c => c.human); }
function dot(col) { return `<span class="dot" style="background:${col}"></span>`; }

// ---------------- draft ----------------
function dealDeck() {
  const types = Object.keys(PIECES), deck = [], count = {};
  const total = types.reduce((s, t) => s + PIECES[t].weight, 0);
  let deadly = 0;
  while (deck.length < 9) {
    let r = Math.random() * total, t = types[0];
    for (const k of types) { r -= PIECES[k].weight; if (r <= 0) { t = k; break; } }
    if (t === 'bomb' && G.world.pieces.length < 3) continue;
    if ((count[t] || 0) >= 2) continue;
    if (PIECES[t].kind === 'deadly' && deadly >= 5) continue;
    if (PIECES[t].kind === 'deadly') deadly++;
    count[t] = (count[t] || 0) + 1;
    deck.push({ type: t, taken: null });
  }
  return deck;
}

function goDraft(pickers, note) {
  G.phase = 'draft'; G.phaseT = 0;
  G.deck = dealDeck();
  G.pickers = pickers; G.pickIdx = 0; G.pickT = 0;
  G.picks = new Map();
  G.pickers.forEach(c => c.pickDelay = .7 + Math.random() * .9);
  $('draftTitle').textContent = 'ROUND ' + G.round + ' · PICK A CARD';
  G.draftNote = note || '';
  setHud(false);
  show('draft', true); show('results', false);
  renderDraft();
}

function renderDraft() {
  const cur = G.pickers[G.pickIdx];
  $('order').innerHTML = G.pickers.map((c, i) =>
    `<div class="chip ${i === G.pickIdx ? 'cur' : ''} ${i < G.pickIdx ? 'done' : ''}">${dot(c.color)}${c.name}${i < G.pickIdx ? ' ✓' : ''}</div>`).join('');
  $('draftSub').textContent = !cur ? 'All picked! Get ready to build…'
    : (G.draftNote ? G.draftNote + ' · ' : '') + (cur.human ? 'Your pick!' : cur.name + ' is picking…');
  $('cards').innerHTML = '';
  G.deck.forEach((d, i) => {
    const p = PIECES[d.type], el = document.createElement('div');
    const can = !d.taken && cur && cur.human;
    el.className = 'card' + (d.taken ? ' taken' : '') + (can ? ' can' : ' nope');
    el.style.setProperty('--k', KIND_COL[p.kind]);
    el.innerHTML = `<span class="ic">${p.icon}</span><div class="nm">${p.name}</div><div class="ds">${p.desc}</div>` +
      (d.taken ? `<div class="tk" style="color:${d.taken.color}">${d.taken.name}</div>` : '');
    if (can) { el.onclick = () => doPick(cur, i); el.onmouseenter = () => SFX.hover(); }
    $('cards').appendChild(el);
  });
}

function doPick(car, i) {
  if (G.deck[i].taken) return;
  G.deck[i].taken = car;
  G.picks.set(car, G.deck[i].type);
  SFX.pick();
  G.pickIdx++; G.pickT = 0;
  renderDraft();
}

function aiChooseCard(car) {
  const free = G.deck.map((d, i) => [d, i]).filter(([d]) => !d.taken);
  const n = G.world.pieces.length;
  let best = free[0], bs = -1;
  for (const [d, i] of free) {
    const k = PIECES[d.type].kind;
    let s = Math.random() * 2.2 + ({ deadly: 1.5, block: 1.3, help: 1.1, bomb: n > 8 ? 2.4 : .3 })[k];
    if (G.dry && k === 'bomb') s += 2;
    if (G.dry && k === 'deadly') s -= 1.5;
    if (s > bs) { bs = s; best = [d, i]; }
  }
  return best[1];
}

function updateDraft(dt) {
  G.pickT += dt;
  const cur = G.pickers[G.pickIdx];
  $('pickBar').style.width = cur && cur.human ? Math.max(0, 100 - G.pickT / PICK_TIME * 100) + '%' : '0%';
  if (!cur) { if (G.pickT > .9) goPlace(); return; }
  if (cur.human) { if (G.pickT > PICK_TIME) { const free = G.deck.map((d, i) => d.taken ? -1 : i).filter(i => i >= 0); doPick(cur, free[Math.random() * free.length | 0]); } }
  else if (G.pickT > cur.pickDelay) doPick(cur, aiChooseCard(cur));
}

// ---------------- placement ----------------
function fitDist() {
  const T = G.world.track, aspect = innerWidth / innerHeight, tf = Math.tan(25 * Math.PI / 180);
  return Math.max(T.h * CELL / 2 / tf, T.w * CELL / 2 / (tf * aspect)) * .95;
}
function goPlace() {
  G.phase = 'place'; G.phaseT = 0; G.rot = 0;
  show('draft', false);
  G.placers = G.pickers.map(car => ({ car, type: G.picks.get(car), done: false, at: 1.5 + Math.random() * 6 }));
  const me = G.placers.find(p => p.car.human);
  const T = G.world.track;
  G.pc = { x: T.w * CELL / 2, z: T.h * CELL / 2, dist: fitDist() * .8 };
  show('placebar', true);
  $('placeT1').innerHTML = me ? `Place your ${PIECES[me.type].icon} ${PIECES[me.type].name}` : 'The others are building…';
  $('placeT2').innerHTML = me ? 'Click to place · <kbd>R</kbd> / right-click to rotate · <kbd>W A S D</kbd> move · scroll to zoom<br><b style="color:#58a8ff">blue</b> = OK, <b style="color:#ff5566">red</b> = not here'
    : 'Watch where they put things. <kbd>W A S D</kbd> move · scroll to zoom';
}

function anchorFor(type, cell, rot) {
  const [W, D] = dims(type, rot);
  return [cell[0] - Math.floor((W - 1) / 2), cell[1] - Math.floor((D - 1) / 2)];
}

function commitPlace(pl, c, r, rot) {
  const res = G.world.place(pl.type, c, r, rot, pl.car);
  pl.done = true;
  if (res.bomb) { boom(res.x, res.y + 2, res.z, '#ff8a1f', 70); SFX.boom(); G.shake = .5; }
  else SFX.place();
  feed(`${dot(pl.car.color)} ${pl.car.name} placed ${PIECES[pl.type].icon} ${PIECES[pl.type].name}` + (res.bomb ? ` (cleared ${res.gone})` : ''));
  if (res.removed && res.removed.length) feed(`🚧 Road crew took away the oldest ${res.removed.map(p => PIECES[p.type].name).join(', ')}`);
}

function feed(html) {
  const d = document.createElement('div'); d.innerHTML = html; $('feed').appendChild(d);
  while ($('feed').children.length > 6) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 7000);
}

// the AI's idea of the racing line
function currentRoute(w) {
  const T = w.track, g = T.grid[1], D = w.dist, out = [];
  let c = Math.floor(g.x / CELL), r = Math.floor(g.z / CELL);
  for (let i = 0; i < 800; i++) {
    out.push([c, r]);
    if (T.at(c, r) === 'F') break;
    let best = null, bd = D[r][c];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nc = c + dc, nr = r + dr;
      if (nr >= 0 && nr < T.h && nc >= 0 && nc < T.w && D[nr][nc] < bd) { bd = D[nr][nc]; best = [nc, nr]; }
    }
    if (!best) break; [c, r] = best;
  }
  return out;
}

function aiPlace(pl) {
  const w = G.world, T = w.track, route = currentRoute(w);
  const onRoute = new Map(route.map(([c, r], i) => [c + ',' + r, i]));
  const kind = PIECES[pl.type].kind;
  const offLine = kind !== 'help' && Math.random() < .35; // sometimes just put it somewhere
  let best = null, bs = -Infinity;
  for (let i = 0; i < 220; i++) {
    const rot = Math.random() * 4 | 0;
    let cell;
    if (pl.type === 'bomb' && w.pieces.length) { const p = w.pieces[Math.random() * w.pieces.length | 0]; cell = [p.c + (Math.random() * 3 | 0) - 1, p.r + (Math.random() * 3 | 0) - 1]; }
    else { const k = route[Math.random() * route.length | 0], spread = offLine ? 6 : 3; cell = [k[0] + (Math.random() * (spread * 2 + 1) | 0) - spread, k[1] + (Math.random() * (spread * 2 + 1) | 0) - spread]; }
    const [c, r] = anchorFor(pl.type, cell, rot);
    if (w.checkPlace(pl.type, c, r, rot)) continue;
    const cells = footprint(pl.type, c, r, rot);
    let s = Math.random() * 2;
    if (pl.type === 'bomb') {
      const set = new Set(cells.map(([x, y]) => x + ',' + y));
      for (const p of w.pieces) if (footprint(p.type, p.c, p.r, p.rot).some(([x, y]) => set.has(x + ',' + y))) s += PIECES[p.type].kind === 'help' ? -1 : 3;
    } else {
      if (!offLine) s += cells.filter(([x, y]) => onRoute.has(x + ',' + y)).length * (kind === 'help' ? 1.2 : 1);
      if (PIECES[pl.type].dir) {
        const idx = onRoute.get(cells[0][0] + ',' + cells[0][1]) ?? onRoute.get(cells[cells.length - 1][0] + ',' + cells[cells.length - 1][1]);
        if (idx !== undefined && route[idx + 2]) {
          const dx = route[idx + 2][0] - route[idx][0], dz = route[idx + 2][1] - route[idx][1], l = Math.hypot(dx, dz) || 1;
          const dotv = (dx * Math.sin(rot * Math.PI / 2) + dz * Math.cos(rot * Math.PI / 2)) / l;
          s += pl.type === 'cannon' ? (Math.abs(dotv) < .3 ? 2 : -1) : dotv * 4;
        }
      }
    }
    if (s > bs) { bs = s; best = [c, r, rot]; }
  }
  if (!best) best = anyValid(pl.type);
  if (best) commitPlace(pl, ...best); else { pl.done = true; feed(`${dot(pl.car.color)} ${pl.car.name} couldn't fit their ${PIECES[pl.type].name}`); }
}

function anyValid(type) {
  const T = G.world.track, opts = [];
  for (let k = 0; k < 4000 && opts.length < 30; k++) {
    const c = Math.random() * T.w | 0, r = Math.random() * T.h | 0, rot = Math.random() * 4 | 0;
    if (!T.isRoad(c, r)) continue;
    if (!G.world.checkPlace(type, c, r, rot)) opts.push([c, r, rot]);
  }
  return opts.length ? opts[Math.random() * opts.length | 0] : null;
}

function humanPlacement() {
  const pl = G.placers.find(p => p.car.human && !p.done);
  if (!pl || !G.cursor) return null;
  const [c, r] = anchorFor(pl.type, G.cursor, G.rot);
  return { pl, c, r, rot: G.rot, why: G.world.checkPlace(pl.type, c, r, G.rot) };
}

function updatePlace(dt) {
  G.phaseT += dt;
  // pan the build camera
  const k = G.keys, sp = G.pc.dist * 1.1 * dt;
  if (k.has('KeyW') || k.has('ArrowUp')) G.pc.z += sp;
  if (k.has('KeyS') || k.has('ArrowDown')) G.pc.z -= sp;
  if (k.has('KeyA') || k.has('ArrowLeft')) G.pc.x += sp;
  if (k.has('KeyD') || k.has('ArrowRight')) G.pc.x -= sp;
  const T = G.world.track;
  G.pc.x = Math.max(0, Math.min(T.w * CELL, G.pc.x)); G.pc.z = Math.max(-40, Math.min(T.h * CELL, G.pc.z));
  G.cursor = screenToCell(G.mouse[0], G.mouse[1]);

  $('placeBar').style.width = Math.max(0, 100 - G.phaseT / PLACE_TIME * 100) + '%';
  for (const pl of G.placers) if (!pl.car.human && !pl.done && G.phaseT > pl.at) aiPlace(pl);
  const me = G.placers.find(p => p.car.human && !p.done);
  if (me && G.phaseT > PLACE_TIME) { const v = anyValid(me.type); if (v) commitPlace(me, ...v); else me.done = true; }
  if (G.placers.every(p => p.done)) { G.endT += dt; if (G.endT > 1) { G.endT = 0; goCountdown(); } }
  else G.endT = 0;
  const hp = humanPlacement();
  if (hp && hp.why) { $('tip').textContent = hp.why; $('tip').style.left = G.mouse[0] + 'px'; $('tip').style.top = G.mouse[1] + 'px'; show('tip', true); }
  else show('tip', false);
}

function tryHumanPlace() {
  const hp = humanPlacement();
  if (!hp) return;
  if (hp.why) { SFX.nope(); return; }
  commitPlace(hp.pl, hp.c, hp.r, hp.rot);
}

// ---------------- race ----------------
function goCountdown() {
  G.phase = 'countdown'; G.phaseT = 0; G.hz = 0; G.acc = 0;
  show('placebar', false); show('tip', false);
  const T = G.world.track, order = shuffle(G.cars.slice());
  order.forEach((car, i) => { const g = T.grid[i]; resetCar(car, g.x, g.z, g.h, G.world); car.lastMark = [null, null, null, null]; });
  G.world.balls = [];
  G.world.pieces.forEach(p => p.lastShot = null);
  G.finishers = []; G.skids = [];
  G.follow = human() || G.cars[0];
  G.cam.yaw = G.follow ? heading(G.follow) : 0;
  G.lastBeep = 4; G.raceT = 0;
  setHud(true); big('');
}

function humanInput() {
  const k = G.keys;
  return {
    throttle: (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0),
    steer: (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
    handbrake: k.has('Space') || k.has('ShiftLeft'),
  };
}

function updateRace(dt) {
  const counting = G.phase === 'countdown';
  if (counting) {
    const left = 3 - G.phaseT; G.phaseT += dt;
    const n = Math.ceil(left);
    if (n !== G.lastBeep && n > 0) { G.lastBeep = n; SFX.beep(); big(String(n)); }
    if (left <= 0) { G.phase = 'race'; SFX.go(); big('GO!'); G.msgT = .8; }
  } else {
    G.raceT += dt;
    if (G.msgT > 0 && (G.msgT -= dt) <= 0) big('');
  }
  G.acc += dt;
  let n = 0;
  while (G.acc >= STEP && n < 12) {
    G.acc -= STEP; n++;
    G.hz += STEP;
    const t = G.hz;
    for (const car of G.cars) {
      if (!car.alive) continue;
      let inp = { throttle: 0, steer: 0 };
      if (counting) inp = { throttle: 0, steer: 0, handbrake: true };
      else if (car.finished) inp = { throttle: -.3, steer: 0 };
      else if (car.human) inp = humanInput();
      else inp = aiDrive(car, G.world, t, STEP);
      stepCar(car, inp, G.world, STEP, t);
    }
    collideCars(G.cars);
    if (!counting) for (const car of G.cars) {
      if (!car.alive || car.finished) continue;
      const why = G.world.deadlyAt(car.x, car.z, car.y, t);
      if (why) kill(car, why);
      else if (car.y < G.world.track.minY - 30) kill(car, 'FELL OFF');
      else if (G.world.track.at(Math.floor(car.x / CELL), Math.floor(car.z / CELL)) === 'F') finish(car);
    }
  }
  if (G.acc > STEP * 4) G.acc = 0;
  G.world.updateHazards(G.hz, dt, (kind, x, y, z) => { if (kind === 'cannon') { SFX.cannon(); puff(x, y, z); } });
  carEffects(dt);

  if (G.phase === 'race') {
    const live = G.cars.filter(c => c.alive && !c.finished);
    if (G.raceT > RACE_TIME) live.forEach(c => { c.alive = false; c.dead = 'OUT OF TIME'; });
    if (!live.length || G.raceT > RACE_TIME) { G.endT += dt; if (G.endT > 2) { G.endT = 0; goResults(); } }
  }
  const me = human();
  if (me && me.alive && !me.finished) G.follow = me;
  else if (!G.follow || !G.follow.alive || (G.follow.finished && G.cars.some(c => c.alive && !c.finished))) {
    const live = G.cars.filter(c => c.alive && !c.finished).sort((a, b) => G.world.distAt(a.x, a.z) - G.world.distAt(b.x, b.z));
    if (live.length) G.follow = live[0];
  }
  const f = G.follow;
  if (me && f === me) SFX.engine(speedOf(f), f.alive && !f.finished && !counting ? 1 : .4); else SFX.engine(0, 0);
  renderStandings();
  if (me && me.alive) $('speed').textContent = Math.round(speedOf(me) * 3.6) + ' km/h';
}

function carEffects(dt) {
  for (const car of G.cars) {
    if (!car.alive) continue;
    for (let i = 0; i < 4; i++) {
      const p = car.cpt[i];
      if (!car.contact[i] || !car.slip[i] || !p) { car.lastMark[i] = null; continue; }
      const l = car.lastMark[i];
      if (!l) { car.lastMark[i] = p; continue; }
      const d = Math.hypot(p[0] - l[0], p[2] - l[2]);
      if (d > .7) {
        G.skids.push({ x: (p[0] + l[0]) / 2, y: (p[1] + l[1]) / 2 + .05, z: (p[2] + l[2]) / 2, yaw: Math.atan2(-(p[2] - l[2]), p[0] - l[0]), len: d, a: car.slip[i] });
        car.lastMark[i] = p;
        if (Math.random() < .35) G.particles.push({ x: p[0], y: p[1] + .4, z: p[2], vx: (Math.random() - .5) * 2, vy: .8 + Math.random() * 1.2, vz: (Math.random() - .5) * 2, life: .8, max: .8, col: '#cfd3d8', s: .6, g: -1, grow: 2.2 });
      }
    }
    if (G.skids.length > 450) G.skids.splice(0, G.skids.length - 450);
    if (car.hit > 9) {
      for (let k = 0; k < 6; k++) G.particles.push({ x: car.x, y: car.y, z: car.z, vx: (Math.random() - .5) * 12, vy: Math.random() * 8, vz: (Math.random() - .5) * 12, life: .35, max: .35, col: '#ffcf5a', s: .2, emis: 1 });
      if (car === G.follow) { SFX.crash(Math.min(1, car.hit / 25)); G.shake = Math.max(G.shake, Math.min(.5, car.hit / 40)); }
      car.hit = 0;
    }
    if (car.bumped) { car.bumped = false; SFX.bump(); }
    if (car.respawned) { car.respawned = false; puff(car.x, car.y, car.z); if (car.human) { big('<small>RESET</small>'); G.msgT = .8; } }
  }
}

function kill(car, why) {
  car.alive = false; car.dead = why;
  if (why === 'FELL OFF') SFX.fall();
  else { boom(car.x, car.y + 1, car.z, car.color, 50); why === 'LASERED' ? SFX.zap() : SFX.boom(); G.shake = Math.max(G.shake, car === G.follow ? .8 : .25); }
  if (car.human) { big(`WRECKED<small>${why}</small>`); G.msgT = 2.2; }
}

function finish(car) {
  car.finished = true; car.finishT = G.raceT;
  G.finishers.push(car);
  if (car.human) { big(`FINISHED!<small>${ordinal(G.finishers.length)} place · ${G.raceT.toFixed(1)}s</small>`); G.msgT = 2.5; SFX.finish(); }
  else SFX.tick();
}

function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); }

function renderStandings() {
  const key = c => c.finished ? -1e4 + G.finishers.indexOf(c) : c.alive ? G.world.distAt(c.x, c.z) : 1e6;
  const rank = G.cars.slice().sort((a, b) => key(a) - key(b));
  $('standings').innerHTML = rank.map(c => `<div class="r ${!c.alive ? 'out' : ''}">${dot(c.color)}${c.name}<span class="st">${
    c.finished ? '🏁 ' + ordinal(G.finishers.indexOf(c) + 1) : !c.alive ? (c.dead === 'OUT OF TIME' ? '⏱' : '💀') : c.score + ' pts'}</span></div>`).join('');
  const left = G.phase === 'countdown' ? RACE_TIME : Math.max(0, RACE_TIME - G.raceT);
  $('clock').textContent = left.toFixed(1);
  $('clock').style.color = left < 10 ? '#ff5566' : '#fff';
  $('roundtag').textContent = 'ROUND ' + G.round + ' · FIRST TO ' + G.target;
}

function setHud(on) { ['standings', 'clock', 'roundtag', 'keys'].forEach(id => show(id, on)); show('speed', on && !!human()); if (!on) big(''); }
function big(html) { $('big').innerHTML = html; show('big', !!html); }

// ---------------- results ----------------
function goResults() {
  G.phase = 'results'; G.phaseT = 0;
  SFX.engine(0, 0);
  setHud(false);
  const n = G.cars.length, fin = G.finishers;
  const gained = new Map(G.cars.map(c => [c, []]));
  let note;
  if (fin.length === n) note = '😴 TOO EASY! Everyone finished, so nobody scores.';
  else if (!fin.length) note = '💀 Nobody made it! Everyone gets a card to fix things.';
  else {
    fin.forEach((c, i) => {
      gained.get(c).push(['Finish', 2]);
      if (i === 0) gained.get(c).push(['First', 1]);
      if (fin.length === 1) gained.get(c).push(['Solo', 1]);
    });
    note = fin.length === 1 ? `🏆 ${fin[0].name} was the only one through!` : `${fin.length} of ${n} made it through.`;
  }
  G.dry = fin.length ? 0 : G.dry + 1;
  if (G.dry >= 2) {
    const bad = shuffle(G.world.pieces.filter(p => PIECES[p.type].kind !== 'help')).slice(0, 3);
    if (bad.length) { G.world.removePieces(bad); note += ` 🚧 Road crew cleared ${bad.length} pieces.`; }
    G.dry = 0;
  }
  const before = new Map(G.cars.map(c => [c, c.score]));
  for (const [c, g] of gained) c.score += g.reduce((s, x) => s + x[1], 0);
  $('resTitle').textContent = 'ROUND ' + G.round + ' RESULTS';
  $('resNote').textContent = note;
  const rows = G.cars.slice().sort((a, b) => b.score - a.score);
  $('resRows').innerHTML = rows.map(c => {
    const g = gained.get(c), status = c.finished ? '🏁 ' + ordinal(fin.indexOf(c) + 1) : '💀 ' + (c.dead || '').toLowerCase();
    return `<div class="sr"><div>${dot(c.color)} ${c.name}</div>
      <div class="bar"><i data-w="${Math.min(100, c.score / G.target * 100)}" style="width:${Math.min(100, before.get(c) / G.target * 100)}%;background:${c.color}"></i>
      <b>${status}${g.length ? ' · ' + g.map(x => x[0] + ' +' + x[1]).join(' ') : ''}</b></div><div class="pts">${c.score}</div></div>`;
  }).join('');
  show('results', true);
  setTimeout(() => document.querySelectorAll('#resRows i').forEach(i => i.style.width = i.dataset.w + '%'), 120);
}

function continueFromResults() {
  if (G.phase !== 'results' || G.phaseT < .6) return;
  const top = G.cars.slice().sort((a, b) => b.score - a.score);
  if (top[0].score >= G.target && top[1].score < top[0].score) return goWin(top[0]);
  G.round++;
  const fin = G.finishers;
  if (!fin.length) goDraft(shuffle(G.cars.slice()), 'Nobody finished: everyone picks');
  else goDraft(fin.slice(), fin.length === G.cars.length ? 'Too easy! Make it harder' : 'Finishers pick, fastest first');
}

function goWin(car) {
  G.phase = 'win';
  show('results', false);
  $('winName').textContent = car.name === 'YOU' ? 'YOU WIN!' : car.name;
  $('winName').style.color = car.color;
  $('winRows').innerHTML = G.cars.slice().sort((a, b) => b.score - a.score).map(c =>
    `<div class="sr"><div>${dot(c.color)} ${c.name}</div><div class="bar"><i style="width:${Math.min(100, c.score / G.target * 100)}%;background:${c.color}"></i></div><div class="pts">${c.score}</div></div>`).join('');
  show('win', true);
  SFX.finish();
}

function toMenu() {
  G.phase = 'menu';
  ['draft', 'results', 'win', 'placebar', 'tip'].forEach(id => show(id, false));
  setHud(false); SFX.engine(0, 0);
  loadMap(G.mapIdx);
  show('menu', true);
}

// ---------------- effects ----------------
function boom(x, y, z, col, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 16;
    G.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: 4 + Math.random() * 16, vz: Math.sin(a) * s,
      life: .6 + Math.random() * .9, max: 1.5, col: Math.random() < .45 ? col : (Math.random() < .5 ? '#ffb02a' : '#33363d'), s: .3 + Math.random() * .7, emis: .4 });
  }
  for (let i = 0; i < 10; i++) G.particles.push({ x, y, z, vx: (Math.random() - .5) * 5, vy: 2 + Math.random() * 3, vz: (Math.random() - .5) * 5, life: 1.4, max: 1.4, col: '#555a63', s: 1.5, g: -1, grow: 3 });
}
function puff(x, y, z) {
  for (let i = 0; i < 10; i++) G.particles.push({ x, y, z, vx: (Math.random() - .5) * 5, vy: 2 + Math.random() * 3, vz: (Math.random() - .5) * 5, life: .6, max: .6, col: '#e6e6e6', s: .8, g: -2, grow: 2 });
}
function updateParticles(dt) {
  for (const p of G.particles) { p.vy -= (p.g ?? 25) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt; if (p.grow) p.s += p.grow * dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  if (G.particles.length > 600) G.particles.splice(0, G.particles.length - 600);
}

// ---------------- camera ----------------
function updateCamera(dt, aspect) {
  const T = G.world.track, cx = T.w * CELL / 2, cz = T.h * CELL / 2, midY = T.midY;
  let want, focus, radius;
  if (G.phase === 'menu' || G.phase === 'win' || G.phase === 'draft' || G.phase === 'results') {
    const a = G.clock * .05, R = Math.max(T.w, T.h) * CELL * .62;
    want = { eye: [cx + Math.sin(a) * R, midY + R * .62, cz + Math.cos(a) * R], look: [cx, midY - 10, cz], fov: 50 };
    focus = [cx, midY, cz]; radius = Math.max(T.w, T.h) * CELL * .62;
  } else if (G.phase === 'place') {
    const p = G.pc, gy = midY;
    want = { eye: [p.x, gy + p.dist * .82, p.z - p.dist * .57], look: [p.x, gy, p.z], fov: 50 };
    focus = [p.x, gy, p.z]; radius = Math.min(Math.max(T.w, T.h) * CELL * .62, p.dist * 1.1);
  } else {
    const f = G.follow, sp = speedOf(f);
    const dir = sp > 5 ? Math.atan2(f.vel[0], f.vel[2]) : heading(f);
    G.cam.yaw += wrapA(dir - G.cam.yaw) * (1 - Math.exp(-dt * 3.2));
    const sx = Math.sin(G.cam.yaw), sz = Math.cos(G.cam.yaw), dist = 9.5 + sp * .08, hgt = 3.6 + sp * .025;
    const eye = [f.pos[0] - sx * dist, f.pos[1] + hgt, f.pos[2] - sz * dist];
    const g = G.world.groundAt(eye[0], eye[2]); if (isFinite(g)) eye[1] = Math.max(eye[1], g + 1.5);
    want = { eye, look: [f.pos[0] + sx * 5, f.pos[1] + 1.2, f.pos[2] + sz * 5], fov: 60 + Math.min(18, sp * .38) };
    focus = [f.pos[0] + sx * 25, f.pos[1], f.pos[2] + sz * 25]; radius = 70;
  }
  const racing = G.phase === 'race' || G.phase === 'countdown';
  const k = racing ? 1 - Math.exp(-dt * 12) : G.phase === 'place' ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 4);
  for (let i = 0; i < 3; i++) { G.cam.eye[i] += (want.eye[i] - G.cam.eye[i]) * k; G.cam.look[i] += (want.look[i] - G.cam.look[i]) * k; }
  G.cam.fov += (want.fov - G.cam.fov) * k;
  G.shake = Math.max(0, (G.shake || 0) - dt * 1.5);
  const sh = G.shake * G.shake * 1.4, e = G.cam.eye.map(v => v + (Math.random() - .5) * sh);
  const P = M4.persp(G.cam.fov * Math.PI / 180, aspect, .5, 3000), V = M4.lookAt(e, G.cam.look, [0, 1, 0]);
  G.VP = M4.mul(P, V); G.iVP = M4.inv(G.VP); G.eye = e; G.focus = focus; G.radius = radius;
}

function screenToCell(mx, my) {
  if (!G.iVP) return null;
  const nx = mx / innerWidth * 2 - 1, ny = 1 - my / innerHeight * 2;
  const a = M4.xform(G.iVP, nx, ny, -1), b = M4.xform(G.iVP, nx, ny, 1);
  const d = v3.norm(v3.sub(b, a));
  for (let t = 0, step = 1; t < 2500; t += step) {
    const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t;
    const g = G.world.groundAt(x, z);
    if (isFinite(g) && y <= g) return [Math.floor(x / CELL), Math.floor(z / CELL)];
    if (y < G.world.track.minY - 20) {
      const k = (G.world.track.midY - a[1]) / d[1]; // fall back to a flat plane
      const px = a[0] + d[0] * k, pz = a[2] + d[2] * k;
      return [Math.floor(px / CELL), Math.floor(pz / CELL)];
    }
  }
  return null;
}

// ---------------- drawing ----------------
function drawWorld(t) {
  const w = G.world, I = M4.ident();
  GL.draw(w.meshes.road, I, [1, 1, 1], 1, 0, GL.MAT.ROAD);
  GL.draw(w.meshes.ground, I, [1, 1, 1], 1, 0, GL.MAT.GROUND);
  GL.draw(w.meshes.decor, I, [1, 1, 1], 1, 0, GL.MAT.PLAIN);
  GL.draw(w.meshes.clouds, I, [1, 1, 1], 1, .55, GL.MAT.PLAIN, false);
  for (const p of w.pieces) drawPiece(p, t, 1, G.clock);
  for (const b of w.balls) GL.draw('sphere', M4.TRS(b.x, b.y, b.z, 0, 1.6, 1.6, 1.6), '#15171c', 1, 0, 4);
}

function drawPlacement(t) {
  const hp = humanPlacement();
  if (!hp) return;
  const ok = !hp.why, col = ok ? '#2f8cff' : '#ff3346';
  const ghost = makePiece(hp.pl.type, hp.c, hp.r, hp.rot, null);
  const gy = G.world.track.baseHeight(ghost.cx, ghost.cz);
  ghost.by = isFinite(gy) ? gy : 0;
  drawPiece(ghost, t, .7, G.clock);
  const th = Math.max(.5, G.pc.dist * .007);
  const x0 = hp.c * CELL, z0 = hp.r * CELL, x1 = x0 + ghost.W * CELL, z1 = z0 + ghost.D * CELL;
  const T = G.world.track, Y = (x, z) => T.baseHeight(x, z) + .35;
  const pulse = .75 + .25 * Math.sin(G.clock * 8);
  for (const c of footprint(hp.pl.type, hp.c, hp.r, hp.rot)) {
    const cx = (c[0] + .5) * CELL, cz = (c[1] + .5) * CELL;
    GL.draw('box', M4.TRS(cx, Y(cx, cz) - .2, cz, 0, CELL - .1, .08, CELL - .1), col, .45 * pulse, 1, 0, false);
  }
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]])
    drawBeam(ax, az, bx, bz, Y(ax, az) + th / 2, th, col, .95, 1, Y(bx, bz) + th / 2);
  if (PIECES[hp.pl.type].dir) {
    const [ax, az] = toWorld(ghost, 0, -CELL * .3), [bx, bz] = toWorld(ghost, 0, ghost.ld * .5 + CELL * .6);
    drawBeam(ax, az, bx, bz, ghost.by + 4, .5, '#ffffff', .9, 1);
    const [hx, hz] = toWorld(ghost, -1.2, ghost.ld * .5 - .2), [kx, kz] = toWorld(ghost, 1.2, ghost.ld * .5 - .2);
    drawBeam(hx, hz, bx, bz, ghost.by + 4, .5, '#ffffff', .9, 1); drawBeam(kx, kz, bx, bz, ghost.by + 4, .5, '#ffffff', .9, 1);
  }
}

function drawSkids() {
  const n = G.skids.length;
  for (let i = 0; i < n; i++) {
    const s = G.skids[i], fade = Math.min(1, (i + 60) / n);
    GL.draw('box', M4.TRS(s.x, s.y, s.z, s.yaw, s.len + .1, .02, .34), '#0d0d0f', .5 * s.a * fade, 0, 0, false);
  }
}

function drawTags() {
  const box = $('tags');
  if (!(G.phase === 'race' || G.phase === 'countdown')) { box.innerHTML = ''; return; }
  let html = '';
  for (const c of G.cars) {
    if (!c.alive || (c === G.follow && c.human)) continue;
    const p = M4.xform(G.VP, c.x, c.y + 2.6, c.z);
    if (p[3] <= 0 || Math.abs(p[0]) > 1.1 || Math.abs(p[1]) > 1.1) continue;
    const sx = (p[0] + 1) / 2 * innerWidth, sy = (1 - p[1]) / 2 * innerHeight;
    html += `<div class="tag3d" style="left:${sx}px;top:${sy}px;background:${c.color}">${c.name}</div>`;
  }
  box.innerHTML = html;
}

// ---------------- main loop ----------------
let last = performance.now();
function frame(nowMs) {
  const real = Math.min(.05, (nowMs - last) / 1000); last = nowMs;
  for (let i = 0; i < FAST; i++) tick(real);
  render(real);
  requestAnimationFrame(frame);
}

function tick(dt) {
  G.clock += dt;
  if (G.phase === 'draft') updateDraft(dt);
  else if (G.phase === 'place') updatePlace(dt);
  else if (G.phase === 'countdown' || G.phase === 'race') updateRace(dt);
  else if (G.phase === 'results') { G.phaseT += dt; if (QS.has('auto') && G.phaseT > 3) continueFromResults(); }
  updateParticles(dt);
}

function render(dt) {
  const aspect = GL.resize();
  updateCamera(dt, aspect);
  const racing = G.phase === 'race' || G.phase === 'countdown';
  GL.begin(G.VP, G.eye, { focus: G.focus, radius: G.radius, skyTop: SKY.top, skyHor: SKY.hor, sun: SKY.sun,
    fogN: racing ? 160 : 500, fogF: racing ? 700 : 1800 });
  const t = racing || G.phase === 'results' ? G.hz : G.clock;
  drawWorld(t);
  if (G.phase === 'place') drawPlacement(t);
  if (racing || G.phase === 'results') { for (const c of G.cars) drawCar(c, G.world); drawSkids(); }
  for (const p of G.particles) {
    if (p.grow) GL.draw('lowsphere', M4.TRS(p.x, p.y, p.z, 0, p.s, p.s * .8, p.s), p.col, Math.min(1, p.life / p.max * 1.5) * .28, .5, 0, false);
    else GL.draw('box', M4.TRS(p.x, p.y, p.z, p.life * 7, p.s, p.s, p.s), p.col, Math.min(1, p.life / p.max * 2), p.emis || .2, 0, false);
  }
  GL.end();
  drawTags();
}

// ---------------- input ----------------
function bindInput() {
  addEventListener('keydown', e => {
    G.keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (G.phase === 'place' && (e.code === 'KeyR' || e.code === 'KeyE')) { G.rot = (G.rot + 1) % 4; SFX.hover(); }
    if (G.phase === 'place' && e.code === 'KeyQ') { G.rot = (G.rot + 3) % 4; SFX.hover(); }
    if (G.phase === 'race' && e.code === 'KeyR') { const me = human(); if (me && me.alive && !me.finished) respawn(me, G.world); }
    if (e.code === 'Space' || e.code === 'Enter') continueFromResults();
    if (e.code === 'Escape' && G.phase !== 'menu') toMenu();
  });
  addEventListener('keyup', e => G.keys.delete(e.code));
  addEventListener('blur', () => G.keys.clear());
  const cv = $('game');
  addEventListener('mousemove', e => {
    G.mouse = [e.clientX, e.clientY];
    if (G.phase === 'place') G.cursor = screenToCell(e.clientX, e.clientY);
  });
  cv.addEventListener('mousedown', e => {
    if (G.phase !== 'place') return;
    G.cursor = screenToCell(e.clientX, e.clientY);
    if (e.button === 2) { G.rot = (G.rot + 1) % 4; SFX.hover(); }
    else if (e.button === 0) tryHumanPlace();
  });
  cv.addEventListener('wheel', e => {
    if (G.phase !== 'place') return;
    e.preventDefault();
    const before = G.cursor, f = e.deltaY > 0 ? 1.25 : 1 / 1.25;
    G.pc.dist = Math.max(30, Math.min(fitDist() * 1.15, G.pc.dist * f));
    if (before && f < 1) { G.pc.x += ((before[0] + .5) * CELL - G.pc.x) * .25; G.pc.z += ((before[1] + .5) * CELL - G.pc.z) * .25; }
    G.cursor = screenToCell(G.mouse[0], G.mouse[1]);
  }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('click', () => continueFromResults());
  $('playBtn').onclick = () => startGame(false);
  $('watchBtn').onclick = () => startGame(true);
  $('againBtn').onclick = () => startGame(G.spectate);
  $('menuBtn').onclick = () => toMenu();
}

init();
