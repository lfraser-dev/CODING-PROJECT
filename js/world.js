'use strict';
// Levels, themes, tile collision and pre-rendered tile chunks.
const TS = 48;
const THEMES = {
  cathedral: { tint: '#efd0ae', overlay: null, stone: ['#5a4b3c', '#433729', '#30271f', '#221b16'], ledge: '#7d6c56', ledgeHi: '#958268', moss: '#4f5a26', drip: '#3a2f24', weather: 'embers', liquid: ['#3f6a16', '#5c9a22', '#a6e850', 'rgba(120,220,40,0.22)'] },
  forge: { tint: '#f2c8a0', overlay: 'rgba(140,50,10,0.16)', stone: ['#56483f', '#3f332d', '#2d2420', '#1f1916'], ledge: '#7a6250', ledgeHi: '#a07a5a', moss: '#2a1f18', drip: '#ff8a2a', weather: 'ash', liquid: ['#7a2a08', '#c4520e', '#ffb03a', 'rgba(255,120,30,0.3)'] },
  bakery: { tint: '#ecd0e6', overlay: 'rgba(70,15,90,0.18)', stone: ['#5e4a44', '#46362f', '#322620', '#231a16'], ledge: '#9a7a5a', ledgeHi: '#c49a6a', moss: '#7a3a8a', drip: '#c45ad0', weather: 'spores', liquid: ['#4a1a5a', '#7a2a8a', '#e07aff', 'rgba(200,80,255,0.25)'] },
  sewer: { tint: '#cfe0bc', overlay: 'rgba(15,55,35,0.22)', stone: ['#4a5246', '#363d33', '#272c25', '#1b1f1a'], ledge: '#68735e', ledgeHi: '#86917a', moss: '#5a8a2a', drip: '#6aa03a', weather: 'drips', liquid: ['#3f6a16', '#5c9a22', '#a6e850', 'rgba(120,220,40,0.25)'] },
  spire: { tint: '#c4d0ec', overlay: 'rgba(15,30,80,0.24)', stone: ['#555a68', '#3f434f', '#2e313a', '#20222a'], ledge: '#cfd8e8', ledgeHi: '#f4f8ff', moss: '#e8eef8', drip: '#9ab0d0', weather: 'snow', liquid: ['#2a4a6a', '#4a7aa0', '#bfe4ff', 'rgba(120,200,255,0.22)'] },
  ossuary: { tint: '#e0d8c8', overlay: 'rgba(60,40,20,0.18)', stone: ['#8a8070', '#6a6254', '#4a443a', '#2e2a24'], ledge: '#d8ccb0', ledgeHi: '#f4ead0', moss: '#8a6a4a', drip: '#b0442a', weather: 'embers', liquid: ['#4a0a08', '#7a1a10', '#ff6a3a', 'rgba(255,90,40,0.25)'] },
  crypt: { tint: '#c8d4cc', overlay: 'rgba(20,50,50,0.22)', stone: ['#575a52', '#40433c', '#2e302b', '#1f211d'], ledge: '#9a9a88', ledgeHi: '#c8c6b0', moss: '#5a7a6a', drip: '#7aa090', weather: 'spores', liquid: ['#2a4a40', '#3a6a5a', '#9ae0c0', 'rgba(120,230,190,0.22)'] },
  library: { tint: '#f0c8a0', overlay: 'rgba(120,40,10,0.18)', stone: ['#5a4430', '#433224', '#30241a', '#211912'], ledge: '#8a6a44', ledgeHi: '#b08a5a', moss: '#3a2a18', drip: '#ff9a3a', weather: 'embers', liquid: ['#7a2a08', '#c4520e', '#ffb03a', 'rgba(255,120,30,0.3)'] },
  sanctum: { tint: '#d0b8dc', overlay: 'rgba(50,0,60,0.26)', stone: ['#48364e', '#35283a', '#261c2a', '#1a131d'], ledge: '#6a4a72', ledgeHi: '#9a6aa0', moss: '#8a1a3a', drip: '#c0302a', weather: 'ash', liquid: ['#4a0a2a', '#8a1a4a', '#ff5aa0', 'rgba(255,60,140,0.25)'] },
  garden: { tint: '#d4e0b8', overlay: 'rgba(30,60,10,0.2)', stone: ['#4e5440', '#3a3f2e', '#2a2e21', '#1d2017'], ledge: '#6a7a3a', ledgeHi: '#8aa04a', moss: '#7aa030', drip: '#9ac040', weather: 'spores', liquid: ['#2a4a10', '#4a7a1a', '#c8ff5a', 'rgba(150,255,60,0.25)'] },
  docks: { tint: '#c8d0dc', overlay: 'rgba(20,30,50,0.24)', stone: ['#4a4e56', '#363a42', '#272a30', '#1b1d22'], ledge: '#6a6e78', ledgeHi: '#8a909a', moss: '#3a4a5a', drip: '#5a7a9a', weather: 'drips', liquid: ['#3a2a10', '#7a4a14', '#ffb03a', 'rgba(255,140,40,0.3)'] },
  void: { tint: '#e8d8b8', overlay: 'rgba(40,10,50,0.28)', stone: ['#4a4038', '#38302a', '#28221e', '#1c1814'], ledge: '#b8963a', ledgeHi: '#ffd36a', moss: '#7a2a8a', drip: '#c070ff', weather: 'spores', liquid: ['#3a0a4a', '#6a1a8a', '#e080ff', 'rgba(200,100,255,0.3)'] },
  throne: { tint: '#dcb4b4', overlay: 'rgba(70,0,20,0.24)', stone: ['#4a3236', '#372428', '#28191c', '#1c1114'], ledge: '#7a4a4a', ledgeHi: '#a86a5a', moss: '#5a0a14', drip: '#a01020', weather: 'ash', liquid: ['#5a0a10', '#9a1a20', '#ff5a4a', 'rgba(255,60,40,0.25)'] },
};
const World = { W: 0, H: 22, g: null, chunks: new Map(), props: new Map(), ents: [], arenas: [], boss: null, theme: THEMES.cathedral, level: 0 };
const FLYERS = ['servo', 'crow'];

// ---------- level builder ----------
class LB {
  constructor() {
    this.H = 22; this.MW = 520; this.x = 2;
    this.g = Array.from({ length: this.H }, () => Array(this.MW).fill(' '));
    this.ents = []; this.arenas = []; this.boss = null;
    this.fill(0, 19, this.MW - 1, 21, '#'); this.fill(0, 0, 1, 21, '#');
  }
  set(x, y, c) { if (x >= 0 && x < this.MW && y >= 0 && y < this.H) this.g[y][x] = c; }
  fill(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c); }
  E(type, x, y, o = {}) { this.ents.push({ type, x, y: FLYERS.includes(type) && y >= 16 ? y - 6 : y, ...o }); return this; }
  spread(list, x0, w, row) { list.forEach((t, i) => this.E(t, x0 + Math.round(((i + 1) * w) / (list.length + 1)), row)); }
  start() { this.E('player', this.x + 2, 18); this.E('brazier', this.x, 18); this.x += 6; return this; }
  sign(text) { this.E('sign', this.x + 1, 18, { text }); this.x += 3; return this; }
  flat(w, list = []) { this.spread(list, this.x, w, 18); if (w > 8) this.E('brazier', this.x + (w >> 1), 18); this.x += w; return this; }
  block(w, h, top = []) {
    let x0 = this.x + 1;
    if (h > 2) { this.fill(x0, 19 - (h - 2), x0 + 1, 18, '#'); x0 += 2; }
    this.fill(x0, 19 - h, x0 + w - 1, 18, '#');
    this.spread(top, x0, w, 18 - h);
    this.x = x0 + w + 1; return this;
  }
  pit(w, kind = '^', plats = true) {
    const x0 = this.x + 1;
    this.fill(x0, 19, x0 + w - 1, 20, ' ');
    if (kind === '^') this.fill(x0, 20, x0 + w - 1, 20, '^'); else this.fill(x0, 19, x0 + w - 1, 20, '~');
    if (plats) for (let px = x0 + 1; px < x0 + w - 1; px += 5) this.fill(px, 17, Math.min(px + 2, x0 + w - 2), 17, '=');
    this.x = x0 + w + 1; return this;
  }
  climb(top = []) {
    const x0 = this.x + 1;
    this.fill(x0 + 5, 9, x0 + 11, 18, '#');
    this.fill(x0, 17, x0 + 3, 17, '='); this.fill(x0 + 1, 14, x0 + 4, 14, '='); this.fill(x0, 11, x0 + 3, 11, '=');
    this.E('brazier', x0 + 6, 8);
    this.spread(top, x0 + 5, 7, 8);
    this.x = x0 + 14; return this;
  }
  snipers(w, top = [], below = []) {
    const x0 = this.x + 1;
    this.fill(x0, 17, x0 + 2, 17, '=');
    this.fill(x0 + 3, 14, x0 + w - 2, 14, '=');
    this.spread(top, x0 + 3, w - 4, 13);
    this.spread(below, x0, w, 18);
    this.x = x0 + w + 1; return this;
  }
  crates(n = 3, barrels = 1) {
    const x0 = this.x + 1;
    for (let i = 0; i < n; i++) this.set(x0 + (i % 2), 18 - Math.floor(i / 2), 'C');
    for (let i = 0; i < barrels; i++) this.set(x0 + 3 + i, 18, 'B');
    this.x = x0 + 4 + barrels; return this;
  }
  shrine() { this.E('shrine', this.x + 2, 18); this.x += 5; return this; }
  bridge(w, kind = '~', flyers = []) {
    const x0 = this.x + 1;
    this.fill(x0, 19, x0 + w - 1, 20, ' ');
    if (kind === '^') this.fill(x0, 20, x0 + w - 1, 20, '^'); else this.fill(x0, 19, x0 + w - 1, 20, '~');
    for (let px = x0 + 1, k = 0; px < x0 + w - 2; px += 4, k++) this.fill(px, k % 2 ? 15 : 17, px + 1, k % 2 ? 15 : 17, '=');
    this.spread(flyers, x0, w, 10);
    this.x = x0 + w + 1; return this;
  }
  gauntlet(w, list = []) {
    const x0 = this.x + 1;
    this.fill(x0, 13, x0 + w - 1, 15, '#');
    this.spread(list, x0, w, 18);
    this.x = x0 + w + 1; return this;
  }
  tower(top = [], mid = []) {
    const x0 = this.x + 1;
    this.fill(x0 + 4, 13, x0 + 9, 18, '#'); this.fill(x0 + 7, 6, x0 + 12, 12, '#');
    this.fill(x0, 17, x0 + 2, 17, '='); this.fill(x0 + 1, 14, x0 + 3, 14, '=');
    this.fill(x0 + 3, 10, x0 + 6, 10, '='); this.fill(x0 + 4, 7, x0 + 6, 7, '=');
    this.spread(mid, x0 + 4, 3, 12); this.spread(top, x0 + 7, 6, 5);
    this.E('brazier', x0 + 11, 5);
    this.x = x0 + 16; return this;
  }
  arena(title, sub, waves, rewards = []) {
    const x0 = this.x + 1, x1 = x0 + 26;
    this.fill(x0 + 5, 15, x0 + 9, 15, '='); this.fill(x0 + 17, 15, x0 + 21, 15, '='); this.fill(x0 + 11, 12, x0 + 15, 12, '=');
    this.E('brazier', x0 + 3, 18); this.E('brazier', x0 + 23, 18);
    this.arenas.push({ x0, x1, gates: [{ x: x0, y0: 10, y1: 18 }, { x: x1, y0: 10, y1: 18 }], title, sub, doneTitle: 'CLEARED', doneSub: 'The arena falls silent',
      waves: waves.map((w) => w.map(([t, ox, row]) => ({ t, x: x0 + ox, y: row === undefined ? (FLYERS.includes(t) ? 8 : 18) : row }))),
      rewards: rewards.map((r) => r && { kind: r, x: x0 + 13, y: 11 }) });
    this.x = x1 + 1; return this;
  }
  bossRoom(type, endsLevel = true) {
    const x0 = this.x + 1, w = endsLevel ? 40 : 30, x1 = x0 + w;
    if (endsLevel) { this.fill(x0 + 6, 15, x0 + 10, 15, '='); this.fill(x0 + 31, 15, x0 + 35, 15, '='); this.fill(x0 + 18, 11, x0 + 23, 11, '='); }
    else { this.fill(x0 + 5, 15, x0 + 9, 15, '='); this.fill(x0 + 21, 15, x0 + 25, 15, '='); }
    this.E('brazier', x0 + 2, 18); this.E('brazier', x1 - 2, 18);
    const gates = [{ x: x0, y0: 9, y1: 18 }]; if (!endsLevel) gates.push({ x: x1, y0: 9, y1: 18 });
    this.boss = { type, x0, x1, trigger: x0 + 4, gates, floorY: 19 * TS, spawnX: x0 + w / 2, spawnY: 8.6 * TS, endsLevel };
    this.x = endsLevel ? x1 : x1 + 1; return this;
  }
  exit() { this.E('exit', this.x + 3, 18); this.x += 7; return this; }
  // --- objective sections ---
  cages(w, n, foes = []) { this.spread(foes, this.x, w, 18); for (let k = 0; k < n; k++) this.E('cage', this.x + Math.round(((k + 0.5) * w) / n), 18); this.x += w; return this; }
  mark(w, kind, foes = []) { this.spread(foes, this.x, w, 18); this.E(kind, this.x + (w >> 1), 18, { marked: true }); this.x += w; return this; }
  traps(w, kinds) { kinds.forEach((k, i) => { const x = this.x + Math.round(((i + 1) * w) / (kinds.length + 1)); this.E(k, x, k === 'pendulum' ? 9 : 18, { ph: i * 0.7 }); }); this.x += w; return this; }
  holdout(title, sub, secs, pool) {
    const x0 = this.x + 1, x1 = x0 + 26;
    this.fill(x0 + 5, 15, x0 + 9, 15, '='); this.fill(x0 + 17, 15, x0 + 21, 15, '='); this.fill(x0 + 11, 12, x0 + 15, 12, '=');
    this.E('brazier', x0 + 3, 18); this.E('brazier', x0 + 23, 18);
    this.arenas.push({ x0, x1, gates: [{ x: x0, y0: 10, y1: 18 }, { x: x1, y0: 10, y1: 18 }], title, sub, doneTitle: 'THE LINE HELD', doneSub: 'Not one step back', hold: secs,
      waves: pool.map((w) => w.map(([t, ox, row]) => ({ t, x: x0 + ox, y: row === undefined ? (FLYERS.includes(t) ? 8 : 18) : row }))), rewards: [] });
    this.x = x1 + 1; return this;
  }
  finish() {
    const W = this.x + 2;
    this.fill(W - 2, 0, W - 1, 21, '#');
    return { W, H: this.H, g: this.g.map((r) => r.slice(0, W)), ents: this.ents, arenas: this.arenas, boss: this.boss };
  }
}

// ---------- the campaign ----------
function L1() {
  const b = new LB(); const { E } = { E: b.E.bind(b) }; const fill = b.fill.bind(b), set = b.set.bind(b);
  E('player', 4, 18); E('brazier', 2, 18);
  E('sign', 7, 18, { text: 'A / D to move. SPACE to jump. Press SPACE again in the air to DOUBLE JUMP.' });
  fill(12, 17, 15, 18, '#'); fill(16, 18, 17, 18, '#'); E('brazier', 13, 16);
  E('sign', 20, 18, { text: 'LEFT CLICK (or K) fires. Aim with the mouse. Guns eat AMMO: demons drop more, and burning demons drop the most.' });
  E('swan', 25, 18);
  E('sign', 28, 18, { text: 'RIGHT CLICK (or J) swings your melee weapon. Hit a GLOWING, staggered demon to EXECUTE it for ammo and health.' });
  E('barrel', 31, 18); E('swan', 34, 18); E('swan', 36, 18);
  E('sign', 38, 18, { text: 'E to ROAR. It stuns demons, knocks them flying and reflects their shots.' });
  fill(41, 19, 45, 20, '~'); E('brazier', 40, 18);
  E('sign', 47, 18, { text: 'Q, the MOUSE WHEEL or 1-9 switch weapons. New guns unlock as you go deeper.' });
  E('brazier', 49, 18);
  fill(50, 17, 55, 18, '#'); E('pigeon', 53, 16);
  E('sign', 57, 18, { text: 'Kills build FURY. When the bar is full, press F to UNLEASH it: infinite ammo and double damage.' });
  fill(58, 15, 61, 15, '='); fill(64, 12, 67, 12, '='); E('zeal', 66, 11);
  fill(69, 19, 74, 20, ' '); fill(69, 20, 74, 20, '^'); fill(70, 17, 72, 17, '=');
  set(77, 18, 'C'); set(78, 18, 'C'); set(77, 17, 'C');
  E('swan', 81, 18); E('barrel', 83, 18); E('swan', 85, 18);
  fill(87, 14, 92, 14, '='); fill(86, 17, 88, 17, '='); E('pigeon', 90, 13);
  E('servo', 93, 10); E('brazier', 95, 18);
  E('shrine', 97, 18);
  E('rats', 102, 18); E('swan', 106, 18);
  fill(110, 19, 116, 20, '~'); fill(111, 17, 113, 17, '='); E('servo', 113, 11);
  E('pigeon', 119, 18); E('swan', 122, 18); set(124, 18, 'B');
  E('brazier', 126, 18); E('shrine', 129, 18);
  b.x = 132;
  b.arena('THE FIRST BREACH', 'Clear the hangar', [
    [['swan', 7], ['swan', 19], ['rats', 13]],
    [['pigeon', 7, 14], ['pigeon', 19, 14], ['servo', 13], ['swan', 11], ['swan', 16]],
    [['swan', 4], ['swan', 8], ['swan', 18], ['swan', 22], ['servo', 9], ['servo', 17], ['pigeon', 13, 11]],
  ], [null, 'bread', null]);
  b.exit();
  return b.finish();
}
function L2() {
  const b = new LB();
  b.start().sign('BULWARKS carry bone shields. Hit them from behind, ROAR at them or blow them up.');
  b.flat(9, ['swan', 'pigeon']).crates(3, 1).block(6, 2, ['pigeon']).flat(9, ['brute']);
  b.pit(9, '~').flat(6, ['rats']).shrine();
  b.sign('BLOATLINGS burst. Pop them near their friends.').flat(8, ['duck', 'duck', 'swan']);
  b.climb(['swan', 'pigeon']).flat(6, ['rats']);
  b.snipers(13, ['pigeon', 'pigeon'], ['swan', 'duck']).pit(10, '^').flat(9, ['servo', 'brute']).crates(2, 2).shrine();
  b.arena('THE TOXIN VATS', 'Something crawled out of the sludge', [
    [['swan', 6], ['swan', 20], ['duck', 13], ['duck', 15]],
    [['brute', 20], ['pigeon', 7, 14], ['servo', 13], ['rats', 6]],
    [['brute', 5], ['brute', 21], ['pigeon', 13, 11], ['duck', 10], ['duck', 16], ['servo', 8]],
  ], [null, 'bread', null]);
  b.shrine().bossRoom('abbess', false).flat(4).exit();
  return b.finish();
}
function L3() {
  const b = new LB();
  b.start().flat(8, ['swan', 'swan']).crates(3, 1).pit(7, '~').flat(8, ['brute', 'pigeon']);
  b.block(6, 2, ['pigeon', 'pigeon']).flat(10, ['duck', 'rats', 'servo']).snipers(10, ['pigeon'], ['swan', 'swan']);
  b.flat(4).shrine().bossRoom('krumb', true);
  return b.finish();
}
function L4() { // rescue: free the faithful caged in the drowned reliquary
  const b = new LB();
  b.start().sign('Fellow Wardens are CAGED down here. Smash the cages to free them. The exit stays sealed until all are free.');
  b.flat(10, ['crow', 'rats']).cages(8, 1, ['zealot']).pit(12, '~').flat(6, ['duck', 'duck']).block(5, 2, ['pigeon']);
  b.cages(10, 2, ['brute']).pit(9, '~').flat(8, ['crow', 'swan']).shrine();
  b.snipers(12, ['pigeon', 'pigeon'], ['rats']).cages(8, 1).pit(14, '~').flat(8, ['crow', 'crow', 'swan']).crates(3, 2);
  b.climb(['brute']).cages(10, 2, ['duck', 'zealot']).shrine();
  b.flat(8, ['crow', 'swan', 'swan']).cages(6, 1, ['brute']).flat(4).exit();
  return b.finish();
}
function L5() {
  const b = new LB();
  b.start().flat(8, ['servo', 'swan', 'preacher']).climb(['pigeon']).pit(10, '^');
  b.snipers(12, ['pigeon', 'crow'], ['brute']).block(6, 2, ['swan', 'swan']).shrine();
  b.flat(10, ['crow', 'crow', 'duck']).pit(12, '^').climb(['brute', 'servo']).flat(6, ['rats']).crates(2, 2).shrine();
  b.bossRoom('walker', false).flat(5, ['duck']).exit();
  return b.finish();
}
function L6() {
  const b = new LB();
  b.start().flat(8, ['brute', 'preacher', 'zealot']).crates(3, 1).snipers(12, ['pigeon', 'pigeon'], ['duck', 'duck']);
  b.pit(10, '~').flat(8, ['crow', 'crow', 'brute']).shrine();
  b.arena('THE LAST LINE', 'Every demon in the base answers the call', [
    [['swan', 5], ['swan', 9], ['swan', 17], ['swan', 21], ['crow', 13]],
    [['brute', 4], ['brute', 22], ['pigeon', 7, 14], ['pigeon', 19, 14], ['duck', 12], ['duck', 14]],
    [['crow', 6], ['crow', 20], ['servo', 10], ['servo', 16], ['brute', 13], ['rats', 6], ['rats', 20]],
  ], [null, 'bread', 'zeal']);
  b.shrine().bossRoom('blackswan', true);
  return b.finish();
}
function L7() {
  const b = new LB();
  b.start().sign('HEXPRIESTS ward every demon near them. Kill the priest first!');
  b.flat(9, ['swan', 'preacher']).crates(3, 1).flat(8, ['zealot', 'zealot']).pit(9, '~');
  b.block(6, 2, ['pigeon', 'preacher']).flat(8, ['rats', 'crow']).shrine();
  b.climb(['zealot', 'swan']).flat(8, ['duck', 'zealot', 'duck']).snipers(12, ['pigeon', 'crow'], ['brute']).pit(10, '^').shrine();
  b.arena('THE BONE LABS', 'The specimens are loose', [
    [['zealot', 6], ['zealot', 20], ['swan', 10], ['swan', 16]],
    [['preacher', 13, 11], ['brute', 5], ['brute', 21], ['rats', 13]],
    [['zealot', 4], ['zealot', 22], ['preacher', 7, 14], ['preacher', 19, 14], ['crow', 13], ['duck', 10], ['duck', 16]],
  ], [null, 'bread', null]);
  b.flat(4).exit();
  return b.finish();
}
function L8() {
  const b = new LB();
  b.start().flat(8, ['preacher', 'zealot']).crates(2, 2).pit(10, '~').flat(9, ['brute', 'preacher', 'swan']);
  b.snipers(12, ['pigeon', 'pigeon'], ['zealot', 'zealot']).shrine();
  b.block(6, 2, ['preacher']).flat(10, ['duck', 'duck', 'brute']).pit(12, '~').climb(['zealot', 'pigeon']).flat(6, ['crow', 'crow']).crates(3, 1).shrine();
  b.bossRoom('ignatia', false).flat(4).exit();
  return b.finish();
}
function L9() {
  const b = new LB();
  b.start().flat(8, ['brute', 'preacher', 'zealot']).snipers(12, ['pigeon', 'crow'], ['swan', 'swan']).pit(10, '^');
  b.flat(9, ['zealot', 'preacher', 'duck', 'duck']).shrine();
  b.arena('XUL\u2019S CONGREGATION', 'They scream the station to ruin', [
    [['zealot', 5], ['zealot', 9], ['zealot', 17], ['zealot', 21]],
    [['preacher', 7, 14], ['preacher', 19, 14], ['brute', 13], ['crow', 8], ['crow', 18]],
    [['brute', 4], ['brute', 22], ['preacher', 13, 11], ['zealot', 9], ['zealot', 17], ['duck', 12], ['duck', 14]],
  ], [null, 'bread', 'zeal']);
  b.shrine().bossRoom('heron', true);
  return b.finish();
}
function L10() { // escape: the rotting gardens burn behind you
  const b = new LB();
  b.start().sign('The level is burning behind you. RUN. Do not stop. Do not look back.');
  b.flat(14).pit(5, '~').flat(8, ['zealot']).block(4, 2).pit(6, '~').flat(10, ['swan', 'swan']).bridge(14, '~', ['crow']);
  b.flat(4).shrine().flat(8, ['bomber']).block(5, 3).pit(7, '^').flat(12, ['zealot', 'zealot']).shrine().climb([]).flat(10, ['gargoyle']).pit(6, '~');
  b.shrine().bridge(16, '^', ['crow', 'crow']).flat(10, ['swan', 'bearer']).block(4, 2).pit(8, '~').flat(14, ['zealot']).exit();
  return b.finish();
}
function L11() {
  const b = new LB();
  b.start().flat(9, ['brute', 'bearer', 'duck']).gauntlet(12, ['zealot', 'swan', 'zealot']).crates(3, 2);
  b.snipers(13, ['marksman', 'pigeon'], ['brute']).pit(10, '~').shrine();
  b.flat(9, ['flagellant', 'duck', 'duck']).tower(['marksman'], ['swan']).flat(8, ['bearer', 'brute', 'zealot']).shrine();
  b.bossRoom('warlord', false).flat(4).exit();
  return b.finish();
}
function L12() {
  const b = new LB();
  b.start().flat(8, ['preacher', 'zealot', 'zealot']).snipers(12, ['marksman', 'crow'], ['bearer', 'swan']);
  b.bridge(12, '^', ['gargoyle']).flat(9, ['banshee', 'brute', 'preacher']).shrine();
  b.gauntlet(10, ['zealot', 'zealot', 'duck']).flat(6, ['marksman']).shrine().bossRoom('organ', true);
  return b.finish();
}
function L13() { // hunt: kill the cult's captains on the docks
  const b = new LB();
  b.start().sign('Three demon captains command this sector. Hunt down every MARKED demon. The exit opens when they fall.');
  b.flat(8, ['marksman', 'crow']).bridge(14, '~', ['crow', 'crow']).mark(10, 'brute', ['zealot', 'zealot']);
  b.bridge(12, '~', ['gargoyle']).snipers(12, ['marksman', 'marksman'], ['zealot']).shrine();
  b.flat(9, ['duck', 'duck', 'bomber']).mark(10, 'bearer', ['swan', 'swan']).tower(['pigeon'], ['marksman']).shrine();
  b.bridge(14, '~', ['crow', 'gargoyle']).flat(6, ['zealot']).mark(12, 'preacher', ['brute', 'zealot']).flat(4).exit();
  return b.finish();
}
function L14() {
  const b = new LB();
  b.start().flat(8, ['gargoyle', 'servo', 'swan']).tower(['marksman'], ['brute']).pit(10, '^');
  b.snipers(12, ['marksman', 'crow'], ['bearer', 'zealot']).shrine();
  b.gauntlet(12, ['brute', 'zealot', 'zealot']).bridge(12, '^', ['gargoyle', 'servo']).flat(8, ['flagellant', 'preacher']).shrine();
  b.bossRoom('walker2', false).flat(5, ['duck']).exit();
  return b.finish();
}
function L15() {
  const b = new LB();
  b.start().flat(8, ['preacher', 'zealot', 'swan']).crates(3, 2).pit(9, '~').flat(9, ['brute', 'bearer', 'zealot']);
  b.tower(['marksman'], ['preacher']).flat(9, ['banshee', 'duck', 'zealot']).shrine();
  b.gauntlet(10, ['zealot', 'zealot', 'swan', 'swan']).flat(4).shrine().bossRoom('twins', true);
  return b.finish();
}
function L16() { // traps: the ossuary's killing halls
  const b = new LB();
  b.start().sign('This place is a killing machine. Time your runs past the swinging BLADES, CRUSHERS and FLAME VENTS.');
  b.flat(6).traps(16, ['pendulum', 'jet', 'pendulum']).flat(6, ['zealot']).shrine();
  b.traps(18, ['crusher', 'jet', 'crusher', 'jet']).flat(8, ['bomber', 'gargoyle']).traps(16, ['pendulum', 'pendulum', 'pendulum']).shrine();
  b.bridge(14, '^', ['gargoyle', 'crow']).traps(20, ['crusher', 'pendulum', 'jet', 'crusher']).flat(8, ['bearer', 'brute']).shrine();
  b.traps(22, ['jet', 'jet', 'crusher', 'pendulum', 'jet']).flat(4).exit();
  return b.finish();
}
function L17() {
  const b = new LB();
  b.start().flat(8, ['preacher', 'bearer', 'zealot']).snipers(12, ['marksman', 'crow'], ['brute', 'brute']).bridge(12, '~', ['gargoyle', 'gargoyle']);
  b.flat(9, ['flagellant', 'zealot', 'zealot', 'duck']).shrine();
  b.tower(['marksman'], ['preacher']).gauntlet(12, ['brute', 'bearer', 'zealot']).flat(6).shrine();
  b.bossRoom('shade', false).flat(5).exit();
  return b.finish();
}
function L18() {
  const b = new LB();
  b.start().flat(8, ['brute', 'preacher', 'zealot', 'zealot']).bridge(12, '~', ['gargoyle', 'crow']).snipers(12, ['marksman', 'marksman'], ['bearer', 'banshee']);
  b.flat(4).shrine();
  b.arena('GROUND ZERO', 'Everything Hell has left on Earth', [
    [['brute', 5], ['brute', 21], ['bearer', 13], ['zealot', 9], ['zealot', 17]],
    [['preacher', 7, 14], ['preacher', 19, 14], ['bomber', 10], ['flagellant', 16], ['gargoyle', 13]],
    [['marksman', 13, 11], ['brute', 4], ['brute', 22], ['zealot', 8], ['zealot', 18], ['crow', 10], ['crow', 16]],
  ], [null, 'bread', 'zeal']);
  b.shrine().bossRoom('godgander', true);
  return b.finish();
}
function L19() {
  const b = new LB();
  b.start().flat(8, ['zealot', 'zealot', 'bearer']).bridge(14, '~', ['gargoyle', 'crow', 'crow']).flat(8, ['brute', 'preacher']).shrine();
  b.tower(['marksman'], ['banshee']).gauntlet(12, ['zealot', 'brute', 'swan', 'swan']).shrine();
  b.arena('THE BONE GATE', 'Walls of skulls, and the skulls are screaming', [
    [['zealot', 5], ['zealot', 21], ['bomber', 13], ['crow', 9], ['crow', 17]],
    [['brute', 6], ['brute', 20], ['preacher', 13, 11], ['marksman', 8, 14], ['marksman', 18, 14]],
    [['bearer', 13], ['zealot', 4], ['zealot', 22], ['gargoyle', 9, 14], ['gargoyle', 17, 14], ['flagellant', 13]],
  ], [null, 'bread', 'zeal']);
  b.flat(4).exit();
  return b.finish();
}
function L20() {
  const b = new LB();
  b.start().flat(7, ['bearer', 'brute', 'zealot']).bridge(16, '^', ['crow', 'gargoyle', 'crow']).snipers(12, ['marksman', 'marksman'], ['zealot', 'zealot', 'banshee']);
  b.flat(8, ['preacher', 'brute', 'duck']).shrine().pit(8, '~').flat(6, ['gargoyle']).shrine();
  b.bossRoom('skullhorn', false).flat(5, ['duck']).exit();
  return b.finish();
}
function L21() {
  const b = new LB();
  b.start().flat(8, ['crow', 'crow', 'zealot']).tower(['crow', 'crow'], ['marksman']).bridge(14, '~', ['crow', 'gargoyle']);
  b.flat(8, ['bearer', 'brute', 'crow']).shrine().gauntlet(12, ['zealot', 'zealot', 'crow', 'swan']).flat(5).shrine();
  b.bossRoom('corvina', true);
  return b.finish();
}
function L22() {
  const b = new LB();
  b.start().flat(8, ['preacher', 'zealot', 'zealot']).snipers(12, ['marksman', 'crow'], ['brute', 'bearer']).bridge(14, '~', ['gargoyle', 'gargoyle']);
  b.flat(8, ['bomber', 'flagellant', 'zealot']).shrine().tower(['marksman'], ['preacher']).pit(10, '^').shrine();
  b.arena('THE CHOIR OF ASH', 'A thousand voices, none of them sane', [
    [['preacher', 7, 14], ['preacher', 19, 14], ['zealot', 5], ['zealot', 21], ['zealot', 13]],
    [['bearer', 13], ['brute', 6], ['brute', 20], ['banshee', 10], ['bomber', 16]],
    [['marksman', 13, 11], ['gargoyle', 5, 14], ['gargoyle', 21, 14], ['zealot', 8], ['zealot', 18], ['crow', 11], ['crow', 15]],
  ], [null, 'bread', 'zeal']);
  b.flat(4).exit();
  return b.finish();
}
function L23() {
  const b = new LB();
  b.start().gauntlet(12, ['brute', 'brute', 'bearer', 'zealot']).flat(8, ['marksman', 'preacher']).shrine();
  b.bridge(16, '^', ['gargoyle', 'crow', 'gargoyle']).flat(8, ['flagellant', 'brute', 'zealot', 'zealot']).shrine();
  b.bossRoom('engine', false).flat(5, ['duck', 'duck']).exit();
  return b.finish();
}
function L24() {
  const b = new LB();
  b.start().flat(8, ['bearer', 'brute', 'brute', 'zealot']).bridge(14, '~', ['gargoyle', 'crow', 'crow']).snipers(12, ['marksman', 'marksman'], ['bearer', 'zealot', 'zealot']);
  b.flat(4).shrine();
  b.arena('THE ABYSS GATE', 'The last of the legion, the worst of Hell', [
    [['brute', 5], ['brute', 21], ['bearer', 13], ['zealot', 8], ['zealot', 18], ['crow', 13]],
    [['preacher', 7, 14], ['preacher', 19, 14], ['banshee', 10], ['bomber', 16], ['gargoyle', 13], ['marksman', 13, 11]],
    [['bearer', 9], ['bearer', 17], ['brute', 4], ['brute', 22], ['zealot', 7], ['zealot', 19], ['crow', 11], ['crow', 15]],
  ], [null, 'bread', 'zeal']);
  b.shrine().bossRoom('hydra', true);
  return b.finish();
}
function L25() { // escape from the collapsing Abyss
  const b = new LB();
  b.start().flat(14).pit(6, '~').flat(8, ['zealot', 'zealot']).block(5, 2).pit(7, '~').bridge(16, '~', ['crow', 'gargoyle']);
  b.shrine().flat(10, ['brute']).climb([]).flat(8, ['bearer']).pit(8, '^').shrine().flat(10, ['zealot', 'swan']).block(4, 3).pit(6, '~');
  b.shrine().flat(12, ['marksman']).bridge(18, '^', ['crow', 'crow']).flat(10, ['zealot', 'zealot', 'flagellant']).pit(7, '~').flat(14).exit();
  return b.finish();
}
function L26() { // rescue in the choir-cells
  const b = new LB();
  b.start().cages(10, 2, ['zealot', 'zealot']).bridge(14, '~', ['gargoyle']).cages(10, 2, ['brute', 'bearer']).shrine();
  b.traps(14, ['jet', 'pendulum']).cages(12, 2, ['preacher', 'zealot']).snipers(12, ['marksman', 'marksman'], ['banshee']).shrine();
  b.cages(12, 3, ['brute', 'brute', 'zealot']).flat(4).exit();
  return b.finish();
}
function L27() { // hunt the Choir-Captains through the bone-halls
  const b = new LB();
  b.start().flat(8, ['zealot', 'bearer']).mark(12, 'brute', ['zealot', 'zealot', 'gargoyle']).bridge(14, '^', ['crow']).shrine();
  b.mark(12, 'preacher', ['bomber', 'zealot']).tower(['marksman'], ['bearer']).mark(12, 'bearer', ['brute', 'swan', 'swan']).shrine();
  b.gauntlet(12, ['zealot', 'zealot', 'brute']).mark(14, 'marksman', ['gargoyle', 'gargoyle']).flat(4).exit();
  return b.finish();
}
function L28() { // the Abyss's last defences: a pure trap gauntlet
  const b = new LB();
  b.start().traps(16, ['pendulum', 'crusher', 'pendulum']).flat(6).shrine();
  b.traps(20, ['jet', 'crusher', 'jet', 'crusher', 'jet']).bridge(12, '~', []).traps(18, ['pendulum', 'pendulum', 'crusher', 'pendulum']).shrine();
  b.traps(20, ['crusher', 'jet', 'pendulum', 'jet', 'crusher']).flat(6, ['zealot']).traps(22, ['pendulum', 'jet', 'pendulum', 'jet', 'pendulum']).flat(4).exit();
  return b.finish();
}
function L29() { // hold the line before the throne
  const b = new LB();
  b.start().flat(10, ['bearer', 'zealot', 'zealot']).bridge(14, '~', ['gargoyle', 'crow']).shrine();
  b.holdout('HOLD THE LINE', 'Every demon in the Pit is coming', 50, [
    [['zealot', 4], ['zealot', 22], ['swan', 9], ['swan', 17]],
    [['brute', 5], ['bearer', 21], ['crow', 13]],
    [['flagellant', 6], ['banshee', 20], ['marksman', 13, 11]],
    [['gargoyle', 8, 14], ['gargoyle', 18, 14], ['zealot', 13]],
    [['preacher', 13, 11], ['brute', 4], ['brute', 22]],
  ]);
  b.flat(8, ['zealot']).shrine().holdout('THE LAST WALL', 'Not one step back', 40, [
    [['brute', 4], ['brute', 22], ['bearer', 13]], [['zealot', 6], ['zealot', 9], ['zealot', 17], ['zealot', 20]], [['marksman', 7, 14], ['marksman', 19, 14], ['bomber', 13]],
  ]).flat(4).exit();
  return b.finish();
}
function L30() { // Threnody, the Hollow Song
  const b = new LB();
  b.start().flat(10, ['bearer', 'brute']).traps(14, ['pendulum', 'jet']).shrine();
  b.bossRoom('threnody', true);
  return b.finish();
}
const ACTS = [{ name: 'Act I', title: 'The Hive-Shrine', from: 0 }, { name: 'Act II', title: 'The Underhive', from: 6 }, { name: 'Act III', title: 'The Spire of Heresy', from: 12 }, { name: 'Act IV', title: 'The Gilded Abyss', from: 18 }, { name: 'Act V', title: 'The Abyssal Heart', from: 24 }];
const LEVELS = [
  { name: 'The Narthex', sub: 'Thy penance begins', theme: 'cathedral', build: L1, desc: 'Learn the rites, then cleanse the Chapel of Feathers.', foes: ['swan', 'pigeon', 'rat', 'servo'] },
  { name: 'The Manufactorum', sub: 'Where the furnaces sing', theme: 'forge', build: L2, desc: 'Shield-bearing Brutes and Bomb-Ducks guard the forge. The Cleaver Abbess waits within.', foes: ['brute', 'duck', 'swan', 'pigeon'], mini: 'Abbess Swanhilde' },
  { name: 'The Ninefold Bakery', sub: 'It smells of yeast and heresy', theme: 'bakery', build: L3, desc: 'Something enormous is rising in the ovens.', foes: ['swan', 'brute', 'pigeon'], boss: "Mor'Krumb, the Leavened One" },
  { name: 'The Drowned Reliquary', sub: 'Below the hive, the faithful rot', theme: 'sewer', kind: 'rescue', build: L4, desc: 'Crow Bombers circle over toxic floods.', foes: ['crow', 'duck', 'rat', 'brute'] },
  { name: 'The Frozen Spire', sub: 'Climb towards the cold stars', theme: 'spire', build: L5, desc: 'An armoured pigeon walker guards the high bridge.', foes: ['servo', 'crow', 'brute', 'pigeon'], mini: 'The Coo-ttle Walker' },
  { name: 'Throne of the Black Swan', sub: 'The heresy has a king', theme: 'throne', build: L6, desc: 'The king of the heretic flock waits on his throne of feathers.', foes: ['brute', 'crow', 'swan', 'duck'], boss: 'Lord Cygnar, the Black Swan' },
  { name: 'The Bone Orchard', sub: 'Where the faithful are planted', theme: 'crypt', build: L7, desc: 'Preachers ward their flock and Flagellants hunt the living.', foes: ['preacher', 'zealot', 'swan', 'brute'] },
  { name: 'The Burning Scriptorium', sub: 'Every book a heresy, every page aflame', theme: 'library', build: L8, desc: 'The Pyre Abbess guards the last library.', foes: ['preacher', 'brute', 'zealot', 'duck'], mini: 'Sister Ignatia' },
  { name: 'Sanctum of the Heresiarch', sub: 'The heart of the broken halo', theme: 'sanctum', build: L9, desc: 'The prophet of the heresy awaits beneath the broken halo.', foes: ['zealot', 'preacher', 'brute', 'crow'], boss: 'Heresiarch Heronimus' },
  { name: 'The Rust Gardens', sub: 'Where nothing holy grows', theme: 'garden', kind: 'escape', chase: 215, build: L10, desc: 'Grenadiers, Gargoyles and Standard-Bearers rise from the overgrowth.', foes: ['flagellant', 'gargoyle', 'bearer', 'marksman'] },
  { name: 'Warlord\u2019s Foundry', sub: 'Iron, fire and fury', theme: 'forge', build: L11, desc: 'The Brute-King Gorehorn rules the foundry floor.', foes: ['brute', 'bearer', 'marksman', 'zealot'], mini: 'Gorehorn the Warlord' },
  { name: 'Chapel of the Organ', sub: 'A hymn that ends worlds', theme: 'cathedral', build: L12, desc: 'A living organ plays the heresy\u2019s anthem. Silence it.', foes: ['preacher', 'zealot', 'marksman', 'banshee'], boss: 'The Organ of Unmaking' },
  { name: 'The Promethium Docks', sub: 'A harbour of burning sludge', theme: 'docks', kind: 'hunt', build: L13, desc: 'Leap the burning quays under the eye of heretic Marksmen.', foes: ['marksman', 'crow', 'gargoyle', 'brute'] },
  { name: 'The Frost Bastion', sub: 'Iron walls and frozen hearts', theme: 'spire', build: L14, desc: 'The Coo-ttle Walker returns, bigger and angrier.', foes: ['gargoyle', 'marksman', 'brute', 'bearer'], mini: 'Coo-ttle Walker Mk. II' },
  { name: 'Convent of Cleavers', sub: 'The sisters are waiting', theme: 'library', build: L15, desc: 'Both Abbesses, risen from the dead, fighting side by side.', foes: ['preacher', 'zealot', 'bearer', 'bomber'], boss: 'The Cleaver Sisters' },
  { name: 'The Ossuary Deep', sub: 'Bones all the way down', theme: 'crypt', kind: 'traps', build: L16, desc: 'The deepest crypt of the hive, choked with heretic dead.', foes: ['flagellant', 'gargoyle', 'zealot', 'marksman'] },
  { name: 'Echo of the Heresiarch', sub: 'Prophets do not die easily', theme: 'sanctum', build: L17, desc: 'The Heresiarch\u2019s shade bars the road to the summit.', foes: ['preacher', 'bearer', 'gargoyle', 'brute'], mini: 'The Heresiarch\u2019s Echo' },
  { name: 'The Hollow Halo', sub: 'At the summit, a god of gold', theme: 'void', build: L18, desc: 'The heresy\u2019s final lie: a golden god with nothing inside. End it. End all of it.', foes: ['brute', 'preacher', 'marksman', 'gargoyle'], boss: 'The Hollow God-Gander' },
  { name: 'The Ossuary Gate', sub: 'Beyond the halo, the bones of a heresy', theme: 'ossuary', build: L19, desc: 'The God-Gander was a lie. Beneath it lies the true heart of the heresy: the Gilded Abyss.', foes: ['zealot', 'bearer', 'gargoyle', 'marksman'] },
  { name: 'Bridge of Bones', sub: 'Gorehorn had a brother', theme: 'ossuary', build: L20, desc: 'Cross the bone bridge. Skullhorn the Unbroken bars the way.', foes: ['bearer', 'brute', 'crow', 'marksman'], mini: 'Skullhorn the Unbroken' },
  { name: 'The Rookery', sub: 'A cathedral of black wings', theme: 'throne', build: L21, desc: 'Every crow in the hive nests here, and their mother is a saint of murder.', foes: ['crow', 'zealot', 'gargoyle', 'bearer'], boss: 'Saint Corvina' },
  { name: 'The Warp-Choir', sub: 'A thousand voices, none of them sane', theme: 'void', build: L22, desc: 'Silence the endless choir before the hymn unmakes the hive.', foes: ['preacher', 'banshee', 'marksman', 'gargoyle'] },
  { name: 'The Engine Nave', sub: 'Where war is worshipped', theme: 'forge', build: L23, desc: 'A walking chapel of guns guards the road to the throne.', foes: ['brute', 'bearer', 'bomber', 'crow'], mini: 'The Cathedral Engine' },
  { name: 'The Gilded Abyss', sub: 'The throne at the bottom of everything', theme: 'throne', build: L24, desc: 'Something with a thousand throats sings beneath the gold. Silence it.', foes: ['brute', 'bearer', 'preacher', 'marksman'], boss: 'The Thousand-Throat' },
  { name: 'The Collapse', sub: 'The Abyss falls in on itself', theme: 'void', kind: 'escape', chase: 240, build: L25, desc: 'The Thousand-Throat\u2019s death-scream split the Abyss. Outrun the collapse.', foes: ['zealot', 'gargoyle', 'crow', 'marksman'] },
  { name: 'The Choir-Cells', sub: 'Where the faithful are sung into swans', theme: 'ossuary', kind: 'rescue', build: L26, desc: 'The last faithful geese are caged here. Free every one before the Song takes them.', foes: ['zealot', 'brute', 'bearer', 'preacher'] },
  { name: 'Halls of the Captains', sub: 'Hunt the Song\u2019s chosen', theme: 'throne', kind: 'hunt', build: L27, desc: 'Four Choir-Captains lead what is left of the army. Hunt them all.', foes: ['brute', 'preacher', 'bearer', 'marksman'] },
  { name: 'The Killing Nave', sub: 'Blades, fire and iron', theme: 'forge', kind: 'traps', build: L28, desc: 'No army left. Only the Abyss\u2019s own defences between you and the throne.', foes: ['zealot'] },
  { name: 'The Last Wall', sub: 'Hold the line', theme: 'sanctum', kind: 'holdout', build: L29, desc: 'Every heretic left in the Abyss throws itself at you. Survive.', foes: ['zealot', 'brute', 'flagellant', 'gargoyle'] },
  { name: 'The Abyssal Throne', sub: 'Where the Song began', theme: 'void', build: L30, desc: 'Threnody wears Saint Cygnus\u2019s halo. Unsing it.', foes: ['bearer', 'brute'], boss: 'Threnody, the Hollow Song' },
];

function buildLevel(i) {
  const L = levelDef(i), d = L.build();
  World.level = i; World.theme = THEMES[L.theme]; World.themeKey = L.theme;
  World.W = d.W; World.H = d.H; World.g = d.g; World.ents = d.ents; World.arenas = d.arenas; World.boss = d.boss;
  World.set = typeof placeSetpieces === 'function' && typeof i === 'number' ? placeSetpieces(i) : [];
  World.chunks.clear(); World.props.clear();
  for (const e of World.ents) if (e.type === 'barrel') World.g[e.y][e.x] = 'B';
  for (let y = 0; y < World.H; y++) for (let x = 0; x < World.W; x++) {
    const c = World.g[y][x];
    if (c === 'C' || c === 'B') World.props.set(x + ',' + y, { tx: x, ty: y, kind: c, hp: c === 'C' ? 3 : 2, py: 0, vy: 0, flash: 0 });
  }
}

function tileAt(tx, ty) {
  if (tx < 0 || tx >= World.W || ty >= World.H) return '#';
  if (ty < 0) return ' ';
  return World.g[ty][tx];
}
const isSolidT = (c) => c === '#' || c === 'G' || c === 'C' || c === 'B';
const solidAt = (tx, ty) => isSolidT(tileAt(tx, ty));
const solidPx = (x, y) => solidAt(Math.floor(x / TS), Math.floor(y / TS));
const tilePx = (x, y) => tileAt(Math.floor(x / TS), Math.floor(y / TS));

function moveBody(b, dt) {
  b.hitWall = 0; b.onGround = false;
  const dx = b.vx * dt, sx = Math.max(1, Math.ceil(Math.abs(dx) / 16));
  for (let s = 0; s < sx; s++) { b.x += dx / sx; if (collideX(b, dx)) { b.vx = 0; break; } }
  const dy = b.vy * dt, sy = Math.max(1, Math.ceil(Math.abs(dy) / 16));
  for (let s = 0; s < sy; s++) { const pb = b.y + b.h; b.y += dy / sy; if (collideY(b, dy, pb)) { b.vy = 0; break; } }
}
function collideX(b, dx) {
  const y0 = Math.floor(b.y / TS), y1 = Math.floor((b.y + b.h - 1) / TS);
  if (dx > 0) {
    const tx = Math.floor((b.x + b.w) / TS);
    for (let ty = y0; ty <= y1; ty++) if (solidAt(tx, ty)) { b.x = tx * TS - b.w - 0.01; b.hitWall = 1; return true; }
  } else if (dx < 0) {
    const tx = Math.floor(b.x / TS);
    for (let ty = y0; ty <= y1; ty++) if (solidAt(tx, ty)) { b.x = (tx + 1) * TS + 0.01; b.hitWall = -1; return true; }
  }
  return false;
}
function collideY(b, dy, prevBottom) {
  const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 1) / TS);
  if (dy > 0) {
    const ty = Math.floor((b.y + b.h) / TS);
    for (let tx = x0; tx <= x1; tx++) {
      const c = tileAt(tx, ty);
      if (isSolidT(c) || (c === '=' && !b.dropThrough && prevBottom <= ty * TS + 0.5)) { b.y = ty * TS - b.h; b.onGround = true; return true; }
    }
  } else if (dy < 0) {
    const ty = Math.floor(b.y / TS);
    for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty)) { b.y = (ty + 1) * TS; return true; }
  }
  return false;
}
function los(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20);
  for (let i = 1; i < n; i++) if (solidPx(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
  return true;
}
function safeFloorAhead(b, dir) {
  const fx = dir > 0 ? b.x + b.w + 4 : b.x - 4;
  const tx = Math.floor(fx / TS), ty = Math.floor((b.y + b.h + 4) / TS);
  const below = tileAt(tx, ty), at = tileAt(tx, ty - 1);
  if (at === '^' || at === '~' || below === '~' || below === '^') return false;
  return isSolidT(below) || below === '=';
}
function wallAhead(b, dir) {
  const fx = dir > 0 ? b.x + b.w + 3 : b.x - 3;
  return solidPx(fx, b.y + b.h - 10) || solidPx(fx, b.y + 10);
}
function setGates(list, on) {
  for (const gt of list) for (let y = gt.y0; y <= gt.y1; y++) World.g[y][gt.x] = on ? 'G' : ' ';
}

// ---------- tile chunk rendering ----------
const CHW = 512;
const stoneVis = (tx, ty) => tileAt(tx, ty) === '#';
function depthOf(tx, ty) {
  for (let r = 1; r <= 3; r++)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
      if ((Math.abs(dx) === r || Math.abs(dy) === r) && tileAt(tx + dx, ty + dy) !== '#' && ty + dy >= 0) return r - 1;
  return 3;
}
function getChunk(i) {
  let c = World.chunks.get(i);
  if (c) return c;
  c = mkCanvas(CHW, World.H * TS);
  const x = c.getContext('2d');
  x.translate(-i * CHW, 0);
  const tx0 = Math.floor((i * CHW) / TS) - 1, tx1 = Math.ceil(((i + 1) * CHW) / TS) + 1;
  ART.boil = 0;
  for (let ty = 0; ty < World.H; ty++) for (let tx = tx0; tx <= tx1; tx++) tileFill(x, tx, ty);
  for (let ty = 0; ty < World.H; ty++) for (let tx = tx0; tx <= tx1; tx++) tileEdges(x, tx, ty);
  World.chunks.set(i, c);
  if (World.chunks.size > 10) World.chunks.delete(World.chunks.keys().next().value);
  return c;
}
function tileFill(x, tx, ty) {
  const c = tileAt(tx, ty), X = tx * TS, Y = ty * TS;
  if (c !== '#') return;
  const d = depthOf(tx, ty);
  x.fillStyle = World.theme.stone[d];
  x.fillRect(X, Y, TS + 0.5, TS + 0.5);
  if (d < 2) {
    x.strokeStyle = 'rgba(20,14,11,0.6)'; x.lineWidth = 2.5;
    x.beginPath();
    for (let row = 0; row < 2; row++) {
      const yy = Y + row * 24;
      x.moveTo(X, yy); x.lineTo(X + TS, yy);
      const off = ((ty * 2 + row) % 2) * 18 + 6;
      for (let bx = off; bx < TS; bx += 30) { x.moveTo(X + bx, yy); x.lineTo(X + bx + hash(tx * 9 + ty + bx) * 2, yy + 24); }
    }
    x.stroke();
    x.fillStyle = 'rgba(255,225,190,0.07)';
    for (let k = 0; k < 4; k++) x.fillRect(X + 24 + hash(tx * 31 + ty * 17 + k * 7) * 20, Y + 24 + hash(tx * 13 + ty * 29 + k * 11) * 20, 4, 2);
    if (hash(tx * 77 + ty * 5) > 0.6) { x.strokeStyle = 'rgba(20,14,11,0.7)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(X + 10, Y + 6); x.lineTo(X + 18, Y + 18); x.lineTo(X + 14, Y + 30); x.stroke(); }
  }
}
function wob(x, x0, y0, x1, y1, seed, lw = 4) {
  x.beginPath(); x.moveTo(x0, y0);
  for (let k = 1; k <= 3; k++) { const t = k / 3; x.lineTo(lerp(x0, x1, t) + (k < 3 ? hash(seed + k) * 1.5 : 0), lerp(y0, y1, t) + (k < 3 ? hash(seed + k + 9) * 1.5 : 0)); }
  x.lineWidth = lw; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke();
}
function tileEdges(x, tx, ty) {
  const c = tileAt(tx, ty), X = tx * TS, Y = ty * TS, sd = tx * 131 + ty * 71, T = World.theme;
  if (c === '#') {
    const u = stoneVis(tx, ty - 1) || ty === 0, d = stoneVis(tx, ty + 1), l = stoneVis(tx - 1, ty), r = stoneVis(tx + 1, ty);
    if (!l) wob(x, X, Y, X, Y + TS, sd + 1);
    if (!r) wob(x, X + TS, Y, X + TS, Y + TS, sd + 2);
    if (!d) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(X, Y + TS, TS, 8); wob(x, X, Y + TS, X + TS, Y + TS, sd + 3); }
    if (!u) {
      const ex0 = l ? X : X - 3, ex1 = r ? X + TS : X + TS + 3;
      x.fillStyle = T.ledge; x.fillRect(ex0, Y - 3, ex1 - ex0, 13);
      x.fillStyle = T.ledgeHi; x.fillRect(ex0, Y - 3, ex1 - ex0, 4);
      wob(x, ex0, Y - 3, ex1, Y - 3, sd + 4, 4);
      wob(x, ex0, Y + 10, ex1, Y + 10, sd + 5, 3);
      if (!l) wob(x, ex0, Y - 3, ex0, Y + 10, sd + 6, 4);
      if (!r) wob(x, ex1, Y - 3, ex1, Y + 10, sd + 7, 4);
      x.fillStyle = T.moss;
      for (let k = 0; k < 3; k++) { const gx = X + 8 + k * 15 + hash(sd + k) * 4; x.beginPath(); x.ellipse(gx, Y - 3, 6, 3, 0, Math.PI, TAU); x.fill(); }
      if (hash(sd + 40) > 0.2) { const dx = X + 12 + Math.abs(hash(sd + 41)) * 24, len = 8 + Math.abs(hash(sd + 42)) * 14; x.fillStyle = T.drip; x.fillRect(dx, Y + 10, 3, len); x.beginPath(); x.arc(dx + 1.5, Y + 10 + len, 2.5, 0, TAU); x.fill(); }
      if (tileAt(tx, ty - 1) === ' ' && Math.abs(hash(sd + 77)) < 0.3) drawDecor(x, X + 8 + Math.abs(hash(sd + 78)) * 30, Y - 3, sd);
    }
    if (!d && World.themeKey === 'spire' && tileAt(tx, ty + 1) === ' ') for (let k = 0; k < 3; k++) { const ix = X + 8 + k * 14 + hash(sd + k) * 4, il = 8 + Math.abs(hash(sd + k + 5)) * 16; x.beginPath(); x.moveTo(ix - 4, Y + TS); x.lineTo(ix, Y + TS + il); x.lineTo(ix + 4, Y + TS); x.fillStyle = '#cfe6ff'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); }
  } else if (c === '=') {
    const lft = tileAt(tx - 1, ty) !== '=', rgt = tileAt(tx + 1, ty) !== '=';
    x.strokeStyle = INK; x.lineWidth = 3;
    x.beginPath(); x.moveTo(X, Y + 13); x.lineTo(X + 24, Y + 28); x.lineTo(X + 48, Y + 13); x.stroke();
    x.fillStyle = '#5c3b25'; x.fillRect(X, Y + 26, TS, 5); x.strokeRect(X, Y + 26, TS, 5);
    x.fillStyle = '#76502f'; x.fillRect(X - (lft ? 2 : 0), Y, TS + (lft ? 2 : 0) + (rgt ? 2 : 0), 14);
    x.fillStyle = '#a0703f'; x.fillRect(X - (lft ? 2 : 0), Y, TS + (lft ? 2 : 0) + (rgt ? 2 : 0), 3);
    wob(x, X - (lft ? 2 : 0), Y, X + TS + (rgt ? 2 : 0), Y, sd, 3.5);
    wob(x, X - (lft ? 2 : 0), Y + 14, X + TS + (rgt ? 2 : 0), Y + 14, sd + 1, 3.5);
    if (lft) wob(x, X - 2, Y, X - 2, Y + 14, sd + 2, 3.5);
    if (rgt) wob(x, X + TS + 2, Y, X + TS + 2, Y + 14, sd + 3, 3.5);
    x.fillStyle = INK; for (const rx of [8, 24, 40]) { x.beginPath(); x.arc(X + rx, Y + 7, 2, 0, TAU); x.fill(); }
  } else if (c === '^') {
    x.fillStyle = '#3a3438'; x.fillRect(X, Y + TS - 8, TS, 8); wob(x, X, Y + TS - 8, X + TS, Y + TS - 8, sd, 3);
    for (let k = 0; k < 4; k++) {
      const sx = X + 6 + k * 12;
      x.beginPath(); x.moveTo(sx - 6, Y + TS - 8); x.lineTo(sx + hash(sd + k) * 2, Y + 14); x.lineTo(sx + 6, Y + TS - 8); x.closePath();
      x.fillStyle = World.theme === THEMES.spire ? '#cfe6ff' : '#80828a'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke();
      x.beginPath(); x.moveTo(sx - 2, Y + 24); x.lineTo(sx + hash(sd + k) * 2, Y + 14); x.lineTo(sx + 2, Y + 24); x.fillStyle = '#7a1a12'; x.fill();
    }
  }
}

// little props on top of exposed ground (baked into the chunk canvases)
function drawDecor(x, X, Y, sd) {
  const k = World.themeKey, r = Math.abs(hash(sd + 91)), pickT = (arr) => arr[Math.floor(r * arr.length) % arr.length];
  const kinds = { cathedral: ['skulls', 'candles', 'rubble', 'moss'], forge: ['gear', 'rubble', 'pipe', 'skulls'], bakery: ['crumbs', 'candles', 'rubble', 'skulls'], sewer: ['shrooms', 'bones', 'moss', 'rubble'], spire: ['snow', 'snow', 'rubble', 'skulls'], throne: ['feathers', 'candles', 'skulls', 'rubble'], ossuary: ['skulls', 'bones', 'candles', 'skulls'] }[k] || ['rubble'];
  const kind = pickT(kinds);
  switch (kind) {
    case 'skulls': drawGooseSkull(x, X, Y - 7, 0.75, C.bone, C.boneS); if (r > 0.5) drawGooseSkull(x, X + 14, Y - 6, 0.6, C.bone, C.boneS); break;
    case 'candles':
      for (let i = 0; i < 3; i++) { const cx = X + i * 7, h = 8 + (i % 2) * 6; cel(x, [[cx - 2.5, Y], [cx + 2.5, Y], [cx + 2.5, Y - h], [cx - 2.5, Y - h]], '#efe3c4', '#b5a681', { seed: sd + i, lw: 1.8, j: 0.2 }); x.beginPath(); x.ellipse(cx, Y - h - 4, 2.2, 4, 0, 0, TAU); x.fillStyle = '#ffd36a'; x.fill(); }
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, X + 7, Y - 14, 30, 'rgba(255,190,90,0.35)'); x.restore();
      break;
    case 'rubble': for (let i = 0; i < 3; i++) cel(x, ePts(X + i * 9, Y - 3, 5 + hash(sd + i) * 2, 4, 5), World.theme.ledge, World.theme.stone[1], { seed: sd + i, lw: 2, j: 0.8 }); break;
    case 'moss': for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(X + i * 5, Y); x.quadraticCurveTo(X + i * 5 - 3, Y - 8, X + i * 5 + 2, Y - 12 - (i % 2) * 4); x.lineWidth = 2.2; x.strokeStyle = World.theme.moss; x.stroke(); } break;
    case 'gear': x.save(); x.beginPath(); x.rect(X - 14, Y - 30, 30, 30); x.clip(); star(x, X, Y, 13, 10, 8, 0.2, C.brass); x.lineWidth = 2.4; x.strokeStyle = INK; x.stroke(); circ(x, X, Y, 4, INK, 0); x.restore(); break;
    case 'pipe': cel(x, [[X - 4, Y], [X + 4, Y], [X + 4, Y - 22], [X - 4, Y - 22]], C.rust, C.rustS, { seed: sd, lw: 2.4 }); cel(x, [[X - 6, Y - 22], [X + 6, Y - 22], [X + 6, Y - 27], [X - 6, Y - 27]], C.steel, C.steelS, { seed: sd + 1, lw: 2.2 }); break;
    case 'crumbs': for (let i = 0; i < 4; i++) cel(x, ePts(X + i * 7, Y - 3, 3.5, 3, 5), C.crust, C.crustS, { seed: sd + i, lw: 1.8, j: 0.6 }); break;
    case 'shrooms':
      for (let i = 0; i < 3; i++) { const sx = X + i * 8, h = 6 + (i % 2) * 5; x.fillStyle = '#d8e8c0'; x.fillRect(sx - 1.5, Y - h, 3, h); cel(x, [[sx - 6, Y - h], [sx, Y - h - 6], [sx + 6, Y - h]], '#9ae070', '#4a8a2a', { seed: sd + i, lw: 1.8, j: 0.2 }); }
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, X + 8, Y - 10, 26, 'rgba(150,255,120,0.35)'); x.restore();
      break;
    case 'bones': cel(x, [[X - 8, Y - 3], [X + 8, Y - 5], [X + 8, Y - 2], [X - 8, Y]], C.bone, C.boneS, { seed: sd, lw: 1.8, j: 0.2 }); drawGooseSkull(x, X + 12, Y - 6, 0.55, C.bone, C.boneS); break;
    case 'snow': x.fillStyle = '#e8f0ff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(X + i * 10, Y - 1, 9, 6, 0, Math.PI, TAU); x.fill(); } x.lineWidth = 1.6; x.strokeStyle = 'rgba(20,14,11,0.6)'; x.stroke(); break;
    case 'feathers': for (let i = 0; i < 3; i++) { x.save(); x.translate(X + i * 8, Y - 2); x.rotate(-0.3 + i * 0.4); x.beginPath(); x.ellipse(0, 0, 8, 2.5, 0, 0, TAU); x.fillStyle = '#2a222c'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#7a4a8a'; x.stroke(); x.restore(); } break;
  }
}
