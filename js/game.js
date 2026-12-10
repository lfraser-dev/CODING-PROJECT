'use strict';
// ROAD WORKS: game flow (menu -> race -> draft -> place -> race ...), online rooms, cameras, HUD, effects and input.
//
// Everything that changes the shared game goes through act(cmd). Solo: applied straight away.
// Online: the host applies it and sends it to everyone; a client asks the host, who checks it and sends it on.
// Each machine drives its own car (the host also drives the AI) and sends its position 20 times a second.

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const FAST = Math.max(1, +QS.get('fast') || 1);
const COLORS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533'];
const BOTS = ['Bolt', 'Nitro', 'Rusty', 'Zippy', 'Dash', 'Turbo', 'Sprocket', 'Vroomba', 'Gravel', 'Skid'];
const KIND_COL = { deadly: '#ff3346', knock: '#b36bff', block: '#9aa3b2', help: '#3ddc84', bomb: '#ff8a1f' };
const RACE_TIME = 100, PICK_TIME = 12, PLACE_TIME = 20, STEP = 1 / 240, ROT_STEP = Math.PI / 12;
const SKY = { top: hexRGB('#3478d1'), hor: hexRGB('#cfe6ff'), sun: [1.05, .98, .88] };

const G = {
  phase: 'menu', mapIdx: 0, skill: 'normal', target: 10, style: 0, spectate: false,
  mode: 'solo', myId: 'me', lobby: [], name: '',
  world: null, cars: [], round: 0, clock: 0, hz: 0, phaseT: 0, acc: 0, raceT: 0,
  deck: [], pickers: [], pickIdx: 0, placers: [], finishers: [], dry: 0,
  cursor: null, rot: 0, mouse: [0, 0], particles: [], skids: [],
  cam: { eye: [0, 80, -80], look: [0, 0, 0], yaw: 0, fov: 50 }, pc: null,
  keys: new Set(), follow: null, endT: 0, msgT: 0, sendT: 0, shake: 0, camMode: 0, mirror: true, lookBack: false,
};
window.G = G;
const authority = () => G.mode !== 'client';

// ---------------- setup ----------------
function init() {
  try { GL.init($('game')); }
  catch (e) { const d = document.createElement('div'); d.id = 'err'; d.textContent = 'ROAD WORKS needs WebGL2. ' + e.message; document.body.appendChild(d); return; }
  try { G.name = localStorage.getItem('rw-name') || ''; } catch (e) { /* no storage */ }
  $('nameIn').value = G.name;
  buildMenu();
  loadMap(G.mapIdx);
  bindInput();
  if (QS.has('auto')) startSolo(true);
  $('buildTag').textContent = 'build ' + (window.BUILD || '?');
  checkForUpdate();
  setInterval(() => { if (G.phase === 'menu' && G.mode === 'solo') checkForUpdate(); }, 120000);
  requestAnimationFrame(frame);
}

// If a newer version is online, reload into it (once), so nobody has to hard-refresh.
async function checkForUpdate() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const { build } = await r.json();
    if (!build || build === window.BUILD) return;
    const tried = sessionStorage.getItem('rw-tried');
    if (tried === build) return;              // don't loop if the server is still catching up
    sessionStorage.setItem('rw-tried', build);
    const u = new URL(location.href); u.searchParams.set('v', build);
    location.replace(u.toString());
  } catch (e) { /* offline: carry on */ }
}

function buildMenu() {
  const mk = (box, items, get, set) => {
    $(box).innerHTML = '';
    items.forEach(([label, val]) => {
      const b = document.createElement('button'); b.textContent = label;
      b.className = get() === val ? 'on' : '';
      b.onclick = () => { set(val); SFX.init(); SFX.hover(); buildMenu(); hostLobbyChanged(); };
      $(box).appendChild(b);
    });
  };
  mk('mapBtns', TRACKS.map((m, i) => [m.name, i]), () => G.mapIdx, v => { G.mapIdx = v; loadMap(v); });
  mk('skillBtns', [['Easy', 'easy'], ['Normal', 'normal'], ['Hard', 'hard']], () => G.skill, v => G.skill = v);
  mk('ptsBtns', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  mk('carBtns', CAR_STYLES.map((n, i) => [n, i]), () => G.style, v => G.style = v);
  mk('mapBtns2', TRACKS.map((m, i) => [m.name, i]), () => G.mapIdx, v => { G.mapIdx = v; loadMap(v); });
  mk('ptsBtns2', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  mk('carBtns2', CAR_STYLES.map((n, i) => [n, i]), () => G.style, v => { G.style = v; const me = G.lobby.find(p => p.id === G.myId); if (me) me.style = v; if (G.mode === 'client') Net.send({ t: 'hello', name: myName(), style: v, build: window.BUILD }); });
  $('mapDesc').textContent = TRACKS[G.mapIdx].desc;
}

function loadMap(i) { G.world = new World(buildTrack(TRACKS[i])); G.skids = []; }

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function show(id, on) { $(id).classList.toggle('hide', !on); }
function human() { return G.cars.find(c => c.human); }
function dot(col) { return `<span class="dot" style="background:${col}"></span>`; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

// ---------------- starting a match ----------------
function startSolo(spectate) {
  SFX.init();
  G.mode = 'solo'; G.myId = 'me'; G.spectate = spectate;
  const names = BOTS.slice().sort(() => Math.random() - .5);
  const styles = [0, 1, 2, 3].filter(k => k !== G.style).sort(() => Math.random() - .5);
  const spec = [0, 1, 2, 3].map(i => {
    const me = !spectate && i === 0;
    return { name: me ? 'YOU' : names[i], color: COLORS[i], style: me ? G.style : styles.pop() ?? i, owner: me ? 'me' : 'ai' };
  });
  startMatch(spec, G.mapIdx, G.target, G.skill);
  act({ c: 'countdown', round: 1, order: shuffle([0, 1, 2, 3]) });
}

function startMatch(spec, map, target, skill) {
  G.mapIdx = map; G.target = target; G.skill = skill;
  loadMap(map);
  G.cars = spec.map((s, i) => {
    const car = makeCar(i, s.name, s.color, s.owner === G.myId, skill);
    car.style = s.style; car.owner = s.owner;
    if (s.owner !== 'ai') car.ai = null;
    setLocality(car);
    return car;
  });
  G.round = 1; G.finishers = []; G.dry = 0;
  $('feed').innerHTML = '';
  ['menu', 'win', 'online'].forEach(id => show(id, false));
  feed('🏁 Round 1 is a clean run. Finish to earn a card!');
}
function setLocality(car) {
  car.human = car.owner === G.myId;
  if (car.owner === 'ai' && !car.ai) car.ai = makeCar(0, '', '', false, G.skill).ai;
  car.local = car.human || (car.owner === 'ai' && authority());
  car.remote = !car.local;
}

// ---------------- commands ----------------
function act(cmd) {
  if (G.mode === 'client') {
    if (cmd.c === 'dead' || cmd.c === 'fin' || cmd.c === 'tnt') apply(cmd); // our own car: show it now
    Net.send({ t: 'req', cmd });
    return;
  }
  apply(cmd);
  if (G.mode === 'host') Net.broadcast({ t: 'cmd', cmd });
}

function apply(c) {
  const car = c.car !== undefined ? G.cars[c.car] : null;
  switch (c.c) {
    case 'countdown': return goCountdown(c.round, c.order);
    case 'draft': return goDraft(c);
    case 'pick': {
      if (G.phase !== 'draft' || G.pickers[G.pickIdx] !== car || !G.deck[c.idx] || G.deck[c.idx].taken) return;
      G.deck[c.idx].taken = car; G.picks.set(car, G.deck[c.idx].type);
      SFX.pick(); G.pickIdx++; G.pickT = 0; renderDraft();
      return;
    }
    case 'placeStart': return goPlace();
    case 'place': {
      const pl = G.placers.find(p => p.car === car);
      if (G.phase !== 'place' || !pl || pl.done) return;
      pl.done = true;
      const res = G.world.place(pl.type, c.x, c.z, c.yaw, car, { id: c.id, ph: c.ph, spin: c.spin });
      if (res.bomb) { boom(res.x, res.y + 2, res.z, '#ff8a1f', 70); SFX.boom(); G.shake = .5; }
      else SFX.place();
      feed(`${dot(car.color)} ${esc(car.name)} placed ${PIECES[pl.type].icon} ${PIECES[pl.type].name}` + (res.bomb ? ` (cleared ${res.gone})` : ''));
      if (res.removed && res.removed.length) feed(`🚧 Road crew took away the oldest ${res.removed.map(p => PIECES[p.type].name).join(', ')}`);
      return;
    }
    case 'skip': { const pl = G.placers.find(p => p.car === car); if (pl && !pl.done) { pl.done = true; feed(`${dot(car.color)} ${esc(car.name)} couldn't fit their piece`); } return; }
    case 'dead': if (car && car.alive && !car.finished) kill(car, c.why); return;
    case 'fin': if (car && car.alive && !car.finished) finish(car, c.time); return;
    case 'tnt': { const p = G.world.pieces.find(q => q.id === c.piece); if (p && !p.done) explodeTnt(p); return; }
    case 'remove': G.world.removePieces(G.world.pieces.filter(p => c.ids.includes(p.id))); feed(`🚧 Nobody's finished in a while, so the road crew cleared ${c.ids.length} pieces`); return;
    case 'results': return goResults(c.fin);
    case 'win': return goWin(car);
    case 'owner': if (car) { car.owner = c.owner; car.ai = null; setLocality(car); feed(`${dot(car.color)} ${esc(car.name)} left, a bot takes over`); } return;
  }
}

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
    if (PIECES[t].kind === 'deadly' && deadly >= 3) continue;
    if (PIECES[t].kind === 'deadly') deadly++;
    count[t] = (count[t] || 0) + 1;
    deck.push(t);
  }
  return deck;
}
function nextDraft() {
  const fin = G.finishers;
  const pickers = fin.length ? fin.map(c => c.id) : shuffle(G.cars.map(c => c.id));
  const note = !fin.length ? 'Nobody finished: everyone picks' : fin.length === G.cars.length ? 'Too easy! Make it harder' : 'Finishers pick, fastest first';
  act({ c: 'draft', round: G.round + 1, deck: dealDeck(), pickers, note });
}
function goDraft(c) {
  G.phase = 'draft'; G.phaseT = 0; G.round = c.round;
  G.deck = c.deck.map(type => ({ type, taken: null }));
  G.pickers = c.pickers.map(id => G.cars[id]); G.pickIdx = 0; G.pickT = 0;
  G.picks = new Map(); G.draftNote = c.note;
  G.pickers.forEach(car => car.pickDelay = .7 + Math.random() * .9);
  $('draftTitle').textContent = 'ROUND ' + G.round + ' · PICK A CARD';
  setHud(false); show('draft', true); show('results', false);
  renderDraft();
}
function renderDraft() {
  const cur = G.pickers[G.pickIdx];
  $('order').innerHTML = G.pickers.map((c, i) =>
    `<div class="chip ${i === G.pickIdx ? 'cur' : ''} ${i < G.pickIdx ? 'done' : ''}">${dot(c.color)}${esc(c.name)}${i < G.pickIdx ? ' ✓' : ''}</div>`).join('');
  $('draftSub').textContent = !cur ? 'All picked! Get ready to build…' : (G.draftNote ? G.draftNote + ' · ' : '') + (cur.human ? 'Your pick!' : cur.name + ' is picking…');
  $('cards').innerHTML = '';
  G.deck.forEach((d, i) => {
    const p = PIECES[d.type], el = document.createElement('div');
    const can = !d.taken && cur && cur.human;
    el.className = 'card' + (d.taken ? ' taken' : '') + (can ? ' can' : ' nope');
    el.style.setProperty('--k', KIND_COL[p.kind]);
    el.innerHTML = `<span class="ic">${p.icon}</span><div class="nm">${p.name}</div><div class="ds">${p.desc}</div>` +
      (p.weight <= 2 ? '<div class="rare">RARE</div>' : '') +
      (d.taken ? `<div class="tk" style="color:${d.taken.color}">${esc(d.taken.name)}</div>` : '');
    if (can) { el.onclick = () => act({ c: 'pick', car: cur.id, idx: i }); el.onmouseenter = () => SFX.hover(); }
    $('cards').appendChild(el);
  });
}
function aiChooseCard() {
  const free = G.deck.map((d, i) => [d, i]).filter(([d]) => !d.taken);
  const n = G.world.pieces.length;
  let best = free[0], bs = -1;
  for (const [d, i] of free) {
    const k = PIECES[d.type].kind;
    let s = Math.random() * 2.2 + ({ deadly: 1.3, knock: 1.6, block: 1.2, help: 1.1, bomb: n > 8 ? 2.4 : .3 })[k];
    if (G.dry && k === 'bomb') s += 2;
    if (G.dry && k === 'deadly') s -= 1.5;
    if (s > bs) { bs = s; best = [d, i]; }
  }
  return best[1];
}
function randomFree() { const f = G.deck.map((d, i) => d.taken ? -1 : i).filter(i => i >= 0); return f[Math.random() * f.length | 0]; }
function updateDraft(dt) {
  G.pickT += dt;
  const cur = G.pickers[G.pickIdx];
  $('pickBar').style.width = cur && cur.human ? Math.max(0, 100 - G.pickT / PICK_TIME * 100) + '%' : '0%';
  if (cur && cur.human && G.pickT > PICK_TIME && !G.pickSent) { G.pickSent = true; act({ c: 'pick', car: cur.id, idx: randomFree() }); setTimeout(() => G.pickSent = false, 800); }
  if (!authority()) return;
  if (!cur) { if (G.pickT > .9) act({ c: 'placeStart' }); return; }
  if (cur.ai && G.pickT > cur.pickDelay) act({ c: 'pick', car: cur.id, idx: aiChooseCard() });
  else if (!cur.ai && !cur.human && G.pickT > PICK_TIME + 2) act({ c: 'pick', car: cur.id, idx: randomFree() });
}

// ---------------- placement (anywhere, any angle) ----------------
function fitDist() {
  const T = G.world.track, aspect = innerWidth / innerHeight, tf = Math.tan(25 * Math.PI / 180);
  return Math.max(T.h * CELL / 2 / tf, T.w * CELL / 2 / (tf * aspect)) * .95;
}
function goPlace() {
  G.phase = 'place'; G.phaseT = 0; G.rot = 0; G.endT = 0;
  show('draft', false);
  G.placers = G.pickers.map(car => ({ car, type: G.picks.get(car), done: false, at: 1.5 + Math.random() * 6 }));
  const me = G.placers.find(p => p.car.human);
  const T = G.world.track;
  G.pc = { x: T.w * CELL / 2, z: T.h * CELL / 2, dist: fitDist() * .85 };
  show('placebar', true);
  $('placeT1').innerHTML = me ? `Place your ${PIECES[me.type].icon} ${PIECES[me.type].name}` : 'The others are building…';
  $('placeT2').innerHTML = me ? 'Click to place anywhere · <kbd>R</kbd> / right-click / <kbd>Q</kbd> <kbd>E</kbd> to turn · <kbd>W A S D</kbd> move · scroll to zoom<br><b style="color:#58a8ff">blue</b> = OK, <b style="color:#ff5566">red</b> = not here'
    : 'Watch where they put things. <kbd>W A S D</kbd> move · scroll to zoom';
}
function roadYaw(x, z) { const i = G.world.track.info(x, z); return i ? i.p.ang : 0; }
function placeCmd(car, x, z, yaw) { return { c: 'place', car: car.id, x, z, yaw, id: 0, ph: Math.random() * 10, spin: Math.random() < .5 ? 1 : -1 }; }
// the host gives every piece its id so they match everywhere
function hostPlace(cmd) { cmd.id = _pid++; act(cmd); }

function feed(html) {
  const d = document.createElement('div'); d.innerHTML = html; $('feed').appendChild(d);
  while ($('feed').children.length > 6) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 7000);
}

function aiPlace(pl) {
  const w = G.world, T = w.track, kind = PIECES[pl.type].kind, def = PIECES[pl.type];
  let best = null, bs = -Infinity;
  for (let i = 0; i < 160; i++) {
    let x, z, yaw;
    if (pl.type === 'bomb') {
      if (!w.pieces.length) break;
      const p = w.pieces[Math.random() * w.pieces.length | 0]; x = p.x + (Math.random() - .5) * 6; z = p.z + (Math.random() - .5) * 6; yaw = 0;
    } else {
      const smp = T.S[45 + (Math.random() * (T.S.length - 60) | 0)];
      if (T.noBuildS(smp.s)) continue;
      const lat = (Math.random() * 2 - 1) * smp.w * (kind === 'help' ? .5 : .75);
      x = smp.x + smp.tz * lat; z = smp.z - smp.tx * lat; yaw = smp.ang;
      if (pl.type === 'cannon' || pl.type === 'fan') yaw += (Math.random() < .5 ? 1 : -1) * Math.PI / 2;
      else if (!def.dir && pl.type !== 'saw' && pl.type !== 'wrecking') yaw += (Math.random() * 7 | 0) * ROT_STEP;
    }
    if (w.checkPlace(pl.type, x, z, yaw)) continue;
    const inf = T.info(x, z);
    let s = Math.random() * 2;
    if (pl.type === 'bomb') {
      const b = makePiece('bomb', x, z, 0, null);
      for (const p of w.pieces) if (rectsOverlap(b, p, 0)) s += PIECES[p.type].kind === 'help' ? -1 : 3;
    } else s += (1 - inf.al / inf.p.w) * (kind === 'help' ? 2 : 1.5);
    if (s > bs) { bs = s; best = [x, z, yaw]; }
  }
  if (!best) best = anyValid(pl.type);
  if (best) hostPlace(placeCmd(pl.car, ...best)); else act({ c: 'skip', car: pl.car.id });
}
function anyValid(type) {
  const T = G.world.track;
  for (let k = 0; k < 300; k++) {
    const smp = T.S[(Math.random() * T.S.length) | 0], lat = (Math.random() * 2 - 1) * smp.w * .7;
    const x = smp.x + smp.tz * lat, z = smp.z - smp.tx * lat;
    if (!G.world.checkPlace(type, x, z, smp.ang)) return [x, z, smp.ang];
  }
  return null;
}
function humanPlacement() {
  const pl = G.placers.find(p => p.car.human && !p.done);
  if (!pl || !G.cursor) return null;
  const [x, z] = G.cursor, yaw = roadYaw(x, z) + G.rot * ROT_STEP;
  return { pl, x, z, yaw, why: G.world.checkPlace(pl.type, x, z, yaw) };
}
function updatePlace(dt) {
  G.phaseT += dt;
  const k = G.keys, sp = G.pc.dist * 1.1 * dt;
  if (k.has('KeyW') || k.has('ArrowUp')) G.pc.z += sp;
  if (k.has('KeyS') || k.has('ArrowDown')) G.pc.z -= sp;
  if (k.has('KeyA') || k.has('ArrowLeft')) G.pc.x += sp;
  if (k.has('KeyD') || k.has('ArrowRight')) G.pc.x -= sp;
  const T = G.world.track;
  G.pc.x = Math.max(0, Math.min(T.w * CELL, G.pc.x)); G.pc.z = Math.max(-40, Math.min(T.h * CELL, G.pc.z));
  G.cursor = screenToWorld(G.mouse[0], G.mouse[1]);
  $('placeBar').style.width = Math.max(0, 100 - G.phaseT / PLACE_TIME * 100) + '%';
  const me = G.placers.find(p => p.car.human && !p.done);
  if (me && G.phaseT > PLACE_TIME && !me.sent) { me.sent = true; const v = anyValid(me.type); if (v) requestPlace(me.car, ...v); else act({ c: 'skip', car: me.car.id }); }
  if (authority()) {
    for (const pl of G.placers) {
      if (pl.done) continue;
      if (pl.car.ai && G.phaseT > pl.at) aiPlace(pl);
      else if (!pl.car.ai && !pl.car.human && G.phaseT > PLACE_TIME + 2.5) { const v = anyValid(pl.type); if (v) hostPlace(placeCmd(pl.car, ...v)); else act({ c: 'skip', car: pl.car.id }); }
    }
    if (G.placers.every(p => p.done)) { G.endT += dt; if (G.endT > 1) { G.endT = -99; act({ c: 'countdown', round: G.round, order: shuffle(G.cars.map(c => c.id)) }); } }
  }
  const hp = humanPlacement();
  if (hp && hp.why) { $('tip').textContent = hp.why; $('tip').style.left = G.mouse[0] + 'px'; $('tip').style.top = G.mouse[1] + 'px'; show('tip', true); }
  else show('tip', false);
}
function requestPlace(car, x, z, yaw) {
  const cmd = placeCmd(car, x, z, yaw);
  if (authority()) hostPlace(cmd); else act(cmd);
}
function tryHumanPlace() {
  const hp = humanPlacement();
  if (!hp) return;
  if (hp.why) { SFX.nope(); return; }
  hp.pl.sent = true;
  requestPlace(hp.pl.car, hp.x, hp.z, hp.yaw);
}

// ---------------- race ----------------
function goCountdown(round, order) {
  G.phase = 'countdown'; G.phaseT = 0; G.hz = 0; G.acc = 0; G.round = round; G.endT = 0;
  ['placebar', 'tip', 'draft', 'results'].forEach(id => show(id, false));
  const T = G.world.track;
  order.forEach((id, i) => { const car = G.cars[id], g = T.grid[i]; resetCar(car, g.x, g.z, g.h, G.world); car.lastMark = [null, null, null, null]; car.net = null; car.netInit = false; });
  G.world.resetForRace();
  G.finishers = []; G.skids = [];
  G.follow = human() || G.cars[0];
  G.cam.yaw = heading(G.follow);
  G.lastBeep = 4; G.raceT = 0; G.botT = 0;
  setHud(true); big('');
}
function gamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) if (g && g.connected) return g;
  return null;
}
function humanInput() {
  const k = G.keys, inp = {
    throttle: (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0),
    steer: (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
    handbrake: k.has('Space') || k.has('ShiftLeft'),
  };
  const g = gamepad();
  if (g) { // left stick steers, RT/LT (or A/B) drive, X / RB handbrake
    const ax = g.axes[0] || 0, b = i => g.buttons[i] ? g.buttons[i].value : 0;
    if (Math.abs(ax) > .15) inp.steer = Math.sign(ax) * Math.pow((Math.abs(ax) - .15) / .85, 1.4);
    const th = b(7) - b(6) + b(0) - b(1);
    if (Math.abs(th) > .05) inp.throttle = Math.max(-1, Math.min(1, th));
    if (b(2) > .5 || b(5) > .5) inp.handbrake = true;
  }
  return inp;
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
    G.world.track.time = t;
    for (const car of G.cars) {
      if (!car.alive || car.remote) continue;
      let inp;
      if (counting) inp = { throttle: 0, steer: 0, handbrake: true };
      else if (car.finished) inp = { throttle: -.3, steer: 0 };
      else if (car.human) inp = humanInput();
      else if (car.ai) inp = aiDrive(car, G.world, t, STEP);
      else inp = { throttle: 0, steer: 0 };
      stepCar(car, inp, G.world, STEP, t);
      if (!counting && !car.finished) G.world.interact(car, t, STEP, onFx);
    }
    collideCars(G.cars);
    if (!counting) for (const car of G.cars) {
      if (!car.alive || car.finished || car.remote) continue;
      const why = G.world.deadlyAt(car.x, car.z, car.y, t);
      if (why) act({ c: 'dead', car: car.id, why });
      else if (car.y < G.world.track.minY - 30) act({ c: 'dead', car: car.id, why: 'FELL OFF' });
      else if (car.downT > 5) act({ c: 'dead', car: car.id, why: 'FLIPPED' });
      else if (G.world.track.at(Math.floor(car.x / CELL), Math.floor(car.z / CELL)) === 'F') act({ c: 'fin', car: car.id, time: G.raceT });
    }
  }
  if (G.acc > STEP * 4) G.acc = 0;
  for (const car of G.cars) if (car.remote && car.alive) followNet(car, dt);
  G.world.updateHazards(G.hz, dt, onFx);
  carEffects(dt);
  sendStates(dt);

  if (authority() && G.phase === 'race') {
    const live = G.cars.filter(c => c.alive && !c.finished);
    // once every human is done, the bots get 15 more seconds
    const humansLeft = live.some(c => !c.ai), anyHumans = G.cars.some(c => !c.ai);
    G.botT = humansLeft || !anyHumans ? 0 : (G.botT || 0) + dt;
    const timeUp = G.raceT > RACE_TIME || G.botT > 15;
    if (timeUp) live.forEach(c => act({ c: 'dead', car: c.id, why: 'OUT OF TIME' }));
    if (!live.length || timeUp) {
      G.endT += dt;
      if (G.endT > 2) {
        G.endT = -99;
        G.dry = G.finishers.length ? 0 : G.dry + 1;
        if (G.dry >= 2) {
          const bad = shuffle(G.world.pieces.filter(p => PIECES[p.type].kind !== 'help')).slice(0, 3);
          if (bad.length) act({ c: 'remove', ids: bad.map(p => p.id) });
          G.dry = 0;
        }
        act({ c: 'results', fin: G.finishers.map(c => c.id) });
      }
    }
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
  if (me && me.alive) {
    $('speed').textContent = Math.round(speedOf(me) * 3.6) + ' km/h';
    if (me.downT > .6 && !me.finished) { big(`FLIP IT BACK!<small>steer left/right to rock it · ${Math.ceil(5 - me.downT)}</small>`); G.flipMsg = true; }
    else if (G.flipMsg) { G.flipMsg = false; big(''); }
  }
}

// ---- network car states ----
function sendStates(dt) {
  if (G.mode === 'solo') return;
  G.sendT -= dt;
  if (G.sendT > 0) return;
  G.sendT = Net.kind === 'mqtt' ? 1 / 15 : 1 / 20;
  const r = v => Math.round(v * 100) / 100, a = [];
  for (const c of G.cars) {
    if (!c.local || !c.alive) continue;
    a.push({ id: c.id, p: c.pos.map(r), q: c.q.map(v => Math.round(v * 1e4) / 1e4), v: c.vel.map(r), st: r(c.steer), th: c.throttle, c: c.comp.map(r), b: c.boostT > 0 ? 1 : 0 });
  }
  if (a.length) Net.share({ t: 'sts', a });
}
function onStates(m) { if (Array.isArray(m.a)) for (const s of m.a) if (s && typeof s.id === 'number') onState(s); }
function onState(m) {
  const car = G.cars[m.id];
  if (!car || car.local || !(G.phase === 'race' || G.phase === 'countdown')) return;
  car.net = { ...m, at: performance.now() / 1000 };
  if (!car.netInit) { car.pos = m.p.slice(); car.q = m.q.slice(); car.netInit = true; }
}
function followNet(car, dt) {
  const n = car.net; if (!n) return;
  const age = Math.min(.25, performance.now() / 1000 - n.at);
  const target = [n.p[0] + n.v[0] * age, n.p[1] + n.v[1] * age, n.p[2] + n.v[2] * age];
  const k = 1 - Math.exp(-dt * 14);
  if (v3.len(v3.sub(target, car.pos)) > 12) car.pos = target.slice();
  else car.pos = car.pos.map((v, i) => v + (target[i] - v) * k);
  let q = n.q; if (q[0] * car.q[0] + q[1] * car.q[1] + q[2] * car.q[2] + q[3] * car.q[3] < 0) q = q.map(v => -v);
  const nq = car.q.map((v, i) => v + (q[i] - v) * k), l = Math.hypot(...nq);
  car.q = nq.map(v => v / l);
  car.vel = n.v.slice(); car.steer = n.st; car.throttle = n.th; car.comp = n.c.slice(); car.boostT = n.b ? .1 : 0;
  car.contact = car.comp.map(c => c > .05); car.slip = [0, 0, 0, 0];
  const fwd = qrot(car.q, [0, 0, 1]), vf = v3.dot(car.vel, fwd);
  for (let i = 0; i < 4; i++) car.wspin[i] += vf * dt / PH.WR;
  car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];
}

function onFx(kind, p, car, at) {
  if (kind === 'cannon') { SFX.cannon(); puff(...at); }
  else if (kind === 'knock') { SFX.bump(); if (car === G.follow) G.shake = Math.max(G.shake, .45); }
  else if (kind === 'spring') SFX.spring();
  else if (kind === 'tnt') { p.exploded = false; act({ c: 'tnt', piece: p.id }); }
}
function explodeTnt(p) {
  p.exploded = true; p.done = true;
  const y = p.by + 2;
  boom(p.x, y, p.z, '#ff3b1f', 90); SFX.boom(); G.shake = Math.max(G.shake, .9);
  for (const c of G.cars) {
    if (!c.alive || c.finished || c.remote) continue;
    const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < 5.5) act({ c: 'dead', car: c.id, why: 'BLOWN UP' });
    else if (d < 18) {
      const k = 1 - d / 18;
      c.vel = [c.vel[0] + dx / d * 30 * k, c.vel[1] + 16 * k, c.vel[2] + dz / d * 30 * k];
      c.w = [c.w[0] + (Math.random() - .5) * 8 * k, c.w[1] + (Math.random() - .5) * 8 * k, c.w[2] + (Math.random() - .5) * 8 * k];
    }
  }
  if (authority()) for (const q of G.world.pieces) if (q.type === 'tnt' && !q.exploded && !q.done && Math.hypot(q.x - p.x, q.z - p.z) < 14) { q.fuse = .25; }
}

function carEffects(dt) {
  for (const car of G.cars) {
    if (!car.alive || car.remote) continue;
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
  }
}

function kill(car, why) {
  car.alive = false; car.dead = why;
  if (why === 'FELL OFF') SFX.fall();
  else if (why !== 'OUT OF TIME') { boom(car.x, car.y + 1, car.z, car.color, 50); SFX.boom(); G.shake = Math.max(G.shake, car === G.follow ? .8 : .25); }
  if (car.human) { big(`WRECKED<small>${why}</small>`); G.msgT = 2.2; }
}
function finish(car, time) {
  car.finished = true; car.finishT = time;
  G.finishers.push(car);
  if (car.human) { big(`FINISHED!<small>${ordinal(G.finishers.length)} place · ${time.toFixed(1)}s</small>`); G.msgT = 2.5; SFX.finish(); }
  else SFX.tick();
}
function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); }

function renderStandings() {
  const key = c => c.finished ? -1e4 + G.finishers.indexOf(c) : c.alive ? G.world.distAt(c.x, c.z) : 1e6;
  const rank = G.cars.slice().sort((a, b) => key(a) - key(b));
  $('standings').innerHTML = rank.map(c => `<div class="r ${!c.alive ? 'out' : ''}">${dot(c.color)}${esc(c.name)}<span class="st">${
    c.finished ? '🏁 ' + ordinal(G.finishers.indexOf(c) + 1) : !c.alive ? (c.dead === 'OUT OF TIME' ? '⏱' : '💀') : c.score + ' pts'}</span></div>`).join('');
  const left = G.phase === 'countdown' ? RACE_TIME : Math.max(0, RACE_TIME - G.raceT);
  $('clock').textContent = left.toFixed(1);
  $('clock').style.color = left < 10 ? '#ff5566' : '#fff';
  $('roundtag').textContent = 'ROUND ' + G.round + ' · FIRST TO ' + G.target + (G.mode !== 'solo' ? ' · ONLINE ' + (G.code || '') : '');
}
function setHud(on) { ['standings', 'clock', 'roundtag', 'keys'].forEach(id => show(id, on)); show('speed', on && !!human()); if (!on) big(''); }
function big(html) { $('big').innerHTML = html; show('big', !!html); }

// ---------------- results ----------------
function goResults(finIds) {
  G.phase = 'results'; G.phaseT = 0;
  SFX.engine(0, 0); setHud(false);
  const fin = finIds.map(id => G.cars[id]);
  G.finishers = fin;
  const n = G.cars.length, gained = new Map(G.cars.map(c => [c, []]));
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
  const before = new Map(G.cars.map(c => [c, c.score]));
  for (const [c, g] of gained) c.score += g.reduce((s, x) => s + x[1], 0);
  $('resTitle').textContent = 'ROUND ' + G.round + ' RESULTS';
  $('resNote').textContent = note;
  $('resCont').textContent = G.mode === 'client' ? 'Waiting for the host…' : G.mode === 'host' ? 'Next round starts in a few seconds (or press Space)' : 'Click or press Space to carry on';
  $('resRows').innerHTML = G.cars.slice().sort((a, b) => b.score - a.score).map(c => {
    const g = gained.get(c), status = fin.includes(c) ? '🏁 ' + ordinal(fin.indexOf(c) + 1) : '💀 ' + (c.dead || 'out').toLowerCase();
    return `<div class="sr"><div>${dot(c.color)} ${esc(c.name)}</div>
      <div class="bar"><i data-w="${Math.min(100, c.score / G.target * 100)}" style="width:${Math.min(100, before.get(c) / G.target * 100)}%;background:${c.color}"></i>
      <b>${status}${g.length ? ' · ' + g.map(x => x[0] + ' +' + x[1]).join(' ') : ''}</b></div><div class="pts">${c.score}</div></div>`;
  }).join('');
  show('results', true);
  setTimeout(() => document.querySelectorAll('#resRows i').forEach(i => i.style.width = i.dataset.w + '%'), 120);
}
function continueFromResults() {
  if (G.phase !== 'results' || G.phaseT < .6 || !authority() || G.contSent) return;
  G.contSent = true; setTimeout(() => G.contSent = false, 500);
  const top = G.cars.slice().sort((a, b) => b.score - a.score);
  if (top[0].score >= G.target && top[1].score < top[0].score) return act({ c: 'win', car: top[0].id });
  nextDraft();
}
function goWin(car) {
  G.phase = 'win';
  show('results', false);
  $('winName').textContent = car.human ? 'YOU WIN!' : car.name;
  $('winName').style.color = car.color;
  $('winRows').innerHTML = G.cars.slice().sort((a, b) => b.score - a.score).map(c =>
    `<div class="sr"><div>${dot(c.color)} ${esc(c.name)}</div><div class="bar"><i style="width:${Math.min(100, c.score / G.target * 100)}%;background:${c.color}"></i></div><div class="pts">${c.score}</div></div>`).join('');
  show('againBtn', G.mode === 'solo');
  show('win', true);
  SFX.finish();
}
function toMenu() {
  if (G.mode !== 'solo') { Net.close(); G.mode = 'solo'; G.myId = 'me'; }
  G.phase = 'menu';
  ['draft', 'results', 'win', 'placebar', 'tip', 'online'].forEach(id => show(id, false));
  setHud(false); SFX.engine(0, 0);
  loadMap(G.mapIdx);
  show('menu', true);
}

// ---------------- online lobby ----------------
function myName() { const n = ($('nameIn').value || '').trim().slice(0, 14) || 'Player'; try { localStorage.setItem('rw-name', n); } catch (e) { /* ignore */ } return n; }
function onlineStatus(t, err) { $('onStatus').textContent = t; $('onStatus').style.color = err ? '#ff6b7a' : ''; }
function showOnline() { show('menu', false); show('online', true); show('lobbyBox', false); show('onButtons', true); onlineStatus(''); }

async function hostRoom() {
  SFX.init();
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join('');
  onlineStatus('Opening a room…');
  try {
    const id = await Net.host(code, { onMsg: hostOnMsg, onLeave: hostOnLeave });
    G.mode = 'host'; G.myId = id; G.code = code;
    G.lobby = [{ id, name: myName(), style: G.style }];
    show('onButtons', false); show('lobbyBox', true); show('startOnline', true); show('hostOpts', true);
    $('roomCode').textContent = code;
    onlineStatus('Share the code with your friends. Empty seats get AI drivers.');
    renderLobby();
  } catch (e) { onlineStatus(e.message || 'Could not open a room.', true); }
}
async function joinRoom() {
  SFX.init();
  const code = ($('codeIn').value || '').trim().toUpperCase();
  if (code.length !== 4) { onlineStatus('Type the 4-letter room code.', true); return; }
  onlineStatus('Joining…');
  try {
    const id = await Net.join(code, { onMsg: clientOnMsg, onLeave: () => { if (G.mode === 'client') { toMenu(); feed('The host left the game.'); } } });
    G.mode = 'client'; G.myId = id; G.code = code;
    Net.send({ t: 'hello', name: myName(), style: G.style, build: window.BUILD });
    show('onButtons', false); show('lobbyBox', true); show('startOnline', false); show('hostOpts', false);
    $('roomCode').textContent = code;
    onlineStatus('Joined! Waiting for the host to start…');
  } catch (e) { G.mode = 'solo'; G.myId = 'me'; Net.close(); onlineStatus(e.message || 'Could not join.', true); }
}
function lobbyMsg() { return { t: 'lobby', players: G.lobby, map: G.mapIdx, target: G.target, skill: G.skill }; }
function hostLobbyChanged() { if (G.mode === 'host' && G.phase === 'menu') { renderLobby(); Net.broadcast(lobbyMsg()); } }
function renderLobby(info) {
  const L = info ? info.players : G.lobby, map = info ? info.map : G.mapIdx, tgt = info ? info.target : G.target;
  $('lobbyList').innerHTML = [0, 1, 2, 3].map(i => {
    const p = L[i];
    return `<div class="lp">${dot(COLORS[i])} ${p ? esc(p.name) + (p.id === G.myId ? ' (you)' : '') + ` <span>· ${CAR_STYLES[p.style] || ''}</span>` : '<span>AI driver</span>'}</div>`;
  }).join('');
  $('lobbyInfo').textContent = `${TRACKS[map].name} · first to ${tgt}`;
}
function hostOnMsg(from, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    if (m.build && window.BUILD && m.build !== window.BUILD) { Net.sendTo(from, { t: 'oldver', build: window.BUILD }); return; }
    if (G.phase !== 'menu') { Net.sendTo(from, { t: 'busy' }); return; }
    if (G.lobby.length >= 4) { Net.sendTo(from, { t: 'full' }); return; }
    const ex = G.lobby.find(p => p.id === from);
    if (ex) ex.style = m.style | 0; else G.lobby.push({ id: from, name: String(m.name || 'Player').slice(0, 14), style: m.style | 0 });
    renderLobby(); Net.broadcast(lobbyMsg());
    return;
  }
  if (m.t === 'sts') { onStates(m); if (Net.kind === 'peer') Net.broadcast(m, from); return; }
  if (m.t === 'req' && m.cmd) {
    const c = m.cmd, car = G.cars[c.car];
    const owns = car && car.owner === from;
    if (c.c === 'pick' && owns) act(c);
    else if (c.c === 'place' && owns) {
      const pl = G.placers.find(p => p.car === car);
      if (pl && !pl.done && G.phase === 'place' && !G.world.checkPlace(pl.type, c.x, c.z, c.yaw)) hostPlace(c);
    }
    else if (c.c === 'skip' && owns) act(c);
    else if ((c.c === 'dead' || c.c === 'fin') && owns) act(c);
    else if (c.c === 'tnt') act(c);
  }
}
function hostOnLeave(id) {
  if (G.phase === 'menu') { G.lobby = G.lobby.filter(p => p.id !== id); renderLobby(); Net.broadcast(lobbyMsg()); return; }
  const car = G.cars.find(c => c.owner === id);
  if (car) act({ c: 'owner', car: car.id, owner: 'ai' });
}
function clientOnMsg(from, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'lobby') { renderLobby(m); return; }
  if (m.t === 'full') { onlineStatus('That room is full.', true); Net.close(); G.mode = 'solo'; return; }
  if (m.t === 'oldver') { onlineStatus(m.build > (window.BUILD || '') ? 'Your game is out of date. Reloading the new version…' : 'The host has an older version. Ask them to refresh the page.', true); Net.close(); G.mode = 'solo'; if (m.build > (window.BUILD || '')) { sessionStorage.removeItem('rw-tried'); setTimeout(checkForUpdate, 1200); } return; }
  if (m.t === 'busy') { onlineStatus('That game has already started.', true); Net.close(); G.mode = 'solo'; return; }
  if (m.t === 'start') { startMatch(m.cars, m.map, m.target, m.skill); return; }
  if (m.t === 'cmd') { apply(m.cmd); return; }
  if (m.t === 'sts') onStates(m);
}
function startOnline() {
  if (G.mode !== 'host') return;
  const names = BOTS.slice().sort(() => Math.random() - .5), used = G.lobby.map(p => p.style);
  const free = [0, 1, 2, 3].filter(s => !used.includes(s));
  const spec = [0, 1, 2, 3].map(i => {
    const p = G.lobby[i];
    return p ? { name: p.name, color: COLORS[i], style: p.style, owner: p.id } : { name: names[i] + ' (AI)', color: COLORS[i], style: free.pop() ?? i, owner: 'ai' };
  });
  Net.broadcast({ t: 'start', cars: spec, map: G.mapIdx, target: G.target, skill: G.skill });
  startMatch(spec, G.mapIdx, G.target, G.skill);
  act({ c: 'countdown', round: 1, order: shuffle([0, 1, 2, 3]) });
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
    const p = G.pc, inf = T.info(p.x, p.z);
    G.pcY = G.pcY ?? midY; G.pcY += ((inf && inf.inside ? inf.y : midY) - G.pcY) * Math.min(1, dt * 3);
    want = { eye: [p.x, G.pcY + p.dist * .82, p.z - p.dist * .57], look: [p.x, G.pcY, p.z], fov: 50 };
    focus = [p.x, G.pcY, p.z]; radius = Math.min(Math.max(T.w, T.h) * CELL * .62, p.dist * 1.1);
  } else {
    const f = G.follow, sp = speedOf(f);
    const dir = sp > 5 && f.contacts ? Math.atan2(f.vel[0], f.vel[2]) : heading(f);
    G.cam.yaw += wrapA(dir - G.cam.yaw) * (1 - Math.exp(-dt * (f.contacts ? 3.4 : 1.6)));
    const fi = T.info(f.x, f.z), inT = fi && fi.p.tunnel;
    const back = G.lookBack && f.human ? -1 : 1, mode = G.camMode;
    const sx = Math.sin(G.cam.yaw) * back, sz = Math.cos(G.cam.yaw) * back;
    const dist = (mode === 1 ? 15 : 9.5) + sp * .08, hgt = inT ? 3 : (mode === 1 ? 6 : 3.6) + sp * .025;
    let eye = [f.pos[0] - sx * dist, f.pos[1] + hgt, f.pos[2] - sz * dist], look = [f.pos[0] + sx * 5, f.pos[1] + 1.2, f.pos[2] + sz * 5];
    if (mode === 2) { // bonnet cam
      const fw = qrot(f.q, [0, 0, back]), up = qrot(f.q, [0, 1, 0]);
      eye = [f.pos[0] + fw[0] * 1.4 + up[0] * 1.15, f.pos[1] + fw[1] * 1.4 + up[1] * 1.15, f.pos[2] + fw[2] * 1.4 + up[2] * 1.15];
      look = [eye[0] + fw[0] * 10, eye[1] + fw[1] * 10 - .4, eye[2] + fw[2] * 10];
    }
    const g = G.world.groundAt(eye[0], eye[2]); if (isFinite(g)) eye[1] = Math.max(eye[1], g + (mode === 2 ? .6 : 1.5));
    want = { eye, look, fov: (mode === 2 ? 70 : 60) + Math.min(18, sp * .38) };
    focus = [f.pos[0] + sx * 25, f.pos[1], f.pos[2] + sz * 25]; radius = 70;
  }
  const racing = G.phase === 'race' || G.phase === 'countdown';
  const snap = racing && (G.camMode === 2 || G.lookBack !== G.wasBack);
  G.wasBack = G.lookBack;
  const k = snap ? 1 : racing ? 1 - Math.exp(-dt * 12) : G.phase === 'place' ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 4);
  for (let i = 0; i < 3; i++) { G.cam.eye[i] += (want.eye[i] - G.cam.eye[i]) * k; G.cam.look[i] += (want.look[i] - G.cam.look[i]) * k; }
  G.cam.fov += (want.fov - G.cam.fov) * k;
  G.shake = Math.max(0, G.shake - dt * 1.5);
  const sh = G.shake * G.shake * 1.4, e = G.cam.eye.map(v => v + (Math.random() - .5) * sh);
  const P = M4.persp(G.cam.fov * Math.PI / 180, aspect, .5, 3000), V = M4.lookAt(e, G.cam.look, [0, 1, 0]);
  G.VP = M4.mul(P, V); G.iVP = M4.inv(G.VP); G.eye = e; G.focus = focus; G.radius = radius;
}
function screenToWorld(mx, my) {
  if (!G.iVP) return null;
  const nx = mx / innerWidth * 2 - 1, ny = 1 - my / innerHeight * 2;
  const a = M4.xform(G.iVP, nx, ny, -1), b = M4.xform(G.iVP, nx, ny, 1);
  const d = v3.norm(v3.sub(b, a));
  for (let t = 0; t < 2500; t += 1) {
    const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t;
    const g = G.world.groundAt(x, z);
    if (isFinite(g) && y <= g) return [x, z];
    if (y < G.world.track.minY - 20) return null;
  }
  return null;
}

// ---------------- drawing ----------------
function drawWorld(t) {
  G.world.draw(t, G.phase === 'place');
  for (const p of G.world.pieces) drawPiece(p, t, 1, G.clock);
  for (const b of G.world.balls) GL.draw('sphere', M4.TRS(b.x, b.y, b.z, 0, 1.6, 1.6, 1.6), '#15171c', 1, 0, 4);
}
function drawPlacement(t) {
  const hp = humanPlacement();
  if (!hp) return;
  const ok = !hp.why, col = ok ? '#2f8cff' : '#ff3346';
  const T = G.world.track, ghost = fitToRoad(makePiece(hp.pl.type, hp.x, hp.z, hp.yaw, null, 0, { id: -1 }), T);
  drawPiece(ghost, t, .7, G.clock);
  const th = Math.max(.5, G.pc.dist * .007), Y = (x, z) => T.height(x, z) + .3 + th / 2;
  const pulse = .75 + .25 * Math.sin(G.clock * 8);
  const cs = corners(ghost);
  for (let i = 0; i < 4; i++) { const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % 4]; drawBeam(ax, az, bx, bz, Y(ax, az), th, col, .95, 1, Y(bx, bz)); }
  GL.draw('box', M4.chain(M4.T(hp.x, ghost.by + .25, hp.z), M4.fromQuat(ghost.tq, 0, 0, 0), M4.TRS(0, 0, 0, hp.yaw, ghost.lw, .1, ghost.ld)), col, .4 * pulse, 1, 0, false);
  if (PIECES[hp.pl.type].dir) {
    const [ax, az] = toWorld(ghost, 0, -2), [bx, bz] = toWorld(ghost, 0, ghost.ld * .5 + 3);
    drawBeam(ax, az, bx, bz, ghost.by + 5, .5, '#ffffff', .9, 1);
    const [hx, hz] = toWorld(ghost, -1.4, ghost.ld * .5 + 1.2), [kx, kz] = toWorld(ghost, 1.4, ghost.ld * .5 + 1.2);
    drawBeam(hx, hz, bx, bz, ghost.by + 5, .5, '#ffffff', .9, 1); drawBeam(kx, kz, bx, bz, ghost.by + 5, .5, '#ffffff', .9, 1);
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
    html += `<div class="tag3d" style="left:${sx}px;top:${sy}px;background:${c.color}">${esc(c.name)}</div>`;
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
  else if (G.phase === 'results') {
    G.phaseT += dt;
    if ((QS.has('auto') && G.phaseT > 3) || (G.mode === 'host' && G.phaseT > 7)) continueFromResults();
  }
  if (G.phase !== 'race' && G.phase !== 'countdown') G.world.track.time = G.clock;
  updateParticles(dt);
}
function render(dt) {
  const aspect = GL.resize();
  updateCamera(dt, aspect);
  const racing = G.phase === 'race' || G.phase === 'countdown';
  const views = [];
  const me = human(), showMirror = racing && G.mirror && me && me.alive && G.follow === me && !G.lookBack;
  if (showMirror) {
    const fw = qrot(me.q, [0, 0, 1]), e = [me.pos[0] + fw[0] * .4, me.pos[1] + 1.9, me.pos[2] + fw[2] * .4];
    const look = [me.pos[0] - fw[0] * 30, me.pos[1] + .8, me.pos[2] - fw[2] * 30];
    const asp = (.28 * innerWidth) / (.13 * innerHeight);
    views.push({ vp: M4.mul(M4.mul(M4.S(-1, 1, 1), M4.persp(50 * Math.PI / 180, asp, .5, 1500)), M4.lookAt(e, look, [0, 1, 0])), cam: e, rect: [.36, .835, .28, .13], flip: true });
  }
  show('mirror', showMirror); document.body.classList.toggle('mirror', showMirror);
  GL.begin(G.VP, G.eye, { focus: G.focus, radius: G.radius, skyTop: SKY.top, skyHor: SKY.hor, sun: SKY.sun, fogN: racing ? 180 : 600, fogF: racing ? 800 : 2200, hazeY: G.world.track.minY - 25, views });
  const sp = racing && G.follow ? speedOf(G.follow) : 0;
  const sl = $('speedlines'); sl.style.opacity = Math.max(0, Math.min(.85, (sp - 30) / 18)).toFixed(2); sl.style.transform = `rotate(${(Math.random() * 6) | 0}deg) scale(1.2)`;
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
    if (e.target && e.target.tagName === 'INPUT') return;
    G.keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (G.phase === 'place' && (e.code === 'KeyR' || e.code === 'KeyE')) { G.rot++; SFX.hover(); }
    if (G.phase === 'place' && e.code === 'KeyQ') { G.rot--; SFX.hover(); }
    if (e.code === 'KeyV') { G.camMode = (G.camMode + 1) % 3; feed(['📷 Chase camera', '📷 Far camera', '📷 Bonnet camera'][G.camMode]); }
    if (e.code === 'KeyM') { G.mirror = !G.mirror; feed(G.mirror ? '🪞 Mirror on' : '🪞 Mirror off'); }
    if (e.code === 'Space' || e.code === 'Enter') continueFromResults();
    if (e.code === 'Escape' && G.phase !== 'menu') toMenu();
  });
  addEventListener('keyup', e => G.keys.delete(e.code));
  setInterval(() => { const g = gamepad(); G.lookBack = G.keys.has('KeyC') || !!(g && g.buttons[3] && g.buttons[3].pressed); }, 30);
  addEventListener('blur', () => G.keys.clear());
  const cv = $('game');
  addEventListener('mousemove', e => { G.mouse = [e.clientX, e.clientY]; if (G.phase === 'place') G.cursor = screenToWorld(e.clientX, e.clientY); });
  cv.addEventListener('mousedown', e => {
    if (G.phase !== 'place') return;
    G.cursor = screenToWorld(e.clientX, e.clientY);
    if (e.button === 2) { G.rot++; SFX.hover(); } else if (e.button === 0) tryHumanPlace();
  });
  cv.addEventListener('wheel', e => {
    if (G.phase !== 'place') return;
    e.preventDefault();
    const before = G.cursor, f = e.deltaY > 0 ? 1.25 : 1 / 1.25;
    G.pc.dist = Math.max(30, Math.min(fitDist() * 1.15, G.pc.dist * f));
    if (before && f < 1) { G.pc.x += (before[0] - G.pc.x) * .25; G.pc.z += (before[1] - G.pc.z) * .25; }
  }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('click', () => continueFromResults());
  $('results').addEventListener('click', () => continueFromResults());
  $('playBtn').onclick = () => startSolo(false);
  $('watchBtn').onclick = () => startSolo(true);
  $('onlineBtn').onclick = () => showOnline();
  $('hostBtn').onclick = () => hostRoom();
  $('joinBtn').onclick = () => joinRoom();
  $('startOnline').onclick = () => startOnline();
  $('backBtn').onclick = () => toMenu();
  $('againBtn').onclick = () => startSolo(G.spectate);
  $('menuBtn').onclick = () => toMenu();
}

init();
