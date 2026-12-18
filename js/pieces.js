'use strict';
// Cards/pieces (placed freely: any position, any angle), the World (track + pieces),
// terrain meshes, hazards, knock-back toys and physics queries.

const PIECES = {
  saw:      { name: 'Buzz Saw',     icon: '⚙️', lw: 20, ld: 3,  kind: 'deadly', weight: 4, desc: 'A huge blade sliding side to side. Slices bits off your car.' },
  spikes:   { name: 'Spike Trap',   icon: '🔺', lw: 11, ld: 9,  kind: 'deadly', weight: 4, desc: 'Pops up and down. Pops your tyres for the rest of the race.' },
  shredder: { name: 'Tyre Shredder',icon: '📌', lw: 18, ld: 3,  kind: 'deadly', weight: 4, desc: 'A spike strip across the road. Bye bye tyres.' },
  crusher:  { name: 'Crusher',      icon: '🔨', lw: 10, ld: 10,  kind: 'deadly', weight: 3, desc: 'Slams down every few seconds. Flat car.' },
  cannon:   { name: 'Cannon',       icon: '🎯', lw: 4,  ld: 4,  kind: 'deadly', weight: 3, desc: 'Fires cannonballs the way it faces. Big damage.', dir: true, block: true },
  turret:   { name: 'Auto Turret',  icon: '🔫', lw: 4,  ld: 4,  kind: 'deadly', weight: 3, desc: 'Shoots at whoever drives past.', block: true },
  pit:      { name: 'Pit',          icon: '🕳️', lw: 10, ld: 10,  kind: 'deadly', weight: 2, desc: 'A hole in the road. Long way down.', block: true },
  tnt:      { name: 'TNT',          icon: '🧨', lw: 6,  ld: 6,  kind: 'deadly', weight: 2, desc: 'Touch it and it blows. Huge damage, throws everyone.' },
  lava:     { name: 'Lava Splash',  icon: '🌋', lw: 16, ld: 13, kind: 'deadly', weight: 3, desc: 'Sets you on fire. You keep burning after.', splash: true },
  wrecking: { name: 'Wrecking Ball',icon: '⛓️', lw: 18, ld: 4,  kind: 'knock',  weight: 4, desc: 'A giant swinging ball. Sends cars flying.' },
  windmill: { name: 'Windmill',     icon: '🌬️', lw: 19, ld: 19, kind: 'knock',  weight: 4, desc: 'Spinning arms that swat cars away.' },
  fan:      { name: 'Wind Fan',     icon: '💨', lw: 10, ld: 28, kind: 'knock',  weight: 4, desc: 'Blows cars sideways. Off the edge?', dir: true },
  magnet:   { name: 'Big Magnet',   icon: '🧲', lw: 5,  ld: 5,  kind: 'knock',  weight: 3, desc: 'Drags cars towards it. Put it by an edge.', block: true },
  bumper:   { name: 'Bumper',       icon: '🔵', lw: 4,  ld: 4,  kind: 'knock',  weight: 7, desc: 'Launches cars away hard.', block: true },
  wall:     { name: 'Block',        icon: '🧱', lw: 4,  ld: 4,  kind: 'block',  weight: 7, desc: 'A solid block. Crash into it.', block: true },
  wall2:    { name: 'Long Wall',    icon: '🧱', lw: 12, ld: 4,  kind: 'block',  weight: 5, desc: 'Three blocks wide.', block: true },
  mud:      { name: 'Mud Splash',   icon: '🟤', lw: 17, ld: 14, kind: 'block',  weight: 7, desc: 'A slippy splat. Your back end will slide out.', splash: true },
  sand:     { name: 'Sand Splash',  icon: '🏜️', lw: 17, ld: 14, kind: 'block',  weight: 7, desc: 'A deep sandy splat. Bogs you right down.', splash: true },
  ice:      { name: 'Ice Splash',   icon: '🧊', lw: 17, ld: 17, kind: 'block',  weight: 6, desc: 'A frozen splat. Super slippy, but fast.', splash: true },
  glue:     { name: 'Glue Puddle',  icon: '🍯', lw: 16, ld: 13, kind: 'block',  weight: 5, desc: 'Sticky! Bogs you down, and your tyres stay gummed up.', splash: true },
  boost:    { name: 'Boost Pad',    icon: '⏩', lw: 10, ld: 10,  kind: 'help',   weight: 8, desc: 'Fires you the way the arrows point.', dir: true },
  ramp:     { name: 'Ramp',         icon: '📐', lw: 8,  ld: 8,  kind: 'help',   weight: 7, desc: 'Big air. Hang it off the edge to jump a corner.', dir: true, offroad: true },
  megaramp: { name: 'Mega Ramp',    icon: '🛫', lw: 10, ld: 14, kind: 'help',   weight: 5, desc: 'A massive kicker. Point it across a corner and fly.', dir: true, offroad: true },
  bridge:   { name: 'Plank Bridge', icon: '🌉', lw: 9,  ld: 30, kind: 'help',   weight: 6, desc: 'Lay it from one bit of road to another. Shortcut!', dir: true, offroad: true },
  launcher: { name: 'Car Cannon',   icon: '🚀', lw: 7,  ld: 9,  kind: 'help',   weight: 4, desc: 'Drive in and get fired across the map the way it points.', dir: true, offroad: true },
  spring:   { name: 'Spring Pad',   icon: '🦘', lw: 6,  ld: 6,  kind: 'help',   weight: 5, desc: 'Bounces you sky high.' },
  flame:    { name: 'Flame Jets',   icon: '🔥', lw: 16, ld: 3,  kind: 'deadly', weight: 4, desc: 'A row of jets that blast fire every few seconds. Sets you alight.' },
  tesla:    { name: 'Tesla Coil',   icon: '⚡', lw: 4,  ld: 4,  kind: 'deadly', weight: 3, desc: 'Zaps the nearest car. Fries the engine for a second or two.', block: true },
  minefield:{ name: 'Minefield',    icon: '🚩', lw: 15, ld: 15, kind: 'deadly', weight: 3, desc: 'Seven buried mines. Each one re-arms after it goes off.' },
  sideram:  { name: 'Side Ram',     icon: '🥊', lw: 4,  ld: 15, kind: 'knock',  weight: 4, desc: 'A hydraulic ram that punches cars the way it points.', dir: true },
  barrels:  { name: 'Barrel Roller',icon: '🛢️', lw: 5,  ld: 5,  kind: 'knock',  weight: 4, desc: 'Rolls heavy barrels down the road the way it points.', dir: true, block: true },
  gate:     { name: 'Boom Gate',    icon: '🚧', lw: 16, ld: 2,  kind: 'block',  weight: 4, desc: 'A barrier arm that drops across the road. Time it.' },
  trapdoor: { name: 'Trapdoor',     icon: '🚪', lw: 10, ld: 10, kind: 'deadly', weight: 3, desc: 'Two steel flaps that drop open every few seconds. Straight down the hole.' },
  claw:     { name: 'Grabber Claw', icon: '🦾', lw: 8,  ld: 16, kind: 'knock',  weight: 3, desc: 'A crane claw grabs the first car under it, lifts it and throws it the way it points.', dir: true },
  paint:    { name: 'Paint Cannon', icon: '🎨', lw: 4,  ld: 4,  kind: 'knock',  weight: 3, desc: 'Splats passing cars with paint. Covers the windscreen so they can barely see.', block: true },
  dozer:    { name: 'Bulldozer Blade', icon: '🚜', lw: 20, ld: 9,  kind: 'knock',  weight: 3, desc: 'A huge blade sweeps right across the road and shoves everything off the side.' },
  turntable:{ name: 'Turntable',    icon: '💿', lw: 16, ld: 16, kind: 'knock',  weight: 3, desc: 'A spinning disc set into the road. Spins you round and flings you off at an angle.' },
  crumble:  { name: 'Crumbling Road', icon: '🪨', lw: 16, ld: 12, kind: 'deadly', weight: 3, desc: 'Cracked road. It collapses under the first car over it and takes a few seconds to rebuild.' },
  tornado:  { name: 'Tornado',      icon: '🌪️', lw: 16, ld: 30, kind: 'knock',  weight: 3, desc: 'A twister wanders up and down the road, picks cars up, spins them and throws them.' },
  geyser:   { name: 'Steam Geyser', icon: '♨️', lw: 6,  ld: 6,  kind: 'knock',  weight: 4, desc: 'Rumbles, then blasts a column of steam. Anything on top goes straight up.' },
  piston:   { name: 'Piston Pillars', icon: '🗜️', lw: 16, ld: 4, kind: 'block',  weight: 4, desc: 'Three steel pillars punch up out of the road in turn. Hit one, or get launched by it.' },
  conveyor: { name: 'Conveyor Belt', icon: '🔃', lw: 12, ld: 16, kind: 'block',  weight: 4, desc: 'A moving belt set into the road. Point it backwards and drivers go nowhere fast.', dir: true },
  laser:    { name: 'Laser Fence',  icon: '🟥', lw: 18, ld: 3,  kind: 'deadly', weight: 3, desc: 'A red laser sweeps up and down between two posts. Time it, or it slices your car.' },
  zapfloor: { name: 'Electric Floor', icon: '🔌', lw: 15, ld: 15, kind: 'deadly', weight: 3, desc: 'Nine floor panels that go live in turns. Touch a live one and your engine fries.' },
  warp:     { name: 'Warp Pad',     icon: '🌀', lw: 8,  ld: 8,  kind: 'knock',  weight: 3, desc: 'Drive over it and it zaps you 70 metres back down the track. Very rude.' },
  axe:      { name: 'Pendulum Axes', icon: '🪓', lw: 18, ld: 9, kind: 'deadly', weight: 3, desc: 'Three giant blades swing across the road one after another. Slip through the gaps or lose a wheel.' },
  roller:   { name: 'Spiked Roller', icon: '🪵', lw: 18, ld: 4, kind: 'deadly', weight: 3, desc: 'A huge spiked log rolls from side to side across the road and eats tyres.' },
  hammer:   { name: 'Giant Hammer',  icon: '⚒️', lw: 18, ld: 5, kind: 'deadly', weight: 3, desc: 'A massive mallet stands by the road, then slams down flat across it. The lights flash first.' },
  silo:     { name: 'Missile Silo',  icon: '📡', lw: 5,  ld: 5, kind: 'deadly', weight: 2, desc: 'Every few seconds the hatch opens and a homing missile chases the nearest car.', block: true },
  bomb:     { name: 'Bomb',         icon: '💣', lw: 14, ld: 14, kind: 'bomb',   weight: 2, desc: 'Clears every piece it lands on.' },
};
const MAX_PIECES = 22;
// pieces you drive on (height above their base at 0..1 along them)
const RAMPY = { wall: () => 3.3, wall2: () => 3.3, ramp: u => u * 2.6, megaramp: u => 6.5 * Math.pow(u, 1.7), bridge: (u, p) => .35 + (p.by1 == null ? u * 2.4 : 0), launcher: () => .3 };

let _pid = 1;
const gameClock = () => (window.G ? G.clock : performance.now() / 1000);
function makePiece(type, x, z, yaw, owner, by = 0, o = {}) {
  const d = PIECES[type];
  const p = { id: o.id ?? _pid++, type, x, z, cx: x, cz: z, yaw, owner, by, lw: d.lw, ld: d.ld, tq: [0, 0, 0, 1],
    ph: o.ph ?? Math.random() * 10, spinDir: o.spin ?? (Math.random() < .5 ? 1 : -1), born: gameClock(), hitT: -9, lastShot: null };
  if (o.id !== undefined) _pid = Math.max(_pid, o.id + 1);
  p.cos = Math.cos(yaw); p.sin = Math.sin(yaw);
  p.reach = Math.hypot(p.lw, p.ld) / 2 + 2;
  return p;
}
// lean a piece to match the road under it (tall swinging things stay upright)
const UPRIGHT = new Set(['wrecking', 'windmill', 'crusher', 'claw']);
const HOLE = new Set(['pit', 'trapdoor', 'crumble']);
function fitToRoad(p, T) {
  spanFit(p, T);
  const h = (x, z) => T.height(x, z), e = 3;
  p.by = h(p.x, p.z);
  if (UPRIGHT.has(p.type)) { p.tq = [0, 0, 0, 1]; return p; }
  if (PIECES[p.type] && PIECES[p.type].offroad) {
    const on = (lx, lz) => { const [x, z] = toWorld(p, lx, lz), i = T.info(x, z); return i && i.inside ? i.y : null; };
    p.onroad = corners(p).every(([x, z]) => { const i = T.info(x, z); return i && i.inside; });
    const b0 = on(0, -p.ld / 2 + .5), b1 = on(0, p.ld / 2 - .5);
    p.by0 = b0 ?? T.baseY(p.x, p.z); p.by1 = p.type === 'bridge' ? b1 : null;
    if (!p.onroad) { p.by = p.by0; p.tq = [0, 0, 0, 1]; return p; }
  }
  const dx = (h(p.x + e, p.z) - h(p.x - e, p.z)) / (2 * e), dz = (h(p.x, p.z + e) - h(p.x, p.z - e)) / (2 * e);
  const l = Math.hypot(dx, 1, dz), n = [-dx / l, 1 / l, -dz / l];
  const ax = n[2], az = -n[0], al = Math.hypot(ax, az), ang = Math.acos(Math.min(1, n[1]));
  p.tq = al < 1e-6 ? [0, 0, 0, 1] : [ax / al * Math.sin(ang / 2), 0, az / al * Math.sin(ang / 2), Math.cos(ang / 2)];
  return p;
}
// traps that stretch right across the road wherever they're put on it, so you can't just steer round them: time them or take the hit
const SPAN = new Set(['axe', 'roller', 'hammer', 'piston', 'laser', 'conveyor', 'saw', 'spikes', 'shredder', 'crusher', 'flame', 'gate', 'dozer', 'trapdoor', 'crumble', 'minefield', 'lava', 'mud', 'sand', 'ice', 'glue', 'wrecking', 'tornado']);
function spanFit(p, T) {
  if (!SPAN.has(p.type)) return p;
  const inf = T.info(p.x, p.z); if (!inf || !inf.inside) return p;
  const q = inf.p;
  p.x -= q.tz * inf.lat; p.z += q.tx * inf.lat; p.cx = p.x; p.cz = p.z;    // slide it to the middle of the road
  // square across it, or turned up to about 55 degrees if you (or a bot) rotated it; it stretches to still reach both edges
  let rel = ((p.yaw - q.ang) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2;
  rel = Math.max(-.95, Math.min(.95, rel));
  p.yaw = q.ang + rel; p.cos = Math.cos(p.yaw); p.sin = Math.sin(p.yaw);
  p.lw = (2 * q.E - .6) / Math.cos(rel); p.spanned = true;
  p.reach = Math.hypot(p.lw, p.ld) / 2 + 2;
  return p;
}
function spinMatrix(sp, a) {
  const ty = sp.ty || 0, l = Math.hypot(sp.tx, ty, sp.tz), s = Math.sin(a / 2), q = [sp.tx / l * s, ty / l * s, sp.tz / l * s, Math.cos(a / 2)];
  return M4.chain(M4.T(sp.cx, sp.cy, sp.cz), M4.fromQuat(q, 0, 0, 0), M4.T(-sp.cx, -sp.cy, -sp.cz));
}
function toWorld(p, lx, lz) { return [p.x + lx * p.cos + lz * p.sin, p.z - lx * p.sin + lz * p.cos]; }
function toLocal(p, x, z) { const dx = x - p.x, dz = z - p.z; return [dx * p.cos - dz * p.sin, dx * p.sin + dz * p.cos]; }
function inRect(p, x, z, m = 0) { const [lx, lz] = toLocal(p, x, z); return Math.abs(lx) < p.lw / 2 + m && Math.abs(lz) < p.ld / 2 + m; }
// splashes are wobbly blobs, not rectangles
function splashEdge(p, a) { return 1 + .13 * Math.sin(3 * a + p.ph) + .08 * Math.sin(5 * a + p.ph * 2) + .05 * Math.sin(8 * a + p.ph * 3); }
function inSplash(p, x, z) {
  const [lx, lz] = toLocal(p, x, z), u = lx / (p.lw / 2), v = lz / (p.ld / 2);
  return Math.hypot(u, v) < splashEdge(p, Math.atan2(v, u)) * .9;
}
function corners(p, m = 0) { const a = p.lw / 2 + m, b = p.ld / 2 + m; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => toWorld(p, u, v)); }
// do two rotated rectangles overlap (with an extra gap m around the first)?
function rectsOverlap(a, b, m = 0) {
  const ca = corners(a, m), cb = corners(b);
  for (const p of [a, b]) for (const [ax, az] of [[p.cos, -p.sin], [p.sin, p.cos]]) {
    const pa = ca.map(([x, z]) => x * ax + z * az), pb = cb.map(([x, z]) => x * ax + z * az);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}

const Haz = {
  geyser(p, t) { const u = (t + p.ph) % 4.2; return u < 2.7 ? 0 : u < 3.3 ? -1 : 1; },   // -1 rumbling, 1 erupting
  piston(p, t, k) { const u = (t + p.ph + k * 1.1) % 3.3; return u < 1.4 ? 0 : u < 1.58 ? (u - 1.4) / .18 : u < 2.6 ? 1 : u < 3 ? 1 - (u - 2.6) / .4 : 0; },
  laserY(p, t) { return .5 + 1.65 * (1 + Math.sin(t * 1.5 + p.ph)); },   // the beam's height above the road
  zapIdx(p, t) { return Math.floor((t + p.ph) / 1.2); },
  zapLive(p, t, i, j) { const n = Haz.zapIdx(p, t), u = (t + p.ph) % 1.2; return u > .25 && (i * 2 + j + n) % 3 === 0; },   // a short warning, then live
  zapCell(p, lx, lz) { const c = p.lw / 3, i = Math.floor((lx + p.lw / 2) / c), j = Math.floor((lz + p.ld / 2) / c); return i >= 0 && i < 3 && j >= 0 && j < 3 ? [i, j] : null; },
  sawX(p, t) { return Math.sin(t * 1.2 + p.ph) * (p.lw / 2 - 2.6); },
  // spike trap: up 1.4 s, then down for 1.8 s (the last .5 s the tips peek out and the lights flash: they're coming)
  spikeH(p, t) { const u = (t + p.ph) % 3.4; return u < 1.4 ? 1 : u < 1.6 ? 1 - (u - 1.6 + .2) / .2 : u < 2.9 ? 0 : u < 3.2 ? .22 : .22 + .78 * (u - 3.2) / .2; },
  spikeWarn(p, t) { const u = (t + p.ph) % 3.4; return u > 2.7 && u < 3.4; },
  // tyre shredder: the spike strip flips up for 1.6 s, then folds flat into the road for 2 s so you can cross (lights warn before it flips up)
  shredH(p, t) { const u = (t + p.ph * 1.3) % 3.8; return u < 1.6 ? 1 : u < 1.8 ? 1 - (u - 1.6) / .2 : u < 3.6 ? 0 : (u - 3.6) / .2; },
  shredWarn(p, t) { const u = (t + p.ph * 1.3) % 3.8; return u > 3 && u < 3.8; },
  crushY(p, t) {
    const u = (t + p.ph) % 3.4;
    if (u < 2.2) return 6; if (u < 2.32) return 6 - (u - 2.2) / .12 * 5.3;
    if (u < 2.75) return .7; return .7 + (u - 2.75) / .65 * 5.3;
  },
  crushShake(p, t) { const u = (t + p.ph) % 3.4; return u > 1.7 && u < 2.2; },
  cannonIdx(p, t) { return Math.floor((t + p.ph) / 3); },
  wreck(p, t) { const k = t * 1.2 + p.ph; return { a: Math.sin(k), w: 1.2 * Math.cos(k) }; },
  mill(p, t) { return p.spinDir * 1.25 * t + p.ph; },
  flame(p, t) { const u = (t + p.ph) % 3.4; return u > 2.1 ? 1 : u > 1.6 ? -1 : 0; },        // 1 burning, -1 about to
  axeA(p, t, k) { return 1.2 * Math.sin(t * 1.6 + p.ph + k * 2.1); },          // each blade's swing angle (0 = hanging straight down)
  axeR: 7.6, axeTop: 10,
  rollX(p, t) { return Math.sin(t * .95 + p.ph) * (p.lw / 2 - 2.3); },
  rollV(p, t) { return Math.cos(t * .95 + p.ph) * .95 * (p.lw / 2 - 2.3); },
  // the hammer: 0 standing up, PI/2 flat across the road. Shakes before it falls, slams, lies there, lifts back up
  hammer(p, t) { const u = (t + p.ph) % 4.6, E = k => k * k; return u < 3.1 ? 0 : u < 3.28 ? E((u - 3.1) / .18) * Math.PI / 2 : u < 3.9 ? Math.PI / 2 : Math.PI / 2 * (1 - (u - 3.9) / .7); },
  hammerWarn(p, t) { const u = (t + p.ph) % 4.6; return u > 2.3 && u < 3.1; },
  silo(p, t) { const u = (t + p.ph) % 7; return u < 5.4 ? 0 : u < 6 ? (u - 5.4) / .6 : u < 6.6 ? 1 : 1 - (u - 6.6) / .4; },   // how open the hatch is
  siloIdx(p, t) { return Math.floor((t + p.ph - 6.2) / 7); },
  ram(p, t) { const u = (t + p.ph) % 3; return u < .12 ? u / .12 : u < .5 ? 1 : u < 1.5 ? 1 - (u - .5) : 0; },
  gate(p, t) { const u = (t + p.ph) % 5; return u < 2 ? 0 : u < 2.6 ? (u - 2) / .6 : u < 4.4 ? 1 : 1 - (u - 4.4) / .6; },   // 0 down, 1 up
  barrel(p, t, k) { const u = (t + p.ph + k * 1.6) % 3.2; return u < 3 ? u / 3 : -1; },
  // the bulldozer blade: rests at one side, sweeps across, rests, sweeps back. x in the piece's frame and its speed
  dozer(p, t) {
    const X = p.lw / 2 - 1.2, u = (t + p.ph) % 5.6, E = k => k * k * (3 - 2 * k);
    if (u < 1.3) return { x: -X, v: 0 };
    if (u < 2.8) { const k = (u - 1.3) / 1.5; return { x: -X + 2 * X * E(k), v: 2 * X * 6 * k * (1 - k) / 1.5 }; }
    if (u < 4.1) return { x: X, v: 0 };
    const k = (u - 4.1) / 1.5; return { x: X - 2 * X * E(k), v: -2 * X * 6 * k * (1 - k) / 1.5 };
  },
  spinRate: p => 2.6 * p.spinDir,
  // crumbling road: 'ok', 'shake' (about to go), 'gone', 'rise' (coming back), with how far through that stage
  crumble(p, t) {
    if (p.crT == null) return ['ok', 0];
    const d = t - p.crT;
    if (d < 0) return ['ok', 0];
    if (d < 1) return ['shake', d];   // a second of rumbling and cracking: the car that set it off can make it across
    if (d < 7.5) return ['gone', (d - 1) / 6.5];
    if (d < 8.7) return ['rise', (d - 7.5) / 1.2];
    return ['ok', 0];
  },
  // one slab of crumbling road: how far it has dropped (and its tumble). Drawing AND the ground use this, so you only fall
  // where you can see a hole, and the road only holds you again once the slab is really back
  crumbleSlab(p, t, i, j) {
    const [st, k] = Haz.crumble(p, t), h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1);
    if (st === 'gone') { const f = Math.max(0, k * 6.5 - h * .5); return { y: -f * f * 13, rx: f * (h - .5) * 4, rz: f * (h + .2) * 3 }; }
    if (st === 'rise') return { y: -(1 - k) * 14, rx: 0, rz: 0 };
    return { y: 0, rx: 0, rz: 0 };
  },
  twister(p, t) { const u = t + p.ph; return [Math.sin(u * .9) * (p.lw / 2 - 3), Math.sin(u * .33) * (p.ld / 2 - 4)]; },
  door(p, t) { const u = (t + p.ph) % 4.4; return u < 1.9 ? 0 : u < 2.1 ? (u - 1.9) / .2 : u < 4 ? 1 : u < 4.25 ? 1 - (u - 4) / .25 : 0; },   // 0 shut, 1 wide open
  mines(p) { if (!p.mineXY) p.mineXY = Array.from({ length: Math.max(7, Math.round(p.lw * .55)) }, (_, i) => [(hash2(p.id, i) - .5) * (p.lw - 3), (hash2(i, p.id + 7) - .5) * (p.ld - 3)]); return p.mineXY; },
};
const WRECK_L = 10, WRECK_TOP = 12.8, MILL_R = 9.5;
function wreckBall(p, t) {
  const { a, w } = Haz.wreck(p, t);
  const lx = Math.sin(a) * WRECK_L, ly = WRECK_TOP - Math.cos(a) * WRECK_L;
  const [x, z] = toWorld(p, lx, 0);
  const vl = Math.cos(a) * WRECK_L * w, vy = Math.sin(a) * WRECK_L * w;
  return { x, y: p.by + ly, z, vx: vl * p.cos, vy, vz: -vl * p.sin };
}

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let k = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; k = Math.max(0, Math.min(1, k));
  return Math.hypot(px - ax - k * dx, pz - az - k * dz);
}
const BOULDER_R = 4.6;
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function hash2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

// ---------------- World ----------------
class World {
  // free this map's meshes on the graphics card (called when another map replaces it)
  dispose() { const go = v => { if (!v) return; if (Array.isArray(v)) v.forEach(go); else if (v.vao) GL.free(v); }; for (const k in this.meshes || {}) go(this.meshes[k]); }
  constructor(track) {
    this.track = track; this.map = track;
    this.pieces = []; this.balls = []; this.trees = new Map(); this.statics = new Map(); this.meshes = {};
    this.buildDecor();
    this.addFixtures();
    this.rebuild(true);
  }
  addFixtures() {
    const T = this.track;
    for (const [type, f, lat, deg] of T.fixtures) {
      let s = f * T.L;
      for (let k = 0; k < 20 && T.jumps.some(j => s > j.s - KICK * Math.sqrt(j.k) - 14 && s < j.s + j.gap + 16); k++) s += 10;
      const p = T.sampleAt(s), x = p.x + p.tz * lat * p.w, z = p.z - p.tx * lat * p.w;
      const pc = makePiece(type, x, z, p.ang + deg * Math.PI / 180, null);
      pc.by = T.height(x, z); pc.perm = true; pc.born = -9;
      this.pieces.push(pc);
    }
  }
  rebuild(terrain) {
    const T = this.track;
    this.hash = new Map();
    for (const p of this.pieces) {
      const c0 = Math.floor((p.x - p.reach) / CELL), c1 = Math.floor((p.x + p.reach) / CELL);
      const r0 = Math.floor((p.z - p.reach) / CELL), r1 = Math.floor((p.z + p.reach) / CELL);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const k = c + r * 4096; let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(p);
      }
    }
    this.block = Array.from({ length: T.h }, () => new Uint8Array(T.w));
    this.extra = new Set();
    for (const p of this.pieces) if (PIECES[p.type].block) for (const [c, r] of this.cellsUnder(p, .6)) this.block[r][c] = 1;
    for (const p of this.pieces) if (p.type === 'bridge' && p.by1 != null) for (const [c, r] of this.cellsUnder(p, -1.5)) this.extra.add(r * T.w + c);
    this.magnets = this.pieces.filter(p => p.type === 'magnet');
    this.dist = this.distanceField();
    if (terrain) this.buildTerrain();
  }
  near(x, z) { return this.hash.get(Math.floor(x / CELL) + Math.floor(z / CELL) * 4096) || []; }
  cellsUnder(p, m) {
    const out = [], T = this.track;
    const c0 = Math.max(0, Math.floor((p.x - p.reach) / CELL)), c1 = Math.min(T.w - 1, Math.floor((p.x + p.reach) / CELL));
    const r0 = Math.max(0, Math.floor((p.z - p.reach) / CELL)), r1 = Math.min(T.h - 1, Math.floor((p.z + p.reach) / CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (inRect(p, (c + .5) * CELL, (r + .5) * CELL, m)) out.push([c, r]);
    return out;
  }
  passable(c, r) { return (this.track.walkable(c, r) || (this.extra && this.extra.has(r * this.track.w + c))) && !this.block[r][c]; }

  routeExists(extra) {
    const T = this.track, seen = new Uint8Array(T.w * T.h), q = [];
    const ok = (c, r) => this.passable(c, r) && !(extra && extra.has(c + ',' + r));
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.type[r][c] === 'S' && ok(c, r)) { q.push([c, r]); seen[r * T.w + c] = 1; }
    while (q.length) {
      const [c, r] = q.shift();
      if (T.at(c, r) === 'F') return true;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= T.w || nr >= T.h || seen[nr * T.w + nc] || !ok(nc, nr)) continue;
        seen[nr * T.w + nc] = 1; q.push([nc, nr]);
      }
    }
    return false;
  }

  // '' when the piece can go there, otherwise the reason it can't
  checkPlace(type, x, z, yaw) {
    const T = this.track, def = PIECES[type], tmp = spanFit(makePiece(type, x, z, yaw, null), T);
    const ci = T.info(x, z);
    if (!def.offroad && (!ci || !ci.inside)) return 'Off the track';
    if (type === 'bomb') return ci && ci.inside ? '' : 'Off the track';
    const nx = Math.max(2, Math.ceil(tmp.lw / 2)), nz = Math.max(2, Math.ceil(tmp.ld / 2));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const [px, pz] = toWorld(tmp, (i / nx - .5) * tmp.lw * .96, (j / nz - .5) * tmp.ld * .96);
      const inf = T.info(px, pz);
      if (!inf || !inf.inside) {
        if (tmp.spanned) continue;   // stretched edge to edge: its corners can poke past the edge on a bend
        if (!def.offroad) return 'Off the track';
        if (j === 0) return 'The back end has to be on the road';
        continue;
      }
      if (T.noBuildS(inf.s)) return 'No building near the start, finish, jumps or rides';
    }
    for (const p of this.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > p.reach + tmp.reach + 10) continue;
      const both = def.kind === 'deadly' && PIECES[p.type].kind === 'deadly';
      if (rectsOverlap(tmp, p, both ? 7 : .3)) return rectsOverlap(tmp, p, .3) ? 'Something is already there' : 'Too close to another trap';
    }
    if (def.block && !this.routeExists(new Set(this.cellsUnder(tmp, .6).map(([c, r]) => c + ',' + r)))) return 'That would block the only way through';
    return '';
  }

  place(type, x, z, yaw, owner, o = {}) {
    const T = this.track;
    if (type === 'bomb') {
      const b = makePiece('bomb', x, z, yaw, owner, 0, o);
      const gone = this.pieces.filter(p => !p.perm && rectsOverlap(b, p, 0));
      this.pieces = this.pieces.filter(p => !gone.includes(p));
      this.rebuild(gone.some(p => HOLE.has(p.type)));
      return { bomb: true, x, z, y: T.height(x, z), gone: gone.length };
    }
    const p = fitToRoad(makePiece(type, x, z, yaw, owner, 0, o), T);
    if (type === 'lava' || type === 'glue') p.by = T.height(x, z);
    this.pieces.push(p);
    const removed = [];
    let own = this.pieces.filter(q => !q.perm);
    while (own.length > MAX_PIECES) { const old = own.shift(); removed.push(old); this.pieces = this.pieces.filter(q => q !== old); }
    this.rebuild(HOLE.has(type) || removed.some(q => HOLE.has(q.type)));
    p.removed = removed;
    return p;
  }
  removePieces(list) {
    this.pieces = this.pieces.filter(p => !list.includes(p));
    this.rebuild(list.some(p => HOLE.has(p.type)));
  }
  // the moving parts of Aurora Ice Road and Lost Atlantis
  drawSeaLife(t) {
    const T = this.track, TK = T.theme.key, eye = G.eye || [0, 0, 0];
    if (TK === 'aurora') {
      for (let k = 0; k < T.orcas.length; k++) { // the orcas
        const o = T.orcas[k], st = T.orcaAt(k, t);
        if (Math.hypot(o.x - eye[0], o.z - eye[2]) > 700) continue;
        if (st.warn) { const lat = -st.sg * (o.E + 9), x = o.x + o.tz * lat, z = o.z - o.tx * lat, y = o.y - 1.4;   // bubbles boiling up in the hole it's about to come out of
          for (let r = 0; r < 2; r++) { const f = (t * 1.4 + r * .5) % 1; GL.draw('cyl', M4.TRS(x, y + .05, z, 0, 1 + f * 5, .02, 1 + f * 5), '#e8f6ff', .5 * (1 - f), .3, 0, false); }
          if (Math.random() < .6) G.particles.push({ x: x + (Math.random() - .5) * 3, y, z: z + (Math.random() - .5) * 3, vx: 0, vy: 1.5 + Math.random(), vz: 0, life: .5, max: .5, col: '#e8f6ff', s: .3, g: 0, a: .8 }); }
        if (st.f < 0) { o.splashN = -1; continue; }
        const P = T.orcaPos(k, st.f, st.sg), P2 = T.orcaPos(k, Math.min(1, st.f + .03), st.sg), dv = v3.norm(v3.sub(P2, P));
        const R = M4.chain(M4.T(...P), M4.RY(Math.atan2(dv[0], dv[2])), M4.RX(-Math.asin(Math.max(-1, Math.min(1, dv[1])))), M4.RZ(st.sg * .25)), O = (prim, m, c, e = 0) => GL.draw(prim, M4.mul(R, m), c, 1, e, 4);
        const wag = Math.sin(t * 9) * .25;
        O('sphere', M4.S(2.2, 2.3, 8.2), '#14161b'); O('sphere', M4.TRS(0, -.55, .8, 0, 1.7, 1.4, 6.2), '#f4f6f8');
        for (const s2 of [-1, 1]) { O('sphere', M4.TRS(s2 * .95, .45, 2.6, 0, .25, .45, 1.1), '#f4f6f8'); O('box', M4.chain(M4.T(s2 * 1.3, -.7, 1.2), M4.RZ(s2 * -.5), M4.RX(.3), M4.S(1.8, .15, 1)), '#14161b'); }
        O('cone', M4.chain(M4.T(0, 1.9, -.3), M4.RX(-.25), M4.S(.35, 2.8, 1.6)), '#14161b');                                   // the tall dorsal fin
        O('box', M4.chain(M4.T(0, 0, -4.2), M4.RX(wag), M4.T(0, 0, -.8), M4.S(.5, .45, 1.8)), '#14161b');
        O('box', M4.chain(M4.T(0, 0, -4.2), M4.RX(wag), M4.T(0, 0, -1.8), M4.S(3.4, .15, 1.2)), '#14161b');                   // tail flukes
        const end = st.f < .1 ? 0 : st.f > .9 ? 1 : -1;
        if (end >= 0 && o.splashN !== st.n * 2 + end) { o.splashN = st.n * 2 + end; const lat = (end ? 1 : -1) * st.sg * (o.E + 9), sx = o.x + o.tz * lat, sz = o.z - o.tx * lat;   // a big splash going in and coming out
          for (let i = 0; i < 26; i++) { const an = Math.random() * 6.28, sp = 2 + Math.random() * 5; G.particles.push({ x: sx, y: o.y - 1, z: sz, vx: Math.cos(an) * sp, vy: 6 + Math.random() * 8, vz: Math.sin(an) * sp, life: 1, max: 1, col: '#e8f6ff', s: .5, g: 14, grow: 1.4, a: .8 }); }
          if (Math.hypot(sx - eye[0], sz - eye[2]) < 120) SFX.splash(.9); }
      }
      if (this.lighthouse) { const [lx, ly, lz] = this.lighthouse; for (const off of [0, Math.PI]) { const a = t * .7 + off;   // the lighthouse beam sweeping round
        GL.draw('cone', M4.chain(M4.T(lx + Math.cos(a) * 80, ly, lz + Math.sin(a) * 80), M4.RY(-a), M4.RZ(Math.PI / 2), M4.S(14, 160, 14)), '#fff2c0', .1, 1, 0, false); } }
      for (let i = 0; i < 5; i++) G.particles.push({ x: eye[0] + (Math.random() - .5) * 90, y: eye[1] + 8 + Math.random() * 25, z: eye[2] + (Math.random() - .5) * 90, vx: (Math.random() - .5) * 1.5 + 1, vy: -2.5, vz: (Math.random() - .5) * 1.5, life: 5, max: 5, col: '#ffffff', s: .14, g: 0, emis: .4 });   // snow drifting down
    }
    if (TK === 'deep') {
      for (let k = 0; k < T.vents.length; k++) { // the hot vents
        const v = T.vents[k], s = T.ventAt(k, t), y = this.track.height(v.x, v.z) + .02; if (Math.hypot(v.x - eye[0], v.z - eye[2]) > 400) continue;
        const heat = s === 0 ? .35 : s < 0 ? .5 - s * .5 : 1;
        GL.draw('cyl', M4.TRS(v.x, y + .05, v.z, 0, 5.4, .12, 5.4), '#2a2a2e', 1, 0, 0); GL.draw('cyl', M4.TRS(v.x, y + .1, v.z, 0, 3.6, .08, 3.6), '#ff6a1a', 1, heat, 0, false);
        for (let j = 0; j < 8; j++) { const an = j / 8 * 6.28; GL.draw('box', M4.chain(M4.T(v.x + Math.cos(an) * 2.2, y + .14, v.z + Math.sin(an) * 2.2), M4.RY(-an), M4.S(.5, .06, .9)), j % 2 ? '#ffd23a' : '#1b1b1b', 1, .2, 0, false); }
        if (s === 0 && Math.random() < .2) G.particles.push({ x: v.x + (Math.random() - .5) * 2, y: y + .3, z: v.z + (Math.random() - .5) * 2, vx: 0, vy: 2, vz: 0, life: 1.5, max: 1.5, col: '#d8f4ff', s: .22, g: -1, a: .7 });
        if (s < 0) for (let j = 0; j < 3; j++) G.particles.push({ x: v.x + (Math.random() - .5) * 3, y: y + .3, z: v.z + (Math.random() - .5) * 3, vx: (Math.random() - .5), vy: 3 + Math.random() * 3, vz: (Math.random() - .5), life: 1.2, max: 1.2, col: '#e8f8ff', s: .3, g: -2, a: .8 });
        if (s >= 1) { const f = s - 1; for (let j = 0; j < 9; j++) { const q = (t * 2.2 + j / 9) % 1, r = 1.6 + q * 2.2; GL.draw('sphere', M4.TRS(v.x + Math.sin(t * 7 + j) * .4 * q, y + .5 + q * 16, v.z + Math.cos(t * 6 + j) * .4 * q, 0, r, r * 1.3, r), q < .3 ? '#ffffff' : '#cfeeff', .1, .75 - q * .5, 0, false); }
          GL.puff(v.x, y + 4, v.z, 6, 9, '#ff9a3a', .25 * (1 - f), 1, 0, k); }
      }
      for (let ci = 0; ci < T.currents.length; ci++) { const c = T.currents[ci]; // the currents: glowing chevrons on the road showing which way it's pushing, and streaming bubbles
        for (let s = c.s0 + 4; s < c.s1 - 4; s += 7) { const p = T.sampleAt(s), cu = T.currentAt(s, t); if (Math.hypot(p.x - eye[0], p.z - eye[2]) > 300) continue;
          if (Math.abs(cu) < .05) continue;
          for (let j = -2; j <= 2; j++) { const lat = j * p.E * .38 + cu * ((t * 6) % 3.5), ya = p.ang + (cu > 0 ? Math.PI / 2 : -Math.PI / 2);
            for (const s2 of [-1, 1]) GL.draw('box', M4.chain(M4.T(p.x + p.tz * lat, p.y + .08, p.z - p.tx * lat), M4.RY(ya), M4.RY(s2 * .6), M4.T(s2 * .55, 0, 0), M4.S(1.3, .03, .35)), '#5ffff0', Math.abs(cu) * .7, 1, 0, false); }
          if (Math.random() < .5) { const lat = -cu * p.E; G.particles.push({ x: p.x + p.tz * lat, y: p.y + .5 + Math.random() * 3, z: p.z - p.tx * lat, vx: p.tz * cu * 14, vy: .5, vz: -p.tx * cu * 14, life: 2, max: 2, col: '#d8f4ff', s: .25, g: 0, a: .7 }); } } }
      for (let i = 8; i < T.S.length - 8; i += 11) { // shafts of sunlight slanting down through the water, shimmering
        const p = T.S[i], sg = hash2(i, 61) < .5 ? -1 : 1, lat = sg * (p.E + 6 + hash2(i, 62) * 30), x = p.x + p.tz * lat, z = p.z - p.tx * lat;
        if (Math.hypot(x - eye[0], z - eye[2]) > 320) continue;
        const sh = .5 + .5 * Math.sin(t * .8 + i), w = 3 + hash2(i, 64) * 5;
        GL.draw('box', M4.chain(M4.T(x, p.y + 30, z), M4.RY(hash2(i, 63) * 3), M4.RZ(.22), M4.S(w, 110, .2)), '#a8ecff', .05 + .05 * sh, 1, 0, false);
        GL.draw('box', M4.chain(M4.T(x, p.y + 30, z), M4.RY(hash2(i, 63) * 3 + 1.57), M4.RZ(.22), M4.S(w * .7, 110, .2)), '#a8ecff', .04 + .04 * sh, 1, 0, false); }
      const cx = T.w * CELL / 2, cz = T.h * CELL / 2;
      { const a = t * .045, wx = cx + Math.cos(a) * 300, wz = cz + Math.sin(a) * 300, wy = T.midY + 55 + Math.sin(t * .3) * 8;   // a humpback whale, gliding round in a huge circle
        const R = M4.chain(M4.T(wx, wy, wz), M4.RY(-a), M4.RX(Math.sin(t * .6) * .08)), Wd = (prim, m, c) => GL.draw(prim, M4.mul(R, m), c, 1, 0, 4), fl = Math.sin(t * 1.2) * .35;
        Wd('sphere', M4.S(13, 11, 46), '#3d4f63'); Wd('sphere', M4.TRS(0, -3, 6, 0, 10, 6, 30), '#b9c4cc');
        for (const s2 of [-1, 1]) Wd('box', M4.chain(M4.T(s2 * 6, -2, 9), M4.RZ(s2 * (.5 + fl)), M4.T(s2 * 7, 0, 0), M4.S(14, .8, 4)), '#3d4f63');
        Wd('box', M4.chain(M4.T(0, 0, -21), M4.RX(fl), M4.T(0, 0, -5), M4.S(4, 3, 10)), '#3d4f63'); Wd('box', M4.chain(M4.T(0, 0, -21), M4.RX(fl), M4.T(0, 0, -10), M4.S(18, .8, 5)), '#3d4f63');
        for (const s2 of [-1, 1]) Wd('sphere', M4.TRS(s2 * 5.4, 1, 14, 0, .8, .8, .8), '#0b0e12'); }
      for (let i = 0; i < 16; i++) { // jellyfish drifting by the road, pulsing and glowing
        const p = T.S[Math.floor((i + .5) / 16 * (T.S.length - 1))], sg = i % 2 ? 1 : -1, lat = sg * (p.E + 6 + (i % 3) * 4), pu = Math.sin(t * 2.2 + i);
        const x = p.x + p.tz * lat + Math.sin(t * .3 + i) * 4, z = p.z - p.tx * lat + Math.cos(t * .25 + i) * 4, y = p.y + 6 + Math.sin(t * .5 + i * 2) * 3 + pu * .4, c = ['#ff8ad8', '#9a7aff', '#5ffff0'][i % 3];
        GL.draw('sphere', M4.TRS(x, y, z, 0, 3 + pu * .4, 1.8 - pu * .3, 3 + pu * .4), c, .55, .8, 0, false);
        for (let j = 0; j < 6; j++) { const an = j / 6 * 6.28; GL.draw('box', M4.TRS(x + Math.cos(an) * .9, y - 2.4, z + Math.sin(an) * .9, 0, .06, 3.6 + Math.sin(t * 3 + j) * .5, .06), c, .6, 1, 0, false); } }
      for (let f = 0; f < 4; f++) { // schools of little fish
        const p = T.S[Math.floor((f + .3) / 4 * (T.S.length - 1))], ang = t * (.35 + f * .08) * (f % 2 ? -1 : 1), fx0 = p.x + Math.cos(ang) * 22, fz0 = p.z + Math.sin(ang) * 22, fy = p.y + 9 + f * 2, head = -ang + (f % 2 ? 0 : Math.PI);
        for (let b = 0; b < 14; b++) { const ox = Math.sin(b * 2.3) * 3, oy = Math.cos(b * 1.7) * 1.5, oz = Math.cos(b * 3.1) * 3, R = M4.chain(M4.T(fx0 + ox, fy + oy, fz0 + oz), M4.RY(head + Math.sin(t * 8 + b) * .2));
          GL.draw('box', M4.mul(R, M4.S(.3, .55, 1.1)), f % 2 ? '#ffd23a' : '#3ab0ff', 1, .1, 0, false); GL.draw('box', M4.mul(R, M4.TRS(0, 0, -.7, 0, .06, .5, .4)), '#ff8a1f', 1, .1, 0, false); } }
      for (let i = 0; i < 3; i++) G.particles.push({ x: eye[0] + (Math.random() - .5) * 70, y: eye[1] - 12 + Math.random() * 6, z: eye[2] + (Math.random() - .5) * 70, vx: 0, vy: 2.2 + Math.random(), vz: 0, life: 6, max: 6, col: '#dff6ff', s: .16, g: 0, a: .7 });   // bubbles drifting up
    }
  }
  resetForRace() {
    this.balls = []; this.missiles = [];
    for (const p of this.pieces) { p.lastShot = null; p.exploded = false; p.fuse = 0; }
  }

  // ---- physics queries ----
  plankAt(pk, u) { // straight-line height along the run, plus any kicker (measured along the whole path, so it rises smoothly across joins)
    let y = pk.ay + (pk.by - pk.ay) * (u / pk.L); const D = pk.d0 + u;
    for (const k of this.plankKicks || []) if (D > k.at - 8 && D <= k.at + .01) y += k.h * Math.pow((D - (k.at - 8)) / 8, 1.8);
    return y;
  }
  // y (optional): the height of whatever is asking, so the sky planks only count as ground from above
  groundAt(x, z, y) {
    const inf = this.track.info(x, z);
    let h = inf && inf.inside ? inf.y : -Infinity;
    for (const pk of this.planks || []) { // the sky planks: a narrow floating shortcut
      const rx = x - pk.ax, rz = z - pk.az, u = rx * pk.dx + rz * pk.dz, v = rx * pk.dz - rz * pk.dx;
      if (u < 0 || u > pk.L || Math.abs(v) > pk.w / 2) continue;
      const g = this.plankAt(pk, u); if (y === undefined || y > g - 1.5) h = Math.max(h, g);
    }
    for (const dk of this.plankDiscs || []) if (Math.hypot(x - dk.x, z - dk.z) < dk.r && (y === undefined || y > dk.y - 1.5)) h = Math.max(h, dk.y);
    const Lt = this.track.lift;
    if (Lt) { const rx = x - Lt.x, rz = z - Lt.z, al = rx * Lt.tx + rz * Lt.tz, lt = rx * Lt.tz - rz * Lt.tx;
      if (Math.abs(al) < Lt.len / 2 + .4 && Math.abs(lt) < Lt.w + .3) { const c = this.track.cage(lt > 0 ? 1 : 0, this.track.time); if (y === undefined || y > c.y - 1.5) h = Math.max(h, c.y); } }
    for (const p of this.near(x, z)) {
      if (p.type === 'pit') { if (isFinite(h) && inRect(p, x, z)) return -Infinity; continue; }
      if (p.type === 'crumble') { if (isFinite(h) && inRect(p, x, z, -.3)) { const [lx, lz] = toLocal(p, x, z), i = Math.max(0, Math.min(3, Math.floor((lx / p.lw + .5) * 4))), j = Math.max(0, Math.min(2, Math.floor((lz / p.ld + .5) * 3)));
        if (Haz.crumbleSlab(p, this.track.time, i, j).y < -.5) return -Infinity; } continue; }
      if (p.type === 'trapdoor') { if (isFinite(h) && Haz.door(p, this.track.time) > .3 && inRect(p, x, z, -.2)) return -Infinity; continue; }
      const top = RAMPY[p.type]; if (!top) continue;
      const [lx, lz] = toLocal(p, x, z);
      if (Math.abs(lx) > p.lw / 2 || Math.abs(lz) > p.ld / 2) continue;
      const u = lz / p.ld + .5, base = p.onroad && isFinite(h) ? inf.y : p.by0 + (p.by1 != null ? (p.by1 - p.by0) * u : 0);
      h = Math.max(h, base + top(u, p));
    }
    return h;
  }
  // the slope under a point. Samples that fall off the edge (or up a sheer step) are ignored, so the road's edge
  // never looks like a wall: before, the ground far below the island made the edge a near-vertical slope that shoved cars about
  normalAt(x, z, y) {
    const e = .7, h0 = this.groundAt(x, z, y);
    if (!isFinite(h0)) return [0, 1, 0];
    const ok = v => isFinite(v) && Math.abs(v - h0) < e * 3.2;
    const slope = (a, b) => ok(a) && ok(b) ? (a - b) / (2 * e) : ok(a) ? (a - h0) / e : ok(b) ? (h0 - b) / e : 0;
    const dx = slope(this.groundAt(x + e, z, y), this.groundAt(x - e, z, y)), dz = slope(this.groundAt(x, z + e, y), this.groundAt(x, z - e, y));
    const l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  onPlank(x, z) {
    for (const pk of this.planks || []) { const rx = x - pk.ax, rz = z - pk.az, u = rx * pk.dx + rz * pk.dz; if (u >= 0 && u <= pk.L && Math.abs(rx * pk.dz - rz * pk.dx) <= pk.w / 2) return true; }
    return (this.plankDiscs || []).some(dk => Math.hypot(x - dk.x, z - dk.z) < dk.r);
  }
  surfaceAt(x, z) {
    if (this.flows && this.flows.length || this.track.chute) { const w = this.wetAt(x, z, this.track.time); if (w) return { type: 'water' }; }
    if (this.track.fords) { const inf = this.track.info(x, z); if (inf && inf.p.ford && inf.al < inf.p.E + 1) return { type: 'water' }; }
    if (this.planks && this.planks.length && this.onPlank(x, z)) return null;   // the sky planks drive like the road
    for (const p of this.near(x, z)) {
      if (PIECES[p.type].splash && inSplash(p, x, z)) return { type: p.type };
      if (p.type === 'boost' && inRect(p, x, z)) return { type: 'boost', dx: p.sin, dz: p.cos };
    }
    const inf = this.track.info(x, z);
    if (!inf) return null;
    if (inf.p.bouncy && inf.al < inf.p.E) return { type: 'bouncy' };
    if (inf.p.panel && inf.al < inf.p.E && this.track.solar(inf.p.panel, this.track.time) > .5) return { type: 'solar', dx: inf.p.tx, dz: inf.p.tz };   // riding a solar surge
    if (inf.p.surf && inf.al < inf.p.E) return { type: inf.p.surf };
    return !inf.road ? { type: 'grass' } : null;
  }
  addStatic(x, z, r, y0, y1) {
    const c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), r0 = Math.floor((z - r) / CELL), r1 = Math.floor((z + r) / CELL);
    for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
      const k = cc + rr * 4096; let a = this.statics.get(k); if (!a) this.statics.set(k, a = []); a.push([x, z, r, y0, y1]);
    }
  }
  // is (x, z) under a wave or the spillway's surge right now? returns the push direction [x, z] or null
  wetAt(x, z, t) {
    for (let k = 0; k < (this.flows || []).length; k++) { const fl = this.flows[k]; if (!fl.wave) continue;
      const al = (x - fl.x) * fl.tx + (z - fl.z) * fl.tz; if (Math.abs(al) > 11) continue;
      const c = this.track.flowAt(k, t); if (c <= 0) continue;
      const lt = ((x - fl.x) * fl.tz - (z - fl.z) * fl.tx) * fl.side, front = -fl.E - 4 + c * (fl.E * 2 + 8);
      if (-lt < front) return [-fl.tz * fl.side, fl.tx * fl.side, c > .9 && this.track.flowAt(k, t - .1) >= c ? -.6 : 1];   // inland while it rolls in; back towards the sea as it drains
    }
    const T = this.track, sg = T.surge && T.surge(t);
    if (sg && sg.front != null) { const inf = T.info(x, z); if (inf && inf.p.chute && inf.s < sg.front && inf.s > sg.back) return [inf.p.tx, inf.p.tz, 1.6]; }
    return null;
  }
  // the roller's surface moves sideways under you
  surfaceVel(x, z) {
    for (const p of this.near(x, z)) if (p.type === 'conveyor' && inRect(p, x, z, -.3)) return [p.sin * 13, 0, p.cos * 13];
    for (const p of this.near(x, z)) if (p.type === 'turntable') {
      const dx = x - p.x, dz = z - p.z, r = Math.hypot(dx, dz);
      if (r < p.lw / 2 - .3) { const w = Haz.spinRate(p); return [w * dz, 0, -w * dx]; }
    }
    const i = this.track.info(x, z);
    if (!i || i.gap) return null;
    if (i.p.roller < 0) return null;
    const ro = this.track.rollers[i.p.roller], hl = Math.hypot(ro.tx, ro.tz), v = ro.w * ro.R;
    return [-ro.tz / hl * v, 0, ro.tx / hl * v];
  }
  // solid shapes near (x, z) for the car body to collide with as a whole box:
  // circles [x, z, r, y0, y1, bumper] and boxes {x, z, cos, sin, hx, hz, y0, y1}
  solidsNear(x, z, fx = 0, fz = 0) {
    const circ = [], boxes = [], seen = new Set();
    for (const [qx, qz] of [[x, z], [x + fx * 2.2, z + fz * 2.2], [x - fx * 2.2, z - fz * 2.2]]) for (const p of this.near(qx, qz)) {
      if (seen.has(p)) continue; seen.add(p);
      // a box in the piece's own frame, matching what's drawn
      const lbox = (lx, lz, hx, hz, top) => { const [bx, bz] = toWorld(p, lx, lz); boxes.push({ x: bx, z: bz, cos: p.cos, sin: p.sin, hx, hz, y0: p.by - 1, y1: p.by + top, type: p.type }); };
      if (p.type === 'wall' || p.type === 'wall2') { lbox(0, 0, p.lw / 2, p.ld / 2, 3.3); continue; }
      if (p.type === 'fan') { lbox(0, -p.ld / 2 + 1.6, 2.75, .75, 5.2); continue; }
      if (p.type === 'sideram') { lbox(0, -p.ld / 2 + 1.2, 1.9, 1.3, 3.4); continue; }
      if (p.type === 'barrels') { lbox(0, -.6, 2.2, 1.5, 4.2); continue; }
      if (p.type === 'magnet') { lbox(0, 0, 2.35, .85, 6.8); continue; }
      if (p.type === 'wrecking') { for (const sg of [-1, 1]) lbox(sg * (p.lw / 2 - .5), 0, .55, 1.9, 14); continue; }
      if (p.type === 'piston') { for (let k = 0; k < 3; k++) { const h = Haz.piston(p, this.track.time, k); if (h > .12) lbox((k - 1) * p.lw / 3, 0, 2.1, 1.5, h * 2.8); } continue; }
      if (p.type === 'laser') { for (const sg of [-1, 1]) lbox(sg * (p.lw / 2 - .4), 0, .45, .45, 4.6); continue; }
      if (p.type === 'gate') { lbox(-p.lw / 2 + .6, 0, .75, .75, 2); lbox(p.lw / 2 - .3, 0, .25, .25, 1.2); }
      if (p.type === 'axe') { for (const sg of [-1, 1]) lbox(sg * (p.lw / 2 + .4), 0, .5, p.ld / 2 - .3, 11); continue; }
      if (p.type === 'hammer') { lbox(-p.lw / 2 - .3, 0, .9, 1.3, 3); continue; }
      if (p.type === 'roller') { for (const sg of [-1, 1]) lbox(sg * (p.lw / 2 + .2), 0, .45, 1.6, 2.6); continue; }
      if (p.type === 'silo') { lbox(0, 0, 2.3, 2.3, 1.1); continue; }
      const c0 = circ.length;
      if (p.type === 'bumper') circ.push([p.x, p.z, 1.8, 2, p]);
      else if (p.type === 'cannon') circ.push([p.x, p.z, 1.6, 2.6]);
      else if (p.type === 'turret') circ.push([p.x, p.z, 1.6, 3.4]);
      else if (p.type === 'tesla') circ.push([p.x, p.z, 1.05, 6.2]);
      if (p.type === 'windmill') circ.push([p.x, p.z, 1.1, 3.6]);   // just the hub: it was an invisible 9 m pillar above it
      else if (p.type === 'crusher') for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const [a, b] = toWorld(p, i * (p.lw / 2 - .3), j * (p.ld / 2 - .3)); circ.push([a, b, .45, 9]); }
      else if (p.type === 'claw') for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const [a, b] = toWorld(p, i * (p.lw / 2 - .4), j * (p.ld / 2 - .4)); circ.push([a, b, .5, 12]); }
      else if (p.type === 'paint') circ.push([p.x, p.z, 1.6, 3]);
      for (let k = c0; k < circ.length; k++) { const c = circ[k]; circ[k] = [c[0], c[1], c[2], p.by - 1, p.by + c[3], c[4]]; }
    }
    for (const b of this.popBumpers || []) if (Math.abs(b.x - x) < 8 && Math.abs(b.z - z) < 8) circ.push([b.x, b.z, b.r, b.y - 1, b.y + 3, b]);
    for (const b of this.slings || []) if (Math.abs(b.x - x) < 8 && Math.abs(b.z - z) < 8) circ.push([b.x, b.z, b.r, b.y - 1, b.y + 3, b]);
    const c0 = Math.floor(x / CELL), r0 = Math.floor(z / CELL);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const list = this.statics.get(c0 + dc + (r0 + dr) * 4096); if (!list) continue;
      for (const st of list) if (!circ.includes(st)) circ.push(st);
    }
    return { circ, boxes };
  }
  // horizontal push-out for a point at (x, y, z), or null: rails, the boom gate and the spinning tube's wall
  pointSolid(x, y, z) {
    const T = this.track, inf = T.info(x, z);
    // low rails along the edges (none near the finish)
    const cliff = inf && inf.p.ledge && (Math.sign(inf.lat) || 1) === inf.p.ledge;   // the cliff face along a ledge
    if (inf && !inf.gap && !inf.inside && (inf.p.rail || inf.p.tunnel || inf.p.yard || inf.p.court || inf.p.wallTop || inf.p.chute || cliff) && inf.al < inf.p.E + 2.5 && !(inf.b === 0 || inf.b === T.S.length - 1)) {
      const top = inf.y + (inf.p.tunnel || cliff ? 7.5 : inf.p.yard || inf.p.court || inf.p.wallTop || inf.p.chute ? 3.2 : inf.p.bouncy ? 3.6 : 1.9);   // a bit taller than it looks, so you can't hop it by riding along it
      if (y < top && y > top - 6) {
        const sg = Math.sign(inf.lat) || 1;
        return { nx: -sg * inf.p.tz, nz: sg * inf.p.tx, pen: inf.al - inf.p.E + .05 };
      }
    }
    if (this.track.traffic && this.track.traffic.length) for (const v of this.trafficNow(this.track.time)) {   // the motorway traffic is solid (always: the damage has a cooldown, the bodywork doesn't)
      if (v.fade < 1) continue;   // (still fading in at the far end: a ghost until it's properly there)
      const dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz > 64) continue;
      const al = dx * v.tx + dz * v.tz, lt = dx * v.tz - dz * v.tx, hl = v.len / 2 + .2, hw = (v.kind === 'car' ? 1 : 1.35) + .1;
      if (Math.abs(al) < hl && Math.abs(lt) < hw && y > v.y - 1 && y < v.y + (v.kind === 'car' ? 2.2 : 3.8)) {
        const pa = hl - Math.abs(al), pl = hw - Math.abs(lt);
        if (pa < pl) { const sg = Math.sign(al) || 1; return { nx: v.tx * sg, nz: v.tz * sg, pen: pa }; }
        const sg = Math.sign(lt) || 1; return { nx: v.tz * sg, nz: -v.tx * sg, pen: pl }; } }
    for (let k = 0; k < (this.krakens || []).length; k++) { const kr = this.krakens[k], K = this.track.krakenAt(k, this.track.time);   // the kraken's tentacle across the road is solid
      if (K.st === 3 || (K.st === 2 && K.v > .6) || (K.st === 4 && K.v < .2)) { const al = (x - kr.x) * kr.tx + (z - kr.z) * kr.tz, lt = (x - kr.x) * kr.tz - (z - kr.z) * kr.tx;
        if (Math.abs(al) < 2.4 && Math.abs(lt) < kr.E + 2 && y - kr.y < 3.2 && y > kr.y - 2) { const sg = Math.sign(al) || -1; return { nx: kr.tx * sg, nz: kr.tz * sg, pen: 2.4 - Math.abs(al) }; } } }
    { const Lt = this.track.lift; // the freight lift: gates at both ends of each cage, and walls down the sides and the middle
      if (Lt) { const rx = x - Lt.x, rz = z - Lt.z, al = rx * Lt.tx + rz * Lt.tz, lt = rx * Lt.tz - rz * Lt.tx, hl = Lt.len / 2;
        if (Math.abs(lt) < Lt.w + 9 && Math.abs(al) < hl + 1.5) { const k = lt > 0 ? 1 : 0, c = this.track.cage(k, this.track.time);
          if (Math.abs(lt) > Lt.w - .4 && al > -hl - .8 && al < hl + .8 && y < Lt.top + 5) { const sg = -Math.sign(lt); return { nx: Lt.tz * sg, nz: -Lt.tx * sg, pen: Math.min(1, Math.abs(lt) - (Lt.w - .4)) }; }   // no way past the cages down the sides
          if (Math.abs(al + hl) < .8 && !c.inTop && y > c.y - 1 && y < c.y + 5 && Math.abs(y - Lt.top - 1) > 4) return { nx: Lt.tx, nz: Lt.tz, pen: .8 - Math.abs(al + hl) };   // the cage's back wall, wherever it is
          if (Math.abs(al + hl) < .8 && !c.inTop && Math.abs(y - Lt.top - 1) < 4) { const sg = Math.sign(al + hl) || -1; return { nx: Lt.tx * sg, nz: Lt.tz * sg, pen: .8 - Math.abs(al + hl) }; }
          if (Math.abs(al - hl) < .8 && !c.inBot && y > c.y - 1 && y < c.y + 5) { const sg = Math.sign(al - hl) || 1; return { nx: Lt.tx * sg, nz: Lt.tz * sg, pen: .8 - Math.abs(al - hl) }; }
          if (Math.abs(al) < hl && y < Lt.top + 5 && y > Lt.bot - 2) {
            if (Math.abs(lt) < .5) { const sg = Math.sign(lt) || 1; return { nx: Lt.tz * sg, nz: -Lt.tx * sg, pen: .5 - Math.abs(lt) }; }
            if (Math.abs(lt) > Lt.w - .4) { const sg = -Math.sign(lt); return { nx: Lt.tz * sg, nz: -Lt.tx * sg, pen: Math.abs(lt) - (Lt.w - .4) }; } } } } }
    for (let k = 0; k < (this.gates || []).length; k++) { // a portcullis that's down
      const g = this.gates[k], al = (x - g.x) * g.tx + (z - g.z) * g.tz, lt = (x - g.x) * g.tz - (z - g.z) * g.tx;
      if (Math.abs(al) < .7 && Math.abs(lt) < g.E + 1 && y - g.y < 7 && y - g.y > -2 && this.track.portAt(k, this.track.time) < .3) { const sg = Math.sign(al) || 1; return { nx: g.tx * sg, nz: g.tz * sg, pen: .7 - Math.abs(al) }; }
    }
    for (const p of this.near(x, z)) {
      const ry = y - p.by;
      if (p.type === 'gate' && Haz.gate(p, this.track.time) < .35 && ry > -.5 && ry < 2) {
        const [lx, lz] = toLocal(p, x, z);
        if (lx > -p.lw / 2 && lx < p.lw / 2 && Math.abs(lz) < .45) { const sg = Math.sign(lz) || 1; return { nx: p.sin * sg, nz: p.cos * sg, pen: .45 - Math.abs(lz) }; }
      }
    }
    // the barriers along the edges of the tube's rocking floor
    if (inf && inf.p.spin >= 0 && !inf.gap && inf.al > inf.p.E - .5 && inf.al < inf.p.E + 3) {
      const p = inf.p, sg = Math.sign(inf.lat) || 1, ey = p.y + T.prof(p, sg * p.E, T.spinBank(p, T.time));
      if (y < ey + 2.4 && y > ey - 7) return { nx: -sg * p.tz, nz: sg * p.tx, pen: inf.al - (p.E - .5) + .05 };
    }
    // inside the spinning tube: its wall is solid all the way round
    if (inf && inf.p.spin >= 0 && !inf.gap) {
      const p = inf.p, R = T.tubeR(p), vy = y - (p.y + 1), rd = Math.hypot(inf.lat, vy);
      if (rd > R && rd < R + 4) {
        const ux = p.tz, uz = -p.tx, k = 1 / rd;
        return { nx: -(inf.lat * ux) * k, ny: -vy * k, nz: -(inf.lat * uz) * k, pen: rd - R };
      }
    }
    return null;
  }

  // what kills a car whose centre is at (x, y, z) at race time t; '' if nothing
  deadlyAt(x, z, y, t, ahead = 0) {
    if (!ahead && this.track.dbs.length) { const inf = this.track.info(x, z); if (inf && inf.p.db >= 0 && y < this.track.dbs[inf.p.db].y - (this.track.dbs[inf.p.db].clp ? 21 : 7.5)) return this.track.dbs[inf.p.db].clp ? 'FELL INTO THE GORGE' : 'FELL IN THE MOAT'; }
    if (ahead && this.track.rail && this.trainNear(x, z, y, t)) return 'HIT BY A TRAIN';
    if (ahead && this.shunters && this.shunters.length && this.shuntNear(x, z, y, t)) return 'HIT BY A TRAIN';   // where the trains will really be then, not just whether the barriers are down
    if (ahead) for (let k = 0; k < this.track.boulders.length; k++) {
      if (this.track.boulders[k].rev) continue;   // the temple ball comes at you: you dodge round it, braking doesn't help
      const b = this.boulderAt(k, t + ahead);
      if (b && Math.hypot(b.x - x, b.z - z) < b.r + 2.5) return 'SQUASHED';
    }
    for (let k = 0; k < (this.flows || []).length; k++) { // a lava surge across the road
      const fl = this.flows[k], al = (x - fl.x) * fl.tx + (z - fl.z) * fl.tz; if (fl.wave || Math.abs(al) > 5.6) continue;
      const lt = ((x - fl.x) * fl.tz - (z - fl.z) * fl.tx) * fl.side, c = this.track.flowAt(k, t + ahead), front = -fl.E - 1 + c * (fl.E * 2 + 2);
      if (c > .05 && -lt < front + (ahead ? 1.5 : 0) && Math.abs(y - fl.y) < 4) return 'MELTED';   // lt measured from the side it pours in from
    }
    if (ahead) for (let k = 0; k < (this.logs || []).length; k++) { const lg = this.logPos(k, t + ahead), al = (x - lg.x) * lg.tx + (z - lg.z) * lg.tz;   // a swinging log will be here
      if (Math.abs(al) < 4 && Math.hypot(x - lg.cx, z - lg.cz) < 3.4 && Math.abs(y + .5 - lg.cy) < 2.6) return 'LOGGED'; }
    for (let k = 0; k < (this.krakens || []).length; k++) { const kr = this.krakens[k], al = (x - kr.x) * kr.tx + (z - kr.z) * kr.tz;   // the kraken's tentacle across the road
      if (!ahead || Math.abs(al) > 6) continue; const st = this.track.krakenAt(k, t + ahead).st; /* only a warning for the AI: getting slammed hurts, it doesn't kill */ if ((st === 2 || st === 3 || (ahead && st === 1 && this.track.krakenAt(k, t + ahead).v > .7)) && Math.abs(y - kr.y) < 6) return 'KRAKENED'; }
    if (ahead) {
      const T2 = this.track;
      for (let k = 0; k < (T2.orcas || []).length; k++) { const st = T2.orcaAt(k, t + ahead); if (st.f < 0 && !st.warn) continue; const o = T2.orcas[k];
        if (Math.abs((x - o.x) * o.tx + (z - o.z) * o.tz) < 5 && Math.abs(y - o.y) < 6) return 'ORCA'; }
      for (let k = 0; k < (T2.vents || []).length; k++) { const v = T2.vents[k]; if (T2.ventAt(k, t + ahead) === 0) continue; if (Math.hypot(x - v.x, z - v.z) < 4.2 && Math.abs(y - v.y) < 5) return 'VENT'; }
      for (let k = 0; k < (this.gates || []).length; k++) { const g = this.gates[k], al = (x - g.x) * g.tx + (z - g.z) * g.tz, lt = (x - g.x) * g.tz - (z - g.z) * g.tx;
        if (Math.abs(al) < 3 && Math.abs(lt) < g.E + 1 && Math.abs(y - g.y) < 6 && this.track.portAt(k, t + ahead) < .45) return 'PORTCULLISED'; }
      for (let k = 0; k < (this.cats || []).length; k++) { const c = this.catShot(k, t + ahead);
        if (c.u > c.F - .2 && c.u < c.F + .35 && Math.hypot(x - c.tg[0], z - c.tg[2]) < 5.2 && Math.abs(y - c.tg[1]) < 5) return 'CATAPULTED'; }
    }
    const nearP = this.near(x, z); if (!nearP.length && !this.balls.length) return '';
    const gy = nearP.length ? this.track.height(x, z) : 0;
    for (const p of nearP) {
      const [lx, lz] = toLocal(p, x, z), ry = UPRIGHT.has(p.type) ? y - p.by : y - gy;
      switch (p.type) {
        case 'saw': if (ahead && ry < 4.5 && ry > -1 && Math.hypot(lx - Haz.sawX(p, t), lz) < 3.4) return 'SAWED'; break;
        case 'spikes': if (ahead && ry < 1.8 && Haz.spikeH(p, t) > .5 && Math.abs(lx) < p.lw / 2 + .6 && Math.abs(lz) < p.ld / 2 + .6) return 'SPIKED'; break;
        case 'flame': if (ahead && Haz.flame(p, t) && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 + 1.5) return 'TOASTED'; break;
        case 'minefield': if (ahead && Haz.mines(p).some(([mx, mz]) => Math.hypot(lx - mx, lz - mz) < 2.4)) return 'MINED'; break;
        case 'gate': if (ahead && Haz.gate(p, t) < .5 && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < 2.5) return 'GATED'; break;
        case 'shredder': if (ahead && ry < 1.5 && Haz.shredH(p, t) > .5 && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 + 1) return 'SHREDDED'; break;
        case 'crusher': if (Haz.crushY(p, t) < 2.2 && ry < 2.2 && Math.abs(lx) < p.lw / 2 - .4 && Math.abs(lz) < p.ld / 2 - .4) return 'CRUSHED'; break;
        case 'crumble': if (ahead && Haz.crumble(p, t)[0] !== 'ok' && Math.abs(lx) < p.lw / 2 + 1 && Math.abs(lz) < p.ld / 2 + 1) return 'CRUMBLED'; break;
        case 'tornado': if (ahead) { const [tx, tz] = Haz.twister(p, t); if (Math.hypot(lx - tx, lz - tz) < 8) return 'TWISTED'; } break;
        case 'trapdoor': if (ahead && Haz.door(p, t) > .2 && Math.abs(lx) < p.lw / 2 + 1 && Math.abs(lz) < p.ld / 2 + 1) return 'TRAPDOORED'; break;
        case 'laser': if (ahead && Haz.laserY(p, t) < 2 && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < 2.6) return 'LASERED'; break;
        case 'zapfloor': if (ahead) { const c = Haz.zapCell(p, lx, lz); if (c && Haz.zapLive(p, t, c[0], c[1])) return 'ZAPPED'; } break;
        case 'piston': if (ahead && Math.abs(lz) < 3) { const k = Math.round(lx / (p.lw / 3)) + 1; if (k >= 0 && k < 3 && Haz.piston(p, t, k) > .25 && Math.abs(lx - (k - 1) * p.lw / 3) < 2.8) return 'PISTONED'; } break;
        case 'tnt': if (ahead && !p.exploded && Math.hypot(lx, lz) < 4.5 && ry < 3) return 'BLOWN UP'; break;
        case 'axe': if (ahead) for (let k = 0; k < 3; k++) { const a = Haz.axeA(p, t, k); if (Math.abs(lz - (k - 1) * 3) < 1.8 && Math.abs(lx - Math.sin(a) * Haz.axeR) < 2.4 && Haz.axeTop - Math.cos(a) * Haz.axeR < 3.6) return 'AXED'; } break;
        case 'roller': if (ahead && Math.abs(lz) < 2.6 && Math.abs(lx - Haz.rollX(p, t)) < 3.2 && ry < 3) return 'ROLLED'; break;
        case 'hammer': if (ahead && Math.abs(lz) < 3 && (Haz.hammer(p, t) > .6 || Haz.hammerWarn(p, t)) && ry < 3) return 'HAMMERED'; break;
      }
    }
    if (ahead) for (const b of this.balls) {
      const bx = b.x + b.vx * ahead, bz = b.z + b.vz * ahead;
      if (Math.hypot(bx - x, bz - z) < 2 && Math.abs(y - b.y) < 2.2) return 'CANNONBALLED';
    }
    return '';
  }

  // traps that hurt rather than kill: [{dmg, why, pop: [wheel...], dv, fire}]
  hazardHits(car, t) {
    const out = [], cd = car.cd || (car.cd = {}), gy = this.track.height(car.x, car.z);
    const ready = (p, wait) => { if (t < (cd['h' + p.id] || 0)) return false; cd['h' + p.id] = t + wait; return true; };
    for (const p of this.near(car.x, car.z)) {
      const [lx, lz] = toLocal(p, car.x, car.z), ry = car.y - gy;
      if (p.type === 'saw' && ry < 4.5 && ry > -1 && Math.hypot(lx - Haz.sawX(p, t), lz) < 3.8 && ready(p, .5)) {
        const sx = Math.sign(lx - Haz.sawX(p, t)) || 1;
        out.push({ dmg: 55, why: 'SAWED IN HALF', pop: [Math.random() * 4 | 0], dv: [(p.cos * sx) * 14, 6, (-p.sin * sx) * 14] });
      }
      if (p.type === 'spikes' && ry < 1.8 && Haz.spikeH(p, t) > .5 && Math.abs(lx) < p.lw / 2 + .6 && Math.abs(lz) < p.ld / 2 + .6 && ready(p, .9))
        out.push({ dmg: 32, slow: .45, why: 'SPIKED', pop: [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 2), dv: [0, 6, 0] });
      if (p.type === 'shredder' && ry < 1.5 && Haz.shredH(p, t) > .5 && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 + .6 && ready(p, 1.5))
        out.push({ dmg: 15, slow: .6, why: 'SHREDDED', pop: [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 2) });
    }
    for (const p of this.near(car.x, car.z)) {
      const [lx, lz] = toLocal(p, car.x, car.z), ry = car.y - p.by;
      if (p.type === 'flame' && Haz.flame(p, t) === 1 && Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 + 1 && ry < 7 && ready(p, 1))
        out.push({ dmg: 15, why: 'TOASTED', fire: 6, dv: [0, 4, 0] });
      if (p.type === 'minefield') {
        p.armT = p.armT || [];
        Haz.mines(p).forEach(([mx, mz], i) => {
          if ((p.armT[i] || 0) > t || Math.hypot(lx - mx, lz - mz) > 2 || ry > 2.2) return;
          p.armT[i] = t + 6;
          const [wx, wz] = toWorld(p, mx, mz);
          out.push({ dmg: 32, why: 'MINED', dv: [(car.x - wx) * 3.2, 19, (car.z - wz) * 3.2], boom: [wx, p.by + .5, wz], pop: [Math.random() * 4 | 0] });
        });
      }
      if (p.type === 'sideram' && p.hitT > gameClock() - .05 && ready(p, .8)) out.push({ dmg: 20, why: 'RAMMED' });
      if (p.type === 'laser' && Math.abs(lx) < p.lw / 2 - .8 && Math.abs(lz) < 1.5 && Math.abs(Haz.laserY(p, t) - (ry + .7)) < .85 && ready(p, 1))
        out.push({ dmg: 24, why: 'LASERED', dv: [0, 3, 0] });
      if (p.type === 'zapfloor' && ry < 1.6) { const c = Haz.zapCell(p, lx, lz); if (c && Haz.zapLive(p, t, c[0], c[1]) && ready(p, 1.2)) out.push({ dmg: 7, why: 'ELECTROCUTED', stun: 1.6, dv: [0, 4, 0] }); }
      if (p.type === 'geyser' && Haz.geyser(p, t) === 1 && Math.hypot(lx, lz) < 3.2 && ry < 9 && ready(p, 1.2)) out.push({ dmg: 6, why: 'STEAMED' });
      if (p.type === 'barrels' && (car.cd['b' + p.id + 0] > t + .95 || car.cd['b' + p.id + 1] > t + .95) && ready(p, .9)) out.push({ dmg: 16, why: 'BARRELLED' });
    }
    if (car.trafHit && car.trafHit.t > t - .05 && !(cd.trafD > t)) { cd.trafD = t + 1; const kd = car.trafHit.kind; out.push({ dmg: kd === 'car' || kd === 'van' ? 10 : 18, why: kd === 'lorry' ? 'FLATTENED BY A LORRY' : kd === 'bus' ? 'HIT BY THE NIGHT BUS' : 'HEAD-ON COLLISION' }); }
    for (let k = 0; k < (this.krakens || []).length; k++) { const kr = this.krakens[k], K = this.track.krakenAt(k, t), al = (car.x - kr.x) * kr.tx + (car.z - kr.z) * kr.tz;
      if (K.st === 2 && K.v > .5 && Math.abs(al) < 3.2 && Math.abs(car.y - kr.y) < 6 && t > (cd['kr' + k] || 0)) { cd['kr' + k] = t + 1.5; out.push({ dmg: 32, why: 'KRAKENED', dv: [kr.tz * -kr.side * 10, 13, -kr.tx * -kr.side * 10] }); } }
    for (let k = 0; k < (this.cats || []).length; k++) { // a catapult boulder landing on you
      const c = this.catShot(k, t); if (c.u < c.F || c.u > c.F + .3 || t < (cd['cat' + k] || 0)) continue;
      const dx = car.x - c.tg[0], dz = car.z - c.tg[2], dd = Math.hypot(dx, dz);
      if (dd < 4.3 && Math.abs(car.y - c.tg[1]) < 4) { const kd = this.cats[k].kind; cd['cat' + k] = t + 1.5; out.push({ dmg: kd === 'ship' ? 30 : 38, why: kd === 'meteor' ? 'HIT BY A METEOR' : kd === 'ship' ? 'CANNONBALLED' : kd === 'lava' ? 'LAVA BOMBED' : 'CATAPULTED', dv: [dx / (dd + .3) * 9, 12, dz / (dd + .3) * 9] }); }
    }
    const T = this.track;
    for (let k = 0; k < (T.orcas || []).length; k++) { // an orca leaping across the road
      const st = T.orcaAt(k, t); if (st.f < .08 || st.f > .92 || cd['orca' + k] > t) continue;
      const P = T.orcaPos(k, st.f, st.sg); if (Math.hypot(car.x - P[0], car.z - P[2]) < 4.2 && Math.abs(car.y - P[1]) < 3.4) { const o = T.orcas[k];
        cd['orca' + k] = t + 1.5; out.push({ dmg: 24, why: 'BREACHED BY AN ORCA', dv: [o.tz * st.sg * 16, 9, -o.tx * st.sg * 16] }); }
    }
    for (let k = 0; k < (T.vents || []).length; k++) { // standing on a vent as it erupts
      const v = T.vents[k]; if (T.ventAt(k, t) < 1 || cd['vent' + k] > t) continue;
      if (Math.hypot(car.x - v.x, car.z - v.z) < 3.4 && Math.abs(car.y - v.y) < 6) { cd['vent' + k] = t + 1.2; out.push({ dmg: 12, why: 'BOILED BY A VENT', dv: [0, 24, 0] }); }
    }
    for (let k = 0; k < (this.gates || []).length; k++) { // caught under a portcullis as it slams
      const g = this.gates[k], al = (car.x - g.x) * g.tx + (car.z - g.z) * g.tz, lt = (car.x - g.x) * g.tz - (car.z - g.z) * g.tx, o = this.track.portAt(k, t);
      if (o < .5 && o > 0 && Math.abs(al) < 1.6 && Math.abs(lt) < g.E + 1 && Math.abs(car.y - g.y) < 4 && t > (cd['pc' + k] || 0)) {
        cd['pc' + k] = t + 1.5; const sg = Math.sign(car.vel[0] * g.tx + car.vel[2] * g.tz) || 1;
        out.push({ dmg: 30, why: 'PORTCULLISED', dv: [g.tx * sg * 9, 5, g.tz * sg * 9] });
      }
    }
    for (const b of this.balls) if (!b.hit && Math.hypot(b.x - car.x, b.z - car.z) < 3 && Math.abs(car.y - b.y) < 2.8) {
      b.hit = true; b.life = 0;
      out.push({ dmg: 45, why: 'CANNONBALLED', dv: [b.vx * .9, 9, b.vz * .9], boom: [b.x, b.y, b.z] });
    }
    return out;
  }

  // knock-back toys and launch pads; fx(kind, piece, car) reports events to the game
  // a guided bounce from where the car is to bumper k of bridge g (or, past the last bumper, onto the next table)
  hop(car, t, g, k, off = car.fly ? car.fly.off : 0, re = car.fly ? car.fly.re : 0) {
    const ch = this.chains[g], G0 = this.track.pinGaps[g], S = this.track.S;
    let x1, y1, z1;
    if (k < ch.length) { const b = ch[k]; x1 = b.x + ch.px * off; y1 = b.y + 2.2; z1 = b.z + ch.pz * off; }
    else { const L = S[G0.land]; x1 = L.x + L.tz * off * 1.6; y1 = L.y + 1.3; z1 = L.z - L.tx * off * 1.6; }
    const D = Math.hypot(x1 - car.x, z1 - car.z), hs = Math.hypot(car.vel[0], car.vel[2]), gA = PH.G * .72;
    const Tf = !ch.length ? Math.max(1.2, Math.min(3.2, D / 38)) : k === 0 ? Math.max(.6, Math.min(1.4, D / Math.max(16, hs))) : Math.max(.85, Math.min(1.5, D / 23));   // (no bumpers: one big launch)
    car.fly = { t0: t, Tf, g: gA, G: g, x0: car.x, y0: car.y, z0: car.z, vx: (x1 - car.x) / Tf, vz: (z1 - car.z) / Tf, vy: (y1 - car.y) / Tf + .5 * gA * Tf, k: k < ch.length ? k : -1, off, re };
    car.vel = [car.fly.vx, car.fly.vy, car.fly.vz]; car.w = [car.w[0] * .3, car.w[1] * .3, car.w[2] * .3];
  }
  // where a giant steel ball is: rolling down its lane, or lobbed back up the table in a big arc
  ballAt(B, t) {
    const T = this.track, S = T.S, a = S[B.a], b = S[B.b], len = b.s - a.s, V = 13, Tr = len / V, Tl = 3.4, P = Tr + Tl;
    const u = ((t + B.ph * P) % P + P) % P, laneAt = s0 => { const p = T.sampleAt(s0), lat = B.side * p.w * (.8 + .04 * Math.sin(s0 * .07 + B.side)); return [p.x + p.tz * lat, p.y + B.r, p.z - p.tx * lat, p]; };
    if (u < Tr) { const s0 = a.s + u * V, [x, y, z, p] = laneAt(s0); return { x, y, z, vx: p.tx * V, vy: 0, vz: p.tz * V, roll: s0 / B.r, ang: p.ang, air: false }; }
    const f = (u - Tr) / Tl, A = laneAt(b.s), C = laneAt(a.s);
    return { x: A[0] + (C[0] - A[0]) * f, y: A[1] + (C[1] - A[1]) * f + 4 * 42 * f * (1 - f), z: A[2] + (C[2] - A[2]) * f,
      vx: (C[0] - A[0]) / Tl, vy: 4 * 42 * (1 - 2 * f) / Tl, vz: (C[2] - A[2]) / Tl, roll: b.s / B.r + f * 9, ang: A[3].ang, air: true };
  }
  // is any train within reach of (x, z) at time t, give or take a car's length?
  trainNear(x, z, y, t, mA = 5, mS = 3) {
    const R = this.track.rail;
    for (let j = 0; j < R.n; j++) for (const dt of [-.2, 0, .2]) {
      const h = this.trainHead(j, t + dt), c0 = R.at(h - R.Lt / 2);
      if (Math.hypot(x - c0.x, z - c0.z) > R.Lt / 2 + 12) continue;
      for (let c = 0; c < 4; c++) {
        const q = R.at(h - 5.2 - c * 10.3), hl = Math.hypot(q.dx, q.dz) || 1, rx = x - q.x, rz = z - q.z;
        if (Math.abs(y - q.y) < 7 && Math.abs((rx * q.dx + rz * q.dz) / hl) < 5.6 + mA && Math.abs((rx * q.dz - rz * q.dx) / hl) < 3 + mS) return true;
      }
    }
    return false;
  }
  // the freight yard's shunting trains: each waits off one side of the road, slides across, waits, slides back
  shuntAt(sh, t) {
    const T2 = 2 * sh.A / sh.v, P = 2 * (sh.dw + T2), u = ((t + sh.ph) % P + P) % P, E = k => k * k * (3 - 2 * k), dE = k => 6 * k * (1 - k);
    if (u < sh.dw) return { off: -sh.A, v: 0 };
    if (u < sh.dw + T2) { const k = (u - sh.dw) / T2; return { off: -sh.A + 2 * sh.A * E(k), v: 2 * sh.A * dE(k) / T2 }; }
    if (u < 2 * sh.dw + T2) return { off: sh.A, v: 0 };
    const k = (u - 2 * sh.dw - T2) / T2; return { off: sh.A - 2 * sh.A * E(k), v: -2 * sh.A * dE(k) / T2 };
  }
  // is a shunter (give or take) at (x, z) at time t?
  shuntNear(x, z, y, t, mA = 3, mS = 2.5) {
    for (const sh of this.shunters || []) for (const dt of [-.2, 0, .2]) {
      const st = this.shuntAt(sh, t + dt), rx = x - sh.x, rz = z - sh.z, along = rx * sh.ax + rz * sh.az - st.off, side = rx * sh.az - rz * sh.ax;
      if (Math.abs(along) < sh.half + mA && Math.abs(side) < 1.7 + mS && Math.abs(y - sh.y) < 6) return true;
    }
    return false;
  }
  // ---- trains: three of them run round one big loop, nose to tail a third of the loop apart. head = metres along the loop
  trainHead(j, t) { const R = this.track.rail; return ((t * R.spd + j * R.L / R.n) % R.L + R.L) % R.L; }
  // where each train is relative to crossing k's warning zone: in it (and for how long), or how long since it left
  crossState(k, t) {
    const R = this.track.rail, tr = this.track.trains[k]; if (!R) return { on: false, since: 9, gone: 9 };
    const A = R.spd * 2.5, z0 = tr.sc - tr.E0 - 6, Z = 2 * (tr.E0 + 6) + R.Lt;
    let on = false, since = 0, gone = 99;
    for (let j = 0; j < R.n; j++) {
      const rel = ((this.trainHead(j, t) - z0) % R.L + R.L) % R.L;
      if (rel >= R.L - A) { on = true; since = Math.max(since, (rel - (R.L - A)) / R.spd); }
      else if (rel <= Z) { on = true; since = Math.max(since, (rel + A) / R.spd); }
      else gone = Math.min(gone, (rel - Z) / R.spd);
    }
    return { on, since, gone };
  }
  // barriers down and lights flashing from 2.5 s before a train reaches the road until it's gone
  trainWarn(k, t) { return this.crossState(k, t).on; }
  // how far down the barrier arms are, 0 (up) to 1 (across the road), with a little bounce as they land
  barrierDown(k, t) {
    const c = this.crossState(k, t), E = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.pow(1 - u, 3);
    if (c.on) { const u = c.since / .9, w = c.since - .9; return u < 1 ? E(u) : 1 - Math.abs(Math.sin(w * 10)) * .07 * Math.max(0, 1 - w * 2.5); }
    return 1 - E(c.gone / 1.2);
  }
  // pinball flippers: snap up, hold, drop back. 0 at rest, 1 fully up, and whether it's swinging up right now
  flipA(f, t) { if (f.launch) { const u = gameClock() - f.hitT; return u < .1 ? [u / .1, true] : u < .45 ? [1, false] : u < .85 ? [1 - (u - .45) / .4, false] : [0, false]; }
    const u = (t + f.ph) % 2.4; return u < .14 ? [u / .14, true] : u < .5 ? [1, false] : u < .95 ? [1 - (u - .5) / .45, false] : [0, false]; }
  flipDir(f, a) { // the bar's direction in the world: inward, swung from pointing back (rest) to pointing forward (up)
    const ang = -.5 + a * 1.05, inX = -f.side * f.dx, inZ = -f.side * f.dz, c = Math.cos(ang), s = Math.sin(ang);
    return [inX * c + f.tx * s, inZ * c + f.tz * s];
  }

  // the boulder rolls down its stretch of road every 11 seconds, weaving side to side
  // where swinging log k is: its centre, which way it hangs, and how fast it's sweeping sideways
  logPos(k, t) {
    const L = this.logs[k], a = this.track.logAng(k, t), a2 = this.track.logAng(k, t + .02), lat = Math.sin(a) * L.R;
    return { cx: L.x + L.nx * lat, cz: L.z + L.nz * lat, cy: L.py - Math.cos(a) * L.R, a, x: L.x, z: L.z, tx: L.tx, tz: L.tz, len: L.len, vl: (Math.sin(a2) - Math.sin(a)) * L.R / .02 };
  }
  boulderAt(k, t) {
    const T = this.track, B = T.boulders[k], per = B.per || 11, u = ((t + (B.hay ? B.ph : k * 4.3)) % per) / (per - 2.5), r = B.r || BOULDER_R;
    if (u > 1 || u < 0) return null;
    const back = B.hay || B.rev, s = back ? B.s1 - u * (B.s1 - B.s0) : B.s0 + u * (B.s1 - B.s0), p = T.sampleAt(s);   // hay bales (and the temple ball) roll back down the road towards you
    const lat = B.hay ? B.lat * p.w + Math.sin(u * 5 + k) * 1.2 : B.rev ? Math.sin(u * 4.3 + k) * p.w * .5 : Math.sin(u * 7 + k) * p.w * .45;
    const x = p.x + p.tz * lat, z = p.z - p.tx * lat, drop = B.rev ? 0 : Math.max(0, 1 - u * 25) * (B.hay ? 14 : 30);
    return { x, z, y: T.height(x, z) + r + drop, roll: (B.rev ? -1 : 1) * Math.abs(s - B.s0) / r, ang: p.ang, u, r, hay: B.hay, idol: B.rev };
  }
  trafficNow(t) { if (this._trT !== t) { this._trT = t; this._tr = this.track.trafficAt(t);
      for (const v of this._tr) { const q = this.track.sampleAt(v.s), lat = v.lane * q.w * .62; v.x = q.x + q.tz * lat; v.z = q.z - q.tx * lat; v.y = q.y; v.tx = q.tx; v.tz = q.tz; } }   // where each vehicle actually is, for bumping into
    return this._tr; }
  // catapult k's shot at time t: u = time since it threw, F = flight time, tg = where it lands
  catShot(k, t) {
    const c = this.cats[k], F = c.F || 1.9, tt = Math.max(0, t) + c.ph, n = Math.floor(tt / c.per), u = t < 0 ? 99 : tt - n * c.per;
    return { u, F, n, tg: c.tg[n % c.tg.length], per: c.per };
  }
  interact(car, t, dt, fx) {
    car.cd = car.cd || {};
    if ((this.flows && this.flows.length) || this.track.chute) { const w = this.wetAt(car.x, car.z, t);
      if (w && Math.abs(car.y - this.track.height(car.x, car.z)) < 3) { const k = (w[2] > 1 ? 16 : 18 * w[2]) * dt * (car.kb || 1);
        car.vel = [car.vel[0] + w[0] * k, car.vel[1], car.vel[2] + w[1] * k];
        if (speedOf(car) > 4 && Math.random() < dt * 10 && fx) fx('splash', null, car); } }
    for (let k = 0; k < (this.krakens || []).length; k++) { const kr = this.krakens[k], K = this.track.krakenAt(k, t), al = (car.x - kr.x) * kr.tx + (car.z - kr.z) * kr.tz;   // lying across the road: a big rubbery bump
      if (K.st === 3 && Math.abs(al) < 2.2 && Math.abs(car.y - kr.y) < 4 && !(car.cd['krb' + k] > t)) { const sg = Math.sign(al) || -1, kb = car.kb || 1; car.vel = [car.vel[0] * .4 + kr.tx * sg * 8 * kb, 7 * kb, car.vel[2] * .4 + kr.tz * sg * 8 * kb]; car.cd['krb' + k] = t + .6; fx && fx('crash', null, car); } }
    if (this.track.traffic && this.track.traffic.length && !(car.cd.traffic > t)) { // the oncoming traffic
      const T = this.track, inf = T.info(car.x, car.z);
      if (inf && inf.p.traffic) for (const v of this.trafficNow(t)) {
        if (v.fade < 1) continue;
        const q = T.sampleAt(v.s), lat = v.lane * q.w * .62, dl = (inf.lat - lat), ds = inf.s - v.s;
        if (Math.abs(ds) < v.len / 2 + 1.9 * (car.size || 1) && Math.abs(dl) < (v.kind === 'car' || v.kind === 'van' ? 1 : 1.3) + .95 * (car.size || 1) && Math.abs(car.y - q.y) < 4) {   // (the real outline: no hits from a near miss)
          const kb = car.kb || 1, fwd = car.vel[0] * q.tx + car.vel[2] * q.tz, sd = Math.sign(dl) || 1, keep = Math.max(-6, fwd * .25 - v.v * .5 * kb);   // shunted aside, most of your speed gone
          car.vel = [q.tx * keep + q.tz * sd * 11 * kb, 6 * kb, q.tz * keep - q.tx * sd * 11 * kb];
          car.w = v3.add(car.w, [(Math.random() - .5) * 4, (Math.random() - .5) * 6, (Math.random() - .5) * 4]);
          car.cd.traffic = t + 1.2; car.trafHit = { t, kind: v.kind }; fx && fx('crash', null, car); break;
        }
      }
    }
    if (this.drops && this.drops.length) for (const d of this.drops) if (Math.abs(car.x - d.x) < 2.6 && Math.abs(car.z - d.z) < 2.6 && Math.abs(car.y - d.y) < 3 && gameClock() - d.hitT > 5) { d.hitT = gameClock(); if (fx) fx('drop', d); }
    if (car.grab) { // held by a claw: it does the driving now
      const p = this.pieces.find(q => q.id === car.grab.id), g = car.grab, u = t - g.t0;
      if (!p) { car.grab = null; }
      else {
        const E = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
        const lift = E((u - .35) / .8), carry = E((u - 1.15) / 1.1);
        const lx = g.lx * (1 - carry), lz = g.lz + (p.ld / 2 - 1.5 - g.lz) * carry, y = p.by + g.y0 + lift * 8.5 + Math.sin(u * 7) * .15 * lift;
        const [x, z] = toWorld(p, lx + Math.sin(u * 5) * .3 * lift, lz), np = [x, y, z];
        car.vel = v3.mul(v3.sub(np, car.pos), 1 / Math.max(dt, 1e-3)); car.pos = np; car.x = x; car.y = y; car.z = z; car.w = v3.mul(car.w, .8);
        if (u > 2.35) { // let go: fling it the way the claw points
          car.vel = [p.sin * 24, 10, p.cos * 24]; car.w = [(Math.random() - .5) * 3, (Math.random() - .5) * 2, (Math.random() - .5) * 3];
          car.grab = null; car.cd[p.id] = t + 2.5; fx && fx('fling', p, car);
        }
        return;
      }
    }
    for (let j = 0; j < (this.logs || []).length; j++) { // a swinging log smashing into you
      const lg = this.logPos(j, t), rx = car.x - lg.cx, rz = car.z - lg.cz, al = rx * lg.tx + rz * lg.tz, lt = rx * lg.tz - rz * lg.tx, dy = car.y + .5 - lg.cy;
      if (Math.abs(al) > lg.len / 2 + 1.2 || Math.abs(lt) > 2.6 || Math.abs(dy) > 2.4 || t < (car.cd['lg' + j] || 0)) continue;
      const kb = car.kb || 1, sw = lg.vl, dir = Math.sign(sw) || Math.sign(lt) || 1, sp = Math.min(13, 6 + Math.abs(sw) * .45);
      car.vel = [car.vel[0] * .55 + lg.tz * dir * sp * kb, Math.max(car.vel[1], 3.5 * kb), car.vel[2] * .55 - lg.tx * dir * sp * kb];
      car.w = [(Math.random() - .5) * 1.5, dir * (2 + Math.random() * 2), (Math.random() - .5) * 1.5];
      car.cd['lg' + j] = t + 1.1; fx && fx('log', null, car);
    }
    for (let j = 0; j < (this.turbines || []).length; j++) { // a turbine blade sweeping through you
      const tb = this.turbines[j], rx = car.x - tb.x, rz = car.z - tb.z, along = rx * tb.tx + rz * tb.tz;
      if (Math.abs(along) > 2.4 || t < (car.cd['tb' + j] || 0)) continue;
      const u = rx * tb.nx + rz * tb.nz, v = car.y + .4 - tb.y, d = Math.hypot(u, v);
      if (d > tb.R + 1 || d < 1.5) continue;
      const phi = Math.atan2(v, u), th0 = t * tb.w + tb.ph;
      for (let k = 0; k < 3; k++) {
        const th = th0 + k * 2.0944; let dl = ((phi - th) % 6.2832 + 9.4248) % 6.2832 - 3.1416;
        if (Math.cos(dl) > 0 && d * Math.abs(Math.sin(dl)) < 1.7) {
          const sp = 9 + d * tb.w * .9, du = -Math.sin(th) * sp, dv = Math.cos(th) * sp;   // swept along with the blade
          car.vel = [car.vel[0] * .4 + tb.nx * du, Math.max(car.vel[1], dv * .6 + 6), car.vel[2] * .4 + tb.nz * du];
          car.w = [(Math.random() - .5) * 4, (Math.random() - .5) * 3, (Math.random() - .5) * 4];
          car.cd['tb' + j] = t + 1; fx && fx('knock', null, car); break;
        }
      }
    }
    if (this.track.fords && Math.hypot(car.vel[0], car.vel[2]) > 7 && Math.random() < dt * 14) { const inf = this.track.info(car.x, car.z); if (inf && inf.p.ford) fx && fx('splash', null, car); }
    if (this.gusts && this.gusts.length) { // crosswind on the exposed stretches
      const inf = this.track.info(car.x, car.z);
      if (inf && inf.p.gust && inf.al < inf.p.E + 2) { const g = this.track.gustAt(inf.s, t) * 19 * (car.contacts ? 1 : .85); car.vel[0] += inf.p.tz * g * dt; car.vel[2] -= inf.p.tx * g * dt; }
    }
    const kb = (car.kb || 1) * 1.45;   // balance pass: knock-back traps hit a lot harder
    for (let k = 0; k < this.track.boulders.length; k++) {
      const b = this.boulderAt(k, t); if (!b) continue;
      const d = [car.x - b.x, car.y - b.y, car.z - b.z], l = Math.hypot(...d);
      if (l < b.r + 1.5 && l > .01) {
        const n = d.map(v => v / l), pen = b.r + 1.5 - l;
        car.pos = [car.pos[0] + n[0] * pen, car.pos[1] + Math.max(0, n[1]) * pen, car.pos[2] + n[2] * pen]; car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];
        if (t > (car.cd['b' + k] || 0)) {
          car.cd['b' + k] = t + .8;
          const kk = b.hay ? .6 : 1; car.vel = [car.vel[0] + n[0] * 18 * kb * kk, car.vel[1] + 8 * kb * kk, car.vel[2] + n[2] * 18 * kb * kk];
          fx && fx('boulder', { x: b.x, y: b.y, z: b.z }, car);
        }
      }
    }
    const RL = this.track.rail;
    if (RL) for (let j = 0; j < RL.n; j++) { // getting hit by a train: test each carriage as a box
      const h = this.trainHead(j, t), c0 = RL.at(h - RL.Lt / 2);
      if (Math.hypot(car.x - c0.x, car.z - c0.z) > RL.Lt / 2 + 8) continue;
      for (let c = 0; c < 4; c++) {
        const q = RL.at(h - 5.2 - c * 10.3), hl = Math.hypot(q.dx, q.dz) || 1, fx0 = q.dx / hl, fz0 = q.dz / hl;
        const rx = car.x - q.x, rz = car.z - q.z, along = rx * fx0 + rz * fz0, side = rx * fz0 - rz * fx0, up = car.y - q.y;
        if (Math.abs(along) > 5.6 || Math.abs(side) > 3 || up > 5.5 || up < -2) continue;
        const sg = Math.sign(side) || 1, push = 3 - Math.abs(side);
        car.pos = [car.pos[0] + fz0 * sg * push, car.pos[1], car.pos[2] - fx0 * sg * push]; car.x = car.pos[0]; car.z = car.pos[2];
        if (t > (car.cd['tr' + j] || 0)) {
          car.cd['tr' + j] = t + 1.2;
          car.vel = [fx0 * RL.spd * .75 + fz0 * sg * 6, 11, fz0 * RL.spd * .75 - fx0 * sg * 6];
          car.w = [car.w[0] + (Math.random() - .5) * 6, car.w[1] + 4, car.w[2] + (Math.random() - .5) * 6];
          fx && fx('train', { x: car.x, y: car.y, z: car.z }, car);
        }
        break;
      }
    }
    for (const f of this.flippers || []) { // pinball flippers bat you down the table
      if (f.launch) continue;   // the launch flippers fire you, they don't swat you
      const [a, up] = this.flipA(f, t), [bx, bz] = this.flipDir(f, a), rx = car.x - f.x, rz = car.z - f.z;
      const along = rx * bx + rz * bz, perp = rx * bz - rz * bx;
      if (along > -.5 && along < f.len + 1 && Math.abs(perp) < 1.9 && Math.abs(car.y - f.y) < 3) {
        if (up && t > (car.cd['fl' + f.id] || 0)) {
          car.cd['fl' + f.id] = t + .5;
          const reach = Math.min(1, Math.max(.3, along / f.len));
          car.vel = [f.tx * 32 * reach * kb + bx * 4, 9, f.tz * 32 * reach * kb + bz * 4];
          car.w = [car.w[0], car.w[1] - f.side * 3, car.w[2]];
          f.hitT = t; fx && fx('flipper', f, car);
        } else { // resting: the bar is solid, and always pushes you out on its downhill side so nobody gets stuck behind it
          const fwd = bz * f.tx - bx * f.tz, sg = Math.sign(fwd) || 1, pen = 1.9 - perp * sg;
          car.pos = [car.pos[0] + bz * sg * pen, car.pos[1], car.pos[2] - bx * sg * pen]; car.x = car.pos[0]; car.z = car.pos[2];
          const vn = car.vel[0] * bz * sg - car.vel[2] * bx * sg; if (vn < 0) car.vel = [car.vel[0] - bz * sg * vn * 1.4, car.vel[1], car.vel[2] + bx * sg * vn * 1.4];
        }
      }
    }
    if (car.fly) { // bouncing across a bumper bridge: ride each arc unless something knocks you off it
      const F = car.fly, el = t - F.t0, ideal = [F.vx, F.vy - F.g * el, F.vz];
      if (v3.len(v3.sub(car.vel, ideal)) > 9) { // knocked mid-hop (another car, a shot): re-aim for the same bumper, twice at most
        if (F.re < 6) { F.re++; this.hop(car, t, F.G, F.k >= 0 ? F.k : this.chains[F.G].length); } else car.fly = null;
      } else if (F.k >= 0 && el >= F.Tf) { // landed on bumper k: it squashes, dings and springs you on to the next
        const b = this.chains[F.G][F.k]; b.hitT = gameClock();
        fx && fx('bumper', { x: b.x, y: b.y, z: b.z }, car);
        this.hop(car, t, F.G, F.k + 1);
      } else if (el > F.Tf + .35 || (el > .3 && car.contacts)) { car.fly = null; car.landT = t; }
      else {
        car.vel = ideal;
        const want = [F.x0 + F.vx * el, F.y0 + F.vy * el - .5 * F.g * el * el, F.z0 + F.vz * el], k = Math.min(1, 8 * dt);
        car.pos = car.pos.map((v, i) => v + (want[i] - v) * k); car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];
      }
    }
    if (this.track.pinGaps.length && !car.fly) { // drive off the end of a table and the first bumper of the bridge catches you
      const inf = this.track.info(car.x, car.z), S = this.track.S;
      if (inf && inf.al < inf.p.E + 14) for (let g = 0; g < this.track.pinGaps.length; g++) {
        const G0 = this.track.pinGaps[g], s0 = S[G0.i0 - 1].s;
        if (inf.p.pinGap === g && inf.s > S[G0.i0].s + 18 && car.y > Math.min(S[G0.i0 - 1].y, S[G0.i1 + 1].y) - 10 && t > (car.cd['pr' + g] || 0)) { // tumbling into the gap anywhere else: the bridge bounces you onto the far table
          car.cd['pr' + g] = t + 2; car.fly = null; this.hop(car, t, g, this.chains[g].length, 0, 0); continue;
        }
        if (inf.s < s0 - 4 || inf.s > S[G0.i0].s + 18) continue;
        if ((inf.p.pinGap >= 0 || !car.contacts) && car.y > S[G0.i0 - 1].y - 8 && car.y < S[G0.i0 - 1].y + 12 && (inf.p.pinGap >= 0 || inf.al > inf.p.E - .5 || inf.s > s0 - 1) && t > (car.cd['pc' + g] || 0)) { car.cd['pc' + g] = t + 5; car.fly = null; this.hop(car, t, g, 0, Math.max(-3.5, Math.min(3.5, inf.lat * .3)), 0);
          for (const f of this.flippers || []) if (f.launch && f.g === g) f.hitT = gameClock();   // the flippers fire
          for (const c of this.cannons || []) if (c.g === g) c.hitT = gameClock();             // (or the cannon does)
          fx && fx('launch', null, car); }
      }
    }
    for (let j = 0; j < (this.steel || []).length; j++) { // the giant steel balls
      const B = this.steel[j], q = this.ballAt(B, t), rx = car.x - q.x, ry = car.y - q.y, rz = car.z - q.z, d = Math.hypot(rx, ry, rz), R2 = B.r + 1.8;
      if (d > R2 || d < 1e-3) continue;
      const hd = Math.hypot(rx, rz) || 1, nx = rx / hd, nz = rz / hd, push = R2 - d;
      car.pos = [car.pos[0] + nx * push, car.pos[1], car.pos[2] + nz * push]; car.x = car.pos[0]; car.z = car.pos[2];
      if (t > (car.cd['bl' + j] || 0)) {
        car.cd['bl' + j] = t + .8; B.hitT = gameClock();
        const inf2 = this.track.info(car.x, car.z), p2 = inf2 ? inf2.p : null, sgn = inf2 ? -Math.sign(inf2.lat) || 1 : 0;
        const ix = p2 ? p2.tz * sgn : nx, iz = p2 ? -p2.tx * sgn : nz, dl = p2 ? [p2.tx, p2.tz] : [0, 0];   // always knocked inward and down the table, never off the edge
        car.vel = [ix * 9 + dl[0] * 16 + q.vx * .3, 7 + Math.max(0, q.vy) * .4, iz * 9 + dl[1] * 16 + q.vz * .3];
        car.w = [car.w[0] + (Math.random() - .5) * 4, car.w[1] + (Math.random() - .5) * 6, car.w[2] + (Math.random() - .5) * 4];
        fx && fx('ball', { x: car.x, y: car.y, z: car.z }, car);
      }
    }
    for (const sp of this.spinners || []) { // whizz under a spinner and it whirls
      const along = (car.x - sp.x) * sp.tx + (car.z - sp.z) * sp.tz, side = (car.x - sp.x) * sp.tz - (car.z - sp.z) * sp.tx;
      if (Math.abs(along) < 2.5 && Math.abs(side) < sp.w && car.y < sp.y) sp.wv = Math.max(sp.wv, 18 + v3.len(car.vel) * .5);
    }
    for (let j = 0; j < (this.shunters || []).length; j++) { // the freight yard's shunters
      const sh = this.shunters[j], st = this.shuntAt(sh, t), rx = car.x - sh.x, rz = car.z - sh.z, along = rx * sh.ax + rz * sh.az - st.off, side = rx * sh.az - rz * sh.ax;
      if (Math.abs(along) > sh.half + 1.2 || Math.abs(side) > 2.9 || Math.abs(car.y - sh.y - 1) > 4.5) continue;
      const sg = Math.sign(side) || 1, push = 2.9 - Math.abs(side);
      car.pos = [car.pos[0] + sh.az * sg * push, car.pos[1], car.pos[2] - sh.ax * sg * push]; car.x = car.pos[0]; car.z = car.pos[2];
      if (Math.abs(st.v) > 2 && t > (car.cd['sh' + j] || 0)) {
        car.cd['sh' + j] = t + 1.2; const dir = Math.sign(st.v);
        car.vel = [sh.ax * dir * (Math.abs(st.v) + 10), 9, sh.az * dir * (Math.abs(st.v) + 10)];
        car.w = [car.w[0] + (Math.random() - .5) * 6, car.w[1] + 5, car.w[2] + (Math.random() - .5) * 6];
        fx && fx('train', { x: car.x, y: car.y, z: car.z }, car);
      }
    }
    for (const c of this.curtains || []) { // a curtain of water across the ledge: it shoves you towards the drop and knocks you down
      const rx = car.x - c.x, rz = car.z - c.z, along = rx * c.tx + rz * c.tz, lat = rx * c.tz - rz * c.tx;
      if (Math.abs(along) > 2.6 || Math.abs(lat) > c.E + 3 || car.y > c.y + 9 || car.y < c.y - 4) continue;
      const k = -c.side * 52 * dt;
      car.vel = [car.vel[0] + c.tz * k, car.vel[1] - 14 * dt, car.vel[2] - c.tx * k];
      if (t > (car.cd.cur || 0)) { car.cd.cur = t + .8; fx && fx('curtain', { x: car.x, y: car.y, z: car.z }, car); }
    }
    { // the updraft: a column of air that floats you across the gorge
      const inf = this.track.info(car.x, car.z);
      if (inf && inf.p.updraft && inf.al < inf.p.w + 3 && car.y > inf.p.y - 30 && car.y < inf.p.y + 16) {
        const p = inf.p, want = p.y + 3.5 + Math.sin(t * 2 + p.i * .3) * .6, vt = car.vel[0] * p.tx + car.vel[2] * p.tz;
        car.vel[1] += (26 * .72 + (want - car.y) * 5 - car.vel[1] * 1.6) * dt;
        const push = (24 - vt) * 1.1 * dt, side = -inf.lat * .6 * dt;
        car.vel = [car.vel[0] + p.tx * push + p.tz * side, car.vel[1], car.vel[2] + p.tz * push - p.tx * side];
        car.w = v3.mul(car.w, Math.exp(-2 * dt)); car.floatT = .2;
      }
    }
    for (const p of this.magnets || []) {
      const dx = p.x - car.x, dz = p.z - car.z, d = Math.hypot(dx, dz);
      if (d < 26 && d > 2 && Math.abs(car.y - p.by) < 8) { const k = 30 * (1 - d / 26) * dt * kb / d; car.vel = [car.vel[0] + dx * k, car.vel[1], car.vel[2] + dz * k]; }
    }
    for (const p of this.near(car.x, car.z)) {
      const [lx, lz] = toLocal(p, car.x, car.z), ry = car.y - p.by, cd = car.cd[p.id] || 0;
      switch (p.type) {
        case 'wrecking': {
          const b = wreckBall(p, t), dx = car.x - b.x, dy = car.y - b.y, dz = car.z - b.z, d = Math.hypot(dx, dy, dz);
          if (d < 3.6) { const n0 = [dx / d, dy / d, dz / d], pen = 3.6 - d; car.pos = [car.pos[0] + n0[0] * pen, car.pos[1] + Math.max(0, n0[1]) * pen, car.pos[2] + n0[2] * pen]; car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2]; }
          if (d < 3.6 && t > cd) {
            const n = [dx / d, dy / d, dz / d];
            car.vel = [car.vel[0] + (n[0] * 14 + b.vx * 1.1) * kb, car.vel[1] + (10 + Math.max(0, n[1]) * 6) * kb, car.vel[2] + (n[2] * 14 + b.vz * 1.1) * kb];
            car.w = [car.w[0] + (Math.random() - .5) * 6, car.w[1] + (Math.random() - .5) * 6, car.w[2] + (Math.random() - .5) * 6];
            car.cd[p.id] = t + .6; p.hitT = gameClock(); fx && fx('knock', p, car);
          }
          break;
        }
        case 'windmill': {
          if (ry > 3.4) break;
          const a = Haz.mill(p, t);
          for (let k = 0; k < 3; k++) {
            const ca = Math.cos(a + k * 2.094), sa = Math.sin(a + k * 2.094), sd = segDist(lx, lz, 0, 0, ca * MILL_R, sa * MILL_R);
            if (sd < 1.7) { // shove the car clear of the arm
              const along = Math.max(0, Math.min(MILL_R, lx * ca + lz * sa)), ox = lx - ca * along, oz = lz - sa * along, ol = Math.hypot(ox, oz) || 1, pen = 1.7 - sd;
              const wx = (ox / ol) * p.cos + (oz / ol) * p.sin, wz = -(ox / ol) * p.sin + (oz / ol) * p.cos;
              car.pos = [car.pos[0] + wx * pen, car.pos[1], car.pos[2] + wz * pen]; car.x = car.pos[0]; car.z = car.pos[2];
            }
            if (sd < 1.7 && t > cd) {
              const along = Math.max(1, lx * ca + lz * sa), tl = [-sa * p.spinDir, ca * p.spinDir];
              const wx = tl[0] * p.cos + tl[1] * p.sin, wz = -tl[0] * p.sin + tl[1] * p.cos;
              const rx = ca * p.cos + sa * p.sin, rz = -ca * p.sin + sa * p.cos, sp = 10 + along * 2;
              car.vel = [car.vel[0] + (wx * sp + rx * 4) * kb, car.vel[1] + 8 * kb, car.vel[2] + (wz * sp + rz * 4) * kb];
              car.w = [car.w[0], car.w[1] + p.spinDir * 3, car.w[2]];
              car.cd[p.id] = t + .25; fx && fx('knock', p, car);
              break;
            }
          }
          break;
        }
        case 'geyser':
          if (Haz.geyser(p, t) === 1 && Math.hypot(lx, lz) < 3.2 && ry < 9 && t > cd) {
            car.vel = [car.vel[0] * .6, Math.max(car.vel[1], 24 * kb), car.vel[2] * .6]; car.w = v3.add(car.w, [(Math.random() - .5) * 3, (Math.random() - .5) * 4, (Math.random() - .5) * 3]);
            car.cd[p.id] = t + 1; p.hitT = gameClock(); fx && fx('spring', p, car);
          }
          break;
        case 'piston':
          for (let k = 0; k < 3; k++) { const h = Haz.piston(p, t, k), h2 = Haz.piston(p, t - .05, k);
            if (h > h2 && h < .95 && Math.abs(lx - (k - 1) * p.lw / 3) < 2.4 && Math.abs(lz) < 1.9 && ry < h * 2.8 + 1.2 && t > cd) {
              car.vel = [car.vel[0], Math.max(car.vel[1], 15 * kb), car.vel[2]]; car.w = v3.add(car.w, [(Math.random() - .5) * 4, 0, (Math.random() - .5) * 4]);
              car.cd[p.id] = t + .8; p.hitT = gameClock(); fx && fx('spring', p, car); } }
          break;
        case 'warp':
          if (Math.hypot(lx, lz) < 3.3 && ry < 2.2 && t > cd) { // zap: back down the track, same speed, same lane
            const T = this.track, inf = T.info(car.x, car.z);
            if (inf && !inf.gap) {
              let s2 = inf.s - 70; if (s2 < 0) s2 += T.L;
              const q = T.sampleAt(s2), lat = Math.max(-q.w * .6, Math.min(q.w * .6, inf.lat)), x = q.x + q.tz * lat, z = q.z - q.tx * lat, g = this.groundAt(x, z);
              if (isFinite(g)) {
                const sp = Math.min(30, speedOf(car)), h = Math.atan2(q.tx, q.tz);
                car.pos = [x, g + .9, z]; car.x = x; car.y = g + .9; car.z = z; car.q = qyaw(h); car.w = [0, 0, 0];
                car.vel = [Math.sin(h) * sp, 0, Math.cos(h) * sp];
                car.cd[p.id] = t + 2; p.hitT = gameClock(); fx && fx('warp', p, car);
              }
            }
          }
          break;
        case 'fan':
          if (Math.abs(lx) < p.lw / 2 && lz > -p.ld / 2 + 3 && lz < p.ld / 2 + 2 && ry < 7) {
            const k = 56 * dt * kb * (1 - (lz + p.ld / 2) / (p.ld + 2) * .45);
            car.vel = [car.vel[0] + p.sin * k, car.vel[1], car.vel[2] + p.cos * k];
          }
          break;
        case 'spring':
          if (Math.abs(lx) < p.lw / 2 && Math.abs(lz) < p.ld / 2 && ry < 1.9 && t > cd) {
            car.vel = [car.vel[0] * 1.05, Math.max(car.vel[1], 28), car.vel[2] * 1.05];
            car.cd[p.id] = t + .8; p.hitT = gameClock(); fx && fx('spring', p, car);
          }
          break;
        case 'sideram': { // the ram head shoots out along the piece
          const e = Haz.ram(p, t), hz = -p.ld / 2 + 2.6 + e * (p.ld - 4.2);
          if (Math.abs(lx) < 2.6 && Math.abs(lz - hz) < 1.9 && ry < 3.6 && e > .05 && t > cd) {
            car.vel = [car.vel[0] + p.sin * 34 * kb, car.vel[1] + 9 * kb, car.vel[2] + p.cos * 34 * kb];
            car.w = [car.w[0], car.w[1] + (Math.random() - .5) * 6, car.w[2]];
            car.cd[p.id] = t + .8; p.hitT = gameClock(); fx && fx('ram', p, car);
          }
          break;
        }
        case 'barrels':
          for (let k = 0; k < 2; k++) {
            const u = Haz.barrel(p, t, k); if (u < 0) continue;
            const bz = p.ld / 2 + 1 + u * 42, dx = lx, dz = lz - bz;
            if (Math.abs(dx) < 2.8 && Math.abs(dz) < 2.2 && ry < 3.2 && t > (car.cd['b' + p.id + k] || 0)) {
              car.cd['b' + p.id + k] = t + 1;
              const sx = Math.sign(dx) || 1;
              car.vel = [car.vel[0] + p.sin * 15 * kb + p.cos * sx * 5, car.vel[1] + 7 * kb, car.vel[2] + p.cos * 15 * kb - p.sin * sx * 5];
              fx && fx('barrel', p, car);
            }
          }
          break;
        case 'tnt':
          if (!p.exploded && Math.hypot(lx, lz) < 3.4 && ry < 3) { p.exploded = true; fx && fx('tnt', p, car); }
          break;
        case 'dozer': { // the blade shoves you the way it's going, hard
          const b = Haz.dozer(p, t);
          if (Math.abs(lz) < p.ld / 2 && ry < 3.2 && Math.abs(lx - b.x) < 1.6) {
            const dir = Math.abs(b.v) > 1 ? Math.sign(b.v) : Math.sign(lx - b.x) || 1, nlx = b.x + dir * 1.65;
            const [wx, wz] = toWorld(p, nlx, lz); car.pos = [wx, car.pos[1], wz]; car.x = wx; car.z = wz;
            const sideW = [p.cos * dir, -p.sin * dir], push = Math.max(Math.abs(b.v) * 1.5, 6) + 12;   // local +x in the world
            const along = car.vel[0] * p.sin + car.vel[2] * p.cos;
            car.vel = [sideW[0] * push + p.sin * along * .6, Math.max(car.vel[1], 7.5), sideW[1] * push + p.cos * along * .6];
            car.w = v3.add(car.w, [0, dir * 2, 0]);
            if (t > cd) { car.cd[p.id] = t + 1; fx && fx('dozer', p, car); }
          }
          break;
        }
        case 'turntable':
          { const dx = car.x - p.x, dz = car.z - p.z, r = Math.hypot(dx, dz); if (r < p.lw / 2 - .3 && ry < 1.5) { const w = Haz.spinRate(p); car.w = [car.w[0], car.w[1] + (w - car.w[1]) * Math.min(1, dt * 2.5), car.w[2]];
            const k = w * w * r * dt * .8; car.vel = [car.vel[0] + dx / (r || 1) * k, car.vel[1], car.vel[2] + dz / (r || 1) * k]; } }
          break;
        case 'crumble':
          if (Haz.crumble(p, t)[0] === 'ok' && inRect(p, car.x, car.z) && ry < 2 && (!p.crSent || t - p.crSent > 2)) { p.crSent = t; fx && fx('crumble', p, car); }   // (it re-arms once it has rebuilt)
          if (p.crSent && t - p.crSent > 2 && p.crT == null) p.crSent = 0;   // never heard back: try again
          break;
        case 'tornado': {
          const [tx, tz] = Haz.twister(p, t), dl = Math.hypot(lx - tx, lz - tz);
          if (car.twist && car.twist.id === p.id) {
            const u = t - car.twist.t0, [cx, cz] = toWorld(p, tx, tz), dx = car.x - cx, dz = car.z - cz, r = Math.hypot(dx, dz) || 1;
            if (u < 1.3) { // round and round, and up
              const want = 3.2, tang = [-dz / r * 15, dx / r * 15], pull = (want - r) * 4;
              car.vel = [tang[0] + dx / r * pull, Math.min(car.vel[1] + 30 * dt, 7), tang[1] + dz / r * pull];
              car.w = [car.w[0] * .9 + Math.sin(u * 9) * .4, 7, car.w[2] * .9];
            } else { // and out
              car.vel = [dx / r * 26 + (-dz / r) * 8, 12, dz / r * 26 + (dx / r) * 8]; car.twist = null; car.cd[p.id] = t + 3;
              fx && fx('twister', p, car);
            }
          } else if (dl < 5 && ry < 12 && t > cd) { car.twist = { id: p.id, t0: t }; }
          break;
        }
        case 'claw':
          if (!car.grab && Math.abs(lx) < 3.2 && lz > -p.ld / 2 + 1 && lz < -p.ld / 2 + 7.5 && ry < 3 && t > cd && t > (p.busyT || 0)) {
            car.grab = { id: p.id, t0: t, lx, lz, y0: car.y - p.by }; p.busyT = t + 3.2; p.heldBy = car.id;
            fx && fx('grab', p, car);
          }
          break;
        case 'axe': // a blade sweeping through you knocks you sideways the way it's swinging
          for (let k = 0; k < 3; k++) {
            const a = Haz.axeA(p, t, k), bx = Math.sin(a) * Haz.axeR, by2 = Haz.axeTop - Math.cos(a) * Haz.axeR, key = 'ax' + p.id + k;
            if (Math.abs(lz - (k - 1) * 3) < 1.5 && Math.abs(lx - bx) < 1.9 && ry < by2 + 1 && ry > by2 - 3.4 && t > (car.cd[key] || 0)) {
              const w = Math.cos(t * 1.6 + p.ph + k * 2.1) * 1.6 * 1.2, dir = Math.sign(w) || 1, sp = 8 + Math.abs(w) * 4;
              car.vel = [car.vel[0] * .5 + p.cos * dir * sp * kb, Math.max(car.vel[1], 6 * kb), car.vel[2] * .5 - p.sin * dir * sp * kb];
              car.w = [(Math.random() - .5) * 3, dir * 4, (Math.random() - .5) * 3];
              car.cd[key] = t + 1; p.hitT = gameClock(); fx && fx('axe', p, car);
            }
          }
          break;
        case 'roller': { // spikes and a few tonnes of log: tyres go, and you get bowled along with it
          const rx = Haz.rollX(p, t), v = Haz.rollV(p, t);
          if (Math.abs(lz) < 2.2 && Math.abs(lx - rx) < 2.4 && ry < 3 && t > cd) {
            const dir = Math.abs(v) > 1 ? Math.sign(v) : Math.sign(lx - rx) || 1;
            car.vel = [car.vel[0] * .6 + p.cos * dir * 12 * kb, Math.max(car.vel[1], 7 * kb), car.vel[2] * .6 - p.sin * dir * 12 * kb];
            car.cd[p.id] = t + 1.2; p.hitT = gameClock(); fx && fx('roller', p, car);
          }
          break;
        }
        case 'hammer': { // flattened under the head (or the handle) as it slams down
          const a = Haz.hammer(p, t);
          if (a > 1.1 && Math.abs(lz) < 2.4 && Math.abs(lx) < p.lw / 2 + 1 && ry < 3.2 && t > cd) {
            car.vel = [car.vel[0] * .25, -4, car.vel[2] * .25]; car.w = [(Math.random() - .5) * 2, (Math.random() - .5) * 2, (Math.random() - .5) * 2];
            car.cd[p.id] = t + 1.4; p.hitT = gameClock(); fx && fx('hammer', p, car);
          }
          break;
        }
        case 'launcher':
          if (Math.abs(lx) < p.lw / 2 - .6 && Math.abs(lz) < p.ld / 2 - .5 && ry < 3 && t > cd) {
            car.pos = [p.x + p.sin * 2, Math.max(car.pos[1], p.by + 2.2), p.z + p.cos * 2];
            car.vel = [p.sin * 46, 19, p.cos * 46]; car.w = [0, 0, 0];
            const h = p.yaw / 2, pt = -.18; car.q = [Math.sin(pt) * Math.cos(h), Math.sin(h) * Math.cos(pt), -Math.sin(pt) * Math.sin(h), Math.cos(h) * Math.cos(pt)];
            const l = Math.hypot(...car.q); car.q = car.q.map(v => v / l);
            car.cd[p.id] = t + 1.5; p.hitT = gameClock(); fx && fx('launch', p, car);
          }
          break;
      }
    }
  }

  updateHazards(t, dt, fx, cars) {
    for (const p of this.pieces) {
      if (p.type === 'tesla') {
        const u = (t + p.ph) % 2.6;
        if (u < p.lastU) { // a zap
          let best = null, bd = 19;
          for (const c of cars || []) { if (!c.alive || c.finished) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd && Math.abs(c.y - p.by) < 10) { bd = d; best = c; } }
          if (best) { p.zapT = t; p.zapTo = best.id; fx && fx('zap', p, best); }
        }
        p.lastU = u;
        continue;
      }
      if (p.type === 'paint') {
        const u = (t + p.ph) % 2.6;
        if (u < (p.lastU ?? 0)) {
          let best = null, bd = 34;
          for (const c of cars || []) { if (!c.alive || c.finished) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd && Math.abs(c.y - p.by) < 10) { bd = d; best = c; } }
          if (best) { p.blob = { t, to: best.id, T: .35 + bd / 60, from: [p.x, p.by + 3.2, p.z], at: [best.x + best.vel[0] * (.35 + bd / 60), best.y + 1, best.z + best.vel[2] * (.35 + bd / 60)] }; p.aim = Math.atan2(best.x - p.x, best.z - p.z); fx && fx('paintShot', p, best, p.blob.from); }
        }
        p.lastU = u;
        if (p.blob && !p.blob.done && t > p.blob.t + p.blob.T) { p.blob.done = true; const c = cars && cars.find(c => c.id === p.blob.to); if (c && c.alive && Math.hypot(c.x - p.blob.at[0], c.z - p.blob.at[2]) < 5) fx && fx('paintHit', p, c); else fx && fx('paintMiss', p, null, p.blob.at); }
        continue;
      }
      if (p.type === 'turret') {
        const u = (t + p.ph) % 3.2, firing = u > 1.6;
        let best = null, bd = 46;
        for (const c of cars || []) { if (!c.alive || c.finished) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd && Math.abs(c.y - p.by) < 12) { bd = d; best = c; } }
        if (best) { const want = Math.atan2(best.x - p.x, best.z - p.z); p.aim = (p.aim ?? want) + wrapAng(want - (p.aim ?? want)) * Math.min(1, dt * 6); }
        const shot = Math.floor(u * 5);
        if (firing && best && shot !== p.lastShot) { p.lastShot = shot; p.flash = t; fx && fx('turret', p, best, [p.x + Math.sin(p.aim) * 2, p.by + 3, p.z + Math.cos(p.aim) * 2]); }
        if (!firing) p.lastShot = -1;
        continue;
      }
      if (p.type === 'cannon') {
        const i = Haz.cannonIdx(p, t);
        if (p.lastShot === null) p.lastShot = i;
        if (i !== p.lastShot) {
          p.lastShot = i; p.fired = t;
          const [x, z] = toWorld(p, 0, 2.4);
          this.balls.push({ x, z, y: p.by + 1.8, vx: p.sin * 30, vz: p.cos * 30, life: 4 });
          fx && fx('cannon', p, null, [x, p.by + 1.8, z]);
        }
      }
      if (p.type === 'silo') { // a homing missile out of the hatch at the nearest car
        const i = Haz.siloIdx(p, t);
        if (p.lastShot === null || p.lastShot === undefined) p.lastShot = i;
        if (i !== p.lastShot) {
          p.lastShot = i;
          let best = null, bd = 70;
          for (const c of cars || []) { if (!c.alive || c.finished) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd && Math.abs(c.y - p.by) < 20) { bd = d; best = c; } }
          if (best) { (this.missiles = this.missiles || []).push({ x: p.x, y: p.by + 1.5, z: p.z, vx: 0, vy: 26, vz: 0, to: best.id, life: 4.5, age: 0 }); fx && fx('silo', p, best); }
        }
        continue;
      }
      if (p.type === 'tnt' && p.fuse > 0 && !p.exploded) { p.fuse -= dt; if (p.fuse <= 0) { p.exploded = true; fx && fx('tnt', p, null); } }
    }
    for (const b of this.balls) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      for (const p of this.near(b.x, b.z)) if ((p.type === 'wall' || p.type === 'wall2' || p.type === 'bumper') && inRect(p, b.x, b.z)) b.life = 0;
      const g = this.groundAt(b.x, b.z); if (isFinite(g)) b.y += (g + 1.6 - b.y) * Math.min(1, dt * 8); else b.y -= 20 * dt;
    }
    this.balls = this.balls.filter(b => b.life > 0);
    for (const m of this.missiles || []) { // straight up out of the silo, then turns and hunts its car down
      m.age += dt; m.life -= dt;
      const c = (cars || []).find(q => q.id === m.to), sp = 34;
      if (c && c.alive && m.age > .5) {
        const d = [c.x - m.x, c.y + .5 - m.y, c.z - m.z], l = Math.hypot(...d) || 1, k = Math.min(1, dt * 3.2);
        m.vx += (d[0] / l * sp - m.vx) * k; m.vy += (d[1] / l * sp - m.vy) * k; m.vz += (d[2] / l * sp - m.vz) * k;
        if (l < 2.6) { m.life = 0; m.hit = true; fx && fx('missile', null, c, [m.x, m.y, m.z]); }
      }
      m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
      const g = this.groundAt(m.x, m.z);
      if (m.age > .8 && isFinite(g) && m.y < g + .4) { m.life = 0; m.hit = true; fx && fx('missile', null, null, [m.x, g + .5, m.z]); }
      if (m.life <= 0 && !m.hit && m.life > -1) { m.life = -2; fx && fx('missile', null, null, [m.x, m.y, m.z]); }
    }
    if (this.missiles) this.missiles = this.missiles.filter(m => m.life > 0);
  }

  distanceField() {
    const T = this.track, D = Array.from({ length: T.h }, () => new Float64Array(T.w).fill(Infinity));
    const cost = Array.from({ length: T.h }, (_, r) => Float32Array.from({ length: T.w }, (_, c) => T.at(c, r) === ',' ? 2.2 : 1));
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.isRoad(c, r)) {
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) if (T.at(c + dc, r + dr) === ',') { cost[r][c] += .35; break; }
    }
    for (const k of this.trees.keys()) { const c = ((k % 4096) + 4096) % 4096, r = Math.round((k - c) / 4096); if (r >= 0 && r < T.h && c >= 0 && c < T.w) cost[r][c] += 40; }
    // herd the AI to the middle on (and just before) a log roller
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) {
      if (!T.walkable(c, r)) continue;
      const i = T.info((c + .5) * CELL, (r + .5) * CELL); if (!i) continue;
      const near = T.rollers.find(ro => i.s > T.S[ro.i0].s - 40 && i.s < T.S[ro.i1].s + 6);
      if (near) cost[r][c] += Math.pow(i.al / 8, 2) * 4;
    }
    const ADD = { geyser: [3, 0], piston: [3, 1], conveyor: [2, 0], laser: [4, 1], zapfloor: [3, 0], warp: [7, 1], saw: [5, 3], spikes: [4, 2], crusher: [4, 2], tnt: [8, 4], pit: [0, 2], cannon: [0, 1.5], wrecking: [3, 1], windmill: [3, 1.5],
      fan: [1.2, 0], bumper: [0, 2], wall: [0, 1.2], wall2: [0, 1.2], mud: [2, 0], sand: [3, 0], ice: [2, 0], boost: [-.6, 0], ramp: [1.2, 0], spring: [-.2, 0],
      shredder: [4, 1], flame: [4, 1], tesla: [0, 3], minefield: [5, 1], sideram: [3, 1], barrels: [2, 1.5], gate: [2, 0], turret: [0, 2.5], magnet: [0, 3], lava: [6, 1], glue: [3, 0], megaramp: [3, 0], bridge: [0, 0], launcher: [6, 0], trapdoor: [4, 1.5], claw: [3, 1], paint: [0, 2.5], dozer: [3, 1], turntable: [2, 0], crumble: [3, 1.5], tornado: [3, 1], axe: [5, 1], roller: [4, 1], hammer: [5, 1], silo: [0, 3] };
    for (const p of this.pieces) {
      const [inner, ring] = ADD[p.type] || [0, 0];
      for (const [c, r] of this.cellsUnder(p, 3)) cost[r][c] += ring;
      for (const [c, r] of this.cellsUnder(p, 0)) cost[r][c] = Math.max(.4, cost[r][c] + inner);
    }

    const heap = [];
    const push = (d, c, r) => { heap.push([d, c, r]); let i = heap.length - 1; while (i > 0) { const pi = (i - 1) >> 1; if (heap[pi][0] <= heap[i][0]) break; [heap[pi], heap[i]] = [heap[i], heap[pi]]; i = pi; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, rr = l + 1; let m = i;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) if (T.type[r][c] === 'F') { D[r][c] = 0; push(0, c, r); }
    while (heap.length) {
      const [d, c, r] = pop();
      if (d > D[r][c]) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nc < 0 || nr >= T.h || nc >= T.w || !this.passable(nc, nr)) continue;
        if (dr && dc && !(this.passable(c + dc, r) && this.passable(c, r + dr))) continue;
        const nd = d + cost[nr][nc] * (dr && dc ? 1.414 : 1);
        if (nd < D[nr][nc]) { D[nr][nc] = nd; push(nd, nc, nr); }
      }
    }
    return D;
  }
  distAt(x, z) {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (r < 0 || r >= this.track.h || c < 0 || c >= this.track.w) return 9999;
    const v = this.dist[r][c]; return isFinite(v) ? v : 9999;
  }

  // ---------------- meshes ----------------
  // how far the island's rocky underside hangs below the road at sample i, f = -1..1 across: deep in the middle, shallow at the edges
  underDepth(i, f, k) {
    const T = this.track, S = T.S;
    if (T.theme.key === 'sat') return 2.2;   // the satellite: a thin metal deck on a truss, not a lump of rock
    if (T.theme.key === 'deep') return 2.6;  // Atlantis: marble causeways on columns
    if (!this.underD) {
      const N = S.length, nz = x => { const i0 = Math.floor(x), u = x - i0, e = u * u * (3 - 2 * u); return hash2(i0, 77) * (1 - e) + hash2(i0 + 1, 77) * e; };
      const D = S.map((p, j) => 9 + 24 * nz(j / 22) + 8 * nz(j / 7 + 30));
      for (let j = 0; j < N; j++) { // shallow near the spinning tube and drawbridges, which move
        let m = 1; for (let d = -14; d <= 14; d++) { const q = S[j + d]; if (q && (q.spin >= 0 || q.db >= 0)) m = Math.min(m, Math.abs(d) / 14); }
        D[j] *= m * m;
      }
      this.underD = D;
    }
    const D = this.underD[i] || 0, c = Math.pow(Math.max(0, 1 - f * f), 1.1);
    const i0 = Math.floor(i / 3), u = i / 3 - i0, e = u * u * (3 - 2 * u), jag = hash2(i0, k) * (1 - e) + hash2(i0 + 1, k) * e;
    return 6.5 + D * c * (.75 + .5 * jag);
  }
  rockCol(depth, i, k) {
    if (this.track.theme.key === 'sat') return (k + (i >> 2)) % 3 ? [.55, .57, .6] : [.78, .62, .28];   // grey panels and gold foil
    const h = hash2(i * .37, k * 1.3) * .12 - .06, band = depth + Math.sin(i * .21 + k) * 1.4;
    const c = band < 9 ? [.42, .3, .2] : band < 14 ? [.48, .36, .25] : band < 19 ? [.43, .38, .34] : band < 26 ? [.5, .45, .4] : [.36, .33, .31];
    return c.map(v => Math.max(0, v + h));
  }
  buildTerrain(only = -1) {
    const T = this.track, S = T.S, N = S.length;
    const mk = () => ({ p: [], n: [], c: [] });
    const road = mk(), ground = mk();
    const spinRoad = T.spins.map(mk), spinGround = T.spins.map(mk);
    if (only >= 0) { const sp = T.spins[only]; for (let i = sp.i0; i <= sp.i1; i++) S[i].bank = T.spinBank(S[i], T.time); }
    const pits = this.pieces.filter(p => HOLE.has(p.type));
    const quad = (d, a, b, c2, e, col, want) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * want[0] + ny * want[1] + nz * want[2] < 0) { [b, e] = [e, b]; nx = -nx; ny = -ny; nz = -nz; }
      d.p.push(...a, ...b, ...c2, ...a, ...c2, ...e);
      for (let i = 0; i < 6; i++) { d.n.push(nx, ny, nz); d.c.push(col[0], col[1], col[2]); }
    };
    const pt = (p, lat, dy = 0) => [p.x + p.tz * lat, p.y + T.prof(p, lat, p.bank) + dy, p.z - p.tx * lat];
    const H = hexRGB, asphalt = H('#3a3f49'), white = H('#eceff2'), red = H('#e8323f'), dark = H('#16181d');
    const th = T.theme, g1 = H(th.grass[0]), g2 = H(th.grass[1]), dirt = H(th.dirt[0]), dirt2 = H(th.dirt[1]), lip = H(th.lip);
    const bc = [H('#ff4d5e'), H('#ffd23a'), H('#2f8cff'), H('#3ddc84')];
    const yel = H('#f0b429'), blk = H('#2a2d33'), dash = H('#d9dde2');
    const ice1 = H('#bfe6ff'), ice2 = H('#d8f1ff'), snow = H('#f2f7fb'), sand1 = H('#dcb877'), sand2 = H('#cfa964'), sandG = H('#c79a55');
    const blue = H('#2f8cff'), tube1 = H('#ffd23a'), tube2 = H('#2a2d33');
    const sat = th.key === 'sat', jung = th.key === 'jungle', je1 = H('#5e4a36'), je2 = H('#6c5640'), je3 = H('#4e3d2c'), jk1 = H('#8f8a76'), jk2 = H('#5e7f3e'), jl1 = H('#c58a2e'), jl2 = H('#4f7a2e');
    for (let i = 0; i < N - 1; i++) {
      const a = S[i], b = S[i + 1];
      if (a.gap || b.gap || (a.roller >= 0 && b.roller >= 0) || (a.db >= 0 && b.db >= 0)) continue;
      const sp = a.spin >= 0 && b.spin >= 0 ? a.spin : -1;
      if (only >= 0 ? sp !== only : sp >= 0) continue;
      for (const pass of [sp >= 0 ? 1 : 0]) {
      const R = pass ? spinRoad[sp] : road, Gd = pass ? spinGround[sp] : ground;
      const M = Math.ceil(2 * Math.max(a.E, b.E));
      for (let k = 0; k < M; k++) {
        const f0 = k / M - .5, f1 = (k + 1) / M - .5;
        const A0 = pt(a, f0 * 2 * a.E), A1 = pt(a, f1 * 2 * a.E), B0 = pt(b, f0 * 2 * b.E), B1 = pt(b, f1 * 2 * b.E);
        const mx = (A0[0] + B1[0]) / 2, mz = (A0[2] + B1[2]) / 2;
        if (pits.some(p => inRect(p, mx, mz))) continue;
        const lat = (f0 + f1) * (a.E + b.E) / 2, al = Math.abs(lat), w = (a.w + b.w) / 2, s = a.s + 1, hk = hash2(i, k);
        let col;
        const nz = (() => { const X = mx / 9, Z = mz / 9, i0 = Math.floor(X), j0 = Math.floor(Z), fx = X - i0, fz = Z - j0, ex = fx * fx * (3 - 2 * fx), ez = fz * fz * (3 - 2 * fz);
          return (hash2(i0, j0) * (1 - ex) + hash2(i0 + 1, j0) * ex) * (1 - ez) + (hash2(i0, j0 + 1) * (1 - ex) + hash2(i0 + 1, j0 + 1) * ex) * ez; })();
        const mixc = (c1, c2, f, j) => [0, 1, 2].map(n => (c1[n] + (c2[n] - c1[n]) * f) * (1 + (hk - .5) * j));   // smooth patches with a little grain, not a checkerboard
        if (sat && a.panel) { // a solar wing: dark blue cells in a silver grid, a silver frame round the edge
          const cx2 = Math.floor((al + 60) / 2.4), cz2 = Math.floor(s / 2.4), edgeF = al > a.E - 1.2, frame = cz2 % 5 === 0;
          col = edgeF ? H('#c9d0db') : frame ? H('#7d8696') : (cx2 + cz2) % 2 ? H('#17306f') : H('#1e3d8a'); }
        else if (al > w) col = a.pipe ? (hk < .5 ? snow : ice2) : mixc(g1, g2, nz, .06);
        else if (s > T.L - 8 && s < T.L - 2) col = ((Math.floor(s / 2) + Math.floor((lat + 100) / 2)) % 2) ? dark : white;
        else if (al > w - 1.4 && a.pin) col = (Math.floor(s / 3) % 2) ? H('#c9d0db') : H('#6b7280');   // chrome kerbs on the tables
        else if (sat && al > w - 1.4) col = (Math.floor(s / 2.5) % 2) ? yel : blk;   // hazard-striped edges
        else if (sat && a.spin >= 0) { // a solar panel: dark blue cells in a silver grid
          const gx = ((al + 40) % 2.2) / 2.2, gz = (s % 2.2) / 2.2, line = gx < .06 || gz < .06;
          col = line ? H('#aeb6c2') : mixc(H('#16285e'), H('#1d3678'), nz, .05); }
        else if (sat) { // the deck: brushed metal plates with seams and rivet lines
          const seam = (s % 6) < .3 || Math.abs(al - w * .5) < .15;
          col = seam ? H('#22272f') : mixc(H('#454d59'), H('#4f5866'), (Math.floor(s / 6) % 2) * .5 + nz * .5, .03); }
        else if (jung && al > w - 1.4) col = (Math.floor(s / 3) + (hk < .3 ? 1 : 0)) % 2 ? mixc(jk1, jk1, 0, .12) : mixc(jk2, jk2, 0, .12);   // old mossy kerb stones
        else if (jung) { // a packed-earth jungle road: patchy, with darker wheel ruts and fallen leaves
          const rut = Math.abs(al - w * .42) < 1.2 || Math.abs(al - w * .1) < .7;
          col = rut ? mixc(je3, je1, .3 + nz * .4, .06) : mixc(je1, je2, nz, .08); }
        else if (th.key === 'aurora' && al > w - 1.4) col = mixc(H('#f2f7fb'), H('#e4eef5'), nz, .05);   // snowbanks at the edges of the ice road
        else if (th.key === 'aurora' && !a.kick && !(s > T.L - 8)) { const tr = Math.abs(Math.abs(lat) - 2.6) < .7;   // ploughed ice: blue-grey, polished in the wheel tracks, cracked here and there
          col = al > w - 2.6 ? mixc(H('#c9d8e4'), H('#b9cbd9'), nz, .08) : tr ? mixc(H('#2c3a47'), H('#323f4c'), hk, .03) : mixc(H('#3a4958'), H('#435262'), nz, .05); }   // a dark ice road, snow blown along its edges
        else if (th.key === 'deep' && al > w - 1.2) col = (Math.floor(s / 2.4) % 2) ? H('#c9a64a') : H('#b8953a');   // a gold kerb
        else if (th.key === 'deep' && !a.kick && !(s > T.L - 8)) { const sl = Math.floor(s / 4.8), cl = Math.floor((lat + 100) / 4), jn = s % 4.8 < .25 || (lat + 100) % 4 < .2;   // marble paving slabs with gold inlay down the middle
          col = jn ? H('#16262b') : Math.abs(lat) < .3 ? H('#d9b24a') : mixc(H('#2e464d'), H('#36525a'), hash2(sl, cl), .05); }   // dark sea-green stone slabs, a gold line down the middle
        else if (al > w - 1.4) col = sp >= 0 ? ((Math.floor(s / 4) % 2) ? tube1 : tube2) : a.bankMul > 1 ? ((Math.floor(s / 4) % 2) ? blue : white) : (Math.floor(s / 4) % 2) ? red : white;
        else if (a.pin) { // lacquered playfield: deep navy in long panels, with cyan inlane lines
          if (Math.abs(al - w * .56) < .22) col = H('#33e6ff');
          else col = Math.floor(s / 16) % 2 ? H('#17114a') : H('#120d3a');
        }
        else if (a.surf === 'ice') col = hk < .6 ? ice1 : ice2;
        else if (a.surf === 'sand') col = hk < .5 ? sand1 : sand2;
        else if (al > w - 2.3 && al < w - 1.8) col = white;
        else if (al < .5 && Math.floor(s / 6) % 2 === 0 && s > 8) col = dash;
        else if (Math.abs(s - 8) < 1) col = white;
        else if (a.kick) col = (Math.floor(s / 2) % 2) ? yel : blk;
        else if (a.bouncy) col = bc[(Math.floor(s / 4) + Math.floor((lat + 40) / 5)) % 4];
        else { col = mixc(asphalt, asphalt, 0, .05 + .04 * nz);   // tarmac: darker, polished bands where the tyres run, a dusty lighter edge
          const wear = Math.max(0, 1 - Math.abs(al - w * .3) / 1.1) * .13 + Math.max(0, 1 - Math.abs(al - w * .66) / 1.2) * .1, dust = Math.max(0, (al - (w - 3.5)) / 1.4) * .07;
          col = [col[0] * (1 - wear) + dust, col[1] * (1 - wear) + dust, col[2] * (1 - wear) + dust * .9]; }
        if (a.pipe && al < w && Math.floor(s / 10) % 2 && al > w * .3 && al < w * .34) col = H('#ff3b4f');
        quad(al > w || a.surf ? Gd : R, A0, B0, B1, A1, col, [0, 1, 0]);
      }
      if (sp >= 0) for (const sg of [-1, 1]) { // the tube's floor has solid barriers along both edges that rock with it, so nobody slides off into the gap
        const ia = pt(a, sg * (a.E - .45)), ib = pt(b, sg * (b.E - .45)), oa = pt(a, sg * (a.E + .15)), ob = pt(b, sg * (b.E + .15)), hh = 1.7;
        const up = v => [v[0], v[1] + hh, v[2]], cb = (Math.floor(a.s / 4) % 2) ? tube1 : tube2, inn = [-sg * a.tz, 0, sg * a.tx];
        quad(R, ia, ib, up(ib), up(ia), cb, inn);
        quad(R, up(ia), up(ib), up(ob), up(oa), cb, [0, 1, 0]);
        quad(R, oa, ob, up(ob), up(oa), tube2, [-inn[0], 0, -inn[2]]);
      }
      for (const sg of [-1, 1]) {
        const At = pt(a, sg * a.E), Bt = pt(b, sg * b.E), out = [sg * a.tz, 0, -sg * a.tx];
        const Am = [At[0], At[1] - .7, At[2]], Bm = [Bt[0], Bt[1] - .7, Bt[2]];
        const dep = this.track.theme.key === 'deep' ? 2.6 : 6 + hash2(i, sg) * 3;
        quad(Gd, At, Bt, Bm, Am, a.pipe ? snow : lip, out);
        quad(Gd, Am, Bm, [Bt[0], b.y - dep, Bt[2]], [At[0], a.y - dep, At[2]], dirt, out);
      }
      // the island's underside: a rocky belly that bulges down under the middle, in layers of earth and stone
      const K = 10, bot = (p, k) => { const f = k / K * 2 - 1, lat = f * p.E; return [p.x + p.tz * lat, p.y - this.underDepth(p.i, f, k), p.z - p.tx * lat]; };
      for (let k = 0; k < K; k++) {
        const A0 = bot(a, k), A1 = bot(a, k + 1), B0 = bot(b, k), B1 = bot(b, k + 1), f = (k + .5) / K * 2 - 1, dm = a.y - (A0[1] + A1[1]) / 2;
        quad(Gd, A0, B0, B1, A1, this.rockCol(dm, i, k), [a.tz * f * 1.5, -1, -a.tx * f * 1.5]);
      }
      const cap = (p, dir, dd) => { for (let k = 0; k < K; k++) { const f0 = k / K * 2 - 1, f1 = (k + 1) / K * 2 - 1, Bk = bot(p, k), Bk1 = bot(p, k + 1);
        quad(dd, pt(p, f0 * p.E), pt(p, f1 * p.E), Bk1, Bk, this.rockCol(p.y - (Bk[1] + Bk1[1]) / 2, p.i, k + 50), [p.tx * dir, 0, p.tz * dir]); } };
      if (i === 0) cap(a, -1, Gd);
      if (i === N - 2) cap(b, 1, Gd);
      if (S[i + 2] && S[i + 2].gap) cap(b, 1, Gd);
      if (i > 0 && S[i - 1].gap) cap(a, -1, Gd);
      if (a.roller < 0 && b.roller >= 0) cap(b, 1, Gd);
      if (a.roller >= 0 && b.roller < 0) cap(a, -1, Gd);
      }
    }
    if (only >= 0) {
      const m = this.meshes;
      m.spinRoad = m.spinRoad || []; m.spinGround = m.spinGround || [];
      m.spinRoad[only] = GL.upload(spinRoad[only], m.spinRoad[only]);
      m.spinGround[only] = GL.upload(spinGround[only], m.spinGround[only]);
      return;
    }
    this.meshes.road = GL.upload(road, this.meshes.road);
    this.meshes.ground = GL.upload(ground, this.meshes.ground);
    T.spins.forEach((_, k) => this.buildTerrain(k));
  }

  buildDecor() {
    const T = this.track, S = T.S, N = S.length;
    const mk = () => ({ p: [], n: [], c: [] });
    const th = T.theme, glow = mk();
    const d = mk(), glass = mk(), roof = mk(), wat = mk(), sea = mk(),
      // open water: a fine grid (so the swell can roll it), centred on (x, z), w by l, at height y
      seaGrid = (x, z, w, l, y, col, cell = 14, ang = 0) => { const c3 = hexRGB(col), nx = Math.max(1, Math.round(w / cell)), nz = Math.max(1, Math.round(l / cell)), ca = Math.cos(ang), sa = Math.sin(ang);
        const P = (i, j) => { const u = -w / 2 + i * w / nx, v = -l / 2 + j * l / nz; return [x + u * ca + v * sa, y, z - u * sa + v * ca]; };
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1);
          for (const v of [a, c, b, a, e, c]) { sea.p.push(...v); sea.n.push(0, 1, 0); sea.c.push(...c3); } } }, spinDecor = T.spins.map(mk), tube = T.spins.map(mk), drum = T.rollers.map(mk);
    const addTo = (dst, name, m, col) => GL.addPrim(dst, name, m, col);
    const add = (name, m, col) => GL.addPrim(d, name, m, col);
    const edge = (p, lat) => [p.x + p.tz * lat, p.y + T.prof(p, lat, p.bank), p.z - p.tx * lat];
    // a box stretched between two points (for rails, walls and roof panels)
    const span = (dst, A, B, y0, h, th, col) => {
      const len = Math.hypot(B[0] - A[0], B[2] - A[2]), yaw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]);
      addTo(dst, 'box', M4.chain(M4.T((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + y0, (A[2] + B[2]) / 2), M4.RY(yaw), M4.RZ(Math.atan2(B[1] - A[1], len)), M4.S(len + .06, h, th)), col);
    };
    this.turbines = []; this.mills = [];
    const veil = mk();   // see-through glowing things: water, spray, the rainbow
    const TK = th.key || 'sky';
    const ROCKS = ['#6e6156', '#7b6a5a', '#5c544e', '#857563'], CLIFF = ['#8a6a4a', '#7b5a3c', '#9a7a5a', '#6e6156', '#857563', '#5c544e'];
    // trees of every sort the themes use
    const tree = (dst, x, y, z, s, kind, k) => {
      const v = .86 + hash2(k, 71) * .28, T3 = th.tree.map(c => shade(c, v)), tk = shade(th.trunk, .9 + hash2(k, 72) * .2), lean = (hash2(k, 73) - .5) * .08, rot = hash2(k, 74) * 6.28;
      const at = h => [x + Math.sin(rot) * lean * h, y + h, z + Math.cos(rot) * lean * h];   // a slight lean, each tree its own
      if (!kind) return;
      if (kind === 'palm') { // a tall ringed trunk curving up, a crown of long arching fronds with leaflets, coconuts and a few dead fronds
        const H2 = (7.5 + hash2(k, 76) * 3.5) * s, lean = .16 + hash2(k, 75) * .24, segs = 8, pts = [];
        for (let j = 0; j <= segs; j++) { const f = j / segs, bend = lean * H2 * f * f; pts.push([x + Math.sin(rot) * bend, y - .2 + H2 * f, z + Math.cos(rot) * bend]); }
        for (let j = 0; j < segs; j++) { const f = j / segs, r = (.46 - .2 * f) * s * (j === 0 ? 1.35 : 1);
          span(dst, pts[j], pts[j + 1], 0, r * 2, r * 2, j % 2 ? '#8f7a5c' : '#86704f'); }   // ringed by the alternating bands (the old ring cylinders cost more than the rest of the tree)
        const top = pts[segs], greens = ['#2f7a2a', '#3a8a30', '#4a9a36', '#5aa83c', '#6ab442'];
        const inf = T.info(x, z), stp = !inf || inf.al > inf.p.E + 40 ? 2 : 1;   // well away from the road: half as many, longer frond pieces and no leaflets
        for (let fr = 0; fr < 11; fr++) { const az = fr / 11 * Math.PI * 2 + rot * .7 + hash2(k, fr) * .35, old = fr % 6 === 5, ca = Math.cos(az), sa = Math.sin(az);   // long arching fronds
          let p = [top[0], top[1] + .15 * s, top[2]], el = old ? -.1 : .75 - hash2(k, fr + 20) * .35 - (fr % 2) * .25;
          for (let i = 0; i < 7; i += stp) { const L3 = (1.25 - i * .06) * s * stp, q = [p[0] + ca * Math.cos(el) * L3, p[1] + Math.sin(el) * L3, p[2] + sa * Math.cos(el) * L3], w = (i === 0 ? .7 : 1.9 - i * .22) * s, cc = old ? ['#a8963e', '#97853a', '#867434'][i % 3] : greens[Math.min(4, Math.floor(i * .75))];
            span(dst, p, q, 0, .05 * s, w, cc);   // a broad leaf blade, narrowing to the tip
            if (stp === 1 && i % 2 === 1) for (const sd of [-1, 1]) { const m = v3.mul(v3.add(p, q), .5), o = [m[0] - sa * sd * w * .62, m[1] - .32 * s, m[2] + ca * sd * w * .62]; span(dst, m, o, 0, .04 * s, .5 * s, cc); }   // the leaflets fanning down off each side
            p = q; el -= (old ? .42 : .24 + i * .02) * stp; } }
        for (let j = 0; j < 3; j++) { const az = j * 2.1 + rot; span(dst, [top[0], top[1] - .2 * s, top[2]], [top[0] + Math.cos(az) * .9 * s, top[1] - 2.6 * s, top[2] + Math.sin(az) * .9 * s], 0, .05 * s, .7 * s, '#7a5a32'); }   // dead fronds hanging down the trunk
        for (let j = 0; j < 4; j++) addTo(dst, 'lowsphere', M4.TRS(top[0] + Math.cos(j * 1.6 + rot) * .38 * s, top[1] - .35 * s, top[2] + Math.sin(j * 1.6 + rot) * .38 * s, 0, .42 * s, .46 * s, .42 * s), j % 2 ? '#5a3a1e' : '#4a3018');
        return;
      }
      if (kind !== 'cactus') { Nature.tree(dst, x, y, z, s, kind, k, th.tree, th.trunk); return; }
      if (false) {
      } else if (kind === 'cactus') {
        const g = T3[k % 3];
        addTo(dst, 'cyl', M4.TRS(x, y + 2.6 * s, z, 0, .9 * s, 5.2 * s, .9 * s), g); addTo(dst, 'sphere', M4.TRS(x, y + 5.2 * s, z, 0, .45 * s, .45 * s, .45 * s), g);
        for (const sd of [-1, 1]) { if (hash2(k, sd) < .25) continue; const hh = (1.8 + hash2(sd, k) * 1.4) * s;
          addTo(dst, 'box', M4.TRS(x + sd * .9 * s, y + hh, z, k, 1.6 * s, .7 * s, .7 * s), g);
          addTo(dst, 'cyl', M4.TRS(x + sd * 1.5 * s, y + hh + 1.1 * s, z, 0, .65 * s, 2.2 * s, .65 * s), g);
          addTo(dst, 'sphere', M4.TRS(x + sd * 1.5 * s, y + hh + 2.2 * s, z, 0, .32 * s, .32 * s, .32 * s), g); }
        if (hash2(k, 9) < .5) addTo(dst, 'sphere', M4.TRS(x, y + 5.6 * s, z, 0, .3 * s, .2 * s, .3 * s), '#ff5fa2');   // a flower on top
      }
    };
    // what stands by the road, theme by theme
    const prop = (p, sg, k) => {
      const [x, y, z] = edge(p, sg * (p.w + 3.6)), a = p.ang, col = (n, j) => n[j % n.length];
      const solid = (r, h) => this.addStatic(x, z, r, y - 2, y + h);
      if (TK === 'sky' || TK === 'neon') { // flag poles (neon: glowing posts)
        add('cyl', M4.TRS(x, y + 4, z, 0, .25, 8, .25), '#e8edf5'); solid(.4, 8);
        if (TK === 'neon') { for (let j = 0; j < 3; j++) addTo(glow, 'cyl', M4.TRS(x, y + 5 + j * 1.2, z, 0, 1.2, .25, 1.2), col(['#ff3ccf', '#33e6ff', '#ffd23a'], j + k)); }
        else add('box', M4.TRS(x - p.tx * 1.3, y + 7, z - p.tz * 1.3, a, .08, 1.4, 2.4), col(['#e8323f', '#2f8cff', '#ffd23a', '#3ddc84'], k));
      } else if (TK === 'alpine') {
        for (let j = 0; j < 3; j++) add('lowsphere', M4.TRS(x + (j - 1) * 1.6, y + .8 + (j === 1) * .5, z + hash2(k, j) * 1.4, k + j, 1.6 - (j % 2) * .4, 1.3, 1.5), col(['#8a8f98', '#9aa0a8', '#7a7f88'], j)); solid(2.2, 3);
      } else if (TK === 'falls') { // ferns and toadstools
        for (let j = 0; j < 6; j++) add('cone', M4.chain(M4.T(x, y + .5, z), M4.RY(j / 6 * 6.28 + k), M4.RX(1.1), M4.T(0, 1.2, 0), M4.S(.7, 2.6, .25)), col(th.tree, j));
        add('cyl', M4.TRS(x + 1.8, y + .4, z + .6, 0, .3, .8, .3), '#f4f0e6'); add('lowsphere', M4.TRS(x + 1.8, y + .9, z + .6, 0, .9, .45, .9), '#e8323f');
      } else if (TK === 'snow') { // snowmen
        add('sphere', M4.TRS(x, y + 1, z, 0, 1.3, 1.2, 1.3), '#f7fbff'); add('sphere', M4.TRS(x, y + 2.6, z, 0, .95, .9, .95), '#f7fbff'); add('sphere', M4.TRS(x, y + 3.8, z, 0, .65, .65, .65), '#f7fbff');
        const fx2 = -p.tz * sg, fz2 = p.tx * sg;   // facing the road
        add('cone', M4.chain(M4.T(x + fx2 * .8, y + 3.8, z + fz2 * .8), M4.RY(Math.atan2(fx2, fz2)), M4.RX(Math.PI / 2), M4.S(.18, .7, .18)), '#ff8a1f');
        add('cyl', M4.TRS(x, y + 4.5, z, 0, .7, .15, .7), '#1b1d22'); add('cyl', M4.TRS(x, y + 4.9, z, 0, .45, .8, .45), '#1b1d22');
        for (const e of [-.22, .22]) add('sphere', M4.TRS(x + fx2 * .58 + fz2 * e, y + 4, z + fz2 * .58 - fx2 * e, 0, .09, .09, .09), '#1b1d22');
        add('box', M4.chain(M4.T(x, y + 2.8, z), M4.RY(a), M4.RZ(.4), M4.S(3.4, .12, .12)), '#5a4032'); solid(1.3, 4);
      } else if (TK === 'desert') { // rocks, a bleached skull and a wonky signpost
        add('lowsphere', M4.TRS(x, y + .7, z, k, 1.8, 1.1, 1.4), '#b9774a'); add('lowsphere', M4.TRS(x + 1.4, y + .5, z + .8, k, 1, .7, 1), '#c98a5a');
        if (k % 2) { add('cyl', M4.chain(M4.T(x - 1.6, y + 1.5, z), M4.RZ(.12), M4.S(.2, 3, .2)), '#8a6a4a'); add('box', M4.TRS(x - 1.5, y + 2.6, z, a + .3, 1.8, .6, .12), '#a98454'); }
        else { add('sphere', M4.TRS(x - 1.4, y + .4, z, 0, .55, .45, .6), '#f4efe2'); for (const e of [-1, 1]) add('cone', M4.chain(M4.T(x - 1.4 + e * .6, y + .5, z), M4.RZ(-e * 1.2), M4.S(.12, .8, .12)), '#f4efe2'); }
        solid(1.6, 2);
      } else if (TK === 'castle') { // banners on tall poles, with a torch burning on top
        add('cyl', M4.TRS(x, y + 5, z, 0, .3, 10, .3), '#5a4632'); add('box', M4.TRS(x, y + 9.7, z, a, .9, .2, 2.6), '#5a4632');
        add('box', M4.TRS(x, y + 7, z, a, .12, 5.2, 2.2), col(['#c4202f', '#2f5bd1', '#e8b21f'], k)); add('box', M4.TRS(x, y + 7.2, z, a, .14, 1.2, .6), '#ffd23a');
        addTo(glow, 'cone', M4.TRS(x, y + 10.8, z, 0, .7, 1.4, .7), '#ffb21f'); solid(.4, 11);
      } else if (TK === 'mine') { // mine carts, timber props, ore heaps and lanterns
        const m3 = k % 4;
        if (m3 === 0) { add('box', M4.TRS(x, y + .9, z, a, 1.6, 1.1, 2.4), '#6a5040'); add('box', M4.TRS(x, y + 1.42, z, a, 1.4, .2, 2.2), '#3a3028');
          for (const o of [-.8, .8]) for (const sd of [-.75, .75]) add('cyl', M4.chain(M4.T(x + p.tx * o + p.tz * sd, y + .35, z + p.tz * o - p.tx * sd), M4.RY(a), M4.RZ(Math.PI / 2), M4.S(.6, .2, .6)), '#2a2d33');
          for (let j = 0; j < 4; j++) add('lowsphere', M4.TRS(x + (hash2(k, j) - .5) * .9, y + 1.6, z + (hash2(k, j + 4) - .5) * 1.6, j, .7, .5, .7), j % 2 ? '#c9a24a' : '#7a6a5a'); solid(1.3, 2); }
        else if (m3 === 1) { for (const o of [-1.4, 1.4]) add('box', M4.TRS(x + p.tx * o, y + 2, z + p.tz * o, a, .45, 4, .45), '#7a5a3a'); add('box', M4.TRS(x, y + 4.1, z, a, .5, .5, 3.6), '#6a4a2e');
          addTo(glow, 'sphere', M4.TRS(x - p.tz * sg * .4, y + 3.6, z + p.tx * sg * .4, 0, .35, .45, .35), '#ffc85a'); solid(.5, 4); }
        else if (m3 === 2) { for (let j = 0; j < 6; j++) add('lowsphere', M4.TRS(x + (hash2(k, j) - .5) * 3, y + .4, z + (hash2(k, j + 9) - .5) * 3, j, 1.6, 1, 1.6), ['#8a7a6a', '#6a5a4a', '#9a8a72', '#b08a3a'][j % 4]); solid(1.6, 1.4); }
        else { add('cyl', M4.TRS(x, y + 1.8, z, 0, .15, 3.6, .15), '#5a4a3a'); add('box', M4.TRS(x, y + 3.4, z, a, .1, .8, 2.4), '#ffd23a'); add('box', M4.TRS(x, y + 3.4, z, a, .12, .2, 2.4), '#15171c'); solid(.3, 3.5); }
      } else if (TK === 'city') { // street lights with glowing heads, and the odd bus stop
        add('cyl', M4.TRS(x, y + 4, z, 0, .25, 8, .25), '#3a3f4a'); add('box', M4.TRS(x - p.tz * sg * 1.2, y + 8, z + p.tx * sg * 1.2, a, .3, .2, 2.6), '#3a3f4a');
        addTo(glow, 'box', M4.TRS(x - p.tz * sg * 2.2, y + 7.8, z + p.tx * sg * 2.2, a, .6, .15, 1.2), '#ffe2a0'); solid(.4, 8);
        if (k % 3 === 0) { const [bx, by, bz] = edge(p, sg * (p.w + 5.5)); add('box', M4.TRS(bx, by + 1.4, bz, a, .3, 2.8, 4), '#9fb8c8'); add('box', M4.TRS(bx, by + 2.9, bz, a, 1.6, .2, 4.4), '#2f6fd8'); addTo(glow, 'box', M4.TRS(bx - p.tz * sg * .2, by + 1.8, bz + p.tx * sg * .2, a, .05, 1.4, 1.6), '#fff4d6'); }
      } else if (TK === 'jungle') { // temple ruins: mossy broken pillars, giant carved stone heads, tumbled blocks and flaming torches
        const stone = col(['#8f8a76', '#9a957f', '#857f6a'], k), moss = '#5e7f3e';
        if (k % 5 === 0) { // a giant stone head half sunk in the ground
          const [hx, hy, hz] = edge(p, sg * (p.w + 6.5)), H = M4.chain(M4.T(hx, hy, hz), M4.RY(a + (sg > 0 ? -Math.PI / 2 : Math.PI / 2)));
          add('box', M4.mul(H, M4.TRS(0, 2.6, 0, 0, 4.2, 5.4, 3.8)), stone); add('box', M4.mul(H, M4.TRS(0, 5.5, 0, 0, 4.4, .9, 4)), moss);
          for (const ex of [-1, 1]) { add('box', M4.mul(H, M4.TRS(ex * 1, 3.6, 1.92, 0, 1.1, .45, .1)), '#5a5646'); addTo(glow, 'box', M4.mul(H, M4.TRS(ex * 1, 3.6, 1.96, 0, .5, .22, .05)), '#ffb02a'); }
          add('box', M4.mul(H, M4.TRS(0, 2.7, 2.1, 0, .8, 1.2, .5)), shade(stone, .9));   // nose
          add('box', M4.mul(H, M4.TRS(0, 1.5, 1.95, 0, 2, .35, .1)), '#3a3428');            // mouth
          this.addStatic(hx, hz, 2.6, hy - 2, hy + 6);
        } else if (k % 3 === 0) { // a torch on a carved post
          add('box', M4.TRS(x, y + 1.6, z, a, .7, 3.2, .7), stone); add('cone', M4.TRS(x, y + 3.5, z, 0, 1, .7, 1), '#4a3a2a');
          addTo(glow, 'cone', M4.TRS(x, y + 4.2, z, k, .7, 1.4, .7), '#ff8a1f'); addTo(glow, 'cone', M4.TRS(x, y + 4.1, z, k, .4, .9, .4), '#ffd23a');
          solid(.5, 4);
        } else { // a broken pillar and a tumbled block or two, with moss
          const hgt = 2.5 + hash2(k, 3) * 4.5;
          add('cyl', M4.TRS(x, y + hgt / 2, z, 0, 1.6, hgt, 1.6), stone); add('cyl', M4.TRS(x, y + hgt + .15, z, 0, 1.7, .3, 1.7), moss);
          for (let j = 0; j < 3; j++) add('cyl', M4.TRS(x, y + .9 + j * 1.6, z, 0, 1.72, .18, 1.72), shade(stone, .85));
          if (hash2(k, 5) < .6) { const [bx, by, bz] = edge(p, sg * (p.w + 5.5)); add('box', M4.TRS(bx + p.tx * 2, by + .7, bz + p.tz * 2, a + k, 2.2, 1.4, 1.6), shade(stone, .95)); add('box', M4.TRS(bx + p.tx * 2, by + 1.45, bz + p.tz * 2, a + k, 2.1, .12, 1.5), moss); }
          solid(.9, hgt);
        }
      } else if (TK === 'beach') { // parasols and deck chairs, and a lifeguard tower now and then
        const pc = col(['#ff4d5e', '#ffd23a', '#2f8cff', '#3ddc84', '#ff8a1f'], k);
        add('cyl', M4.TRS(x, y + 1.5, z, 0, .12, 3, .12), '#f4f4f4'); add('cone', M4.TRS(x, y + 3.1, z, 0, 4, 1.2, 4), pc); add('cone', M4.TRS(x, y + 3.12, z, .4, 3.8, 1.1, 3.8), '#ffffff');
        for (const o of [-1.2, 1.2]) add('box', M4.chain(M4.T(x + p.tx * o, y + .45, z + p.tz * o), M4.RY(a + Math.PI / 2), M4.RZ(.3), M4.S(1.8, .12, .8)), pc);
        if (k % 4 === 0) { const [lx, ly, lz] = edge(p, sg * (p.w + 6)); for (const [i2, j2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add('cyl', M4.TRS(lx + i2 * .8, ly + 1.8, lz + j2 * .8, 0, .15, 3.6, .15), '#f4f4f4');
          add('box', M4.TRS(lx, ly + 3.8, lz, a, 2.4, 1.4, 2.4), '#ff4d5e'); add('wedge', M4.TRS(lx, ly + 4.9, lz, a, 2.8, .8, 2.8), '#f4f4f4'); }
        solid(.4, 3);
      } else if (TK === 'aurora') { // the ice road: striped marker poles, ice crystals, little ice-fishing huts, snowdrifts
        const m = k % 4, dx = -p.tz * sg, dz = p.tx * sg;
        if (m === 0) { for (const o of [-1.2, 1.2]) { const X = x + p.tx * o, Z = z + p.tz * o; for (let j = 0; j < 5; j++) add('cyl', M4.TRS(X, y + .4 + j * .8, Z, 0, .16, .8, .16), j % 2 ? '#ffffff' : '#e8323f'); addTo(glow, 'box', M4.TRS(X + dx * .1, y + 3.6, Z + dz * .1, a, .2, .3, .05), '#ffb21f'); }
          add('lowsphere', M4.TRS(x - dx * 1.5, y + .2, z - dz * 1.5, k, 4, 1.2, 2.4), '#eef4f9'); solid(.6, 4); }
        else if (m === 1) { for (let j = 0; j < 3; j++) { const X = x + p.tx * (j - 1) * 2, Z = z + p.tz * (j - 1) * 2, r2 = .9 + hash2(k, j) * .8;   // dark boulders with snow caps
            add('lowsphere', M4.TRS(X, y + r2 * .5, Z, k + j, r2 * 2, r2 * 1.4, r2 * 1.8), '#4a5664'); add('lowsphere', M4.TRS(X, y + r2 * 1.05, Z, k + j, r2 * 1.7, r2 * .55, r2 * 1.5), '#f0f5f9'); }
          solid(1.8, 2.4); }
        else if (m === 2) { const [hx, hy, hz] = edge(p, sg * (p.w + 6)), M = M4.chain(M4.T(hx, hy, hz), M4.RY(a + (hash2(k, 3) - .5) * .5));
          add('box', M4.mul(M, M4.TRS(0, 1.2, 0, 0, 2.6, 2.4, 3.2)), col(['#9a3a2a', '#2f5a8a', '#3a6a3a'], k)); add('wedge', M4.mul(M, M4.TRS(0, 2.85, 0, 0, 3, 1, 3.6)), '#f2f6fa');
          addTo(glow, 'box', M4.mul(M, M4.TRS(-1.31 * sg, 1.4, 0, 0, .05, .8, .9)), '#ffb84a'); add('box', M4.mul(M, M4.TRS(.8, 3.4, -.8, 0, .3, 1.2, .3)), '#3a3a3a');
          add('cyl', M4.mul(M, M4.TRS(-1.6 * sg, .03, 1.8, 0, 1.4, .05, 1.4)), '#0c2a3c'); this.addStatic(hx, hz, 2.2, hy - 2, hy + 3.5); }
        else { for (let j = 0; j < 3; j++) add('lowsphere', M4.TRS(x + p.tx * (j - 1) * 2.4, y + .4, z + p.tz * (j - 1) * 2.4, k + j, 2.6 + j * .6, 1.1 + (j % 2) * .6, 1.8), j % 2 ? '#eef4f9' : '#e2ecf4'); solid(1.6, 1.6); }
      } else if (TK === 'deep') { // the sea floor of Atlantis: coral, giant clams, broken columns, anemones, treasure
        const m = k % 5;
        if (m === 0) { add('lowsphere', M4.TRS(x, y + .9, z, k, 2.4, 1.8, 2.2), col(['#ff8a6a', '#e86aa8', '#ffb03a'], k)); for (let j = 0; j < 3; j++) add('cyl', M4.chain(M4.T(x + p.tx * (j - 1) * 2.4, y + 1.6, z + p.tz * (j - 1) * 2.4), M4.RY(a + j), M4.RX(Math.PI / 2), M4.S(2.6, .08, 3.2)), col(['#a14bff', '#ff4a8a', '#ff9a3a'], j + k)); solid(1.8, 2.6); }
        else if (m === 1) { const M = M4.chain(M4.T(x, y + .6, z), M4.RY(a + k)); add('sphere', M4.mul(M, M4.S(3.4, 1, 2.6)), '#8a7aa0'); add('sphere', M4.mul(M, M4.chain(M4.T(0, .3, -.6), M4.RX(-.9), M4.T(0, 0, .9), M4.S(3.4, 1, 2.6))), '#9a8ab0');
          addTo(glow, 'sphere', M4.mul(M, M4.TRS(0, .5, 0, 0, .7, .7, .7)), '#f4f0ff'); solid(1.8, 2); }
        else if (m === 2) { add('cyl', M4.TRS(x, y + 3, z, 0, 1.6, 6, 1.6), '#e9e3d3'); add('box', M4.TRS(x, y + 6.2, z, a, 2.2, .5, 2.2), '#c9a64a');
          add('cyl', M4.chain(M4.T(x + p.tx * 3, y + .8, z + p.tz * 3), M4.RY(a + .4), M4.RZ(Math.PI / 2), M4.S(1.6, 4.5, 1.6)), '#ddd6c4'); solid(1, 6.5); }
        else if (m === 3) { for (let j = 0; j < 3; j++) { const X = x + p.tx * (j - 1) * 2.2, Z = z + p.tz * (j - 1) * 2.2, cc = col(['#ff6a9a', '#7affc9', '#ffd23a'], j + k);
            add('cyl', M4.TRS(X, y + .5, Z, 0, .9, 1, .9), '#c9506a'); for (let q = 0; q < 8; q++) { const an = q * .785; add('cyl', M4.chain(M4.T(X + Math.cos(an) * .3, y + 1.4, Z + Math.sin(an) * .3), M4.RZ(Math.cos(an) * .5), M4.RX(-Math.sin(an) * .5), M4.S(.12, 1.2, .12)), cc);
              addTo(glow, 'sphere', M4.TRS(X + Math.cos(an) * .6, y + 1.95, Z + Math.sin(an) * .6, 0, .13, .13, .13), cc); } } solid(1.6, 2); }
        else { const M = M4.chain(M4.T(x, y, z), M4.RY(a + .3)); add('box', M4.mul(M, M4.TRS(0, .7, 0, 0, 2.4, 1.4, 1.5)), '#6a4628'); add('box', M4.mul(M, M4.chain(M4.T(0, 1.4, -.75), M4.RX(-.7), M4.T(0, .1, .75), M4.S(2.5, .3, 1.55))), '#7a5230');
          for (const bx of [-1.1, 1.1]) add('box', M4.mul(M, M4.TRS(bx, .7, 0, 0, .15, 1.45, 1.55)), '#c9a64a'); addTo(glow, 'box', M4.mul(M, M4.TRS(0, 1.45, 0, 0, 2, .1, 1.2)), '#ffd25a'); solid(1.4, 1.8); }
      } else if (TK === 'sat') { // on the satellite's deck: comms masts with blinking beacons, thruster quads, little dishes, radiator fins
        const m = k % 4;
        if (m === 0) { add('cyl', M4.TRS(x, y + 4, z, 0, .25, 8, .25), '#c9d0db'); for (let j = 1; j < 4; j++) add('box', M4.TRS(x, y + j * 2, z, a, 1.6 - j * .3, .08, .08), '#c9d0db'); addTo(glow, 'sphere', M4.TRS(x, y + 8.2, z, 0, .45, .45, .45), '#ff2a2a'); solid(.4, 8); }
        else if (m === 1) { add('box', M4.TRS(x, y + .8, z, a, 2.2, 1.6, 2.2), '#d8b24a'); for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add('cone', M4.chain(M4.T(x + ox * 1.3, y + .8, z + oz * 1.3), M4.RZ(-ox * 1.57), M4.RX(oz * 1.57), M4.S(.6, .8, .6)), '#4a4f58'); solid(1.3, 1.6); }
        else if (m === 2) { add('cyl', M4.TRS(x, y + 1.5, z, 0, .3, 3, .3), '#9aa1ab'); add('cone', M4.chain(M4.T(x, y + 3.4, z), M4.RY(a + 1), M4.RX(-.9), M4.S(3.6, .9, 3.6)), '#e8edf5'); add('cyl', M4.chain(M4.T(x, y + 3.4, z), M4.RY(a + 1), M4.RX(-.9), M4.T(0, 1.2, 0), M4.S(.12, 2.2, .12)), '#9aa1ab'); solid(1, 4); }
        else { for (let j = 0; j < 5; j++) add('box', M4.TRS(x + p.tx * (j - 2) * .9, y + 1.6, z + p.tz * (j - 2) * .9, a + Math.PI / 2, 3.2, 3.2, .08), '#e8edf5'); add('box', M4.TRS(x, y + .15, z, a, 1.2, .3, 4.6), '#5a6068'); solid(1.8, 3.2); }
      } else if (TK === 'moon') { // antennas, little habitat domes and solar panels
        if (k % 2) { add('cyl', M4.TRS(x, y + 3, z, 0, .2, 6, .2), '#c9d0db'); add('cone', M4.chain(M4.T(x, y + 6.2, z), M4.RX(.6), M4.S(2.2, .6, 2.2)), '#e8edf5'); addTo(glow, 'sphere', M4.TRS(x, y + 6.6, z, 0, .3, .3, .3), '#ff3b2f'); solid(.4, 6); }
        else { add('sphere', M4.TRS(x, y, z, 0, 5, 4.4, 5), '#e8edf5'); addTo(glow, 'box', M4.TRS(x - p.tz * sg * 2.4, y + 1, z + p.tx * sg * 2.4, a, .05, .6, 1.6), '#9fe7ff');
          for (const o of [-3.6, 3.6]) add('box', M4.chain(M4.T(x + p.tx * o, y + 1.2, z + p.tz * o), M4.RY(a), M4.RX(.5), M4.S(2.4, .08, 1.6)), '#1f3a8a'); solid(2.4, 3); }
      } else if (TK === 'farm') { // hay bales, a bit of fence, and sheep
        add('cyl', M4.chain(M4.T(x, y + 1, z), M4.RY(a), M4.RX(Math.PI / 2), M4.S(2, 1.8, 2)), '#e8c15a'); add('cyl', M4.chain(M4.T(x, y + 1, z), M4.RY(a), M4.RX(Math.PI / 2), M4.S(1.5, 1.85, 1.5)), '#d4a840');
        for (let j = -2; j <= 2; j++) { const [fx, fy, fz] = edge(p, sg * (p.w + 5.4)); add('box', M4.TRS(fx + p.tx * j * 2, fy + .7, fz + p.tz * j * 2, a, .2, 1.4, .2), '#8a6a4a'); }
        { const [fx, fy, fz] = edge(p, sg * (p.w + 5.4)); for (const hh of [.5, 1.1]) add('box', M4.TRS(fx, fy + hh, fz, a, .12, .16, 8.4), '#a3805a'); }
        for (let j = 0; j < 2; j++) { if (hash2(k, j + 5) < .4) continue; const sx = x + p.tx * (3 + j * 3) - p.tz * sg * .5, sz = z + p.tz * (3 + j * 3) + p.tx * sg * .5, ya = a + j;
          add('lowsphere', M4.TRS(sx, y + .9, sz, ya, .9, .75, 1.2), '#f6f3ea'); add('box', M4.chain(M4.T(sx + Math.sin(ya) * 1.1, y + 1.1, sz + Math.cos(ya) * 1.1), M4.RY(ya), M4.S(.5, .55, .6)), '#2a2d33');
          for (const [lx, lz] of [[-.4, -.6], [.4, -.6], [-.4, .6], [.4, .6]]) add('box', M4.chain(M4.T(sx, y + .3, sz), M4.RY(ya), M4.T(lx, 0, lz), M4.S(.15, .6, .15)), '#2a2d33'); }
        solid(1.2, 2);
      } else if (TK === 'rail') { // railway signals
        add('cyl', M4.TRS(x, y + 3.5, z, 0, .25, 7, .25), '#3a3f4a'); add('box', M4.TRS(x, y + 6.6, z, a, .7, 2.2, .7), '#1b1d22');
        addTo(glow, 'sphere', M4.TRS(x, y + 7.2, z, 0, .26, .26, .26), k % 3 ? '#3ddc84' : '#ff2a2a'); add('sphere', M4.TRS(x, y + 6.3, z, 0, .25, .25, .25), '#2a1010'); solid(.4, 7);
      } else if (TK === 'wind') { // little wind turbines (the big ones out on the islands turn)
        add('cyl', M4.TRS(x, y + 4.5, z, 0, .35, 9, .35), '#f4f4f4'); add('box', M4.TRS(x, y + 9, z, a, .7, .7, 1.4), '#e8edf5');
        for (let j = 0; j < 3; j++) add('box', M4.chain(M4.T(x - p.tx * .8, y + 9, z - p.tz * .8), M4.RY(a), M4.RZ(j * 2.094 + k), M4.T(0, 1.8, 0), M4.S(.3, 3.6, .08)), '#ffffff');
        solid(.5, 10);
      }
    };
    // waterfalls pouring off the island's edge, from a spring among the rocks; the foam on them moves (drawFeatures)
    this.falls = [];
    const waterfall = (p, sg, wide = 3.2, drop = 170) => {
      const icy = TK === 'snow', blue = icy ? '#d9f4ff' : '#9fdcff';
      const [x0, y0, z0] = edge(p, sg * (p.w + 1.6)), [x1, y1, z1] = edge(p, sg * (p.E + .2)), ox = p.tz * sg, oz = -p.tx * sg;
      span(icy ? d : wat, [x0, y0 + .08, z0], [x1, y1 + .08, z1], 0, .1, wide, icy ? '#bfe6ff' : '#2a86c0');                                       // the stream across the verge
      for (let j = 0; j < 4; j++) add('lowsphere', M4.TRS(x0 + p.tx * (j - 1.5) * 1.3, y0 + .5, z0 + p.tz * (j - 1.5) * 1.3, j, 1.1, .8, 1), ['#8a8f98', '#7a7f88'][j % 2]);
      const fx = x1 + ox * .7, fz = z1 + oz * .7, yaw = Math.atan2(ox, oz);
      addTo(veil, 'box', M4.TRS(fx, y1 - drop / 2, fz, yaw, wide * 1.1, drop, .5), blue);
      addTo(veil, 'box', M4.TRS(fx + ox * .3, y1 - drop / 2 + 6, fz + oz * .3, yaw, wide * .5, drop - 12, .5), '#ffffff');
      add('box', M4.TRS(x1 + ox * .1, y1 - .3, z1 + oz * .1, yaw, wide * 1.3, .6, 1.2), '#7a7f88');                                   // the lip
      for (let j = 0; j < 3; j++) GL.addPrim(cl, 'lowsphere', M4.TRS(fx + ox * (1 + j), y1 - 28 - j * 40, fz + oz * (1 + j), 0, wide * (1.2 + j * .5), wide * .7, wide * (1.2 + j * .5)), '#ffffff');
      this.falls.push({ x: fx + ox * .5, y: y1, z: fz + oz * .5, yaw, w: wide, drop });
    };
    for (let i = 0; i < N - 1; i++) {
      const a = S[i], b = S[i + 1];
      if (a.gap || b.gap || a.roller >= 0 || (a.db >= 0 && b.db >= 0)) continue;
      const sp = a.spin >= 0 ? a.spin : -1, dst = sp >= 0 ? spinDecor[sp] : d;
      if (a.pipe >= 1 && i % 10 === 0 && i > 8 && i < N - 9 && S[i - 8].pipe >= 1 && S[i + 8].pipe >= 1) { // slalom gates down the icy halfpipe
        const sg = (i / 10) % 2 ? 1 : -1, lat = sg * a.w * .32, [x, y, z] = edge(a, lat), col = sg > 0 ? '#ff3b4f' : '#2f8cff';
        const yLow = Math.min(edge(a, lat - .45)[1], edge(a, lat + .45)[1]), top = y + 3.2;
        add('cyl', M4.TRS(x, (yLow - .3 + top) / 2, z, 0, .26, top - yLow + .3, .26), '#f2f2f2');     // pole, planted in the ice
        add('cyl', M4.TRS(x, yLow + .05, z, 0, .55, .5, .55), '#2a2d33');                             // weighted foot, sunk into the slope
        add('cyl', M4.TRS(x, top + .04, z, 0, .3, .08, .3), col);
        const yaw = Math.atan2(a.tx, a.tz), fx = -a.tz * sg * .72, fz = a.tx * sg * .72;               // flag hangs off the pole towards the middle
        add('box', M4.TRS(x + fx, top - .5, z + fz, yaw, 1.3, .9, .05), col);
        // no collider: these are spring-loaded slalom poles you clip through, not posts that stop you dead mid-pipe
      }
      for (const sg of [-1, 1]) {
        const A = edge(a, sg * (a.E - .15)), B = edge(b, sg * (b.E - .15));
        if (a.tunnel === 3) { // the crystal cave: solid rock on the cliff side, rough pillars looking out at the waterfall on the other
          const Aw = edge(a, sg * (a.E + 1.2)), Bw = edge(b, sg * (b.E + 1.2));
          if (sg < 0) { span(d, Aw, Bw, 5, 12, 2.4, ROCKS[(i >> 1) % 4]); if (i % 3 === 0) add('lowsphere', M4.TRS(Aw[0], Aw[1] + 2 + hash2(i, 3) * 6, Aw[2], i, 2.2, 1.8 + hash2(i, 4) * 2, 2.4), ROCKS[(i + 1) % 4]); }
          else if (i % 7 < 2) { span(d, Aw, Bw, 5, 12, 2.6, ROCKS[(i >> 1) % 4]); }
          else if (i % 7 === 3) add('lowsphere', M4.TRS(Aw[0], Aw[1] + .6, Aw[2], i, 2.4, 1.4, 2.4), ROCKS[i % 4]);
        } else if (a.ledge && sg === a.ledge) { // the cliff face: towering strata right at the road's edge
          if (i % 2 === 0) { const [cx0, cy0, cz0] = edge(a, sg * (a.E + 9)), b2 = S[i + 2] || b; const H2 = 70 + hash2(i, 9) * 18;
            for (let k = 0, yy = cy0 + H2; yy > cy0 - 60; k++, yy -= 14) add('box', M4.TRS(cx0, yy - 7, cz0, a.ang, 18 - (k % 2) * 1.6 + hash2(i, k) * 1.5, 14.2, 4.3), CLIFF[(k + (i >> 2)) % CLIFF.length]);
            if (hash2(i, 13) < .35) add('lowsphere', M4.TRS(cx0 - a.tz * sg * 8.5, cy0 + 4 + hash2(i, 14) * 30, cz0 + a.tx * sg * 8.5, i, 2, 2.5, 3), th.tree[i % 3]);   // moss
            if (hash2(i, 15) < .3) for (let k = 0; k < 3; k++) add('box', M4.TRS(cx0 - a.tz * sg * 8.6, cy0 + 12 + k * 9 + hash2(i, k) * 5, cz0 + a.tx * sg * 8.6, a.ang, .3, 6 + hash2(k, i) * 6, .3), '#3f7a30');   // dangling vines
            if (hash2(i, 16) < .25) { const [fx, fy, fz] = edge(a, sg * (a.E + .6)); for (let k = 0; k < 4; k++) add('cone', M4.chain(M4.T(fx + a.tx * (k - 1.5), fy + .5, fz + a.tz * (k - 1.5)), M4.RY(k), M4.RX(.6), M4.T(0, 1, 0), M4.S(.6, 2.2, .2)), th.tree[k % 3]); }   // ferns at its foot
          }
        } else if (a.tunnel === 4) { // inside a mountain: the rock is built separately, around the whole tunnel
        } else if (a.tunnel) {
          const ice = a.tunnel === 2;
          const Aw = edge(a, sg * (a.E + .3)), Bw = edge(b, sg * (b.E + .3));
          span(ice ? glass : d, Aw, Bw, 3.3, 7.6, .6, ice ? '#a8dcff' : '#8d939d');
          if (!ice && i % 2 === 0) span(d, Aw, Bw, 2.2, .25, .7, '#ffd23a');
        } else if (a.ledge) {
          // the open side of the ledge: no rail, just a sheer drop
        } else if (sp >= 0) {
          // the tube itself is the wall here
        } else if (a.rail && a.pipe) {
          span(dst, A, B, .55, 1.1, .7, (i >> 1) % 2 ? '#dff3ff' : '#bfe6ff');
        } else if (a.chute) { // the spillway: smooth concrete walls
          const Aw = edge(a, sg * (a.E + .4)), Bw = edge(b, sg * (b.E + .4));
          span(d, Aw, Bw, 1.6, 3.6, 1, (i >> 2) % 2 ? '#c9c6bd' : '#d2cfc6');
          if (i % 6 === 0) add('box', M4.TRS(Aw[0], Aw[1] + 3.5, Aw[2], a.ang, 1.3, .3, 1.3), '#b4b0a6');
        } else if (a.court || a.pc) { // the courtyard's curtain wall
          const Aw = edge(a, sg * (a.E + .4)), Bw = edge(b, sg * (b.E + .4));
          span(d, Aw, Bw, 2, 4.2, 1.6, (i >> 2) % 2 ? '#a9a296' : '#b4ad9f');
          if (i % 2 === 0) add('box', M4.TRS(Aw[0], Aw[1] + 4.6, Aw[2], a.ang, 1.8, 1.2, 1.3), '#a39b8e');
          if (a.court && i % 16 === 8 && sg > 0) for (const s2 of [-1, 1]) { const [x, y, z] = edge(a, s2 * (a.E + .4)); add('box', M4.chain(M4.T(x - a.tz * s2 * .9, y + 2.4, z + a.tx * s2 * .9), M4.RY(a.ang), M4.S(.08, 3.4, 1.8)), s2 > 0 ? '#c8202a' : '#2f5fd0'); add('box', M4.chain(M4.T(x - a.tz * s2 * .92, y + 2.4, z + a.tx * s2 * .92), M4.RY(a.ang), M4.S(.08, .5, .5)), '#ffd23a'); }   // heraldic banners
        } else if (a.wallTop) { // battlements: a crenellated parapet, and the curtain wall falling away below
          const Aw = edge(a, sg * (a.E + .3)), Bw = edge(b, sg * (b.E + .3));
          span(d, Aw, Bw, .6, 1.4, 1, '#b4ad9f');
          if (i % 2 === 0) add('box', M4.TRS(Aw[0], Aw[1] + 1.9, Aw[2], a.ang, 1.1, 1.2, 1.7), '#aaa294');
          if (sg < 0) { const yb = T.minY - 28; add('box', M4.TRS((a.x + b.x) / 2, (a.y + yb) / 2 - .6, (a.z + b.z) / 2, a.ang, a.E * 2 + 2.6, a.y - yb, Math.hypot(b.x - a.x, b.z - a.z) + .1), (i >> 1) % 3 ? '#a8a194' : '#9d9689');
            if (i % 24 === 12) for (const s2 of [-1, 1]) { const [x, y, z] = edge(a, s2 * (a.E + 2.6)); add('cyl', M4.TRS(x, (y + 3 + yb) / 2, z, 0, 5, y + 3 - yb, 5), '#b9b2a6'); add('cone', M4.TRS(x, y + 5.5, z, 0, 5.8, 5, 5.8), '#e2262f'); add('box', M4.TRS(x, y + 9, z, a.ang, .1, 2, .1), '#5a4232'); } }   // turrets
        } else if (a.yard) {
          if (i % 2 === 0) { const [x, y, z] = A; add('box', M4.TRS(x, y + .7, z, a.ang, .9, 1.4, 2.1), (i >> 1) % 2 ? '#ffd23a' : '#2a2d33'); }   // striped concrete barriers
        } else if (a.rail && !a.pipe) {
          if (a.bouncy) { // fat inflatable walls instead of a rail
            const o = sg * (a.E + .6), [x0, y0, z0] = edge(a, o), [x1, y1, z1] = edge(b, o);
            addTo(dst, 'sphere', M4.chain(M4.T((x0 + x1) / 2, (y0 + y1) / 2 + 1.2, (z0 + z1) / 2), M4.RY(a.ang), M4.S(2.6, 3, 2.6)), (i >> 1) % 2 ? '#ff4d5e' : '#ffd23a');
            if (i % 8 === 0) { addTo(dst, 'cyl', M4.TRS(x0, y0 + 2.6, z0, 0, 2.6, 5.2, 2.6), '#2f8cff'); addTo(dst, 'cone', M4.TRS(x0, y0 + 6.2, z0, 0, 3, 2, 3), '#ff4d5e'); }
          } else span(dst, A, B, .8, .35, .3, (i >> 1) % 2 ? (sp >= 0 ? '#ffd23a' : th.rail) : '#f2f2f2');
          if (i % 2 === 0) addTo(dst, 'box', M4.TRS(A[0], A[1] + .4, A[2], 0, .22, .8, .22), '#9aa3b2');
        }
        if (!a.tunnel && !a.pipe && !a.bouncy && !a.pin && !a.street && !a.yard && !a.court && !a.wallTop && !a.pc && !a.chute && !a.pier && !a.traffic && a.train < 0 && a.db < 0 && sp < 0 && Math.abs(a.bank) < .1 && a.s > 20) { // trees, bushes, flowers and rocks on the verges
          const r = hash2(i * 1.7, sg), kinds = th.trees || ['pine'];
          if (TK === 'sat' || TK === 'deep') { /* bare metal deck / marble causeway: nothing growing on it */ } else if (r < (TK === 'jungle' ? .2 : .12)) {
            const tl = sg * (a.w + 2.6 + hash2(i, sg * 3) * 1.6), [x, y, z] = edge(a, tl), s = .75 + hash2(sg, i) * .65, kind = kinds[Math.floor(hash2(i, sg * 5) * kinds.length)];
            if (kind) {   // a theme with no trees (the moon) gets no tree here, so no collider either - those were invisible walls
              tree(d, x, y, z, s, kind, i);
              this.trees.set(Math.floor(x / CELL) + Math.floor(z / CELL) * 4096, [x, z]);
              this.addStatic(x, z, .46 * s, y - 2, y + 8); }   // the trunk, not the canopy: no invisible wall beside every tree
          } else if (r < (TK === 'jungle' ? .42 : .22) && TK !== 'desert') { // a bush
            const [x, y, z] = edge(a, sg * (a.w + 2.2 + hash2(i, 31) * 2.6)), s = .6 + hash2(i, 32) * .6, c = TK === 'snow' ? '#f4f8fc' : th.tree[i % 3];
            const cT = hexRGB(c).map(v => Math.min(1, v * 1.12)), cB = hexRGB(c).map(v => v * .45);
            Nature.blob(d, x, y + .7 * s, z, 1.5 * s, 1.05 * s, 1.4 * s, i * 1.7, cT, cB, .32);
            Nature.blob(d, x + .9 * s, y + .5 * s, z + .45 * s, 1.0 * s, .75 * s, 1.0 * s, i * 2.9 + 3, hexRGB(TK === 'snow' ? '#e3ecf5' : th.tree[(i + 1) % 3]).map(v => Math.min(1, v * 1.1)), cB, .3);
            if (TK === 'farm' || TK === 'falls' || TK === 'sky') for (let j = 0; j < 7; j++) { const a2 = hash2(i, j) * 6.28, rr = (.6 + hash2(j, i) * .6) * s;   // little blossoms dotted over it
              add('pebble', M4.TRS(x + Math.cos(a2) * rr, y + (1.1 + hash2(i, j + 9) * .5) * s, z + Math.sin(a2) * rr, 0, .2, .14, .2), ['#ff7fb6', '#ffe36a', '#ffffff', '#c58cff'][(i + j) % 4]); }
          } else if (r < .3) { // a little patch of flowers (or pebbles where nothing grows)
            const [x, y, z] = edge(a, sg * (a.w + 1.8 + hash2(i, 33) * 3)), barren = TK === 'desert' || TK === 'snow' || TK === 'neon' || TK === 'aurora' || TK === 'deep';
            for (let j = 0; j < (barren ? 6 : 11); j++) { const px = x + (hash2(i, j + 40) - .5) * 3, pz = z + (hash2(j + 40, i) - .5) * 3;
              if (barren) { const pc = hexRGB(TK === 'snow' ? '#dfe8f2' : '#b9774a'), ps = .18 + hash2(j, i + 7) * .2; Nature.blob(d, px, y + ps * .4, pz, ps * 1.2, ps * .7, ps, i * 3 + j, pc.map(v => Math.min(1, v * 1.1)), pc.map(v => v * .6), .35); }
              else { const h = .45 + hash2(i, j + 60) * .4, pc = ['#ff6fa8', '#ffd84a', '#ffffff', '#b98cff', '#ff9a3c'][(i + j) % 5];
                add('stem', M4.TRS(px, y + h / 2, pz, 0, .035, h, .035), '#3f7a30');
                add('disc', M4.TRS(px, y + h, pz, j, .3, .05, .3), pc);                     // the petals, open flat
                add('pebble', M4.TRS(px, y + h + .03, pz, 0, .1, .07, .1), pc === '#ffd84a' ? '#a0521c' : '#ffd23a'); } }
          } else if (r < .34) { // a mossy rock
            const [x, y, z] = edge(a, sg * (a.w + 2.4 + hash2(i, 34) * 2)), s = .5 + hash2(i, 35) * .7;
            const rc = hexRGB(TK === 'desert' ? '#c98a5a' : '#8f939b'), moss = TK !== 'desert' && TK !== 'snow';
            Nature.blob(d, x, y + .45 * s, z, 1.4 * s, 1.0 * s, 1.2 * s, i * 1.3, moss ? hexRGB(th.grass[1]).map(v => v * .85) : rc.map(v => Math.min(1, v * 1.15)), rc.map(v => v * .55), .38);
            Nature.blob(d, x + .9 * s, y + .25 * s, z - .3 * s, .7 * s, .5 * s, .6 * s, i * 2.1 + 5, rc.map(v => Math.min(1, v * 1.1)), rc.map(v => v * .5), .4);
            this.addStatic(x, z, 1.1 * s, y - 2, y + 2);
          }
          if (i % 22 === (sg > 0 ? 3 : 14) && hash2(i, sg * 17) < .8) prop(a, sg, i);
        }
        { // finer detail: grass tufts, lamp posts, and grass or icicles hanging over the island's edge
          const plain = !a.gap && sp < 0 && !a.pipe && !a.tunnel && !a.street && !a.yard && !a.court && !a.wallTop && !a.pc && !a.chute && !a.pier && !a.pin && a.roller < 0 && a.db < 0 && !a.bouncy && a.train < 0 && !(a.ledge && sg === a.ledge);
          if (plain && TK !== 'snow' && TK !== 'neon' && hash2(i * 2.3, sg * 5) < .45) { // a tuft of grass
            const [x, y, z] = edge(a, sg * (a.w + .8 + hash2(i, sg * 21) * (a.E - a.w - 1.4))), c = TK === 'desert' ? '#b99a5a' : shade(th.grass[1], .78);
            for (let k = 0; k < 8; k++) { const a2 = hash2(k, i) * 6.28, h = .5 + hash2(i, k) * .55, lean = .15 + hash2(k + 3, i) * .45;   // a clump of fine blades, splayed out
              add('blade', M4.chain(M4.T(x + Math.cos(a2) * .18, y + h * .45, z + Math.sin(a2) * .18), M4.RY(-a2), M4.RZ(lean), M4.S(.07, h, .07)), k % 3 ? c : shade(c, 1.25)); }
          }
          if (TK === 'sat' || TK === 'aurora' || TK === 'deep') { /* no street lamps in space, on the ice road or under the sea */ } else if (TK === 'jungle' && plain && i % 18 === (sg > 0 ? 0 : 9) && i > 10 && i < N - 10) { // bamboo torches lining the road
            const [x, y, z] = edge(a, sg * (a.E - .7));
            add('cyl', M4.TRS(x, y + 1.5, z, 0, .22, 3, .22), '#b59a5a'); for (let j = 0; j < 3; j++) add('cyl', M4.TRS(x, y + .6 + j * .9, z, 0, .27, .08, .27), '#6e5a32');
            add('cone', M4.TRS(x, y + 3.05, z, Math.PI, .55, .35, .55), '#4a3a2a');
            addTo(glow, 'cone', M4.TRS(x, y + 3.5, z, i, .45, .9, .45), '#ff8a1f'); addTo(glow, 'cone', M4.TRS(x, y + 3.45, z, i, .25, .55, .25), '#ffd23a');
          } else if (plain && i % 30 === (sg > 0 ? 0 : 15) && i > 10 && i < N - 10 && Math.abs(a.bank) < .12) { // a lamp post, its arm reaching over the road
            const [x, y, z] = edge(a, sg * (a.E - .9)), ox = -a.tz * sg, oz = a.tx * sg, neon = TK === 'neon';
            add('cyl', M4.TRS(x, y + 4, z, 0, .28, 8, .28), neon ? '#2a1f4a' : '#3a3f4a'); add('cyl', M4.TRS(x, y + .3, z, 0, .55, .6, .55), '#2a2d33');
            add('box', M4.chain(M4.T(x + ox * 1.4, y + 8, z + oz * 1.4), M4.RY(Math.atan2(ox, oz)), M4.S(.18, .18, 2.8)), neon ? '#2a1f4a' : '#3a3f4a');
            add('box', M4.TRS(x + ox * 2.7, y + 7.85, z + oz * 2.7, a.ang, .7, .3, 1.1), '#2a2d33');
            addTo(glow, 'box', M4.TRS(x + ox * 2.7, y + 7.65, z + oz * 2.7, a.ang, .55, .1, .9), neon ? ['#ff3ccf', '#33e6ff'][(i / 30 | 0) % 2] : '#fff2c4');
            this.addStatic(x, z, .4, y - 2, y + 8);
          }
          if (!a.gap && sp < 0 && !a.tunnel && !a.yard && !a.court && !a.wallTop && !a.pc && !a.street && !(a.ledge && sg === a.ledge) && a.roller < 0 && a.db < 0 && i % 2 === 0) { // hanging off the edge
            const [x, y, z] = edge(a, sg * (a.E + .25)), l = .8 + hash2(i, sg * 23) * (TK === 'desert' ? 1 : 3.2);
            if (TK === 'snow') add('cone', M4.chain(M4.T(x, y - .6 - l / 2, z), M4.RX(Math.PI), M4.S(.35, l, .35)), '#e6f6ff');
            else if (TK !== 'desert' && TK !== 'neon') add('box', M4.TRS(x + a.tx * (hash2(i, 3) - .5), y - .5 - l / 2, z + a.tz * (hash2(i, 3) - .5), a.ang, .2, l, .5), hash2(i, sg) < .5 ? th.lip : '#3f6b2e');
            if (i % 6 === 0 && hash2(i, sg * 29) < .6) add('lowsphere', M4.TRS(x, y - 2.5 - hash2(i, 31) * 3, z, i, .9 + hash2(i, 32), .7, .9), ROCKS[i % 4]);   // stones in the cliff
          }
        }
      }
      if (a.tunnel === 3) { // the cave roof: slabs of rock, stalactites, glowing crystals and lanterns
        const [mx, my, mz] = edge(a, 0), [nx2, , nz2] = edge(b, 0);
        span(roof, [mx, my, mz], [nx2, (b.y), nz2], 10.5, 3, (a.E + 2) * 2, ROCKS[(i >> 2) % 4]);
        if (i % 2 === 0) for (let k = 0; k < 2; k++) { const [x, y, z] = edge(a, (hash2(i, k + 20) - .5) * a.E * 1.7), l = 1.5 + hash2(k, i + 3) * 3.5;
          addTo(roof, 'cone', M4.chain(M4.T(x, y + 9 - l / 2, z), M4.RX(Math.PI), M4.S(.9, l, .9)), ROCKS[(i + k) % 4]); }
        if (i % 4 === 0) for (const sg2 of [-1, 1]) { const [x, y, z] = edge(a, sg2 * (a.E - .2)), c = ['#b388ff', '#33e6ff', '#ff5fa2'][(i >> 2) % 3];
          for (let k = 0; k < 3; k++) addTo(glow, 'cone', M4.chain(M4.T(x + a.tx * (k - 1) * .7, y + 1.2 + k * .3, z + a.tz * (k - 1) * .7), M4.RZ((k - 1) * .35 * sg2), M4.S(.45, 1.8 + k * .5, .45)), c); }
        if (i % 6 === 0) { const [x, y, z] = edge(a, 0); add('cyl', M4.TRS(x, y + 8.6, z, 0, .06, 1.6, .06), '#2a2d33'); addTo(glow, 'box', M4.TRS(x, y + 7.6, z, a.ang, .7, .9, .7), '#ffcf6a'); }
      }
      if (a.tunnel && a.tunnel !== 3 && a.tunnel !== 4) { // glass roof, ribs, lights, icicles
        const ice = a.tunnel === 2, L0 = edge(a, -(a.E + .3)), R0 = edge(a, a.E + .3), L1 = edge(b, -(b.E + .3)), R1 = edge(b, b.E + .3);
        const mid0 = [(L0[0] + R0[0]) / 2, (L0[1] + R0[1]) / 2, (L0[2] + R0[2]) / 2], mid1 = [(L1[0] + R1[0]) / 2, (L1[1] + R1[1]) / 2, (L1[2] + R1[2]) / 2];
        if (ice) span(glass, mid0, mid1, 7.6, .25, (a.E + .3) * 2, '#cdeeff');
        else span(roof, mid0, mid1, 7.6, .35, (a.E + .3) * 2, '#7d838d');
        if (i % 3 === 0) {
          span(roof, L0, R0, 7.4, .6, .6, ice ? '#e6f6ff' : '#5c626c');
          addTo(roof, 'box', M4.TRS(mid0[0], mid0[1] + 7.35, mid0[2], a.ang, 2.4, .12, .6), '#fff4c2');
          if (ice) for (let k = 0; k < 5; k++) {
            const [x, y, z] = edge(a, (hash2(i, k) - .5) * a.E * 1.8), l = 1 + hash2(k, i) * 2;
            addTo(glass, 'cone', M4.chain(M4.T(x, y + 7.3 - l / 2, z), M4.RX(Math.PI), M4.S(.5, l, .5)), '#e6f8ff');
          }
        }
      }
      if (sp >= 0 && TK === 'sat') { /* the solar wings tilt as a whole: no tube */ } else if (sp >= 0 && (i - T.spins[sp].i0) % 5 === 0) { // the tube's rings: a hoop of panels around the road
        const p = a, Rr = T.tubeR(p) + .6, K = 28, seg = 2 * Math.PI * Rr / K + .1, n = [p.tz, 0, -p.tx], t = [p.tx, 0, p.tz];
        for (let k = 0; k < K; k++) {
          const ang = (k + .5) / K * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          const rad = [n[0] * c, sn, n[2] * c], tan = [-n[0] * sn, c, -n[2] * sn];
          const o = [p.x + rad[0] * Rr, p.y + 1 + rad[1] * Rr, p.z + rad[2] * Rr];
          const m = new Float32Array([tan[0] * seg, tan[1] * seg, tan[2] * seg, 0, rad[0] * .7, rad[1] * .7, rad[2] * .7, 0, -t[0] * 1.4, 0, -t[2] * 1.4, 0, o[0], o[1], o[2], 1]);
          addTo(tube[sp], 'box', m, k % 2 ? '#ffd23a' : '#2a2d33');
        }
      }
      if (hash2(i, 9) < .12) {
        const lat = (hash2(i, 10) - .5) * a.E * 1.6, [x, , z] = edge(a, lat), s = 3 + hash2(i, 11) * 6;
        add('cone', M4.chain(M4.T(x, a.y - 7 - s * .9, z), M4.RX(Math.PI), M4.S(s * .9, s * 2, s * .9)), th.dirt[1]);
      }

    }
    // log rollers: a striped drum (spins), end caps, and pylons holding the axle
    T.rollers.forEach((ro, k) => {
      const K = 28, seg = 2 * Math.PI * ro.R / K + .12, t = [ro.tx, ro.ty, ro.tz];
      const hl = Math.hypot(ro.tx, ro.tz), n = [ro.tz / hl, 0, -ro.tx / hl], up = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
      const upv = up[1] < 0 ? up.map(v => -v) : up;
      for (let j = 0; j < K; j++) {
        const ang = (j + .5) / K * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
        const rad = [n[0] * c + upv[0] * sn, n[1] * c + upv[1] * sn, n[2] * c + upv[2] * sn];
        const tan = [-n[0] * sn + upv[0] * c, -n[1] * sn + upv[1] * c, -n[2] * sn + upv[2] * c];
        const o = [ro.cx + rad[0] * (ro.R - .3), ro.cy + rad[1] * (ro.R - .3), ro.cz + rad[2] * (ro.R - .3)];
        // make sure the panel's axes are right-handed
        const cr = [tan[1] * rad[2] - tan[2] * rad[1], tan[2] * rad[0] - tan[0] * rad[2], tan[0] * rad[1] - tan[1] * rad[0]];
        const sgn = cr[0] * t[0] + cr[1] * t[1] + cr[2] * t[2] > 0 ? 1 : -1, L = ro.len + .2;
        const m = new Float32Array([tan[0] * seg, tan[1] * seg, tan[2] * seg, 0, rad[0] * .6, rad[1] * .6, rad[2] * .6, 0, t[0] * L * sgn, t[1] * L * sgn, t[2] * L * sgn, 0, o[0], o[1], o[2], 1]);
        addTo(drum[k], 'box', m, j % 4 < 2 ? '#e94b3c' : '#f4efe6');
        if (j % 7 === 0) for (let q = 0; q < 6; q++) { // grip ridges
          const f = (q + .5) / 6 - .5, oo = [o[0] + rad[0] * .35 + t[0] * L * f, o[1] + rad[1] * .35 + t[1] * L * f, o[2] + rad[2] * .35 + t[2] * L * f];
          addTo(drum[k], 'box', new Float32Array([tan[0] * seg, tan[1] * seg, tan[2] * seg, 0, rad[0] * .25, rad[1] * .25, rad[2] * .25, 0, t[0] * .6 * sgn, t[1] * .6 * sgn, t[2] * .6 * sgn, 0, ...oo, 1]), '#2a2d33');
        }
      }
      for (const [ex, ey, ez] of [[ro.ax, ro.ay, ro.az], [ro.bx, ro.by, ro.bz]]) {
        const yaw = Math.atan2(ro.tx, ro.tz);
        addTo(drum[k], 'cyl', M4.chain(M4.T(ex, ey, ez), M4.RY(yaw), M4.RX(Math.PI / 2), M4.S(ro.R * 2 - .4, .5, ro.R * 2 - .4)), '#2a2d33');
        addTo(drum[k], 'cyl', M4.chain(M4.T(ex, ey, ez), M4.RY(yaw), M4.RX(Math.PI / 2), M4.S(2, 1.2, 2)), '#ffd23a');
        add('box', M4.TRS(ex, ey - 8, ez, yaw, 2.2, 16, 2.2), '#6c727c');
        add('box', M4.TRS(ex, ey - .2, ez, yaw, 3, 1.2, 3), '#3a3f4a');
      }
    });
    // rocking tube: solid plates under each end so you never see sky through the seam, plus heavy collars
    T.spins.forEach(sp => {
      if (TK === 'sat') { // the solar wing's pivot: a fat bearing drum at each end on a pylon, and a spine running down its axis
        for (const i of [sp.i0, sp.i1]) { const p = S[i];
          add('cyl', M4.chain(M4.T(p.x, p.y - 1.4, p.z), M4.RY(p.ang), M4.RX(Math.PI / 2), M4.S(3.4, 2.6, 3.4)), '#c9d0db');
          addTo(glow, 'cyl', M4.chain(M4.T(p.x, p.y - 1.4, p.z), M4.RY(p.ang), M4.RX(Math.PI / 2), M4.S(3.5, .4, 3.5)), '#ffb02a');
          add('box', M4.TRS(p.x, p.y - 9, p.z, p.ang, 1.6, 14, 1.6), '#7f8691'); }
        return;
      }
      for (const i of [sp.i0, sp.i1]) {
        const p = S[i], Rr = p.E + 1.6;
        add('box', M4.TRS(p.x, p.y - Rr / 2 - .4, p.z, p.ang, Rr * 2, Rr, 1.6), '#4b3626');
        const n = [p.tz, 0, -p.tx], t = [p.tx, 0, p.tz], K = 28, seg = 2 * Math.PI * Rr / K + .15;
        for (let k = 0; k < K; k++) {
          const ang = (k + .5) / K * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          const rad = [n[0] * c, sn, n[2] * c], tan = [-n[0] * sn, c, -n[2] * sn];
          const o = [p.x + rad[0] * Rr, p.y + 1 + rad[1] * Rr, p.z + rad[2] * Rr];
          add('box', new Float32Array([tan[0] * seg, tan[1] * seg, tan[2] * seg, 0, rad[0] * 1.4, rad[1] * 1.4, rad[2] * 1.4, 0, -t[0] * 2.4, 0, -t[2] * 2.4, 0, o[0], o[1], o[2], 1]), k % 2 ? '#3a3f4a' : '#ffd23a');
        }
      }
    });
    this.meshes.drum = drum.map(x => GL.upload(x));
    // drawbridges: castle gate towers at each hinge, and a moat underneath
    this.water = [];
    // a river channel cut right across the island under a bridge: rock walls where the ground was cut, a solid rock bed under
    // the water, and the river pouring off the island's edge as a waterfall on both sides. (No more water hanging in the void.)
    const trench = (db, depth, waterY, rockA, rockB) => {
      const a = S[db.i0], b = S[db.i1], m = S[(db.i0 + db.i1) >> 1], len = db.s1 - db.s0, W = m.E + 3, yF = db.y - depth;
      const STR = [rockA, rockB, shade(rockA, .85), shade(rockB, 1.1)];
      for (const [q, dir] of [[a, 1], [b, -1]]) {   // the cut faces at each end of the gap, in layers of rock, with the topsoil and grass on top
        const cx = q.x + q.tx * dir * 1.4, cz = q.z + q.tz * dir * 1.4;
        for (let k = 0, yy = db.y - .4; yy > yF - 14; k++, yy -= 4) add('box', M4.TRS(cx, yy - 2, cz, q.ang, W * 2 + (k % 2) * .6, 4.05, 2.8 + (k % 3) * .4), STR[k % STR.length]);
        add('box', M4.TRS(cx, db.y - .25, cz, q.ang, W * 2 + .8, .5, 3), th.grass[0]);
        for (let j = 0; j < 6; j++) add('cyl', M4.TRS(cx + q.tz * (j - 2.5) * W * .35 + q.tx * dir * 1.5, db.y - 2 - hash2(j, db.i0) * 3, cz - q.tx * (j - 2.5) * W * .35 + q.tz * dir * 1.5, 0, .14, 3 + hash2(db.i0, j) * 4, .14), '#5a4632');   // roots poking out
      }
      add('box', M4.TRS(m.x, yF - 7, m.z, m.ang, W * 2, 14, len + 5), rockA);   // the river bed: solid rock joining the two halves of the island
      for (let j = 0; j < 7; j++) { const o = (j - 3) / 3 * W * .8, l = (hash2(j, 5) - .5) * len * .6;   // its rocky underside, hanging down like the rest of the island's
        add('lowsphere', M4.TRS(m.x + m.tz * o + m.tx * l, yF - 13 - hash2(j, 9) * 3, m.z - m.tx * o + m.tz * l, j, W * .5, 9 + hash2(j, 3) * 9, len * .4), STR[j % 4]); }
      this.water.push({ x: m.x, z: m.z, y: waterY, ang: m.ang, w: W * 2, l: len - .6 });
      for (const sg of [-1, 1]) {   // the river runs off the edge of the island both sides: a waterfall into the clouds
        const ox = m.tz * sg, oz = -m.tx * sg, fx = m.x + ox * (W + .3), fz = m.z + oz * (W + .3), yaw = Math.atan2(ox, oz), drop = 150, fw = len - 2;
        addTo(veil, 'box', M4.TRS(fx, waterY - drop / 2, fz, yaw, fw, drop, .5), '#9fdcff');
        addTo(veil, 'box', M4.TRS(fx + ox * .3, waterY - drop / 2 + 6, fz + oz * .3, yaw, fw * .5, drop - 12, .5), '#ffffff');
        for (let j = 0; j < 3; j++) addTo(veil, 'lowsphere', M4.TRS(fx + ox * (1 + j), waterY - 30 - j * 40, fz + oz * (1 + j), 0, fw * (.5 + j * .2), fw * .3, fw * (.5 + j * .2)), '#ffffff');   // spray
        this.falls.push({ x: fx + ox * .5, y: waterY, z: fz + oz * .5, yaw: yaw, w: fw, drop });
      }
    };
    T.dbs.forEach(db => {
      const a = S[db.i0], b = S[db.i1], m = S[(db.i0 + db.i1) >> 1], len = db.s1 - db.s0;
      if (db.ice) { // a channel of open water through the ice: the road crosses it on floating floes. Orange flags and warning lights at each end
        for (const q of [a, b]) for (const sg of [-1, 1]) { const [x, , z] = edge(q, sg * (q.E + 1.4)), y = db.y;
          add('box', M4.TRS(x, y + 1.2, z, q.ang, 2.4, 3.2, 2.4), '#dcebf5'); add('cyl', M4.TRS(x, y + 5, z, 0, .2, 6, .2), '#2a2d33');
          add('box', M4.TRS(x - q.tz * sg * .9, y + 7.2, z + q.tx * sg * .9, q.ang + Math.PI / 2, .06, 1.2, 1.8), '#ff7a1a');
          addTo(glow, 'sphere', M4.TRS(x, y + 3, z, 0, .5, .5, .5), '#ffb21f'); this.addStatic(x, z, 1.4, y - 2, y + 8); }
        trench(db, 46, T.sea ?? db.y - 9, '#bcd9ec', '#a6cde6');
        return;
      }
      if (db.clp) { // a crumbling stone bridge over a deep gorge: carved gateposts at each end, a river far below
        for (const q of [a, b]) {
          for (const sg of [-1, 1]) { const [x, , z] = edge(q, sg * (q.E + 1.6)), y = db.y;
            add('box', M4.TRS(x, y + 2.5, z, q.ang, 2.2, 7, 2.2), '#8f8a76'); add('box', M4.TRS(x, y + 6.4, z, q.ang, 2.8, .8, 2.8), '#a29d88');
            add('box', M4.TRS(x, y + 7.6, z, q.ang, 1.6, 1.6, 1.6), '#7d7864');   // a little carved head on top
            addTo(glow, 'box', M4.TRS(x - q.tx * .81, y + 7.75, z - q.tz * .81, q.ang, .9, .22, .05), '#ffb02a');   // glowing eyes
            this.addStatic(x, z, 1.4, y - 2, y + 8); }

        }
        trench(db, 26, db.y - 22, '#6e6156', '#7b6a5a');   // a deep gorge with a fast jungle river at the bottom
        return;
      }
      for (const q of [a, b]) for (const sg of [-1, 1]) {
        const [x, , z] = edge(q, sg * (q.E + 3.2)), y = db.y;
        add('cyl', M4.TRS(x, y + 4, z, 0, 5.4, 16, 5.4), '#b9b2a6');
        for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2; add('box', M4.TRS(x + Math.cos(ang) * 2.4, y + 12.6, z + Math.sin(ang) * 2.4, -ang, 1.2, 1.4, 1.2), '#a8a094'); }
        add('cone', M4.TRS(x, y + 15.2, z, 0, 6, 5, 6), '#e2262f');
        add('cyl', M4.TRS(x, y + 19, z, 0, .12, 3, .12), '#5a4232');
        add('box', M4.chain(M4.T(x, y + 19.9, z), M4.RY(q.ang + Math.PI / 2), M4.T(.8, 0, 0), M4.S(1.6, 1, .05)), sg > 0 ? '#2f8cff' : '#ffd23a');
        add('box', M4.TRS(x, y - 5, z, q.ang, 5, 10, 5), '#9a9387');
      }
      trench(db, 10, db.y - 7, '#9a9387', '#8a8377');   // the moat: stone-lined, cut across the island, spilling off both edges
    });
    // hovering grandstands full of cheering fans (drawn each frame: they bob on their thrusters), and bunting along the first stretch
    {
      this.stands = [];
      const ok = q => q && !q.gap && !q.pipe && q.spin < 0 && q.roller < 0 && q.db < 0 && !q.bouncy && !q.tunnel;
      const want = ['sat', 'aurora', 'deep'].includes(this.track.theme.key) ? [] : [14, Math.floor(N * .42), Math.floor(N * .74)];
      want.forEach((i0, k) => {
        for (let d = 0; d < 60; d++) for (const i of [i0 + d, i0 - d]) {
          if (i < 6 || i > N - 12 || this.stands.length > k) continue;
          if (!ok(S[i]) || !ok(S[i - 6]) || !ok(S[i + 6])) continue;
          const q = S[i], sg = k % 2 ? 1 : -1, off = q.E + 4.5;
          this.stands.push({ x: q.x + q.tz * sg * off, y: q.y + 3.5, z: q.z - q.tx * sg * off, yaw: q.ang + (sg > 0 ? 0 : Math.PI), ph: k * 1.7, seed: k * 31 + i });
        }
      });
      // one shared model, in local space: +x points away from the track, +y up
      const st = mk(), A = (prim, m, col) => GL.addPrim(st, prim, m, col);
      A('box', M4.TRS(4.2, -.55, 0, 0, 9.4, .9, 25), '#e9ecf1');                    // the hover deck
      A('box', M4.TRS(4.2, -1.05, 0, 0, 9, .2, 24.4), '#2a2d33');
      A('box', M4.TRS(-.45, -.55, 0, 0, .2, .95, 25.2), '#2f8cff');                  // trim along the front
      for (let r = 0; r < 4; r++) A('box', M4.TRS(1.6 + r * 1.75, r * 1.1 + .05, 0, 0, 1.8, .3 + r * 2.2 + .1, 24), r % 2 ? '#d9dde4' : '#c1c7d1');
      A('box', M4.TRS(.1, .45, 0, 0, .12, .9, 24.6), '#9fc4e8');                      // glass rail
      A('box', M4.TRS(8.6, 4.2, 0, 0, .4, 8.4, 24.6), '#2a2d33');                     // back wall
      for (let k = 0; k < 6; k++) A('box', M4.TRS(8.35, 6.6, -10 + k * 4, 0, .12, 2, 3.8), ['#ff4d5e', '#ffd23a', '#2f8cff', '#3ddc84', '#ff8a1f', '#a14bff'][k]);
      A('box', M4.TRS(4.6, 8.5, 0, 0, 9.4, .3, 25.4), '#ff4d5e');                     // canopy
      A('box', M4.TRS(4.6, 8.3, 0, 0, 9.2, .1, 25), '#ffffff');
      for (const z of [-12, 12]) A('box', M4.TRS(8.4, 4.2, z, 0, .4, 8.4, .4), '#9aa3b2');
      for (const [x, z] of [[1, -10.5], [1, 10.5], [7.4, -10.5], [7.4, 10.5]]) {      // thruster pods
        A('cyl', M4.TRS(x, -1.5, z, 0, 1.6, 1.2, 1.6), '#3a3f4a');
        A('cyl', M4.TRS(x, -2.2, z, 0, 1.1, .3, 1.1), '#16181d');
      }
      this.meshes.stand = GL.upload(st);
    }
    // ---- the railway loop: sleepers and rails all the way round, a viaduct deck and pillars that drop into the haze far below
    const deep = T.minY - 190;
    const seg = (dst, A, B, w, h, col, dy = 0) => { // a box from A to B (pitched), w wide and h tall
      const dx = B[0] - A[0], dyy = B[1] - A[1], dz = B[2] - A[2], hl = Math.hypot(dx, dz), l = Math.hypot(hl, dyy);
      GL.addPrim(dst, 'box', M4.chain(M4.T((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + dy, (A[2] + B[2]) / 2), M4.RY(Math.atan2(dx, dz)), M4.RX(-Math.atan2(dyy, hl)), M4.S(w, h, l + .05)), col);
    };
    const RLp = T.rail;
    if (RLp) {
      const onRoadAt = (x, z, y) => { const inf = T.info(x, z); return inf && inf.al < inf.p.E + 1.5 && Math.abs(y - inf.p.y) < 4 ? inf : null; };
      const overRoad = (x, z, y) => { const inf = T.info(x, z); return inf && inf.al < inf.p.E + 6 && y > inf.p.y - 40 ? inf : null; };
      let lastPil = -99;
      for (let si = 0; si * 1.25 < RLp.L; si++) {
        const s0 = si * 1.25, q = RLp.at(s0), yaw = Math.atan2(q.dx, q.dz), pit = Math.atan2(q.dy, Math.hypot(q.dx, q.dz)), onR = onRoadAt(q.x, q.z, q.y);
        add('box', M4.chain(M4.T(q.x, q.y + .03, q.z), M4.RY(yaw), M4.RX(-pit), M4.S(3.4, .1, .5)), onR ? '#4a3a2a' : '#5a4632');                      // sleeper
        if (!onR && si % 2 === 0) {                                                                                                 // the viaduct deck, with low walls
          const b2 = RLp.at(s0 + 2.5);
          if (!onRoadAt(b2.x, b2.z, b2.y)) {
            seg(d, [q.x, q.y - .55, q.z], [b2.x, b2.y - .55, b2.z], 5, 1, '#9aa3b2');
            const lx = q.dz / (Math.hypot(q.dx, q.dz) || 1), lz = -q.dx / (Math.hypot(q.dx, q.dz) || 1), over = overRoad(q.x, q.z, q.y);
            for (const sg of [-1, 1]) seg(d, [q.x + lx * sg * 2.4, q.y + (over ? .9 : .25), q.z + lz * sg * 2.4], [b2.x + lx * sg * 2.4, b2.y + (over ? .9 : .25), b2.z + lz * sg * 2.4], .25, over ? 2.4 : .9, over ? '#e8323f' : '#7a808a');
          }
        }
        if (!onR && s0 - lastPil > 17 && !overRoad(q.x, q.z, q.y)) {                                                                            // a pillar right down into the depths
          lastPil = s0; const top = q.y - 1.1, h = top - deep;
          add('box', M4.chain(M4.T(q.x, top - .5, q.z), M4.RY(yaw), M4.S(4.6, 1, 2.4)), '#7a808a');
          add('box', M4.chain(M4.T(q.x, top - h / 2, q.z), M4.RY(yaw), M4.S(2, h, 2)), '#a2a9b5');
          for (let yy = top - 14; yy > deep + 10; yy -= 22) add('box', M4.chain(M4.T(q.x, yy, q.z), M4.RY(yaw), M4.S(2.6, .7, 2.6)), '#8a919c');
        }
      }
      for (const off of [-.75, .75]) for (let k = 0; k < RLp.P.length; k++) {                                                                  // the two rails
        const A = RLp.P[k], B = RLp.P[(k + 1) % RLp.P.length], hl = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, lx = (B[2] - A[2]) / hl * off, lz = -(B[0] - A[0]) / hl * off;
        seg(d, [A[0] + lx, A[1] + .14, A[2] + lz], [B[0] + lx, B[1] + .14, B[2] + lz], .14, .14, '#c9d0db');
      }
    }
    T.trains.forEach(tr => {
      const yaw = Math.atan2(tr.dx, tr.dz);
      for (const sg of [-1, 1]) for (const sa of [-1, 1]) { // crossing posts with crossbucks at each corner
        const r = sg * (tr.E0 - .8), x = tr.x + tr.dx * r + tr.tx * sa * 4.2, z = tr.z + tr.dz * r + tr.tz * sa * 4.2;
        add('box', M4.TRS(x, tr.y + 2.2, z, 0, .25, 4.4, .25), '#f4f4f4');
        for (const tilt of [.7, -.7]) add('box', M4.chain(M4.T(x, tr.y + 4.1, z), M4.RY(yaw), M4.RZ(tilt), M4.S(.12, 2, .3)), '#e8323f');
        add('box', M4.TRS(x, tr.y + .55, z, yaw, .9, 1.1, .9), '#2a2d33');                                                     // barrier motor box
        add('box', M4.TRS(x, tr.y + 1.12, z, yaw, .7, .1, .7), '#ffd23a');
        this.statics && this.addStatic(x, z, .4, tr.y - 2, tr.y + 5);
      }
    });
    // ---- the sky planks: a narrow floating shortcut across a big bend. No rails, a gap to jump, a tight corner,
    //      then a kicker that throws you off the end and down onto the road far below
    this.planks = []; this.plankDiscs = []; this.plankKicks = []; this.shortcutSign = null;
    if (T.shortcut) {
      const [i0, i1] = T.shortcut, P0 = S[i0], PB = S[i1], W = 3.4;
      const sA = Math.sign((PB.x - P0.x) * P0.tz - (PB.z - P0.z) * P0.tx) || 1;
      const A = edge(P0, sA * (P0.E - 2.5));
      // where the last run ends: back from the landing along the road, high enough that the flight carries you onto it
      let H = 14, E2, F;
      for (let it = 0; it < 6; it++) {
        const D = 33 * Math.sqrt(2 * H / (PH.G * .72)) + 6;
        E2 = [PB.x - PB.tx * D, PB.y + H, PB.z - PB.tz * D]; F = [E2[0] - PB.tx * 40, 0, E2[2] - PB.tz * 40];
        const len = Math.hypot(F[0] - A[0], F[2] - A[2]) + 40, yE = Math.max(PB.y + 8, A[1] - .07 * len);
        const yF = yE + (A[1] - yE) * 40 / len, under = T.info(F[0], F[2]);
        H = Math.max(yE - PB.y, under && under.al < under.p.E + 4 ? under.p.y + 6 - (yF - (yE - PB.y - H)) + H : 0);
        E2[1] = PB.y + H;
      }
      // the path: a straight across the bend (with a gap), a smooth curve round onto the road's line, then the launch run
      const d1v = (() => { const l = Math.hypot(F[0] - A[0], F[2] - A[2]); return [(F[0] - A[0]) / l, (F[2] - A[2]) / l]; })(), d2v = [PB.tx, PB.tz];
      const Gp = [F[0] - d1v[0] * 30, F[2] - d1v[1] * 30], Kp = [F[0] + d2v[0] * 18, F[2] + d2v[1] * 18], pts = [[A[0], A[2]]];
      const lA = Math.hypot(Gp[0] - A[0], Gp[1] - A[2]); for (let d = 6; d < lA; d += 6) pts.push([A[0] + d1v[0] * d, A[2] + d1v[1] * d]);
      pts.push(Gp);
      const m = Math.hypot(Kp[0] - Gp[0], Kp[1] - Gp[1]) * 1.2;
      for (let k = 1; k <= 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2;
        pts.push([h1 * Gp[0] + h2 * Kp[0] + (h3 * d1v[0] + h4 * d2v[0]) * m, h1 * Gp[1] + h2 * Kp[1] + (h3 * d1v[1] + h4 * d2v[1]) * m]); }
      const Ep = [E2[0], E2[2]]; pts.push(Ep);
      const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const tot = cum[cum.length - 1], yAt = d => A[1] + (E2[1] - A[1]) * d / tot, gap0 = lA * .45, gap1 = gap0 + 10;
      this.plankKicks = [{ at: gap0, h: 1.2 }, { at: tot, h: 1.8 }];
      for (let k = 0; k < pts.length - 1; k++) {
        let d0 = cum[k], d1 = cum[k + 1]; if (d1 <= gap0 || d0 >= gap1) {} else if (d0 < gap0) d1 = gap0; else if (d1 > gap1) d0 = gap1; else continue;
        const dx = (pts[k + 1][0] - pts[k][0]) / (cum[k + 1] - cum[k]), dz = (pts[k + 1][1] - pts[k][1]) / (cum[k + 1] - cum[k]), o = d0 - cum[k];
        const last = k === pts.length - 2, end = d1 === gap0 || last;
        this.planks.push({ ax: pts[k][0] + dx * o, az: pts[k][1] + dz * o, ay: yAt(d0), by: yAt(d1), dx, dz, L: d1 - d0 + (end ? 0 : .35), w: W, d0 });
        if (k > 0 && !last && d0 > gap1 - .01 && Math.abs(dx * (pts[k][0] - pts[k - 1][0]) + dz * (pts[k][1] - pts[k - 1][1])) < .999 * (cum[k] - cum[k - 1])) this.plankDiscs.push({ x: pts[k][0], z: pts[k][1], y: yAt(cum[k]), r: W / 2 + .2 });
      }
      // kickers sit on the last 7m of a run: give them their run's full length so the lip is in the right place
      this.plankRuns = this.planks.slice();
      this.planks.forEach((pk, k) => {
        const yaw = Math.atan2(pk.dx, pk.dz), slope = Math.atan2(pk.by - pk.ay, pk.L), ux2 = pk.dx, uz2 = pk.dz;
        for (let d = .3; d < pk.L; d += .62) { const y = this.plankAt(pk, d);
          add('box', M4.chain(M4.T(pk.ax + ux2 * d, y - .07, pk.az + uz2 * d), M4.RY(yaw), M4.RX(-slope), M4.S(W, .14, .5)), (Math.floor(d / .62) % 3) ? '#8a6136' : '#7a5230'); }
        for (const sg of [-1, 1]) {
          const ox = uz2 * sg * (W / 2 - .15), oz = -ux2 * sg * (W / 2 - .15);
          span(d, [pk.ax + ox, pk.ay - .25, pk.az + oz], [pk.ax + ux2 * pk.L + ox, pk.by - .25, pk.az + uz2 * pk.L + oz], 0, .3, .3, '#3a3f4a');
          span(glow, [pk.ax + ox * 1.05, pk.ay + .02, pk.az + oz * 1.05], [pk.ax + ux2 * pk.L + ox * 1.05, pk.by + .02, pk.az + uz2 * pk.L + oz * 1.05], 0, .06, .12, '#33e6ff');
        }
        if (pk.L > 12 || k % 3 === 0) for (const dd of [.5, pk.L - .5]) { const y = this.plankAt(pk, dd);
          for (const sg of [-1, 1]) { const x = pk.ax + ux2 * dd + uz2 * sg * (W / 2 + .1), z = pk.az + uz2 * dd - ux2 * sg * (W / 2 + .1); add('cyl', M4.TRS(x, y + .8, z, 0, .12, 1.6, .12), '#3a3f4a'); addTo(glow, 'sphere', M4.TRS(x, y + 1.7, z, 0, .28, .28, .28), '#ffd23a'); } }
        const mid = pk.L / 2, my = this.plankAt(pk, mid), mx = pk.ax + ux2 * mid, mz = pk.az + uz2 * mid, under = T.info(mx, mz);
        if (pk.L < 12 && k % 4) {} else if (!(under && under.al < under.p.E + 6)) { add('cone', M4.chain(M4.T(mx, my - 7, mz), M4.RX(Math.PI), M4.S(7, 10, 6)), ROCKS[k % 4]); add('cyl', M4.TRS(mx, my - 2.3, mz, yaw, 7.2, .6, 6.2), th.grass[0]);
          for (const sg of [-1, 1]) add('box', M4.TRS(mx + uz2 * sg * 1.2, my - 1.2, mz - ux2 * sg * 1.2, 0, .08, 2.2, .08), '#2a2d33'); }
        else for (const sg of [-1, 1]) add('box', M4.TRS(mx + uz2 * sg * 1.9, my - .5, mz - ux2 * sg * 1.9, 0, .06, 1, .06), '#2a2d33');
      });
      for (const dk of this.plankDiscs) add('cyl', M4.TRS(dk.x, dk.y - .12, dk.z, 0, dk.r * 2, .24, dk.r * 2), '#7a5230');   // joints in the curve
      // a big flashing arrow at the turn-off
      const [sx, sy, sz] = edge(S[Math.max(0, i0 - 18)], sA * (S[i0].E + 3));
      add('cyl', M4.TRS(sx, sy + 3, sz, 0, .25, 6, .25), '#3a3f4a'); add('box', M4.TRS(sx, sy + 6.2, sz, S[i0].ang, .3, 1.8, 3.4), '#1b1d22');
      this.shortcutSign = { x: sx, y: sy + 6.2, z: sz, ang: S[i0].ang, sg: sA };
    }
    // ---- Grand Central: a station hall over the street the express runs down
    this.boards = []; this.clocks = [];
    if (T.street) {
      const a0 = T.street.i0 + 26, a1 = T.street.i1 - 26, PL = 10;   // platforms PL wide beyond the road's edge
      const IRON = '#3f5258', CREAM = '#efe6d2', BRICK = ['#9c4a36', '#a85640', '#8f4230'];
      const FOLK = ['#e8323f', '#2f8cff', '#ffd23a', '#3ddc84', '#b665ff', '#ff8a1f', '#f4f4f4', '#2a2d33'], SKIN = ['#f1c9a5', '#d9a77c', '#a8714a', '#6e4a32'];
      for (let i = a0; i <= a1; i++) {
        const p = S[i], q = S[i + 1] || p;
        for (const sg of [-1, 1]) {
          // the platform slab, its yellow edge line and the brick wall behind it
          const A = edge(p, sg * (p.E + PL / 2)), B = edge(q, sg * (q.E + PL / 2));
          span(d, [A[0], A[1] - .6, A[2]], [B[0], B[1] - .6, B[2]], 0, 1.2, PL, i % 2 ? '#bdb6a8' : '#c6bfb1');
          const Y0 = edge(p, sg * (p.E + .4)), Y1 = edge(q, sg * (q.E + .4));
          span(d, Y0, Y1, .03, .06, .5, '#ffd23a');
          const W0 = edge(p, sg * (p.E + PL)), W1 = edge(q, sg * (q.E + PL));
          span(d, W0, W1, 7, 14, 1, BRICK[i % 3]);
          if (i % 6 === 3) { const [x, y, z] = W0; addTo(glow, 'box', M4.TRS(x - p.tz * sg * .55, y + 6, z + p.tx * sg * .55, p.ang, .2, 6, 2.6), '#ffd890'); addTo(glow, 'cyl', M4.chain(M4.T(x - p.tz * sg * .55, y + 9, z + p.tx * sg * .55), M4.RY(p.ang), M4.RX(Math.PI / 2), M4.S(2.6, .2, 2.6)), '#ffd890'); }   // arched windows
          if (i % 2 === 0) { const [x, y, z] = edge(p, sg * (p.E + .2)); this.addStatic(x, z, 1.1, y - 2, y + 6); }   // a solid kerb: no driving onto the platforms
        }
        if ((i - a0) % 6 === 0) { // an arched iron rib from wall to wall, with a hanging lamp
          const R = p.E + PL, n = 14;
          for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * R); add('box', M4.TRS(x, y + 7, z, p.ang, 1.3, 14, 1.3), IRON); }
          for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI, b = (k + 1) / n * Math.PI, rise = R * .42;
            const P0 = edge(p, -Math.cos(a) * R), P1 = edge(p, -Math.cos(b) * R);
            P0[1] += 14 + Math.sin(a) * rise; P1[1] += 14 + Math.sin(b) * rise;
            span(d, P0, P1, 0, .9, .9, IRON);
          }
          const [lx, ly, lz] = edge(p, 0);
          add('cyl', M4.TRS(lx, ly + 14 + R * .42 - 4, lz, 0, .12, 8, .12), '#2a2d33'); addTo(glow, 'sphere', M4.TRS(lx, ly + 14 + R * .42 - 8.4, lz, 0, 1.1, 1.1, 1.1), '#fff1c4');
          if ((i - a0) % 18 === 0 && i > a0 && i < a1 - 4) for (const sg of [-1, 1]) { // departure boards over the platforms
            const [bx, by, bz] = edge(p, sg * (p.E + PL * .5));
            add('box', M4.TRS(bx, by + 7.5, bz, p.ang, 6, 2.4, .4), '#1b1d22'); add('cyl', M4.TRS(bx, by + 10.6, bz, 0, .1, 4, .1), '#2a2d33');
            this.boards.push({ x: bx, y: by + 7.5, z: bz, ang: p.ang, tx: p.tx, tz: p.tz });
          }
        }
        if (i % 4 === 0) { // the glass roof's long beams
          for (const f of [-.7, -.35, 0, .35, .7]) { const R = p.E + PL, a = Math.acos(f), P0 = edge(p, -f * R), P1 = edge(q, -f * R); const h = 14 + Math.sin(a) * R * .42 + .5; P0[1] += h; P1[1] += h; span(d, P0, P1, 0, .3, .3, '#56696f'); }
        }
        for (const sg of [-1, 1]) if (hash2(i, sg * 7) < .3) { // people waiting on the platforms, benches and suitcases
          const lat = sg * (p.E + 2 + hash2(i, sg * 9) * (PL - 4)), [x, y, z] = edge(p, lat), c = FOLK[(i * 3 + (sg > 0 ? 1 : 0)) % FOLK.length], sk = SKIN[i % 4];
          if (hash2(i, sg * 11) < .75) {
            add('cyl', M4.TRS(x, y + .45, z, 0, .32, .9, .32), '#2a2d33'); add('cyl', M4.TRS(x, y + 1.25, z, 0, .5, .9, .4), c); add('sphere', M4.TRS(x, y + 1.95, z, 0, .3, .32, .3), sk);
            if (hash2(i, sg * 13) < .4) add('box', M4.TRS(x + .5, y + .35, z, p.ang, .5, .7, .25), FOLK[(i + 4) % 8]);
          } else { add('box', M4.TRS(x, y + .45, z, p.ang, .6, .12, 2.6), '#7a5232'); add('box', M4.TRS(x - p.tz * sg * .25, y + .75, z + p.tx * sg * .25, p.ang, .1, .6, 2.6), '#7a5232'); for (const o of [-1, 1]) add('box', M4.TRS(x + p.tx * o, y + .22, z + p.tz * o, p.ang, .5, .45, .1), '#2a2d33'); }
        }
      }
      for (const [ie, dir] of [[a0, -1], [a1, 1]]) { // the grand entrance arches at each end, with round windows
        const p = S[ie], R = p.E + PL;
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * Math.PI, b = (k + 1) / 16 * Math.PI, rise = R * .42, P0 = edge(p, -Math.cos(a) * R), P1 = edge(p, -Math.cos(b) * R);
          P0[1] += 14 + Math.sin(a) * rise; P1[1] += 14 + Math.sin(b) * rise; span(d, P0, P1, 0, 2.4, 2, CREAM);
        }
        const [cx2, cy2, cz2] = edge(p, 0), top = cy2 + 14 + R * .42;
        add('box', M4.TRS(cx2, top + 4.5, cz2, p.ang, R * 1.1, 9, 1.6), CREAM);                                   // the facade above the arch
        add('box', M4.TRS(cx2, top + 9.4, cz2, p.ang, R * 1.2, 1, 2.2), '#d8ccb2');
        const rx = cx2 + p.tx * dir * .9, rz = cz2 + p.tz * dir * .9, ry = top + 4.5;
        addTo(glow, 'cyl', M4.chain(M4.T(rx, ry, rz), M4.RY(p.ang), M4.RX(Math.PI / 2), M4.S(7, .2, 7)), '#ffe2a0');  // a rose window
        for (let k = 0; k < 8; k++) add('box', M4.chain(M4.T(rx + p.tx * dir * .2, ry, rz + p.tz * dir * .2), M4.RY(p.ang), M4.RZ(k / 8 * Math.PI), M4.S(.35, 7, .3)), IRON);
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; add('box', M4.chain(M4.T(rx + p.tx * dir * .25, ry, rz + p.tz * dir * .25), M4.RY(p.ang), M4.RZ(a), M4.T(0, 3.6, 0), M4.S(1.2, .45, .35)), CREAM); }
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * R); add('box', M4.TRS(x, y + 9, z, p.ang, 3, 18, 3), CREAM); add('cone', M4.TRS(x, y + 19.5, z, 0, 3.4, 3, 3.4), '#2f6b4f'); }
      }
      { // the clock tower beside the entrance
        const p = S[a0], [x, y, z] = edge(p, (p.E + PL + 9));
        add('box', M4.TRS(x, y + 16, z, p.ang, 8, 32, 8), BRICK[0]);
        for (let k = 0; k < 5; k++) add('box', M4.TRS(x, y + 4 + k * 6.5, z, p.ang, 8.4, .6, 8.4), CREAM);
        add('box', M4.TRS(x, y + 34, z, p.ang, 9, 4, 9), CREAM); add('cone', M4.TRS(x, y + 41, z, 0, 7, 10, 7), '#2f6b4f');
        for (let k = 0; k < 4; k++) { const a = p.ang + k * Math.PI / 2, fx2 = Math.sin(a), fz2 = Math.cos(a);
          add('cyl', M4.chain(M4.T(x + fx2 * 4.25, y + 28, z + fz2 * 4.25), M4.RY(a), M4.RX(Math.PI / 2), M4.S(5.5, .3, 5.5)), '#fffbea');
          this.clocks = this.clocks || []; this.clocks.push({ x: x + fx2 * 4.5, y: y + 28, z: z + fz2 * 4.5, a });
        }
        add('box', M4.TRS(x, (y - 2 + deep) / 2, z, p.ang, 6, y - 2 - deep, 6), BRICK[2]);   // its footing, down into the haze
      }
    }
    // ---- the freight yard: five shunting trains slide back and forth across the road between stacks of containers
    this.shunters = []; this.cranes = [];
    { let y0 = S.findIndex(q => q.yard), y1 = y0; while (y0 >= 0 && y1 + 1 < N && S[y1 + 1].yard) y1++;
      if (y0 >= 0) {
        const CONT = ['#c4302b', '#2f6bd1', '#e8a21f', '#3d9a4a', '#7a3fb6', '#d9d9d9', '#1f8a8a', '#e05a1f'], FLOOR = 52;
        const tracks = [], nT = 5;
        for (let k = 0; k < nT; k++) tracks.push(Math.round(y0 + 8 + (y1 - y0 - 16) * k / (nT - 1)));
        // the yard floor either side, gravel over rock
        for (let i = y0 - 6; i <= y1 + 6; i++) { const p = S[i], q = S[i + 1] || p; for (const sg of [-1, 1]) {
          const A = edge(p, sg * (p.E + FLOOR / 2)), B = edge(q, sg * (q.E + FLOOR / 2));
          span(d, [A[0], A[1] - .5, A[2]], [B[0], B[1] - .5, B[2]], 0, 1, FLOOR, (i >> 1) % 2 ? '#8a857c' : '#928c82');
          span(d, [A[0], A[1] - 5, A[2]], [B[0], B[1] - 5, B[2]], 0, 8, FLOOR - 2, ROCKS[(i >> 2) % 4]);
          if (i % 4 === 0) add('cone', M4.chain(M4.T(A[0], A[1] - 18, A[2]), M4.RX(Math.PI), M4.S(FLOOR * .6, 22 + hash2(i, sg) * 18, 8)), ROCKS[(i >> 2) % 4]);
        } }
        tracks.forEach((ti, k) => {
          const q = S[ti], ax = q.tz, az = -q.tx, A = q.E + 18, ext = q.E + FLOOR - 3;
          // track right across: sleepers and rails, buffer stops at each end
          for (let o = -ext; o <= ext; o += 1.3) { const x = q.x + ax * o, z = q.z + az * o; add('box', M4.TRS(x, q.y + .03, z, q.ang + Math.PI / 2, .5, .1, 3), Math.abs(o) < q.E ? '#4a3a2a' : '#5a4632'); }
          for (const r of [-.75, .75]) span(d, [q.x - ax * ext + q.tx * r, q.y + .12, q.z - az * ext + q.tz * r], [q.x + ax * ext + q.tx * r, q.y + .12, q.z + az * ext + q.tz * r], 0, .14, .14, '#c9d0db');
          for (const sg of [-1, 1]) { const x = q.x + ax * sg * (ext + .6), z = q.z + az * sg * (ext + .6); add('box', M4.TRS(x, q.y + .8, z, q.ang, 3.2, 1.6, .8), '#e8323f'); add('box', M4.TRS(x, q.y + 1.2, z, q.ang, 3.3, .3, .9), '#ffffff'); }
          this.shunters.push({ x: q.x, y: q.y, z: q.z, ax, az, ang: q.ang, A, half: 15.6, v: 15 + hash2(k, 61) * 7, dw: 1.4 + hash2(k, 62) * 2.6, ph: hash2(k, 63) * 20, E: q.E, k });
        });
        // container stacks on the floor between the tracks
        for (let i = y0 - 4; i <= y1 + 4; i += 3) { if (tracks.some(ti => Math.abs(ti - i) < 4)) continue;
          const p = S[i];
          for (const sg of [-1, 1]) for (const off of [10, 19, 28, 37]) { if (hash2(i * 3 + off, sg) < .3) continue;
            const [x, y, z] = edge(p, sg * (p.E + off)), h = 1 + Math.floor(hash2(i, off + sg) * 3);
            for (let lv = 0; lv < h; lv++) { const c = CONT[(i + off + lv * 3 + (sg > 0 ? 1 : 0)) % CONT.length], yy = y + 1.35 + lv * 2.75;
              add('box', M4.TRS(x, yy, z, p.ang + Math.PI / 2, 8, 2.6, 2.5), c);
              for (let r = -3; r <= 3; r++) add('box', M4.TRS(x + p.tz * sg * 0 + p.tz * r * 1.1, yy, z - p.tx * r * 1.1, p.ang + Math.PI / 2, .12, 2.5, 2.6), shade(c, .8));   // corrugated ribs
              add('box', M4.TRS(x, yy, z, p.ang + Math.PI / 2, 8.1, .2, 2.6), shade(c, .7)); } } }
        { // a gantry crane straddling the road over the middle of the yard (its trolley moves)
          const q = S[(y0 + y1) >> 1], W = q.E + 30, H = 24;
          for (const sg of [-1, 1]) for (const al of [-9, 9]) { const x = q.x + q.tz * sg * W + q.tx * al, z = q.z - q.tx * sg * W + q.tz * al; add('box', M4.TRS(x, q.y + H / 2, z, q.ang, 1.4, H, 1.4), '#ffb21f'); }
          for (const al of [-9, 9]) span(d, [q.x - q.tz * W + q.tx * al, q.y + H, q.z + q.tx * W + q.tz * al], [q.x + q.tz * W + q.tx * al, q.y + H, q.z - q.tx * W + q.tz * al], 0, 2, 1.6, '#ffb21f');
          for (const sg of [-1, 1]) span(d, [q.x + q.tz * sg * W - q.tx * 9, q.y + H, q.z - q.tx * sg * W - q.tz * 9], [q.x + q.tz * sg * W + q.tx * 9, q.y + H, q.z - q.tx * sg * W + q.tz * 9], 0, 1.6, 1.4, '#ffb21f');
          add('box', M4.TRS(q.x + q.tz * W, q.y + H - 3, q.z - q.tx * W, q.ang, 4, 4, 5), '#3a3f4a');   // the operator's cab
          this.cranes.push({ x: q.x, y: q.y + H, z: q.z, tz: q.tz, tx: q.tx, ang: q.ang, W });
        }
        for (const [ie, sg] of [[y0 - 3, -1], [y0 - 3, 1], [y1 + 3, -1], [y1 + 3, 1]]) { // floodlight towers
          const p = S[ie], [x, y, z] = edge(p, sg * (p.E + 46));
          add('cyl', M4.TRS(x, y + 15, z, 0, .7, 30, .7), '#7a808a'); add('box', M4.TRS(x, y + 30.5, z, p.ang, 5, 2.2, 1), '#3a3f4a');
          for (let k = 0; k < 4; k++) addTo(glow, 'box', M4.TRS(x - p.tz * sg * .55 + p.tx * (k - 1.5) * 1.1, y + 30.5, z + p.tx * sg * .55 + p.tz * (k - 1.5) * 1.1, p.ang, .9, 1.6, .2), '#fff6d0');
        }
        { // the goods shed
          const p = S[y1 - 4], [x, y, z] = edge(p, -(p.E + 40));
          add('box', M4.TRS(x, y + 6, z, p.ang, 22, 12, 34), '#a24a32');
          for (let k = 0; k < 5; k++) add('wedge', M4.TRS(x + p.tx * (k - 2) * 6.6, y + 13.6, z + p.tz * (k - 2) * 6.6, p.ang + Math.PI / 2, 6.6, 3.2, 22.4), k % 2 ? '#5c626c' : '#6b7280');
          for (let k = 0; k < 3; k++) { const [dx2, dy2, dz2] = edge(p, -(p.E + 28.9)); add('box', M4.TRS(dx2 + p.tx * (k - 1) * 10, dy2 + 3.5, dz2 + p.tz * (k - 1) * 10, p.ang, .3, 7, 6), '#3a3f4a'); }
        }
      }
    }
    // ---- pinball tables: pop bumpers, flippers, giant steel balls, spinner gates and a backbox light show on each table,
    //      and between tables a bridge of giant bumpers on springs that bounce you from one to the next across the gap
    this.popBumpers = []; this.flippers = []; this.chains = []; this.steel = []; this.spinners = []; this.backboxes = []; this.tables = []; this.pinArt = []; this.slings = []; this.drops = [];
    const deepP = T.minY - 190;
    const isTab = i => S[i] && S[i].pin && !S[i].gap;
    for (let i = 0; i < N; i++) if (isTab(i) && !isTab(i - 1)) {
      let e = i; while (isTab(e + 1)) e++;
      const gapAfter = S[e + 1] && S[e + 1].pinGap >= 0, end = e - 14, len = end - i, tn = this.tables.length;
      this.tables.push({ a: i, e, end });
      const at = (f, lat) => { const p = S[Math.round(i + len * f)]; return [p, ...edge(p, lat * p.w)]; };
      [[.14, -.38], [.24, .3], [.4, -.05], [.56, .36], [.66, -.32], [.82, .1]].forEach(([f, lt], bi) => { const [p, x, y, z] = at(f, lt); this.popBumpers.push({ x, y, z, r: 2.8, hitT: -9, perm: false, ph: f * 9 });
        const rc = ['#ff3ccf', '#33e6ff', '#ffd23a'][bi % 3];   // a glowing ring printed round each bumper
        for (let k = 0; k < 28; k++) { const a2 = k / 28 * Math.PI * 2; addTo(glow, 'box', M4.chain(M4.T(x + Math.cos(a2) * 5.2, y + .05, z + Math.sin(a2) * 5.2), M4.RY(-a2), M4.S(.32, .05, 1.22)), rc); }
        add('cyl', M4.TRS(x, y + .02, z, 0, 9.6, .03, 9.6), '#241a6a'); });
      const fp = S[gapAfter ? e - 4 : e - 10];
      for (const side of [-1, 1]) {   // at the bottom of a table that leads on to another, these are the giant launch flippers
        const [x, y, z] = edge(fp, side * fp.w * (gapAfter ? .9 : .72));
        this.flippers.push({ id: this.flippers.length, x, y, z, side, dx: fp.tz, dz: -fp.tx, tx: fp.tx, tz: fp.tz, len: fp.w * (gapAfter ? .62 : .38), ph: (this.flippers.length >> 1) * .9 + (side > 0 ? .08 : 0), hitT: -9, launch: gapAfter, g: gapAfter ? S[e + 1].pinGap : -1 });
        add('cyl', M4.TRS(x, y + .5, z, 0, 1.6, 1, 1.6), '#c9d0db');
      }
      for (let k = i; k <= e; k += 2) for (const sg of [-1, 1]) {     // neon strips down both edges of the table
        const q = S[k], [x, y, z] = edge(q, sg * (q.E - .4));
        addTo(glow, 'box', M4.TRS(x, y + .35, z, q.ang, .35, .5, 2.1), (k >> 1) % 6 < 3 ? '#ff3ccf' : '#33e6ff');
      }
      { // ---- the rest of a real machine: inserts, rollover lanes, slingshots, drop targets, wire ramps and the backglass
        const PC = ['#ff3ccf', '#33e6ff', '#ffd23a', '#3ddc84', '#ff8a1f'];
        for (let k = i + 10; k < end - 6; k += 6) { // glowing arrow inserts up the middle, and round lamps either side
          const q = S[k], [x, y, z] = edge(q, 0), c = PC[((k - i) / 6 | 0) % 5];
          for (const sg of [-1, 1]) addTo(glow, 'box', M4.chain(M4.T(x + q.tz * sg * .55 - q.tx * .2, y + .05, z - q.tx * sg * .55 - q.tz * .2), M4.RY(q.ang + sg * .6), M4.S(.35, .06, 1.7)), c);
          if (((k - i) / 6 | 0) % 2 === 0) for (const sg of [-1, 1]) { const [lx, ly, lz] = edge(q, sg * q.w * .34); addTo(glow, 'disc', M4.TRS(lx, ly + .04, lz, 0, 1.3, .06, 1.3), PC[(((k - i) / 6 | 0) + (sg > 0 ? 2 : 0)) % 5]); add('disc', M4.TRS(lx, ly + .02, lz, 0, 1.7, .04, 1.7), '#c9d0db'); }
        }
        { // rollover lanes at the top: chrome lane posts with lit tops, a lamp in each lane
          const q = S[i + 12];
          if (!(S[i - 1] && S[i - 1].gap)) for (const f of [-.66, -.22, .22, .66]) { const [x, y, z] = edge(q, f * q.w); /* not where you land off a bumper bridge */ add('cyl', M4.TRS(x, y + .9, z, 0, .55, 1.8, .55), '#c9d0db'); addTo(glow, 'sphere', M4.TRS(x, y + 1.95, z, 0, .6, .6, .6), '#fff3c8'); this.addStatic(x, z, .45, y - 2, y + 2.4); }
          for (const f of [-.88, -.44, 0, .44, .88]) { const [x, y, z] = edge(q, f * q.w); addTo(glow, 'disc', M4.TRS(x, y + .05, z, 0, 1.6, .06, 1.6), PC[Math.round((f + 1) * 2.3) % 5]); }
        }
        { // slingshots just up from the flippers: white kickers with glowing rubber faces
          const q = S[e - 18];
          for (const sg of [-1, 1]) {
            const [x, y, z] = edge(q, sg * (q.E - 1.9)), M = M4.chain(M4.T(x, y, z), M4.RY(q.ang));   // right up against the wall: nothing gets stuck behind it
            add('box', M4.mul(M, M4.TRS(0, .9, 0, sg * .35, 2.6, 1.8, 7)), '#e9ecf1');
            addTo(glow, 'box', M4.mul(M, M4.TRS(-sg * 1.35, 1.0, 0, sg * .35, .3, 1.3, 6.4)), PC[(tn + 2) % 5]);
            for (const o of [-2, 2]) { const [px, py, pz] = edge(S[e - 18 + o], sg * (q.E - 1.9)); add('cyl', M4.TRS(px, py + 1, pz, 0, .7, 2, .7), '#c9d0db'); }
            this.slings.push({ x, y, z, r: 2.4, hitT: -9, perm: true });   // it kicks you back into play, like the real thing
          }
        }
        { // a bank of drop targets along one side
          const sg = tn % 2 ? -1 : 1;
          for (let t = 0; t < 5; t++) { const q = S[Math.round(i + len * .3) + t * 2], [x, y, z] = edge(q, sg * q.w * .9);   // drawn live: they drop when driven over
            add('box', M4.TRS(x, y + .03, z, q.ang, .9, .06, 2.1), '#2a2d33');
            this.drops.push({ x, y, z, ang: q.ang, nx: -q.tz * sg, nz: q.tx * sg, c: PC[(t + tn) % 5], hitT: -99 }); }
        }
        { // a chrome wire ramp looping right over the table
          const qa = S[Math.round(i + len * .58)], qb = S[Math.round(i + len * .78)], n = 28, pts = [];
          for (let k = 0; k <= n; k++) { const u = k / n, q = S[Math.round(i + len * (.58 + .2 * u))], lat = (u * 2 - 1) * q.E * 1.05, [x, y, z] = edge(q, lat); pts.push([x, y + 2 + Math.sin(u * Math.PI) * 10, z]); }
          for (const off of [-.8, .8]) for (let k = 0; k < n; k++) {
            const A = pts[k], B = pts[k + 1], d = v3.sub(B, A), l = v3.len(d), mid = v3.mul(v3.add(A, B), .5), px = -qa.tx * off, pz = -qa.tz * off;
            add('box', M4.chain(M4.T(mid[0] + px, mid[1], mid[2] + pz), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.16, .16, l + .05)), '#dfe5ee');
          }
          for (let k = 2; k < n; k += 4) { const A = pts[k]; addTo(glow, 'box', M4.TRS(A[0], A[1] - .25, A[2], qa.ang, .2, .2, 1.8), PC[(k / 4 | 0) % 5]); }   // little lights along it
          for (const k of [0, n]) { const A = pts[k]; add('cyl', M4.TRS(A[0], A[1] - 1.1, A[2], 0, .35, 2.4, .35), '#8a919c'); }
        }
      }
      // two giant steel balls rolling down the outside lanes; the flippers lob them back up the table over your head

      { // a spinner gate halfway down: a flat plate on an axle that whirls when you drive under it
        const q = S[Math.round(i + len * .48)];
        for (const sg of [-1, 1]) { const [x, y, z] = edge(q, sg * (q.E - .8)); add('box', M4.TRS(x, y + 4.2, z, q.ang, .9, 8.4, .9), '#2a1f4a'); addTo(glow, 'box', M4.TRS(x, y + 4.2, z, q.ang, 1, .5, 1), '#ffd23a'); this.addStatic(x, z, .6, y - 2, y + 9); }
        this.spinners.push({ x: q.x, y: q.y + 7.6, z: q.z, ang: q.ang, tx: q.tx, tz: q.tz, w: q.E - .8, a: 0, wv: 1.5 });
      }
      { // the backbox: a tall pinball head beside the start of the table, standing on a tower out of the depths
        const q = S[i + 8], sg = tn % 2 ? 1 : -1, [x, y, z] = edge(q, sg * (q.E + 13)), yaw = q.ang, top = y + 22;
        add('box', M4.TRS(x, top - 9, z, yaw, 17, 17, 2.2), '#1a1330');
        add('box', M4.TRS(x, top + 1.6, z, yaw, 17.6, 3.6, 2.6), '#2a1f4a');
        addTo(glow, 'box', M4.TRS(x - q.tx * 1.35, top + 1.6, z - q.tz * 1.35, yaw, 16, 2.4, .2), ['#ff3ccf', '#33e6ff', '#ffd23a', '#3ddc84'][tn % 4]);
        for (const lx of [-6, 6]) add('box', M4.TRS(x + q.tz * lx, (top - 18 + deepP) / 2, z - q.tx * lx, yaw, 1.6, top - 18 - deepP, 1.6), '#3a3f4a');
        this.backboxes.push({ x, y: top - 9, z, yaw, tx: q.tx, tz: q.tz, n: tn });
        { const fx = -q.tx, fz = -q.tz, fy = Math.atan2(fx, fz); this.pinArt.push({ m: M4.chain(M4.T(x + fx * 1.15, top - 9, z + fz * 1.15), M4.RY(fy), M4.S(15.5, 7.75, 1)), ad: 8 }); }
      }
      if (!(S[i - 1] && S[i - 1].gap)) { // the gateway arch onto the first table
        const g = S[i + 4];
        for (const sg of [-1, 1]) { const [x, y, z] = edge(g, sg * (g.E - 1)); add('box', M4.TRS(x, y + 5, z, g.ang, 1.4, 10, 1.4), '#2a1f4a'); this.addStatic(x, z, .8, y - 2, y + 11); }
        const [x, y, z] = edge(g, 0); add('box', M4.TRS(x, y + 10.4, z, g.ang, g.E * 2, 1.8, .8), '#2a1f4a');
        for (let k = 0; k < 18; k++) { const [bx, by, bz] = edge(g, (k / 17 - .5) * (g.E * 2 - 3)); addTo(glow, 'sphere', M4.TRS(bx, by + 10.4, bz, 0, .5, .5, .5), ['#ff3ccf', '#ffd23a', '#33e6ff'][k % 3]); }
      }
      if (gapAfter) { // the launch: the flippers fire you along a glowing dotted arc to the next table, up and across the gap
        const gi = S[e + 1].pinGap, G0 = T.pinGaps[gi], E0 = S[e], L0 = S[G0.land], dx = L0.x - E0.x, dz = L0.z - E0.z, hl = Math.hypot(dx, dz), px = dz / hl, pz = -dx / hl;
        const ch = [], peak = Math.max(E0.y, L0.y) + 9;
        for (let k = 1; k < 24; k++) { const u = k / 24, y = E0.y + (L0.y - E0.y) * u + 4 * (peak - (E0.y + L0.y) / 2) * u * (1 - u);
          addTo(glow, 'sphere', M4.TRS(E0.x + dx * u, y + 1, E0.z + dz * u, 0, .7, .7, .7), ['#ff3ccf', '#33e6ff', '#ffd23a'][k % 3]); }
        for (const sg of [-1, 1]) { const [x, y, z] = edge(L0, sg * (L0.E - 1)); add('cyl', M4.TRS(x, y + 3, z, 0, .7, 6, .7), '#2a1f4a'); addTo(glow, 'sphere', M4.TRS(x, y + 6.4, z, 0, 1.4, 1.4, 1.4), '#3ddc84'); }   // the landing: two green beacons
        ch.px = px; ch.pz = pz; this.chains[gi] = ch;
        for (const sg of [-1, 1]) { const [x, y, z] = edge(E0, sg * (E0.E - .8)); add('cyl', M4.TRS(x, y + 1.6, z, 0, 1.4, 3.2, 1.4), '#2a1f4a'); addTo(glow, 'cyl', M4.TRS(x, y + 3.3, z, 0, 1.5, .4, 1.5), '#ff3ccf'); }
      }
    }
    // ---- giant cannons: the road runs into the barrel and it fires you across the chasm to the road beyond
    this.cannons = [];
    T.pinGaps.forEach((G0, g) => {
      if (this.chains[g]) return;   // (pinball tables have their own flippers)
      const E0 = S[G0.i0 - 1], L0 = S[G0.land], dx = L0.x - E0.x, dz = L0.z - E0.z, hl = Math.hypot(dx, dz), ch = [];
      ch.px = dz / hl; ch.pz = -dx / hl; this.chains[g] = ch;
      const Rb = E0.E + 1.5, i1 = G0.i0 - 1, i0 = Math.max(1, i1 - 14);
      for (let i = i0; i <= i1; i++) { // the barrel: solid dark iron with a few brass bands
        const q = S[i], cy = q.y + Rb - 1.2, brass = (i - i0) % 7 === 3 || i >= i1 - 1, K = 26;
        for (let k = 0; k < K; k++) { const a = (k + .5) / K * Math.PI * 2;
          if (Math.sin(a) < -.55) continue;   // no floor: the road is the floor
          const o = [q.x + q.tz * Math.cos(a) * Rb, cy + Math.sin(a) * Rb, q.z - q.tx * Math.cos(a) * Rb];
          add('box', M4.chain(M4.T(...o), M4.RY(q.ang), M4.RZ(a + Math.PI / 2), M4.S(2 * Math.PI * Rb / K + .15, brass ? 1.3 : .9, 2.3)), brass ? '#c9a227' : '#24272d'); }
      }
      { const q = S[i1], cy = q.y + Rb - 1.2; for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; if (Math.sin(a) < -.55) continue; addTo(glow, 'box', M4.chain(M4.T(q.x + q.tz * Math.cos(a) * (Rb + .3), cy + Math.sin(a) * (Rb + .3), q.z - q.tx * Math.cos(a) * (Rb + .3)), M4.RY(q.ang), M4.RZ(a + Math.PI / 2), M4.S(2 * Math.PI * Rb / 30 + .1, .5, .4)), '#ff8a1f'); } }   // a glowing muzzle
      const qm = S[Math.round((i0 + i1) / 2)];
      for (const sg of [-1, 1]) { // the gun carriage's giant wagon wheels
        const [wx, wy, wz] = edge(qm, sg * (Rb + 2.5)), WR = Rb * .7;
        add('cyl', M4.chain(M4.T(wx, wy + WR - 2, wz), M4.RY(qm.ang + Math.PI / 2), M4.RX(Math.PI / 2), M4.S(WR * 2, 1.2, WR * 2)), '#6b4a2e');
        for (let k = 0; k < 8; k++) add('box', M4.chain(M4.T(wx, wy + WR - 2, wz), M4.RY(qm.ang), M4.RZ(k * Math.PI / 8), M4.T(0, 0, sg * .3), M4.S(WR * 1.9, .6, .7)), '#3a2a1c');
        this.addStatic(wx, wz, 2, wy - 2, wy + WR * 2);
      }
      const qf = S[i1];
      this.cannons.push({ g, x: qf.x, y: qf.y + Rb - 1.2, z: qf.z, tx: qf.tx, tz: qf.tz, R: Rb, hitT: -9 });
      for (const sg of [-1, 1]) { const [x, y, z] = edge(L0, sg * (L0.E - 1)); add('cyl', M4.TRS(x, y + 3, z, 0, .7, 6, .7), '#3a3f4a'); addTo(glow, 'sphere', M4.TRS(x, y + 6.4, z, 0, 1.4, 1.4, 1.4), '#3ddc84'); }   // the landing beacons
    });
    // ---- castle gatehouses: a tower each side, the gate arch over the road (its portcullis is drawn live)
    this.gates = (T.portc || []).map(pc => {
      const p = S[pc.i];
      for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + 4));
        add('cyl', M4.TRS(x, (y + 22 + y - 30) / 2, z, 0, 7.6, 52, 7.6), '#bdb6aa');
        add('cyl', M4.TRS(x, y + 22.4, z, 0, 8.6, .8, 8.6), '#a8a094');
        for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; add('box', M4.TRS(x + Math.cos(an) * 3.7, y + 23.5, z + Math.sin(an) * 3.7, -an, 1.5, 1.6, 1.5), '#a8a094'); }
        add('cone', M4.TRS(x, y + 27, z, 0, 8, 7, 8), '#e2262f'); add('cyl', M4.TRS(x, y + 32, z, 0, .14, 3.4, .14), '#5a4232');
        add('box', M4.chain(M4.T(x, y + 33, z), M4.RY(p.ang + Math.PI / 2), M4.T(1, 0, 0), M4.S(2, 1.2, .05)), sg > 0 ? '#2f5fd0' : '#ffd23a');
        add('box', M4.TRS(x, y + 9, z, p.ang, .2, 2.4, 1), '#2a2622'); add('box', M4.TRS(x, y + 9, z, p.ang + Math.PI / 2, .2, 2.4, 1), '#2a2622');   // arrow slits
        this.addStatic(x, z, 3.8, y - 2, y + 24);
      }
      add('box', M4.TRS(p.x, p.y + 12.5, p.z, p.ang, p.E * 2 + 8, 6, 6), '#b4ad9f');                 // the arch block over the road
      for (let k = -4; k <= 4; k++) add('box', M4.TRS(p.x + p.tz * k * (p.E + 3) / 4.5, p.y + 16.2, p.z - p.tx * k * (p.E + 3) / 4.5, p.ang, 1.6, 1.4, 6.2), '#a8a094');
      add('box', M4.TRS(p.x + p.tx * 3.05, p.y + 13, p.z + p.tz * 3.05, p.ang, 5, 3.2, .1), '#2f5fd0'); add('box', M4.TRS(p.x - p.tx * 3.05, p.y + 13, p.z - p.tz * 3.05, p.ang, 5, 3.2, .1), '#2f5fd0');   // the coat of arms, both faces
      for (const dz of [-3.05, 3.05]) add('box', M4.TRS(p.x + p.tx * dz * 1.01, p.y + 13, p.z + p.tz * dz * 1.01, p.ang, 1.2, 2.2, .1), '#ffd23a');
      return { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, E: p.E, ang: p.ang };
    });
    // ---- Mount Kaboom: the volcano itself, a jagged cone of basalt with lava running down it and a glowing crater
    if (T.volcano) {
      const V = T.volcano, Rb = 200, Rc = 34, y0 = V.base, yT = V.y, K = 56, NR = 14, tri = (dst, a, b, c, col) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
        if (n[1] < 0 && dst !== 'x') { const t2 = b; b = c; c = t2; n = n.map(q => -q); }
        for (const p of [a, b, c]) { dst.p.push(...p); dst.n.push(...n); dst.c.push(...col); } };
      const ring = j => { const t = j / NR, r = Rc + (Rb - Rc) * Math.pow(1 - t, 1.7), out = [];
        for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, rr = r * (1 + (hash2(k * 3 + 1, j * 7 + 2) - .5) * .14 * (1 - t * .5)); out.push([V.x + Math.cos(a) * rr, y0 + (yT - y0) * t + (hash2(k, j + 40) - .5) * 4 * (1 - t), V.z + Math.sin(a) * rr]); }
        return out; };
      const R = []; for (let j = 0; j <= NR; j++) R.push(ring(j));
      const rockC = (j, k) => { const t = j / NR, h = hash2(k, j * 13), b = [.17 + t * .1, .14 + t * .085, .13 + t * .08]; return b.map(v => v * (.8 + h * .4)); };
      for (let j = 0; j < NR; j++) for (let k = 0; k < K; k++) { const a = R[j][k], b = R[j][(k + 1) % K], c = R[j + 1][(k + 1) % K], e = R[j + 1][k];
        tri(d, a, c, b, rockC(j, k)); tri(d, a, e, c, rockC(j, k + 1)); }
      const cr = []; for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2; cr.push([V.x + Math.cos(a) * Rc * .55, yT - 14, V.z + Math.sin(a) * Rc * .55]); }   // the crater: a bowl inside the rim
      for (let k = 0; k < K; k++) { const a = R[NR][k], b = R[NR][(k + 1) % K], c = cr[(k + 1) % K], e = cr[k]; const col = [.12, .09, .08];
        for (const [P, Q, W2] of [[a, b, c], [a, c, e]]) { const u = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], v = [W2[0] - P[0], W2[1] - P[1], W2[2] - P[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
          for (const [p1, p2, p3, nn] of [[P, Q, W2, n], [P, W2, Q, n.map(q => -q)]]) for (const p of [p1, p2, p3]) { d.p.push(...p); d.n.push(...nn); d.c.push(...col); } } }
      addTo(glow, 'cyl', M4.TRS(V.x, yT - 13.5, V.z, 0, Rc * 1.15, .6, Rc * 1.15), '#ff5a12');   // the lava lake in the crater
      for (let r = 0; r < 7; r++) { const a0 = r * .9 + .4; let prev = null;   // lava rivulets running down the cone
        for (let j = NR; j >= 3; j--) { const k = Math.round(a0 / (Math.PI * 2) * K + Math.sin(j * .7 + r) * 1.5 + K) % K, p = R[j][k], q = [V.x + (p[0] - V.x) * 1.012, p[1] + .3, V.z + (p[2] - V.z) * 1.012];
          if (prev) span(glow, prev, q, 0, .5, 2.4 * (1 - j / NR * .4), j > NR - 4 ? '#ffb52a' : '#ff5a12'); prev = q; } }
      Nature.island(d, V.x, y0 + 2, V.z, Rb * 1.03, 404, { grass: th.grass, dirt: th.dirt, rock: ['#3a302c', '#2c2522', '#453a35', '#332a27'], depth: .9, bare: true });
      this.volc = V;
    }
    // ---- mountains: wherever the road goes underground it goes through a real mountain. Lofted along the road: a craggy
    // ridge outside, an arched rock tunnel inside, a rock face at each end with the portal cut into it. Skull Rock is bone white
    // at the front, with a skull's eyes, nose and teeth around the mouth you drive into
    const triW = (dst, a, b, c, col, want) => { const u = v3.sub(b, a), v = v3.sub(c, a); let n = v3.norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { const t2 = b; b = c; c = t2; n = n.map(q => -q); }
      for (const p of [a, b, c]) { dst.p.push(...p); dst.n.push(-n[0], -n[1], -n[2]); dst.c.push(...col); } };
    for (const mt of T.mountains || []) {
      const K = 17, secs = [], idxs = [];
      for (let i = mt.i0; i <= mt.i1; i += 2) idxs.push(i); if (idxs[idxs.length - 1] !== mt.i1) idxs.push(mt.i1);
      const n0 = idxs.length - 1;
      idxs.forEach((i, j) => { const p = S[i], u = j / n0, inner = [], outer = [];
        const Hm = mt.skull ? 44 - 12 * u + 6 * Math.sin(Math.PI * u) : 18 + 34 * Math.pow(Math.sin(Math.PI * u), .6), Rw = p.E + (mt.skull ? 30 : 24) + 12 * Math.sin(Math.PI * u);
        for (let k = 0; k < K; k++) { const th = Math.PI * (1 - k / (K - 1)), c = Math.cos(th), sn = Math.max(0, Math.sin(th));
          const li = (p.E + .6) * Math.sign(c) * Math.pow(Math.abs(c), .45), hi = 8.8 * Math.pow(sn, .55);
          const jit = k === 0 || k === K - 1 ? 0 : (hash2(i * 3 + k, 11) - .5);
          const lo = Rw * c * (1 + jit * .16), ho = -16 + (Hm + 16) * Math.pow(sn, .8) + jit * 5 * (1 - u * 0);
          inner.push([p.x + p.tz * li, p.y + hi, p.z - p.tx * li]); outer.push([p.x + p.tz * lo, p.y + ho, p.z - p.tx * lo]); }
        secs.push({ p, inner, outer, u }); });
      const col = (u, k, seed) => { const h = .85 + hash2(seed, k) * .3, bone = mt.skull && u < .32;
        return hexRGB(bone ? '#efe7d2' : ['#9a8a76', '#8f806c', '#a39480', '#887a68'][(k + seed) & 3]).map(v => v * h); };
      for (let j = 0; j < n0; j++) { const A = secs[j], B = secs[j + 1], ax = [A.p.x, A.p.y + 4, A.p.z];
        for (let k = 0; k < K - 1; k++) {
          const o1 = A.outer[k], o2 = A.outer[k + 1], o3 = B.outer[k + 1], o4 = B.outer[k], m = v3.mul(v3.add(v3.add(o1, o2), v3.add(o3, o4)), .25), out = v3.sub(m, ax), cc = col(A.u, k, j);
          triW(d, o1, o2, o3, cc, out); triW(d, o1, o3, o4, cc, out);
          const i1 = A.inner[k], i2 = A.inner[k + 1], i3 = B.inner[k + 1], i4 = B.inner[k], mi = v3.mul(v3.add(v3.add(i1, i2), v3.add(i3, i4)), .25), inw = v3.sub(ax, mi), ci = col(.5, k, j + 99).map(v => v * .7);
          triW(d, i1, i2, i3, ci, inw); triW(d, i1, i3, i4, ci, inw);
        } }
      for (const [S0, sgn] of [[secs[0], -1], [secs[n0], 1]]) { const want = [S0.p.tx * sgn, 0, S0.p.tz * sgn];   // the rock faces the portals are cut into
        for (let k = 0; k < K - 1; k++) { const cc = col(sgn < 0 ? 0 : 1, k, 500 + sgn); triW(d, S0.outer[k], S0.outer[k + 1], S0.inner[k + 1], cc, want); triW(d, S0.outer[k], S0.inner[k + 1], S0.inner[k], cc, want); } }
      // the mountain sits on its own rocky island, with boulders and trees on its slopes
      const mid = secs[Math.round(n0 / 2)];
      Nature.island(d, mid.p.x, mid.p.y - 15, mid.p.z, Math.max(60, (S[mt.i1].s - S[mt.i0].s) * .55), 900 + mt.i0, { grass: th.grass, dirt: th.dirt, rock: ['#8a7866', '#76695c', '#9a8672', '#655a50'], depth: 1.2, bare: true });
      for (let q = 0; q < 16; q++) { const j = Math.floor(hash2(q, mt.i0) * n0), k = 2 + Math.floor(hash2(q, 7) * (K - 4)), P = secs[j].outer[k];
        Nature.blob(d, P[0], P[1] - 1, P[2], 4 + hash2(q, 3) * 5, 3 + hash2(q, 4) * 4, 4 + hash2(q, 5) * 5, q + mt.i0, col(secs[j].u, k, q), col(secs[j].u, k, q + 1).map(v => v * .75), .45);
        if (!mt.skull && (k < 5 || k > K - 6)) tree(d, P[0], P[1], P[2], 1 + hash2(q, 8) * .5, (th.trees || ['pine'])[q % (th.trees || ['pine']).length], q + 50); }
      for (let j = 1; j < n0; j += 6) for (const sg of [-1, 1]) { const p = secs[j].p, [x, y, z] = edge(p, sg * (p.E + .1));   // lanterns along the walls inside
        add('box', M4.TRS(x, y + 4.2, z, p.ang, .3, .3, 1), '#3a2a1e'); addTo(glow, 'sphere', M4.TRS(x - p.tz * sg * .5, y + 4.1, z + p.tx * sg * .5, 0, .6, .8, .6), mt.skull ? '#ff9a3a' : '#ffd890'); }
      if (mt.skull) { // the skull's face, on the entrance's rock face
        const p = secs[0].p, fx = -p.tx, fz = -p.tz, at = (lat, h, out = .8) => [p.x + p.tz * lat + fx * out, p.y + h, p.z - p.tx * lat + fz * out], E = p.E;
        const face = M4 => M4;
        for (const sg of [-1, 1]) { const [x, y, z] = at(sg * E * .62, 25);   // eye sockets, deep and dark, each with a glowing red light far inside
          add('lowsphere', M4.TRS(x, y, z, p.ang, 15, 12, 6), '#1a1512'); addTo(glow, 'sphere', M4.TRS(x + fx * 1.5, y, z + fz * 1.5, 0, 3.2, 3.2, 1.4), '#ff2a1a');
          const [cx, cy, cz] = at(sg * (E + 9), 7, 1.5); Nature.blob(d, cx, cy, cz, 7, 6, 5, 30 + sg, [.88, .84, .74], [.7, .66, .56], .35); }   // cheekbones
        { const [x, y, z] = at(0, 15.5); add('cone', M4.chain(M4.T(x, y, z), M4.RY(p.ang), M4.RX(Math.PI), M4.S(6.5, 7, 2.4)), '#1a1512'); }   // the nose: a dark upside-down triangle
        for (let k = -9; k <= 9; k++) { const r = k / 10, lat = r * (E + .6), c2 = Math.pow(Math.abs(r), 1 / .45), hgt = 8.8 * Math.pow(Math.sqrt(Math.max(0, 1 - c2 * c2)), .55), [x, y, z] = at(lat, hgt - .1, .3);   // teeth, hanging from the top of the mouth
          if (hgt > 5.5) add('cone', M4.chain(M4.T(x, y - 1.7, z), M4.RX(Math.PI), M4.S(3.4, 3.4, 2.2)), '#f6f0de'); }
        for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { const [x, y, z] = at(sg * (E + 1.6 + k * 3), .2, .3); add('cone', M4.TRS(x, y + 1.8, z, 0, 3, 3.8, 2.2), '#f6f0de'); }   // and the lower teeth, either side of the road
      }
    }
    this.krakens = (T.krakens || []).map(kr => { const p = S[kr.i]; return { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, E: p.E, ang: p.ang, side: kr.side, sea: T.sea ?? p.y - 6 }; });
    if (T.lift) { const val = S.slice(T.lift.i1 + 1); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ym = 1e9;   // a lake in the valley under the cliff
      for (const p of val) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); ym = Math.min(ym, p.y); }
      seaGrid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 420, z1 - z0 + 420, ym - 2.2, '#1a6a86', 18); }
    if (T.lift) { // the freight lift: a steel headframe over the shaft at the cliff edge, the cliff itself, and the stations
      const Lt = T.lift, hl = Lt.len / 2, P = (al, lt, y) => [Lt.x + Lt.tx * al + Lt.tz * lt, y, Lt.z + Lt.tz * al - Lt.tx * lt], topY = Lt.top + 26;
      for (const sa of [-1, 1]) for (const sl of [-1, 1]) { const b = P(sa * (hl + 1.2), sl * (Lt.w + 1.4), Lt.bot - 2), t2 = P(sa * (hl + .2), sl * (Lt.w + .6), topY);
        span(d, b, t2, 0, 1.1, 1.1, '#c8761f'); }
      for (let y = Lt.bot + 8; y < topY - 4; y += 12) for (const sa of [-1, 1]) { span(d, P(sa * (hl + 1), -(Lt.w + 1.2), y), P(sa * (hl + 1), Lt.w + 1.2, y + 10), 0, .45, .45, '#a85f18'); span(d, P(sa * (hl + 1), Lt.w + 1.2, y), P(sa * (hl + 1), -(Lt.w + 1.2), y + 10), 0, .45, .45, '#a85f18'); }
      add('box', M4.TRS(Lt.x, topY + 1, Lt.z, Lt.ang + Math.PI / 2, Lt.w * 2 + 5, 1.6, Lt.len + 3), '#8a4e14');   // the beam the sheaves hang on
      for (const sl of [-1, 1]) { const c = P(0, sl * Lt.w / 2, topY + 5.5); add('cyl', M4.chain(M4.T(...c), M4.RY(Lt.ang), M4.RZ(Math.PI / 2), M4.S(10, 1, 10)), '#3a3d44'); add('cyl', M4.chain(M4.T(...c), M4.RY(Lt.ang), M4.RZ(Math.PI / 2), M4.S(8.6, 1.1, 8.6)), '#c8761f'); }   // the big winding wheels
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const y = Lt.bot - 8 + r * (Lt.top - Lt.bot + 4) / 5, lt = (c - 3) * 15 + (hash2(r, c) - .5) * 5, [cx, , cz] = P(-hl - 17 - hash2(c, r + 3) * 5 + (r % 2) * 2, lt, 0);   // the cliff face behind the shaft: a wall of rock from the lake up to the plateau
        Nature.blob(d, cx, y, cz, 14 + hash2(r, c + 5) * 4, 11 + hash2(r, c + 6) * 3, 12, r * 7 + c + 77, [.6, .55, .47], [.45, .41, .35], .4); }
      for (const sl of [-1, 1]) { const [x, y, z] = P(-hl - 9, sl * (Lt.w + 4), Lt.top); add('box', M4.TRS(x, y + 1.6, z, Lt.ang, .2, 2, 3.6), '#ffd23a'); add('box', M4.TRS(x, y + 1.6, z, Lt.ang, .22, .5, 3.6), '#15171c'); add('cyl', M4.TRS(x, y + .3, z, 0, .2, .6, .2), '#9aa3b2'); }
      { const [x, y, z] = P(-hl - 10, -(Lt.w + 9), Lt.top); add('box', M4.TRS(x, y + 2.5, z, Lt.ang, 6, 5, 5), '#8a6a48'); add('wedge', M4.TRS(x, y + 5.7, z, Lt.ang, 6.6, 1.6, 5.6), '#5a3a22'); }   // the winding house
      this.liftDraw = { P, hl, topY };
    }
    // ---- The Big Drop: the dam. A huge sloping concrete face under the crest road, the reservoir behind it, the spillway's sluice gates
    if (T.dam) {
      const D0 = T.dam, crest = S.filter(p => !p.chute && p.s < (T.chute ? T.chute.s0 - 8 : 0)), yb = S[N - 1].y - 6;
      const side = p => -(Math.sign((D0.rx - p.x) * p.tz - (D0.rz - p.z) * p.tx) || 1);   // the valley is away from the reservoir
      for (let i = 0; i < crest.length - 1; i++) { const a = crest[i], b = crest[i + 1], sg = side(a);
        const A0 = edge(a, sg * (a.E + 1)), B0 = edge(b, sg * (b.E + 1)), out = (a.y - yb) * .5;
        const A1 = [A0[0] + a.tz * sg * out, yb, A0[2] - a.tx * sg * out], B1 = [B0[0] + b.tz * sg * out, yb, B0[2] - b.tx * sg * out];
        const col = (i >> 1) % 2 ? '#cfccc3' : '#c5c2b8', c3 = hexRGB(col), n = [a.tz * sg * .9, .45, -a.tx * sg * .9];
        for (const [P, Q, R] of [[A0, A1, B1], [A0, B1, B0]]) for (const tri of [[P, Q, R], [P, R, Q]]) for (const v of tri) { d.p.push(...v); d.n.push(...n); d.c.push(...c3); }
        if (i % 4 === 0) span(d, A0, A1, 0, .3, .5, '#a9a59a');   // expansion joints down the face
        const R0 = edge(a, -sg * (a.E + 1)); add('box', M4.TRS(R0[0], (a.y + yb) / 2, R0[2], a.ang, 2, a.y - yb, Math.hypot(b.x - a.x, b.z - a.z) + .2), '#b9b6ad');   // the upstream wall
      }
      const ry = (crest[0] ? crest[0].y : S[0].y) - 2.5;
      addTo(wat, 'box', M4.TRS(D0.rx, ry, D0.rz, 0, 900, .3, 420), '#2a6f9a');   // the reservoir
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI + .2, R = 300 + hash2(k, 1) * 120; Nature.island(d, D0.rx + Math.cos(a) * R, ry - 3, D0.rz + Math.sin(a) * R * .6 + 120, 70 + hash2(k, 2) * 50, 700 + k, Object.assign({}, { grass: th.grass, dirt: th.dirt, rock: ['#7d8490', '#959ca8', '#6b717c', '#a7adb8'], depth: 2 })); }
      if (T.chute) { // the sluice gates: a gantry over the top of the chute
        const p = S[T.chute.i0];
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + 1.5)); add('box', M4.TRS(x, y + 6, z, p.ang, 2.4, 12, 3), '#b9b6ad'); }
        add('box', M4.TRS(p.x, p.y + 12.5, p.z, p.ang, p.E * 2 + 6, 2.2, 3.4), '#b4b0a6'); add('box', M4.TRS(p.x, p.y + 13.8, p.z, p.ang, p.E * 2 + 6, .4, 3.6), '#ffd23a');
        this.sluice = { x: p.x, y: p.y, z: p.z, ang: p.ang, E: p.E, tx: p.tx, tz: p.tz };
        const pb = S[Math.min(N - 1, T.chute.i1 + 4)]; addTo(wat, 'box', M4.TRS(pb.x, pb.y - 3, pb.z, 0, 70, .3, 70), '#2a86c0');   // the plunge pool
      }
    }
    // ---- the sea, and the pirate ship anchored in the bay
    if (T.sea != null) {
      seaGrid(T.w * CELL / 2, T.h * CELL / 2, 2200, 2200, T.sea, TK === 'aurora' ? '#7fa6c2' : '#137fa8', 22);
      if (T.ship) { const X = T.ship.x, Z = T.ship.z, Y = T.sea, Sh = M4.chain(M4.T(X, Y, Z), M4.RY(.6)), sh = (prim, m, col) => add(prim, M4.mul(Sh, m), col);
        // the hull: layers narrowing to the keel and in to the bow, dark planking with a gold stripe
        for (const [yy, ww, ll, col] of [[-.8, 6.5, 26, '#3a2414'], [.8, 8.6, 29, '#5a3a22'], [2.4, 9.4, 30, '#4a2e1a'], [3.7, 9.6, 30.5, '#5a3a22']]) sh('box', M4.TRS(0, yy, 0, 0, ww, 1.7, ll), col);
        sh('box', M4.TRS(0, 3.1, 0, 0, 9.7, .35, 30.6), '#c9a85a');
        for (const [yy, ww] of [[.2, 6], [1.8, 8], [3.4, 8.8]]) sh('wedge', M4.TRS(0, yy, 17.2, 0, ww, 1.7, 5.5), '#4e3220');
        sh('box', M4.TRS(0, 4.7, 0, 0, 9, .25, 29), '#8a6a44');   // the deck
        sh('box', M4.TRS(0, 6.4, -11.5, 0, 9.2, 3.4, 7.5), '#4a2e1a'); sh('box', M4.TRS(0, 8.25, -11.5, 0, 9.6, .3, 8), '#3a2414');   // the stern castle
        for (let k = -2; k <= 2; k++) addTo(glow, 'box', M4.mul(Sh, M4.TRS(k * 1.6, 6.6, -15.3, 0, .9, 1, .1)), '#ffc85a');   // its lit windows
        for (const sg of [-1, 1]) { sh('box', M4.TRS(sg * 4.6, 5.3, 2, 0, .2, 1, 26), '#3a2414'); for (let k = 0; k < 7; k++) sh('box', M4.TRS(sg * 4.82, 2.6, -8 + k * 3.6, 0, .12, 1.5, 1.5), '#1a100a'); }   // gun ports (the guns are drawn live: they fire)
        sh('cyl', M4.chain(M4.T(0, 5.6, 20.5), M4.RX(1.15), M4.S(.5, 11, .5)), '#4a2e1a');   // the bowsprit
        for (const [mz, mh] of [[-5, 25], [5, 29], [13, 21]]) { sh('cyl', M4.TRS(0, 4.8 + mh / 2, mz, 0, .8, mh, .8), '#4a2e1a');
          for (const [sy, sw, sh2] of [[.32, 14, .3], [.58, 11.5, .24], [.8, 8.5, .17]]) { const yy = 4.8 + mh * sy;
            sh('cyl', M4.chain(M4.T(0, yy + mh * sh2 / 2, mz), M4.RZ(Math.PI / 2), M4.S(.35, sw + 1, .35)), '#3a2414');   // the yard
            sh('box', M4.TRS(0, yy, mz + .5, 0, sw, mh * sh2, .25), '#efe6d2'); sh('box', M4.TRS(0, yy - mh * sh2 * .2, mz + .9, 0, sw * .9, mh * sh2 * .5, .25), '#e6dcc4'); }   // sails, bellied out
          sh('cyl', M4.TRS(0, 4.8 + mh * .9, mz, 0, 2.2, .7, 2.2), '#5a3a22');   // crow's nest
        }
        for (const [mz, mh] of [[-5, 25], [5, 29], [13, 21]]) for (const sg of [-1, 1]) { const A = M4.mul(Sh, M4.T(0, 4.8 + mh * .95, mz)), B = M4.mul(Sh, M4.T(sg * 4.6, 5.3, mz - 3));   // rigging down to the rails
          span(d, [A[12], A[13], A[14]], [B[12], B[13], B[14]], 0, .1, .1, '#2a1e14'); }
        sh('box', M4.TRS(2.2, 4.8 + 29 + 1.4, 5, 0, 4.2, 2.6, .1), '#15161a'); sh('sphere', M4.TRS(2.2, 4.8 + 29 + 1.6, 5.08, 0, 1, 1, .1), '#f4f4f4');   // the Jolly Roger
        this.shipPos = { x: X, y: Y, z: Z, a: .6, M: Sh };
      }
    }
    // ---- the pier: wooden planks over the water on stilts
    for (let i = 0; i < N - 1; i++) if (S[i].pier) { const a = S[i], b = S[i + 1];
      for (let k = 0; k < 2; k++) { const u = k / 2, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u + .04, z = a.z + (b.z - a.z) * u; add('box', M4.TRS(x, y, z, a.ang, a.E * 2, .08, .85), k % 2 ? '#a07a4a' : '#8f6a3e'); }
      if (i % 3 === 0) for (const sg of [-1, 1]) { const [x, y, z] = edge(a, sg * (a.E - .5)); add('cyl', M4.TRS(x, (y + (T.sea ?? y - 20)) / 2 - 1, z, 0, .9, y - (T.sea ?? y - 20) + 4, .9), '#6a4a2a'); }
    }
    // ---- the satellite: a truss under the deck, Earth far below, the sun blazing
    if (TK === 'sat') {
      for (let i = 2; i < N - 2; i += 4) { const p = S[i], q = S[i + 4]; if (!q || p.gap || q.gap || p.spin >= 0 || q.spin >= 0 || p.db >= 0 || p.panel || q.panel) continue;
        for (const sg of [-1, 1]) { const [x0, y0, z0] = edge(p, sg * p.E * .7), [x1, y1, z1] = edge(q, sg * q.E * .7);
          span(d, [x0, y0 - 6.5, z0], [x1, y1 - 6.5, z1], 0, .5, .5, '#9aa1ab');                       // the bottom chord
          span(d, [x0, y0 - 2.3, z0], [x1, y1 - 6.5, z1], 0, .3, .3, '#b8bfc9');                       // diagonals
          add('box', M4.TRS(x0, y0 - 4.3, z0, p.ang, .35, 4.2, .35), '#b8bfc9'); }
        add('box', M4.TRS(p.x, p.y - 6.5, p.z, p.ang, p.E * 1.4, .4, .4), '#9aa1ab');
        if (i % 12 === 2) addTo(glow, 'sphere', M4.TRS(p.x, p.y - 6.8, p.z, 0, .35, .35, .35), i % 24 === 2 ? '#ff2a2a' : '#3ddc84'); }
      const cx = T.w * CELL / 2, cz = T.h * CELL / 2;
      const ER = 2600, EX = cx + 1700, EY = T.midY - 2950, EZ = cz + 1100; this.earth = { x: EX, y: EY, z: EZ, r: ER };   // Earth, far below: lit by the sun, so it's a real ball with a day side
      add('sphere', M4.TRS(EX, EY, EZ, 0, ER * 2, ER * 2, ER * 2), '#1b3f8a');
      const onEarth = (r, a, up) => [EX + Math.cos(a) * r, EY + Math.sqrt(ER * ER - r * r) + up, EZ + Math.sin(a) * r];
      for (let k = 0; k < 11; k++) { const r = 200 + k * 130, a = k * 1.9, [x, y, z] = onEarth(r, a, -30), tilt = Math.asin(r / ER);
        add('lowsphere', M4.chain(M4.T(x, y, z), M4.RY(-a), M4.RZ(tilt), M4.S(520 + k * 40, 70, 330)), k % 3 ? '#3a6b36' : '#b59a62'); }   // continents
      for (let k = 0; k < 16; k++) { const r = 150 + k * 95, a = k * 2.7, [x, y, z] = onEarth(r, a, 12), tilt = Math.asin(r / ER);
        add('lowsphere', M4.chain(M4.T(x, y, z), M4.RY(-a), M4.RZ(tilt), M4.S(380, 22, 190)), '#f2f6ff'); }   // cloud swirls
    }
    // ---- the space station the track laps: a hub, a spine with modules, docking arms; every solar wing hangs off it on a boom
    if (TK === 'sat') {
      const cx = T.w * CELL / 2, cz = T.h * CELL / 2, cy = T.midY + 10;
      this.station = { x: cx, y: cy, z: cz };
      const W1 = '#e6eaf0', W2 = '#c9d0db', GR = '#8e97a6', GOLD = '#c9a24a', K = 1.7;   // K: everything at the middle is big
      add('cyl', M4.TRS(cx, cy, cz, 0, 120 * K, 70 * K, 120 * K), W1);                                    // the hub
      for (const dy of [-30, -12, 12, 30]) add('cyl', M4.TRS(cx, cy + dy * K, cz, 0, 122 * K, 3 * K, 122 * K), GR);
      for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283; addTo(glow, 'box', M4.TRS(cx + Math.cos(a) * 60.6 * K, cy + 2 * K, cz + Math.sin(a) * 60.6 * K, -a, 1.2, 4 * K, 6 * K), '#ffe2a0'); }   // windows
      add('sphere', M4.TRS(cx, cy + 35 * K, cz, 0, 116 * K, 60 * K, 116 * K), W2); add('sphere', M4.TRS(cx, cy - 35 * K, cz, 0, 116 * K, 60 * K, 116 * K), W2);
      add('cyl', M4.TRS(cx, cy + 140 * K, cz, 0, 22 * K, 200 * K, 22 * K), W2); add('cyl', M4.TRS(cx, cy - 150 * K, cz, 0, 22 * K, 220 * K, 22 * K), W2);     // the spine
      for (const [dy, dd, c] of [[90, 46, GOLD], [150, 38, W1], [210, 30, GOLD], [-100, 46, W1], [-170, 40, GOLD], [-240, 30, W1]]) {   // modules along it
        add('cyl', M4.TRS(cx, cy + dy * K, cz, 0, dd * K, 34 * K, dd * K), c); add('cyl', M4.TRS(cx, cy + (dy + 17.5) * K, cz, 0, dd * .8 * K, 2 * K, dd * .8 * K), GR); }
      add('cone', M4.chain(M4.T(cx, cy + 262 * K, cz), M4.RX(Math.PI), M4.S(70 * K, 18 * K, 70 * K)), W1); add('cyl', M4.TRS(cx, cy + 275 * K, cz, 0, 2 * K, 30 * K, 2 * K), GR);   // the big dish on top
      for (let k = 0; k < 6; k++) { const a = k * 1.047 + .5;                                  // docking arms with a little ship on some
        const ex = cx + Math.cos(a) * 95 * K, ez = cz + Math.sin(a) * 95 * K; span(d, [cx + Math.cos(a) * 58 * K, cy - 20 * K, cz + Math.sin(a) * 58 * K], [ex, cy - 20 * K, ez], 0, 8 * K, 8 * K, W2);
        add('sphere', M4.TRS(ex, cy - 20 * K, ez, 0, 16 * K, 16 * K, 16 * K), W1);
        if (k % 2 === 0) { add('cyl', M4.chain(M4.T(ex + Math.cos(a) * 22 * K, cy - 20 * K, ez + Math.sin(a) * 22 * K), M4.RY(-a + 1.57), M4.RZ(1.57), M4.S(10 * K, 30 * K, 10 * K)), W1); add('cone', M4.chain(M4.T(ex + Math.cos(a) * 42 * K, cy - 20 * K, ez + Math.sin(a) * 42 * K), M4.RY(-a + 1.57), M4.RZ(-1.57), M4.S(10 * K, 12 * K, 10 * K)), W2); } }
      for (let k = 0; k < 10; k++) addTo(glow, 'sphere', M4.TRS(cx + Math.cos(k * .63) * 61 * K, cy + 36 * K, cz + Math.sin(k * .63) * 61 * K, 0, 3, 3, 3), k % 2 ? '#ff2a2a' : '#3ddc84');
      this.station.R = 300; this.station.hub = 60 * K;
      // neon: a glowing strip along both edges of the whole track (cyan on the decks, white-gold on the solar wings), chevrons pointing the way
      for (let i = 0; i < N - 1; i++) { const p = S[i], q = S[i + 1]; if (p.gap || q.gap) continue;
        for (const sg of [-1, 1]) { const [x0, y0, z0] = edge(p, sg * (p.E - .25)), [x1, y1, z1] = edge(q, sg * (q.E - .25));
          addTo(glow, 'box', M4.chain(M4.T((x0 + x1) / 2, (y0 + y1) / 2 + .09, (z0 + z1) / 2), M4.RY(Math.atan2(x1 - x0, z1 - z0)), M4.S(.22, .06, Math.hypot(x1 - x0, z1 - z0) + .05)), p.panel ? '#fff1c4' : '#35e0ff');
          const [ux, uy, uz] = edge(p, sg * (p.E + .2));
          if (i % 5 === 0) addTo(glow, 'box', M4.TRS(ux, uy - 1.6, uz, p.ang, .3, .3, 1.4), '#35e0ff'); }   // lights along the underside
        if (!p.panel && i % 26 === 0 && i > 4) for (const sg of [-1, 1]) { const [cx2, cy2, cz2] = edge(p, sg * 2.2);   // a chevron: two bars in a V
          addTo(glow, 'box', M4.chain(M4.T(cx2, cy2 + .07, cz2), M4.RY(p.ang - sg * .7), M4.S(.5, .04, 4.2)), '#35e0ff'); }
      }
      // a boom from the hub out to the inner edge of each solar wing, so the panels you race on really are the station's wings
      const done = new Set();
      for (let i = 0; i < N; i++) { const p = S[i]; if (!p.panel || done.has(p.panel)) continue;
        let e = i; while (e + 1 < N && S[e + 1].panel === p.panel) e++; done.add(p.panel);
        for (const m of [S[Math.round(i + (e - i) * .25)], S[Math.round(i + (e - i) * .75)]]) {
          const toC = Math.hypot(cx - m.x, cz - m.z), ux = (cx - m.x) / toC, uz = (cz - m.z) / toC, sgn = Math.sign(ux * m.tz - uz * m.tx) || 1;
          const [ix, iy, iz] = edge(m, sgn * (m.E - .2)), hx = cx - ux * this.station.hub, hz = cz - uz * this.station.hub;
          for (const dy of [-1.2, -6.5]) span(d, [ix, iy + dy, iz], [hx, cy + (dy > -2 ? 0 : -10), hz], 0, 2.6, 2.6, W2);          // two chords
          const n = 16; for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, P = (u, dy) => [ix + (hx - ix) * u, iy + dy + (cy + (dy > -2 ? 0 : -10) - iy - dy) * u, iz + (hz - iz) * u];
            span(d, P(u0, -1.2), P(u1, -6.5), 0, 1, 1, GR); span(d, P(u1, -1.2), P(u1, -6.5), 0, .8, .8, GR); }                                                                      // zig-zag webbing
          add('box', M4.TRS(ix, iy - 2.4, iz, m.ang, 3, 4, 6), GR);                                                                  // the joint onto the wing
        }
        // the back of each wing: gold, with a silver frame
        for (let k = i; k <= e; k += 3) { const q = S[k]; add('box', M4.TRS(q.x, q.y - 2.5, q.z, q.ang, q.E * 2, .3, 6.2), k % 2 ? GOLD : '#b08a3a'); }
      }
    }
    // ---- the Moon: Earth hanging in the black sky
    if (TK === 'moon') { const ex = T.w * CELL / 2 + 650, ez = T.h * CELL / 2 - 500;
      addTo(glow, 'sphere', M4.TRS(ex, 260, ez, 0, 150, 150, 150), '#2f6fd8');
      for (let k = 0; k < 6; k++) addTo(glow, 'sphere', M4.TRS(ex + Math.cos(k * 1.3) * 40, 260 + Math.sin(k * 2.1) * 45, ez + Math.sin(k * 1.3) * 40 - 10, k, 70 + k * 6, 45, 60), k % 2 ? '#3f9a4a' : '#eef4fa');
    }
    // ---- Aurora Ice Road: pack ice over the sea, orca holes, a ship frozen into the ice, a research station, a lighthouse, the glacier's cliffs
    if (TK === 'aurora') {
      const cx = T.w * CELL / 2, cz = T.h * CELL / 2, sy = T.sea, near = (x, z, r) => { const inf = T.info(x, z); return inf && inf.al < inf.p.E + r; };
      for (let i = 0; i < 520; i++) { const x = cx + (hash2(i, 401) - .5) * 2200, z = cz + (hash2(i, 402) - .5) * 2200, r = 10 + hash2(i, 403) ** 2 * 60;
        for (let j = 0; j < 2; j++) add('lowsphere', M4.TRS(x + j * r * .4, sy + .3, z + j * r * .3, hash2(i, 404 + j) * 6, r * (1 + hash2(i, 405)) * (1 - j * .3), 1.2 + j * .5, r * (1 - j * .2)), hash2(i, 406 + j) < .5 ? '#eef4f9' : '#dde9f2'); }   // snow drifts on the sea ice
      for (let i = 0; i < 40; i++) { const x = cx + (hash2(i, 411) - .5) * 1800, z = cz + (hash2(i, 412) - .5) * 1800; if (near(x, z, 20)) continue;   // pressure ridges: ice shoved up into jagged slabs
        for (let j = 0; j < 6; j++) add('box', M4.chain(M4.T(x + j * 3.2, sy + .6, z + Math.sin(j * 1.7 + i) * 2), M4.RY(hash2(i, j) * 3), M4.RX((hash2(j, i) - .5) * 1.2), M4.S(3 + hash2(i, j + 9) * 3, 1.2 + hash2(j, i + 4) * 2.4, 2)), j % 2 ? '#dcebf5' : '#bcd8ea'); }
      for (const o of T.orcas) for (const sg of [-1, 1]) { const lat = sg * (o.E + 9), x = o.x + o.tz * lat, z = o.z - o.tx * lat, y = o.y - 1.45;
        add('cyl', M4.TRS(x, y, z, 0, 6.4, .1, 6.4), '#0a2232');
        for (let j = 0; j < 10; j++) { const an = j / 10 * 6.28; add('lowsphere', M4.TRS(x + Math.cos(an) * 3.6, y + .2, z + Math.sin(an) * 3.6, j, 1.8, .9, 1.3), j % 2 ? '#e8f0f6' : '#cfe2ef'); } }
      const spot = (f2, side, dist) => { const p = S[Math.max(0, Math.min(N - 1, Math.round(f2 * (N - 1))))]; return { p, x: p.x + p.tz * side * (p.E + dist), z: p.z - p.tx * side * (p.E + dist), ya: Math.atan2(p.tx, p.tz) }; };
      { // an old three-masted ship, frozen fast in the ice and tipped over a little, snow on its decks and icicles hanging off it
        const { x, z, ya } = spot(.3, 1, 55), Mh = M4.chain(M4.T(x, sy + 1, z), M4.RY(ya + .5), M4.RZ(.16)), sh = (prim, m, c) => add(prim, M4.mul(Mh, m), c);
        for (let k = 0; k < 5; k++) { const w = 10 - k * 1.6, y0 = 4.5 - k * 1.3; sh('box', M4.TRS(0, y0, -1, 0, w, 1.4, 36 - k * 3), k % 2 ? '#3a2a1e' : '#45322a'); }   // the hull, narrowing to the keel
        sh('box', M4.TRS(0, 5.6, -1, 0, 10.4, .5, 36.4), '#2a1e16'); sh('box', M4.TRS(0, 5.95, -1, 0, 9.6, .3, 35), '#f2f6fa');                                  // the gunwale, snow on the deck
        for (let k = 0; k < 5; k++) { const w = 10 - k * 2; sh('box', M4.TRS(0, 4.5 - k * .9, 17 + k * 1.6, 0, Math.max(1, w), 1.2, 3), '#3a2a1e'); }                 // the bow
        sh('cyl', M4.chain(M4.T(0, 6.5, 24), M4.RX(1.2), M4.S(.5, 12, .5)), '#2a1e16');                                                                     // bowsprit
        sh('box', M4.TRS(0, 8, -15, 0, 10, 5, 8), '#4a3626'); sh('box', M4.TRS(0, 10.7, -15, 0, 10.4, .4, 8.4), '#f2f6fa');                                // the stern castle
        for (let j = 0; j < 9; j++) addTo(glow, 'box', M4.mul(Mh, M4.TRS(5.02, 8, -18.3 + j * .8, 0, .05, .8, .45)), j % 3 ? '#14202a' : '#ffb84a');
        addTo(glow, 'box', M4.mul(Mh, M4.TRS(0, 8.4, -19.05, 0, 7, 2, .1)), '#ffb84a');
        for (const [mz, mh] of [[-7, 30], [3, 36], [13, 27]]) { sh('cyl', M4.TRS(0, 6 + mh / 2, mz, 0, .8, mh, .8), '#2a1e16');
          for (const yf of [.45, .72, .92]) { sh('box', M4.TRS(0, 6 + mh * yf, mz, 0, 14 * (1.1 - yf * .6), .45, .45), '#2a1e16'); sh('cyl', M4.chain(M4.T(0, 5.4 + mh * yf, mz), M4.RZ(Math.PI / 2), M4.S(.9, 13 * (1.1 - yf * .6), .9)), '#d9d2c0'); sh('box', M4.TRS(0, 6.3 + mh * yf, mz, 0, 13 * (1.1 - yf * .6), .25, .6), '#f8fbfd'); }
          sh('cone', M4.TRS(0, 6 + mh + .6, mz, 0, .5, 1.2, .5), '#f8fbfd'); }
        for (let j = 0; j < 6; j++) sh('box', M4.chain(M4.T(0, 18, -18 + j * 7), M4.RX(j % 2 ? .35 : -.35), M4.S(.06, 22, .06)), '#1b140f');   // rigging
        for (let j = 0; j < 14; j++) sh('cone', M4.TRS(5.1, 4.8 - (j % 3) * .4, -16 + j * 2.4, Math.PI, .4, 1.2 + (j % 3) * .6, .4), '#cfe9f8');
        for (let j = 0; j < 12; j++) { const an = j / 12 * 6.28; add('lowsphere', M4.TRS(x + Math.cos(an) * 20, sy + .8, z + Math.sin(an) * 20, j, 8, 2.4, 5), '#dcebf5'); }
        this.addStatic(x, z, 18, sy - 5, sy + 40);
      }
      { // the research station: domes, red modules, a radio mast, a satellite dish, warm windows
        const { x, z, ya, p } = spot(.04, -1, 34), y = p.y - 1.5, Ms = M4.chain(M4.T(x, y, z), M4.RY(ya)), st = (prim, m, c) => add(prim, M4.mul(Ms, m), c);
        st('box', M4.TRS(0, -2, 0, 0, 56, 4, 40), '#e2ecf4');
        for (const [dx, dz, r] of [[-14, 6, 7], [10, -8, 9]]) { st('sphere', M4.TRS(dx, 0, dz, 0, r * 2, r * 1.7, r * 2), '#f4f6f8'); addTo(glow, 'box', M4.mul(Ms, M4.TRS(dx, r * .3, dz + r * .98, 0, 2, .8, .1)), '#ffcf6a'); }
        for (let j = 0; j < 3; j++) { st('box', M4.TRS(-2 + j * 8, 2, 12, 0, 7, 4, 4), j % 2 ? '#d6332a' : '#e8512a'); for (let w = 0; w < 3; w++) addTo(glow, 'box', M4.mul(Ms, M4.TRS(-4.4 + j * 8 + w * 2.2, 2.6, 14.02, 0, 1.2, .9, .1)), '#ffd27a'); }
        st('box', M4.TRS(20, 14, 10, 0, .6, 28, .6), '#c9d0db'); for (let j = 1; j < 6; j++) st('box', M4.TRS(20, j * 4.5, 10, j, 3 - j * .3, .15, .15), '#c9d0db');
        addTo(glow, 'sphere', M4.mul(Ms, M4.TRS(20, 28.6, 10, 0, .8, .8, .8)), '#ff2a2a');
        st('cyl', M4.TRS(-22, 3, -10, 0, .6, 6, .6), '#9aa1ab'); st('sphere', M4.chain(M4.T(-22, 7, -10), M4.RX(-.8), M4.S(8, 2.2, 8)), '#e8edf2');
        this.addStatic(x, z, 26, y - 4, y + 30);
      }
      { // the lighthouse on its rock (its beam sweeps round: see the dynamic draw)
        const { x, z } = spot(.9, 1, 46), y = sy; this.lighthouse = [x, y + 47, z];
        Nature.island(d, x, y + 5, z, 22, 951, { grass: ['#eef4f9', '#e2ecf4'], dirt: ['#5a6a78', '#4a5a68'], rock: ['#5a6a78', '#4a5a68', '#6a7a88', '#3f4f5d'], depth: .5 });
        for (let j = 0; j < 8; j++) add('cyl', M4.TRS(x, y + 9 + j * 4.5, z, 0, 9 - j * .45, 4.5, 9 - j * .45), j % 2 ? '#f4f6f8' : '#d6332a');
        add('cyl', M4.TRS(x, y + 45, z, 0, 6.8, 1, 6.8), '#2a2d33'); addTo(glow, 'cyl', M4.TRS(x, y + 47.3, z, 0, 4.6, 3.6, 4.6), '#fff2c0'); add('cone', M4.TRS(x, y + 51, z, 0, 6, 4, 6), '#2a2d33');
        this.addStatic(x, z, 6, y, y + 52);
      }
      for (let i = 2; i < N - 2; i += 7) { const p = S[i]; if (p.gap || p.db >= 0) continue;   // marker posts down both sides of the ice road, amber lamps on top
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + .6)); add('box', M4.TRS(x, y + .9, z, p.ang, .16, 1.8, .16), '#1b1d22'); add('box', M4.TRS(x, y + 1.5, z, p.ang, .18, .3, .18), '#f2f4f6');
          addTo(glow, 'sphere', M4.TRS(x, y + 1.95, z, 0, .3, .3, .3), '#ffaa2a'); } }
      for (let i = 4; i < N - 4; i += 3) { const p = S[i]; if (p.y < sy + 20 || p.gap || p.db >= 0) continue;   // the glacier: a jagged wall of blue ice below the road on both sides
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + 5 + hash2(i, sg) * 2)), h2 = y - sy - 1.5;
          add('box', M4.chain(M4.T(x + p.tz * sg * 2, sy + h2 / 2 - 1, z - p.tx * sg * 2), M4.RY(p.ang + (hash2(i, 7) - .5) * .4), M4.RZ(sg * (.08 + hash2(i, 8) * .12)), M4.S(6 + hash2(i, 9) * 4, h2 + 1, 6.5)), ['#cfe4f2', '#b4d4ea', '#9fc7e2', '#dcebf5'][(i / 3 | 0) % 4]);
        } }
    }
    // ---- Lost Atlantis: the seabed, kelp forests and coral, marble columns under the causeways, temples, a statue, crystal pylons, arches, the glass tunnel
    if (TK === 'deep') {
      const cx = T.w * CELL / 2, cz = T.h * CELL / 2, by = T.seabed, near = (x, z, r) => { const inf = T.info(x, z); return inf && inf.al < inf.p.E + r; };
      add('box', M4.TRS(cx, by - 2, cz, 0, 2400, 4, 2400), '#c4b486');
      for (let i = 0; i < 260; i++) { const x = cx + (hash2(i, 501) - .5) * 1500, z = cz + (hash2(i, 502) - .5) * 1500, r = 6 + hash2(i, 503) * 30;
        add('lowsphere', M4.TRS(x, by, z, hash2(i, 504) * 6, r * 1.6, 1 + hash2(i, 505) * 3, r), hash2(i, 506) < .5 ? '#cdbd8f' : '#b9a97b'); }
      for (let i = 0; i < 90; i++) { const x = cx + (hash2(i, 511) - .5) * 1400, z = cz + (hash2(i, 512) - .5) * 1400, r = 3 + hash2(i, 513) * 9;
        for (let j = 0; j < 3; j++) add('lowsphere', M4.TRS(x + (j - 1) * r * .5, by + r * (.5 + j * .35) - j * .2, z + hash2(i, j) * r * .4, i + j, r * (1.3 - j * .3), r * (1 + hash2(i, 514) * .8 - j * .2), r * (1.1 - j * .25)), ['#6c7d85', '#58676e', '#7d8e95', '#4f5d63'][(i + j) % 4]); }
      for (let i = 0; i < 220; i++) { const x = cx + (hash2(i, 521) - .5) * 1300, z = cz + (hash2(i, 522) - .5) * 1300; if (near(x, z, 34)) continue; tree(d, x, by, z, 1 + hash2(i, 523) * 1.2, i % 3 ? 'kelp' : 'coral', i); }
      for (let i = 2; i < N - 2; i += 9) { const p = S[i]; if (p.gap || p.db >= 0) continue;   // marble columns holding the causeway up off the seabed
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E - 1.2)), h2 = y - 2.6 - by; if (h2 < 2) continue;
          add('cyl', M4.TRS(x, by + h2 / 2, z, 0, 2.4, h2, 2.4), '#e6dfcf'); add('box', M4.TRS(x, y - 2.9, z, p.ang, 3.2, .7, 3.2), '#c9a64a'); add('box', M4.TRS(x, by + .5, z, p.ang, 3.4, 1, 3.4), '#d8d0bd');
          for (let j = 0; j < 6; j++) add('box', M4.TRS(x + Math.cos(j) * 1.21, by + h2 / 2, z + Math.sin(j) * 1.21, -j, .14, h2, .14), '#d8d0bd'); } }
      for (let i = 0; i < N; i += 2) { const p = S[i]; for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + .05)); addTo(glow, 'box', M4.TRS(x, y - .9, z, p.ang, .12, .25, 1.4), '#2fe0d0'); } }   // glowing runes along the causeway's edges
      for (let i = 0; i < N - 1; i++) { const p = S[i], q = S[i + 1], L2 = Math.hypot(q.x - p.x, q.z - p.z) + .05; if (p.gap || p.db >= 0) continue;   // glowing cyan lines along the road, inside the gold kerbs
        for (const sg of [-1, 1]) { const lat = sg * (p.w - 1.45), x = (p.x + q.x) / 2 + p.tz * lat, z = (p.z + q.z) / 2 - p.tx * lat; addTo(glow, 'box', M4.TRS(x, (p.y + q.y) / 2 + .04, z, p.ang, .16, .04, L2), '#3ff0e0'); } }
      for (let i = 6; i < N - 6; i += 14) { const p = S[i]; if (p.gap || p.db >= 0 || p.tube) continue;   // lantern posts: short marble pillars with a glowing orb, both sides
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E - .5)); add('box', M4.TRS(x, y + 1.1, z, p.ang, .7, 2.2, .7), '#d8d0bd'); add('box', M4.TRS(x, y + 2.3, z, p.ang, .9, .25, .9), '#c9a64a');
          addTo(glow, 'sphere', M4.TRS(x, y + 2.85, z, 0, .7, .7, .7), '#7ffff4'); this.addStatic(x, z, .5, y - 1, y + 3); } }
      const spot = (f2, side, dist) => { const p = S[Math.max(0, Math.min(N - 1, Math.round(f2 * (N - 1))))]; return { p, x: p.x + p.tz * side * (p.E + dist), z: p.z - p.tx * side * (p.E + dist), ya: Math.atan2(p.tx, p.tz) }; };
      { // the great temple: a stepped marble pyramid ringed by columns, with a gold dome and a crystal on top
        const { x, z, ya } = spot(.5, 1, 95), M = M4.chain(M4.T(x, by, z), M4.RY(ya)), P = (prim, m, c) => add(prim, M4.mul(M, m), c);
        for (let j = 0; j < 4; j++) { P('box', M4.TRS(0, 6 + j * 12, 0, 0, 90 - j * 20, 12, 90 - j * 20), j % 2 ? '#e6dfcf' : '#ddd5c2'); P('box', M4.TRS(0, 12.2 + j * 12, 0, 0, 91 - j * 20, .8, 91 - j * 20), '#c9a64a'); }
        P('box', M4.TRS(0, 26, 46, 0, 18, 52, 6), '#d8d0bd');   // the grand stair
        for (let j = 0; j < 12; j++) { const an = j / 12 * 6.28; P('cyl', M4.TRS(Math.cos(an) * 13, 58, Math.sin(an) * 13, 0, 2.2, 14, 2.2), '#f0ead9'); }
        P('cyl', M4.TRS(0, 65.5, 0, 0, 30, 1.2, 30), '#c9a64a'); P('sphere', M4.TRS(0, 66, 0, 0, 24, 22, 24), '#d9b24a');
        addTo(glow, 'cone', M4.mul(M, M4.TRS(0, 82, 0, 0, 4, 10, 4)), '#5ffff0'); addTo(glow, 'cone', M4.mul(M, M4.chain(M4.T(0, 74, 0), M4.RX(Math.PI), M4.S(4, 6, 4))), '#5ffff0');
        for (let j = 0; j < 4; j++) for (let w = 0; w < 5; w++) addTo(glow, 'box', M4.mul(M, M4.TRS(-18 + w * 9, 4 + j * 12, 45.1 - j * 10, 0, 3, 5, .2)), '#2fe0d0');
        this.addStatic(x, z, 46, by, by + 90); this.deepTemple = [x, by + 82, z];
      }
      { // the sea god's statue, with a trident
        const { x, z, ya } = spot(.17, -1, 45), M = M4.chain(M4.T(x, by, z), M4.RY(ya + Math.PI / 2)), P = (prim, m, c) => add(prim, M4.mul(M, m), c), Wc = '#e6dfcf';
        P('box', M4.TRS(0, 6, 0, 0, 16, 12, 16), '#d8d0bd'); P('box', M4.TRS(0, 12.3, 0, 0, 17, .8, 17), '#c9a64a');
        for (const s2 of [-1, 1]) P('cyl', M4.TRS(s2 * 2.2, 21, 0, 0, 3.2, 17, 3.2), Wc);
        P('cyl', M4.TRS(0, 34, 0, 0, 8, 16, 6), Wc); P('sphere', M4.TRS(0, 46, 0, 0, 5.6, 6.4, 5.6), Wc); P('cone', M4.TRS(0, 41.5, 1.6, Math.PI, 4.5, 6, 3), '#d8d0bd');
        P('box', M4.chain(M4.T(-5, 39, 0), M4.RZ(.5), M4.S(2.2, 10, 2.2)), Wc); P('box', M4.chain(M4.T(5.5, 42, 0), M4.RZ(-.25), M4.S(2.2, 10, 2.2)), Wc);
        P('cyl', M4.TRS(7, 42, 0, 0, .7, 40, .7), '#d9b24a'); for (const px of [-2.2, 0, 2.2]) P('cone', M4.TRS(7 + px, 63.5 - Math.abs(px) * .4, 0, 0, .9, 4, .9), '#d9b24a'); P('box', M4.TRS(7, 61.5, 0, 0, 5.2, .7, .7), '#d9b24a');
        addTo(glow, 'sphere', M4.mul(M, M4.TRS(0, 46.5, 2.6, 0, 1.4, .8, .6)), '#5ffff0');
        this.addStatic(x, z, 10, by, by + 60);
      }
      for (let i = 20; i < N - 10; i += 38) { const p = S[i], sg = (i / 38 | 0) % 2 ? 1 : -1, [x, y, z] = edge(p, sg * (p.E + 7));   // crystal pylons, glowing cyan, lighting the way
        add('box', M4.TRS(x, y - 1, z, p.ang, 3.6, 2, 3.6), '#d8d0bd'); add('box', M4.TRS(x, y, z, p.ang, 3.8, .4, 3.8), '#c9a64a');
        addTo(glow, 'cone', M4.TRS(x, y + 4.5, z, p.ang, 2, 9, 2), '#5ffff0'); addTo(glow, 'cone', M4.chain(M4.T(x, y + .9, z), M4.RX(Math.PI), M4.S(2, 1.8, 2)), '#5ffff0');
        for (let j = 0; j < 3; j++) { const an = j * 2.1 + i; addTo(glow, 'cone', M4.chain(M4.T(x + Math.cos(an) * 1.4, y + 1.6, z + Math.sin(an) * 1.4), M4.RZ(Math.cos(an) * .4), M4.RX(-Math.sin(an) * .4), M4.S(.8, 3.4, .8)), '#9ffff6'); }
        this.addStatic(x, z, 1.8, y - 2, y + 9); }
      for (const f2 of [.015, .3, .62, .86]) { const p = S[Math.round(f2 * (N - 1))]; if (p.gap || p.db >= 0) continue;   // marble arches over the road with glowing runes
        for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + 1.6)); add('box', M4.TRS(x, y + 7, z, p.ang, 2.6, 14, 2.6), '#e6dfcf'); add('box', M4.TRS(x, y + .4, z, p.ang, 3.4, .8, 3.4), '#c9a64a'); this.addStatic(x, z, 1.6, y - 2, y + 14); }
        add('box', M4.TRS(p.x, p.y + 15, p.z, p.ang, p.E * 2 + 6, 2.4, 3.2), '#e6dfcf'); add('box', M4.TRS(p.x, p.y + 16.4, p.z, p.ang, p.E * 2 + 6.6, .5, 3.6), '#c9a64a');
        for (let j = 0; j < 9; j++) addTo(glow, 'box', M4.TRS(p.x + p.tz * (j - 4) * (p.E / 4.6), p.y + 15, p.z - p.tx * (j - 4) * (p.E / 4.6), p.ang, 1, 1, 3.25), '#2fe0d0'); }
      for (let i = 0; i < N; i++) { const p = S[i]; if (!p.tube) continue;   // the glass tunnel: gold ribs every few metres, glass panels between them
        const R = p.E + 1.4;
        if (i % 3 === 0) for (let j = 0; j <= 10; j++) { const an = j / 10 * Math.PI, lat = Math.cos(an) * R, hy = Math.sin(an) * R * .85; add('box', M4.chain(M4.T(p.x + p.tz * lat, p.y + hy, p.z - p.tx * lat), M4.RY(p.ang), M4.RZ(an), M4.S(.35, R * .34, .6)), '#c9a64a'); }
        for (let j = 0; j < 10; j++) { const an = (j + .5) / 10 * Math.PI, lat = Math.cos(an) * R, hy = Math.sin(an) * R * .85; addTo(glass, 'box', M4.chain(M4.T(p.x + p.tz * lat, p.y + hy, p.z - p.tx * lat), M4.RY(p.ang), M4.RZ(an), M4.S(.08, R * .33, 2.1)), '#bfefff'); } }
      { // a sunken galleon lying on the seabed
        const { x, z, ya } = spot(.75, -1, 60), Mh = M4.chain(M4.T(x, by + 3, z), M4.RY(ya + 1.1), M4.RZ(-.35)), sh = (prim, m, c) => add(prim, M4.mul(Mh, m), c);
        sh('box', M4.TRS(0, 2.5, 0, 0, 9, 5, 30), '#4a3a2a'); sh('wedge', M4.chain(M4.T(0, 2.6, 17), M4.RX(-Math.PI / 2), M4.S(9, 4, 4.4)), '#4a3a2a'); sh('box', M4.TRS(0, 6.5, -12, 0, 9, 4, 6), '#3e3022');
        sh('cyl', M4.TRS(0, 14, 2, .3, .7, 22, .7), '#2a1e16'); sh('cyl', M4.chain(M4.T(0, 6, -6), M4.RZ(1.3), M4.S(.6, 18, .6)), '#2a1e16');
        for (let j = 0; j < 6; j++) sh('lowsphere', M4.TRS(4.6, 1 + j % 2, -10 + j * 4, j, 1.6, 1, 1.6), '#3f8a3a');
        addTo(glow, 'box', M4.mul(Mh, M4.TRS(0, 5.2, 6, 0, 3, .6, 2)), '#ffd25a');
        this.addStatic(x, z, 16, by, by + 20);
      }
    }
    // ---- lava rivers crossing the road: a glowing channel either side (pouring off the island edge), the surge itself is drawn live
    this.flows = (T.flows || []).map(fl => {
      const p = S[fl.i], sg = fl.side;
      if (fl.wave) return { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, E: p.E, ang: p.ang, side: sg, wave: 1 };
      for (const s2 of [-1, 1]) { const far = s2 === sg ? 42 : 16, [x0, y0, z0] = edge(p, s2 * (p.E + .5)), [x1, y1, z1] = edge(p, s2 * (p.E + far));
        span(glow, [x0, y0 + .02, z0], [x1, y1 + .02 + (s2 === sg ? 6 : 0), z1], 0, .2, 7.5, '#7e1c06');   // the molten bed (the bright stuff on it moves)
        for (let k = 0; k < 10; k++) { const u = (k + .5) / 10, o = (k % 2 ? 1 : -1) * (4.6 + hash2(k, s2) * 1.2), xx = x0 + (x1 - x0) * u + p.tx * o, zz = z0 + (z1 - z0) * u + p.tz * o;   // black crust banks
          Nature.blob(d, xx, y0 + (y1 - y0) * u + (s2 === sg ? 6 * u : 0) + .2, zz, 1.6, .9, 1.4, k * 5 + s2, [.2, .16, .15], [.1, .08, .08], .45); }
        if (s2 !== sg) { const ox = p.tz * s2, oz = -p.tx * s2;   // the lavafall pouring off the island edge: a bright core in a darker sheet, and a glow cloud
          add('box', M4.TRS(x1 + ox * 1.2, y1 - 55, z1 + oz * 1.2, p.ang, 7.5, 110, 1.2), '#ff5a12');
          addTo(glow, 'box', M4.TRS(x1 + ox * 1.5, y1 - 50, z1 + oz * 1.5, p.ang, 3.5, 100, .8), '#ffc23a');
          for (let k = 0; k < 4; k++) Nature.blob(d, x1 + ox * (1 + k * .3), y1 - 8 - k * 26, z1 + oz * (1 + k * .3), 3 + k, 2, 3 + k, k + 77, [.25, .2, .18], [.12, .1, .1], .5); }
        const [hx, hy, hz] = edge(p, s2 * (p.w + 2.5)); add('cyl', M4.TRS(hx - p.tx * 12, hy + 1.2, hz - p.tz * 12, 0, .12, 2.4, .12), '#9aa3b2'); add('box', M4.TRS(hx - p.tx * 12, hy + 2.7, hz - p.tz * 12, p.ang, 1.6, 1.2, .08), '#ff3b1f');   // warning signs
      }
      add('box', M4.TRS(p.x, p.y + .03, p.z, p.ang, p.E * 2 + 1, .06, 10.5), '#1c1513');   // the cooled lava scar across the road, where it'll come
      return { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, E: p.E, ang: p.ang, side: sg };
    });
    // ---- catapults on the verges, each with a handful of spots on the road it lobs boulders at
    this.cats = (T.catapults || []).map((ct, k) => {
      const p = S[ct.i], sg = ct.side, [cx, cy, cz] = edge(p, sg * (p.court ? p.E - 2.9 : p.E + 4.2)), dx = -sg * p.tz, dz = sg * p.tx, yaw = Math.atan2(-dz, dx);
      const L = (lx, ly, lz) => [cx + lx * Math.cos(yaw) + lz * Math.sin(yaw), cy + ly, cz - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
      const C = M4.chain(M4.T(cx, cy, cz), M4.RY(yaw));
      add('box', M4.mul(C, M4.TRS(0, .9, 0, 0, 5.6, .5, 3.6)), '#7a5232');
      for (const sz of [-1.5, 1.5]) add('box', M4.mul(C, M4.TRS(0, .9, sz, 0, 5.8, .6, .5)), '#6a4628');
      for (const wx of [-2, 2]) for (const wz of [-2, 2]) { add('cyl', M4.mul(C, M4.chain(M4.T(wx, .9, wz), M4.RX(Math.PI / 2), M4.S(1.8, .4, 1.8))), '#5a3c22'); add('cyl', M4.mul(C, M4.chain(M4.T(wx, .9, wz * 1.01), M4.RX(Math.PI / 2), M4.S(.5, .45, .5))), '#3a3d44'); }
      for (const sz of [-1.3, 1.3]) { add('box', M4.mul(C, M4.chain(M4.T(-.5, 2.4, sz), M4.RZ(-.35), M4.S(.4, 3.4, .4))), '#7a5232'); add('box', M4.mul(C, M4.chain(M4.T(1.1, 2.4, sz), M4.RZ(.35), M4.S(.4, 3.4, .4))), '#7a5232'); }
      add('cyl', M4.mul(C, M4.chain(M4.T(.3, 3.9, 0), M4.RX(Math.PI / 2), M4.S(.45, 3, .45))), '#3a3d44');   // the axle
      this.addStatic(cx, cz, 3, cy - 2, cy + 5);
      const tg = [];
      for (const [di, lf] of [[5, .45], [11, -.3], [8, 0], [14, -.5], [3, .2], [10, .35]]) { const q = S[Math.min(N - 1, ct.i + di)], [x, y, z] = edge(q, lf * q.w); tg.push([x, y, z]); }
      return { x: cx, y: cy, z: cz, yaw, C, rel: L(2.3, 9.4, 0), tg, per: ct.per, ph: ct.ph };
    });
    for (const bm of T.bombs) { // things lobbed at the road: lava bombs from a crater, meteors from the sky, cannonballs from the pirate ship
      const tg = [], q0 = S[bm.i];
      for (const [di, lf] of [[4, .4], [9, -.35], [6, 0], [12, -.5], [2, .15], [8, .45]]) { const q = S[Math.min(N - 1, bm.i + di)], [x, y, z] = edge(q, lf * q.w); tg.push([x, y, z]); }
      let rel, F, H;
      if (bm.kind === 'meteor') { const a = hash2(bm.i, 3) * 6.28; rel = [q0.x + Math.cos(a) * 110, q0.y + 190, q0.z + Math.sin(a) * 110]; F = 2.4; H = 6; }
      else if (bm.kind === 'ship' && T.ship) { rel = [T.ship.x, (T.sea ?? q0.y - 5) + 7, T.ship.z]; F = 1.8; H = 16; }
      else if (T.volcano) { const V = T.volcano; rel = [V.x, V.y + 4, V.z]; F = 3.2; H = 55; }
      else continue;
      this.cats.push({ vent: 1, kind: bm.kind, rel, tg, per: bm.per, ph: bm.ph, F, H });
    }
    // ---- wind turbines straddling the road: the tower on the verge, the blades sweeping down across the near half of the road
    this.turbines = [];
    // the jungle: giant trees on the verge leaning right out over the road, lianas dangling down (well above the cars)
    if (TK === 'jungle') {
      const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
      const leaves = th.tree.map(rgb), dk = leaves[0].map(v => v * .55);
      for (let i = 14; i < N - 14; i += 9) {
        const a = S[i]; if (a.gap || a.db >= 0 || a.tunnel || T.noBuildS(a.s) || (T.logs || []).some(l => Math.abs(l.i - i) < 8)) continue;
        const sg = hash2(i, 77) < .5 ? 1 : -1, [bx, by, bz] = edge(a, sg * (a.E + 3 + hash2(i, 78) * 3)), inx = -a.tz * sg, inz = a.tx * sg;
        const H = 13 + hash2(i, 79) * 5, reach = 6 + hash2(i, 80) * 5, P = f => [bx + inx * reach * f * f, by + H * f, bz + inz * reach * f * f];
        for (let j = 0; j < 6; j++) { const A = P(j / 6), B = P((j + 1) / 6), r = 1.3 - j * .13; addTo(d, 'cyl', M4.chain(M4.T((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2), M4.RY(Math.atan2(B[0] - A[0], B[2] - A[2])), M4.RX(Math.PI / 2 - Math.atan2(B[1] - A[1], Math.hypot(B[0] - A[0], B[2] - A[2]))), M4.S(r, Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) + .2, r)), shade(th.trunk, 1.15 - j * .03)); }
        const C = P(1);
        Nature.blob(d, C[0], C[1] + 1, C[2], 5.5, 2.6, 5.5, i * 1.3, leaves[i % 3], dk, .3);
        for (let j = 0; j < 4; j++) { const an = j * 1.57 + i; Nature.blob(d, C[0] + Math.cos(an) * 3.6, C[1] + .3 + hash2(i, j) * 1.2, C[2] + Math.sin(an) * 3.6, 3, 2, 3, i + j * 7, leaves[(i + j) % 3], dk, .3); }
        for (let j = 0; j < 9; j++) { const an = hash2(i, j + 20) * 6.28, rr = 1 + hash2(j, i + 20) * 4.5, x = C[0] + Math.cos(an) * rr, z = C[2] + Math.sin(an) * rr, top = C[1] - .5, bot = Math.max(by + 7.5, top - 3 - hash2(i, j + 40) * 8);
          addTo(d, 'cyl', M4.TRS(x, (top + bot) / 2, z, 0, .1, top - bot, .1), '#3b5f2a'); addTo(d, 'sphere', M4.TRS(x, bot, z, j, .5, .7, .5), th.tree[j % 3]); }
        this.addStatic(bx, bz, 1.3, by - 2, by + 8);
      }
    }
    // swinging logs: a stone arch over the road (two pillars, a lintel), and the log hangs from it on two ropes
    this.logs = [];
    for (const lg of T.logs || []) {
      const p = S[lg.i], y0 = p.y, top = y0 + 12, R = 9.6;
      for (const sg of [-1, 1]) { const [x, y, z] = edge(p, sg * (p.E + 1.2));
        add('box', M4.TRS(x, (top + y - 3) / 2, z, p.ang, 2.4, top - y + 3, 2.4), '#8f8a76');
        for (let j = 0; j < 4; j++) add('box', M4.TRS(x, y + 1 + j * 2.6, z, p.ang + j * .05, 2.7, .35, 2.7), j % 2 ? '#7d7864' : '#a29d88');   // carved bands
        add('box', M4.TRS(x, top + 1.6, z, p.ang, 1.8, 1.6, 1.8), '#6e8a4a');   // moss on top
        this.addStatic(x, z, 1.5, y - 2, top); }
      add('box', M4.TRS(p.x, top + .9, p.z, p.ang, p.E * 2 + 5, 1.8, 2.6), '#9a957f');   // the lintel
      for (let j = 0; j < 5; j++) add('box', M4.TRS(p.x + p.tz * (j - 2) * p.E * .45, top - .25, p.z - p.tx * (j - 2) * p.E * .45, p.ang, .9, .5, 2.7), '#7d7864');
      for (let j = 0; j < 9; j++) { const o = (hash2(lg.i, j) - .5) * p.E * 2, l = 2 + hash2(j, lg.i) * 4; add('box', M4.TRS(p.x + p.tz * o, top - l / 2, p.z - p.tx * o, p.ang, .12, l, .12), '#3f6e2a'); }   // vines hanging off it
      this.logs.push({ x: p.x, z: p.z, py: top - .2, tx: p.tx, tz: p.tz, nx: p.tz, nz: -p.tx, ang: p.ang, R, len: 6.5 });
    }
    for (const tb of T.turbines || []) {
      const p = S[tb.i], lat = tb.side * (p.w + 2), [x, y, z] = edge(p, lat), hub = y + 15.5;
      add('cyl', M4.TRS(x, (hub - 1 + deep) / 2, z, 0, 2.2, hub - 1 - deep, 2.2), '#eef1f5');
      add('cyl', M4.TRS(x, y + 1.2, z, 0, 3.4, 2.4, 3.4), '#c9d0db');
      add('box', M4.chain(M4.T(x, hub, z), M4.RY(p.ang), M4.T(0, 0, 1.6), M4.S(2.4, 2.4, 6)), '#f4f6f9');
      addTo(glow, 'sphere', M4.TRS(x, hub + 1.5, z, 0, .5, .5, .5), '#ff3346');   // the warning light on top
      this.addStatic(x, z, 1.8, y - 2, y + 15);
      this.turbines.push({ x, y: hub, z, tx: p.tx, tz: p.tz, nx: p.tz, nz: -p.tx, ang: p.ang, R: 16, w: tb.w, ph: tb.ph });
    }
    this.gusts = [];
    for (let i = 0; i < N; i++) if (S[i].gust && (i === 0 || !S[i - 1].gust)) {
      let e = i; while (e + 1 < N && S[e + 1].gust) e++;
      this.gusts.push({ i0: i, i1: e, socks: [] });
      for (let k = i; k <= e; k += 12) for (const sg of [-1, 1]) { // windsock poles, and warning chevrons down the edges
        const q = S[k], [x, y, z] = edge(q, sg * (q.E - .5));
        add('cyl', M4.TRS(x, y + 2.6, z, 0, .2, 5.2, .2), '#c9d0db'); this.addStatic(x, z, .3, y - 2, y + 5);
        this.gusts[this.gusts.length - 1].socks.push({ x, y: y + 5, z, nx: q.tz, nz: -q.tx, s: q.s });
      }
      for (let k = i; k <= e; k += 3) for (const sg of [-1, 1]) { const q = S[k], [x, y, z] = edge(q, sg * (q.w - .7)); add('box', M4.TRS(x, y + .03, z, q.ang, 1.2, .05, .8), k % 6 ? '#ffd23a' : '#1b1b1b'); }
    }
    // ---- updraft gorges: three giant fans down in each gorge, in big steel housings
    this.fans = [];
    for (let i = 0; i < N; i++) if (S[i].updraft && (i === 0 || !S[i - 1].updraft)) {
      let e = i; while (e + 1 < N && S[e + 1].updraft) e++;
      for (const f of [.2, .5, .8]) {
        const p = S[Math.round(i + (e - i) * f)], y = p.y - 24, R = Math.min(p.w * .9, 12);
        this.fans.push({ x: p.x, y, z: p.z, R, ang: p.ang });
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; add('box', M4.chain(M4.T(p.x + Math.cos(a) * (R + .6), y, p.z + Math.sin(a) * (R + .6)), M4.RY(-a), M4.S(.8, 3, 2 * Math.PI * (R + .6) / 24 + .1)), k % 2 ? '#ffd23a' : '#3a3f4a'); }
        add('cyl', M4.TRS(p.x, y - 1.6, p.z, 0, R * 2, .6, R * 2), '#2a2d33');
        { // a steel lattice tower holding it up, from far down in the haze
          const top = y - 1.9, h = top - deep, lg = R * .55;
          for (const [ox, oz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add('box', M4.TRS(p.x + ox * lg, top - h / 2, p.z + oz * lg, 0, 1.3, h, 1.3), '#5b6270');
          for (let yy = top - 3; yy > deep + 6; yy -= 12) {
            for (const [ox, oz, w2, d2] of [[0, -1, lg * 2, .5], [0, 1, lg * 2, .5], [-1, 0, .5, lg * 2], [1, 0, .5, lg * 2]]) add('box', M4.TRS(p.x + ox * lg, yy, p.z + oz * lg, 0, w2 + .4, .6, d2 + .4), (yy / 12 | 0) % 2 ? '#ffd23a' : '#6b7280');
            for (const sg of [-1, 1]) for (const [ox, oz, ya] of [[0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2]]) // cross braces
              add('box', M4.chain(M4.T(p.x + ox * lg, yy - 6, p.z + oz * lg), M4.RY(ya), M4.RZ(sg * Math.atan2(12, lg * 2)), M4.S(.35, Math.hypot(12, lg * 2), .35)), '#7a808a');
          }
          add('cyl', M4.TRS(p.x, y - 3, p.z, 0, 3.4, 2.6, 3.4), '#3a3f4a');   // the motor
        }
      }
      for (const q of [S[i - 1], S[e + 1]]) for (const sg of [-1, 1]) { // wind socks at the edges of the gorge
        const [x, y, z] = edge(q, sg * (q.w + 2)); add('box', M4.TRS(x, y + 2.5, z, 0, .2, 5, .2), '#c9d0db'); this.addStatic(x, z, .3, y - 2, y + 5);
      }
    }
    {
      for (let i = 4; i < Math.min(N - 1, 44); i += 2) for (const sg2 of [-1, 1]) {
        const q = S[i], [x, y, z] = edge(q, sg2 * (q.E - .15));
        addTo(glow, 'cone', M4.chain(M4.T(x, y + 2.3, z), M4.RY(q.ang + Math.PI / 2), M4.RX(Math.PI), M4.S(.9, 1.1, .12)), (TK === 'haunt' ? ['#7fffd4', '#b46bff', '#ff8a1f', '#5a5470'] : ['#ff4d5e', '#ffd23a', '#2f8cff', '#3ddc84'])[(i / 2 + (sg2 > 0 ? 1 : 0)) % 4]);
        if (i % 8 === 4) add('cyl', M4.TRS(x, y + 1.4, z, 0, .14, 2.8, .14), '#9aa3b2');
      }
    }
    // start gantry and finish arch (posts outside the road)
    const gate = (p, banner) => {
      for (const sg of [-1, 1]) { const x = p.x + p.tz * sg * (p.E - .7), z = p.z - p.tx * sg * (p.E - .7); add('box', M4.TRS(x, p.y + 3, z, p.ang, 1.2, 14, 1.2), '#e9ecf1'); this.addStatic(x, z, .9, p.y - 5, p.y + 11); }
      const n = 14;
      for (let i = 0; i < n; i++) {
        const f = (i + .5) / n * 2 - 1, x = p.x + p.tz * f * (p.E - .7), z = p.z - p.tx * f * (p.E - .7);
        add('box', M4.TRS(x, p.y + 9.6, z, p.ang, (p.E - .7) * 2 / n + .02, 1.8, .6), banner(i));
      }
    };
    gate(S[0], i => i % 2 ? '#2f8cff' : '#ffd23a');
    gate(T.sampleAt(T.L - 8), i => i % 2 ? '#111' : '#f4f4f4');
    // big signs before the drops
    for (const j of T.jumps) if (j.drop >= 10) {
      const p = T.sampleAt(j.s - KICK - 20);
      for (const sg of [-1, 1]) {
        const x = p.x + p.tz * sg * (p.E - .6), z = p.z - p.tx * sg * (p.E - .6);
        add('box', M4.TRS(x, p.y + 3, z, p.ang, .4, 6, .4), '#9aa3b2'); this.addStatic(x, z, .45, p.y - 5, p.y + 8);
        add('box', M4.TRS(x, p.y + 6.5, z, p.ang, 4, 2.6, .3), '#ffd23a');
        add('box', M4.TRS(x, p.y + 6.5, z - p.tx * 0, p.ang, 3.2, .5, .35), '#1b1b1b');
      }
    }
    const cx = T.w * CELL / 2, cz = T.h * CELL / 2, R = Math.max(T.w, T.h) * CELL * .75;
    const nearRail = (x, z, r) => T.rail && T.rail.P.some(q => Math.hypot(q[0] - x, q[2] - z) < r);
    const ROCK = ['#6e6156', '#7b5a3c', '#5c544e', '#8a7a6a'];
    const IOPT = { grass: th.grass, dirt: th.dirt, rock: TK === 'desert' ? ['#b95a32', '#c96e3e', '#a24a28', '#d58a55'] : TK === 'aurora' ? ['#a9c6dc', '#8fb2cc', '#c2d8e8', '#7a9fbd'] : TK === 'deep' ? ['#6c7d85', '#58676e', '#7d8e95', '#4f5d63'] : TK === 'moon' ? ['#8a8a90', '#7a7a80', '#9a9aa0', '#6a6a70'] : TK === 'city' ? ['#5a5e66', '#4a4d54', '#656971', '#3f4248'] : TK === 'beach' ? ['#b89a6a', '#a8885a', '#c8aa7a', '#987850'] : TK === 'volcano' ? ['#3a302c', '#2c2522', '#453a35', '#332a27'] : TK === 'neon' ? ['#3a3550', '#2c2840', '#4a4466', '#35304a'] : TK === 'haunt' ? ['#3a3440', '#2e2a34', '#45404c', '#332e38'] : TK === 'snow' || TK === 'alpine' ? ['#7d8490', '#959ca8', '#6b717c', '#a7adb8'] : ['#8a7866', '#76695c', '#9a8672', '#655a50', '#83705c'], snow: TK === 'snow' };
    if (T.spire) { // the colossal rock spire the road corkscrews down, with a crown of trees on top
      const [sx, sz] = T.spire, top = S[0].y + 34, R0 = 58;
      Nature.island(d, sx, top, sz, R0, 77, Object.assign({}, IOPT, { depth: 5.2, K: 56 }));
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .3, r = R0 * (.25 + .55 * hash2(k, 5)); tree(d, sx + Math.cos(a) * r, top + .3, sz + Math.sin(a) * r, 1.1 + hash2(k, 6) * .5, ['pine', 'round'][k % 2], k + 900); }
      for (let k = 0; k < 7; k++) { const yy = top - 40 - k * 34; Nature.island(d, sx + (hash2(k, 7) - .5) * 16, yy, sz + (hash2(k, 8) - .5) * 16, R0 * (1.05 - k * .08), 80 + k, Object.assign({}, IOPT, { depth: .9, bare: true })); }   // ledges stacked down its sides
    }
    // rocks hanging under the islands
    for (let i = 6; i < N - 6; i += 5) {
      const p = S[i]; if (TK === 'sat' || TK === 'deep' || TK === 'aurora' || p.gap || p.spin >= 0 || p.db >= 0 || p.roller >= 0 || hash2(i, 41) < .35) continue;
      const f = (hash2(i, 42) - .5) * 1.3, k = Math.round((f + 1) / 2 * 10), yb = p.y - this.underDepth(i, f, k) + 1.5, lat = f * p.E;
      const len = 6 + hash2(i, 43) * 16, w = 3 + hash2(i, 44) * 5, x = p.x + p.tz * lat, z = p.z - p.tx * lat;
      Nature.spike(d, x, yb + 1, z, w * .55, len, i, IOPT.rock);
      if (hash2(i, 46) < .4) Nature.spike(d, x + w * .4, yb + 1, z + w * .3, w * .3, len * .6, i + 500, IOPT.rock);
    }
    // little floating rocks drifting beside the track
    this.floaters = [];
    for (let k = 0; k < (TK === 'aurora' || TK === 'deep' ? 0 : 34); k++) {
      const i = 10 + Math.floor(hash2(k, 51) * (N - 20)), p = S[i], sg = hash2(k, 52) < .5 ? -1 : 1, off = p.E + 22 + hash2(k, 53) * 60;
      const x = p.x + p.tz * sg * off, z = p.z - p.tx * sg * off, y = p.y - 20 + hash2(k, 54) * 40, r = 2 + hash2(k, 55) * 5;
      const inf = T.info(x, z); if ((inf && inf.al < inf.p.E + 14) || nearRail(x, z, 18)) continue;
      Nature.island(d, x, y, z, r * 1.1, 200 + k, IOPT);
      if (r > 3.5) tree(d, x + r * .2, y + .2, z, r * .09, (th.trees || ['round'])[k % (th.trees || ['round']).length], k + 300);
    }
    // big islands in the distance: craggy rock bellies in layers, lumpy grassy tops, and something living on each one
    const cl = mk();
    // ---- the ford: level water filling the dip in the road, a stream running off both sides and over the island's edge
    for (let i = 0; i < N - 1; i++) if (S[i].ford && !(S[i - 1] && S[i - 1].ford)) {
      let e = i; while (e + 1 < N && S[e + 1].ford) e++;
      const m = Math.round((i + e) / 2), q = S[m], lvl = Math.min(...S.slice(i, e + 1).map(p => p.y)) + .42;
      { const pts = []; for (let k = m - 16; k <= m + 16; k++) { const a = S[k]; if (!a) continue; const o = a.E + .4; pts.push([a.x + a.tz * o, a.z - a.tx * o, a.x - a.tz * o, a.z + a.tx * o]); }   // one smooth sheet of water following the road's curve
        const c = hexRGB('#0e4560'); for (let k = 0; k < pts.length - 1; k++) { const [ax, az, bx, bz] = pts[k], [cx, cz, dx, dz] = pts[k + 1];
          for (const [P, Q, R] of [[[ax, az], [cx, cz], [bx, bz]], [[bx, bz], [cx, cz], [dx, dz]]]) for (const tri of [[P, Q, R], [P, R, Q]]) for (const v of tri) { wat.p.push(v[0], lvl, v[1]); wat.n.push(0, 1, 0); wat.c.push(c[0], c[1], c[2]); } } }
      for (const sg of [-1, 1]) {
        waterfall(q, sg, 7, 120);
        for (let k = 0; k < 9; k++) { const o = (k / 8 - .5) * 16, [x, y, z] = edge(q, sg * (q.E + .8 + hash2(k, sg) * 1.6));   // rocks and reeds along the banks
          if (Math.abs(o) < 4.5) continue;
          Nature.blob(d, x + q.tx * o, y + .1, z + q.tz * o, .8, .4, .7, k * 3 + sg, [.6, .6, .58], [.36, .36, .35], .3);
          for (let r = 0; r < 4; r++) add('blade', M4.chain(M4.T(x + q.tx * (o + r * .35), y + .8, z + q.tz * (o + r * .35)), M4.RZ((r - 1.5) * .18), M4.S(.07, 1.7, .07)), r % 2 ? '#4f7a33' : '#5f8a3a'); }
        const [cx, cy, cz] = edge(q, sg * (q.w + 2.2));   // a warning sign: FORD
        add('cyl', M4.TRS(cx - q.tx * 14, cy + 1.2, cz - q.tz * 14, 0, .12, 2.4, .12), '#9aa3b2');
        add('box', M4.TRS(cx - q.tx * 14, cy + 2.6, cz - q.tz * 14, q.ang, 1.5, 1, .08), '#ffd23a');
      }
    }
    const H = (i, k) => hash2(i * 1.7 + 3, k * 2.3 + 11);
    this.bgList = [];
    const bgIsland = (i, x, y, z, sz) => {
      this.bgList.push([x, y, z, sz, i]);
      const rk = k => ROCK[(i + k) % 4];
      let kind = Math.floor(H(i, 0) * 7);
      if (TK === 'aurora') { // icebergs frozen into the sea: jagged peaks of white and blue ice, a turquoise band at the waterline
        const sy = T.sea, ya = H(i, 3) * 6.28, M = M4.chain(M4.T(x, sy, z), M4.RY(ya)), hh = sz * (1.1 + H(i, 5) * 1.2);
        for (let j = 0; j < 5; j++) { const ox = (H(i, j + 10) - .5) * sz * 1.2, oz = (H(i, j + 20) - .5) * sz * 1.2, w = sz * (.6 + H(i, j + 30) * .5), h2 = hh * (j ? .45 + H(i, j + 40) * .5 : 1);
          add('cone', M4.mul(M, M4.chain(M4.T(ox, h2 * .5, oz), M4.RY(H(i, j + 50) * 3), M4.RZ((H(i, j + 60) - .5) * .3), M4.S(w, h2, w * (.7 + H(i, j + 70) * .4)))), ['#eef5fa', '#d6e8f4', '#bcd9ec', '#a6cde6'][(j + i) % 4]); }
        add('lowsphere', M4.mul(M, M4.TRS(0, .6, 0, 0, sz * 2.4, 2.4, sz * 2)), '#dcebf5'); add('cyl', M4.mul(M, M4.TRS(0, .3, 0, 0, sz * 2.6, .4, sz * 2.2)), '#5fd0d8');
        return;
      }
      if (TK === 'deep') { // reef pinnacles rising off the seabed, topped with coral and kelp
        const by = T.seabed, top = y - 10, hh = top - by;
        for (let j = 0; j < 5; j++) { const f = j / 5; add('lowsphere', M4.TRS(x + (H(i, j) - .5) * sz * .4, by + hh * (f + .1), z + (H(j, i) - .5) * sz * .4, i + j, sz * (1.1 - f * .5), hh * .26, sz * (1 - f * .45)), rk(j)); }
        for (let k = 0; k < 4; k++) { const a = H(i, k + 50) * 6.28, r = sz * .35 * H(i, k + 51); tree(d, x + Math.cos(a) * r, top + hh * .08, z + Math.sin(a) * r, sz * .06, k % 2 ? 'coral' : 'kelp', i * 7 + k); }
        addTo(glow, 'sphere', M4.TRS(x, top + hh * .1 + 2, z, 0, 1.4, 1.4, 1.4), H(i, 9) < .5 ? '#5ffff0' : '#ff8ad8');
        return;
      }
      if (TK === 'sat') { // out here the 'islands' are other bits of the satellite and passing spacecraft: a foil-wrapped module with solar wings
        const L2 = sz * 1.2, ya = H(i, 3) * 6.28, M = M4.chain(M4.T(x, y, z), M4.RY(ya), M4.RX((H(i, 4) - .5) * .6));
        add('cyl', M4.mul(M, M4.chain(M4.RZ(Math.PI / 2), M4.S(sz * .5, L2, sz * .5))), H(i, 5) < .5 ? '#c9a24a' : '#d9dde2');
        add('cyl', M4.mul(M, M4.chain(M4.T(L2 * .55, 0, 0), M4.RZ(Math.PI / 2), M4.S(sz * .38, L2 * .12, sz * .38))), '#9aa1ab');
        for (const sg of [-1, 1]) { add('box', M4.mul(M, M4.TRS(0, 0, sg * sz * 1.1, 0, .2, .2, sz * 1.2)), '#c9d0db');
          for (let j = 0; j < 3; j++) add('box', M4.mul(M, M4.TRS((j - 1) * L2 * .3, 0, sg * sz * (1.1 + .55), .0, L2 * .28, .12, sz * 1.1)), '#1d3678'); }
        if (H(i, 6) < .5) add('cone', M4.mul(M, M4.chain(M4.T(-L2 * .6, sz * .3, 0), M4.RZ(1.2), M4.S(sz * .7, sz * .2, sz * .7))), '#e8edf5');
        addTo(glow, 'sphere', M4.mul(M, M4.TRS(L2 * .62, sz * .2, 0, 0, .8, .8, .8)), '#ff2a2a');
        return;
      }
      if (TK === 'desert') { // a red-rock mesa instead: banded walls, a flat sandy top and cacti
        Nature.island(d, x, y, z, sz, i + 1, { grass: ['#e0bf78', '#d4a95e'], dirt: ['#c4703c', '#b0602f'], rock: IOPT.rock, depth: 2.4 });
        for (let k = 0; k < 5; k++) { const a = H(i, k + 50) * 6.28, r = sz * Math.sqrt(H(i, k + 51)) * .7; tree(d, x + Math.cos(a) * r, y + .3, z + Math.sin(a) * r, sz * .05, 'cactus', i + k); }
        return;
      }
      if (TK === 'city') { // a city block: a cluster of towers with lit windows and red beacons on top
        Nature.island(d, x, y, z, sz, i + 1, Object.assign({}, IOPT, { depth: 1.6 }));
        for (let k = 0; k < 6; k++) { const a = H(i, k + 60) * 6.28, r = sz * Math.sqrt(H(i, k + 61)) * .6, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, bw = sz * (.14 + H(i, k + 62) * .1), bh = sz * (.5 + H(i, k + 63) * 1.4), ya = H(i, k + 64) * 1.5;
          add('box', M4.TRS(bx, y + bh / 2, bz, ya, bw, bh, bw), ['#2a2f3a', '#323848', '#3a3a44', '#28303c'][k % 4]);
          for (let f = 1; f < bh / 3.2 - 1; f++) if (H(i * 7 + k, f) < .7) addTo(glow, 'box', M4.TRS(bx, y + f * 3.2, bz, ya, bw * 1.01, .9, bw * 1.01), ['#ffe2a0', '#cfe8ff', '#ffd890'][(f + k) % 3]);
          addTo(glow, 'sphere', M4.TRS(bx, y + bh + .6, bz, 0, .6, .6, .6), '#ff2a2a'); }
        return;
      }
      if (TK === 'moon') { // a grey crater-pocked island, some with a launch pad and a rocket
        Nature.island(d, x, y, z, sz, i + 1, Object.assign({}, IOPT, { depth: 1.4 }));
        for (let k = 0; k < 5; k++) { const a = H(i, k + 70) * 6.28, r = sz * Math.sqrt(H(i, k + 71)) * .6, cr = sz * (.08 + H(i, k + 72) * .1);
          add('cyl', M4.TRS(x + Math.cos(a) * r, y + .15, z + Math.sin(a) * r, 0, cr * 2, .3, cr * 2), '#76767c'); add('cyl', M4.TRS(x + Math.cos(a) * r, y + .25, z + Math.sin(a) * r, 0, cr * 1.6, .2, cr * 1.6), '#5e5e64'); }
        if (i % 3 === 0) { const u = sz * .05;
          add('cyl', M4.TRS(x, y + u * 9, z, 0, u * 3, u * 18, u * 3), '#f4f4f4'); add('cone', M4.TRS(x, y + u * 20.5, z, 0, u * 3, u * 5, u * 3), '#e2262f');
          for (let k = 0; k < 4; k++) add('box', M4.chain(M4.T(x, y + u * 2.5, z), M4.RY(k * Math.PI / 2), M4.T(u * 2, 0, 0), M4.S(u * 2, u * 5, u * .3)), '#e2262f');
          add('cyl', M4.TRS(x, y + .2, z, 0, u * 12, .4, u * 12), '#4a4d54'); }
        return;
      }
      if (TK === 'beach') { // a little sandy island with palms and a beach hut
        Nature.island(d, x, y, z, sz, i + 1, Object.assign({}, IOPT, { depth: 1.2 }));
        for (let k = 0; k < 5; k++) { const a = H(i, k + 50) * 6.28, r = sz * Math.sqrt(H(i, k + 51)) * .7; tree(d, x + Math.cos(a) * r, y, z + Math.sin(a) * r, sz * .045, 'palm', i * 7 + k); }
        const u = sz * .06; add('box', M4.TRS(x, y + u * 1.5, z, i, u * 5, u * 3, u * 4), '#c8a070'); add('wedge', M4.TRS(x, y + u * 3.6, z, i, u * 6, u * 1.4, u * 5), '#e8d29a');
        return;
      }
      if (TK === 'dam') kind = 10;
      if (TK === 'farm') kind = [1, 2, 7, 7, 1][i % 5];
      if (TK === 'castle' && i === 0) kind = 8;
      if (TK === 'wind') kind = 9;
      if (TK === 'alpine') kind = 10;
      // the island itself: lumpy turf, an earth band, and a layered rock underside hanging in jagged points
      Nature.island(d, x, y, z, sz, i + 1, IOPT);
      // trees: round ones and pointy ones
      const nt = kind === 0 ? 18 : kind === 7 || kind === 8 ? 4 : 10, kinds = th.trees || ['pine'];
      for (let k = 0; k < nt; k++) {
        const a = H(i, k + 50) * 6.28, r = sz * Math.sqrt(H(i, k + 51)) * .78, ts = sz * (.06 + H(i, k + 52) * .05) / 2;
        tree(d, x + Math.cos(a) * r, y, z + Math.sin(a) * r, ts, kinds[k % kinds.length], i * 7 + k);
      }
      const u2 = sz * .09;
      if (kind === 7) { // crop fields in coloured stripes, and a big red barn
        for (let k = 0; k < 6; k++) add('box', M4.TRS(x - sz * .1, y + .9, z + (k - 2.5) * sz * .16, 0, sz * 1.5, .4, sz * .14), ['#e8c15a', '#7fbf4a', '#c9a040', '#5aa844', '#e3b84a', '#8fcf55'][k]);
        add('box', M4.TRS(x + sz * .9, y + u2 * 2, z, .3, u2 * 6, u2 * 4, u2 * 4), '#c4302b'); add('wedge', M4.TRS(x + sz * .9, y + u2 * 4.9, z, .3, u2 * 6.4, u2 * 1.8, u2 * 4.4), '#f4f4f4');
        add('cyl', M4.TRS(x + sz * .9 + u2 * 4, y + u2 * 3, z - u2 * 2, 0, u2 * 1.6, u2 * 6, u2 * 1.6), '#c9d0db'); add('sphere', M4.TRS(x + sz * .9 + u2 * 4, y + u2 * 6, z - u2 * 2, 0, u2 * .8, u2 * .6, u2 * .8), '#c9d0db');
      } else if (kind === 8) { // a proper castle: curtain walls, four round towers and a keep
        const R2 = sz * .7, wl = u2 * 4;
        for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + .785, tx = x + Math.cos(a) * R2, tz = z + Math.sin(a) * R2;
          add('cyl', M4.TRS(tx, y + wl * 1.4, tz, 0, u2 * 3.4, wl * 2.8, u2 * 3.4), '#b9b2a6'); add('cone', M4.TRS(tx, y + wl * 3.4, tz, 0, u2 * 4, u2 * 5, u2 * 4), '#3a5bd1');
          const b2 = a + 1.571, nx = x + Math.cos(b2) * R2, nz = z + Math.sin(b2) * R2;
          span(d, [tx, y, tz], [nx, y, nz], wl / 2, wl, u2 * 1.6, '#aaa395');
          for (let c = 1; c < 6; c++) add('box', M4.TRS(tx + (nx - tx) * c / 6, y + wl + u2 * .5, tz + (nz - tz) * c / 6, -b2, u2, u2, u2 * 1.7), '#aaa395'); }
        add('box', M4.TRS(x, y + wl * 1.8, z, .2, u2 * 6, wl * 3.6, u2 * 6), '#c4bdb0'); add('cone', M4.TRS(x, y + wl * 3.6 + u2 * 3, z, 0, u2 * 5, u2 * 6, u2 * 5), '#c4202f');
        add('box', M4.TRS(x, y + wl * 3.6 + u2 * 7.5, z, 0, u2 * .2, u2 * 3, u2 * .2), '#2a2d33'); add('box', M4.TRS(x + u2, y + wl * 3.6 + u2 * 8.4, z, 0, u2 * 2, u2 * 1.2, u2 * .1), '#ffd23a');
      } else if (kind === 9) { // a big wind turbine, its blades turn (drawFeatures)
        const h2 = sz * 1.5;
        add('cyl', M4.TRS(x, y + h2 / 2, z, 0, u2 * 1.2, h2, u2 * 1.2), '#f4f4f4'); add('box', M4.TRS(x, y + h2, z, H(i, 8) * 6, u2 * 1.6, u2 * 1.6, u2 * 3.4), '#e8edf5');
        this.mills = this.mills || []; this.mills.push({ x, y: y + h2, z, yaw: H(i, 8) * 6, r: sz * .7, w: .6 + H(i, 9) * .6, off: u2 * 2 });
      } else if (kind === 10) { // a craggy snow-capped peak
        add('cone', M4.TRS(x, y + sz * .9, z, H(i, 9), sz * 1.5, sz * 1.8, sz * 1.4), rk(0)); add('cone', M4.TRS(x + sz * .4, y + sz * .6, z + sz * .2, 0, sz * .9, sz * 1.2, sz * .9), rk(1));
        add('cone', M4.TRS(x, y + sz * 1.45, z, H(i, 9), sz * .62, sz * .72, sz * .58), '#f7fbff');
      }
      // something living there
      const u = sz * .09;
      if (kind === 1) { // a cottage with a red roof and a chimney
        add('box', M4.TRS(x, y + u * 1.2, z, H(i, 60) * 3, u * 4, u * 2.4, u * 3), '#f1e4c8');
        add('wedge', M4.TRS(x, y + u * 3.1, z, H(i, 60) * 3, u * 4.4, u * 1.6, u * 3.4), '#c4412e');
        add('box', M4.TRS(x + u, y + u * 3.6, z, H(i, 60) * 3, u * .6, u * 1.6, u * .6), '#8a7a6a');
      } else if (kind === 2) { // a windmill
        add('cyl', M4.TRS(x, y + u * 3, z, 0, u * 1.8, u * 6, u * 1.8), '#f4f0e6');
        add('cone', M4.TRS(x, y + u * 6.8, z, 0, u * 2.2, u * 1.8, u * 2.2), '#7a3b2a');
        for (let k = 0; k < 4; k++) add('box', M4.chain(M4.T(x, y + u * 5.6, z + u * 1.1), M4.RZ(k * Math.PI / 2 + .4), M4.T(0, u * 2.4, 0), M4.S(u * .7, u * 4.8, u * .15)), '#e8e2d4');
      } else if (kind === 3) { // a lighthouse
        for (let k = 0; k < 5; k++) add('cyl', M4.TRS(x, y + u * (1 + k * 2), z, 0, u * (1.9 - k * .15), u * 2, u * (1.9 - k * .15)), k % 2 ? '#e8323f' : '#f4f4f4');
        add('cyl', M4.TRS(x, y + u * 10.8, z, 0, u * 1.4, u * 1.4, u * 1.4), '#ffe9a3'); add('cone', M4.TRS(x, y + u * 12.2, z, 0, u * 1.7, u * 1.4, u * 1.7), '#2a2d33');
      } else if (kind === 4) { // a little castle tower
        add('cyl', M4.TRS(x, y + u * 4, z, 0, u * 3, u * 8, u * 3), '#b9b2a6');
        for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; add('box', M4.TRS(x + Math.cos(a) * u * 1.35, y + u * 8.4, z + Math.sin(a) * u * 1.35, -a, u * .6, u * .9, u * .6), '#b9b2a6'); }
        add('cone', M4.TRS(x, y + u * 10, z, 0, u * 2.6, u * 3.5, u * 2.6), '#3a5bd1');
      } else if (kind === 5) { // ruins: broken columns in a ring
        for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, h2 = u * (2 + H(i, k + 70) * 5); add('cyl', M4.TRS(x + Math.cos(a) * u * 4, y + h2 / 2, z + Math.sin(a) * u * 4, 0, u * .9, h2, u * .9), '#e6dfd0'); }
      } else if (kind === 6) { // a pond
        addTo(wat, 'cyl', M4.TRS(x + sz * .2, y + .8, z, 0, sz * .7, .3, sz * .55), '#2a86c0');
      }
      // a waterfall off the edge, with spray at the top and a misty ribbon fading into the clouds
      if (H(i, 80) < .65) {
        const wa = H(i, 81) * 6.28, wx = x + Math.cos(wa) * sz * .97, wz = z + Math.sin(wa) * sz * .92, wl = 170, ww = sz * .26, yaw = -wa + Math.PI / 2;
        addTo(glow, 'box', M4.TRS(wx, y - wl / 2, wz, yaw, ww, wl, 1.4), '#d9f1ff');
        addTo(glow, 'box', M4.TRS(wx + Math.cos(wa) * .5, y - wl / 2 + 10, wz + Math.sin(wa) * .5, yaw, ww * .55, wl - 20, 1.5), '#ffffff');
        for (let k = 0; k < 3; k++) addTo(glow, 'box', M4.TRS(wx + Math.cos(wa) * (1 + k), y - 20 - k * 30, wz + Math.sin(wa) * (1 + k), yaw, ww * (1.2 + k * .4), 26, 2 + k), '#eef8ff');
        addTo(wat, 'cyl', M4.TRS(x + Math.cos(wa) * sz * .5, y + .9, z + Math.sin(wa) * sz * .5, -wa, sz * .95, .3, ww), '#2a86c0');
        for (let k = 0; k < 3; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(wx + Math.cos(wa) * 2, y - 3 + k * 1.2, wz + Math.sin(wa) * 2, 0, ww * (.5 + k * .15), ww * .3, ww * .45), '#ffffff');
      }
      // little rocks floating round it
      for (let k = 0; k < 3; k++) { const a = H(i, k + 90) * 6.28, r = sz * (2.3 + H(i, k + 91)), ry = y + (H(i, k + 92) - .6) * sz * 1.5, rs = sz * (.12 + H(i, k + 93) * .12);
        Nature.island(d, x + Math.cos(a) * r, ry, z + Math.sin(a) * r, rs, i * 11 + k + 3, IOPT); }
    };
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + hash2(i, 1) * .5, far = i % 3 === 0, rr = R + (far ? 320 : 70) + hash2(i, 2) * 200;
      bgIsland(i, cx + Math.cos(a) * rr, T.midY - 35 + hash2(i, 3) * (far ? 140 : 80), cz + Math.sin(a) * rr, far ? 40 + hash2(i, 4) * 40 : 16 + hash2(i, 4) * 26);
    }
    for (let i = 0; i < (TK === 'sat' || TK === 'aurora' || TK === 'deep' ? 0 : 70); i++) {
      const x = cx + (hash2(i, 11) - .5) * R * 3.2, z = cz + (hash2(i, 12) - .5) * R * 3.2, y = T.minY - 45 + hash2(i, 13) * 30, s = 12 + hash2(i, 14) * 22;
      for (let k = 0; k < 3; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(x + (k - 1) * s * .7, y + (k === 1 ? s * .15 : 0), z + hash2(i, k) * 6, 0, s * 1.3, s * .45, s), TK === 'haunt' ? '#3a3448' : '#ffffff');
    }
    // ---- waterfalls pouring off the islands (lots on the lush tracks, none on the neon one)
    {
      const nWF = { falls: 9, desert: 1, neon: 0, snow: 3, air: 0, sat: 0, moon: 0 }[TK] ?? 4, used = [];
      const okAt = i => { const q = S[i]; return q && !q.gap && !q.pipe && !q.pin && !q.street && q.train < 0 && q.db < 0 && q.spin < 0 && q.roller < 0 && !q.tunnel && !q.bouncy && !q.updraft && Math.abs(q.bank) < .12; };
      for (let tries = 0; this.falls.length < nWF && tries < 800; tries++) {
        const i = 30 + Math.floor(hash2(tries, 77) * (N - 60)), p = S[i], sg = hash2(tries, 78) < .5 ? -1 : 1;
        if (![-6, -3, 0, 3, 6].every(o => okAt(i + o)) || T.noBuildS(p.s) || used.some(u => Math.abs(u - i) < 45)) continue;
        const [bx, , bz] = edge(p, sg * (p.E + 14)), inf = T.info(bx, bz); if (inf && inf.al < inf.p.E + 4) continue;   // another bit of road just over the edge
        waterfall(p, sg, TK === 'falls' ? 4.6 : 3.4); used.push(i);
      }
    }
    // ---- sponsor boards: big trackside billboards for local businesses (all totally legal), facing the oncoming cars
    this.adBoards = [];
    if (typeof Ads !== 'undefined' && TK !== 'neon') {
      const okB = i => { const q = S[i]; return q && !q.gap && !q.pipe && !q.pin && q.train < 0 && q.db < 0 && q.spin < 0 && q.roller < 0 && !q.tunnel && !q.bouncy && !q.updraft && !q.ledge && Math.abs(q.bank) < .15; };
      let last = -999, k = 0;
      for (let i = 40; i < N - 40 && this.adBoards.length < 14 && TK !== 'sat' && TK !== 'aurora' && TK !== 'deep'; i += 3) {
        const p = S[i]; if (i - last < 34 || !okB(i - 4) || !okB(i) || !okB(i + 4) || T.noBuildS(p.s)) continue;
        const sg = (k % 2 ? 1 : -1) * (hash2(i, 61) < .5 ? 1 : -1), [x, y, z] = edge(p, sg * (p.E + 7.5));
        if (nearRail(x, z, 6)) continue;
        const inf = T.info(x, z); if (inf && inf.al < inf.p.E + 5) continue;
        const fx0 = -sg * p.tz - p.tx * .7, fz0 = sg * p.tx - p.tz * .7, fl = Math.hypot(fx0, fz0), fx = fx0 / fl, fz = fz0 / fl, yaw = Math.atan2(fx, fz);
        const BW = 9, BH = 4.5, cy = y + 3.2 + BH / 2;
        for (const o of [-BW * .32, BW * .32]) { const px = x + fz * o, pz = z - fx * o; add('box', M4.TRS(px - fx * .35, (cy + y - 6) / 2, pz - fz * .35, yaw, .35, cy - y + 6, .35), '#4a4f5a'); }   // two legs, sunk into the ground
        add('box', M4.TRS(x - fx * .2, cy, z - fz * .2, yaw, BW + .5, BH + .5, .3), '#2a2d33');                     // the frame and back
        add('box', M4.TRS(x - fx * .2, cy + BH / 2 + .45, z - fz * .2, yaw, BW + .3, .18, .9), '#3a3f4a');           // a little lamp rail on top
        for (const o of [-BW * .3, 0, BW * .3]) addTo(glow, 'box', M4.TRS(x + fz * o + fx * .3, cy + BH / 2 + .38, z - fx * o + fz * .3, yaw, .7, .14, .3), '#fff3c8');
        this.adBoards.push({ m: M4.chain(M4.T(x - fx * .03, cy, z - fz * .03), M4.RY(yaw), M4.S(BW, BH, 1)), ad: (k * 5 + i) % Ads.count });
        last = i; k++;
      }
    }
    // ---- themed set pieces
    this.balloons = []; this.mills = this.mills || [];
    if (TK === 'sky') for (let k = 0; k < 11; k++) { // hot-air balloons drifting about
      const i = Math.floor(hash2(k, 91) * N), p = S[i], sg = hash2(k, 92) < .5 ? -1 : 1, off = p.E + 50 + hash2(k, 93) * 120;
      this.balloons.push({ x: p.x + p.tz * sg * off, y: p.y + 20 + hash2(k, 94) * 60, z: p.z - p.tx * sg * off, c: [['#e8323f', '#ffd23a'], ['#2f8cff', '#ffffff'], ['#3ddc84', '#ffd23a'], ['#b665ff', '#ff8a1f'], ['#ff5fa2', '#33e6ff']][k % 5], ph: k * 1.7 });
    }
    if (TK === 'snow') for (let k = 0; k < 18; k++) { // giant ice crystals hanging in the air
      const i = Math.floor(hash2(k, 95) * N), p = S[i], sg = hash2(k, 96) < .5 ? -1 : 1, off = p.E + 25 + hash2(k, 97) * 70, x = p.x + p.tz * sg * off, z = p.z - p.tx * sg * off, y = p.y - 10 + hash2(k, 98) * 40, sz = 3 + hash2(k, 99) * 6;
      if (nearRail(x, z, 20)) continue;
      const M = M4.chain(M4.T(x, y, z), M4.RY(k), M4.RZ((hash2(k, 100) - .5) * .8));
      addTo(glow, 'cone', M4.mul(M, M4.TRS(0, sz * 1.2, 0, 0, sz, sz * 2.4, sz)), k % 2 ? '#bff3ff' : '#9fe6ff');
      addTo(glow, 'cone', M4.mul(M, M4.chain(M4.T(0, -sz * .9, 0), M4.RX(Math.PI), M4.S(sz, sz * 1.8, sz))), '#d9f8ff');
    }
    if (TK === 'rail' && T.trains.length) { // a water tower by the line
      const tr = T.trains[0], p = S[tr.i + 30] || S[tr.i], [x, y, z] = edge(p, -(p.E + 14));
      for (const [ox, oz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) add('box', M4.TRS(x + ox, (y + 14 + deep) / 2, z + oz, 0, .8, y + 14 - deep, .8), '#5a4632');
      add('cyl', M4.TRS(x, y + 19, z, 0, 9, 10, 9), '#7a5232'); for (const hh of [15, 19, 23]) add('cyl', M4.TRS(x, y + hh, z, 0, 9.3, .5, 9.3), '#3a3f4a');
      add('cone', M4.TRS(x, y + 26, z, 0, 10, 4, 10), '#3a3f4a'); add('box', M4.TRS(x + 5, y + 16, z, 0, 4, .6, .6), '#3a3f4a');
    }
    // ---- Thunder Falls (The Big Drop): water curtains across the ledge, a mega waterfall past the cave, a summit and a lake
    this.curtains = [];
    for (let i = 1; i < N; i++) if (S[i].ledge && !S[i - 1].ledge) {
      let e = i; while (e + 1 < N && S[e + 1].ledge) e++;
      for (const f of [.33, .7]) {
        const c = S[Math.round(i + (e - i) * f)], side = c.ledge, top = c.y + 38, ox = -c.tz * side, oz = c.tx * side, wide = c.E * 2 + 8;
        const [mx, my, mz] = edge(c, 0), [lx, ly, lz] = edge(c, side * (c.E + 2));
        // the overhang the water spills off, with the stream running out along it
        add('box', M4.TRS(lx + ox * 4, top + 2, lz + oz * 4, c.ang, 14, 5, 12), CLIFF[1]); addTo(wat, 'box', M4.TRS(lx + ox * 3, top + 4.6, lz + oz * 3, c.ang, 10, .4, 6), '#2a86c0');
        add('lowsphere', M4.TRS(lx + ox * 9, top - .5, lz + oz * 9, i, 4, 3, 6), CLIFF[3]);
        addTo(veil, 'box', M4.TRS(mx, (top + 4 + deep) / 2, mz, c.ang, wide, top + 4 - deep, 4.5), '#a9e2ff');
        for (const o of [-.3, 0, .3]) addTo(veil, 'box', M4.TRS(mx + c.tz * o * wide, (top + deep) / 2, mz - c.tx * o * wide, c.ang, 2.2, top - deep, 4.7), '#ffffff');
        for (let k = 0; k < 3; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(mx - ox * (8 + k * 8), my - 4 - k * 12, mz - oz * (8 + k * 8), k, 10 + k * 4, 4, 8), '#ffffff');
        this.curtains.push({ x: mx, y: my, z: mz, tx: c.tx, tz: c.tz, side, E: c.E });
        this.falls.push({ x: mx, y: top + 4, z: mz, yaw: c.ang, w: wide * .9, drop: top + 4 - deep, big: true });
      }
    }
    if (TK === 'falls') {
      // the mega waterfall pouring past the cave's open side
      let c0 = S.findIndex(q => q.tunnel === 3), c1 = c0; while (c1 + 1 < N && S[c1 + 1].tunnel === 3) c1++;
      if (c0 >= 0) for (let i = c0 - 6; i <= c1 + 6; i += 3) {
        const p = S[i], [x, y, z] = edge(p, p.E + 8), top = y + 75;
        addTo(veil, 'box', M4.TRS(x, (top + deep) / 2, z, p.ang, 7, top - deep, 6.4), (i / 3 | 0) % 2 ? '#a9e2ff' : '#bfe9ff');
        if (i % 6 === 0) { addTo(veil, 'box', M4.TRS(x + p.tz * .5, (top + deep) / 2, z - p.tx * .5, p.ang, 2, top - deep, 6.6), '#ffffff'); this.falls.push({ x: x + p.tz * 3.4, y: top, z: z - p.tx * 3.4, yaw: p.ang + Math.PI / 2, w: 6, drop: top - deep, big: true }); }
        for (let k = 0, yy = top + 25; yy > deep + 10; k++, yy -= 16) add('box', M4.TRS(x + p.tz * 22, yy - 8, z - p.tx * 22, p.ang, 26, 16.2, 6.4), CLIFF[(k + (i >> 2)) % CLIFF.length]);   // the cliff the falls come off, beyond
        add('box', M4.TRS(x - p.tz * (p.E + 6), y + 14, z + p.tx * (p.E + 6), p.ang, 4 * p.E, 6, 6.4), CLIFF[(i >> 3) % CLIFF.length]);   // rock over the cave
        if (i % 9 === 0) GL.addPrim(cl, 'lowsphere', M4.TRS(x + p.tz * 4, y - 2, z - p.tx * 4, i, 14, 5, 10), '#ffffff');
      }
      for (const [ie, dir] of [[c0, -1], [c1, 1]]) if (ie >= 0) { // rough rock portals at each end of the cave
        const p = S[ie];
        for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI, [x, y, z] = edge(p, -Math.cos(a) * (p.E + 3)); add('lowsphere', M4.TRS(x + p.tx * dir, y + Math.sin(a) * 11 + 1, z + p.tz * dir, k, 3.4, 3, 3.4), CLIFF[k % CLIFF.length]); }
      }
      { // the summit: the start sits on a snowy peak, with prayer flags and a cairn
        const p = S[2], [x, y, z] = edge(p, 0);
        const Hm = y - 4 - deep;   // a mountain peak right under the start, its slopes spreading down into the haze, snow on top
        add('cone', M4.TRS(x, (y - 4 + deep) / 2, z, .3, 150, Hm, 140), ROCKS[0]);
        add('cone', M4.TRS(x, y - 4 - 45 / 2 + .5, z, .3, 150 * 45 / Hm + 1, 45, 140 * 45 / Hm + 1), '#f4f8fc');
        for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + .4, r = 60 + hash2(k, 1) * 30, h2 = 60 + hash2(k, 2) * 50; add('cone', M4.TRS(x + Math.cos(a) * r, y - 30 - h2 / 2, z + Math.sin(a) * r, k, 40, h2, 36), ROCKS[k % 4]); add('cone', M4.TRS(x + Math.cos(a) * r, y - 30 - 9, z + Math.sin(a) * r, k, 40 * 18 / h2 + .5, 18, 36 * 18 / h2 + .5), '#f4f8fc'); }
        const [px, py, pz] = edge(S[0], -(S[0].E + 30)), pk = py + 60;   // a taller peak behind
        add('cone', M4.TRS(px - S[0].tx * 40, (pk + deep) / 2, pz - S[0].tz * 40, .4, 70, pk - deep, 66), ROCKS[1]); add('cone', M4.TRS(px - S[0].tx * 40, pk - 12, pz - S[0].tz * 40, .4, 25, 26, 24), '#f7fbff');
        const [c1x, c1y, c1z] = edge(S[6], -(S[6].E + 2.5)), [c2x, , c2z] = edge(S[6], S[6].E + 2.5);
        for (let k = 0; k < 4; k++) add('box', M4.TRS(c1x, c1y + .4 + k * .7, c1z, k, 1.6 - k * .3, .7, 1.4 - k * .3), ROCKS[k % 4]);
        add('cyl', M4.TRS(c1x, c1y + 4, c1z, 0, .15, 8, .15), '#7a5232'); add('cyl', M4.TRS(c2x, c1y + 4, c2z, 0, .15, 8, .15), '#7a5232');
        for (let k = 0; k < 14; k++) { const u = (k + .5) / 14, fx = c1x + (c2x - c1x) * u, fz = c1z + (c2z - c1z) * u, sag = Math.sin(u * Math.PI) * 1.6;
          add('box', M4.TRS(fx, c1y + 7.2 - sag, fz, S[6].ang + Math.PI / 2, 1, 1.1, .05), ['#2f8cff', '#ffffff', '#e8323f', '#3ddc84', '#ffd23a'][k % 5]); }
      }
      { // the lake at the bottom, beside the finish
        const p = S[N - 12], [x, y, z] = edge(p, p.E + 46);
        add('cyl', M4.TRS(x, y - 12, z, 0, 96, 22, 84), ROCKS[0]); add('cone', M4.chain(M4.T(x, y - 40, z), M4.RX(Math.PI), M4.S(96, 60, 84)), ROCKS[2]);
        add('cyl', M4.TRS(x, y - .9, z, 0, 90, .4, 78), th.grass[0]);
        add('cyl', M4.TRS(x, y - .6, z, 0, 74, .5, 62), '#2f9ad8'); addTo(glow, 'cyl', M4.TRS(x, y - .5, z, 0, 50, .3, 40), '#7fd3ff');
        for (let k = 0; k < 16; k++) { const a = hash2(k, 7) * 6.28, r = 20 + hash2(k, 8) * 14; add('cyl', M4.TRS(x + Math.cos(a) * r, y - .25, z + Math.sin(a) * r, 0, 2.4, .1, 2.4), '#3f9a3c'); if (k % 4 === 0) add('sphere', M4.TRS(x + Math.cos(a) * r, y + .1, z + Math.sin(a) * r, 0, .5, .3, .5), '#ff8ec7'); }
        for (let k = 0; k < 22; k++) { const a = k / 22 * 6.28; add('lowsphere', M4.TRS(x + Math.cos(a) * 37, y - .3, z + Math.sin(a) * 31, k, 3, 1.6, 3), ROCKS[k % 4]); }
        for (let k = 0; k < 9; k++) { const a = hash2(k, 40) * 6.28, r = 40 + hash2(k, 41) * 6; tree(d, x + Math.cos(a) * r, y - .7, z + Math.sin(a) * r, 1.3 + hash2(k, 42) * .6, (th.trees || ['round'])[k % 3], k); }
        for (let k = 0; k < 5; k++) { const a = hash2(k, 50) * 6.28, r = 12 + hash2(k, 51) * 18; add('lowsphere', M4.TRS(x + Math.cos(a) * r, y - .2, z + Math.sin(a) * r, a, .7, .45, .9), '#ffffff'); add('sphere', M4.TRS(x + Math.cos(a) * r + Math.cos(a + 1.57) * .7, y + .35, z + Math.sin(a) * r + Math.sin(a + 1.57) * .7, 0, .3, .3, .3), '#ffffff'); }   // ducks
      }
    }
    if (TK === 'falls' && T.jumps.length) { // The Big Drop's showpiece: a huge layered cliff beside the biggest drop, a mega waterfall down it and a rainbow over the landing
      const J = T.jumps.reduce((a, b) => b.drop > a.drop ? b : a), lip = S.findIndex(q => q.s >= J.s), land = Math.min(N - 1, lip + Math.round((GAP + 14 + J.drop * .4) / 2));
      let sg = 1; { const p = S[lip], [ax, , az] = edge(p, (p.E + 60)), [bx, , bz] = edge(p, -(p.E + 60)), ia = T.info(ax, az), ib = T.info(bx, bz); if (ia && ia.al < ia.p.E + 20 && !(ib && ib.al < ib.p.E + 20)) sg = -1; }
      const top = S[lip].y + 46, STRATA = ['#8a6a4a', '#7b5a3c', '#9a7a5a', '#6e6156', '#857563', '#5c544e'];
      for (let i = Math.max(0, lip - 50); i <= Math.min(N - 1, land + 50); i += 6) {
        const p = S[i], [x0, , z0] = edge(p, sg * (p.E + 34)), ang = p.ang;
        for (let k = 0, yy = top; yy > deep + 20; k++, yy -= 22) add('box', M4.TRS(x0, yy - 11, z0, ang, 48 - (k % 3) * 3 + hash2(i, k) * 4, 22.4, 13), STRATA[(k + (i >> 3)) % STRATA.length]);
        for (let k = 0; k < 3; k++) add('box', M4.TRS(x0 - p.tz * sg * 24, top - 25 - k * 50 - hash2(i, k) * 20, z0 + p.tx * sg * 24, p.ang, 6, 2.2, 12), STRATA[(k + i + 2) % STRATA.length]);   // ledges
        add('box', M4.TRS(x0, top + .6, z0, ang, 50, 1.4, 13.2), th.grass[(i >> 1) % 2]);
        for (let k = 0; k < 3; k++) { const lat2 = sg * (p.E + 18 + hash2(i, k + 20) * 32); const [tx, , tz] = edge(p, lat2); tree(d, tx + p.tx * (hash2(k, i) - .5) * 10, top + 1, tz + p.tz * (hash2(k, i) - .5) * 10, 1.1 + hash2(i, k) * .8, (th.trees || ['round'])[k % 3], i + k); }
      }
      // the mega waterfall: a river across the cliff top pouring over the face beside the drop, all the way down into the clouds
      const wp = S[lip], [fx, , fz] = edge(wp, sg * (wp.E + 9.4)), ox = -wp.tz * sg, oz = wp.tx * sg, yaw = Math.atan2(ox, oz), drop = top - deep - 20, W2 = 22;
      { const [rx, , rz] = edge(wp, sg * (wp.E + 57)); span(wat, [rx, top + 1.4, rz], [fx, top + 1.4, fz], 0, .3, W2, '#2a86c0'); }
      addTo(veil, 'box', M4.TRS(fx, top - drop / 2, fz, yaw, W2, drop, 1), '#a9e2ff');
      for (const [o, w3] of [[-6, 3], [0, 5], [6.5, 3.5]]) addTo(veil, 'box', M4.TRS(fx + wp.tx * o + ox * .4, top - drop / 2, fz + wp.tz * o + oz * .4, yaw, w3, drop, 1), '#ffffff');
      for (let k = 0; k < 6; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(fx + ox * (6 + k * 2) + wp.tx * (hash2(k, 5) - .5) * 30, top - 40 - k * 45, fz + oz * (6 + k * 2) + wp.tz * (hash2(k, 5) - .5) * 30, k, 26 + k * 4, 9, 22 + k * 3), '#ffffff');
      this.falls.push({ x: fx + ox * .8, y: top, z: fz + oz * .8, yaw, w: W2, drop, big: true });
      // a rainbow arching over the road where you land
      const rp = S[land], Rr = rp.E + 26, cy = rp.y - 16;
      ['#ff3b3b', '#ff8a1f', '#ffe23a', '#46d96a', '#2f8cff', '#4b4bd8', '#a259ff'].forEach((c, b) => {
        const rr = Rr - b * 1.7, n = 40;
        for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, P0 = edge(rp, -Math.cos(a0) * rr), P1 = edge(rp, -Math.cos(a1) * rr); P0[1] = cy + Math.sin(a0) * rr; P1[1] = cy + Math.sin(a1) * rr; span(veil, P0, P1, 0, 1.75, .6, c); }
      });
    }
    for (let i = 0; i < (TK === 'moon' || TK === 'sat' || TK === 'aurora' || TK === 'deep' ? 0 : 40); i++) { // puffy clouds at track height (none on the Moon), drifting between the islands
      const x = cx + (hash2(i, 61) - .5) * R * 2.6, z = cz + (hash2(i, 62) - .5) * R * 2.6, y = T.midY - 10 + hash2(i, 63) * 60, s2 = 8 + hash2(i, 64) * 14;
      const inf = T.info(x, z); if ((inf && inf.al < inf.p.E + 30) || nearRail(x, z, 30)) continue;
      for (let k = 0; k < 4; k++) GL.addPrim(cl, 'lowsphere', M4.TRS(x + (k - 1.5) * s2 * .6, y + (k % 2 ? s2 * .18 : 0), z + hash2(i, k + 3) * 5, 0, s2 * (1.1 + hash2(i, k) * .4), s2 * .55, s2 * .9), TK === 'haunt' ? '#4a4458' : '#ffffff');
    }
    this.meshes.decor = GL.uploadTiles(d);   // in tiles, so what's off screen is skipped
    this.meshes.wat = GL.upload(wat); this.meshes.sea = GL.upload(sea);
    this.meshes.glow = GL.upload(glow);
    this.meshes.glass = GL.upload(glass);
    this.meshes.roof = GL.upload(roof);
    this.meshes.spinDecor = spinDecor.map(x => GL.upload(x));
    this.meshes.tube = tube.map(x => GL.upload(x));
    this.meshes.clouds = GL.upload(cl);
    this.meshes.veil = GL.upload(veil);
  }

  // trains, crossing lights and barriers, pinball bumpers and flippers, gorge fans and their air
  drawFeatures(t) {
    const T = this.track;
    T.trains.forEach((tr, k) => { // crossing lights and barrier arms that swing down and bounce as they land
      const warn = this.trainWarn(k, t), down = this.barrierDown(k, t), yaw = Math.atan2(tr.dx, tr.dz), blink = (t * 3 | 0) % 2;
      for (const sg of [-1, 1]) for (const sa of [-1, 1]) {
        const r = sg * (tr.E0 - .8), x = tr.x + tr.dx * r + tr.tx * sa * 4.2, z = tr.z + tr.dz * r + tr.tz * sa * 4.2;
        for (const o of [-.35, .35]) GL.draw('sphere', M4.TRS(x + tr.dx * o, tr.y + 3.2, z + tr.dz * o, 0, .32, .32, .32), warn && (blink ^ (o > 0)) ? '#ff2a2a' : '#4a1515', 1, warn && (blink ^ (o > 0)) ? 1 : 0, 0);
        const lift = 1.4 * (1 - down), L = tr.E0 - .8;
        const A = M4.chain(M4.T(x, tr.y + 1.1, z), M4.RY(yaw + (sg > 0 ? Math.PI : 0)), M4.RX(-lift));
        GL.draw('box', M4.mul(A, M4.TRS(0, 0, -.8, 0, .5, .5, 1.6)), '#2a2d33', 1, 0, 4);   // counterweight
        for (let j = 0; j < 8; j++) GL.draw('box', M4.mul(A, M4.TRS(0, 0, (j + .5) * L / 8, 0, .45, .45, L / 8 + .01)), j % 2 ? '#ffffff' : '#e8323f', 1, .1, 4);
        for (const f of [.4, .75]) GL.draw('sphere', M4.mul(A, M4.TRS(0, .35, L * f, 0, .26, .26, .26)), warn && (blink ^ (f > .5)) ? '#ff2a2a' : '#4a1515', 1, warn && (blink ^ (f > .5)) ? 1 : 0, 0);
      }
    });
    const RL = T.rail;
    if (RL) for (let j = 0; j < RL.n; j++) { // three trains: a locomotive and three coaches each, following the loop's bends and climbs
      const h = this.trainHead(j, t), livery = [['#e8323f', '#ffd23a'], ['#2f8cff', '#f4f4f4'], ['#3ddc84', '#2a2d33']][j];
      for (let c = 0; c < 4; c++) {
        const q = RL.at(h - 5.2 - c * 10.3), yaw = Math.atan2(q.dx, q.dz), pit = Math.atan2(q.dy, Math.hypot(q.dx, q.dz));
        const M = M4.chain(M4.T(q.x, q.y, q.z), M4.RY(yaw), M4.RX(-pit));
        const D = (n, m, col, e = 0) => GL.draw(n, M4.mul(M, m), col, 1, e, c ? 4 : GL.MAT.CAR);
        if (c === 0) {
          D('box', M4.TRS(0, 2.3, -.5, 0, 3.2, 3.2, 8.4), livery[0]); D('box', M4.TRS(0, 2.3, 3.9, 0, 3.2, 2.2, 1.4), livery[0]);
          D('box', M4.TRS(0, 3.1, 3.2, 0, 3.0, 1, .2), '#1b2230'); D('box', M4.TRS(0, 1.3, -.5, 0, 3.3, .4, 8.5), livery[1]);
          D('box', M4.TRS(0, 4.1, -2, 0, 1.2, .8, 1.2), '#2a2d33');
          D('cyl', M4.chain(M4.T(0, 1.5, 4.7), M4.RX(Math.PI / 2), M4.S(2.6, .4, 2)), '#2a2d33'); for (const sx of [-.9, .9]) D('sphere', M4.TRS(sx, 2.2, 4.65, 0, .5, .5, .2), '#fff8d6', 1);
        } else {
          D('box', M4.TRS(0, 2.4, 0, 0, 3.1, 3.4, 9.3), c % 2 ? livery[0] : livery[1]); D('box', M4.TRS(0, 4.15, 0, 0, 2.8, .2, 9), '#c9d0db');
          for (let w = -3; w <= 3; w++) D('box', M4.TRS(0, 2.9, w * 1.25, 0, 3.15, .9, .8), '#1b2230');
        }
        for (const wz of [-3, 3]) for (const sx of [-1.2, 1.2]) D('cyl', M4.chain(M4.T(sx, .55, wz), M4.RZ(Math.PI / 2), M4.S(1, .3, 1)), '#2a2d33');
      }
    }
    for (const sh of this.shunters || []) { // the shunters: a yellow loco pushing two container wagons, and the signals either side of the road
      const st = this.shuntAt(sh, t), cx = sh.x + sh.ax * st.off, cz = sh.z + sh.az * st.off, yaw = Math.atan2(sh.ax, sh.az);
      const M = M4.chain(M4.T(cx, sh.y, cz), M4.RY(yaw));
      const D = (m, col, e = 0, mat = 4) => GL.draw('box', M4.mul(M, m), col, 1, e, mat);
      D(M4.TRS(0, 2.3, 10.4, 0, 3, 2.6, 8.6), '#ffc21f', 0, GL.MAT.CAR); D(M4.TRS(0, 3.9, 12.8, 0, 3, 1.6, 3.6), '#ffc21f', 0, GL.MAT.CAR);
      D(M4.TRS(0, 4.1, 12.8, 0, 3.05, .8, 3.65), '#1b2230'); D(M4.TRS(0, 1.2, 10.4, 0, 3.1, .5, 8.8), '#2a2d33');
      for (let k = -3; k <= 3; k++) D(M4.TRS(0, 2.3, 10.4 + k * 1.2, 0, 3.05, .35, .5), k % 2 ? '#1b1d22' : '#ffc21f');
      GL.draw('sphere', M4.mul(M, M4.TRS(0, 5, 12.8, 0, .35, .35, .35)), '#ff8a1f', 1, (t * 3 | 0) % 2 ? 1 : .1, 0, false);   // the beacon
      for (const w of [0, -10.6]) { const cc = ['#c4302b', '#2f6bd1', '#3d9a4a', '#e8a21f', '#7a3fb6'][(sh.k + (w ? 1 : 0)) % 5]; D(M4.TRS(0, 1.1, w, 0, 2.8, .5, 10), '#3a3f4a'); D(M4.TRS(0, 2.75, w, 0, 2.6, 2.6, 9.4), cc);
        for (let r = -4; r <= 4; r++) D(M4.TRS(0, 2.75, w + r * 1.05, 0, 2.7, 2.5, .12), shade(cc, .75)); }
      for (const wz of [13, 8, 3, -2, -8, -13]) for (const sx of [-1.15, 1.15]) GL.draw('cyl', M4.mul(M, M4.chain(M4.T(sx, .5, wz), M4.RZ(Math.PI / 2), M4.S(.9, .3, .9))), '#2a2d33', 1, 0, 4);
      const coming = Math.abs(st.off) < sh.A - 2 || (st.v === 0 && false);
      for (const sg of [-1, 1]) { // signal posts at the road's edges
        const x = sh.x + sh.ax * sg * (sh.E + .2) + Math.sin(sh.ang) * 2.4, z = sh.z + sh.az * sg * (sh.E + .2) + Math.cos(sh.ang) * 2.4;
        GL.draw('cyl', M4.TRS(x, sh.y + 2, z, 0, .2, 4, .2), '#3a3f4a', 1, 0, 4);
        GL.draw('sphere', M4.TRS(x, sh.y + 4.2, z, 0, .4, .4, .4), coming ? '#ff2a2a' : '#3ddc84', 1, 1, 0, false);
      }
    }
    for (const cr of this.cranes || []) { // the gantry crane's trolley drifts back and forth with a container hanging off it
      const u = Math.sin(t * .25) * cr.W * .8, x = cr.x + cr.tz * u, z = cr.z - cr.tx * u, sway = Math.sin(t * 1.3) * .5;
      GL.draw('box', M4.TRS(x, cr.y + 1.6, z, cr.ang, 4, 2, 20), '#3a3f4a', 1, 0, 4);
      for (const o of [-1.2, 1.2]) GL.draw('box', M4.TRS(x + cr.tx * o + cr.tz * sway * .5, cr.y - 4, z + cr.tz * o - cr.tx * sway * .5, cr.ang, .08, 10, .08), '#1b1d22', 1, 0, 0, false);
      GL.draw('box', M4.TRS(x + cr.tz * sway, cr.y - 10, z - cr.tx * sway, cr.ang + Math.PI / 2, 8, 2.6, 2.5), '#2f6bd1', 1, 0, 4);
    }
    if (this.shortcutSign) { // the shortcut sign's chevrons chase towards the planks
      const sgn = this.shortcutSign, n = 4;
      for (let k = 0; k < n; k++) { const on = ((t * 4 | 0) % n) === k, o = (k - 1.5) * .7 * sgn.sg;
        GL.draw('box', M4.chain(M4.T(sgn.x - Math.sin(sgn.ang) * .2 + Math.cos(sgn.ang) * o, sgn.y, sgn.z - Math.cos(sgn.ang) * .2 - Math.sin(sgn.ang) * o), M4.RY(sgn.ang), M4.RZ(sgn.sg * .6), M4.S(.12, .9, .12)), on ? '#33e6ff' : '#1d4a55', 1, on ? 1 : .2, 0, false);
        GL.draw('box', M4.chain(M4.T(sgn.x - Math.sin(sgn.ang) * .2 + Math.cos(sgn.ang) * o, sgn.y, sgn.z - Math.cos(sgn.ang) * .2 - Math.sin(sgn.ang) * o), M4.RY(sgn.ang), M4.RZ(-sgn.sg * .6), M4.S(.12, .9, .12)), on ? '#33e6ff' : '#1d4a55', 1, on ? 1 : .2, 0, false); }
    }
    for (const f of this.falls || []) { // foam sliding down the waterfalls
      const n = f.big ? 10 : 4, sp = f.big ? 26 : 18;
      for (let k = 0; k < n; k++) {
        const u = ((t * sp + k * f.drop / n + (f.big ? 0 : f.x)) % f.drop + f.drop) % f.drop, o = (hash2(k, 3) - .5) * f.w * .7;
        GL.draw('box', M4.chain(M4.T(f.x + Math.cos(f.yaw) * o, f.y - u, f.z - Math.sin(f.yaw) * o), M4.RY(f.yaw), M4.S(f.w * (.25 + hash2(k, 4) * .3), f.big ? 9 : 4, .6)), '#ffffff', .55, .9, 0, false);
      }
    }
    for (const b of this.balloons || []) { // hot-air balloons, bobbing and slowly turning
      const y = b.y + Math.sin(t * .35 + b.ph) * 3, x = b.x + Math.sin(t * .05 + b.ph) * 8, z = b.z + Math.cos(t * .04 + b.ph) * 8, M = M4.chain(M4.T(x, y, z), M4.RY(t * .1 + b.ph));
      GL.draw('sphere', M4.mul(M, M4.S(6, 7, 6)), b.c[0], 1, .05, 4);
      for (const hh of [-2.2, 0, 2.2]) GL.draw('cyl', M4.mul(M, M4.TRS(0, hh, 0, 0, Math.sqrt(1 - (hh / 7) ** 2) * 6.08 * 2, .9, Math.sqrt(1 - (hh / 7) ** 2) * 6.08 * 2)), b.c[1], 1, .05, 4);
      GL.draw('cone', M4.mul(M, M4.chain(M4.T(0, -7.3, 0), M4.RX(Math.PI), M4.S(4.6, 3, 4.6))), b.c[0], 1, .05, 4);
      GL.draw('box', M4.mul(M, M4.TRS(0, -11.5, 0, 0, 2, 1.6, 2)), '#7a5232', 1, 0, 4);
      for (const [ox, oz] of [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]]) GL.draw('box', M4.mul(M, M4.TRS(ox, -9.6, oz, 0, .08, 2.6, .08)), '#2a2d33', 1, 0, 0, false);
      GL.draw('sphere', M4.mul(M, M4.TRS(0, -10.2, 0, 0, .5, .8, .5)), '#ffb21f', 1, .6 + .4 * Math.sin(t * 9 + b.ph), 0, false);   // the burner
    }
    for (const w of this.mills || []) { // big wind turbines turning out on the islands
      const M = M4.chain(M4.T(w.x + Math.sin(w.yaw) * w.off, w.y, w.z + Math.cos(w.yaw) * w.off), M4.RY(w.yaw), M4.RZ(t * w.w));
      for (let k = 0; k < 3; k++) GL.draw('box', M4.mul(M, M4.chain(M4.RZ(k * 2.094), M4.T(0, w.r / 2, 0), M4.S(w.r * .1, w.r, w.r * .03))), '#ffffff', 1, .05, 4);
      GL.draw('sphere', M4.mul(M, M4.S(w.r * .07, w.r * .07, w.r * .07)), '#e8edf5', 1, 0, 4, false);
    }
    if (this.clocks && this.clocks.length) { // the station clock shows the real time
      const dte = new Date(), mi = dte.getMinutes() + dte.getSeconds() / 60, hr = (dte.getHours() % 12) + mi / 60;
      for (const c of this.clocks) {
        const M = M4.chain(M4.T(c.x + Math.sin(c.a) * .2, c.y, c.z + Math.cos(c.a) * .2), M4.RY(c.a));
        GL.draw('box', M4.mul(M, M4.chain(M4.RZ(-hr / 12 * Math.PI * 2), M4.T(0, .8, 0), M4.S(.3, 1.6, .1))), '#1b1d22', 1, 0, 4, false);
        GL.draw('box', M4.mul(M, M4.chain(M4.RZ(-mi / 60 * Math.PI * 2), M4.T(0, 1.2, 0), M4.S(.2, 2.4, .1))), '#1b1d22', 1, 0, 4, false);
      }
    }
    for (const b of this.boards || []) for (const sd of [-1, 1]) for (let r = 0; r < 3; r++) { // departure boards: rows of amber letters ticking over
      const M = M4.chain(M4.T(b.x - b.tx * sd * .22, b.y + .7 - r * .7, b.z - b.tz * sd * .22), M4.RY(b.ang));
      for (let c = 0; c < 9; c++) { if (hash2(c + r * 9, (t * .5 | 0) + r) < .25) continue; GL.draw('box', M4.mul(M, M4.TRS(0, 0, (c - 4) * .58, 0, .05, .4, .42)), r === 0 && (t * 2 | 0) % 2 ? '#ffffff' : '#ffb21f', 1, 1, 0, false); }
    }
    const now = gameClock(), fdt = Math.min(.1, Math.max(0, t - (this.lastFT ?? t))); this.lastFT = t;
    for (const ch of this.chains || []) if (ch) for (const b of ch) { // the giant bridge bumpers: squash, flash and ripple when you land on them
      const hit = Math.max(0, 1 - (now - b.hitT) * 3), sq = 1 - hit * .45, pulse = .4 + .3 * Math.sin(t * 5 + b.k * 2);
      GL.draw('cyl', M4.TRS(b.x, b.y - .8, b.z, 0, b.r * 2.1, 1.2, b.r * 2.1), '#f4f4f4', 1, .1, 4);                          // skirt
      GL.draw('cyl', M4.TRS(b.x, b.y - .1 * sq, b.z, 0, b.r * 1.9, 1.3 * sq, b.r * 1.9), hit > .1 ? '#ffffff' : ['#ff3ccf', '#33e6ff', '#ffd23a'][b.k], 1, pulse + hit, GL.MAT.CAR);
      GL.draw('cyl', M4.TRS(b.x, b.y + .75 * sq, b.z, 0, b.r * 1.5, .5, b.r * 1.5), '#2a1f4a', 1, 0, GL.MAT.CAR);           // cap
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + t; GL.draw('box', M4.chain(M4.T(b.x, b.y + 1.05 * sq, b.z), M4.RY(a), M4.T(0, 0, b.r * .45), M4.S(.6, .12, b.r * .7)), '#ffd23a', 1, .8 + hit, 0, false); }   // star on top
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; GL.draw('sphere', M4.TRS(b.x + Math.cos(a) * b.r * .98, b.y + .2, b.z + Math.sin(a) * b.r * .98, 0, .35, .35, .35), (k + (t * 8 | 0)) % 3 === 0 || hit > .1 ? '#ffffff' : '#ff3ccf', 1, 1, 0, false); }
      if (hit > 0) { const rr = b.r * (1 + (1 - hit) * 2.2); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; GL.draw('box', M4.TRS(b.x + Math.cos(a) * rr, b.y + .5, b.z + Math.sin(a) * rr, -a, .5, .25, rr * .4), '#ffffff', hit, 1, 0, false); } }
    }
    for (const B of this.steel || []) { // giant steel balls
      const q = this.ballAt(B, t), M = M4.chain(M4.T(q.x, q.y, q.z), M4.RY(q.ang), M4.RX(q.roll));
      GL.draw('sphere', M4.mul(M, M4.S(B.r, B.r, B.r)), '#f2f5fa', 1, .28, GL.MAT.CAR);
      GL.draw('cyl', M4.mul(M, M4.S(B.r * 1.01, .25, B.r * 1.01)), '#9aa3b2', 1, 0, GL.MAT.CAR, false);    // a band so you can see it roll
    }
    for (const sp of this.spinners || []) { // spinner gates
      sp.a += sp.wv * fdt; sp.wv = Math.max(1.5, sp.wv * Math.exp(-fdt * .7));
      const M = M4.chain(M4.T(sp.x, sp.y, sp.z), M4.RY(sp.ang));
      GL.draw('box', M4.mul(M, M4.S(sp.w * 2, .35, .35)), '#c9d0db', 1, 0, 4);
      const P = M4.mul(M, M4.chain(M4.RX(sp.a), M4.T(0, -1.7, 0)));
      GL.draw('box', M4.mul(P, M4.S(sp.w * 1.6, 3, .2)), '#2a1f4a', 1, 0, GL.MAT.CAR);
      for (const sy of [-1.35, 1.35]) GL.draw('box', M4.mul(P, M4.TRS(0, sy, 0, 0, sp.w * 1.6, .3, .26)), '#ffd23a', 1, .9, 0, false);
      for (let k = -2; k <= 2; k++) GL.draw('box', M4.mul(P, M4.TRS(k * sp.w * .3, 0, 0, 0, .5, 2, .26)), k % 2 ? '#33e6ff' : '#ff3ccf', 1, .9, 0, false);
    }
    const pat = (t / 4 | 0) % 4;
    for (const bb of this.backboxes || []) { // the backbox light shows
      const fx0 = -bb.tx, fz0 = -bb.tz; // face back up the road
      for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
        const u = c - 3.5, v = r - 2.5, d = Math.hypot(u, v * 1.2);
        const on = pat === 0 ? Math.sin(d * 1.3 - t * 6) > .2 : pat === 1 ? ((c + r + (t * 8 | 0)) % 4 === 0) : pat === 2 ? ((c + r) % 2 === ((t * 3 | 0) % 2)) : ((r * 7 + c * 3 + (t * 10 | 0)) % 11 < 3);
        const x = bb.x + bb.tz * u * 1.8 + fx0 * 1.2, y = bb.y + v * 2.4, z = bb.z - bb.tx * u * 1.8 + fz0 * 1.2;
        GL.draw('box', M4.TRS(x, y, z, bb.yaw, 1.4, 1.9, .3), on ? ['#ff3ccf', '#33e6ff', '#ffd23a', '#3ddc84'][(r + bb.n) % 4] : '#2a1f4a', 1, on ? 1 : 0, 0, false);
      }
    }
    for (const tb of this.tables || []) for (let k = 0; k < 6; k++) { // arrow lights chasing down the middle of each table
      const q = this.track.S[Math.round(tb.a + (tb.end - tb.a) * (.12 + k * .14))], on = ((t * 5 | 0) - k) % 6 === 0 || ((t * 5 | 0) - k - 1) % 6 === 0;
      for (const sg of [-1, 1]) GL.draw('box', M4.chain(M4.T(q.x + q.tz * sg * .9, q.y + .06, q.z - q.tx * sg * .9), M4.RY(q.ang - sg * .7), M4.S(.7, .06, 3)), on ? '#ffd23a' : '#4a2a6a', 1, on ? 1 : .2, 0, false);
    }
    if (this.liftDraw) { const Lt = this.track.lift, { P, hl, topY } = this.liftDraw;
      for (let k = 0; k < 2; k++) { const c = this.track.cage(k, t), sl = k ? 1 : -1, cx = sl * Lt.w / 2, B = M4.chain(M4.T(...P(0, cx, c.y)), M4.RY(Lt.ang)), D = (m, col, e = 0) => GL.draw('box', M4.mul(B, m), col, 1, e, 4);
        D(M4.TRS(0, -.35, 0, 0, Lt.w - .6, .7, Lt.len), '#5a6270'); D(M4.TRS(0, .02, 0, 0, Lt.w - .8, .06, Lt.len - .4), '#3a3f49');
        for (const e of [-1, 1]) D(M4.TRS(0, .05, e * (Lt.len / 2 - .3), 0, Lt.w - .6, .08, .5), PAL.yellow);
        for (const a of [-1, 1]) for (const b2 of [-1, 1]) D(M4.TRS(b2 * (Lt.w / 2 - .4), 3, a * (Lt.len / 2 - .3), 0, .3, 6, .3), '#c8761f');
        D(M4.TRS(0, 6.1, 0, 0, Lt.w - .4, .3, Lt.len), '#a85f18');
        for (const b2 of [-1, 1]) D(M4.TRS(b2 * (Lt.w / 2 - .4), 4.8, 0, 0, .15, .15, Lt.len - .4), '#c8761f');
        GL.draw('box', M4.TRS(...P(0, cx, (c.y + 6 + topY + 5) / 2), Lt.ang, .15, topY + 5 - c.y - 6, .15), '#2a2d33', 1, 0, 4);   // the cable
        const lamp = c.openTop || c.openBot ? '#3ddc84' : '#ff3b2f'; GL.draw('sphere', M4.mul(B, M4.TRS(0, 6.5, 0, 0, .7, .7, .7)), lamp, 1, 1, 0, false);
        const gT = c.openTop ? 3.4 : 0, gB = c.openBot ? 3.4 : 0;   // the gates: barrier bars that lift
        for (const [al, yy, up] of [[-hl - .1, Lt.top, gT], [hl + .1, c.y, gB]]) { const G2 = M4.chain(M4.T(...P(al, cx, yy + 1 + up)), M4.RY(Lt.ang));
          GL.draw('box', M4.mul(G2, M4.S(Lt.w - .6, .35, .25)), PAL.yellow, 1, 0, 4); GL.draw('box', M4.mul(G2, M4.TRS(0, -.7, 0, 0, Lt.w - .6, .3, .25)), '#15171c', 1, 0, 4); }
        if (c.openTop && c.u > 2.6) GL.draw('sphere', M4.TRS(...P(-hl - 1, cx, Lt.top + 4.5), 0, .6, .6, .6), '#ffd23a', 1, (t * 6 | 0) % 2 ? 1 : .2, 0, false);   // about to go
      }
    }
    for (let k = 0; k < (this.krakens || []).length; k++) { // the kraken: a huge tentacle that rears out of the sea, curls and writhes, then slams across the road
      const kr = this.krakens[k], K = this.track.krakenAt(k, t), sd = kr.side, E = kr.E, base = sd * (E + 9), ph = this.track.krakens[k].ph;
      const ey = (G.cam && G.cam.eye) || [kr.x, 0, kr.z], kd = Math.hypot(kr.x - ey[0], kr.z - ey[2]); if (kd > 330) continue;
      const N2 = kd > 140 || GL.quality >= 3 ? 12 : 22;   // fewer joints when it's far off (or the machine is slow)
      const tube = (pts, col, under) => { let prev = null, pr = 0;   // a smooth tapering tube through the points: joints and segments, pale suckers underneath
        for (const [P2, r] of pts) { GL.draw('sphere', M4.TRS(P2[0], P2[1], P2[2], 0, r * 2, r * 2, r * 2), col, 1, .04, GL.MAT.GLOSS);
          if (prev) { const d2 = v3.sub(P2, prev), L2 = v3.len(d2), m2 = v3.mul(v3.add(P2, prev), .5), r2 = (r + pr) / 2, R = M4.chain(M4.T(...m2), M4.RY(Math.atan2(d2[0], d2[2])), M4.RX(-Math.atan2(d2[1], Math.hypot(d2[0], d2[2]))), M4.RX(Math.PI / 2));
            GL.draw('cyl', M4.mul(R, M4.S(r2 * 2, L2 + .1, r2 * 2)), col, 1, .04, GL.MAT.GLOSS);
            if (under) GL.draw('cyl', M4.mul(M4.chain(M4.T(m2[0], m2[1] - r2 * .7, m2[2]), M4.RY(Math.atan2(d2[0], d2[2])), M4.RX(-Math.atan2(d2[1], Math.hypot(d2[0], d2[2]))), M4.RX(Math.PI / 2)), M4.S(r2 * 1.3, L2 * .92, r2 * 1.05)), '#e7a2bc', 1, 0, 0); }
          prev = P2; pr = r; } };
      // two smaller tentacles always waving in the water beside the road, so it's clearly alive
      for (const [o, sz, spd] of [[-9, .55, 1.3], [8, .45, 1.7]]) { const pts = []; for (let j = 0; j < 12; j++) { const f = j / 11, w = Math.sin(t * spd * 2 - f * 5 + o) * f, lat = base + sd * (6 + f * 2) + sd * w * 2.5;
          pts.push([[kr.x + kr.tz * lat + kr.tx * (o + w * 3), kr.sea - 1.5 + f * 9 * sz * (1.2 + Math.sin(t * spd + o) * .3), kr.z - kr.tx * lat + kr.tz * (o + w * 3)], 1.5 * sz * (1 - f * .8) + .15]); }
        tube(pts, '#7a2452', false); }
      const u0 = ((t + ph) % 7.5);
      if (K.st === 0) { if (u0 > 1.5) for (let j = 0; j < 6; j++) { const lat = base - sd * j * 2.5, P = [kr.x + kr.tz * lat + kr.tx * Math.sin(t * 3 + j) * 2, kr.sea + .3 + ((t * 2 + j * .3) % 1) * .8, kr.z - kr.tx * lat + kr.tz * Math.sin(t * 3 + j) * 2];
        GL.draw('sphere', M4.TRS(P[0], P[1], P[2], 0, .7 + j * .1, .35, .7 + j * .1), '#eaf6ff', .75, .2, 0, false); } continue; }   // bubbles: something's coming
      const ssm = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); }, rp = K.st === 4 ? K.v : 0;
      // pulling back: it peels up off the road curling towards the sea, then slides back under and sinks with a splash
      const up = K.st === 1 ? K.v : K.st === 4 ? 1 - ssm(.35, 1, rp) : 1, slam = K.st === 2 ? K.v * K.v : K.st === 3 ? 1 : K.st === 4 ? 1 - ssm(0, .45, rp) : 0,
        lenK = 1 - .6 * ssm(.3, 1, rp), sink = ssm(.45, 1, rp) * 7, pts = [];
      for (let j = 0; j < N2; j++) { const f = j / (N2 - 1) * lenK, r = 2.8 * (1 - j / (N2 - 1) * .82);
        const writhe = Math.sin(t * 5 - f * 6) * (1 - slam * .85), curl = (1 - slam) * Math.max(0, f - .6) * 2.5;   // a wave running up it, the tip curling over
        const rl = base - sd * (E + 9) * .55 * f - sd * Math.sin(f * 3 + curl) * 3 + sd * writhe * 1.2 * f, ry = kr.sea - 4 + (24 * Math.sin(f * Math.PI * .85) + 6 * f - curl * 4) * up;
        const sl = base - sd * (E * 2 + 11) * f, sy = Math.abs(sl) < E + 1 ? kr.y + r * .8 + Math.abs(Math.sin(t * 7 + f * 9)) * .25 * slam : kr.sea + (kr.y + r * .8 - kr.sea) * Math.min(1, (E + 9 - Math.abs(sl)) / 8);
        const lat = rl + (sl - rl) * slam, y = ry + (sy - ry) * slam, wob = writhe * 2.2 * f + Math.sin(t * 3 + f * 4) * .6 * slam;
        pts.push([[kr.x + kr.tz * lat + kr.tx * wob, y - sink, kr.z - kr.tx * lat + kr.tz * wob], r]); }
      tube(pts, '#82285a', true);
      if (K.st === 4 && rp > .55) for (let j = 0; j < 7; j++) { const lat = base - sd * j * 1.6, v = (rp - .55) / .45, P = [kr.x + kr.tz * lat + kr.tx * Math.sin(j * 2) * 2, kr.sea + .4 + Math.sin(v * Math.PI) * (2 + j % 3), kr.z - kr.tx * lat + kr.tz * Math.sin(j * 2) * 2];
        GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 2.6 - v, 1.4, 2.6 - v), '#eaf6ff', .7 * (1 - v), .15, 0, false); }   // the splash as it goes under
      if (K.st === 2 && K.v > .8 || K.st === 3 && u0 < 5.6) for (let j = 0; j < 10; j++) { const lat = sd * (E - j * E / 5), P = [kr.x + kr.tz * lat + kr.tx * (j % 2 ? 2 : -2), kr.y + 1 + (j % 3) * .6, kr.z - kr.tx * lat + kr.tz * (j % 2 ? 2 : -2)]; GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 3.4, 1.6, 3.4), '#eaf6ff', .55, .1, 0, false); }   // spray as it hits
    }
    if (this.shipPos && this.shipPos.M) { const sp = this.shipPos, ships = (this.cats || []).map((c, k) => [c, k]).filter(([c]) => c.kind === 'ship');
      const fired = {};   // each shot comes out of a real gun: the one on the side facing its target
      for (const [c, k] of ships) { const sh2 = this.catShot(k, t), tg = sh2.tg, lx = (tg[0] - sp.x) * Math.cos(sp.a) - (tg[2] - sp.z) * Math.sin(sp.a), sg = lx > 0 ? 1 : -1, gi = (k * 3 + sh2.n) % 7; fired[sg + ':' + gi] = sh2.u; }
      for (const sg of [-1, 1]) for (let gi = 0; gi < 7; gi++) { const u = fired[sg + ':' + gi] ?? 99, rec = u < .5 ? -1.1 * (1 - u / .5) : 0, out = 0;   // the gun jumps back when it fires and is run out again
        const G2 = M4.mul(sp.M, M4.chain(M4.T(sg * (4.95 + rec * .8 + out), 2.6, -8 + gi * 3.6), M4.RZ(Math.PI / 2)));
        GL.draw('cyl', M4.mul(G2, M4.S(.8, 1.7, .8)), '#1d1f24', 1, 0, 4); GL.draw('cyl', M4.mul(G2, M4.TRS(0, -.9 * sg, 0, 0, .95, .2, .95)), '#2a2d33', 1, 0, 4);
        if (u < 1.6) { const Mz = M4.mul(sp.M, M4.T(sg * 6.2, 2.6, -8 + gi * 3.6)), mx = Mz[12], my = Mz[13], mz = Mz[14], ox = Math.cos(sp.a) * sg, oz = -Math.sin(sp.a) * sg;
          if (u < .16) GL.draw('sphere', M4.TRS(mx + ox * 1.5, my, mz + oz * 1.5, 0, 3.4 - u * 8, 2.4, 3.4 - u * 8), '#ffcf5a', 1, 1, 0, false);   // the muzzle flash
          for (let j = 0; j < 4; j++) { const v = u / 1.6, r = 1.5 + v * 6 + j; GL.draw('lowsphere', M4.TRS(mx + ox * (2 + v * 8 + j * 1.5), my + v * 4 + j * .5, mz + oz * (2 + v * 8 + j * 1.5), j, r, r * .8, r), '#d8d4cc', .65 * (1 - v), .05, 0, false); } } }   // and a big cloud of smoke
    }
    if (this.sluice) { // the spillway surge: the gates lift, a wall of whitewater races down the chute
      const T2 = this.track, sg = T2.surge(t), sl = this.sluice, lift = sg ? Math.max(0, Math.min(1, sg.u < 1 ? sg.u / .4 : sg.u < 2.6 ? 1 : 1 - (sg.u - 2.6) / .8)) : 0;
      for (let j = -1; j <= 1; j++) { const o = j * sl.E * .66; GL.draw('box', M4.TRS(sl.x + sl.tz * o, sl.y + 2.4 + lift * 7, sl.z - sl.tx * o, sl.ang, sl.E * .6, 4.6, .8), '#5a6270', 1, 0, 4);
        GL.draw('box', M4.TRS(sl.x + sl.tz * o, sl.y + 4.9 + lift * 7, sl.z - sl.tx * o, sl.ang, sl.E * .6, .3, .9), PAL.yellow, 1, 0, 4); }
      const warn = sg && sg.u > 8.5; for (const s2 of [-1, 1]) GL.draw('sphere', M4.TRS(sl.x + sl.tz * s2 * (sl.E + 1.5), sl.y + 12.8, sl.z - sl.tx * s2 * (sl.E + 1.5), 0, .8, .8, .8), '#ff3b2f', 1, warn && (t * 8 | 0) % 2 ? 1 : .1, 0, false);
      for (let i = T2.chute.i0; i < T2.chute.i1; i += 3) { const a = T2.S[i], b = T2.S[Math.min(T2.chute.i1, i + 3)], m = [(a.x + b.x) / 2, (a.y + b.y) / 2 + .08, (a.z + b.z) / 2], L3 = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        GL.draw('box', M4.chain(M4.T(...m), M4.RY(a.ang), M4.RX(-Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z))), M4.S(a.w * 2, .04, L3 + .3)), '#5fb4e0', .5, 0, GL.MAT.WATER, false); }
      for (let j = 0; j < 26; j++) { const L4 = T2.chute.s1 - T2.chute.s0, s3 = T2.chute.s0 + ((t * 30 + j * 37.3) % L4), q = T2.sampleAt(s3), lt = (hash2(j, 7) - .5) * 1.8 * q.w, q2 = T2.sampleAt(Math.min(T2.chute.s1, s3 + 5));   // streaks of white water rushing down
        const A = [q.x + q.tz * lt, q.y + .14, q.z - q.tx * lt], B2 = [q2.x + q2.tz * lt, q2.y + .14, q2.z - q2.tx * lt], d2 = v3.sub(B2, A);
        GL.draw('box', M4.chain(M4.T(...v3.mul(v3.add(A, B2), .5)), M4.RY(Math.atan2(d2[0], d2[2])), M4.RX(-Math.atan2(d2[1], Math.hypot(d2[0], d2[2]))), M4.S(.35, .05, v3.len(d2))), '#f4fbff', .55, .3, 0, false); }
      if (sg && sg.front != null) for (let ss2 = Math.max(T2.chute.s0, sg.back); ss2 < Math.min(T2.chute.s1 + 20, sg.front); ss2 += 4) { const q = T2.sampleAt(ss2), f = (ss2 - sg.back) / 46;
        GL.draw('box', M4.TRS(q.x, q.y + .5 + f * .5, q.z, q.ang, q.w * 2, .9 + f, 4.4), '#5fb4e0', .85, 0, GL.MAT.WATER, false);
        if (sg.front - ss2 < 5) for (let j = -4; j <= 4; j++) { const P = [q.x + q.tz * j * q.w / 4.5, q.y + 1.5 + Math.abs(Math.sin(t * 9 + j)) * .9, q.z - q.tx * j * q.w / 4.5]; GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 3, 2, 3), '#ffffff', .9, .2, 0, false); } }
    }
    if (this.track.traffic && this.track.traffic.length) { const eye = (typeof G !== 'undefined' && G.eye) || null;
      for (const v of this.trafficNow(t)) { // the oncoming traffic: a handful of boxes each, and nothing out of sight
        const q = this.track.sampleAt(v.s), x = v.x, z = v.z, y = v.y;
        if (eye && (x - eye[0]) ** 2 + (z - eye[2]) ** 2 > 260 * 260) continue;
        const fa = v.fade, B = M4.chain(M4.T(x, y - (1 - fa) * 1.5, z), M4.RY(q.ang + Math.PI)), V = (m, col, e = 0, mat = 4) => GL.draw('box', M4.mul(B, m), col, fa < 1 ? fa * .85 : 1, e, fa < 1 ? 0 : mat, fa >= 1);   // fading in (rising up the slip road) at the far end
        const L2 = v.len / 2, big = v.kind === 'lorry' || v.kind === 'bus', body = v.kind === 'bus' ? '#ffcf2a' : v.kind === 'lorry' ? '#c83a2a' : v.kind === 'van' ? '#e8edf5' : ['#2f8cff', '#3ddc84', '#a14bff', '#f4f4f4'][v.id % 4];
        if (v.kind === 'lorry') { V(M4.TRS(0, 2.3, L2 - 1.4, 0, 2.5, 2.6, 2.6), body); V(M4.TRS(0, 2.6, -1.2, 0, 2.6, 3.4, v.len - 3), '#e8edf5'); }
        else if (v.kind === 'bus') V(M4.TRS(0, 2.1, 0, 0, 2.6, 3.4, v.len), body);
        else { V(M4.TRS(0, .95, 0, 0, 1.9, .9, v.len), body, 0, GL.MAT.CAR); V(M4.TRS(0, 1.7, -.3, 0, 1.7, .8, v.len * .6), v.kind === 'van' ? body : '#1a2230', 0, GL.MAT.GLOSS); }
        V(M4.TRS(0, big ? 1.1 : .95, L2 + .02, 0, 2, .25, .05), '#fff6dc', 1); V(M4.TRS(0, 1, -L2 - .02, 0, 1.9, .2, .05), '#ff2a2a', .6);
        for (const wz of [L2 - 1.3, -L2 + 1.3]) GL.draw('cyl', M4.mul(B, M4.chain(M4.T(0, .45, wz), M4.RZ(Math.PI / 2), M4.S(.9, big ? 2.6 : 2, .9))), '#15171c', 1, 0, 0); } }
    for (let k = 0; k < (this.flows || []).length; k++) { // the lava rivers: always moving in their channels, surging across the road now and then
      const fl = this.flows[k], T2 = this.track, c = T2.flowAt(k, t), warn = T2.flowWarn(k, t), sd = fl.side, E = fl.E;
      if (fl.wave) { // a wave rolling in off the sea and across the road, then draining back
        if (c <= 0) continue;
        const front = sd * (E + 4 - (E * 2 + 8) * c), w2 = Math.abs(sd * (E + 4) - front), mid = (sd * (E + 4) + front) / 2, P0 = [fl.x + fl.tz * mid, fl.y, fl.z - fl.tx * mid];
        GL.draw('box', M4.TRS(P0[0], P0[1] + .25, P0[2], fl.ang, w2, .5, 22), '#3aa6d8', .85, 0, GL.MAT.WATER, false);
        for (let j = -5; j <= 5; j++) { const lf = front + sd * .6, hh = .5 + Math.abs(Math.sin(t * 4 + j)) * .7, P = [fl.x + fl.tz * lf + fl.tx * j * 2, fl.y + hh, fl.z - fl.tx * lf + fl.tz * j * 2];
          GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 2.4, 1.1 + hh * .4, 2.2), '#f4fbff', .9, .15, 0, false); }   // the foaming front
        continue;
      }
      const at = (lat, a, h) => [fl.x + fl.tz * lat + fl.tx * a, fl.y + h, fl.z - fl.tx * lat + fl.tz * a];
      const bedY = lat => { const o = lat * sd - E; return o > 0 ? o / 42 * 6 : 0; };   // the channel climbs away on the side it comes from
      const front = sd * (E + 1 - (E * 2 + 2) * c);   // how far across the road it's got (lat), measured from the source side
      const wet = lat => Math.abs(lat) > E + .5 || (c > 0 && (lat - front) * sd >= 0);
      // cracks in the scar glowing up as a surge gets close
      if (warn > 0 && c <= 0) for (let j = 0; j < 7; j++) { const l0 = -E + j * E * 2 / 7, l1 = l0 + E * 2 / 7, a0 = (hash2(j, k) - .5) * 5, a1 = (hash2(j + 1, k) - .5) * 5, A = at(l0, a0, .08), B = at(l1, a1, .08);
        GL.draw('box', M4.chain(M4.T((A[0] + B[0]) / 2, A[1], (A[2] + B[2]) / 2), M4.RY(Math.atan2(B[0] - A[0], B[2] - A[2])), M4.S(.18, .05, Math.hypot(B[0] - A[0], B[2] - A[2]))), '#ff7a1a', 1, warn, 0, false); }
      // bright molten lumps and black crust plates drifting along the channel (and across the road while it's surging)
      const span2 = (E + 42) + (E + 16);
      for (let j = 0; j < 22; j++) { const u = ((t * 4.2 / span2) + j / 22 + hash2(j, k) * .03) % 1, lat = sd * ((E + 42) - u * span2), a = (hash2(j, k + 3) - .5) * 5.2;
        if (!wet(lat)) continue; const P = at(lat, a, bedY(lat) + .25), r = .9 + hash2(j, 7) * .9, crust = j % 2 === 0;
        if (crust) GL.draw('box', M4.chain(M4.T(P[0], P[1] + .2, P[2]), M4.RY(j + t * .3), M4.S(r * 2.2, .18, r * 1.6)), '#231816', 1, 0, 0, false);
        else GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, r * 2.4, .55, r * 2), j % 4 === 1 ? '#ffb52a' : '#ff6a12', 1, .8, 0, false); }
      if (c > 0) { // the surge itself: a thick molten tongue with a lumpy, bubbling front and steam coming off it
        const w2 = Math.abs(sd * (E + 1) - front), mid = (sd * (E + 1) + front) / 2, M0 = at(mid, 0, 0);
        GL.draw('box', M4.TRS(M0[0], M0[1] + .4, M0[2], fl.ang, w2, .8, 9.6), '#9c2608', 1, .55, 0, false);
        for (let j = 0; j < 9; j++) { const l = sd * (E + 1) - sd * w2 * (j + .5) / 9; for (let q = 0; q < 4; q++) { const a = (q - 1.5) * 2.5, h = hash2(j * 4 + q, k), P = at(l + (h - .5) * 1.5, a + Math.sin(t * 2 + j) * .4, .75 + Math.abs(Math.sin(t * 2.4 + j * 1.7 + a)) * .3);
          if (h < .3) GL.draw('box', M4.chain(M4.T(P[0], P[1] + .1, P[2]), M4.RY(j + q + t * .2), M4.S(2.2, .25, 1.6)), '#2a1a16', 1, 0, 0, false);   // crust plates riding on it
          else GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j + a, 2.4 + h, .9, 2.2 + h), h < .6 ? '#d8420c' : h < .85 ? '#ff6a12' : '#ffb52a', 1, h < .6 ? .55 : .9, 0, false); } }
        for (let j = -2; j <= 2; j++) { const P = at(front + sd * .3, j * 2.1, .6 + Math.abs(Math.sin(t * 7 + j)) * .6); GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 2.2, 1.5, 2.2), '#ffc23a', 1, .9, 0, false); }   // the leading edge, hottest
        for (let j = 0; j < 5; j++) { const v = ((t * .6 + j / 5) % 1), P = at(front + sd * (1.5 + j * 2), (hash2(j, k) - .5) * 6, 1 + v * 6); GL.draw('lowsphere', M4.TRS(P[0], P[1], P[2], j, 1.5 + v * 3, 1.5 + v * 3, 1.5 + v * 3), '#8a7a74', .4 * (1 - v), 0, 0, false); }   // steam and smoke
      }
    }
    if (this.volc) { const V = this.volc; for (let j = 0; j < 9; j++) { const u = ((t * .08 + j / 9) % 1), r = 14 + u * 70;   // the ash plume
      GL.draw('lowsphere', M4.TRS(V.x + Math.sin(j * 2.3) * u * 30 + u * u * 60, V.y + u * 160, V.z + Math.cos(j * 1.7) * u * 30, j, r, r * .8, r), j % 3 ? '#4a403c' : '#5a4e48', .55 * (1 - u), 0, 0, false); }
      GL.draw('sphere', M4.TRS(V.x, V.y - 8, V.z, 0, 30, 10, 30), '#ff6a1a', .35 + .1 * Math.sin(t * 3), 1, 0, false); }   // glow over the crater
    for (let k = 0; k < (this.gates || []).length; k++) { // portcullis: an iron grid that winds up into the arch and slams down
      const g = this.gates[k], o = this.track.portAt(k, t), yb = g.y + .1 + o * 8.6, n = Math.round(g.E * 2 / 1.7), G = M4.chain(M4.T(g.x, 0, g.z), M4.RY(g.ang));
      for (let j = 0; j <= n; j++) { const lx = -g.E + j * g.E * 2 / n;
        GL.draw('box', M4.mul(G, M4.TRS(lx, yb + 4.6, 0, 0, .35, 9, .35)), '#2f3137', 1, 0, 4);
        GL.draw('cone', M4.mul(G, M4.chain(M4.T(lx, yb - .2, 0), M4.RX(Math.PI), M4.S(.5, .7, .5))), '#3a3d44', 1, 0, 4); }
      for (let r = 0; r < 4; r++) GL.draw('box', M4.mul(G, M4.TRS(0, yb + 1.2 + r * 2.3, 0, 0, g.E * 2 + .4, .3, .3)), '#2f3137', 1, 0, 4);
      if (o < 1 && o > 0 || (o === 1 && (t + this.track.portc[k].ph) % 6.5 > 3.4 && t > 0)) for (const sg of [-1, 1]) GL.draw('sphere', M4.mul(G, M4.TRS(sg * (g.E + .9), 7.6 + g.y, -3.2, 0, .6, .6, .6)), '#ff3b1f', 1, (t * 6 | 0) % 2 ? 1 : .2, 0, false);   // warning lamps just before it drops
    }
    for (let k = 0; k < (this.cats || []).length; k++) { // catapults: the arm, the boulder in flight, and where it'll land
      const c = this.cats[k], sh = this.catShot(k, t), u = sh.u, per = sh.per;
      if (c.vent) { // a lava bomb from the crater, and the scorch where it'll hit
        const tg = sh.tg;
        if (u < sh.F) { const f = u / sh.F, x = c.rel[0] + (tg[0] - c.rel[0]) * f, z = c.rel[2] + (tg[2] - c.rel[2]) * f, y = c.rel[1] + (tg[1] + 1.2 - c.rel[1]) * f + 4 * c.H * f * (1 - f);
          const ship = c.kind === 'ship', met = c.kind === 'meteor';
          if (ship) GL.draw('sphere', M4.TRS(x, y, z, 0, 1.4, 1.4, 1.4), '#1d1f24', 1, 0, 4);
          else { GL.draw('lowsphere', M4.chain(M4.T(x, y, z), M4.RX(u * 5), M4.S(2.8, 2.6, 2.8)), met ? '#8a8378' : '#ff6a1a', 1, met ? .15 : .9, 0, false);
            GL.draw('lowsphere', M4.TRS(x, y, z, u, 3.6, 3.3, 3.6), met ? '#ff9a3a' : '#3a2a24', met ? .5 : .55, met ? 1 : 0, 0, false); }
          for (let j = 1; j < 4; j++) { const f2 = Math.max(0, f - j * .025), x2 = c.rel[0] + (tg[0] - c.rel[0]) * f2, z2 = c.rel[2] + (tg[2] - c.rel[2]) * f2, y2 = c.rel[1] + (tg[1] + 1.2 - c.rel[1]) * f2 + 4 * c.H * f2 * (1 - f2);
            GL.draw('lowsphere', M4.TRS(x2, y2, z2, j, (2 + j) * (ship ? .5 : 1), (2 + j) * (ship ? .5 : 1), (2 + j) * (ship ? .5 : 1)), met ? '#ffb24a' : ship ? '#d8d8d8' : '#55463f', .35 - j * .08, met ? 1 : 0, 0, false); }   // smoke trail
          const pulse = .5 + .5 * Math.sin(t * (8 + f * 16)), rr = 4.3 * (1.25 - f * .25);
          for (let j = 0; j < 12; j++) { const an = j / 12 * Math.PI * 2; GL.draw('box', M4.chain(M4.T(tg[0] + Math.cos(an) * rr, tg[1] + .12, tg[2] + Math.sin(an) * rr), M4.RY(-an), M4.S(.35, .08, 2.3)), '#ff2a2a', .9, .6 + pulse * .4, 0, false); }
          GL.draw('cyl', M4.TRS(tg[0], tg[1] + .08, tg[2], 0, rr * 2, .04, rr * 2), '#ff2a2a', .22 + pulse * .15, .5, 0, false);
        } else if (u < sh.F + 1.4 && c.kind === 'ship') { const v = (u - sh.F) / 1.4;   // a cannonball: a burst of dust and splintered road, no fire
          for (let j = 0; j < 9; j++) { const an = j * .7 + k, sp = 4 + (j % 3) * 2.5; GL.draw('box', M4.TRS(tg[0] + Math.cos(an) * sp * v, tg[1] + .4 + 6 * v * (1 - v) * (1 + j % 2), tg[2] + Math.sin(an) * sp * v, j + v * 6, .5, .3, .9), j % 2 ? '#3a3d44' : '#6a5a48', 1, 0, 0); }
          GL.draw('lowsphere', M4.TRS(tg[0], tg[1] + 1 + v * 3, tg[2], 0, 4 + v * 7, 2 + v * 3.5, 4 + v * 7), '#cfc6b4', .6 * (1 - v), .05, 0, false);
          GL.draw('cyl', M4.TRS(tg[0], tg[1] + .05, tg[2], 0, 4.5, .04, 4.5), '#2a2620', .6 * (1 - v * .7), 0, 0, false);   // a scorch on the road
        } else if (u < sh.F + 1.4) { const v = (u - sh.F) / 1.4;
          for (let j = 0; j < 8; j++) { const an = j * .8 + k, sp = 5 + (j % 3) * 3; GL.draw('lowsphere', M4.TRS(tg[0] + Math.cos(an) * sp * v, tg[1] + .5 + 8 * v * (1 - v) * (1 + j % 2), tg[2] + Math.sin(an) * sp * v, j, .9, .8, .9), j % 2 ? '#ffb52a' : '#ff5a12', 1, 1 - v * .7, 0, false); }
          GL.draw('lowsphere', M4.TRS(tg[0], tg[1] + 1 + v * 3, tg[2], 0, 4 + v * 8, 2 + v * 4, 4 + v * 8), '#4a3c36', .5 * (1 - v), .05, 0, false);
          GL.draw('cyl', M4.TRS(tg[0], tg[1] + .06, tg[2], 0, 6, .04, 6), '#ff6a1a', .7 * (1 - v), 1, 0, false);   // a burning splat
        }
        continue;
      }
      const a = u > per - .22 ? 3.6 - (u - (per - .22)) / .22 * 2.35 : u < 1.2 ? 1.25 : u < per - 1.1 ? 1.25 + (u - 1.2) / (per - 2.3) * 2.35 : 3.6;
      const A = M4.mul(c.C, M4.chain(M4.T(.3, 3.9, 0), M4.RZ(a)));
      GL.draw('box', M4.mul(A, M4.TRS(2.1, 0, 0, 0, 7.2, .45, .45)), '#8a5c34', 1, 0, 0);
      GL.draw('box', M4.mul(A, M4.TRS(-1.9, -.7, 0, 0, 1.4, 1.6, 1.4)), '#4a4d54', 1, 0, 0);   // counterweight
      GL.draw('cyl', M4.mul(A, M4.TRS(5.6, .35, 0, 0, 1.6, .5, 1.6)), '#6a4628', 1, 0, 0);               // the bucket
      if (u > per - 1.1 || u > 50) GL.draw('lowsphere', M4.mul(A, M4.TRS(5.6, 1.2, 0, 0, 2.4, 2.4, 2.4)), '#8d877c', 1, 0, 0);
      if (u < sh.F) { const f = u / sh.F, tg = sh.tg, H = 16;
        const x = c.rel[0] + (tg[0] - c.rel[0]) * f, z = c.rel[2] + (tg[2] - c.rel[2]) * f, y = c.rel[1] + (tg[1] + 1.2 - c.rel[1]) * f + 4 * H * f * (1 - f);
        GL.draw('lowsphere', M4.chain(M4.T(x, y, z), M4.RX(u * 7), M4.S(2.6, 2.4, 2.6)), '#8d877c', 1, 0, 0);
        const pulse = .5 + .5 * Math.sin(t * (8 + f * 16)), rr = 4.3 * (1.25 - f * .25);   // the landing spot: a red ring that tightens and blinks faster
        for (let j = 0; j < 12; j++) { const an = j / 12 * Math.PI * 2; GL.draw('box', M4.chain(M4.T(tg[0] + Math.cos(an) * rr, tg[1] + .12, tg[2] + Math.sin(an) * rr), M4.RY(-an), M4.S(.35, .08, 2.3)), '#ff2a2a', .9, .6 + pulse * .4, 0, false); }
        GL.draw('cyl', M4.TRS(tg[0], tg[1] + .08, tg[2], 0, rr * 2, .04, rr * 2), '#ff2a2a', .22 + pulse * .15, .5, 0, false);
      } else if (u < sh.F + 1.1) { const v = (u - sh.F) / 1.1, tg = sh.tg;   // smashed: chunks bouncing away and a dust cloud
        for (let j = 0; j < 7; j++) { const an = j * .9 + k, sp = 5 + (j % 3) * 2.5; GL.draw('lowsphere', M4.TRS(tg[0] + Math.cos(an) * sp * v, tg[1] + .6 + 7 * v * (1 - v) * (1 + j % 2), tg[2] + Math.sin(an) * sp * v, j, .9, .8, .9), '#8d877c', 1 - v * .6, 0, 0); }
        GL.draw('lowsphere', M4.TRS(tg[0], tg[1] + 1 + v * 2, tg[2], 0, 4 + v * 7, 2 + v * 3, 4 + v * 7), '#c8b89c', .55 * (1 - v), .1, 0, false);
      }
    }
    for (const c of this.cannons || []) { // BOOM: a flash and a ring of smoke out of the muzzle just after it fires
      const u = gameClock() - c.hitT; if (u < 0 || u > 1.2) continue;
      if (u < .18) GL.draw('sphere', M4.TRS(c.x + c.tx * 3, c.y, c.z + c.tz * 3, 0, c.R * 1.6, c.R * 1.6, c.R * 1.2), '#ffd27a', .85 * (1 - u / .18), 1, 0, false);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = c.R * (.8 + u * 1.2);
        GL.draw('lowsphere', M4.TRS(c.x + c.tx * (4 + u * 10) + c.tz * Math.cos(a) * r, c.y + Math.sin(a) * r, c.z + c.tz * (4 + u * 10) - c.tx * Math.cos(a) * r, 0, 3 + u * 4, 3 + u * 4, 3 + u * 4), '#c9ccd2', .55 * (1 - u / 1.2), .1, 0, false); }
    }
    for (let k = 0; k < (this.logs || []).length; k++) { // the swinging logs: two ropes up to the lintel, a big rough log, iron spikes
      const L = this.logs[k], lg = this.logPos(k, t), H = M4.chain(M4.T(L.x, L.py, L.z), M4.RY(L.ang), M4.RZ(lg.a));   // (+a: so it's drawn exactly where it hits)
      for (const o of [-2.2, 2.2]) GL.draw('box', M4.mul(H, M4.TRS(0, -L.R / 2, o, 0, .16, L.R, .16)), '#8a7350', 1, 0, 0);
      const C = M4.mul(H, M4.T(0, -L.R, 0));
      GL.draw('cyl', M4.mul(C, M4.chain(M4.RX(Math.PI / 2), M4.S(2.5, L.len, 2.5))), '#6a4a30', 1, 0, 0);
      for (const e of [-1, 1]) GL.draw('cyl', M4.mul(C, M4.chain(M4.T(0, 0, e * L.len / 2), M4.RX(Math.PI / 2), M4.S(2.25, .08, 2.25))), '#c9a070', 1, 0, 0);   // the cut ends
      for (let j = 0; j < 6; j++) { const a = j * 1.047; GL.draw('cone', M4.mul(C, M4.chain(M4.T(0, 0, (j - 2.5) * .8), M4.RZ(a), M4.T(0, 1.35, 0), M4.S(.36, .8, .36))), '#4a4d54', 1, 0, GL.MAT.GLOSS); }
      for (const o of [-2.2, 2.2]) GL.draw('cyl', M4.mul(C, M4.chain(M4.T(0, 0, o), M4.RX(Math.PI / 2), M4.S(2.6, .25, 2.6))), '#5a4a38', 1, 0, 0);   // rope lashings
    }
    for (const tb of this.turbines || []) { // the rotor: three long blades turning across the road, and the nose cone
      const th0 = t * tb.w + tb.ph, H = M4.chain(M4.T(tb.x, tb.y, tb.z), M4.RY(tb.ang));
      for (let k = 0; k < 3; k++) {
        const B = M4.mul(H, M4.chain(M4.T(0, 0, -1.6), M4.RZ(th0 + k * 2.0944)));
        GL.draw('box', M4.mul(B, M4.chain(M4.T(tb.R * .3, 0, 0), M4.RX(.25), M4.S(tb.R * .6, 1.5, .5))), '#f4f6f9', 1, 0, 4);
        GL.draw('box', M4.mul(B, M4.chain(M4.T(tb.R * .78, 0, 0), M4.RX(.35), M4.S(tb.R * .44, .9, .35))), '#f4f6f9', 1, 0, 4);
        GL.draw('box', M4.mul(B, M4.chain(M4.T(tb.R * .97, 0, 0), M4.RX(.35), M4.S(tb.R * .07, .85, .36))), '#ff3346', 1, .2, 4);   // red tips
      }
      GL.draw('sphere', M4.mul(H, M4.TRS(0, 0, -2.4, 0, 2, 2, 2.6)), '#ffffff', 1, 0, GL.MAT.GLOSS);
    }
    for (const gs of this.gusts || []) {
      const T2 = this.track, S2 = T2.S;
      for (const sk of gs.socks) { // windsocks: a striped cone streaming out the way the wind blows, limp when it drops
        { const ey = (G.cam && G.cam.eye) || [sk.x, 0, sk.z]; if ((sk.x - ey[0]) ** 2 + (sk.z - ey[2]) ** 2 > 160 * 160) continue; }
        const g = T2.gustAt(sk.s, t), dir = Math.sign(g) || 1, lift = Math.abs(g), yaw = Math.atan2(sk.nx * dir, sk.nz * dir);
        const M = M4.chain(M4.T(sk.x, sk.y, sk.z), M4.RY(yaw), M4.RX(Math.PI / 2 - .25 - lift * 1.1 + Math.sin(t * 9 + sk.s) * .06 * lift));
        for (let j = 0; j < 4; j++) GL.draw('cyl', M4.mul(M, M4.TRS(0, .45 + j * .55, 0, 0, .9 - j * .14, .56, .9 - j * .14)), j % 2 ? '#ffffff' : '#ff6a1f', 1, 0, 0, false);
      }
      for (let k = 0; k < 26; k++) { // streaks of wind blowing across the road, thicker in a gust
        const i = gs.i0 + Math.floor(((k * 37) % 100) / 100 * (gs.i1 - gs.i0)), q = S2[i], g = T2.gustAt(q.s, t);
        if (Math.abs(g) < .15) continue;
        const dir = Math.sign(g), span = q.E * 2 + 10, u = ((t * (22 + (k % 5) * 4) + k * 9.7) % span) - span / 2, lat = u * dir;
        const [x, y, z] = [q.x + q.tz * lat, q.y + .6 + (k % 4) * .7, q.z - q.tx * lat];
        GL.draw('box', M4.TRS(x, y, z, q.ang, 3 + Math.abs(g) * 3, .06, .06), '#ffffff', .25 + .35 * Math.abs(g), .6, 0, false);
      }
    }
    for (const d of this.drops || []) { // drop targets: snap down when hit, pop back up a few seconds later
      const u = gameClock() - d.hitT, down = u < 4.6 ? 1 : u < 5 ? 1 - (u - 4.6) / .4 : 0, hgt = 2.6 * (1 - down * .96);
      GL.draw('box', M4.TRS(d.x, d.y + hgt / 2, d.z, d.ang, .5, hgt, 1.7), '#1b1640', 1, 0, 4);
      if (hgt > .3) GL.draw('box', M4.TRS(d.x + d.nx * .27, d.y + hgt * .55, d.z + d.nz * .27, d.ang, .06, hgt * .75, 1.4), d.c, 1, down ? .4 : .95, 0, false);
    }
    for (const b of this.popBumpers || []) { // springy mushrooms that light up when hit
      const lit = Math.max(0, 1 - (gameClock() - b.hitT) * 3), pulse = .3 + .2 * Math.sin(t * 5 + b.ph);
      GL.draw('cyl', M4.TRS(b.x, b.y + .9, b.z, 0, b.r * 2, 1.8, b.r * 2), '#ffffff', 1, 0, 4);
      GL.draw('cyl', M4.TRS(b.x, b.y + 1.95, b.z, 0, b.r * 2 * (1 + lit * .15), .3, b.r * 2 * (1 + lit * .15)), lit > .1 ? '#ffd23a' : '#ff3ccf', 1, pulse + lit * .7, 4);
      GL.draw('sphere', M4.TRS(b.x, b.y + 2.3, b.z, 0, b.r * 1.5, 1.1, b.r * 1.5), '#33e6ff', 1, pulse, GL.MAT.CAR);
    }
    for (const f of this.flippers || []) {
      const [a] = this.flipA(f, t), [bx, bz] = this.flipDir(f, a), yaw = Math.atan2(bx, bz);
      GL.draw('box', M4.chain(M4.T(f.x + bx * f.len / 2, f.y + .8, f.z + bz * f.len / 2), M4.RY(yaw), M4.S(1.4, 1.2, f.len)), '#f4f4f4', 1, 0, GL.MAT.CAR);
      GL.draw('box', M4.chain(M4.T(f.x + bx * f.len / 2, f.y + 1.45, f.z + bz * f.len / 2), M4.RY(yaw), M4.S(1.2, .1, f.len - .2)), '#e8323f', 1, .3, 4);
    }
    for (const fn of this.fans || []) { // spinning blades and the rising air
      for (let k = 0; k < 6; k++) GL.draw('box', M4.chain(M4.T(fn.x, fn.y, fn.z), M4.RY(t * 4 + k * Math.PI / 3), M4.T(fn.R / 2, 0, 0), M4.RX(.35), M4.S(fn.R, .25, 2.2)), '#c9d0db', 1, 0, 4);
      GL.draw('sphere', M4.TRS(fn.x, fn.y + .5, fn.z, 0, 2.2, 1.2, 2.2), '#e8323f', 1, .2, 4);
      for (let k = 0; k < 7; k++) { const h = ((t * 9 + k * 4.3) % 30), a = k * 2.4 + t; GL.draw('box', M4.TRS(fn.x + Math.cos(a) * fn.R * .6, fn.y + h, fn.z + Math.sin(a) * fn.R * .6, a, .12, 2.6, .12), '#ffffff', .5 * (1 - h / 30), .8, 0, false); }
      GL.draw('cyl', M4.TRS(fn.x, fn.y + 14, fn.z, t * .5, fn.R * 2, 28, fn.R * 2), '#dff3ff', .08, .4, 0, false);
    }
  }

  // the hovering grandstands: bob on their thrusters, and the fans jump and wave, more as cars go past
  drawStands(t) {
    const eye = (G.cam && G.cam.eye) || [0, 0, 0];
    const SHIRT = ['#ff4d5e', '#2f8cff', '#ffd23a', '#3ddc84', '#ff8a1f', '#a14bff', '#ffffff', '#ff6ad5'], SKIN = ['#ffd9b8', '#e8b48a', '#a8704a', '#6b4128'];
    for (const sd of this.stands) {
      const bob = Math.sin(t * 1.3 + sd.ph) * .55, tilt = Math.sin(t * .9 + sd.ph) * .025;
      const W = M4.chain(M4.T(sd.x, sd.y + bob, sd.z), M4.RY(sd.yaw), M4.RZ(tilt));
      GL.draw(this.meshes.stand, W, [1, 1, 1], 1, 0, GL.MAT.PLAIN);
      for (const [x, z] of [[1, -10.5], [1, 10.5], [7.4, -10.5], [7.4, 10.5]]) {      // thruster flames
        const fl = .85 + Math.sin(t * 31 + x * 3 + z) * .1 + Math.random() * .08;
        GL.draw('cone', M4.mul(W, M4.chain(M4.T(x, -2.4 - fl * .9, z), M4.RX(Math.PI), M4.S(1, 1.9 * fl, 1))), '#ffb347', .85, 1, 0, false);
        GL.draw('cone', M4.mul(W, M4.chain(M4.T(x, -2.4 - fl * .55, z), M4.RX(Math.PI), M4.S(.55, 1.1 * fl, .55))), '#e8f6ff', .95, 1, 0, false);
      }
      const dx = sd.x - eye[0], dz = sd.z - eye[2], fanR = GL.quality >= 3 ? 110 : 170; if (dx * dx + dz * dz > fanR * fanR) continue;
      let near = 1e9; for (const c of G.cars) if (c.alive) near = Math.min(near, Math.hypot(c.pos[0] - sd.x, c.pos[2] - sd.z));
      const hype = .3 + .7 * Math.max(0, Math.min(1, 1 - (near - 15) / 50));
      for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) {
        const h = hash2(sd.seed + r, k), ph = h * 6.28, z = -10 + k * 2 + (h - .5) * .5, x = 1.6 + r * 1.75, y0 = r * 1.1 + .55 + r * 1.1;
        const jump = Math.max(0, Math.sin(t * (7 + h * 3) + ph)) * .45 * hype, sway = Math.sin(t * 3 + ph) * .12;
        const P = M4.mul(W, M4.chain(M4.T(x, y0 + jump, z), M4.RX(sway)));
        const shirt = SHIRT[(k * 7 + r * 3 + sd.seed) % SHIRT.length];
        GL.draw('sphere', M4.mul(P, M4.TRS(0, .5, 0, 0, .8, 1, .7)), shirt, 1, 0, 4);
        GL.draw('sphere', M4.mul(P, M4.TRS(0, 1.35, 0, 0, .62, .62, .62)), SKIN[(k + r) % 4], 1, 0, 4);
        const up = hype > .6 || h > .7;                                          // arms in the air, waving
        for (const s2 of [-1, 1]) {
          const a = up ? s2 * (.35 + Math.sin(t * 9 + ph + s2) * .3) : s2 * 2.7;
          GL.draw('box', M4.mul(P, M4.chain(M4.T(0, .85, s2 * .32), M4.RX(-a), M4.T(0, .35, 0), M4.S(.16, .7, .16))), shirt, 1, 0, 4);
        }
      }
    }
  }

  // draw the static world (spinning tubes move)
  draw(t, noRoof) {
    const I = M4.ident(), m = this.meshes;
    if (!noRoof && m.roof.count) GL.draw(m.roof, I, [1, 1, 1], 1, 0, GL.MAT.PLAIN);
    GL.draw(m.road, I, [1, 1, 1], 1, 0, GL.MAT.ROAD);
    GL.draw(m.ground, I, [1, 1, 1], 1, 0, GL.MAT.GROUND);
    for (const tile of m.decor) GL.draw(tile, I, [1, 1, 1], 1, 0, GL.MAT.PLAIN);
    if (m.wat && m.wat.count) GL.draw(m.wat, I, [1, 1, 1], .9, 0, GL.MAT.WATER, false);   // water: waves, reflections, glitter, foam
    if (m.sea && m.sea.count) GL.draw(m.sea, I, [1, 1, 1], .94, 0, this.track.theme.key === 'aurora' ? GL.MAT.WATER : GL.MAT.SEA, false);   // (no swell on a frozen sea)   // open water, with a rolling swell
    if (m.glow.count) GL.draw(m.glow, I, [1, 1, 1], 1, .85, GL.MAT.PLAIN);
    const T = this.track;
    for (const w of this.water) GL.draw('box', M4.TRS(w.x, w.y, w.z, w.ang, w.w, .4, w.l), '#2a7aa6', .9, 0, GL.MAT.WATER, false);
    T.dbs.forEach((db, k) => { // two wooden leaves hinged at the ends, lifted on chains
      if (db.clp) { // the stone slabs: shake, crack, drop away tumbling, then grind back up
        const SL = (db.s1 - db.s0) / db.n;
        if ((T.clpRisk(k, t) || T.clpRisk(k, t + 1.8)) && (t * 4 | 0) % 2) for (const q of [T.S[db.i0], T.S[db.i1]]) for (const sg of [-1, 1]) {   // the gateposts' eyes flash red: it's going to go
          const lat = sg * (q.E + 1.6); GL.draw('sphere', M4.TRS(q.x + q.tz * lat, db.y + 9, q.z - q.tx * lat, 0, 1.1, 1.1, 1.1), '#ff2a1a', 1, 1, 0, false); }
        for (let j = 0; j < db.n; j++) {
          const q = T.slab(k, j, t), p = T.sampleAt(db.s0 + SL * (j + .5)), W = p.E * 2;
          let dy = 0, rx = 0, rz = 0, sx = 0;
          if (q.st === 1) { sx = Math.sin(t * 60 + j) * .07 * q.v; dy = -q.v * .15; }
          else if (q.st === 2) { dy = -24 * q.v * q.v * 1.8; rx = q.v * (j % 2 ? .7 : -.6); rz = q.v * ((j * 7) % 3 - 1) * .5; }
          if (db.ice && q.st === 2) { dy = Math.max(dy, -(db.y - (T.sea ?? db.y - 9)) - 2.2); rx *= .6; rz *= .6; }   // a floe tips and sinks into the water
          else if (q.st === 3) continue;
          else if (q.st === 4) dy = -(1 - q.v) * 9;
          const H = M4.chain(M4.T(p.x + p.tz * sx, db.y + dy, p.z - p.tx * sx), M4.RY(p.ang), M4.RX(rx), M4.RZ(rz));
          if (db.ice) { // a floe: snow on top, blue-green ice below, a crack across it when it's going
            GL.draw('box', M4.mul(H, M4.TRS(0, -.12, 0, 0, W + 1.4, .3, SL - .3)), j % 2 ? '#eef4f9' : '#e2ecf4', 1, 0, 0);
            GL.draw('box', M4.mul(H, M4.TRS(0, -1.2, 0, 0, W + .8, 2, SL - .6)), '#8fd0e0', 1, .05, 4);
            for (const sg of [-1, 1]) GL.draw('box', M4.mul(H, M4.TRS(sg * (W / 2 + .3), .3, 0, 0, .8, .6, SL - .6)), '#f4f8fb', 1, 0, 0);
            if (q.st === 1 || q.st === 2) for (let c = 0; c < 3; c++) GL.draw('box', M4.mul(H, M4.chain(M4.T((c - 1) * W * .25, .04, 0), M4.RY(.6 + c), M4.S(.1, .04, SL * .8))), '#3f6a88', 1, 0, 0, false);
            if (q.st === 2 && q.v < .4) for (let c = 0; c < 2; c++) G.particles.push({ x: p.x + (Math.random() - .5) * W, y: (T.sea ?? db.y - 9) + .4, z: p.z + (Math.random() - .5) * SL, vx: (Math.random() - .5) * 4, vy: 3 + Math.random() * 3, vz: (Math.random() - .5) * 4, life: .8, max: .8, col: '#e8f6ff', s: .6, g: 8, grow: 1.6, a: .7 });
            continue;
          }
          GL.draw('box', M4.mul(H, M4.TRS(0, -.9, 0, 0, W, 1.8, SL - .12)), j % 2 ? '#4f4b40' : '#48443a', 1, 0, 0);
          for (let c = 1; c < 4; c++) GL.draw('box', M4.mul(H, M4.TRS((c / 4 - .5) * W, .005, 0, 0, .12, .02, SL - .14)), '#4f4a3e', 1, 0, 0, false);   // the joints between the stones
          if (j % 3 === 1) GL.draw('box', M4.mul(H, M4.TRS(W * .3, .01, SL * .2, .4, 2.2, .02, 1.4)), '#5e7a42', 1, 0, 0, false);   // moss
          GL.draw('box', M4.mul(H, M4.TRS(0, -2.3, 0, 0, W * .8, 1.2, SL * .7)), '#48443a', 1, 0, 0);
          for (const sg of [-1, 1]) { GL.draw('box', M4.mul(H, M4.TRS(sg * (W / 2 - .3), .35, 0, 0, .6, .7, SL - .2)), '#5a5547', 1, 0, 0); GL.draw('box', M4.mul(H, M4.TRS(sg * (W / 2 - .3), .72, 0, 0, .66, .08, SL - .2)), '#4f7a2e', 1, 0, 0); }   // a low mossy parapet
          if (q.st === 1 || (q.st === 0 && ((t + k * 3.7) % 12 + 12) % 12 > 5.2)) for (let c = 0; c < 3; c++) GL.draw('box', M4.mul(H, M4.chain(M4.T((c - 1) * W * .25, .02, 0), M4.RY(.6 + c), M4.S(.08, .04, SL * .7))), '#3a3428', 1, 0, 0, false);   // cracks open up just before
          if (q.st === 2 && q.v < .5) for (let c = 0; c < 2; c++) GL.draw('lowsphere', M4.TRS(p.x + (Math.random() - .5) * W, db.y - 1 - q.v * 6, p.z + (Math.random() - .5) * SL, 0, 1.6, 1.2, 1.6), '#b9b2a2', .5, 0, 0, false);   // dust
        }
        return;
      }
      const a = T.dbA(k, t), Lf = (db.s1 - db.s0) / 2;
      for (const [q, flip] of [[T.S[db.i0], 0], [T.S[db.i1], Math.PI]]) {
        const W = q.E * 2, H = M4.chain(M4.T(q.x, db.y, q.z), M4.RY(q.ang + flip), M4.RX(-a));
        for (let j = 0; j < 6; j++) GL.draw('box', M4.mul(H, M4.TRS(0, -.35, Lf * (j + .5) / 6, 0, W, .7, Lf / 6 - .08)), j % 2 ? '#a8744a' : '#946339', 1, 0, 4);
        for (const sg of [-1, 1]) {
          GL.draw('box', M4.mul(H, M4.TRS(sg * (W / 2 - .2), .3, Lf / 2, 0, .35, .7, Lf)), '#5a4232', 1, 0, 4);
          const tip = M4.xform(H, sg * (W / 2 - .3), .3, Lf), top = [q.x + q.tz * sg * (q.E + 3.2) * (flip ? -1 : 1), db.y + 11, q.z - q.tx * sg * (q.E + 3.2) * (flip ? -1 : 1)];
          const d = v3.sub(top, tip), l = v3.len(d), mid = v3.mul(v3.add(top, tip), .5);
          GL.draw('box', M4.chain(M4.T(...mid), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.22, .22, l)), '#3a3f4a', 1, 0, 0);
        }
        GL.draw('box', M4.mul(H, M4.TRS(0, .05, Lf - .4, 0, W, .12, .6)), '#ffd23a', 1, .2, 0, false);
      }
    });
    for (let k = 0; k < T.boulders.length; k++) {
      const b = this.boulderAt(k, t); if (!b) continue;
      const R = M4.chain(M4.T(b.x, b.y, b.z), M4.RY(b.ang), M4.RX(b.roll));
      if (b.hay) { // a round hay bale, rolling end over end... well, rolling like a wheel, with its twine bands
        const H = M4.chain(M4.T(b.x, b.y, b.z), M4.RY(b.ang), M4.RX(-b.roll), M4.RZ(Math.PI / 2));
        GL.draw('cyl', M4.mul(H, M4.S(b.r * 2, 2.6, b.r * 2)), '#dcb24a', 1, 0, 0);
        GL.draw('cyl', M4.mul(H, M4.S(b.r * 1.7, 2.64, b.r * 1.7)), '#c99a35', 1, 0, 0);
        for (const o of [-.6, .6]) GL.draw('cyl', M4.mul(H, M4.TRS(0, o, 0, 0, b.r * 2.04, .12, b.r * 2.04)), '#8a5a2a', 1, 0, 0);
        for (let j = 0; j < 6; j++) GL.draw('box', M4.mul(H, M4.chain(M4.RY(j * 1.05), M4.T(b.r * .98, 0, 0), M4.S(.14, 2.5, .5))), '#e9c460', 1, 0, 0);   // straw texture round the outside
        continue;
      }
      if (b.idol) { // the temple ball: carved stone with bands of glyphs
        GL.draw('sphere', M4.mul(R, M4.S(b.r * 2, b.r * 2, b.r * 2)), '#857c66', 1, 0, 4);
        for (const o of [-.5, 0, .5]) GL.draw('cyl', M4.mul(R, M4.chain(M4.RZ(Math.PI / 2), M4.TRS(o * b.r, 0, 0, 0, b.r * 2 * Math.sqrt(1 - o * o) + .08, .45, b.r * 2 * Math.sqrt(1 - o * o) + .08))), o ? '#6a624e' : '#55703c', 1, 0, 4);
        for (let j = 0; j < 5; j++) GL.draw('lowsphere', M4.mul(R, M4.TRS(Math.cos(j * 2.3) * b.r * .75, Math.sin(j * 1.7) * b.r * .7, Math.sin(j * 2.3) * b.r * .7, 0, 1.6, 1.1, 1.5)), j % 2 ? '#5e7a42' : '#746b56', 1, 0, 4);   // moss and chips
        continue;
      }
      GL.draw('sphere', M4.mul(R, M4.S(BOULDER_R * 2, BOULDER_R * 2, BOULDER_R * 2)), '#8d877c', 1, 0, 4);
      for (let j = 0; j < 6; j++) GL.draw('sphere', M4.mul(R, M4.TRS(Math.cos(j * 2.1) * BOULDER_R * .8, Math.sin(j * 1.3) * BOULDER_R * .7, Math.sin(j * 2.1) * BOULDER_R * .75, 0, 2.4, 1.6, 2.2)), j % 2 ? '#7a7469' : '#a39d92', 1, 0, 4);
    }
    if (this.stands) this.drawStands(t);
    for (const b of (this.adBoards || []).concat(this.pinArt || [])) if (Ads.uv[b.ad]) GL.sprite(b.m, Ads.uv[b.ad]);
    this.drawFeatures(t);
    GL.draw(m.clouds, I, this.track.theme.night ? [.32, .26, .55] : [1, 1, 1], 1, this.track.theme.night ? .25 : .55, GL.MAT.PLAIN, false);
    if (m.veil && m.veil.count) GL.draw(m.veil, I, [1, 1, 1], .55, .75, GL.MAT.PLAIN, false);
    if (!['sat', 'moon', 'aurora', 'deep'].includes(this.track.theme.key)) { // flocks of birds circling over the track (not in space)
      const T2 = this.track, cx = T2.w * CELL / 2, cz = T2.h * CELL / 2;
      for (let f = 0; f < 3; f++) {
        const ang = t * (.05 + f * .015) * (f % 2 ? -1 : 1) + f * 2.1, rad = 120 + f * 70, fx0 = cx + Math.cos(ang) * rad, fz0 = cz + Math.sin(ang) * rad, fy = T2.midY + 35 + f * 12;
        const head = ang + (f % 2 ? -1 : 1) * Math.PI / 2;
        for (let b = 0; b < 7; b++) {
          const row = Math.ceil(b / 2), side = b % 2 ? 1 : -1, ox = -row * 3.2, oz = b ? side * row * 2.6 : 0;
          const c = Math.cos(-head), sn = Math.sin(-head), x = fx0 + ox * Math.sin(head) + oz * Math.cos(head), z = fz0 + ox * Math.cos(head) - oz * Math.sin(head);
          const bat = this.track.theme.key === 'haunt', flap = Math.sin(t * (bat ? 22 : 9) + b * 1.3 + f) * (bat ? .9 : .55), M = M4.chain(M4.T(x, fy + Math.sin(t * (bat ? 5 : 2) + b) * (bat ? 2 : .6), z), M4.RY(head + (bat ? Math.sin(t * 3 + b) * .4 : 0)));
          GL.draw('box', M4.mul(M, M4.TRS(0, 0, 0, 0, .35, .3, 1.1)), bat ? '#120f16' : '#2a2d33', 1, 0, 0, false);
          for (const sg of [-1, 1]) GL.draw(bat ? 'wedge' : 'box', M4.mul(M, M4.chain(M4.RZ(sg * flap), M4.T(sg * 1, 0, 0), M4.S(2, .08, bat ? 1 : .6))), bat ? '#1a1620' : '#3a3f4a', 1, 0, 0, false);
        }
      }
    }
    if (this.track.theme.key === 'aurora' || this.track.theme.key === 'deep') this.drawSeaLife(t);
    if (m.glass.count && !noRoof) GL.draw(m.glass, I, [1, 1, 1], .42, .25, GL.MAT.GLOSS, false);
    if (this.earth) { // space: Earth's thin blue atmosphere, a nebula across the sky, the sun blazing
      const E = this.earth, eye = (G.cam && G.cam.eye) || [E.x, 0, E.z];
      GL.draw('sphere', M4.TRS(E.x, E.y, E.z, 0, E.r * 2.05, E.r * 2.05, E.r * 2.05), '#4aa3ff', .22, 1, 0, false);
      const NB = [[-1, .35, .2, '#7a3cff', 1300], [-.6, .5, -.8, '#ff3c9e', 1000], [.3, .25, -1, '#3c7aff', 1400], [.9, .45, .3, '#3cffd2', 900], [-.2, .7, .9, '#b04cff', 1100], [.6, .15, .9, '#ff7a3c', 800]];
      for (const [dx, dy, dz, c, sz] of NB) { const l = Math.hypot(dx, dy, dz); GL.puff(eye[0] + dx / l * 2300, eye[1] + dy / l * 2300, eye[2] + dz / l * 2300, sz, sz * .7, c, .3, 1, 0, sz); }
      const L = GL.LIGHT; GL.puff(eye[0] + L[0] * 2400, eye[1] + L[1] * 2400, eye[2] + L[2] * 2400, 260, 260, '#fff3d0', .9, 1, 0, 1); GL.puff(eye[0] + L[0] * 2400, eye[1] + L[1] * 2400, eye[2] + L[2] * 2400, 700, 700, '#ffd89a', .25, 1, 0, 2);
    }
    if (this.station) { // solar surges: the wing's cells blaze gold with a bright wave rolling along them; amber edge flashes warn it's coming
      const T2 = this.track, S2 = T2.S, N2 = S2.length;
      if (!this.panelSpans) { this.panelSpans = []; for (let i = 0; i < N2; i++) { const id = S2[i].panel; if (!id) continue; let e = i; while (e + 1 < N2 && S2[e + 1].panel === id) e++; this.panelSpans.push({ id, i0: i, i1: e }); i = e; } }
      for (const sp of this.panelSpans) {
        const g = T2.solar(sp.id, t), warn = T2.solarWarn(sp.id, t);
        if (g > 0) { const L = sp.i1 - sp.i0, front = sp.i0 + ((t * 1.6) % 1) * L;
          for (let i = sp.i0; i < sp.i1; i += 3) { const p = S2[i], wv = Math.max(0, 1 - Math.abs(i - front) / 10);
            GL.draw('box', M4.TRS(p.x, p.y + .06, p.z, p.ang, p.E * 2 - 1, .02, 6.1), wv > .3 ? '#fff6c8' : '#ffb020', (.22 + wv * .5) * g, 1, 0, false); }
        } else if (warn && (t * 6 | 0) % 2) for (let i = sp.i0; i < sp.i1; i += 6) { const p = S2[i]; for (const sg of [-1, 1]) GL.draw('box', M4.TRS(p.x + p.tz * sg * (p.E - .25), p.y + .2, p.z - p.tx * sg * (p.E - .25), p.ang, .5, .3, 11), '#ffb02a', 1, 1, 0, false); }
      }
    }
    if (this.station) { // the station's habitat ring, slowly turning, on four spokes
      const st = this.station, rot = t * .04, R = st.R || 175;
      for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283 + rot, a2 = a + 6.283 / 72;
        GL.draw('box', M4.TRS(st.x + Math.cos(a2) * R, st.y, st.z + Math.sin(a2) * R, -a2, 22, 26, 2 * Math.PI * R / 36 + .6), k % 2 ? '#e6eaf0' : '#d6dbe3', 1, 0, GL.MAT.GLOSS);
        if (k % 3 === 0) GL.draw('box', M4.TRS(st.x + Math.cos(a2) * (R + 11.2), st.y + 3, st.z + Math.sin(a2) * (R + 11.2), -a2, .4, 4, 30), '#ffe2a0', 1, 1, 0, false); }
      for (let k = 0; k < 4; k++) { const a = k * 1.5708 + rot; GL.draw('box', M4.TRS(st.x + Math.cos(a) * (R + 100) / 2, st.y, st.z + Math.sin(a) * (R + 100) / 2, -a, R - 100, 9, 9), '#c9d0db', 1, 0, GL.MAT.GLOSS); }
    }
    this.track.spins.forEach((sp, k) => {
      const saved = this.track.time; this.track.time = t;
      this.buildTerrain(k);                       // the floor twists, so it's rebuilt every frame
      this.track.time = saved;
      GL.draw(m.spinRoad[k], I, [1, 1, 1], 1, 0, GL.MAT.ROAD);
      GL.draw(m.spinGround[k], I, [1, 1, 1], 1, 0, GL.MAT.GROUND);
      GL.draw(m.tube[k], spinMatrix(sp, t * .9), [1, 1, 1], 1, .1, GL.MAT.GLOSS);
    });
    this.track.rollers.forEach((ro, k) => GL.draw(m.drum[k], spinMatrix(ro, ro.w * t), [1, 1, 1], 1, 0, GL.MAT.GLOSS));
  }
}

// ---------------- drawing pieces ----------------
const PAL = { metal: '#4a5160', dark: '#262a33', red: '#ff2a3d', hot: '#ff6b2a', yellow: '#ffd23a', cyan: '#33e6ff', steel: '#c9d1dc' };
function easeBack(k) { k = Math.min(1, Math.max(0, k)); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); }
function drawBeam(x1, z1, x2, z2, y, th, col, alpha, emis = 1, y2) {
  y2 = y2 ?? y;
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
  GL.draw('box', M4.TRS((x1 + x2) / 2, (y + y2) / 2, (z1 + z2) / 2, Math.atan2(-dz, dx), L, th, th), col, alpha, emis, 0, false);
}
function stripes(D, L, w, lz, ly, h, n) {
  for (let i = 0; i < n; i++) D('box', L((i + .5) / n * w - w / 2, ly, lz, w / n + .01, h, .12), i % 2 ? '#1b1b1b' : PAL.yellow);
}

function drawPiece(p, t, alpha = 1, now = 0) {
  if (!(now - p.born >= -.01) || now - p.born > 1e5) p.born = now - 1;
  const pop = alpha < 1 ? 1 : easeBack((now - p.born) / .35);
  const yaw = p.yaw, by = p.by;
  const base = M4.chain(M4.T(p.x, by, p.z), M4.fromQuat(p.tq || [0, 0, 0, 1], 0, 0, 0), M4.TRS(0, 0, 0, yaw, pop, pop, pop));
  const L = (lx, ly, lz, sx, sy, sz, ry = 0) => M4.mul(base, M4.TRS(lx, ly, lz, ry, sx, sy, sz));
  const D = (mesh, m, col, emis = 0, a = 1, mat = 0) => GL.draw(mesh, m, col, Math.min(alpha, a), emis, mat);
  const B = (...ms) => M4.chain(base, ...ms);
  const hw = p.lw / 2, hd = p.ld / 2;
  // a bolted steel base plate, so every trap sits on the road the same tidy way
  const plate = (w, d, col = '#2b2f38') => {
    D('box', L(0, .1, 0, w, .2, d), col, 0, 1, 4);
    D('box', L(0, .22, 0, w - .5, .05, d - .5), '#3a3f4a', 0, 1, 4);
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) D('cyl', L(i * (w / 2 - .4), .27, j * (d / 2 - .4), .32, .1, .32), '#aab3c2', 0, 1, 4);
  };
  const beacon = (x, y, z, on) => { D('cyl', L(x, y, z, .5, .3, .5), '#1b1b1b'); D('sphere', L(x, y + .35, z, .55, .55, .55), on ? '#ff3b2f' : '#6a1a14', on ? 1 : .1, 1, 4); };
  switch (p.type) {
    case 'saw': {
      plate(p.lw, 2.6);
      D('box', L(0, .28, 0, p.lw - 1.2, .1, .7), '#0c0d10');
      stripes(D, L, p.lw - .4, 1.25, .45, .35, 14); stripes(D, L, p.lw - .4, -1.25, .45, .35, 14);
      for (const s of [-1, 1]) { D('box', L(s * (hw - .5), .8, 0, 1, 1.4, 2.6), PAL.yellow, 0, 1, 4); beacon(s * (hw - .5), 1.5, 0, (now * 4 | 0) % 2 === (s > 0 ? 1 : 0)); }
      const m = B(M4.T(Haz.sawX(p, t), 2.6, 0), M4.RX(Math.PI / 2), M4.RY(t * 14));
      D('cyl', M4.mul(m, M4.S(5.2, .25, 5.2)), PAL.steel, 0, 1, 4);
      D('cyl', M4.mul(m, M4.S(1.4, .5, 1.4)), PAL.red, .3, 1, 4);
      for (let i = 0; i < 14; i++) D('box', M4.chain(m, M4.RY(i / 14 * Math.PI * 2), M4.T(2.7, 0, 0), M4.RY(.6), M4.S(.7, .22, .45)), '#eef2f6', 0, 1, 4);
      break;
    }
    case 'spikes': { // a steel grate; spears punch up through the holes
      const h = Haz.spikeH(p, t), warn = Haz.spikeWarn(p, t);
      plate(p.lw, p.ld, '#24282f');
      stripes(D, L, p.lw, hd - .1, .3, .14, 10); stripes(D, L, p.lw, -hd + .1, .3, .14, 10);
      for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const x = i * (p.lw - 1.4) / 6, z = j * (p.ld - 1.4) / 4;
        D('cyl', L(x, .26, z, .9, .04, .9), '#0b0c0f');
        if (h > 0) { D('cone', L(x, .25 + h * .9, z, .55, h * 1.8, .55), h > .5 ? '#e6ebf2' : '#8a93a3', h > .5 ? .08 : 0, 1, GL.MAT.GLOSS); D('cyl', L(x, .3 + h * .2, z, .7, h * .4 + .02, .7), '#3a3f4a', 0, 1, 4); } }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) D('sphere', L(sx * (hw - .3), .35, sz * (hd - .3), .5, .5, .5), warn && (now * 8 | 0) % 2 ? PAL.red : '#4a1412', warn && (now * 8 | 0) % 2 ? 1 : 0, 1, 0);
      break;
    }
    case 'crusher': {
      const y = Haz.crushY(p, t), warn = Haz.crushShake(p, t), sh = warn ? Math.sin(t * 90) * .15 : 0;
      for (const [i, j] of [[-1,-1],[1,-1],[-1,1],[1,1]]) D('box', L(i * (hw - .3), 4.3, j * (hd - .3), .6, 8.6, .6), PAL.metal, 0, 1, 4);
      D('box', L(0, 8.6, 0, p.lw + .2, .6, p.ld + .2), PAL.metal, 0, 1, 4);
      beacon(hw - .3, 8.9, hd - .3, warn && (now * 8 | 0) % 2); beacon(-hw + .3, 8.9, -hd + .3, warn && (now * 8 | 0) % 2);
      plate(p.lw + .4, p.ld + .4, '#232730');
      D('cyl', L(0, (y + 9.6) / 2, 0, 1.2, Math.max(.1, 8.6 - y - 1), 1.2), PAL.steel, 0, 1, 4);
      D('box', L(sh, y + 1, 0, p.lw - 1.2, 2, p.ld - 1.2), '#3a3f4a', 0, 1, 4);
      D('box', L(sh, y + .2, 0, p.lw - 1, .4, p.ld - 1), PAL.yellow);
      D('box', L(0, .06, 0, p.lw - 1, .12, p.ld - 1), '#1b1b1b');
      break;
    }
    case 'cannon': {
      const kick = Math.max(0, 1 - (t - (p.fired ?? -9)) * 5) * .7;
      plate(4, 4); D('cyl', L(0, .45, 0, 3.2, .3, 3.2), '#3a3f4a', 0, 1, 4);
      for (const s of [-1, 1]) D('cyl', B(M4.T(s * 1.5, 1, -.3), M4.RZ(Math.PI / 2), M4.S(1.6, .4, 1.6)), '#6b4a2b');
      D('sphere', L(0, 1.6, -.4, 2.2, 1.9, 2.4), '#1f232b', 0, 1, 4);
      D('cyl', B(M4.T(0, 1.9, 1 - kick), M4.RX(Math.PI / 2), M4.S(1.2, 3, 1.2)), '#1a1d24', 0, 1, 4);
      D('cyl', B(M4.T(0, 1.9, 2.6 - kick), M4.RX(Math.PI / 2), M4.S(1.5, .4, 1.5)), PAL.metal, 0, 1, 4);
      break;
    }
    case 'pit': {
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        D('box', L(sx * hw, -3, sz * hd, sx ? .3 : p.lw, 6, sz ? .3 : p.ld), '#120f0e');
        D('box', L(sx * (hw + .2), .08, sz * (hd + .2), sx ? .5 : p.lw + .8, .16, sz ? .5 : p.ld + .8), sx ? PAL.yellow : '#222');
      }
      break;
    }
    case 'dozer': { // rails across the road, a big yellow blade riding them
      const b = Haz.dozer(p, t), moving = Math.abs(b.v) > .5;
      for (const sz of [-1, 1]) { D('box', L(0, .12, sz * (hd - .35), p.lw, .24, .5), '#5b6270'); D('box', L(0, .26, sz * (hd - .35), p.lw, .06, .2), '#9aa3b2'); }
      for (const sx of [-1, 1]) { D('box', L(sx * (hw + .6), 1.3, 0, 1.2, 2.6, p.ld), '#3a3f4a', 0, 1, 4); D('sphere', L(sx * (hw + .6), 2.9, 0, .5, .5, .5), moving ? PAL.red : '#ffb347', moving ? (now * 6 | 0) % 2 : .4, 1, 4); }
      D('box', L(b.x, 1.5, 0, .9, 2.8, p.ld - 1), PAL.yellow, 0, 1, 4);
      for (let k = -3; k <= 3; k++) D('box', L(b.x, 1.5 + (k % 2) * .5, k * (p.ld - 1) / 7.5, .95, .35, .7), '#1b1d22', 0, 1, 4);
      for (const sz of [-1, 1]) D('box', L(b.x, .45, sz * (hd - .35), 1.6, .5, .8), '#2a2d33', 0, 1, 4);
      D('box', L(b.x - Math.sign(b.x || 1) * .9, 1.2, 0, 1.2, .9, 2.2), '#3a3f4a', 0, 1, 4);   // the ram behind it
      break;
    }
    case 'turntable': { // a big spinning disc: stripes go round with it
      const a = now * Haz.spinRate(p), R = hw - .2;
      D('cyl', L(0, .02, 0, R * 2 + .8, .12, R * 2 + .8), '#2a2d33');
      D('cyl', L(0, .06, 0, R * 2, .1, R * 2), '#5b6270', 0, 1, 4);
      for (let k = 0; k < 8; k++) { const ang = a + k * Math.PI / 4; D('box', B(M4.T(Math.sin(ang) * R / 2, .12, Math.cos(ang) * R / 2), M4.RY(ang), M4.S(.5, .04, R - .3)), k % 2 ? PAL.yellow : '#ffffff', .1); }
      for (let k = 0; k < 4; k++) { const ang = a + k * Math.PI / 2 + .4; D('cone', B(M4.T(Math.sin(ang) * R * .8, .14, Math.cos(ang) * R * .8), M4.RY(ang + Math.PI / 2 * Math.sign(Haz.spinRate(p))), M4.RX(Math.PI / 2), M4.S(1.3, 1.6, .05)), PAL.red, .3); }
      D('cyl', L(0, .15, 0, 2.4, .1, 2.4), '#c9d1dc', 0, 1, 4);
      break;
    }
    case 'crumble': { // cracked slabs that fall away and come back
      const [st, k] = Haz.crumble(p, t), nx = 4, nz = 3, sw = p.lw / nx, sd = p.ld / nz;
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) D('box', L(sx * hw, -5, sz * hd, sx ? .4 : p.lw, 10, sz ? .4 : p.ld), '#5a4030');
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1, x = -hw + sw * (i + .5), z = -hd + sd * (j + .5);
        const sl = Haz.crumbleSlab(p, t, i, j); let y = -.2 + sl.y, rx = sl.rx, rz = sl.rz;
        if (st === 'shake') { y += Math.sin(now * 60 + i * 3 + j) * .08 * (.4 + k) - k * .12; rx = (h - .5) * .08 * k; }
        if (y < -60) continue;
        D('box', M4.mul(base, M4.chain(M4.T(x, y, z), M4.RX(rx), M4.RZ(rz), M4.S(sw - .12, .4, sd - .12))), '#4a4f59', 0, 1, 4);
        if (st !== 'gone') for (let c = 0; c < 2; c++) D('box', M4.mul(base, M4.chain(M4.T(x + (h - .5) * sw * .5, y + .21, z + (c - .5) * sd * .4), M4.RY(h * 3 + c), M4.S(sw * .6, .02, .08))), '#16181d');
      }
      if (st === 'ok') for (const sz of [-1, 1]) stripes(D, L, p.lw, sz * (hd + .2), .02, .05, 10);
      break;
    }
    case 'tornado': { // a swirling funnel that wanders about
      const [tx, tz] = Haz.twister(p, t);
      for (let k = 0; k < 9; k++) {
        const r = 1.2 + k * .55, y = .6 + k * 1.5, ang = now * (5 - k * .25) + k, wob = Math.sin(now * 2 + k) * .4;
        D('cyl', L(tx + Math.sin(ang) * wob, y, tz + Math.cos(ang) * wob, r * 2, 1.3, r * 2), k % 2 ? '#d7dbe2' : '#aeb5bf', .28, .25, 0);
      }
      for (let k = 0; k < 10; k++) { const a = now * 4 + k * .63, r = 2 + (k % 3) * 1.4, y = 1 + (k * 1.7 % 9);
        D('box', L(tx + Math.sin(a) * r, y, tz + Math.cos(a) * r, .5, .3, .4, a), ['#7a5a3a', '#3a6b3a', '#9aa3b2'][k % 3], 0, 1, 4); }
      D('cyl', L(tx, .05, tz, 9, .05, 9), '#c9b48a', .25, 0, 0);
      break;
    }
    case 'trapdoor': { // a steel-lined shaft with two hinged flaps that swing down
      const op = Haz.door(p, t), warn = !op && ((t + p.ph) % 4.4) > 1.9, ang = op * 1.45;
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        D('box', L(sx * hw, -4, sz * hd, sx ? .3 : p.lw, 8, sz ? .3 : p.ld), '#16181d');
        D('box', L(sx * (hw + .25), .08, sz * (hd + .25), sx ? .5 : p.lw + 1, .16, sz ? .5 : p.ld + 1), PAL.yellow);
      }
      stripes(D, L, p.lw + 1, hd + .25, .5, .18, 12); stripes(D, L, p.lw + 1, -hd - .25, .5, .18, 12);
      D('box', L(0, -7.9, 0, p.lw, .2, p.ld), '#0a0b0d');
      for (const sg of [-1, 1]) { // each flap hinges on its outer edge
        const H = B(M4.T(sg * hw, -.02, 0), M4.RZ(sg * ang), M4.T(-sg * hw / 2, 0, 0));
        D('box', M4.mul(H, M4.S(hw - .04, .14, p.ld - .1)), '#5b6270', 0, 1, 4);
        for (let k = -2; k <= 2; k++) D('box', M4.mul(H, M4.TRS(0, .08, k * p.ld / 5.5, 0, hw - .6, .03, .25)), '#7c8494', 0, 1, 4);
        D('box', M4.mul(H, M4.TRS(sg * (hw / 2 - .25), .09, 0, 0, .3, .03, p.ld - .4)), warn || op ? PAL.red : '#3a3f4a', warn ? (now * 8 | 0) % 2 : 0, 1, 4);
      }
      break;
    }
    case 'claw': { // a gantry crane over the road, its claw grabs and lifts
      const top = 12, legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (const [i, j] of legs) {
        D('box', L(i * (hw - .4), top / 2, j * (hd - .4), .7, top, .7), PAL.yellow, 0, 1, 4);
        D('box', L(i * (hw - .4), .2, j * (hd - .4), 1.4, .4, 1.4), '#2b2f38', 0, 1, 4);
      }
      for (const i of [-1, 1]) D('box', L(i * (hw - .4), top + .3, 0, .8, .8, p.ld), PAL.yellow, 0, 1, 4);
      for (const j of [-1, 1]) D('box', L(0, top + .3, j * (hd - .4), p.lw, .7, .7), PAL.yellow, 0, 1, 4);
      D('box', L(0, top + .35, 0, .5, .5, p.ld - 1), '#2a2d33', 0, 1, 4);
      for (let k = 0; k < 3; k++) D('cone', B(M4.T(0, .32, -hd + 4 + k * 3.6), M4.RX(Math.PI / 2), M4.S(1.4, 1.8, .08)), PAL.yellow, .3, 1, 0);  // arrows: it carries this way
      // where's the claw? holding a car, or idling over the pick-up spot
      let held = null, hl = null;
      for (const c of G.cars) {
        if (!c.alive) continue;
        if (c.grab && c.grab.id === p.id) { held = c; break; }
        if (c.remote) { const [lx, lz] = toLocal(p, c.x, c.z); if (Math.abs(lx) < 4 && Math.abs(lz) < hd && c.y - by > 3) { held = c; break; } }
      }
      let cx = 0, cz = -hd + 4.2, cy = 9.5 + Math.sin(now * 1.5 + p.ph) * .4, shut = false;
      if (held) { [cx, cz] = toLocal(p, held.x, held.z); cy = held.y - by + 1.6; shut = true;
        if (held.grab) { const u = t - held.grab.t0; if (u < .35) cy = 9.5 - (9.5 - (held.y - by + 1.6)) * (u / .35); } }
      D('box', L(cx, top - .3, cz, 1.6, .7, 1.6), '#3a3f4a', 0, 1, 4);              // trolley
      D('box', L(cx, (top + cy) / 2, cz, .1, top - cy, .1), '#1b1d22');            // cable
      D('cyl', L(cx, cy + .3, cz, 1.3, .5, 1.3), '#c9d1dc', 0, 1, 4);
      D('sphere', L(cx, cy + .65, cz, .5, .5, .5), PAL.red, .4, 1, 4);
      for (let k = 0; k < 4; k++) { // four fingers, open or clamped
        const a = k * Math.PI / 2 + .785, sp = shut ? .25 : .85;
        D('box', M4.mul(base, M4.chain(M4.T(cx + Math.sin(a) * .6, cy, cz + Math.cos(a) * .6), M4.RY(a), M4.RX(sp), M4.T(0, -.75, 0), M4.S(.22, 1.5, .3))), '#5b6270', 0, 1, 4);
      }
      break;
    }
    case 'paint': { // a squat cannon full of paint, turning to aim
      plate(4, 4);
      D('cyl', L(0, .9, 0, 3, 1.2, 3), '#ff3bd4', .05, 1, 4);
      for (let k = 0; k < 5; k++) D('sphere', L(Math.cos(k * 1.3) * 1.1, 1.5, Math.sin(k * 1.3) * 1.1, .7, .3, .7), ['#3ddc84', '#ffd23a', '#2f8cff', '#ff4d5e', '#a14bff'][k], .1, 1, 4);
      const aim = (p.aim ?? 0) - yaw, kick = Math.max(0, 1 - (t - (p.blob ? p.blob.t : -9)) * 4);
      const H = B(M4.T(0, 2.2, 0), M4.RY(aim), M4.RX(-.45));
      D('cyl', M4.mul(H, M4.chain(M4.T(0, 0, 1.1 - kick * .4), M4.RX(Math.PI / 2), M4.S(1, 2.4, 1))), '#2a2d33', 0, 1, 4);
      D('cyl', M4.mul(H, M4.chain(M4.T(0, 0, 2.35 - kick * .4), M4.RX(Math.PI / 2), M4.S(1.25, .3, 1.25))), '#ff3bd4', .2, 1, 4);
      D('sphere', M4.mul(H, M4.TRS(0, 0, 0, 0, 1.4, 1.4, 1.4)), '#3a3f4a', 0, 1, 4);
      if (p.blob && !p.blob.done) { // the blob in flight
        const f = Math.min(1, (t - p.blob.t) / p.blob.T), A = p.blob.from, Bp = p.blob.at;
        const P = [A[0] + (Bp[0] - A[0]) * f, A[1] + (Bp[1] - A[1]) * f + Math.sin(f * Math.PI) * 4, A[2] + (Bp[2] - A[2]) * f];
        GL.draw('sphere', M4.TRS(P[0], P[1], P[2], now * 9, 1.1, .9, 1.1), '#ff3bd4', 1, .2, 4);
      }
      break;
    }
    case 'tnt': { // a crate of dynamite with a bundle on top, fuse fizzing
      if (p.exploded) { D('cyl', L(0, .05, 0, 6, .1, 6), '#1a1512'); for (let k = 0; k < 6; k++) D('box', L(Math.sin(k * 2.1) * 2.4, .15, Math.cos(k * 1.7) * 2.4, .9, .12, .3, k), '#3a2a1a'); break; }
      D('box', L(0, 1.05, 0, 4.2, 2.1, 4.2), '#a5733f', 0, 1, 0);
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) D('box', L(i * 2.05, 1.05, j * 2.05, .28, 2.14, .28), '#6b4a2a', 0, 1, 0);
      for (const y of [.12, 2.02]) for (const sg of [-1, 1]) { D('box', L(0, y, sg * 2.05, 4.2, .2, .2), '#6b4a2a'); D('box', L(sg * 2.05, y, 0, .2, .2, 4.2), '#6b4a2a'); }
      // TNT stencilled on all four sides in red
      for (let f2 = 0; f2 < 4; f2++) { const ry2 = f2 * Math.PI / 2, F = (x, y, w, h) => D('box', M4.chain(base, M4.RY(ry2), M4.TRS(x, 1.3 + y, 2.13, 0, w, h, .03)), '#d6262e', .05);
        F(-1.05, .35, .9, .2); F(-1.05, -.1, .22, .7); F(1.05, .35, .9, .2); F(1.05, -.1, .22, .7); F(-.32, 0, .2, .9); F(.32, 0, .2, .9); D('box', M4.chain(base, M4.RY(ry2), M4.T(0, 1.3, 2.13), M4.RZ(.62), M4.S(.2, 1, .03)), '#d6262e', .05); }
      for (let k = 0; k < 7; k++) { const an = k / 7 * 6.28, r2 = k === 6 ? 0 : .45; D('cyl', L(Math.cos(an) * r2, 2.75, Math.sin(an) * r2, .36, 1.3, .36), '#c4262e', 0, 1, 4); }
      D('cyl', L(0, 2.7, 0, 1.35, .22, 1.35), '#2a2d33', 0, 1, 4);
      D('box', L(1.3, 2.45, 1.3, .9, .7, .7), '#2a2d33', 0, 1, 4); D('box', L(1.3, 3.1, 1.3, .08, .9, .08), PAL.steel); D('box', L(1.3, 3.55, 1.3, .7, .1, .1), '#c4262e');
      D('cyl', L(0, 3.55, 0, .08, .4, .08), '#c9b07a');
      D('sphere', L(0, 3.8, 0, .3, .3, .3), (now * 12 | 0) % 2 ? '#fff0a0' : PAL.hot, 1, 1, 0);
      if (Math.random() < .5) { const [wx, wz] = toWorld(p, 0, 0); G.particles.push({ x: wx, y: by + 3.8 * pop, z: wz, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 2, vz: (Math.random() - .5) * 3, life: .3, max: .3, col: '#ffcf5a', s: .1, emis: 1 }); }
      break;
    }
    case 'wrecking': {
      const b = wreckBall(p, t);
      for (const s of [-1, 1]) {
        D('box', L(s * (hw - .5), 7, 0, 1, 14, 1), '#d9b84a', 0, 1, 4);
        D('box', L(s * (hw - .5), 6, 1.6, .5, 12, .5), '#b8973a');
        D('box', L(s * (hw - .5), 6, -1.6, .5, 12, .5), '#b8973a');
        D('box', L(s * (hw - .5), .3, 0, 2, .6, 4), PAL.dark);
      }
      D('box', L(0, 14, 0, p.lw, 1, 1.2), '#d9b84a', 0, 1, 4);
      const [px, pz] = toWorld(p, 0, 0), top = by + WRECK_TOP * pop;
      for (let k = 0; k < 14; k++) {
        const f = (k + .5) / 14;
        D('sphere', M4.TRS(px + (b.x - px) * f, top + (b.y - top) * f, pz + (b.z - pz) * f, 0, .55, .75, .55), '#5a606c', 0, 1, 4);
      }
      D('sphere', M4.TRS(b.x, b.y, b.z, 0, 4.4 * pop, 4.4 * pop, 4.4 * pop), '#25282f', 0, 1, 4);
      D('sphere', M4.TRS(b.x, b.y + 2.1 * pop, b.z, 0, 1, 1, 1), PAL.metal);
      break;
    }
    case 'windmill': {
      const a = Haz.mill(p, t);
      plate(4.4, 4.4); beacon(0, 3.4, 0, (now * 3 | 0) % 2);
      D('cyl', L(0, 1.5, 0, 2, 3, 2), '#e9ecf1', 0, 1, 4);
      D('cyl', L(0, 3.1, 0, 2.6, .4, 2.6), PAL.red, .1, 1, 4);
      for (let k = 0; k < 3; k++) {
        const ang = a + k * 2.094;
        for (let s = 0; s < 4; s++) {
          const r0 = 1.4 + s * (MILL_R - 1.4) / 4 + .9;
          D('box', L(Math.cos(ang) * r0, 1.3, Math.sin(ang) * r0, (MILL_R - 1.4) / 4 + .05, 1.3, .7, -ang), s % 2 ? '#ffffff' : PAL.red, 0, 1, 4);
        }
      }
      break;
    }
    case 'fan': {
      D('box', L(0, .05, 2, p.lw - .5, .1, p.ld - 4), '#7fd6ff', .5, .18);
      for (let k = 0; k < 5; k++) {
        const u = (t * 1.6 + k / 5) % 1, lz = -hd + 3 + u * (p.ld - 3);
        for (const lx of [-2.4, 0, 2.4]) D('box', L(lx + Math.sin(k * 7 + lx) * .6, 1 + (k % 3) * .9, lz, .12, .12, 2.6), '#ffffff', 1, .5 * (1 - u));
      }
      const hub = B(M4.T(0, 2.4, -hd + 1.6), M4.RX(Math.PI / 2));
      D('cyl', M4.mul(hub, M4.S(5.4, 1.2, 5.4)), '#2f3542', 0, 1, 4);
      D('cyl', M4.mul(hub, M4.S(4.8, 1.3, 4.8)), '#0b0d12');
      for (let k = 0; k < 4; k++) D('box', M4.chain(hub, M4.RY(t * 18 + k * Math.PI / 2), M4.T(1.1, .2, 0), M4.RX(.5), M4.S(2, .1, .9)), PAL.steel, 0, 1, 4);
      D('box', L(0, .6, -hd + 1.6, 3, 1.2, 2), PAL.dark);
      break;
    }
    case 'flame': { // a row of burner nozzles: pilot lights, a flicker of warning, then columns of fire
      const st = Haz.flame(p, t), n = 6;
      plate(p.lw, p.ld);
      stripes(D, L, p.lw, hd - .05, .3, .14, 14); stripes(D, L, p.lw, -hd + .05, .3, .14, 14);
      D('box', L(0, .35, 0, p.lw - .6, .15, .5), '#5a3a2a', 0, 1, 4);   // the fuel line
      for (let i = 0; i < n; i++) {
        const x = -hw + (i + .5) * p.lw / n, [wx, wz] = toWorld(p, x, 0);
        D('cyl', L(x, .5, 0, 1.3, .6, 1.3), '#3a3f4a', 0, 1, 4); D('cyl', L(x, .82, 0, 1, .06, 1), '#15171c');
        for (let k = 0; k < 4; k++) D('box', L(x, .86, 0, .9, .04, .08, k * .785), '#5b6270');
        GL.puff(wx, by + 1.05, wz, .35, .5, '#5fb0ff', alpha * .9, 2, 0, i);
        if (st === -1) GL.puff(wx, by + 1.3, wz, .8, 1.3, '#ff9a3a', alpha * ((now * 10 | 0) % 2 ? .9 : .4), 2, 0, i + 3);
        if (st === 1) for (let k = 0; k < 4; k++) { const f = (now * 2.2 + k / 4 + i * .13) % 1; GL.puff(wx + Math.sin(now * 9 + k + i) * .3 * f, by + 1.2 + f * 6.5, wz, 1.6 + f * 1.6, 2.4 + f * 1.6, f < .4 ? '#ffd27a' : '#ff6a1f', alpha * (1 - f * .7), 2, f * 3, i * 7 + k); }
      }
      break;
    }
    case 'geyser': { // a steaming vent in a crust of dark rock; it glows and rumbles, then blasts
      const st = Haz.geyser(p, t), sh = st === -1 ? Math.sin(now * 60) * .05 : 0;
      for (let k = 0; k < 11; k++) { const an = k / 11 * Math.PI * 2, r2 = 2.3 + (k % 3) * .25; D('lowsphere', L(Math.cos(an) * r2 + sh, .25, Math.sin(an) * r2, 1.5 - (k % 2) * .3, .7 + (k % 3) * .15, 1.3, an), k % 2 ? '#4a4440' : '#5c5550', 0, 1, 0); }
      D('cyl', L(0, .2, 0, 3.8, .12, 3.8), st === -1 ? '#ff7a2a' : '#3a2f28', st === -1 ? .5 + .4 * Math.sin(now * 20) : 0);
      D('cyl', L(0, .28, 0, 2, .08, 2), '#120e0c'); D('cyl', L(0, .3, 0, 2.2, .06, 2.2), '#7a6a58', 0, .7);
      if (st === 0) for (let k = 0; k < 3; k++) { const f = (now * .5 + k / 3) % 1; D('sphere', L(Math.sin(k * 3) * .4, .6 + f * 3, 0, .6 + f, .6 + f, .6 + f), '#e8eef2', 0, .35 * (1 - f)); }
      if (st === 1) for (let k = 0; k < 14; k++) { const f = (now * 2.4 + k / 14) % 1, r = 1.4 + f * 2.6; D('sphere', L(Math.sin(now * 7 + k) * .4 * f, .5 + f * 14, Math.cos(now * 6 + k) * .4 * f, r, r * 1.2, r), f < .3 ? '#ffffff' : '#dfe7ec', .1, .85 - f * .5); }
      break;
    }
    case 'piston': { // three hydraulic rams set in steel collars
      plate(p.lw, p.ld); stripes(D, L, p.lw, hd - .1, .3, .14, 12); stripes(D, L, p.lw, -hd + .1, .3, .14, 12);
      for (let k = 0; k < 3; k++) { const h = Haz.piston(p, t, k), x = (k - 1) * p.lw / 3, warn = ((t + p.ph + k * 1.1) % 3.3) > .9 && h === 0;
        for (const [cx, cz, sx, sz] of [[0, 1.7, 4.8, .3], [0, -1.7, 4.8, .3], [2.3, 0, .3, 3.7], [-2.3, 0, .3, 3.7]]) D('box', L(x + cx, .36, cz, sx, .22, sz), '#5b6270', 0, 1, 4);
        D('box', L(x, .27, 0, 4.4, .06, 3.2), '#15171c');
        if (h > 0) { D('box', L(x, h * 1.4, 0, 4.2, h * 2.8, 3), '#8a93a3', 0, 1, 4); D('box', L(x, h * 2.8 + .05, 0, 4.25, .14, 3.05), PAL.yellow, 0, 1, 4);
          for (let j = -2; j <= 2; j++) D('box', L(x + j * .85, h * 2.8 + .13, 0, .42, .04, 3.06), '#1b1b1b');
          D('cyl', L(x, Math.max(.3, h * 1.4 - .4), 0, 1.4, Math.max(.1, h * 2.8 - .6), 1.4), PAL.steel, 0, 1, GL.MAT.GLOSS); }
        D('sphere', L(x, .45, 1.9, .35, .35, .35), warn ? '#ff3b2f' : '#5a1a14', warn && (now * 8 | 0) % 2 ? 1 : .05, 1, 4); }
      break;
    }
    case 'conveyor': {
      D('box', L(0, .1, 0, p.lw, .2, p.ld), '#2b2f38', 0, 1, 4);
      for (const sg of [-1, 1]) D('box', L(sg * (hw - .3), .35, 0, .6, .5, p.ld), PAL.yellow, 0, 1, 4);
      D('box', L(0, .22, 0, p.lw - 1.2, .05, p.ld - .2), '#15171c');
      const off = (now * 13) % 3;
      for (let k = 0; k < 6; k++) { const z = -hd + ((k * 3 + off) % p.ld);   // chevrons riding on the belt
        for (const sg of [-1, 1]) D('box', L(sg * 1.3, .27, z, 3.2, .04, .45, sg * .7), '#ffd23a', .35); }
      for (const sg of [-1, 1]) D('cyl', M4.mul(base, M4.chain(M4.T(0, .2, sg * (hd - .1)), M4.RZ(Math.PI / 2), M4.S(.45, p.lw - 1.2, .45))), '#4a5160', 0, 1, 4);
      break;
    }
    case 'laser': { // two emitter towers; a red beam sweeps up and down between them
      const y = Haz.laserY(p, t);
      D('box', L(0, .04, 0, p.lw, .06, .5), '#2a1014'); D('box', L(0, .06, 0, p.lw - 1.5, .03, .14), '#ff2a2a', .7, .6);
      stripes(D, L, p.lw, 1.4, .05, .1, 14); stripes(D, L, p.lw, -1.4, .05, .1, 14);
      for (const sg of [-1, 1]) { const x = sg * (hw - .4);
        D('box', L(x, .3, 0, 1.4, .6, 1.4), '#2a2d33', 0, 1, 4); D('box', L(x, 2.5, 0, .8, 4.6, .8), '#3a3f4a', 0, 1, 4);
        for (let k = 0; k < 4; k++) D('box', L(x - sg * .41, 1 + k * 1.1, 0, .02, .5, .5), '#ff3b3b', .6);
        D('box', L(x, 4.9, 0, 1.1, .3, 1.1), PAL.red, .6); D('box', L(x - sg * .3, y, 0, .5, .7, .7), '#15171c', 0, 1, 4);
        D('sphere', L(x - sg * .6, y, 0, .4, .4, .4), '#ff6a6a', 1); }
      D('box', L(0, y, 0, p.lw - 1.9, .1, .1), '#ffe0e0', 1, 1, 0); D('box', L(0, y, 0, p.lw - 1.9, .34, .34), '#ff2a2a', 1, .45, 0); D('box', L(0, y, 0, p.lw - 1.9, .8, .8), '#ff2a2a', .6, .12, 0);
      break;
    }
    case 'zapfloor': {
      plate(p.lw, p.ld, '#1f232b'); const c = p.lw / 3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = -hw + (i + .5) * c, z = -hd + (j + .5) * c, live = Haz.zapLive(p, t, i, j), next = (i * 2 + j + Haz.zapIdx(p, t)) % 3 === 0;
        D('box', L(x, .27, z, c - .4, .06, c - .4), live ? '#7fd6ff' : next ? '#3a6f8a' : '#2f3540', live ? .9 : next ? .3 : 0, 1, 4);
        if (live) for (let k = 0; k < 2; k++) { const a = now * 20 + k * 3 + i + j; D('box', L(x + Math.sin(a) * 1.2, .6, z + Math.cos(a * 1.3) * 1.2, 2.4, .05, .05, a), '#e8f8ff', 1, 1); } }
      break;
    }
    case 'warp': {
      D('cyl', L(0, .12, 0, 7.6, .24, 7.6), '#2a2440', 0, 1, 4);
      D('cyl', L(0, .26, 0, 6.4, .06, 6.4), '#15101f');
      for (let k = 0; k < 3; k++) for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + now * (2 + k) * (k % 2 ? -1 : 1), r = 1 + k * 1;
        D('box', L(Math.cos(a) * r, .32 + k * .02, Math.sin(a) * r, .9, .05, .3, -a), k === 1 ? '#33e6ff' : '#c58aff', 1, .9); }
      const flash = Math.max(0, 1 - (now - (p.hitT || -9)) * 2);
      D('cyl', L(0, 1.5, 0, 3 + flash * 3, 3 * (1 + flash), 3 + flash * 3), '#c58aff', .15 + flash * .6, .15 + flash * .5);
      break;
    }
    case 'tesla': {
      const zap = Math.max(0, 1 - (t - (p.zapT ?? -9)) * 5);
      plate(4, 4); D('cyl', L(0, .9, 0, 2.4, 1.4, 2.4), '#3a3f4a', 0, 1, 4);
      D('cyl', L(0, 3.6, 0, .9, 4.4, .9), '#b87333', .05, 1, 4);
      for (let k = 0; k < 4; k++) D('cyl', L(0, 2 + k * 1.1, 0, 1.9 - k * .2, .25, 1.9 - k * .2), '#2a2d33', 0, 1, 4);
      D('sphere', L(0, 6.4, 0, 2.2, 2.2, 2.2), '#c9d1dc', .1 + zap * .9, 1, 4);
      for (let k = 0; k < 3; k++) { const a = now * 9 + k * 2.1; D('box', L(Math.cos(a) * 1.3, 6.4 + Math.sin(a * 1.7) * .6, Math.sin(a) * 1.3, .9, .06, .06, a), '#9fe7ff', 1, .5 + .5 * Math.sin(now * 40 + k)); }
      if (zap > 0 && G.cars[p.zapTo]) { // the bolt: a jagged line to the car it zapped
        const c = G.cars[p.zapTo], [ax, az] = toWorld(p, 0, 0), A = [ax, by + 6.4, az], Bp = [c.x, c.y + .6, c.z];
        let prev = A;
        for (let k = 1; k <= 8; k++) {
          const f = k / 8, P = k === 8 ? Bp : [A[0] + (Bp[0] - A[0]) * f + (Math.random() - .5) * 2, A[1] + (Bp[1] - A[1]) * f + (Math.random() - .5) * 1.6, A[2] + (Bp[2] - A[2]) * f + (Math.random() - .5) * 2];
          const d = v3.sub(P, prev), l = v3.len(d), m = v3.mul(v3.add(P, prev), .5);
          GL.draw('box', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.18, .18, l)), '#bff4ff', zap, 1, 0, false);
          prev = P;
        }
      }
      break;
    }
    case 'minefield': { // a taped-off patch with seven half-buried mines, their lights blinking
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        D('cyl', L(sx * (hw - .3), 1.2, sz * (hd - .3), .18, 2.4, .18), '#9aa3b2');
        D('cone', B(M4.T(sx * (hw - .3), 2.35, sz * (hd - .3)), M4.RY(sx * .6), M4.RX(Math.PI / 2), M4.S(1.6, .06, 1.4)), PAL.red, .25);
        D('box', L(sx * (hw - .3), 2.15, sz * (hd - .3) + .05, .12, .5, .08), '#ffffff', .3);
      }
      for (const sz of [-1, 1]) for (let k = 0; k < 6; k++) D('box', L(-hw + .3 + (k + .5) * (p.lw - .6) / 6, 1.6, sz * (hd - .3), (p.lw - .6) / 6, .14, .04), k % 2 ? '#1b1b1b' : PAL.yellow, .15);
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) D('box', L(sx * (hw - .3), 1.6, -hd + .3 + (k + .5) * (p.ld - .6) / 6, .04, .14, (p.ld - .6) / 6), k % 2 ? '#1b1b1b' : PAL.yellow, .15);
      Haz.mines(p).forEach(([mx, mz], i) => {
        const armed = !(p.armT && p.armT[i] > t);
        if (!armed) { D('cyl', L(mx, .04, mz, 3, .06, 3), '#1a1512'); return; }
        D('lowsphere', L(mx, .02, mz, 2, .35, 2), '#5a4632');
        D('cyl', L(mx, .2, mz, 1.3, .3, 1.3), '#3d4a32', 0, 1, 4); D('cyl', L(mx, .38, mz, 1, .08, 1), '#2a2d33', 0, 1, 4);
        for (let k = 0; k < 4; k++) { const an = k * 1.5708 + .4; D('cone', L(mx + Math.cos(an) * .35, .48, mz + Math.sin(an) * .35, .14, .3, .14), '#8a93a3'); }
        const on = (now * 2 + i * .3) % 1 < .2; D('sphere', L(mx, .5, mz, .2, .2, .2), on ? '#ff3b2f' : '#5a1a14', on ? 1 : 0);
      });
      break;
    }
    case 'sideram': {
      const e = Haz.ram(p, t), hz = -hd + 2.6 + e * (p.ld - 4.2), kick = Math.max(0, 1 - (now - p.hitT) * 4);
      D('box', L(0, .06, 0, 1.4, .1, p.ld), '#1b1b1b');
      for (let k = 0; k < 6; k++) D('box', L(0, .12, -hd + 3 + k * (p.ld - 4) / 5, 1.2, .04, .4, 0), PAL.yellow, .3);
      D('box', L(0, 1.6, -hd + 1.2, 3.6, 3.2, 2.4), '#3a3f4a', 0, 1, 4);
      D('box', L(0, 3.25, -hd + 1.2, 3.8, .2, 2.6), PAL.yellow, 0, 1, 4);
      beacon(1.4, 3.4, -hd + 1.2, e > 0 && e < 1);
      D('cyl', B(M4.T(0, 1.6, (-hd + 1.2 + hz) / 2), M4.RX(Math.PI / 2), M4.S(.8, Math.max(.1, hz - (-hd + 1.2)), .8)), PAL.steel, 0, 1, 4);
      D('box', L(0, 1.6, hz, 4.6, 3.2, 1.2), '#e2262f', .1 + kick * .6, 1, 4);
      stripes(D, L, 4.4, hz + .62, 1.6, 2.6, 6);
      break;
    }
    case 'barrels': {
      plate(5, 5);
      D('box', L(0, 2.2, -.6, 4.4, 3.8, 3), '#3a6b3a', 0, 1, 4);
      D('wedge', L(0, .7, 1.6, 4, 1.2, 1.8), '#4a5160', 0, 1, 4);
      for (let k = 0; k < 3; k++) D('cyl', B(M4.T(-1.2 + k * 1.2, 4.6, -.6), M4.RZ(Math.PI / 2), M4.S(1.2, 3.4, 1.2)), k % 2 ? '#c4262e' : '#2f8cff', 0, 1, 4);
      for (let k = 0; k < 2; k++) {
        const u = Haz.barrel(p, t, k); if (u < 0) continue;
        const bz = hd + 1 + u * 42, fade = u > .9 ? 1 - (u - .9) * 10 : 1;
        const [wx, wz] = toWorld(p, 0, bz), gy = G.world.groundAt(wx, wz), y = (isFinite(gy) ? gy : by) + 1.25;
        const R = M4.chain(M4.T(wx, y, wz), M4.RY(yaw), M4.RX(u * 42 / 1.25), M4.RZ(Math.PI / 2));
        GL.draw('cyl', M4.mul(R, M4.S(2.5, 3.2, 2.5)), k ? '#c4262e' : '#2f8cff', alpha * fade, 0, 4);
        for (const s2 of [-1, 1]) GL.draw('cyl', M4.mul(R, M4.TRS(0, s2 * 1.1, 0, 0, 2.6, .25, 2.6)), '#2a2d33', alpha * fade, 0, 4);
      }
      break;
    }
    case 'gate': { // a heavy boom barrier: a housing with a counterweight, the arm drops across the road
      const up = Haz.gate(p, t), a = up * Math.PI * .47, moving = up > 0 && up < 1;
      D('box', L(-hw + .6, 1.1, 0, 1.5, 2.2, 1.5), '#e8ebef', 0, 1, 4); D('box', L(-hw + .6, 1.6, 0, 1.55, .4, 1.55), '#e2262f', 0, 1, 4);
      D('box', L(hw - .3, .6, 0, .45, 1.2, .45), '#9aa3b2'); D('box', L(hw - .3, 1.25, 0, .8, .12, .6), '#3a3f4a');
      beacon(-hw + .6, 2.3, 0, moving && (now * 6 | 0) % 2);
      const arm = B(M4.T(-hw + .6, 1.75, .85), M4.RZ(a));
      GL.draw('box', M4.mul(arm, M4.TRS(-1.1, 0, 0, 0, 1.2, .9, .5)), '#3a3f4a', alpha, 0, 4);   // counterweight
      const n = 8;
      for (let k = 0; k < n; k++) GL.draw('box', M4.mul(arm, M4.TRS((k + .5) * (p.lw - .8) / n, 0, 0, 0, (p.lw - .8) / n + .01, .5, .3)), k % 2 ? '#ffffff' : '#e2262f', alpha, .05, 4);
      for (let k = 0; k < 4; k++) GL.draw('sphere', M4.mul(arm, M4.TRS(1.5 + k * (p.lw - 2.4) / 3, .34, 0, 0, .2, .2, .2)), '#ff3b2f', alpha, up < .1 && (now * 3 + k | 0) % 2 ? 1 : .1, 0);
      break;
    }
    case 'bumper': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 4);
      plate(4.2, 4.2);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; D('sphere', L(Math.cos(a) * 1.9, .55, Math.sin(a) * 1.9, .35, .35, .35), '#ffe14d', (now * 6 + k | 0) % 2 ? 1 : .2); }
      D('cyl', L(0, 1, 0, 3.6 + sq * .9, 1.5, 3.6 + sq * .9), '#ff4fa3', .15 + sq * .8, 1, 4);
      D('cyl', L(0, 1.85, 0, 2.6, .3, 2.6), '#ffffff', sq);
      break;
    }
    case 'wall': case 'wall2': {
      const n = Math.round(p.lw / 4);
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * 4;
        D('box', L(lx, 1.6, 0, 3.8, 3.2, p.ld - .2), i % 2 ? '#c2563a' : '#cf6442');
        D('box', L(lx, 3.25, 0, 4, .2, p.ld), '#8e3a26');
      }
      stripes(D, L, p.lw, hd + .02, 1.6, .5, n * 4); stripes(D, L, p.lw, -hd - .02, 1.6, .5, n * 4);
      break;
    }
    case 'mud': case 'sand': case 'ice': case 'lava': case 'glue': {
      const C = { mud: ['#4a2f1b', '#6b4528', '#3a2414', 4], sand: ['#d9b26a', '#e8c98a', '#b8904c', 0], ice: ['#a9ddf7', '#e4f6ff', '#7cc4ea', 4],
        lava: ['#ff4a10', '#ffc23a', '#b8240a', 0], glue: ['#e8a91c', '#ffd35a', '#c98a10', 4] }[p.type];
      const em = p.type === 'lava' ? .8 : 0;
      if (em) { // glowing pool, bubbles and a crust
        for (let k = 0; k < 5; k++) { const u = (now * .7 + k / 5) % 1, a = k * 2.1 + p.ph; D('sphere', L(Math.cos(a) * hw * .4, .1 + u * .6, Math.sin(a) * hd * .4, .6 + u * .5, .6 + u * .5, .6 + u * .5), C[1], .9, 1 - u); }
        D('cyl', L(0, .12, 0, p.lw * .45, .1, p.ld * .45), C[1], 1);
      }
      const K = 18, hw2 = hw, hd2 = hd;
      for (let k = 0; k < K; k++) { // wobbly rim made of overlapping blobs
        const a = k / K * Math.PI * 2, e = splashEdge(p, a), x = Math.cos(a) * hw2 * e * .78, z = Math.sin(a) * hd2 * e * .78;
        D('cyl', L(x, .06 + (k % 3) * .005, z, hw2 * .55, .1, hd2 * .55, a), k % 2 ? C[0] : C[2], em, 1, C[3]);
      }
      D('cyl', L(0, .08, 0, p.lw * .82, .12, p.ld * .82), C[0], em, 1, C[3]);
      if (p.type === 'glue') for (let k = 0; k < 5; k++) D('sphere', L(Math.cos(k * 1.9 + p.ph) * 3, .15, Math.sin(k * 1.9 + p.ph) * 2.4, 1.4, .3 + .08 * Math.sin(now * 2 + k), 1.2), C[1], .1, 1, 4);
      for (let k = 0; k < 7; k++) { // drips and droplets thrown out around it
        const a = k * 2.39 + p.ph, e = splashEdge(p, a) * 1.12, r = .5 + (k % 3) * .35;
        D('cyl', L(Math.cos(a) * hw2 * e, .07, Math.sin(a) * hd2 * e, r * 2, .08, r * 2), C[0], 0, 1, C[3]);
      }
      if (p.type === 'mud') for (let k = 0; k < 6; k++) D('sphere', L(Math.cos(k * 1.7) * 3, .14, Math.sin(k * 1.7) * 2.4, 1.6, .35, 1.3), C[1], 0, 1, 4);
      if (p.type === 'sand') for (let k = 0; k < 5; k++) D('box', L(0, .16, -hd2 * .6 + k * hd2 * .3, p.lw * .55, .06, .3, Math.sin(k + p.ph) * .15), C[2]);
      if (p.type === 'ice') { for (let k = 0; k < 6; k++) { const a = k * 1.05 + p.ph; D('box', L(Math.cos(a) * 2.5, .16, Math.sin(a) * 2.5, 3.2, .02, .1, a), '#ffffff', .7); }
        D('cone', L(hw2 * .5, .5, -hd2 * .3, .9, 1, .9), C[1], .2, .9, 4); D('cone', L(-hw2 * .4, .4, hd2 * .4, .7, .8, .7), C[1], .2, .9, 4); }
      break;
    }
    case 'boost': {
      const g = .5 + .5 * Math.sin(now * 8);
      plate(p.lw, p.ld, '#123848');
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) D('box', L(s * (hw - .35), .32, -hd + 1 + k * (p.ld - 2) / 3, .3, .1, .9), PAL.cyan, ((now * 8 | 0) - k) % 4 === 0 ? 1 : .25);
      for (let k = 0; k < 3; k++) {
        const z = -2.4 + k * 2.1 + ((now * 3) % 1) * .6;
        for (const s of [-1, 1]) D('box', L(s * 1.05, .2, z, 2.6, .08, .5, s * .7), PAL.cyan, .6 + g * .4);
      }
      break;
    }
    case 'ramp': {
      D('wedge', M4.mul(base, M4.chain(M4.T(0, 1.3, 0), M4.S(p.lw - .3, 2.6, p.ld))), PAL.yellow, 0, 1, 4);
      for (let k = 0; k < 3; k++) {
        const lz = -2 + k * 2.2, ly = (lz + hd) / p.ld * 2.6;
        D('box', M4.mul(base, M4.chain(M4.T(0, ly + .03, lz), M4.RX(-Math.atan2(2.6, p.ld)), M4.S(p.lw - .5, .05, .6))), '#1a1a1a');
      }
      break;
    }
    case 'spring': {
      const sq = Math.max(0, 1 - (now - p.hitT) * 3), h = 1.2 + sq * 1.6;
      plate(p.lw, p.ld);
      stripes(D, L, p.lw, hd - .05, .3, .14, 8); stripes(D, L, p.lw, -hd + .05, .3, .14, 8);
      for (let k = 0; k < 4; k++) D('cyl', L(0, .4 + k * h / 4, 0, 3.4, .22, 3.4), PAL.steel, 0, 1, 4);
      D('cyl', L(0, .5 + h, 0, p.lw - .4, .35, p.ld - .4), '#3ddc84', .2 + sq * .6, 1, 4);
      break;
    }
    case 'shredder': { // a hinged spike strip: flat in the road, then flips up; warning lights along it flash before it does
      const sh = Haz.shredH(p, t), warn = Haz.shredWarn(p, t), on = warn && (now * 8 | 0) % 2;
      D('box', L(0, .08, 0, p.lw, .16, p.ld), '#2b2f38', 0, 1, 4);
      stripes(D, L, p.lw, hd + .05, .12, .2, 14); stripes(D, L, p.lw, -hd - .05, .12, .2, 14);
      for (let i = 0; i < 18; i++) for (const j of [-.7, 0, .7]) { const x = -hw + .4 + i * (p.lw - .8) / 17;
        D('cone', B(M4.T(x, .16, j), M4.RX((1 - sh) * 1.45), M4.T(0, .35, 0), M4.S(.35, .7, .35)), sh > .5 ? '#dfe5ec' : '#8a93a3', 0, 1, 4); }
      for (let i = 0; i < 6; i++) D('box', L(-hw + .6 + i * (p.lw - 1.2) / 5, .2, hd + .3, .5, .12, .3), on ? PAL.red : '#4a1412', on ? 1 : 0, 1, 0);
      for (let i = 0; i < 6; i++) D('box', L(-hw + .6 + i * (p.lw - 1.2) / 5, .2, -hd - .3, .5, .12, .3), on ? PAL.red : '#4a1412', on ? 1 : 0, 1, 0);
      break;
    }
    case 'turret': { // an armoured sentry gun: a rotating gatling head that tracks you
      const a = (p.aim ?? yaw) - yaw, fl = Math.max(0, 1 - (t - (p.flash ?? -9)) * 12), spin = (p.flash ?? -9) > t - .6 ? now * 30 : 0;
      plate(4.4, 4.4); D('cyl', L(0, .6, 0, 3, .7, 3), '#3a3f4a', 0, 1, 4); D('cyl', L(0, .98, 0, 2.7, .1, 2.7), PAL.yellow, .05, 1, 4);
      const head = B(M4.T(0, 1.8, 0), M4.RY(a));
      D('cyl', M4.mul(head, M4.TRS(0, -.45, 0, 0, 1.9, .7, 1.9)), '#2a2d33', 0, 1, 4);
      D('box', M4.mul(head, M4.TRS(0, .35, -.15, 0, 2.2, 1.3, 2.1)), '#5b6270', 0, 1, 4);
      D('box', M4.mul(head, M4.TRS(0, .35, 1, 0, 1.9, 1.05, .3)), '#454b57', 0, 1, 4);
      D('box', M4.mul(head, M4.TRS(0, 1.05, -.15, 0, 1.6, .15, 1.6)), '#3a3f4a', 0, 1, 4);
      D('sphere', M4.mul(head, M4.TRS(0, .78, 1.17, 0, .3, .3, .16)), '#ff2a3d', 1, 1, 0);
      D('box', M4.mul(head, M4.TRS(1.25, .25, -.25, 0, .45, .8, 1.1)), '#4a5a3a', 0, 1, 4);
      for (const sx of [-.55, .55]) for (let k = 0; k < 4; k++) { const r = spin + k * 1.5708;
        D('cyl', M4.chain(head, M4.T(sx + Math.cos(r) * .13, .25 + Math.sin(r) * .13, 2), M4.RX(Math.PI / 2), M4.S(.12, 1.8, .12)), '#15171c', 0, 1, 4); }
      for (const sx of [-.55, .55]) D('cyl', M4.chain(head, M4.T(sx, .25, 2.75), M4.RX(Math.PI / 2), M4.S(.5, .25, .5)), '#2a2d33', 0, 1, 4);
      if (fl > 0) for (const sx of [-.55, .55]) D('sphere', M4.mul(head, M4.TRS(sx, .25, 3.2, 0, .9 * fl, .9 * fl, 1.4 * fl)), '#ffd27a', fl, 1, 0);
      beacon(0, 3.05, 0, (now * 5 | 0) % 2);
      break;
    }
    case 'magnet': { // a giant horseshoe magnet, field lines rippling in towards it
      plate(5, 5); D('cyl', L(0, .8, 0, 2.2, 1.2, 2.2), '#3a3f4a', 0, 1, 4); D('cyl', L(0, 1.45, 0, 1.4, .3, 1.4), PAL.steel, 0, 1, 4);
      for (const sx of [-1, 1]) { D('box', L(sx * 1.6, 3.3, 0, 1.3, 3.4, 1.5), '#e2262f', .08, 1, 4); D('box', L(sx * 1.6, 1.4, 0, 1.36, .6, 1.56), '#dfe5ec', .1, 1, GL.MAT.GLOSS); }
      for (let j = 0; j <= 8; j++) { const an = Math.PI * j / 8; D('box', M4.chain(base, M4.T(Math.cos(an) * 1.6, 5 + Math.sin(an) * 1.6, 0), M4.RZ(an), M4.S(1.32, .76, 1.48)), '#e2262f', .08, 1, 4); }
      for (let k = 0; k < 3; k++) { const f = ((now * .8 + k / 3) % 1), r = 14 * (1 - f) + 2; D('cyl', L(0, .14, 0, r * 2, .03, r * 2), '#6fb8ff', .6, .22 * f, 0); }
      for (let k = 0; k < 10; k++) { const an = k / 10 * 6.28 + .3, f = (now * .9 + k * .37) % 1, r = 13 * (1 - f) + 2; D('box', L(Math.cos(an) * r, .5 + f * .8, Math.sin(an) * r, .12, .12, 1.2, Math.PI / 2 - an), '#bfe2ff', 1, .7 * f); }
      break;
    }
    case 'megaramp': case 'bridge': case 'launcher': case 'ramp-x': {
      const prof = RAMPY[p.type], n = p.type === 'bridge' ? 15 : 8, len = p.ld / n;
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, h0 = prof(u0, p) + (p.by1 != null && !p.onroad ? (p.by1 - p.by0) * u0 : 0), h1 = prof(u1, p) + (p.by1 != null && !p.onroad ? (p.by1 - p.by0) * u1 : 0);
        const lz = (u0 + u1) / 2 * p.ld - hd, ang = Math.atan2(h1 - h0, len), mid = (h0 + h1) / 2;
        if (p.type === 'bridge') {
          D('box', M4.mul(base, M4.chain(M4.T(0, mid - .2, lz), M4.RX(-ang), M4.S(p.lw - .4, .4, len * 1.03))), k % 2 ? '#a8744a' : '#946339', 0, 1, 0);
          for (const sx of [-1, 1]) {
            D('box', M4.mul(base, M4.chain(M4.T(sx * (hw - .2), mid + .6, lz), M4.RX(-ang), M4.S(.25, .2, len * 1.03))), '#7a5232');
            D('box', M4.mul(base, M4.chain(M4.T(sx * (hw - .2), mid + .3, lz - len / 2), M4.S(.2, .9, .2))), '#6a4428');
          }
        } else if (p.type === 'megaramp') {
          D('box', M4.mul(base, M4.chain(M4.T(0, mid - .2, lz), M4.RX(-ang), M4.S(p.lw - .3, .4, len * 1.05))), k % 2 ? PAL.yellow : '#ff8a1f', 0, 1, 4);
          for (const sx of [-1, 1]) D('box', M4.mul(base, M4.TRS(sx * (hw - .4), mid / 2 - .5, lz, 0, .5, mid + 1, len * .9)), '#4a5160', 0, 1, 4);
        }
      }
      if (p.type === 'megaramp') { D('box', L(0, 6.5, hd - .1, p.lw - .2, .3, .3), '#1a1a1a'); for (const sx of [-1, 1]) beacon(sx * (hw - .4), 6.9, hd - .3, (now * 4 | 0) % 2); }
      if (p.type === 'launcher') {
        const kick = Math.max(0, 1 - (now - p.hitT) * 3);
        plate(p.lw, p.ld, '#3a2a4a');
        for (const sx of [-1, 1]) D('box', L(sx * (hw - .5), 1.6, 0, .8, 3.2, p.ld - 1), '#ff3ccf', .2, 1, 4);
        D('cyl', B(M4.T(0, 2.2 - kick * .5, hd - .2), M4.RX(Math.PI / 2 - .35), M4.S(5.4, 3, 5.4)), '#2a2d33', 0, 1, 4);
        D('cyl', B(M4.T(0, 2.4, hd + .9), M4.RX(Math.PI / 2 - .35), M4.S(5.8, .6, 5.8)), PAL.yellow, 0, 1, 4);
        for (let k = 0; k < 3; k++) D('box', L(0, .35, -hd + 1.5 + k * 2.2, 2.4, .08, .5), PAL.cyan, ((now * 6 | 0) - k) % 3 === 0 ? 1 : .2);
        if (kick > 0) D('sphere', L(0, 3, hd + 2, 4 * kick, 4 * kick, 4 * kick), '#ffd27a', kick, 1, 0);
      }
      break;
    }
    case 'axe': { // a steel gantry over the road, three great blades swinging under it in turn
      const top = Haz.axeTop, R = Haz.axeR;
      stripes(D, L, p.lw, hd - .2, .05, .1, 14); stripes(D, L, p.lw, -hd + .2, .05, .1, 14);
      for (const sg of [-1, 1]) { const x = sg * (hw + .4);
        D('box', L(x, .3, 0, 1.4, .6, p.ld), PAL.dark, 0, 1, 4);
        for (const zz of [-hd + .6, hd - .6]) D('box', L(x, top / 2 + .3, zz, .4, top + .6, .4), '#3a3f4a', 0, 1, 4);
        for (let k = 0; k < 5; k++) D('box', L(x, 1.4 + k * 2, 0, .16, .16, p.ld - 1.2, (k % 2 ? .5 : -.5)), '#6b7381', 0, 1, 4);   // cross-bracing
        beacon(x, top + 1.2, 0, (now * 3 | 0) % 2 === (sg > 0 ? 1 : 0));
      }
      D('box', L(0, top + .55, 0, p.lw + 2, 1, 1.3), PAL.yellow, 0, 1, 4);
      for (const zz of [-hd + .6, hd - .6]) D('box', L(0, top + .55, zz, p.lw + 2, .45, .45), '#3a3f4a', 0, 1, 4);
      for (let k = 0; k < 3; k++) {
        const a = Haz.axeA(p, t, k), m = B(M4.T(0, top, (k - 1) * 3), M4.RZ(a));
        D('cyl', M4.mul(m, M4.chain(M4.RX(Math.PI / 2), M4.S(.8, 1.4, .8))), '#2a2d33', 0, 1, 4);
        D('box', M4.mul(m, M4.TRS(0, -R / 2 + .6, 0, 0, .3, R - .6, .3)), '#8a93a3', 0, 1, 4);
        for (let j = -4; j <= 4; j++) { const an = j * .36; D('box', M4.mul(m, M4.chain(M4.T(0, -R + .5, 0), M4.RZ(an), M4.T(0, -1.2, 0), M4.S(.95, 2.4, .16))), '#5f6876', 0, 1, 4); }   // a half-moon blade
        D('box', M4.mul(m, M4.TRS(0, -R + .5, 0, 0, 3.2, .5, .26)), '#3a3f4a', 0, 1, 4);
        for (let j = -5; j <= 5; j++) { const an = j * .29; D('box', M4.mul(m, M4.chain(M4.T(0, -R + .5, 0), M4.RZ(an), M4.T(0, -2.45, 0), M4.S(.82, .22, .1))), '#eef2f6', .15, 1, GL.MAT.GLOSS); }   // the sharp edge
      }
      break;
    }
    case 'roller': { // a spiked log rolling side to side along a pair of rails
      const rx = Haz.rollX(p, t), m = B(M4.T(rx, 1.95, 0), M4.RZ(-rx / 1.1));
      for (const sg of [-1, 1]) { D('box', L(0, .12, sg * 1.75, p.lw, .24, .4), '#5b6270', 0, 1, 4); D('box', L(0, .26, sg * 1.75, p.lw, .05, .18), '#9aa3b2');
        D('box', L(sg * (hw + .2), 1.2, 0, .9, 2.4, 3.4), '#3a3f4a', 0, 1, 4); D('box', L(sg * (hw + .2), 2.45, 0, 1, .12, 3.5), PAL.yellow, 0, 1, 4);
        beacon(sg * (hw + .2), 2.6, 1.2, (now * 4 | 0) % 2 === (sg > 0 ? 1 : 0)); }
      for (const sg of [-1, 1]) { D('box', L(rx, .5, sg * 1.75, 1.4, .45, .6), '#2a2d33', 0, 1, 4); D('box', L(rx, 1.25, sg * 2.05, .35, 1.5, .22), PAL.yellow, 0, 1, 4); }
      D('cyl', M4.mul(m, M4.chain(M4.RX(Math.PI / 2), M4.S(.5, 4.3, .5))), '#2a2d33', 0, 1, 4);
      D('cyl', M4.mul(m, M4.chain(M4.RX(Math.PI / 2), M4.S(2.2, 3.4, 2.2))), '#6b4a2e', 0, 1, 0);
      for (const sz of [-1.72, 1.72]) D('cyl', M4.mul(m, M4.chain(M4.T(0, 0, sz), M4.RX(Math.PI / 2), M4.S(2.1, .06, 2.1))), '#c99a63', 0, 1, 0);
      for (let i = 0; i < 10; i++) for (let j = -1; j <= 1; j++) { const an = i / 10 * Math.PI * 2 + j * .31;
        D('cone', M4.mul(m, M4.chain(M4.T(Math.cos(an) * 1.05, Math.sin(an) * 1.05, j * 1.1), M4.RZ(an - Math.PI / 2), M4.S(.34, .85, .34))), '#dfe5ec', 0, 1, GL.MAT.GLOSS); }
      break;
    }
    case 'hammer': { // a giant mallet on a hinge by the road: it stands up, shakes, then slams down flat across the road
      const a = Haz.hammer(p, t), warn = Haz.hammerWarn(p, t), sh = warn ? Math.sin(now * 70) * .05 : 0, Lh = p.lw * .78;
      D('box', L(0, .04, 0, p.lw, .08, 3.4), '#1b1d22'); stripes(D, L, p.lw, 1.8, .06, .12, 14); stripes(D, L, p.lw, -1.8, .06, .12, 14);
      D('box', L(-hw - .3, 1.4, 0, 1.9, 2.8, 2.7), '#3a3f4a', 0, 1, 4); stripes(D, L, 1.9, 1.38, 1.4, 2.4, 4);
      beacon(-hw - .3, 2.9, -1, (warn || a > 1.2) && (now * 8 | 0) % 2); beacon(-hw - .3, 2.9, 1, (warn || a > 1.2) && (now * 8 | 0 + 1) % 2);
      D('box', L(hw + .5, .35, 0, 1.4, .7, 3.2), '#2a2d33', 0, 1, 4);
      const m = B(M4.T(-hw - .3 + sh, 1.4, 0), M4.RZ(-a));
      D('cyl', M4.mul(m, M4.chain(M4.RX(Math.PI / 2), M4.S(1, 3, 1))), PAL.steel, 0, 1, 4);   // the hinge pin
      D('box', M4.mul(m, M4.TRS(0, Lh / 2, 0, 0, .7, Lh, .7)), '#8a5a2e', 0, 1, 0);
      for (const f of [.25, .5, .75]) D('box', M4.mul(m, M4.TRS(0, Lh * f, 0, 0, .78, .3, .78)), '#3a3f4a', 0, 1, 4);
      D('cyl', M4.mul(m, M4.chain(M4.T(0, Lh, 0), M4.RZ(Math.PI / 2), M4.S(2.8, 4.4, 2.8))), '#454b57', 0, 1, 4);
      for (const s2 of [-1, 1]) { D('cyl', M4.mul(m, M4.chain(M4.T(s2 * 2.25, Lh, 0), M4.RZ(Math.PI / 2), M4.S(3, .3, 3))), s2 > 0 ? PAL.yellow : '#2a2d33', 0, 1, 4); }
      if (a > 1.5 && !(p.slamU > 0)) { p.slamU = 1; const [wx, wz] = toWorld(p, -hw + Lh, 0); for (let k = 0; k < 18; k++) { const an = k / 18 * 6.28; G.particles.push({ x: wx + Math.cos(an) * 2, y: by + .4, z: wz + Math.sin(an) * 2, vx: Math.cos(an) * 9, vy: 1 + Math.random() * 3, vz: Math.sin(an) * 9, life: .8, max: .8, col: '#bfb4a4', s: .9, g: -1, grow: 2.4, a: .7 }); }
        if (G.eye && Math.hypot(wx - G.eye[0], wz - G.eye[2]) < 70) { SFX.thump ? SFX.thump(1) : SFX.crash(1); G.shake = Math.max(G.shake, .35); } }
      if (a < 1) p.slamU = 0;
      break;
    }
    case 'silo': { // a hatch in the road; a missile comes out of it
      const o = Haz.silo(p, t), loaded = ((t + p.ph) % 7) < 6.2;
      plate(5, 5); D('cyl', L(0, .6, 0, 4.3, 1, 4.3), '#4a5160', 0, 1, 4); D('cyl', L(0, 1.12, 0, 3.4, .06, 3.4), '#0b0c0f');
      for (let k = 0; k < 14; k++) { const an = k / 14 * Math.PI * 2; D('box', L(Math.cos(an) * 1.95, 1.12, Math.sin(an) * 1.95, .55, .05, .26, -an), k % 2 ? PAL.yellow : '#1b1b1b'); }
      if (loaded && o > 0) { D('cyl', L(0, .4 + o * .8, 0, .9, 1.4, .9), '#eef1f5', 0, 1, 4); D('cone', L(0, 1.4 + o * .8, 0, .9, 1, .9), '#e2262f', .1, 1, 4); }
      for (const sg of [-1, 1]) D('box', B(M4.T(sg * 1.7, 1.15, 0), M4.RZ(sg * o * 1.9), M4.T(-sg * .85, .06, 0), M4.S(1.7, .14, 3.3)), '#6b7381', 0, 1, 4);
      D('cyl', L(1.9, 1.7, 1.9, .2, 1.2, .2), '#2a2d33'); D('sphere', B(M4.T(1.9, 2.4, 1.9), M4.RY(now * 2), M4.RX(1.1), M4.S(1, .3, 1)), PAL.steel, 0, 1, 4);
      beacon(-1.9, 1.15, -1.9, o > 0 && (now * 6 | 0) % 2);
      break;
    }
    case 'bomb': {
      D('sphere', L(0, 2.2, 0, 4.2, 4.2, 4.2), '#1b1d22', 0, 1, 4);
      D('cyl', L(0, 4.4, 0, .6, .8, .6), PAL.metal);
      D('sphere', L(0, 4.9, 0, .7, .7, .7), PAL.hot, 1);
      break;
    }
  }
}
