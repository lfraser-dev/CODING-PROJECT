'use strict';
// Guns, damage and lasting effects.
// Guns come from the draft (3 weapon cards under the 6 trap cards). You keep yours until the mag is empty.
// Your co-driver leans out of the window to shoot: hold Space or right-click to aim (bullet time in solo games), click to fire.
// F fires straight at the nearest car in front without aiming.
// Each machine only damages its own cars. A hit on someone else's car is sent to them as an event.

const GUNS = {
  pistol:  { name: 'Pistol',           ammo: 6, cd: .3,  range: 140, round: 'bullet', desc: 'Six shots. Pop a tyre, or knock the driver out cold.' },
  magnum:  { name: 'Magnum',           ammo: 2, cd: .9,  range: 160, round: 'bullet', desc: 'Two huge shots. Shoves the whole car sideways.' },
  sniper:  { name: 'Sniper Rifle',     ammo: 3, cd: 1.1, range: 450, round: 'long',   desc: 'Three dead-accurate shots with a scope. Driver: out for 3 seconds.' },
  shotgun: { name: 'Shotgun',          ammo: 4, cd: .7,  range: 40,  round: 'shell',  desc: 'Close range spray. Shoves cars off the road.' },
  taser:   { name: 'Taser',            ammo: 3, cd: .8,  range: 40,  round: 'dart',   desc: 'Zaps a car. Its engine cuts out for two seconds.' },
  flare:   { name: 'Flare Gun',        ammo: 3, cd: .7,  range: 90,  round: 'flare',  desc: 'A burning flare. Sets cars on fire.' },
  net:     { name: 'Net Launcher',     ammo: 2, cd: 1,   range: 70,  round: 'net',    desc: 'Throws a heavy net over a car and drags it to a crawl.' },
  grenade: { name: 'Grenade Launcher', ammo: 4, cd: .6,  range: 90,  round: 'grenade',desc: 'Lobs bouncing grenades that go off a second later.' },
  sticky:  { name: 'Sticky Bombs',     ammo: 3, cd: .8,  range: 70,  round: 'sticky', desc: 'Sticks a bomb to a car. Three seconds later... boom.' },
  rpg:     { name: 'RPG',              ammo: 2, cd: 1.2, range: 200, round: 'rocket', desc: 'Two rockets. Huge blast that sends cars flying.' },
  harpoon: { name: 'Harpoon Gun',      ammo: 3, cd: .9,  range: 80,  round: 'bolt',   desc: 'Hook a car: they get dragged back, you get pulled forward.' },
  cryo:    { name: 'Cryo Blaster',     ammo: 3, cd: .8,  range: 90,  round: 'cryo',   desc: 'Freezes a car solid for three seconds: no grip, no power, sliding like a fridge.' },
  shock:   { name: 'Shockwave Cannon', ammo: 2, cd: 1.4, range: 34,  round: 'shock',  desc: 'A blast of air in a cone. Everything in front gets thrown away from you.' },
  mines:   { name: 'Mine Layer',       ammo: 4, cd: .7,  range: 10,  round: 'mine',   desc: 'Drops a mine behind your car. Anyone who drives over it goes up.' },
  mortar:  { name: 'Cluster Mortar',   ammo: 2, cd: 1.2, range: 130, round: 'mortar', desc: 'Lobs a shell sky high. It bursts into five bomblets over the target.' },
  oil:     { name: 'Oil Slick',        ammo: 3, cd: .8,  range: 10,  round: 'oil',    desc: 'Dumps a slick of oil out the back. Anyone who drives through it slides about.' },
  chain:   { name: 'Chain Lightning',  ammo: 3, cd: 1,   range: 70,  round: 'chain',  desc: 'Zaps a car, then the bolt jumps to the two nearest cars. Fries all their engines.' },
  smoke:   { name: 'Smoke Launcher',   ammo: 3, cd: .8,  range: 80,  round: 'smoke',  desc: 'Lobs a canister that pours out a thick cloud. Anyone inside can barely see.' },
  gravity: { name: 'Gravity Bomb',     ammo: 2, cd: 1.2, range: 80,  round: 'grav',   desc: 'Switches gravity off: every car near where it lands floats up, spins, and comes crashing down.' },
  bowl:    { name: 'Bowling Ball Cannon', ammo: 3, cd: 1, range: 90, round: 'bowl',   desc: 'Fires a giant bowling ball that rolls down the road and skittles every car in its way.' },
  emp:     { name: 'EMP Pulse',        ammo: 2, cd: 1.5, range: 30,  round: 'emp',    desc: 'A pulse all around you: every car close by loses its engine and its gun jams.' },
  // heavy weapons: rarer in the draft (at most one a round), and properly nasty
  minigun: { name: 'Minigun',          ammo: 90, cd: .055, range: 220, round: 'big', auto: true, heavy: true, desc: 'Six spinning barrels on a turret bolted to your car. Hold fire: it spins up and shreds. The kick shoves small cars about.' },
  flamer:  { name: 'Flamethrower',     ammo: 50, cd: .07, range: 26,  round: 'fuel',   auto: true, heavy: true, desc: 'A turret nozzle fed by two fuel tanks. Hold fire to pour flame over whatever is in front of you.' },
  rail:    { name: 'Railgun',          ammo: 2, cd: 1.8, range: 600, round: 'slug',   heavy: true, desc: 'Twin magnetic rails on a turret. The slug goes straight through every car in a line, as far as you can see.' },
  strike:  { name: 'Airstrike',        ammo: 1, cd: 1,   range: 200, round: 'strike', heavy: true, desc: 'A radar dish on your car calls in a jet. Point at the road: it screams over and carpet-bombs it, five blasts in a row.' },
  nuke:    { name: 'Mini Nuke',        ammo: 1, cd: 1,   range: 120, round: 'nuke',   heavy: true, desc: 'A launcher on your car lobs one small bomb. One enormous mushroom cloud, and every car near it goes flying.' },
};
// gun silhouettes (viewBox 0 0 120 48): white, with a dark outline and shaded details
const GUN_SVG = {
  pistol:  '<path class="b" d="M18 12h64l4 3v8H58l-2 3h-6l-5 18H28l6-20H18l-2-3v-6z"/><path class="d" d="M50 26h7l-1 5h-7z"/><path class="l" d="M22 15h56M60 18v3m4-3v3m4-3v3m4-3v3"/><circle class="d" cx="40" cy="36" r="1.5"/>',
  magnum:  '<path class="b" d="M10 13h60l3-3h6v5h14v7H64l-2 3H52l-2 5 3 14H36l5-17-4-2h-6l-3-5H10z"/><circle class="d" cx="56" cy="21" r="6"/><path class="l" d="M16 16h48M51 18h10"/>',
  sniper:  '<path class="b" d="M2 22h38l4-3h40v-3h16v5h18v4H86v3H48l-4 2-3 11H31l3-10H22l-4 3H2z"/><path class="b" d="M44 8h28l3 3v3l-3 2H44l-3-2v-3z"/><path class="d" d="M47 16h3v3h-3zM66 16h3v3h-3z"/><path class="l" d="M74 22h40M6 25h12"/>',
  shotgun: '<path class="b" d="M2 18h70l4 2h40v6H76l-4 2H50l-6 2-6 12H26l6-12-4-2H2z"/><path class="d" d="M80 27h22v4H80z"/><path class="l" d="M76 21h38M80 29h22"/>',
  taser:   '<path class="b" d="M22 14h52l8 4v8H60l-4 4-5 14H34l5-16H22l-4-4v-6z"/><path class="d" d="M76 16h6v10h-6z"/><path class="w" d="M86 14l6 6-4 1 6 7" fill="none"/>',
  flare:   '<path class="b" d="M14 14h44l4-2h22l4 4v8l-4 4H62l-6 3-4 13H34l5-15H14l-3-4v-7z"/><circle class="d" cx="80" cy="20" r="5"/><path class="l" d="M18 17h38"/>',
  net:     '<path class="b" d="M8 16h52v-4h24l10 6v10l-10 6H60v-4H40l-6 14H22l5-14H8z"/><path class="l" d="M66 16l14 14M66 30l14-14M73 13v20" />',
  grenade: '<path class="b" d="M8 16h56l3-3h30l4 4v10l-4 4H66l-4 3H46l-5 12H28l5-12H8z"/><circle class="d" cx="54" cy="31" r="9"/><circle class="b" cx="54" cy="31" r="4"/><path class="l" d="M70 17h26"/>',
  sticky:  '<path class="b" d="M10 16h48l4-4h26l6 4v12l-6 4H62l-6 2-5 12H36l5-12H10z"/><circle class="d" cx="80" cy="22" r="6"/><path class="w" d="M80 16v-6" fill="none"/>',
  rpg:     '<path class="b" d="M2 18h80v12H2z"/><path class="b" d="M82 14l14 2 20 8-20 8-14 2z"/><path class="b" d="M28 30h8l-2 12h-8zM50 30h7l-2 9h-7zM16 12h12v6H16z"/><path class="l" d="M6 22h72M96 20l14 4"/>',
  cryo:    '<path class="b" d="M10 15h50l6-4h26l8 6v12l-8 6H66l-6-4H44l-6 14H26l5-14H10z"/><circle class="d" cx="30" cy="22" r="7"/><path class="w" d="M30 15v14M24 18l12 8M36 18l-12 8" fill="none"/><path class="l" d="M68 16h22M68 30h22"/>',
  shock:   '<path class="b" d="M8 14h40v16H8z"/><path class="b" d="M48 10l12 4v16l-12 4z"/><path class="w" d="M66 12c6 6 6 14 0 20M74 8c9 9 9 19 0 28M82 4c12 12 12 24 0 36" fill="none"/><path class="b" d="M18 30h10l-4 12h-8z"/>',
  mines:   '<path class="b" d="M10 26c0-9 10-14 24-14s24 5 24 14z"/><path class="b" d="M6 26h56v5H6z"/><circle class="d" cx="34" cy="20" r="3"/><path class="l" d="M64 28h24M80 22l8 6-8 6" fill="none"/>',
  mortar:  '<path class="b" d="M20 30l58-22 6 10-56 22z"/><path class="b" d="M14 30h30l6 6v6H8v-6z"/><circle class="d" cx="30" cy="36" r="3"/><path class="l" d="M30 26l44-17"/>',
  oil:     '<path class="b" d="M14 12h44l6 4v16l-6 4H14l-4-4V16z"/><path class="d" d="M20 18h32v12H20z"/><path class="b" d="M64 20h20l6 4-6 4H64z"/><path class="d" d="M94 26c3 4 3 8 0 10-3-2-3-6 0-10z"/>',
  chain:   '<path class="b" d="M10 16h46l6-4h14l6 6v8l-6 6H62l-6-4H38l-6 14H20l5-14H10z"/><path class="w" d="M90 8l-8 10h8l-8 10h8l-10 14" fill="none"/>',
  smoke:   '<path class="b" d="M8 18h60l4-4h18l6 6v6l-6 6H72l-4-4H44l-6 12H26l5-12H8z"/><circle class="d" cx="100" cy="14" r="6"/><circle class="d" cx="110" cy="22" r="5"/><circle class="d" cx="104" cy="30" r="4"/>',
  gravity: '<path class="b" d="M10 18h48l4-4h20l8 8v4l-8 8H62l-4-4H40l-6 12H22l5-12H10z"/><circle class="d" cx="100" cy="24" r="10"/><circle class="w" cx="100" cy="24" r="5" fill="none"/>',
  bowl:    '<path class="b" d="M6 14h60v20H6z"/><path class="b" d="M66 10h8v28h-8z"/><circle class="d" cx="96" cy="24" r="14"/><circle class="w" cx="92" cy="18" r="2"/><circle class="w" cx="99" cy="17" r="2"/><circle class="w" cx="95" cy="23" r="2"/>',
  emp:     '<path class="b" d="M16 12h40v24H16z"/><path class="b" d="M56 16h12v16H56z"/><circle class="d" cx="36" cy="24" r="7"/><path class="w" d="M76 10c8 8 8 20 0 28M86 4c12 12 12 28 0 40" fill="none"/><path class="b" d="M26 36h10l-3 8h-9z"/>',
  minigun: '<path class="b" d="M60 12h22v24H60z"/><path class="d" d="M82 14h30v3H82zM82 20h30v3H82zM82 26h30v3H82zM82 32h30v2H82z"/><path class="b" d="M96 11h5v26h-5z"/><circle class="d" cx="44" cy="30" r="12"/><path class="b" d="M20 22h40v8H20z"/><path class="b" d="M30 30h10l-6 14h-10z"/>',
  flamer:  '<path class="b" d="M8 18h60l6-4h24l6 4v8l-6 4H74l-6-4H40l-6 14H22l5-14H8z"/><circle class="d" cx="30" cy="16" r="9"/><path class="w" d="M108 22c6-6 12-2 10 4-2 6 6 8 0 12-4-4-14 0-10-16z"/>',
  rail:    '<path class="b" d="M4 18h96l14 5-14 5H4z"/><path class="d" d="M20 14h8v18h-8zM36 14h8v18h-8zM52 14h8v18h-8zM68 14h8v18h-8z"/><path class="b" d="M22 28h10l-4 14h-10z"/><path class="w" d="M100 23h18" fill="none"/>',
  strike:  '<path class="b" d="M10 24l50-6 40-8 14 4-14 6 4 4-4 4 14 6-14 4-40-8-50-6z"/><path class="d" d="M60 18l-14-14h10l20 14zM60 30l-14 14h10l20-14z"/><circle class="w" cx="96" cy="24" r="3"/>',
  nuke:    '<path class="b" d="M20 24c0-10 16-16 40-16s30 8 34 16c-4 8-10 16-34 16S20 34 20 24z"/><path class="b" d="M94 24l18-12v24z"/><circle class="d" cx="52" cy="24" r="8"/><path class="w" d="M52 17v14M45 24h14" fill="none"/>',
  harpoon: '<path class="b" d="M4 20h70v6H4z"/><path class="b" d="M74 14l30 9-30 9 6-9z"/><path class="b" d="M18 26h9l-3 14h-9zM40 26h8l-1 8h-8z"/><path class="l" d="M8 23h62"/>',
};
// one round of ammo (viewBox 0 0 12 30), pointing up
const ROUND_SVG = {
  bullet:  '<path d="M6 1c3 3 4 6 4 9v2H2v-2c0-3 1-6 4-9z" class="tip"/><path d="M2 12h8v15H2z" class="case"/><path d="M1 27h10v2H1z" class="rim"/><path d="M2 15h8" class="ln"/>',
  long:    '<path d="M6 0c2 3 3 6 3 10H3c0-4 1-7 3-10z" class="tip"/><path d="M3 10h6l1 3v14H2V13z" class="case"/><path d="M1 27h10v2H1z" class="rim"/>',
  shell:   '<path d="M1.5 2h9v19h-9z" class="tip"/><path d="M1 21h10v6H1z" class="case"/><path d="M0.5 27h11v2H.5z" class="rim"/><path d="M1.5 6h9M1.5 10h9" class="ln"/>',
  dart:    '<path d="M6 0l3 6H3z" class="tip"/><path d="M5 6h2v12H5z" class="case"/><path d="M2 18h8v10H2z" class="case"/><path d="M4 20l4 3-4 3" class="ln"/>',
  flare:   '<path d="M2 4h8v20H2z" class="tip"/><path d="M1 24h10v5H1z" class="case"/><circle cx="6" cy="9" r="2" class="ln"/>',
  net:     '<path d="M1 4h10v22H1z" class="case"/><path d="M1 4l10 8M11 4L1 12M1 12l10 8M11 12L1 20" class="ln"/><path d="M0 26h12v3H0z" class="rim"/>',
  grenade: '<path d="M6 2c3 0 5 3 5 7v6H1V9c0-4 2-7 5-7z" class="tip"/><path d="M1 15h10v12H1z" class="case"/><path d="M0 27h12v2H0z" class="rim"/>',
  sticky:  '<circle cx="6" cy="17" r="5.5" class="case"/><path d="M6 11V3" class="ln"/><circle cx="6" cy="3" r="2" class="tip"/>',
  rocket:  '<path d="M6 0c3 3 4 6 4 10H2c0-4 1-7 4-10z" class="tip"/><path d="M2 10h8v14H2z" class="case"/><path d="M2 20l-2 8h4zM10 20l2 8H8z" class="rim"/>',
  cryo:    '<path d="M6 0l5 6-5 6-5-6z" class="tip"/><path d="M3 12h6v15H3z" class="case"/><path d="M1 27h10v2H1z" class="rim"/><path d="M6 3v6M3 6h6" class="ln"/>',
  shock:   '<path d="M1 4c6 4 6 18 0 22" class="ln" fill="none"/><path d="M5 2c7 6 7 20 0 26" class="tip" fill="none" stroke-width="2.5"/><path d="M9 6c4 4 4 14 0 18" class="ln" fill="none"/>',
  mine:    '<path d="M0 20c0-6 3-9 6-9s6 3 6 9z" class="tip"/><path d="M-1 20h14v4H-1z" class="case"/><circle cx="6" cy="15" r="1.4" class="rim"/>',
  mortar:  '<path d="M6 0c3 2 5 5 5 9v12H1V9c0-4 2-7 5-9z" class="tip"/><path d="M1 21l-1 8h4zM11 21l1 8H8z" class="rim"/><path d="M1 12h10M1 16h10" class="ln"/>',
  oil:     '<path d="M2 6h8v20H2z" class="case"/><path d="M6 8c2 3 2 6 0 8-2-2-2-5 0-8z" class="tip"/><path d="M1 26h10v3H1z" class="rim"/>',
  chain:   '<path d="M8 0L3 13h5L3 30l9-18H7l4-12z" class="tip"/>',
  smoke:   '<path d="M2 10h8v17H2z" class="case"/><circle cx="6" cy="6" r="4" class="ln"/><path d="M1 27h10v2H1z" class="rim"/>',
  grav:    '<circle cx="6" cy="15" r="5.5" class="case"/><circle cx="6" cy="15" r="2.5" class="tip"/><path d="M6 2v6M6 22v6" class="ln"/>',
  bowl:    '<circle cx="6" cy="15" r="6" class="case"/><circle cx="4.5" cy="12" r="1" class="rim"/><circle cx="7.5" cy="12" r="1" class="rim"/>',
  emp:     '<path d="M6 2l5 6H8v6h3l-5 8-5-8h3V8H1z" class="tip"/><path d="M1 24h10v5H1z" class="case"/>',
  big:     '<path d="M6 0c3 3 4 7 4 11v1H2v-1c0-4 1-8 4-11z" class="tip"/><path d="M2 12h8v15H2z" class="case"/><path d="M1 27h10v2H1z" class="rim"/>',
  fuel:    '<path d="M2 6h8v22H2z" class="case"/><path d="M6 1c3 3 3 6 0 8-3-2-3-5 0-8z" class="tip"/>',
  slug:    '<path d="M3 2h6v24H3z" class="case"/><path d="M3 6h6M3 12h6M3 18h6" class="ln"/><path d="M6 0l3 2H3z" class="tip"/>',
  strike:  '<path d="M6 0l2 8 4 3-4 1v6l2 2H4l2-2v-6l-4-1 4-3z" class="tip"/><path d="M2 24h8v5H2z" class="case"/>',
  nuke:    '<path d="M6 2c4 0 5 5 5 10s-1 10-5 10-5-5-5-10 1-10 5-10z" class="tip"/><path d="M2 22l-1 6h10l-1-6z" class="case"/>',
  bolt:    '<path d="M6 0l4 7H2z" class="tip"/><path d="M5 7h2v17H5z" class="case"/><path d="M2 24h8l-4 5z" class="rim"/>',
};
function gunIcon(type, cls = '') { return `<svg class="gsvg ${cls}" viewBox="0 0 120 48">${GUN_SVG[type] || ''}</svg>`; }
function roundIcon(type, spent) { return `<svg class="rsvg${spent ? ' spent' : ''}" viewBox="0 0 12 30">${ROUND_SVG[(GUNS[type] || {}).round] || ROUND_SVG.bullet}</svg>`; }

const Weap = (() => {
  const W = { tracers: [], shells: [], ropes: [], debris: [], bullets: [], out: [] };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gunPos = car => { const c = coSeat(car); return v3.add(car.pos, qrot(car.q, [c[0] + .25 * (car.lean || 0), c[1] + .75, c[2] + .3])); };

  // is point P touching car c? (its body box, a little padded)
  function touches(c, P, pad = .4) { const l = qrot(qconj(c.q), v3.sub(P, c.pos)), k = c.size || 1, L = c.cpz && c.cpz.length > 3 ? 3.5 * k : 2.3 * k; return Math.abs(l[0]) < 1.05 * k + pad && Math.abs(l[2]) < L + pad && l[1] > -.8 - pad && l[1] < 1.2 * k + (k - 1) * 1.2 + pad; }
  function reset() { W.tracers = []; W.shells = []; W.ropes = []; W.debris = []; W.bullets = []; W.out = []; }

  // health and timers for a new race (the gun stays: it lasts until the mag is empty)
  function arm(car) {
    car.maxHp = 100; car.hp = 100; car.pop = [0, 0, 0, 0]; car.parts = 0; car.dmg = 0; car.wOff = -1;
    car.fireT = 0; car.dazeT = 0; car.coatT = 0; car.coat = null; car.koT = 0; car.cokoT = 0;
    car.stunT = 0; car.netT = 0; car.frzT = 0; car.splatT = 0; car.grab = null; car.twist = null; car.gunCd = 0; car.lean = 0; car.aiming = false; car.aimPt = null; car.tether = null; car.flashT = 0; car.aimHold = 0;
    const kz = carScale(car.style || 0); car.maxHp = Math.round(100 * Math.pow(kz, 1.6)) + (car.style === 10 || car.style === 14 ? 25 : 0); car.hp = car.maxHp;   // big cars are tougher and heavier
    car.lastBy = -1; car.lastWhy = ''; car.kb = 1 / Math.pow(kz, 1.5); car.im = 1 / Math.pow(kz, 2.5); car.pairCd = {};
  }
  function give(car, type) { car.gun = GUNS[type] ? { type, ammo: GUNS[type].ammo } : null; }

  // ---- sending events to the other machines ----
  function send(e) { if (G.mode !== 'solo') W.out.push(e); }
  function flush() { if (W.out.length && G.mode !== 'solo') Net.share({ t: 'w', e: W.out }); W.out = []; }

  // ---- damage ----
  function damage(car, amt, why, by, hitDir) {
    if (!car.alive || car.finished || !car.local || amt <= 0) return;
    const before = car.hp;
    car.hp -= amt;
    if (window.STATS_HOOK) STATS_HOOK('dmg', car, Math.min(amt, before), why, by);   // for the balance simulator
    if (by !== undefined && by >= 0) { car.lastBy = by; car.lastByT = G.clock; }
    car.lastWhy = why;
    for (const f of [.7, .45, .2]) if (before > car.maxHp * f && car.hp <= car.maxHp * f) loseBit(car, hitDir);
    if (amt >= 10 && Math.random() < amt / 45) loseBit(car, hitDir);                       // a big hit can knock a part off on its own
    if (car.hp > 0 && car.hp < car.maxHp * .18 && car.wOff < 0 && Math.random() < .4) loseWheel(car);
    if (car.hp <= 0) {
      const killer = car.lastBy >= 0 && G.clock - (car.lastByT || 0) < 6 ? car.lastBy : -1;
      act({ c: 'dead', car: car.id, why: why || 'WRECKED', by: killer });
    }
  }
  // ---- parts that break off: bit k of car.dmg ----
  // 0 front bumper, 1 rear bumper, 2 bonnet, 3 right door, 4 left door, 5 right mirror, 6 left mirror
  const PART_OK = st => MODELS[st] && MODELS[st].open ? [0, 1] : [0, 1, 2, 3, 4, 5, 6];
  function partDebris(car, k) {
    const st = car.style || 0, paint = car.paint || car.color, L = carLook(st);
    let off, size, col = paint, out;
    switch (k) {
      case 0: off = [0, -.18, L.front]; size = [1.95, .22, .16]; col = '#2a2d33'; out = [0, .4, 1]; break;
      case 1: off = [0, -.18, -L.front]; size = [1.95, .22, .16]; col = '#2a2d33'; out = [0, .4, -1]; break;
      case 2: { const z = (L.bon[0] + L.bon[1]) / 2, sh = shapeAt(st, z); off = [0, sh.cy + sh.hh + .03, z]; size = [sh.hw * 1.7 * sh.tp, .07, L.bon[1] - L.bon[0]]; out = [0, 1, .3]; break; }
      case 3: case 4: { const sg = k === 3 ? 1 : -1, sh = shapeAt(st, L.door); off = [sg * (sh.hw + .02), sh.cy - sh.hh * .05, L.door]; size = [.07, sh.hh * 1.2, 1.3]; out = [sg, .25, 0]; break; }
      default: { const sg = k === 5 ? 1 : -1, sh = shapeAt(st, L.mir); off = [sg * (sh.hw + .12), sh.cy + sh.hh * .9, L.mir]; size = [.22, .14, .16]; col = '#14171d'; out = [sg, .4, 0]; }
    }
    const o = qrot(car.q, out), w = rnd(5, 10);
    W.debris.push({ p: v3.add(car.pos, qrot(car.q, off)), v: v3.add(v3.mul(car.vel, .8), [o[0] * w, o[1] * w + rnd(3, 6), o[2] * w]),
      r: [0, Math.atan2(qrot(car.q, [0, 0, 1])[0], qrot(car.q, [0, 0, 1])[2]), 0], w: [rnd(-7, 7), rnd(-5, 5), rnd(-7, 7)], s: size, col, life: 7 });
    for (let j = 0; j < 6; j++) { const P = v3.add(car.pos, qrot(car.q, off)); G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-4, 4), vy: rnd(1, 5), vz: rnd(-4, 4), life: .35, max: .35, col: '#ffcf5a', s: .14, emis: 1 }); }
  }
  // knock a part off, from the side that got hit when we know it
  function loseBit(car, dir) {
    car.parts++;
    const ok = PART_OK(car.style || 0).filter(k => !(car.dmg & (1 << k)));
    if (!ok.length) return;
    let pick = ok[Math.random() * ok.length | 0];
    if (dir) {
      const l = qrot(qconj(car.q), dir), want = Math.abs(l[2]) > Math.abs(l[0]) ? (l[2] < 0 ? [0, 2] : [1]) : (l[0] < 0 ? [3, 5] : [4, 6]);  // pushed backwards = hit from the front
      const m = ok.filter(k => want.includes(k)); if (m.length) pick = m[Math.random() * m.length | 0];
    }
    car.dmg |= 1 << pick;
    partDebris(car, pick);
    if (car === G.follow) SFX.crash(.6);
  }
  // a wheel comes clean off and bounces away; that corner drags on the ground
  function loseWheel(car, i) {
    if (i === undefined) i = car.looseW ?? (Math.random() * 4 | 0);
    car.looseW = undefined;
    car.wOff = i; car.pop[i] = 1;
    const wh = (car.wh || WHEELS)[i], P = v3.add(car.pos, qrot(car.q, [wh[0] * 1.1, wh[1] - .1, wh[2]])), side = qrot(car.q, [Math.sign(wh[0]), 0, 0]);
    W.debris.push({ p: P, v: v3.add(car.vel, [side[0] * 6, 5, side[2] * 6]), r: [0, 0, Math.PI / 2], w: [rnd(-2, 2), 0, rnd(8, 14)], s: [.9, .45, .9], col: '#15171c', life: 8, prim: 'cyl', wheel: true });
    if (car === G.follow) { SFX.crash(.9); feed('Your wheel came off!'); }
    popFx(car, i);
  }
  // h = { d: damage, v: [dv], pop: [wheels], fire, daze, ko, coko, why, by, spin }
  function applyHit(car, h) {
    if (!car.alive || car.finished) return;
    if (Array.isArray(h.v)) car.hitDir = h.v.map(Number), car.vel = v3.add(car.vel, v3.mul(h.v.map(Number), car.kb || 1));
    if (h.spin) car.w = v3.add(car.w, [rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin, rnd(-1, 1) * h.spin]);
    if (Array.isArray(h.pop)) for (const i of h.pop) if (i >= 0 && i < 4 && !car.pop[i]) { car.pop[i] = 1; if (car === G.follow) SFX.pop(); popFx(car, i); }
    if (h.fire) car.fireT = Math.max(car.fireT, Math.min(6, +h.fire));
    if (h.daze) car.dazeT = Math.max(car.dazeT, Math.min(3, +h.daze));
    if (h.ko) { car.koT = Math.max(car.koT, Math.min(5, +h.ko)); if (car.human) { big('KNOCKED OUT!<small>your driver is seeing stars</small>'); G.msgT = +h.ko; } }
    if (h.stun) car.stunT = Math.max(car.stunT || 0, Math.min(4, +h.stun));
    if (h.net) car.netT = Math.max(car.netT || 0, Math.min(5, +h.net));
    if (h.frz) { car.frzT = Math.max(car.frzT || 0, Math.min(4, +h.frz)); if (car === G.follow) SFX.cryo(); }
    if (h.jam) car.gunCd = Math.max(car.gunCd || 0, Math.min(6, +h.jam));
    if (h.coko) { car.cokoT = Math.max(car.cokoT, Math.min(6, +h.coko)); car.aiming = false; }
    damage(car, Math.min(200, +h.d || 0), h.why, h.by, Array.isArray(h.v) && v3.len(h.v) > 1 ? v3.norm(h.v.map(Number)) : null);
  }
  function hit(target, h) {
    if (!target || !target.alive) return;
    const by = h.by !== undefined ? G.cars[h.by] : null;
    if (by && by.human) { G.stats.dmg += h.d || 0; hitMarker(h); }
    if (by && by.st) by.st.dmg += +h.d || 0;
    if (target.local) applyHit(target, h);
    else send({ k: 'hit', car: target.id, h });
  }
  function hitMarker(h) {
    const el = $('hitmark'); if (!el) return;
    el.textContent = h.jam ? 'EMP: GUN JAMMED' : h.frz ? 'FROZEN SOLID' : h.ko ? 'HEADSHOT · KNOCKED OUT' : h.coko ? 'GUNNER DOWN' : h.pop && h.pop.length ? 'TYRE POPPED' : h.stun ? 'ENGINE FRIED' : h.net ? 'NETTED' : h.fire ? 'ON FIRE' : '';
    el.className = ''; void el.offsetWidth; el.className = 'go';
    const x = $('xhair'); if (x) { x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); }
  }
  function popFx(car, i) {
    const wh = (car.wh || WHEELS)[i], P = v3.add(car.pos, qrot(car.q, [wh[0], wh[1], wh[2]]));
    for (let k = 0; k < 10; k++) G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-5, 5), vy: rnd(2, 7), vz: rnd(-5, 5), life: .5, max: .5, col: '#1b1b1b', s: .25 });
    puff(P[0], P[1], P[2]);
  }

  // ---- hit-testing a ray against cars (wheels, heads, body) and the ground ----
  function raySphere(o, d, c, r) {
    const oc = v3.sub(o, c), b = v3.dot(oc, d), q = v3.dot(oc, oc) - r * r, h = b * b - q;
    if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity;
  }
  function rayBox(o, d, half) {
    let t0 = 0, t1 = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > half[i]) return Infinity; continue; }
      let a = (-half[i] - o[i]) / d[i], b = (half[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity;
    }
    return t0 > 0 ? t0 : Infinity;
  }
  // nearest thing along the ray: { t, point, car, zone: 'wheel'|'driver'|'gunner'|'body'|'ground', wheel }
  function ray(o, d, max, skip) {
    let best = { t: max, car: null, zone: null };
    for (const c of G.cars) {
      if (c === skip || !c.alive || c.finished) continue;
      if (v3.len(v3.sub(c.pos, o)) > max + 4) continue;
      const iq = qconj(c.q), lo = qrot(iq, v3.sub(o, c.pos)), ld = qrot(iq, d);
      const WH = c.wh || WHEELS, rest = c.rest || PH.REST;
      // the body first; a wheel or a head just behind its surface still counts (they poke out of it)
      const kz = c.size || 1, tb = rayBox(v3.sub(lo, [0, -.05 + (kz - 1) * .6, 0]), ld, [1.0 * kz, .45 + (kz - 1) * 1.1, (c.cpz && c.cpz.length > 3 ? 3.45 : 2.25) * kz]);   // the lower body: heads stick up out of it
      // and the cabin on top (it was missing, so shots aimed at the windows went straight through the car)
      const tc = rayBox(v3.sub(lo, [0, .78 + (kz - 1) * 1.6, 0]), ld, [.82 * kz, .42 * kz, (c.cpz && c.cpz.length > 3 ? 2.6 : 1.35) * kz]);
      const tbody = Math.min(tb, tc);
      let mine = tbody < best.t ? { t: tbody, car: c, zone: 'body' } : null;
      const near = t => t < best.t && t < (mine ? mine.t + 1.1 : Infinity) + (mine ? 0 : 1e9);
      for (let i = 0; i < 4; i++) {
        const wh = WH[i], t = raySphere(lo, ld, [wh[0] * 1.02, wh[1] - (rest - c.comp[i]) + .45, wh[2]], .62);
        if (near(t) && (!mine || mine.zone === 'body' || t < mine.t)) mine = { t: Math.min(t, tbody), car: c, zone: 'wheel', wheel: i };
      }
      const [dh, gh] = crewHeads(c), hr = .42 * (SEATS[c.style] || SEATS[0]).sc / .6;
      for (const [hp, zone] of [[dh, 'driver'], [gh, 'gunner']]) {
        const t = raySphere(lo, ld, hp, hr);
        if (near(t) && (!mine || mine.zone === 'body' || t < mine.t)) mine = { t: Math.min(t, tbody), car: c, zone };
      }
      if (mine && mine.t < best.t) best = mine;
    }
    for (let t = 1; t < best.t; t += 1.5) { // the ground: coarse march, then refine
      const p = v3.add(o, v3.mul(d, t)), g = G.world.groundAt(p[0], p[2]);
      if (isFinite(g) && p[1] < g && p[1] > g - 4) {
        let a = t - 1.5, b = t;
        for (let k = 0; k < 6; k++) { const m = (a + b) / 2, q = v3.add(o, v3.mul(d, m)); if (q[1] < G.world.groundAt(q[0], q[2])) b = m; else a = m; }
        best = { t: b, car: null, zone: 'ground' }; break;
      }
    }
    best.point = v3.add(o, v3.mul(d, best.t));
    return best;
  }

  // what a bullet does to whatever it hit: wheels pop, heads get knocked out
  const BULLET = {
    pistol:  { body: 10, wheel: 6, driver: [14, 2.2], gunner: [10, 3],  push: 2 },
    sniper:  { body: 30, wheel: 8, driver: [34, 3.5], gunner: [24, 5],  push: 6 },
    magnum:  { body: 22, wheel: 10, driver: [24, 2.6], gunner: [16, 4], push: 11 },
    taser:   { body: 8,  wheel: 8, driver: [9, 1.2],  gunner: [7, 2],   push: .5, stun: 2.6 },
    cryo:    { body: 10, wheel: 10, driver: [10, 1],  gunner: [8, 1.5], push: .5, frz: 3.5 },
    shotgun: { body: 2.6, wheel: 2, driver: [3.5, .8], gunner: [3, 1.5], push: 2.2 },
    minigun: { body: 4.2, wheel: 4, driver: [7, 1.2], gunner: [5, 1.6], push: 2.4 },
  };
  function bulletHit(shooter, r, type, d) {
    if (!r.car) { if (r.zone === 'ground') puff(...r.point); return; }
    const B = BULLET[type], h = { by: shooter.id, v: v3.add(v3.mul(d, B.push), [0, B.push * .3, 0]), why: type === 'sniper' ? 'SNIPED' : type === 'shotgun' ? 'BLASTED' : type === 'minigun' ? 'SHREDDED BY THE MINIGUN' : type === 'taser' ? 'TASERED' : type === 'cryo' ? 'FROZEN SOLID' : 'SHOT' };
    if (B.stun) h.stun = B.stun;
    if (B.frz) h.frz = B.frz;
    if (r.zone === 'wheel') { h.d = B.wheel; h.pop = [r.wheel]; }
    else if (r.zone === 'driver') { h.d = B.driver[0]; h.ko = B.driver[1]; }
    else if (r.zone === 'gunner') { h.d = B.gunner[0]; h.coko = B.gunner[1]; }
    else h.d = B.body;
    for (let k = 0; k < 4; k++) G.particles.push({ x: r.point[0], y: r.point[1], z: r.point[2], vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), life: .3, max: .3, col: '#ffcf5a', s: .14, emis: 1 });
    hit(r.car, h);
  }

  // ---- fire once. o/d: the aim ray (the camera for players, the gun for bots) ----
  function fire(car, o, d) {
    const g = car.gun; if (!g || g.ammo <= 0 || car.gunCd > 0 || car.cokoT > 0 || !car.alive || car.finished) return false;
    const G0 = GUNS[g.type], from = G0.heavy ? muzzle(car, d) : gunPos(car);
    g.ammo--; car.lastGun = g.type; if (window.STATS_HOOK) STATS_HOOK('shot', car, g.type);
    car.gunCd = G0.cd; car.flashT = .12; car.aimHold = Math.max(car.aimHold || 0, .6);
    const aim = ray(o, d, G0.range, car), at = aim.point;
    car.aimPt = at;
    const dir = v3.norm(v3.sub(at, from));
    if (car === G.follow || (G.eye && Math.hypot(car.x - G.eye[0], car.z - G.eye[2]) < 90)) SFX[g.type]();
    if (car === G.follow) G.shake = Math.max(G.shake, g.type === 'rpg' || g.type === 'sniper' || g.type === 'rail' ? .3 : g.type === 'flamer' ? .03 : .12);
    if (g.type === 'pistol' || g.type === 'sniper' || g.type === 'magnum' || g.type === 'taser' || g.type === 'cryo') {
      const sp = g.type === 'pistol' ? .008 : g.type === 'magnum' ? .004 : 0;
      const dd = v3.norm(v3.add(d, [rnd(-sp, sp), rnd(-sp, sp), rnd(-sp, sp)]));
      const r = ray(o, dd, G0.range, car);
      bullet(from, r.point, g.type, () => bulletHit(car, r, g.type, dd));
      smoke(from, dir, 2);
    } else if (g.type === 'shotgun') {
      for (let k = 0; k < 8; k++) {
        const dd = v3.norm(v3.add(d, [rnd(-.07, .07), rnd(-.05, .05), rnd(-.07, .07)])), r = ray(o, dd, G0.range, car);
        bullet(from, r.point, 'shotgun', () => bulletHit(car, r, 'shotgun', dd));
      }
      smoke(from, dir, 6);
    } else if (g.type === 'flare' || g.type === 'net' || g.type === 'sticky') {
      const sp = { flare: 55, net: 42, sticky: 46 }[g.type], gr = { flare: 6, net: 10, sticky: 14 }[g.type];
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(.2, hd / sp);
      shell({ kind: g.type, p: from, v: [hz[0] / T, (at[1] - from[1] + .5 * gr * T * T) / T, hz[2] / T], by: car.id, real: true });
    } else if (g.type === 'grenade') {
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(.35, hd / 34);
      shell({ kind: 'grenade', p: from, v: [hz[0] / T, (at[1] - from[1] + .5 * 20 * T * T) / T, hz[2] / T], by: car.id, real: true });
    } else if (g.type === 'shock') { // a cone of air: shove everything in front away
      const f = v3.norm([d[0], 0, d[2]]);
      for (const c of G.cars) {
        if (c === car || !c.alive || c.finished) continue;
        const v = v3.sub(c.pos, from), l = Math.hypot(v[0], v[2]);
        if (l > G0.range || l < 1 || (v[0] * f[0] + v[2] * f[2]) / l < .86 || Math.abs(v[1]) > 8) continue;
        const k = 1 - l / (G0.range + 6), n = v3.norm([v[0], 0, v[2]]);
        hit(c, { d: Math.round(6 + 10 * k), v: [n[0] * (14 + 24 * k), 5 + 6 * k, n[2] * (14 + 24 * k)], daze: .8, why: 'SHOCKWAVED', by: car.id });
      }
      for (let k = 0; k < 7; k++) { const a = (k - 3) * .09, c = Math.cos(a), sn = Math.sin(a), dd = [f[0] * c - f[2] * sn, 0, f[0] * sn + f[2] * c];
        tracer(from, v3.add(from, v3.mul(dd, 26)), '#cfefff', .35, .22); }
      for (let k = 0; k < 30; k++) { const sp = rnd(18, 40); G.particles.push({ x: from[0], y: from[1], z: from[2], vx: f[0] * sp + rnd(-8, 8), vy: rnd(-1, 3), vz: f[2] * sp + rnd(-8, 8), life: .45, max: .45, col: '#e8f6ff', s: .5, g: -1, grow: 1.5 }); }
    } else if (g.type === 'mines') { // drop one out the back
      const P = v3.add(car.pos, qrot(car.q, [0, -.1, -2.9]));
      shell({ kind: 'mine', p: P, v: v3.add(v3.mul(car.vel, .25), [0, 2, 0]), by: car.id, real: true });
    } else if (g.type === 'mortar') { // a tall lob that bursts above the target
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(1.3, hd / 38 + .9);
      shell({ kind: 'mortar', p: from, v: [hz[0] / T, (at[1] + 9 - from[1] + .5 * 26 * T * T) / T, hz[2] / T], by: car.id, real: true, aimY: at[1] });
      smoke(from, [0, 1, 0], 6);
    } else if (g.type === 'rpg') {
      shell({ kind: 'rocket', p: from, v: v3.mul(dir, 70), by: car.id, real: true });
      smoke(from, v3.mul(dir, -1), 8);
    } else if (g.type === 'oil') { // a canister out the back that bursts into a slick
      const P = v3.add(car.pos, qrot(car.q, [0, -.1, -2.9]));
      shell({ kind: 'oil', p: P, v: v3.add(v3.mul(car.vel, .2), [0, 2, 0]), by: car.id, real: true });
    } else if (g.type === 'smoke' || g.type === 'gravity') {
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(.35, hd / 34);
      shell({ kind: g.type === 'smoke' ? 'smoke' : 'grav', p: from, v: [hz[0] / T, (at[1] - from[1] + .5 * 20 * T * T) / T, hz[2] / T], by: car.id, real: true });
    } else if (g.type === 'bowl') { // a huge ball that drops on the road and rolls on
      const f = v3.norm([dir[0], 0, dir[2]]), sp = Math.max(38, speedOf(car) + 22);
      shell({ kind: 'bowl', p: v3.add(from, [f[0] * 2, .3, f[2] * 2]), v: [f[0] * sp + car.vel[0] * .3, 3, f[2] * sp + car.vel[2] * .3], by: car.id, real: true });
      smoke(from, f, 5);
    } else if (g.type === 'chain') { // the bolt hits one car and leaps to the two nearest
      const r = ray(o, d, G0.range, car), hitList = [];
      if (!r.car) { // lightning finds its way: a near miss still arcs onto the closest car in the line of fire
        let bc = null, bs = .965;
        for (const c of G.cars) { if (c === car || !c.alive || c.finished) continue; const v = v3.sub(v3.add(c.pos, [0, .5, 0]), o), l = v3.len(v); if (l > G0.range || l < 1) continue;
          const s = v3.dot(v, d) / l; if (s > bs) { bs = s; bc = c; } }
        if (bc) { r.car = bc; r.point = v3.add(bc.pos, [0, .6, 0]); }
      }
      zap(from, r.point);
      if (r.car) {
        hitList.push(r.car); hit(r.car, { d: 12, stun: 2.2, daze: .4, why: 'ELECTROCUTED', by: car.id });
        let cur = r.car;
        for (let j = 0; j < 2; j++) {
          let nx = null, nd = 26;
          for (const c of G.cars) if (c !== car && c.alive && !c.finished && !hitList.includes(c)) { const l = v3.len(v3.sub(c.pos, cur.pos)); if (l < nd) { nd = l; nx = c; } }
          if (!nx) break;
          zap(v3.add(cur.pos, [0, .8, 0]), v3.add(nx.pos, [0, .8, 0])); hitList.push(nx);
          hit(nx, { d: 7, stun: 1.6, why: 'ELECTROCUTED', by: car.id }); cur = nx;
        }
      }
    } else if (g.type === 'emp') { // a ring all the way round: engines die, guns jam
      for (const c of G.cars) {
        if (c === car || !c.alive || c.finished) continue;
        const l = v3.len(v3.sub(c.pos, car.pos)); if (l > G0.range) continue;
        hit(c, { d: 4, stun: 2.2, jam: 4, why: 'EMPED', by: car.id });
      }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2;
        tracer(v3.add(car.pos, [Math.cos(a) * 14, .6, Math.sin(a) * 14]), v3.add(car.pos, [Math.cos(b) * 14, .6, Math.sin(b) * 14]), '#7fd6ff', .25, .35);
        tracer(v3.add(car.pos, [Math.cos(a) * 28, .6, Math.sin(a) * 28]), v3.add(car.pos, [Math.cos(b) * 28, .6, Math.sin(b) * 28]), '#bfefff', .18, .5); }
      for (let k = 0; k < 30; k++) { const a = Math.random() * Math.PI * 2, sp = rnd(20, 40); G.particles.push({ x: car.x, y: car.y + .6, z: car.z, vx: Math.cos(a) * sp, vy: rnd(0, 2), vz: Math.sin(a) * sp, life: .5, max: .5, col: '#9fe7ff', s: .3, emis: 1 }); }
    } else if (g.type === 'minigun') { // spins up, then a hail of rounds with tracers, brass flying, and a shove back on the car
      car.spinV = Math.min(1, (car.spinV || 0) + .25);
      const dd = v3.norm(v3.add(d, [rnd(-.014, .014), rnd(-.009, .009), rnd(-.014, .014)])), r = ray(o, dd, G0.range, car);
      bullet(from, r.point, 'minigun', () => bulletHit(car, r, 'minigun', dd), (g.ammo % 3) === 0);
      car.vel = v3.add(car.vel, v3.mul([dir[0], 0, dir[2]], -.4 * Math.min(2.2, car.kb || 1)));   // recoil: little cars really feel it
      if (Math.random() < .35) smoke(from, dir, 1);
      W.shells.push({ kind: 'case', p: from.slice(), v: v3.add(car.vel, qrot(car.q, [rnd(2, 4), rnd(3, 5), rnd(-1, 1)])), life: .8 });
    } else if (g.type === 'flamer') { // a cone of burning fuel: everything close in front catches fire
      flameJet(car, from, dir, true);
      send({ k: 'flame', car: car.id, d: dir.map(r1) });
    } else if (g.type === 'rail') { // a straight line through everything, as far as it goes
      const end = v3.add(from, v3.mul(d, G0.range)), hits = [];
      for (const c of G.cars) {
        if (c === car || !c.alive || c.finished) continue;
        const v = v3.sub(c.pos, from), along = v3.dot(v, d); if (along < 0 || along > G0.range) continue;
        if (v3.len(v3.sub(v, v3.mul(d, along))) < 1.9 * (c.size || 1)) hits.push(c);
      }
      for (const c of hits) hit(c, { d: 48, v: v3.add(v3.mul(d, 18), [0, 7, 0]), spin: 3, daze: 1, why: 'RAILGUNNED', by: car.id });
      railFx(from, d, Math.min(G0.range, 220)); send({ k: 'railfx', a: from.map(r1), d: d.map(v => +v.toFixed(3)) });
      car.vel = v3.add(car.vel, v3.mul(d, -6 * Math.min(2, car.kb || 1)));
    } else if (g.type === 'strike') { // a jet in along the road, dropping five bombs on it
      const inf = G.world.track.info(at[0], at[2]), T = G.world.track, tg = [];
      const p0 = inf && inf.p ? inf.p : null, sg = p0 ? Math.sign(p0.tx * dir[0] + p0.tz * dir[2]) || 1 : 1;
      for (let k = 0; k < 5; k++) {
        if (p0 && T.sampleAt) { const q = T.sampleAt(p0.s + sg * (k - 1) * 11), lat = (k % 2 ? 1 : -1) * q.w * .35; tg.push([q.x + q.tz * lat, T.height(q.x + q.tz * lat, q.z - q.tx * lat), q.z - q.tx * lat]); }
        else tg.push([at[0] + dir[0] * (k - 1) * 11, at[1], at[2] + dir[2] * (k - 1) * 11]);
      }
      const a0 = tg[0], a1 = tg[4], hd = v3.norm([a1[0] - a0[0], 0, a1[2] - a0[2]]);
      shell({ kind: 'jet', p: [a0[0] - hd[0] * 160, Math.max(a0[1], a1[1]) + 38, a0[2] - hd[2] * 160], v: [hd[0] * 95, 0, hd[2] * 95], by: car.id, real: true, tg });
      if (car.human) feed('✈ Airstrike inbound!');
    } else if (g.type === 'nuke') {
      const hz = [at[0] - from[0], 0, at[2] - from[2]], hd = Math.hypot(hz[0], hz[2]) || 1, T = Math.max(.8, hd / 30);
      shell({ kind: 'nuke', p: from, v: [hz[0] / T, (at[1] - from[1] + .5 * 20 * T * T) / T, hz[2] / T], by: car.id, real: true });
    } else if (g.type === 'harpoon') {
      const r = ray(o, d, G0.range, car);
      if (r.car) {
        car.tether = { id: r.car.id, t: 1.4 };
        W.ropes.push({ a: car.id, b: r.car.id, life: 1.4 }); send({ k: 'rope', a: car.id, b: r.car.id });
        const n = v3.norm(v3.sub(car.pos, r.car.pos));
        hit(r.car, { d: 12, v: [n[0] * 15, 4, n[2] * 15], daze: .9, why: 'HARPOONED', by: car.id });
      } else { W.ropes.push({ a: car.id, bp: r.point, life: .4 }); send({ k: 'rope', a: car.id, bp: r.point.map(r1) }); }
    }
    if (g.ammo <= 0) { car.gun = null; if (car.human) feed(`${gunIcon(g.type, 'sm')} Out of ammo!`); }
    return true;
  }
  const r1 = v => Math.round(v * 10) / 10;
  const BSPEED = { pistol: 240, magnum: 260, sniper: 480, shotgun: 200, taser: 120, cryo: 130, minigun: 320 };
  function bullet(a, b, type, onHit, net = true) {
    const T = v3.len(v3.sub(b, a)) / BSPEED[type];
    W.bullets.push({ a, b, t: 0, T, type, onHit });
    if (net) send({ k: 'bullet', a: a.map(r1), b: b.map(r1), type });   // (the .50 cal only sends every third round: enough to see, less to send)
  }
  // the .50 cal sits on a pintle mount on the roof
  // ---- heavy weapons sit on a turret mount bolted to the car. Where it goes depends on the car: on a proper flat roof if it
  // has one, otherwise on the rear deck (low supercars, the buggy behind its seats), and it's sized to fit the car
  const MOUNTS = {};
  function mountOf(st) {
    if (MOUNTS[st]) return MOUNTS[st];
    const M = MODELS[st] || MODELS[0], cab = M.cabin; let z, y, w, roof = false;
    if (cab && M.roof >= .55 && M.cw >= .84) { const zs = cab.filter(r => r[1] !== null).map(r => r[0]); z = (zs[0] + zs[zs.length - 1]) / 2 - .1; y = M.roof + .02; w = M.cw; roof = true; }
    else { const z0 = M.body[0][0], z1 = cab ? cab[0][0] : M.deck + 1; z = Math.max(z0 + .55, (z0 + z1) / 2 + .1); const b = keyAt(M.body, z); y = b[2] + (M.open ? .55 : .02); w = Math.min(b[3], .95); }
    return (MOUNTS[st] = { z, y, s: Math.max(.78, Math.min(1.08, w / .9)), roof, open: !!M.open });
  }
  // the car's local axes, and a world direction turned into the turret's yaw and pitch
  function mountAim(c, dir) {
    const rt = qrot(c.q, [1, 0, 0]), up = qrot(c.q, [0, 1, 0]), fw = qrot(c.q, [0, 0, 1]);
    const lx = v3.dot(dir, rt), ly = v3.dot(dir, up), lz = v3.dot(dir, fw);
    return [Math.atan2(lx, lz), Math.max(-.25, Math.min(.7, Math.atan2(ly, Math.hypot(lx, lz))))];
  }
  function mountFrame(c, yaw, pit) {
    const mo = mountOf(c.style || 0), k = c.size || carScale(c.style || 0);
    const base = M4.chain(M4.T(...c.pos), M4.fromQuat(c.q, 0, 0, 0), M4.S(k, k, k), M4.T(0, mo.y, mo.z), M4.S(mo.s, mo.s, mo.s));
    return { base, head: M4.chain(base, M4.T(0, .34, 0), M4.RY(yaw), M4.RX(-pit)), mo };
  }
  const MUZ = { minigun: 1.6, flamer: 1.25, rail: 1.8, strike: .5, nuke: .9 };
  function muzzle(c, dir) { const [yw, pt] = mountAim(c, dir), F = mountFrame(c, yw, pt), m = F.head, L = MUZ[c.gun ? c.gun.type : ''] || 1;
    return M4.xform(m, 0, .05, L).slice(0, 3); }
  // the railgun's shot: a white-hot core, a blue spiral wound round it, and a shock ring at the muzzle
  function railFx(from, d, len) {
    const end = v3.add(from, v3.mul(d, len)); tracer(from, end, '#7fe8ff', .22, .6); tracer(from, end, '#ffffff', .08, .4);
    const u = v3.norm(v3.cross(d, [0, 1, 0])), w = v3.cross(u, d);
    for (let k = 0; k < 70; k++) { const f = k / 70 * Math.min(len, 140), a = f * 1.1, P = v3.add(v3.add(from, v3.mul(d, f)), v3.add(v3.mul(u, Math.cos(a) * .55), v3.mul(w, Math.sin(a) * .55)));
      G.particles.push({ x: P[0], y: P[1], z: P[2], vx: u[0] * Math.cos(a) * 1.5, vy: rnd(-.3, .3), vz: u[2] * Math.cos(a) * 1.5, life: .9, max: .9, col: k % 3 ? '#5fd8ff' : '#e8fbff', s: .28, emis: 1, g: 0 }); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, v = v3.add(v3.mul(u, Math.cos(a) * 7), v3.mul(w, Math.sin(a) * 7)); G.particles.push({ x: from[0], y: from[1], z: from[2], vx: v[0], vy: v[1], vz: v[2], life: .35, max: .35, col: '#bff4ff', s: .4, emis: 1, g: 0, drag: 3 }); }
  }
  // a gout of burning fuel from the nozzle; only the shooter's machine (real) does the damage
  function flameJet(car, from, dir, real) {
    for (let k = 0; k < 8; k++) { const sp = rnd(18, 32), sd = v3.norm(v3.add(dir, [rnd(-.1, .1), rnd(-.05, .09), rnd(-.1, .1)]));
      G.particles.push({ x: from[0], y: from[1], z: from[2], vx: sd[0] * sp + car.vel[0], vy: sd[1] * sp + car.vel[1] + 1, vz: sd[2] * sp + car.vel[2], life: rnd(.55, .85), max: .85, col: k % 3 ? '#ff7418' : '#ffd27a', s: rnd(.7, 1.1), emis: 1, g: -1.5, fire: k % 4 ? 1 : 2, grow: 2.6, drag: 1.2 }); }
    if (Math.random() < .3) G.particles.push({ x: from[0] + dir[0] * 18, y: from[1] + 2, z: from[2] + dir[2] * 18, vx: dir[0] * 8, vy: 3, vz: dir[2] * 8, life: 1.2, max: 1.2, col: '#2e2f33', s: 1, g: -.6, grow: 2, a: .4 });
    if (!real) return;
    for (const c of G.cars) {
      if (c === car || !c.alive || c.finished) continue;
      const v = v3.sub(c.pos, from), l = v3.len(v); if (l > 26 || l < .5) continue;
      if (v3.dot(v, dir) / l < .86 - Math.min(.2, 2 / l)) continue;
      hit(c, { d: 2.4, fire: 4, why: 'ROASTED', by: car.id });
    }
  }
  // a jagged lightning bolt from a to b, made of short tracers
  // a lightning bolt from a to b: jagged in proportion to its length, a white-hot core inside a blue glow, a couple of
  // forks crackling off it and sparks where it lands. Sent as ONE message (it used to be one per segment, each with a gunshot sound)
  function zap(a, b, pts) {
    if (!pts) { const L = v3.len(v3.sub(b, a)), n = Math.max(5, Math.min(14, Math.round(L / 2.2))), j = Math.min(1.5, .1 * L + .25);
      pts = [a]; for (let k = 1; k < n; k++) { const f = k / n, e = j * (1 - Math.abs(2 * f - 1) * .5); pts.push(v3.add(v3.add(a, v3.mul(v3.sub(b, a), f)), [rnd(-e, e), rnd(-e, e) * .8, rnd(-e, e)])); }
      pts.push(b); send({ k: 'zap', p: pts.map(q => q.map(r1)) }); }
    const life = .3;
    for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k];
      W.tracers.push({ a: p, b: q, col: '#ffffff', w: .07, life }, { a: p, b: q, col: '#4fc3ff', w: .26, life, al: .35 }); }
    for (let f = 0; f < 2 && pts.length > 4; f++) { let p = pts[1 + Math.floor(Math.random() * (pts.length - 3))];   // forks
      for (let k = 0; k < 2; k++) { const q = v3.add(p, [rnd(-1.4, 1.4), rnd(-1.2, .6), rnd(-1.4, 1.4)]); W.tracers.push({ a: p, b: q, col: '#bfeaff', w: .05, life: life * .8 }); p = q; } }
    const e = pts[pts.length - 1];
    for (let k = 0; k < 10; k++) G.particles.push({ x: e[0], y: e[1], z: e[2], vx: rnd(-6, 6), vy: rnd(1, 7), vz: rnd(-6, 6), life: .3, max: .3, col: k % 2 ? '#bff4ff' : '#ffffff', s: .14, emis: 1, g: 14 });
    G.particles.push({ x: e[0], y: e[1], z: e[2], vx: 0, vy: 0, vz: 0, life: .15, max: .15, col: '#9fe7ff', s: 2.2, g: 0, emis: 1 });   // the flash where it strikes
  }
  function tracer(a, b, col, w, life) { W.tracers.push({ a, b, col, w, life }); send({ k: 'shot', a: a.map(r1), b: b.map(r1), col, w, life }); }
  const LIFE = { grenade: 1.7, rocket: 2.6, flare: 3, net: 3, sticky: 6, mortar: 6, bomblet: 3, mine: 30, oil: 25, smoke: 12, grav: 2.2, bowl: 6, jet: 5, abomb: 4, nuke: 5, case: .8 };
  const GRAV = { grenade: 20, rocket: 0, flare: 6, net: 10, sticky: 14, mortar: 26, bomblet: 22, mine: 20, oil: 20, smoke: 20, grav: 20, bowl: 24, jet: 0, abomb: 30, nuke: 20, case: 22 };
  function shell(s) { W.shells.push({ ...s, life: LIFE[s.kind] }); send({ k: 'shell', kind: s.kind, p: s.p.map(r1), v: s.v.map(r1), by: s.by, ay: s.aimY !== undefined ? r1(s.aimY) : undefined, tg: s.tg ? s.tg.map(q => q.map(r1)) : undefined }); }
  function smoke(p, d, n) { for (let k = 0; k < n; k++) G.particles.push({ x: p[0], y: p[1], z: p[2], vx: d[0] * 6 + rnd(-2, 2), vy: d[1] * 6 + rnd(0, 2), vz: d[2] * 6 + rnd(-2, 2), life: .8, max: .8, col: '#d8d8d8', s: .6, g: -1, grow: 2 }); }

  // the mini nuke: a white flash, a ground shockwave ring and a mushroom cloud
  function nukeFx(P) {
    SFX.nuke(); G.shake = Math.max(G.shake, Math.hypot(P[0] - G.eye[0], P[2] - G.eye[2]) < 150 ? 1.2 : .4);
    G.nukeFlash = 1; W.shells.push({ kind: 'ring', p: P.slice(), life: 1.4, max: 1.4 }, { kind: 'fireball', p: P.slice(), life: 1.3, max: 1.3 });
    G.particles.push({ x: P[0], y: P[1] + 2, z: P[2], vx: 0, vy: 0, vz: 0, life: .5, max: .5, col: '#ffffff', s: 26, g: 0, emis: 1 });
    for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; G.particles.push({ x: P[0], y: P[1] + .8, z: P[2], vx: Math.cos(a) * 34, vy: .5, vz: Math.sin(a) * 34, life: .9, max: .9, col: '#f2e6d0', s: 1.6, g: 0, grow: 2.5, a: .7, drag: 1.5 }); }
    for (let k = 0; k < 26; k++) { const a = Math.random() * Math.PI * 2, r = rnd(0, 2.5); G.particles.push({ x: P[0] + Math.cos(a) * r, y: P[1] + 1 + k * .9, z: P[2] + Math.sin(a) * r, vx: Math.cos(a) * .6, vy: rnd(5, 8), vz: Math.sin(a) * .6, life: 4, max: 4, col: k < 6 ? '#ff9a3a' : '#9a8c80', s: 2.2, g: -.2, grow: 2, a: .85, drag: .6, emis: k < 6 ? .8 : 0 }); }   // the stem
    for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2, r = rnd(4, 11); G.particles.push({ x: P[0] + Math.cos(a) * r * .3, y: P[1] + 24, z: P[2] + Math.sin(a) * r * .3, vx: Math.cos(a) * r * .9, vy: rnd(2, 5), vz: Math.sin(a) * r * .9, life: 4.5, max: 4.5, col: k % 3 ? '#b8a898' : '#ff8a3a', s: 3.2, g: -.1, grow: 2.2, a: .85, drag: .9, emis: k % 3 ? 0 : .7 }); }   // the cap
    boom(P[0], P[1], P[2], '#ffb02a', 60);
  }
  // something blew up at P (the shooter's machine decides the damage)
  function blast(P, R, power, push, by, why, real) {
    boom(P[0], P[1], P[2], '#ff8a1f', 40); SFX.boom(); G.shake = Math.max(G.shake, Math.hypot(P[0] - G.eye[0], P[2] - G.eye[2]) < 40 ? .5 : .15);
    if (!real) return;
    for (const c of G.cars) {
      if (!c.alive || c.finished) continue;
      const d = v3.sub(c.pos, P), l = v3.len(d);
      if (l > R) continue;
      const k = 1 - l / R, n = v3.norm([d[0], 0, d[2]]);
      hit(c, { d: power * k + 5, v: [n[0] * push * k, 7 + push * .55 * k, n[2] * push * k], spin: 2.5 * k, daze: .6, why, by });
    }
  }

  // ---- a physics step for a car we drive. inp: { aim, fire, o, d, aimPt } ----
  function step(car, inp, t, dt) {
    car.gunCd = Math.max(0, (car.gunCd || 0) - dt);
    car.flashT = Math.max(0, (car.flashT || 0) - dt);
    car.koT = Math.max(0, (car.koT || 0) - dt); car.cokoT = Math.max(0, (car.cokoT || 0) - dt);
    car.aimHold = Math.max(0, (car.aimHold || 0) - dt);
    car.stunT = Math.max(0, (car.stunT || 0) - dt); car.netT = Math.max(0, (car.netT || 0) - dt);
    car.frzT = Math.max(0, (car.frzT || 0) - dt); car.splatT = Math.max(0, (car.splatT || 0) - dt);
    if (!car.alive || car.finished) { car.aiming = false; return; }
    if (car.fireT > 0) { car.fireT -= dt; damage(car, 11 * dt, 'BURNT TO A CRISP'); }
    car.dazeT = Math.max(0, car.dazeT - dt); car.coatT = Math.max(0, car.coatT - dt);
    if (car.tether) {
      const tc = G.cars[car.tether.id];
      car.tether.t -= dt;
      if (!tc || !tc.alive || car.tether.t <= 0) car.tether = null;
      else { const d = v3.sub(tc.pos, car.pos), l = v3.len(d) || 1; if (l > 4) car.vel = v3.add(car.vel, v3.mul(d, 30 * dt / l)); }
    }
    car.aiming = !!(car.gun && car.cokoT <= 0 && (inp.aim || car.aimHold > 0));
    if (inp.aimPt) car.aimPt = inp.aimPt;
    if (inp.fire && inp.d) fire(car, inp.o, inp.d);
  }

  // ---- per frame: projectiles, ropes, debris, effects ----
  function frame(dt) {
    for (const b of W.bullets) {
      b.t += dt;
      if (b.t >= b.T && !b.done) { b.done = true; if (b.onHit) b.onHit(); else { const P = b.b; for (let k = 0; k < 3; k++) G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), life: .25, max: .25, col: '#ffcf5a', s: .12, emis: 1 }); } }
    }
    W.bullets = W.bullets.filter(b => b.t < b.T + .06);
    for (const tr of W.tracers) tr.life -= dt;
    W.tracers = W.tracers.filter(t => t.life > 0);
    for (const r of W.ropes) r.life -= dt;
    W.ropes = W.ropes.filter(r => r.life > 0);
    for (const s of W.shells) {
      s.life -= dt;
      if (s.stuck) { // a sticky bomb riding on a car (or sat on the road)
        const c = G.cars[s.stuck.id];
        if (c && c.alive) s.p = v3.add(c.pos, qrot(c.q, s.stuck.off));
        if ((G.clock * (s.life < 1 ? 12 : 4) | 0) % 2 && !s.beep) { s.beep = true; if (c === G.follow || (c && c.human)) SFX.tick(); } else if (!((G.clock * (s.life < 1 ? 12 : 4) | 0) % 2)) s.beep = false;
        if (s.life <= 0) { s.dead = true; blast(s.p, 7, 38, 20, s.by, 'STICKY BOMBED', s.real); }
        continue;
      }
      if (s.kind === 'oil') { // lands, spreads into a slick; every machine slides its own cars about in it
        const gy = G.world.groundAt(s.p[0], s.p[2]);
        if (!s.rest) { s.v[1] -= 20 * dt; s.p = v3.add(s.p, v3.mul(s.v, dt)); if (isFinite(gy) && s.p[1] < gy + .08 && s.p[1] > gy - 2) { s.p[1] = gy + .06; s.rest = true; s.spread = 0; } }
        else { s.spread = Math.min(1, s.spread + dt * 2);
          for (const c of G.cars) if (c.local && c.alive && !c.finished && !(c.id === s.by && s.life > 22) && Math.hypot(c.x - s.p[0], c.z - s.p[2]) < 4.2 * s.spread && Math.abs(c.y - s.p[1]) < 2.5) { c.coat = 'oil'; c.coatT = 2.2; } }
        if (s.life <= 0 || s.p[1] < G.world.track.minY - 40) s.dead = true;
        continue;
      }
      if (s.kind === 'smoke' && s.cloud) { // a cloud sitting on the road: blinds whoever's inside it
        s.cloud -= dt; if (s.cloud <= 0) { s.dead = true; continue; }
        for (const c of G.cars) if (c.local && c.alive && !c.finished && Math.hypot(c.x - s.p[0], c.z - s.p[2]) < 10 && Math.abs(c.y - s.p[1]) < 6) { c.splatT = Math.max(c.splatT || 0, .5); if (!c.human) c.dazeT = Math.max(c.dazeT || 0, .4); }
        continue;
      }
      if (s.kind === 'ring' || s.kind === 'fireball') { if (s.life <= 0) s.dead = true; continue; }
      if (s.kind === 'case') { s.v[1] -= 22 * dt; s.p = v3.add(s.p, v3.mul(s.v, dt)); s.spin = (s.spin || 0) + dt * 20; if (s.life <= 0) s.dead = true; continue; }
      if (s.kind === 'jet') { // flies straight along the road; lets a bomb go over each target
        s.p = v3.add(s.p, v3.mul(s.v, dt)); s.dropped = s.dropped || 0;
        if (!s.roar && Math.hypot(s.p[0] - G.eye[0], s.p[2] - G.eye[2]) < 220) { s.roar = true; SFX.jet(); }
        const tg = s.tg || [];
        while (s.dropped < tg.length) { const q = tg[s.dropped], hv = Math.hypot(s.v[0], s.v[2]) || 1, ahead = ((q[0] - s.p[0]) * s.v[0] + (q[2] - s.p[2]) * s.v[2]) / hv;
          if (ahead > 0) break; s.dropped++; W.shells.push({ kind: 'abomb', p: [q[0], s.p[1] - 1.5, q[2]], v: [s.v[0] * .02, -6, s.v[2] * .02], by: s.by, real: s.real, life: LIFE.abomb, tgY: q[1] }); }
        if (Math.random() < .8) G.particles.push({ x: s.p[0] - s.v[0] * .03, y: s.p[1], z: s.p[2] - s.v[2] * .03, vx: 0, vy: 0, vz: 0, life: 1.4, max: 1.4, col: '#e8ecf2', s: .5, g: 0, grow: 3, a: .5 });
        if (s.life <= 0) s.dead = true;
        continue;
      }
      if (s.kind === 'abomb') { s.v[1] -= 30 * dt; if (Math.random() < .7) G.particles.push({ x: s.p[0], y: s.p[1] + 1, z: s.p[2], vx: 0, vy: 0, vz: 0, life: .8, max: .8, col: '#c9ccd2', s: .45, g: 0, grow: 2, a: .5 }); s.p = v3.add(s.p, v3.mul(s.v, dt)); const gy = G.world.groundAt(s.p[0], s.p[2]);
        if ((isFinite(gy) && s.p[1] < gy + .3 && s.p[1] > gy - 4) || (s.tgY !== undefined && s.p[1] < s.tgY - 6) || s.life <= 0) { s.dead = true; blast(s.p, 10, 46, 26, s.by, 'CARPET BOMBED', s.real); }
        continue; }
      if (s.kind === 'bowl') { // rolls along the ground, bouncing, and bowls over cars (once each)
        s.v[1] -= 24 * dt; s.p = v3.add(s.p, v3.mul(s.v, dt)); s.spin = (s.spin || 0) + Math.hypot(s.v[0], s.v[2]) * dt / 1.4;
        const gy = G.world.groundAt(s.p[0], s.p[2]);
        if (isFinite(gy) && s.p[1] < gy + 1.4 && s.p[1] > gy - 2) { s.p[1] = gy + 1.4; if (s.v[1] < 0) s.v[1] = Math.abs(s.v[1]) > 4 ? -s.v[1] * .3 : 0; s.v[0] *= 1 - dt * .15; s.v[2] *= 1 - dt * .15; }
        const n = v3.norm([s.v[0], 0, s.v[2]]); s.hitIds = s.hitIds || [];
        for (const c of G.cars) if (c.alive && !c.finished && c.id !== s.by && !s.hitIds.includes(c.id) && v3.len(v3.sub(c.pos, s.p)) < 3) {
          s.hitIds.push(c.id); SFX.crash(.6);
          if (s.real) hit(c, { d: 16, v: [n[0] * 20, 9, n[2] * 20], spin: 3, daze: .6, why: 'BOWLED OVER', by: s.by });
        }
        if (s.life <= 0 || s.p[1] < G.world.track.minY - 40) s.dead = true;
        continue;
      }
      if (s.kind === 'mine') { // settles on the road, arms, waits
        const gy = G.world.groundAt(s.p[0], s.p[2]);
        if (!s.rest) { s.v[1] -= 20 * dt; s.p = v3.add(s.p, v3.mul(s.v, dt)); if (isFinite(gy) && s.p[1] < gy + .15 && s.p[1] > gy - 2) { s.p[1] = gy + .15; s.rest = true; s.armT = 1; } }
        else s.armT -= dt;
        if (s.rest && s.armT <= 0) for (const c of G.cars) {
          if (!c.alive || c.finished || (c.id === s.by && s.life > 26)) continue;
          if (Math.hypot(c.x - s.p[0], c.z - s.p[2]) < 2.8 && Math.abs(c.y - s.p[1]) < 2.5) { s.dead = true; blast(s.p, 6, 30, 20, s.by, 'MINED', s.real); break; }
        }
        if (s.life <= 0 || s.p[1] < G.world.track.minY - 40) s.dead = true;
        continue;
      }
      s.v[1] -= GRAV[s.kind] * dt;
      s.p = v3.add(s.p, v3.mul(s.v, dt));
      if (s.kind === 'flare') { G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: rnd(-.4, .4), vy: .6, vz: rnd(-.4, .4), life: .7, max: .7, col: '#ff9a7a', s: .5, g: -1, grow: 1.6 }); G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: 0, vz: 0, life: .1, max: .1, col: '#ff3b2f', s: .45, emis: 1 }); }
      if (s.kind === 'flare' || s.kind === 'net' || s.kind === 'sticky') {
        let hitCar = null;
        for (const c of G.cars) if (c.alive && !c.finished && c.id !== s.by && touches(c, s.p, s.kind === 'net' ? 1.6 : 1.1)) hitCar = c;
        const gy2 = G.world.groundAt(s.p[0], s.p[2]), ground = isFinite(gy2) && s.p[1] < gy2 + .2 && s.p[1] > gy2 - 3;
        if (hitCar) {
          if (s.kind === 'sticky') { s.stuck = { id: hitCar.id, off: qrot(qconj(hitCar.q), v3.sub(s.p, hitCar.pos)) }; s.life = 3; SFX.tick(); continue; }
          s.dead = true;
          if (s.real) hit(hitCar, s.kind === 'flare' ? { d: 8, fire: 5, daze: .4, why: 'FLARED', by: s.by } : { d: 4, net: 3.5, why: 'NETTED', by: s.by });
          if (s.kind === 'flare') boom(s.p[0], s.p[1], s.p[2], '#ff5a14', 12); else puff(...s.p);
          continue;
        }
        if (ground) { if (s.kind === 'sticky') { s.stuck = { id: -1 }; s.p[1] = gy2 + .2; s.life = 3; } else { s.dead = true; puff(...s.p); } continue; }
        if (s.life <= 0 || s.p[1] < G.world.track.minY - 40) s.dead = true;
        continue;
      }
      if (s.kind === 'mortar') {
        G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: .3, vz: 0, life: .5, max: .5, col: '#bdbdbd', s: .4, g: -1, grow: 1.5 });
        const gy0 = G.world.groundAt(s.p[0], s.p[2]), above = s.p[1] - (isFinite(gy0) ? gy0 : (s.aimY ?? s.p[1] - 20));
        if (s.v[1] < 0 && (above < 11 || s.life < 2.5)) { // burst into bomblets
          s.dead = true; boom(s.p[0], s.p[1], s.p[2], '#ffd23a', 10); SFX.pistol();
          for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + rnd(0, 1), sp = rnd(4, 9); W.shells.push({ kind: 'bomblet', p: s.p.slice(), v: [s.v[0] * .5 + Math.cos(a) * sp, s.v[1] * .3, s.v[2] * .5 + Math.sin(a) * sp], by: s.by, real: s.real, life: LIFE.bomblet }); }
          continue;
        }
        if (s.life <= 0 || s.p[1] < G.world.track.minY - 40) s.dead = true;
        continue;
      }
      if (s.kind === 'nuke' && Math.random() < .5) G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: .2, vz: 0, life: .5, max: .5, col: '#d8dde2', s: .4, g: -1, grow: 1.5 });
      if (s.kind === 'rocket') {
        G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: rnd(-.5, .5), vy: .5, vz: rnd(-.5, .5), life: .6, max: .6, col: '#d0d0d0', s: .6, g: -1, grow: 1.8 });
        G.particles.push({ x: s.p[0], y: s.p[1], z: s.p[2], vx: 0, vy: 0, vz: 0, life: .08, max: .08, col: '#ffb02a', s: .5, emis: 1 });
      }
      let boomIt = s.life <= 0;
      const gy = G.world.groundAt(s.p[0], s.p[2]);
      if (isFinite(gy) && s.p[1] < gy + .25 && s.p[1] > gy - 3) {
        if (s.kind === 'grenade') { s.p[1] = gy + .25; s.v = [s.v[0] * .55, Math.abs(s.v[1]) * .45, s.v[2] * .55]; if (Math.abs(s.v[1]) > 2) SFX.tick(); }
        else if (s.kind === 'smoke') { s.p[1] = gy + .25; s.v = [s.v[0] * .4, Math.abs(s.v[1]) * .3, s.v[2] * .4]; if (Math.abs(s.v[1]) < 1.5) boomIt = true; }
        else if (s.kind === 'mortar') {}
        else boomIt = true;
      }
      for (const c of G.cars) if (c.alive && !c.finished && c.id !== s.by && touches(c, s.p, s.kind === 'grenade' || s.kind === 'bomblet' || s.kind === 'grav' ? 1.6 : .4)) boomIt = true;
      if (s.p[1] < G.world.track.minY - 40) { s.dead = true; continue; }
      if (boomIt && s.kind === 'smoke') { s.cloud = 7; s.p[1] = (isFinite(gy) ? gy : s.p[1]) + .3; SFX.grenade(); continue; }
      if (boomIt && s.kind === 'nuke') { s.dead = true; nukeFx(s.p); if (s.real) blast(s.p, 24, 75, 42, s.by, 'NUKED', true); else blast(s.p, 24, 0, 0, s.by, '', false); continue; }
      if (boomIt && s.kind === 'grav') { // gravity off: everything nearby floats up and spins
        s.dead = true; SFX.shock();
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; G.particles.push({ x: s.p[0] + Math.cos(a) * 2, y: s.p[1], z: s.p[2] + Math.sin(a) * 2, vx: Math.cos(a) * 14, vy: rnd(4, 10), vz: Math.sin(a) * 14, life: .8, max: .8, col: '#c58aff', s: .4, emis: 1, g: -2 }); }
        if (s.real) for (const c of G.cars) { if (!c.alive || c.finished) continue; const l = v3.len(v3.sub(c.pos, s.p)); if (l > 13) continue;
          hit(c, { d: 8, v: [0, 15 + (13 - l) * .6, 0], spin: 2.5, why: 'ANTI-GRAVITIED', by: s.by }); }
        continue;
      }
      if (boomIt) {
        s.dead = true;
        if (s.kind === 'grenade') blast(s.p, 9, 36, 17, s.by, 'GRENADED', s.real);
        else if (s.kind === 'bomblet') blast(s.p, 6.5, 22, 13, s.by, 'MORTARED', s.real);
        else blast(s.p, 9, 42, 24, s.by, 'ROCKETED', s.real);
      }
    }
    W.shells = W.shells.filter(s => !s.dead);
    for (const d of W.debris) {
      d.v[1] -= 22 * dt; d.p = v3.add(d.p, v3.mul(d.v, dt)); d.r = v3.add(d.r, v3.mul(d.w, dt)); d.life -= dt;
      const g = G.world.groundAt(d.p[0], d.p[2]);
      const hh = d.wheel ? .45 : d.s[1] / 2;
      if (isFinite(g) && d.p[1] < g + hh && d.p[1] > g - 2) { d.p[1] = g + hh; const k = d.wheel ? .92 : .6; d.v = [d.v[0] * k, Math.abs(d.v[1]) * .35, d.v[2] * k]; if (!d.wheel) d.w = v3.mul(d.w, .6); }
    }
    W.debris = W.debris.filter(d => d.life > 0 && d.p[1] > G.world.track.minY - 60);
    const racing = G.phase === 'race' || G.phase === 'countdown' || G.phase === 'results';
    if (!racing) return;
    for (const c of G.cars) {
      if (!c.alive) continue;
      const r = c.hp / (c.maxHp || 100);
      // knocks leave dents (for every car, ours or from the network: worked out from the health dropping)
      if (c.lastHp !== undefined && c.lastHp - c.hp >= 5) {
        const D = c.dents || (c.dents = []), hd = c.hitDir; c.hitDir = null;
        let side = Math.random() < .5 ? 1 : -1, end = 0;
        if (hd) { const l = qrot(qconj(c.q), hd); if (Math.abs(l[2]) > Math.abs(l[0]) * 1.2) { end = l[2] < 0 ? 1 : -1; side = 0; } else side = l[0] < 0 ? 1 : -1; }
        else if (Math.random() < .35) { end = Math.random() < .6 ? 1 : -1; side = 0; }
        D.push({ side, end, u: Math.random(), v: Math.random(), r: rnd(-.5, .5), s: Math.min(1.5, .7 + (c.lastHp - c.hp) / 30) });
        if (D.length > 7) D.shift();
      }
      c.lastHp = c.hp;
      if (c.hp >= (c.maxHp || 100) * .99) c.dents = null;
      // a wheel starts working loose before it comes off
      if (r < .4 && c.wOff < 0 && c.looseW === undefined) c.looseW = Math.random() * 4 | 0;
      if (r > .5) c.looseW = undefined;
      if ((r < .5 || c.fireT > 0) && Math.random() < dt * (r < .25 || c.fireT > 0 ? 30 : 12)) {
        const p = v3.add(c.pos, qrot(c.q, [rnd(-.4, .4), .6, 1.2]));
        G.particles.push({ x: p[0], y: p[1], z: p[2], vx: rnd(-1, 1) - c.vel[0] * .15, vy: rnd(2, 4), vz: rnd(-1, 1) - c.vel[2] * .15, life: r < .25 ? 1.8 : 1.2, max: r < .25 ? 1.8 : 1.2, col: r < .25 ? '#2a2c31' : r < .38 ? '#6f747c' : '#d9dde2', s: r < .25 ? .8 : .6, g: -2, grow: r < .25 ? 3 : 2.2 });
      }
      if ((c.fireT > 0 || r < .2) && Math.random() < dt * 40) {
        const p = v3.add(c.pos, qrot(c.q, [rnd(-.8, .8), .5, rnd(-1.5, 1.8)]));
        // flames: they ride along with the car (mostly), flicker up off the bonnet and the wreck, and burn out into smoke
        G.particles.push({ x: p[0], y: p[1], z: p[2], vx: c.vel[0] * .9 + rnd(-.4, .4), vy: rnd(.5, 1.2), vz: c.vel[2] * .9 + rnd(-.4, .4), life: rnd(.35, .6), max: .6, col: '#ff7418', s: rnd(.55, .95) * (r < .12 || c.fireT > 0 ? 1.2 : 1), emis: 1, g: -.8, fire: 1 });
        if (Math.random() < .25) G.particles.push({ x: p[0], y: p[1] + 1.2, z: p[2], vx: c.vel[0] * .6 + rnd(-.5, .5), vy: rnd(1.5, 2.5), vz: c.vel[2] * .6 + rnd(-.5, .5), life: 1.4, max: 1.4, col: '#2a2b2f', s: .7, g: -.4, grow: 1.6, a: .45 });   // and a trail of black smoke
      }
      if (c.pop && speedOf(c) > 6) for (let i = 0; i < 4; i++) if (c.pop[i] && c.contact[i] && c.cpt && c.cpt[i] && Math.random() < dt * 30) {
        const p = c.cpt[i];
        G.particles.push({ x: p[0], y: p[1] + .1, z: p[2], vx: -c.vel[0] * .2 + rnd(-3, 3), vy: rnd(1, 4), vz: -c.vel[2] * .2 + rnd(-3, 3), life: .3, max: .3, col: '#ffcf5a', s: .14, emis: 1 });
      }
      if (c.coatT > 0 && c.coat && Math.random() < dt * 14) G.particles.push({ x: c.x, y: c.y - .4, z: c.z, vx: rnd(-1, 1), vy: rnd(0, 1), vz: rnd(-1, 1), life: .6, max: .6, col: { mud: '#4a2f1b', ice: '#e4f6ff', glue: '#e8a91c', sand: '#d9b26a', oil: '#15161a' }[c.coat] || '#888', s: .3 });
      c.lean += ((c.aiming ? 1 : 0) - c.lean) * Math.min(1, dt * 9);   // the co-driver leans out to aim, and back in
      if (c.remote) { c.koT = Math.max(0, (c.koT || 0) - dt); c.flashT = Math.max(0, (c.flashT || 0) - dt); }
    }
    flush();
  }

  // events from the other machines
  function onEvent(e) {
    if (!e || typeof e !== 'object') return;
    const arr3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
    switch (e.k) {
      case 'hit': { const c = G.cars[e.car]; if (c && c.local && e.h && typeof e.h === 'object') applyHit(c, e.h); break; }
      case 'shell':
        if (arr3(e.p) && arr3(e.v) && LIFE[e.kind]) { W.shells.push({ kind: e.kind, p: e.p, v: e.v, life: LIFE[e.kind], real: false, by: typeof e.by === 'number' ? e.by : -1, tg: Array.isArray(e.tg) ? e.tg.filter(arr3).slice(0, 6) : undefined }); (SFX[e.kind === 'rocket' ? 'rpg' : e.kind] || SFX.grenade)(); if (e.kind === 'mortar' && W.shells.length) W.shells[W.shells.length - 1].aimY = Number.isFinite(e.ay) ? e.ay : undefined; }
        break;
      case 'bullet':
        if (arr3(e.a) && arr3(e.b) && BSPEED[e.type]) { W.bullets.push({ a: e.a, b: e.b, t: 0, T: v3.len(v3.sub(e.b, e.a)) / BSPEED[e.type], type: e.type }); if (G.eye && Math.hypot(e.a[0] - G.eye[0], e.a[2] - G.eye[2]) < 90) (SFX[e.type] || SFX.pistol)(); }
        break;
      case 'boom': if (arr3(e.p)) { boom(e.p[0], e.p[1], e.p[2], '#ff8a1f', 30); SFX.boom(); } break;
      case 'shot':
        if (arr3(e.a) && arr3(e.b)) { W.tracers.push({ a: e.a, b: e.b, col: String(e.col || '#fff').slice(0, 9), w: Math.min(.2, +e.w || .07), life: Math.min(.5, +e.life || .1) }); if (Math.hypot(e.a[0] - G.eye[0], e.a[2] - G.eye[2]) < 90) SFX.pistol(); }
        break;
      case 'zap': if (Array.isArray(e.p) && e.p.length >= 2 && e.p.length <= 20 && e.p.every(arr3)) { zap(null, null, e.p); if (G.eye && Math.hypot(e.p[0][0] - G.eye[0], e.p[0][2] - G.eye[2]) < 90) SFX.zap(); } break;
      case 'railfx': if (arr3(e.a) && arr3(e.d)) railFx(e.a, v3.norm(e.d), 220); break;
      case 'flame': { const c = G.cars[e.car]; if (c && c.alive && arr3(e.d)) { flameJet(c, gunPos(c), e.d, false); c.flashT = .1; if (Math.hypot(c.x - G.eye[0], c.z - G.eye[2]) < 90 && Math.random() < .3) SFX.flamer(); } break; }
      case 'rope': if (G.cars[e.a]) W.ropes.push(arr3(e.bp) ? { a: e.a, bp: e.bp, life: .4 } : { a: e.a, b: e.b, life: 1.4 }); break;
    }
  }

  // ---- AI: lean out, aim at a wheel or a head, and fire ----
  function ai(car, t, dt) {
    const out = { aim: false, fire: false };
    const a = car.ai, g = car.gun;
    if (!a || !g || !car.alive || car.finished || G.phase !== 'race' || G.raceT < 2 || car.cokoT > 0 || car.koT > 0) return out;   // no shots in the first couple of seconds
    const range = g.type === 'mines' || g.type === 'oil' ? 30 : g.type === 'emp' ? 24 : g.type === 'flamer' ? 20 : g.type === 'nuke' ? 90 : Math.min(GUNS[g.type].range, g.type === 'sniper' ? 160 : g.type === 'shotgun' || g.type === 'taser' || g.type === 'shock' ? 28 : 70), behind = g.type === 'mines' || g.type === 'oil';
    a.shootT = (a.shootT ?? rnd(2, 5)) - dt;
    if (GUNS[g.type].auto && a.burst > 0 && a.btg && a.btg.alive) { // holding the trigger down on the same car
      a.burst -= dt; const from = gunPos(car), P = v3.add(a.btg.pos, v3.add(v3.mul(a.btg.vel, .15), [rnd(-.6, .6), .3, rnd(-.6, .6)]));
      out.aim = true; out.fire = true; out.o = from; out.d = v3.norm(v3.sub(P, from)); out.aimPt = P; return out;
    }
    const fw = qrot(car.q, [0, 0, 1]);
    let tg = null, bd = range;
    for (const c of G.cars) {
      if (c === car || !c.alive || c.finished) continue;
      const d = v3.sub(c.pos, car.pos), l = v3.len(d);
      const cs = (d[0] * fw[0] + d[2] * fw[2]) / (Math.hypot(d[0], d[2]) || 1);
      if (l < bd && l > (g.type === 'nuke' ? 34 : g.type === 'strike' ? 20 : 4) && (behind ? cs < -.7 : cs > .7)) { bd = l; tg = c; }
    }
    if (!tg) { a.shootT = Math.max(a.shootT, .4); return out; }
    if (a.shootT < .6) { out.aim = true; out.aimPt = tg.pos; }
    if (a.shootT <= 0) {
      a.shootT = rnd(2.2, 5.5) / a.caution;
      const u = Math.random(), from = gunPos(car);
      let P;   // a wheel, a head, or just the car
      if (u < .4) { const wh = WHEELS[Math.random() * 4 | 0]; P = v3.add(tg.pos, qrot(tg.q, [wh[0], wh[1] - .1, wh[2]])); }
      else if (u < .6) P = v3.add(tg.pos, qrot(tg.q, crewHeads(tg)[0]));
      else P = v3.add(tg.pos, [0, .3, 0]);
      const dist = v3.len(v3.sub(P, from)), lead = g.type === 'rail' ? 0 : g.type === 'nuke' ? Math.max(.8, dist / 30) : g.type === 'mortar' ? Math.max(1.3, dist / 38 + .9) : dist / ({ rpg: 70, grenade: 34, smoke: 34, gravity: 34, bowl: 45, flare: 55, net: 42, sticky: 46 }[g.type] || BSPEED[g.type] || 300);
      P = v3.add(P, v3.mul(tg.vel, lead));
      const err = bd * (g.type === 'sniper' ? .006 : .02) * (1.6 - a.caution);
      P = v3.add(P, [rnd(-err, err), rnd(-err, err), rnd(-err, err)]);
      out.fire = true; out.o = from; out.d = v3.norm(v3.sub(P, from)); out.aimPt = P;
      if (GUNS[g.type].auto) { a.burst = rnd(1.2, 2.2); a.btg = tg; }
    }
    return out;
  }

  // ---- drawing ----
  function draw() {
    for (const tr of W.tracers) {
      const d = v3.sub(tr.b, tr.a), l = v3.len(d), m = v3.mul(v3.add(tr.a, tr.b), .5);
      GL.draw('box', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(tr.w, tr.w, l)), tr.col, tr.al || .9, 1, 0, false);
    }
    for (const b of W.bullets) {
      const f = Math.min(1, b.t / b.T), d = v3.sub(b.b, b.a), l = v3.len(d), P = v3.add(b.a, v3.mul(d, f));
      const tail = Math.min(b.type === 'sniper' ? 9 : 4, l * f), Q = v3.sub(P, v3.mul(d, tail / (l || 1))), m = v3.mul(v3.add(P, Q), .5);
      const R = M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))));
      const col = b.type === 'cryo' ? '#bfefff' : b.type === 'taser' ? '#9fe7ff' : b.type === 'sniper' ? '#ffffff' : b.type === 'minigun' ? '#ff9a3a' : '#ffe08a';
      GL.draw('box', M4.mul(R, M4.S(b.type === 'minigun' ? .14 : .07, b.type === 'minigun' ? .14 : .07, b.type === 'minigun' ? Math.min(7, l * f) : tail)), col, b.type === 'minigun' ? .85 : .55, 1, 0, false);
      GL.draw('sphere', M4.mul(M4.T(...P), M4.chain(M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.13, .13, .42))), b.type === 'taser' || b.type === 'cryo' ? '#bff4ff' : '#e8c068', 1, .7, 4, false);
      if (b.type === 'cryo') GL.draw('sphere', M4.TRS(...P, 0, .7, .7, .7), '#9fe7ff', .45, 1, 0, false);
    }
    for (const s of W.shells) {
      if (s.kind === 'flare') { GL.draw('sphere', M4.TRS(...s.p, 0, .5, .5, .5), '#ff3b2f', 1, 1, 0, false); continue; }
      if (s.kind === 'net') {
        const R = M4.chain(M4.T(...s.p), M4.RY(G.clock * 6), M4.RX(.3));
        for (let k = -2; k <= 2; k++) { GL.draw('box', M4.mul(R, M4.TRS(k * .55, 0, 0, 0, .06, .06, 2.4)), '#d9c9a0', 1, 0, 0, false); GL.draw('box', M4.mul(R, M4.TRS(0, 0, k * .55, 0, 2.4, .06, .06)), '#d9c9a0', 1, 0, 0, false); }
        continue;
      }
      if (s.kind === 'sticky') {
        GL.draw('sphere', M4.TRS(...s.p, 0, .7, .5, .7), '#2a2d33', 1, 0, 4);
        GL.draw('sphere', M4.TRS(s.p[0], s.p[1] + .3, s.p[2], 0, .22, .22, .22), '#ff3b2f', 1, (G.clock * (s.life < 1 && s.stuck ? 12 : 4) | 0) % 2 ? 1 : .1, 0);
        continue;
      }
      if (s.kind === 'mine') {
        const on = s.rest && s.armT <= 0 && (G.clock * 3 | 0) % 2;
        GL.draw('cyl', M4.TRS(s.p[0], s.p[1], s.p[2], 0, 1.1, .25, 1.1), '#2a2d33', 1, 0, 4);
        GL.draw('sphere', M4.TRS(s.p[0], s.p[1] + .1, s.p[2], 0, .8, .35, .8), '#4a4f59', 1, 0, 4);
        GL.draw('sphere', M4.TRS(s.p[0], s.p[1] + .3, s.p[2], 0, .22, .22, .22), on ? '#ff3b2f' : '#5a1a1a', 1, on ? 1 : 0, 0);
        continue;
      }
      if (s.kind === 'oil') {
        if (!s.rest) { GL.draw('cyl', M4.TRS(...s.p, G.clock * 5, .5, .7, .5), '#2a2d33', 1, 0, 4); continue; }
        const f = s.spread * Math.min(1, s.life / 2);
        GL.draw('cyl', M4.TRS(s.p[0], s.p[1], s.p[2], 0, 8.4 * f, .03, 7.6 * f), '#0d0e12', .92, 0, GL.MAT.GLOSS, false);
        for (let k = 0; k < 5; k++) GL.draw('cyl', M4.TRS(s.p[0] + Math.sin(k * 2.3) * 3 * f, s.p[1] + .01, s.p[2] + Math.cos(k * 1.9) * 3 * f, 0, 2.2 * f, .03, 1.8 * f), '#1b1630', .9, .05, GL.MAT.GLOSS, false);
        continue;
      }
      if (s.kind === 'smoke') {
        if (!s.cloud) { GL.draw('cyl', M4.TRS(...s.p, G.clock * 7, .35, .7, .35), '#5a6270', 1, 0, 4); continue; }
        const a = Math.min(1, (7 - s.cloud) * 2, s.cloud / 1.5);
        // a dome of chunky grey puffs rolling over each other (the game's faceted style, not a white blur). Puffs right by the
        // camera fade right down, so driving through it is a grey haze you can still see out of, never a flat white wall
        const E = G.eye || s.p, SC = ['#b3b9c3', '#c4c9d1', '#a2a9b4', '#bcc1ca'];
        for (let k = 0; k < 20; k++) { const ring = k < 9 ? 0 : k < 16 ? 1 : 2, an = k * 2.39996 + G.clock * (.25 + ring * .1) * (k % 2 ? 1 : -1), rr = [4.6, 2.7, .8][ring];
          const x = s.p[0] + Math.cos(an) * rr, y = s.p[1] + 1.2 + ring * 1.6 + Math.sin(G.clock * 1.3 + k) * .25, z = s.p[2] + Math.sin(an) * rr, r = (3.1 - ring * .3) * (1 + .12 * Math.sin(G.clock * .9 + k * 1.7));
          const dc = Math.hypot(x - E[0], y - E[1], z - E[2]), near = Math.max(.08, Math.min(1, (dc - r - .5) / 7));
          GL.draw('lowsphere', M4.TRS(x, y, z, k + G.clock * .15, r * 1.3, r, r * 1.3), SC[k % 4], .62 * a * near, 0, 0, false); }
        continue;
      }
      if (s.kind === 'case') { GL.draw('cyl', M4.chain(M4.T(...s.p), M4.RX(s.spin), M4.S(.08, .2, .08)), '#d9a441', 1, .2, GL.MAT.GLOSS, false); continue; }
      if (s.kind === 'jet') { // a grey fighter jet: swept wings, twin tails, the afterburner glowing; red markers where its bombs will land
        const R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(s.v[0], s.v[2])), M4.RZ(Math.sin(G.clock * 2) * .08)), J = (prim, m, col, e = 0, mat = 4) => GL.draw(prim, M4.mul(R, m), col, 1, e, mat);
        J('cyl', M4.chain(M4.RX(Math.PI / 2), M4.S(1.5, 10, 1.5)), '#7d8593');
        J('cone', M4.chain(M4.T(0, 0, 6.2), M4.RX(Math.PI / 2), M4.S(1.5, 2.6, 1.5)), '#6a7280');
        J('sphere', M4.TRS(0, .7, 2.8, 0, .75, .55, 1.9), '#1f2a3a', .15, GL.MAT.GLASS);
        for (const sg of [-1, 1]) { J('box', M4.chain(M4.T(sg * 2.6, -.1, -.6), M4.RY(sg * .55), M4.S(4.2, .18, 2.4)), '#737b88');   // swept wings
          J('box', M4.chain(M4.T(sg * 4.4, -.15, -1.9), M4.RY(sg * .2), M4.S(1, .14, 1.4)), '#e0b020', .05);
          J('box', M4.chain(M4.T(sg * .9, 1.3, -4), M4.RZ(sg * .35), M4.RX(-.4), M4.S(.16, 2.4, 1.7)), '#737b88');                 // twin tails
          J('box', M4.chain(M4.T(sg * 1.8, -.05, -4.3), M4.RY(sg * .4), M4.S(1.8, .14, 1.2)), '#737b88');
          J('cyl', M4.chain(M4.T(sg * 1.2, -.5, 1.5), M4.RX(Math.PI / 2), M4.S(.7, 3, .7)), '#5b6270'); }                          // intakes
        J('cyl', M4.chain(M4.T(0, 0, -5.2), M4.RX(Math.PI / 2), M4.S(1.2, .6, 1.2)), '#2a2d33');
        GL.draw('cone', M4.mul(R, M4.chain(M4.T(0, 0, -6.8), M4.RX(-Math.PI / 2), M4.S(.9, 2.6 + Math.random(), .9))), '#ffb02a', .9, 1, 0, false);
        GL.draw('cone', M4.mul(R, M4.chain(M4.T(0, 0, -6.2), M4.RX(-Math.PI / 2), M4.S(.5, 1.6, .5))), '#bfe8ff', 1, 1, 0, false);
        for (let k = s.dropped || 0; k < (s.tg || []).length; k++) { const q = s.tg[k], pu = .5 + .5 * Math.sin(G.clock * 10 + k), r = 5;
          for (let j = 0; j < 12; j++) { const an = j / 12 * 6.28; GL.draw('box', M4.chain(M4.T(q[0] + Math.cos(an) * r, q[1] + .15, q[2] + Math.sin(an) * r), M4.RY(-an), M4.S(.3, .08, 2.2)), '#ff2a2a', .8, .5 + pu * .5, 0, false); }
          GL.draw('cyl', M4.TRS(q[0], q[1] + .1, q[2], 0, r * 2, .04, r * 2), '#ff2a2a', .15 + pu * .15, .6, 0, false); }
        continue;
      }
      if (s.kind === 'ring') { const f = 1 - s.life / s.max, r = 4 + f * 48; for (let j = 0; j < 40; j++) { const an = j / 40 * 6.28; GL.draw('box', M4.chain(M4.T(s.p[0] + Math.cos(an) * r, s.p[1] + .6 + f * 1.5, s.p[2] + Math.sin(an) * r), M4.RY(-an), M4.S(1.6, 1.4 * (1 - f) + .3, r * .17)), '#fff0d8', .65 * (1 - f), .7, 0, false); } continue; }
      if (s.kind === 'fireball') { const f = 1 - s.life / s.max, r = 4 + f * 14; GL.draw('sphere', M4.TRS(s.p[0], s.p[1] + r * .5, s.p[2], 0, r * 2, r * 1.7, r * 2), f < .3 ? '#fff4c0' : '#ff8a2a', 1 - f * .8, 1, 0, false); continue; }
      if (s.kind === 'abomb' || s.kind === 'nuke') {
        const big = s.kind === 'nuke' ? 1.6 : 1, d = v3.norm(s.v), R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))));
        GL.draw('sphere', M4.mul(R, M4.S(.75 * big, 1.3 * big, .75 * big)), s.kind === 'nuke' ? '#e8c43a' : '#3d4a32', 1, 0, 4);
        for (let k = 0; k < 4; k++) GL.draw('box', M4.mul(R, M4.chain(M4.RY(k * Math.PI / 2), M4.TRS(.35 * big, -1.2 * big, 0, 0, .5 * big, .6 * big, .05))), '#2a2d33', 1, 0, 4);
        if (s.kind === 'nuke') { GL.draw('cyl', M4.mul(R, M4.TRS(0, .1, 0, 0, 1.25, .25, 1.25)), '#2a2d33', 1, 0, 4); GL.draw('sphere', M4.mul(R, M4.TRS(0, 1.3, 0, 0, .3, .3, .3)), '#ff3b2f', 1, (G.clock * 8 | 0) % 2, 0); }
        continue;
      }
      if (s.kind === 'grav') { GL.draw('sphere', M4.TRS(...s.p, 0, .7, .7, .7), '#2a2440', 1, 0, 4); GL.draw('sphere', M4.TRS(...s.p, 0, 1.1, 1.1, 1.1), '#c58aff', .4, 1, 0, false); continue; }
      if (s.kind === 'bowl') {
        const n = v3.norm([s.v[0], 0, s.v[2]]), R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(n[0], n[2])), M4.RX(s.spin || 0));
        GL.draw('sphere', M4.mul(R, M4.S(2.8, 2.8, 2.8)), '#1f3a8a', 1, .05, GL.MAT.GLOSS);
        for (const [hx, hy] of [[-.3, .3], [.3, .3], [0, .55]]) GL.draw('sphere', M4.mul(R, M4.TRS(hx, hy, 1.32, 0, .32, .32, .1)), '#0a0c14', 1, 0, 0);
        continue;
      }
      if (s.kind === 'bomblet') { GL.draw('sphere', M4.TRS(...s.p, 0, .45, .45, .45), '#2a2d33', 1, 0, 4); GL.draw('sphere', M4.TRS(s.p[0], s.p[1] + .2, s.p[2], 0, .2, .2, .2), '#ff3b2f', 1, (G.clock * 10 | 0) % 2 ? 1 : .1, 0); continue; }
      if (s.kind === 'mortar') {
        const d = v3.norm(s.v), R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))));
        GL.draw('cyl', M4.mul(R, M4.S(.45, 1, .45)), '#3a4a2e', 1, 0, 4); GL.draw('sphere', M4.mul(R, M4.TRS(0, .5, 0, 0, .45, .5, .45)), '#3a4a2e', 1, 0, 4);
        for (let k = 0; k < 4; k++) GL.draw('box', M4.mul(R, M4.chain(M4.RY(k * Math.PI / 2), M4.TRS(.25, -.5, 0, 0, .3, .4, .04))), '#8a8f98', 1, 0, 4);
        continue;
      }
      if (s.kind === 'grenade') GL.draw('sphere', M4.TRS(...s.p, 0, .55, .45, .55), '#4a6b3a', 1, (G.clock * 8 | 0) % 2 ? .6 : 0, 4);
      else {
        const d = v3.norm(s.v), R = M4.chain(M4.T(...s.p), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))));
        GL.draw('cyl', M4.mul(R, M4.S(.3, 1.2, .3)), '#4a6b3a', 1, 0, 4);
        GL.draw('cone', M4.mul(R, M4.TRS(0, .85, 0, 0, .34, .5, .34)), '#8a8f98', 1, 0, 4);
        GL.draw('sphere', M4.mul(R, M4.TRS(0, -.8, 0, 0, .45, .7, .45)), '#ffb02a', 1, 1, 0, false);
      }
    }
    for (const r of W.ropes) {
      const a = G.cars[r.a]; if (!a || !a.alive) continue;
      const A = gunPos(a), b = r.b !== undefined ? G.cars[r.b] : null, B = b ? b.pos : r.bp; if (!B) continue;
      const d = v3.sub(B, A), l = v3.len(d), m = v3.mul(v3.add(A, B), .5);
      GL.draw('box', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.08, .08, l)), '#d9c9a0', 1, 0, 0, false);
      GL.draw('cone', M4.chain(M4.T(...B), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2), M4.S(.4, .8, .4)), '#c9d1dc', 1, 0, 4);
    }
    for (const c of G.cars) { // nets draped over cars, sparks off stunned engines
      if (!c.alive) continue;
      if (c.gun && GUNS[c.gun.type] && GUNS[c.gun.type].heavy) drawMount(c);
      if (c.netT > 0) { const B = M4.chain(M4.T(...c.pos), M4.fromQuat(c.q, 0, 0, 0)); for (let k = -3; k <= 3; k++) { GL.draw('box', M4.mul(B, M4.TRS(k * .38, .95, 0, 0, .05, .05, 4.8)), '#c9b98f', 1, 0, 0, false); GL.draw('box', M4.mul(B, M4.TRS(0, .95, k * .7, 0, 2.5, .05, .05)), '#c9b98f', 1, 0, 0, false); } }
      if (c.frzT > 0) { // a block of ice round the car
        const B = M4.chain(M4.T(...c.pos), M4.fromQuat(c.q, 0, 0, 0)), f = Math.min(1, c.frzT * 2);
        GL.draw('box', M4.mul(B, M4.TRS(0, .35, 0, 0, 2.5 * f + .1, 1.7 * f, 5 * f)), '#bfe9ff', .38, .25, GL.MAT.GLOSS, false);
        for (let k = 0; k < 7; k++) GL.draw('cone', M4.mul(B, M4.chain(M4.T(Math.sin(k * 2.4) * 1.1, .9 + (k % 3) * .2, Math.cos(k * 1.7) * 2), M4.RZ(Math.sin(k) * .6), M4.S(.35 * f, .9 * f, .35 * f))), '#e8f8ff', .8, .3, 4, false);
        if (Math.random() < .3) G.particles.push({ x: c.x + rnd(-1, 1), y: c.y + 1, z: c.z + rnd(-2, 2), vx: 0, vy: -.5, vz: 0, life: .6, max: .6, col: '#e8f8ff', s: .15, emis: .5 });
      }
      if (c.splatT > 0) { // splats of paint on the bodywork
        const B = M4.chain(M4.T(...c.pos), M4.fromQuat(c.q, 0, 0, 0));
        for (let k = 0; k < 6; k++) GL.draw('sphere', M4.mul(B, M4.TRS(Math.sin(k * 2.1) * .7, .55 + (k % 2) * .25, Math.cos(k * 1.3) * 1.7, k, .9, .14, .7)), '#ff3bd4', 1, .1, 4);
      }
      if (c.stunT > 0 && Math.random() < .5) { const P = v3.add(c.pos, qrot(c.q, [rnd(-.8, .8), .6, rnd(1, 2)])); G.particles.push({ x: P[0], y: P[1], z: P[2], vx: rnd(-3, 3), vy: rnd(1, 3), vz: rnd(-3, 3), life: .2, max: .2, col: '#9fe7ff', s: .12, emis: 1 }); }
    }
    for (const d of W.debris) {
      const R = M4.chain(M4.T(...d.p), M4.RY(d.r[1]), M4.RX(d.r[0]), M4.RZ(d.r[2]));
      if (d.wheel) { GL.draw('cyl', M4.mul(R, M4.S(.9, .45, .9)), '#15171c', 1, 0, 4); GL.draw('cyl', M4.mul(R, M4.S(.6, .5, .6)), '#c4ccd8', 1, 0, 4); }
      else GL.draw('box', M4.mul(R, M4.S(...d.s)), d.col, 1, 0, 4);
    }
  }

  function boomNet(P) { boom(P[0], P[1], P[2], '#ff8a1f', 30); SFX.boom(); send({ k: 'boom', p: P.map(r1) }); }
  // the turret mount and whichever heavy weapon is on it
  function drawMount(c) {
    const type = c.gun.type, want = (c.aiming || c.aimHold > 0) && c.aimPt ? mountAim(c, v3.norm(v3.sub(c.aimPt, c.pos))) : [0, 0];
    c.mYaw = (c.mYaw || 0) + (want[0] - (c.mYaw || 0)) * .25; c.mPit = (c.mPit || 0) + (want[1] - (c.mPit || 0)) * .25;
    const { base, head, mo } = mountFrame(c, c.mYaw, c.mPit), Dk = (m, prim, col, e = 0, mat = 4) => GL.draw(prim, m, col, 1, e, mat);
    const yawM = M4.chain(base, M4.T(0, .16, 0), M4.RY(c.mYaw));
    const B = (x, y, z, sx, sy, sz, col, e, mat) => Dk(M4.mul(base, M4.TRS(x, y, z, 0, sx, sy, sz)), 'box', col, e, mat);
    const Y = (m2, prim, col, e, mat) => Dk(M4.mul(yawM, m2), prim, col, e, mat);
    const Hd = (m2, prim, col, e, mat) => Dk(M4.mul(head, m2), prim, col, e, mat);
    const cylZ = (x, y, z, r, len) => M4.chain(M4.T(x, y, z), M4.RX(Math.PI / 2), M4.S(r * 2, len, r * 2));
    const STEEL = '#4a505c', DARK = '#1c1e23', GUN = '#2b2e35', OLIVE = '#4b5a36', fl = c.flashT > 0;
    // the mount: a post (buggy) or rack rails (roof), a base ring with a hazard-striped collar, a turntable, and a yoke holding the gun on trunnions
    if (mo.open) { B(0, -.3, 0, .16, .6, .16, DARK); B(0, -.58, .25, .1, .1, .5, DARK); }
    if (mo.roof) for (const sx of [-1, 1]) { B(sx * .42, -.02, 0, .08, .06, 1.1, DARK); for (const sz of [-.45, .45]) B(sx * .42, -.04, sz, .14, .05, .14, STEEL); }
    Dk(M4.mul(base, M4.TRS(0, .04, 0, 0, 1, .08, 1)), 'cyl', DARK);
    for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; Dk(M4.mul(base, M4.chain(M4.T(Math.cos(an) * .46, .1, Math.sin(an) * .46), M4.RY(-an), M4.S(.06, .06, .19))), 'box', k % 2 ? '#e0b020' : '#15171c', .04); }
    Y(M4.TRS(0, 0, 0, 0, .84, .1, .84), 'cyl', STEEL);
    Y(M4.TRS(0, .06, -.32, 0, .6, .12, .14), 'box', GUN);
    for (const sx of [-1, 1]) { Y(M4.TRS(sx * .36, .17, 0, 0, .07, .34, .4), 'box', STEEL); Y(M4.chain(M4.T(sx * .405, .18, 0), M4.RZ(Math.PI / 2), M4.S(.15, .03, .15)), 'cyl', '#8a929e', 0, GL.MAT.GLOSS); }
    if (type === 'minigun') {
      c.spinA = (c.spinA || 0) + (c.spinV || 0) * .9; c.heat = Math.max(0, Math.min(1, (c.heat || 0) + ((c.spinV || 0) > .3 ? .012 : -.006)));
      c.spinV = Math.max(0, (c.spinV || 0) - .03);
      Hd(M4.TRS(0, 0, .02, 0, .4, .3, .64), 'box', GUN); Hd(M4.TRS(0, .17, .02, 0, .12, .04, .56), 'box', DARK);   // receiver and its top rail
      Hd(M4.TRS(0, .07, -.32, 0, .3, .2, .1), 'box', STEEL); Hd(cylZ(0, .0, -.4, .13, .16), 'cyl', DARK);           // the motor at the back
      Hd(M4.TRS(.21, .06, .08, 0, .02, .06, .3), 'box', '#ff3b2f', 1);
      const hc = [.12 + c.heat * .8, .12 + c.heat * .25, .13];   // barrels glow as they heat up
      for (let k = 0; k < 6; k++) { const a = c.spinA + k * 1.047; Hd(cylZ(Math.cos(a) * .085, Math.sin(a) * .085, .92, .03, 1.15), 'cyl', hc, c.heat * .8); }
      for (const z of [.52, .95, 1.42]) Hd(M4.chain(M4.T(0, 0, z), M4.RZ(c.spinA), M4.RX(Math.PI / 2), M4.S(.27, .07, .27)), 'cyl', z > 1.4 ? DARK : STEEL);
      Hd(M4.TRS(0, 0, .34, 0, .68, .46, .04), 'box', '#3d434d'); Hd(M4.TRS(0, .26, .34, -.2, .68, .08, .04), 'box', '#3d434d');   // the gun shield
      Hd(M4.TRS(-.34, -.04, -.02, 0, .24, .3, .4), 'box', OLIVE); Hd(M4.TRS(-.34, .02, .19, 0, .25, .05, .02), 'box', '#d9d2c0');   // ammo can
      for (let k = 0; k < 5; k++) Hd(M4.TRS(-.25 + k * .05, .12 + Math.sin(k / 4 * Math.PI) * .06, .02, 0, .04, .05, .14), 'box', '#c9a441', .1, GL.MAT.GLOSS);   // the belt feeding across
      if (fl) { const P = M4.xform(head, 0, 0, 1.62).slice(0, 3); GL.puff(P[0], P[1], P[2], .7, .7, '#ffd27a', 1, 1, Math.random() * 6, 3); Dk(M4.mul(head, M4.TRS(0, 0, 1.75, Math.random() * 3, .38, .38, .7)), 'sphere', '#ffe8a8', 1, 0); }
    } else if (type === 'flamer') {
      for (const sx of [-1, 1]) { const tz = -.42; Y(M4.TRS(sx * .2, .38, tz, 0, .26, .62, .26), 'cyl', '#c4262e', .04, GL.MAT.GLOSS);   // twin pressure tanks standing behind the gun
        Y(M4.TRS(sx * .2, .7, tz, 0, .26, .26, .26), 'sphere', '#c4262e', .04, GL.MAT.GLOSS); Y(M4.TRS(sx * .2, .52, tz, 0, .27, .04, .27), 'cyl', '#e8e8e8');
        Y(M4.TRS(sx * .2, .84, tz, 0, .06, .06, .06), 'cyl', STEEL); }
      Y(M4.TRS(0, .5, -.3, 0, .12, .12, .03), 'cyl', '#e8e8e8', .2); Y(M4.TRS(0, .5, -.28, 0, .1, .1, .02), 'cyl', '#15171c');   // pressure gauge
      Hd(M4.TRS(0, 0, -.02, 0, .34, .28, .5), 'box', GUN); Hd(M4.TRS(0, -.17, -.1, 0, .1, .14, .12), 'box', DARK);
      Hd(cylZ(0, .02, .62, .07, .9), 'cyl', DARK);
      for (let k = 0; k < 7; k++) Hd(cylZ(0, .02, .3 + k * .1, .12, .03), 'cyl', '#5b6270');   // the perforated heat shield
      Hd(cylZ(0, .02, .62, .11, .7), 'cyl', '#2f343c');
      Hd(M4.chain(M4.T(0, .02, 1.14), M4.RX(-Math.PI / 2), M4.S(.22, .16, .22)), 'cone', '#15171c');
      Hd(M4.TRS(0, -.1, 1.12, 0, .05, .05, .05), 'sphere', '#4fa8ff', 1, 0);
      for (let k = 0; k < 5; k++) Y(M4.TRS(0, .32 - k * .02, -.22 + k * .06, 0, .05, .05, .07), 'box', '#15171c');   // fuel hose
      const P = M4.xform(head, 0, -.04, 1.2).slice(0, 3); GL.puff(P[0], P[1] + .06, P[2], .07, .14, '#4fa8ff', .9, 2, 0, 5);   // the pilot flame
    } else if (type === 'rail') {
      const ch = .5 + .5 * Math.sin(G.clock * 6), glow = fl ? 1 : .35 + ch * .5;
      Hd(M4.TRS(0, 0, -.1, 0, .44, .32, .7), 'box', GUN); Hd(M4.TRS(0, .17, -.1, 0, .36, .04, .6), 'box', DARK);
      for (const sx of [-1, 1]) { Hd(M4.TRS(sx * .13, 0, .95, 0, .08, .2, 1.6), 'box', '#3d434d', 0, GL.MAT.GLOSS); Hd(M4.TRS(sx * .085, 0, .95, 0, .015, .12, 1.55), 'box', '#5ffff0', glow); }
      for (let k = 0; k < 5; k++) Hd(M4.chain(M4.T(0, 0, .3 + k * .3), M4.RX(Math.PI / 2), M4.S(.42, .06, .42)), 'cyl', k % 2 ? STEEL : '#2a2d33');
      for (let k = 0; k < 5; k++) Hd(M4.chain(M4.T(0, 0, .3 + k * .3), M4.RX(Math.PI / 2), M4.S(.32, .07, .32)), 'cyl', '#33c8ff', glow * (.6 + .4 * Math.sin(G.clock * 8 - k)));
      for (let k = 0; k < 3; k++) { Hd(cylZ(-.12 + k * .12, -.2, -.25, .05, .4), 'cyl', '#2f343c'); Hd(cylZ(-.12 + k * .12, -.2, -.47, .04, .02), 'cyl', '#5ffff0', glow); }   // capacitors
      if (fl) { const P = M4.xform(head, 0, 0, 1.8).slice(0, 3); GL.puff(P[0], P[1], P[2], 1.4, 1.4, '#9ff4ff', 1, 1, 0, 2); }
    } else if (type === 'strike') {
      Hd(M4.TRS(0, 0, 0, 0, .36, .26, .36), 'box', GUN);
      Hd(M4.TRS(0, .3, 0, 0, .05, .36, .05), 'box', DARK);
      const dish = M4.chain(head, M4.T(0, .55, 0), M4.RY(G.clock * 2.2), M4.RX(1.05));
      Dk(M4.mul(dish, M4.S(.9, .16, .9)), 'sphere', '#d9dde2', 0, GL.MAT.GLOSS); Dk(M4.mul(dish, M4.TRS(0, .03, 0, 0, .7, .1, .7)), 'sphere', '#aab2bc', 0, GL.MAT.GLOSS);
      Dk(M4.mul(dish, M4.TRS(0, .22, 0, 0, .03, .4, .03)), 'cyl', DARK); Dk(M4.mul(dish, M4.TRS(0, .42, 0, 0, .07, .07, .07)), 'sphere', '#ff3b2f', (G.clock * 3 | 0) % 2, 0);
      Hd(M4.TRS(.2, .5, -.12, 0, .025, .9, .025), 'box', DARK); Hd(M4.TRS(.2, .96, -.12, 0, .06, .06, .06), 'sphere', '#ff3b2f', (G.clock * 2 | 0) % 2, 0);
      Hd(cylZ(-.12, .06, .32, .07, .32), 'cyl', DARK); Hd(M4.TRS(-.12, .06, .49, 0, .07, .07, .02), 'box', '#ff3b2f', 1, 0);
      if (c.aiming && c.aimPt) { const p0 = M4.xform(head, -.12, .06, .5).slice(0, 3), d0 = v3.sub(c.aimPt, p0), l0 = v3.len(d0); if (l0 > 1) GL.draw('box', M4.chain(M4.T(...v3.add(p0, v3.mul(d0, .5))), M4.RY(Math.atan2(d0[0], d0[2])), M4.RX(-Math.asin(d0[1] / l0)), M4.S(.04, .04, l0)), '#ff2a2a', .7, 1, 0, false); }
    } else if (type === 'nuke') {
      Hd(M4.TRS(0, -.02, .2, 0, .5, .06, 1.3), 'box', DARK);
      for (const sx of [-1, 1]) { Hd(M4.TRS(sx * .27, .1, .2, 0, .05, .22, 1.3), 'box', GUN); Hd(M4.TRS(sx * .27, .23, .2, 0, .07, .03, 1.32), 'box', '#e0b020'); }
      if (c.gun.ammo > 0) { const BM = M4.chain(head, M4.T(0, .28, .3));
        Dk(M4.mul(BM, M4.chain(M4.RX(Math.PI / 2), M4.S(.5, 1.05, .5))), 'sphere', '#e8c43a', .04, GL.MAT.GLOSS);
        for (const z of [-.18, .18]) Dk(M4.mul(BM, cylZ(0, 0, z, .255, .05)), 'cyl', '#15171c');
        Dk(M4.mul(BM, cylZ(0, 0, -.56, .17, .18)), 'cyl', DARK);
        for (let k = 0; k < 4; k++) Dk(M4.mul(BM, M4.chain(M4.T(0, 0, -.62), M4.RZ(k * Math.PI / 2 + .785), M4.T(.2, 0, 0), M4.S(.22, .025, .2))), 'box', '#2a2d33');
        Dk(M4.mul(BM, M4.TRS(0, .25, .05, 0, .16, .01, .16)), 'cyl', '#15171c'); for (let k = 0; k < 3; k++) Dk(M4.mul(BM, M4.chain(M4.T(0, .26, .05), M4.RY(k * 2.094), M4.T(0, 0, .05), M4.S(.05, .01, .06))), 'box', '#e8c43a'); }
    }
  }
  return { W, muzzle, partDebris, loseWheel, PART_OK, arm, give, step, frame, draw, ai, onEvent, hit, applyHit, damage, reset, flush, fire, ray, gunPos, boomNet };
})();
