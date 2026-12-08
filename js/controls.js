'use strict';
// TouchPad controls, key remapping, and accessibility (colour-vision filters, reduced flashing).

// ---------- device choice: phone (touch menus + joystick) or PC (mouse + keyboard) ----------
function isPhone() { return typeof Opts !== 'undefined' && Opts.d.device === 'phone'; }
function looksLikePhone() { return ('ontouchstart' in window || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches; }
function portrait() { return isPhone() && innerHeight > innerWidth; }
function goFullscreen() { // must run inside a touch/click handler
  try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
}
const Device = { sel: 0 };
function chooseDevice(kind) {
  Opts.d.device = kind; if (kind === 'phone' && Opts.d.lowfx === undefined) Opts.d.lowfx = true;
  Opts.write(); TouchPad.on = kind === 'phone'; Game.state = 'title'; Game.t = 0; Sfx.click();
}
function updateDevice() {
  if (Input.hit('left') || Input.hit('right')) { Device.sel ^= 1; Sfx.click(); }
  for (const r of uiRects) if (r.act === 'device' && clickIn(r)) { chooseDevice(r.kind); return; }
  if (Input.hit('confirm')) chooseDevice(Device.sel ? 'pc' : 'phone');
}
function drawDevice() {
  ctx.fillStyle = '#0a0606'; ctx.fillRect(0, 0, VW, VH);
  txt(ctx, 'HELLWARD', VW / 2, 110, 64, '#f2d27a', 'center', F_TITLE, 10);
  txt(ctx, 'How are you playing?', VW / 2, 190, 32, '#f4e6c0', 'center', F_TITLE);
  [['phone', 'PHONE / TABLET', 'Touch menus  •  joystick and buttons'], ['pc', 'PC / LAPTOP', 'Mouse to aim  •  keyboard or gamepad']].forEach(([kind, title, sub], i) => {
    const R = { x: 170 + i * 500, y: 250, w: 440, h: 330, act: 'device', kind }; uiRects.push(R);
    const on = Device.sel === i || hoverIn(R);
    hudPlate(R.x, R.y, R.w, R.h, 3000 + i);
    if (on) { ctx.save(); ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 5; ctx.strokeRect(R.x - 6, R.y - 6, R.w + 12, R.h + 12); ctx.restore(); }
    const cx = R.x + R.w / 2, cy = R.y + 130;
    ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = on ? '#ffd36a' : '#c9b48a'; ctx.fillStyle = 'rgba(0,0,0,0.4)';
    if (kind === 'phone') { ctx.beginPath(); ctx.roundRect(cx - 110, cy - 58, 220, 116, 18); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx - 66, cy + 12, 24, 0, TAU); ctx.stroke(); for (const [bx, by] of [[cx + 60, cy + 22], [cx + 82, cy - 8]]) { ctx.beginPath(); ctx.arc(bx, by, 13, 0, TAU); ctx.stroke(); } }
    else { ctx.beginPath(); ctx.roundRect(cx - 120, cy - 70, 240, 130, 8); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 150, cy + 76); ctx.lineTo(cx + 150, cy + 76); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 60, cy - 10); ctx.lineTo(cx + 60, cy + 26); ctx.lineTo(cx + 70, cy + 18); ctx.lineTo(cx + 80, cy + 34); ctx.stroke(); }
    ctx.restore();
    txt(ctx, title, cx, R.y + 250, 34, on ? '#ffd36a' : '#f4e6c0', 'center', F_TITLE);
    txt(ctx, sub, cx, R.y + 292, 18, '#c9b48a');
  });
  txt(ctx, 'You can change this later in Options', VW / 2, 640, 18, '#9a8f86');
}
function drawRotate() {
  ctx.fillStyle = '#0a0606'; ctx.fillRect(0, 0, VW, VH);
  const t = Game.t || 0, a = Math.min(1, (Math.sin(t * 2) + 1) / 2) * (Math.PI / 2);
  ctx.save(); ctx.translate(VW / 2, 300); ctx.rotate(-a); ctx.lineWidth = 10; ctx.strokeStyle = '#ffd36a'; ctx.beginPath(); ctx.roundRect(-70, -120, 140, 240, 22); ctx.stroke(); ctx.restore();
  txt(ctx, 'Turn your phone sideways', VW / 2, 520, 56, '#f4e6c0', 'center', F_TITLE);
  txt(ctx, 'HELLWARD is played in landscape', VW / 2, 590, 28, '#c9b48a');
}
// aim assist on phones: snap the fire stick toward the nearest heretic within a cone
function assistAim(a) {
  const p = G.player; if (!p) return a;
  const sh = p.shoulder(); let best = null, bd = 0.42;
  const consider = (x, y) => { const d = Math.hypot(x - sh.x, y - sh.y); if (d > 900) return; let da = Math.atan2(y - sh.y, x - sh.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const sc = Math.abs(da) + d / 6000; if (sc < bd) { bd = sc; best = Math.atan2(y - sh.y, x - sh.x); } };
  for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.cage && !e.intangible) consider(e.cx, e.cy);
  if (G.boss && G.boss.alive && G.boss.alive()) { const r = G.boss.box(); consider(r.x + r.w / 2, r.y + r.h / 2); }
  return best === null ? a : best;
}

// ---------- touch ----------
const TouchPad = {
  on: false, roles: new Map(), held: new Set(), hits: new Set(), ax: 0, ay: 0, aim: null, stick: null, aimC: null, toLogical: null,
  BTN: { jump: [1190, 620, 64, 'JUMP'], swap: [1196, 476, 48, 'SWAP'], melee: [1076, 404, 48, 'SLASH'], honk: [1200, 352, 36, 'ROAR'], holy: [1086, 300, 38, 'FURY'], pause: [1236, 150, 30, 'II'] },
  AIM: [950, 572, 112],
  init(canvas, toLogical) {
    this.toLogical = toLogical;
    const opt = { passive: false };
    canvas.style.touchAction = 'none';
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault(); if (window.Sfx) Sfx.init();
      if (!isPhone() && this.inPlay() && typeof Opts !== 'undefined') { Opts.d.device = 'phone'; Opts.write(); this.on = true; if (window.G && G.text && G.player) G.text(G.player.cx, G.player.y - 60, 'TOUCH CONTROLS ON', '#ffe27a', 26); } // a touch in play means a phone
      if (isPhone()) goFullscreen();
      for (const t of e.changedTouches) this.start(t);
    }, opt);
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) this.move(t); }, opt);
    const end = (e) => { e.preventDefault(); for (const t of e.changedTouches) this.end(t); };
    canvas.addEventListener('touchend', end, opt); canvas.addEventListener('touchcancel', end, opt);
  },
  inPlay() { return typeof Game !== 'undefined' && Game.state === 'play'; },
  start(t) {
    const p = this.toLogical(t.clientX, t.clientY);
    if (!this.inPlay() || !isPhone()) { // menus, or PC mode: a tap is a click
      Input.mx = p.x; Input.my = p.y; Input.mLHit = true; Input.mL = true; Input.mouseActive = !isPhone(); Input.anyHit = true; this.roles.set(t.identifier, { kind: 'tap' }); return;
    }
    Input.mouseActive = false;
    for (const [a, [bx, by, r]] of Object.entries(this.BTN)) if (Math.hypot(p.x - bx, p.y - by) < r * 1.25) { this.roles.set(t.identifier, { kind: 'btn', a }); this.held.add(a); this.hits.add(a); return; }
    const [ax, ay, ar] = this.AIM;
    if (Math.hypot(p.x - ax, p.y - ay) < ar * 1.35) { this.roles.set(t.identifier, { kind: 'aim' }); this.aimC = { x: ax, y: ay }; this.moveAim(p); this.held.add('shoot'); this.hits.add('shoot'); return; }
    if (p.x < VW * 0.5) { this.roles.set(t.identifier, { kind: 'move' }); this.stick = { x: p.x, y: p.y, kx: p.x, ky: p.y }; return; }
    this.roles.set(t.identifier, { kind: 'none' });
  },
  move(t) {
    const r = this.roles.get(t.identifier); if (!r) return;
    const p = this.toLogical(t.clientX, t.clientY);
    if (r.kind === 'move' && this.stick) {
      let dx = p.x - this.stick.x, dy = p.y - this.stick.y; const d = Math.hypot(dx, dy), R = 70;
      if (d > R) { this.stick.x += (dx / d) * (d - R); this.stick.y += (dy / d) * (d - R); dx = p.x - this.stick.x; dy = p.y - this.stick.y; }
      this.stick.kx = p.x; this.stick.ky = p.y; this.ax = clamp(dx / R, -1, 1); this.ay = clamp(dy / R, -1, 1);
      for (const [a, on] of [['left', this.ax < -0.3], ['right', this.ax > 0.3], ['down', this.ay > 0.6], ['up', this.ay < -0.6]]) { if (on && !this.held.has(a)) this.hits.add(a); on ? this.held.add(a) : this.held.delete(a); }
    } else if (r.kind === 'aim') this.moveAim(p);
    else if (r.kind === 'tap') { Input.mx = p.x; Input.my = p.y; }
  },
  moveAim(p) { const c = this.aimC; this.aim = Math.hypot(p.x - c.x, p.y - c.y) > 14 ? Math.atan2(p.y - c.y, p.x - c.x) : null; this.aimK = { x: p.x, y: p.y }; },
  end(t) {
    const r = this.roles.get(t.identifier); this.roles.delete(t.identifier); if (!r) return;
    if (r.kind === 'tap') Input.mL = false;
    if (r.kind === 'btn') this.held.delete(r.a);
    if (r.kind === 'aim') { this.held.delete('shoot'); this.aimK = null; }
    if (r.kind === 'move') { this.stick = null; this.ax = this.ay = 0; for (const a of ['left', 'right', 'up', 'down']) this.held.delete(a); }
  },
  endFrame() { this.hits.clear(); },
  aimAngle() { // where the fire stick points (with assist), or the nearest heretic ahead if it was only tapped
    if (!this.held.has('shoot')) return null;
    const p = G.player, a = this.aim !== null ? this.aim : (p ? (p.face > 0 ? 0 : Math.PI) : 0);
    return assistAim(a);
  },
  draw() {
    if (!isPhone() || !this.inPlay()) return;
    ctx.save();
    const ring = (x, y, r, a, label, lit) => {
      ctx.globalAlpha = lit ? 0.85 : 0.62; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = lit ? 'rgba(165,36,26,0.8)' : 'rgba(30,16,12,0.7)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = C.gold; ctx.stroke(); ctx.globalAlpha = 1;
      if (label) txt(ctx, label, x, y + 1, Math.max(12, r * 0.36), '#fff2d0', 'center', F_HUD);
    };
    for (const [a, [x, y, r, label]] of Object.entries(this.BTN)) { if (a === 'holy' && !(G.player && G.player.zeal >= 1)) continue; ring(x, y, r, a, label, this.held.has(a)); }
    const [ax, ay, ar] = this.AIM; ring(ax, ay, ar, 'aim', '', this.held.has('shoot'));
    const k = this.aimK || { x: ax, y: ay }; ring(clamp(k.x, ax - ar, ax + ar), clamp(k.y, ay - ar, ay + ar), 34, null, 'FIRE', this.held.has('shoot'));
    if (this.stick) { ring(this.stick.x, this.stick.y, 70, null, '', false); ring(this.stick.kx, this.stick.ky, 30, null, '', true); }
    else { ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(200, VH - 220, 60, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#fff2d0'; ctx.setLineDash([8, 8]); ctx.stroke(); ctx.setLineDash([]); txt(ctx, 'drag to move', 200, VH - 220, 18, '#fff2d0'); }
    ctx.restore();
  },
};

// ---------- key remapping ----------
const REMAP = [['left', 'Move left'], ['right', 'Move right'], ['up', 'Look up'], ['down', 'Crouch / drop'], ['jump', 'Jump / glide'], ['shoot', 'Fire'], ['melee', 'Melee'], ['swap', 'Next weapon'], ['honk', 'War roar'], ['holy', 'Unleash fury'], ['pause', 'Pause']];
const DEFAULT_BIND = JSON.parse(JSON.stringify(Input.bind));
function applyKeyBinds() {
  const k = (typeof Opts !== 'undefined' && Opts.d.keys) || {};
  for (const [a] of REMAP) Input.bind[a] = DEFAULT_BIND[a].slice();
  for (const a in k) if (Input.bind[a]) Input.bind[a] = [k[a], ...DEFAULT_BIND[a].filter((c) => c !== k[a] && c.startsWith('Arrow'))];
}
function keyName(code) { return !code ? '—' : code.replace(/^Key/, '').replace(/^Digit/, '').replace('Arrow', '').replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift').replace('ControlLeft', 'L-Ctrl').replace('Space', 'SPACE'); }
const Remap = { sel: 0, wait: null };
function updateRemap() { // called while the Controls panel is open; returns true if it consumed input
  const I = Input, n = REMAP.length + 1;
  if (Remap.wait) {
    for (const code of I.hits) {
      if (code === 'Escape') { Remap.wait = null; return true; }
      Opts.d.keys = Opts.d.keys || {}; Opts.d.keys[Remap.wait] = code; Opts.write(); applyKeyBinds(); Remap.wait = null; Sfx.click(); return true;
    }
    return true;
  }
  if (I.hits.has('ArrowUp') || I.hits.has('KeyW')) { Remap.sel = (Remap.sel + n - 1) % n; Sfx.click(); }
  if (I.hits.has('ArrowDown') || I.hits.has('KeyS')) { Remap.sel = (Remap.sel + 1) % n; Sfx.click(); }
  let act = I.hits.has('Enter') ? Remap.sel : -1;
  for (const r of uiRects) if (r.act === 'remap' && clickIn(r)) act = r.i;
  if (act === REMAP.length) { Opts.d.keys = {}; Opts.write(); applyKeyBinds(); Sfx.bell(); return true; }
  if (act >= 0) { Remap.sel = act; Remap.wait = REMAP[act][0]; Sfx.click(); return true; }
  return false;
}
function drawRemap(x0, y0) {
  txt(ctx, 'Rebind Controls', x0 + 220, y0, 30, '#3a2410', 'center', F_TITLE, 0);
  REMAP.forEach(([a, label], i) => {
    const y = y0 + 34 + i * 25, R = { x: x0, y: y - 12, w: 440, h: 24, act: 'remap', i }; uiRects.push(R);
    if (i === Remap.sel || hoverIn(R)) { ctx.fillStyle = 'rgba(165,36,26,0.18)'; ctx.fillRect(R.x, R.y, R.w, R.h); }
    txt(ctx, label, x0 + 20, y, 17, '#2a180c', 'left', F_HUD, 0);
    const waiting = Remap.wait === a;
    txt(ctx, waiting ? 'press a key…' : keyName(Input.bind[a][0]), x0 + 420, y, 17, waiting ? '#b3261e' : '#7a1a12', 'right', F_HUD, 0);
  });
  const y = y0 + 34 + REMAP.length * 25, R = { x: x0, y: y - 12, w: 440, h: 24, act: 'remap', i: REMAP.length }; uiRects.push(R);
  if (Remap.sel === REMAP.length || hoverIn(R)) { ctx.fillStyle = 'rgba(165,36,26,0.18)'; ctx.fillRect(R.x, R.y, R.w, R.h); }
  txt(ctx, 'Reset to defaults', x0 + 220, y, 17, '#5a2010', 'center', F_HUD, 0);
}

// ---------- accessibility ----------
const CB_MODES = ['Off', 'Protanopia', 'Deuteranopia', 'Tritanopia'];
const CB_MATRIX = {
  Protanopia: '1 0 0 0 0  0.4789 0.4769 0.0442 0 0  0.5973 -0.6887 1.0914 0 0  0 0 0 1 0',
  Deuteranopia: '1 0 0 0 0  0.1628 0.7250 0.1122 0 0  0.4547 -0.6454 1.1907 0 0  0 0 0 1 0',
  Tritanopia: '0.7412 -0.4072 0.6660 0 0  0.0751 0.5852 0.3397 0 0  0 0 1 0 0  0 0 0 1 0',
};
function applyColourVision() {
  const mode = CB_MODES[(Opts.d.cb || 0) % CB_MODES.length], cv = document.getElementById('c');
  if (!document.getElementById('cbsvg')) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'cbsvg'; svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
    svg.innerHTML = Object.entries(CB_MATRIX).map(([k, m]) => `<filter id="cb-${k}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${m}"/></filter>`).join('');
    document.body.appendChild(svg);
  }
  if (cv) cv.style.filter = mode === 'Off' ? '' : `url(#cb-${mode})`;
}
