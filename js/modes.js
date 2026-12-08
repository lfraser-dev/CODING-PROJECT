'use strict';
// Difficulty levels, the endless Last Stand, and the Boss Rush.

// ---------- difficulty ----------
const DIFF = [
  { name: 'Recruit', desc: 'Weaker demons, ten hearts', ehp: 0.75, bhp: 0.75, dmg: 1, hp: 10 },
  { name: 'Warden', desc: 'The intended descent', ehp: 1, bhp: 1, dmg: 1, hp: 8 },
  { name: 'Hellwalker', desc: 'Tougher demons, six hearts', ehp: 1.3, bhp: 1.25, dmg: 1, hp: 6 },
  { name: 'Damnation', desc: 'Every hit costs two hearts', ehp: 1.6, bhp: 1.5, dmg: 2, hp: 6 },
];
function diff() { return DIFF[(typeof Opts !== 'undefined' && Opts.d.diff !== undefined) ? Opts.d.diff : 1] || DIFF[1]; }

// ---------- the mode arena: a 40-wide hall with three girders, like an end-of-level boss room ----------
function LMode() {
  const b = new LB();
  b.start();
  const x0 = b.x + 1;
  b.fill(x0 + 6, 15, x0 + 10, 15, '='); b.fill(x0 + 31, 15, x0 + 35, 15, '='); b.fill(x0 + 18, 11, x0 + 23, 11, '=');
  b.E('brazier', x0 + 2, 18); b.E('brazier', x0 + 20, 18); b.E('brazier', x0 + 38, 18);
  b.x = x0 + 41;
  return b.finish();
}
const MODE_LEVELS = {
  endless: { name: 'The Last Stand', sub: 'How long can one Warden hold?', theme: 'throne', build: LMode, foes: [] },
  rush: { name: 'The Boss Gauntlet', sub: 'Every champion, one after another', theme: 'sanctum', build: LMode, foes: [] },
};
function levelDef(i) { return typeof i === 'string' ? MODE_LEVELS[i] : LEVELS[i]; }

const ENDLESS_POOL = [
  [1, ['swan', 1], ['pigeon', 1], ['zealot', 1], ['rats', 1]],
  [3, ['brute', 3], ['crow', 1], ['duck', 1], ['bomber', 2]],
  [5, ['preacher', 2], ['marksman', 2], ['flagellant', 2], ['gargoyle', 2]],
  [8, ['bearer', 3], ['banshee', 2]],
];
const ENDLESS_BOSSES = ['abbess', 'warlord', 'walker', 'ignatia', 'heron', 'skullhorn', 'corvina', 'blackswan'];
const RUSH_ORDER = [[1, 'abbess'], [2, 'krumb'], [4, 'walker'], [5, 'blackswan'], [7, 'ignatia'], [8, 'heron'], [10, 'warlord'], [11, 'organ'], [13, 'walker2'], [14, 'twins'], [16, 'shade'], [17, 'godgander'], [19, 'skullhorn'], [20, 'corvina'], [22, 'engine'], [23, 'hydra'], [29, 'threnody']];

const Mode = { kind: null };
function startMode(kind) {
  Sfx.init(); Sfx.click();
  Game.mode = kind;
  startLevel(kind);
  const W = World.W;
  Object.assign(Mode, { kind, wave: 0, nextT: 2.5, t: 0, bossIdx: 0, list: kind === 'rush' ? RUSH_ORDER.filter(([lv]) => lv < Math.max(1, Save.d.cleared)).map(([, b]) => b) : [], over: false, hpMul: 1 });
  if (kind === 'rush' && !Mode.list.length) Mode.list = ['abbess'];
  G.camLock = { x0: TS * 2, x1: (W - 2) * TS };
  G.bannerObj = null; G.banner(levelDef(kind).name.toUpperCase(), kind === 'endless' ? 'Survive the endless waves' : `${Mode.list.length} champions await`, 3);
}
function modeArena() { const W = World.W; return { x0: 2, x1: W - 3, floorY: 19 * TS, spawnX: (W >> 1), spawnY: 8.6 * TS, trigger: 0, gates: [], endsLevel: false, state: 'active' }; }
function spawnModeBoss(type) {
  const B = modeArena(); B.type = type; G.bossArena = B;
  G.boss = new BOSS_TYPES[type](B); scaleBossBox(G.boss);
  const d = diff(); G.boss.maxHp = G.boss.hp = Math.round(G.boss.maxHp * d.bhp * (Mode.kind === 'endless' ? 0.7 + Mode.wave * 0.02 : 1));
  Music.boss = true; G.cine = { t: 0, max: 4.2, b: G.boss, key: type }; Sfx.roar(); Sfx.sting();
}
function liveFoes() { return G.enemies.filter((e) => !e.dead && !e.cage).length; }
function updateMode(dt) {
  if (!Game.mode || Mode.over) return;
  Mode.t += dt; G.stats.time = Mode.t;
  if (!G.camLock) G.camLock = { x0: TS * 2, x1: (World.W - 2) * TS };
  const bossUp = G.boss && !G.boss.dead;
  if (Mode.kind === 'endless') {
    if (bossUp || liveFoes() > 0) return;
    Mode.nextT -= dt;
    if (Mode.nextT > 0) return;
    Mode.wave++; Mode.nextT = 2.2;
    const n = Mode.wave, p = G.player;
    if (n % 5 === 0) { for (const k of ['bread', 'zeal']) G.pickups.push(new Pickup(clamp(p.cx + (k === 'bread' ? -80 : 80), 4 * TS, (World.W - 4) * TS), 10 * TS, k)); }
    if (n % 10 === 0) { spawnModeBoss(ENDLESS_BOSSES[(n / 10 - 1) % ENDLESS_BOSSES.length]); G.banner(`WAVE ${n}`, 'A champion comes', 2.4); return; }
    G.banner(`WAVE ${n}`, n % 5 === 0 ? 'Medkits have fallen' : '', 1.6); Sfx.bell();
    const pool = []; for (const [from, ...list] of ENDLESS_POOL) if (n >= from) pool.push(...list);
    let budget = 3 + n * 1.6; Mode.hpMul = 1 + n * 0.05;
    let k = 0;
    while (budget > 0 && k < 24) {
      const [type, cost] = pick(pool); budget -= cost;
      const flyer = FLYERS.includes(type), side = k % 2 ? 1 : -1;
      const x = clamp(p.cx + side * rand(260, 620), 4 * TS, (World.W - 4) * TS), y = flyer ? 8 * TS : 19 * TS;
      for (const e of spawnEnemy(type, x, y)) { e.spawnT = 0.7 + k * 0.08; e.aggro = true; e.maxHp = e.hp = Math.ceil(e.hp * Mode.hpMul); G.fx.push({ type: 'warp', x: e.cx, y: e.y + e.h, t: 0, max: e.spawnT }); }
      k++;
    }
  } else if (Mode.kind === 'rush') {
    if (bossUp) return;
    if (Mode.bossIdx >= Mode.list.length) { if (!Mode.over) modeOver(true); return; }
    Mode.nextT -= dt;
    if (Mode.nextT > 0) return;
    if (Mode.bossIdx > 0) { const p = G.player; p.hp = Math.min(p.maxHp, p.hp + 3); G.text(p.cx, p.y - 40, '+3 HEARTS', '#ffe27a', 26); }
    for (const e of G.enemies) if (!e.dead) e.dead = true;
    spawnModeBoss(Mode.list[Mode.bossIdx]); Mode.bossIdx++; Mode.nextT = 3;
  }
}
// called when a mode boss dies (G.onBossDead handles the rest)
function modeBossDead() { G.stats.score += 2000; if (Mode.kind === 'endless') Mode.nextT = 3; }
function modeOver(victory) {
  Mode.over = true; Mode.victory = victory;
  const lb = (Save.d.lb = Save.d.lb || {}), list = (lb[Mode.kind] = lb[Mode.kind] || []);
  const entry = { score: G.stats.score, wave: Mode.wave, bosses: Mode.kind === 'rush' ? Mode.bossIdx - (victory ? 0 : 1) : 0, time: Math.round(Mode.t), done: !!victory, diff: diff().name, date: new Date().toISOString().slice(0, 10) };
  list.push(entry); list.sort((a, b) => (Mode.kind === 'rush' ? (b.bosses - a.bosses) || (a.time - b.time) : b.score - a.score)); lb[Mode.kind] = list.slice(0, 8);
  Mode.rank = lb[Mode.kind].indexOf(entry);
  const tithe = Math.round(G.stats.kills * 2 + (Mode.wave || 0) * 15 + (entry.bosses || 0) * 60); Save.d.tithes = (Save.d.tithes || 0) + tithe; Mode.tithe = tithe;
  Save.write();
  Game.state = 'modeover'; Game.endT = 0; Music.boss = false; Music.target = 0;
  if (victory) Sfx.fanfare();
}
function updateModeOver(dt) {
  Game.endT += dt; G.time += dt; updateParts(dt);
  if (Game.endT > 1 && (Input.hit('confirm') || Input.mLHit)) { Game.mode = null; Game.state = 'title'; Game.t = 0; Sfx.click(); }
  if (Game.endT > 1 && Input.hits.has('KeyR')) startMode(Mode.kind);
}
function drawModeOver() {
  ctx.fillStyle = 'rgba(8,4,4,0.78)'; ctx.fillRect(0, 0, VW, VH);
  const k = Mode.kind, win = Mode.victory;
  txt(ctx, win ? 'THE GAUNTLET IS RUN' : k === 'endless' ? 'THE LINE HAS FALLEN' : 'FALLEN IN THE GAUNTLET', VW / 2, 90, 54, win ? '#ffd36a' : '#ff6a4a', 'center', F_TITLE, 10);
  const m = Math.floor(Mode.t / 60), s = Math.floor(Mode.t % 60), tm = `${m}:${String(s).padStart(2, '0')}`;
  const line = k === 'endless' ? `Wave ${Mode.wave}   •   ${G.stats.kills} demons   •   ${G.stats.score.toLocaleString()} points` : `${Math.max(0, Mode.bossIdx - (win ? 0 : 1))} / ${Mode.list.length} champions   •   ${tm}`;
  txt(ctx, line, VW / 2, 150, 26, '#f4e6c0');
  txt(ctx, `+${Mode.tithe} souls   •   ${diff().name}`, VW / 2, 184, 18, '#c9b48a');
  hudPlate(VW / 2 - 300, 220, 600, 380, 2700);
  txt(ctx, 'HALL OF THE SLAIN', VW / 2, 252, 26, '#ffd36a', 'center', F_TITLE);
  const list = (Save.d.lb && Save.d.lb[k]) || [];
  list.forEach((e, i) => {
    const y = 296 + i * 36, me = i === Mode.rank, col = me ? '#ffe27a' : '#e6d6b6';
    if (me) { ctx.fillStyle = 'rgba(255,210,100,0.12)'; ctx.fillRect(VW / 2 - 280, y - 16, 560, 32); }
    txt(ctx, `${i + 1}.`, VW / 2 - 250, y, 20, col, 'left');
    txt(ctx, k === 'endless' ? `Wave ${e.wave}` : `${e.bosses} champions${e.done ? ' ✓' : ''}`, VW / 2 - 210, y, 20, col, 'left');
    txt(ctx, k === 'endless' ? e.score.toLocaleString() : `${Math.floor(e.time / 60)}:${String(e.time % 60).padStart(2, '0')}`, VW / 2 + 60, y, 20, col, 'right');
    txt(ctx, `${e.diff || ''}  ${e.date}`, VW / 2 + 260, y, 15, '#9a8f86', 'right');
  });
  if (Game.endT > 1 && Math.sin(Game.endT * 5) > -0.3) txt(ctx, isPhone() ? 'TAP to return to the title' : 'ENTER  return to the title     R  try again', VW / 2, 650, 18, '#bfae8e');
}
// HUD line for the modes
function drawModeHUD() {
  if (!Game.mode) return;
  const label = Mode.kind === 'endless' ? `WAVE ${Mode.wave}` : `CHAMPION ${Math.min(Mode.bossIdx, Mode.list.length)} / ${Mode.list.length}`;
  const m = Math.floor(Mode.t / 60), s = Math.floor(Mode.t % 60);
  if (!G.boss || G.boss.dead) { hudPlate(VW / 2 - 130, 12, 260, 56, 2710); txt(ctx, label, VW / 2, 34, 24, '#ffd36a', 'center', F_TITLE); txt(ctx, `${m}:${String(s).padStart(2, '0')}`, VW / 2, 56, 14, '#c9b48a'); }
}
