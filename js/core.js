'use strict';
// OMNICLASH core: canvas, scaling, input (keyboard, gamepads, touch, mouse), audio, helpers.
const VW = 1280, VH = 720, TAU = Math.PI * 2;
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
let S = 1, OX = 0, OY = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  S = Math.min(canvas.width / VW, canvas.height / VH); OX = (canvas.width - VW * S) / 2; OY = (canvas.height - VH * S) / 2;
}
window.addEventListener('resize', resize); resize();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0), pick = (a) => a[(Math.random() * a.length) | 0];
const isTouch = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;

// ---------------- input ----------------
// Every "controller" yields the same virtual pad each frame: {x, y, jump, atk, spc, shd, start} plus "pressed" edges.
const Keys = new Set(), KeyHits = new Set();
window.addEventListener('keydown', (e) => { if (!Keys.has(e.code)) KeyHits.add(e.code); Keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); Audio_.unlock(); });
window.addEventListener('keyup', (e) => Keys.delete(e.code));
window.addEventListener('blur', () => Keys.clear());
const KEYMAPS = {
  k1: { name: 'Keys 1', l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], jump: ['Space'], atk: ['KeyJ'], spc: ['KeyK'], shd: ['KeyL', 'ShiftLeft'], start: ['Escape', 'Enter'] },
  k2: { name: 'Keys 2', l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], jump: ['Slash', 'Numpad0'], atk: ['Comma', 'Numpad1'], spc: ['Period', 'Numpad2'], shd: ['ShiftRight', 'Numpad3'], start: ['Backspace'] },
};
const Touch_ = { on: false, sx: 0, sy: 0, x: 0, y: 0, stickId: null, btn: {}, ids: {} };
const TOUCH_BTNS = { atk: [1060, 590, 62, 'ATK'], spc: [1180, 520, 56, 'SPC'], jump: [1170, 650, 52, 'JUMP'], shd: [950, 650, 44, 'SHLD'], start: [1230, 40, 28, '❚❚'] };
const Mouse = { x: 0, y: 0, down: false, clicked: false };
function toLogical(cx, cy) { const r = canvas.getBoundingClientRect(); return [((cx - r.left) * DPR - OX) / S, ((cy - r.top) * DPR - OY) / S]; }
canvas.addEventListener('mousemove', (e) => { [Mouse.x, Mouse.y] = toLogical(e.clientX, e.clientY); });
canvas.addEventListener('mousedown', (e) => { [Mouse.x, Mouse.y] = toLogical(e.clientX, e.clientY); Mouse.down = true; Mouse.clicked = true; Audio_.unlock(); });
window.addEventListener('mouseup', () => (Mouse.down = false));
function touchUpdate(e) {
  e.preventDefault(); Audio_.unlock();
  Touch_.on = true; const seen = new Set();
  for (const t of e.touches) {
    const [x, y] = toLogical(t.clientX, t.clientY); seen.add(t.identifier);
    if (Touch_.ids[t.identifier] === undefined) { // new touch
      if (Game.state !== 'battle') { Mouse.x = x; Mouse.y = y; Mouse.clicked = true; Touch_.ids[t.identifier] = 'tap'; continue; }
      let hit = null; for (const k in TOUCH_BTNS) { const [bx, by, r] = TOUCH_BTNS[k]; if (Math.hypot(x - bx, y - by) < r + 18) hit = k; }
      if (hit) Touch_.ids[t.identifier] = hit; else if (x < VW * 0.5 && Touch_.stickId === null) { Touch_.ids[t.identifier] = 'stick'; Touch_.stickId = t.identifier; Touch_.sx = x; Touch_.sy = y; Touch_.x = x; Touch_.y = y; } else Touch_.ids[t.identifier] = 'none';
    }
    if (Touch_.ids[t.identifier] === 'stick') { Touch_.x = x; Touch_.y = y; }
  }
  for (const id in Touch_.ids) if (!seen.has(+id)) { if (+id === Touch_.stickId) Touch_.stickId = null; delete Touch_.ids[id]; }
  Touch_.btn = {}; for (const id in Touch_.ids) Touch_.btn[Touch_.ids[id]] = true;
}
for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(ev, touchUpdate, { passive: false });

class Pad { // one virtual controller; source is 'k1' | 'k2' | 'pad0'..'pad3' | 'touch' | 'cpu'
  constructor(src) { this.src = src; this.cur = { x: 0, y: 0 }; this.prev = { x: 0, y: 0 }; this.ai = null; }
  read() {
    const s = this.src, o = { x: 0, y: 0, jump: false, atk: false, spc: false, shd: false, start: false };
    if (KEYMAPS[s]) { const m = KEYMAPS[s], dn = (a) => m[a].some((c) => Keys.has(c) || KeyHits.has(c)); o.x = (dn('r') ? 1 : 0) - (dn('l') ? 1 : 0); o.y = (dn('d') ? 1 : 0) - (dn('u') ? 1 : 0); for (const b of ['jump', 'atk', 'spc', 'shd', 'start']) o[b] = dn(b); if (s === 'k1' && Touch_.on) Object.assign(o, this.touch(o)); }
    else if (s.startsWith('pad')) { const gp = (navigator.getGamepads ? navigator.getGamepads() : [])[+s.slice(3)]; if (gp) { const b = (i) => gp.buttons[i] && gp.buttons[i].pressed; let x = gp.axes[0] || 0, y = gp.axes[1] || 0; if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1; o.x = Math.abs(x) > 0.3 ? x : 0; o.y = Math.abs(y) > 0.4 ? y : 0; o.jump = b(0) || b(3); o.atk = b(2); o.spc = b(1); o.shd = b(4) || b(5) || b(6) || b(7); o.start = b(9); const cx = gp.axes[2] || 0, cy = gp.axes[3] || 0; if (Math.hypot(cx, cy) > 0.6) { o.x = cx; o.y = cy; o.atk = true; } } }
    else if (s === 'touch') Object.assign(o, this.touch(o));
    else if (s === 'cpu' && this.ai) Object.assign(o, this.ai);
    this.prev = this.cur; this.cur = o;
    return o;
  }
  touch(o) {
    if (!Touch_.on) return {};
    const r = {}; if (Touch_.stickId !== null) { const dx = Touch_.x - Touch_.sx, dy = Touch_.y - Touch_.sy, d = Math.hypot(dx, dy); r.x = d > 14 ? clamp(dx / 60, -1, 1) : 0; r.y = d > 14 ? clamp(dy / 60, -1, 1) : 0; if (Math.abs(r.y) < 0.45) r.y = 0; if (Math.abs(r.x) < 0.3) r.x = 0; }
    for (const b of ['jump', 'atk', 'spc', 'shd', 'start']) r[b] = o[b] || !!Touch_.btn[b];
    return r;
  }
  hit(b) { return this.cur[b] && !this.prev[b]; }
  // direction "flicks" for menus
  tapX() { const c = Math.abs(this.cur.x) > 0.5 ? sign(this.cur.x) : 0, p = Math.abs(this.prev.x) > 0.5 ? sign(this.prev.x) : 0; return c !== p ? c : 0; }
  tapY() { const c = Math.abs(this.cur.y) > 0.5 ? sign(this.cur.y) : 0, p = Math.abs(this.prev.y) > 0.5 ? sign(this.prev.y) : 0; return c !== p ? c : 0; }
}
function padsConnected() { const out = []; const gps = navigator.getGamepads ? navigator.getGamepads() : []; for (let i = 0; i < 4; i++) if (gps[i]) out.push('pad' + i); return out; }

// ---------------- audio: everything synthesised ----------------
const Audio_ = {
  ac: null, master: null, muted: false,
  unlock() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ac.createGain(); this.master.gain.value = 0.45; this.master.connect(this.ac.destination); } catch (e) { this.ac = null; } },
  tone(f0, f1, dur, type = 'square', vol = 0.3, delay = 0) { if (!this.ac || this.muted) return; const t = this.ac.currentTime + delay, o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02); },
  noise(dur, vol = 0.3, hp = 400, delay = 0) { if (!this.ac || this.muted) return; const t = this.ac.currentTime + delay, n = Math.floor(this.ac.sampleRate * dur), b = this.ac.createBuffer(1, n, this.ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b; s.connect(f); f.connect(g); g.connect(this.master); s.start(t); },
  hit(k) { this.noise(0.08 + k * 0.1, 0.25 + k * 0.25, 300 - k * 200); this.tone(220 - k * 80, 60, 0.12 + k * 0.1, 'square', 0.15 + k * 0.15); },
  swing() { this.noise(0.08, 0.08, 1800); },
  jump() { this.tone(300, 600, 0.1, 'triangle', 0.12); },
  land() { this.noise(0.05, 0.08, 200); },
  shoot() { this.tone(900, 200, 0.08, 'square', 0.1); },
  boom() { this.noise(0.5, 0.5, 60); this.tone(120, 30, 0.5, 'sawtooth', 0.25); },
  shield() { this.tone(1200, 900, 0.07, 'sine', 0.12); },
  ko() { this.noise(0.9, 0.5, 80); this.tone(400, 40, 0.9, 'sawtooth', 0.3); this.tone(1600, 200, 0.5, 'sine', 0.15, 0.05); },
  ui() { this.tone(700, 900, 0.05, 'square', 0.08); },
  ok() { this.tone(500, 1000, 0.12, 'square', 0.1); this.tone(1000, 1000, 0.12, 'square', 0.08, 0.08); },
  count(final) { this.tone(final ? 880 : 440, final ? 880 : 440, final ? 0.5 : 0.15, 'square', 0.15); },
};

// ---------------- drawing helpers ----------------
const INK = '#14101a';
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fillOut(c, col, lw = 5) { c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); }
function circle(c, x, y, r, col, lw = 4) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } c.fillStyle = col; c.fill(); }
function poly(c, pts, col, lw = 4) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (lw) { c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } c.fillStyle = col; c.fill(); }
function bone(c, x0, y0, x1, y1, w, col) { // a limb segment: an outlined capsule
  c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = w + 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
  // a soft highlight along the lit side, and a shadow along the other
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, o = w * 0.22, s = nx + ny < 0 ? 1 : -1;
  c.lineWidth = w * 0.3; c.strokeStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(x0 + nx * o * s, y0 + ny * o * s); c.lineTo(x1 + nx * o * s, y1 + ny * o * s); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(x0 - nx * o * s, y0 - ny * o * s); c.lineTo(x1 - nx * o * s, y1 - ny * o * s); c.stroke();
}
function text(c, s, x, y, size, col = '#fff', align = 'center', font = 'Bungee', outline = 6) {
  c.font = `${size}px ${font}, Impact, sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
  if (outline) { c.lineJoin = 'round'; c.lineWidth = outline; c.strokeStyle = INK; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
function glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function shade(hex, k) { // lighten (k>0) or darken (k<0) a #rrggbb colour
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
