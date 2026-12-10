'use strict';
// CPU fighters: each frame the AI writes a virtual pad state for its fighter. Level 1-9 sets reaction speed and aggression.
function stageEdges() { let l = 1e9, r = -1e9; for (const s of B.stage.solids) { l = Math.min(l, s.x); r = Math.max(r, s.x + s.w); } return [l, r]; }
function aiThink(f) {
  const o = { x: 0, y: 0, jump: false, atk: false, spc: false, shd: false, start: false }, mem = f.aimem || (f.aimem = { t: 0, hold: null, holdT: 0, plan: null, shieldT: 0, jumpHeld: 0, last: {} });
  const L = f.level, [el, er] = stageEdges(), tgt = nearestFoe(f);
  const press = (b) => { if (!mem.last[b]) o[b] = true; };
  const finish = () => { for (const k of ['jump', 'atk', 'spc', 'shd']) mem.last[k] = o[k]; f.pad.ai = o; };
  if (f.state === 'dead' || f.state === 'respawn') { if (f.state === 'respawn' && f.st > 40) o.x = 1; return finish(); }
  if (f.ground || f.state === 'ledge' || f.state === 'hitstun') f.var.usedUp = false;
  // keep holding a shield or a charge for a while
  if (mem.shieldT > 0) { mem.shieldT--; o.shd = true; mem.last.shd = false; f.pad.ai = o; return; }
  if (f.state === 'move' && f.move && f.move.hold && f.charge < (L > 5 ? 30 : 12)) { o.spc = f.move.holdBtn === 'spc'; o.atk = !o.spc; mem.last.spc = o.spc; mem.last.atk = o.atk; f.pad.ai = o; return; }
  const offstage = !f.ground && (f.x < el - 10 || f.x > er + 10 || f.y > 20);
  if (f.state === 'ledge') { if (f.var.ledgeT > 12 + (9 - L) * 4) { const r = Math.random(); if (r < 0.5) o.y = -1; else if (r < 0.7) press('jump'); else if (r < 0.85) press('atk'); else o.x = -f.ledge.side; } return finish(); }
  if (offstage) { // recover toward the nearest ledge
    const side = f.x < 0 ? -1 : 1, edge = side < 0 ? el : er, ex = edge + side * (f.y > -40 ? 6 : 40), dx = ex - f.x; o.x = Math.abs(dx) > 6 ? sign(dx) : 0;
    if (f.y > 20 && side * (f.x - edge) < 0) o.x = side; // under the stage: get out from beneath it
    if (f.state === 'helpless' || f.state === 'hitstun') return finish();
    if (f.vy > -1 && f.jumps > 0 && (f.y > -90 || Math.abs(dx) > 240)) { if (mem.t % 2 === 0) press('jump'); }
    else if (f.jumps === 0 && f.vy > -2 && (f.y > -70 || Math.abs(dx) > 200) && !f.var.usedUp) { o.y = -1; o.x = Math.abs(dx) > 120 ? sign(dx) * 0.7 : 0; press('spc'); f.var.usedUp = true; }
    mem.t++; return finish();
  }
  mem.t++;
  if (!tgt) return finish();
  const dx = tgt.x - f.x, dy = tgt.cy - f.cy, adx = Math.abs(dx), think = Math.round(lerp(36, 3, (L - 1) / 8));
  if (mem.cool > 0) mem.cool--;
  // react to an incoming attack
  if (f.ground && tgt.state === 'move' && adx < 120 && Math.abs(dy) < 80 && Math.random() < Math.max(0, L - 3) * 0.012) { if (Math.random() < 0.6) { mem.shieldT = 10 + (Math.random() * 10 | 0); o.shd = true; } else press('jump'); return finish(); }
  if (mem.t % Math.round(think) !== 0 && mem.plan) { Object.assign(o, mem.plan.hold || {}); if (mem.plan.jumpHold) o.jump = true; return finish(); }
  mem.plan = null;
  if (L <= 3 && Math.random() < (4 - L) * 0.14) { mem.plan = { hold: { x: Math.random() < 0.5 ? 0 : pick([-0.5, 0.5]) } }; Object.assign(o, mem.plan.hold); return finish(); } // easy CPUs dawdle
  const reach = 60 + f.ch.arm, facing = sign(dx) || f.face, ranged = ['aurex', 'rook', 'zippa', 'boppo', 'saya', 'hexa', 'kestrel', 'grumm'].includes(f.ch.id);
  const tgtDefenceless = tgt.state === 'hitstun' || tgt.state === 'shieldbreak' || tgt.state === 'land';
  if (L >= 4 && tgt.state === 'shield' && adx < reach && f.ground && Math.random() < L * 0.06) { o.x = facing * 0.3; press('shd'); o.atk = !mem.last.atk; o.shd = true; return finish(); }
  if (adx < reach && Math.abs(dy) < 70) { // in range: attack
    if (mem.cool > 0) { o.x = L <= 4 ? -facing * 0.5 : 0; return finish(); }
    if (Math.random() < 0.1 + L * 0.08) {
      mem.cool = Math.round((10 - L) * 7);
      const r = Math.random();
      if (f.ground) { if (dy < -40) o.y = -1; else if (r < 0.3) o.x = facing; else if (r < 0.45) o.y = 1; else if (r < 0.6 && tgt.pct > 80) { o.x = facing; } else if (r < 0.72) { o.x = facing; o.atk = false; press('spc'); return finish(); } else if (r < 0.8) { o.y = 1; press('spc'); return finish(); }
        if (Math.sign(dx) !== f.face && !o.x) o.x = facing;
        press('atk'); }
      else { if (dy < -30) o.y = -1; else if (dy > 30) o.y = 1; else o.x = sign(dx) === f.face ? f.face : -f.face; press('atk'); }
    } else if (L >= 3 && Math.random() < 0.02 * L && f.ground) { mem.shieldT = 8; o.shd = true; }
    return finish();
  }
  if (L >= 5 && tgtDefenceless && dy < -60 && adx < 120 && f.ground) { press('jump'); mem.plan = { jumpHold: true, hold: { x: facing } }; return finish(); }
  // at range: sometimes shoot
  if (ranged && f.ground && adx > 220 && Math.abs(dy) < 60 && Math.random() < 0.01 + L * 0.01) { mem.cool = Math.round((10 - L) * 6); o.x = 0; if (f.face !== facing) o.x = facing * 0.3; press('spc'); return finish(); }
  // approach
  o.x = facing * (adx > 200 ? 1 : 0.7);
  const nextX = f.x + o.x * 60; if (f.ground && (nextX < el + 20 || nextX > er - 20) && !(tgt.x < el || tgt.x > er)) o.x = 0;
  if (dy < -80 && f.ground && adx < 260 && Math.random() < 0.3) { press('jump'); mem.plan = { jumpHold: true, hold: { x: facing } }; }
  if (dy > 80 && f.ground && f.ground.plat) { o.y = 1; }
  if (!f.ground && f.vy > 0 && dy < -40 && f.jumps > 0 && Math.random() < 0.2) press('jump');
  mem.plan = mem.plan || { hold: { x: o.x, y: o.y } };
  return finish();
}
