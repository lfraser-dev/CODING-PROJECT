'use strict';
// The garage: coins, buying cars / weapons / hats, picking paint, and your loadout (saved in this browser).

const PAINTS = ['#2f8cff', '#ff4d5e', '#3ddc84', '#ffc533', '#ff8a1f', '#a14bff', '#ff3ccf', '#33e6ff', '#f4f4f4', '#2a2d33', '#8a5a2e', '#ffd23b'];
const PAINT_PRICE = { '#ffd23b': 200 };

const Shop = (() => {
  const KEY = 'tlrs-save';
  const fresh = () => ({ coins: 150, own: ['car0', 'car1', 'car2', 'car3', 'spikes', 'cannon', 'minigun', 'none', 'helmet', 'cap'], car: 0, paint: null, hat: 'helmet', skin: 0, load: { ...DEFAULT_LOAD } });
  let data = fresh(), tab = 'cars';
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') data = Object.assign(fresh(), d); } catch (e) { /* no storage */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } updateCoins(); }
  const owns = id => data.own.includes(id) || priceOf(id) === 0;
  function priceOf(id) {
    if (id.startsWith('car')) return CAR_STATS[+id.slice(3)].price;
    if (id.startsWith('paint')) return PAINT_PRICE[id.slice(5)] || 0;
    for (const s of SLOTS) if (LOADOUT[s][id]) return LOADOUT[s][id].price;
    if (HATS[id]) return HATS[id].price;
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
    const L = data.load;
    el.innerHTML = `${CAR_STYLES[data.car]} · ${SLOTS.map(s => LOADOUT[s][L[s]].icon).join(' ')} · ${HATS[data.hat].icon}`;
  }
  function cos() { return { style: data.car, paint: data.paint, hat: data.hat, skin: data.skin, load: { ...data.load } }; }

  const bar = (label, v) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.max(6, Math.min(100, v))}%"></b></i></div>`;
  const tag = (id, on) => on ? '<em class="eq">EQUIPPED</em>' : owns(id) ? '<em>OWNED</em>' : `<em class="pr">💰 ${priceOf(id)}</em>`;
  function render() {
    const box = $('gList'); if (!box) return;
    document.querySelectorAll('#gTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    let h = '';
    if (tab === 'cars') {
      CAR_STYLES.forEach((n, i) => {
        const s = CAR_STATS[i], id = 'car' + i;
        h += `<div class="gi ${data.car === i ? 'sel' : ''}" data-act="car" data-v="${i}"><div class="gn">${n} ${tag(id, data.car === i)}</div><div class="gd">${s.desc}</div>
          ${bar('Speed', (s.spd - .8) / .35 * 100)}${bar('Pick-up', (s.acc - .8) / .35 * 100)}${bar('Grip', (s.grip - .8) / .4 * 100)}${bar('Weight', (s.wt - .7) / .9 * 100)}${bar('Toughness', s.hp / 170 * 100)}</div>`;
      });
    } else if (tab === 'weapons') {
      const head = { body: 'TYRES & BODY · <kbd>Q</kbd>', heavy: 'HEAVY · <kbd>E</kbd>', gun: 'CO-DRIVER GUN · hold <kbd>Space</kbd>' };
      for (const s of SLOTS) {
        h += `<div class="gh">${head[s]}</div>`;
        for (const [k, w] of Object.entries(LOADOUT[s])) h += `<div class="gi ${data.load[s] === k ? 'sel' : ''}" data-act="${s}" data-v="${k}"><div class="gn">${w.icon} ${w.name} ${tag(k, data.load[s] === k)}</div><div class="gd">${w.desc}</div></div>`;
      }
      h += `<div class="gd" style="margin-top:8px">Your loadout is locked in for the whole match, so choose well.</div>`;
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
    else if (SLOTS.includes(act)) { if (get(v)) data.load[act] = v; }
    else if (act === 'paint') { const c = v || null; if (!c || get('paint' + c)) data.paint = c; }
    else if (act === 'skin') data.skin = +v;
    else if (act === 'hat') { if (get(v)) data.hat = v; }
    SFX.hover(); save(); render(); preview();
  }
  // a car on the start line for the garage camera to orbit
  function preview() {
    if (!G.world) return;
    const T = G.world.track, s = T.S[8];
    const car = makeCar(0, 'YOU', COLORS[0], true, 'normal');
    Object.assign(car, { style: data.car, paint: data.paint, hat: data.hat, skin: SKINS[data.skin], load: { ...data.load }, owner: 'me', local: true, remote: false });
    resetCar(car, s.x, s.z, s.ang + .6, G.world); Weap.arm(car);
    car.comp = [.3, .3, .3, .3]; car.contact = [true, true, true, true];
    const g = G.world.groundAt(s.x, s.z); car.pos[1] = g + .45 + (car.style === 4 ? .55 : 0);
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
