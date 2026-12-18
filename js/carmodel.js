'use strict';
// Car models. Each body is lofted from a smooth side profile with real wheel arches cut into it.
// Windows, pillars, lights, grilles, panel lines and liveries are coloured regions of that same
// surface, and every add-on (wings, mirrors, splitters, exhausts, scoops) is placed by measuring
// the surface first, so its mounts start inside the bodywork. Nothing floats.
// Car space: x right, y up, z forward. The road is at y = -0.87 under a car at rest.

const GROUND_Y = -.87;
const CAR_STYLES = ['GT Coupe', 'Muscle', 'Buggy', 'Saloon', 'Hypercar', 'Supercar', 'Rally', 'Touring', 'Monster Truck', 'Stretch Limo', 'Battle Wagon', 'Police Interceptor', 'Ice Cream Van', 'Bubble Car', 'Wedge Truck'];
const CAR_STATS = [
  { price: 0, desc: 'Low, wide fastback GT with big hips over the rear wheels. Drives: the all-rounder.' },
  { price: 0, desc: 'Long bonnet, fastback roof and a scoop. Pure American muscle. Drives: huge shove, lazy nose, loves to slide.' },
  { price: 0, desc: 'Tube-frame off-roader: roll cage, long-travel suspension, fat tyres. Drives: shrugs off grass and mud, but lower top speed.' },
  { price: 0, desc: 'A four-door super saloon: wide hips, quad pipes and room for the crew. Drives: planted and forgiving.' },
  { price: 450, desc: 'A Le Mans prototype: bubble canopy, shark fin and a huge rear wing. Drives: fastest flat out, turns wide.' },
  { price: 450, desc: 'A mid-engined wedge: knife-edge nose, side intakes and a louvred engine cover. Drives: punchy and pointy, with a nervous tail.' },
  { price: 300, desc: 'A rally hatch: box arches, mud flaps, roof scoop and a big wing. Drives: drifts on demand, happy off the road.' },
  { price: 250, desc: 'A boxy touring coupe with a ducktail. Drives: corners like it is on rails.' },
  { price: 500, desc: 'A lifted pickup on giant tyres, 20% bigger than everything else. Drives: heavy, bouncy, shrugs off grass and bumps, and shoves smaller cars out of the way.' },
  { price: 400, desc: 'A stretch limo, nearly twice as long as a normal car. Plenty of room for the whole crew. Drives: smooth and fast in a straight line, turns like a boat.' },
  { price: 450, desc: 'A huge boxy armoured 4x4 with a bull bar. Drives: heavy and tough: takes more damage and barely notices bumps from other cars.' },
  { price: 350, desc: 'A pursuit saloon with a flashing light bar and a push bar. (Not a real police car. Totally legal.) Drives: quick off the line and stable at speed.' },
  { price: 350, desc: 'A tall ice cream van with a giant cone on the roof and a stripy awning over the serving hatch. Drives: tippy in the corners, but nobody minds.' },
  { price: 200, desc: 'A tiny bubble car: two seats, a big glass dome and wheels at the corners. Drives: darts round corners, but runs out of puff at the top.' },
  { price: 500, desc: 'A flat-panelled stainless wedge of a truck with a light bar right across the nose. Drives: strong and tough, a bit wide in the corners.' },
];
// garage mods: [name, price]. Mods are looks only: they don't change how a car drives (the car itself does, see HANDLING in cars.js)
const MODS = {
  rim: { std: ['5-spoke', 0], mesh: ['Mesh', 60], dish: ['Deep Dish', 80], tri: ['Tri-spoke', 60], black: ['Stealth Black', 70], gold: ['Gold', 150] },
  livery: { none: ['Plain', 0], stripes: ['Racing Stripes', 50], flames: ['Flames', 120], checker: ['Checker Band', 90], twotone: ['Two-tone', 80], number: ['Race Number', 40] },
  spoiler: { none: ['None', 0], lip: ['Lip', 40], duck: ['Ducktail', 70], wing: ['GT Wing', 100], swan: ['Swan-neck Wing', 140] },
  aero: { none: ['None', 0], splitter: ['Front Splitter', 60], canards: ['Splitter + Canards', 110], diffuser: ['Rear Diffuser', 80] },
  hood: { stock: ['Stock', 0], vents: ['Vented', 60], carbon: ['Carbon', 90], scoop: ['Scoop', 70] },
  roof: { none: ['None', 0], fin: ['Shark Fin', 40], scoop: ['Roof Scoop', 70], lights: ['Light Pod', 90], rack: ['Roof Rack', 50] },
  exhaust: { std: ['Standard', 0], twin: ['Big Twins', 50], quad: ['Quad Tips', 80], flames: ['Flame Pops', 90] },
  bull: { none: ['None', 0], bar: ['Bull Bar', 60], plow: ['Ram Plough', 110], spikes: ['Spiked Bumper', 130] },
  tint: { stock: ['Light Tint', 0], dark: ['Dark', 30], limo: ['Limo Black', 60], blue: ['Ice Blue', 60], mirror: ['Mirror Chrome', 90], gold: ['Gold Mirror', 120] },
  smoke: { white: ['White', 0], black: ['Black', 40], red: ['Red', 60], pink: ['Pink', 60], blue: ['Blue', 60], green: ['Green', 60], yellow: ['Yellow', 60] },
  flame: { orange: ['Orange', 0], blue: ['Blue', 60], green: ['Green', 70], purple: ['Purple', 70], white: ['White Hot', 90] },
};
const MOD_CATS = Object.keys(MODS), MOD_DEF = Object.fromEntries(MOD_CATS.map(k => [k, Object.keys(MODS[k])[0]]));
const MOD_LABEL = { rim: 'RIMS', livery: 'LIVERY', spoiler: 'SPOILER', aero: 'AERO', hood: 'BONNET', roof: 'ROOF', exhaust: 'EXHAUST', bull: 'FRONT BUMPER', tint: 'WINDOW TINT', smoke: 'TYRE SMOKE', flame: 'BOOST FLAME' };
// colours for the looks that are just a colour
const TINT_COL = { stock: ['#8796ab', 0], dark: ['#3e4552', 0], limo: ['#101216', 0], blue: ['#5fb8ff', .05], mirror: ['#d4dce8', .08], gold: ['#d9ab45', .1] };
const SMOKE_COL = { white: '#cfd3d8', black: '#25272c', red: '#e8505a', pink: '#ff8ad8', blue: '#7ab8ff', green: '#8dff8a', yellow: '#ffe36a' };
const FLAME_COL = { orange: ['#ff8a1f', '#ffd23a'], blue: ['#2f7dff', '#9fe7ff'], green: ['#2fdc4a', '#c8ff7a'], purple: ['#a14bff', '#ff8af0'], white: ['#dfe9ff', '#ffffff'] };
const ACCENTS = ['#ffffff', '#14171d', '#ff4d5e', '#ffd23a', '#3ddc84', '#2f8cff', '#ff8a1f', '#a14bff', '#c9d0db'];

// ---- the models. body: [z, bottom y, top y, half width, top width fraction, roundness] keyframes, rear to front.
// cabin: [z, roof y (null = sits on the body), top width fraction]; r/w: wheel radius and width [front, rear]; track: wheel x.
// head/tail: light panels [y0, y1, |x|0, |x|1]; grille: [y0, y1, |x| max]; doors: door shut lines (z); bonnet: bonnet's back edge (z)
const MODELS = [
  { name: 'GT Coupe', r: [.45, .47], w: [.44, .5], track: .9, xin: .6,
    body: [[-2.33, -.5, -.1, .86, .8, .5], [-2.24, -.58, .04, 1.05, .8, .4], [-1.75, -.63, .13, 1.16, .76, .34], [-1.0, -.65, .11, 1.12, .76, .34], [-.2, -.66, .06, 1.06, .78, .34],
      [.6, -.66, .02, 1.08, .8, .34], [1.35, -.64, -.01, 1.12, .8, .35], [1.95, -.6, -.09, 1.06, .78, .4], [2.28, -.54, -.2, .95, .74, .45], [2.37, -.47, -.3, .76, .7, .5]],
    cabin: [[-1.62, null, .7], [-1.1, .3, .66], [-.5, .47, .64], [.05, .48, .64], [.42, .36, .66], [.85, null, .7]], cw: .84, bpillar: -.35,
    head: [-.22, -.08, .42, .9], tail: [-.06, .05, .3, 1.0], grille: [-.5, -.34, .62], doors: [.55, -.95], bonnet: 1.0, deck: -1.95, mir: .55, front: 2.37,
    exhaust: [[-.24, -.5], [.24, -.5]], seat: { x: .4, y: -.42, z: -.35, sc: .58 }, roof: .48 },
  { name: 'Muscle', bulge: .085, flare: 1.35, r: [.47, .48], w: [.46, .54], track: .9, xin: .6,
    body: [[-2.37, -.5, .02, .96, .86, .3], [-2.27, -.6, .14, 1.1, .84, .28], [-1.4, -.63, .17, 1.15, .84, .28], [0, -.65, .11, 1.12, .85, .28], [1.4, -.64, .12, 1.15, .85, .28],
      [2.2, -.6, .07, 1.1, .85, .3], [2.37, -.54, -.02, 1.0, .84, .34]],
    cabin: [[-1.72, null, .72], [-1.2, .36, .68], [-.45, .54, .66], [.05, .54, .66], [.42, .45, .68], [.78, null, .72]], cw: .84, bpillar: -.4,
    head: [-.12, .0, .62, .95], tail: [-.06, .08, .25, .98], grille: [-.15, .02, .6], doors: [.5, -1.0], bonnet: .85, deck: -2.0, mir: .45, front: 2.37,
    exhaust: [[-.62, -.5], [.62, -.5]], seat: { x: .42, y: -.38, z: -.4, sc: .6 }, roof: .54 },
  { name: 'Buggy', r: [.52, .54], w: [.5, .58], track: 1.02, xin: 2, open: true,
    body: [[-1.95, -.5, -.18, .72, .86, .4], [-1.6, -.58, -.1, .82, .86, .34], [.3, -.6, -.12, .82, .86, .34], [1.3, -.55, -.2, .74, .84, .36], [2.0, -.45, -.3, .5, .8, .45]],
    cabin: null, head: [-.3, -.22, .25, .5], tail: [-.26, -.18, .4, .68], grille: [-.45, -.3, .4], doors: [], bonnet: .9, deck: -1.5, mir: 0, front: 2.0,
    exhaust: [[.5, -.4]], seat: { x: .38, y: -.38, z: -.2, sc: .7 }, roof: .55 },
  { name: 'Saloon', r: [.46, .47], w: [.44, .5], track: .9, xin: .6,
    body: [[-2.38, -.5, .06, .96, .84, .3], [-2.28, -.6, .16, 1.08, .84, .28], [-1.5, -.63, .15, 1.12, .84, .28], [0, -.65, .1, 1.1, .85, .28], [1.4, -.64, .08, 1.13, .84, .28],
      [2.15, -.6, .0, 1.08, .84, .3], [2.38, -.54, -.1, .98, .82, .34]],
    cabin: [[-1.78, null, .72], [-1.32, .44, .68], [-.6, .58, .66], [.1, .58, .66], [.52, .44, .68], [.9, null, .72]], cw: .86, bpillar: -.42,
    head: [-.06, .04, .5, .92], tail: [.0, .1, .35, 1.0], grille: [-.2, -.04, .48], doors: [.6, -.42, -1.32], bonnet: 1.05, deck: -2.02, mir: .6, front: 2.38,
    exhaust: [[-.52, -.5], [-.34, -.5], [.34, -.5], [.52, -.5]], seat: { x: .4, y: -.4, z: -.25, sc: .58 }, roof: .58 },
  { name: 'Hypercar', bulge: .015, flare: 1.7, r: [.47, .48], w: [.46, .54], track: .92, xin: .62,
    body: [[-2.42, -.56, .02, .94, .7, .42], [-2.12, -.63, .16, 1.13, .68, .36], [-1.35, -.66, .08, 1.18, .6, .32], [-.6, -.68, -.08, 1.1, .58, .32], [.4, -.68, -.14, 1.08, .58, .32],
      [1.35, -.68, -.1, 1.16, .62, .32], [2.0, -.66, -.27, 1.1, .7, .36], [2.45, -.64, -.4, .96, .8, .45]],
    cabin: [[-1.3, null, .62], [-.85, .2, .56], [-.25, .36, .54], [.25, .35, .54], [.65, .15, .56], [1.02, null, .62]], cw: .64, bpillar: -9,
    head: [-.32, -.26, .5, .98], tail: [-.02, .04, .2, 1.05], grille: [-.6, -.42, .85], doors: [.55, -.6], bonnet: 1.1, deck: -2.0, mir: .75, front: 2.45,
    exhaust: [[0, -.22]], seat: { x: .36, y: -.5, z: -.2, sc: .55 }, roof: .36 },
  { name: 'Supercar', bulge: .02, flare: 1.5, r: [.46, .49], w: [.46, .56], track: .92, xin: .62,
    body: [[-2.3, -.5, .1, 1.0, .78, .25], [-2.15, -.6, .2, 1.15, .76, .22], [-1.4, -.64, .18, 1.2, .7, .22], [-.6, -.66, .02, 1.12, .76, .22], [.4, -.67, -.04, 1.1, .78, .22],
      [1.35, -.66, -.06, 1.15, .82, .24], [2.0, -.64, -.17, 1.08, .84, .28], [2.42, -.6, -.32, .95, .86, .34]],
    cabin: [[-1.3, null, .6], [-.95, .26, .56], [-.4, .38, .54], [.1, .36, .54], [.75, .08, .58], [1.15, null, .62]], cw: .7, bpillar: -9,
    head: [-.4, -.34, .45, .95], tail: [-.04, .06, .3, 1.02], grille: [-.6, -.47, .75], doors: [.8, -.7], bonnet: 1.2, deck: -1.95, mir: .85, front: 2.42,
    exhaust: [[-.16, -.32], [.16, -.32]], seat: { x: .36, y: -.5, z: -.25, sc: .55 }, roof: .38 },
  { name: 'Rally', bulge: .03, flare: 1.6, r: [.44, .44], w: [.44, .48], track: .92, xin: .62,
    body: [[-2.06, -.54, .12, .98, .84, .3], [-1.96, -.6, .22, 1.12, .84, .28], [-1.35, -.62, .22, 1.2, .82, .28], [-.4, -.62, .16, 1.1, .84, .28], [.8, -.62, .12, 1.12, .84, .28],
      [1.35, -.6, .1, 1.2, .82, .28], [1.9, -.56, -.01, 1.1, .82, .3], [2.17, -.5, -.12, 1.0, .8, .35]],
    cabin: [[-1.98, null, .72], [-1.86, .62, .7], [-.6, .66, .68], [.05, .65, .68], [.5, .42, .7], [.8, null, .72]], cw: .84, bpillar: -.35,
    head: [-.08, .04, .5, .9], tail: [.12, .3, .7, 1.0], grille: [-.12, .03, .48], doors: [.55, -.6], bonnet: .9, deck: -2.0, mir: .6, front: 2.17,
    exhaust: [[-.6, -.52]], seat: { x: .42, y: -.32, z: -.2, sc: .6 }, roof: .64 },
  { name: 'Touring', r: [.45, .46], w: [.44, .52], track: .9, xin: .6,
    body: [[-2.33, -.52, .16, .98, .86, .28], [-2.22, -.6, .14, 1.1, .85, .27], [-1.4, -.63, .1, 1.14, .85, .27], [0, -.65, .06, 1.1, .86, .27], [1.4, -.64, .03, 1.14, .85, .27],
      [2.15, -.6, -.04, 1.08, .84, .3], [2.33, -.55, -.12, 1.0, .82, .34]],
    cabin: [[-1.42, null, .72], [-1.08, .4, .7], [-.4, .5, .68], [.1, .5, .68], [.46, .4, .7], [.82, null, .72]], cw: .86, bpillar: -.35,
    head: [-.12, -.02, .5, .95], tail: [.0, .12, .4, 1.02], grille: [-.16, -.04, .5], doors: [.55, -.95], bonnet: 1.0, deck: -1.85, mir: .5, front: 2.33,
    exhaust: [[.55, -.5]], seat: { x: .4, y: -.4, z: -.3, sc: .58 }, roof: .5 },
  { name: 'Monster Truck', scale: 1.2, r: [.78, .78], w: [.62, .62], track: 1.12, xin: .7,
    body: [[-2.45, .02, .62, 1.1, .95, .15], [-2.36, -.04, .7, 1.18, .95, .12], [-.35, -.04, .72, 1.18, .95, .12], [-.25, -.04, .8, 1.18, .92, .15], [1.45, -.02, .82, 1.18, .9, .15],
      [2.2, .0, .74, 1.16, .88, .2], [2.45, .04, .6, 1.08, .85, .25]],
    cabin: [[-.35, null, .9], [-.22, 1.46, .86], [.85, 1.46, .86], [1.4, null, .9]], cw: .9, bpillar: .3,
    head: [.5, .64, .55, .95], tail: [.42, .6, .8, 1.04], grille: [.18, .66, .7], doors: [1.25, -.22], bonnet: 1.45, deck: -.3, mir: 1.2, front: 2.45,
    exhaust: [[-.65, .1], [.65, .1]], seat: { x: .45, y: .42, z: .35, sc: .62 }, roof: 1.46 },
  { name: 'Stretch Limo', scale: 1.05, wz: 2.3, r: [.46, .47], w: [.44, .5], track: .9, xin: .6,
    body: [[-3.5, -.5, .06, .96, .84, .3], [-3.4, -.6, .16, 1.08, .84, .28], [-2.6, -.63, .15, 1.12, .84, .28], [0, -.65, .1, 1.1, .85, .28], [2.5, -.64, .08, 1.13, .84, .28],
      [3.27, -.6, .0, 1.08, .84, .3], [3.5, -.54, -.1, .98, .82, .34]],
    cabin: [[-2.9, null, .72], [-2.45, .44, .68], [-1.8, .56, .66], [1.2, .56, .66], [1.62, .44, .68], [2.0, null, .72]], cw: .86, bpillar: .3,
    head: [-.06, .04, .5, .92], tail: [.0, .1, .35, 1.0], grille: [-.2, -.04, .48], doors: [1.7, .35, -1.0, -2.45], bonnet: 2.15, deck: -3.1, mir: 1.7, front: 3.5,
    exhaust: [[-.5, -.5], [.5, -.5]], seat: { x: .4, y: -.4, z: .9, sc: .58 }, roof: .56 },
  { name: 'Battle Wagon', flare: 1.4, scale: 1.18, r: [.6, .6], w: [.55, .55], track: 1.08, xin: .66,
    body: [[-2.4, -.45, .55, 1.12, .96, .08], [-2.3, -.52, .62, 1.18, .96, .06], [0, -.55, .62, 1.2, .96, .06], [1.6, -.52, .6, 1.2, .95, .06], [2.25, -.45, .42, 1.16, .94, .1], [2.4, -.35, .3, 1.08, .92, .12]],
    cabin: [[-2.2, null, .92], [-2.12, 1.25, .9], [.8, 1.25, .9], [1.22, null, .92]], cw: .9, bpillar: -.6,
    head: [.12, .3, .6, .95], tail: [.2, .45, .85, 1.05], grille: [-.2, .35, .75], doors: [.75, -.6], bonnet: 1.22, deck: -2.2, mir: .75, front: 2.4,
    exhaust: [[.7, -.4]], seat: { x: .45, y: -.15, z: -.2, sc: .62 }, roof: 1.25 },
  { name: 'Police Interceptor', police: true, bulge: .05, flare: 1.2, r: [.46, .48], w: [.44, .52], track: .91, xin: .6,
    body: [[-2.4, -.5, .04, .98, .84, .3], [-2.3, -.6, .15, 1.1, .84, .28], [-1.5, -.63, .14, 1.14, .84, .28], [0, -.65, .09, 1.12, .85, .28], [1.4, -.64, .07, 1.14, .84, .28],
      [2.15, -.6, -.02, 1.09, .84, .3], [2.4, -.54, -.12, .99, .82, .34]],
    cabin: [[-1.8, null, .72], [-1.3, .42, .68], [-.6, .56, .66], [.1, .56, .66], [.52, .42, .68], [.92, null, .72]], cw: .86, bpillar: -.42,
    head: [-.08, .03, .46, .94], tail: [-.02, .1, .3, 1.0], grille: [-.24, -.06, .5], doors: [.62, -.42, -1.32], bonnet: 1.05, deck: -2.02, mir: .62, front: 2.4,
    exhaust: [[-.48, -.5], [.48, -.5]], seat: { x: .4, y: -.4, z: -.25, sc: .58 }, roof: .56 },
  { name: 'Ice Cream Van', van: { win: .45, hatch: [-1.35, -.05] }, scale: 1.08, flare: .5, bulge: 0, r: [.48, .5], w: [.44, .5], track: .92, xin: .62,
    body: [[-2.3, -.5, .2, 1.0, .95, .12], [-2.22, -.58, .28, 1.08, .95, .1], [0, -.6, .3, 1.1, .95, .1], [1.3, -.58, .3, 1.1, .94, .12], [1.9, -.55, .22, 1.06, .9, .2], [2.25, -.5, .08, .98, .86, .3]],
    cabin: [[-2.2, null, .97], [-2.14, 1.6, .96], [.9, 1.6, .96], [1.38, .78, .95], [1.46, null, .96]], cw: .95, bpillar: -9, rearGlass: false,
    head: [.0, .13, .55, .92], tail: [-.1, .12, .78, 1.0], grille: [-.22, .06, .6], doors: [.95], bonnet: 1.46, deck: -2.1, mir: 1.05, front: 2.25,
    exhaust: [[.6, -.45]], seat: { x: .42, y: -.2, z: .7, sc: .62 }, roof: 1.6 },
  { name: 'Bubble Car', bulge: 0, flare: .8, r: [.37, .38], w: [.34, .38], track: .74, xin: .5,
    body: [[-1.55, -.48, -.06, .76, .8, .45], [-1.42, -.55, .02, .86, .8, .4], [-.6, -.58, .04, .9, .8, .38], [.5, -.58, .02, .9, .8, .38], [1.25, -.55, -.06, .86, .8, .42], [1.6, -.48, -.16, .72, .78, .5]],
    cabin: [[-1.25, null, .84], [-1.0, .45, .8], [-.3, .72, .74], [.35, .7, .74], [.85, .42, .8], [1.15, null, .84]], cw: .92, bpillar: -9,
    head: [-.16, .02, .34, .72], tail: [-.12, .02, .32, .74], grille: [-.4, -.3, .28], doors: [.55, -.75], bonnet: .95, deck: -1.25, mir: .5, front: 1.6,
    exhaust: [[.4, -.45]], seat: { x: .3, y: -.44, z: -.15, sc: .55 }, roof: .72 },
  { name: 'Wedge Truck', wedge: true, scale: 1.12, flare: .3, bulge: 0, r: [.56, .56], w: [.52, .52], track: 1.06, xin: .66,
    body: [[-2.45, -.45, .42, 1.12, .96, .05], [-2.38, -.52, .48, 1.18, .96, .04], [0, -.55, .5, 1.2, .96, .04], [1.8, -.52, .44, 1.2, .96, .04], [2.35, -.45, .3, 1.16, .95, .05], [2.45, -.38, .2, 1.1, .94, .06]],
    cabin: [[-2.4, null, .9], [-2.3, .72, .88], [-1.0, .98, .82], [.25, 1.24, .74], [1.3, .86, .8], [2.1, .54, .86], [2.25, null, .9]], cw: .9, bpillar: -.4, rearGlass: false,
    head: [.17, .24, .08, 1.0], tail: [.26, .33, .08, 1.04], grille: [0, 0, 0], doors: [.95, -.45], bonnet: 1.75, deck: -1.95, mir: .95, front: 2.45,
    exhaust: [], seat: { x: .45, y: -.1, z: -.15, sc: .62 }, roof: 1.22 }
];
const WHEEL_Z = [1.35, -1.35];
const wheelZ = M => M.wz ? [M.wz, -M.wz] : WHEEL_Z;
const carScale = st => (MODELS[st || 0] || MODELS[0]).scale || 1;
// real-car proportions: the wheels sit inside the bodywork, not towering over the bonnet (looks only: the physics is unchanged)
for (const M of MODELS) if (!M.open) { M.r = M.r.map(v => +(v * .87).toFixed(3)); M.w = M.w.map(v => +(v * 1.06).toFixed(3)); }

// LEGAL in chunky pixel letters for the number plates. dir: 1 = reads from the front, -1 = from behind
const PLATE_FONT = { L: ['100', '100', '100', '100', '111'], E: ['111', '100', '110', '100', '111'], G: ['011', '100', '101', '101', '011'], A: ['010', '101', '111', '101', '101'], ' ': ['000', '000', '000', '000', '000'] };
function plateText(box, x0, y0, z0, dir, text = 'LEGAL') {
  const px = .023, n = text.length, W = n * 4 - 1;
  for (let i = 0; i < n; i++) { const g = PLATE_FONT[text[i]] || PLATE_FONT[' '];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1') {
      const col = i * 4 + c, xx = x0 + dir * (col - (W - 1) / 2) * px, yy = y0 + (2 - r) * px;
      box('misc', xx, yy, z0 + dir * .006, px * 1.02, px * 1.02, .02, '#16181d');
    }
  }
}

// ---- profile maths
function cmr(a, b, c, d, t) { return .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); }
function keyAt(K, z) { // smooth interpolation of keyframes (rows of numbers, first column z)
  if (z <= K[0][0]) return K[0].slice(); if (z >= K[K.length - 1][0]) return K[K.length - 1].slice();
  let i = 0; while (z > K[i + 1][0]) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], t = (z - b[0]) / (c[0] - b[0]);
  return b.map((_, j) => j === 0 ? z : cmr(a[j], b[j], c[j], d[j], t));
}
const RING = 60;   // points round each cross-section
function archY(M, z) { // the top of the wheel arch over this z (or -Infinity away from the wheels)
  let y = -Infinity;
  wheelZ(M).forEach((zw, ax) => { const R = M.r[ax] + .09, dz = z - zw; if (Math.abs(dz) < R) y = Math.max(y, GROUND_Y + M.r[ax] + Math.sqrt(R * R - dz * dz)); });
  return y;
}
// one cross-section of the body at z: points [x, y] going round from the right side, up over the top, down the left and under
function bodyRing(M, z) {
  const [, y0, y1, hw, tp, rnd] = keyAt(M.body, z), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2, aY = M.open ? -Infinity : archY(M, z), pts = [];
  for (let k = 0; k < RING; k++) {
    const a = k / RING * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = hw * Math.sign(c) * Math.pow(Math.abs(c), rnd) * (s > 0 ? 1 - (1 - tp) * Math.pow(s, 1.5) : 1 - .1 * s * s);
    let y = cy + hh * Math.sign(s) * Math.pow(Math.abs(s), rnd);
    if (aY > -Infinity) {
      const ax = Math.abs(x), wf = Math.min(1, Math.max(0, (ax - M.xin * .45) / (M.xin * .5)));
      if (s > 0 && wf > 0) { const tgt = aY + .08, d = tgt - y, sm = (y + tgt + Math.sqrt(d * d + .012)) / 2; y += (sm - y) * wf * wf * (3 - 2 * wf); }   // a fender swells over the wheel
      if (s > 0 && ax > M.xin - .05) y = Math.max(y, aY + .06);   // the fender always has real thickness over the tyre: no slit to see through
      else if (ax > M.xin && y < aY) y = aY;                                                                                                     // the arch opening
    }
    // shaping that every car gets: muscular haunches over the wheels, a raised power bulge down the bonnet, and a crisp
    // shoulder line along the flanks that catches the light
    if (!M.open) {
      let flare = 0; wheelZ(M).forEach((zw, ax) => { const R = M.r[ax] + .35, dz = (z - zw) / R; if (Math.abs(dz) < 1) flare = Math.max(flare, (1 - dz * dz) ** 2 * (ax ? .055 : .04)); });
      const side = Math.abs(c), hgt = (y - y0) / Math.max(.01, y1 - y0);
      if (flare && side > .5 && hgt > .25 && hgt < .9) x += Math.sign(c) * flare * Math.sin((hgt - .25) / .65 * Math.PI) * (M.flare || 1);
      if (s > .55 && z > M.bonnet + .08 && z < M.front - .35) { const u = (z - M.bonnet - .08) / Math.max(.1, M.front - .43 - M.bonnet), w2 = Math.max(0, 1 - (x / (hw * .55)) ** 2);
        y += (M.bulge ?? .035) * w2 * w2 * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2) * Math.min(1, (1 - u) * 6); }
      if (s > 0 && s < .5 && side > .6) { const sl = (y - (y0 + (y1 - y0) * .72)) / .03; if (Math.abs(sl) < 1) x += Math.sign(c) * .012 * (1 - sl * sl); }
    }
    pts.push([x, y]);
  }
  return pts;
}
function cabinRing(M, z) { // the greenhouse: sits on the body's top, narrower at the roof
  if (!M.cabin || z < M.cabin[0][0] || z > M.cabin[M.cabin.length - 1][0]) return null;
  const K = M.cabin.map(r => [r[0], r[1] === null ? bodyTopC(M, r[0]) - .02 : r[1], r[2]]), [, ry, tp] = keyAt(K, z), by = bodyTopC(M, z) - .05;
  if (ry <= by + .03) return null;
  const [, , , hw, btp] = keyAt(M.body, z), wB = hw * btp * M.cw, cy = (ry + by) / 2, hh = (ry - by) / 2, pts = [];
  for (let k = 0; k < RING; k++) {
    const a = k / RING * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // a trapezoid with softened corners: steep glass sides leaning in to a flat roof
    const yy = cy + hh * Math.sign(s) * Math.pow(Math.abs(s), .16), f = s > 0 ? (yy - by) / (ry - by) : 0;
    pts.push([wB * Math.sign(c) * Math.pow(Math.abs(c), .16) * (1 - (1 - tp) * f), yy]);
  }
  return { pts, by, ry, wB };
}
function bodyTopC(M, z) { const [, , y1] = keyAt(M.body, z); return y1; }
// surface queries used to mount parts
function topY(M, x, z) { // the highest point of the car's skin above (x, z)
  let best = null;
  for (const R of [bodyRing(M, z), (cabinRing(M, z) || {}).pts]) if (R) for (let k = 0; k < RING; k++) {
    const a = R[k], b = R[(k + 1) % RING];
    if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (best === null || y > best) best = y; }
  }
  return best === null ? bodyTopC(M, z) : best;
}
function sideX(M, y, z) { // how far out the body's side is at height y
  const R = bodyRing(M, z); let best = 0;
  for (let k = 0; k < RING; k++) { const a = R[k], b = R[(k + 1) % RING]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) best = Math.max(best, a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
  return best;
}
function zEnds(M) { return [M.body[0][0], M.body[M.body.length - 1][0]]; }
function frontZ(M, x, y) { const [z0, z1] = zEnds(M); for (let z = z1; z > z0; z -= .01) if (sideX(M, y, z) >= Math.abs(x)) return z; return z1; }
function rearZ(M, x, y) { const [z0, z1] = zEnds(M); for (let z = z0; z < z1; z += .01) if (sideX(M, y, z) >= Math.abs(x)) return z; return z0; }

// compatibility for the cockpit, crew and debris code: the body's rough shape at z
function shapeAt(style, z) { const M = MODELS[style] || MODELS[0], [, y0, y1, hw, tp] = keyAt(M.body, z); return { cy: (y0 + y1) / 2, hh: (y1 - y0) / 2, hw, tp }; }
function carLook(st) { const M = MODELS[st] || MODELS[0], d = M.doors.length ? (M.doors[0] + M.doors[M.doors.length - 1]) / 2 : 0; return { bon: [M.bonnet, M.front - .15], door: d, mir: M.mir, front: M.front }; }

// ---- building a car's meshes
const MESH_CACHE = new Map();
function newGroups() { const G2 = {}; return { G2, get: n => G2[n] || (G2[n] = { p: [], n: [], c: [] }) }; }
const COL = { dark: '#0d0e11', under: '#121317', trim: '#1b1d22', line: '#08090b', carbon: '#24262c', wheelwell: '#0a0b0d', white: '#f2f2f2', orange: '#ff8a1f', yellow: '#ffd23a', chrome: '#dfe5ee', black: '#14161a' };
function carModel(car) {
  const style = car.style || 0, M = MODELS[style] || MODELS[0];
  const key = [style, car.livery, car.spoiler, car.exhaust, car.aero, car.hood, car.roof, car.bull, car.livery === 'number' ? car.id % 9 : 0, (car.dmg || 0) & 96].join('|');
  let mesh = MESH_CACHE.get(key);
  if (mesh) return mesh;
  const { G2, get } = newGroups();
  const tri = (g, a, b, c, na, nb, nc, col) => { const d = get(g), cc = hexRGB(col || '#ffffff'); for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { d.p.push(p[0], p[1], p[2]); d.n.push(n[0], n[1], n[2]); d.c.push(cc[0], cc[1], cc[2]); } };
  const loftMesh = (rings, zs, classify, cys, cx = 0) => { // rings[i][k] = [x, y]; smooth normals, each quad coloured by classify
    const P = rings.map((R, i) => R.map(([x, y]) => [x + cx, y, zs[i]])), n = P.length;
    const NRM = P.map((R, i) => R.map((p, k) => {
      const a = R[(k + 1) % RING], b = R[(k + RING - 1) % RING], f = P[Math.min(n - 1, i + 1)][k], g = P[Math.max(0, i - 1)][k];
      const u = v3.sub(a, b), v = v3.sub(f, g); let nn = v3.cross(u, v); const L = v3.len(nn);
      if (L < 1e-6) return null; nn = v3.mul(nn, 1 / L);
      return nn;   // rings run anticlockwise and z increases, so this already points out (also on concave bits like a fender's inner flank)
    }));
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < RING; k++) {
      const k2 = (k + 1) % RING, A = P[i][k], B = P[i][k2], C = P[i + 1][k2], D = P[i + 1][k];
      let fn = v3.cross(v3.sub(C, A), v3.sub(D, B)); const L = v3.len(fn); if (L < 1e-7) continue; fn = v3.mul(fn, 1 / L);
      const ctr = [(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4, (A[2] + B[2] + C[2] + D[2]) / 4];
      const [g, col] = classify(ctr, fn, i);
      const nA = NRM[i][k] || fn, nB = NRM[i][k2] || fn, nC = NRM[i + 1][k2] || fn, nD = NRM[i + 1][k] || fn;
      const flat = g !== 'paint' && g !== 'acc' && g !== 'glass';   // lights, trim and lines read better flat
      const [a1, b1, c1, d1] = flat ? [fn, fn, fn, fn] : [nA, nB, nC, nD];
      // wind so the front face points outwards
      if (v3.dot(v3.cross(v3.sub(B, A), v3.sub(C, A)), fn) > 0) { tri(g, A, B, C, a1, b1, c1, col); tri(g, A, C, D, a1, c1, d1, col); }
      else { tri(g, A, C, B, a1, c1, b1, col); tri(g, A, D, C, a1, d1, c1, col); }
    }
    for (const [i, dir] of [[0, -1], [n - 1, 1]]) { // caps at the nose and tail
      const R = P[i], ctr = [cx, cys[i], R[0][2]], fn = [0, 0, dir];
      for (let k = 0; k < RING; k++) { const a = R[k], b = R[(k + 1) % RING], [g, col] = classify([(a[0] + b[0] + ctr[0]) / 3, (a[1] + b[1] + ctr[1]) / 3, ctr[2]], fn, i);
        if (v3.dot(v3.cross(v3.sub(a, ctr), v3.sub(b, ctr)), fn) > 0) tri(g, ctr, a, b, fn, fn, fn, col); else tri(g, ctr, b, a, fn, fn, fn, col); }
    }
  };
  // stations along the car: even steps, plus exact ones at the arch edges and the shut lines
  const [z0, z1] = zEnds(M), zs = [];
  for (let z = z0; z <= z1 + 1e-6; z += (z < z0 + .7 || z > z1 - .7 ? .022 : .04)) zs.push(Math.min(z1, z));
  wheelZ(M).forEach((zw, ax) => { const R = M.r[ax] + .09; zs.push(zw - R + .002, zw + R - .002, zw - R - .01, zw + R + .01); });
  for (const zl of [...M.doors, M.bonnet, M.deck]) zs.push(zl - .018, zl + .018);
  zs.sort((a, b) => a - b); for (let i = zs.length - 1; i > 0; i--) if (zs[i] - zs[i - 1] < .006) zs.splice(i, 1);
  const lv = car.livery || 'none', acc = 'acc', hood = car.hood || 'stock';
  const inArch = (C, N) => !M.open && N[1] < .45 && !(N[0] * Math.sign(C[0]) < -.15 && N[1] > -.5) && wheelZ(M).some((zw, ax) => Math.abs(C[2] - zw) < M.r[ax] + .12 && Math.abs(C[0]) > M.xin - .04 && C[1] < archY(M, C[2]) + .025);
  const flame = (z, y) => { const u = (M.front - .35 - z); if (u < 0) return 0; const tongue = .55 + .9 * Math.abs(Math.sin(y * 11 + 1.3)) + .35 * Math.sin(y * 5); return u < tongue ? (u < tongue * .55 ? 2 : 1) : 0; };
  const bodyClass = (C, N) => {
    const [x, y, z] = C, ax = Math.abs(x), key = keyAt(M.body, z), yb = key[1], yt = key[2];
    if (inArch(C, N)) return ['misc', COL.wheelwell];
    if (N[1] < -.72) return ['misc', COL.under];
    if (N[2] > .12 && z > M.front - .55) {
      if (y > M.grille[0] && y < M.grille[1] && ax < M.grille[2]) return ax > M.grille[2] - .04 || y > M.grille[1] - .03 ? ['chrome', '#b9c2ce'] : ['misc', Math.floor((y + 5) * 26) % 2 ? '#1d2026' : '#07080a'];   // slatted grille in a bright surround
      // a lower air intake across the bumper (vertical slats), so every nose has a proper face, not a plain painted slab
      if (!M.open && y > yb + .07 && y < Math.min(M.grille[1] > M.grille[0] ? M.grille[0] - .05 : yb + .3, yb + .26) && ax < key[3] * .6 && z > M.front - .3) return ['misc', ax > key[3] * .6 - .035 || y > Math.min(M.grille[1] > M.grille[0] ? M.grille[0] - .05 : yb + .3, yb + .26) - .025 ? '#2b2f37' : (Math.floor((x + 5) * 16) % 2 ? '#15171b' : '#08090b')];
    }
    if (N[2] < -.12 && z < z0 + .55) {
      if (y < yb + .16) return ['misc', COL.trim];
    }
    if (M.name === 'Supercar' && Math.abs(N[0]) > .45 && z > -.85 && z < -.3 && y > yb + .2 + (z + .85) * .25 && y < yt - .06) return ['misc', z > -.36 || y > yt - .1 ? '#2a2d33' : COL.wheelwell];   // side intakes
    if (M.name === 'Supercar' && N[1] > .6 && z > -1.85 && z < -1.32 && ax < .55) return ['misc', Math.floor((z + 5) * 22) % 2 ? COL.line : '#2a2d33'];   // louvred engine cover
    if (Math.abs(N[0]) > .5 && y < yb + .1) return ['misc', COL.trim];                                   // sills
    if (Math.abs(N[0]) > .5 && y > yb + .1 && y < yt - .04 && M.doors.some(zd => Math.abs(z - zd) < .02)) return ['misc', COL.line];   // door shut lines
    if (N[1] > .45 && ax < .85 && (Math.abs(z - M.bonnet) < .02 || Math.abs(z - M.deck) < .02)) return ['misc', COL.line];             // bonnet and boot lines
    if (hood === 'carbon' && N[1] > .4 && z > M.bonnet && z < M.front - .12) return ['misc', COL.carbon];
    if (lv === 'stripes' && N[1] > .3 && ax > .1 && ax < .32) return [acc];
    if (lv === 'twotone' && Math.abs(N[0]) > .3 && y < (yb + yt) / 2 - .02) return [acc];
    if (lv === 'checker' && Math.abs(N[0]) > .55 && y > (yb + yt) / 2 - .1 && y < (yb + yt) / 2 + .1) return ['misc', ((Math.floor(z * 6.5) + Math.floor((y + 5) * 10)) % 2) ? COL.black : COL.white];
    if (lv === 'flames' && Math.abs(N[0]) > .4) { const f = flame(z, y); if (f) return ['misc', f === 2 ? COL.orange : COL.yellow]; }
    return ['paint'];
  };
  loftMesh(zs.map(z => bodyRing(M, z)), zs, bodyClass, zs.map(z => { const k = keyAt(M.body, z); return (k[1] + k[2]) / 2; }));
  if (M.cabin) { // the greenhouse: roof and pillars in paint, the windows glass
    const czs = zs.filter(z => cabinRing(M, z)), rings = czs.map(z => cabinRing(M, z));
    if (rings.length > 1) loftMesh(rings.map(r => r.pts), czs, (C, N, i) => {
      const r = rings[i], [x, y, z] = C, ax = Math.abs(x);
      if (y < r.by + .07) return ['paint'];
      if (N[1] > .8 || y > r.ry - .035) return lv === 'stripes' && ax > .1 && ax < .32 ? [acc] : ['paint'];
      if (y < r.by + .1 && !M.van) return ['misc', COL.black];                                          // a black seal along the bottom of the glass
      if (M.van) { // the van: painted sides with the cab windows up front and the serving hatch, a painted back
        if (N[2] > .3) return ax > r.wB * .82 ? ['paint'] : ['glass', '#1a2633'];
        if (N[2] < -.3) return ['paint'];
        if (z > M.van.win && y > r.by + .3 && y < r.ry - .12) return ['glass', '#1a2633'];
        if (z > M.van.hatch[0] && z < M.van.hatch[1] && y > r.by + .5 && y < r.by + 1.05) return Math.abs(z - M.van.hatch[0]) < .05 || Math.abs(z - M.van.hatch[1]) < .05 || y < r.by + .55 ? ['chrome', '#c9d0db'] : ['glass', '#2a3a48'];
        return ['paint'];
      }
      if (N[2] < -.3 && M.rearGlass === false) return ['paint'];
      if (N[2] > .3) return ax > r.wB * .78 ? ['paint'] : ['glass', '#1a2633'];                         // windscreen and A-pillars
      if (N[2] < -.3) return ax > r.wB * .74 ? ['paint'] : ['glass', '#1a2633'];                         // rear window and C-pillars
      if (Math.abs(z - M.bpillar) < .06) return ['misc', COL.black];                                    // B-pillar
      return ['glass', '#1a2633'];
    }, rings.map(r => (r.by + r.ry) / 2));
  }
  if (!M.open) { // wheel tubs: a dark liner inside every arch with a wall on the inboard side, so you never see into the empty body
    const NS = 20, wc = hexRGB(COL.wheelwell);
    const face = (A, B, C, n) => { const d = get('misc'); const tr = v3.dot(v3.cross(v3.sub(B, A), v3.sub(C, A)), n) > 0 ? [A, B, C] : [A, C, B];
      for (const p of tr) { d.p.push(...p); d.n.push(...n); d.c.push(...wc); } };
    wheelZ(M).forEach((zw, ax) => {
      const R = M.r[ax] + .1, yc = GROUND_Y + M.r[ax];
      for (const sg of [-1, 1]) {
        const xi = sg * (M.xin - .06), xo = sg * (keyAt(M.body, zw)[3] + .02);
        for (let k = 0; k < NS; k++) { // half-cylinder (plus a little) over the tyre, facing inwards
          const a0 = -.25 + (Math.PI + .5) * k / NS, a1 = -.25 + (Math.PI + .5) * (k + 1) / NS;
          const p = (x, a) => [x, yc + Math.sin(a) * R, zw + Math.cos(a) * R], nIn = a => [0, -Math.sin(a), -Math.cos(a)], am = (a0 + a1) / 2;
          face(p(xi, a0), p(xo, a0), p(xo, a1), nIn(am)); face(p(xi, a0), p(xo, a1), p(xi, a1), nIn(am));
          face([xi, yc, zw], p(xi, a0), p(xi, a1), [sg, 0, 0]);   // the inboard wall, facing out towards the wheel
        }
      }
    });
  }
  // ---- parts, every one placed by measuring the body first
  const box =(g, cx, cy, cz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => GL.addPrim(get(g), 'box', M4.chain(M4.T(cx, cy, cz), M4.RY(ry), M4.RX(rx), M4.RZ(rz), M4.S(sx, sy, sz)), col || '#ffffff');
  const cyl = (g, cx, cy, cz, d, h, col, rx = 0, rz = 0, ry = 0) => GL.addPrim(get(g), 'cyl', M4.chain(M4.T(cx, cy, cz), M4.RY(ry), M4.RX(rx), M4.RZ(rz), M4.S(d, h, d)), col || '#ffffff');
  const rod = (g, A, B, t, col, prim = 'box') => { const d = v3.sub(B, A), L = v3.len(d), m = v3.mul(v3.add(A, B), .5);
    GL.addPrim(get(g), prim, M4.chain(M4.T(m[0], m[1], m[2]), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), prim === 'cyl' ? M4.RX(Math.PI / 2) : M4.S(1, 1, 1), prim === 'cyl' ? M4.S(t, L, t) : M4.S(t, t, L)), col || '#ffffff'); };
  const surf = (x, z) => topY(M, x, z);
  const along = (zA, zB, x, n, h, w, g, col, lift = .012) => { for (let k = 0; k < n; k++) { const za = zA + (zB - zA) * k / n, zb = zA + (zB - zA) * (k + 1) / n; rod(g, [x, surf(x, za) + lift, za], [x, surf(x, zb) + lift, zb], w, col); } };
  const across = (z, xA, xB, n, fn) => { for (let k = 0; k < n; k++) { const xa = xA + (xB - xA) * k / n, xb = xA + (xB - xA) * (k + 1) / n; fn(xa, xb); } };
  const closed = !M.open;
  if (closed) { // mirrors: an arm out of the door top, a housing in paint, glass on the back
    const zm = M.mir, yb = bodyTopC(M, zm) - .02, xs = sideX(M, yb - .06, zm);
    for (const [sg, bit] of [[1, 32], [-1, 64]]) if (!((car.dmg || 0) & bit)) {
      rod('misc', [sg * (xs - .1), yb - .05, zm], [sg * (xs + .1), yb + .05, zm - .03], .05, COL.black);
      GL.addPrim(get('paint'), 'sphere', M4.TRS(sg * (xs + .17), yb + .07, zm - .05, 0, .2, .12, .15), '#ffffff');
      box('misc', sg * (xs + .17), yb + .07, zm - .118, .15, .08, .012, '#9fb4c8');
    }
  }
  if (closed && M.doors.length) for (const sg of [-1, 1]) { // door handles, flush in the door skin
    const z = M.doors[0] - .32, y = bodyTopC(M, z) - .14, xs = sideX(M, y, z); box('misc', sg * (xs - .004), y, z, .03, .045, .2, COL.black);
  }
  if (M.van) { // a giant ice cream cone on the roof, and stripy awnings over the serving hatches
    const zc = -1.55, yr = M.roof;
    GL.addPrim(get('misc'), 'cone', M4.chain(M4.T(0, yr + .6, zc), M4.RX(Math.PI), M4.S(1.2, 1.2, 1.2)), '#dba560');   // the wafer cone, point down
    for (let k = 1; k < 4; k++) { const f = k / 4; GL.addPrim(get('misc'), 'cyl', M4.TRS(0, yr + f * 1.2 + .0, zc, 0, 1.2 * f + .03, .045, 1.2 * f + .03), '#b07a3a'); }   // waffle bands
    GL.addPrim(get('misc'), 'sphere', M4.TRS(0, yr + 1.32, zc, 0, 1.3, .9, 1.3), '#ff9ad5');
    GL.addPrim(get('misc'), 'sphere', M4.TRS(0, yr + 1.86, zc, 0, 1.0, .74, 1.0), '#fff3e0');
    GL.addPrim(get('misc'), 'sphere', M4.TRS(.05, yr + 2.3, zc, 0, .26, .26, .26), '#e21b3c');
    for (let k = 0; k < 10; k++) { const a = k * 2.4, rr = .32 + (k % 3) * .08; GL.addPrim(get('misc'), 'cyl', M4.chain(M4.T(Math.cos(a) * rr, yr + 2.08 + (k % 2) * .06, zc + Math.sin(a) * rr), M4.RZ(1.2), M4.RY(a), M4.S(.06, .16, .06)), ['#ff4d5e', '#3ddc84', '#ffd23a', '#2f8cff'][k % 4]); }   // sprinkles
    for (const sg of [-1, 1]) { const cr = cabinRing(M, -.7), x = sg * (cr ? cr.wB + .02 : 1.05), y = (cr ? cr.by : .25) + 1.16;
      for (let k = 0; k < 6; k++) { const z = M.van.hatch[0] + (M.van.hatch[1] - M.van.hatch[0]) * (k + .5) / 6;
        GL.addPrim(get(k % 2 ? 'misc' : 'acc'), 'box', M4.chain(M4.T(x + sg * .2, y, z), M4.RZ(-sg * .5), M4.S(.5, .04, (M.van.hatch[1] - M.van.hatch[0]) / 6 + .005)), k % 2 ? '#ffffff' : '#ffffff'); } }
  }
  if (M.police) { // the light bar's base across the roof, and a black push bar on the nose
    const zr = -.25, y = M.roof + .02;
    box('misc', 0, y + .05, zr, 1.15, .1, .3, '#16181c'); box('misc', 0, y + .02, zr - .4, .1, .04, .5, '#16181c');
    const yf = keyAt(M.body, M.front - .1)[1] + .28, zf = frontZ(M, 0, yf) + .14;
    for (const sg of [-1, 1]) { rod('misc', [sg * .42, yf - .2, zf], [sg * .42, yf + .16, zf], .07, '#14161a'); rod('misc', [sg * .42, yf - .1, zf - .2], [sg * .42, yf - .1, zf], .06, '#14161a'); }
    box('misc', 0, yf + .08, zf, .95, .07, .07, '#14161a'); box('misc', 0, yf - .1, zf, .95, .07, .07, '#14161a');
  }
  if (M.wedge) { // one light bar right across the nose and another across the tail
    const kf = keyAt(M.body, M.front - .02), yh = (M.head[0] + M.head[1]) / 2, zf = frontZ(M, 0, yh);
    box('head', 0, yh, zf + .005, kf[3] * 1.9, .05, .03, '#ffffff');
    const yt = (M.tail[0] + M.tail[1]) / 2, zt = rearZ(M, 0, yt); box('tail', 0, yt, zt - .005, keyAt(M.body, z0 + .02)[3] * 1.95, .05, .03, '#ffffff');
  }
  if (closed && !M.wedge && !M.van) { // fog lights low in the bumper corners
    const kf = keyAt(M.body, M.front - .06), yf = kf[1] + .15;
    if (kf[2] - kf[1] > .4) for (const sg of [-1, 1]) { const xc = sg * kf[3] * .7, zc = frontZ(M, xc, yf);
      GL.addPrim(get('misc'), 'cyl', M4.chain(M4.T(xc, yf, zc - .02), M4.RX(Math.PI / 2), M4.S(.16, .06, .16)), '#0d0f13');
      GL.addPrim(get('head'), 'cyl', M4.chain(M4.T(xc, yf, zc + .01), M4.RX(Math.PI / 2), M4.S(.11, .04, .11)), '#ffffff'); }
  }
  if (M.cabin) { // wipers lying on the windscreen's base
    const zc = M.cabin[M.cabin.length - 1][0] - .2, y = bodyTopC(M, zc) + .02;
    for (const x of [-.32, .22]) rod('misc', [x - .3, y, zc + .02], [x + .25, y + .02, zc - .03], .025, COL.black);
  }
  if (M.head[0] < 5 && !M.wedge) for (const sg of [-1, 1]) { // headlights: a smoked lens set into the nose at the surface's own angle, a lamp glowing inside
    const hc = (M.head[0] + M.head[1]) / 2, hr = (M.head[1] - M.head[0]) / 2, xc = sg * (M.head[2] + M.head[3]) / 2, xr = (M.head[3] - M.head[2]) / 2;
    const zc = frontZ(M, xc, hc), lean = Math.atan2(frontZ(M, xc, hc - .05) - frontZ(M, xc, hc + .05), .1), side = Math.atan2(frontZ(M, xc - sg * .05, hc) - frontZ(M, xc + sg * .05, hc), .1) * sg;
    const L = M4.chain(M4.T(xc, hc, zc - .03), M4.RY(-side * .8), M4.RX(-lean));
    // slim, angled lenses (a mean squint, not round bug eyes): the outer end sweeps up and back
    const Q = M4.mul(L, M4.RZ(sg * .16));
    GL.addPrim(get('misc'), 'sphere', M4.mul(Q, M4.TRS(0, 0, .0, 0, xr * 2.35, Math.max(hr * 2.1, .15), .15)), '#0d0f13');           // black surround
    GL.addPrim(get('chrome'), 'sphere', M4.mul(Q, M4.TRS(0, 0, .02, 0, xr * 2.15, Math.max(hr * 1.8, .125), .15)), '#2a3038');        // smoked lens
    GL.addPrim(get('head'), 'box', M4.mul(Q, M4.TRS(0, -Math.max(hr * .7, .045), .07, 0, xr * 1.7, .022, .02)), '#ffffff');          // LED strip along the bottom
    GL.addPrim(get('head'), 'sphere', M4.mul(Q, M4.TRS(-sg * xr * .1, .015, .055, 0, xr * 1.6, Math.max(hr * .9, .06), .07)), '#ffffff');   // one wide projector lamp
    GL.addPrim(get('chrome'), 'sphere', M4.mul(Q, M4.TRS(sg * xr * .55, .015, .07, 0, xr * .42, Math.max(hr * .8, .055), .06)), '#9aa6b6');   // its chrome reflector
  }
  if (!M.wedge) for (const sg of [-1, 1]) { // tail lights: red lenses set into the tail on a dark surround
    const yc = (M.tail[0] + M.tail[1]) / 2, yr = (M.tail[1] - M.tail[0]) / 2, xc = sg * (M.tail[2] + M.tail[3]) / 2, xr = (M.tail[3] - M.tail[2]) / 2;
    const zc = rearZ(M, xc * .96, yc), lean = Math.atan2(rearZ(M, xc, yc + .04) - rearZ(M, xc, yc - .04), .08), side = Math.atan2(rearZ(M, xc + sg * .05, yc) - rearZ(M, xc - sg * .05, yc), .1) * sg;
    const L = M4.chain(M4.T(xc * .96, yc, zc + .03), M4.RY(side * .8), M4.RX(lean));
    GL.addPrim(get('misc'), 'sphere', M4.mul(L, M4.TRS(0, 0, -.01, 0, xr * 2.15, yr * 2.5, .14)), '#14161a');
    GL.addPrim(get('tail'), 'sphere', M4.mul(L, M4.TRS(0, 0, -.03, 0, xr * 1.95, yr * 2.1, .14)), '#ffffff');
  }
  if (closed) { // number plates, set into the bumpers
    const yf = Math.max((M.grille[0] + keyAt(M.body, M.front - .1)[1]) / 2 - .03, keyAt(M.body, M.front - .08)[1] + .12), zf = Math.max(frontZ(M, 0, yf), frontZ(M, .28, yf));
    let yr = keyAt(M.body, z0 + .1)[1] + .2; if (M.exhaust.some(([x, y]) => Math.abs(x) < .4 && Math.abs(y - yr) < .14)) yr += .17;   // pipes in the middle: the plate goes above them
    const zr = Math.min(rearZ(M, 0, yr), rearZ(M, .28, yr));
    // UK plates, white on the front and yellow on the back, both reading LEGAL (it says so on the plate, so it must be)
    box('misc', 0, yf, zf + .004, .56, .15, .04, COL.white); plateText(box, 0, yf, zf + .028, 1);
    box('misc', 0, yr, zr - .004, .56, .15, .04, '#ffd23a'); plateText(box, 0, yr, zr - .028, -1);
  }
  // exhaust tips: each pipe starts inside the bumper and pokes out past it
  const exh = car.exhaust || 'std', tips = exh === 'quad' ? [[-.42, -.5], [-.26, -.5], [.26, -.5], [.42, -.5]] : exh === 'twin' || exh === 'flames' ? [[-.42, -.5], [.42, -.5]] : M.exhaust;
  for (const [x, yo] of tips) {
    const y = M.exhaust === tips ? yo : keyAt(M.body, z0 + .1)[1] + .14, zr = rearZ(M, x, y), d = exh === 'twin' || exh === 'flames' ? .2 : .14;
    cyl('chrome', x, y, zr + .06, d, .36, COL.chrome, Math.PI / 2); cyl('misc', x, y, zr - .115, d * .7, .02, '#050506', Math.PI / 2);
  }
  // hood mods
  if (closed && (hood === 'scoop' || M.name === 'Muscle')) { const z = (M.bonnet + M.front) / 2 - .1, y = surf(0, z); box('paint', 0, y + .05, z, .6, .2, .75, null, -.05); box('misc', 0, y + .07, z + .38, .5, .1, .02, COL.line); }
  if (closed && hood === 'vents') for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) { const z = M.bonnet + .25 + k * .14, x = sg * .42, y = surf(x, z); box('misc', x, y + .004, z, .4, .02, .06, COL.line); }
  // roof mods
  const roof = car.roof || 'none';
  if (M.cabin) {
    const zr = M.cabin.reduce((a, r) => r[1] !== null && r[1] > a[1] ? r : a, [0, -9])[0];
    if (roof === 'fin' || M.name === 'Hypercar') { const zf = M.name === 'Hypercar' ? -.55 : zr - .45, y = surf(0, zf); GL.addPrim(get('paint'), 'wedge', M4.chain(M4.T(0, y + .06, zf), M4.RY(Math.PI), M4.S(.07, .16, .34)), '#ffffff'); }
    if (roof === 'scoop' || M.name === 'Rally') { const z = zr + .1, y = surf(0, z); box('paint', 0, y + .05, z, .42, .14, .5); box('misc', 0, y + .06, z + .25, .36, .09, .02, COL.line); }
    if (roof === 'rack') { for (const x of [-.45, .45]) along(zr - .55, zr + .35, x, 6, 0, .05, 'misc', COL.black, .06); for (const z of [zr - .4, zr + .2]) { const y = surf(0, z) + .07; rod('misc', [-.47, y, z], [.47, y, z], .05, COL.black); }
      for (const x of [-.45, .45]) for (const z of [zr - .5, zr + .3]) rod('misc', [x, surf(x, z) - .02, z], [x, surf(x, z) + .07, z], .05, COL.black); }
  }
  if (roof === 'lights') { // a light pod on the bonnet: a bar on two mounts with four lamps
    const z = M.front - .55, y = surf(0, z);
    for (const x of [-.4, .4]) rod('misc', [x, surf(x, z) - .02, z], [x, y + .2, z], .06, COL.black);
    box('misc', 0, y + .22, z, 1.1, .12, .12, COL.black);
    for (const x of [-.4, -.14, .14, .4]) { cyl('misc', x, y + .22, z + .07, .2, .06, COL.black, Math.PI / 2); cyl('head', x, y + .22, z + .1, .16, .02, '#ffffff', Math.PI / 2); }
  }
  // aero mods
  const aero = car.aero || 'none';
  if ((aero === 'splitter' || aero === 'canards' || M.name === 'Hypercar')) { // a flat plate from under the nose, sticking out past it
    const y = keyAt(M.body, M.front - .2)[1] + .03, zf = frontZ(M, 0, y + .05), w = sideX(M, y + .05, zf - .2) * 1.9;
    box('misc', 0, y, zf - .1, w, .03, .5, COL.carbon);
    if (aero === 'canards') for (const sg of [-1, 1]) for (const dy of [.08, .2]) { const yy = y + dy, zc = frontZ(M, sg * .85, yy) - .14, xs = sideX(M, yy, zc); box('misc', sg * (xs + .05), yy, zc, .22, .02, .22, COL.carbon, 0, 0, sg * .25); }
  }
  if (aero === 'diffuser') { const y = keyAt(M.body, z0 + .2)[1] + .03, zr = rearZ(M, 0, y + .05); box('misc', 0, y, zr + .2, 1.6, .04, .6, COL.carbon); for (const x of [-.6, -.2, .2, .6]) box('misc', x, y + .1, zr + .1, .03, .2, .4, COL.carbon); }
  // the rear wing / spoiler
  const sp = car.spoiler || 'none', deck = M.deck, wgt = M.name === 'Rally' ? 'rally' : M.name === 'Hypercar' ? 'hyper' : sp;
  if (!M.open && (wgt === 'lip' || wgt === 'duck')) { // follows the boot lid's curve right across
    const h = wgt === 'duck' ? .12 : .05, z = deck + .12, xs = sideX(M, bodyTopC(M, z) - .06, z) * .92;
    across(z, -xs, xs, 10, (xa, xb) => { const ya = surf(xa, z), yb = surf(xb, z); rod('paint', [xa, ya + h * .5, z - h * .3], [xb, yb + h * .5, z - h * .3], h, null); });
  }
  if (!M.open && (wgt === 'wing' || wgt === 'swan' || wgt === 'rally' || wgt === 'hyper')) {
    const zw = wgt === 'rally' ? M.cabin[0][0] + .08 : wgt === 'hyper' ? z0 + .25 : deck, ux = wgt === 'hyper' ? .95 : .52, H = wgt === 'hyper' ? .48 : wgt === 'rally' ? .2 : .42;
    const yb = Math.max(surf(ux, zw), surf(-ux, zw)), yw = yb + H, half = wgt === 'hyper' ? 1.05 : Math.min(.95, sideX(M, bodyTopC(M, zw) - .05, zw) + .02);
    box('acc', 0, yw, zw - .05, half * 2, .05, .46, null, .1);                          // the main plane
    if (wgt === 'hyper') box('acc', 0, yw + .12, zw - .22, half * 2, .04, .22, null, .3);
    for (const sg of [-1, 1]) box('misc', sg * (half + .015), yw - .02, zw - .06, .03, .24, .56, COL.carbon);   // end plates
    if (wgt === 'swan') for (const sg of [-1, 1]) { // swan necks: up from the boot behind the wing, over the top and down onto it
      const x = sg * ux, y0 = surf(x, zw - .2) - .02; rod('misc', [x, y0, zw - .2], [x, yw + .13, zw - .2], .05, COL.carbon); rod('misc', [x, yw + .13, zw - .22], [x, yw + .13, zw + .02], .05, COL.carbon); rod('misc', [x, yw + .15, zw], [x, yw + .02, zw], .05, COL.carbon);
    } else if (wgt === 'hyper') for (const sg of [-1, 1]) { // the endplates come right down onto the rear fenders
      const x = sg * (half + .015), z = zw - .06, ys = surf(Math.min(Math.abs(x), 1.0) * sg, z) - .03; box('misc', x, (ys + yw) / 2, z, .03, yw - ys, .56, COL.carbon);
    } else for (const sg of [-1, 1]) { const x = sg * ux, y0 = surf(x, zw) - .03; rod('misc', [x, y0, zw - .02], [x, yw - .02, zw - .02], .06, COL.carbon); }
  }
  if (M.name === 'Rally') for (const ax of [0, 1]) for (const sg of [-1, 1]) { // mud flaps hanging from the arch's back edge
    const zw = wheelZ(M)[ax] - M.r[ax] - .1, ya = archY(M, zw + .02), x = sg * M.track;
    box('misc', x, ya - .3, zw, .44, .62, .03, ax ? '#c4302b' : COL.black); box('misc', x, ya - .03, zw, .46, .06, .06, COL.black);
  }
  if (M.name === 'Buggy') buildBuggy(M, car, get, box, cyl, rod, surf);
  if (lv === 'number') { // a roundel on the bonnet (or the nose) with a number on it
    const z = (M.bonnet + M.front) / 2 - (M.name === 'Muscle' ? .45 : 0), y = surf(0, z) + .006, n = (car.id % 9) + 1, r = .36;
    cyl('misc', 0, y, z, r * 2, .01, COL.white);
    const SEG = [[0, .12, .14, .03], [.065, .06, .03, .13], [.065, -.06, .03, .13], [0, -.12, .14, .03], [-.065, -.06, .03, .13], [-.065, .06, .03, .13], [0, 0, .14, .03]], ON = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f][n], s = r / .32;
    SEG.forEach(([x, zz, w, d], i) => { if (ON & (1 << i)) box('misc', x * 1.6 * s, y + .008, z - zz * 1.6 * s, w * 1.6 * s, .006, d * 1.6 * s, COL.black); });
  }
  // front bumper mods: a bull bar, a ram plough or a row of spikes, bolted on ahead of the nose
  const bull = car.bull || 'none';
  if (bull !== 'none') {
    const y = keyAt(M.body, M.front - .1)[1] + .2, zf = frontZ(M, 0, y + .05), hw = Math.max(.6, Math.min(.95, sideX(M, y + .1, M.front - .5) * .9));
    if (bull === 'bar') {
      for (const x of [-hw * .55, hw * .55]) rod('misc', [x, y - .05, zf - .2], [x, y + .5, zf + .2], .07, COL.black, 'cyl');
      rod('misc', [-hw, y + .05, zf + .16], [hw, y + .05, zf + .16], .08, COL.chrome, 'cyl'); rod('misc', [-hw * .7, y + .45, zf + .22], [hw * .7, y + .45, zf + .22], .08, COL.chrome, 'cyl');
      for (const x of [-hw, hw]) rod('misc', [x, y + .05, zf + .16], [x * .7, y + .45, zf + .22], .08, COL.chrome, 'cyl');
      for (const x of [-hw * .35, hw * .35]) { cyl('misc', x, y + .45, zf + .3, .2, .08, COL.black, Math.PI / 2); cyl('head', x, y + .45, zf + .34, .15, .02, '#ffffff', Math.PI / 2); }
    } else if (bull === 'plow') {
      box('misc', 0, y + .1, zf + .3, hw * 2.2, .46, .07, '#3a3f49', -.55);   // a steel plough blade with a hazard-striped edge
      for (let k = 0; k < 8; k++) box('misc', -hw * 1.1 + (k + .5) * hw * 2.2 / 8, y - .1, zf + .43, hw * 2.2 / 8, .07, .08, k % 2 ? '#e0b020' : '#1b1b1b', -.55);
      for (const x of [-hw, -hw * .33, hw * .33, hw]) box('misc', x * 1.05, y + .12, zf + .27, .06, .5, .1, '#1b1d22', -.55);
      for (const x of [-hw * .5, hw * .5]) rod('misc', [x, y - .02, zf - .1], [x, y + .05, zf + .3], .08, COL.black);
    } else if (bull === 'spikes') {
      box('misc', 0, y, zf + .08, hw * 2, .22, .18, COL.black);
      for (let k = 0; k < 7; k++) { const x = -hw * .9 + k * hw * 1.8 / 6; GL.addPrim(get('chrome'), 'cone', M4.chain(M4.T(x, y, zf + .32), M4.RX(Math.PI / 2), M4.S(.12, .36, .12)), COL.chrome); }
    }
  }
  mesh = {};
  for (const [k, d] of Object.entries(G2)) mesh[k] = GL.upload(d);
  MESH_CACHE.set(key, mesh);
  if (MESH_CACHE.size > 120) MESH_CACHE.delete(MESH_CACHE.keys().next().value);
  return mesh;
}
function buildBuggy(M, car, get, box, cyl, rod, surf) {
  const T = '#d9dde3', t = .08, base = (x, z) => [x, surf(x, z) - .04, z];
  const fl = [-.66, .55], bl = [-.66, -1.05], fr = [.66, .55], br = [.66, -1.05], top = .55;
  const A = { fl: base(fl[0], fl[1]), fr: base(fr[0], fr[1]), bl: base(bl[0], bl[1]), br: base(br[0], br[1]) };
  const U = { fl: [-.6, top, .15], fr: [.6, top, .15], bl: [-.62, top, -.95], br: [.62, top, -.95] };
  for (const k of ['fl', 'fr', 'bl', 'br']) rod('misc', A[k], U[k], t, T, 'cyl');
  for (const [a, b] of [['fl', 'fr'], ['bl', 'br'], ['fl', 'bl'], ['fr', 'br']]) rod('misc', U[a], U[b], t, T, 'cyl');
  rod('misc', U.fl, U.br, t * .8, T, 'cyl');
  for (const sg of [-1, 1]) rod('misc', [sg * .6, top, .15], base(sg * .5, 1.2), t, T, 'cyl');                      // A-pillar bars down to the scuttle
  for (const sg of [-1, 1]) rod('misc', [sg * .62, top, -.95], base(sg * .45, -1.7), t, T, 'cyl');                    // back stays
  box('misc', 0, top + .06, .15, 1.0, .1, .12, COL.black);                                                           // light bar on the cage
  for (const x of [-.36, -.12, .12, .36]) { cyl('misc', x, top + .06, .23, .18, .06, COL.black, Math.PI / 2); cyl('head', x, top + .06, .26, .14, .02, '#ffffff', Math.PI / 2); }
  // nudge bar at the nose, bolted into it
  const zf = M.front, yn = surf(0, zf - .25);
  for (const sg of [-1, 1]) rod('misc', [sg * .32, yn - .05, zf - .3], [sg * .38, yn - .1, zf + .18], t, T, 'cyl');
  rod('misc', [-.4, yn - .1, zf + .18], [.4, yn - .1, zf + .18], t, T, 'cyl'); rod('misc', [-.38, yn - .35, zf + .1], [.38, yn - .35, zf + .1], t, T, 'cyl');
  for (const sg of [-1, 1]) rod('misc', [sg * .38, yn - .1, zf + .18], [sg * .38, yn - .35, zf + .1], t, T, 'cyl');
  // a spare wheel lying on a rack over the back deck
  const zs = -1.55, ys = surf(0, zs);
  for (const x of [-.3, .3]) rod('misc', [x, ys - .03, zs], [x, ys + .1, zs], .05, COL.black);
  cyl('misc', 0, ys + .2, zs, 1.0, .3, '#15171c'); cyl('misc', 0, ys + .2, zs, .6, .32, '#c9d0db');
  // seats in the open tub
  for (const sg of [-1, 1]) { const z = -.25, y = surf(sg * .38, z); box('misc', sg * .38, y + .02, z, .5, .12, .55, COL.black); box('misc', sg * .38, y + .35, z - .3, .5, .65, .1, COL.black); }
}

// baked wheel meshes in unit space (radius 1, width 1: drawn scaled by S(r, wide, r)), cached by rim style, cap colour and popped
const WHEEL_CACHE = new Map();
function wheelMeshes(rim, cap, popped) {
  const key = rim + '|' + cap + '|' + (popped ? 1 : 0); let W = WHEEL_CACHE.get(key); if (W) return W;
  const R = { p: [], n: [], c: [] }, G2 = { p: [], n: [], c: [] }, A = (d, prim, m, col) => GL.addPrim(d, prim, m, col);
  const r = 1, wide = 1, k3 = 1 + .07 / .3, metal = rim === 'gold' ? '#ffcf4a' : rim === 'black' ? '#2a2d33' : '#c9d0db';
  if (!popped) {
    A(R, 'cyl', M4.S(2, 1, 2), '#16181d');
    A(R, 'cyl', M4.S(1.94, 1.04, 1.94), '#1c1f25');                                                     // rounded shoulder
    for (let k = 0; k < 14; k++) A(R, 'box', M4.chain(M4.RY(k * .4488), M4.T(.985, 0, 0), M4.S(.1, .9, .2)), '#202329');   // tread blocks
  } else for (let k = 0; k < 5; k++) A(R, 'box', M4.chain(M4.RY(k * 1.25), M4.T(1.05, 0, 0), M4.S(.6, .9, .45)), '#15171c');
  A(R, 'cyl', M4.S(1.5, 1 + .02 / .3, 1.5), popped ? '#7a808a' : '#262a31');                              // sidewall
  A(G2, 'cyl', M4.S(1.24, 1 + .04 / .3, 1.24), rim === 'gold' ? '#ffd86a' : rim === 'black' ? '#3a3f49' : '#dfe5ee');
  A(G2, 'cyl', M4.S(1.08, 1 + .05 / .3, 1.08), '#2a2e35');
  A(G2, 'cyl', M4.S(.98, .42, .98), '#8d939c'); A(G2, 'cyl', M4.S(.62, .48, .62), '#5a6068');                       // the brake disc and its hat, seen through the spokes
  for (let k = 0; k < 12; k++) A(G2, 'cyl', M4.chain(M4.RY(k * .5236), M4.T(.38, 0, 0), M4.S(.05, .46, .05)), '#3a3f49');   // cross-drilled holes
  if (rim === 'mesh') for (let k = 0; k < 10; k++) A(G2, 'box', M4.chain(M4.RY(k * .6283), M4.T(.28, 0, 0), M4.RY(.5), M4.S(.6, k3, .06)), metal);
  else if (rim === 'tri') for (let k = 0; k < 3; k++) A(G2, 'box', M4.chain(M4.RY(k * 2.094), M4.T(.3, 0, 0), M4.S(.6, k3, .34)), metal);
  else if (rim === 'dish') { A(G2, 'cyl', M4.S(1.12, 1 + .06 / .3, 1.12), '#e8edf3'); for (let k = 0; k < 8; k++) A(G2, 'box', M4.chain(M4.RY(k * .785), M4.T(.2, 0, 0), M4.S(.4, 1 + .08 / .3, .1)), '#9aa3b2'); }
  else for (let k = 0; k < 5; k++) A(G2, 'box', M4.chain(M4.RY(k * 1.2566), M4.T(.3, 0, 0), M4.S(.58, k3, .2)), metal);
  A(G2, 'cyl', M4.S(.32, 1 + .09 / .3, .32), cap);
  W = { rubber: GL.upload(R), rim: GL.upload(G2) }; WHEEL_CACHE.set(key, W); return W;
}
// ---- a wheel: tyre with tread, sidewall, rim (in the garage style) and a brake caliper. Returns its hub (car space)
// dents: crumpled, darker patches of paint where the car took its hits, each with a couple of creases across it
const lighten = (hex, k) => { const n = parseInt((hex || '#888888').slice(1), 16); return '#' + [16, 8, 0].map(sh => Math.round(((n >> sh) & 255) + (255 - ((n >> sh) & 255)) * k).toString(16).padStart(2, '0')).join(''); };
const darken = (hex, k) => { const n = parseInt((hex || '#888888').slice(1), 16); return '#' + [16, 8, 0].map(sh => Math.round(((n >> sh) & 255) * (1 - k)).toString(16).padStart(2, '0')).join(''); };
function drawDents(car, M, base) {
  if (!car.dents || !car.dents.length) return;
  const paint = car.paint || car.color, [z0, z1] = zEnds(M);
  const shades = [darken(paint, .42), darken(paint, .25), darken(paint, .58), lighten(paint, .22), darken(paint, .33)];
  for (const d of car.dents) {
    let rnd = (d.u * 9301 + d.v * 49297 + 7) % 1; const R = () => (rnd = (rnd * 9301 + .49297) % 1);
    for (let k = 0; k < 7; k++) {   // a cluster of little bent facets, some in shadow and one or two catching the light
      const a = R() * Math.PI * 2, rr = R() * .22 * d.s, w = (.1 + R() * .16) * d.s, h = (.06 + R() * .12) * d.s, col = shades[k % shades.length], tilt = (R() - .5) * .9;
      if (d.side) {
        const z = Math.max(z0 + .4, Math.min(z1 - .4, z0 + .5 + (z1 - z0 - 1) * d.u + Math.cos(a) * rr)), y = bodyTopC(M, z) - .24 - d.v * .22 + Math.sin(a) * rr * .6;
        GL.draw('box', M4.chain(base, M4.T(d.side * (sideX(M, y, z) + .004 + k * .0015), y, z), M4.RX(tilt), M4.RY(d.side * (R() - .5) * .5), M4.S(.016, h, w)), col, 1, 0, 4);
      } else {
        const y = bodyTopC(M, d.end > 0 ? z1 - .3 : z0 + .3) - .26 + Math.sin(a) * rr * .5, x = (d.u - .5) * 1.0 + Math.cos(a) * rr, z = d.end > 0 ? frontZ(M, x, y) : rearZ(M, x, y);
        GL.draw('box', M4.chain(base, M4.T(x, y, z + d.end * (.004 + k * .0015)), M4.RZ(tilt), M4.RX(d.end * (R() - .5) * .5), M4.S(w, h, .016)), col, 1, 0, 4);
      }
    }
  }
}
// a cracked windscreen: a starburst of thin white lines lying on the glass
function drawCracks(car, M, base) {
  const C = M.cabin, za = C[C.length - 1][0], zb = C[C.length - 2][0], seed = (car.id || 0) * 7 + 3;
  const on = (x, z) => [x, topY(M, x, z) + .012, z];
  const c0 = on(((seed % 5) - 2) * .12, za + (zb - za) * .45), n = (car.hp < (car.maxHp || 100) * .3) ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + seed, L = .22 + ((seed * (k + 3)) % 7) * .05;
    const p1 = on(c0[0] + Math.cos(a) * L, Math.min(za - .05, Math.max(zb + .05, c0[2] + Math.sin(a) * L * .6)));
    const dx = p1[0] - c0[0], dy = p1[1] - c0[1], dz = p1[2] - c0[2], len = Math.hypot(dx, dy, dz);
    if (len < .05) continue;
    GL.draw('box', M4.chain(base, M4.T((c0[0] + p1[0]) / 2, (c0[1] + p1[1]) / 2, (c0[2] + p1[2]) / 2), M4.RY(Math.atan2(dx, dz)), M4.RX(-Math.asin(dy / len)), M4.S(.012, .012, len)), '#eef4ff', .85, .25, 4, false);
  }
}
function drawWheel(base, car, i, M) {
  const WH = car.wh || WHEELS, wh = WH[i], ax = wh[2] > 0 ? 0 : 1, sg = Math.sign(wh[0]);
  let r = M.r[ax]; const wide = M.w[ax], x = sg * M.track;
  if (car.wOff === i) { GL.draw('cyl', M4.chain(base, M4.T(x * .9, GROUND_Y + r * .7 + car.comp[i], wh[2]), M4.RZ(Math.PI / 2), M4.S(.3, .3, .3)), '#7a808a', 1, 0, 4); return null; }
  const popped = car.pop && car.pop[i]; if (popped) r *= .76;
  let y = wh[1] - ((car.rest || PH.REST) - (popped ? .2 : 0) - car.comp[i]) + r;
  // the wheels are drawn in the body's (leaning) frame: undo the lean at this corner so the tyre stays on the road,
  // and never let it rise into the arch: if the body dips onto it, the tyre squashes into the road instead
  if (car.swayM) { const S = car.swayM, py = S[1] * x + S[5] * y + S[9] * wh[2] + S[13]; y -= py - y; }
  const ks = M.scale || 1; let wz = wh[2];
  if (ks !== 1) { y = (y + GROUND_Y * (ks - 1)) / ks; wz /= ks; }
  y = Math.min(y, GROUND_Y + M.r[ax] + .035);
  const steer = wh[3] ? -car.steer * (.36 - .2 * Math.min(1, speedOf(car) / 40)) : 0;
  // a wheel that's working loose wobbles on its hub, once a turn, before it comes off
  const wob = car.looseW === i ? Math.sin(car.wspin[i]) * .13 * sg : 0;
  const m = M4.chain(base, M4.T(x, y, wz), M4.RY(steer + wob * .4), M4.RZ(wob), M4.RX(car.wspin[i]), M4.RZ(Math.PI / 2));
  // the whole wheel is two baked meshes (rubber, and the shiny rim), made once per style: far fewer draw calls than piece by piece
  const rim = car.rim || 'std', cap = car.accent || car.paint || car.color, W = wheelMeshes(rim, cap, !!popped), U = M4.mul(m, M4.S(r, wide, r));
  GL.draw(W.rubber, U, '#ffffff');
  GL.draw(W.rim, U, '#ffffff', 1, 0, GL.MAT.GLOSS);
  if (r < .6 && !popped) GL.draw('box', M4.chain(base, M4.T(x - sg * wide * .18, y + r * .38, wz + r * .22), M4.RY(steer), M4.S(.08, r * .45, r * .5)), '#e2262f', 1, .1, 4);   // brake caliper, behind the spokes
  return [x, y, wh[2]];
}

// weight transfer you can see: from how the car is speeding up, braking and cornering, the body squats, dives and rolls.
// Worked out from the velocity each frame (so it works for cars from the network too), sprung so it overshoots a touch.
function bodySway(car) {
  const now = performance.now() / 1000, sw = car.sway || (car.sway = { t: now, v: car.vel.slice(), p: 0, r: 0, vp: 0, vr: 0 });
  const dt = Math.min(.05, now - sw.t);
  if (dt > .001) {
    const a = [(car.vel[0] - sw.v[0]) / dt, (car.vel[1] - sw.v[1]) / dt, (car.vel[2] - sw.v[2]) / dt];
    sw.t = now; sw.v = car.vel.slice();
    const fw = qrot(car.q, [0, 0, 1]), rt = qrot(car.q, [1, 0, 0]), ground = (car.contacts ?? 4) >= 2 && !(car.hit > 3);
    const along = Math.max(-40, Math.min(40, v3.dot(a, fw))), side = Math.max(-40, Math.min(40, v3.dot(a, rt)));
    const tp = ground ? Math.max(-.075, Math.min(.06, along * .0042)) : 0, tr = ground ? Math.max(-.075, Math.min(.075, side * .0034)) : 0;
    // a damped spring towards the target lean
    sw.vp += ((tp - sw.p) * 90 - sw.vp * 11) * dt; sw.p += sw.vp * dt;
    sw.vr += ((tr - sw.r) * 90 - sw.vr * 11) * dt; sw.r += sw.vr * dt;
  }
  return M4.chain(M4.T(0, -.55, 0), M4.RX(-sw.p), M4.RZ(sw.r), M4.T(0, .55, 0));
}

function drawCar(car, world) {
  if (!car.alive) return;
  const wheelBase = M4.fromQuat(car.q, car.pos[0], car.pos[1], car.pos[2]);
  car.swayM = bodySway(car);
  const ks = carScale(car.style);
  let base = M4.mul(wheelBase, car.swayM);      // the body leans on its springs; the wheels stay planted
  if (ks !== 1) base = M4.chain(base, M4.T(0, -GROUND_Y * (ks - 1), 0), M4.S(ks, ks, ks));   // a big car: scaled up about the road under it
  const fpIn = car === G.follow && G.fpMode === 'car';   // in the driver's seat: the real car is drawn round you (its shell faces outwards, so you see out), plus the cockpit
  if (Ads.blob && world) { // a soft contact shadow, so the car sits on the road instead of hovering over it
    const g = world.groundAt(car.pos[0], car.pos[2], car.pos[1]), hgt = car.pos[1] - g;
    if (isFinite(g) && hgt < 4) {
      const fw = qrot(car.q, [0, 0, 1]), yaw = Math.atan2(fw[0], fw[2]), k = Math.max(0, 1 - Math.max(0, hgt - .9) / 3);
      GL.sprite(M4.chain(M4.T(car.pos[0], g + .04, car.pos[2]), M4.RY(yaw), M4.RX(-Math.PI / 2), M4.S(2.9 * ks * (1 + (1 - k) * .4), (5.6 + (MODELS[car.style || 0].wz ? 2.6 : 0)) * ks * (1 + (1 - k) * .3), 1)), Ads.blob, 1, .62 * k);
    }
  }
  const style = car.style || 0, M = MODELS[style] || MODELS[0], mesh = carModel(car);
  const paint = car.paint || car.color, acc = car.accent || '#ffffff', gold = paint === '#ffd23b', brake = car.throttle < 0;
  GL.draw(mesh.paint, base, paint, 1, gold ? .25 : 0, GL.MAT.CAR);
  if (mesh.acc) GL.draw(mesh.acc, base, acc, 1, 0, GL.MAT.CAR);
  if (mesh.misc) GL.draw(mesh.misc, base, '#ffffff', 1, 0, 4);
  if (mesh.chrome) GL.draw(mesh.chrome, base, '#ffffff', 1, 0, GL.MAT.GLOSS);
  if (mesh.head) GL.draw(mesh.head, base, '#fff6dc', 1, .95, 4);
  if (mesh.tail) GL.draw(mesh.tail, base, '#ff2a2a', 1, brake ? 1 : .45, 4);
  const tn = TINT_COL[car.tint] || TINT_COL.stock;
  if (mesh.glass && !fpIn) GL.draw(mesh.glass, base, tn[0], .92, tn[1], GL.MAT.GLASS, false);   // a nice dark tint. Totally legal tint.
  if (M.police && !fpIn) { // the light bar flashing red and blue
    const on = Math.floor(G.clock * 7) % 2, P2 = (x, c, lit) => GL.draw('box', M4.mul(base, M4.TRS(x, M.roof + .13, -.25, 0, .5, .14, .26)), c, 1, lit ? 1 : .12, 4);
    P2(-.29, '#ff2030', on); P2(.29, '#2a6bff', !on);
  }
  drawCrew(car, base);
  // damage: scorch marks, missing bumpers, the bonnet or doors gone
  const parts = car.parts || 0, dmg = car.dmg || 0, B = (m, col, mat = 4) => GL.draw('box', m, col, 1, 0, mat), P = (x, y, z, sx, sy, sz) => M4.mul(base, M4.TRS(x, y, z, 0, sx, sy, sz));
  const [z0b] = zEnds(M);
  if (parts >= 1 && !M.open) for (const [sg, z] of [[1, .9], [-1, -.9]]) { const y = bodyTopC(M, z) - .25; B(P(sg * (sideX(M, y, z) + .003), y, z, .02, .3, .9), '#15161a', 0); }
  if (!M.open) {
    if (dmg & 1) { const y = keyAt(M.body, M.front - .1)[1] + .16, z = frontZ(M, 0, y); B(P(0, y, z - .04, sideX(M, y, z - .3) * 1.7, .26, .12), '#2a2d33'); }
    if (dmg & 2) { const y = keyAt(M.body, z0b + .1)[1] + .16, z = rearZ(M, 0, y); B(P(0, y, z + .04, sideX(M, y, z + .3) * 1.7, .26, .12), '#2a2d33'); }
    if (dmg & 4) for (let k = 0; k < 6; k++) { const za = M.bonnet + (M.front - .2 - M.bonnet) * k / 6, zb = M.bonnet + (M.front - .2 - M.bonnet) * (k + 1) / 6, z = (za + zb) / 2, y = topY(M, 0, z), w = sideX(M, y - .08, z) * 1.6;
      B(P(0, y + .006, z, w, .02, zb - za + .01), '#16181d', 0); if (k === 2) { B(P(0, y + .08, z, w * .4, .18, .5), '#5a606b'); B(P(0, y + .2, z + .1, .28, .05, .28), '#e2262f'); } }
    for (const [bit, sg] of [[8, 1], [16, -1]]) if (dmg & bit) { const z = carLook(style).door, y = bodyTopC(M, z) - .3; B(P(sg * (sideX(M, y, z) + .004), y, z, .02, .5, 1.2), '#16181d', 0); }
    drawDents(car, M, base);
    if (M.cabin && car.hp < (car.maxHp || 100) * .55) drawCracks(car, M, base);
  }
  const hubs = []; for (let i = 0; i < 4; i++) hubs.push(drawWheel(base, car, i, M));
  if (M.open) for (let i = 0; i < 4; i++) if (hubs[i]) { // open wheels: wishbones and a pushrod out to each hub
    const [hx, hy, hz] = hubs[i], sg = Math.sign(hx), inb = .55, yi = -.38;
    for (const [dy, dz] of [[.1, .22], [.1, -.22], [-.12, .22], [-.12, -.22]]) {
      const A = M4.xform(base, sg * inb, yi + dy, hz + dz), Bp = M4.xform(base, hx - sg * M.w[hz > 0 ? 0 : 1] * .45, hy + dy * .6, hz);
      const d = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], L = Math.hypot(...d), mm = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2];
      GL.draw('box', M4.chain(M4.T(...mm), M4.RY(Math.atan2(d[0], d[2])), M4.RX(-Math.atan2(d[1], Math.hypot(d[0], d[2]))), M4.S(.045, .045, L)), '#c9d0db', 1, 0, 4);
    }
    GL.draw('cyl', M4.chain(base, M4.T(hx - sg * M.w[hz > 0 ? 0 : 1] * .45, hy, hz), M4.RZ(Math.PI / 2), M4.S(.16, .08, .16)), '#3a3f49', 1, 0, 4);   // the upright
  }
  // exhaust flames and boost
  if (car.exhaust === 'flames' && car.popT > 0) for (const x of [-.42, .42]) { const y = keyAt(M.body, z0b + .1)[1] + .14, zr = rearZ(M, x, y);
    GL.draw('cone', M4.chain(base, M4.T(x, y, zr - .45 - Math.random() * .2), M4.RX(-Math.PI / 2), M4.S(.28, .8 + Math.random() * .5, .28)), (FLAME_COL[car.flame] || FLAME_COL.orange)[Math.random() < .5 ? 0 : 1], .9, 1, 0, false); }
  if (car.boostT > 0) for (const s of [-1, 1]) {
    const f = M4.chain(base, M4.T(s * .45, -.35, z0b - .3 - Math.random() * .4), M4.RX(-Math.PI / 2), M4.S(.5, 1.5 + Math.random() * .8, .5));
    GL.draw('cone', f, (FLAME_COL[car.flame] || FLAME_COL.orange)[0], .9, 1, 0, false);
    GL.draw('cone', M4.mul(f, M4.S(.5, .6, .5)), (FLAME_COL[car.flame] || FLAME_COL.orange)[1], 1, 1, 0, false);
  }
}

// fit the crew inside every closed car: a helmeted head must clear the inside of the roof.
// Each seat gets ceil, the roof's underside over the driver's head, so taller hats can be shrunk to fit.
(function fitSeats() {
  for (const M of MODELS) {
    const st = M.seat; if (M.open || !M.cabin) { st.ceil = Infinity; continue; }
    const cr = cabinRing(M, st.z), tpw = cr ? cr.wB * keyAt(M.cabin.map(r => [r[0], 0, r[2]]), st.z)[2] : .4;
    st.x = Math.min(st.x, Math.max(.2, tpw * .85));   // sit under the flat of the roof, not the sloping glass
    let ceil = Infinity;
    for (const x of [st.x - .08, st.x, st.x + .08]) for (const dz of [-.15, 0, .15]) ceil = Math.min(ceil, topY(M, x, st.z + dz) - .06);
    const floor = keyAt(M.body, st.z)[1] + .1, HEAD = 1.62;   // feet to the top of a helmet, in person units
    if (st.y + HEAD * st.sc > ceil) st.y = Math.max(floor, ceil - HEAD * st.sc);
    if (st.y + HEAD * st.sc > ceil) st.sc = (ceil - st.y) / HEAD;
    st.ceil = ceil;
  }
})();
