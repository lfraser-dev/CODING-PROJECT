'use strict';
// The garage: coins, and buying cars, paint and hats. Each car drives a little differently (balanced trade-offs); paint, hats and mods are looks only (saved in this browser).

const PAINTS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533', '#ff8a1f', '#a14bff', '#ff3ccf', '#33e6ff', '#f4f4f4', '#2a2d33', '#8a5a2e', '#ffd23b'];
const PAINT_PRICE = { '#ffd23b': 200 };

const Shop = (() => {
  const KEY = 'tlrs-save';
  const fresh = () => ({ coins: 150, own: ['car0', 'car1', 'car2', 'car3', 'none', 'helmet', 'cap'], car: 0, paint: null, hat: 'helmet', skin: 0, rim: 'std', livery: 'none', spoiler: 'none', aero: 'none', hood: 'stock', roof: 'none', exhaust: 'std', accent: '#ffffff', ...MOD_DEF });
  let data = fresh(), tab = 'cars';
  delete data.load;
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') data = Object.assign(fresh(), d); } catch (e) { /* no storage */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } updateCoins(); }
  const owns = id => data.own.includes(id) || priceOf(id) === 0;
  function priceOf(id) {
    if (id.startsWith('car')) return CAR_STATS[+id.slice(3)].price;
    if (id.startsWith('paint')) return PAINT_PRICE[id.slice(5)] || 0;
    if (HATS[id]) return HATS[id].price;
    if (id.includes(':')) { const [cat, k] = id.split(':'); return MODS[cat] && MODS[cat][k] ? MODS[cat][k][1] : 0; }
    return 0;
  }
  // try to own it: true if you already do or just bought it
  function get(id) {
    if (owns(id)) return true;
    const p = priceOf(id);
    if (data.coins < p) { SFX.nope(); flash(`Not enough coins (need 💰${p})`); return false; }
    data.coins -= p; data.own.push(id); SFX.coin(); flash(`Bought for 💰${p}!`); save(); return true;
  }
  function add(n) { if (n > 0) { data.coins += Math.round(n); save(); } }
  function flash(t) { const el = $('gMsg'); if (el) { el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
  function updateCoins() { document.querySelectorAll('.coins').forEach(e => e.textContent = '💰 ' + data.coins); summary(); }
  function summary() {
    const el = $('rideSum'); if (!el) return;
    el.innerHTML = `${CAR_STYLES[data.car]} · ${HATS[data.hat].icon} ${HATS[data.hat].name}`;
  }
  function cos() { return { style: data.car, paint: data.paint, hat: data.hat, skin: data.skin, ...Object.fromEntries(MOD_CATS.map(k => [k, data[k]])), accent: data.accent }; }

  const bar = (label, v) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.max(6, Math.min(100, v))}%"></b></i></div>`;
  const tag = (id, on) => on ? '<em class="eq">EQUIPPED</em>' : owns(id) ? '<em>OWNED</em>' : `<em class="pr">💰 ${priceOf(id)}</em>`;
  function render() {
    const box = $('gList'); if (!box) return;
    document.querySelectorAll('#gTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    let h = '';
    if (tab === 'cars') {
      h += `<div class="gd" style="margin-bottom:6px">Each car drives a bit differently, but none is simply better: every strength comes with a weakness. All vehicles come with genuine paperwork*.</div>`;
      CAR_STYLES.forEach((n, i) => {
        const s = CAR_STATS[i], id = 'car' + i;
        h += `<div class="gi ${data.car === i ? 'sel' : ''}" data-act="car" data-v="${i}"><div class="gn">${n} ${tag(id, data.car === i)}</div><div class="gd">${s.desc}</div></div>`;
      });
    } else if (tab === 'mods') {
      h += `<div class="gd" style="margin-bottom:6px">Make it yours: rims, wings, bull bars, neon underglow, window tint, tyre smoke and boost flame colours. Looks only: nothing here changes how the car drives.</div>`;
      h += `<div class="gh">ACCENT COLOUR</div><div class="sw">` + ACCENTS.map(c => `<span class="${data.accent === c ? 'sel' : ''}" data-act="accent" data-v="${c}" style="background:${c}"></span>`).join('') + `</div>`;
      for (const cat of MOD_CATS) {
        const dot = k => { const c = cat === 'glow' ? (k === 'rainbow' ? 'conic-gradient(#f33,#ff3,#3f3,#3ff,#33f,#f3f,#f33)' : GLOW_COL[k]) : cat === 'tint' ? TINT_COL[k][0] : cat === 'smoke' ? (k === 'rainbow' ? 'conic-gradient(#f88,#ff8,#8f8,#8ff,#88f,#f8f,#f88)' : SMOKE_COL[k]) : cat === 'flame' ? `linear-gradient(${FLAME_COL[k][1]},${FLAME_COL[k][0]})` : null; return c ? `<i class="mdot" style="background:${c}"></i>` : ''; };
        h += `<div class="gh">${MOD_LABEL[cat] || cat.toUpperCase()}</div><div class="hats">` + Object.entries(MODS[cat]).map(([k, [nm]]) => `<div class="gi ${data[cat] === k ? 'sel' : ''}" data-act="mod" data-v="${cat}:${k}"><div class="gn"><span>${dot(k)}${nm}</span> ${tag(cat + ':' + k, data[cat] === k)}</div></div>`).join('') + `</div>`;
      }
    } else {
      h += `<div class="gh">PAINT</div><div class="sw">` + [null, ...PAINTS].map(c => `<span class="${data.paint === c ? 'sel' : ''}" data-act="paint" data-v="${c || ''}" style="background:${c || 'conic-gradient(#2f8cff,#ff4d5e,#3ddc84,#ffc533,#2f8cff)'}" title="${c ? (PAINT_PRICE[c] ? 'Gold 💰' + PAINT_PRICE[c] : '') : 'Team colour'}">${c && PAINT_PRICE[c] && !owns('paint' + c) ? '💰' : ''}</span>`).join('') + `</div>`;
      h += `<div class="gh">SKIN</div><div class="sw">` + SKINS.map((c, i) => `<span class="${data.skin === i ? 'sel' : ''}" data-act="skin" data-v="${i}" style="background:${c}"></span>`).join('') + `</div>`;
      h += `<div class="gh">HAT</div><div class="hats">` + Object.entries(HATS).map(([k, x]) => `<div class="gi ${data.hat === k ? 'sel' : ''}" data-act="hat" data-v="${k}"><div class="gn">${x.icon} ${x.name}</div>${tag(k, data.hat === k)}</div>`).join('') + `</div>`;
    }
    box.innerHTML = h;
    box.querySelectorAll('[data-act]').forEach(el => el.onclick = () => choose(el.dataset.act, el.dataset.v));
    updateCoins();
  }
  function choose(act, v) {
    if (act === 'car') { if (get('car' + v)) data.car = +v; }
    else if (act === 'paint') { const c = v || null; if (!c || get('paint' + c)) data.paint = c; }
    else if (act === 'skin') data.skin = +v;
    else if (act === 'hat') { if (get(v)) data.hat = v; }
    else if (act === 'accent') { if (ACCENTS.includes(v)) data.accent = v; }
    else if (act === 'mod') { const [cat, k] = v.split(':'); if (MODS[cat] && MODS[cat][k] && get(v)) data[cat] = k; }
    SFX.hover(); save(); render(); preview();
  }
  // a car on the start line for the garage camera to orbit
  function preview() {
    if (!G.world) return;
    const T = G.world.track, s = T.S[8];
    const car = makeCar(0, 'YOU', COLORS[0], true, 'normal');
    Object.assign(car, { style: data.car, paint: data.paint, hat: data.hat, skin: SKINS[data.skin], ...Object.fromEntries(MOD_CATS.map(k => [k, data[k]])), accent: data.accent, owner: 'me', local: true, remote: false });
    resetCar(car, s.x, s.z, s.ang + .6, G.world); Weap.arm(car);
    // let it settle onto its springs for a moment, just like on the track, so it sits on the floor (not in it)
    for (let k = 0; k < 360; k++) { stepCar(car, { throttle: 0, steer: 0 }, G.world, 1 / 240, 0); car.vel = [0, car.vel[1], 0]; car.w = [0, car.w[1] * 0, 0]; }
    car.vel = [0, 0, 0]; car.sway = null;
    // the showroom floats high above the track, so no bit of the race track can poke up through its floor
    const LIFT = 420; car.floorY = G.world.groundAt(s.x, s.z) + LIFT; car.pos[1] += LIFT;
    car.x = car.pos[0]; car.y = car.pos[1]; car.z = car.pos[2];
    G.preview = car;
  }
  let back = 'menu';
  function open(from) {
    back = from || 'menu'; tab = tab || 'cars';
    show('menu', false); show('online', false); show('garage', true);
    G.prevPhase = G.phase; G.phase = 'garage';
    preview(); render();
  }
  function close() {
    show('garage', false); G.phase = 'menu'; G.preview = null;
    if (back === 'online') { show('online', true); if (typeof onCosChanged === 'function') onCosChanged(); }
    else show('menu', true);
    summary();
  }
  function bind() {
    document.querySelectorAll('#gTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; SFX.hover(); render(); });
    $('gDone').onclick = () => close();
    updateCoins();
  }
  return { get data() { return data; }, add, open, close, bind, cos, render, preview, updateCoins };
})();
