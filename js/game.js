'use strict';
// ROAD WORKS: game flow (menu -> draft -> place -> race -> results), camera, HUD and input.

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const FAST = Math.max(1, +QS.get('fast') || 1);
const COLORS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533'];
const BOTS = ['Bolt', 'Nitro', 'Rusty', 'Zippy', 'Dash', 'Turbo', 'Sprocket', 'Vroomba', 'Gravel', 'Skid'];
const KIND_COL = { deadly: '#ff3346', block: '#9aa3b2', help: '#3ddc84', bomb: '#ff8a1f' };
const RACE_TIME = 45, PICK_TIME = 10, PLACE_TIME = 15;
const SKY = hexRGB('#8fd0ff');

const G = {
  phase: 'menu', mapIdx: 0, skill: 'normal', target: 10, spectate: false,
  world: null, cars: [], round: 0, clock: 0, hz: 0, phaseT: 0,
  deck: [], pickers: [], pickIdx: 0, placers: [], finishers: [],
  cursor: null, rot: 0, mouse: [0, 0], particles: [], clouds: [],
  cam: { eye: [0, 60, -60], look: [0, 0, 0], yaw: 0 }, VP: null, iVP: null, shake: 0,
  keys: new Set(), follow: null, endT: 0, msgT: 0,
};
window.G = G;

// ---------------- setup ----------------
function init() {
  try { GL.init($('game')); }
  catch (e) { const d = document.createElement('div'); d.id = 'err'; d.textContent = 'ROAD WORKS needs WebGL2. ' + e.message; document.body.appendChild(d); return; }
  buildMenu();
  loadMap(0);
  for (let i = 0; i < 26; i++) G.clouds.push({ x: Math.random() * 160 - 50, y: -18 - Math.random() * 30, z: Math.random() * 180 - 40, s: 8 + Math.random() * 14 });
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
  mk('mapBtns', MAPS.map((m, i) => [m.name, i]), () => G.mapIdx, v => { G.mapIdx = v; loadMap(v); });
  mk('skillBtns', [['Easy', 'easy'], ['Normal', 'normal'], ['Hard', 'hard']], () => G.skill, v => G.skill = v);
  mk('ptsBtns', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  $('mapDesc').textContent = MAPS[G.mapIdx].desc;
}

function loadMap(i) { G.world = new World(buildMap(MAPS[i])); }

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
  G.round = 1;
  G.finishers = [];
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
  while (deck.length < 9) {
    let r = Math.random() * total, t = types[0];
    for (const k of types) { r -= PIECES[k].weight; if (r <= 0) { t = k; break; } }
    if (t === 'bomb' && G.world.pieces.length < 2) continue;
    if ((count[t] || 0) >= 2) continue;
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
    : cur.human ? (G.draftNote ? G.draftNote + ' · ' : '') + 'Your pick!' : (G.draftNote ? G.draftNote + ' · ' : '') + cur.name + ' is picking…';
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
  const pieces = G.world.pieces.length;
  let best = free[0], bs = -1;
  for (const [d, i] of free) {
    const k = PIECES[d.type].kind;
    let s = Math.random() * 2 + ({ deadly: 2.2, block: 1.2, help: 1.0, bomb: pieces > 4 ? 2.5 : .2 })[k];
    if (car.score >= G.target - 3 && k === 'deadly') s += 1;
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
function goPlace() {
  G.phase = 'place'; G.phaseT = 0; G.rot = 0;
  show('draft', false);
  G.placers = G.pickers.map(car => ({ car, type: G.picks.get(car), done: false, at: 1.2 + Math.random() * 5 }));
  const me = G.placers.find(p => p.car.human);
  show('placebar', true);
  $('placeT1').innerHTML = me ? `Place your ${PIECES[me.type].icon} ${PIECES[me.type].name}` : 'The others are building…';
  $('placeT2').innerHTML = me ? 'Click to place · <kbd>R</kbd> / right-click / scroll to rotate · <b style="color:#58a8ff">blue</b> = OK, <b style="color:#ff5566">red</b> = not here' : 'Watch where they put things.';
}

function anchorFor(type, cell, rot) {
  const [W, D] = dims(type, rot);
  return [cell[0] - Math.floor((W - 1) / 2), cell[1] - Math.floor((D - 1) / 2)];
}

function commitPlace(pl, c, r, rot) {
  const res = G.world.place(pl.type, c, r, rot, pl.car);
  pl.done = true;
  if (res.bomb) { boom(res.x, 1, res.z, '#ff8a1f', 60); SFX.boom(); G.shake = .6; }
  else SFX.place();
  feed(`${dot(pl.car.color)} ${pl.car.name} placed ${PIECES[pl.type].icon} ${PIECES[pl.type].name}` + (res.bomb ? ` (cleared ${res.gone})` : ''));
}

function feed(html) {
  const d = document.createElement('div'); d.innerHTML = html; $('feed').appendChild(d);
  while ($('feed').children.length > 5) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 6000);
}

// greedy route from the start to the finish along the distance field
function currentRoute(w) {
  const m = w.map, s = m.starts[Math.floor(m.starts.length / 2)], out = [];
  let [c, r] = s; const D = w.dist;
  for (let i = 0; i < 300; i++) {
    out.push([c, r]);
    if (m.at(c, r) === 'F') break;
    let best = null, bd = D[r][c];
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nc = c + dc, nr = r + dr;
      if (nr >= 0 && nr < m.h && nc >= 0 && nc < m.w && D[nr][nc] < bd) { bd = D[nr][nc]; best = [nc, nr]; }
    }
    if (!best) break; [c, r] = best;
  }
  return out;
}

function aiPlace(pl) {
  const w = G.world, m = w.map, route = currentRoute(w);
  const onRoute = new Map(route.map(([c, r], i) => [c + ',' + r, i]));
  const kind = PIECES[pl.type].kind;
  let best = null, bs = -Infinity;
  for (let i = 0; i < 160; i++) {
    const rot = Math.random() * 4 | 0;
    let cell;
    if (pl.type === 'bomb' && w.pieces.length) { const p = w.pieces[Math.random() * w.pieces.length | 0]; cell = [p.c + (Math.random() * 3 | 0) - 1, p.r + (Math.random() * 3 | 0) - 1]; }
    else { const k = route[Math.random() * route.length | 0]; cell = [k[0] + (Math.random() * 3 | 0) - 1, k[1] + (Math.random() * 3 | 0) - 1]; }
    const [c, r] = anchorFor(pl.type, cell, rot);
    if (w.checkPlace(pl.type, c, r, rot)) continue;
    const cells = footprint(pl.type, c, r, rot);
    let s = Math.random() * 1.5;
    if (pl.type === 'bomb') {
      const set = new Set(cells.map(([x, y]) => x + ',' + y));
      for (const p of w.pieces) if (footprint(p.type, p.c, p.r, p.rot).some(([x, y]) => set.has(x + ',' + y))) s += PIECES[p.type].kind === 'help' ? -1 : 3;
    } else {
      s += cells.filter(([x, y]) => onRoute.has(x + ',' + y)).length * (kind === 'help' ? 1 : 1.4);
      if (PIECES[pl.type].dir) {
        const idx = onRoute.get(c + ',' + r);
        if (idx !== undefined && route[idx + 1]) {
          const dx = route[idx + 1][0] - c, dz = route[idx + 1][1] - r;
          const dirX = Math.round(Math.sin(rot * Math.PI / 2)), dirZ = Math.round(Math.cos(rot * Math.PI / 2));
          const dotv = dx * dirX + dz * dirZ;
          s += pl.type === 'cannon' ? (dotv === 0 ? 2 : -1) : dotv * 3;
        }
      }
    }
    if (s > bs) { bs = s; best = [c, r, rot]; }
  }
  if (!best) best = anyValid(pl.type);
  if (best) commitPlace(pl, ...best); else { pl.done = true; feed(`${dot(pl.car.color)} ${pl.car.name} couldn't fit their ${PIECES[pl.type].name}`); }
}

function anyValid(type) {
  const m = G.world.map, opts = [];
  for (let r = 0; r < m.h; r++) for (let c = 0; c < m.w; c++) for (let rot = 0; rot < 4; rot++)
    if (!G.world.checkPlace(type, c, r, rot)) opts.push([c, r, rot]);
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
  $('placeBar').style.width = Math.max(0, 100 - G.phaseT / PLACE_TIME * 100) + '%';
  for (const pl of G.placers) if (!pl.car.human && !pl.done && G.phaseT > pl.at) aiPlace(pl);
  const me = G.placers.find(p => p.car.human && !p.done);
  if (me && G.phaseT > PLACE_TIME) {
    const v = anyValid(me.type);
    if (v) commitPlace(me, ...v); else me.done = true;
  }
  if (G.placers.every(p => p.done)) {
    G.endT += dt;
    if (G.endT > .9) { G.endT = 0; goCountdown(); }
  } else G.endT = 0;
  const hp = humanPlacement();
  const tip = $('tip');
  if (hp && hp.why) { tip.textContent = hp.why; tip.style.left = G.mouse[0] + 'px'; tip.style.top = G.mouse[1] + 'px'; show('tip', true); }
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
  G.phase = 'countdown'; G.phaseT = 0; G.hz = 0;
  show('placebar', false); show('tip', false);
  const m = G.world.map;
  const xs = m.starts.map(s => s[0]), r0 = m.starts[0][1];
  const x0 = Math.min(...xs) * CELL, x1 = (Math.max(...xs) + 1) * CELL;
  const order = shuffle(G.cars.slice());
  order.forEach((car, i) => resetCar(car, x0 + (x1 - x0) * (i + .5) / 4, (r0 + .5) * CELL));
  G.world.balls = [];
  G.world.pieces.forEach(p => p.lastShot = null);
  G.finishers = [];
  G.follow = human() || G.cars[0];
  G.cam.yaw = 0;
  G.lastBeep = 4;
  G.raceT = 0;
  setHud(true);
  big('');
}

function updateRace(dt) {
  G.hz += dt;
  const counting = G.phase === 'countdown';
  if (counting) {
    const left = 3 - G.hz;
    const n = Math.ceil(left);
    if (n !== G.lastBeep && n > 0) { G.lastBeep = n; SFX.beep(); big(String(n)); }
    if (left <= 0) { G.phase = 'race'; SFX.go(); big('GO!'); G.msgT = .8; }
  } else {
    G.raceT += dt;
    if (G.msgT > 0 && (G.msgT -= dt) <= 0) big('');
  }
  const steps = 2, h = dt / steps;
  for (let s = 0; s < steps; s++) {
    const t = G.hz;
    for (const car of G.cars) {
      if (!car.alive) continue;
      let inp = { throttle: 0, steer: 0 };
      if (!counting && !car.finished) {
        if (car.human) {
          const k = G.keys;
          inp.throttle = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
          inp.steer = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        } else inp = aiDrive(car, G.world, t, h);
      }
      if (car.finished) { car.vx *= Math.exp(-3 * h); car.vz *= Math.exp(-3 * h); }
      stepCar(car, inp, G.world, h, G.clock);
      if (car.bumped) { car.bumped = false; SFX.bump(); }
    }
    collideCars(G.cars);
    if (!counting) for (const car of G.cars) {
      if (!car.alive || car.finished) continue;
      const why = G.world.deadlyAt(car.x, car.z, car.y, t);
      if (why) kill(car, why);
      else if (car.y < -9) kill(car, 'FELL OFF');
      else if (G.world.map.at(Math.floor(car.x / CELL), Math.floor(car.z / CELL)) === 'F' && car.y > -.5) finish(car);
    }
  }
  G.world.updateHazards(G.hz, dt, (kind, x, z) => { if (kind === 'cannon') { SFX.cannon(); puff(x, 1.5, z); } });

  if (G.phase === 'race') {
    const live = G.cars.filter(c => c.alive && !c.finished);
    if (G.raceT > RACE_TIME) live.forEach(c => { c.alive = false; c.dead = 'OUT OF TIME'; });
    if (!live.length || G.raceT > RACE_TIME) {
      G.endT += dt;
      if (G.endT > 1.6) { G.endT = 0; goResults(); }
    }
  }
  // who the camera follows
  const me = human();
  if (me && me.alive && !me.finished) G.follow = me;
  else if (!G.follow || !G.follow.alive || G.follow.finished) {
    const live = G.cars.filter(c => c.alive && !c.finished).sort((a, b) => G.world.distAt(a.x, a.z) - G.world.distAt(b.x, b.z));
    if (live.length) G.follow = live[0];
  }
  const f = G.follow;
  if (f && f.human) SFX.engine(Math.hypot(f.vx, f.vz), f.alive && !f.finished); else SFX.engine(0, false);
  renderStandings();
}

function kill(car, why) {
  car.alive = false; car.dead = why;
  if (why === 'FELL OFF') SFX.fall();
  else { boom(car.x, car.y + 1, car.z, car.color, 40); if (why === 'LASERED') SFX.zap(); else SFX.boom(); G.shake = Math.max(G.shake, car === G.follow ? .7 : .25); }
  if (car.human) { big(`WRECKED<small>${why}</small>`); G.msgT = 2.2; }
}

function finish(car) {
  car.finished = true; car.finishT = G.raceT;
  G.finishers.push(car);
  if (car.human) { big(`FINISHED!<small>${ordinal(G.finishers.length)} place</small>`); G.msgT = 2; SFX.finish(); }
  else SFX.tick();
}

function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); }

function renderStandings() {
  const rank = G.cars.slice().sort((a, b) => {
    const ka = a.finished ? -100 + G.finishers.indexOf(a) : a.alive ? G.world.distAt(a.x, a.z) : 1e6;
    const kb = b.finished ? -100 + G.finishers.indexOf(b) : b.alive ? G.world.distAt(b.x, b.z) : 1e6;
    return ka - kb;
  });
  $('standings').innerHTML = rank.map(c => `<div class="r ${!c.alive ? 'out' : ''}">${dot(c.color)}${c.name}<span class="st">${
    c.finished ? '🏁 ' + ordinal(G.finishers.indexOf(c) + 1) : !c.alive ? (c.dead === 'OUT OF TIME' ? '⏱' : '💀') : c.score + ' pts'}</span></div>`).join('');
  const left = G.phase === 'countdown' ? RACE_TIME : Math.max(0, RACE_TIME - G.raceT);
  $('clock').textContent = left.toFixed(1);
  $('clock').style.color = left < 10 ? '#ff5566' : '#fff';
  $('roundtag').textContent = 'ROUND ' + G.round + ' · FIRST TO ' + G.target;
}

function setHud(on) { ['standings', 'clock', 'roundtag', 'keys'].forEach(id => show(id, on)); if (!on) big(''); }
function big(html) { $('big').innerHTML = html; show('big', !!html); }

// ---------------- results ----------------
function goResults() {
  G.phase = 'results'; G.phaseT = 0;
  SFX.engine(0, false);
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
  if (top[0].score >= G.target) {
    // a tie at the top means play on
    if (top[1].score < top[0].score) return goWin(top[0]);
  }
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
  setHud(false); SFX.engine(0, false);
  loadMap(G.mapIdx);
  show('menu', true);
}

// ---------------- effects ----------------
function boom(x, y, z, col, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 14;
    G.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: 4 + Math.random() * 14, vz: Math.sin(a) * s,
      life: .6 + Math.random() * .8, max: 1.4, col: Math.random() < .5 ? col : (Math.random() < .5 ? '#ffb02a' : '#33363d'), s: .3 + Math.random() * .6 });
  }
}
function puff(x, y, z) {
  for (let i = 0; i < 8; i++) G.particles.push({ x, y, z, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 3, vz: (Math.random() - .5) * 4, life: .5, max: .5, col: '#dddddd', s: .5, g: -2 });
}
function updateParticles(dt) {
  for (const p of G.particles) { p.vy -= (p.g ?? 25) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt; }
  G.particles = G.particles.filter(p => p.life > 0);
}

// ---------------- camera ----------------
function overviewCam(aspect, spin) {
  const m = G.world.map, cx = m.w * CELL / 2, cz = m.h * CELL / 2, fov = 50 * Math.PI / 180, tf = Math.tan(fov / 2);
  if (spin !== undefined) {
    const R = Math.max(m.w, m.h) * CELL * .95;
    return { eye: [cx + Math.sin(spin) * R, R * .75, cz + Math.cos(spin) * R], look: [cx, -4, cz], fov };
  }
  const halfZ = m.h * CELL / 2 + 6, halfX = m.w * CELL / 2 + 6;
  const D = Math.max(halfZ / (tf * aspect), halfX * .8 / tf) * 1.08;
  return { eye: [cx - D * .62, D * .79, cz], look: [cx + 2, 0, cz], fov };
}

function updateCamera(dt, aspect) {
  let want;
  if (G.phase === 'menu' || G.phase === 'win') want = overviewCam(aspect, G.clock * .08);
  else if (G.phase === 'draft' || G.phase === 'place' || G.phase === 'results') want = overviewCam(aspect);
  else {
    const f = G.follow;
    let dy = f.h - G.cam.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    G.cam.yaw += dy * Math.min(1, dt * 4);
    const sx = Math.sin(G.cam.yaw), sz = Math.cos(G.cam.yaw), fy = Math.max(f.y, -2);
    want = { eye: [f.x - sx * 12, fy + 6.5, f.z - sz * 12], look: [f.x + sx * 5, fy + 1, f.z + sz * 5], fov: 62 * Math.PI / 180 };
  }
  const k = G.phase === 'race' || G.phase === 'countdown' ? 1 - Math.exp(-dt * 7) : 1 - Math.exp(-dt * 3);
  for (let i = 0; i < 3; i++) { G.cam.eye[i] += (want.eye[i] - G.cam.eye[i]) * k; G.cam.look[i] += (want.look[i] - G.cam.look[i]) * k; }
  G.cam.fov = G.cam.fov ? G.cam.fov + (want.fov - G.cam.fov) * k : want.fov;
  G.shake = Math.max(0, G.shake - dt * 1.5);
  const sh = G.shake * G.shake * 1.2, e = G.cam.eye.map(v => v + (Math.random() - .5) * sh);
  const P = M4.persp(G.cam.fov, aspect, .5, 600), V = M4.lookAt(e, G.cam.look, [0, 1, 0]);
  G.VP = M4.mul(P, V); G.iVP = M4.inv(G.VP); G.eye = e;
}

function screenToCell(mx, my) {
  if (!G.iVP) return null;
  const nx = mx / innerWidth * 2 - 1, ny = 1 - my / innerHeight * 2;
  const a = M4.xform(G.iVP, nx, ny, -1), b = M4.xform(G.iVP, nx, ny, 1);
  const dy = b[1] - a[1]; if (Math.abs(dy) < 1e-6) return null;
  const t = -a[1] / dy; if (t < 0) return null;
  const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
  return [Math.floor(x / CELL), Math.floor(z / CELL)];
}

// ---------------- drawing the world ----------------
function drawWorld(t) {
  const w = G.world, m = w.map;
  for (const c of G.clouds) GL.draw('sphere', M4.TRS(c.x, c.y, c.z, 0, c.s * 1.8, c.s * .5, c.s), '#ffffff', .85, .6);
  for (let r = 0; r < m.h; r++) for (let c = 0; c < m.w; c++) {
    const ch = m.at(c, r); if (ch === ' ') continue;
    const x = (c + .5) * CELL, z = (r + .5) * CELL, p = w.pieceAt(c, r);
    if (p && p.type === 'pit') continue;
    if (ch === 'F' || ch === 'S') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++)
        GL.draw('box', M4.TRS(x + (i - .5) * CELL / 2, -.25, z + (j - .5) * CELL / 2, 0, CELL / 2, .5, CELL / 2),
          ch === 'F' ? ((i + j) % 2 ? '#111' : '#f4f4f4') : ((i + j) % 2 ? '#2f9e5c' : '#38b56a'));
    } else GL.draw('box', M4.TRS(x, -.25, z, 0, CELL, .5, CELL), (c + r) % 2 ? '#454b59' : '#4b5261');
    GL.draw('box', M4.TRS(x, -1.4, z, 0, CELL, 1.8, CELL), '#8a6a4a');
    GL.draw('box', M4.TRS(x, -2.6, z, 0, CELL, .6, CELL), '#5fb24a');
    GL.draw('box', M4.TRS(x, -4.4, z, 0, CELL * .7, 3.2, CELL * .7), '#6f5640');
    // rails on edges next to the sky
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!m.isRoad(c + dc, r + dr)) {
      const ex = x + dc * (CELL / 2 - .2), ez = z + dr * (CELL / 2 - .2);
      GL.draw('box', M4.TRS(ex, .4, ez, 0, dc ? .4 : CELL, .8, dr ? .4 : CELL), (c + r) % 2 ? '#ff4d5e' : '#f4f4f4');
    }
  }
  // finish arch
  const fx = m.finish.map(f => f[0]), fr = m.finish[0][1];
  const ax0 = Math.min(...fx) * CELL, ax1 = (Math.max(...fx) + 1) * CELL, az = fr * CELL + .5;
  for (const x of [ax0 + .4, ax1 - .4]) GL.draw('box', M4.TRS(x, 3.5, az, 0, .7, 7, .7), '#f4f4f4');
  for (let i = 0; i < 8; i++) GL.draw('box', M4.TRS(ax0 + (ax1 - ax0) * (i + .5) / 8, 6.6, az, 0, (ax1 - ax0) / 8, 1.4, .5), i % 2 ? '#111' : '#f4f4f4');
  // start banner
  const sx = m.starts.map(s => s[0]), sr = m.starts[0][1];
  const bx0 = Math.min(...sx) * CELL, bx1 = (Math.max(...sx) + 1) * CELL, bz = sr * CELL + .3;
  for (const x of [bx0 + .4, bx1 - .4]) GL.draw('box', M4.TRS(x, 3, bz, 0, .6, 6, .6), '#ffd23a');

  for (const p of w.pieces) drawPiece(p, t, 1, G.clock);
  for (const b of w.balls) GL.draw('sphere', M4.TRS(b.x, 1.1, b.z, 0, 1.4, 1.4, 1.4), '#15171c');
}

function drawPlacement(t) {
  const hp = humanPlacement();
  if (!hp) return;
  const ok = !hp.why, col = ok ? '#2f8cff' : '#ff3346';
  const ghost = makePiece(hp.pl.type, hp.c, hp.r, hp.rot, null);
  drawPiece(ghost, t, .55, G.clock);
  const x0 = hp.c * CELL, z0 = hp.r * CELL, x1 = x0 + ghost.W * CELL, z1 = z0 + ghost.D * CELL, y = .25;
  const pulse = .75 + .25 * Math.sin(G.clock * 8);
  GL.draw('box', M4.TRS((x0 + x1) / 2, .12, (z0 + z1) / 2, 0, x1 - x0, .06, z1 - z0), col, .28 * pulse, 1);
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]])
    drawBeam(ax, az, bx, bz, y, .35, col, .95, 1);
  if (PIECES[hp.pl.type].dir) { // arrow showing which way it faces
    const [ax, az] = toWorld(ghost, 0, CELL * .2), [bx, bz] = toWorld(ghost, 0, CELL * .9);
    drawBeam(ax, az, bx, bz, 3, .3, '#ffffff', .9, 1);
  }
}

function drawTags() {
  const box = $('tags');
  if (!(G.phase === 'race' || G.phase === 'countdown')) { box.innerHTML = ''; return; }
  let html = '';
  for (const c of G.cars) {
    if (!c.alive) continue;
    const p = M4.xform(G.VP, c.x, c.y + 3.2, c.z);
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
  else if (G.phase === 'win' && QS.has('auto')) { G.phaseT = (G.phaseT || 0) + dt; }
  updateParticles(dt);
}

function render(dt) {
  const aspect = GL.resize();
  updateCamera(dt, aspect);
  const racing = G.phase === 'race' || G.phase === 'countdown';
  GL.begin(G.VP, G.eye, SKY, racing ? 90 : 160, racing ? 260 : 420);
  const t = racing || G.phase === 'results' ? G.hz : G.clock;
  drawWorld(t);
  if (G.phase === 'place') drawPlacement(t);
  for (const c of G.cars) if (racing || G.phase === 'results') drawCar(c, G.world);
  for (const p of G.particles) GL.draw('box', M4.TRS(p.x, p.y, p.z, p.life * 7, p.s, p.s, p.s), p.col, Math.min(1, p.life / p.max * 2), .3);
  GL.end();
  drawTags();
}

// ---------------- input ----------------
function bindInput() {
  addEventListener('keydown', e => {
    G.keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyR' && G.phase === 'place') { G.rot = (G.rot + 1) % 4; SFX.hover(); }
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
  cv.addEventListener('wheel', e => { if (G.phase === 'place') { G.rot = (G.rot + (e.deltaY > 0 ? 1 : 3)) % 4; e.preventDefault(); } }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('click', () => continueFromResults());
  $('playBtn').onclick = () => startGame(false);
  $('watchBtn').onclick = () => startGame(true);
  $('againBtn').onclick = () => startGame(G.spectate);
  $('menuBtn').onclick = () => toMenu();
}

init();
