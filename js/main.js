'use strict';
// Game flow: title, character select, stage select, battle, pause and results, plus the HUD and camera.
const SLOT_COLS = ['#ff4a4a', '#4a8aff', '#ffd23a', '#4ade6a'];
const Game = { state: 'title', t: 0, sel: 0, slots: [], rules: { stocks: 3, level: 3, hazards: true }, stageIdx: 0, winner: null, pauseSel: 0, menuSel: 0, results: null, countdown: 0 };
const PADS = {}; const padFor = (src) => PADS[src] || (PADS[src] = new Pad(src));
function menuPads() { const srcs = ['k1', 'k2', ...padsConnected()]; return srcs.map(padFor); }
function anyHit(b) { return menuPads().some((p) => p.hit(b)); }
function anyTapX() { for (const p of menuPads()) { const t = p.tapX(); if (t) return t; } return 0; }
function anyTapY() { for (const p of menuPads()) { const t = p.tapY(); if (t) return t; } return 0; }
function readMenuPads() { for (const p of menuPads()) p.read(); }
function initSlots() {
  Game.slots = [
    { type: 'human', src: 'k1', ch: null, cursor: 0 },
    { type: 'cpu', src: 'cpu', ch: 1, cursor: 1 },
    { type: 'off', src: 'k2', ch: null, cursor: 2 },
    { type: 'off', src: 'k2', ch: null, cursor: 3 },
  ];
  Game.active = 0;
}
initSlots();
const inBox = (x, y, w, h) => Mouse.x >= x && Mouse.x <= x + w && Mouse.y >= y && Mouse.y <= y + h;
const clicked = (x, y, w, h) => Mouse.clicked && inBox(x, y, w, h);

// a stand-in fighter for menus and portraits
function dummy(ch, slot = 0) { return { ch, col: ch.cols, state: 'idle', st: B.frame, face: 1, x: 0, y: 0, var: {}, move: null, slot, charge: 0, armor: 0, counter: 0, invuln: 0, w: ch.w, h: ch.h, cy: -ch.h / 2, vy: 0, vx: 0, shieldHP: 60 }; }
function drawPreview(c, ch, x, y, s, slot = 0, state = 'idle', face = 1) { const d = dummy(ch, slot); d.state = state; d.face = face; d.st = B.frame; c.save(); c.translate(x, y); c.scale(s, s); drawFighter(c, d); c.restore(); }
function button(c, label, x, y, w, h, on, col = '#ff4a4a') {
  const hov = inBox(x, y, w, h); c.save(); rr(c, x, y, w, h, 14); fillOut(c, on || hov ? col : '#2a2440', 6); text(c, label, x + w / 2, y + h / 2 + 2, Math.min(34, h * 0.5), '#fff'); c.restore(); return clicked(x, y, w, h);
}
function bgMenu(c) { const g = c.createLinearGradient(0, 0, VW, VH); g.addColorStop(0, '#1a0a3a'); g.addColorStop(1, '#3a0a2a'); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  c.save(); c.globalAlpha = 0.08; c.translate(VW / 2, VH / 2); c.rotate(B.frame * 0.002); for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = i % 2 ? '#fff' : '#ff4a4a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(1200, -120); c.lineTo(1200, 120); c.fill(); } c.restore(); }
function logo(c, x, y, s) { c.save(); c.translate(x, y); c.rotate(-0.04); c.scale(s, s); text(c, 'OMNI', -6, 0, 110, '#ffd23a', 'right', 'Bungee', 14); text(c, 'CLASH', 6, 10, 110, '#ff4a4a', 'left', 'Bungee', 14); c.restore(); }

// ================= title =================
function titleStep() {
  readMenuPads();
  const opts = ['VERSUS', 'CONTROLS', 'FULLSCREEN'];
  const ty = anyTapY(); if (ty) { Game.menuSel = (Game.menuSel + ty + opts.length) % opts.length; Audio_.ui(); }
  let go = anyHit('jump') || anyHit('atk') || anyHit('start') ? Game.menuSel : -1;
  opts.forEach((o, i) => { if (clicked(490, 340 + i * 78, 300, 62)) go = i; });
  if (go === 0) { Audio_.ok(); Game.state = 'select'; if (isTouch()) Game.slots[0].src = 'k1'; }
  else if (go === 1) { Audio_.ok(); Game.state = 'controls'; }
  else if (go === 2) { const d = document.documentElement; if (!document.fullscreenElement) d.requestFullscreen && d.requestFullscreen().catch(() => {}); else document.exitFullscreen(); try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }
}
function titleDraw(c) {
  bgMenu(c);
  ROSTER.forEach((ch, i) => drawPreview(c, ch, 70 + i * 104, 690 + Math.sin(B.frame * 0.05 + i) * 4, Math.min(1, 100 / ch.h), i, 'idle', i < 6 ? 1 : -1));
  logo(c, VW / 2, 150, 1 + Math.sin(B.frame * 0.05) * 0.02);
  text(c, '12 FIGHTERS  •  36 SPECIALS TO UNLOCK  •  5 STAGES  •  UP TO 4 PLAYERS', VW / 2, 250, 22, '#fff', 'center', 'Bungee', 5);
  ['VERSUS', 'CONTROLS', 'FULLSCREEN'].forEach((o, i) => button(c, o, 490, 340 + i * 78, 300, 62, Game.menuSel === i));
}
// ================= controls =================
function controlsStep() { readMenuPads(); if (anyHit('start') || anyHit('spc') || anyHit('atk') || anyHit('jump') || Mouse.clicked) { Game.state = 'title'; Audio_.ui(); } }
function controlsDraw(c) {
  bgMenu(c); text(c, 'CONTROLS', VW / 2, 70, 56, '#ffd23a');
  const cols = [['', 'KEYS 1', 'KEYS 2', 'GAMEPAD'], ['Move', 'A / D', '← / →', 'Stick / D-pad'], ['Crouch / drop', 'S', '↓', 'Down'], ['Aim up', 'W', '↑', 'Up'], ['Jump', 'SPACE', '/', 'A / Y'], ['Attack', 'J', ',', 'X  (or right stick)'], ['Special', 'K', '.', 'B'], ['Shield / dodge', 'L / L-SHIFT', 'R-SHIFT', 'Bumpers / triggers'], ['Pause', 'ESC', 'BACKSPACE', 'Start']];
  cols.forEach((r, i) => r.forEach((s, j) => text(c, s, 200 + j * 290, 150 + i * 46, i === 0 ? 24 : 20, i === 0 ? '#ff4a4a' : j === 0 ? '#ffd23a' : '#fff', 'center', 'Bungee', 4)));
  const tips = ['Attack + a direction does a different strike on the ground and in the air.', 'Special + a direction gives four special moves. UP SPECIAL is your recovery!', 'Shield + left/right rolls, shield + down dodges, shield in the air air-dodges. Shield + attack grabs.', 'Damage builds your %. The higher it is, the further you fly. Knock rivals off the screen to take a stock.', 'Pick a fighter, then press SHIELD (or click SPECIALS) to swap specials. KO rivals with a special to unlock the next one.'];
  tips.forEach((s, i) => text(c, s, VW / 2, 570 + i * 30, 17, '#d8d0f0', 'center', 'sans-serif', 4));
  text(c, 'Press any button to go back', VW / 2, 700, 18, '#aaa', 'center', 'Bungee', 4);
}

// ================= character select =================
const GRID = { x: 48, y: 112, w: 172, h: 160, cols: 6 };
const RAND_BOX = [1086, 152, 150, 110];
function cellOf(i) { return [GRID.x + (i % GRID.cols) * GRID.w, GRID.y + Math.floor(i / GRID.cols) * GRID.h]; }
const lvlName = (l) => (l <= 3 ? 'EASY' : l <= 6 ? 'NORMAL' : 'HARD');
// ---------------- saved progress: special-move KOs, unlocks and equipped loadouts ----------------
const Save = { d: { ko: {}, equip: {} },
  load() { try { const s = JSON.parse(localStorage.getItem('omniclash.save') || 'null'); if (s) this.d = Object.assign({ ko: {}, equip: {} }, s); } catch (e) {} },
  save() { try { localStorage.setItem('omniclash.save', JSON.stringify(this.d)); } catch (e) {} } };
Save.load();
const SLOTS = ['neutral', 'side', 'up', 'down'];
function koCount(id, slot, i) { return Save.d.ko[`${id}.${slot}.${i}`] || 0; }
function isUnlocked(id, slot, i) { if (Save.d.all) return true; for (let k = 1; k <= i; k++) if (koCount(id, slot, k - 1) < REQ[slot]) return false; return true; }
function equipOf(id) { const e = Object.assign({ neutral: 0, side: 0, up: 0, down: 0 }, Save.d.equip[id] || {}); for (const s of SLOTS) if (!isUnlocked(id, s, e[s])) e[s] = 0; return e; }
Game.toasts = []; Game.newUnlocks = [];
function toast(s, col = '#ffd23a') { Game.toasts.push({ s, col, t: 0 }); }
function onKO(killer, victim, tag) { // credit a KO to the special that landed the final hit
  if (!killer || !killer.human || !tag || !tag.startsWith('s_')) return;
  const slot = tag.slice(2); if (!SLOTS.includes(slot)) return; const id = killer.ch.id, i = killer.loadout[slot];
  const wasNext = isUnlocked(id, slot, i + 1); Save.d.ko[`${id}.${slot}.${i}`] = koCount(id, slot, i) + 1; Save.save();
  const opts = LOADOUTS[id][slot];
  if (!wasNext && opts[i + 1] && isUnlocked(id, slot, i + 1)) { const s = `${killer.ch.name}: ${opts[i + 1].name} unlocked!`; toast('NEW SPECIAL! ' + s); Game.newUnlocks.push(s); Audio_.ok(); }
  else if (opts[i + 1] && !isUnlocked(id, slot, i + 1)) toast(`${opts[i].name} KO ${koCount(id, slot, i)}/${REQ[slot]}`, '#9ad8ff');
}
function cycleSrc(sl) { const used = Game.slots.filter((s) => s !== sl && s.type === 'human').map((s) => s.src), all = ['k1', 'k2', ...padsConnected()].filter((s) => !used.includes(s)); if (!all.length) return; const i = all.indexOf(sl.src); sl.src = all[(i + 1) % all.length]; }
function openLoadout(si) { const sl = Game.slots[si]; if (sl.ch === null) return; Game.lo = { si, row: 0, col: equipOf(ROSTER[sl.ch].id).neutral, back: Game.state }; Game.state = 'loadout'; Audio_.ok(); }
function selectStep() {
  readMenuPads();
  const live = Game.slots.filter((s) => s.type !== 'off' && s.ch !== null);
  // humans move cursors with their own controller
  for (let si = 0; si < 4; si++) {
    const sl = Game.slots[si]; if (sl.type !== 'human') continue; const p = padFor(sl.src);
    const tx = p.tapX(), ty = p.tapY(); if (tx || ty) { sl.cursor = clamp(sl.cursor + tx + ty * GRID.cols, 0, ROSTER.length); Audio_.ui(); }
    if (p.hit('atk') || p.hit('jump')) { if (sl.cursor === ROSTER.length) sl.ch = (Math.random() * ROSTER.length) | 0; else sl.ch = sl.cursor; Audio_.ok(); }
    if (p.hit('shd') && sl.ch !== null) { openLoadout(si); return; }
    if (p.hit('spc')) { if (sl.ch !== null) sl.ch = null; else if (si === 0) Game.state = 'title'; Audio_.ui(); }
  }
  // mouse / touch
  for (let i = 0; i <= ROSTER.length; i++) { const [x, y, w, hh] = i < ROSTER.length ? [...cellOf(i), GRID.w - 8, GRID.h - 8] : RAND_BOX;
    if (clicked(x, y, w, hh)) { const sl = Game.slots[Game.active]; if (sl.type === 'off') sl.type = 'cpu', sl.src = 'cpu'; sl.ch = i === ROSTER.length ? (Math.random() * ROSTER.length) | 0 : i; sl.cursor = i; Audio_.ok(); } }
  for (let i = 0; i < 4; i++) { const sl = Game.slots[i], x = 20 + i * 312, y = 470;
    if (clicked(x, y, 300, 40)) { sl.type = sl.type === 'human' ? 'cpu' : sl.type === 'cpu' ? 'off' : 'human'; if (sl.type === 'cpu') sl.src = 'cpu'; if (sl.type === 'human') { sl.src = 'k1'; cycleSrc(sl); if (Game.slots.some((s) => s !== sl && s.type === 'human' && s.src === sl.src)) sl.src = 'k2'; } if (sl.type === 'cpu' && sl.ch === null) sl.ch = (Math.random() * ROSTER.length) | 0; Audio_.ui(); continue; }
    if (sl.type === 'human' && sl.ch !== null && clicked(x + 150, y + 162, 144, 34)) { Game.active = i; openLoadout(i); return; }
    if (sl.type === 'human' && clicked(x, y + 200, 300, 34)) { cycleSrc(sl); Audio_.ui(); continue; }
    if (clicked(x, y + 40, 300, 160)) Game.active = i;
  }
  // rules
  if (clicked(390, 66, 40, 34)) Game.rules.stocks = Math.max(1, Game.rules.stocks - 1); if (clicked(500, 66, 40, 34)) Game.rules.stocks = Math.min(9, Game.rules.stocks + 1);
  if (clicked(650, 66, 40, 34)) Game.rules.level = Math.max(1, Game.rules.level - 1); if (clicked(800, 66, 40, 34)) Game.rules.level = Math.min(9, Game.rules.level + 1);
  if (clicked(880, 66, 240, 34)) Game.rules.hazards = !Game.rules.hazards;
  if (clicked(20, 20, 140, 40)) { Game.state = 'title'; Audio_.ui(); }
  if (live.length >= 2 && (anyHit('start') || clicked(390, 430, 500, 34))) { Game.state = 'stage'; Game.stageSel = Game.stageIdx; Audio_.ok(); }
}
function selectDraw(c) {
  bgMenu(c);
  text(c, 'CHOOSE YOUR FIGHTER', VW / 2, 34, 40, '#ffd23a');
  button(c, '◀ BACK', 20, 20, 140, 40, false, '#5a4a8a');
  text(c, 'STOCKS', 330, 83, 18); button(c, '−', 390, 66, 40, 34); text(c, String(Game.rules.stocks), 465, 84, 26, '#ffd23a'); button(c, '+', 500, 66, 40, 34);
  text(c, 'CPU', 610, 83, 18); button(c, '−', 650, 66, 40, 34); text(c, Game.rules.level + ' ' + lvlName(Game.rules.level), 745, 84, 18, '#ffd23a'); button(c, '+', 800, 66, 40, 34);
  button(c, 'HAZARDS ' + (Game.rules.hazards ? 'ON' : 'OFF'), 880, 66, 240, 34, Game.rules.hazards, '#4a8a4a');
  ROSTER.forEach((ch, i) => {
    const [x, y] = cellOf(i), w = GRID.w - 8, hh = GRID.h - 8, hov = inBox(x, y, w, hh);
    c.save(); rr(c, x, y, w, hh, 12); fillOut(c, hov ? shade(ch.cols[0], 0.2) : ch.cols[0], 5); c.clip(); c.globalAlpha = 0.25; c.fillStyle = ch.cols[1]; c.beginPath(); c.moveTo(x, y + 110); c.lineTo(x + w, y + 40); c.lineTo(x + w, y + hh); c.lineTo(x, y + hh); c.fill(); c.globalAlpha = 1;
    const sc = Math.min(1, 96 / ch.h); drawPreview(c, ch, x + w / 2, y + hh - 6, sc * 1.05, i); c.restore();
    text(c, ch.name, x + w / 2, y + 20, 18, '#fff', 'center', 'Bungee', 5);
    Game.slots.forEach((sl, si) => { if (sl.type === 'human' && sl.cursor === i) { const ox = x + w - 40 + si * 10, oy = y + 92; poly(c, [[ox, oy], [ox + 18, oy + 8], [ox + 8, oy + 10], [ox + 4, oy + 22]], SLOT_COLS[si], 3); text(c, 'P' + (si + 1), ox + 12, oy + 34, 12, SLOT_COLS[si], 'center', 'Bungee', 3); } });
  });
  { const [x, y, w, hh] = RAND_BOX; rr(c, x, y, w, hh, 12); fillOut(c, '#3a3460', 5); text(c, '?', x + w / 2, y + 48, 56, '#ffd23a'); text(c, 'RANDOM', x + w / 2, y + 92, 14); Game.slots.forEach((sl, si) => { if (sl.type === 'human' && sl.cursor === ROSTER.length) text(c, 'P' + (si + 1), x + 20 + si * 34, y - 12, 14, SLOT_COLS[si], 'center', 'Bungee', 3); }); }
  // player cards
  Game.slots.forEach((sl, i) => {
    const x = 20 + i * 312, y = 470, on = sl.type !== 'off';
    c.save(); rr(c, x, y, 300, 240, 16); fillOut(c, on ? '#241c3a' : '#16122a', 6); if (Game.active === i) { c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
    rr(c, x, y, 300, 40, 16); fillOut(c, on ? SLOT_COLS[i] : '#3a3450', 5); text(c, `P${i + 1}  •  ${sl.type === 'human' ? 'PLAYER' : sl.type === 'cpu' ? 'CPU ' + lvlName(Game.rules.level) : 'OFF  (click to join)'}`, x + 150, y + 22, 18);
    if (on && sl.ch !== null) { const ch = ROSTER[sl.ch]; c.save(); rr(c, x + 6, y + 44, 288, 154, 10); c.clip(); drawPreview(c, ch, x + 74, y + 192, Math.min(1.15, 118 / ch.h), i); c.restore(); text(c, ch.name, x + 222, y + 66, 22, ch.cols[1], 'center', 'Bungee', 5); text(c, ch.title, x + 222, y + 88, 11, '#fff', 'center', 'Bungee', 3);
      if (sl.type === 'human') { const e = equipOf(ch.id); SLOTS.forEach((s, k) => text(c, LOADOUTS[ch.id][s][e[s]].name, x + 222, y + 108 + k * 14, 11, '#d8d0f0', 'center', 'sans-serif', 3)); button(c, 'SPECIALS ▸', x + 150, y + 162, 144, 34, false, '#8a4aff'); }
      else wrapText(c, ch.blurb, x + 222, y + 110, 140, 12); }
    else if (on) text(c, sl.type === 'human' ? 'Pick a fighter!' : 'Click a fighter', x + 150, y + 120, 18, '#aaa');
    if (sl.type === 'human') { rr(c, x + 6, y + 202, 288, 32, 8); fillOut(c, '#3a3460', 3); text(c, '🎮 ' + (KEYMAPS[sl.src] ? KEYMAPS[sl.src].name : 'Gamepad ' + (+sl.src.slice(3) + 1)) + '  (click to change)', x + 150, y + 219, 13, '#fff', 'center', 'Bungee', 3); }
    c.restore();
  });
  const live = Game.slots.filter((s) => s.type !== 'off' && s.ch !== null);
  if (live.length >= 2) { const k = 1 + Math.sin(B.frame * 0.15) * 0.04; c.save(); c.translate(VW / 2, 447); c.scale(k, k); rr(c, -250, -17, 500, 34, 12); fillOut(c, '#ff4a4a', 6); text(c, 'READY TO FIGHT!  ▶  ENTER / START / CLICK', 0, 2, 18); c.restore(); }
  else text(c, 'Move to choose, ATTACK to pick, SHIELD for specials, SPECIAL to cancel. Click a card, then a fighter, to set CPUs.', VW / 2, 450, 15, '#d8d0f0', 'center', 'sans-serif', 4);
}
// ================= special-move loadout =================
function loCard(r, k) { return [334 + k * 312, 118 + r * 132, 300, 120]; }
function loadoutStep() {
  readMenuPads(); const L = Game.lo, sl = Game.slots[L.si], ch = ROSTER[sl.ch], id = ch.id, e = equipOf(id);
  const p = sl.type === 'human' ? padFor(sl.src) : padFor('k1');
  const tx = p.tapX() || anyTapX(), ty = p.tapY() || anyTapY(); if (tx) { L.col = clamp(L.col + tx, 0, 2); Audio_.ui(); } if (ty) { L.row = clamp(L.row + ty, 0, 3); L.col = e[SLOTS[L.row]]; Audio_.ui(); }
  const equip = (r, k) => { if (!isUnlocked(id, SLOTS[r], k)) { Audio_.shield(); return; } Save.d.equip[id] = Object.assign(e, { [SLOTS[r]]: k }); Save.save(); Audio_.ok(); };
  if (p.hit('atk') || p.hit('jump') || anyHit('atk')) equip(L.row, L.col);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const [x, y, w, hh] = loCard(r, k); if (clicked(x, y, w, hh)) { L.row = r; L.col = k; equip(r, k); } }
  if (p.hit('spc') || anyHit('start') || clicked(20, 20, 140, 40) || clicked(40, 640, 240, 54)) { Game.state = 'select'; Audio_.ui(); }
}
function loadoutDraw(c) {
  bgMenu(c); const L = Game.lo, sl = Game.slots[L.si], ch = ROSTER[sl.ch], id = ch.id, e = equipOf(id);
  button(c, '◀ BACK', 20, 20, 140, 40, false, '#5a4a8a'); text(c, ch.name + ' • SPECIAL MOVES', VW / 2 + 140, 40, 36, '#ffd23a');
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 160, 420, 200, ch.cols[2]); c.restore(); drawPreview(c, ch, 130, 560, Math.min(1.9, 200 / ch.h), L.si);
  text(c, ch.title, 140, 600, 16, ch.cols[1]);
  wrapText(c, 'KO rivals with a special to unlock the next one in its row.', 160, 140, 250, 14);
  button(c, 'DONE', 40, 640, 240, 54, false, '#ff4a4a');
  SLOTS.forEach((s, r) => {
    text(c, s.toUpperCase(), 322, 118 + r * 132 + 60, 13, '#ff4a4a', 'right', 'Bungee', 4);
    LOADOUTS[id][s].forEach((o, k) => {
      const [x, y, w, hh] = loCard(r, k), un = isUnlocked(id, s, k), on = e[s] === k, cur = L.row === r && L.col === k;
      c.save(); rr(c, x, y, w, hh, 12); fillOut(c, on ? shade(ch.cols[0], 0.1) : un ? '#2a2246' : '#18142a', cur ? 7 : 5); if (cur) { c.lineWidth = 4; c.strokeStyle = '#ffd23a'; c.stroke(); }
      if (un) { text(c, o.name, x + w / 2, y + 26, 20, on ? '#fff' : ch.cols[1], 'center', 'Bungee', 5); wrapText(c, o.desc, x + w / 2, y + 56, w - 30, 13); if (on) text(c, '✔ EQUIPPED', x + w / 2, y + hh - 16, 13, '#8aff8a', 'center', 'Bungee', 3); }
      else { const need = REQ[s], prev = LOADOUTS[id][s][k - 1], got = isUnlocked(id, s, k - 1) ? koCount(id, s, k - 1) : 0;
        text(c, '🔒 ' + o.name, x + w / 2, y + 28, 18, '#8a84a0', 'center', 'Bungee', 4); wrapText(c, `KO ${need} rivals with ${prev.name}`, x + w / 2, y + 60, w - 30, 13);
        rr(c, x + 30, y + hh - 26, w - 60, 12, 6); fillOut(c, '#0e0a1a', 3); c.fillStyle = '#ffd23a'; c.fillRect(x + 32, y + hh - 24, (w - 64) * Math.min(1, got / need), 8); text(c, `${Math.min(got, need)}/${need}`, x + w / 2, y + hh - 38, 12, '#ffd23a', 'center', 'Bungee', 3); }
      c.restore();
    });
  });
}
function wrapText(c, s, x, y, w, size) { c.font = `${size}px sans-serif`; const words = s.split(' '); let line = '', yy = y; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w) { text(c, line, x, yy, size, '#e8e0ff', 'center', 'sans-serif', 3); line = wd; yy += size + 4; } else line = t; } if (line) text(c, line, x, yy, size, '#e8e0ff', 'center', 'sans-serif', 3); }

// ================= stage select =================
const STAGE_THUMBS = [];
function stageStep() {
  readMenuPads();
  const n = STAGES.length + 1, tx = anyTapX(), ty = anyTapY(); if (tx || ty) { Game.stageSel = (Game.stageSel + tx + ty * 3 + n) % n; Audio_.ui(); }
  let go = anyHit('atk') || anyHit('jump') || anyHit('start') ? Game.stageSel : -1;
  for (let i = 0; i < n; i++) { const [x, y] = [90 + (i % 3) * 375, 130 + Math.floor(i / 3) * 280]; if (clicked(x, y, 350, 240)) go = i; if (inBox(x, y, 350, 240)) Game.stageSel = i; }
  if (anyHit('spc') || clicked(20, 20, 140, 40)) { Game.state = 'select'; Audio_.ui(); return; }
  if (go >= 0) { Game.stageIdx = go === STAGES.length ? (Math.random() * STAGES.length) | 0 : go; Audio_.ok(); startBattle(); }
}
function stageDraw(c) {
  bgMenu(c); text(c, 'CHOOSE A STAGE', VW / 2, 60, 44, '#ffd23a'); button(c, '◀ BACK', 20, 20, 140, 40, false, '#5a4a8a');
  for (let i = 0; i <= STAGES.length; i++) {
    const x = 90 + (i % 3) * 375, y = 130 + Math.floor(i / 3) * 280, sel = Game.stageSel === i;
    c.save(); rr(c, x, y, 350, 240, 16); fillOut(c, '#241c3a', sel ? 8 : 5); c.clip();
    if (i < STAGES.length) { if (!STAGE_THUMBS[i]) { const s = STAGES[i](); STAGE_THUMBS[i] = { s, img: s.paint() }; } const { s, img } = STAGE_THUMBS[i]; c.drawImage(img, x, y, 350, 197); c.save(); c.translate(x + 175, y + 140); c.scale(0.22, 0.22); if (s.drawBelow) s.drawBelow(c); s.drawStage(c); c.restore(); rr(c, x, y + 192, 350, 48, 0); fillOut(c, '#241c3a', 0); text(c, s.name, x + 175, y + 216, 22, sel ? '#ffd23a' : '#fff'); }
    else { text(c, '?', x + 175, y + 100, 90, '#ffd23a'); text(c, 'RANDOM', x + 175, y + 216, 22); }
    c.restore(); if (sel) { c.lineWidth = 5; c.strokeStyle = '#ffd23a'; rr(c, x, y, 350, 240, 16); c.stroke(); }
  }
  if (Game.stageSel < STAGES.length && STAGE_THUMBS[Game.stageSel]) text(c, STAGE_THUMBS[Game.stageSel].s.sub, VW / 2, 700, 18, '#d8d0f0', 'center', 'sans-serif', 4);
}

// ================= battle =================
let STAGE_IMG = null;
function startBattle() {
  B.stage = STAGES[Game.stageIdx](); STAGE_IMG = B.stage.paint(); B.hazards = Game.rules.hazards;
  B.fighters = []; B.projs = []; B.fx = []; B.frame = 0; B.over = false; B.shake = 0; B.slow = 0;
  const live = Game.slots.map((s, i) => ({ s, i })).filter((o) => o.s.type !== 'off' && o.s.ch !== null);
  live.forEach(({ s, i }, k) => { const pad = s.type === 'cpu' ? new Pad('cpu') : padFor(s.src), ch = ROSTER[s.ch]; const lo = s.type === 'cpu' ? { neutral: rand(0, 3) | 0, side: rand(0, 3) | 0, up: rand(0, 3) | 0, down: rand(0, 3) | 0 } : equipOf(ch.id); const f = new Fighter(ch, k, pad, { stocks: Game.rules.stocks, level: Game.rules.level, loadout: lo }); f.tagCol = SLOT_COLS[i]; f.hue = B.fighters.filter((g) => g.ch === f.ch).length * 140; f.tag = s.type === 'cpu' ? 'CPU' : 'P' + (i + 1); f.slotIdx = i; f.face = f.x < 0 ? 1 : -1; B.fighters.push(f); });
  const xs = B.fighters.map((f) => f.x); B.cam = { x: 0, y: -200, z: 0.8 };
  Game.state = 'battle'; Game.countdown = 200; Game.endT = 0; Game.toasts = []; Game.newUnlocks = []; B.punch = 0;
}
function battleStep() {
  if (Game.countdown > 0) { Game.countdown--; const k = Game.countdown; if (k === 180 || k === 120 || k === 60) Audio_.count(false); if (k === 0) Audio_.count(true); for (const f of B.fighters) { f.pad.read(); } B.frame++; updateCam(); return; }
  for (const f of B.fighters) if (!f.cpu && f.pad.hit('start')) { Game.state = 'pause'; Game.pauseSel = 0; Audio_.ui(); return; }
  if (Touch_.on && Touch_.btn.start && !Game._tpause) { Game._tpause = true; Game.state = 'pause'; return; } if (!Touch_.btn.start) Game._tpause = false;
  if (B.slow > 0) { B.slow--; if (B.slow % 3 !== 0) { updateCam(); return; } }
  B.frame++;
  if (B.stage.update) B.stage.update();
  for (const f of B.fighters) { f.ox = f.x; f.oy = f.y; if (f.cpu) aiThink(f); f.step(); if (f.state === 'run' && B.frame % 8 === 0) dust(f.x - f.face * 12, f.y, 1, -f.face); if (f.buffT > 0 && B.frame % 4 === 0) fxAdd({ kind: 'spark', x: f.x + rand(-20, 20), y: f.y - rand(0, f.h), vx: 0, vy: -2, col: f.buffCol || '#ffd23a', life: 16, r: 4 }); }
  for (const p of B.projs) p.update(); B.projs = B.projs.filter((p) => !p.dead && p.t < 2000);
  updateFx(); if (B.punch > 0) B.punch = Math.max(0, B.punch - 0.08); if (B.shake > 0) B.shake *= 0.85; if (B.shake < 0.3) B.shake = 0; if (B.flash > 0) B.flash--;
  updateCam();
  const alive = B.fighters.filter((f) => f.stocks > 0 || f.state !== 'dead');
  if (!B.over && alive.length <= 1) { B.over = true; Game.endT = 0; Game.winner = alive[0] || null; B.slow = 60; Audio_.ko(); }
  if (B.over && ++Game.endT > 150) { Game.state = 'results'; Game.resSel = 0; }
}
function updateCam() {
  const fs = B.fighters.filter((f) => f.state !== 'dead'); if (!fs.length) return;
  let l = 1e9, r = -1e9, t = 1e9, b = -1e9; for (const f of fs) { const cx = clamp(f.x, B.stage.blast.l + 100, B.stage.blast.r - 100), cy = clamp(f.y, B.stage.blast.t + 100, B.stage.blast.b - 60); l = Math.min(l, cx - 200); r = Math.max(r, cx + 200); t = Math.min(t, cy - f.h - 160); b = Math.max(b, cy + 120); }
  l = Math.min(l, -380); r = Math.max(r, 380); b = Math.max(b, 140);
  const z = clamp(Math.min(VW / (r - l), (VH - 110) / (b - t)), 0.42, 1.05), cx = (l + r) / 2, cy = (t + b) / 2 + 55 / z;
  B.cam.z = lerp(B.cam.z, z, 0.06); B.cam.x = lerp(B.cam.x, cx, 0.08); B.cam.y = lerp(B.cam.y, cy, 0.08);
}
function battleDraw(c) {
  const cam = B.cam;
  // background with gentle parallax
  c.save(); const pz = 1.12; c.translate(VW / 2, VH / 2); c.scale(pz, pz); c.translate(-VW / 2 - cam.x * 0.04, -VH / 2 - (cam.y + 200) * 0.03); c.drawImage(STAGE_IMG, -40, -40, VW + 80, VH + 80); c.restore();
  c.save();
  const sx = B.shake ? rand(-B.shake, B.shake) : 0, sy = B.shake ? rand(-B.shake, B.shake) : 0;
  const zz = cam.z * (1 + (B.punch || 0) * 0.05); c.translate(VW / 2 + sx, VH / 2 + sy); c.scale(zz, zz); c.translate(-cam.x, -cam.y);
  const al = Game.state === 'battle' && !B.slow ? clamp(acc / (1000 / 60), 0, 1) : 1; // render between simulation steps for smooth motion
  const real = B.fighters.map((f) => [f.x, f.y]); for (const f of B.fighters) if (f.ox !== undefined && Math.abs(f.x - f.ox) < 120 && Math.abs(f.y - f.oy) < 120) { f.x = lerp(f.ox, f.x, al); f.y = lerp(f.oy, f.y, al); }
  if (B.stage.drawBelow) B.stage.drawBelow(c);
  B.stage.drawStage(c);
  for (const f of B.fighters) if (f.ground && f.state !== 'dead') { c.save(); c.globalAlpha = 0.25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(f.x, f.ground.y + 2, f.w * 0.6, 6, 0, 0, TAU); c.fill(); c.restore(); }
  for (const p of B.projs) p.draw(c);
  for (const f of B.fighters) drawFighter(c, f);
  drawFx(c);
  B.fighters.forEach((f, i) => { f.x = real[i][0]; f.y = real[i][1]; });
  for (const f of B.fighters) if (f.state !== 'dead') { const y = f.y - f.h - 26; poly(c, [[f.x - 8, y + 6], [f.x + 8, y + 6], [f.x, y + 16]], f.tagCol, 2); text(c, f.tag, f.x, y - 6, 18, f.tagCol, 'center', 'Bungee', 4); }
  c.restore();
  // fighters off-screen get a bubble at the edge
  for (const f of B.fighters) { if (f.state === 'dead') continue; const fx = (f.x - cam.x) * cam.z + VW / 2, fy = (f.cy - cam.y) * cam.z + VH / 2; if (fx > -10 && fx < VW + 10 && fy > -10 && fy < VH + 10) continue; const bx = clamp(fx, 50, VW - 50), by = clamp(fy, 50, VH - 190); c.save(); circle(c, bx, by, 40, 'rgba(20,16,30,0.8)', 4); c.strokeStyle = f.tagCol; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(bx, by, 40, 0, TAU); c.clip(); drawPreview(c, f.ch, bx, by + 30, 0.42, f.slot, f.state === 'hitstun' ? 'hitstun' : 'air', f.face); c.restore(); }
  if (B.flash > 0) { c.fillStyle = `rgba(255,255,255,${B.flash * 0.08})`; c.fillRect(0, 0, VW, VH); }
  drawHUD(c);
  if (Game.countdown > 0) { const k = Math.ceil(Game.countdown / 60) - 1, s = k > 0 ? String(k) : 'GO!', ph = (Game.countdown % 60) / 60; if (Game.countdown < 200) { c.save(); c.globalAlpha = Math.min(1, ph * 3); text(c, s, VW / 2, VH / 2 - 40, 140 * (0.8 + ph * 0.4), k > 0 ? '#ffd23a' : '#ff4a4a', 'center', 'Bungee', 16); c.restore(); } }
  if (B.over) { const k = Math.min(1, Game.endT / 20); c.save(); c.globalAlpha = k; text(c, 'GAME!', VW / 2, VH / 2 - 60, 150 * (2 - k), '#ffd23a', 'center', 'Bungee', 18); c.restore(); }
  if (Touch_.on && Game.state === 'battle') drawTouch(c);
  drawToasts(c);
}
function drawToasts(c) { Game.toasts = Game.toasts.filter((t) => ++t.t < 200); Game.toasts.forEach((t, i) => { const a = Math.min(1, t.t / 10, (200 - t.t) / 20); c.save(); c.globalAlpha = a; const y = 60 + i * 44; c.font = '20px Bungee, Impact, sans-serif'; const w = c.measureText(t.s).width + 40; rr(c, VW / 2 - w / 2, y - 18, w, 36, 10); fillOut(c, 'rgba(20,16,34,0.9)', 4); text(c, t.s, VW / 2, y + 1, 20, t.col, 'center', 'Bungee', 4); c.restore(); }); }
function pctCol(p) { const k = clamp(p / 150, 0, 1); return `rgb(255,${255 - k * 200 | 0},${255 - k * 255 | 0})`; }
function drawHUD(c) {
  const n = B.fighters.length, W = 250, gap = 20, x0 = VW / 2 - (n * W + (n - 1) * gap) / 2;
  B.fighters.forEach((f, i) => {
    const x = x0 + i * (W + gap), y = VH - 104; c.save(); c.globalAlpha = f.stocks > 0 || f.state !== 'dead' ? 1 : 0.4;
    rr(c, x, y, W, 90, 14); fillOut(c, 'rgba(20,16,34,0.82)', 5); rr(c, x, y, 10, 90, 4); c.fillStyle = f.tagCol; c.fill();
    c.save(); rr(c, x + 12, y + 6, 78, 78, 10); c.clip(); c.fillStyle = shade(f.ch.cols[0], -0.3); c.fillRect(x + 12, y + 6, 78, 78); drawPreview(c, f.ch, x + 50, y + 122, 0.8, f.slot, f.state === 'hitstun' ? 'hitstun' : 'idle'); c.restore();
    const shakeP = f.state === 'hitstun' && f.hitlag > 0 ? rand(-3, 3) : 0;
    text(c, Math.floor(f.pct) + '%', x + 172 + shakeP, y + 40 + shakeP, 40, pctCol(f.pct), 'center', 'Bungee', 7);
    text(c, f.ch.name, x + 172, y + 70, 15, '#fff', 'center', 'Bungee', 4);
    for (let s = 0; s < Math.min(f.stocks, 6); s++) circle(c, x + 108 + s * 16, y + 12, 6, f.ch.cols[1], 2.5); if (f.stocks > 6) text(c, '×' + f.stocks, x + 216, y + 12, 12, '#fff', 'center', 'Bungee', 3);
    c.restore();
  });
}
function drawTouch(c) {
  c.save(); c.globalAlpha = 0.55;
  if (Touch_.stickId !== null) { circle(c, Touch_.sx, Touch_.sy, 70, 'rgba(255,255,255,0.12)', 3); circle(c, clamp(Touch_.x, Touch_.sx - 60, Touch_.sx + 60), clamp(Touch_.y, Touch_.sy - 60, Touch_.sy + 60), 32, 'rgba(255,255,255,0.5)', 3); }
  else text(c, 'DRAG HERE TO MOVE', 200, 620, 16, '#fff', 'center', 'Bungee', 3);
  for (const k in TOUCH_BTNS) { const [x, y, r, l] = TOUCH_BTNS[k]; circle(c, x, y, r, Touch_.btn[k] ? '#ffd23a' : 'rgba(40,30,60,0.8)', 4); text(c, l, x, y + 2, r * 0.42, '#fff', 'center', 'Bungee', 3); }
  c.restore();
}
// ================= pause & results =================
function pauseStep() {
  readMenuPads(); for (const f of B.fighters) if (!f.cpu) f.pad.read();
  const ty = anyTapY(); if (ty) { Game.pauseSel = (Game.pauseSel + ty + 3) % 3; Audio_.ui(); }
  let go = anyHit('atk') || anyHit('jump') ? Game.pauseSel : -1; if (anyHit('start')) go = 0;
  ['RESUME', 'RESTART', 'QUIT TO SELECT'].forEach((s, i) => { if (clicked(490, 270 + i * 86, 300, 66)) go = i; });
  if (go === 0) Game.state = 'battle'; else if (go === 1) startBattle(); else if (go === 2) Game.state = 'select';
}
function pauseDraw(c) { battleDraw(c); c.fillStyle = 'rgba(10,6,20,0.7)'; c.fillRect(0, 0, VW, VH); text(c, 'PAUSED', VW / 2, 180, 70, '#ffd23a'); ['RESUME', 'RESTART', 'QUIT TO SELECT'].forEach((s, i) => button(c, s, 490, 270 + i * 86, 300, 66, Game.pauseSel === i)); }
function resultsStep() {
  readMenuPads();
  const tx = anyTapX(); if (tx) { Game.resSel = (Game.resSel + 1) % 2; Audio_.ui(); }
  let go = anyHit('atk') || anyHit('jump') || anyHit('start') ? Game.resSel : -1;
  if (clicked(360, 630, 260, 66)) go = 0; if (clicked(660, 630, 260, 66)) go = 1;
  if (go === 0) startBattle(); else if (go === 1) Game.state = 'select';
}
function resultsDraw(c) {
  bgMenu(c); const w = Game.winner;
  if (w) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 300, 420, 300, w.ch.cols[2]); c.restore(); drawPreview(c, w.ch, 300, 560, 3, w.slot, 'idle'); text(c, w.ch.name + ' WINS!', 300, 110, 60, w.ch.cols[1], 'center', 'Bungee', 10); text(c, w.tag, 300, 170, 30, w.tagCol); }
  else text(c, 'NO CONTEST', 300, 120, 60, '#fff');
  const fs = B.fighters.slice().sort((a, b) => (b.stocks - a.stocks) || (b.kos - a.kos));
  text(c, 'RESULTS', 880, 90, 40, '#ffd23a');
  ['', 'KOs', 'FALLS', 'DAMAGE'].forEach((s, j) => text(c, s, 700 + j * 120, 150, 18, '#ff4a4a', 'center', 'Bungee', 4));
  fs.forEach((f, i) => { const y = 200 + i * 90; rr(c, 600, y - 34, 580, 70, 12); fillOut(c, 'rgba(20,16,34,0.8)', 4); text(c, `${i + 1}. ${f.ch.name}`, 690, y, 20, f.tagCol, 'center', 'Bungee', 4); text(c, String(f.kos), 820, y, 26); text(c, String(f.falls), 940, y, 26); text(c, Math.round(f.dmgDone) + '%', 1060, y, 26); });
  Game.newUnlocks.forEach((s, i) => text(c, '★ ' + s, 880, 560 + i * 26 - (Game.newUnlocks.length - 1) * 13, 16, '#8aff8a', 'center', 'Bungee', 4));
  drawToasts(c);
  button(c, 'REMATCH', 360, 630, 260, 66, Game.resSel === 0); button(c, 'CHARACTERS', 660, 630, 260, 66, Game.resSel === 1);
}

// ================= main loop =================
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (Game.state !== 'battle' && Game.state !== 'pause') B.frame++;
    if (Game.state === 'title') titleStep(); else if (Game.state === 'controls') controlsStep(); else if (Game.state === 'select') selectStep(); else if (Game.state === 'loadout') loadoutStep(); else if (Game.state === 'stage') stageStep(); else if (Game.state === 'battle') battleStep(); else if (Game.state === 'pause') pauseStep(); else if (Game.state === 'results') resultsStep();
    Mouse.clicked = false; KeyHits.clear();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(S, 0, 0, S, OX, OY); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
  const st = Game.state;
  if (st === 'title') titleDraw(ctx); else if (st === 'controls') controlsDraw(ctx); else if (st === 'select') selectDraw(ctx); else if (st === 'loadout') loadoutDraw(ctx); else if (st === 'stage') stageDraw(ctx); else if (st === 'battle') battleDraw(ctx); else if (st === 'pause') pauseDraw(ctx); else if (st === 'results') resultsDraw(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
B.stage = STAGES[0]();
window.__oc = { Game, B, startBattle, ROSTER, STAGES };
requestAnimationFrame(frame);
