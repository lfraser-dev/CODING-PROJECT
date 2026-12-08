'use strict';
// ---------- maths ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const sgn = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const ptInRect = (x, y, r, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function hash(n) { // deterministic -1..1
  n |= 0; n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n ^= n >>> 16;
  return ((n >>> 0) / 4294967295) * 2 - 1;
}

// ---------- input: keyboard, mouse, gamepad ----------
const Input = {
  keys: new Set(), hits: new Set(),
  mx: 640, my: 360, mouseActive: false, mL: false, mR: false, mLHit: false, mRHit: false,
  pad: null, padPrev: [], padHits: new Set(), anyHit: false,
  bind: {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
    jump: ['Space'], shoot: ['KeyK'], melee: ['KeyJ'], dash: [], swap: ['KeyQ', 'Tab'],
    honk: ['KeyE'], holy: ['KeyF'], pause: ['Escape', 'KeyP'], mute: ['KeyM'], confirm: ['Space', 'Enter'],
  },
  padBind: { jump: [0], melee: [2], swap: [1, 5], honk: [3], holy: [4], shoot: [7], pause: [9], confirm: [0, 9] },
  wheel: 0,
  init(canvas, toLogical) {
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (window.Sfx) Sfx.init();
      if (!e.repeat) { this.keys.add(e.code); this.hits.add(e.code); this.anyHit = true; }
      if (e.code === 'KeyK' || e.code === 'KeyJ') this.mouseActive = false;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel = Math.sign(e.deltaY); }, { passive: false });
    addEventListener('blur', () => { this.keys.clear(); this.mL = this.mR = false; });
    canvas.addEventListener('mousemove', (e) => { const p = toLogical(e.clientX, e.clientY); this.mx = p.x; this.my = p.y; this.mouseActive = true; });
    canvas.addEventListener('mousedown', (e) => {
      if (window.Sfx) Sfx.init();
      const p = toLogical(e.clientX, e.clientY); this.mx = p.x; this.my = p.y;
      if (e.button === 0) { this.mL = true; this.mLHit = true; }
      if (e.button === 2) { this.mR = true; this.mRHit = true; }
      this.mouseActive = true; this.anyHit = true; e.preventDefault();
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mL = false; if (e.button === 2) this.mR = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },
  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (const g of pads) if (g && g.connected) { p = g; break; }
    this.pad = p; this.padHits.clear();
    if (!p) return;
    p.buttons.forEach((b, i) => {
      const d = b.pressed || b.value > 0.5;
      if (d && !this.padPrev[i]) { this.padHits.add(i); this.anyHit = true; if (window.Sfx) Sfx.init(); }
      this.padPrev[i] = d;
    });
    const ax = p.axes;
    if (Math.abs(ax[0]) > 0.3 || Math.abs(ax[2] || 0) > 0.3 || Math.abs(ax[3] || 0) > 0.3) this.mouseActive = false;
  },
  padDown(i) { const b = this.pad && this.pad.buttons[i]; return !!b && (b.pressed || b.value > 0.5); },
  down(a) {
    if (typeof TouchPad !== 'undefined' && TouchPad.held.has(a)) return true;
    if (this.bind[a] && this.bind[a].some((k) => this.keys.has(k))) return true;
    if (a === 'shoot' && this.mL) return true;
    if (a === 'melee' && this.mR) return true;
    if (this.padBind[a] && this.padBind[a].some((i) => this.padDown(i))) return true;
    if (this.pad) {
      const ax = this.pad.axes;
      if (a === 'left' && (ax[0] < -0.35 || this.padDown(14))) return true;
      if (a === 'right' && (ax[0] > 0.35 || this.padDown(15))) return true;
      if (a === 'up' && (ax[1] < -0.5 || this.padDown(12))) return true;
      if (a === 'down' && (ax[1] > 0.5 || this.padDown(13))) return true;
    }
    return false;
  },
  hit(a) {
    if (typeof TouchPad !== 'undefined' && TouchPad.hits.has(a)) return true;
    if (this.bind[a] && this.bind[a].some((k) => this.hits.has(k))) return true;
    if (a === 'shoot' && this.mLHit) return true;
    if (a === 'melee' && this.mRHit) return true;
    if (this.padBind[a] && this.padBind[a].some((i) => this.padHits.has(i))) return true;
    return false;
  },
  axisX() {
    let x = 0;
    if (this.down('left')) x -= 1;
    if (this.down('right')) x += 1;
    if (this.pad && Math.abs(this.pad.axes[0]) > 0.35) x = clamp(this.pad.axes[0] * 1.3, -1, 1);
    if (typeof TouchPad !== 'undefined' && Math.abs(TouchPad.ax) > 0.15) x = clamp(TouchPad.ax * 1.2, -1, 1);
    return x;
  },
  padAim() {
    if (typeof TouchPad !== 'undefined' && isPhone() && TouchPad.held.has('shoot')) return TouchPad.aimAngle();
    if (!this.pad) return null;
    const x = this.pad.axes[2] || 0, y = this.pad.axes[3] || 0;
    return Math.hypot(x, y) > 0.4 ? Math.atan2(y, x) : null;
  },
  endFrame() { if (typeof TouchPad !== 'undefined') TouchPad.endFrame(); this.hits.clear(); this.mLHit = this.mRHit = false; this.anyHit = false; this.padHits.clear(); },
};
