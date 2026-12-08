'use strict';
// HELLWARD's arsenal art: hell-forged industrial guns in gunmetal with glowing heat vents and red accents.
// Drawn facing +x from the grip, the same convention as the originals (muzzle around x 60..100).
const GM = ['#9aa0a8', '#5a5e66', '#22252a'], DARK = ['#5a5650', '#34302c', '#141210'], RED = ['#d8402a', '#8a1a10', '#3a0806'];
function gm(ctx, pts, seed, cols = GM, o = {}) { gfill(ctx, pts, cols, 0, Math.min(...pts.map((q) => q[1])), 0, Math.max(...pts.map((q) => q[1])), Object.assign({ seed, lw: 2.6, rim: 'rgba(255,220,190,0.55)', rdx: -1.5, rdy: 1.5, rw: 2 }, o)); }
function vent(ctx, x, y, w, h, t, hot = 0) { // a slotted heat vent that glows when the gun is worked hard
  ctx.save(); ctx.fillStyle = INK; ctx.fillRect(x, y, w, h);
  const k = 0.35 + Math.sin(t * 6 + x) * 0.15 + hot;
  for (let i = 0; i < Math.floor(w / 4); i++) { ctx.fillStyle = ART.flash ? ART.flashCol : `rgba(255,${110 + hot * 80},40,${Math.min(1, k)})`; ctx.fillRect(x + 1 + i * 4, y + 1, 2, h - 2); }
  ctx.restore();
}
function hellGrip(ctx, seed) { cel(ctx, [[4, 2], [13, 2], [11, 16], [3, 15]], DARK[1], DARK[2], { seed, lw: 2.4, j: 0.2 }); line(ctx, [[5, 6], [11, 6]], 1, '#0a0808', seed + 1, 0); line(ctx, [[5, 10], [10, 10]], 1, '#0a0808', seed + 2, 0); }
const HELL_GUNS = {
  bolter(ctx, t, mz) { // Hellbore Pistol: a slab-sided hand-cannon
    gm(ctx, [[-2, -9], [44, -10], [48, -5], [48, 3], [-2, 4]], 6001);
    gm(ctx, [[44, -6], [60, -6], [60, 1], [44, 1]], 6002, DARK);
    vent(ctx, 14, -7, 20, 4, t);
    cel(ctx, [[2, -12], [12, -12], [12, -9], [2, -9]], RED[0], RED[1], { seed: 6003, lw: 1.6, j: 0.1 });
    hellGrip(ctx, 6004);
    if (mz > 0) flash(ctx, 64, -2.5, mz, 0.8, '#ffb060');
  },
  scatter(ctx, t, mz) { // Breacher Shotgun: a pump gun with a ribbed heat shield
    cel(ctx, [[-22, -3], [-2, -6], [0, 6], [-20, 8]], '#3a2418', '#1e120a', { seed: 6011, lw: 2.6 });
    gm(ctx, [[-2, -9], [30, -10], [32, 5], [-2, 5]], 6012);
    gm(ctx, [[28, -7], [84, -7], [84, -1], [28, -1]], 6013, DARK);
    gm(ctx, [[34, 0], [70, 0], [70, 6], [34, 6]], 6014, DARK); // magazine tube
    cel(ctx, [[42, -1], [58, -1], [58, 8], [42, 8]], RED[0], RED[1], { seed: 6015, lw: 2, j: 0.1 }); // pump
    for (let i = 0; i < 4; i++) line(ctx, [[44 + i * 4, 0], [44 + i * 4, 7]], 1, INK, 6016 + i, 0);
    vent(ctx, 6, -7, 18, 4, t);
    hellGrip(ctx, 6020);
    if (mz > 0) flash(ctx, 90, -4, mz, 1.3, '#ffb060');
  },
  twin(ctx, t, mz) { // Twin-Bore Scattergun: two fat barrels, a break-action hinge
    cel(ctx, [[-20, -4], [-2, -7], [0, 6], [-18, 9]], '#3a2418', '#1e120a', { seed: 6031, lw: 2.6 });
    gm(ctx, [[-2, -10], [24, -11], [26, 6], [-2, 6]], 6032);
    for (const y of [-11, -3]) { gm(ctx, [[22, y], [76, y], [76, y + 7], [22, y + 7]], 6033 + y, DARK); circ(ctx, 76, y + 3.5, 2.6, INK, 0); }
    line(ctx, [[22, -4], [76, -4]], 1.6, INK, 6036, 0);
    circ(ctx, 22, 0, 3.4, RED[0], 1.8); // hinge pin
    for (let i = 0; i < 3; i++) cel(ctx, [[30 + i * 12, -13], [34 + i * 12, -13], [34 + i * 12, -11], [30 + i * 12, -11]], '#b3261e', '#5a0a08', { seed: 6037 + i, lw: 1, j: 0 });
    hellGrip(ctx, 6040);
    if (mz > 0) { flash(ctx, 82, -7.5, mz, 1.3, '#ffb060'); flash(ctx, 82, 0.5, mz, 1.3, '#ffb060'); }
  },
  gatling(ctx, t, mz, p) { // Rotary Cannon: four spinning barrels, a drum, a carry handle
    const sp = p && p.spinPhase ? p.spinPhase : 0, spin = p && p.spin ? p.spin : 0;
    gm(ctx, [[-6, -12], [26, -13], [28, 8], [-6, 8]], 6051);
    cel(ctx, ePts(8, 14, 12, 9, 10), DARK[1], DARK[2], { seed: 6052, smooth: true, lw: 2.4 }); circ(ctx, 8, 14, 3, RED[0], 1.4);
    for (let k = 0; k < 4; k++) { const ph = sp + k * Math.PI / 2, y = Math.sin(ph) * 5 - 2, front = Math.cos(ph) > 0; gm(ctx, [[26, y - 2.2], [82, y - 2.2], [82, y + 2.2], [26, y + 2.2]], 6053 + k, front ? GM : DARK, { lw: 1.6 }); }
    for (const x of [34, 56, 78]) gm(ctx, [[x, -9], [x + 5, -9], [x + 5, 5], [x, 5]], 6058 + x, DARK, { lw: 1.6 });
    line(ctx, [[0, -13], [6, -22], [20, -22], [24, -13]], 3.4, '#2a2622', 6061, 0.2);
    vent(ctx, 2, -9, 20, 4, t, spin * 0.6);
    hellGrip(ctx, 6062);
    if (mz > 0) flash(ctx, 86, -2, mz, 1.0, '#ffd070');
  },
  siege(ctx, t, mz) { // Siege Launcher: a long tube with a sighting frame and a red warhead
    gm(ctx, [[-14, -12], [70, -13], [72, 6], [-14, 7]], 6071, DARK, { lw: 3 });
    circ(ctx, -14, -3, 9, '#1a1816', 2.4); circ(ctx, 72, -3, 9.5, '#2a2622', 2.6); circ(ctx, 72, -3, 6, INK, 0);
    if (mz <= 0) cel(ctx, [[70, -8], [80, -3], [70, 2]], RED[0], RED[1], { seed: 6072, lw: 2, j: 0.1 });
    for (const x of [6, 46]) gm(ctx, [[x, -14], [x + 8, -14], [x + 8, 8], [x, 8]], 6073 + x, GM, { lw: 1.8 });
    line(ctx, [[20, -14], [24, -22], [34, -22], [36, -14]], 2.4, '#2a2622', 6076, 0.1); circ(ctx, 29, -22, 2.4, '#ff3a1a', 1);
    cel(ctx, [[22, -2], [40, -2], [40, 2], [22, 2]], '#e8a030', '#8a5a10', { seed: 6077, lw: 1.2, j: 0 });
    hellGrip(ctx, 6078);
    if (mz > 0) { flash(ctx, 82, -3, mz, 1.2, '#ffb060'); smoke(0, 0, 0); }
  },
  plasma(ctx, t, mz) { // Arc Rifle: coil rings around a crackling core, blue
    gm(ctx, [[-16, -4], [2, -8], [4, 6], [-14, 8]], 6081, DARK);
    gm(ctx, [[0, -11], [40, -12], [44, 7], [0, 7]], 6082);
    gm(ctx, [[40, -7], [74, -7], [74, 2], [40, 2]], 6083, DARK);
    const k = 0.6 + Math.sin(t * 12) * 0.2 + (mz > 0 ? 0.5 : 0);
    for (const x of [46, 56, 66]) { ctx.beginPath(); ctx.ellipse(x, -2.5, 3, 9, 0, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#b87333'; ctx.stroke(); }
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(110,200,255,${0.5 * k})`; ctx.fillRect(42, -5, 32, 5); glow(ctx, 22, -3, 18, `rgba(110,200,255,${0.4 * k})`); ctx.restore(); }
    cel(ctx, [[10, -9], [30, -9], [30, 3], [10, 3]], '#1a2a3a', '#0a1018', { seed: 6084, lw: 1.6, j: 0.1 });
    if (!ART.flash) line(ctx, [[12, -3], [16, -7], [20, 0], [24, -6], [28, -3]], 1.6, '#bfe8ff', 6085, 0.6);
    hellGrip(ctx, 6086);
    if (mz > 0) flash(ctx, 78, -2.5, mz, 0.9, '#9ad8ff');
  },
  flamer(ctx, t, mz) { // Hellfire Projector: twin fuel tanks under a nozzle with a pilot flame
    for (const y of [4, 11]) gm(ctx, [[-10, y - 3], [24, y - 3], [24, y + 3], [-10, y + 3]], 6091 + y, RED, { lw: 2 });
    gm(ctx, [[-4, -10], [36, -11], [38, 2], [-4, 2]], 6093, DARK);
    gm(ctx, [[36, -7], [66, -6], [70, -2], [66, 2], [36, 1]], 6094);
    line(ctx, [[24, 7], [34, 4]], 2.4, '#2a2622', 6095, 0.2);
    vent(ctx, 4, -8, 24, 4, t, 0.3);
    if (!ART.flash) { const fl = 1 + Math.sin(t * 30) * 0.25; ctx.save(); ctx.globalCompositeOperation = 'lighter'; circ(ctx, 72, -2, 4 * fl, 'rgba(90,150,255,0.8)', 0); circ(ctx, 73, -3, 2 * fl, '#ffffff', 0); ctx.restore(); }
    hellGrip(ctx, 6096);
  },
  exitus(ctx, t, mz, p) { // Lancer Railgun: two long rails with a charged channel between them and a scope
    gm(ctx, [[-20, -4], [4, -8], [6, 7], [-18, 9]], 6101, DARK);
    gm(ctx, [[2, -12], [34, -13], [36, 7], [2, 7]], 6102);
    for (const y of [-11, 1]) gm(ctx, [[30, y], [104, y], [104, y + 4], [30, y + 4]], 6103 + y, DARK, { lw: 1.8 });
    if (!ART.flash) { const k = 0.5 + Math.sin(t * 8) * 0.2 + (mz > 0 ? 0.5 : 0) - (p && p.boltT > 0 ? 0.3 : 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,220,255,${Math.max(0.1, k)})`; ctx.fillRect(32, -6, 72, 6); ctx.restore(); }
    gm(ctx, [[10, -21], [32, -21], [32, -15], [10, -15]], 6105, DARK, { lw: 1.8 }); circ(ctx, 32, -18, 2.6, '#ff3a1a', 1.2);
    vent(ctx, 6, -9, 22, 4, t);
    hellGrip(ctx, 6106);
    if (mz > 0) flash(ctx, 108, -3, mz, 1.1, '#bfe8ff');
  },
  grav(ctx, t, mz) { // Singularity Cannon: a heavy housing cradling a caged black star
    gm(ctx, [[-10, -14], [30, -15], [34, 10], [-10, 10]], 6111, DARK, { lw: 3 });
    for (const s of [-1, 1]) gm(ctx, [[30, s * 4 - 3], [66, s * 12 - 3], [70, s * 12 + 1], [32, s * 4 + 2]], 6112 + s, GM, { lw: 2 });
    const k = 0.7 + Math.sin(t * 5) * 0.2 + (mz > 0 ? 0.5 : 0);
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 54, -1, 26 * k, 'rgba(170,120,255,0.6)'); ctx.restore(); }
    circ(ctx, 54, -1, 7, '#05030a', 2.4); ctx.beginPath(); ctx.arc(54, -1, 9 + Math.sin(t * 9) * 1.2, 0, TAU); ctx.lineWidth = 1.6; ctx.strokeStyle = '#c8a8ff'; ctx.stroke();
    vent(ctx, 0, -11, 24, 4, t, 0.2);
    hellGrip(ctx, 6115);
  },
  lance(ctx, t, mz, p) { // Sunbreaker: a long focusing barrel with gilded fins and a sun-core that brightens as it charges
    const ch = p && p.charge ? p.charge : 0;
    gm(ctx, [[-18, -5], [4, -9], [6, 8], [-16, 10]], 6121, DARK);
    gm(ctx, [[2, -14], [40, -15], [44, 9], [2, 9]], 6122, DARK, { lw: 3 });
    gm(ctx, [[40, -8], [96, -6], [96, 1], [40, 3]], 6123);
    for (let i = 0; i < 4; i++) { const x = 50 + i * 11; cel(ctx, [[x, -13], [x + 4, -13], [x + 6, 8], [x + 2, 8]], '#e8b040', '#7a5a14', { seed: 6124 + i, lw: 1.4, j: 0.1 }); }
    const k = 0.35 + ch * 0.9 + Math.sin(t * 10) * 0.05;
    circ(ctx, 22, -3, 7, ART.flash ? ART.flashCol : `rgb(255,${180 + ch * 70 | 0},${80 + ch * 140 | 0})`, 2.4);
    if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 22, -3, 16 + ch * 30, `rgba(255,200,110,${k * 0.7})`); if (ch > 0.1) glow(ctx, 98, -2.5, 10 + ch * 30, `rgba(255,220,150,${ch})`); ctx.restore(); }
    hellGrip(ctx, 6129);
  },
};
const _drawGunPrev = drawGun;
drawGun = function (ctx, kind, p) {
  const f = HELL_GUNS[kind];
  if (!f) { _drawGunPrev(ctx, kind, p); return; }
  setTier(weaponTier(kind, p || {}));
  f(ctx, (p && p.anim) || 0, (p && p.muzzle) || 0, p);
  upgradeDecor(ctx, kind, false, (p && p.anim) || 0);
  setTier(0);
};
Object.assign(GUN_ANCHOR, { bolter: [10, -10, 58, -3], scatter: [10, -10, 82, -4], twin: [10, -11, 74, -4], gatling: [8, -13, 80, -2], siege: [8, -13, 68, -3], plasma: [10, -12, 72, -3], flamer: [8, -11, 64, -2], exitus: [12, -13, 100, -3], grav: [8, -15, 66, -1], lance: [10, -15, 92, -3] });
