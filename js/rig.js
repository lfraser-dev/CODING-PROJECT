'use strict';
// A shared cartoon rig. Every fighter is drawn as limbs posed from its state and move; each character
// supplies its proportions, colours, torso, head, weapon and extras.
// Angles: 0 = limb hanging straight down, +π/2 = pointing forward (the way the fighter faces), π = straight up.
const dirOf = (a) => [Math.sin(a), Math.cos(a)];
function basePose() { return { lean: 0, crouch: 0, aF: [0.3, 0.5], aB: [-0.3, 0.5], lF: [0.15, -0.15], lB: [-0.15, -0.15], spin: 0, sq: 1, wpn: 0, fx: null }; }
function poseOf(f) {
  const P = basePose(), t = B.frame, S = f.state, st = f.st, ch = f.ch;
  const breathe = Math.sin(t * 0.08 + f.slot) * 0.06;
  P.aF = [0.35 + breathe, 0.7]; P.aB = [-0.25 - breathe, 0.6];
  if (S === 'walk' || S === 'run') {
    const run = S === 'run', ph = st * (run ? 0.38 : 0.22), s = Math.sin(ph), c = Math.cos(ph);
    P.lean = run ? 0.28 : 0.06;
    P.lF = [s * (run ? 1.0 : 0.6), -0.3 - Math.max(0, c) * (run ? 1.3 : 0.6)]; P.lB = [-s * (run ? 1.0 : 0.6), -0.3 - Math.max(0, -c) * (run ? 1.3 : 0.6)];
    P.aF = [-s * (run ? 1.0 : 0.5) + 0.2, run ? 1.4 : 0.6]; P.aB = [s * (run ? 1.0 : 0.5) - 0.1, run ? 1.4 : 0.6];
    P.bob = Math.abs(c) * (run ? 5 : 2);
  } else if (S === 'crouch') { P.crouch = 0.5; P.lean = 0.35; P.aF = [0.8, 1.2]; P.aB = [0.3, 1.0]; }
  else if (S === 'jumpsquat' || S === 'land') { P.crouch = 0.4; P.lean = 0.2; P.aF = [0.6, 1]; P.aB = [-0.4, 0.8]; }
  else if (S === 'air' || S === 'helpless' || S === 'shieldbreak') {
    if (f.vy < 0) { P.lF = [1.0, -1.6]; P.lB = [0.2, -0.6]; P.aF = [2.4, 0.5]; P.aB = [-1.2, 0.4]; }
    else { P.lF = [0.4, -0.6]; P.lB = [-0.3, -0.4]; P.aF = [1.8, 0.4]; P.aB = [-1.6, 0.3]; }
    if (f.var.djT > 0) { f.var.djT--; P.spin = -(1 - f.var.djT / 18) * TAU; P.lF = [1.4, -2]; P.lB = [1.2, -2]; }
    if (S === 'helpless') { P.spin = 0; P.lean = -0.2; P.aF = [2.8, 0.2]; P.aB = [2.6, 0.2]; P.lF = [0.2, -0.1]; P.lB = [-0.1, -0.1]; }
    if (S === 'shieldbreak') { P.spin = Math.sin(t * 0.3) * 0.2; P.lean = -0.3; P.aF = [0.2, 0.2]; P.aB = [-0.2, 0.2]; P.dizzy = true; }
  } else if (S === 'shield' || S === 'shieldstun') { P.crouch = 0.15; P.lean = 0.1; P.aF = [1.3, 1.5]; P.aB = [1.0, 1.6]; }
  else if (S === 'roll') { P.spin = (f.var.rollDir === f.face ? 1 : -1) * Math.min(1, st / 22) * TAU; P.crouch = 0.4; P.lF = [1.2, -2]; P.lB = [1.0, -2]; P.aF = [1.2, 1.6]; P.aB = [1.0, 1.6]; P.ghost = true; }
  else if (S === 'spotdodge' || S === 'airdodge') { P.ghost = true; P.lean = -0.15; P.aF = [1.4, 1.6]; P.aB = [1.2, 1.6]; P.crouch = S === 'spotdodge' ? 0.3 : 0; }
  else if (S === 'hitstun') {
    if (f.launched) { P.spin = Math.atan2(f.vy, f.vx * f.face) + Math.PI / 2; P.aF = [2.6, 0.2]; P.aB = [-2.4, 0.3]; P.lF = [0.6, -0.1]; P.lB = [-0.7, -0.1]; }
    else { P.lean = -0.35; P.aF = [2.2, 0.6]; P.aB = [-1.6, 0.4]; P.lF = [0.4, -0.5]; P.lB = [-0.2, -0.2]; }
    P.hurt = true;
  } else if (S === 'ledge') { P.hang = true; P.aF = [3.0, 0.1]; P.aB = [2.8, 0.15]; P.lF = [0.3 + Math.sin(t * 0.1) * 0.1, -0.3]; P.lB = [-0.1, -0.4]; P.lean = 0.15; }
  else if (S === 'ledgeclimb') { P.crouch = 0.3; P.lean = 0.4; P.aF = [2.0, 0.8]; P.aB = [1.6, 0.8]; P.lF = [1.6, -2.0]; P.lB = [0.2, -0.4]; }
  else if (S === 'grabbing') { P.aF = [1.5, 0.3]; P.aB = [1.4, 0.4]; P.lean = 0.1; }
  else if (S === 'grabbed') { P.lean = -0.3; P.aF = [2.2, 0.4]; P.aB = [2.0, 0.4]; P.lF = [0.3, -0.2]; P.lB = [-0.2, -0.2]; P.hurt = true; }
  else if (S === 'respawn') { P.aF = [2.4, 0.3]; P.aB = [-2.4, 0.3]; }
  if (S === 'move' && f.move) movePose(f, P);
  return P;
}
function movePose(f, P) {
  const m = f.move, mf = f.mf, k0 = m.hits && m.hits.length ? m.hits[0].s : Math.max(2, (m.act || m.f * 0.35)), kEnd = m.hits && m.hits.length ? m.hits[m.hits.length - 1].e : k0 + 4;
  const w = clamp(mf / k0, 0, 1), a = clamp((mf - k0) / Math.max(1, kEnd - k0), 0, 1), r = clamp((mf - kEnd) / Math.max(1, m.f - kEnd), 0, 1);
  const ease = (x) => 1 - (1 - x) * (1 - x), mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const swing = (from, to, rest = [0.5, 0.6]) => (mf < k0 ? mix(P.aF, from, ease(w)) : mf <= kEnd ? mix(from, to, ease(a)) : mix(to, rest, r));
  if (!f.ground) { P.lF = [1.0, -1.4]; P.lB = [0.1, -0.6]; }
  switch (m.pose) {
    case 'jab': P.aF = swing([0.9, 2.0], [1.65, 0.05]); P.lean = 0.15 * (mf <= kEnd ? 1 : 1 - r); P.aB = [0.6, 1.4]; break;
    case 'jab2': P.aB = mf < k0 ? [0.9, 2.0] : mf <= kEnd ? [1.65, 0.05] : [0.8, 1.2]; P.aF = [0.7, 1.6]; P.lean = 0.18; break;
    case 'swing': P.aF = swing([2.9, 0.4], [0.7, 0.05]); P.lean = mf < k0 ? -0.15 : 0.3 * (1 - r); P.aB = [-0.6, 0.5]; P.lF = [0.7, -0.3]; P.lB = [-0.5, -0.2]; P.slash = mf >= k0 && mf <= kEnd + 2; break;
    case 'up': P.aF = swing([0.3, 0.6], [3.05, 0.05]); P.lean = -0.2; P.aB = [-0.4, 0.5]; P.slash = mf >= k0 && mf <= kEnd + 2; break;
    case 'low': P.crouch = 0.45; P.lean = 0.45; P.lF = mf >= k0 && mf <= kEnd + 3 ? [1.55, 0] : [0.6, -1.0]; P.aF = [1.0, 1.0]; P.aB = [0.2, 0.8]; break;
    case 'lowswing': P.crouch = 0.45; P.lean = 0.4; P.aF = swing([1.8, 0.4], [0.9, 0.05]); P.slash = mf >= k0 && mf <= kEnd + 2; break;
    case 'lunge': P.lean = 0.45; P.aF = swing([1.2, 1.4], [1.6, 0.05]); P.lF = [0.9, -0.3]; P.lB = [-1.0, -0.7]; P.slash = mf >= k0 && mf <= kEnd; break;
    case 'nair': if (mf >= k0 && mf <= kEnd) P.spin = a * TAU; P.aF = [1.7, 0.1]; P.aB = [-1.7, 0.1]; P.lF = [1.6, 0]; P.lB = [-1.4, 0]; P.slash = mf >= k0 && mf <= kEnd; break;
    case 'fair': P.aF = swing([3.1, 0.3], [0.6, 0.05]); P.lF = [1.2, -1.8]; P.lB = [0.6, -1.4]; P.slash = mf >= k0 && mf <= kEnd + 2; break;
    case 'bair': P.lean = 0.5; P.lB = mf >= k0 && mf <= kEnd + 2 ? [-1.75, 0] : [-0.6, -1.4]; P.aF = [1.0, 1.0]; P.aB = [0.4, 0.8]; P.lF = [0.8, -1.6]; break;
    case 'uair': P.spin = mf >= k0 && mf <= kEnd ? -a * 1.2 : 0; P.lF = mf >= k0 && mf <= kEnd + 2 ? [2.9, 0] : [1.2, -1.6]; P.aF = [-0.8, 0.4]; P.aB = [-1.2, 0.4]; break;
    case 'dair': P.lF = [0.15, 0]; P.lB = [-0.05, 0]; P.aF = swing([2.6, 0.3], [0.05, 0.05]); P.aB = [2.6, 0.4]; P.lean = 0.05; P.slash = mf >= k0 && mf <= kEnd; break;
    case 'stomp': P.lF = mf >= k0 ? [0.0, 0] : [1.3, -2]; P.lB = mf >= k0 ? [0.0, 0] : [1.1, -2]; P.aF = [2.8, 0.2]; P.aB = [2.6, 0.2]; break;
    case 'grab': P.aF = swing([1.0, 1.4], [1.55, 0.1]); P.aB = swing([0.8, 1.4], [1.45, 0.2]); P.lean = 0.25; break;
    case 'shoot': P.aF = [1.55 + (f.var.aim || 0), 0.05]; P.aB = [1.3, 0.9]; P.lean = mf > k0 && mf < k0 + 4 ? -0.1 : 0.05; break;
    case 'cast': P.aF = swing([0.8, 1.6], [1.5, 0.1]); P.aB = swing([0.6, 1.6], [1.3, 0.3]); P.lean = 0.1; break;
    case 'throw': P.aF = swing([3.0, 1.2], [1.1, 0.1]); P.lean = mf < k0 ? -0.2 : 0.25; P.aB = [0.8, 0.4]; break;
    case 'rise': P.aF = [3.0, 0.15]; P.aB = [2.7, 0.3]; P.lF = [0.15, -0.1]; P.lB = [-0.05, -0.2]; P.lean = -0.05; if (m.spinRise && mf > k0) P.spin = (mf - k0) * 0.5; P.slash = mf >= k0 && mf <= kEnd; break;
    case 'pound': P.lF = [1.2, -2.2]; P.lB = [1.0, -2.2]; P.aF = [0.4, 2]; P.aB = [0.2, 2]; P.crouch = 0.2; if (mf < k0) P.spin = -mf / k0 * TAU; break;
    case 'guard': P.crouch = 0.2; P.aF = [1.25, 1.3]; P.aB = [1.0, 1.4]; P.wpn = -1.1; P.lean = -0.1; break;
    case 'spin': P.spin = mf * 0.6; P.aF = [1.6, 0.1]; P.aB = [-1.6, 0.1]; P.slash = mf >= k0 && mf <= kEnd; break;
    case 'charge': P.crouch = 0.3; P.lean = 0.15; P.aF = [1.4 + (mf < k0 ? 0 : 0.2), mf < k0 ? 1.2 : 0.1]; P.aB = [1.2, 1.4]; break;
    case 'bow': P.aF = [1.57 + (f.var.aim || 0), 0.05]; P.aB = mf <= k0 ? [1.4, 1.5 + w * 0.5] : [1.2, 0.6]; P.lean = -0.05; break;
    default: P.aF = swing([1.0, 1.4], [1.6, 0.1]);
  }
  if (m.posefn) m.posefn(f, P, mf);
}
// blend toward the target pose so poses flow into each other instead of snapping
function smoothPose(f, P) {
  const q = f._pp; f._pp = P; if (!q || P.spin || q.spin || f.state === 'respawn') { f._pt = B.frame; return P; }
  const k = f.state === 'move' ? 0.6 : f.state === 'hitstun' ? 0.7 : 0.35;
  for (const key of ['aF', 'aB', 'lF', 'lB']) P[key] = [lerp(q[key][0], P[key][0], k), lerp(q[key][1], P[key][1], k)];
  P.lean = lerp(q.lean, P.lean, k); P.crouch = lerp(q.crouch, P.crouch, k); P.wpn = lerp(q.wpn || 0, P.wpn || 0, k); P.bob = lerp(q.bob || 0, P.bob || 0, k);
  return P;
}
// draw one fighter at its world position
function drawFighter(c, f) {
  if (f.state === 'dead') return;
  const ch = f.ch, P = smoothPose(f, poseOf(f)), col = f.col;
  c.save(); c.translate(f.x, f.y);
  const filt = []; if (f.hue) filt.push(`hue-rotate(${f.hue}deg)`); if (f.flashT > 0) filt.push('brightness(2.6) saturate(0.3)'); if (filt.length) c.filter = filt.join(' ');
  if (f.buffT > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -f.h / 2, f.h * 0.9 + Math.sin(B.frame * 0.3) * 6, (f.buffCol || '#ffd23a').startsWith('#') ? f.buffCol + '66' : f.buffCol); c.restore(); }
  if (f.state === 'respawn') { // the respawn halo-platform
    c.save(); c.globalAlpha = 0.9; poly(c, [[-44, 4], [44, 4], [30, 16], [-30, 16]], col[1], 4); c.globalCompositeOperation = 'lighter'; glow(c, 0, 8, 70, col[2] + ''); c.restore();
  }
  // a soft shadow on the ground beneath
  if ((f.invuln > 0 && B.frame % 6 < 3) || P.ghost) c.globalAlpha = 0.55;
  c.scale(f.face, 1);
  if (f.sqT > 0) { const k = (f.sqT / 10) * f.sqK; c.scale(1 - k * 0.16, 1 + k * 0.2); }
  const sc = ch.scale || 1; c.scale(sc, sc);
  const legL = ch.leg, hipY = -legL * (1 - P.crouch * 0.45) - (P.bob || 0);
  const pivotY = -ch.h / sc / 2;
  if (P.spin) { c.translate(0, pivotY); c.rotate(P.spin); c.translate(0, -pivotY); }
  if (P.hang) c.translate(0, 0);
  const hip = [0, hipY], tor = ch.torso, sh = [Math.sin(P.lean) * tor, hipY - Math.cos(P.lean) * tor];
  const limb = (o, ang, len, w, colr, foot) => { const [ax, ay] = dirOf(ang[0]), k = [o[0] + ax * len / 2, o[1] + ay * len / 2], [bx, by] = dirOf(ang[0] + ang[1]), e = [k[0] + bx * len / 2, k[1] + by * len / 2]; bone(c, o[0], o[1], k[0], k[1], w, colr[0]); bone(c, k[0], k[1], e[0], e[1], w * 0.9, colr[1]); if (foot) foot(e, ang[0] + ang[1]); return { k, e, a: ang[0] + ang[1] }; };
  const R = { P, hip, sh, f, ch, col, limb };
  const legCol = ch.legCol || [shade(col[0], -0.25), shade(col[0], -0.35)], armCol = ch.armCol || [col[0], shade(col[0], -0.15)];
  const foot = (e, a) => { c.save(); c.translate(e[0], e[1]); c.rotate(a * 0.3); if (ch.drawFoot) ch.drawFoot(c, R); else rr(c, -7, -4, 20, 10, 4), fillOut(c, ch.footCol || INK, 4); c.restore(); };
  // back limbs
  const shB = [sh[0] - 4, sh[1] + 4];
  const handB = limb(shB, P.aB, ch.arm, ch.limbW * 0.95, armCol.map((x) => shade(x.startsWith('#') ? x : '#888888', -0.25)));
  if (ch.drawHandB) ch.drawHandB(c, handB, R); else circle(c, handB.e[0], handB.e[1], ch.limbW * 0.7, ch.handCol || shade(col[0], -0.3), 3);
  const legBc = legCol.map((x) => (x.startsWith('#') ? shade(x, -0.2) : x));
  limb([hip[0] - 3, hip[1]], P.lB, legL, ch.limbW * 1.1, legBc, foot);
  if (ch.drawBack) ch.drawBack(c, R);
  // torso and front leg
  limb([hip[0] + 3, hip[1]], P.lF, legL, ch.limbW * 1.15, legCol, foot);
  ch.drawTorso(c, R);
  // head
  const hd = [sh[0] + Math.sin(P.lean) * ch.neck, sh[1] - Math.cos(P.lean) * ch.neck];
  c.save(); c.translate(hd[0], hd[1]); c.rotate(P.lean * 0.5); ch.drawHead(c, R); if (P.dizzy) { for (let i = 0; i < 3; i++) { const a = B.frame * 0.15 + i * 2.1; text(c, '★', Math.cos(a) * 26, -30 + Math.sin(a) * 6, 16, '#ffe23a', 'center', 'sans-serif', 3); } } c.restore();
  // front arm and weapon
  const hand = limb(sh, P.aF, ch.arm, ch.limbW, armCol);
  if (ch.drawWeapon) { c.save(); c.translate(hand.e[0], hand.e[1]); c.rotate(-(hand.a + P.wpn) + Math.PI / 2); ch.drawWeapon(c, R); c.restore(); }
  if (ch.drawHand) ch.drawHand(c, hand, R); else circle(c, hand.e[0], hand.e[1], ch.limbW * 0.72, ch.handCol || shade(col[0], -0.1), 3);
  if (P.slash && ch.slashCol !== null && f.move) { // a swoosh trail along the weapon arc
    const L = ch.arm + (ch.reachVis || 30); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(sh[0], sh[1]); c.lineCap = 'round';
    const a = hand.a; c.strokeStyle = ch.slashCol || col[2]; c.globalAlpha = 0.65; c.lineWidth = 10; c.beginPath(); const a0 = Math.PI / 2 - a; c.arc(0, 0, L, a0 - 0.9, a0 + 0.05); c.stroke(); c.globalAlpha = 0.9; c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.restore();
  }
  if (ch.drawFront) ch.drawFront(c, R);
  c.restore();
  // charge glow / armor sheen / shield bubble (in world space)
  if (f.charge > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, f.x, f.cy, 40 + f.charge * 0.8 + Math.sin(B.frame * 0.6) * 6, col[2]); c.restore(); }
  if (f.armor > 0) { c.save(); c.globalAlpha = 0.35 + Math.sin(B.frame * 0.5) * 0.15; c.strokeStyle = '#ffd070'; c.lineWidth = 4; c.beginPath(); c.ellipse(f.x, f.cy, f.w * 0.8, f.h * 0.6, 0, 0, TAU); c.stroke(); c.restore(); }
  if (f.state === 'shield' || f.state === 'shieldstun') {
    const k = clamp(f.shieldHP / 60, 0.25, 1), r = f.h * 0.62 * k;
    c.save(); c.globalAlpha = 0.45; c.fillStyle = col[1]; c.beginPath(); c.arc(f.x, f.cy, r, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.restore();
  }
  if (f.reflectT > 0) { c.save(); c.globalAlpha = 0.5 + Math.sin(B.frame * 0.6) * 0.2; c.strokeStyle = '#bfefff'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU + B.frame * 0.05, r = f.h * 0.62; c.lineTo(f.x + Math.cos(a) * r, f.cy + Math.sin(a) * r); } c.stroke(); c.globalAlpha = 0.18; c.fillStyle = '#9ad8ff'; c.fill(); c.restore(); }
  if (f.counter > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; glow(c, f.x, f.cy, 70, '#9ad8ff'); c.restore(); }
}
