'use strict';
// Trackside sponsors. Every business round here is totally legal. Painted onto one canvas (the sprite atlas),
// along with the soft blob used for the shadows under the cars.
const Ads = (() => {
  const W = 2048, H = 1024, AW = 512, AH = 256;
  // [big line, small line, background colours, text colour, accent, small print]
  const LIST = [
    ['TOTALLY LEGAL', 'INSURANCE', ['#0d3b66', '#155e9c'], '#ffffff', '#ffd23a', "We'll cover anything.*  *We won't."],
    ['DEFINITELY NOT', 'STOLEN TYRES', ['#1b1b1b', '#3a3a3a'], '#ffd23a', '#ff3346', 'Cash only. No receipts. No questions.'],
    ["DAVE'S MOTs", 'PASS GUARANTEED*', ['#e8e2d0', '#ffffff'], '#1c1c1c', '#e2262f', '*Brakes optional'],
    ['NITRO 4 LESS', 'NO QUESTIONS ASKED', ['#ff6a1f', '#ffb13b'], '#1a0d00', '#ffffff', 'Ask about our bulk discount'],
    ['BRAKES R US', 'NOW CLOSED', ['#2a2d33', '#4a4f5a'], '#ffffff', '#ffd23a', 'Nobody was buying them'],
    ['LEGIT ENERGY', 'DRINK', ['#1ee38a', '#0fa864'], '#08261a', '#ffffff', 'Probably safe to drink*'],
    ["BOB'S BODYWORK", 'WE FILL ANY DENT', ['#7b2fe0', '#b665ff'], '#ffffff', '#ffd23a', 'Mostly with filler'],
    ['SPEED LIMITS?', 'NEVER HEARD OF HER', ['#ff3346', '#ff7a4a'], '#ffffff', '#1c1c1c', 'A message from Nobody In Particular'],
    ['TOTALLY LEGAL', 'RACING LEAGUE', ['#111522', '#22304f'], '#ffd23a', '#22e4ff', 'Officially unofficial since today'],
    ['CHEAP PARTS', 'FELL OFF A LORRY', ['#f0b429', '#ffd96a'], '#1c1c1c', '#1c1c1c', 'Every part guaranteed for 5 minutes'],
    ['GARY\'S GARAGE', 'OPEN 24/7*', ['#0b6e4f', '#12a37a'], '#ffffff', '#ffd23a', '*Gary sleeps in the van'],
    ['SEATBELTS', 'ARE A STATE OF MIND', ['#2f8cff', '#7cc6ff'], '#ffffff', '#0d1220', 'Paid for by Gravity Ltd'],
  ];
  let cv = null;
  const uv = [];
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, text, font, max, size) { let s = size; g.font = `${s}px ${font}`; while (g.measureText(text).width > max && s > 10) { s -= 2; g.font = `${s}px ${font}`; } return s; }
  function paint() {
    cv = cv || document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), BIG = "Bungee, 'Arial Black', Impact, sans-serif", SM = "Rubik, Arial, sans-serif";
    g.clearRect(0, 0, W, H);
    uv.length = 0;
    LIST.forEach(([t1, t2, bg, ink, acc, fine], i) => {
      const x = (i % 4) * AW, y = Math.floor(i / 4) * AH;
      g.save(); g.translate(x, y);
      const gr = g.createLinearGradient(0, 0, AW, AH); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]);
      g.fillStyle = gr; g.fillRect(0, 0, AW, AH);
      // a few sun-faded diagonal stripes
      g.globalAlpha = .08; g.fillStyle = '#ffffff'; for (let k = -2; k < 8; k++) { g.beginPath(); g.moveTo(k * 90, AH); g.lineTo(k * 90 + 40, AH); g.lineTo(k * 90 + 140, 0); g.lineTo(k * 90 + 100, 0); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = acc; g.fillRect(0, 0, AW, 12); g.fillRect(0, AH - 12, AW, 12);
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      fit(g, t1, BIG, AW - 50, 64); g.fillText(t1, AW / 2, 104);
      fit(g, t2, BIG, AW - 70, 40); g.fillStyle = acc === ink ? ink : acc; g.fillText(t2, AW / 2, 160);
      g.fillStyle = ink; g.globalAlpha = .85; fit(g, fine, SM, AW - 60, 22); g.fillText(fine, AW / 2, 214); g.globalAlpha = 1;
      // a frame, slightly weathered
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.strokeRect(4, 4, AW - 8, AH - 8);
      g.restore();
      uv.push([(x + 2) / W, (y + 2) / H, (AW - 4) / W, (AH - 4) / H]);
    });
    // the blob shadow: soft and darkest in the middle
    const bx = 0, by = 3 * AH, bs = 256, rg = g.createRadialGradient(bx + bs / 2, by + bs / 2, 0, bx + bs / 2, by + bs / 2, bs / 2);
    rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.45, 'rgba(0,0,0,.75)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(bx, by, bs, bs);
    Ads.blob = [(bx + 2) / W, (by + 2) / H, (bs - 4) / W, (bs - 4) / H];
    GL.setAtlas(cv);
  }
  function init() {
    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => paint()).catch(() => {});   // repaint once the proper fonts have arrived
  }
  return { init, uv, blob: null, count: LIST.length };
})();
