'use strict';
// Set-pieces: big background props scattered through each level so no two stretches look alike.
// Placed per level from a seeded roll, drawn behind the tiles and the fighting.

const SET_KINDS = {
  cathedral: ['statue', 'chandelier', 'banner', 'candles', 'pillar', 'statue'],
  forge: ['pipes', 'cog', 'banner', 'gibbet', 'pipes'],
  bakery: ['statue', 'banner', 'candles', 'chandelier'],
  sewer: ['pipes', 'bones', 'gibbet', 'pipes'],
  spire: ['statue', 'pillar', 'banner', 'chandelier'],
  crypt: ['bones', 'gibbet', 'statue', 'candles'],
  library: ['chandelier', 'statue', 'candles', 'pillar'],
  sanctum: ['idol', 'banner', 'chandelier', 'idol'],
  garden: ['idol', 'pillar', 'statue', 'gibbet'],
  docks: ['pipes', 'gibbet', 'banner', 'cog'],
  void: ['crystal', 'idol', 'pillar', 'crystal'],
  throne: ['statue', 'banner', 'chandelier', 'idol'],
  ossuary: ['bones', 'gibbet', 'idol', 'statue', 'candles'],
};
const HANGING = { gibbet: 1, chandelier: 1 };
function placeSetpieces(i) {
  let s = (i + 1) * 7919; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = [], kinds = SET_KINDS[World.themeKey] || SET_KINDS.cathedral;
  const solid = (x, y) => { const c = tileAt(x, y); return c === '#' || c === 'C' || c === 'B'; };
  const air = (x, y) => tileAt(x, y) === ' ';
  for (let tx = 8 + Math.floor(rnd() * 6); tx < World.W - 6; tx += 7 + Math.floor(rnd() * 9)) {
    let sy = -1;
    for (let ty = 3; ty < World.H - 1; ty++) if (solid(tx, ty) && air(tx, ty - 1) && air(tx, ty - 2) && air(tx, ty - 3) && air(tx - 1, ty - 1) && air(tx + 1, ty - 1)) { sy = ty; break; }
    if (sy < 0) continue;
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    if (HANGING[kind]) { let ok = true; for (let k = 4; k <= 8; k++) if (!air(tx, sy - k)) ok = false; if (!ok || sy < 9) continue; }
    out.push({ kind, x: tx * TS + TS / 2, y: sy * TS, seed: Math.floor(rnd() * 1000), hue: Math.floor(rnd() * 3) });
  }
  return out;
}
function drawSetpieces(ctx, t) {
  for (const sp of World.set || []) {
    if (sp.x < G.cam.x - 260 || sp.x > G.cam.x + VW + 260) continue;
    drawSetpiece(ctx, sp, t);
  }
}
function drawSetpiece(ctx, sp, t) {
  const X = sp.x, Y = sp.y, T = World.theme, st = T.stone, sd = sp.seed;
  const BAN = [['#7a1414', '#3e0808'], ['#2a2a36', '#121218'], ['#4a1a5a', '#200a2a']][sp.hue];
  switch (sp.kind) {
    case 'statue': { // a saint-goose on a plinth, sword planted, candles at its feet
      cel(ctx, [[X - 30, Y], [X + 30, Y], [X + 26, Y - 30], [X - 26, Y - 30]], st[1], st[3], { seed: sd, lw: 3 });
      cel(ctx, [[X - 34, Y - 30], [X + 34, Y - 30], [X + 34, Y - 38], [X - 34, Y - 38]], st[0], st[2], { seed: sd + 1, lw: 3 });
      ctx.save(); ctx.translate(X, Y - 38); ctx.scale(2.6, 2.6);
      cel(ctx, [[-12, 0], [12, 0], [10, -22], [6, -34], [-8, -34], [-12, -20]], st[0], st[2], { seed: sd + 2, lw: 1.4, smooth: true }); // robed body
      limb(ctx, [[2, -32], [8, -40], [4, -46], [10, -52]], 5, st[0], sd + 3); // neck
      cel(ctx, ePts(11, -53, 6, 4.5, 8), st[0], st[2], { seed: sd + 4, smooth: true, lw: 1.3 });
      shp(ctx, [[16, -55], [26, -53], [16, -50]], st[1], { seed: sd + 5, lw: 1.2, j: 0.2 });
      for (const s of [-1, 1]) cel(ctx, [[-4, -30], [-4 - s * 2, -48], [-14 - s * 4, -54], [-10, -36]].map(([x, y]) => [s > 0 ? x : -x - 4, y]), st[1], st[3], { seed: sd + 6 + s, lw: 1.3, j: 0.4 }); // wings
      line(ctx, [[14, -26], [14, 2]], 2.4, st[1], sd + 8, 0.1); line(ctx, [[9, -22], [19, -22]], 2, st[1], sd + 9, 0.1); // planted sword
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(X + 26, Y - 182, 18, 6, -0.2, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#d8b860'; ctx.stroke(); ctx.restore();
      for (let k = 0; k < 4; k++) { const cx = X - 24 + k * 16, h = 8 + (k % 2) * 6; cel(ctx, [[cx - 3, Y - 38], [cx + 3, Y - 38], [cx + 3, Y - 38 - h], [cx - 3, Y - 38 - h]], '#efe7d4', '#b9ad92', { seed: sd + 10 + k, lw: 1.6, j: 0.1 }); const fl = 4 + Math.sin(t * 9 + k) * 1.4; star(ctx, cx, Y - 42 - h, fl, fl * 0.35, 5, t * 4 + k, '#ffb040'); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 50, 70, 'rgba(255,170,80,0.3)'); ctx.restore();
      break;
    }
    case 'gibbet': { // a hanging cage with a heretic's bones, creaking on its chain
      const sw = Math.sin(t * 1.1 + sd) * 0.08, hy = Y - 5 * TS;
      ctx.save(); ctx.translate(X, hy - 220); ctx.rotate(sw);
      chainLine(ctx, 0, 0, 0, 200, 0, sd, '#6a6e78');
      ctx.translate(0, 200);
      cel(ctx, [[-22, 4], [22, 4], [18, 0], [-18, 0]], '#3a3a42', '#1a1a20', { seed: sd + 1, lw: 2.4 });
      drawGooseSkull(ctx, 0, 52, 0.9, C.bone, C.boneS);
      for (let k = 0; k < 3; k++) line(ctx, [[-10 + k * 8, 58], [-12 + k * 9, 72]], 3, C.bone, sd + 2 + k, 0.3);
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 9, 2); ctx.quadraticCurveTo(k * 12, 40, k * 9, 80); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = colr('#5a5e68'); ctx.stroke(); }
      cel(ctx, [[-20, 78], [20, 78], [16, 84], [-16, 84]], '#3a3a42', '#1a1a20', { seed: sd + 6, lw: 2.4 });
      ctx.restore();
      break;
    }
    case 'chandelier': { // an iron ring of candles, lighting the nave
      const hy = Y - 6 * TS, sw = Math.sin(t * 0.8 + sd) * 4;
      line(ctx, [[X, hy - 300], [X + sw, hy]], 3, '#3a3436', sd, 0.1);
      ctx.save(); ctx.translate(X + sw, hy);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -10, 140, 'rgba(255,180,90,0.32)'); ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 0, 54, 12, 0, 0, TAU); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = colr('#4a4448'); ctx.stroke();
      for (let k = 0; k < 4; k++) line(ctx, [[0, -40], [Math.cos(k * 1.57 + 0.6) * 50, Math.sin(k * 1.57 + 0.6) * 11]], 2.4, '#3a3436', sd + k, 0.1);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, cx = Math.cos(a) * 50, cy = Math.sin(a) * 11; if (Math.sin(a) < -0.2) continue; cel(ctx, [[cx - 3, cy], [cx + 3, cy], [cx + 3, cy - 12], [cx - 3, cy - 12]], '#efe7d4', '#b9ad92', { seed: sd + 5 + k, lw: 1.6, j: 0.1 }); const fl = 5 + Math.sin(t * 10 + k) * 1.5; star(ctx, cx, cy - 16, fl, fl * 0.35, 5, t * 5 + k, '#ffb040'); }
      ctx.restore();
      break;
    }
    case 'idol': { // a heretic totem of stacked swan skulls with burning eyes
      cel(ctx, [[X - 8, Y], [X + 8, Y], [X + 6, Y - 150], [X - 6, Y - 150]], '#2e2226', '#140c0e', { seed: sd, lw: 3 });
      for (let k = 0; k < 3; k++) { const y = Y - 40 - k * 42; ctx.save(); ctx.translate(X, y); ctx.scale(k % 2 ? -1 : 1, 1); drawGooseSkull(ctx, 0, 0, 1.9, C.bone, C.boneS); ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X + (k % 2 ? -5 : 5), y - 2, 18, 'rgba(220,90,255,0.7)'); ctx.restore(); }
      spikeRow(ctx, [[X - 6, Y - 150, -2.2], [X, Y - 152, -1.57], [X + 6, Y - 150, -0.9]], 26, C.bone, C.boneS, sd + 5, 2);
      drawSigil(ctx, X, Y - 14, 1.2, '#c42a20', 2.4);
      break;
    }
    case 'banner': { // a war banner on a tall pole, tattered and swaying
      line(ctx, [[X, Y], [X, Y - 230]], 6, '#2a2022', sd, 0.1);
      cel(ctx, [[X - 7, Y - 236], [X + 7, Y - 236], [X, Y - 254]], C.gold, C.goldS, { seed: sd + 1, lw: 2.2 });
      line(ctx, [[X - 40, Y - 222], [X + 40, Y - 222]], 4, '#3a2a1e', sd + 2, 0.1);
      tatters(ctx, X - 36, X + 36, -0 + Y - 222, 120, BAN[0], BAN[1], sd + 3, t, { n: 6, sway: 7 });
      drawSigil(ctx, X, Y - 168, 1.9, '#e8c060', 3);
      break;
    }
    case 'pillar': { // a broken gothic column
      cel(ctx, [[X - 26, Y], [X + 26, Y], [X + 22, Y - 14], [X - 22, Y - 14]], st[1], st[3], { seed: sd, lw: 3 });
      cel(ctx, [[X - 18, Y - 14], [X + 18, Y - 14], [X + 16, Y - 120], [X + 4, Y - 132], [X - 6, Y - 116], [X - 16, Y - 124]], st[0], st[2], { seed: sd + 1, lw: 3 });
      for (let k = -1; k <= 1; k++) line(ctx, [[X + k * 9, Y - 18], [X + k * 9, Y - 112]], 2, 'rgba(0,0,0,0.35)', sd + 2 + k, 0.2);
      cel(ctx, [[X + 30, Y], [X + 60, Y - 4], [X + 56, Y - 22], [X + 34, Y - 18]], st[1], st[3], { seed: sd + 5, lw: 2.6 }); // fallen chunk
      break;
    }
    case 'bones': { // a heap of skulls and bones
      for (let k = 0; k < 9; k++) { const bx = X - 40 + (k % 5) * 20 + (k > 4 ? 10 : 0), by = Y - 8 - (k > 4 ? 16 : 0); drawGooseSkull(ctx, bx, by, 0.9, C.bone, C.boneS); }
      drawGooseSkull(ctx, X, Y - 40, 1.1, C.bone, C.boneS);
      for (let k = 0; k < 3; k++) line(ctx, [[X - 50 + k * 40, Y - 2], [X - 30 + k * 40, Y - 14]], 4, C.bone, sd + k, 0.3);
      break;
    }
    case 'candles': { // a shrine of guttering candles
      cel(ctx, [[X - 40, Y], [X + 40, Y], [X + 36, Y - 10], [X - 36, Y - 10]], st[1], st[3], { seed: sd, lw: 2.6 });
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 30, 90, 'rgba(255,170,80,0.35)'); ctx.restore();
      for (let k = 0; k < 9; k++) { const cx = X - 32 + k * 8, h = 10 + Math.abs(hash(sd + k)) * 22; cel(ctx, [[cx - 3, Y - 10], [cx + 3, Y - 10], [cx + 3, Y - 10 - h], [cx - 3, Y - 10 - h]], '#efe7d4', '#b9ad92', { seed: sd + 2 + k, lw: 1.5, j: 0.1 }); const fl = 4 + Math.sin(t * 11 + k * 2) * 1.4; star(ctx, cx, Y - 14 - h, fl, fl * 0.35, 5, t * 5 + k, '#ffb040'); }
      drawGooseSkull(ctx, X, Y - 18, 0.8, C.bone, C.boneS);
      break;
    }
    case 'pipes': { // a cluster of hissing pipes with valves
      for (let k = 0; k < 3; k++) { const px = X - 24 + k * 22, h = 160 + k * 30; cel(ctx, [[px - 8, Y], [px + 8, Y], [px + 8, Y - h], [px - 8, Y - h]], k % 2 ? '#5a5048' : '#6a5e52', '#2a241e', { seed: sd + k, lw: 2.6, j: 0.2 }); for (const yy of [40, 100]) cel(ctx, [[px - 10, Y - yy], [px + 10, Y - yy], [px + 10, Y - yy - 7], [px - 10, Y - yy - 7]], C.brass, C.brassS, { seed: sd + k + yy, lw: 2, j: 0.1 }); }
      cel(ctx, ePts(X + 22, Y - 70, 10, 10, 8), '#b3261e', '#6a120c', { seed: sd + 9, smooth: true, lw: 2.4 });
      if (!ART.flash) for (let k = 0; k < 3; k++) { const q = (t * 0.7 + k / 3 + sd * 0.01) % 1; ctx.save(); ctx.globalAlpha = 0.35 * (1 - q); circ(ctx, X - 2 + q * 30, Y - 120 - q * 80, 10 + q * 24, '#d8d0c8', 0); ctx.restore(); }
      break;
    }
    case 'cog': { // a great half-buried cog, turning slowly
      ctx.save(); ctx.beginPath(); ctx.rect(X - 120, Y - 240, 240, 240); ctx.clip();
      ctx.translate(X, Y - 20); ctx.rotate(t * 0.15 + sd);
      star(ctx, 0, 0, 96, 80, 16, 0, colr('#4a4038')); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      circ(ctx, 0, 0, 56, '#3a322c', 4); circ(ctx, 0, 0, 16, C.brass, 3);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; line(ctx, [[Math.cos(a) * 16, Math.sin(a) * 16], [Math.cos(a) * 56, Math.sin(a) * 56]], 6, '#2a241e', sd + k, 0.1); }
      ctx.restore();
      break;
    }
    case 'crystal': { // warp crystals humming with light
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 50, 100, 'rgba(200,110,255,0.4)'); ctx.restore();
      for (const [dx, h, w, a] of [[-18, 90, 14, -0.2], [6, 130, 18, 0.05], [26, 70, 12, 0.3]]) { ctx.save(); ctx.translate(X + dx, Y); ctx.rotate(a); cel(ctx, [[-w, 0], [w, 0], [w * 0.6, -h * 0.8], [0, -h], [-w * 0.6, -h * 0.8]], '#c080ff', '#5a2a8a', { seed: sd + dx, lw: 2.6, j: 0.2 }); line(ctx, [[0, -6], [0, -h + 8]], 1.6, 'rgba(255,230,255,0.8)', sd, 0.1); ctx.restore(); }
      break;
    }
  }
}
