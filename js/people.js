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
// where the driver sits in each car (from the car models)
const SEATS = new Proxy([], { get: (t, k) => k === 'length' ? MODELS.length : (typeof k === 'string' && /^\d+$/.test(k) && MODELS[+k] ? MODELS[+k].seat : undefined) });

// how far each hat reaches above the head's centre
const HAT_TOP = { none: .31, helmet: .57, cap: .65, party: 1.21, cone: 1.3, tophat: 1.05, cowboy: .78, chef: 1.12, viking: .75, crown: .91 };
function drawHat(H, hat, col, room = Infinity) {
  const top = HAT_TOP[hat] || .6;
  if (top > room) { // too tall for the car's roof: shrink it down onto the crown of the head
    const f = (room - .22) / (top - .22); if (f < .3) return;
    H = M4.chain(H, M4.T(0, .22, 0), M4.S(f, f, f), M4.T(0, -.22, 0));
  }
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
  drawHat(M4.mul(M, H), o.hat, o.col, o.ceil === undefined ? Infinity : o.ceil - hy);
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
    gunModel(M4.mul(M, G0), o.gun, o.flash);
  } else if (o.arm === 'rest') {
    arm(-1, [-.22, .42 + Math.sin((o.t || 0) * 3) * .03, .38]); arm(1, [.22, .42, .38]);
  } else { // flailing about in mid air
    const t = o.t || 0;
    arm(-1, [-.62, .95 + Math.sin(t * 17) * .25, .15]); arm(1, [.62, .95 + Math.cos(t * 15) * .25, .15]);
  }
}
function shadeHex(hex, f) { const c = hexRGB(hex); return '#' + c.map(v => Math.round(Math.min(1, v * f) * 255).toString(16).padStart(2, '0')).join(''); }

// both people in a car
// where the co-driver sits right now (car-local), given how far they're leaning out
function coSeat(car) {
  const st = SEATS[car.style] || SEATS[0], L = car.lean || 0;
  return [st.x + L * .85, st.y + L * .35, st.z];
}
// the two heads, car-local (used for hit-testing shots)
function crewHeads(car) {
  const st = SEATS[car.style] || SEATS[0], c = coSeat(car);
  return [[-st.x, st.y + 1.02 * st.sc, st.z], [c[0], c[1] + 1.02 * st.sc, c[2]]];
}
function drawCrew(car, base) {
  const st = SEATS[car.style] || SEATS[0], sc = st.sc, look = car.look || (car.look = { skin2: SKINS[(car.id * 3 + 1) % 5] });
  const wob = car.wob || [0, 0, 0, 0];
  const ko = car.koT > 0, coko = car.cokoT > 0;
  const seat = (x, y, z) => M4.chain(base, M4.T(x, y, z), M4.S(sc, sc, sc));
  const fp = car === G.follow && G.fpMode;
  if (fp === 'car') drawCockpit(car, base);
  else drawPerson(seat(-st.x, st.y, st.z), { col: car.color, skin: car.skin || SKINS[car.id % 5], hat: car.hat || 'helmet', wob: ko ? [.35 * Math.sin(G.clock * 3), .3] : [wob[0], wob[1]], arm: ko ? 'rest' : 'wheel', steer: car.steer, ceil: (st.ceil - st.y) / sc });
  if (ko && !fp) stars(M4.mul(base, M4.T(-st.x, st.y + 1.55 * sc, st.z)));
  // the co-driver: leans out of the window to shoot
  const L = car.lean || 0, side = 1, [cx, cy, cz] = coSeat(car);
  let aim = [.15 * side, .05, 1];
  if (car.aimPt) aim = v3.norm(qrot(qconj(car.q), v3.sub(car.aimPt, v3.add(car.pos, qrot(car.q, [cx, cy + .8, cz])))));
  const M = M4.chain(base, M4.T(cx, cy, cz), M4.RZ(-L * .45 * side), M4.S(sc, sc, sc));
  if (fp === 'gun') return;
  if (fp === 'car' && L < .25) { const e = cockpitEye(car); if (Math.hypot(cx - e[0], cy + 1.3 * sc - e[1], cz - e[2]) < .55) return; }   // right in your face: leave them out (leaning out with a gun, you see them)
  drawPerson(M, { col: shadeHex(car.color, .75), skin: look.skin2, hat: car.hat2 || 'cap', ceil: L < .2 ? (st.ceil - cy) / sc : undefined, wob: coko ? [-.3, .35] : [wob[2], wob[3]], arm: L > .25 && car.gun && !coko ? 'gun' : 'rest',
    aim: v3.norm(qrot([0, Math.sin(L * .45 * side / 2), 0, Math.cos(L * .45 * side / 2)], aim)), gun: car.gun ? car.gun.type : 'pistol', flash: (car.flashT || 0) > 0, t: G.clock });
  if (coko) stars(M4.mul(base, M4.T(cx, cy + 1.55 * sc, cz)));
}
// the gun models: M is the gun's grip, +z points down the barrel
function gunModel(M, type, fl) {
  const g = (n, m, c, e = 0) => GL.draw(n, M4.mul(M, m), c, 1, e, 4);
    switch (type) {
      case 'pistol':
        g('box', M4.TRS(0, .06, .24, 0, .15, .12, .58), '#8c95a3'); g('box', M4.TRS(0, -.03, .2, 0, .13, .08, .46), '#2f343d');                 // slide and frame
        for (let k = 0; k < 4; k++) g('box', M4.TRS(0, .07, .0 + k * .04, 0, .155, .09, .012), '#5f6773');                                         // grip lines on the slide
        g('cyl', M4.chain(M4.T(0, .05, .54), M4.RX(Math.PI / 2), M4.S(.07, .04, .07)), '#15171c');                                                  // muzzle
        g('box', M4.TRS(0, .135, .5, 0, .03, .03, .03), '#ffffff'); g('box', M4.TRS(0, .135, -.02, 0, .07, .03, .03), '#ffffff');                 // sights
        g('box', M4.chain(M4.T(0, -.17, .03), M4.RX(.25), M4.S(.12, .3, .15)), '#4a3626'); g('box', M4.TRS(0, -.09, .15, 0, .03, .08, .1), '#15171c');
        if (fl) g('sphere', M4.TRS(0, .02, .6, 0, .3, .3, .4), '#ffd27a', 1); break;
      case 'sniper':
        g('cyl', M4.chain(M4.T(0, 0, .6), M4.RX(Math.PI / 2), M4.S(.09, 1.7, .09)), '#15171c'); g('box', M4.TRS(0, -.02, -.05, 0, .16, .24, .8), '#6b4a2e');
        g('cyl', M4.chain(M4.T(0, .2, .25), M4.RX(Math.PI / 2), M4.S(.14, .55, .14)), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, 0, 1.5, 0, .35, .35, .5), '#ffd27a', 1); break;
      case 'shotgun':
        for (const sx of [-.06, .06]) g('cyl', M4.chain(M4.T(sx, 0, .5), M4.RX(Math.PI / 2), M4.S(.11, 1.1, .11)), '#2a2d33');
        g('box', M4.TRS(0, -.05, -.05, 0, .18, .22, .6), '#7a5232');
        if (fl) g('sphere', M4.TRS(0, 0, 1.15, 0, .5, .5, .6), '#ffd27a', 1); break;
      case 'grenade':
        g('cyl', M4.chain(M4.T(0, .02, .45), M4.RX(Math.PI / 2), M4.S(.3, .9, .3)), '#4a6b3a'); g('cyl', M4.chain(M4.T(0, -.12, .1), M4.RZ(Math.PI / 2), M4.S(.42, .3, .42)), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, 0, 1, 0, .4, .4, .4), '#ffd27a', 1); break;
      case 'rpg':
        g('cyl', M4.chain(M4.T(0, .05, .25), M4.RX(Math.PI / 2), M4.S(.26, 1.7, .26)), '#4a6b3a'); g('cone', M4.chain(M4.T(0, .05, 1.25), M4.RX(Math.PI / 2), M4.S(.32, .5, .32)), '#8a8f98');
        g('box', M4.TRS(0, -.18, .2, 0, .1, .26, .12), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .05, -.75, 0, .6, .6, .6), '#c9c9c9', .3); break;
      case 'magnum':
        g('box', M4.TRS(0, .04, .3, 0, .17, .2, .75), '#c9d1dc'); g('cyl', M4.chain(M4.T(0, -.01, .18), M4.RZ(Math.PI / 2), M4.S(.3, .2, .3)), '#8a8f98'); g('box', M4.TRS(0, -.16, .0, 0, .15, .32, .17), '#3a2414');
        if (fl) g('sphere', M4.TRS(0, .04, .8, 0, .45, .45, .55), '#ffd27a', 1); break;
      case 'taser':
        g('box', M4.TRS(0, .02, .2, 0, .2, .22, .5), '#ffd23a'); g('box', M4.TRS(0, .02, .48, 0, .18, .16, .1), '#15171c'); g('box', M4.TRS(0, -.14, .03, 0, .15, .3, .16), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .02, .6, 0, .3, .3, .3), '#9fe7ff', 1); break;
      case 'flare':
        g('cyl', M4.chain(M4.T(0, .03, .3), M4.RX(Math.PI / 2), M4.S(.22, .55, .22)), '#ff6a1f'); g('box', M4.TRS(0, -.14, .05, 0, .15, .3, .17), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .03, .65, 0, .4, .4, .4), '#ff5a3a', 1); break;
      case 'net':
        g('cyl', M4.chain(M4.T(0, .03, .35), M4.RX(Math.PI / 2), M4.S(.4, .7, .4)), '#3a5a3a'); g('cyl', M4.chain(M4.T(0, .03, .72), M4.RX(Math.PI / 2), M4.S(.48, .08, .48)), '#c9b98f'); g('box', M4.TRS(0, -.18, .1, 0, .15, .3, .17), '#2a2d33'); break;
      case 'sticky':
        g('cyl', M4.chain(M4.T(0, .03, .35), M4.RX(Math.PI / 2), M4.S(.3, .8, .3)), '#4a5160'); g('sphere', M4.TRS(0, .03, .78, 0, .3, .24, .3), '#2a2d33'); g('box', M4.TRS(0, -.16, .1, 0, .15, .3, .17), '#2a2d33'); break;
      case 'cryo':
        g('cyl', M4.chain(M4.T(0, .03, .4), M4.RX(Math.PI / 2), M4.S(.26, .8, .26)), '#dfe6ee'); g('cyl', M4.chain(M4.T(0, .03, .82), M4.RX(Math.PI / 2), M4.S(.34, .1, .34)), '#33c8ff', .6);
        g('cyl', M4.chain(M4.T(0, .24, .15), M4.RX(Math.PI / 2), M4.S(.2, .4, .2)), '#33c8ff', .3); g('box', M4.TRS(0, -.15, .08, 0, .15, .3, .17), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .03, .95, 0, .45, .45, .45), '#bfefff', 1); break;
      case 'shock':
        g('box', M4.TRS(0, .05, .25, 0, .3, .3, .7), '#4a505b'); g('cyl', M4.chain(M4.T(0, .05, .72), M4.RX(Math.PI / 2), M4.S(.55, .3, .55)), '#2a2d33');
        g('cyl', M4.chain(M4.T(0, .05, .88), M4.RX(Math.PI / 2), M4.S(.45, .04, .45)), '#7fd6ff', .7); g('box', M4.TRS(0, -.15, .05, 0, .14, .3, .16), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .05, 1.2, 0, .9, .9, .5), '#e8f6ff', .6); break;
      case 'mines':
        g('box', M4.TRS(0, 0, .1, 0, .45, .35, .55), '#3a4a2e'); g('cyl', M4.TRS(0, .22, .1, 0, .3, .1, .3), '#ff3b2f', .5);
        g('box', M4.TRS(0, -.2, -.05, 0, .14, .25, .16), '#2a2d33'); break;
      case 'mortar':
        g('cyl', M4.chain(M4.T(0, .15, .3), M4.RX(Math.PI / 2 - .5), M4.S(.36, 1.1, .36)), '#3a4a2e'); g('cyl', M4.chain(M4.T(0, -.12, .02), M4.S(.5, .12, .5)), '#2a2d33');
        g('box', M4.TRS(0, -.16, .2, 0, .12, .28, .14), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .45, .75, 0, .55, .55, .55), '#c9c9c9', .3); break;
      case 'oil':
        g('cyl', M4.TRS(0, .02, .2, 0, .4, .6, .4), '#2a2d33'); g('cyl', M4.TRS(0, .34, .2, 0, .42, .06, .42), '#ffd23a'); g('box', M4.TRS(0, -.16, .0, 0, .14, .28, .16), '#2a2d33'); break;
      case 'chain':
        g('box', M4.TRS(0, .03, .25, 0, .22, .24, .6), '#3a3f49'); for (let k = 0; k < 3; k++) g('cyl', M4.chain(M4.T(0, .03, .6 + k * .12), M4.RX(Math.PI / 2), M4.S(.3 - k * .06, .05, .3 - k * .06)), '#c88a3a');
        g('sphere', M4.TRS(0, .03, .95, 0, .16, .16, .16), '#9fe7ff', 1); g('box', M4.TRS(0, -.16, .05, 0, .14, .3, .16), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .03, 1.1, 0, .5, .5, .5), '#bff4ff', 1); break;
      case 'smoke':
        g('cyl', M4.chain(M4.T(0, .03, .4), M4.RX(Math.PI / 2), M4.S(.32, .85, .32)), '#5a6270'); g('box', M4.TRS(0, -.15, .08, 0, .15, .3, .17), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .03, .95, 0, .6, .6, .6), '#d8d8d8', .3); break;
      case 'gravity':
        g('cyl', M4.chain(M4.T(0, .03, .35), M4.RX(Math.PI / 2), M4.S(.3, .7, .3)), '#2a2440'); g('sphere', M4.TRS(0, .03, .78, 0, .34, .34, .34), '#c58aff', .8);
        g('box', M4.TRS(0, -.15, .08, 0, .15, .3, .17), '#2a2d33'); if (fl) g('sphere', M4.TRS(0, .03, 1, 0, .5, .5, .5), '#c58aff', 1); break;
      case 'bowl':
        g('cyl', M4.chain(M4.T(0, .08, .4), M4.RX(Math.PI / 2), M4.S(.55, .95, .55)), '#c83a2a'); g('cyl', M4.chain(M4.T(0, .08, .88), M4.RX(Math.PI / 2), M4.S(.6, .05, .6)), '#ffd23a');
        g('box', M4.TRS(0, -.2, .1, 0, .14, .3, .16), '#2a2d33'); if (fl) g('sphere', M4.TRS(0, .08, 1.05, 0, .7, .7, .5), '#d8d8d8', .3); break;
      case 'emp':
        g('box', M4.TRS(0, .04, .2, 0, .34, .3, .5), '#4a505b'); g('cyl', M4.TRS(0, .26, .2, 0, .26, .08, .26), '#7fd6ff', .8); g('box', M4.TRS(0, -.15, .05, 0, .14, .3, .16), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .1, .3, 0, 1.2, .3, 1.2), '#9fe7ff', .6); break;
      case 'harpoon':
        g('cyl', M4.chain(M4.T(0, 0, .45), M4.RX(Math.PI / 2), M4.S(.14, 1.2, .14)), '#7a5232'); g('cone', M4.chain(M4.T(0, 0, 1.15), M4.RX(Math.PI / 2), M4.S(.22, .35, .22)), '#c9d1dc'); break;
      case 'fifty':   // the gun's on the roof: the co-driver just has the remote trigger
        g('box', M4.TRS(0, 0, .1, 0, .22, .3, .3), '#2a2d33'); g('box', M4.TRS(0, .17, .16, 0, .1, .06, .1), '#ff3b2f', .6); break;
      case 'flamer':
        g('cyl', M4.chain(M4.T(0, .02, .45), M4.RX(Math.PI / 2), M4.S(.16, 1.1, .16)), '#3a3f49'); g('cyl', M4.chain(M4.T(0, .02, 1.02), M4.RX(Math.PI / 2), M4.S(.24, .14, .24)), '#15171c');
        g('cyl', M4.chain(M4.T(0, -.22, .25), M4.RX(Math.PI / 2), M4.S(.36, .55, .36)), '#c4262e'); g('box', M4.TRS(0, -.12, -.02, 0, .14, .3, .16), '#2a2d33');
        g('sphere', M4.TRS(0, .02, 1.12, 0, .09, .09, .12), '#4fa8ff', 1);   // the pilot light
        if (fl) g('sphere', M4.TRS(0, .02, 1.3, 0, .35, .35, .45), '#ffb02a', 1); break;
      case 'rail':
        g('box', M4.TRS(0, .03, .45, 0, .22, .2, 1.4), '#2a2d33'); for (let k = 0; k < 4; k++) g('cyl', M4.chain(M4.T(0, .03, .2 + k * .28), M4.RX(Math.PI / 2), M4.S(.34, .1, .34)), '#33c8ff', .5 + .5 * Math.sin(G.clock * 8 + k));
        g('box', M4.TRS(0, -.16, .0, 0, .14, .3, .16), '#2a2d33');
        if (fl) g('sphere', M4.TRS(0, .03, 1.3, 0, .5, .5, .5), '#bff4ff', 1); break;
      case 'strike':   // a laser designator with a radio
        g('box', M4.TRS(0, .03, .2, 0, .26, .22, .55), '#3d4a32'); g('cyl', M4.chain(M4.T(0, .03, .5), M4.RX(Math.PI / 2), M4.S(.16, .12, .16)), '#ff3b2f', 1);
        g('cyl', M4.TRS(.1, .3, .02, 0, .03, .35, .03), '#15171c'); g('box', M4.TRS(0, -.14, .05, 0, .14, .28, .16), '#2a2d33'); break;
      case 'nuke':
        g('cyl', M4.chain(M4.T(0, .08, .35), M4.RX(Math.PI / 2), M4.S(.42, 1.1, .42)), '#5a6a4a'); g('sphere', M4.TRS(0, .08, .95, 0, .32, .32, .3), '#e8c43a');
        g('box', M4.TRS(0, -.18, .1, 0, .14, .3, .16), '#2a2d33'); if (fl) g('sphere', M4.TRS(0, .08, 1.2, 0, .6, .6, .6), '#d8d8d8', .3); break;
    }
}

// first person: the inside of your car (dash, dials, wheel and your hands), kept low and thin so you can see out
const ROOF_Y = new Proxy([], { get: (t, k) => (typeof k === 'string' && MODELS[+k] ? MODELS[+k].roof : 0) });
// where your eyes are in the driver's seat (car space): always well clear of the bonnet so the road shows
function cockpitEye(car, modelSpace) {
  const st = SEATS[car.style] || SEATS[0], M = MODELS[car.style || 0] || MODELS[0];
  const z = st.z + .14;
  // your eyes sit a proper head-height above the door tops (whatever the seat does to fit hats in), just under the roof lining
  let y = Math.max(st.y + 1.1 * st.sc, bodyTopC(M, z) + .25); if (M.cabin) y = Math.min(y, M.roof - .1);
  const k = M.scale || 1; if (modelSpace || k === 1) return [-st.x, y, z];
  return [-st.x * k, y * k - GROUND_Y * (k - 1), z * k];   // a big car: the body is drawn scaled up about the road
}
// the driver's seat, built from the car's own cabin: real A-pillars and roof edge, a dashboard at the real scuttle,
// dials, a glowing centre screen, and the wheel in your hands. The rest of the car is the real model, drawn round you.
function drawCockpit(car, base) {
  const st = SEATS[car.style] || SEATS[0], [dx, ey, ez] = cockpitEye(car, true), style = car.style || 0, M = MODELS[style] || MODELS[0];
  const D = (n, m, c, e = 0, mat = 4) => GL.draw(n, M4.mul(base, m), c, 1, e, mat);
  const paint = car.paint || car.color, dash = '#1d2026', dash2 = '#2a2e36', trim = shadeHex(paint, .55);
  const between = (A, Bp, r, col, mat = 4) => { // a rounded bar between two points in car space
    const a = M4.xform(base, ...A), b = M4.xform(base, ...Bp), P0 = [a[0], a[1], a[2]], P1 = [b[0], b[1], b[2]], d = v3.sub(P1, P0), l = v3.len(d), m = v3.mul(v3.add(P0, P1), .5);
    GL.draw('cyl', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(r, l, r)), col, 1, 0, mat);
  };
  const C = M.cabin, zf = C ? C[C.length - 1][0] : ez + 1.2;                          // where the windscreen meets the body
  const kb = keyAt(M.body, zf), wB = C ? kb[3] * kb[4] * M.cw : kb[3] * .8, yTop = Math.min(ey - .15, Math.max(bodyTopC(M, zf), bodyTopC(M, zf - .4)) + .07);   // the dash sits on the scuttle, above the body line
  if (C) { // the frame of the glass: A-pillars up to the roof, the header rail, and the roof edges running back past you
    const kr = C[C.length - 2], zr = kr[0], kbr = keyAt(M.body, zr), wR = kbr[3] * kbr[4] * M.cw * kr[2] * .98, yr = Math.min(kr[1], M.roof) - .03;
    for (const s2 of [-1, 1]) {
      between([s2 * wB * .96, yTop, zf - .02], [s2 * wR, yr, zr], .05, dash2);
      between([s2 * wR, yr, zr], [s2 * wR * .98, yr + .01, ez - .9], .045, dash2);
    }
    between([-wR, yr, zr], [wR, yr, zr], .05, dash2);
    D('box', M4.TRS(0, yr - .08, zr - .06, 0, .2, .055, .02), '#9fb4c8', 0, GL.MAT.GLOSS);   // the rear-view mirror
    D('box', M4.TRS(0, yr - .04, zr - .04, 0, .03, .07, .03), dash2);
  } else for (const s2 of [-1, 1]) between([s2 * .6, yTop, zf - .05], [s2 * .45, yTop + .18, zf + .1], .015, '#c9d0db');   // open cars: a little wind deflector
  // the dashboard: a padded top that runs from under the windscreen right back to just in front of you, following the body line,
  // so all you see below the glass is the dash (not the car's paintwork) - then its face, with the dials and a screen
  const zA = ez + .46, zB = zf + .04, bt = z => Math.max(bodyTopC(M, z), bodyTopC(M, Math.min(zB, z + .3)));
  let yDash = -9;
  for (let k = 0; k < 6; k++) {
    const za = zA + (zB - zA) * k / 6, zb = zA + (zB - zA) * (k + 1) / 6, ya = Math.min(ey - .13, bt(za) + .05), yb = Math.min(ey - .13, bt(zb) + .05), kk = keyAt(M.body, (za + zb) / 2);
    const w = Math.max(1.1, (C ? kk[3] * kk[4] * M.cw : kk[3] * .85) * 2.04), d = Math.hypot(zb - za, yb - ya);
    D('box', M4.chain(M4.T(0, (ya + yb) / 2 - .05, (za + zb) / 2), M4.RX(-Math.atan2(yb - ya, zb - za)), M4.S(w, .1, d + .02)), k % 2 ? dash : '#20232a');
    yDash = Math.max(yDash, ya);
  }
  const yTop2 = Math.min(ey - .13, bt(zA) + .05), dw = 2 * wB;
  D('box', M4.TRS(0, yTop2 - .2, zA - .03, 0, Math.max(1.1, dw), .34, .08), dash2);                                      // the dash's face, towards you
  D('box', M4.TRS(0, yTop2 + .002, zA + .02, 0, Math.max(1.1, dw) * .98, .012, .03), trim, .15);                        // a strip of your colour along its edge
  // the instrument binnacle in front of you, with two dials whose needles move
  const bz = zA - .06, by = yTop2 - .09;
  between([dx - .25, yTop2 + .02, zA + .02], [dx + .25, yTop2 + .02, zA + .02], .07, dash);
  const spd = Math.min(1, speedOf(car) / 60), rpm = Math.min(1, (speedOf(car) % 11) / 11 * .7 + .3);
  for (const [ox, val, col] of [[-.11, spd, '#ff3b2f'], [.11, rpm, '#ffb347']]) {
    const Dm = M4.chain(M4.T(dx + ox, by, bz), M4.RX(-.3));
    D('cyl', M4.mul(Dm, M4.chain(M4.RX(Math.PI / 2), M4.S(.18, .02, .18))), '#0b0d12');
    D('cyl', M4.mul(Dm, M4.chain(M4.T(0, 0, -.004), M4.RX(Math.PI / 2), M4.S(.2, .01, .2))), '#c9d0db', .2);
    for (let k = 0; k <= 8; k++) { const a = -2.3 + k / 8 * 4.6; D('box', M4.mul(Dm, M4.chain(M4.T(Math.sin(a) * .07, Math.cos(a) * .07, -.012), M4.RZ(-a), M4.S(.006, .018, .004))), k > 6 ? '#ff3b2f' : '#ffffff', .8); }
    D('box', M4.mul(Dm, M4.chain(M4.T(0, 0, -.016), M4.RZ(-(-2.3 + val * 4.6)), M4.T(0, .03, 0), M4.S(.008, .065, .004))), col, 1);
  }
  { // the centre screen: a little sat-nav, glowing
    const Sm = M4.chain(M4.T(0, yTop2 - .14, zA - .08), M4.RX(-.25));
    D('box', M4.mul(Sm, M4.S(.32, .19, .02)), '#0b0d12');
    D('box', M4.mul(Sm, M4.TRS(0, 0, -.012, 0, .28, .15, .005)), '#103a6e', .85);
    D('box', M4.mul(Sm, M4.chain(M4.T(.02, -.01, -.016), M4.RZ(.6), M4.S(.016, .11, .004))), '#ffd23a', 1);
    D('box', M4.mul(Sm, M4.TRS(-.06, .04, -.016, 0, .03, .03, .004)), '#3ddc84', 1);
  }
  // door cards down each side, at elbow height
  for (const sx of [-1, 1]) D('box', M4.TRS(sx * (Math.max(1.1, dw) / 2 + .02), yTop2 - .08, ez + .1, 0, .08, .16, 1.4), dash2);
  // the wheel: a thick leather rim, three spokes, a coloured top marker, turning with your hands on it
  const W = M4.chain(M4.T(dx, Math.min(ey - .25, yTop2 - .1), ez + .34), M4.RX(-.5), M4.RZ(-(car.steer || 0) * 1.6));
  const RIM = .15, K = 32;
  for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2; D('box', M4.mul(W, M4.chain(M4.T(Math.cos(a) * RIM, Math.sin(a) * RIM, 0), M4.RZ(a), M4.S(.034, 2 * Math.PI * RIM / K + .006, .036))), Math.abs(a - Math.PI / 2) < .12 ? '#ffd23a' : '#17191e'); }
  for (const a of [Math.PI / 2 + .15, -Math.PI / 2 - .15, 0, Math.PI]) if (a !== Math.PI / 2 + .15) D('box', M4.mul(W, M4.chain(M4.RZ(a), M4.T(RIM / 2, 0, .005), M4.S(RIM, .026, .016))), '#3a3f49', 0, GL.MAT.GLOSS);
  D('cyl', M4.chain(W, M4.RX(Math.PI / 2), M4.S(.08, .035, .08)), trim, .1);
  const glove = '#202329', sleeve = shadeHex(car.color, .42);
  for (const s2 of [-1, 1]) {
    const a = s2 > 0 ? .15 : Math.PI - .15, hx = Math.cos(a) * RIM, hy = Math.sin(a) * RIM;
    const hand = M4.xform(M4.mul(base, W), hx, hy, -.015), sh = M4.xform(base, dx + s2 * .26, ey - .66, ez - .15);
    GL.draw('sphere', M4.TRS(hand[0], hand[1], hand[2], 0, .055, .05, .06), glove, 1, 0, 4);
    const h = [hand[0], hand[1], hand[2]], q = [sh[0], sh[1], sh[2]], d = v3.sub(h, q), l = v3.len(d), m = v3.mul(v3.add(h, q), .5);
    GL.draw('sphere', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.055, .055, l * .55)), sleeve, 1, 0, 4);
    GL.draw('cyl', M4.chain(M4.T(...v3.add(h, v3.mul(d, -.12))), M4.RY(Math.atan2(d[0], d[2])), M4.RX(Math.PI / 2 - Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.1, .03, .1)), '#ffd23a', 0, 4);   // a stripe on each cuff
  }
}

// first person while aiming: the gun and your co-driver's hands in front of the camera
function drawViewmodel(car, eye, look) {
  if (!car.gun) return;
  const f = v3.norm(v3.sub(look, eye)), r = v3.norm(v3.cross(f, [0, 1, 0])), u = v3.cross(r, f), lft = v3.mul(r, -1);
  const kick = (car.flashT || 0) / .12, bob = Math.sin(G.clock * 7) * .004 * Math.min(1, speedOf(car) / 20);
  const P = v3.add(eye, v3.add(v3.add(v3.mul(r, .2), v3.mul(u, -.13 + bob + kick * .012)), v3.mul(f, .5 - kick * .04)));
  const M = new Float32Array([lft[0], lft[1], lft[2], 0, u[0], u[1], u[2], 0, f[0], f[1], f[2], 0, P[0], P[1], P[2], 1]);
  // turned in a little towards the crosshair so you see the side of the gun, kicking up when it fires
  const Mk = M4.chain(M, M4.RY(.42), M4.RZ(-.12), M4.RX(-kick * .3));   // turned well in, so you see its side, not just the back
  gunModel(M4.mul(Mk, M4.S(.34, .34, .34)), car.gun.type, car.flashT > 0);
  const skin = '#2a2d33', sleeve = shadeHex(car.color, .45);
  const limb = (A, Bp, r, col) => { // a capsule from A to B, both in gun space
    const a = M4.xform(Mk, ...A), b = M4.xform(Mk, ...Bp), P0 = [a[0], a[1], a[2]], P1 = [b[0], b[1], b[2]], d = v3.sub(P1, P0), l = v3.len(d), m = v3.mul(v3.add(P0, P1), .5);
    GL.draw('sphere', M4.chain(M4.T(...m), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(r, r, l / 2 + r * .6)), col, 1, 0, 4);
  };
  limb([0, -.055, -.02], [.1, -.5, -.42], .042, sleeve);          // gun hand: forearm down off the bottom of the screen
  limb([.01, -.03, .1], [-.28, -.45, -.12], .038, sleeve);         // the other arm under the barrel
  GL.draw('sphere', M4.mul(Mk, M4.TRS(0, -.05, -.01, 0, .034, .04, .04)), skin, 1, 0, 4);
  GL.draw('sphere', M4.mul(Mk, M4.TRS(.01, -.028, .1, 0, .03, .03, .034)), skin, 1, 0, 4);
}

// little stars going round a knocked-out head
function stars(M) {
  for (let k = 0; k < 4; k++) { const a = G.clock * 4 + k * Math.PI / 2; GL.draw('sphere', M4.mul(M, M4.TRS(Math.cos(a) * .45, Math.sin(a * 2) * .05, Math.sin(a) * .45, 0, .13, .13, .13)), '#ffe14d', 1, 1, 0, false); }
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
