'use strict';
// Four more original fighters: Marrow, Tanka, Nova and Bramble. Their specials come from the template library.
// (roster2.js loads after specials.js; the loadout table is built once everything exists.)
function withSpecials(ch, picks) { // picks: {neutral:[...3], side, up, down}; option 0 becomes the default move
  ch.moves = Object.assign(stdNormals(ch.R || 1, ch.D || 1, ch.T || 1), { s_neutral: picks.neutral[0].move, s_side: picks.side[0].move, s_up: picks.up[0].move, s_down: picks.down[0].move });
  ch.loadout = () => [picks.neutral, picks.side, picks.up, picks.down];
  return ch;
}
const MARROW = withSpecials({
  id: 'marrow', name: 'MARROW', title: 'The Skeleton Pirate', cols: ['#a82a2a', '#e8c070', '#ffe0a0'],
  blurb: 'A cursed captain with a cutlass, a flintlock and a cannon. Light, but hits hard.',
  w: 42, h: 96, leg: 44, torso: 32, neck: 18, arm: 40, limbW: 8, weight: 0.88, walk: 3.6, run: 8.2, acc: 0.8, air: 5.4, airAcc: 0.5, jump: 15.5, djump: 14.5, grav: 0.78, fall: 12.5, ff: 18, jumps: 1, R: 1.1, D: 1.05,
  legCol: ['#efe6d2', '#d8ccb4'], armCol: ['#a82a2a', '#efe6d2'], handCol: '#efe6d2', footCol: '#2a1a10', reachVis: 46, slashCol: '#ffe0a0',
  drawFoot(c) { rr(c, -6, -5, 16, 9, 4); fillOut(c, '#2a1a10', 3); },
  drawBack(c, R) { const { sh, P } = R; c.save(); c.translate(sh[0] - 4, sh[1] + 4); c.rotate(P.lean); const wv = Math.sin(B.frame * 0.12) * 3; poly(c, [[-12, -2], [8, -2], [10, 52 + wv], [-20, 56 - wv]], '#7a1a1a', 4); c.restore(); },
  drawTorso(c, R) { torso(c, R, 32, 28, '#a82a2a', (c, L) => { for (let i = 0; i < 3; i++) circle(c, 6, -L + 10 + i * 9, 2.5, '#e8c070', 1.5); poly(c, [[-4, -L - 2], [4, -L - 2], [2, -L + 14], [-2, -L + 14]], '#efe6d2', 2); rr(c, -16, -10, 32, 7, 3); fillOut(c, '#3a2a1a', 3); }); },
  drawHead(c) { c.beginPath(); c.moveTo(-12, 6); c.quadraticCurveTo(-14, -16, 2, -16); c.quadraticCurveTo(16, -14, 14, 2); c.lineTo(10, 12); c.lineTo(-6, 12); fillOut(c, '#efe6d2'); circle(c, 6, -2, 4.5, INK, 0); circle(c, -4, -2, 4, INK, 0); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 6, -2, 8, 'rgba(255,220,120,0.8)'); c.restore(); for (let i = 0; i < 4; i++) { c.fillStyle = INK; c.fillRect(-2 + i * 4, 7, 2, 5); }
    poly(c, [[-26, -10], [26, -12], [16, -18], [10, -30], [-12, -30], [-18, -18]], '#1a1210', 4); c.fillStyle = '#e8c070'; c.fillRect(-18, -16, 34, 3); circle(c, 0, -23, 3.5, '#efe6d2', 1.5); },
  drawWeapon(c) { rr(c, -8, -3, 14, 6, 2); fillOut(c, '#3a2a1a', 3); c.beginPath(); c.arc(6, 0, 7, -1.2, 1.2); c.lineWidth = 3; c.strokeStyle = '#e8c070'; c.stroke(); c.beginPath(); c.moveTo(8, -4); c.quadraticCurveTo(44, -10, 62, 2); c.lineTo(58, 5); c.quadraticCurveTo(36, 2, 8, 4); fillOut(c, '#d8dce4', 3); },
}, {
  neutral: [opt('Flintlock', 'One heavy pistol shot', SP.bolt({ pose: 'shoot', col: 'rgba(255,200,80,0.9)', spd: 18, r: 7, dmg: 7, kb: 4, kg: 0.5, draw: PD.bolt, recoil: 3, f: 34 })), opt('Cannonball', 'A huge, slow, explosive ball', SP.bolt({ pose: 'throw', col: '#3a3a3a', spd: 9, up: 0.35, grav: 0.35, r: 16, boomR: 90, boomDmg: 14, life: 90, draw: PD.bomb, boom: true })), opt('Grapeshot', 'A wide spray of shot', SP.bolt({ pose: 'shoot', col: 'rgba(255,200,80,0.9)', spread: [-0.3, -0.15, 0, 0.15, 0.3], spd: 14, r: 6, dmg: 2.2, life: 18, draw: PD.bolt, recoil: 5 }))],
  side: [opt('Cutlass Lunge', 'A fast, far-reaching stab', SP.dash({ col: '#ffe0a0', dmg: 11, spd: 14 })), opt('Anchor Throw', 'A heavy anchor that swings back', SP.boomerang({ col: '#6a6a72', dmg: 10, spd: 13, r: 18, draw: PD.rock })), opt('Shanghai', 'Grab them and toss them overboard', SP.cmdGrab({ col: '#e8c070', dmg: 13 }))],
  up: [opt('Powder Keg', 'Blast yourself skyward', SP.rise({ vy: 19, boom: true, col: '#ff8a3a' })), opt('Ghost Sails', 'Drift on a phantom wind', SP.hover({ col: '#9ad8ff', lift: 8 })), opt('Rope Swing', 'A spinning climb', SP.rise({ vy: 17, spin: true, col: '#e8c070' }))],
  down: [opt('Barrel Bomb', 'Drop a barrel that explodes on touch', SP.mine({ col: '#ff8a3a', r: 85, dmg: 13 })), opt('Cursed Gold', 'Reflect projectiles', SP.reflect({ col: '#e8c070' })), opt('Grog', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#e8c070' }))],
});
const TANKA = withSpecials({
  id: 'tanka', name: 'TANKA', title: 'The Mecha Pilot', cols: ['#e8b020', '#3a4a5a', '#5ae8ff'],
  blurb: 'A tiny pilot in a huge battle suit. Heavy armour, missiles and lasers.',
  w: 60, h: 106, leg: 40, torso: 40, neck: 10, arm: 46, limbW: 18, weight: 1.4, walk: 2.8, run: 6.4, acc: 0.5, air: 4.2, airAcc: 0.35, jump: 14.5, djump: 13, grav: 0.82, fall: 13, ff: 17, jumps: 1, R: 1.15, D: 1.2, T: 1.15,
  legCol: ['#5a6670', '#3a4a5a'], armCol: ['#e8b020', '#5a6670'], footCol: '#2a3440', slashCol: '#5ae8ff',
  drawHand(c, hand) { rr(c, hand.e[0] - 12, hand.e[1] - 12, 24, 24, 6); fillOut(c, '#3a4a5a', 4); },
  drawHandB(c, hand) { rr(c, hand.e[0] - 11, hand.e[1] - 11, 22, 22, 6); fillOut(c, '#2a3440', 4); },
  drawFoot(c) { rr(c, -12, -8, 30, 14, 4); fillOut(c, '#2a3440', 4); },
  drawBack(c, R) { const { sh, P } = R; c.save(); c.translate(sh[0] - 26, sh[1] + 8); c.rotate(P.lean); rr(c, -10, -10, 20, 40, 5); fillOut(c, '#5a6670'); for (const y of [0, 14]) { circle(c, 0, y, 5, '#ff5a3a', 2); } c.restore(); },
  drawTorso(c, R) { torso(c, R, 64, 44, '#e8b020', (c, L) => { rr(c, -22, -L + 4, 44, 14, 4); fillOut(c, '#3a4a5a', 3); c.fillStyle = '#ff5a3a'; c.fillRect(-16, -L + 8, 6, 6); c.fillRect(10, -L + 8, 6, 6); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#1a1a1a' : '#e8b020'; c.fillRect(-20 + i * 8, -10, 8, 6); } }); },
  drawHead(c) { c.beginPath(); c.arc(0, -4, 17, Math.PI, 0); c.lineTo(17, 6); c.lineTo(-17, 6); fillOut(c, 'rgba(120,220,255,0.55)'); circle(c, 2, -2, 8, '#e8c8a8', 3); rr(c, -6, -10, 14, 5, 2); fillOut(c, '#ff5a3a', 2); c.fillStyle = INK; c.fillRect(4, -3, 3, 3); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-8, -12, 4, 2, -0.6, 0, TAU); c.fill(); },
  drawWeapon(c) { rr(c, 0, -10, 44, 20, 5); fillOut(c, '#5a6670', 4); rr(c, 40, -7, 14, 14, 3); fillOut(c, '#3a4a5a', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 54, 0, 12, 'rgba(90,232,255,0.7)'); c.restore(); },
}, {
  neutral: [opt('Missile Pod', 'Two homing missiles', SP.bolt({ pose: 'shoot', col: 'rgba(255,140,60,0.9)', n: 2, gap: 8, spd: 8, home: 0.05, r: 9, dmg: 5, life: 90, draw: PD.bolt, trail: true })), opt('Laser Cannon', 'A charged stage-long laser', SP.beam({ col: 'rgba(90,232,255,0.9)', dmg: 14, len: 650, at: 24 })), opt('Gatling', 'A rattling stream of rounds', SP.spray({ col: 'rgba(255,220,120,0.9)', draw: PD.bolt, dmg: 1.3, spd: 16, r: 6, life: 30, vy: 0 }))],
  side: [opt('Rocket Dash', 'An armoured rocket charge', SP.dash({ col: '#ff8a3a', armor: true, dmg: 13, spd: 13 })), opt('Drill Arm', 'A grinding multi-hit charge', SP.dash({ col: '#5ae8ff', multi: true, spd: 10 })), opt('Claw Grab', 'Seize and launch them', SP.cmdGrab({ col: '#e8b020', dmg: 15 }))],
  up: [opt('Thrusters', 'A powerful jet boost', SP.rise({ vy: 18, col: '#ff8a3a', steer: 3 })), opt('Hover Mode', 'Hover on twin jets', SP.hover({ col: '#5ae8ff', lift: 8, f: 90 })), opt('Eject Spring', 'Launch the whole suit upward', SP.rise({ vy: 22, boom: true, col: '#e8b020' }))],
  down: [opt('Mech Stomp', 'Plunge and crush', SP.slam({ col: '#e8b020', dmg: 14 })), opt('Shield Generator', 'Reflect projectiles', SP.reflect({ col: '#5ae8ff' })), opt('Overdrive', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#ff5a3a' }))],
});
const NOVA = withSpecials({
  id: 'nova', name: 'NOVA', title: 'The Star Monk', cols: ['#1a8a8a', '#ffb040', '#9affff'],
  blurb: 'A martial artist whose fists burn with starlight. Fast combos, ki blasts and teleports.',
  w: 42, h: 90, leg: 42, torso: 32, neck: 16, arm: 38, limbW: 11, weight: 0.95, walk: 4, run: 9.5, acc: 1, air: 5.6, airAcc: 0.6, jump: 16.5, djump: 15, grav: 0.82, fall: 13, ff: 18.5, jumps: 1, R: 0.95, D: 1.0, T: 0.85,
  legCol: ['#1a8a8a', '#1a6a6a'], armCol: ['#e8c098', '#d8b088'], footCol: '#3a2a1a', slashCol: '#9affff',
  drawHand(c, hand) { circle(c, hand.e[0], hand.e[1], 8, '#ffb040', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, hand.e[0], hand.e[1], 18, 'rgba(154,255,255,0.7)'); c.restore(); },
  drawHandB(c, hand) { circle(c, hand.e[0], hand.e[1], 7, '#d89030', 3); },
  drawBack(c, R) { const { hip } = R; c.save(); c.translate(hip[0] - 6, hip[1] - 4); const wv = Math.sin(B.frame * 0.18) * 4; poly(c, [[0, 0], [-26, 10 + wv], [-30, 18 + wv], [-4, 8]], '#ffb040', 3); c.restore(); },
  drawTorso(c, R) { torso(c, R, 34, 30, '#1a8a8a', (c, L) => { poly(c, [[-8, -L - 2], [8, -L - 2], [2, -L + 18], [-2, -L + 18]], '#e8c098', 2); rr(c, -16, -10, 32, 8, 3); fillOut(c, '#ffb040', 3); }); },
  drawHead(c) { c.beginPath(); c.arc(0, -4, 14, 0, TAU); fillOut(c, '#e8c098'); c.beginPath(); c.arc(-2, -6, 14, Math.PI * 1.05, Math.PI * 1.95); c.lineWidth = 8; c.strokeStyle = '#1a1a2a'; c.stroke(); circle(c, -14, -14, 6, '#1a1a2a', 3); rr(c, -4, -12, 18, 3, 1); c.fillStyle = '#ffb040'; c.fill(); c.fillStyle = INK; c.fillRect(6, -5, 4, 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -18, 6, 'rgba(154,255,255,0.8)'); c.restore(); },
}, {
  neutral: [opt('Ki Blast', 'A quick energy ball', SP.bolt({ col: 'rgba(154,255,255,0.9)', spd: 14, r: 11, dmg: 5 })), opt('Star Beam', 'A charged beam of starlight', SP.beam({ col: 'rgba(154,255,255,0.9)', dmg: 12, pose: 'cast' })), opt('Palm Nova', 'A burst of light around you', SP.nova({ col: '#9affff', r: 85, dmg: 10 }))],
  side: [opt('Flying Kick', 'A long dashing kick', SP.dash({ col: '#9affff', dmg: 11, spd: 15, pose: 'bair' })), opt('Phase Strike', 'Teleport through them', SP.blink({ col: '#9affff', dmg: 10, dist: 230 })), opt('Spirit Grip', 'Grab and hurl with ki', SP.cmdGrab({ col: '#ffb040', dmg: 12 }))],
  up: [opt('Rising Dragon', 'A spinning uppercut climb', SP.rise({ vy: 18, spin: true, col: '#ffb040' })), opt('Star Step', 'Teleport in any direction', SP.teleUp({ col: '#9affff', dist: 230 })), opt('Lotus Hover', 'Float upward in meditation', SP.hover({ col: '#9affff', lift: 8 }))],
  down: [opt('Iron Body', 'Counter any blow', SP.counter({ mul: 1.4 })), opt('Meditate', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#9affff' })), opt('Focus Chi', 'Power up: +25% damage for 7 seconds', SP.buff({ col: '#ffb040' }))],
});
const BRAMBLE = withSpecials({
  id: 'bramble', name: 'BRAMBLE', title: 'The Forest Guardian', cols: ['#6a4a2a', '#5ac83a', '#c8ff6a'],
  blurb: 'An ancient tree spirit. Long vine reach, thorny traps and a sturdy bark body.',
  w: 52, h: 104, leg: 42, torso: 40, neck: 14, arm: 48, limbW: 14, weight: 1.2, walk: 3, run: 7, acc: 0.6, air: 4.6, airAcc: 0.4, jump: 15, djump: 13.5, grav: 0.8, fall: 12.5, ff: 17, jumps: 1, R: 1.15, D: 1.1, T: 1.05,
  legCol: ['#5a3a1a', '#4a2a10'], armCol: ['#6a4a2a', '#5a3a1a'], handCol: '#4a2a10', footCol: '#3a2a10', slashCol: '#c8ff6a',
  drawFoot(c) { poly(c, [[-8, 4], [16, 4], [10, -4], [-4, -6]], '#3a2a10', 3); },
  drawTorso(c, R) { torso(c, R, 44, 34, '#6a4a2a', (c, L) => { c.lineWidth = 2.5; c.strokeStyle = '#3a2a10'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-14 + i * 9, -L + 6); c.quadraticCurveTo(-10 + i * 9, -L / 2, -14 + i * 9, -6); c.stroke(); } for (let i = 0; i < 3; i++) poly(c, [[-18 + i * 14, -L + 4], [-12 + i * 14, -L - 6], [-6 + i * 14, -L + 4]], '#5ac83a', 2); }); },
  drawHead(c) { poly(c, [[-14, 8], [-16, -12], [-4, -20], [12, -16], [16, -2], [12, 10]], '#6a4a2a', 4); for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.4; c.save(); c.translate(Math.cos(a) * 16, -6 + Math.sin(a) * 16); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -8, 6, 11, 0, 0, TAU); fillOut(c, i % 2 ? '#5ac83a' : '#3a9a2a', 3); c.restore(); } c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 7, -4, 10, 'rgba(200,255,106,0.9)'); glow(c, -2, -4, 8, 'rgba(200,255,106,0.7)'); c.restore(); },
  drawWeapon(c) { c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(14, -10, 24, 10, 36, 0); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#3a9a2a'; c.stroke(); poly(c, [[34, -2], [44, -8], [42, 2]], '#5ac83a', 2); },
}, {
  neutral: [opt('Seed Shot', 'Three quick seeds', SP.bolt({ pose: 'shoot', col: 'rgba(200,255,106,0.9)', n: 3, gap: 5, spd: 13, r: 8, dmg: 3 })), opt('Thorn Spray', 'A stream of thorns', SP.spray({ col: 'rgba(200,255,106,0.9)', draw: PD.orb, dmg: 1.3, spd: 12 })), opt('Spore Bomb', 'A lobbed spore pod that bursts', SP.bolt({ pose: 'throw', col: '#c8ff6a', spd: 9, up: 0.5, grav: 0.4, r: 12, boomR: 85, boomDmg: 12, life: 80 }))],
  side: [opt('Vine Whip', 'Lash out at long range', SP.lash({ col: '#3a9a2a', reach: 160, dmg: 11 })), opt('Root Lunge', 'Burst forward on roots', SP.dash({ col: '#c8ff6a', dmg: 11, spd: 12, armor: true })), opt('Vine Snare', 'Grab them and slam them down', SP.cmdGrab({ col: '#5ac83a', dmg: 13, ang: 70 }))],
  up: [opt('Vine Swing', 'Swing upward on a vine', SP.rise({ vy: 18, col: '#5ac83a', steer: 5 })), opt('Leaf Glide', 'Drift on a whirl of leaves', SP.hover({ col: '#c8ff6a', lift: 8, f: 95 })), opt('Sprout Spring', 'A giant sprout launches you', SP.rise({ vy: 21, boom: true, col: '#5ac83a' }))],
  down: [opt('Thorn Trap', 'A hidden thorny trap', SP.mine({ col: '#c8ff6a' })), opt('Bark Skin', 'Counter and strike back', SP.counter({ mul: 1.4 })), opt('Bloom', 'Heal 12% (once every 15 seconds)', SP.heal({ col: '#c8ff6a' }))],
});
const NEW_FIGHTERS = [MARROW, TANKA, NOVA, BRAMBLE];
for (const ch of NEW_FIGHTERS) { ch.scale = 1; ROSTER.push(ch); for (const k of ['nair', 'fair', 'bair', 'uair', 'dair']) ch.moves[k].air = true; }
buildLoadouts();
