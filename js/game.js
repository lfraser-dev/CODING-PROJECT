'use strict';
// TOTALLY LEGAL RACING SIMULATOR: game flow (menu -> race -> draft -> place -> race ...), online rooms, cameras, HUD, effects and input.
//
// Everything that changes the shared game goes through act(cmd). Solo: applied straight away.
// Online: the host applies it and sends it to everyone; a client asks the host, who checks it and sends it on.
// Each machine drives its own car (the host also drives the AI) and sends its position 20 times a second.

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search), NORENDER = QS.has('norender');   // (norender: headless testing of online play)
const FAST = Math.max(1, +QS.get('fast') || 1);
const COLORS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533'];
const BOTS = ['Bolt', 'Nitro', 'Rusty', 'Zippy', 'Dash', 'Turbo', 'Sprocket', 'Vroomba', 'Gravel', 'Skid'];
const KIND_COL = { deadly: '#ff3346', knock: '#b36bff', block: '#9aa3b2', help: '#3ddc84', bomb: '#ff8a1f' };
const RACE_TIME = 120, PICK_TIME = QS.has('botme') ? 2 : 12, PLACE_TIME = QS.has('botme') ? 3 : 20, STEP = 1 / 240, ROT_STEP = Math.PI / 12;
const DECK_SIZE = 6;

const G = { eye: [0, 0, 0],
  phase: 'menu', mapIdx: 0, skill: 'normal', target: 10, style: 0, spectate: false,
  mode: 'solo', myId: 'me', lobby: [], name: '',
  world: null, cars: [], round: 0, clock: 0, hz: 0, phaseT: 0, acc: 0, raceT: 0,
  deck: [], pickers: [], pickIdx: 0, placers: [], finishers: [], dry: 0,
  cursor: null, rot: 0, mouse: [0, 0], particles: [], skids: [],
  cam: { eye: [0, 80, -80], look: [0, 0, 0], yaw: 0, fov: 50 }, pc: null,
  keys: new Set(), follow: null, endT: 0, msgT: 0, sendT: 0, shake: 0, camMode: 0, mirror: true, lookBack: false,
  stats: { dmg: 0, kills: 0 }, preview: null,
};
window.G = G;
const authority = () => G.mode !== 'client';

// ---------------- setup ----------------
function init() {
  try { if ((window.__loadFail || []).length) throw new Error('missing ' + window.__loadFail.join(', ')); GL.init($('game')); Ads.init(); }
  catch (e) {
    // part of the game didn't load (usually: opened just while a new version was being published): quietly try again
    if (typeof GL === 'undefined' || typeof Ads === 'undefined' || (window.__loadFail || []).length) { let n = 0; try { n = +sessionStorage.getItem('rw-retry') || 0; sessionStorage.setItem('rw-retry', n + 1); } catch (x) { /* no storage */ }
      if (n < 2) { const d = document.createElement('div'); d.id = 'err'; d.textContent = 'Loading…'; document.body.appendChild(d); setTimeout(() => { const u = new URL(location.href); u.searchParams.set('r', Date.now()); location.replace(u.toString()); }, 2500); return; } }
    const d = document.createElement('div'); d.id = 'err'; d.textContent = typeof GL === 'undefined' || (window.__loadFail || []).length ? "Part of the game didn't load. Refresh the page in a minute." : 'This game needs WebGL2. ' + e.message; document.body.appendChild(d); return; }
  try { sessionStorage.removeItem('rw-retry'); } catch (e) { /* no storage */ }
  try { G.name = localStorage.getItem('rw-name') || ''; } catch (e) { /* no storage */ }
  $('nameIn').value = G.name;
  buildMenu();
  loadMap(G.mapIdx);
  bindInput();
  Shop.bind();
  if (QS.has('auto')) startSolo(true);
  else { // refreshed the page (or it reloaded itself for an update) in the middle of an online game: go straight back into the room
    let s = null; try { s = JSON.parse(sessionStorage.getItem('rw-pid') || 'null'); } catch (e) { /* ignore */ }
    if (s && s.code && Date.now() - s.t < 10 * 60e3) { showOnline(); $('codeIn').value = s.code; onlineStatus('Rejoining room ' + s.code + '…'); setTimeout(joinRoom, 50); }
  }
  $('buildTag').textContent = 'build ' + (window.BUILD || '?'); startLegalTicker();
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

// what each kind of section is called on the menu, its icon and its colour on the mini map
const FEATS = { ice: ['🧊', 'Icy bobsled', '#9fe6ff'], roller: ['🪵', 'Log roller', '#d39a5a'], spin: ['🌀', 'Spinning tube', '#b388ff'], wallride: ['🧱', 'Wall ride', '#ff8a1f'],
  drawbridge: ['🌉', 'Drawbridge', '#c9a46a'], bouncy: ['🏰', 'Bouncy castle', '#ff5fa2'], boulder: ['🪨', 'Boulder run', '#b9c1cc'], train: ['🚂', 'Railway crossing', '#ff4d5e'],
  pinball: ['🎰', 'Pinball table', '#ff3ccf'], pingap: ['💥', 'Bumper bridge', '#ffd23a'], updraft: ['🌪️', 'Updraft gorge', '#7fe3c4'], idol: ['🗿', 'Temple ball', '#c9b98a'], collapse: ['🧱', 'Crumbling bridge', '#ff8a1f'] };
// a little map of the track: the road as a smooth line, its special sections picked out in colour, start and finish marked
function trackSVG(def) {
  const P = def.pts, pts = [];
  for (let i = 0; i < P.length - 1; i++) { // a smooth curve through the points
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  }
  pts.push([P[P.length - 1][0], P[P.length - 1][1]]);
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const W = 134, H = 84, pad = 10, sc = Math.min((W - pad * 2) / (x1 - x0 || 1), (H - pad * 2) / (z1 - z0 || 1)), ox = (W - (x1 - x0) * sc) / 2, oy = (H - (z1 - z0) * sc) / 2;
  const XY = p => [(ox + (p[0] - x0) * sc).toFixed(1), (oy + (p[1] - z0) * sc).toFixed(1)];
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1], path = (f0, f1) => pts.filter((_, i) => cum[i] >= f0 * L - 1e-6 && cum[i] <= f1 * L + 1e-6).map(XY).map((q, i) => (i ? 'L' : 'M') + q.join(',')).join('');
  let h = `<svg viewBox="0 0 ${W} ${H}"><path d="${path(0, 1)}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  h += `<path d="${path(0, 1)}" fill="none" stroke="#e8edf5" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const [type, f0, f1] of def.sections || []) { const F = FEATS[type]; if (!F) continue;
    const gap = type === 'pingap' || type === 'updraft';
    h += `<path d="${path(f0, f1)}" fill="none" stroke="${F[2]}" stroke-width="${gap ? 3.2 : 4}" stroke-linecap="round" ${gap ? 'stroke-dasharray="1 4"' : ''}/>`; }
  for (const [f] of def.jumps || []) { const i = cum.findIndex(c => c >= f * L), q = XY(pts[Math.max(0, i)]); h += `<circle cx="${q[0]}" cy="${q[1]}" r="2.4" fill="#fff" stroke="#1d2438" stroke-width="1"/>`; }
  const s0 = XY(pts[0]), s1 = XY(pts[pts.length - 1]);
  h += `<circle cx="${s0[0]}" cy="${s0[1]}" r="4" fill="#3ddc84" stroke="#0d1220" stroke-width="1.5"/><rect x="${s1[0] - 4}" y="${s1[1] - 4}" width="8" height="8" fill="#fff" stroke="#0d1220" stroke-width="1.5"/>`;
  return h + '</svg>';
}
function trackFeats(def) {
  const seen = new Map();
  for (const [type] of def.sections || []) if (FEATS[type]) seen.set(type, (seen.get(type) || 0) + 1);
  const out = [...seen].map(([type, n]) => { const F = FEATS[type]; return `<span><i style="background:${F[2]}"></i>${F[0]} ${n > 1 ? n + ' × ' : ''}${F[1]}</span>`; });
  const j = (def.jumps || []).length; if (j) out.push(`<span><i style="background:#fff"></i>🛫 ${j} jump${j > 1 ? 's' : ''}</span>`);
  return out.join('');
}
// the small print on the menu: a new disclaimer every few seconds
const LEGAL = [
  'Legal status: pending. Very pending.',
  'No speed limits were harmed in the making of this game.',
  'Tax, MOT and insurance: we\'ll sort it on Monday.',
  'Your co-driver\'s firearms licence is in the post.',
  'Every trap is road-legal in at least zero countries.',
  'Every car has passed its MOT. Emotionally.',
  'Seatbelts are more of a suggestion.',
  'Our lawyers are also in the race. They\'re losing.',
  'This vehicle is registered to a Mr Definitely Real.',
  'Any resemblance to street racing is purely coincidental.',
  'Speed limits are measured in vibes.',
  'The council approved these traps. Probably. We sent an email.',
  'Points on your licence do not count towards points to win.',
  'Totally Legal Racing Simulator is 100% legal. It says so in the name.',
  'Our permit is laminated. That makes it official.',
];
function startLegalTicker() {
  let k = Math.floor(Math.random() * LEGAL.length);
  const el = $('legalTxt'); if (!el) return;
  el.textContent = LEGAL[k];
  setInterval(() => {
    if (G.phase !== 'menu') return;
    el.classList.add('fade');
    setTimeout(() => { k = (k + 1 + Math.floor(Math.random() * (LEGAL.length - 1))) % LEGAL.length; el.textContent = LEGAL[k]; el.classList.remove('fade'); }, 380);
  }, 5200);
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
  const cards = box => {
    const el = $(box); el.innerHTML = '';
    TRACKS.forEach((m, i) => {
      const b = document.createElement('button'); b.className = 'tc' + (G.mapIdx === i ? ' on' : '');
      b.innerHTML = `${trackSVG(m)}<b>${esc(m.name)}</b><em>TRACK ${i + 1}</em>`;
      b.onclick = () => { if (G.mapIdx === i) return; G.mapIdx = i; loadMap(i); SFX.init(); SFX.pick(); buildMenu(); hostLobbyChanged(); };
      el.appendChild(b);
    });
    const on = el.querySelector('.tc.on'); if (on && el.offsetParent && el.scrollWidth > el.clientWidth) { const r = on.getBoundingClientRect(), c = el.getBoundingClientRect(); el.scrollLeft += (r.left + r.width / 2) - (c.left + c.width / 2); }
  };
  cards('mapBtns'); cards('mapBtns2');
  mk('skillBtns', [['Easy', 'easy'], ['Normal', 'normal'], ['Hard', 'hard']], () => G.skill, v => G.skill = v);
  mk('ptsBtns', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  mk('ptsBtns2', [['5', 5], ['10', 10], ['15', 15]], () => G.target, v => G.target = v);
  if (G.bots === undefined) { try { G.bots = localStorage.getItem('rw-bots') === '1'; } catch (e) { G.bots = false; } }
  mk('botBtns', [['No AI: just us', false], ['Fill with AI', true]], () => G.bots, v => { G.bots = v; try { localStorage.setItem('rw-bots', v ? '1' : '0'); } catch (e) { /* ignore */ } });
  const def = TRACKS[G.mapIdx];
  $('mapDesc').textContent = def.desc;
  $('tNum').textContent = `TRACK ${G.mapIdx + 1} OF ${TRACKS.length} · A TOTALLY PUBLIC ROAD*`;
  const tn = $('tName'); if (tn.textContent !== def.name) { tn.textContent = def.name; tn.style.animation = 'none'; void tn.offsetWidth; tn.style.animation = ''; }
  $('tFeats').innerHTML = trackFeats(def);
}
function stepTrack(d) { G.mapIdx = (G.mapIdx + d + TRACKS.length) % TRACKS.length; loadMap(G.mapIdx); SFX.init(); SFX.pick(); buildMenu(); hostLobbyChanged(); }

function loadMap(i) { const old = G.world; G.world = new World(buildTrack(TRACKS[i])); G.skids = []; if (old && old !== G.world && old.dispose) old.dispose(); }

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
  const spec = [0, 1, 2, 3].map(i => {
    const me = !spectate && i === 0;
    return { name: me ? 'YOU' : names[i], color: COLORS[i], owner: me ? 'me' : 'ai', ...(me ? Shop.cos() : botCos()) };
  });
  startMatch(spec, G.mapIdx, G.target, G.skill);
  act({ c: 'countdown', round: 1, order: shuffle([0, 1, 2, 3]) });
}

function botCos() {
  const hats = Object.keys(HATS);
  const pick = o => { const k = Object.keys(o); return Math.random() < .45 ? k[0] : k[Math.random() * k.length | 0]; };
  return { style: Math.random() * CAR_STYLES.length | 0, paint: null, hat: hats[Math.random() * hats.length | 0], skin: Math.random() * SKINS.length | 0,
    ...Object.fromEntries(MOD_CATS.map(k => [k, pick(MODS[k])])), accent: ACCENTS[Math.random() * ACCENTS.length | 0] };
}
function cleanCos(c) {
  c = c || {};
  const mod = (cat, d) => typeof c[cat] === 'string' && MODS[cat][c[cat]] ? c[cat] : d;
  return { style: CAR_STATS[c.style | 0] ? c.style | 0 : 0, paint: PAINTS.includes(c.paint) ? c.paint : null, hat: HATS[c.hat] ? c.hat : 'helmet', skin: Math.max(0, Math.min(SKINS.length - 1, c.skin | 0)),
    ...Object.fromEntries(MOD_CATS.map(k => [k, mod(k, MOD_DEF[k])])), accent: ACCENTS.includes(c.accent) ? c.accent : '#ffffff' };
}
function startMatch(spec, map, target, skill) {
  G.mapIdx = map; G.target = target; G.skill = skill;
  loadMap(map);
  G.cars = spec.map((s, i) => {
    const car = makeCar(i, s.name, s.color, s.owner === G.myId, skill), c = cleanCos(s);
    car.cos = c; car.style = c.style; car.owner = s.owner; car.paint = c.paint; car.hat = c.hat; car.skin = SKINS[c.skin]; car.gun = null;
    for (const k of MOD_CATS) car[k] = c[k]; car.accent = c.accent;
    car.hat2 = ['cap', 'none', 'party', 'cowboy', 'helmet'][(i * 7 + c.skin) % 5];
    if (s.owner !== 'ai') car.ai = null;
    setLocality(car);
    return car;
  });
  G.round = 1; G.finishers = []; G.dry = 0; G.worldLog = []; G.lastCd = null; G.pendSeat = new Map(); G.pendInfo = new Map(); G.stats = { dmg: 0, kills: 0, coins: 0 }; G.nemesis = null;
  for (const c of G.cars) c.st = { kills: 0, deaths: 0, air: 0, dmg: 0, traps: 0, top: 0, revenge: 0 };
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
    if (cmd.c === 'dead' || cmd.c === 'fin' || cmd.c === 'tnt' || cmd.c === 'crumble') apply(cmd); // our own car: show it now
    Net.send({ t: 'req', cmd });
    return;
  }
  if ((cmd.c === 'countdown' || cmd.c === 'draft') && G.mode === 'host') flushSeats();   // anyone waiting to join takes their seat now
  if (cmd.c === 'countdown' && G.mode === 'host') { for (const c of G.cars) if (!cmd.order.includes(c.id)) cmd.order.push(c.id); cmd.at = performance.now(); cmd.log = (G.worldLog || []).slice(); G.lastCd = cmd; }   // the host's clock when the countdown began, so everyone says GO together
  apply(cmd);
  if (G.mode === 'host') Net.broadcast({ t: 'cmd', cmd });
}
// the client's estimate of (host clock - our clock), from ping round trips: the fastest recent round trip is the most trustworthy
function hostNow() { return G.clockOff == null ? null : performance.now() + G.clockOff; }
function onPong(m) {
  const now = performance.now(), rtt = now - m.c; if (!(rtt >= 0 && rtt < 5000)) return;
  (G.pings = G.pings || []).push({ rtt, off: m.h + rtt / 2 - now }); if (G.pings.length > 8) G.pings.shift();
  const best = G.pings.reduce((a, b) => b.rtt < a.rtt ? b : a); G.clockOff = best.off; G.rtt = best.rtt;
}

function apply(c) {
  const car = c.car !== undefined ? G.cars[c.car] : null;
  switch (c.c) {
    case 'countdown':
      if (G.mode === 'client' && Array.isArray(c.log)) { // the host's list of every trap placed: if a message got lost or out of order, rebuild ours to match
        const key = L => L.map(e => e.k + (e.k === 'p' ? e.id : (e.ids || []).join('.'))).join(',');
        if (key(c.log) !== key(G.worldLog || [])) { G.world.removePieces(G.world.pieces.filter(p => !p.perm)); G.worldLog = [];
          for (const e of c.log) { if (e.k === 'p' && PIECES[e.type]) G.world.place(e.type, e.x, e.z, e.yaw, G.cars[e.car] || null, { id: e.id, ph: e.ph, spin: e.spin }); else if (e.k === 'r') G.world.removePieces(G.world.pieces.filter(p => (e.ids || []).includes(p.id))); G.worldLog.push(e); } }
      }
      return goCountdown(c.round, c.order, c.at);
    case 'draft': return goDraft(c);
    case 'pick': {
      if (G.phase !== 'draft' || G.pickers[G.pickIdx] !== car || !G.deck[c.idx] || G.deck[c.idx].taken) return;
      G.deck[c.idx].taken = car; G.picks.set(car, G.deck[c.idx].type);
      SFX.pick(); G.pickT = 0; G.pickIdx++; renderDraft();
      return;
    }
    case 'wpick': {
      if (G.phase !== 'draft' || G.pickers[G.pickIdx] !== car) return;
      const w = G.wdeck[c.idx];
      if (!w || w.taken) return;
      w.taken = car; Weap.give(car, w.type); G.picks.set(car, null); SFX.pick();
      feed(`${dot(car.color)} ${esc(car.name)} took the ${gunIcon(w.type, 'sm')} ${GUNS[w.type].name}`);
      G.pickIdx++; G.pickT = 0; renderDraft();
      return;
    }
    case 'placeStart': return goPlace();
    case 'place': {
      const pl = G.placers.find(p => p.car === car);
      if (G.phase !== 'place' || !pl || pl.done) return;
      pl.done = true; if (car && car.st) car.st.traps++;
      const res = G.world.place(pl.type, c.x, c.z, c.yaw, car, { id: c.id, ph: c.ph, spin: c.spin });
      (G.worldLog = G.worldLog || []).push({ k: 'p', type: pl.type, x: c.x, z: c.z, yaw: c.yaw, car: c.car, id: c.id, ph: c.ph, spin: c.spin });
      if (res.bomb) { boom(res.x, res.y + 2, res.z, '#ff8a1f', 70); SFX.boom(); G.shake = .5; }
      else SFX.place();
      feed(`${dot(car.color)} ${esc(car.name)} placed ${PIECES[pl.type].icon} ${PIECES[pl.type].name}` + (res.bomb ? ` (cleared ${res.gone})` : ''));
      if (res.removed && res.removed.length) feed(`🚧 Road crew took away the oldest ${res.removed.map(p => PIECES[p.type].name).join(', ')}`);
      return;
    }
    case 'addcar': { const s = c.spec; if (!s || G.cars.length >= 4) return;
      const i = G.cars.length, cc = cleanCos(s), nc = makeCar(i, String(s.name || 'Player').slice(0, 14), String(s.color || COLORS[i]), s.owner === G.myId, G.skill);
      nc.cos = cc; nc.style = cc.style; nc.owner = s.owner === 'ai' ? 'ai' : String(s.owner); nc.paint = cc.paint; nc.hat = cc.hat; nc.skin = SKINS[cc.skin]; nc.gun = null;
      for (const k of MOD_CATS) nc[k] = cc[k]; nc.accent = cc.accent; nc.hat2 = ['cap', 'none', 'party', 'cowboy', 'helmet'][(i * 7 + cc.skin) % 5];
      nc.ai = null; setLocality(nc); nc.st = { kills: 0, deaths: 0, air: 0, dmg: 0, traps: 0, top: 0, revenge: 0 }; nc.score = 0;
      G.cars.push(nc); return; }
    case 'seat': if (car) { const c2 = cleanCos(c.cos || {}); car.name = String(c.name || car.name).slice(0, 14); car.cos = c2; car.style = c2.style; car.paint = c2.paint; car.hat = c2.hat; car.skin = SKINS[c2.skin];
      for (const k of MOD_CATS) car[k] = c2[k]; car.accent = c2.accent; car.was = null; car.owner = c.owner; car.ai = null; setLocality(car);
      if (c.owner === G.myId) { netWarn(''); big(''); feed(`${dot(car.color)} You're in! You're driving ${esc(car.name)}'s car`); } else feed(`${dot(car.color)} ${esc(car.name)} joined the game`); } return;
    case 'skip': { const pl = G.placers.find(p => p.car === car); if (pl && !pl.done) { pl.done = true; feed(`${dot(car.color)} ${esc(car.name)} couldn't fit their piece`); } return; }
    case 'dead': if (car && car.alive && !car.finished) kill(car, c.why, c.by); return;
    case 'fin': if (car && car.alive && !car.finished) finish(car, c.time); return;
    case 'tnt': { const p = G.world.pieces.find(q => q.id === c.piece); if (p && !p.done) explodeTnt(p); return; }
    case 'crumble': { const p = G.world.pieces.find(q => q.id === c.piece); if (p && p.type === 'crumble' && Haz.crumble(p, G.hz)[0] === 'ok') { p.crT = G.hz; p.crSent = 0; SFX.crumble(); } return; }
    case 'remove': (G.worldLog = G.worldLog || []).push({ k: 'r', ids: c.ids }); G.world.removePieces(G.world.pieces.filter(p => c.ids.includes(p.id))); feed(`🚧 Nobody's finished in a while, so the road crew cleared ${c.ids.length} pieces`); return;
    case 'results': return goResults(c.fin);
    case 'win': return goWin(car);
    case 'owner': if (car) { if (G.mode === 'client' && car.owner === G.myId && c.owner === 'ai') netWarn('📶 Your connection dropped: a bot is driving until you reconnect…'); if (c.owner === G.myId && G.mode === 'client') netWarn(''); car.owner = c.owner; car.ai = null; setLocality(car); feed(c.owner === 'ai' ? `${dot(car.color)} ${esc(car.name)} lost connection, a bot drives until they're back` : `${dot(car.color)} ${esc(car.name)} is back!`); } return;
  }
}

// ---------------- draft ----------------
// the deck: mostly real traps. Helpful pieces (ramps, boost pads, bridges) are rare, at most one a round
function dealDeck() {
  const types = Object.keys(PIECES), deck = [], count = {}, kinds = {};
  const wt = t => PIECES[t].weight * ({ deadly: 1.6, knock: 1.2, block: .45, help: .3, bomb: 1 }[PIECES[t].kind] || 1);
  const total = types.reduce((s, t) => s + wt(t), 0), size = DECK_SIZE;
  for (let guard = 0; deck.length < size && guard < 5000; guard++) {
    let r = Math.random() * total, t = types[0];
    for (const k of types) { r -= wt(k); if (r <= 0) { t = k; break; } }
    const kd = PIECES[t].kind;
    if (t === 'bomb' && G.world.pieces.length < 3) continue;
    if ((count[t] || 0) >= 2) continue;
    if (kd === 'help' && (kinds.help || 0) >= 1) continue;
    if (kd === 'block' && (kinds.block || 0) >= 1) continue;
    count[t] = (count[t] || 0) + 1; kinds[kd] = (kinds[kd] || 0) + 1;
    deck.push(t);
  }
  return deck;
}
// everyone picks every round: whoever didn't finish first, the winner last. Six traps and three guns;
// take a gun and you don't build anything that round
function nextDraft() {
  if (G.mode === 'host') flushSeats();   // newcomers take their seats first, so they get a card too
  const fin = G.finishers, rest = shuffle(G.cars.filter(c => !fin.includes(c)));
  const pickers = [...rest, ...fin.slice().reverse()].map(c => c.id);
  const note = !fin.length ? 'Nobody finished!' : fin.length === G.cars.length ? 'Too easy! Make it nastier' : 'Everyone builds · slowest picks first';
  const light = shuffle(Object.keys(GUNS).filter(k => !GUNS[k].heavy)), heavy = shuffle(Object.keys(GUNS).filter(k => GUNS[k].heavy));
  const guns = Math.random() < .55 ? [heavy[0], ...light.slice(0, 2)] : light.slice(0, 3);   // at most one heavy weapon a round
  act({ c: 'draft', round: G.round + 1, deck: dealDeck(), guns, pickers, note });
}
function goDraft(c) {
  G.phase = 'draft'; G.phaseT = 0; G.round = c.round;
  G.deck = c.deck.map(type => ({ type, taken: null }));
  G.wdeck = (Array.isArray(c.guns) ? c.guns : []).filter(t => GUNS[t]).map(type => ({ type, taken: null }));
  G.pickers = c.pickers.map(id => G.cars[id]).filter(Boolean); G.pickIdx = 0; G.pickT = 0;   // (a car we haven't heard about yet just misses this draft)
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
  $('draftSub').textContent = !cur ? 'All picked! Get ready to build…' : (G.draftNote ? G.draftNote + ' · ' : '') + (cur.human ? 'Your pick: one trap OR one weapon' : `${cur.name} is picking…`);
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
  $('wcards').innerHTML = '';
  G.wdeck.forEach((d, i) => {
    const w = GUNS[d.type], el = document.createElement('div');
    const can = !d.taken && cur && cur.human;
    el.className = 'card wcard' + (w.heavy ? ' heavy' : '') + (d.taken ? ' taken' : '') + (can ? ' can' : ' nope');
    el.innerHTML = (w.heavy ? '<div class="hvy">HEAVY</div>' : '') + `${gunIcon(d.type)}<div class="nm">${w.name}</div><div class="ammo">${w.ammo > 12 ? roundIcon(d.type) + ' × ' + w.ammo : Array.from({ length: w.ammo }, () => roundIcon(d.type)).join('')}</div><div class="ds">${w.desc}</div>` +
      (d.taken ? `<div class="tk" style="color:${d.taken.color}">${esc(d.taken.name)}</div>` : '');
    if (can) { el.onclick = () => act({ c: 'wpick', car: cur.id, idx: i }); el.onmouseenter = () => SFX.hover(); }
    $('wcards').appendChild(el);
  });
  const me = human();
  $('wkeep').innerHTML = me && me.gun ? `You've got the ${gunIcon(me.gun.type, 'sm')} ${GUNS[me.gun.type].name} with ${me.gun.ammo} left. Picking a new weapon swaps it.` : '';
}
function aiChooseGun() {
  const free = G.wdeck.map((d, i) => d.taken ? -1 : i).filter(i => i >= 0);
  return free.length ? free[Math.random() * free.length | 0] : -1;
}
function aiChooseCard() {
  const free = G.deck.map((d, i) => [d, i]).filter(([d]) => !d.taken);
  const n = G.world.pieces.length;
  let best = free[0], bs = -1;
  for (const [d, i] of free) {
    const k = PIECES[d.type].kind;
    let s = Math.random() * 2.2 + ({ deadly: 2, knock: 1.7, block: .9, help: .5, bomb: n > 8 ? 2.4 : .3 })[k] - (PIECES[d.type].offroad && d.type !== 'ramp' ? .8 : 0);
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
  const auto = () => ({ c: 'pick', car: cur.id, idx: randomFree() });
  if (cur && cur.human && G.pickT > PICK_TIME && !G.pickSent) { G.pickSent = true; act(auto()); setTimeout(() => G.pickSent = false, 800); }
  if (!authority()) return;
  if (!cur) { if (G.pickT > .9) act({ c: 'placeStart' }); return; }
  if (cur.ai && G.pickT > cur.pickDelay) { const w = aiChooseGun(); act(w >= 0 && Math.random() < (cur.gun ? .15 : .4) ? { c: 'wpick', car: cur.id, idx: w } : { c: 'pick', car: cur.id, idx: aiChooseCard() }); }
  else if (!cur.ai && !cur.human && G.pickT > PICK_TIME + 2) act(auto());
}

// ---------------- placement (anywhere, any angle) ----------------
function fitDist() {
  const T = G.world.track, aspect = innerWidth / innerHeight, tf = Math.tan(25 * Math.PI / 180);
  return Math.max(T.h * CELL / 2 / tf, T.w * CELL / 2 / (tf * aspect)) * .95;
}
function goPlace() {
  G.phase = 'place'; G.phaseT = 0; G.rot = 0; G.endT = 0;
  show('draft', false);
  G.placers = G.pickers.filter(car => G.picks.get(car)).map(car => ({ car, type: G.picks.get(car), done: false, at: 1.5 + Math.random() * 6 }));
  const me = G.placers.find(p => p.car.human);
  const T = G.world.track;
  G.pc = { x: T.w * CELL / 2, z: T.h * CELL / 2, dist: fitDist() * .85 };
  show('placebar', true);
  $('placeT1').innerHTML = me ? `Place your ${PIECES[me.type].icon} ${PIECES[me.type].name}` : 'The others are building…';
  $('placeT2').innerHTML = me ? (PIECES[me.type].offroad ? '<b style="color:#3ddc84">This one can hang off the edge: only its back end needs to be on the road. Point it across a corner!</b><br>' : '') + 'Click to place anywhere · <kbd>R</kbd> / right-click / <kbd>Q</kbd> <kbd>E</kbd> to turn · <kbd>W A S D</kbd> move · scroll to zoom<br><b style="color:#58a8ff">blue</b> = OK, <b style="color:#ff5566">red</b> = not here'
    : 'Watch where they put things. <kbd>W A S D</kbd> move · scroll to zoom';
}
function roadYaw(x, z) { const i = G.world.track.info(x, z); return i ? i.p.ang : 0; }
function placeCmd(car, x, z, yaw) { return { c: 'place', car: car.id, x, z, yaw, id: 0, ph: Math.random() * 10, spin: Math.random() < .5 ? 1 : -1 }; }
// the host gives every piece its id so they match everywhere
function hostPlace(cmd) { cmd.id = _pid++; act(cmd); }

function soundBtns() { const m = $('musicBtn'), s = $('soundBtn'); if (m) m.textContent = SFX.musicOn ? '🎵 Music: on' : '🎵 Music: off'; if (s) s.textContent = SFX.allOn ? '🔊 Sound: on' : '🔇 Sound: off'; }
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
      if (SPAN.has(pl.type)) yaw += (Math.random() - .5) * 1.7;   // road-spanning traps: bots angle them too
      else if (pl.type === 'cannon' || pl.type === 'fan') yaw += (Math.random() < .5 ? 1 : -1) * Math.PI / 2;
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
function goCountdown(round, order, at) {
  G.phase = 'countdown'; G.phaseT = 0; G.hz = 0; G.acc = 0; G.round = round; G.endT = 0;
  // online: catch up on however long the message took to reach us, so GO! happens at the same moment on every screen
  let late = 0;   // (if we're so late the countdown's already over, we go straight into the race with the clock where everyone else's is)
  if (G.mode === 'client' && at != null) { const hn = hostNow(); late = Math.max(0, Math.min(400, hn != null ? (hn - at) / 1000 : (G.rtt || 120) / 2000)); }
  G.fireQ = false; G.shot = null; G.rmb = false; G.aimHeld = false;   // nothing queued from before fires at the start
  ['placebar', 'tip', 'draft', 'results'].forEach(id => show(id, false));
  const T = G.world.track;
  order.forEach((id, i) => { const car = G.cars[id], g = T.grid[i]; if (!car || !g) return; resetCar(car, g.x, g.z, g.h, G.world); Weap.arm(car); car.aimHold = 0; car.aiming = false; if (car.ai) car.ai.shootT = 3 + Math.random() * 3; car.lastMark = [null, null, null, null]; car.net = null; car.netInit = false; });
  G.world.resetForRace(); Weap.reset(); Rags.list = [];
  G.finishers = []; G.skids = [];
  G.rec = { f: [] }; G.recT = 0; G.hl = null; endReplay(true);   // a fresh recording for this race's best-moment replay
  G.follow = human() || G.cars[0];
  G.cam.yaw = heading(G.follow);
  G.lastBeep = 4; G.raceT = 0; G.botT = 0;
  if (late) { G.phaseT = late; G.lastBeep = Math.ceil(3 - late) + 1; }
  // online, the countdown and the race run off the real clock, so a slow machine doesn't fall behind everyone else
  if (G.mode === 'client') G.hz = G.phaseT;   // the host's hazards are already that far along
  G.cdWall = performance.now() - G.phaseT * 1000; G.wallT = G.phaseT;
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
    handbrake: k.has('ShiftLeft') || k.has('ShiftRight'),
    aim: k.has('Space') || G.rmb,
  };
  const g = gamepad();
  if (g) { // left stick steers, RT/LT (or A/B) drive, X handbrake, LB aim, RB fire, right stick moves the crosshair
    const ax = g.axes[0] || 0, b = i => g.buttons[i] ? g.buttons[i].value : 0;
    if (Math.abs(ax) > .15) inp.steer = Math.sign(ax) * Math.pow((Math.abs(ax) - .15) / .85, 1.4);
    const th = b(7) - b(6) + b(0) - b(1);
    if (Math.abs(th) > .05) inp.throttle = Math.max(-1, Math.min(1, th));
    if (b(2) > .5) inp.handbrake = true;
    if (b(4) > .5) inp.aim = true;
    const fire = b(5) > .5; if (fire && !G.padFire) G.fireQ = true; G.padFire = fire;
    const rx = g.axes[2] || 0, ry = g.axes[3] || 0;
    if (inp.aim && (Math.abs(rx) > .15 || Math.abs(ry) > .15)) { G.mouse = [Math.max(0, Math.min(innerWidth, G.mouse[0] + rx * 14)), Math.max(0, Math.min(innerHeight, G.mouse[1] + ry * 14))]; }
  }
  G.aimHeld = inp.aim;
  return inp;
}
function updateRace(dt) {
  const counting = G.phase === 'countdown', online = G.mode === 'host' || G.mode === 'client';
  if (online && G.cdWall != null) { const T = (performance.now() - G.cdWall) / 1000; dt = Math.max(0, Math.min(10, T - G.wallT)); G.wallT = T; }
  if (counting) {
    const left = 3 - G.phaseT; G.phaseT += dt;
    const n = Math.ceil(left);
    if (n !== G.lastBeep && n > 0) { G.lastBeep = n; SFX.beep(); big(String(n)); }
    if (left <= 0) { G.phase = 'race'; G.raceT = Math.max(0, G.phaseT - 3); SFX.go(); big('GO!'); G.msgT = .8; }
  } else {
    G.raceT += dt;
    if (G.msgT > 0 && (G.msgT -= dt) <= 0) big('');
  }
  aimFrame();
  G.acc += dt;
  let n = 0;
  while (G.acc >= STEP && n < (online ? 30 : 12)) {
    G.acc -= STEP; n++;
    G.hz += STEP;
    const t = G.hz;
    G.world.track.time = t;
    for (const car of G.cars) {
      if (!car.alive || car.remote) continue;
      let inp, w = null;
      if (counting) inp = { throttle: 0, steer: 0, handbrake: true };
      else if (car.finished) inp = { throttle: -.3, steer: 0 };
      else if (car.human && QS.has('botme')) { car._bot = car._bot || makeCar(0, '', '', false, G.skill).ai; const sv = car.ai; car.ai = car._bot; inp = aiDrive(car, G.world, t, STEP); car.ai = sv; }   // (testing: a bot drives our car)
      else if (car.human) { inp = humanInput(); w = { aim: inp.aim, aimPt: G.aimPt }; if (G.shot) { Object.assign(w, G.shot); G.shot = null; } }
      else if (car.ai) { inp = aiDrive(car, G.world, t, STEP); w = Weap.ai(car, t, STEP); }
      else inp = { throttle: 0, steer: 0 };
      if (car.dazeT > 0) inp.steer = Math.max(-1, Math.min(1, inp.steer + Math.sin(t * 9 + car.id) * (car.human ? .35 : .8)));
      if (car.koT > 0) inp = { throttle: 0, steer: Math.sin(t * 2 + car.id) * .3, handbrake: false };   // the driver's out cold
      if (car.stunT > 0) inp.throttle = Math.min(inp.throttle, 0);                                     // engine's fried
      stepCar(car, inp, G.world, STEP, t);
      if (car.netT > 0) { const k = Math.exp(-1.6 * STEP); car.vel = [car.vel[0] * k, car.vel[1], car.vel[2] * k]; }
      if (!counting && !car.finished) { G.world.interact(car, t, STEP, onFx); Weap.step(car, w || {}, t, STEP); }
    }
    collideCars(G.cars);
    if (!counting) bodyHits(t);
    if (!counting) for (const car of G.cars) {
      if (!car.alive || car.finished || car.remote) continue;
      for (const h of G.world.hazardHits(car, t)) {
        if (h.boom) Weap.boomNet(h.boom);
        if (car === G.follow) { G.shake = Math.max(G.shake, .4); if (h.pop) SFX.pop(); else SFX.crash(.7); }
        if (h.slow) car.vel = [car.vel[0] * h.slow, car.vel[1], car.vel[2] * h.slow];   // spikes and shredders grab your tyres
        Weap.applyHit(car, { d: h.dmg, v: h.dv, pop: h.pop, why: h.why, spin: h.dv ? 2 : 0, fire: h.fire, stun: h.stun });
        if (!car.alive) break;
      }
      if (!car.alive) continue;
      const why = G.world.deadlyAt(car.x, car.z, car.y, t);
      if (why) act({ c: 'dead', car: car.id, why });
      else if (car.y < G.world.track.minY - 30) act({ c: 'dead', car: car.id, why: 'FELL OFF' });
      else if (car.downT > 6) act({ c: 'dead', car: car.id, why: 'FLIPPED' });   // the car tries to roll itself back over first
      else if (G.world.track.at(Math.floor(car.x / CELL), Math.floor(car.z / CELL)) === 'F') act({ c: 'fin', car: car.id, time: G.raceT });
    }
  }
  if (G.acc > STEP * 4) { if (online) G.hz += G.acc - STEP; G.acc = STEP; if (!online) G.acc = 0; }   // online: if we really can't keep up, skip ahead so the traps stay in time with everyone
  for (const car of G.cars) if (car.remote && car.alive) followNet(car, dt);
  G.world.updateHazards(G.hz, dt, onFx, G.cars);
  for (const c of G.cars) if (c.alive) updateWobble(c, dt);
  updateHud();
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
  if (me && f === me) SFX.engine(speedOf(f), f.alive && !f.finished && !counting ? 1 : .4, counting ? .2 : Math.abs(f.throttle || 0), f.contacts ? Math.max(...f.slip) : 0, f.style || 0); else SFX.engine(0, 0);
  // the other cars you can hear, nearest first, with how fast they're closing on you
  if (f && f.alive) {
    const near = G.cars.filter(c => c !== f && c.alive && !c.finished).map(c => { const dx = c.x - f.x, dz = c.z - f.z, d = Math.hypot(dx, dz) || 1; return { d, v: speedOf(c), style: c.style || 0, closing: -((c.vel[0] - f.vel[0]) * dx + (c.vel[2] - f.vel[2]) * dz) / d }; }).sort((a, b) => a.d - b.d);
    SFX.others(near);
    // landing thuds and rail scrapes for the car you're following
    if (f.contacts && (f.airLast || 0) > .45) SFX.land(Math.min(1.2, f.airLast * .7));
    f.airLast = f.contacts ? 0 : (f.airLast || 0) + dt;
    SFX.scrape(f.touchRail > 0 && speedOf(f) > 6 ? Math.min(1, speedOf(f) / 30) : 0);
    f.touchRail = Math.max(0, (f.touchRail || 0) - dt);
  } else { SFX.others([]); SFX.scrape(0); }
  // a train's horn as it comes up to a crossing near you
  if (f) G.world.track.trains.forEach((tr, k) => {
    const w = G.world.trainWarn(k, G.hz); G.hornT = G.hornT || [];
    if (w && !G.hornT[k] && Math.hypot(f.x - tr.x, f.z - tr.z) < 160) SFX.trainHorn(Math.max(.2, 1 - Math.hypot(f.x - tr.x, f.z - tr.z) / 160));
    G.hornT[k] = w;
  });
  if (f) worldSounds(f);
  { const me = human(); if (me && me.solarT > 0 && !me.onSolar) { me.onSolar = true; if (!G.msgT || G.msgT <= 0) { big('☀ SOLAR SURGE!'); G.msgT = .9; } SFX.surge(); } else if (me && !(me.solarT > 0)) me.onSolar = false; }
  if (G.phase === 'race') for (const c of G.cars) if (c.st && c.alive && !c.finished) {
    const sp = speedOf(c); if (sp > c.st.top && sp < 90) c.st.top = sp;
    const air = c.local ? !c.contacts : !(c.comp && c.comp.some(x => x > .05));
    if (!air && c.airT > 1.6 && c.airT < 12) highlight(c.airT * 3, `🦅 ${c.name} flew ${c.airT.toFixed(1)} s`, c, G.raceT - c.airT * .5, 'air');
    c.airT = air ? (c.airT || 0) + dt : 0; if (c.airT > c.st.air && c.airT < 12) c.st.air = c.airT;
  }
  if (G.phase === 'race' && G.rec) { G.recT += dt; if (G.recT >= .05 && G.rec.f.length < 3000) { G.recT -= .05;   // 20 snapshots a second of every car, for the replay
    G.rec.f.push({ t: G.raceT, c: G.cars.map(c => [c.pos[0], c.pos[1], c.pos[2], c.q[0], c.q[1], c.q[2], c.q[3], c.alive ? 1 : 0, c.steer || 0]) }); } }
  // the crowd: louder near a grandstand, and cheering when cars go past it
  if (f && G.world.stands && G.world.stands.length) {
    let near = 0, hype = 0;
    for (const sd of G.world.stands) {
      const d = Math.hypot(f.x - sd.x, f.z - sd.z), k = Math.max(0, Math.min(1, 1 - (d - 15) / 110));
      if (k > near) { near = k; let c = 1e9; for (const o of G.cars) if (o.alive) c = Math.min(c, Math.hypot(o.x - sd.x, o.z - sd.z)); hype = Math.max(0, Math.min(1, 1 - (c - 12) / 45)); }
    }
    SFX.crowd(near, hype);
  } else SFX.crowd(0, 0);
  renderStandings();
  if (me && me.alive) {
    $('speed').textContent = Math.round(speedOf(me) * 3.6) + ' km/h';
    if (me.downT > .6 && !me.finished) { big(`FLIPPED!<small>hold on, the car's rolling itself back over · or steer to rock it</small>`); G.flipMsg = true; }
    else if (G.flipMsg) { G.flipMsg = false; big(''); }
  }
}

// big crashes hurt the car that got hit (the machine driving the one doing the hitting decides)
function bodyHits(t) {
  for (const [a, b, sp] of collideCars.hits || []) for (const [x, y] of [[a, b], [b, a]]) {
    if (!x.local || !x.alive || !y.alive || x.finished || sp < 9) continue;
    if (x.fly || y.fly || t - (x.landT ?? -9) < 1.5 || t - (y.landT ?? -9) < 1.5) continue;   // piling in off a bumper bridge is nobody's fault
    const cd = x.pairCd || (x.pairCd = {});
    if ((cd[y.id] || 0) > t) continue;
    cd[y.id] = t + .5; Weap.hit(y, { d: (sp - 8) * .9, why: 'T-BONED', by: x.id });
  }
}

// ---- aiming: the ray from the camera through the crosshair ----
function aimFrame() {
  const me = human();
  G.aimPt = null;
  if (!me || !me.alive || me.finished || !me.gun || !G.iVP || G.phase !== 'race') { G.fireQ = false; G.shot = null; G.quickHeld = G.keys.has('KeyF'); return; }   // a click while you can't shoot never carries over into the next race
  const auto = !!GUNS[me.gun.type].auto && (me.gunCd || 0) <= 0;   // full-auto guns keep firing while the button's held
  if (auto && (G.lmb || G.padFire)) G.fireQ = true;
  const quick = G.keys.has('KeyF') && (!G.quickHeld || auto); G.quickHeld = G.keys.has('KeyF');
  let o, d;
  if (quick || (G.fireQ && !me.aiming)) { // no aiming: straight at the nearest car in front
    const fw = qrot(me.q, [0, 0, 1]); let best = null, bd = GUNS[me.gun.type].range;
    for (const c of G.cars) { if (c === me || !c.alive || c.finished) continue; const v = v3.sub(c.pos, me.pos), l = v3.len(v); if (l < bd && (v[0] * fw[0] + v[2] * fw[2]) / (Math.hypot(v[0], v[2]) || 1) > .8) { bd = l; best = c; } }
    o = Weap.gunPos(me); d = best ? v3.norm(v3.sub(v3.add(best.pos, [0, .2, 0]), o)) : v3.norm([fw[0], .02, fw[2]]);
    G.shot = { fire: true, o, d }; me.aimHold = .6; G.fireQ = false;
    return;
  }
  const [mx, my] = G.fpMode === 'gun' || G.fpAim || !G.mouse ? [innerWidth / 2, innerHeight / 2] : G.mouse;
  const nx = mx / innerWidth * 2 - 1, ny = 1 - my / innerHeight * 2;
  const A = M4.xform(G.iVP, nx, ny, -1), B = M4.xform(G.iVP, nx, ny, 1);
  o = A; d = v3.norm(v3.sub(B, A));
  if (me.aiming) G.aimPt = Weap.ray(o, d, 400, me).point;
  if (G.fireQ) { G.fireQ = false; if (me.aiming) G.shot = { fire: true, o, d }; }
}

// ---- HUD: health, your gun and its mag, and the gun icon by your co-driver ----
function bulletsArc(type, ammo) {
  const full = GUNS[type].ammo, max = Math.min(full, 16), R = 58, a0 = -158, a1 = -22;
  ammo = Math.ceil(ammo / full * max);   // a big belt shows as 16 rounds that run down
  let h = `<svg class="arcbg" viewBox="0 0 160 110"><path d="M${80 + Math.cos(a0 * Math.PI / 180) * (R + 14)} ${66 + Math.sin(a0 * Math.PI / 180) * (R + 14)} A${R + 14} ${R + 14} 0 0 1 ${80 + Math.cos(a1 * Math.PI / 180) * (R + 14)} ${66 + Math.sin(a1 * Math.PI / 180) * (R + 14)}"/></svg>`;
  for (let i = 0; i < max; i++) {
    const deg = max === 1 ? -90 : a0 + (a1 - a0) * i / (max - 1), a = deg * Math.PI / 180;
    h += `<span class="rnd${i < ammo ? '' : ' gone'}" style="left:${80 + Math.cos(a) * R}px;top:${66 + Math.sin(a) * R}px;transform:translate(-50%,-50%) rotate(${deg + 90}deg)">${roundIcon(type, i >= ammo)}</span>`;
  }
  return h + `<div class="gico">${gunIcon(type)}</div><div class="gname">${GUNS[type].name}<b>${full > 16 ? '' : ammo}</b></div>`;
}
const RETICLE = {
  pistol: '<circle r="9" class="o"/><path d="M0-20v8M0 12v8M-20 0h8M12 0h8"/><circle r="1.6" class="f"/>',
  magnum: '<circle r="12" class="o"/><path d="M0-22v8M0 14v8M-22 0h8M14 0h8"/><circle r="2" class="f"/>',
  sniper: '<path d="M0-30v24M0 6v24M-30 0h24M6 0h24"/><circle r="1.2" class="f"/><path d="M-3 10h6M-2 16h4M-1.5 22h3"/>',
  shotgun: '<circle r="24" class="o d"/><path d="M-30 0h6M24 0h6M0-30v6M0 24v6"/><circle r="1.8" class="f"/>',
  taser: '<path d="M0-14l14 14-14 14-14-14z" class="o"/><path d="M-3-4l4 3-2 1 4 4"/>',
  flare: '<circle r="10" class="o"/><path d="M-16 6l16-22 16 22" class="o"/>',
  net: '<rect x="-14" y="-14" width="28" height="28" class="o"/><path d="M-14 0h28M0-14v28" class="t"/>',
  grenade: '<path d="M-14 4l14-12 14 12" class="o"/><path d="M-8 12h16M-5 18h10" /><circle r="1.6" class="f"/>',
  sticky: '<circle r="8" class="o"/><path d="M-14 4l14-12 14 12" class="o"/><circle r="1.6" class="f"/>',
  minigun: '<circle r="14" class="o"/><path d="M0-26v10M0 16v10M-26 0h10M16 0h10M-6-6l-5-5M6-6l5-5M-6 6l-5 5M6 6l5 5"/><circle r="2" class="f"/>',
  flamer: '<path d="M-20-14L0 18 20-14" class="o"/><circle r="1.6" class="f"/>',
  rail: '<path d="M-30 0h22M8 0h22M0-30v22M0 8v22"/><circle r="5" class="o"/><circle r="1" class="f"/>',
  strike: '<rect x="-18" y="-6" width="36" height="12" class="o"/><path d="M-10 0h4M-2 0h4M6 0h4"/><circle r="1.4" class="f"/>',
  nuke: '<circle r="22" class="o d"/><circle r="10" class="o"/><path d="M0-10l8 14H-8z" class="t"/><circle r="1.6" class="f"/>',
  rpg: '<path d="M-18-10v20M18-10v20M-18-10h6M-18 10h6M18-10h-6M18 10h-6"/><circle r="2" class="f"/>',
  harpoon: '<path d="M-16-8q16-12 32 0M-16 8q16 12 32 0" class="o"/><circle r="1.6" class="f"/>',
};
function crosshairSvg(type) {
  return `<svg viewBox="-40 -40 80 80"><circle r="34" class="meter-bg"/><circle r="34" class="meter" id="btMeter"/><g class="ret">${RETICLE[type] || RETICLE.pistol}</g><g class="hx"><path d="M-12-12l7 7M12-12l-7 7M-12 12l7-7M12 12l-7-7"/></g></svg>`;
}
function updateHud() {
  const me = human();
  const on = !!(me && me.alive && !me.finished && (G.phase === 'race' || G.phase === 'countdown'));
  show('hp', on);
  const gun = on && me.gun;
  show('wbox', !!gun);
  document.body.classList.toggle('bt', !!G.btOn);
  if (!on) { show('gunui', false); show('xhair', false); return; }
  const r = Math.max(0, me.hp / me.maxHp);
  $('hpFill').style.width = (r * 100) + '%'; $('hp').classList.toggle('low', r < .3);
  if (gun) {
    const key = gun.type + gun.ammo;
    if (key !== G.wboxKey) {
      if (G.wboxKey && G.wboxKey.startsWith(gun.type) && +G.wboxKey.slice(gun.type.length) > gun.ammo && (GUNS[gun.type].ammo <= 12 || gun.ammo % 6 === 0)) ejectRound(gun.type);
      G.wboxKey = key;
      $('wbox').innerHTML = `<div class="wico">${gunIcon(gun.type)}</div><div><b>${GUNS[gun.type].name}</b><div class="ammo">${GUNS[gun.type].ammo > 12 ? `<span class="abar"><i style="width:${gun.ammo / GUNS[gun.type].ammo * 100}%"></i></span> ${gun.ammo}` : Array.from({ length: GUNS[gun.type].ammo }, (_, i) => roundIcon(gun.type, i >= gun.ammo)).join('')}</div>` +
        `<small><kbd>Space</kbd>/right-click aim${G.mode === 'solo' ? ' (bullet time)' : ''} · ${GUNS[gun.type].auto ? 'hold click to fire' : 'click fire'} · <kbd>F</kbd> quick shot · <kbd>V</kbd> cockpit view to aim first-person</small></div>`;
    }
  } else G.wboxKey = '';
  // the white gun icon, its rounds curving round it, by the co-driver as he leans out
  const lean = me.lean || 0, fpg = G.fpMode === 'gun' || !!G.fpAim;
  show('gunui', !!gun && lean > .3);
  if (gun && lean > .3) {
    const el = $('gunui');
    let sx, sy;
    if (fpg) { sx = innerWidth * .78; sy = innerHeight * .74; }
    else { const P = Weap.gunPos(me), q = M4.xform(G.VP, P[0], P[1] + 1.1, P[2]); sx = (q[0] + 1) / 2 * innerWidth; sy = (1 - q[1]) / 2 * innerHeight; }
    el.style.left = Math.max(90, Math.min(innerWidth - 90, sx)) + 'px'; el.style.top = Math.max(80, Math.min(innerHeight - 60, sy)) + 'px';
    el.style.opacity = Math.min(1, (lean - .3) * 3);
    const key = gun.type + gun.ammo;
    if (key !== G.gunuiKey) { G.gunuiKey = key; el.innerHTML = bulletsArc(gun.type, gun.ammo); }
  }
  const xh = $('xhair'), xon = !!gun && me.aiming && (!!G.mouse || fpg);
  show('xhair', xon);
  if (xon) {
    if (G.xhType !== gun.type) { G.xhType = gun.type; xh.innerHTML = crosshairSvg(gun.type); }
    const [x, y] = fpg || !G.mouse ? [innerWidth / 2, innerHeight / 2] : G.mouse;
    xh.style.left = x + 'px'; xh.style.top = y + 'px';
    const m = $('btMeter'); if (m) { m.style.strokeDashoffset = (1 - (G.btE ?? 1)) * 213.6; m.style.opacity = G.mode === 'solo' ? 1 : 0; }
  }
  show('scope', xon && fpg && gun.type === 'sniper');
  show('fpvig', G.fpMode === 'car');
}
// a spent round pops out of the arc and tumbles away
function ejectRound(type) {
  const ui = $('gunui'), r = ui.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'eject'; d.innerHTML = roundIcon(type);
  d.style.left = (r.left + r.width * .7) + 'px'; d.style.top = (r.top + 20) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 900);
}

// ---- network car states ----
function sendStates(dt) {
  if (G.mode === 'solo') return;
  G.sendT -= dt;
  if (G.sendT > 0) return;
  G.sendT = Net.kind === 'mqtt' ? 1 / 20 : 1 / 30;
  const r = v => Math.round(v * 100) / 100, a = [];
  for (const c of G.cars) {
    if (!c.local || !c.alive) continue;
    const f = (c.pop ? c.pop.reduce((m, v, i) => m | (v ? 1 << i : 0), 0) : 0) | (c.aiming ? 16 : 0) | (c.fireT > 0 ? 32 : 0) | (c.koT > 0 ? 64 : 0) | (c.cokoT > 0 ? 128 : 0) | (c.flashT > 0 ? 256 : 0) | (c.stunT > 0 ? 512 : 0) | (c.netT > 0 ? 1024 : 0) | (c.splatT > 0 ? 2048 : 0) | (c.frzT > 0 ? 4096 : 0);
    a.push({ id: c.id, ts: Math.round(performance.now()), p: c.pos.map(r), q: c.q.map(v => Math.round(v * 1e4) / 1e4), v: c.vel.map(r), st: r(c.steer), th: c.throttle, c: c.comp.map(r), b: c.boostT > 0 ? 1 : 0,
      h: Math.round(c.hp), f, ap: c.aiming && c.aimPt ? c.aimPt.map(r) : 0, am: c.gun ? c.gun.ammo : 0, pt: c.parts, dm: c.dmg || 0, wo: c.wOff ?? -1, ds: Math.round(G.world.distAt(c.x, c.z) * 10) / 10 });
  }
  if (a.length) Net.share({ t: 'sts', a });
}
function onStates(m) { if (Array.isArray(m.a)) for (const s of m.a) if (s && typeof s.id === 'number') onState(s); }
function onState(m) {
  const car = G.cars[m.id];
  if (!car || car.local || !(G.phase === 'race' || G.phase === 'countdown')) return;
  const now = performance.now() / 1000;
  car.net = { ...m, at: now };
  if (!car.netInit) { car.pos = m.p.slice(); car.q = m.q.slice(); car.netInit = true; car.netBuf = []; car.netOff = null; }
  // a little buffer of timestamped snapshots: we play them back a fixed moment behind, so uneven arrival times don't show
  if (typeof m.ts === 'number') {
    const st = m.ts / 1000, off = now - st;
    car.netOff = car.netOff == null ? off : Math.min(car.netOff + .002, off);   // the quickest delivery we've seen (drifting up slowly, in case the clocks drift)
    const B = car.netBuf || (car.netBuf = []);
    if (!B.length || st > B[B.length - 1].t) {
      const P = B[B.length - 1], e = { t: st, p: m.p, q: m.q, v: m.v, w: [0, 0, 0] };
      if (P && st - P.t < .5) { e.w = angVel(P.q, m.q, st - P.t); if (P.w) e.w = e.w.map((v, i) => (v + P.w[i]) / 2); }   // how fast it's turning, so we can turn it on in the gaps
      B.push(e); if (B.length > 20) B.shift(); }
  }
}
// quaternion helpers for turning remote cars smoothly between snapshots ([x, y, z, w])
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function angVel(qa, qb, dt) {   // world-space spin (rad/s) that takes qa to qb in dt
  let d = qMul(qb, [-qa[0], -qa[1], -qa[2], qa[3]]); if (d[3] < 0) d = d.map(v => -v);
  const s = Math.hypot(d[0], d[1], d[2]); if (s < 1e-6 || dt <= 0) return [0, 0, 0];
  const ang = 2 * Math.atan2(s, d[3]) / dt, lim = Math.min(ang, 9);
  return [d[0] / s * lim, d[1] / s * lim, d[2] / s * lim];
}
function qSpin(q, w, t) {   // q turned on by spin w for t seconds
  const a = Math.hypot(w[0], w[1], w[2]) * t; if (a < 1e-6) return q;
  const s = Math.sin(a / 2) / (a / t), r = qMul([w[0] * s, w[1] * s, w[2] * s, Math.cos(a / 2)], q), l = Math.hypot(...r);
  return r.map(v => v / l);
}
const NET_DELAY = .11;   // how far behind the newest snapshot we show other players (smoothness vs. a tiny delay)
function netSample(car) {
  const B = car.netBuf; if (!B || !B.length || car.netOff == null) return null;
  const rt = performance.now() / 1000 - car.netOff - NET_DELAY;
  if (rt <= B[0].t) return { p: B[0].p, q: B[0].q };
  for (let i = B.length - 1; i > 0; i--) if (B[i - 1].t <= rt && rt <= B[i].t) {
    const a = B[i - 1], b = B[i], u = (rt - a.t) / Math.max(1e-4, b.t - a.t);
    // a cubic (Hermite) curve between the two snapshots using their velocities: smooth through corners, not zig-zag
    const dt = b.t - a.t, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const p = [0, 1, 2].map(k => h00 * a.p[k] + h10 * dt * a.v[k] + h01 * b.p[k] + h11 * dt * b.v[k]);
    let qb = b.q; if (a.q[0] * qb[0] + a.q[1] * qb[1] + a.q[2] * qb[2] + a.q[3] * qb[3] < 0) qb = qb.map(v => -v);
    const q = a.q.map((v, k) => v + (qb[k] - v) * u), l = Math.hypot(...q);
    return { p, q: q.map(v => v / l) };
  }
  const L = B[B.length - 1], ex = Math.min(.25, rt - L.t);   // ran out of snapshots: carry on along the last velocity briefly
  return { p: [L.p[0] + L.v[0] * ex, L.p[1] + L.v[1] * ex, L.p[2] + L.v[2] * ex], q: L.q };
}
function followNet(car, dt) {
  const n = car.net; if (!n) return;
  // dead reckoning: show other players where they are NOW on their own screens (their newest snapshot, carried forward by
  // its velocity for however old it is, network delay included), not where they were a moment ago. Everyone then sees the
  // same race order, and you bump into the car you can see rather than a ghost of where it used to be
  const B = car.netBuf, L = B && B.length ? B[B.length - 1] : null, oneWay = Math.min(.25, (G.rtt || 120) / 2000);
  let target, q, k;
  if (L && car.netOff != null) { const age = Math.max(0, Math.min(.45, performance.now() / 1000 - car.netOff - L.t + oneWay));
    target = [L.p[0] + L.v[0] * age, L.p[1] + L.v[1] * age - 6 * age * age * (car.comp && car.comp.some(c => c > .05) ? 0 : 1), L.p[2] + L.v[2] * age]; q = L.w ? qSpin(L.q, L.w, Math.min(age, .3)) : L.q; }
  else { const age = Math.min(.45, performance.now() / 1000 - n.at + oneWay); target = [n.p[0] + n.v[0] * age, n.p[1] + n.v[1] * age, n.p[2] + n.v[2] * age]; q = n.q; }
  // keep it moving between packets with a velocity that itself eases toward the newest one (no sudden lurches when a
  // packet says they braked or turned)...
  car.nvel = car.nvel ? car.nvel.map((v, i) => v + (n.v[i] - v) * (1 - Math.exp(-dt * 12))) : n.v.slice();
  car.pos = car.pos.map((v, i) => v + car.nvel[i] * dt);
  // ...and ease out the error: gently for small wobbles (so jitter doesn't show), firmly for big misses
  const err = v3.len(v3.sub(target, car.pos));
  if (err > 12) car.pos = target.slice();
  else { k = 1 - Math.exp(-dt * Math.min(12, 2.5 + err * 4)); car.pos = car.pos.map((v, i) => v + (target[i] - v) * k); }
  k = 1 - Math.exp(-dt * 12);
  if (q[0] * car.q[0] + q[1] * car.q[1] + q[2] * car.q[2] + q[3] * car.q[3] < 0) q = q.map(v => -v);
  const nq = car.q.map((v, i) => v + (q[i] - v) * k), l = Math.hypot(...nq);
  car.q = nq.map(v => v / l);
  car.vel = n.v.slice(); car.steer = n.st; car.throttle = n.th; car.comp = n.c.slice(); car.boostT = n.b ? .1 : 0;
  car.contact = car.comp.map(c => c > .05); car.slip = [0, 0, 0, 0];
  if (typeof n.h === 'number') car.hp = n.h;
  if (typeof n.ds === 'number') car.netDist = n.ds - speedOf(car) * Math.min(.45, performance.now() / 1000 - n.at + oneWay);   // how far they had to go on their own screen, carried forward
  if (typeof n.f === 'number') {
    car.pop = [0, 1, 2, 3].map(i => (n.f >> i) & 1); car.aiming = !!(n.f & 16); car.fireT = n.f & 32 ? .2 : 0;
    car.koT = n.f & 64 ? .3 : 0; car.cokoT = n.f & 128 ? .3 : 0; if (n.f & 256) car.flashT = .12;
    car.stunT = n.f & 512 ? .3 : 0; car.netT = n.f & 1024 ? .3 : 0; car.splatT = n.f & 2048 ? .3 : 0; car.frzT = n.f & 4096 ? .3 : 0;
  }
  if (Array.isArray(n.ap) && n.ap.length === 3 && n.ap.every(Number.isFinite)) car.aimPt = n.ap;
  if (typeof n.am === 'number' && car.gun) { car.gun.ammo = n.am; if (n.am <= 0) car.gun = null; }
  if (typeof n.pt === 'number' && n.pt > (car.parts || 0)) car.parts = n.pt;
  if (Number.isInteger(n.dm) && n.dm !== (car.dmg || 0)) { const nw = n.dm & 127 & ~(car.dmg || 0); car.dmg = n.dm & 127; for (let k = 0; k < 7; k++) if (nw & (1 << k)) Weap.partDebris(car, k); }
  if (Number.isInteger(n.wo) && n.wo >= 0 && n.wo < 4 && car.wOff !== n.wo) Weap.loseWheel(car, n.wo);
  const fwd = qrot(car.q, [0, 0, 1]), vf = v3.dot(car.vel, fwd);
  for (let i = 0; i < 4; i++) car.wspin[i] += vf * dt / PH.WR;
  car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];
}

// sounds from the world around the car you're following: ship cannons, impacts, the kraken, the motorway traffic
function worldSounds(f) {
  const W = G.world, t = G.hz, A = G.aud || (G.aud = { cat: [], hit: [], kr: [], tr: new Map() });
  const dist = (x, z) => Math.hypot(f.x - x, f.z - z);
  (W.cats || []).forEach((c, k) => {
    const sh = W.catShot(k, t), key = sh.n;
    if (A.cat[k] !== undefined && A.cat[k] !== key && c.kind === 'ship' && W.track.ship) SFX.shipBoom(dist(W.track.ship.x, W.track.ship.z));
    A.cat[k] = key;
    const hitNow = sh.u >= sh.F;
    if (hitNow && A.hit[k] === false && sh.tg && c.kind !== 'lava') SFX.impact(dist(sh.tg[0], sh.tg[2]));
    A.hit[k] = hitNow;
  });
  (W.krakens || []).forEach((kr, k) => {
    const st = W.track.krakenAt(k, t).st, was = A.kr[k];
    if (was !== undefined && st !== was) { if (st === 2) SFX.slap(dist(kr.x, kr.z)); else if (st === 4) SFX.slurp(dist(kr.x, kr.z)); }
    A.kr[k] = st;
  });
  if (W.track.traffic && W.track.traffic.length) {
    const fw = qrot(f.q, [0, 0, 1]);
    for (const v of W.trafficNow(t)) {
      if (v.x === undefined) continue;
      const d = dist(v.x, v.z), id = v.id ?? (v.s | 0) + ':' + v.lane, s = A.tr.get(id) || {};
      if (d < 14 && !s.w) { s.w = 1; SFX.whoosh(d, v.kind !== 'car'); }
      if (d > 30) s.w = 0; if (d > 90) s.h = 0;
      // a lorry or bus bearing down on you in its lane: it leans on the horn
      const ahead = (v.x - f.x) * fw[0] + (v.z - f.z) * fw[2];
      if (v.kind !== 'car' && v.kind !== 'van' && d < 55 && ahead > 8 && !s.h) { s.h = 1; SFX.lorryHorn(d); }
      A.tr.set(id, s);
    }
    if (A.tr.size > 200) A.tr.clear();
  }
}

function onFx(kind, p, car, at) {
  if (kind === 'cannon') { SFX.cannon(); puff(...at); }
  else if (kind === 'knock') { SFX.bump(); if (car === G.follow) G.shake = Math.max(G.shake, .45); }
  else if (kind === 'spring') SFX.spring();
  else if (kind === 'warp') { SFX.emp(); if (car === G.follow) { big('WARPED!<small>back you go</small>'); G.msgT = 1; } }
  else if (kind === 'drop') SFX.bump();
  else if (kind === 'crash') { if (car === G.follow || (G.eye && Math.hypot(car.x - G.eye[0], car.z - G.eye[2]) < 60)) SFX.crash(1); if (car === G.follow) G.shake = Math.max(G.shake, .6); }
  else if (kind === 'splash') { if (car === G.follow && !(car.splashS > G.hz)) { car.splashS = G.hz + .5; SFX.splash(Math.min(1, speedOf(car) / 25)); } for (let i = 0; i < 6; i++) G.particles.push({ x: car.x + (Math.random() - .5) * 2.4, y: car.y - .5, z: car.z + (Math.random() - .5) * 2.4, vx: (Math.random() - .5) * 6 + car.vel[0] * .2, vy: 3 + Math.random() * 4, vz: (Math.random() - .5) * 6 + car.vel[2] * .2, life: .7, max: .7, col: '#cfeaff', s: .35, emis: .3 }); }   // a drop target clacking down
  else if (kind === 'zap') { SFX.zap(); if (car.local) Weap.applyHit(car, { d: 10, stun: 1.6, why: 'ZAPPED' }); if (car === G.follow) G.shake = Math.max(G.shake, .3); }
  else if (kind === 'ram') { SFX.crash(1); if (car === G.follow) G.shake = Math.max(G.shake, .6); }
  else if (kind === 'barrel') { SFX.crash(.8); if (car === G.follow) G.shake = Math.max(G.shake, .4); }
  else if (kind === 'launch') { SFX.launch(); puff(car.x, car.y, car.z); if (car === G.follow) G.shake = Math.max(G.shake, .6); }
  else if (kind === 'turret') {
    const to = v3.add(car.pos, [(Math.random() - .5) * 2, (Math.random() - .3), (Math.random() - .5) * 2]);
    Weap.W.tracers.push({ a: at, b: to, life: .08, col: '#ff8a6a', w: .12 });
    if (Math.hypot(car.x - G.eye[0], car.z - G.eye[2]) < 80) SFX.gun();
    if (car.local && Math.random() < .7) Weap.applyHit(car, { d: 3.5, v: v3.mul(v3.norm(v3.sub(car.pos, at)), 1.2), why: 'TURRETED' });
  }
  else if (kind === 'tnt') { p.exploded = false; act({ c: 'tnt', piece: p.id }); }
  else if (kind === 'axe') { SFX.crash(1); if (car.local) Weap.applyHit(car, { d: 26, pop: [Math.random() * 4 | 0], daze: .6, why: 'AXED' }); if (car === G.follow) G.shake = Math.max(G.shake, .7); splatFx([car.x, car.y + .6, car.z], '#ffcf5a'); }
  else if (kind === 'roller') { SFX.crash(.9); SFX.pop(); if (car.local) Weap.applyHit(car, { d: 18, pop: [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 2), why: 'SPIKE ROLLED' }); if (car === G.follow) G.shake = Math.max(G.shake, .6); }
  else if (kind === 'hammer') { SFX.crash(1.3); if (car.local) Weap.applyHit(car, { d: 34, daze: 1, why: 'HAMMERED FLAT' }); if (car === G.follow) { G.shake = Math.max(G.shake, 1); big('FLATTENED!'); G.msgT = .8; } }
  else if (kind === 'silo') { SFX.rpg(); if (car === G.follow) feed('🚀 A missile has locked on to you!'); }
  else if (kind === 'missile') { boom(at[0], at[1], at[2], '#ff8a1f', 34); SFX.boom(); if (G.eye && Math.hypot(at[0] - G.eye[0], at[2] - G.eye[2]) < 40) G.shake = Math.max(G.shake, .5);
    for (const c of G.cars) { if (!c.local || !c.alive || c.finished) continue; const d = Math.hypot(c.x - at[0], c.y - at[1], c.z - at[2]); if (d < 6) { const k = 1 - d / 6, n = v3.norm([c.x - at[0], 0, c.z - at[2]]); Weap.applyHit(c, { d: 12 + 22 * k, v: [n[0] * 14 * k, 9 + 6 * k, n[2] * 14 * k], spin: 2, daze: .6, why: 'MISSILED' }); } } }
  else if (kind === 'crumble') act({ c: 'crumble', piece: p.id });
  else if (kind === 'train') { SFX.crash(1.3); SFX.horn(4); if (car.local) Weap.applyHit(car, { d: 38, daze: 1.2, why: 'HIT BY A TRAIN' }); if (car === G.follow) G.shake = Math.max(G.shake, .9); }
  else if (kind === 'curtain') { SFX.splat(); if (car.local && car.human) car.splatT = Math.max(car.splatT || 0, .9); if (car === G.follow) G.shake = Math.max(G.shake, .35); }
  else if (kind === 'flipper') { SFX.bump(); SFX.spring(); if (car === G.follow) G.shake = Math.max(G.shake, .4); }
  else if (kind === 'bumper') { SFX.boing(); SFX.spring(); if (SFX.ding) SFX.ding(); if (car === G.follow) G.shake = Math.max(G.shake, .45); }
  else if (kind === 'ball') { SFX.crash ? SFX.crash(.7) : SFX.bump(); SFX.bump(); if (car === G.follow) G.shake = Math.max(G.shake, .8); }
  else if (kind === 'log') { SFX.crash(1.1); SFX.thud && SFX.thud(); if (car.local) Weap.applyHit(car, { d: 9, daze: .7, why: 'LOGGED' }); if (car === G.follow) G.shake = Math.max(G.shake, .7); }
  else if (kind === 'dozer') { SFX.crash(.8); if (car.local) Weap.applyHit(car, { d: 7, why: 'BULLDOZED' }); if (car === G.follow) G.shake = Math.max(G.shake, .5); }
  else if (kind === 'twister') { SFX.launch(); if (car.local) Weap.applyHit(car, { d: 8, daze: 1.2, why: 'TWISTED' }); }
  else if (kind === 'grab') { SFX.claw(); if (car === G.follow) { G.shake = Math.max(G.shake, .35); feed('🦾 The claw has got you!'); } }
  else if (kind === 'fling') { SFX.launch(); if (car === G.follow) G.shake = Math.max(G.shake, .5); }
  else if (kind === 'paintShot') { SFX.splat(); }
  else if (kind === 'paintMiss') { splatFx(at, '#ff3bd4'); }
  else if (kind === 'paintHit') {
    splatFx([car.x, car.y + 1, car.z], '#ff3bd4'); SFX.splat();
    if (car.local) { car.splatT = 4.5; Weap.applyHit(car, { d: 4, daze: car.human ? .6 : 1.6, why: 'PAINTED' }); }
    if (car === G.follow) showSplat();
  }
}
function splatFx(P, col) {
  for (let k = 0; k < 22; k++) G.particles.push({ x: P[0], y: P[1], z: P[2], vx: (Math.random() - .5) * 12, vy: Math.random() * 7, vz: (Math.random() - .5) * 12, life: .7, max: .7, col, s: .35 + Math.random() * .3 });
}
// paint all over your windscreen: big blobs that slowly get wiped away
function showSplat() {
  const el = $('splat'); if (!el) return;
  const cols = ['#ff3bd4', '#e021b8', '#ff6ae0'];
  el.innerHTML = Array.from({ length: 9 }, (_, i) => {
    const x = 8 + Math.random() * 84, y = 10 + Math.random() * 70, r = 14 + Math.random() * 18, c = cols[i % 3];
    return `<i style="left:${x}%;top:${y}%;width:${r}vmin;height:${r * (.7 + Math.random() * .5)}vmin;background:${c};transform:translate(-50%,-50%) rotate(${Math.random() * 180}deg)"></i>`;
  }).join('');
  el.className = ''; void el.offsetWidth; el.className = 'on';
}
function explodeTnt(p) {
  p.exploded = true; p.done = true;
  const y = p.by + 2;
  boom(p.x, y, p.z, '#ff3b1f', 90); SFX.boom(); G.shake = Math.max(G.shake, .9);
  for (const c of G.cars) {
    if (!c.alive || c.finished || c.remote) continue;
    const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < 18) {
      const k = 1 - d / 18;
      Weap.applyHit(c, { d: d < 5.5 ? 75 : 40 * k, v: [dx / d * 30 * k, 16 * k + 4, dz / d * 30 * k], spin: 8 * k, fire: d < 8 ? 3 : 0, why: 'BLOWN UP' });
    }
  }
  if (authority()) for (const q of G.world.pieces) if (q.type === 'tnt' && !q.exploded && !q.done && Math.hypot(q.x - p.x, q.z - p.z) < 14) { q.fuse = .25; }
}

function carEffects(dt) {
  for (const car of G.cars) {
    if (!car.alive || car.remote) continue;
    car.popT = Math.max(0, (car.popT || 0) - dt);   // flame pops from the exhaust when you lift off at speed
    if (car.exhaust === 'flames') { const th = car.throttle || 0; if ((car.lastTh || 0) > .5 && th <= 0 && speedOf(car) > 12) { car.popT = .25; if (car === G.follow) SFX.backfire(); } car.lastTh = th; }
    for (let i = 0; i < 4; i++) {
      const p = car.cpt[i];
      if (!car.contact[i] || !car.slip[i] || !p) { car.lastMark[i] = null; continue; }
      const l = car.lastMark[i];
      if (!l) { car.lastMark[i] = p; continue; }
      const d = Math.hypot(p[0] - l[0], p[2] - l[2]);
      if (d > .7) {
        G.skids.push({ x: (p[0] + l[0]) / 2, y: (p[1] + l[1]) / 2 + .05, z: (p[2] + l[2]) / 2, yaw: Math.atan2(-(p[2] - l[2]), p[0] - l[0]), len: d, a: car.slip[i] });
        car.lastMark[i] = p;
        if (Math.random() < .35) G.particles.push({ x: p[0], y: p[1] + .4, z: p[2], vx: (Math.random() - .5) * 2, vy: .8 + Math.random() * 1.2, vz: (Math.random() - .5) * 2, life: .8, max: .8, col: SMOKE_COL[car.smoke] || '#cfd3d8', s: .6, g: -1, grow: 2.2 });
      }
    }
    if (G.skids.length > 450) G.skids.splice(0, G.skids.length - 450);
    if (car.hit > 9) {
      for (let k = 0; k < 6; k++) G.particles.push({ x: car.x, y: car.y, z: car.z, vx: (Math.random() - .5) * 12, vy: Math.random() * 8, vz: (Math.random() - .5) * 12, life: .35, max: .35, col: '#ffcf5a', s: .2, emis: 1 });
      if (car === G.follow) { SFX.crash(Math.min(1.3, car.hit / 20)); G.shake = Math.max(G.shake, Math.min(.5, car.hit / 40)); }
      car.hit = 0;
    }
    if (car.bumped) { car.bumped = false; SFX.bump(); }
  }
}

function kill(car, why, by) {
  car.alive = false; car.dead = why; car.aiming = false;
  const killer = by !== undefined && by >= 0 && by !== car.id ? G.cars[by] : null;
  if (why === 'FELL OFF') SFX.fall();
  else if (why !== 'OUT OF TIME') { boom(car.x, car.y + 1, car.z, car.color, 50); SFX.boom(); G.shake = Math.max(G.shake, car === G.follow ? .8 : .25); throwCrew(car); }
  if (car.st) car.st.deaths++;
  if (G.phase === 'race' && why !== 'OUT OF TIME') {
    highlight((killer ? 7 : why === 'FELL OFF' ? 3 : 5) + (car.human || (killer && killer.human) ? 2 : 0) + Math.random(),
      killer ? `💥 ${killer.name} wrecked ${car.name}` : `💀 ${car.name}: ${why.toLowerCase()}`, car, G.raceT, why === 'FELL OFF' ? 'fall' : 'boom');
    if (G.mode === 'solo' && (car.human || (killer && killer.human))) G.slowT = car.human ? 1.1 : .7;   // a beat of slow motion on your big moments
  }
  if (killer) {
    if (killer.st) killer.st.kills++;
    const me = human(), rev = killer === me && G.nemesis === car.id;
    feed(`${dot(killer.color)} ${esc(killer.name)} 💥 wrecked ${dot(car.color)} ${esc(car.name)}${rev ? ' 😤 REVENGE!' : ''}`);
    if (killer.human) { G.stats.kills++; earn(20, 'wreck'); }
    if (rev) { G.nemesis = null; if (killer.st) killer.st.revenge++; earn(25, 'for revenge!'); big('😤 REVENGE!'); G.msgT = 1.4; }
    if (me && car === me) { G.nemesis = killer.id; feed(`😈 ${dot(killer.color)} ${esc(killer.name)} is your nemesis now. Get them back!`); }
    if (!killer.human && Math.random() < .5) emote(killer, 0, true);   // the bots gloat...
    if (!car.human && Math.random() < .4) emote(car, 1, true);         // ...and sulk
  }
  if (car.human) { big(`WRECKED<small>${killer ? 'by ' + esc(killer.name) + ' · ' : ''}${why}</small>`); G.msgT = 2.2; }
}
function earn(n, why) { n = Math.round(n); if (n <= 0) return; G.stats.coins = (G.stats.coins || 0) + n; Shop.add(n); if (why) feed(`💰 +${n} ${why}`); SFX.coin(); }
function finish(car, time) {
  car.finished = true; car.finishT = time;
  G.finishers.push(car);
  G.finishers.sort((a, b) => a.finishT - b.finishT);   // ordered by race time, not by when the message got here: every screen agrees on who won
  { const k = G.finishers.indexOf(car), o = G.finishers[k - 1] || G.finishers[k + 1]; if (o && Math.abs(o.finishT - time) < .6) highlight(9, `📸 Photo finish! ${car.name} vs ${o.name}`, car, time - 1.2, 'finish'); }
  fireworks(G.finishers.length === 1 ? 7 : 3);   // a salvo over the finish line (a big one for the winner)
  if (car.human) { SFX.cheer(); big(`FINISHED!<small>${ordinal(G.finishers.length)} place · ${time.toFixed(1)}s</small>`); G.msgT = 2.5; SFX.finish(); earn(25 + [20, 10, 5, 0][G.finishers.length - 1], 'finished'); }
  else SFX.tick();
}
function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); }

function renderStandings() {
  const key = c => c.finished ? -1e4 + G.finishers.indexOf(c) : c.alive ? (c.remote && c.netDist != null ? c.netDist : G.world.distAt(c.x, c.z)) : 1e6;   // other players: where they are on their own screens
  const rank = G.cars.slice().sort((a, b) => key(a) - key(b));
  $('standings').innerHTML = rank.map(c => `<div class="r ${!c.alive ? 'out' : ''}">${dot(c.color)}${esc(c.name)}<span class="st">${
    c.finished ? '🏁 ' + ordinal(G.finishers.indexOf(c) + 1) : !c.alive ? (c.dead === 'OUT OF TIME' ? '⏱' : '💀') : c.score + ' pts'}</span></div>`).join('');
  const left = G.phase === 'countdown' ? RACE_TIME : Math.max(0, RACE_TIME - G.raceT);
  $('clock').textContent = left.toFixed(1);
  $('clock').style.color = left < 10 ? '#ff5566' : '#fff';
  $('roundtag').textContent = 'ROUND ' + G.round + ' · FIRST TO ' + G.target + (G.mode !== 'solo' ? ' · ONLINE ' + (G.code || '') : '');
}
function setHud(on) { ['standings', 'clock', 'roundtag', 'keys'].forEach(id => show(id, on)); show('speed', on && !!human()); if (!on) { big(''); show('hp', false); show('wbox', false); show('gunui', false); show('xhair', false); } }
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
  const me = human();
  if (me) { const d = Math.floor(G.stats.dmg / 8); if (d) earn(d, ''); G.stats.dmg = 0; earn(me.alive || me.finished ? 5 : 2, ''); }
  $('resNote').innerHTML = esc(note) + (me ? `<br><span class="coins" style="font-size:15px">💰 ${Shop.data.coins} coins (+${G.stats.coins || 0} this match)</span>` : '');
  $('resCont').textContent = G.mode === 'client' ? 'Waiting for the host…' : G.mode === 'host' ? 'Next round starts in a few seconds (or press Space)' : 'Click or press Space to carry on';
  $('resRows').innerHTML = G.cars.slice().sort((a, b) => b.score - a.score).map(c => {
    const g = gained.get(c), status = fin.includes(c) ? '🏁 ' + ordinal(fin.indexOf(c) + 1) : '💀 ' + (c.dead || 'out').toLowerCase();
    return `<div class="sr"><div>${dot(c.color)} ${esc(c.name)}</div>
      <div class="bar"><i data-w="${Math.min(100, c.score / G.target * 100)}" style="width:${Math.min(100, before.get(c) / G.target * 100)}%;background:${c.color}"></i>
      <b>${status}${g.length ? ' · ' + g.map(x => x[0] + ' +' + x[1]).join(' ') : ''}</b></div><div class="pts">${c.score}</div></div>`;
  }).join('');
  G.replayHold = 0;
  if (!startReplay()) show('results', true);
  else G.replayHold = (G.replay.t1 - G.replay.t0) / REPLAY_SPEED;
  setTimeout(() => document.querySelectorAll('#resRows i').forEach(i => i.style.width = i.dataset.w + '%'), 120);
}
// ---------------- the best-moment replay ----------------
// during the race every wreck, big jump and close finish is scored; the best one is played back in slow motion
// from a film camera before the round's results come up (Space or a click skips it)
function highlight(score, label, car, t, kind) {
  if (G.phase !== 'race' || !G.rec) return;
  if (!G.hl || score > G.hl.score) G.hl = { score, label, car: car.id, t, kind };
}
const REPLAY_LEN = 3.6, REPLAY_SPEED = .65;
function startReplay() {
  const h = G.hl, F = G.rec && G.rec.f;
  if (!h || !F || F.length < 20) return false;
  const t0 = Math.max(F[0].t, h.t - 2.2), t1 = Math.min(F[F.length - 1].t, t0 + REPLAY_LEN);
  if (t1 - t0 < 1.5) return false;
  G.replay = { t: t0, t0, t1, h, save: G.cars.map(c => ({ pos: c.pos.slice(), q: c.q.slice(), alive: c.alive, steer: c.steer })), boomed: false, yaw: Math.random() * 6.28 };
  let el = $('replayTag');
  if (!el) { el = document.createElement('div'); el.id = 'replayTag'; el.style.cssText = 'position:fixed;top:calc(9vh + 12px);left:50%;transform:translateX(-50%);z-index:55;padding:10px 20px;border-radius:14px;background:rgba(10,14,30,.78);color:#fff;font:800 20px Rubik,sans-serif;text-align:center;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.35)'; document.body.appendChild(el); }
  let lb = $('letterbox');
  if (!lb) { lb = document.createElement('div'); lb.id = 'letterbox'; lb.style.cssText = 'position:fixed;inset:0;z-index:54;pointer-events:none;box-shadow:inset 0 9vh 0 #000,inset 0 -9vh 0 #000;transition:opacity .4s'; document.body.appendChild(lb); }
  lb.style.display = 'block';
  el.innerHTML = `<span style="color:#ff4d5e">● REPLAY</span> &nbsp;${esc(h.label)}<div style="font:600 12px Rubik,sans-serif;opacity:.7;margin-top:3px">Space or click to skip</div>`;
  el.style.display = 'block';
  return true;
}
function stepReplay(dt) {
  const R = G.replay; if (!R) return;
  R.t += dt * REPLAY_SPEED;
  if (R.t >= R.t1) { endReplay(); return; }
  const F = G.rec.f; let i = 0, lo = 0, hi = F.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (F[mid].t <= R.t) lo = mid; else hi = mid - 1; } i = lo;
  const A = F[i], B = F[Math.min(F.length - 1, i + 1)], k = B.t > A.t ? Math.max(0, Math.min(1, (R.t - A.t) / (B.t - A.t))) : 0;
  G.cars.forEach((c, j) => { const a = A.c[j], b = B.c[j]; if (!a || !b) return;
    c.pos = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; c.x = c.pos[0]; c.y = c.pos[1]; c.z = c.pos[2];
    const d = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6], s = d < 0 ? -1 : 1, q = [0, 1, 2, 3].map(n => a[3 + n] + (b[3 + n] * s - a[3 + n]) * k), l = Math.hypot(...q) || 1;
    c.q = q.map(v => v / l); c.alive = !!a[7]; c.steer = a[8]; });
  const fc = G.cars[R.h.car];
  if (!R.boomed && R.t >= R.h.t && R.h.kind === 'boom' && fc) { R.boomed = true; const r = G.rec.f[i].c[R.h.car]; boom(r[0], r[1] + 1, r[2], fc.color, 50); SFX.boom(); G.shake = .5; }
}
function endReplay(silent) {
  const R = G.replay; G.replay = null;
  const el = $('replayTag'); if (el) el.style.display = 'none';
  const lb = $('letterbox'); if (lb) lb.style.display = 'none';
  if (!R) return;
  G.cars.forEach((c, j) => { const s = R.save[j]; if (!s) return; c.pos = s.pos; c.q = s.q; c.alive = s.alive; c.steer = s.steer; c.x = c.pos[0]; c.y = c.pos[1]; c.z = c.pos[2]; });
  if (!silent && G.phase === 'results') show('results', true);
}
function continueFromResults() {
  if (G.replay) { endReplay(); G.phaseT = Math.max(G.phaseT, .6); return; }   // first press: skip the replay
  if (G.phase !== 'results' || G.phaseT < .6 || !authority() || G.contSent) return;
  G.contSent = true; setTimeout(() => G.contSent = false, 500);
  const top = G.cars.slice().sort((a, b) => b.score - a.score);
  if (top[0].score >= G.target && (!top[1] || top[1].score < top[0].score)) return act({ c: 'win', car: top[0].id });
  nextDraft();
}
function goWin(car) {
  G.phase = 'win';
  show('results', false);
  $('winName').textContent = car.human ? 'YOU WIN!' : car.name;
  $('winName').style.color = car.color;
  $('winRows').innerHTML = G.cars.slice().sort((a, b) => b.score - a.score).map(c =>
    `<div class="sr"><div>${dot(c.color)} ${esc(c.name)}</div><div class="bar"><i style="width:${Math.min(100, c.score / G.target * 100)}%;background:${c.color}"></i></div><div class="pts">${c.score}</div></div>`).join('');
  $('winAwards').innerHTML = awards();
  show('againBtn', G.mode === 'solo');
  show('win', true);
  SFX.finish();
  if (car.human) earn(100, 'for winning the match!'); else if (human()) earn(15, 'for taking part');
}
// the fun stats at the end of a match: who wrecked the most, who got wrecked the most, the biggest air...
function awards() {
  const cs = G.cars.filter(c => c.st), A = [];
  const best = (f, min) => { let b = null; for (const c of cs) if (f(c) >= min && (!b || f(c) > f(b))) b = c; return b; };
  const add = (ic, title, c, val) => { if (c) A.push(`<div class="award"><span class="aic">${ic}</span><b>${title}</b><span>${dot(c.color)} ${esc(c.name)}</span><em>${val}</em></div>`); };
  let c;
  c = best(x => x.st.kills, 1); add('💥', 'Demolition Expert', c, c && c.st.kills + ' wrecks');
  c = best(x => x.st.deaths, 1); add('💀', 'Professional Crash Dummy', c, c && c.st.deaths + ' times wrecked');
  c = best(x => x.st.air, 1.2); add('🦅', 'Biggest Air', c, c && c.st.air.toFixed(1) + ' s off the ground');
  c = best(x => x.st.top, 10); add('🚀', 'Speed Demon', c, c && Math.round(c.st.top * 3.6) + ' km/h');
  c = best(x => x.st.dmg, 30); add('🔫', 'Trigger Happy', c, c && Math.round(c.st.dmg) + ' damage dealt');
  c = best(x => x.st.traps, 2); add('🪤', 'Trap Master', c, c && c.st.traps + ' traps placed');
  c = best(x => x.st.revenge, 1); add('😤', 'Served Cold', c, c && c.st.revenge + ' revenge wrecks');
  return A.length ? '<div class="awards">' + A.join('') + '</div>' : '';
}
// emotes: a big emoji over your car for everyone to see (keys 1-4), plus the horn (H) heard by everyone nearby
const EMOJI = ['😂', '😡', '👋', '🔥', '😱', '🤡'];
function emote(car, e, quiet) {
  if (!car || !car.alive) return;
  car.emo = { e: EMOJI[e % EMOJI.length], t: performance.now() / 1000 };
  if (!quiet || car === G.follow) SFX.emote(e);
  else if (G.eye) SFX.far(Math.hypot(car.x - G.eye[0], car.z - G.eye[2]), () => {});
}
function sendEmote(e) {
  const me = human(); if (!me || !me.alive) return;
  if ((me.emoT || 0) > performance.now() / 1000) return; me.emoT = performance.now() / 1000 + .8;
  emote(me, e); if (G.mode !== 'solo') Net.share({ t: 'emo', id: me.id, e });
}
function sendHorn() {
  const me = human(); if (!me) return;
  SFX.horn(me.style); if (G.mode !== 'solo') Net.share({ t: 'emo', id: me.id, h: 1 });
}
function onEmote(m) {
  const car = G.cars[m.id]; if (!car || car.local) return;
  if (m.h) { const d = G.eye ? Math.hypot(car.x - G.eye[0], car.z - G.eye[2]) : 0; if (d < 160) SFX.horn(car.style); return; }
  if (Number.isInteger(m.e)) emote(car, m.e, true);
}
function toMenu() {
  if (G.mode === 'client') try { sessionStorage.removeItem('rw-pid'); } catch (e) { /* ignore */ }   // left on purpose: no auto-rejoin
  if (G.mode !== 'solo') { Net.close(); G.mode = 'solo'; G.myId = 'me'; }
  endReplay(true); G.phase = 'menu'; netWarn('');
  ['draft', 'results', 'win', 'placebar', 'tip', 'online', 'garage'].forEach(id => show(id, false));
  G.ts = 1;
  Weap.reset(); Rags.list = []; updateHud(); Shop.updateCoins();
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
    G.lobby = [{ id, name: myName(), cos: Shop.cos() }];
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
    let pid = null; try { const s = JSON.parse(sessionStorage.getItem('rw-pid') || 'null'); if (s && s.code === code && Date.now() - s.t < 3 * 3600e3) pid = s.id; } catch (e) { /* ignore */ }
    const id = await Net.join(code, { onMsg: clientOnMsg, onLeave: () => { if (G.mode === 'client') { toMenu(); feed('The host left the game.'); } },
      onBack: () => { if (G.mode === 'client') { netWarn(''); Net.send({ t: 'hello', name: myName(), cos: Shop.cos(), build: window.BUILD, back: 1, inGame: G.phase !== 'menu' }); } },
      onDrop: () => { if (G.mode === 'client') netWarn('📶 Connection lost, reconnecting…'); } }, pid);
    try { sessionStorage.setItem('rw-pid', JSON.stringify({ code, id, t: Date.now() })); } catch (e) { /* ignore */ }
    G.mode = 'client'; G.myId = id; G.code = code; G.pings = []; G.clockOff = null;
    Net.send({ t: 'hello', name: myName(), cos: Shop.cos(), build: window.BUILD });
    const ping = () => { if (G.mode !== 'client') { clearInterval(piv); return; } Net.send({ t: 'ping', c: performance.now() }); try { sessionStorage.setItem('rw-pid', JSON.stringify({ code, id, t: Date.now() })); } catch (e) { /* ignore */ } };
    const piv = setInterval(ping, 1500); ping(); setTimeout(ping, 300); setTimeout(ping, 700);
    show('onButtons', false); show('lobbyBox', true); show('startOnline', false); show('hostOpts', false);
    $('roomCode').textContent = code;
    onlineStatus('Joined! Waiting for the host to start…');
  } catch (e) { try { sessionStorage.removeItem('rw-pid'); } catch (x) { /* ignore */ } G.mode = 'solo'; G.myId = 'me'; Net.close(); onlineStatus(e.message || 'Could not join.', true); }
}
function lobbyMsg() { return { t: 'lobby', players: G.lobby, map: G.mapIdx, target: G.target, skill: G.skill, bots: !!G.bots }; }
function hostLobbyChanged() { if (G.mode === 'host' && G.phase === 'menu') { renderLobby(); Net.broadcast(lobbyMsg()); } }
function renderLobby(info) {
  const L = info ? info.players : G.lobby, map = info ? info.map : G.mapIdx, tgt = info ? info.target : G.target, bots = info ? !!info.bots : !!G.bots;
  $('lobbyList').innerHTML = [0, 1, 2, 3].map(i => {
    const p = L[i];
    const c = p ? cleanCos(p.cos) : null;
    return `<div class="lp">${dot(COLORS[i])} ${p ? esc(p.name) + (p.id === G.myId ? ' (you)' : '') + ` <span>· ${CAR_STYLES[c.style]} ${HATS[c.hat].icon}</span>` : bots ? '<span>AI driver</span>' : '<span>Empty seat: waiting for a friend…</span>'}</div>`;
  }).join('');
  $('lobbyInfo').textContent = `${(TRACKS[map] || TRACKS[0]).name} · first to ${tgt} · ${bots ? 'AI fills empty seats' : 'no AI drivers'}`;
}
function hostOnMsg(from, m) {
  if (!m || typeof m !== 'object') return;
  (G.heard = G.heard || new Map()).set(from, performance.now());
  if (m.t === 'hello' && G.phase !== 'menu' && !m.inGame && !m.back) {   // joining a game that's already going (or back after a refresh): catch them up
    if (m.build && window.BUILD && m.build !== window.BUILD) { Net.sendTo(from, { t: 'oldver', build: window.BUILD }); return; }
    lateJoin(from, m); return;
  }
  if (from !== G.myId && !(G.pendSeat && G.pendSeat.has(from))) seen(from);
  if (m.t === 'hello') {
    if (G.phase !== 'menu' && G.cars.some(c => c.owner === from || c.was === from)) return;   // someone coming back after a blip, not a newcomer
    if (m.build && window.BUILD && m.build !== window.BUILD) { Net.sendTo(from, { t: 'oldver', build: window.BUILD }); return; }
    if (G.phase !== 'menu' || G.readyWait) { Net.sendTo(from, { t: 'busy' }); return; }
    if (G.lobby.length >= 4) { Net.sendTo(from, { t: 'full' }); return; }
    const ex = G.lobby.find(p => p.id === from);
    if (ex) ex.cos = cleanCos(m.cos); else G.lobby.push({ id: from, name: String(m.name || 'Player').slice(0, 14), cos: cleanCos(m.cos) });
    renderLobby(); Net.broadcast(lobbyMsg());
    return;
  }
  if (m.t === 'ping') { Net.sendTo(from, { t: 'pong', c: m.c, h: performance.now() }); return; }
  if (m.t === 'ready') { if (G.readyWait) G.readyWait.delete(from); return; }
  if (m.t === 'sts') { onStates(m); if (Net.kind === 'peer') Net.broadcast(m, from); return; }
  if (m.t === 'emo') { onEmote(m); if (Net.kind === 'peer') Net.broadcast(m, from); return; }
  if (m.t === 'w') { if (Array.isArray(m.e)) m.e.forEach(Weap.onEvent); if (Net.kind === 'peer') Net.broadcast(m, from); return; }
  if (m.t === 'req' && m.cmd) {
    const c = m.cmd, car = G.cars[c.car];
    const owns = car && car.owner === from;
    if ((c.c === 'pick' || c.c === 'wpick') && owns) act(c);
    else if (c.c === 'place' && owns) {
      const pl = G.placers.find(p => p.car === car);
      if (pl && !pl.done && G.phase === 'place' && !G.world.checkPlace(pl.type, c.x, c.z, c.yaw)) hostPlace(c);
    }
    else if (c.c === 'skip' && owns) act(c);
    else if ((c.c === 'dead' || c.c === 'fin') && owns) act(c);
    else if (c.c === 'tnt' || c.c === 'crumble') act(c);
  }
}
// a player's connection died (drop) or they left. A drop is usually a wifi blip or a phone/tab going to sleep for a moment,
// so a drop gets a few seconds' grace, and if they come back their car is handed straight back to them
const dropT = new Map();
function hostOnLeave(id, drop) {
  clearTimeout(dropT.get(id)); dropT.delete(id);
  const go = () => {
    dropT.delete(id); if (G.pendSeat) G.pendSeat.delete(id);
    if (G.phase === 'menu') { G.lobby = G.lobby.filter(p => p.id !== id); renderLobby(); Net.broadcast(lobbyMsg()); return; }
    const car = G.cars.find(c => c.owner === id);
    if (car) { car.was = drop ? id : null; act({ c: 'owner', car: car.id, owner: 'ai' }); }
  };
  if (drop) dropT.set(id, setTimeout(go, G.phase === 'menu' ? 20000 : 10000)); else go();
}
// someone's joined mid-game (a friend arriving late, or anyone who refreshed the page): send them the whole match so far,
// and save them a seat. They watch the rest of this race and take the wheel when the next round starts (in time for the cards)
function lateJoin(from, m) {
  const name = String(m.name || 'Player').slice(0, 14);
  G.pendSeat = G.pendSeat || new Map();
  let car = G.cars.find(c => c.owner === from) || G.cars.find(c => c.was === from)   // their own car (still waiting for them, or a bot keeping it warm)
    || G.cars.find(c => c.owner === 'ai' && c.name === name && ![...G.pendSeat.values()].includes(c.id))   // the car they had before
    || G.cars.find(c => c.owner === 'ai' && !c.was && ![...G.pendSeat.values()].includes(c.id));         // a bot's seat
  const newSeats = [...G.pendSeat.values()].filter(v => v < 0).length;
  if (!car && G.cars.length + newSeats < 4) {   // no bot to take over (a no-AI room): they get a brand new car from the next round
    G.pendSeat.set(from, -1 - newSeats); G.pendInfo = G.pendInfo || new Map(); G.pendInfo.set(from, { name, cos: cleanCos(m.cos) }); clearTimeout(dropT.get(from)); dropT.delete(from);
    Net.sendTo(from, { t: 'snap', cars: G.cars.map(c => ({ ...(c.cos || {}), name: c.name, color: c.color, owner: c.owner })), map: G.mapIdx, target: G.target, skill: G.skill,
      round: G.round, scores: G.cars.map(c => c.score || 0), guns: G.cars.map(c => c.gun ? [c.gun.type, c.gun.ammo] : null), log: G.worldLog || [], cd: G.lastCd || null, seat: -1, now: performance.now() });
    feed(`👋 ${esc(name)} is joining: they'll get their own car next round`);
    return;
  }
  if (!car) { Net.sendTo(from, { t: 'busy', full: 1 }); return; }
  if (car.owner === from) { car.was = from; act({ c: 'owner', car: car.id, owner: 'ai' }); }   // a bot keeps it going until the round's over
  clearTimeout(dropT.get(from)); dropT.delete(from);
  G.pendSeat.set(from, car.id); G.pendInfo = G.pendInfo || new Map(); G.pendInfo.set(from, { name, cos: cleanCos(m.cos) });
  Net.sendTo(from, { t: 'snap', cars: G.cars.map(c => ({ ...(c.cos || {}), name: c.name, color: c.color, owner: c.owner })), map: G.mapIdx, target: G.target, skill: G.skill,
    round: G.round, scores: G.cars.map(c => c.score || 0), guns: G.cars.map(c => c.gun ? [c.gun.type, c.gun.ammo] : null), log: G.worldLog || [], cd: G.lastCd || null, seat: car.id, now: performance.now() });
  feed(`${dot(car.color)} ${esc(name)} is joining: they'll take over ${esc(car.name)} next round`);
}
// hand out the saved seats (between rounds, just before the cards are dealt or the countdown starts)
function flushSeats() {
  if (!G.pendSeat || !G.pendSeat.size) return;
  for (const [id, ci0] of G.pendSeat) { if (performance.now() - ((G.heard && G.heard.get(id)) || 0) > 8000) continue;   // they've gone again
    const inf = G.pendInfo.get(id) || {}; let ci = ci0;
    if (ci < 0) { if (G.cars.length >= 4) continue; ci = G.cars.length; act({ c: 'addcar', spec: { ...(inf.cos || {}), name: inf.name || 'Player', color: COLORS[ci], owner: 'ai' } }); }   // a new car joins the grid
    const car = G.cars[ci]; if (car) act({ c: 'seat', car: ci, owner: id, name: inf.name, cos: inf.cos }); }
  G.pendSeat.clear();
}
function seen(id) {
  if (dropT.has(id)) { clearTimeout(dropT.get(id)); dropT.delete(id); }
  if (G.phase === 'menu' || G.mode !== 'host') return;
  const car = G.cars.find(c => c.was === id && c.owner === 'ai');
  if (car) { car.was = null; act({ c: 'owner', car: car.id, owner: id }); }
}
function clientOnMsg(from, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'lobby') { renderLobby(m); return; }
  if (m.t === 'full') { onlineStatus('That room is full.', true); Net.close(); G.mode = 'solo'; return; }
  if (m.t === 'oldver') { onlineStatus(m.build > (window.BUILD || '') ? 'Your game is out of date. Reloading the new version…' : 'The host has an older version. Ask them to refresh the page.', true); Net.close(); G.mode = 'solo'; if (m.build > (window.BUILD || '')) { sessionStorage.removeItem('rw-tried'); setTimeout(checkForUpdate, 1200); } return; }
  if (m.t === 'busy') { try { sessionStorage.removeItem('rw-pid'); } catch (e) { /* ignore */ } onlineStatus(m.full ? 'That game is full: all four cars have real drivers.' : 'That game has already started.', true); Net.close(); G.mode = 'solo'; return; }
  if (m.t === 'pong') { onPong(m); return; }
  if (m.t === 'start') { startMatch(m.cars, m.map, m.target, m.skill); Net.send({ t: 'ready' }); return; }
  if (m.t === 'snap') { if (G.phase === 'menu') loadSnap(m); return; }   // the map's built: tell the host we're good to go
  if (m.t === 'cmd') { apply(m.cmd); return; }
  if (m.t === 'own' && Array.isArray(m.o)) { if (Array.isArray(m.sp) && G.phase !== 'menu') for (let i = G.cars.length; i < Math.min(4, m.sp.length); i++) apply({ c: 'addcar', spec: m.sp[i] }); syncOwners(m.o); return; }   // (and any car that joined while we weren't listening)
  if (m.t === 'emo') { onEmote(m); return; }
  if (m.t === 'sts') onStates(m);
  if (m.t === 'w' && Array.isArray(m.e)) m.e.forEach(Weap.onEvent);
}
// joining a game that's already going: build the match as it stands, then watch until our seat comes up
function loadSnap(m) {
  startMatch(m.cars, m.map, m.target, m.skill);
  G.round = m.round || 1;
  G.cars.forEach((c, i) => { c.score = (m.scores && m.scores[i]) || 0; const g = m.guns && m.guns[i]; c.gun = g && GUNS[g[0]] ? { type: g[0], ammo: g[1] } : null; });
  for (const e of m.log || []) {
    if (e.k === 'p' && PIECES[e.type]) { const res = G.world.place(e.type, e.x, e.z, e.yaw, G.cars[e.car] || null, { id: e.id, ph: e.ph, spin: e.spin }); (G.worldLog = G.worldLog || []).push(e); void res; }
    else if (e.k === 'r') G.world.removePieces(G.world.pieces.filter(p => e.ids.includes(p.id)));
  }
  $('feed').innerHTML = '';
  if (G.clockOff == null && m.now) G.clockOff = m.now - performance.now() + (G.rtt || 100) / 2;   // (no ping answered yet: near enough)
  if (m.cd) goCountdown(m.cd.round, m.cd.order, m.cd.at);   // catch the race up to where everyone else is
  const seat = G.cars[m.seat];
  feed(`👀 You're watching this race. ${seat ? `You'll take over ${dot(seat.color)} ${esc(seat.name)}` : `You'll get your own car`} when the next round starts!`);
  if (!m.cd) big('Joining… you\'re in from the next round');
}
// the host's list of who drives which car: put right anything we missed
function syncOwners(o) {
  if (G.phase === 'menu') return;
  G.cars.forEach((car, i) => {
    if (!car || typeof o[i] !== 'string' || car.owner === o[i]) return;
    const mine = o[i] === G.myId, wasMine = car.owner === G.myId;
    car.owner = o[i]; car.ai = null; setLocality(car);
    if (mine) { netWarn(''); feed(`${dot(car.color)} You're back in control!`); }
    else if (wasMine) netWarn('📶 Your connection is struggling: a bot is driving until it settles…');
  });
}
// a banner across the top while our own connection is in trouble
function netWarn(txt) {
  let el = $('netWarn');
  if (!el) { el = document.createElement('div'); el.id = 'netWarn'; el.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:60;padding:8px 16px;border-radius:10px;background:rgba(200,40,40,.9);color:#fff;font:700 15px Rubik,sans-serif;pointer-events:none;text-align:center;max-width:90vw'; document.body.appendChild(el); }
  el.textContent = txt; el.style.display = txt ? 'block' : 'none';
}
// the garage was closed while in a room: tell the others what we're driving now
function onCosChanged() {
  if (G.mode === 'client') Net.send({ t: 'hello', name: myName(), cos: Shop.cos(), build: window.BUILD });
  if (G.mode === 'host') { const me = G.lobby.find(p => p.id === G.myId); if (me) me.cos = Shop.cos(); hostLobbyChanged(); }
}
function startOnline() {
  if (G.mode !== 'host') return;
  const names = BOTS.slice().sort(() => Math.random() - .5);
  // with "No AI", only the real players race (1 to 4 cars); otherwise bots fill the empty seats up to 4
  const spec = (G.bots ? [0, 1, 2, 3] : G.lobby.map((_, i) => i)).map(i => {
    const p = G.lobby[i];
    return p ? { name: p.name, color: COLORS[i], owner: p.id, ...cleanCos(p.cos) } : { name: names[i] + ' (AI)', color: COLORS[i], owner: 'ai', ...botCos() };
  });
  Net.broadcast({ t: 'start', cars: spec, map: G.mapIdx, target: G.target, skill: G.skill });
  // every 2 s remind everyone who's driving which car: a message lost in a wifi blip can't leave someone stuck watching a bot drive their car
  clearInterval(G.ownIv); G.ownIv = setInterval(() => { if (G.mode !== 'host') { clearInterval(G.ownIv); return; } if (G.phase === 'menu') return; Net.broadcast({ t: 'own', o: G.cars.map(c => c.owner), sp: G.cars.map(c => ({ ...(c.cos || {}), name: c.name, color: c.color, owner: c.owner })) });
    // a player who's gone completely quiet (no positions, no pings) for 9 s has gone, even if the server never told us: a bot takes their car
    // so it isn't left parked on the road, and they get it straight back the moment they're heard from again
    const now = performance.now();
    for (const c of G.cars) if (c.owner !== 'ai' && c.owner !== G.myId && !dropT.has(c.owner) && now - ((G.heard && G.heard.get(c.owner)) || G.matchT || now) > 9000) hostOnLeave(c.owner, true);
  }, 2000);
  G.matchT = performance.now();
  G.readyWait = new Set(G.lobby.filter(p => p.id !== G.myId).map(p => p.id));
  startMatch(spec, G.mapIdx, G.target, G.skill);
  // don't start the clock until everyone has finished building the map (or 25 s, so one very slow laptop can't hold everyone up for ever)
  const t0 = performance.now(), order = shuffle(spec.map((_, i) => i));
  big('Waiting for the getaway drivers…');
  const iv = setInterval(() => {
    if (G.mode !== 'host') { clearInterval(iv); return; }
    if (G.readyWait.size && performance.now() - t0 < 25000) return;
    clearInterval(iv); G.readyWait = null; big(''); act({ c: 'countdown', round: 1, order });
  }, 100);
}

// ---------------- effects ----------------
function boom(x, y, z, col, n) {
  // a proper explosion: a bright flash, a rolling fireball that cools into a dark smoke column, sparks, and chunks of the car
  G.particles.push({ x, y: y + .5, z, vx: 0, vy: 0, vz: 0, life: .18, max: .18, col: '#fff2c0', s: 4.5, g: 0, emis: 1 });
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, r = Math.random() * 1.6;
    G.particles.push({ x: x + Math.cos(a) * r, y: y + .2 + Math.random() * .6, z: z + Math.sin(a) * r, vx: Math.cos(a) * 3.5, vy: 2 + Math.random() * 4, vz: Math.sin(a) * 3.5, life: .55 + Math.random() * .45, max: 1, col: '#ff7a1a', s: 1.6 + Math.random() * 1.2, g: -2, emis: 1, fire: 2 }); }
  for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28;   // flames left licking the wreck for a moment
    G.particles.push({ x: x + Math.cos(a) * 1.2, y: y + .1, z: z + Math.sin(a) * 1.2, vx: 0, vy: .5, vz: 0, life: .9 + Math.random() * .8, max: 1.7, col: '#ff7a1a', s: .9 + Math.random() * .5, g: -.6, emis: 1, fire: 1 }); }
  for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, sp = 1 + Math.random() * 3;
    G.particles.push({ x: x + (Math.random() - .5) * 2, y: y + .5 + Math.random(), z: z + (Math.random() - .5) * 2, vx: Math.cos(a) * sp, vy: 2.5 + Math.random() * 3.5, vz: Math.sin(a) * sp, life: 1.6 + Math.random() * 1.4, max: 3, col: i % 2 ? '#2a2b2f' : '#3d3f45', s: 1.6 + Math.random() * .9, g: -.6, grow: 2.4, a: .9 }); }
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, sp = 10 + Math.random() * 18;
    G.particles.push({ x, y: y + .6, z, vx: Math.cos(a) * sp, vy: 4 + Math.random() * 12, vz: Math.sin(a) * sp, life: .4 + Math.random() * .5, max: .9, col: '#ffd27a', s: .14 + Math.random() * .1, emis: 1 }); }
  for (let i = 0; i < n * .6; i++) { const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 14;   // chunks: body colour and black bits
    G.particles.push({ x, y, z, vx: Math.cos(a) * sp, vy: 4 + Math.random() * 14, vz: Math.sin(a) * sp, life: .8 + Math.random() * 1, max: 1.8, col: Math.random() < .6 ? col : '#25272c', s: .25 + Math.random() * .5, emis: 0 }); }
}
// the colour of a flame as it ages (0 just born .. 1 gone): white-yellow, orange, red, a dull ember red
const FIRE_RAMP = ['#ffe08a', '#ffb23a', '#ff7418', '#e5431a', '#8f2010'].map(hexRGB);
function fireCol(age) {
  const f = Math.max(0, Math.min(.999, age)) * (FIRE_RAMP.length - 1), i = Math.floor(f), k = f - i, a = FIRE_RAMP[i], b = FIRE_RAMP[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
// fireworks over the finish line: rockets climb on a sparkly trail, then burst into a ball of coloured sparks that fall and fade
const FW_COLS = ['#ff3b4f', '#ffd23a', '#3ddc84', '#2f8cff', '#c77dff', '#ff8a1f', '#ffffff'];
function fireworks(n) {
  const S = G.world.track.S, q = S[S.length - 3]; if (!q) return;
  for (let i = 0; i < n; i++) { const side = (Math.random() - .5) * 2, lat = side * (q.E + 6);
    G.particles.push({ x: q.x + q.tz * lat - q.tx * (8 + Math.random() * 30), y: q.y + 1, z: q.z - q.tx * lat - q.tz * (8 + Math.random() * 30), vx: (Math.random() - .5) * 4, vy: 30 + Math.random() * 12, vz: (Math.random() - .5) * 4,
      life: .9 + Math.random() * .5 + i * .12, max: 1.6, col: '#ffe9b0', s: .35, emis: 1, g: 14, rocket: FW_COLS[(Math.random() * FW_COLS.length) | 0] }); }
  if (G.eye) for (let i = 0; i < Math.min(n, 4); i++) SFX.firework(Math.hypot(q.x - G.eye[0], q.z - G.eye[2]) * .6, i * .18);
}
function puff(x, y, z) {
  for (let i = 0; i < 10; i++) G.particles.push({ x, y, z, vx: (Math.random() - .5) * 5, vy: 2 + Math.random() * 3, vz: (Math.random() - .5) * 5, life: .8, max: .8, col: '#eef0f2', s: .8, g: -2, grow: 2.4, a: .6 });
}
function updateParticles(dt) {
  for (const p of G.particles) if (p.rocket && p.life > 0 && p.life - dt <= 0) {   // the rocket bursts
    for (let i = 0; i < 46; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u), sp = 16 + Math.random() * 4;
      G.particles.push({ x: p.x, y: p.y, z: p.z, vx: r * Math.cos(a) * sp, vy: u * sp + 2, vz: r * Math.sin(a) * sp, life: 1.3 + Math.random() * .6, max: 1.9, col: i % 9 ? p.rocket : '#ffffff', s: .7, emis: 1, g: 5, drag: 1.6 }); }
    G.particles.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, life: .25, max: .25, col: p.rocket, s: 9, g: 0, emis: 1 });   // the flash
  }
  for (const p of G.particles) if (p.rocket && Math.random() < .6) G.particles.push({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - .5), vy: -2, vz: (Math.random() - .5), life: .35, max: .35, col: '#ffcf7a', s: .18, emis: 1, g: 4 });   // its trail
  for (const p of G.particles) if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
  for (const p of G.particles) if (p.fire && p.life > 0 && p.life - dt <= 0 && Math.random() < .3 && G.particles.length < 600)   // the flame burns out into a wisp of smoke
    G.particles.push({ x: p.x, y: p.y + p.s * 1.6, z: p.z, vx: p.vx * .5, vy: 1.5 + Math.random(), vz: p.vz * .5, life: 1.6, max: 1.6, col: '#2e2f33', s: p.s * .8, g: -.5, grow: 1.6, a: .45 });
  for (const p of G.particles) { p.vy -= (p.g ?? 25) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt; if (p.grow) p.s += p.grow * dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  if (G.particles.length > 600) G.particles.splice(0, G.particles.length - 600);
}

// the garage showroom: a dark studio dome round the car, a glossy turntable with a glowing rim, and soft spotlights
function drawShowroom(c) {
  const x = c.x, y = (c.floorY ?? c.y - .87) - .01, z = c.z, t = G.clock, sc = carScale(c.style || 0) * (MODELS[c.style || 0].wz ? 1.25 : 1);
  GL.draw('sphere', M4.TRS(x, y + 3, z, t * .02, -40 * sc, 26 * sc, 40 * sc), '#0a0d15', 1, .35, 0, false);   // the dome (inside out)
  GL.draw('cyl', M4.TRS(x, y - .12, z, 0, 80 * sc, .2, 80 * sc), '#0d1018', 1, .04, GL.MAT.GLOSS);           // a glossy studio floor
  GL.draw('cyl', M4.TRS(x, y - .07, z, t * .3, 7.6 * sc, .14, 7.6 * sc), '#1f2533', 1, 0, GL.MAT.GLOSS);     // the turntable, its top exactly at the tyres
  GL.draw('cyl', M4.TRS(x, y - .06, z, 0, 7.9 * sc, .1, 7.9 * sc), '#2f8cff', 1, 1, 0, false);              // a thin glowing rim
  for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2 + t * .3; GL.draw('box', M4.TRS(x + Math.cos(a) * 3.55 * sc, y + .002, z + Math.sin(a) * 3.55 * sc, -a, .35 * sc, .01, .05), '#3a4256', 1, .2, 0, false); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + .9; GL.draw('cone', M4.TRS(x + Math.cos(a) * 6 * sc, y + 10 * sc, z + Math.sin(a) * 6 * sc, 0, 6 * sc, 10 * sc, 6 * sc), '#9fc4ff', .035, 1, 0, false); }   // spotlight beams
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; GL.draw('box', M4.TRS(x + Math.cos(a) * 15 * sc, y + 9 * sc, z + Math.sin(a) * 15 * sc, -a, .3, .3, 3.6 * sc), '#cfe2ff', 1, 1, 0, false); }   // a halo of ceiling lights
  for (let k = 0; k < 2; k++) GL.draw('cyl', M4.TRS(x, y - .015 - k * .001, z, 0, (12 + k * 6) * sc, .01, (12 + k * 6) * sc), k ? '#141a26' : '#182030', 1, .1, 0, false);   // floor rings
}

// ---------------- camera ----------------
function updateCamera(dt, aspect) {
  G.fpMode = null;
  const T = G.world.track, cx = T.w * CELL / 2, cz = T.h * CELL / 2, midY = T.midY;
  let want, focus, radius;
  if (G.phase === 'garage' && G.preview) {
    // the showroom: a low, slow orbit close in, the car framed to the right of the garage panel
    const c = G.preview, a = G.clock * .2, R = 7.6 * carScale(c.style || 0) * (MODELS[c.style || 0].wz ? 1.3 : 1), rx = Math.cos(a), rz = -Math.sin(a), off = innerWidth > 700 ? 1.5 * R / 7.6 : 0;
    want = { eye: [c.x + Math.sin(a) * R, c.y + 1.9 + Math.sin(G.clock * .13) * .4, c.z + Math.cos(a) * R], look: [c.x - rx * off, c.y + .55, c.z - rz * off], fov: 42 };
    focus = [c.x, c.y, c.z]; radius = 30;
  } else if (G.phase === 'menu' && !G.watch) {
    // the menu: a slow, low cinematic flight along the track itself, weaving side to side, looking down the road ahead
    const L = T.L || T.S[T.S.length - 1].s, s = (G.clock * 16) % Math.max(1, L - 60) + 20, p = T.sampleAt(s), q = T.sampleAt(s + 46), q2 = T.sampleAt(s + 90);
    const sw = Math.sin(G.clock * .23) * (p.E + 10), h = 11 + Math.sin(G.clock * .17) * 6;
    want = { eye: [p.x + p.tz * sw, p.y + h, p.z - p.tx * sw], look: [(q.x + q2.x) / 2, (q.y + q2.y) / 2 + 1, (q.z + q2.z) / 2], fov: 58 };
    if (G.menuT !== T) { G.menuT = T; G.cam.eye = want.eye.slice(); G.cam.look = want.look.slice(); }   // a new map: cut straight to it
    focus = [p.x, p.y, p.z]; radius = 90;
  } else if (G.phase === 'results' && G.replay && G.cars[G.replay.h.car]) {
    // the replay's film camera: low and close, swinging slowly round the car the moment's about (a wider shot for big air)
    const R = G.replay, c = G.cars[R.h.car], air = R.h.kind === 'air', a = R.yaw + (R.t - R.t0) * .35;
    const Rr = air ? 16 : 10, hgt = air ? 4 : 2.4;
    want = { eye: [c.x + Math.sin(a) * Rr, c.y + hgt, c.z + Math.cos(a) * Rr], look: [c.x, c.y + .8, c.z], fov: air ? 55 : 48 };
    if (!R.cut) { R.cut = true; G.cam.eye = want.eye.slice(); G.cam.look = want.look.slice(); }   // cut straight in
    focus = [c.x, c.y, c.z]; radius = 60;
  } else if (G.phase === 'menu' || G.phase === 'win' || G.phase === 'draft' || G.phase === 'results') {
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
    const ksz = (f.size || 1) * (f.cpz && f.cpz.length > 3 ? 1.25 : 1), dist = ((mode === 1 ? 15 : 9.5) + sp * .08) * ksz, hgt = (inT ? 3 : (mode === 1 ? 6 : 3.6) + sp * .025) * (f.size || 1);
    let eye = [f.pos[0] - sx * dist, f.pos[1] + hgt, f.pos[2] - sz * dist], look = [f.pos[0] + sx * 5, f.pos[1] + 1.2, f.pos[2] + sz * 5];
    let up = [0, 1, 0], fov = 60 + Math.min(18, sp * .38);
    G.fpMode = null;
    // a steadied copy of the car's facing for the cockpit, so the suspension doesn't shake the view
    const kf = 1 - Math.exp(-dt * 45), ku = 1 - Math.exp(-dt * 10);   // your head turns with the car; only the suspension's jiggle is smoothed out
    const fwNow = qrot(f.q, [0, 0, 1]), upNow = v3.norm(v3.add(v3.mul(qrot(f.q, [0, 1, 0]), .7), [0, .3, 0]));
    G.sFw = G.sFw && G.fpWas ? v3.norm(v3.add(G.sFw, v3.mul(v3.sub(fwNow, G.sFw), kf))) : fwNow;
    G.sUp = G.sUp && G.fpWas ? v3.norm(v3.add(G.sUp, v3.mul(v3.sub(upNow, G.sUp), ku))) : upNow;
    const aimingMe = f.human && f.gun && f.aiming && G.aimHeld;
    G.fpAim = false;
    if (mode === 2 && f.alive) {
      const st = SEATS[f.style] || SEATS[0];
      if (aimingMe && f.gun.type !== 'sniper') {          // aiming from the driver's seat: look round with the mouse, the crosshair in the middle, your co-driver fires
        const fw = G.sFw; up = G.sUp;
        eye = v3.add(f.pos, qrot(f.q, cockpitEye(f)));
        let yaw = Math.atan2(fw[0], fw[2]), pitch = -.05;
        if (document.pointerLockElement) { yaw += G.fpYaw || 0; pitch += G.fpPitch || 0; }
        else { const [mx, my] = G.mouse || [innerWidth / 2, innerHeight / 2]; yaw -= (mx / innerWidth - .5) * .7; pitch -= (my / innerHeight - .5) * .3; }   // (normally the mouse is captured and turns the view)
        look = v3.add(eye, [Math.sin(yaw) * Math.cos(pitch) * 10, Math.sin(pitch) * 10, Math.cos(yaw) * Math.cos(pitch) * 10]);
        fov = 70; G.fpMode = 'car'; G.fpAim = true;
      } else if (aimingMe) {                              // the sniper: down the co-driver's scope, with mouse-look
        const c = coSeat(f);
        eye = v3.add(f.pos, qrot(f.q, [c[0] + .45, c[1] + 1.02 * st.sc + .45, c[2] + .35]));
        let yaw, pitch;
        if (document.pointerLockElement) { yaw = Math.atan2(G.sFw[0], G.sFw[2]) + G.fpYaw; pitch = G.fpPitch + .03; }
        else { const [mx, my] = G.mouse || [innerWidth / 2, innerHeight / 2]; yaw = Math.atan2(G.sFw[0], G.sFw[2]) - (mx / innerWidth - .5) * 2.4; pitch = -(my / innerHeight - .5) * 1.1 + .03; }
        look = v3.add(eye, [Math.sin(yaw) * Math.cos(pitch) * 10, Math.sin(pitch) * 10, Math.cos(yaw) * Math.cos(pitch) * 10]);
        fov = f.gun.type === 'sniper' ? 20 : 64; G.fpMode = 'gun';
      } else {                                            // the driver's seat
        const fw = v3.mul(G.sFw, back);
        up = G.sUp;
        eye = v3.add(f.pos, qrot(f.q, cockpitEye(f)));
        look = v3.add(eye, v3.sub(v3.mul(fw, 10), v3.mul(up, .7)));
        fov = 70 + Math.min(12, sp * .22); G.fpMode = back > 0 ? 'car' : null;
        if (!(f.human && f.aiming)) { G.fpYaw = (G.fpYaw || 0) * .85; G.fpPitch = (G.fpPitch || 0) * .85; }
      }
    }
    if (mode !== 2 && f.alive) {
      // chase cam: lean the horizon a touch into hard corners, and a fine road buzz flat out
      const fast = Math.max(0, Math.min(1, (sp - 30) / 22)), onG = f.contacts >= 2;
      G.camLean = (G.camLean || 0) + ((-f.steer * .045 * Math.min(1, sp / 30)) - (G.camLean || 0)) * Math.min(1, dt * 4);
      const rx = sz, rz = -sx;     // the camera's right, flat
      up = v3.norm([rx * G.camLean, 1, rz * G.camLean]);
      if (onG && fast > 0) { const tt = G.clock * 37, bz = fast * .05; eye = [eye[0] + Math.sin(tt) * bz, eye[1] + Math.sin(tt * 1.7 + 1) * bz, eye[2] + Math.cos(tt * 1.3) * bz]; }
      fov += fast * 6;
    }
    G.speedFx = f.human && f.alive && G.phase === 'race' ? Math.max(0, Math.min(1, (sp - 34) / 20)) * (f.boostT > 0 ? 1.6 : 1) : 0;
    G.fpWas = mode === 2;
    G.fpZoom = G.fpMode === 'gun' && f.gun.type === 'sniper';
    const g = G.world.groundAt(eye[0], eye[2]); if (isFinite(g) && mode !== 2) eye[1] = Math.max(eye[1], g + 1.5);
    want = { eye, look, fov, up };
    focus = [f.pos[0] + sx * 25, f.pos[1], f.pos[2] + sz * 25]; radius = 70;
  }
  const racing = G.phase === 'race' || G.phase === 'countdown';
  if ((G.phase !== 'race' || (G.fpMode !== 'gun' && !G.fpAim)) && document.pointerLockElement) document.exitPointerLock();
  document.body.classList.toggle('fp', !!G.fpMode); document.body.classList.toggle('fpgun', G.fpMode === 'gun'); document.body.classList.toggle('scoped', G.fpMode === 'gun' && !!G.fpZoom);
  let snap = racing && (G.camMode === 2 || G.lookBack !== G.wasBack);
  G.wasBack = G.lookBack;
  if (G.camOverride) { want = { fov: 60, ...G.camOverride }; snap = true; }   // for testing
  const k = snap ? 1 : racing ? 1 - Math.exp(-dt * 12) : G.phase === 'place' || G.phase === 'garage' ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 4);
  for (let i = 0; i < 3; i++) { G.cam.eye[i] += (want.eye[i] - G.cam.eye[i]) * k; G.cam.look[i] += (want.look[i] - G.cam.look[i]) * k; }
  G.cam.up = want.up || [0, 1, 0];
  G.cam.fov += (want.fov - G.cam.fov) * k;
  G.shake = Math.max(0, G.shake - dt * 1.5);
  if (G.nukeFlash > 0 || G.nukeOn) { G.nukeFlash = Math.max(0, (G.nukeFlash || 0) - dt * .9); let el = $('nukeflash'); if (!el) { el = document.createElement('div'); el.id = 'nukeflash'; document.body.appendChild(el); } el.style.opacity = Math.min(1, G.nukeFlash * 1.2); G.nukeOn = G.nukeFlash > 0; }
  const sh = G.shake * G.shake * 1.4, e = G.cam.eye.map(v => v + (Math.random() - .5) * sh);
  const near = racing && G.camMode === 2 ? .08 : .5;
  const P = M4.persp(G.cam.fov * Math.PI / 180, aspect, near, 3000), V = M4.lookAt(e, G.cam.look, racing ? G.cam.up : [0, 1, 0]);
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
    if (!isFinite(g) && t % 4 === 0 && y <= G.world.track.baseY(x, z) - .5) return [x, z];
    if (y < G.world.track.minY - 20) return null;
  }
  return null;
}

// ---------------- drawing ----------------
function drawWorld(t) {
  G.world.draw(t, G.phase === 'place');
  if (QS.has('hitbox') || G.showHit) { // debug: show every collider near the camera as a red ghost, so invisible walls can't hide
    const e = G.camOverride ? G.camOverride.look : G.cam && G.cam.look; if (e) { const { circ, boxes } = G.world.solidsNear(e[0], e[2]);
      for (const k of circ) GL.draw('cyl', M4.TRS(k[0], (k[3] + k[4]) / 2, k[1], 0, k[2] * 2, k[4] - k[3], k[2] * 2), '#ff2030', .45, .6, 0, false);
      for (const b of boxes) GL.draw('box', M4.TRS(b.x, (b.y0 + b.y1) / 2, b.z, Math.atan2(b.sin, b.cos), b.hx * 2, b.y1 - b.y0, b.hz * 2), '#ff2030', .45, .6, 0, false); } }
  for (const p of G.world.pieces) drawPiece(p, t, 1, G.clock);
  for (const b of G.world.balls) GL.draw('sphere', M4.TRS(b.x, b.y, b.z, 0, 1.6, 1.6, 1.6), '#15171c', 1, 0, 4);
  for (const m of G.world.missiles || []) { // silo missiles: a white body, red nose, fins and a flame
    const l = Math.hypot(m.vx, m.vy, m.vz) || 1, R = M4.chain(M4.T(m.x, m.y, m.z), M4.RY(Math.atan2(m.vx, m.vz)), M4.RX(Math.PI / 2 - Math.asin(Math.max(-1, Math.min(1, m.vy / l)))));
    GL.draw('cyl', M4.mul(R, M4.S(.5, 2.2, .5)), '#eef1f5', 1, 0, 4); GL.draw('cone', M4.mul(R, M4.TRS(0, 1.45, 0, 0, .5, .7, .5)), '#e2262f', 1, .1, 4);
    for (let k = 0; k < 4; k++) GL.draw('box', M4.mul(R, M4.chain(M4.RY(k * Math.PI / 2), M4.TRS(.35, -.9, 0, 0, .5, .6, .05))), '#2a2d33', 1, 0, 4);
    GL.draw('cone', M4.mul(R, M4.TRS(0, -1.6, 0, Math.PI, .45, 1 + Math.random() * .6, .45)), '#ffb02a', .9, 1, 0, false);
    if (Math.random() < .7) G.particles.push({ x: m.x - m.vx / l, y: m.y - m.vy / l, z: m.z - m.vz / l, vx: 0, vy: .5, vz: 0, life: 1, max: 1, col: '#d8dde2', s: .5, g: -.5, grow: 2.2, a: .6 });
  }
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
// name tags over the other cars: a small pool of elements that just move about (rebuilding them every frame was slow)
const TAGS = [];
function drawTags() {
  const box = $('tags'), on = G.phase === 'race' || G.phase === 'countdown';
  let n = 0;
  if (on) for (const c of G.cars) {
    const emo = c.emo && performance.now() / 1000 - c.emo.t < 2.6 ? c.emo.e : '';
    if (!c.alive || (c === G.follow && c.human && !emo)) continue;
    const p = M4.xform(G.VP, c.x, c.y + 2.6, c.z);
    if (p[3] <= 0 || Math.abs(p[0]) > 1.1 || Math.abs(p[1]) > 1.1) continue;
    const sx = (p[0] + 1) / 2 * innerWidth, sy = (1 - p[1]) / 2 * innerHeight;
    let el = TAGS[n]; if (!el) { el = document.createElement('div'); el.className = 'tag3d'; el.style.left = '0'; el.style.top = '0'; box.appendChild(el); TAGS[n] = el; }
    const nem = G.nemesis === c.id, nm = c === G.follow && c.human ? '' : (nem ? '😈 ' : '') + c.name, label = emo && nm ? emo + ' ' + nm : emo || nm;
    if (el._t !== label) { el.textContent = label; el._t = label; el.classList.toggle('emo', !!emo); el.classList.toggle('nem', nem); }
    if (el._c !== c.color) { el.style.background = c.color; el._c = c.color; }
    el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`; el.style.display = '';
    n++;
  }
  for (let i = n; i < TAGS.length; i++) if (TAGS[i].style.display !== 'none') TAGS[i].style.display = 'none';
}

// ---------------- main loop ----------------
let last = performance.now();
function frame(nowMs) {
  const raw = (nowMs - last) / 1000, real = Math.min(.05, raw); last = nowMs;
  if (raw < .5 && (G.phase === 'race' || G.phase === 'countdown' || G.phase === 'menu')) GL.frameTime(raw, nowMs / 1000);
  for (let i = 0; i < FAST; i++) tick(real);
  if (!NORENDER) render(real);
  requestAnimationFrame(frame);
}
function tick(dt) {
  const me = human();
  G.btE = G.btE ?? 1;
  if (G.slowT > 0) G.slowT -= dt;
  { // getting hurt: a red flash round the edge of the screen, and a slow pulse when you're nearly wrecked
    const me2 = human(), racing = G.phase === 'race' && me2 && me2.alive && !me2.finished;
    if (racing && me2.hpLast != null && me2.hp < me2.hpLast - .5) G.hurt = Math.min(1, (G.hurt || 0) + (me2.hpLast - me2.hp) / 35);
    if (me2) me2.hpLast = racing ? me2.hp : null;
    G.hurt = Math.max(0, (G.hurt || 0) - dt * 1.5);
    const o = Math.min(.9, G.hurt * .85 + (racing && me2.hp < 30 ? .16 + .1 * Math.sin(G.clock * 7) : 0));
    let el = $('hurtFx'); if (!el && o > 0) { el = document.createElement('div'); el.id = 'hurtFx'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 52%,rgba(200,0,20,.55) 85%,rgba(140,0,10,.85) 100%)'; document.body.appendChild(el); }
    if (el) el.style.opacity = o.toFixed(3);
  }
  if (G.replay && G.phase !== 'results') endReplay(true);   // the game moved on (the host started the next round): stop the replay
  const drama = G.mode === 'solo' && G.phase === 'race' && G.slowT > 0;
  let slow = G.mode === 'solo' && G.phase === 'race' && me && me.alive && me.aiming && G.aimHeld && G.btE > (G.btOn ? 0 : .2);
  G.btE = Math.max(0, Math.min(1, G.btE + (slow ? -dt / 5 : dt / 9)));
  if (slow !== !!G.btOn) { G.btOn = slow; if (slow) SFX.btIn(); else if (G.phase === 'race') SFX.btOut(); }
  G.ts = (G.ts ?? 1) + ((slow ? .28 : drama ? .3 : 1) - (G.ts ?? 1)) * Math.min(1, dt * (drama ? 14 : 8));
  if (G.ts > .995) G.ts = 1;
  dt *= G.ts;
  G.clock += dt;
  if (G.phase === 'draft') updateDraft(dt);
  else if (G.phase === 'place') updatePlace(dt);
  else if (G.phase === 'countdown' || G.phase === 'race') updateRace(dt);
  else if (G.phase === 'results') {
    G.phaseT += dt;
    if (G.replay) stepReplay(dt);
    if ((QS.has('auto') && G.phaseT > 3 + (G.replayHold || 0)) || (G.mode === 'host' && G.phaseT > (G.replayHold ? 6 : 7) + (G.replayHold || 0))) continueFromResults();
  }
  if (G.phase !== 'race' && G.phase !== 'countdown') { G.world.track.time = G.clock; SFX.crowd(0, 0); }
  SFX.music(G.phase === 'race' || G.phase === 'countdown' ? 'race' : 'menu');
  updateParticles(dt);
  Weap.frame(dt); updateRags(dt, G.world);
}
// speed lines: thin streaks rushing out from the middle of the screen when you're flat out
const SPEEDLINES = [];
function drawSpeedLines(dt) {
  const cv = document.getElementById('speedfx'); if (!cv) return;
  const amt = G.camOverride || G.phase !== 'race' ? 0 : (G.speedFx || 0);
  G.slA = (G.slA || 0) + (amt - (G.slA || 0)) * Math.min(1, dt * 5);
  const W = innerWidth, H = innerHeight;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d'); c.clearRect(0, 0, W, H);
  if (G.slA < .02) { SPEEDLINES.length = 0; return; }
  while (SPEEDLINES.length < 70) SPEEDLINES.push({ a: Math.random() * 6.283, r: .25 + Math.random() * .5, v: .9 + Math.random() * 1.4, l: .05 + Math.random() * .12, w: .5 + Math.random() * 1.3 });
  const cx = W / 2, cy = H * .46, R = Math.hypot(W, H) * .55;
  c.lineCap = 'round';
  for (const p of SPEEDLINES) {
    p.r += p.v * dt * (1 + G.slA);
    if (p.r > 1.15) { p.r = .3 + Math.random() * .15; p.a = Math.random() * 6.283; }
    const ca = Math.cos(p.a), sa = Math.sin(p.a) * .8, r0 = p.r * R, r1 = (p.r + p.l * (1 + G.slA)) * R;
    const alpha = G.slA * .3 * Math.min(1, (p.r - .3) * 3);
    if (alpha <= 0) continue;
    c.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`; c.lineWidth = p.w * (1 + p.r);
    c.beginPath(); c.moveTo(cx + ca * r0, cy + sa * r0); c.lineTo(cx + ca * r1, cy + sa * r1); c.stroke();
  }
}
function render(dt) {
  const aspect = GL.resize();
  updateCamera(dt, aspect);
  drawSpeedLines(dt);
  const racing = G.phase === 'race' || G.phase === 'countdown';
  const views = [];
  const me = human(), showMirror = racing && G.mirror && me && me.alive && G.follow === me && !G.lookBack && GL.quality < 4;   // (the mirror costs a second render: it goes on slow machines)
  if (showMirror) {
    const fw = qrot(me.q, [0, 0, 1]), e = [me.pos[0] + fw[0] * .4, me.pos[1] + 1.9, me.pos[2] + fw[2] * .4];
    const look = [me.pos[0] - fw[0] * 30, me.pos[1] + .8, me.pos[2] - fw[2] * 30];
    const asp = (.28 * innerWidth) / (.13 * innerHeight);
    views.push({ vp: M4.mul(M4.mul(M4.S(-1, 1, 1), M4.persp(50 * Math.PI / 180, asp, .5, 1500)), M4.lookAt(e, look, [0, 1, 0])), cam: e, rect: [.36, .835, .28, .13], flip: true });
  }
  show('mirror', showMirror); document.body.classList.toggle('mirror', showMirror);
  const th = G.world.track.theme;
  GL.begin(G.VP, G.eye, { focus: G.focus, radius: G.radius, skyTop: hexRGB(th.sky[0]), skyHor: hexRGB(th.sky[1]), sun: th.sun, fogN: racing ? (th.key === 'sat' ? 1100 : th.key === 'aurora' ? 260 : th.key === 'deep' ? 30 : 180) : th.key === 'deep' ? 120 : 600, fogF: racing ? (th.key === 'sat' ? 2900 : th.key === 'aurora' ? 1500 : th.key === 'deep' ? 360 : 800) : th.key === 'deep' ? 900 : 2200, hazeY: th.key === 'sat' || th.key === 'aurora' || th.key === 'deep' ? -1e5 : G.world.track.minY - 25, night: th.night || 0, moon: th.key === 'aurora' ? [.52, .28, -.806, .9988] : null, fx: th.key === 'aurora' ? 1 : th.key === 'deep' ? 2 : 0, views, look: G.cam.look });
  const sp = racing && G.follow ? speedOf(G.follow) : 0;
  const sl = $('speedlines'); sl.style.opacity = (Math.max(0, Math.min(.6, (sp - 34) / 22)) * (G.fpMode ? .3 : 1) * (G.world.track.theme.night ? .35 : 1)).toFixed(2);   // (subtle, and barely there on the dark night maps)   // much lighter in first person sl.style.transform = `rotate(${(Math.random() * 6) | 0}deg) scale(1.2)`;
  const t = racing || G.phase === 'results' ? G.hz : G.clock;
  drawWorld(t);
  if (G.phase === 'place') drawPlacement(t);
  if (racing || G.phase === 'results') { for (const c of G.cars) drawCar(c, G.world); drawSkids(); Weap.draw(); drawRags(); }
  if (racing && G.fpMode === 'gun' && G.follow && !G.fpZoom) drawViewmodel(G.follow, G.eye, G.cam.look);   // the sniper looks through its scope instead
  if (G.phase === 'garage' && G.preview) { const c = G.preview; c.steer = Math.sin(G.clock * .9) * .6; updateWobble(c, dt); drawCar(c, G.world); drawShowroom(c); }
  // particles: smoke, steam and dust are soft lit puffs that swell and thin out; fire, sparks and flashes glow;
  // spray is soft droplets; only real debris (chips of paint, wood, rock) stays solid and tumbles
  for (const p of G.particles) {
    const u = p.life / p.max, seed = p.seed ?? (p.seed = Math.random() * 10);
    if (p.grow && !p.fire) {   // smoke / steam / dust (burning fuel grows too, but it's drawn as fire below)
      const a = Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 6 + .25) * (p.a ?? .5), r = Math.min(4.5, p.s * .8);
      GL.puff(p.x, p.y, p.z, r, r, p.col, a, 0, seed * 6 + (1 - u) * .6, seed);
    } else if (p.fire === 2) {   // a fireball: a chunky faceted ball, white-hot, swelling and cooling to orange, then a dark smoke lump
      const age = 1 - u, w = p.s * (.55 + Math.min(1, age * 4) * .6) * (age > .6 ? 1 + (age - .6) * .8 : 1), hot = age < .55;
      GL.draw('pebble', M4.TRS(p.x, p.y, p.z, seed * 6 + age * 1.5, w, w * .9, w), hot ? fireCol(age * 1.2) : [.17 + .2 * (1 - age), .14 + .1 * (1 - age), .13], 1, hot ? 1 : .15, 0, false);
      if (hot) GL.draw('pebble', M4.TRS(p.x, p.y, p.z, seed * 3 - age, w * .62, w * .58, w * .62), fireCol(age * .5), 1, 1, 0, false);   // its hotter heart showing through
    } else if (p.fire) {   // a flame: faceted tongues of fire in the game's own blocky style, yellow at the heart, orange to red at the edges,
      // flickering and twisting as they rise, then shrinking away (no soft blur, so it matches everything else)
      const age = 1 - u, w = Math.min(1.8, p.s * (.55 + .5 * Math.min(1, age * 5)) * (1 - age * .55)), fl = 1 + .18 * Math.sin(G.clock * 23 + seed * 9), h = w * 1.45 * fl;
      const tw = seed * 6 + G.clock * 2.5 + age * 3, lean = Math.sin(G.clock * 7 + seed * 4) * .18;
      GL.draw('flame', M4.chain(M4.T(p.x, p.y + h * .45, p.z), M4.RY(tw), M4.RZ(lean), M4.S(w * 1.1, h, w * 1.1)), fireCol(Math.min(.97, .42 + age * .6)), 1, .78, 0, false);
      if (age < .6) GL.draw('flame', M4.chain(M4.T(p.x, p.y + h * .32, p.z), M4.RY(-tw * 1.3), M4.RZ(-lean), M4.S(w * .6, h * .72, w * .6)), fireCol(.08 + age * .35), 1, .92, 0, false);
    } else if ((p.emis || 0) >= .5) {   // fire, sparks, muzzle and impact flashes: a glow, stretched a little along fast motion
      const sp = Math.hypot(p.vx, p.vy, p.vz), st = Math.min(3, 1 + sp * .06), r = Math.min(4, p.s * 1.2 * (.55 + u * .6));
      GL.puff(p.x, p.y, p.z, r, r * st, p.col, Math.min(1, u * 2.2), 1, Math.atan2(-p.vx, p.vy) * (sp > 6 ? 1 : 0), seed);
      if (p.s > 1) GL.puff(p.x, p.y, p.z, r * 1.6, r * 1.6, p.col, Math.min(1, u * 2) * .12, 1, 0, seed);   // and a wider halo round the big ones
    } else if (/^#(c|d|e|f)[0-9a-f]e[0-9a-f]ff$|#cfeaff|#ffffff|#e6e6e6/i.test(p.col)) {   // spray and snow: soft white droplets
      GL.puff(p.x, p.y, p.z, p.s * .9, p.s * .9, p.col, Math.min(1, u * 2) * .8, 0, 0, seed);
    } else GL.draw('box', M4.TRS(p.x, p.y, p.z, p.life * 7, p.s * .8, p.s * .55, p.s), p.col, Math.min(1, u * 3), p.emis || .1, 4, false);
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
    if (e.code === 'KeyV') { G.camMode = (G.camMode + 1) % 3; feed(['📷 Chase camera', '📷 Far camera', '📷 Cockpit (aim to shoot first-person)'][G.camMode]); }
    if (e.code === 'KeyM') { G.mirror = !G.mirror; feed(G.mirror ? '🪞 Mirror on' : '🪞 Mirror off'); }
    if (e.code === 'KeyN' && !e.repeat) { SFX.init(); feed(SFX.toggleMusic() ? '🎵 Music on' : '🎵 Music off'); soundBtns(); }
    if (e.code === 'KeyB' && !e.repeat) { SFX.init(); feed(SFX.toggleAll() ? '🔊 Sound on' : '🔇 Sound off'); soundBtns(); }
    if ((e.code === 'Space' && G.phase === 'results') || e.code === 'Enter') continueFromResults();
    if (e.code === 'KeyH' && !e.repeat && (G.phase === 'race' || G.phase === 'countdown')) sendHorn();
    if (/^Digit[1-6]$/.test(e.code) && !e.repeat && (G.phase === 'race' || G.phase === 'countdown')) sendEmote(+e.code[5] - 1);
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && G.phase === 'menu' && !$('menu').classList.contains('hide') && document.activeElement.tagName !== 'INPUT') stepTrack(e.code === 'ArrowLeft' ? -1 : 1);
    if (e.code === 'Escape' && G.phase === 'garage') Shop.close();
    else if (e.code === 'Escape' && G.phase !== 'menu') toMenu();
  });
  addEventListener('keyup', e => G.keys.delete(e.code));
  setInterval(() => { const g = gamepad(); G.lookBack = G.keys.has('KeyC') || !!(g && g.buttons[3] && g.buttons[3].pressed); }, 30);
  addEventListener('blur', () => { G.keys.clear(); G.rmb = false; });
  const cv = $('game');
  // first-person gunner: lock the mouse and turn the view with it, like any shooter
  const fpLock = () => { if (G.phase === 'race' && G.camMode === 2 && !document.pointerLockElement) { G.fpYaw = 0; G.fpPitch = 0; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } };
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) fpLock(); });
  addEventListener('mousemove', e => {
    if (document.pointerLockElement) {
      const k = .0026 * (G.fpZoom ? .35 : 1);
      G.fpYaw = Math.max(-1.5, Math.min(1.5, (G.fpYaw || 0) - e.movementX * k));
      G.fpPitch = Math.max(-.4, Math.min(.55, (G.fpPitch || 0) - e.movementY * k));
      return;
    }
    G.mouse = [e.clientX, e.clientY]; if (G.phase === 'place') G.cursor = screenToWorld(e.clientX, e.clientY); });
  addEventListener('mouseup', e => { if (e.button === 2) G.rmb = false; if (e.button === 0) G.lmb = false; });
  cv.addEventListener('mousedown', e => {
    if (G.phase === 'race') { const me = human(); if (e.button === 2) { G.rmb = true; fpLock(); } else if (e.button === 0 && me && me.alive && !me.finished && me.gun) { G.fireQ = true; G.lmb = true; } return; }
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
  $('tPrev').onclick = () => stepTrack(-1); $('tNext').onclick = () => stepTrack(1);
  $('watchBtn').onclick = () => startSolo(true);
  $('onlineBtn').onclick = () => showOnline();
  $('garageBtn').onclick = () => { SFX.init(); Shop.open('menu'); };
  $('musicBtn').onclick = () => { SFX.init(); SFX.toggleMusic(); soundBtns(); };
  $('soundBtn').onclick = () => { SFX.init(); SFX.toggleAll(); soundBtns(); };
  soundBtns();
  addEventListener('pointerdown', () => SFX.init(), { once: true });
  $('garageBtn2').onclick = () => { SFX.init(); Shop.open('online'); };
  $('hostBtn').onclick = () => hostRoom();
  $('joinBtn').onclick = () => joinRoom();
  $('startOnline').onclick = () => startOnline();
  $('backBtn').onclick = () => toMenu();
  $('againBtn').onclick = () => startSolo(G.spectate);
  $('menuBtn').onclick = () => toMenu();
}

init();
