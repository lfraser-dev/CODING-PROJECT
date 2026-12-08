'use strict';
// Dialogue busts: big, painted head-and-shoulders portraits for the story scenes.
// Each is drawn with its feet (the bottom of the bust) at the origin, about 420px tall, facing +x.
// `talk` (0..1) opens the beak in time with the text.

function bustPlate(ctx, w, cols, seed) { // the armour/robe mass the bust stands on
  gfill(ctx, [[-w, 0], [-w + 20, -120], [-w * 0.55, -175], [w * 0.55, -175], [w - 20, -120], [w, 0]], cols, 0, -175, 0, 0, { seed, lw: 5, rim: 'rgba(255,230,190,0.35)', rdx: -5, rdy: 5, rw: 7 });
}
function bustAnser(ctx, t, talk) {
  const br = Math.sin(t * 1.6) * 2;
  // backpack exhausts behind
  for (const [x, h] of [[-120, 70], [-84, 56]]) { gfill(ctx, [[x - 14, -170], [x + 14, -170], [x + 14, -170 - h], [x - 14, -170 - h]], ['#b8bec8', '#6b6e78', '#34363e'], x - 14, 0, x + 14, 0, { seed: 5000 + x, lw: 4 }); cel(ctx, [[x - 19, -176 - h], [x + 19, -176 - h], [x + 19, -166 - h], [x - 19, -166 - h]], C.gold, C.goldS, { seed: 5001 + x, lw: 3 }); }
  bustPlate(ctx, 190, ['#7a86a6', '#56607a', '#2a3044'], 5002);
  // breastplate and the gilded goose-aquila
  gfill(ctx, [[-96, -160], [96, -160], [110, -90], [70, -20], [-70, -20], [-110, -90]], ['#8892b0', '#5c6680', '#323a50'], 0, -160, 0, -20, { seed: 5003, lw: 4.5 });
  ctx.save(); ctx.translate(0, -112 + br * 0.3);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.save(); ctx.scale(s, 1); ctx.rotate(-0.15 - k * 0.22); featherShape(ctx, 64 - k * 8, 16, 5004 + k + (s > 0 ? 9 : 0), ['#fff0b0', C.gold, C.goldS], null); ctx.restore(); }
  drawGooseSkull(ctx, -4, 0, 2.6, C.gold, C.goldS);
  ctx.restore();
  // crimson tabard and belt
  gfill(ctx, [[-30, -60], [30, -60], [36, 0], [-36, 0]], ['#c4342a', '#8a1a14', '#4a0a08'], 0, -60, 0, 0, { seed: 5010, lw: 3.4 });
  line(ctx, [[-24, -56], [-28, -2]], 2.6, C.gold, 5011, 0.2); line(ctx, [[24, -56], [28, -2]], 2.6, C.gold, 5012, 0.2);
  drawSigil(ctx, 0, -30, 1.1, '#e8c060', 2.6);
  // great pauldrons
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 150, -150 + br);
    gfill(ctx, [[-76, 30], [-70, -24], [-36, -58], [36, -58], [70, -24], [76, 30], [40, 46], [-40, 46]].map(([x, y]) => [x * s, y]), ['#9aa4c2', '#5c6680', '#2a3044'], 0, -58, 0, 46, { seed: 5013 + s, smooth: true, lw: 5, rim: 'rgba(255,240,210,0.5)', rdx: -4 * s, rdy: 4, rw: 7 });
    line(ctx, [[-74 * s, 28], [-40 * s, 44], [40 * s, 44], [74 * s, 28]], 6, C.gold, 5015 + s, 0.3);
    for (const x of [-46, 0, 46]) circ(ctx, x, 38, 4, C.goldS, 1.6);
    if (s < 0) drawGooseSkull(ctx, 0, -6, 2.2, C.white, C.whiteS); else { drawSigil(ctx, 0, -8, 1.6, '#b3261e', 3.4); seal(ctx, 30 * s, 40, 1.2, t, 5017); }
    ctx.restore();
  }
  // gorget and the long white neck
  limb(ctx, [[6, -200], [24, -250], [26, -300 + br]], 64, C.white, 5019);
  for (let k = 0; k < 3; k++) line(ctx, [[10, -262 - k * 14], [30, -266 - k * 14]], 2.2, C.whiteS, 5020 + k, 0.3);
  // tall ribbed gorget wrapping the lower neck
  gfill(ctx, [[-56, -160], [-50, -236], [-20, -252], [52, -246], [74, -222], [76, -160]], ['#a6b0cc', '#5c6680', '#262c3e'], -56, 0, 76, 0, { seed: 5018, lw: 4.5, rim: 'rgba(255,240,210,0.45)', rdx: -4, rw: 6 });
  for (let k = 0; k < 3; k++) line(ctx, [[-52, -184 - k * 22], [74, -180 - k * 22]], 3, '#262c3e', 5023 + k, 0.4);
  line(ctx, [[-50, -236], [-20, -252], [52, -246], [74, -222]], 5, C.gold, 5026, 0.3);
  seal(ctx, 52, -200, 1.1, t, 5027);
  // halo
  ctx.save(); ctx.translate(18, -392 + br); ctx.rotate(-0.15);
  aura(ctx, 0, 0, 120, 'rgba(255,220,120,0.35)');
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 20, 0, 0, TAU); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = colr(C.gold); ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#fff4c0'; ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(34, -330 + br); anserHead(ctx, t, talk); ctx.restore();
}
function anserHead(ctx, t, talk) { // full-size painted head for the portrait
  for (let k = 0; k < 3; k++) cel(ctx, [[-44, -14 + k * 16], [-74, -20 + k * 18], [-48, -2 + k * 16]], '#f4efe2', '#b9b1a0', { seed: 5030 + k, lw: 3.4, j: 0.6 });
  gfill(ctx, [[-50, 14], [-46, -24], [-18, -50], [22, -48], [44, -28], [52, 0], [42, 30], [4, 42], [-34, 38]], ['#ffffff', '#f0ebde', '#b9b1a0'], 0, -50, 0, 42, { seed: 5033, smooth: true, lw: 5, rim: 'rgba(255,255,255,0.9)', rdx: -4, rdy: 4, rw: 6 });
  line(ctx, [[-30, 20], [-6, 30]], 2.4, '#b9b1a0', 5034, 0.3);
  const o = talk * 16;
  if (o > 2) shp(ctx, [[34, -4], [104, 10 + o * 0.5], [100, 18 + o], [36, 16]], '#5a0f0a', { lw: 0, seed: 5035 });
  // lower mandible then upper bill, with a dark nail at the tip and serrated edge
  cel(ctx, [[32, 8], [104, 16 + o], [96, 28 + o], [30, 24]], '#e07a18', '#8a420a', { seed: 5036, lw: 4, j: 0.4 });
  cel(ctx, [[28, -26], [96, -16], [124, -2], [112, 10], [30, 12]], '#f59a2a', '#a8520e', { seed: 5037, lw: 4, j: 0.4, rim: null });
  shp(ctx, [[108, -9], [124, -2], [112, 10], [106, 2]], '#3a1a0a', { lw: 0, seed: 5038 });
  for (let k = 0; k < 6; k++) line(ctx, [[46 + k * 10, 10.5 + k * 0.2], [49 + k * 10, 14 + k * 0.2]], 1.6, '#fff2d0', 5039 + k, 0);
  circ(ctx, 82, -10, 3, INK, 0);
  line(ctx, [[40, -20], [92, -12]], 2, 'rgba(255,230,180,0.8)', 5045, 0.2);
  // black knob where the bill meets the skull
  cel(ctx, [[24, -40], [40, -36], [42, -16], [30, -10], [22, -20]], '#2a2d36', '#111216', { seed: 5046, smooth: true, lw: 3.4 });
  // augmetic eye in a brass socket, the scar torn straight through it
  cel(ctx, ePts(4, -12, 15, 15, 12), C.brass, C.brassS, { seed: 5047, smooth: true, lw: 3.4 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; circ(ctx, 4 + Math.cos(a) * 12, -12 + Math.sin(a) * 12, 1.6, '#5a3a10', 0); }
  eyeGlow(ctx, 4, -12, 8, '#ff3a1a', '#fff0b0');
  cel(ctx, [[-26, -38], [22, -30], [24, -22], [-22, -28]], '#4a4f5c', '#22252e', { seed: 5048, lw: 3, j: 0.4 });
  line(ctx, [[-12, -46], [-2, -26], [8, -4], [12, 16]], 4.4, '#8a2a1a', 5049, 0.3);
  for (let k = 0; k < 4; k++) { const y = -40 + k * 14, x = -9 + k * 5; line(ctx, [[x - 6, y], [x + 6, y + 3]], 2, '#5a1a10', 5050 + k, 0.1); }
}
function bustMallard(ctx, t, talk) {
  const br = Math.sin(t * 1.3) * 2;
  // the lantern he carries, glowing
  ctx.save(); ctx.translate(150, -150 + br * 0.5);
  aura(ctx, 0, 0, 110, 'rgba(255,190,90,0.45)');
  line(ctx, [[0, -60], [0, -40]], 3, '#3a3436', 5100, 0.1);
  cel(ctx, [[-22, -40], [22, -40], [18, 26], [-18, 26]], '#3a3436', '#14100e', { seed: 5101, lw: 3.4 });
  ctx.fillStyle = '#ffd36a'; ctx.fillRect(-14, -32, 28, 50); for (let k = -1; k <= 1; k++) line(ctx, [[k * 9, -34], [k * 9, 20]], 2.4, INK, 5102 + k, 0.1);
  star(ctx, 0, -8, 9 + Math.sin(t * 9) * 2, 3, 5, t * 4, '#fff6c0');
  ctx.restore();
  // hooded robe
  bustPlate(ctx, 180, ['#7a5434', '#5a3a24', '#2a1a10'], 5110);
  gfill(ctx, [[-120, -150], [-110, -250], [-70, -330], [0, -362], [70, -330], [110, -250], [120, -150], [60, -170], [0, -176], [-60, -170]], ['#7a5434', '#4a301c', '#1e120a'], 0, -362, 0, -150, { seed: 5111, lw: 5, rim: 'rgba(255,200,140,0.35)', rdx: -5 });
  // rope belt + rosary with a gold pendant
  line(ctx, [[-130, -40], [0, -24], [130, -40]], 9, '#c8a878', 5112, 0.4);
  for (let k = 0; k < 11; k++) { const u = k / 10, x = -70 + u * 140, y = -150 + Math.sin(u * Math.PI) * 70; circ(ctx, x, y, 5.5, '#3a2418', 1.6); }
  cel(ctx, ePts(0, -70, 14, 14, 10), C.gold, C.goldS, { seed: 5113, smooth: true, lw: 3 }); drawGooseSkull(ctx, -2, -70, 1, C.goldS, '#4a3410');
  // inside the hood: the old mallard
  ctx.save(); ctx.translate(14, -250 + br);
  cel(ctx, [[-62, 60], [-70, 0], [-50, -60], [10, -80], [60, -50], [70, 10], [50, 64]], '#1a0e08', '#0a0604', { seed: 5114, lw: 3 }); // hood shadow
  gfill(ctx, [[-44, 52], [-50, 0], [-30, -50], [14, -62], [46, -36], [52, 10], [36, 56]], ['#3a9a5a', '#1e6a3a', '#0e3a1e'], -40, -60, 40, 56, { seed: 5115, smooth: true, lw: 4, rim: 'rgba(160,255,200,0.6)', rdx: -4 });
  ctx.beginPath(); ctx.ellipse(-2, 56, 46, 9, 0, 0, TAU); ctx.fillStyle = '#f4efe2'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); // white collar ring
  // bill
  const o = talk * 10;
  cel(ctx, [[40, 4 + o * 0.4], [100, 14 + o], [104, 24 + o], [44, 24]], '#d89a20', '#8a5a10', { seed: 5116, lw: 3.4 });
  cel(ctx, [[38, -12], [104, -2], [110, 6], [100, 12], [40, 12]], '#f0b830', '#9a6a10', { seed: 5117, lw: 3.4 });
  circ(ctx, 98, 0, 3.4, '#2a1a0a', 0); circ(ctx, 62, -4, 2, '#2a1a0a', 0);
  // eye, bushy grey brow, monocle
  circ(ctx, 14, -16, 7, '#fffdf4', 2); circ(ctx, 16, -16, 4, INK, 0); circ(ctx, 14, -18, 1.5, '#fff', 0);
  cel(ctx, [[-6, -32], [10, -42], [32, -36], [40, -26], [22, -30], [4, -26]], '#d8d0c0', '#8a8278', { seed: 5118, lw: 2.6, j: 1.2 });
  circ(ctx, 14, -16, 15, 'rgba(220,240,255,0.25)', 3.4); ctx.beginPath(); ctx.arc(14, -16, 15, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = C.gold; ctx.stroke();
  line(ctx, [[22, -3], [40, 40], [30, 70]], 1.8, C.gold, 5119, 0.3);
  ctx.restore();
}
function bustThrenody(ctx, t, talk) { // the daemon: a black-glass swan-skull mask under a stolen, cracked halo
  aura(ctx, 0, -260, 320, 'rgba(150,60,230,0.4)');
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 60, -170); ctx.scale(s, 1); for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate(-2.0 + k * 0.17 + Math.sin(t + k) * 0.03); featherShape(ctx, 220 - k * 14, 34, 5200 + k, ['#2a1a3a', '#120818', '#040208'], 'rgba(200,120,255,0.5)'); ctx.restore(); } ctx.restore(); }
  gfill(ctx, [[-170, 0], [-150, -120], [-80, -180], [80, -180], [150, -120], [170, 0]], ['#2a1a3a', '#160a20', '#06020a'], 0, -180, 0, 0, { seed: 5210, lw: 5, rim: 'rgba(200,140,255,0.5)', rdx: -5 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(ctx, [[s * 10, -150 + i * 34], [s * 70, -142 + i * 34], [s * 100, -110 + i * 34]], 5, C.gold, 5211 + i + s * 4, 0.3);
  [-1, 0, 1].forEach((i) => { const o = talk * 16 + 6, mx = i * 50, my = -70 + (i === 0 ? 24 : 0); cel(ctx, ePts(mx, my, 18, o, 10), '#3a0418', '#1a0008', { seed: 5220 + i, smooth: true, lw: 3 }); if (talk > 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, 50, 'rgba(220,140,255,0.5)'); ctx.restore(); } });
  limb(ctx, [[0, -170], [20, -230], [10, -280]], 46, '#1e1028', 5230);
  ctx.save(); ctx.translate(14, -320);
  gfill(ctx, [[-66, 34], [-72, -12], [-44, -56], [12, -62], [54, -32], [62, 12], [40, 44], [-12, 58]], ['#4a3a5a', '#1a0e24', '#06020a'], 0, -62, 0, 58, { seed: 5231, smooth: true, lw: 5, rim: 'rgba(230,190,255,0.85)', rdx: -4 });
  gfill(ctx, [[44, -20], [170, 6], [180, 18 + talk * 6], [48, 24]], ['#3a2a4a', '#140a1c'], 0, -20, 0, 24, { seed: 5232, lw: 4, rim: 'rgba(230,190,255,0.7)' });
  line(ctx, [[-34, -50], [-16, -22], [-26, 6], [-8, 34]], 3, 'rgba(230,170,255,0.8)', 5233, 0.2);
  for (const [ex, ey] of [[-18, -16], [20, -18]]) { cel(ctx, ePts(ex, ey, 15, 12, 9), '#000', '#000', { seed: 5234 + ex, smooth: true, lw: 3 }); eyeGlow(ctx, ex, ey, 8, '#c080ff', '#ffffff'); }
  ctx.save(); ctx.translate(-6, -92); ctx.rotate(-0.2);
  for (const [a0, a1] of [[0.3, Math.PI - 0.1], [Math.PI + 0.1, TAU - 0.2]]) { ctx.beginPath(); ctx.ellipse(0, 0, 104, 28, 0, a0, a1); ctx.lineWidth = 18; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = colr(C.gold); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff6c0'; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
function bustVox(ctx, t, talk) { // a hovering servo-skull vox-caster
  const hov = Math.sin(t * 2.2) * 10;
  ctx.save(); ctx.translate(0, -230 + hov);
  for (const s of [-1, 1]) { line(ctx, [[s * 60, 40], [s * 110, 120], [s * 90, 200]], 6, '#3a3436', 5300 + s, 0.4); }
  aura(ctx, 0, 0, 160, 'rgba(255,60,40,0.25)');
  for (const s of [-1, 1]) { cel(ctx, [[s * 70, -40], [s * 120, -60], [s * 124, -40], [s * 76, -20]], '#6b6e78', '#34363e', { seed: 5302 + s, lw: 3.4 }); line(ctx, [[s * 110, -58], [s * 130, -120]], 3, '#3a3436', 5304 + s, 0.1); circ(ctx, s * 130, -122, 5, '#ff3a2a', 2); }
  gfill(ctx, ePts(0, 0, 90, 80, 12), ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -80, 0, 80, { seed: 5306, smooth: true, lw: 5, rim: 'rgba(255,255,240,0.6)', rdx: -4 });
  cel(ctx, ePts(-30, -10, 22, 24, 10), '#100606', '#000', { seed: 5307, smooth: true, lw: 3 });
  eyeGlow(ctx, 34, -10, 16, '#ff2a1a', '#fff0c0'); ctx.beginPath(); ctx.arc(34, -10, 26, 0, TAU); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = C.brass; ctx.stroke();
  // vox grille in place of a jaw
  cel(ctx, [[-50, 40], [50, 40], [40, 80], [-40, 80]], C.brass, C.brassS, { seed: 5308, lw: 3.4 });
  for (let k = 0; k < 6; k++) line(ctx, [[-36 + k * 14, 46], [-32 + k * 14, 74]], 3.4, INK, 5309 + k, 0.1);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(60, 60, 24 + i * 18, -0.6, 0.6); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,90,70,${(0.4 + talk * 0.6) * (1 - i * 0.25)})`; ctx.stroke(); }
  ctx.restore();
}
function bustCorvina(ctx, t, talk) {
  const br = Math.sin(t * 1.5) * 2;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 100, -170); ctx.scale(s, 1); for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate(-1.8 + k * 0.13); featherShape(ctx, 170 - k * 10, 28, 5400 + k, ['#3a3236', '#1a1416', '#060404'], 'rgba(255,110,80,0.6)'); ctx.restore(); } ctx.restore(); }
  bustPlate(ctx, 180, ['#c4342a', '#8a1a14', '#3a0806'], 5410);
  drawSigil(ctx, 0, -80, 2.2, C.gold, 4);
  for (let i = 0; i < 3; i++) chainLine(ctx, -60 + i * 20, -150, -70 + i * 20, -30, 14, 5411 + i, '#c9a050');
  limb(ctx, [[0, -160], [26, -220], [8, -270], [36, -310 + br]], 46, '#2a2226', 5414);
  ctx.save(); ctx.translate(40, -324 + br);
  cel(ctx, [[-70, 50], [-70, -20], [-36, -76], [14, -80], [52, -50], [44, 20], [0, 56]], '#a5241a', '#4a0a08', { seed: 5415, lw: 4.5 });
  const o = talk * 10;
  gfill(ctx, [[-34, -40], [20, -50], [50, -28], [170, 4], [182, 14 + o], [140, 22 + o], [46, 28], [-30, 22]], ['#fff8e8', '#e3d9bd', '#8a7e62'], 0, -50, 0, 28, { seed: 5416, lw: 4.5 });
  for (const x of [70, 100, 130]) circ(ctx, x, 6, 3.4, INK, 0);
  cel(ctx, ePts(10, -14, 20, 16, 9), '#0a0404', '#000', { seed: 5417, smooth: true, lw: 3 });
  eyeGlow(ctx, 10, -14, 9, '#ff3a1a', '#fff0c0');
  ctx.save(); ctx.translate(-10, -76); ctx.beginPath(); ctx.ellipse(0, -14, 70, 18, -0.15, 0, TAU); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = C.gold; ctx.stroke(); ctx.restore();
  ctx.restore();
}
function bustHeron(ctx, t, talk) {
  ctx.save(); ctx.globalAlpha = 0.85 + Math.sin(t * 6) * 0.08;
  aura(ctx, 0, -240, 260, 'rgba(160,120,255,0.4)');
  bustPlate(ctx, 170, ['#4a3a7a', '#2a1a4a', '#100820'], 5500);
  for (const s of [-1, 1]) { cel(ctx, [[s * 8 - 12, -170], [s * 8 + 12, -170], [s * 20 + 14, 0], [s * 20 - 14, 0]], C.gold, C.goldS, { seed: 5501 + s, lw: 3 }); for (let i = 0; i < 4; i++) drawSigil(ctx, s * 18, -140 + i * 34, 0.9, '#3a1a6a', 2); }
  limb(ctx, [[0, -170], [30, -230], [10, -280], [40, -322]], 34, '#c8c0f0', 5503);
  ctx.save(); ctx.translate(46, -334);
  cel(ctx, ePts(0, 0, 40, 30, 10), '#d8d0f8', '#7a70b0', { seed: 5504, smooth: true, lw: 4.5 });
  const o = talk * 8;
  cel(ctx, [[26, -10], [190, 2], [26, 14 + o]], '#c8a048', '#7a5a18', { seed: 5505, lw: 4 });
  eyeGlow(ctx, 10, -4, 8, '#b0a0ff'); eyeGlow(ctx, -10, -10, 6, '#b0a0ff'); eyeGlow(ctx, 0, -30, 6.5, '#ff3a2a');
  gfill(ctx, [[-36, -20], [26, -26], [16, -110], [0, -134], [-20, -110]], ['#4a3a8a', '#1a0e3a'], 0, -134, 0, -20, { seed: 5506, lw: 4 });
  drawSigil(ctx, -4, -70, 1.6, C.gold, 3);
  ctx.restore();
  ctx.restore();
}
const BUSTS = { anser: bustAnser, mallard: bustMallard, threnody: bustThrenody, vox: bustVox, corvina: bustCorvina, heron: bustHeron };
function drawBust(ctx, who, x, y, s, t, talk, face = 1) {
  const f = BUSTS[who]; if (!f) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * face, s);
  f(ctx, t, talk);
  ctx.restore();
}
