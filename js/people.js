'use strict';
// Wobbly little people: a bean body, a big round head that wobbles on a spring, stubby arms and a hat.
// Every car has a driver and a co-driver (who leans out of the window to shoot). When a car is wrecked they go flying.

const HATS = {
  none:    { name: 'No hat',      icon: '🙂', price: 0 },
  helmet:  { name: 'Race Helmet', icon: '⛑️', price: 0 },
  cap:     { name: 'Cap',         icon: '🧢', price: 0 },
  party:   { name: 'Party Hat',   icon: '🥳', price: 40 },
  cone:    { name: 'Traffic Cone',icon: '🚧', price: 60 },
  tophat:  { name: 'Top Hat',     icon: '🎩', price: 80 },
  cowboy:  { name: 'Cowboy Hat',  icon: '🤠', price: 80 },
  chef:    { name: 'Chef Hat',    icon: '👨‍🍳', price: 100 },
  viking:  { name: 'Viking',      icon: '🪖', price: 150 },
  crown:   { name: 'Crown',       icon: '👑', price: 300 },
};
const SKINS = ['#ffd9b8', '#f1c19a', '#d99f74', '#a8704a', '#6b4128'];
// where the two seats are in each car: x (driver on the right), y, z, scale
const SEATS = [
  { x: .42, y: .02, z: -.35, sc: .6 },  // Sport
  { x: .44, y: .08, z: -.3, sc: .62 },  // Muscle
  { x: .38, y: .05, z: -.2, sc: .72 },  // Buggy
  { x: .45, y: .22, z: .55, sc: .72 },  // Van
  { x: .45, y: .32, z: -.1, sc: .66 },  // Monster
  { x: 0, y: -.05, z: -.15, sc: .6, solo: true }, // Formula (co-driver rides on the back)
  { x: .45, y: .3, z: .55, sc: .72 },   // Ice Cream
];

function drawHat(H, hat, col) {
  const D = (n, m, c, e = 0, mat = 4) => GL.draw(n, M4.mul(H, m), c, 1, e, mat);
  switch (hat) {
    case 'helmet': D('sphere', M4.TRS(0, .06, 0, 0, 1.08, 1.02, 1.08), col); D('box', M4.TRS(0, .02, .38, 0, .7, .26, .2), '#1b2230'); D('box', M4.TRS(0, .42, 0, 0, .14, .1, 1), '#ffffff'); break;
    case 'cap': D('cyl', M4.TRS(0, .28, 0, 0, .98, .3, .98), col); D('sphere', M4.TRS(0, .4, 0, 0, .98, .5, .98), col); D('box', M4.TRS(0, .28, .5, 0, .7, .05, .45), col); break;
    case 'party': D('cone', M4.TRS(0, .72, 0, 0, .55, .8, .55), '#ff3ccf'); D('sphere', M4.TRS(0, 1.12, 0, 0, .18, .18, .18), '#ffd23a', .3); D('cyl', M4.TRS(0, .5, 0, 0, .5, .06, .5), '#33e6ff'); break;
    case 'cone': D('cone', M4.TRS(0, .78, 0, 0, .7, 1.05, .7), '#ff6a1f'); D('cyl', M4.TRS(0, .7, 0, 0, .5, .14, .5), '#ffffff'); D('box', M4.TRS(0, .32, 0, 0, .95, .07, .95), '#ff6a1f'); break;
    case 'tophat': D('cyl', M4.TRS(0, .36, 0, 0, 1.2, .06, 1.2), '#16181d'); D('cyl', M4.TRS(0, .7, 0, 0, .72, .7, .72), '#16181d'); D('cyl', M4.TRS(0, .46, 0, 0, .74, .12, .74), '#c4262e'); break;
    case 'cowboy': D('cyl', M4.TRS(0, .36, 0, 0, 1.6, .06, 1.4), '#8a5a2e'); D('sphere', M4.TRS(0, .5, 0, 0, .78, .55, .72), '#8a5a2e'); D('cyl', M4.TRS(0, .42, 0, 0, .8, .1, .74), '#3a2414'); break;
    case 'chef': D('cyl', M4.TRS(0, .5, 0, 0, .78, .4, .78), '#ffffff'); D('sphere', M4.TRS(0, .82, 0, 0, 1, .6, 1), '#ffffff'); break;
    case 'viking': D('sphere', M4.TRS(0, .18, 0, 0, 1.06, .85, 1.06), '#9aa3b2'); for (const s of [-1, 1]) D('cone', M4.chain(M4.T(s * .52, .45, 0), M4.RZ(-s * .6), M4.S(.22, .6, .22)), '#f2e6c8'); D('box', M4.TRS(0, .28, .46, 0, .1, .4, .08), '#9aa3b2'); break;
    case 'crown': D('cyl', M4.TRS(0, .5, 0, 0, .72, .3, .72), '#ffd23a', .3); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; D('cone', M4.TRS(Math.cos(a) * .3, .76, Math.sin(a) * .3, 0, .16, .3, .16), '#ffd23a', .3); D('sphere', M4.TRS(Math.cos(a) * .36, .52, Math.sin(a) * .36, 0, .09, .09, .09), '#ff3b4f', .4); } break;
  }
}

// M: the seat (feet at y=0, facing +z). o: { col, skin, hat, wob: [x, z], arm: 'wheel'|'gun'|'flail', steer, aim: [x,y,z] local, gun, spin, t }
function drawPerson(M, o) {
  const D = (n, m, c, e = 0, mat = 4) => GL.draw(n, M4.mul(M, m), c, 1, e, mat);
  const wx = o.wob ? o.wob[0] : 0, wz = o.wob ? o.wob[1] : 0;
  // body
  D('sphere', M4.TRS(wx * .15, .42, wz * .15, 0, .62, .74, .54), o.col);
  D('sphere', M4.TRS(wx * .15, .3, wz * .15 + .02, 0, .5, .4, .5), shadeHex(o.col, .8));
  // head on a spring
  const hx = wx * .55, hz = wz * .55, hy = 1.02 - Math.hypot(wx, wz) * .2;
  const H = M4.chain(M4.T(hx, hy, hz), M4.RZ(-wx * .8), M4.RX(wz * .8));
  GL.draw('sphere', M4.mul(M4.mul(M, H), M4.S(.66, .62, .62)), o.skin, 1, 0, 4);
  for (const s of [-1, 1]) {
    GL.draw('sphere', M4.mul(M4.mul(M, H), M4.TRS(s * .13, .04, .27, 0, .12, .15, .06)), '#15171c', 1, 0, 4);
    GL.draw('sphere', M4.mul(M4.mul(M, H), M4.TRS(s * .13 + .025, .07, .3, 0, .04, .045, .02)), '#ffffff', 1, .6, 0);
    GL.draw('sphere', M4.mul(M4.mul(M, H), M4.TRS(s * .21, -.08, .24, 0, .1, .06, .03)), '#ff9a9a', .5, 0, 0);
  }
  GL.draw('box', M4.mul(M4.mul(M, H), M4.TRS(0, -.12, .3, 0, .14, .03, .02)), '#5a2a2a', 1, 0, 0);
  drawHat(M4.mul(M, H), o.hat, o.col);
  // arms: shoulder to hand
  const arm = (sx, hand) => {
    const sh = [sx * .3 + wx * .1, .62, wz * .1], d = v3.sub(hand, sh), l = v3.len(d) || .01, m = v3.mul(v3.add(sh, hand), .5);
    D('sphere', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.17, .17, l + .1)), o.col);
    D('sphere', M4.TRS(...hand, 0, .15, .15, .15), o.skin);
  };
  if (o.arm === 'wheel') {
    const st = o.steer || 0, W = M4.chain(M4.T(0, .62, .5), M4.RX(-.5), M4.RY(0), M4.RZ(st * 1.4));
    D('cyl', M4.chain(W, M4.RX(Math.PI / 2), M4.S(.5, .06, .5)), '#15171c');
    for (const s of [-1, 1]) { const a = -st * 1.4 + (s < 0 ? Math.PI : 0); arm(s, [Math.cos(a) * .24, .62 + Math.sin(a) * .12, .48]); }
  } else if (o.arm === 'gun') {
    const aim = o.aim || [0, 0, 1], h = v3.add([-.05, .75, .25], v3.mul(aim, .45));
    arm(-1, h); arm(1, v3.add(h, [-.15, -.05, -.1]));
    const G0 = M4.chain(M4.T(...h), M4.RY(Math.atan2(aim[0], aim[2])), M4.RX(-Math.atan2(aim[1], Math.hypot(aim[0], aim[2]))));
    const g = (n, m, c, e = 0) => GL.draw(n, M4.mul(M, M4.mul(G0, m)), c, 1, e, 4);
    switch (o.gun) {
      case 'minigun':
        g('cyl', M4.chain(M4.T(0, 0, .1), M4.RX(Math.PI / 2), M4.S(.32, .5, .32)), '#3a3f4a');
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + (o.spin || 0); g('cyl', M4.chain(M4.T(Math.cos(a) * .09, Math.sin(a) * .09, .55), M4.RX(Math.PI / 2), M4.S(.06, .8, .06)), '#15171c'); }
        if (o.flash) g('sphere', M4.TRS(0, 0, 1.05, 0, .35, .35, .5), '#ffd27a', 1);
        break;
      case 'paint': g('box', M4.TRS(0, 0, .25, 0, .2, .26, .7), '#33e6ff'); g('sphere', M4.TRS(0, .26, .1, 0, .3, .3, .3), '#ff3ccf'); g('cyl', M4.chain(M4.T(0, .02, .7), M4.RX(Math.PI / 2), M4.S(.12, .4, .12)), '#15171c'); break;
      case 'harpoon': g('cyl', M4.chain(M4.T(0, 0, .45), M4.RX(Math.PI / 2), M4.S(.14, 1.2, .14)), '#7a5232'); g('cone', M4.chain(M4.T(0, 0, 1.15), M4.RX(Math.PI / 2), M4.S(.22, .35, .22)), '#c9d1dc'); break;
      case 'blunder': g('cyl', M4.chain(M4.T(0, 0, .35), M4.RX(Math.PI / 2), M4.S(.16, .8, .16)), '#7a5232'); g('cone', M4.chain(M4.T(0, 0, .85), M4.RX(-Math.PI / 2), M4.S(.42, .35, .42)), '#c9a23a'); break;
    }
  } else if (o.arm === 'rest') {
    arm(-1, [-.22, .42 + Math.sin((o.t || 0) * 3) * .03, .38]); arm(1, [.22, .42, .38]);
  } else { // flailing about in mid air
    const t = o.t || 0;
    arm(-1, [-.62, .95 + Math.sin(t * 17) * .25, .15]); arm(1, [.62, .95 + Math.cos(t * 15) * .25, .15]);
  }
}
function shadeHex(hex, f) { const c = hexRGB(hex); return '#' + c.map(v => Math.round(Math.min(1, v * f) * 255).toString(16).padStart(2, '0')).join(''); }

// both people in a car
function drawCrew(car, base) {
  const st = SEATS[car.style] || SEATS[0], sc = st.sc, look = car.look || (car.look = { skin2: SKINS[(car.id * 3 + 1) % 5] });
  const wob = car.wob || [0, 0, 0, 0];
  const seat = (x, y, z) => M4.chain(base, M4.T(x, y, z), M4.S(sc, sc, sc));
  drawPerson(seat(-st.x, st.y, st.z), { col: car.color, skin: car.skin || SKINS[car.id % 5], hat: car.hat || 'helmet', wob: [wob[0], wob[1]], arm: 'wheel', steer: car.steer });
  // the co-driver: leans out of the window to shoot
  const L = car.lean || 0, side = st.solo ? 0 : 1;
  const cx = st.solo ? 0 : st.x + L * .85, cy = (st.solo ? st.y + .55 : st.y) + L * .35, cz = st.solo ? st.z - 1.25 : st.z;
  let aim = [0, 0, 1];
  const tg = car.gunTarget >= 0 && G.cars[car.gunTarget];
  if (tg) aim = v3.norm(qrot(qconj(car.q), v3.sub(tg.pos, car.pos)));
  else if (L > .1) aim = G.lookBack && car.human ? [0, 0, -1] : [.15 * side, .05, 1];
  const M = M4.chain(base, M4.T(cx, cy, cz), M4.RZ(-L * .45 * side), M4.S(sc, sc, sc));
  drawPerson(M, { col: shadeHex(car.color, .75), skin: look.skin2, hat: car.hat2 || 'cap', wob: [wob[2], wob[3]], arm: L > .25 ? 'gun' : 'rest',
    aim: v3.norm(qrot([0, Math.sin(L * .45 * side / 2), 0, Math.cos(L * .45 * side / 2)], aim)), gun: car.load ? car.load.gun : 'minigun', spin: (G.clock * 30 * (car.spin || 0)), flash: car.firing && (G.clock * 30 | 0) % 2, t: G.clock });
}

// springy heads: driven by how hard the car speeds up, brakes and turns
function updateWobble(car, dt) {
  if (!car.pos || dt <= 0) return;
  const lv = car.lastVel || car.vel; car.lastVel = car.vel.slice();
  const a = qrot(qconj(car.q), v3.mul(v3.sub(car.vel, lv), 1 / dt));
  const w = car.wob || (car.wob = [0, 0, 0, 0]), wv = car.wobV || (car.wobV = [0, 0, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const acc = (k % 2 ? a[2] : a[0]) * -.012 + (k % 2 ? 0 : -(car.steer || 0) * .02);
    wv[k] += (-70 * w[k] - 7 * wv[k] + Math.max(-12, Math.min(12, acc * 70))) * dt;
    w[k] = Math.max(-.45, Math.min(.45, w[k] + wv[k] * dt));
  }
}

// wrecked cars throw their crew into the air
const Rags = { list: [] };
function throwCrew(car) {
  for (let k = 0; k < 2; k++) Rags.list.push({
    p: v3.add(car.pos, [0, 1.2, 0]), v: [car.vel[0] * .5 + (Math.random() - .5) * 14, 14 + Math.random() * 10, car.vel[2] * .5 + (Math.random() - .5) * 14],
    r: [0, 0, 0], w: [(Math.random() - .5) * 14, (Math.random() - .5) * 10, (Math.random() - .5) * 14], life: 5,
    col: k ? shadeHex(car.color, .75) : car.color, skin: k ? SKINS[(car.id * 3 + 1) % 5] : (car.skin || SKINS[car.id % 5]), hat: k ? (car.hat2 || 'cap') : (car.hat || 'helmet'),
  });
}
function updateRags(dt, world) {
  for (const r of Rags.list) {
    r.v[1] -= 24 * dt; r.p = v3.add(r.p, v3.mul(r.v, dt)); r.r = v3.add(r.r, v3.mul(r.w, dt)); r.life -= dt;
    const g = world.groundAt(r.p[0], r.p[2]);
    if (isFinite(g) && r.p[1] < g + .4 && r.p[1] > g - 2) { r.p[1] = g + .4; r.v = [r.v[0] * .6, Math.abs(r.v[1]) * .45, r.v[2] * .6]; r.w = v3.mul(r.w, .7); }
  }
  Rags.list = Rags.list.filter(r => r.life > 0 && r.p[1] > world.track.minY - 80);
}
function drawRags() {
  for (const r of Rags.list) drawPerson(M4.chain(M4.T(...r.p), M4.RX(r.r[0]), M4.RY(r.r[1]), M4.RZ(r.r[2]), M4.T(0, -.6, 0), M4.S(.7, .7, .7)), { col: r.col, skin: r.skin, hat: r.hat, arm: 'flail', t: G.clock + r.r[0] });
}
