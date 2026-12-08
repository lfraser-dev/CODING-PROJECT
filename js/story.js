'use strict';
// The story of the crusade: a prologue, a briefing before every level, boss intro lines and an ending.
// Brother Anser, the Penitent Goose, is guided by Confessor Mallard. Beneath the hive sleeps Threnody,
// the Hollow Song: a daemon that devoured Saint Cygnus when he went down to silence it, and stole his halo.
// Every heretic in the hive sings its song.

const PROLOGUE = [
  'Anserine Prime. A shrine-world of the Gilded Flock.',
  'For a thousand years the Goose-Saints kept the faith, and the hive sang only hymns.',
  'Then a whisper rose from the Abyss beneath the hive. Saint Cygnus, greatest of them all, went down to silence it.',
  'He never came back. But the whisper did, and now it was a song.',
  'Every swan that heard it turned heretic. The cathedrals filled with horns and cleavers.',
  'In the deepest penitent-cell, a goose in power armour opens his eyes.',
  'Brother Anser. His penance is over. His crusade begins.',
];
const EPILOGUE = [
  'Threnody comes apart like stained glass in a storm, and for the first time in a year, the Abyss is silent.',
  'Saint Cygnus’s halo falls from the wreckage and rings once against the stone. Something in it sounds like “thank you.”',
  'Brother Anser carries it back up into the light. Behind him, the cathedrals ring with hymns again.',
  'Confessor Mallard enters his name in the Book of Saints. Anser crosses it out.',
  '“The saint went down first,” he says. “I just finished the walk.”',
  'The crusade is over. The Flock is free. HONK.',
];
// speakers: anser (you), mallard (your confessor), vox (heretic broadcasts), threnody (the daemon), corvina, heron
const LEVEL_STORY = [
  { act: 0, lines: [['mallard', 'Brother Anser. The heretics hold the Narthex. Reach the inner nave and you may yet save the shrine.'], ['anser', 'Point me at them, Confessor.']] },
  { lines: [['mallard', 'The manufactorum forges blades for the cult. Abbess Swanhilde guards it. She was my pupil once.'], ['vox', 'The Song is rising. The Song is SINGING.'], ['anser', 'Then I will stop its choir one swan at a time.']] },
  { lines: [['mallard', 'The hive’s bread has turned. Something in the ovens heard the Song and rose.'], ['anser', 'I have purged many things, Confessor. Never a loaf.']] },
  { lines: [['mallard', 'Our faithful are caged in the drowned reliquary, waiting to be sung to. Free them, Anser.'], ['anser', 'No goose gets left behind.']] },
  { lines: [['mallard', 'The heretics have built a walking war-engine at the Frozen Spire. It guards the road to the Black Swan.'], ['vox', 'Lord Cygnar knows your name, little goose.']] },
  { lines: [['mallard', 'Lord Cygnar, the Black Swan. The cult’s king. Break him and the Act falls with him.'], ['anser', 'Who taught a swan to be a king?'], ['mallard', 'Kill him. Then ask me again.']] },
  { act: 1, lines: [['mallard', 'The Black Swan died laughing. He said the Song has a name: Threnody. And that it is hungry.'], ['anser', 'Songs do not get hungry.'], ['mallard', 'This one ate a saint. Saint Cygnus went down to silence it and never came back. Follow the Song into the underhive.']] },
  { lines: [['mallard', 'Sister Ignatia burns the old scriptures, the ones that tell how to silence the Song.'], ['vox', 'Burn the books, burn the goose, burn it ALL.']] },
  { lines: [['mallard', 'Heresiarch Heronimus taught the swans the Song. He is building something in his sanctum. Something holy.'], ['anser', 'Holy?'], ['mallard', 'A false god. A goose-shaped one.']] },
  { lines: [['mallard', 'The Heresiarch’s gardens are rotting and the rot is spreading. Run, Anser. The fire behind you will not wait.'], ['anser', 'Fire? What fire?'], ['mallard', 'RUN.']] },
  { lines: [['mallard', 'Gorehorn the Warlord arms the cult. Every cleaver in the hive came from his foundry.'], ['vox', 'GOREHORN SMASH THE LITTLE GOOSE!']] },
  { lines: [['mallard', 'The great Organ plays the Hollow Song across the whole hive. Silence it and the swans will hear themselves again.'], ['anser', 'I never liked organ music.']] },
  { act: 2, lines: [['mallard', 'The Organ is silent, but the Song goes on. It comes from above now: the Spire of Heresy.'], ['anser', 'Up, then.'], ['mallard', 'Mark the cult’s captains in the docks. Hunt them. No captains, no army.']] },
  { lines: [['mallard', 'They rebuilt the war-engine. Bigger. Angrier. It holds the Frost Bastion.'], ['vox', 'Mark Two! Mark TWO!']] },
  { lines: [['mallard', 'The Cleaver Sisters, Swanhilde and Ignatia, together again. The Song raised them both.'], ['anser', 'Then I’ll put them both down. Again.']] },
  { lines: [['mallard', 'The Ossuary Deep is full of traps the cult left for us. Watch the blades, Anser. And the floor.'], ['anser', 'And the ceiling?'], ['mallard', 'Especially the ceiling.']] },
  { lines: [['heron', 'You killed me, goose. I left an echo. Echoes do not die.'], ['anser', 'Echoes fade.']] },
  { lines: [['mallard', 'There it is. The God-Gander. Heronimus built a god for the swans to worship, and it is hollow inside.'], ['anser', 'Hollow?'], ['threnody', 'Hollow, little goose. Like me. Come down and be filled.']] },
  { act: 3, lines: [['mallard', 'You heard it too. That was Threnody. It speaks through anything hollow now.'], ['anser', 'Then I go down to where it sleeps.'], ['threnody', 'Come, little brother. Your saint is waiting for you. Inside me.']] },
  { lines: [['mallard', 'Gorehorn had a brother. He holds the Bridge of Bones and he does not break.'], ['vox', 'SKULLHORN DOES NOT BREAK.']] },
  { lines: [['mallard', 'Saint Corvina keeps the Rookery. She was the Song’s first convert, and her crows see everything.'], ['corvina', 'My children are hungry, goose. You will do.']] },
  { lines: [['mallard', 'The Warp-Choir sings so loudly it is tearing the hive apart. Cut through them before the walls fall.'], ['anser', 'Confessor, the walls are already falling.'], ['mallard', 'Then be quick.']] },
  { lines: [['mallard', 'A walking chapel of guns guards the gate to the Gilded Abyss. The heretics call it holy. I call it scrap.'], ['vox', 'ALL GUNS, ALL HYMNS.']] },
  { lines: [['mallard', 'The floor of the Abyss is moving, Anser. Something under the gold is breathing.'], ['threnody', 'Meet my choir, little goose. It has a thousand throats.'], ['anser', 'Then I will need a lot of bolts.']] },
  { act: 4, lines: [['mallard', 'The Thousand-Throat’s death-scream has split the Abyss open. It is falling in.'], ['anser', 'And Threnody?'], ['mallard', 'Awake. And afraid, for the first time. The way down is collapsing. RUN.']] },
  { lines: [['mallard', 'The last faithful are caged in the Choir-Cells, waiting to be sung into swans. Free every one.'], ['anser', 'Every one.']] },
  { lines: [['mallard', 'Threnody’s Choir-Captains lead what is left of the cult. Hunt them through the bone-halls.'], ['vox', 'The Song RISES. The Song RISES.']] },
  { lines: [['mallard', 'The Abyss defends its heart with blades and fire. There is no army left, Anser. Only the traps, and it.'], ['anser', 'Good. I was getting tired of swans.']] },
  { lines: [['mallard', 'Its last heretics will throw everything at you. Survive. Get to the heart.'], ['threnody', 'Every swan in the Abyss is singing your name, brother. It is a funeral hymn.']] },
  { lines: [['threnody', 'I wear your saint’s halo, little goose. I sing with his voice. Kneel, and you may sing with us forever.'], ['anser', 'Saint Cygnus went down here alone.'], ['anser', 'I am the one who comes to bring him home.'], ['threnody', 'THEN COME AND BE UNSUNG.']] },
];
// boss intro lines, shown on the title card
const BOSS_LINES = {
  krumb: 'I AM THE BREAD THAT WAS PROMISED.', abbess: 'Kneel, little goose. My cleaver is blessed.', walker: 'TARGET ACQUIRED. FIRING HYMNS.', blackswan: 'The Song sends its regards.',
  ignatia: 'Every book, every saint, every goose. Ash.', heron: 'I taught them the Song. Now hear me sing it.', warlord: 'GOREHORN SMASH!', organ: '(a chord so loud it hurts to see)',
  walker2: 'MARK TWO. MORE GUNS. MORE HYMNS.', twins: 'Two blades. One faith. No mercy.', shade: 'An echo of a heresy never dies.', godgander: '(it does not speak. it is hollow.)',
  skullhorn: 'My brother was weak. I do not break.', corvina: 'Feast, my children. Feast.', engine: 'ALL GUNS. ALL HYMNS. ALL HAIL.', hydra: '(a thousand throats draw breath at once)', threnody: 'I am the Song that ends all songs.',
};
const SPEAKERS = {
  anser: { name: 'Brother Anser', col: '#f2d27a' }, mallard: { name: 'Confessor Mallard', col: '#9ad87a' }, vox: { name: 'Heretic Vox', col: '#ff6a5a' },
  threnody: { name: 'Threnody', col: '#d8a0ff' }, corvina: { name: 'Saint Corvina', col: '#ff8a6a' }, heron: { name: 'The Heresiarch’s Echo', col: '#d08aff' },
};


// ---------- the briefing screen ----------
function beginLevel(i) {
  Save.d.seen = Save.d.seen || {};
  const st = LEVEL_STORY[i];
  const pages = [];
  if (i === 0 && !Save.d.seen.prologue) pages.push({ crawl: PROLOGUE, title: 'HELLWARD' });
  if (st && st.act !== undefined) pages.push({ act: st.act });
  if (st) pages.push({ lines: st.lines });
  if (!pages.length) { startLevel(i); return; }
  Game.brief = { i, pages, p: 0, line: 0, t: 0, chars: 0, ending: false };
  Game.state = 'brief'; Sfx.bell();
}
function showEnding() { Game.brief = { i: -1, pages: [{ crawl: EPILOGUE, title: 'Laus Anseri' }], p: 0, line: 0, t: 0, chars: 0, ending: true }; Game.state = 'brief'; }
function briefDone() {
  const B = Game.brief;
  if (B.ending) { Game.state = 'title'; Game.panel = null; return; }
  Save.d.seen = Save.d.seen || {}; if (B.i === 0) Save.d.seen.prologue = true; Save.d.seen[B.i] = true; Save.write();
  startLevel(B.i);
}
function updateBrief(dt) {
  const B = Game.brief, pg = B.pages[B.p]; B.t += dt; B.chars += dt * 70;
  const adv = Input.hits.has('Space') || Input.hits.has('Enter') || Input.padHits.has(0) || Input.mLHit;
  if (Input.hits.has('Escape') || Input.padHits.has(9) || (isPhone() && Input.mLHit && Input.mx > VW - 160 && Input.my < 80)) { Sfx.click(); briefDone(); return; }
  if (!adv) return;
  const cur = pg.crawl ? pg.crawl[B.line] : pg.lines ? pg.lines[B.line][1] : '';
  if (pg.act === undefined && B.chars < cur.length) { B.chars = 999; return; } // finish the line first
  Sfx.click();
  const n = pg.crawl ? pg.crawl.length : pg.lines ? pg.lines.length : 1;
  if (B.line + 1 < n) { B.line++; B.chars = 0; return; }
  B.p++; B.line = 0; B.chars = 0; B.t = 0;
  if (B.p >= B.pages.length) briefDone();
}
function drawBrief() {
  const B = Game.brief, pg = B.pages[B.p], t = Game.t; ART.boil = Math.floor(t * 8);
  const lv = B.i >= 0 ? LEVELS[B.i] : LEVELS[LEVELS.length - 1];
  setBackgrounds(lv.theme);
  ctx.drawImage(BG.sky, -100, -140); drawLayer(BG.cath, 0, 0, -160, 0, 336);
  ctx.fillStyle = 'rgba(8,4,4,0.72)'; ctx.fillRect(0, 0, VW, VH);
  if (pg.crawl) {
    txt(ctx, pg.title, VW / 2, 120, 64, '#f2d27a', 'center', F_TITLE, 10);
    line(ctx, [[VW / 2 - 260, 166], [VW / 2 + 260, 166]], 3, C.gold, 3100, 0.5);
    ctx.font = `26px ${F_HUD}`;
    let y = 220;
    for (let i = 0; i <= B.line; i++) {
      const s = pg.crawl[i], show = i < B.line ? s : s.slice(0, Math.floor(B.chars));
      for (const l of wrapText(ctx, show, 900)) { txt(ctx, l, VW / 2, y, 26, i === B.line ? '#fff2d0' : '#bfae8e', 'center', F_HUD, 0); y += 34; }
      y += 8;
    }
  } else if (pg.act !== undefined) {
    const A = ACTS[pg.act], k = Math.min(1, B.t / 0.6);
    ctx.save(); ctx.globalAlpha = k;
    txt(ctx, A.name.toUpperCase(), VW / 2, 270, 34, '#ffb0a0', 'center', F_HUD);
    txt(ctx, A.title, VW / 2, 340, 84, '#f2d27a', 'center', F_TITLE, 12);
    line(ctx, [[VW / 2 - 320 * k, 400], [VW / 2 + 320 * k, 400]], 4, C.gold, 3101, 0.5);
    drawSigil(ctx, VW / 2, 470, 2.4, '#b3261e', 4);
    ctx.restore();
  } else {
    // visual-novel scene: busts on either side, the speaker lit, a framed text box below
    const vg = ctx.createRadialGradient(VW / 2, VH * 0.45, 200, VW / 2, VH * 0.45, 760); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
    txt(ctx, `LEVEL ${B.i + 1}`, 60, 52, 18, '#c9b48a', 'left');
    txt(ctx, lv.name, 60, 90, 44, '#f2d27a', 'left', F_TITLE, 9);
    const OBJ = { rescue: 'Objective: free every caged Warden', hunt: 'Objective: hunt down the marked captains', escape: 'Objective: outrun the collapse', traps: 'Objective: survive the trap gauntlet', holdout: 'Objective: hold the line' }[lv.kind];
    if (OBJ) txt(ctx, OBJ, 62, 128, 20, '#ffb07a', 'left');
    const [who, line0] = pg.lines[B.line], sp = SPEAKERS[who];
    const talking = B.chars < line0.length, talk = talking ? Math.abs(Math.sin(t * 15)) : 0;
    let other = null; for (let k = B.line; k >= 0; k--) if (pg.lines[k][0] !== 'anser') { other = pg.lines[k][0]; break; }
    if (!other) for (const l of pg.lines) if (l[0] !== 'anser') { other = l[0]; break; }
    const hasAnser = pg.lines.some((l) => l[0] === 'anser');
    const slot = (name, x, face, active) => {
      if (!name) return;
      ctx.save();
      if (active) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, 330, 260, `rgba(${name === 'threnody' ? '190,110,255' : name === 'vox' || name === 'corvina' ? '255,80,60' : name === 'heron' ? '170,120,255' : '255,220,170'},0.22)`); ctx.restore(); }
      const k = active ? 1 : 0.93;
      if (!active) ctx.filter = 'brightness(0.42) saturate(0.6)';
      drawBust(ctx, name, x, 600 + (active ? 0 : 14), k * 1.08, t, active ? talk : 0, face);
      ctx.filter = 'none';
      ctx.restore();
    };
    // draw the listener first (dimmed), then the speaker
    const L = { name: other, x: 270, face: 1 }, R = { name: hasAnser ? 'anser' : null, x: VW - 270, face: -1 };
    const leftActive = who !== 'anser';
    if (leftActive) { slot(R.name, R.x, R.face, false); slot(L.name, L.x, L.face, true); } else { slot(L.name, L.x, L.face, false); slot(R.name, R.x, R.face, true); }
    // text box
    const bx = 110, by = 520, bw = VW - 220, bh = 160;
    cel(ctx, [[bx, by], [bx + bw, by - 4], [bx + bw + 4, by + bh], [bx - 4, by + bh + 4]], 'rgba(22,14,10,0.95)', 'rgba(10,6,4,0.95)', { seed: 3200, lw: 5, j: 1.4 });
    line(ctx, [[bx + 14, by + 12], [bx + bw - 14, by + 8]], 2.4, C.gold, 3201, 0.5); line(ctx, [[bx + 10, by + bh - 10], [bx + bw - 10, by + bh - 6]], 2.4, C.gold, 3202, 0.5);
    for (const cx0 of [bx + 6, bx + bw - 6]) drawGooseSkull(ctx, cx0, by + bh / 2, 1, C.bone, C.boneS);
    // name plate
    const nx = leftActive ? bx + 40 : bx + bw - 300;
    cel(ctx, [[nx, by - 34], [nx + 260, by - 38], [nx + 268, by + 4], [nx - 6, by + 6]], '#3a1a12', '#1a0806', { seed: 3203, lw: 4, j: 0.8 });
    txt(ctx, sp.name, nx + 131, by - 15, 26, sp.col, 'center', F_TITLE, 6);
    ctx.font = `27px ${F_HUD}`;
    wrapText(ctx, line0.slice(0, Math.floor(B.chars)), bw - 120).slice(0, 3).forEach((l, q) => txt(ctx, l, bx + 60, by + 46 + q * 36, 27, '#f4e6c0', 'left', F_HUD, 0));
    if (!talking) { const bob = Math.abs(Math.sin(t * 5)) * 6; shp(ctx, [[bx + bw - 60, by + bh - 34 + bob], [bx + bw - 44, by + bh - 34 + bob], [bx + bw - 52, by + bh - 24 + bob]], C.gold, { seed: 3204, lw: 2, j: 0.1 }); }
  }
  if (isPhone()) { hudPlate(VW - 150, 16, 130, 52, 3200); txt(ctx, 'SKIP', VW - 85, 43, 26, '#f4e6c0', 'center', F_TITLE); if (Math.sin(t * 5) > -0.3) txt(ctx, 'TAP to continue', VW / 2, VH - 16, 18, '#bfae8e', 'center'); }
  else if (Math.sin(t * 5) > -0.3) txt(ctx, 'SPACE  continue     ESC  skip', VW / 2, VH - 16, 16, '#bfae8e', 'center');
}
