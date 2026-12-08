'use strict';
// HUD, title, crusade map + armoury, pause / death / level-clear screens.
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
let uiRects = [];
const clickIn = (r) => Input.mLHit && Input.mx >= r.x && Input.mx <= r.x + r.w && Input.my >= r.y && Input.my <= r.y + r.h;
const hoverIn = (r) => Input.mx >= r.x && Input.mx <= r.x + r.w && Input.my >= r.y && Input.my <= r.y + r.h;
function fakeHolder(kind) { return { muzzle: 0, anim: Game.t, charge: kind === 'lance' ? 0.6 + Math.sin(Game.t * 3) * 0.3 : 0, spinPhase: Game.t * 2, shootCd: 0 }; }
function miniFoe(type, x, y, s) {
  const proto = { swan: Swan, pigeon: Pigeon, rat: Rat, servo: Servo, brute: Brute, crow: Crow, duck: Duck, preacher: Preacher, zealot: Zealot, bomber: Grenadier, flagellant: Flagellant, banshee: Banshee, marksman: Marksman, gargoyle: Gargoyle, bearer: Bearer }[type];
  const e = Object.create(proto.prototype);
  Object.assign(e, { w: { swan: 30, pigeon: 36, rat: 22, servo: 30, brute: 44, crow: 34, duck: 24, preacher: 32, zealot: 28, bomber: 32, flagellant: 30, banshee: 34, marksman: 34, gargoyle: 40, bearer: 32 }[type], h: { swan: 58, pigeon: 44, rat: 16, servo: 26, brute: 76, crow: 26, duck: 26, preacher: 66, zealot: 58, bomber: 60, flagellant: 60, banshee: 50, marksman: 44, gargoyle: 36, bearer: 62 }[type], face: -1, t: Game.t + x, flash: 0, stun: 0, state: 'patrol', vx: 0, onGround: true, id: 50 + x, aimA: Math.PI, shieldDown: 0, fuse: 0, burn: 0 });
  e.x = -e.w / 2; e.y = -e.h;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ENEMY_DRAW[type](ctx, e); ctx.restore();
}

// ---------- HUD ----------
function backButton(cx, cy) { // a big, tappable way out of every panel
  const R = { x: cx - 80, y: cy - 20, w: 160, h: 40, act: 'close' }; uiRects.push(R);
  cel(ctx, [[R.x, R.y], [R.x + R.w, R.y - 2], [R.x + R.w + 2, R.y + R.h], [R.x - 2, R.y + R.h + 2]], hoverIn(R) ? '#b3261e' : '#7a1a14', '#3a0806', { seed: 3300, lw: 3, j: 0.4 });
  txt(ctx, '◀  BACK', cx, cy + 1, 22, '#fff2d0', 'center', F_TITLE);
}
function hudPlate(x, y, w, h, seed) { // a dark iron plaque with a gilded inner frame and corner studs
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(46,30,24,0.92)'); g.addColorStop(1, 'rgba(18,10,8,0.92)');
  ctx.save(); ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w - 10, y); ctx.lineTo(x + w, y + 10); ctx.lineTo(x + w, y + h - 10); ctx.lineTo(x + w - 10, y + h); ctx.lineTo(x + 10, y + h); ctx.lineTo(x, y + h - 10); ctx.lineTo(x, y + 10); ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(232,182,72,0.75)'; ctx.strokeRect(x + 6, y + 6, w - 12, h - 12); ctx.restore();
  for (const [cx, cy] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) circ(ctx, cx, cy, 3, C.gold, 1.4);
}
function hudHeart(x, y, s, full, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const path = () => { ctx.beginPath(); ctx.moveTo(0, 11); ctx.bezierCurveTo(-16, 0, -12, -13, 0, -6); ctx.bezierCurveTo(12, -13, 16, 0, 0, 11); ctx.closePath(); };
  path(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  if (full) { const g = ctx.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#ff6a50'); g.addColorStop(0.5, '#c42a20'); g.addColorStop(1, '#5a0a08'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.gold; ctx.stroke(); ctx.fillStyle = 'rgba(255,230,220,0.7)'; ctx.beginPath(); ctx.ellipse(-5, -4, 3, 2, -0.6, 0, TAU); ctx.fill(); }
  else { ctx.fillStyle = '#1e1412'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#5a4a3a'; ctx.stroke(); }
  ctx.restore();
}
function drawHUD() {
  const p = G.player, t = G.time;
  ART.boil = Math.floor(t * 9);
  if (G.cine) { drawCine(); return; }
  if (G.callout) { // combo milestone: slams in, holds, fades
    const c = G.callout, k = Math.min(1, c.t / 0.12), a = c.t > 1.0 ? 1 - (c.t - 1.0) / 0.4 : 1, s = 1.6 - 0.6 * k;
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(VW / 2, 200); ctx.scale(s, s); ctx.rotate(-0.04);
    txt(ctx, c.text, 0, 0, 64, '#ffd36a', 'center', F_TITLE, 10); ctx.restore();
  }
  drawModeHUD();
  const ot = objectiveText(), ha = G.arenas.find((a) => a.hold && a.state === 'active');
  if (ot || ha) {
    const label = ha ? `HOLD THE LINE  ${Math.max(0, Math.ceil(ha.holdT))}s` : ot;
    cel(ctx, [[VW / 2 - 210, 92], [VW / 2 + 210, 90], [VW / 2 + 200, 126], [VW / 2 - 200, 128]], 'rgba(40,16,12,0.85)', 'rgba(20,8,6,0.85)', { seed: 2400, lw: 3, j: 0.6 });
    txt(ctx, label, VW / 2, 110, 22, ha ? '#ff9a6a' : '#ffd36a', 'center', F_HUD);
    // pointers to off-screen objectives
    for (const e of G.enemies) if (!e.dead && (e.cage || e.marked)) {
      const sx = e.cx - G.cam.x, sy = e.cy - G.cam.y; if (sx > 20 && sx < VW - 20 && sy > 20 && sy < VH - 20) { if (e.marked) txt(ctx, '\u2716', sx, sy - e.h * 0.9, 22, '#ff5a3a', 'center'); continue; }
      const x = clamp(sx, 40, VW - 40), y = clamp(sy, 140, VH - 40), a = Math.atan2(sy - y, sx - x);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); shp(ctx, [[14, 0], [-8, -10], [-4, 0], [-8, 10]], e.cage ? '#9ad87a' : '#ff5a3a', { seed: 2401, lw: 2.4, j: 0.1 }); ctx.restore();
    }
  }
  // ---- top-left plaque: portrait medallion, hearts, zeal ----
  const lowHp = p.hp <= 2 && !p.dead;
  hudPlate(14, 12, 398, 108, 2500);
  ctx.save();
  if (lowHp || p.hurtFlash > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 66, 66, 80, `rgba(255,40,30,${p.hurtFlash > 0 ? 0.7 : 0.25 + Math.sin(t * 8) * 0.15})`); ctx.globalCompositeOperation = 'source-over'; }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; shp(ctx, [[66 + Math.cos(a - 0.12) * 46, 66 + Math.sin(a - 0.12) * 46], [66 + Math.cos(a) * 55, 66 + Math.sin(a) * 55], [66 + Math.cos(a + 0.12) * 46, 66 + Math.sin(a + 0.12) * 46]], i % 2 ? C.goldS : C.gold, { seed: 2510 + i, lw: 1.6, j: 0 }); } // sunburst
  const mg = ctx.createRadialGradient(60, 56, 6, 66, 66, 46); mg.addColorStop(0, '#5a3a2a'); mg.addColorStop(1, '#1a0e0a');
  ctx.beginPath(); ctx.arc(66, 66, 45, 0, TAU); ctx.fillStyle = mg; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(66, 66, 40, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = C.gold; ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#fff2c0'; ctx.stroke();
  ctx.beginPath(); ctx.arc(66, 66, 38, 0, TAU); ctx.clip();
  ctx.save(); ctx.translate(54, 78); ctx.scale(2.3, 2.3);
  ctx.beginPath(); ctx.ellipse(-4, -14, 14, 5, -0.2, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = C.gold; ctx.stroke();
  limb(ctx, [[-10, 20], [-6, 8], [0, 2]], 8, C.white, 14);
  ceramite(ctx, [[-22, 24], [-16, 12], [4, 12], [12, 24]], 2520, 12, 24, { lw: 2 });
  drawGooseHead(ctx, 0, 0, p.honkT > 0 || p.dead);
  ctx.restore();
  ctx.restore();
  for (let i = 0; i < p.maxHp; i++) {
    const x = 134 + i * 30, y = 40, full = i < p.hp, pulse = full && lowHp ? Math.sin(t * 10) * 0.12 : 0;
    hudHeart(x, y, 1 + pulse, full, 2530 + i);
  }
  for (let i = 0; i < (p.maxArmor || 0); i++) { const x = 134 + p.maxHp * 30 + 8 + i * 22, on = i < (p.armor || 0); cel(ctx, [[x, 30], [x + 8, 34], [x + 7, 46], [x, 51], [x - 7, 46], [x - 8, 34]], on ? '#8ad0ff' : '#1e2430', on ? '#2a5a9a' : '#10141a', { seed: 2600 + i, lw: 2.2, j: 0.1 }); }
  const zx = 124, zy = 66, zw = 262, zh = 16, full = p.zeal >= 1;
  ctx.fillStyle = '#100806'; ctx.fillRect(zx, zy, zw, zh);
  const zg = ctx.createLinearGradient(zx, 0, zx + zw, 0); zg.addColorStop(0, '#7a4a10'); zg.addColorStop(0.6, '#e8b040'); zg.addColorStop(1, full ? '#fff8d8' : '#ffe08a');
  ctx.fillStyle = zg; ctx.fillRect(zx, zy, zw * p.zeal, zh);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(zx, zy, zw * p.zeal, 4);
  if (p.zeal > 0) { const sx = zx + ((t * 160) % (zw + 60)) - 30; if (sx < zx + zw * p.zeal) { ctx.save(); ctx.beginPath(); ctx.rect(zx, zy, zw * p.zeal, zh); ctx.clip(); const sg = ctx.createLinearGradient(sx - 20, 0, sx + 20, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(sx - 20, zy, 40, zh); ctx.restore(); } }
  for (let k = 1; k < 4; k++) { ctx.fillStyle = 'rgba(16,8,6,0.8)'; ctx.fillRect(zx + (zw * k) / 4 - 1, zy, 2, zh); }
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(zx, zy, zw, zh); ctx.lineWidth = 1.6; ctx.strokeStyle = C.gold; ctx.strokeRect(zx - 3, zy - 3, zw + 6, zh + 6);
  for (const ex of [zx - 6, zx + zw + 6]) { ctx.save(); ctx.translate(ex, zy + zh / 2); cel(ctx, [[0, -9], [7, 0], [0, 9], [-7, 0]], C.gold, C.goldS, { seed: 2540 + ex, lw: 2, j: 0.1 }); ctx.restore(); }
  if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, zx + zw / 2, zy + zh / 2, 170, `rgba(255,210,100,${0.3 + Math.sin(t * 8) * 0.15})`); ctx.restore(); for (let k = 0; k < 4; k++) { const fx = zx + 30 + k * 64 + Math.sin(t * 7 + k) * 6; star(ctx, fx, zy - 2 - Math.abs(Math.sin(t * 9 + k)) * 6, 6, 2.4, 5, t * 6 + k, '#ffe27a'); } }
  txt(ctx, 'FURY', zx + 8, zy + zh / 2 + 1, 15, full ? '#3a2410' : '#f4e6c0', 'left');
  if (full) txt(ctx, (isPhone() ? 'FURY' : 'F') + ' • UNLEASH FURY!', zx + zw + 22, zy + zh / 2, 22 + Math.sin(t * 8) * 2, '#ffb03a', 'left');
  cel(ctx, ePts(zx + 8, zy + 34, 9, 9, 8), p.honkCd <= 0 ? C.gold : '#5a4a3a', p.honkCd <= 0 ? C.goldS : '#2a201a', { seed: 2550, smooth: true, lw: 2 }); txt(ctx, 'E', zx + 8, zy + 35, 13, '#2a1808', 'center');
  txt(ctx, 'ROAR', zx + 22, zy + 35, 15, p.honkCd <= 0 ? '#fff2d0' : '#6a5f58', 'left');
  if (p.rage > 0) txt(ctx, 'FURY  ' + p.rage.toFixed(1) + 's  •  INFINITE AMMO', zx + 100, zy + 35, 18, '#ffb03a', 'left');
  // ---- weapon card ----
  const wx = 20, wy = VH - 104;
  const psx = p.cx - G.cam.x, psy = p.y - G.cam.y;
  ctx.save(); if (psx < wx + 340 && psy + p.h > wy - 20) ctx.globalAlpha = 0.3;
  hudPlate(wx, wy, 330, 90, 2560);
  ctx.save(); ctx.beginPath(); ctx.rect(wx + 8, wy + 8, 100, 74); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(wx + 20, wy + 46); ctx.scale(0.95, 0.95); ART.flash = false; drawGun(ctx, p.ranged, Object.assign({}, p, { muzzle: 0 })); ctx.restore();
  txt(ctx, RANGED[p.ranged].short || RANGED[p.ranged].name, wx + 120, wy + 20, 22, '#ffd36a', 'left', F_TITLE);
  pips(wx + 282, wy + 18, upLevel(p.ranged), 3, 4);
  { // ammo for the gun in hand, big
    const am = ammoOf(p.ranged), A = am && AMMO[am[0]], n = am ? p.ammo[am[0]] : null, low = am && n < am[1] * 3;
    txt(ctx, am ? String(n) : '∞', wx + 120, wy + 48, 30, low ? (Math.sin(t * 10) > 0 ? '#ff4a2a' : '#7a1a10') : '#f4e6c0', 'left', F_TITLE);
    txt(ctx, am ? A.name : 'INFINITE', wx + 190, wy + 50, 14, am ? A.col : '#bfae8e', 'left');
    if (p.ranged === 'lance' && p.charge > 0) { ctx.fillStyle = '#1a100c'; ctx.fillRect(wx + 120, wy + 60, 150, 6); ctx.fillStyle = '#ffd36a'; ctx.fillRect(wx + 120, wy + 60, 150 * p.charge, 6); }
  }
  { // the arsenal strip: every gun you carry, with its number key
    const o = p.owned(); o.forEach((k, i) => { const x = wx + 6 + i * 30, y = wy - 26, cur = k === p.ranged, ok = p.hasAmmo(k);
      ctx.fillStyle = cur ? 'rgba(179,38,30,0.85)' : 'rgba(18,10,8,0.8)'; ctx.fillRect(x, y, 26, 20); ctx.lineWidth = 1.6; ctx.strokeStyle = cur ? '#ffd36a' : '#5a4a3a'; ctx.strokeRect(x, y, 26, 20);
      txt(ctx, String(i + 1), x + 13, y + 11, 14, ok ? (cur ? '#fff2d0' : '#c9b48a') : '#5a4a3a', 'center'); });
  }
  ctx.save(); ctx.translate(wx + 128, wy + 75); ctx.rotate(-0.6); ctx.scale(0.18, 0.18); drawMeleeWeapon(ctx, p.melee, 0, false); ctx.restore();
  txt(ctx, MELEE[p.melee].name, wx + 146, wy + 75, 16, '#e6d6b6', 'left');
  pips(wx + 282, wy + 75, upLevel(p.melee), 3, 4);
  ctx.restore();
  // ---- score plaque ----
  hudPlate(VW - 270, 12, 256, 76, 2580);
  txt(ctx, G.stats.score.toLocaleString(), VW - 30, 40, 34, '#f4e6c0', 'right', F_TITLE);
  drawGooseSkull(ctx, VW - 246, 66, 0.7, C.bone, C.boneS);
  txt(ctx, `DEMONS SLAIN  ${G.stats.kills}`, VW - 30, 68, 16, '#c9b48a', 'right');
  if (G.combo >= 2) {
    const sc = 1 + Math.max(0, G.comboT - 2.7) * 1.4;
    ctx.save(); ctx.translate(VW - 30, 124); ctx.rotate(-0.06); ctx.scale(sc, sc);
    txt(ctx, 'x' + G.combo, 0, 0, 62, G.combo >= 5 ? '#ffd36a' : '#ff5a3a', 'right', F_TITLE); ctx.restore();
    txt(ctx, G.combo >= 8 ? 'EXCOMMUNICATUS!' : G.combo >= 5 ? 'RIGHTEOUS FURY' : 'KILL STREAK', VW - 30, 166, 19, '#f4e6c0', 'right');
    ctx.fillStyle = '#ffd36a'; ctx.fillRect(VW - 30 - 140 * (G.comboT / 3), 180, 140 * (G.comboT / 3), 4);
  }
  const b = G.boss;
  if (b && !b.dead && b.state !== 'intro') {
    const bx = 470, by = 52, bw = 580, bh = 18, f = Math.max(0, b.hp / b.maxHp);
    b.hpLag = b.hpLag === undefined ? f : (b.hpLag > f ? Math.max(f, b.hpLag - 0.004) : f);
    txt(ctx, b.name, bx + bw / 2, by - 24, 28, '#f0d8f4', 'center', F_TITLE);
    cel(ctx, [[bx - 8, by - 7], [bx + bw + 8, by - 7], [bx + bw + 8, by + bh + 7], [bx - 8, by + bh + 7]], '#3a2a20', '#1a100c', { seed: 360, lw: 4, j: 0.4 });
    ctx.fillStyle = '#120a08'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#f4e6c0'; ctx.fillRect(bx, by, bw * b.hpLag, bh);
    const bg = ctx.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, lighten(b.col[0]) || b.col[0]); bg.addColorStop(0.5, b.col[0]); bg.addColorStop(1, b.col[1]);
    ctx.fillStyle = bg; ctx.fillRect(bx, by, bw * f, bh);
    if (b.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx, by, bw * f, bh); }
    for (const m of b instanceof Threnody ? [0.7, 0.35] : b instanceof Hydra ? [0.66, 0.33] : b instanceof Corvina ? [0.6, 0.28] : b instanceof BlackSwan || b instanceof GodGander ? [0.65, 0.3] : b instanceof Krumb || b instanceof Heron || b instanceof Organ ? [0.6, 0.3] : [0.5]) { ctx.fillStyle = INK; ctx.fillRect(bx + bw * m - 2, by - 3, 4, bh + 6); }
    ctx.lineWidth = 3; ctx.strokeStyle = C.gold; ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);
    for (const [sx, m] of [[bx - 26, 1], [bx + bw + 26, -1]]) { ctx.save(); ctx.translate(sx, by + bh / 2); ctx.scale(m, 1); drawGooseSkull(ctx, -4, 0, 1.15, C.gold, C.goldS); ctx.restore(); }
  }
  const bn = G.bannerObj;
  if (bn) {
    const k = bn.t / bn.max, a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1, sc = bn.t < 0.3 ? easeOutBack(bn.t / 0.3) : 1;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(VW / 2, 210); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(10,5,5,0.55)'; ctx.fillRect(-VW / 2, -52, VW, 100);
    line(ctx, [[-380, -50], [380, -50]], 3, C.gold, 1, 0.4); line(ctx, [[-380, 46], [380, 46]], 3, C.gold, 2, 0.4);
    txt(ctx, bn.title, 0, -12, bn.title.length > 26 ? 40 : 52, '#f2d27a', 'center', F_TITLE);
    txt(ctx, bn.sub, 0, 28, 22, '#e6d6b6');
    ctx.restore();
  }
  if (Input.mouseActive && Game.state === 'play' && !isPhone()) {
    const mx = Input.mx, my = Input.my;
    ctx.save(); ctx.translate(mx, my);
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = p.overheat ? '#ff4a2a' : C.gold; ctx.stroke();
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#f4e6c0'; ctx.stroke(); }
    const ring = p.ranged === 'lance' && p.charge > 0 ? p.charge : p.heat;
    if (ring > 0.01) { ctx.beginPath(); ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + TAU * ring); ctx.lineWidth = 5; ctx.strokeStyle = p.ranged === 'lance' && p.charge > 0 ? '#7ac8ff' : p.overheat ? '#ff3a1a' : p.heat > 0.7 ? '#ff7a2a' : '#ffd36a'; ctx.stroke(); }
    ctx.restore();
  }
}
function controlsList(x, y, size = 20) {
  const rows = [
    ['A / D', 'March'], ['SPACE', 'Jump • again in the air to double jump'], ['S + SPACE', 'Drop through girders'],
    ['MOUSE', 'Aim'], ['LEFT CLICK / K', 'Fire your gun'], ['RIGHT CLICK / J', 'Melee combo (parries shots)'],
    ['Q / WHEEL / 1-9', 'Switch weapon'], ['E', 'ROAR (stun + reflect)'], ['F', 'UNLEASH FURY (full bar)'], ['ESC', 'Pause'], ['M', 'Mute'],
  ];
  rows.forEach(([k, v], i) => { txt(ctx, k, x, y + i * (size + 7), size, '#ffd36a', 'right'); txt(ctx, v, x + 16, y + i * (size + 7), size, '#e6d6b6', 'left'); });
}
// ---------- main menu ----------
const Opts = { d: { music: true, shake: true }, load() { try { Object.assign(this.d, JSON.parse(localStorage.getItem('gf-opts') || '{}')); } catch (e) { /* defaults */ } }, write() { try { localStorage.setItem('gf-opts', JSON.stringify(this.d)); } catch (e) { /* private */ } } };
function menuItems() {
  const has = Save.d.cleared > 0, it = [{ id: 'go', label: has ? 'Continue the Descent' : 'Begin the Descent' }];
  if (has) it.push({ id: 'arm', label: 'The Armoury' }, { id: 'new', label: 'New Descent' });
  it.push({ id: 'endless', label: 'The Last Stand' });
  if (Save.d.cleared >= 2) it.push({ id: 'rush', label: 'Boss Gauntlet' });
  it.push({ id: 'controls', label: 'Controls' }, { id: 'options', label: 'Options' });
  return it;
}
function menuAct(id) {
  Sfx.init(); Sfx.click();
  if (id === 'go') { if (Save.d.cleared === 0) { Sfx.bell(); beginLevel(0); } else { Game.state = 'map'; Game.sel = Math.min(Save.d.cleared, LEVELS.length - 1); Game.t = 0; } }
  else if (id === 'arm') openArmoury('title');
  else if (id === 'new') Game.panel = 'confirm';
  else if (id === 'endless' || id === 'rush') startMode(id);
  else Game.panel = id;
}
function updateTitle(dt) {
  G.time += dt;
  const I = Input;
  if (Game.panel) {
    if (Game.panel === 'options') {
      const n = 8;
      if (I.hit('up')) { Game.optSel = (Game.optSel + n - 1) % n; Sfx.click(); }
      if (I.hit('down')) { Game.optSel = (Game.optSel + 1) % n; Sfx.click(); }
      let act = I.hit('confirm') || I.hit('left') || I.hit('right') ? Game.optSel : -1;
      for (const r of uiRects) if (clickIn(r) && r.act === 'opt') act = r.i;
      if (act === 0) { Sfx.init(); Sfx.toggleMute(); }
      if (act === 1) { Opts.d.music = !Opts.d.music; Sfx.setMusic(Opts.d.music); }
      if (act === 2) { Opts.d.shake = !Opts.d.shake; G.addShake(10); }
      if (act === 3) { Opts.d.lowfx = !Opts.d.lowfx; }
      if (act === 5) { Opts.d.cb = ((Opts.d.cb || 0) + 1) % CB_MODES.length; applyColourVision(); }
      if (act === 6) { Opts.d.noflash = !Opts.d.noflash; }
      if (act === 7) { Opts.d.device = isPhone() ? 'pc' : 'phone'; TouchPad.on = isPhone(); }
      if (act === 4) { Opts.d.diff = ((Opts.d.diff === undefined ? 1 : Opts.d.diff) + (I.hit('left') ? 3 : 1)) % 4; }
      if (act >= 0) { Opts.write(); Sfx.click(); }
    }
    if (Game.panel === 'confirm') {
      if (I.hits.has('KeyY') || uiRects.some((r) => r.act === 'yes' && clickIn(r))) { Save.d.cleared = 0; Save.d.best = {}; Save.d.ranged = 'bolter'; Save.d.melee = 'chainsword'; Save.d.tithes = 0; Save.d.upg = {}; Save.d.seen = {}; Save.write(); Game.panel = null; Sfx.bell(); beginLevel(0); return; }
      if (I.hits.has('KeyN') || uiRects.some((r) => r.act === 'no' && clickIn(r))) { Game.panel = null; Sfx.click(); return; }
    }
    if (Game.panel === 'controls' && !isPhone() && updateRemap()) return;
    const backTap = uiRects.some((r) => r.act === 'close' && clickIn(r)) || (I.mLHit && Game.panelRect && Game.panel !== 'confirm' && !ptInRect(I.mx, I.my, Game.panelRect));
    if (backTap || I.hits.has('Escape') || I.hits.has('Backspace') || I.padHits.has(1) || (Game.panel !== 'options' && Game.panel !== 'confirm' && (Game.panel !== 'controls' || isPhone()) && (I.hit('confirm') || I.mLHit))) { Game.panel = null; Game.panelRect = null; Sfx.click(); }
    return;
  }
  const items = menuItems();
  Game.menuSel = clamp(Game.menuSel || 0, 0, items.length - 1);
  if (I.hit('up')) { Game.menuSel = (Game.menuSel + items.length - 1) % items.length; Sfx.init(); Sfx.click(); }
  if (I.hit('down')) { Game.menuSel = (Game.menuSel + 1) % items.length; Sfx.init(); Sfx.click(); }
  for (const r of uiRects) if (r.act === 'menu') { if (hoverIn(r) && Game.lastMx !== I.mx + ',' + I.my) Game.menuSel = r.i; if (clickIn(r)) { menuAct(items[r.i].id); return; } }
  Game.lastMx = I.mx + ',' + I.my;
  if (I.hits.has('Enter') || I.hits.has('Space') || I.padHits.has(0) || I.padHits.has(9)) menuAct(items[Game.menuSel].id);
}
function logo(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 30, 330, 'rgba(255,190,90,0.22)'); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.55; drawHeraldry(ctx, 0, 40, 3.2, '#5a3a14', '#3a240a'); ctx.restore();
  const lineTxt = (str, yy, size) => {
    ctx.font = `${size}px ${F_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.2; ctx.strokeStyle = INK; ctx.strokeText(str, 4, yy + 5); ctx.strokeText(str, 0, yy);
    const g = ctx.createLinearGradient(0, yy - size * 0.5, 0, yy + size * 0.5);
    g.addColorStop(0, '#fff4c8'); g.addColorStop(0.45, '#f2c45a'); g.addColorStop(0.55, '#b8822a'); g.addColorStop(1, '#f7d27a');
    ctx.fillStyle = g; ctx.fillText(str, 0, yy);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,250,220,0.7)'; ctx.strokeText(str, -1, yy - 1);
  };
  lineTxt('HELL', -44, 96); lineTxt('WARD', 58, 104);
  line(ctx, [[-250, 120], [-40, 120]], 4, C.gold, 3, 0.5); line(ctx, [[40, 120], [250, 120]], 4, C.gold, 4, 0.5);
  drawGooseSkull(ctx, -6, 120, 1.1, C.gold, C.goldS);
  txt(ctx, 'RIP  •  TEAR  •  HOLD THE GATE', 0, 152, 26, '#e6d6b6');
  ctx.restore();
}
function drawTitle() {
  const t = Game.t; uiRects = [];
  ART.boil = Math.floor(t * 8);
  World.theme = THEMES.cathedral; setBackgrounds('cathedral');
  drawBackground(200 + t * 14, 336);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 930, 150, 420, `rgba(255,200,110,${0.22 + Math.sin(t * 1.5) * 0.05})`); ctx.restore();
  // the cliff + the hero
  ctx.fillStyle = 'rgba(10,5,5,0.35)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 330, 400, 380, 'rgba(255,180,80,0.28)'); ctx.restore();
  cel(ctx, [[-20, 730], [-20, 560], [80, 520], [190, 540], [300, 506], [420, 520], [520, 560], [600, 610], [640, 730]], '#3e3228', '#1e1814', { seed: 3, lw: 6, j: 1.5, dx: 8, dy: -10 });
  cel(ctx, [[140, 560], [260, 540], [380, 548], [470, 572], [300, 584]], '#5a4b3c', '#3e3228', { seed: 4, lw: 4, j: 1 });
  for (let i = 0; i < 5; i++) drawGooseSkull(ctx, 60 + i * 110 + hash(i) * 20, 600 + Math.abs(hash(i + 3)) * 60, 0.9, '#8a7a62', '#5a4b3c');
  const hero = { anim: t, face: 1, vx: 120 + Math.sin(t) * 40, vy: 0, onGround: true, runPhase: 0, aim: -0.3 + Math.sin(t * 0.7) * 0.06, sqx: 1, sqy: 1 + Math.sin(t * 2.2) * 0.01, glide: false, flapT: 0, honkT: Math.sin(t * 0.45) > 0.97 ? 1 : 0, muzzle: 0, hurtFlash: 0, ranged: Save.d.ranged, melee: Save.d.melee, wind: 1 };
  drawGoose(ctx, hero, 300, 552, 2.6);
  for (let i = 0; i < 18; i++) { const k = (t * 0.25 + i / 18) % 1; ctx.save(); ctx.translate(-40 + k * 1400, 120 + ((i * 97) % 500) + Math.sin(t * 2 + i) * 20); ctx.rotate(t * 3 + i); ctx.globalAlpha = 0.7 * Math.sin(k * Math.PI); ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.5, 0, 0, TAU); ctx.fillStyle = '#f4efe2'; ctx.fill(); ctx.restore(); }
  // right side: logo + menu
  const g = ctx.createLinearGradient(640, 0, VW, 0); g.addColorStop(0, 'rgba(8,4,4,0)'); g.addColorStop(0.35, 'rgba(8,4,4,0.55)'); g.addColorStop(1, 'rgba(8,4,4,0.75)');
  ctx.fillStyle = g; ctx.fillRect(640, 0, 640, VH);
  logo(930, 150 + Math.sin(t * 1.2) * 3, 1);
  if (!Game.panel) {
    const items = menuItems();
    items.forEach((it, i) => {
      const many = items.length > 5, y = (many ? 356 : 372) + i * (many ? 42 : 66), sel = i === Game.menuSel, R = { x: 730, y: y - (many ? 20 : 28), w: 400, h: many ? 40 : 56, act: 'menu', i };
      uiRects.push(R);
      if (sel) {
        const wv = Math.sin(t * 6) * 2;
        cel(ctx, [[R.x - 10, R.y + 6], [R.x + R.w + 10, R.y + 2], [R.x + R.w - 6, R.y + R.h / 2], [R.x + R.w + 14, R.y + R.h - 2], [R.x - 14, R.y + R.h + 2], [R.x + 4, R.y + R.h / 2]], '#a5241a', '#5e130e', { seed: 900 + i, lw: 4, j: 1 });
        drawGooseSkull(ctx, R.x - 34 + wv, y, 1, C.gold, C.goldS);
        ctx.save(); ctx.scale(-1, 1); drawGooseSkull(ctx, -(R.x + R.w + 34) - wv, y, 1, C.gold, C.goldS); ctx.restore();
      }
      txt(ctx, it.label, R.x + R.w / 2, y + 2, (sel ? 42 : 36) * (many ? 0.8 : 1), sel ? '#fff2d0' : '#c9b48a', 'center', F_TITLE);
    });
    txt(ctx, isPhone() ? 'Tap to choose' : '↑ ↓  or  mouse to choose   •   ENTER  /  click  to select', 930, 672, 15, '#9a8f86');
    if (Save.d.cleared > 0) txt(ctx, `Levels cleared: ${Save.d.cleared} / ${LEVELS.length}`, 930, 698, 15, '#c9b48a');
  } else drawMenuPanel();
  ctx.save(); ctx.translate(Input.mx, Input.my); shp(ctx, [[0, 0], [18, 8], [8, 10], [6, 20]], C.gold, { seed: 780, lw: 2.5, j: 0.2 }); ctx.restore();
}
function parchment(x, y, w, h, seed) {
  cel(ctx, [[x, y + 4], [x + w, y], [x + w + 4, y + h], [x - 2, y + h + 3]], '#e0cc9a', '#a8915e', { seed, lw: 5, j: 1.5, dx: -5, dy: -7 });
  circ(ctx, x + w - 18, y + h - 14, 13, C.red, 3);
}
function drawMenuPanel() {
  const t = Game.t;
  if (Game.panel === 'controls') {
    parchment(700, 214, 480, 470, 950); Game.panelRect = { x: 700, y: 214, w: 480, h: 470 };
    if (isPhone()) { txt(ctx, 'Touch Controls', 940, 260, 32, '#3a2410', 'center', F_TITLE, 0); [['Left thumb', 'drag anywhere to move'], ['Drag down', 'drop through girders'], ['Right stick', 'aim and fire (it helps you aim)'], ['JUMP', 'tap again to double jump'], ['SLASH', 'melee combo'], ['SWAP', 'next weapon'], ['ROAR', 'stun nearby demons'], ['FURY', 'when your fury is full'], ['II', 'pause']].forEach(([k, v], i) => { txt(ctx, k, 900, 310 + i * 32, 19, '#7a1a12', 'right', F_HUD, 0); txt(ctx, v, 916, 310 + i * 32, 19, '#2a180c', 'left', F_HUD, 0); }); }
    else drawRemap(720, 248);
    txt(ctx, 'Mouse: aim, left click fire, right click melee  •  Gamepad and touch work too', 940, 600, 12, '#5a4020', 'center', F_HUD, 0);
    if (!isPhone()) txt(ctx, 'ENTER or click a control to rebind it', 940, 622, 13, '#5a4020', 'center', F_HUD, 0);
    backButton(940, 652);
  } else if (Game.panel === 'options') {
    parchment(720, 280, 440, 420, 951); Game.panelRect = { x: 720, y: 280, w: 440, h: 420 };
    txt(ctx, 'Options', 940, 318, 40, '#3a2410', 'center', F_TITLE, 0);
    const rows = [['Sound', !Sfx.muted], ['Music', Opts.d.music], ['Screen shake', Opts.d.shake], ['Fancy lighting', !Opts.d.lowfx], ['Difficulty', diff().name], ['Colour vision', CB_MODES[(Opts.d.cb || 0) % CB_MODES.length]], ['Reduce flashing', !!Opts.d.noflash], ['Device', isPhone() ? 'Phone' : 'PC']];
    Game.optSel = Game.optSel || 0;
    rows.forEach(([k, on], i) => {
      const y = 352 + i * 37, R = { x: 760, y: y - 17, w: 360, h: 34, act: 'opt', i }; uiRects.push(R);
      if (i === Game.optSel || hoverIn(R)) { ctx.fillStyle = 'rgba(165,36,26,0.18)'; ctx.fillRect(R.x, R.y, R.w, R.h); }
      txt(ctx, k, 790, y, 28, '#2a180c', 'left', F_HUD, 0);
      if (typeof on === 'string') { cel(ctx, [[970, y - 16], [1100, y - 16], [1100, y + 16], [970, y + 16]], '#8a1a14', '#4a0a08', { seed: 960 + i, lw: 3, j: 0.4 }); txt(ctx, on, 1035, y + 1, 20, '#fff2d0'); }
      else { cel(ctx, [[1010, y - 16], [1090, y - 16], [1090, y + 16], [1010, y + 16]], on ? '#5a8a2a' : '#6a2a20', on ? '#3a5a1a' : '#3a1410', { seed: 960 + i, lw: 3, j: 0.4 });
      txt(ctx, on ? 'ON' : 'OFF', 1050, y + 1, 22, '#fff2d0'); }
    });
    txt(ctx, diff().desc, 940, 648, 16, '#5a4020', 'center', F_HUD, 0); backButton(940, 676);
  } else if (Game.panel === 'confirm') {
    parchment(720, 330, 440, 230, 952);
    txt(ctx, 'Abandon the descent?', 940, 376, 36, '#3a2410', 'center', F_TITLE, 0);
    txt(ctx, 'All progress and unlocked weapons will be lost.', 940, 420, 19, '#5a2a10', 'center', F_HUD, 0);
    const yes = { x: 770, y: 460, w: 160, h: 50, act: 'yes' }, no = { x: 950, y: 460, w: 160, h: 50, act: 'no' }; uiRects.push(yes, no);
    for (const [r, l, c] of [[yes, 'YES (Y)', '#a5241a'], [no, 'NO (N)', '#4a3a2a']]) { cel(ctx, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], hoverIn(r) ? '#d04a3a' : c, '#2a1410', { seed: r.x, lw: 3.5, j: 0.6 }); txt(ctx, l, r.x + r.w / 2, r.y + r.h / 2, 24, '#fff2d0'); }
  }
}
function drawPause() {
  ctx.fillStyle = 'rgba(8,4,4,0.78)'; ctx.fillRect(0, 0, VW, VH);
  txt(ctx, 'Paused', VW / 2, 110, 80, '#f2d27a', 'center', F_TITLE);
  txt(ctx, levelDef(Game.level).name, VW / 2, 170, 26, '#e6d6b6');
  if (!isPhone()) controlsList(VW / 2 - 10, 230, 22);
  [['resume', 'Resume'], ['restart', Game.mode ? 'Restart run' : 'Restart level'], ['quit', 'Quit']].forEach(([kind, label], i) => {
    const R = { x: VW / 2 - 160, y: (isPhone() ? 250 : 470) + i * (isPhone() ? 110 : 62), w: 320, h: isPhone() ? 86 : 52, act: 'pausebtn', kind }; uiRects.push(R);
    hudPlate(R.x, R.y, R.w, R.h, 3100 + i); txt(ctx, label, R.x + R.w / 2, R.y + R.h / 2 + 2, isPhone() ? 40 : 28, hoverIn(R) ? '#ffd36a' : '#f4e6c0', 'center', F_TITLE);
  });
  if (!isPhone()) txt(ctx, 'ESC  resume   •   R  restart level   •   X  quit   •   M  sound ' + (Sfx.muted ? 'OFF' : 'ON'), VW / 2, 680, 20, '#ffffff');
}
function drawDead() {
  const k = Math.min(1, Game.endT * 2);
  ctx.fillStyle = `rgba(40,0,0,${0.6 * k})`; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalAlpha = k;
  txt(ctx, 'You Died', VW / 2, 280, 72, '#e04a3a', 'center', F_TITLE, 10);
  txt(ctx, `Deaths: ${G.stats.deaths}   •   Demons slain: ${G.stats.kills}`, VW / 2, 360, 26, '#e6d6b6');
  if (Game.endT > 0.6 && Math.sin(Game.t * 4) > -0.4) txt(ctx, isPhone() ? 'TAP to rise again at the last shrine' : 'SPACE  or  CLICK  to rise again at the last shrine', VW / 2, 440, 28, '#ffffff');
  txt(ctx, 'X  to retreat to the map', VW / 2, 486, 20, '#bfae8e');
  ctx.restore();
}
function drawClear() {
  const k = Math.min(1, Game.endT), ci = Game.clearInfo, s = ci.stats;
  ctx.fillStyle = `rgba(10,6,2,${0.75 * k})`; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalAlpha = k;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, VW / 2, 150, 380, 'rgba(255,200,100,0.25)'); ctx.globalCompositeOperation = 'source-over';
  txt(ctx, ci.final ? 'The Gate Is Sealed' : 'Level Cleared', VW / 2, 110, ci.final ? 80 : 90, '#f2d27a', 'center', F_TITLE, 12);
  txt(ctx, ci.final ? 'The Hollow Crown is broken. Every era is free of Hell, for now.' : levelDef(Game.level).name, VW / 2, 180, 26, '#e6d6b6');
  const m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60);
  const rows = [['TIME', `${m}:${String(sec).padStart(2, '0')}`], ['DEMONS SLAIN', s.kills], ['BEST KILL STREAK', 'x' + s.bestCombo], ['DEATHS', s.deaths], ['SCORE', s.score.toLocaleString()]];
  rows.forEach(([a, b], i) => { txt(ctx, a, VW / 2 - 20, 250 + i * 40, 26, '#c9b48a', 'right'); txt(ctx, String(b), VW / 2 + 20, 250 + i * 40, 28, '#ffffff', 'left'); });
  const rn = { S: 'SLAYER', A: 'BUTCHER', B: 'WARDEN', C: 'RECRUIT' }[ci.rank];
  const rs = Game.endT < 1.2 ? 1 : easeOutBack(Math.min(1, (Game.endT - 1.2) / 0.4));
  if (Game.endT > 1.2) { ctx.save(); ctx.translate(VW / 2 + 330, 320); ctx.scale(rs, rs); txt(ctx, ci.rank, 0, 0, 150, '#ffd36a', 'center', F_TITLE, 14); txt(ctx, rn, 0, 90, 28, '#ffd36a'); ctx.restore(); }
  if (ci.tithe) { coin(VW / 2 - 330, 455, 13); txt(ctx, `+${ci.tithe} SOULS`, VW / 2 - 310, 456, 30, '#ffd36a', 'left', F_TITLE); txt(ctx, `${Save.d.tithes} souls harvested`, VW / 2 - 310, 482, 16, '#c9b48a', 'left'); }
  if (ci.unlocks.length) {
    txt(ctx, 'NEW IN THE ARMOURY', VW / 2, 490, 24, '#ff9a5a');
    txt(ctx, ci.unlocks.join('   •   '), VW / 2, 528, 32, '#ffe27a', 'center', F_TITLE);
  }
  if (ci.final) txt(ctx, 'Thanks for playing, Warden.', VW / 2, 580, 22, '#e6d6b6');
  if (Game.endT > 1.5 && Math.sin(Game.t * 4) > -0.4) txt(ctx, ci.final ? 'SPACE  or  CLICK  to return to the title' : 'SPACE  or  CLICK  to return to the map', VW / 2, 650, 28, '#ffffff');
  ctx.restore();
}

function drawCine() {
  const c = G.cine, b = c.b, t = c.t;
  const bars = Math.min(1, t / 0.35, (c.max - t) / 0.35) * 92;
  // red vignette and a flash as the boss is revealed
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.9); vg.addColorStop(0, 'rgba(90,0,0,0)'); vg.addColorStop(1, `rgba(90,0,0,${0.5 * Math.min(1, t / 0.5, (c.max - t) / 0.4)})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  if (t > 0.35 && t < 0.6) { ctx.fillStyle = `rgba(255,240,220,${0.5 * (1 - (t - 0.35) / 0.25)})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, bars); ctx.fillRect(0, VH - bars, VW, bars);
  const inT = clamp((t - 0.55) / 0.5, 0, 1), outT = clamp((c.max - t) / 0.45, 0, 1), a = Math.min(inT, outT);
  if (a <= 0) return;
  const boss = G.bossArena && G.bossArena.endsLevel;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - easeOutBack(inT)) * -180);
  // the title banner: crimson cloth with a gilded frame and skull studs
  const Y0 = 128;
  cel(ctx, [[150, Y0], [VW - 150, Y0 - 6], [VW - 130, Y0 + 132], [130, Y0 + 138]], boss ? '#8a1a14' : '#3a2a48', boss ? '#3e0806' : '#1a1024', { seed: 990, lw: 6, j: 2 });
  line(ctx, [[160, Y0 + 12], [VW - 160, Y0 + 6]], 3, C.gold, 991, 0.6); line(ctx, [[150, Y0 + 124], [VW - 150, Y0 + 128]], 3, C.gold, 992, 0.6);
  for (const x of [178, VW - 178]) { drawGooseSkull(ctx, x, Y0 + 68, 1.6, C.bone, C.boneS); for (const s of [-1, 1]) line(ctx, [[x + s * 18, Y0 + 52], [x + s * 34, Y0 + 40], [x + s * 30, Y0 + 70]], 3, C.gold, 993 + s, 0.3); }
  txt(ctx, boss ? '\u2620   B O S S   \u2620' : '\u2694   C H A M P I O N   \u2694', VW / 2, Y0 + 158, 22, boss ? '#ffb0a0' : '#d8c0ff', 'center');
  txt(ctx, b.name, VW / 2, Y0 + 52, b.name.length > 22 ? 52 : 64, '#ffe9b0', 'center', F_TITLE, 12);
  txt(ctx, b.sub || '', VW / 2, Y0 + 98, 22, '#f4d0b0', 'center');
  const q = BOSS_LINES[c.key] || '', n = Math.floor(Math.max(0, t - 1.0) * 40);
  if (q && n > 0) txt(ctx, '\u201C' + q.slice(0, n) + (n < q.length ? '' : '\u201D'), VW / 2, VH - 48, 24, '#fff2d0', 'center', F_HUD, 6);
  ctx.restore();
}
// ---------- campaign: the crusade map ----------
const ACT_NODES = [[120, 520], [290, 445], [150, 320], [340, 225], [530, 320], [650, 200]];
function actOf(i) { return Math.min(ACTS.length - 1, Math.floor(i / 6)); }
function coin(x, y, r = 10) { cel(ctx, ePts(x, y, r, r, 10), C.gold, C.goldS, { seed: 999, smooth: true, lw: 2.4 }); drawGooseSkull(ctx, x - r * 0.25, y, r * 0.06, '#8c6a1e', '#8c6a1e'); }
function button(r, label, hot, col = '#b3261e', size = 30) {
  const h = hoverIn(r) || hot;
  cel(ctx, [[r.x, r.y], [r.x + r.w, r.y - 2], [r.x + r.w + 3, r.y + r.h], [r.x - 2, r.y + r.h + 2]], h ? lighten(col) || col : col, '#2a0a06', { seed: r.x + r.y, lw: 4, j: 0.8 });
  txt(ctx, label, r.x + r.w / 2, r.y + r.h / 2, size, '#fff2d0', 'center', F_TITLE);
}
function panel(x, y, w, h, seed) { cel(ctx, [[x, y], [x + w, y - 3], [x + w + 3, y + h], [x - 2, y + h + 3]], 'rgba(28,18,14,0.94)', 'rgba(14,9,7,0.94)', { seed, lw: 4, j: 1 }); }
function pips(x, y, n, max = 3, s = 6) { for (let i = 0; i < max; i++) { ctx.save(); ctx.translate(x + i * (s * 2 + 3), y); ctx.rotate(Math.PI / 4); ctx.fillStyle = i < n ? (n >= 3 ? '#ff9a3a' : C.gold) : '#3a2e28'; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore(); } }
function updateMap(dt) {
  const maxSel = Math.min(Save.d.cleared, LEVELS.length - 1);
  if (Input.hit('left')) { Game.sel = Math.max(0, Game.sel - 1); Sfx.click(); }
  if (Input.hit('right')) { Game.sel = Math.min(maxSel, Game.sel + 1); Sfx.click(); }
  if (Input.hits.has('KeyQ') || Input.padHits.has(4)) { const a = Math.max(0, actOf(Game.sel) - 1); Game.sel = Math.min(maxSel, ACTS[a].from + 5, Math.max(ACTS[a].from, Game.sel - 6)); Sfx.click(); }
  if (Input.hits.has('KeyE') || Input.padHits.has(5)) { const a = Math.min(ACTS.length - 1, actOf(Game.sel) + 1); if (ACTS[a].from <= maxSel) { Game.sel = Math.min(maxSel, ACTS[a].from); Sfx.click(); } }
  if (Input.hits.has('Escape')) { Game.state = 'title'; return; }
  if ((Input.hits.has('Tab') || Input.padHits.has(3)) && Save.d.cleared > 0) { openArmoury('map'); return; }
  for (const r of uiRects) if (clickIn(r)) {
    if (r.act === 'node') { Game.sel = r.i; Sfx.click(); }
    else if (r.act === 'act') { Game.sel = Math.min(maxSel, ACTS[r.i].from); Sfx.click(); }
    else if (r.act === 'arm') { openArmoury('map'); return; }
    else if (r.act === 'go') { Sfx.bell(); beginLevel(Game.sel); return; }
  }
  if (Input.hits.has('Enter') || Input.hits.has('Space') || Input.padHits.has(0) || Input.padHits.has(9)) { Sfx.bell(); beginLevel(Game.sel); }
}
function drawMap() {
  const t = Game.t; ART.boil = Math.floor(t * 8); uiRects = [];
  const act = actOf(Game.sel), A = ACTS[act];
  setBackgrounds(['cathedral', 'crypt', 'void', 'throne'][act] || 'cathedral');
  ctx.drawImage(BG.sky, -100, -140);
  ctx.fillStyle = 'rgba(12,6,6,0.62)'; ctx.fillRect(0, 0, VW, VH);
  // header
  txt(ctx, 'The Descent', 40, 44, 50, '#f2d27a', 'left', F_TITLE, 9);
  ACTS.forEach((a, i) => {
    const r = { x: 296 + i * 150, y: 18, w: 142, h: 52, act: 'act', i }, locked = a.from > Save.d.cleared, sel = i === act;
    if (!locked) uiRects.push(r);
    cel(ctx, [[r.x, r.y], [r.x + r.w, r.y - 2], [r.x + r.w + 2, r.y + r.h], [r.x - 2, r.y + r.h + 2]], sel ? '#8a1a14' : locked ? '#2a221c' : hoverIn(r) ? '#4a2a20' : '#3a241c', '#1a0a06', { seed: 600 + i, lw: 3.5, j: 0.8 });
    txt(ctx, a.name + (locked ? ' • SEALED' : ''), r.x + r.w / 2, r.y + 17, 13, locked ? '#6a5a4a' : '#ffb0a0');
    txt(ctx, a.title, r.x + r.w / 2, r.y + 37, a.title.length > 16 ? 14 : 17, locked ? '#6a5a4a' : '#fff2d0', 'center', F_TITLE);
  });
  coin(1074, 44, 12); txt(ctx, String(Save.d.tithes || 0), 1092, 45, 26, '#ffd36a', 'left', F_TITLE);
  txt(ctx, `${Save.d.cleared} / ${LEVELS.length}`, 1240, 34, 22, '#f4e6c0', 'right'); txt(ctx, 'CLEARED', 1240, 56, 14, '#9a8f86', 'right');
  // parchment + route
  const PX = 30, PY = 92;
  cel(ctx, [[PX, PY + 4], [PX + 750, PY], [PX + 756, PY + 600], [PX - 4, PY + 604]], '#d8c493', '#a8915e', { seed: 701 + act, lw: 6, j: 2, dx: -6, dy: -8 });
  ctx.save(); ctx.globalAlpha = 0.16;
  for (let i = 0; i < 40; i++) { ctx.fillStyle = '#6a4a20'; ctx.beginPath(); ctx.ellipse(PX + 30 + Math.abs(hash(i + act * 50)) * 690, PY + 20 + Math.abs(hash(i + 40)) * 560, 20 + Math.abs(hash(i + 9)) * 50, 8 + Math.abs(hash(i + 3)) * 20, hash(i + 5), 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 0.3; drawHeraldry(ctx, PX + 600, PY + 480, 1.4, '#6a4a20', '#6a4a20'); ctx.restore();
  txt(ctx, `${A.name}: ${A.title}`, PX + 375, PY + 36, 30, '#3a2410', 'center', F_TITLE, 0);
  const node = (k) => [PX + ACT_NODES[k][0], PY + ACT_NODES[k][1]];
  for (let k = 0; k < 5; k++) {
    const i = A.from + k, [ax, ay] = node(k), [bx, by] = node(k + 1), done = i < Save.d.cleared;
    ctx.save(); ctx.setLineDash([10, 9]); ctx.lineDashOffset = done ? -t * 30 : 0;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2 + (k % 2 ? 60 : -60), (ay + by) / 2, bx, by);
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(40,24,10,0.6)'; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = done ? '#b8862a' : '#6a4a2a'; ctx.stroke();
    ctx.restore();
  }
  for (let k = 0; k < 6; k++) {
    const i = A.from + k, L = LEVELS[i], [x, y] = node(k), locked = i > Save.d.cleared, cleared = i < Save.d.cleared, sel = i === Game.sel, big = !!L.boss, r = big ? 44 : 34;
    const R = { x: x - r, y: y - r, w: r * 2, h: r * 2, act: 'node', i };
    if (!locked) uiRects.push(R);
    const hov = !locked && hoverIn(R);
    if (sel) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 90 + Math.sin(t * 4) * 8, 'rgba(255,200,90,0.55)'); ctx.restore(); }
    if (big && !locked) for (let q = 0; q < 7; q++) { const a = -Math.PI / 2 + (q - 3) * 0.32; shp(ctx, [[x + Math.cos(a - 0.1) * (r - 2), y + Math.sin(a - 0.1) * (r - 2)], [x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18)], [x + Math.cos(a + 0.1) * (r - 2), y + Math.sin(a + 0.1) * (r - 2)]], C.gold, { seed: 720 + q + i * 9, lw: 2.4, j: 0.3 }); }
    cel(ctx, ePts(x, y, r + (hov ? 3 : 0), r + (hov ? 3 : 0), 12), locked ? '#4a3e36' : cleared ? C.gold : '#c42a20', locked ? '#2a221c' : cleared ? C.goldS : '#7a120c', { seed: 710 + i, smooth: true, lw: 4.5 });
    ctx.beginPath(); ctx.arc(x, y, r - 8, 0, TAU); ctx.lineWidth = 2.5; ctx.strokeStyle = locked ? '#2a221c' : cleared ? '#8c6a1e' : '#e0584a'; ctx.stroke();
    if (locked) { cel(ctx, [[x - 11, y - 2], [x + 11, y - 2], [x + 11, y + 14], [x - 11, y + 14]], '#6b6b73', '#3c3c44', { seed: 730 + i, lw: 2.6, j: 0.3 }); ctx.beginPath(); ctx.arc(x, y - 4, 7, Math.PI, TAU); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
    else if (big) drawGooseSkull(ctx, x - 6, y + 2, 1.5, cleared ? '#fff2c0' : '#f0e2c0', cleared ? '#c9a050' : '#a69c80');
    else txt(ctx, String(i + 1), x, y + 2, 34, cleared ? '#3a2410' : '#ffe9c0', 'center', F_TITLE, 0);
    if (L.mini && !locked) { for (const [a0, a1] of [[[x + r - 14, y - r + 2], [x + r + 8, y - r + 24]], [[x + r + 8, y - r + 2], [x + r - 14, y - r + 24]]]) { line(ctx, [a0, a1], 4, INK, 740 + i, 0.2); line(ctx, [a0, a1], 2, '#cfd4dc', 742 + i, 0.2); } }
    const best = Save.d.best[i];
    if (best) { cel(ctx, ePts(x - r + 2, y + r - 6, 14, 14, 8), '#2a1c18', '#1a100c', { seed: 750 + i, smooth: true, lw: 2.6 }); txt(ctx, best.rank, x - r + 2, y + r - 5, 18, '#ffd36a', 'center', F_TITLE, 0); }
    txt(ctx, L.name, x, y + r + 18, 16, locked ? '#6a5a4a' : '#2a180c', 'center', F_HUD, 0);
  }
  if (actOf(Game.sel) === act) { const [gx, gy] = node(Game.sel - A.from), big = !!LEVELS[Game.sel].boss;
    drawGoose(ctx, { anim: t, face: 1, vx: 0, vy: 0, onGround: true, runPhase: 0, aim: -0.2, sqx: 1, sqy: 1 + Math.abs(Math.sin(t * 4)) * 0.04, muzzle: 0, hurtFlash: 0, ranged: Save.d.ranged, melee: Save.d.melee }, gx, gy - (big ? 46 : 36) - Math.abs(Math.sin(t * 4)) * 6, 0.8); }
  // level card
  const L = LEVELS[Game.sel], px = 812, pw = 438;
  panel(px - 10, 92, pw + 10, 300, 760);
  txt(ctx, `LEVEL ${Game.sel + 1}` + (L.boss ? '  •  BOSS' : L.mini ? '  •  CHAMPION' : ''), px + 4, 116, 17, L.boss ? '#ff6a5a' : '#c9b48a', 'left');
  if (L.boss || L.mini) txt(ctx, L.boss || L.mini, px + pw - 8, 116, 16, L.boss ? '#ff8a7a' : '#cfd4dc', 'right');
  txt(ctx, L.name, px + 4, 152, L.name.length > 22 ? 32 : 40, '#f2d27a', 'left', F_TITLE);
  txt(ctx, L.sub, px + 4, 186, 18, '#bfae8e', 'left');
  ctx.font = `18px ${F_HUD}`; wrapText(ctx, L.desc, pw - 20).slice(0, 3).forEach((l, i) => txt(ctx, l, px + 4, 214 + i * 22, 18, '#e6d6b6', 'left'));
  L.foes.forEach((f, i) => miniFoe(f, px + 40 + i * 70, 340, f === 'brute' || f === 'bearer' ? 0.6 : 0.78));
  const best = Save.d.best[Game.sel];
  txt(ctx, best ? `BEST  ${best.rank}  •  ${best.score.toLocaleString()}` : 'UNCONQUERED', px + pw - 8, 372, 16, '#ffd36a', 'right');
  // loadout card
  panel(px - 10, 404, pw + 10, 186, 761);
  txt(ctx, 'Loadout', px + 4, 428, 26, '#f2d27a', 'left', F_TITLE);
  const lo = (y, kind, key) => {
    const defs = kind === 'ranged' ? RANGED : MELEE;
    ctx.save(); ctx.translate(px + 56, y); if (kind === 'ranged') { ctx.scale(1.15, 1.15); drawGun(ctx, key, fakeHolder(key)); } else { ctx.rotate(-0.5); ctx.scale(0.75, 0.75); drawMeleeWeapon(ctx, key, Game.t * 0.6, false); } ctx.restore();
    txt(ctx, defs[key].name, px + 150, y - 8, 21, '#ffd36a', 'left'); pips(px + 156, y + 16, upLevel(key));
  };
  lo(470, 'ranged', Save.d.ranged); lo(536, 'melee', Save.d.melee);
  if (Save.d.cleared > 0) { const ar = { x: px + pw - 150, y: 414, w: 140, h: 40, act: 'arm' }; uiRects.push(ar); button(ar, 'Armoury', false, '#3a4a6a', 24); txt(ctx, 'TAB', ar.x + ar.w / 2, ar.y + ar.h + 12, 12, '#9a8f86'); }
  else txt(ctx, 'The Armoury opens after level 1', px + pw - 8, 432, 15, '#9a8f86', 'right');
  const go = { x: px + 30, y: 612, w: pw - 60, h: 58, act: 'go' }; uiRects.push(go);
  button(go, 'Rip and Tear', false, '#b3261e', 36);
  txt(ctx, '← → level   •   Q / E act   •   TAB armoury   •   SPACE begin   •   ESC menu', 400, 710, 16, '#bfae8e');
  cursor();
}
function cursor() { ctx.save(); ctx.translate(Input.mx, Input.my); shp(ctx, [[0, 0], [18, 8], [8, 10], [6, 20]], C.gold, { seed: 780, lw: 2.5, j: 0.2 }); ctx.restore(); }

// ---------- the armoury ----------
function openArmoury(from) { Game.arm = { tab: 'ranged', sel: Math.max(0, Object.keys(RANGED).indexOf(Save.d.ranged)), from, t: 0 }; Game.state = 'armoury'; Sfx.click(); }
function armList(tab) { return Object.keys(tab === 'ranged' ? RANGED : MELEE); }
function updateArmoury(dt) {
  const A = Game.arm, list = armList(A.tab), defs = A.tab === 'ranged' ? RANGED : MELEE;
  A.t += dt;
  const move = (d) => { A.sel = clamp(A.sel + d, 0, list.length - 1); Sfx.click(); A.t = 0; };
  if (Input.hit('left')) move(-1); if (Input.hit('right')) move(1); if (Input.hit('up')) move(-7); if (Input.hit('down')) move(7);
  const swap = (tab) => { A.tab = tab; A.sel = Math.max(0, armList(tab).indexOf(Save.d[tab])); A.t = 0; Sfx.click(); };
  if (Input.hits.has('KeyQ') || Input.hits.has('KeyE') || Input.hits.has('Tab') || Input.padHits.has(4) || Input.padHits.has(5)) swap(A.tab === 'ranged' ? 'melee' : 'ranged');
  const key = list[A.sel], unlocked = defs[key].unlock <= Save.d.cleared;
  const equip = () => { if (!unlocked) { Sfx.clank(); return; } Save.d[A.tab] = key; Save.write(); Sfx.pickup(); };
  const upgrade = () => { const lv = upLevel(key); if (!unlocked || lv >= 3) { Sfx.clank(); return; } const c = UP_COST[lv]; if ((Save.d.tithes || 0) < c) { Sfx.clank(); A.deny = 0.5; return; } Save.d.tithes -= c; Save.d.upg = Save.d.upg || {}; Save.d.upg[key] = lv + 1; Save.write(); Sfx.bell(); Sfx.fanfare(); A.flash = 0.6; };
  A.deny = Math.max(0, (A.deny || 0) - dt); A.flash = Math.max(0, (A.flash || 0) - dt);
  if (Input.hits.has('Enter') || Input.hits.has('Space') || Input.padHits.has(0)) equip();
  if (Input.hits.has('KeyU') || Input.padHits.has(3)) upgrade();
  if (Input.hits.has('Escape') || Input.padHits.has(1)) { Game.state = A.from; Sfx.click(); return; }
  for (const r of uiRects) {
    if (r.act === 'card' && hoverIn(r) && Game.lastArmMouse !== Input.mx + ',' + Input.my && r.i !== A.sel) { A.sel = r.i; A.t = 0; }
    if (!clickIn(r)) continue;
    if (r.act === 'card') { if (A.sel === r.i) equip(); A.sel = r.i; }
    if (r.act === 'tab') swap(r.tab);
    if (r.act === 'equip') equip();
    if (r.act === 'upg') upgrade();
    if (r.act === 'back') { Game.state = A.from; Sfx.click(); return; }
  }
  Game.lastArmMouse = Input.mx + ',' + Input.my;
}
function drawArmoury() {
  const t = Game.t, A = Game.arm, list = armList(A.tab), defs = A.tab === 'ranged' ? RANGED : MELEE; ART.boil = Math.floor(t * 8); uiRects = [];
  setBackgrounds('forge');
  ctx.drawImage(BG.sky, -100, -140); drawLayer(BG.cath, 0, 0, -160, 0, 336);
  ctx.fillStyle = 'rgba(12,6,6,0.7)'; ctx.fillRect(0, 0, VW, VH);
  txt(ctx, 'The Armoury', 40, 44, 50, '#f2d27a', 'left', F_TITLE, 9);
  [['ranged', 'Firearms'], ['melee', 'Blades & Mauls']].forEach(([tab, label], i) => {
    const r = { x: 360 + i * 230, y: 20, w: 216, h: 48, act: 'tab', tab }; uiRects.push(r);
    cel(ctx, [[r.x, r.y], [r.x + r.w, r.y - 2], [r.x + r.w + 2, r.y + r.h], [r.x - 2, r.y + r.h + 2]], A.tab === tab ? '#8a1a14' : hoverIn(r) ? '#4a2a20' : '#3a241c', '#1a0a06', { seed: 640 + i, lw: 3.5, j: 0.8 });
    txt(ctx, label, r.x + r.w / 2, r.y + r.h / 2, 26, '#fff2d0', 'center', F_TITLE);
  });
  coin(1100, 44, 14); txt(ctx, String(Save.d.tithes || 0), 1122, 45, 32, A.deny > 0 ? '#ff4a3a' : '#ffd36a', 'left', F_TITLE);
  txt(ctx, 'SOULS', 1122, 68, 12, '#9a8f86', 'left');
  // grid
  list.forEach((k, i) => {
    const c = i % 7, r = Math.floor(i / 7), R = { x: 30 + c * 89, y: 92 + r * 126, w: 84, h: 116, act: 'card', i }; uiRects.push(R);
    const W = defs[k], lock = W.unlock > Save.d.cleared, sel = i === A.sel, eq = Save.d[A.tab] === k;
    cel(ctx, [[R.x, R.y], [R.x + R.w, R.y - 2], [R.x + R.w + 2, R.y + R.h], [R.x - 2, R.y + R.h + 2]], sel ? '#4a2a1e' : '#2a1c16', '#140c08', { seed: 660 + i, lw: sel ? 4.5 : 3, j: 0.6 });
    if (sel) { ctx.lineWidth = 3; ctx.strokeStyle = C.gold; ctx.strokeRect(R.x + 4, R.y + 4, R.w - 8, R.h - 8); }
    ctx.save(); ctx.translate(R.x + R.w / 2 - (A.tab === 'ranged' ? 27 : 12), R.y + 56);
    if (lock) { ART.flash = true; ART.flashCol = '#120a08'; }
    if (A.tab === 'ranged') { ctx.scale(0.66, 0.66); drawGun(ctx, k, fakeHolder(k)); } else { ctx.rotate(-0.6); ctx.scale(0.4, 0.4); ctx.translate(-30, 0); drawMeleeWeapon(ctx, k, t * (sel ? 2 : 0.3), false); }
    ART.flash = false; ART.flashCol = '#fff6e6';
    ctx.restore();
    if (lock) { txt(ctx, '🔒', R.x + R.w / 2, R.y + 52, 28, '#c9b48a'); txt(ctx, `Level ${W.unlock}`, R.x + R.w / 2, R.y + 100, 15, '#9a8f86'); }
    else { txt(ctx, W.short || (W.name.length > 12 ? W.name.split(/[ -]/).slice(-1)[0] : W.name), R.x + R.w / 2, R.y + 100, 14, sel ? '#ffd36a' : '#e6d6b6'); pips(R.x + R.w - 34, R.y + 14, upLevel(k), 3, 4); }
    if (eq) { cel(ctx, [[R.x - 4, R.y + 6], [R.x + 60, R.y + 6], [R.x + 52, R.y + 22], [R.x - 4, R.y + 22]], '#b3261e', '#6a120c', { seed: 680 + i, lw: 2.4, j: 0.3 }); txt(ctx, 'EQUIPPED', R.x + 26, R.y + 14, 11, '#fff2d0'); }
  });
  // preview stage
  const SX = 34, SY = 482, SW = 620, SH = 208;
  panel(SX, SY, SW, SH, 690);
  const k = list[A.sel], W = defs[k], lock = W.unlock > Save.d.cleared;
  ctx.save(); ctx.beginPath(); ctx.rect(SX, SY, SW, SH); ctx.clip();
  ctx.fillStyle = '#3a2e24'; ctx.fillRect(SX, SY + 180, SW, 30); line(ctx, [[SX, SY + 180], [SX + SW, SY + 180]], 3, INK, 691, 0.5);
  const hero = { anim: t, face: 1, vx: 0, vy: 0, onGround: true, runPhase: 0, aim: -0.05, sqx: 1, sqy: 1, muzzle: 0, hurtFlash: 0, ranged: A.tab === 'ranged' ? k : Save.d.ranged, melee: A.tab === 'melee' ? k : Save.d.melee, spinPhase: t * 3, charge: 0, shootCd: 0 };
  if (!lock) {
    if (A.tab === 'ranged') { const per = { pistols: 0.18, gatling: 0.08, flamer: 0.06, tesla: 0.3 }[k] || 0.6, ph = A.t % per; hero.muzzle = ph < 0.06 ? 0.06 - ph : 0; hero.recoil = Math.max(0, 1 - ph * 8); if (ph < 0.02 && A.lastShot !== Math.floor(A.t / per)) { A.lastShot = Math.floor(A.t / per); } }
    else {
      const steps = MELEE[k].steps, total = steps.reduce((s, x) => s + x.dur, 0) + 0.5; let tt = A.t % total, si = 0;
      while (si < steps.length && tt > steps[si].dur) { tt -= steps[si].dur; si++; }
      if (si < steps.length) {
        const st = steps[si], q = meleePose(st, tt); hero.mActive = true; hero.swordA = q.a; hero.swordExt = q.ext; hero.mDir = sgn(st.to - st.wind) || 1; hero.mLean = tt >= st.t0 - 0.04 && tt <= st.t1 + 0.08 ? (st.spin ? 0 : st.thrust ? 0.16 : 0.13 * hero.mDir) : 0;
        hero.trail = []; for (let x = Math.max(0, st.t0 - 0.02); x <= Math.min(tt, st.t1 + 0.07); x += 1 / 120) { const qq = meleePose(st, x); hero.trail.push({ a: qq.a, ext: qq.ext, t: x }); }
        hero.anim = tt;
      }
    }
  }
  drawGoose(ctx, hero, SX + 170, SY + 180, 1.12);
  if (A.tab === 'ranged' && !lock && hero.muzzle > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, SX + 300, SY + 110, 120, 'rgba(255,200,100,0.6)'); ctx.restore(); }
  ctx.restore();
  txt(ctx, 'PREVIEW', SX + SW - 12, SY + 18, 13, '#9a8f86', 'right');
  // detail panel
  const DX = 690, DY = 92, DW = 560;
  panel(DX, DY, DW, 598, 692);
  ctx.save(); ctx.translate(DX + 150, DY + 90); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 40, 0, 140, lock ? 'rgba(80,80,80,0.2)' : 'rgba(255,190,90,0.3)'); ctx.restore();
  ctx.save(); ctx.translate(DX + 100, DY + 92); if (lock) { ART.flash = true; ART.flashCol = '#120a08'; }
  if (A.tab === 'ranged') { ctx.scale(2.6, 2.6); drawGun(ctx, k, fakeHolder(k)); } else { ctx.rotate(-0.35); ctx.scale(1.35, 1.35); ctx.translate(-30, 0); drawMeleeWeapon(ctx, k, t, true); }
  ART.flash = false; ART.flashCol = '#fff6e6'; ctx.restore();
  const lv = upLevel(k);
  txt(ctx, W.name, DX + 24, DY + 196, W.name.length > 22 ? 34 : 40, lock ? '#9a8f86' : '#f2d27a', 'left', F_TITLE);
  ctx.font = `19px ${F_HUD}`; wrapText(ctx, W.desc, DW - 50).slice(0, 3).forEach((l, i) => txt(ctx, l, DX + 24, DY + 234 + i * 23, 19, '#e6d6b6', 'left'));
  W.stats.forEach((v, si) => {
    const y = DY + 320 + si * 30, val = Math.min(7, v + (si === 0 ? Math.min(lv, 2) * 0.5 : si === 2 ? Math.min(lv, 2) * 0.25 : 0));
    txt(ctx, STAT_NAMES[si], DX + 24, y, 17, '#c9b48a', 'left');
    for (let q = 0; q < 7; q++) { ctx.fillStyle = q < Math.floor(val) ? (q >= v ? '#ff9a3a' : '#ffd36a') : q < val ? '#a07a2a' : '#3a2e28'; ctx.fillRect(DX + 120 + q * 34, y - 8, 30, 14); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.strokeRect(DX + 120 + q * 34, y - 8, 30, 14); }
  });
  // upgrades
  line(ctx, [[DX + 20, DY + 410], [DX + DW - 20, DY + 410]], 2, 'rgba(220,174,66,0.5)', 9, 0.4);
  txt(ctx, 'Upgrades', DX + 24, DY + 438, 28, '#f2d27a', 'left', F_TITLE);
  pips(DX + 220, DY + 440, lv, 3, 10);
  if (A.flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, DX + 250, DY + 440, 120 * A.flash, 'rgba(255,220,120,0.8)'); ctx.restore(); }
  const perkTxt = A.tab === 'ranged' ? W.perk : (MELEE_RELIC[k] ? MELEE_RELIC[k].name + ': ' + MELEE_RELIC[k].text : '');
  if (lv < 3) { txt(ctx, `Next: ${upText(lv, A.tab === 'melee')}`, DX + 24, DY + 474, 18, '#e6d6b6', 'left'); }
  else txt(ctx, 'Fully upgraded', DX + 24, DY + 474, 18, '#ffd36a', 'left');
  ctx.font = `15px ${F_HUD}`; wrapText(ctx, 'RELIC PERK (III): ' + perkTxt, DW - 250).slice(0, 2).forEach((l, q) => txt(ctx, l, DX + 24, DY + 500 + q * 18, 15, lv >= 3 ? '#ff9a3a' : '#8a7a6a', 'left'));
  if (!lock && lv < 3) {
    const ur = { x: DX + DW - 200, y: DY + 452, w: 176, h: 46, act: 'upg' }; uiRects.push(ur);
    const can = (Save.d.tithes || 0) >= UP_COST[lv];
    button(ur, '', false, can ? '#3a6a2a' : '#3a3430', 24);
    txt(ctx, 'Upgrade', ur.x + 64, ur.y + ur.h / 2, 24, can ? '#fff2d0' : '#8a7a6a', 'center', F_TITLE); coin(ur.x + 124, ur.y + ur.h / 2, 9); txt(ctx, String(UP_COST[lv]), ur.x + 136, ur.y + ur.h / 2 + 1, 20, can ? '#ffd36a' : '#8a7a6a', 'left');
    txt(ctx, 'U', ur.x + ur.w / 2, ur.y + ur.h + 12, 12, '#9a8f86');
  }
  const eq = { x: DX + 24, y: DY + 528, w: 250, h: 52, act: 'equip' }, back = { x: DX + DW - 200, y: DY + 528, w: 176, h: 52, act: 'back' };
  uiRects.push(eq, back);
  if (lock) txt(ctx, `Unlocks after level ${W.unlock}`, eq.x + eq.w / 2, eq.y + eq.h / 2, 22, '#9a8f86');
  else if (Save.d[A.tab] === k) txt(ctx, '✔ Equipped', eq.x + eq.w / 2, eq.y + eq.h / 2, 30, '#ffd36a', 'center', F_TITLE);
  else button(eq, 'Equip', false, '#b3261e', 32);
  button(back, 'Back', false, '#3a2e28', 28);
  txt(ctx, isPhone() ? 'Tap a weapon, then Equip or Upgrade' : '← ↑ → ↓ browse   •   Q / E / TAB switch   •   ENTER equip   •   U upgrade   •   ESC back', 340, 710, 15, '#bfae8e');
  cursor();
}
