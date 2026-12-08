'use strict';
// HELLWARD: the four eras (plus the end of all eras), the campaign text, the story, the dialogue busts,
// era-specific backgrounds and era-specific post effects. Loaded after game.js, before boot runs.

// ================= iconography =================
function drawGooseSkull(ctx, x, y, s, base = C.bone, shade = C.boneS) { // now: a small horned demon skull, facing +x
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const k of [-1, 1]) shp(ctx, [[k * 4 - 1, -7], [k * 4 + 3, -7], [k * 11, -17]], base, { seed: 503 + k, lw: 1.8 / s, j: 0.2 });
  cel(ctx, [[-9, 2], [-10, -5], [-5, -10], [5, -10], [10, -5], [9, 2], [5, 8], [-5, 8]], base, shade, { seed: 501, smooth: true, lw: 3 / s, j: 0.3 });
  circ(ctx, -3.5, -2.5, 2.8, INK, 0); circ(ctx, 3.5, -2.5, 2.8, INK, 0);
  line(ctx, [[-4, 5], [4, 5]], 1.4 / s, INK, 502, 0.2); line(ctx, [[0, 1], [0, 3]], 1.4 / s, INK, 504, 0);
  ctx.restore();
}
function drawHeraldry(ctx, x, y, s, base, shade) { // now: the Warden Order's sigil, a horned shield split by a sword
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const m of [-1, 1]) { ctx.save(); ctx.scale(m, 1); cel(ctx, [[6, -22], [20, -30], [40, -46], [30, -26], [16, -14]], base, shade, { seed: 520, j: 0.3 }); ctx.restore(); }
  cel(ctx, [[-18, -22], [18, -22], [18, 0], [0, 18], [-18, 0]], base, shade, { seed: 523, j: 0.3 });
  cel(ctx, [[-2.5, -34], [2.5, -34], [2.5, 22], [0, 28], [-2.5, 22]], shade, shade, { seed: 524, j: 0.1, lw: 2 });
  cel(ctx, [[-10, -24], [10, -24], [10, -20], [-10, -20]], shade, shade, { seed: 525, j: 0.1, lw: 2 });
  ctx.restore();
}
SET_KINDS.cathedral = ['pipes', 'chandelier', 'banner', 'gibbet', 'pillar'];
for (const k in SET_KINDS) SET_KINDS[k] = SET_KINDS[k].map((s) => (s === 'statue' ? 'pillar' : s));

// ================= the eras =================
const ERAS = [
  { key: 'retro', name: 'Era I • The Retro Age', title: 'The First Breach' },
  { key: 'void', name: 'Era II • The Void Age', title: 'Station Eresh' },
  { key: 'modern', name: 'Era III • The Modern Age', title: 'The Burning Earth' },
  { key: 'iron', name: 'Era IV • The Iron Age', title: 'The Warden Citadel' },
  { key: 'throne', name: 'The End of All Eras', title: 'The Hollow Throne' },
];
ACTS.length = 0; ERAS.forEach((e, i) => ACTS.push({ name: e.name, title: e.title, from: i * 6 }));
function eraOf(i) { return typeof i === 'number' ? Math.min(4, Math.max(0, Math.floor(i / 6))) : i === 'rush' ? 2 : 4; }
function eraNow() {
  if (Game.state === 'title') return 4;
  if (Game.state === 'map') return actOf(Game.sel);
  if (Game.state === 'brief' && Game.brief) return Game.brief.i < 0 ? 4 : eraOf(Game.brief.i);
  return eraOf(Game.level);
}

// ================= the campaign =================
const HW_LEVELS = [
  ['Hangar Zero', 'The first breach', 'forge', 'Demons are pouring out of the old moon base. Learn the basics and clear the hangar.'],
  ['The Toxin Works', 'Something crawled out of the sludge', 'sewer', 'Vexa, the Flaying Matron, keeps her hooks sharp in the vats.'],
  ['Larder of the Gorge', 'It is always hungry', 'bakery', 'Something enormous is feeding in the cold stores.'],
  ['The Flooded Reactor', 'Fellow Wardens, caged in the dark', 'sewer', 'Ashbats circle over the toxic floods. Free every caged Warden.'],
  ['The Cryo Labs', 'Climb towards the cold stars', 'spire', 'The Siege-Strider guards the high bridge.'],
  ['The Breach Gate', 'The base has a master', 'throne', 'Baron Malgrath holds the gate Hell came through.'],
  ['Eresh Arrival', 'A station in the void, gone silent', 'docks', 'Hexpriests ward their legion and Flayers hunt the crew.'],
  ['The Data Archives', 'Every file a scream', 'library', 'Pyra, the Burning Matron, is burning the records of the breach.'],
  ['Xul’s Chapel', 'The prophet who opened the door', 'sanctum', 'Prophet Xul waits beneath his ring of eyes.'],
  ['Hydroponics', 'Where nothing clean grows', 'garden', 'The gardens are burning. Outrun the fire.'],
  ['The Foundry Deck', 'Iron, fire and fury', 'forge', 'Gorvak the Ironjaw rules the foundry floor.'],
  ['The Resonance Core', 'A reactor that screams', 'cathedral', 'The Hymn-Engine plays Hell’s anthem through the whole station. Silence it.'],
  ['Port Ashfall', 'The city is already burning', 'docks', 'Hunt the demon captains across the burning quays.'],
  ['The Frozen Highway', 'Iron walls and frozen hearts', 'spire', 'The Siege-Strider returns, bigger and angrier.'],
  ['The Burning Library', 'The sisters are waiting', 'library', 'Both Matrons, risen from the dead, fighting side by side.'],
  ['Subway Ossuary', 'Bones all the way down', 'crypt', 'The tunnels under the city are a killing machine.'],
  ['Echo of Xul', 'Prophets do not die easily', 'sanctum', 'Xul’s echo bars the road to the city centre.'],
  ['Ground Zero', 'Where Hell came up through the street', 'void', 'A colossal hollow war-mask hangs over the crater. Break it.'],
  ['The Bone Gate', 'The Wardens’ citadel, overrun', 'ossuary', 'The fortress where your Order was born is full of demons.'],
  ['Bridge of Bones', 'Gorvak had a brother', 'ossuary', 'Cross the bone bridge. Skarn the Unbroken bars the way.'],
  ['The Rookery', 'A tower of bone wings', 'throne', 'Every Ashbat in the citadel nests here, and their queen is waiting.'],
  ['The Choir of Ash', 'A thousand voices, none of them sane', 'void', 'Silence the choir before the citadel falls.'],
  ['The War Forge', 'Where siege engines are born', 'forge', 'A walking fortress of guns guards the road to the Pit.'],
  ['The Abyss Gate', 'The door at the bottom of history', 'throne', 'Something with a thousand mouths waits beneath the gate.'],
  ['The Collapse', 'Every era is falling in', 'void', 'The Thousand-Maw’s death split the Pit. Outrun the collapse.'],
  ['The Soul Cells', 'The last Wardens are here', 'ossuary', 'Free every caged Warden before the Crown devours them.'],
  ['Halls of the Captains', 'Hunt the Crown’s chosen', 'throne', 'Four demon captains lead what is left of the legion. Hunt them all.'],
  ['The Killing Floor', 'Blades, fire and iron', 'forge', 'No army left. Only Hell’s own defences between you and the throne.'],
  ['The Last Wall', 'Hold the line', 'sanctum', 'Every demon left in the Pit throws itself at you. Survive.'],
  ['The Hollow Throne', 'Where it all began', 'void', 'The Hollow Crown waits on its throne. End it.'],
];
HW_LEVELS.forEach(([name, sub, theme, desc], i) => { const L = LEVELS[i]; if (!L) return; Object.assign(L, { name, sub, theme, desc }); if (L.boss) L.boss = null; });
// boss names for the level list
const HW_BOSS_OF = { 1: 'Vexa, the Flaying Matron', 2: 'The Gorge-Mother', 4: 'The Siege-Strider', 5: 'Baron Malgrath', 7: 'Pyra, the Burning Matron', 8: 'Prophet Xul', 10: 'Gorvak the Ironjaw', 11: 'The Hymn-Engine', 13: 'Siege-Strider Mk. II', 14: 'The Matron Sisters', 16: 'The Echo of Xul', 17: 'The Hollow Colossus', 19: 'Skarn the Unbroken', 20: 'Mother Carrion', 22: 'The Siege Cathedral', 23: 'The Thousand-Maw', 29: 'The Hollow Crown' };
for (const k in HW_BOSS_OF) if (LEVELS[k]) LEVELS[k].boss = HW_BOSS_OF[k];
MODE_LEVELS.endless.theme = 'throne'; MODE_LEVELS.rush.theme = 'forge';
// rename every demon foe shown in level previews
const HW_FOE_NAMES = { swan: 'Ghoul', pigeon: 'Husk Trooper', rat: 'Gnawer', rats: 'Gnawers', servo: 'Wisp', brute: 'Bulwark', crow: 'Ashbat', duck: 'Bloatling', preacher: 'Hexpriest', zealot: 'Cinderling', bomber: 'Brander', flagellant: 'Flayer', banshee: 'Gloomsac', marksman: 'Hexeye', gargoyle: 'Gargoyle', bearer: 'Herald' };

const HW_BOSSES = {
  Krumb: ['The Gorge-Mother', 'A mountain of hungry flesh'], Abbess: ['Vexa, the Flaying Matron', 'She keeps the hooks sharp'], Walker: ['The Siege-Strider', 'A war-machine with a demon at the wheel'],
  BlackSwan: ['Baron Malgrath', 'Lord of the First Breach'], Ignatia: ['Pyra, the Burning Matron', 'Vexa’s sister, wreathed in fire'], Heron: ['Prophet Xul', 'He opened the station to Hell'],
  Warlord: ['Gorvak the Ironjaw', 'Warlord of the Foundry Deck'], Organ: ['The Hymn-Engine', 'A reactor that screams'], WalkerMk2: ['Siege-Strider Mk. II', 'Bigger. Angrier. More guns.'],
  Twins: ['The Matron Sisters', 'Vexa and Pyra, together again'], HeronShade: ['The Echo of Xul', 'A prophet that will not stay dead'], GodGander: ['The Hollow Colossus', 'A war-mask the size of a cathedral'],
  Skullhorn: ['Skarn the Unbroken', 'Gorvak’s elder brother'], CathedralEngine: ['The Siege Cathedral', 'A walking fortress of guns'], Corvina: ['Mother Carrion', 'Queen of the Rookery'],
  Hydra: ['The Thousand-Maw', 'It bursts from the floor of the Pit'], Threnody: ['The Hollow Crown', 'The demon at the bottom of everything'],
};
function hwRenameBoss(b) { const n = HW_BOSSES[b.constructor && b.constructor.name]; if (n) { b.name = n[0]; b.sub = n[1]; } if (b.subs) b.subs.forEach(hwRenameBoss); }
{ const sbb = scaleBossBox; scaleBossBox = function (b) { hwRenameBoss(b); return sbb(b); }; }

// ================= the story =================
PROLOGUE.length = 0; PROLOGUE.push(
  'Long ago, an Order of Wardens held the gates of Hell shut.',
  'They lost. One by one they fell, until only one was left, and the Order sealed him in a tomb beneath the world to wait.',
  'Now Hell has found a new way in. The Hollow Crown is tearing holes through time itself.',
  'A moon base in a forgotten age. A station adrift in the void. A modern city. The iron citadel where the Wardens were born.',
  'Every era is bleeding. The Lantern, last machine of the Order, lights the tomb.',
  'The Warden opens his eyes. He is not tired any more.',
);
EPILOGUE.length = 0; EPILOGUE.push(
  'The Hollow Crown shatters, and every rift it tore through time slams shut at once.',
  'The moon base goes dark. The station drifts, silent. The city burns down to embers, and then to rain.',
  'In the iron citadel, someone lights the first brazier in a thousand years.',
  'The Lantern asks the Warden where he will go now.',
  '“Wherever they get back in,” he says.',
  'The gate is sealed. For now.',
);
const HW_STORY = [
  { act: 0, lines: [['mallard', 'Warden. Wake up. Hell is in the old moon base, and it is spreading.'], ['anser', 'How long was I asleep?'], ['mallard', 'Long enough. Pick up a gun.']] },
  { lines: [['mallard', 'Vexa, the Flaying Matron, has made the toxin works her butcher’s shop.'], ['vox', 'FRESH MEAT ON THE HOOK.'], ['anser', 'Not today.']] },
  { lines: [['mallard', 'The base’s cold stores have turned. Something in there is still eating.'], ['anser', 'Then it can choke.']] },
  { lines: [['mallard', 'Other Wardens woke when you did. The demons caged them in the reactor. Free them.'], ['anser', 'No Warden gets left behind.']] },
  { lines: [['mallard', 'A demon has climbed into the base’s old war-strider. It guards the high bridge.'], ['vox', 'THE BARON KNOWS YOUR NAME, WARDEN.']] },
  { lines: [['mallard', 'Baron Malgrath. He holds the gate Hell came through in this age. Break him and the gate closes.'], ['anser', 'And then?'], ['mallard', 'Then the next era. The Crown is not done.']] },
  { act: 1, lines: [['mallard', 'The Baron died laughing. He said the Crown is already waiting further on, in the station Eresh.'], ['anser', 'A station?'], ['mallard', 'A research station in the void. Its crew tried to bottle Hell. Hell got out.']] },
  { lines: [['mallard', 'Pyra, Vexa’s sister, is burning the archives. The records of how they opened the door.'], ['vox', 'BURN IT. BURN IT ALL.']] },
  { lines: [['mallard', 'Prophet Xul. The station’s chief scientist, before. He opened the door on purpose.'], ['anser', 'Why?'], ['mallard', 'He thought something on the other side would make him a god.']] },
  { lines: [['mallard', 'Hydroponics is burning and the fire is spreading. Run, Warden.'], ['anser', 'Fire? What fire?'], ['mallard', 'RUN.']] },
  { lines: [['mallard', 'Gorvak the Ironjaw arms the legion from the foundry deck.'], ['vox', 'GORVAK CRUSH THE LITTLE WARDEN!']] },
  { lines: [['mallard', 'The reactor core has become something else. It screams Hell’s anthem across the whole station.'], ['anser', 'I never liked that song.']] },
  { act: 2, lines: [['mallard', 'The station is dark, but the rift is still open. It leads to a modern city, and the city is already burning.'], ['anser', 'Then I’ll go and put it out.'], ['mallard', 'Mark the demon captains in the port. Hunt them. No captains, no army.']] },
  { lines: [['mallard', 'They rebuilt the war-strider. Bigger. Angrier. It holds the frozen highway.'], ['vox', 'MARK TWO! MARK TWO!']] },
  { lines: [['mallard', 'The Matron Sisters, together again. The Crown raised them both.'], ['anser', 'Then I’ll put them both down. Again.']] },
  { lines: [['mallard', 'The subway tunnels are full of traps. Watch the blades, Warden. And the floor.'], ['anser', 'And the ceiling?'], ['mallard', 'Especially the ceiling.']] },
  { lines: [['heron', 'You killed me, Warden. I left an echo. Echoes do not die.'], ['anser', 'Echoes fade.']] },
  { lines: [['mallard', 'There. Over the crater. The Hollow Colossus. A war-mask the size of a cathedral, and nothing inside it.'], ['anser', 'Nothing?'], ['threnody', 'Nothing, little Warden. Like me. Come down and be filled.']] },
  { act: 3, lines: [['mallard', 'You heard it too. That was the Hollow Crown. It is waiting in the oldest age of all.'], ['anser', 'Our citadel.'], ['threnody', 'Come home, last Warden. Your brothers are waiting for you. Inside me.']] },
  { lines: [['mallard', 'Gorvak had a brother. He holds the Bridge of Bones and he does not break.'], ['vox', 'SKARN DOES NOT BREAK.']] },
  { lines: [['mallard', 'Mother Carrion keeps the Rookery. Her Ashbats see everything.'], ['corvina', 'My children are hungry, Warden. You will do.']] },
  { lines: [['mallard', 'The Choir of Ash screams so loudly it is tearing the citadel apart. Cut through them before the walls fall.'], ['anser', 'The walls are already falling.'], ['mallard', 'Then be quick.']] },
  { lines: [['mallard', 'A walking fortress of guns guards the road to the Pit. They call it the Siege Cathedral.'], ['vox', 'ALL GUNS. ALL FIRE.']] },
  { lines: [['mallard', 'The floor of the Abyss Gate is moving, Warden. Something beneath it is breathing.'], ['threnody', 'Meet my mouths, little Warden. I have a thousand.'], ['anser', 'Then I will need a lot of shells.']] },
  { act: 4, lines: [['mallard', 'The Thousand-Maw’s death split the Pit open. Every era is falling into it.'], ['anser', 'And the Crown?'], ['mallard', 'Awake. And afraid, for the first time. RUN.']] },
  { lines: [['mallard', 'The last Wardens are caged in the soul cells. Free every one.'], ['anser', 'Every one.']] },
  { lines: [['mallard', 'The Crown’s captains lead what is left of the legion. Hunt them through the halls.'], ['vox', 'THE CROWN RISES. THE CROWN RISES.']] },
  { lines: [['mallard', 'Hell defends its heart with blades and fire. There is no army left, Warden. Only the traps, and it.'], ['anser', 'Good. I was getting tired of demons.']] },
  { lines: [['mallard', 'Its last demons will throw everything at you. Survive. Get to the throne.'], ['threnody', 'Every demon in the Pit is screaming your name, Warden. It is a funeral song.']] },
  { lines: [['threnody', 'I wear your Order’s crown, Warden. I hollowed out every one of them to make it. Kneel, and be the last jewel.'], ['anser', 'The Wardens held the gate for a thousand years.'], ['anser', 'I am the one who closes it.'], ['threnody', 'THEN COME AND BE HOLLOW.']] },
];
LEVEL_STORY.length = 0; HW_STORY.forEach((s) => LEVEL_STORY.push(s));
Object.assign(BOSS_LINES, {
  krumb: 'I AM HUNGER.', abbess: 'Hold still, Warden. I flay quickly.', walker: 'TARGET ACQUIRED. FIRING.', blackswan: 'The Crown sends its regards.',
  ignatia: 'Every file, every Warden. Ash.', heron: 'I opened the door. Now watch me walk through it.', warlord: 'GORVAK CRUSH!', organ: '(a scream so loud it hurts to see)',
  walker2: 'MARK TWO. MORE GUNS.', twins: 'Two hooks. One hunger. No mercy.', shade: 'An echo of a prophet never dies.', godgander: '(it does not speak. it is hollow.)',
  skullhorn: 'My brother was weak. I do not break.', corvina: 'Feast, my children. Feast.', engine: 'ALL GUNS. ALL FIRE. ALL HAIL.', hydra: '(a thousand mouths draw breath at once)', threnody: 'I am the crown at the bottom of everything.',
});
Object.assign(SPEAKERS, {
  anser: { name: 'The Warden', col: '#ffb060' }, mallard: { name: 'The Lantern', col: '#9ad8ff' }, vox: { name: 'Legion Vox', col: '#ff6a5a' },
  threnody: { name: 'The Hollow Crown', col: '#ff8a5a' }, corvina: { name: 'Mother Carrion', col: '#b8ff9a' }, heron: { name: 'The Echo of Xul', col: '#9ad8ff' },
});
{ const bl = beginLevel; beginLevel = function (i) { bl(i); if (Game.brief) for (const pg of Game.brief.pages) if (pg.crawl) pg.title = 'HELLWARD'; }; }
{ const se = showEnding; showEnding = function () { se(); if (Game.brief) Game.brief.pages[0].title = 'The Gate Is Sealed'; }; }

// ================= dialogue busts =================
function bustWarden(ctx, t, talk) {
  const br = Math.sin(t * 1.6) * 2, IRON = ['#7a726c', '#4a4440', '#1c1816'];
  // the chained cape behind
  gfill(ctx, [[-170, 0], [-150, -150], [-110, -190], [110, -190], [150, -150], [170, 0]], ['#2a1412', '#140808', '#050202'], 0, -190, 0, 0, { seed: 5000, lw: 5 });
  bustPlate(ctx, 190, IRON, 5002);
  // breastplate with the ward-rune and bone rib plates
  gfill(ctx, [[-96, -160], [96, -160], [110, -90], [70, -20], [-70, -20], [-110, -90]], ['#8a827c', '#55504a', '#24201c'], 0, -160, 0, -20, { seed: 5003, lw: 4.5 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(ctx, [[s * 14, -130 + i * 26], [s * 70, -120 + i * 26], [s * 86, -100 + i * 26]], 7, '#e8dcc4', 5004 + i + s * 3, 0.3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -110, 50, 'rgba(255,120,40,0.5)'); ctx.restore();
  drawHeraldry(ctx, 0, -100, 1.3, '#ff8a3a', '#7a2a08');
  cracks(ctx, [[[-60, -80], [-44, -60], [-56, -40]], [[50, -140], [62, -120]]], t, 5010);
  // a shell belt
  line(ctx, [[-90, -40], [90, -46]], 12, '#2a1a10', 5011, 0.2);
  for (let i = 0; i < 9; i++) cel(ctx, [[-76 + i * 18, -52], [-68 + i * 18, -52], [-68 + i * 18, -34], [-76 + i * 18, -34]], '#c4342a', '#5a0a08', { seed: 5012 + i, lw: 1.6, j: 0.1 });
  // great horned pauldrons
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 150, -150 + br);
    gfill(ctx, [[-76, 30], [-70, -24], [-36, -58], [36, -58], [70, -24], [76, 30], [40, 46], [-40, 46]].map(([x, y]) => [x * s, y]), IRON, 0, -58, 0, 46, { seed: 5013 + s, smooth: true, lw: 5, rim: 'rgba(255,200,160,0.5)', rdx: -4, rdy: 4, rw: 6 });
    horn(ctx, s * 30, -50, 1.8, s > 0 ? -1.0 : -2.15, '#e8dcc4', '#7a6a50', 5015 + s);
    for (const x of [-46, 0, 46]) rivet(ctx, x, 30, 4);
    ctx.restore();
  }
  // gorget
  gfill(ctx, [[-60, -160], [-56, -230], [-20, -250], [52, -244], [74, -222], [76, -160]], IRON, -56, 0, 76, 0, { seed: 5018, lw: 4.5, rim: 'rgba(255,200,160,0.45)', rdx: -4, rw: 6 });
  for (let k = 0; k < 3; k++) line(ctx, [[-52, -184 - k * 20], [74, -180 - k * 20]], 3, '#1c1816', 5023 + k, 0.4);
  // the helm, big
  ctx.save(); ctx.translate(14, -300 + br); ctx.scale(7, 7); drawGooseHead(ctx, 0, 0, talk > 0.3, true); ctx.restore();
}
function bustLantern(ctx, t, talk) { // the Lantern: an iron lantern-machine with a flame for a face, hung on chains
  const bob = Math.sin(t * 1.4) * 8;
  for (const s of [-1, 1]) chainLine(ctx, s * 60, -470, s * 36, -330 + bob, 20, 5100 + s, '#6b6b73');
  ctx.save(); ctx.translate(0, -230 + bob);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 220, `rgba(120,200,255,${0.3 + talk * 0.2})`); ctx.restore();
  gfill(ctx, [[-70, -110], [70, -110], [96, -80], [96, 80], [70, 110], [-70, 110], [-96, 80], [-96, -80]], ['#6a6670', '#3a3640', '#121016'], 0, -110, 0, 110, { seed: 5110, lw: 6, rim: 'rgba(180,220,255,0.5)', rdx: -4, rw: 6 });
  cel(ctx, [[-60, -80], [60, -80], [60, 80], [-60, 80]], '#0a1018', '#04060a', { seed: 5111, lw: 4 });
  // the flame-face behind the glass
  const fl = 1 + Math.sin(t * 9) * 0.06 + talk * 0.12;
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) { const w = 46 - k * 9, h = (100 - k * 18) * fl; ctx.beginPath(); ctx.moveTo(-w, 60); ctx.quadraticCurveTo(-w, -h * 0.3, 0, -h + Math.sin(t * 7 + k) * 6); ctx.quadraticCurveTo(w, -h * 0.3, w, 60); ctx.closePath(); ctx.fillStyle = ['rgba(60,140,255,0.5)', 'rgba(110,190,255,0.6)', 'rgba(180,230,255,0.7)', 'rgba(255,255,255,0.8)'][k]; ctx.fill(); }
    ctx.restore(); }
  for (const x of [-18, 18]) { cel(ctx, ePts(x, -6, 9, 6 - talk * 2, 8), '#04060a', '#000', { seed: 5112 + x, smooth: true, lw: 2 }); }
  cel(ctx, ePts(0, 26, 14, 3 + talk * 10, 8), '#04060a', '#000', { seed: 5114, smooth: true, lw: 2 });
  for (const x of [-30, 0, 30]) line(ctx, [[x, -80], [x, 80]], 4, '#3a3640', 5115 + x, 0.1);
  for (const y of [-110, 110]) metal(ctx, [[-84, y - 10], [84, y - 10], [76, y + 10], [-76, y + 10]], 5118 + y, y - 10, y + 10, { cols: ['#8a8690', '#4a4650', '#16141a'] });
  drawHeraldry(ctx, 0, -140, 1.1, '#8a8690', '#3a3640');
  ctx.restore();
}
function bustVoxHW(ctx, t, talk) { // Legion Vox: a horned skull wired into a broken loudspeaker, screaming static
  ctx.save(); ctx.translate(0, -240 + Math.sin(t * 2) * 6);
  if (!ART.flash) { ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,80,60,0.3)' : 'rgba(255,255,255,0.15)'; ctx.fillRect(-160 + Math.random() * 40, -120 + i * 44, 320, 3); } ctx.restore(); }
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 110, -10); ctx.scale(s, 1); cel(ctx, [[0, -40], [60, -80], [60, 80], [0, 40]], '#4a4448', '#1a1618', { seed: 5130 + s, lw: 4 }); for (let k = 0; k < 4; k++) line(ctx, [[20 + k * 10, -40 - k * 8], [20 + k * 10, 40 + k * 8]], 2, INK, 5132 + k, 0); ctx.restore(); }
  demonHead(ctx, 4.2, 5140, { open: talk * 8, eye: '#ff3a1a' });
  for (let k = 0; k < 4; k++) line(ctx, [[-60 + k * 30, 120], [-50 + k * 30, 160], [-70 + k * 30, 220]], 4, '#2a2428', 5150 + k, 0.4);
  ctx.restore();
}
function bustCrown(ctx, t, talk) { // the Hollow Crown
  ctx.save(); ctx.translate(0, -200);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 260, 'rgba(255,80,30,0.28)'); ctx.restore();
  gfill(ctx, [[-200, 200], [-180, 60], [-90, 20], [90, 20], [180, 60], [200, 200]], ['#4a1a16', '#22080a', '#050101'], 0, 20, 0, 200, { seed: 5200, lw: 5 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(ctx, [[s * 10, 80 + i * 34], [s * 90, 90 + i * 34], [s * 120, 120 + i * 34]], 6, '#5a5458', 5201 + i + s * 3, 0.3);
  ctx.translate(0, -40);
  for (const s of [-1, 1]) horn(ctx, s * 70, -70, 5.4, s > 0 ? -0.9 : -2.25, '#e8dcc4', '#7a6a50', 5210 + s);
  gfill(ctx, [[-110, 50], [-120, -18], [-80, -94], [0, -108], [80, -94], [120, -18], [110, 50], [52, 96], [-52, 96]], ['#5a2a24', '#2a0e0c', '#0a0202'], 0, -108, 0, 96, { seed: 5212, smooth: true, lw: 6, rim: 'rgba(255,170,130,0.7)', rdx: -5 });
  const o = talk * 24;
  gfill(ctx, [[-70, 58], [70, 58], [60, 100 + o], [-60, 100 + o]], ['#3a1a14', '#1a0604', '#000'], 0, 58, 0, 100 + o, { seed: 5213, lw: 4 });
  for (let k = 0; k < 8; k++) shp(ctx, [[-60 + k * 16, 58], [-50 + k * 16, 58], [-55 + k * 16, 78]], '#efe6d2', { seed: 5214 + k, lw: 1.4, j: 0 });
  for (const ex of [-40, 40]) { cel(ctx, [[ex - 28, -30], [ex + 24, -36], [ex + 20, 4], [ex - 24, 2]], '#000', '#000', { seed: 5224 + ex, lw: 4 }); eyeGlow(ctx, ex, -16, 12, '#ff4a1a', '#fff0c0'); }
  line(ctx, [[-50, -90], [-24, -40], [-40, 6]], 4, 'rgba(255,170,90,0.7)', 5226, 0.2);
  ctx.save(); ctx.translate(0, -120);
  metal(ctx, [[-120, 10], [120, 10], [110, -16], [-110, -16]], 5230, -16, 10, { cols: ['#6a6468', '#3a3438', '#141012'] });
  for (let i = 0; i < 7; i++) { const x = -102 + i * 34, hh = 56 + (i === 3 ? 44 : i % 2 ? 8 : 26); shp(ctx, [[x - 12, -14], [x + 12, -14], [x, -14 - hh]], '#3a3438', { seed: 5231 + i, lw: 4, j: 0.1 }); if (i % 2 === 0) circ(ctx, x, -2, 7, '#ff3a1a', 2.4); }
  ctx.restore();
  ctx.restore();
}
function bustCarrion(ctx, t, talk) {
  ctx.save(); ctx.translate(0, -60);
  gfill(ctx, [[-180, 60], [-150, -110], [-80, -170], [80, -170], [150, -110], [180, 60]], ['#3a3a30', '#22221a', '#080806'], 0, -170, 0, 60, { seed: 5300, lw: 5, rim: 'rgba(200,255,170,0.3)' });
  ctx.translate(10, -260); ctx.scale(4, 4);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.2; shp(ctx, [[Math.cos(a - 0.1) * 40, Math.sin(a - 0.1) * 40 - 4], [Math.cos(a) * 58, Math.sin(a) * 58 - 4], [Math.cos(a + 0.1) * 40, Math.sin(a + 0.1) * 40 - 4]], '#2a2420', { seed: 5310 + i, lw: 1, j: 0.1 }); }
  if (!ART.flash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -4, 70, 'rgba(150,255,110,0.25)'); ctx.restore(); }
  gfill(ctx, [[-36, 26], [-36, -10], [-20, -40], [10, -42], [30, -24], [26, 14], [-4, 30]], ['#3a3a30', '#22221a', '#080806'], 0, -42, 0, 30, { seed: 5320, lw: 1.6 });
  gfill(ctx, [[-14, 12], [-16, -12], [-2, -28], [16, -26], [26, -10], [24, 10], [8, 18]], ['#efe6d2', '#c8b89a', '#5a4a30'], 0, -28, 0, 18, { seed: 5321, smooth: true, lw: 1.4 });
  for (const ex of [0, 16]) { cel(ctx, ePts(ex, -10, 5, 6, 8), '#0a0404', '#000', { seed: 5322 + ex, smooth: true, lw: 0.8 }); eyeGlow(ctx, ex, -10, 2.4, '#9aff6a', '#f0ffe0'); }
  const o = 2 + talk * 6;
  shp(ctx, [[-4, 10], [24, 8], [22, 14 + o], [-2, 16 + o]], '#0a0204', { seed: 5325, lw: 1 });
  for (let k = 0; k < 6; k++) shp(ctx, [[-2 + k * 4.4, 9], [0.5 + k * 4.4, 9], [-0.8 + k * 4.4, 16 + o * 0.8]], '#efe6d2', { seed: 5326 + k, lw: 0.3, j: 0 });
  ctx.restore();
}
function bustXul(ctx, t, talk) {
  ctx.save(); ctx.translate(0, -60); ctx.globalAlpha = 0.85 + Math.sin(t * 7) * 0.08;
  gfill(ctx, [[-180, 60], [-150, -120], [-80, -170], [80, -170], [150, -120], [180, 60]], ['#7aa8d8', '#3a5a9a', '#0a163a'], 0, -170, 0, 60, { seed: 5400, lw: 5, rim: 'rgba(200,230,255,0.5)' });
  ctx.translate(6, -270); ctx.scale(4.6, 4.6);
  gfill(ctx, [[-30, 26], [-34, -14], [-18, -44], [16, -46], [32, -16], [30, 24], [0, 34]], ['#7aa8d8', '#3a5a9a', '#0a163a'], 0, -46, 0, 34, { seed: 5401, smooth: true, lw: 1.4 });
  gfill(ctx, [[-16, 20], [-18, -10], [-6, -30], [10, -30], [20, -10], [20, 18], [2, 28]], ['#efe6d2', '#c8b89a', '#5a4a30'], 0, -30, 0, 28, { seed: 5402, smooth: true, lw: 1 });
  line(ctx, [[2, -30], [0, -8], [4, 10], [2, 28]], 1, INK, 5403, 0.2);
  for (const [ex, ey, er] of [[-6, -14, 3.6], [10, -16, 3.6], [-8, -2, 2.6], [12, -2, 2.6], [2, -22, 3], [-2, 6, 2.2], [8, 8, 2.2]]) { cel(ctx, ePts(ex, ey, er + 1.6, er + 1.2, 8), '#0a0404', '#000', { seed: 5404 + ex + ey, smooth: true, lw: 0.5 }); eyeGlow(ctx, ex, ey, er * 0.7, '#9ad8ff', '#ffffff'); }
  shp(ctx, [[-8, 16], [12, 16], [10, 20 + talk * 6], [-6, 20 + talk * 6]], '#1a0204', { seed: 5410, lw: 0.6 });
  for (const s of [-1, 1]) horn(ctx, s * 14, -36, 1.0, s > 0 ? -1.1 : -2.1, '#e8dcc4', '#7a6a50', 5411 + s);
  ctx.restore();
}
Object.assign(BUSTS, { anser: bustWarden, mallard: bustLantern, vox: bustVoxHW, threnody: bustCrown, corvina: bustCarrion, heron: bustXul });

// ================= era backgrounds =================
function hwRng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function wrapDraw(W, x, w, fn) { fn(x); if (x - w < 0) fn(x + W); if (x + w > W) fn(x - W); }
function poly(x, pts, fill, stroke, lw = 2) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); if (stroke) { x.lineWidth = lw; x.strokeStyle = stroke; x.stroke(); } }
function skyGrad(x, W, H, stops, bands = 0) {
  if (!bands) { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, W, H); return; }
  const tmp = mkCanvas(1, bands), tx = tmp.getContext('2d'), g = tx.createLinearGradient(0, 0, 0, bands); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); tx.fillStyle = g; tx.fillRect(0, 0, 1, bands);
  x.imageSmoothingEnabled = false; x.drawImage(tmp, 0, 0, W, H); x.imageSmoothingEnabled = true;
}
const ERA_BG = {
  retro() { // a moon base on a red rock, drawn in big chunky pixels
    const out = {}, R = hwRng(11), P = 6;
    const px = (x, fn) => { const s = mkCanvas(Math.ceil(x.canvas.width / P), Math.ceil(x.canvas.height / P)), sx = s.getContext('2d'); sx.scale(1 / P, 1 / P); fn(sx); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, s.width * P, s.height * P); x.imageSmoothingEnabled = true; };
    { const c = mkCanvas(1600, 900), x = c.getContext('2d'); skyGrad(x, 1600, 900, ['#1a0404', '#4a0a06', '#9a2a0a', '#e0601a', '#3a0a04'], 14);
      px(x, (s) => { s.fillStyle = '#ffd08a'; s.beginPath(); s.arc(1080, 300, 110, 0, TAU); s.fill(); s.fillStyle = '#e0904a'; for (const [a, b, r] of [[1040, 270, 22], [1120, 330, 16], [1060, 350, 10]]) { s.beginPath(); s.arc(a, b, r, 0, TAU); s.fill(); } for (let i = 0; i < 90; i++) { s.fillStyle = 'rgba(255,230,200,0.8)'; s.fillRect(R() * 1600, R() * 380, 6, 6); } });
      out.sky = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      px(x, (s) => { s.fillStyle = '#3a0a06'; s.beginPath(); s.moveTo(0, 900); let y = 640; for (let xx = 0; xx <= W; xx += 64) { y = clamp(y + (R() - 0.5) * 140, 520, 760); s.lineTo(xx, y); } s.lineTo(W, 640); s.lineTo(W, 900); s.fill(); });
      out.spires = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      px(x, (s) => {
        for (let i = 0; i < 9; i++) { const bx = i * 228 + R() * 60, bw = 120 + R() * 90, bh = 160 + R() * 200, top = 780 - bh;
          wrapDraw(W, bx, bw, (X) => { s.fillStyle = '#4a4440'; s.fillRect(X, top, bw, bh); s.fillStyle = '#2a2624'; s.fillRect(X, top, bw, 14); s.fillRect(X + bw - 16, top, 16, bh);
            for (let wy = top + 30; wy < 760; wy += 46) for (let wx = X + 14; wx < X + bw - 30; wx += 36) { s.fillStyle = R() < 0.6 ? '#ffb030' : '#1a1210'; s.fillRect(wx, wy, 18, 18); }
            if (R() < 0.5) { s.fillStyle = '#3a3430'; s.fillRect(X + bw / 2 - 4, top - 90, 8, 90); s.fillStyle = '#ff2a1a'; s.fillRect(X + bw / 2 - 8, top - 100, 16, 12); } }); }
        // the breach: a glowing arch at the centre of the base
        s.fillStyle = '#2a1410'; s.fillRect(900, 420, 260, 360); s.fillStyle = '#ff5a1a'; s.beginPath(); s.moveTo(940, 780); s.lineTo(940, 520); s.quadraticCurveTo(1030, 440, 1120, 520); s.lineTo(1120, 780); s.fill(); s.fillStyle = '#ffd060'; s.fillRect(990, 600, 80, 180);
      });
      out.cath = c; out.cathGlow = emissiveOf(c); }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      px(x, (s) => { for (let i = 0; i < 5; i++) { const bx = i * 410 + R() * 80; wrapDraw(W, bx, 60, (X) => { s.fillStyle = '#140806'; s.fillRect(X, 380, 36, 520); s.fillRect(X - 18, 380, 72, 24); for (let k = 0; k < 6; k++) { s.fillRect(X - 30, 430 + k * 70, 96, 8); } }); } });
      out.near = c; }
    return out;
  },
  void() { // a research station adrift in deep space, a red world below
    const out = {}, R = hwRng(21);
    { const c = mkCanvas(1600, 900), x = c.getContext('2d'); skyGrad(x, 1600, 900, ['#02030a', '#060a1a', '#0a1028', '#1a1030', '#06040a']);
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(220,230,255,${0.2 + R() * 0.8})`; const r = R() < 0.1 ? 2.4 : 1.2; x.fillRect(R() * 1600, R() * 900, r, r); }
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, 400, 260, 360, 'rgba(90,60,200,0.18)'); glow(x, 560, 220, 220, 'rgba(60,140,255,0.12)'); x.restore();
      const g = x.createRadialGradient(1180, 980, 200, 1180, 980, 520); g.addColorStop(0, '#9a2a14'); g.addColorStop(0.7, '#5a1208'); g.addColorStop(1, '#1a0402'); x.fillStyle = g; x.beginPath(); x.arc(1180, 980, 520, 0, TAU); x.fill();
      x.save(); x.globalCompositeOperation = 'lighter'; x.beginPath(); x.arc(1180, 980, 530, 0, TAU); x.lineWidth = 16; x.strokeStyle = 'rgba(255,120,60,0.35)'; x.stroke(); x.restore();
      out.sky = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // the station's long trusses and towers
      x.fillStyle = '#0c0e16'; x.fillRect(0, 610, W, 30); for (let xx = 0; xx < W; xx += 40) { x.strokeStyle = '#0c0e16'; x.lineWidth = 4; x.beginPath(); x.moveTo(xx, 610); x.lineTo(xx + 40, 640); x.stroke(); }
      for (let i = 0; i < 7; i++) { const bx = i * 300 + R() * 80, h = 140 + R() * 220, w = 50 + R() * 60; wrapDraw(W, bx, w, (X) => { poly(x, [[X, 900], [X, 640 - h], [X + w * 0.3, 620 - h], [X + w, 640 - h], [X + w, 900]], '#10131e'); for (let k = 0; k < 5; k++) { x.fillStyle = R() < 0.5 ? '#ff3a2a' : '#6ac0ff'; x.fillRect(X + 8 + R() * (w - 16), 660 - h + R() * h, 4, 4); } }); }
      out.spires = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // bulkheads with porthole bays, pipes and alarm lights
      for (let i = 0; i < 8; i++) { const bx = i * 256; x.fillStyle = i % 2 ? '#1a1e2a' : '#161a24'; x.fillRect(bx, 300, 256, 600);
        x.fillStyle = '#0a0c12'; x.fillRect(bx, 300, 10, 600);
        poly(x, [[bx + 40, 420], [bx + 216, 420], [bx + 236, 470], [bx + 236, 620], [bx + 20, 620], [bx + 20, 470]], '#05060a', '#2a3040', 6);
        x.save(); x.beginPath(); x.rect(bx + 22, 422, 212, 196); x.clip(); for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(220,230,255,${0.3 + R() * 0.6})`; x.fillRect(bx + 22 + R() * 212, 422 + R() * 196, 1.6, 1.6); } x.restore();
        for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#e0b020' : '#141414'; poly(x, [[bx + k * 44, 700], [bx + k * 44 + 44, 700], [bx + k * 44 + 22, 740], [bx + k * 44 - 22, 740]], x.fillStyle); }
        x.fillStyle = '#ff2a1a'; x.fillRect(bx + 118, 330, 20, 12); }
      for (const y of [360, 380, 660]) { x.fillStyle = '#2a3040'; x.fillRect(0, y, W, 9); x.fillStyle = 'rgba(160,190,230,0.25)'; x.fillRect(0, y, W, 2); }
      out.cath = c; out.cathGlow = emissiveOf(c); }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      for (let i = 0; i < 4; i++) { const bx = i * 512 + 120; x.fillStyle = '#05060a'; x.fillRect(bx, 100, 48, 800); x.fillRect(bx - 20, 300, 88, 20); x.strokeStyle = '#05060a'; x.lineWidth = 10; x.beginPath(); x.moveTo(bx + 48, 320); x.lineTo(bx + 180, 900); x.stroke(); }
      out.near = c; }
    return out;
  },
  modern() { // a burning modern city under a torn red sky
    const out = {}, R = hwRng(31);
    { const c = mkCanvas(1600, 900), x = c.getContext('2d'); skyGrad(x, 1600, 900, ['#1a0402', '#4a0c04', '#a8320c', '#ff8a2a', '#5a1406']);
      x.save(); x.translate(1000, 230); for (let k = 0; k < 7; k++) { x.rotate(0.5); x.beginPath(); x.ellipse(0, 0, 260 - k * 30, 70 - k * 8, 0, 0, TAU); x.lineWidth = 10; x.strokeStyle = `rgba(${40 + k * 20},0,0,0.5)`; x.stroke(); } x.restore();
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, 1000, 230, 300, 'rgba(255,140,50,0.35)'); glow(x, 1000, 230, 90, 'rgba(255,230,160,0.6)'); x.restore();
      for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(20,6,4,${0.2 + R() * 0.3})`; x.beginPath(); x.ellipse(R() * 1600, 80 + R() * 300, 200 + R() * 200, 30 + R() * 40, 0, 0, TAU); x.fill(); }
      out.sky = c; }
    const skyline = (x, W, base, hmin, hmax, col, n, win) => { for (let i = 0; i < n; i++) { const bx = (i / n) * W + R() * 40, w = 60 + R() * 90, h = hmin + R() * (hmax - hmin), broken = R() < 0.4;
      wrapDraw(W, bx, w, (X) => { const top = base - h; poly(x, broken ? [[X, 900], [X, top + 20], [X + w * 0.4, top], [X + w * 0.6, top + 30], [X + w, top + 10], [X + w, 900]] : [[X, 900], [X, top], [X + w, top], [X + w, 900]], col);
        if (win) for (let wy = top + 20; wy < base; wy += 22) for (let wx = X + 8; wx < X + w - 10; wx += 16) if (R() < 0.35) { x.fillStyle = R() < 0.7 ? 'rgba(255,140,40,0.9)' : 'rgba(255,220,120,0.9)'; x.fillRect(wx, wy, 7, 10); } }); } };
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); skyline(x, W, 760, 160, 380, '#2a0c08', 16, false); x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) glow(x, R() * W, 700, 160, 'rgba(255,90,30,0.25)'); x.restore(); out.spires = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); skyline(x, W, 800, 200, 460, '#160806', 11, true);
      for (let i = 0; i < 5; i++) { const bx = R() * W; x.strokeStyle = '#3a0a0a'; x.lineWidth = 14; x.beginPath(); x.moveTo(bx, 900); x.bezierCurveTo(bx + 60, 700, bx - 80, 600, bx + 30, 420); x.stroke(); x.strokeStyle = 'rgba(255,90,40,0.5)'; x.lineWidth = 3; x.stroke(); }
      out.cath = c; out.cathGlow = emissiveOf(c); }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      for (let i = 0; i < 4; i++) { const bx = i * 520 + R() * 100; x.fillStyle = '#0a0404'; poly(x, [[bx, 900], [bx + 10, 420], [bx + 40, 400], [bx + 50, 900]], '#0a0404'); for (let k = 0; k < 4; k++) { x.strokeStyle = '#0a0404'; x.lineWidth = 4; x.beginPath(); x.moveTo(bx + 30, 430 + k * 30); x.lineTo(bx + 90 + k * 10, 380 + k * 40); x.stroke(); } }
      out.near = c; }
    return out;
  },
  iron() { // the Wardens' iron citadel under a storm
    const out = {}, R = hwRng(41);
    { const c = mkCanvas(1600, 900), x = c.getContext('2d'); skyGrad(x, 1600, 900, ['#06060a', '#141626', '#2a2a3a', '#5a4a4a', '#1a1214']);
      for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(8,8,14,${0.3 + R() * 0.4})`; x.beginPath(); x.ellipse(R() * 1600, 60 + R() * 360, 180 + R() * 220, 40 + R() * 50, 0, 0, TAU); x.fill(); }
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, 1040, 260, 240, 'rgba(200,210,255,0.14)'); x.beginPath(); let lx = 1180, ly = 60; x.moveTo(lx, ly); for (let k = 0; k < 9; k++) { lx += (R() - 0.5) * 80; ly += 40; x.lineTo(lx, ly); } x.lineWidth = 3; x.strokeStyle = 'rgba(220,230,255,0.8)'; x.stroke(); x.restore();
      out.sky = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // castle silhouettes with spired towers
      for (let i = 0; i < 6; i++) { const bx = i * 340 + R() * 80, w = 160 + R() * 120, h = 160 + R() * 160; wrapDraw(W, bx, w + 60, (X) => { x.fillStyle = '#100c14'; x.fillRect(X, 760 - h, w, h + 200); for (let k = 0; k < w; k += 24) x.fillRect(X + k, 744 - h, 14, 18);
        for (const tx of [X - 10, X + w - 30]) { const th = h + 80 + R() * 120; x.fillRect(tx, 760 - th, 40, th); poly(x, [[tx - 6, 760 - th], [tx + 20, 700 - th - R() * 60], [tx + 46, 760 - th]], '#100c14'); x.fillStyle = 'rgba(255,170,80,0.7)'; x.fillRect(tx + 16, 790 - th, 7, 12); x.fillStyle = '#100c14'; } }); }
      out.spires = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // the inner wall: arches, braziers, hanging cages, a colossal ribcage
      x.fillStyle = '#1e1a1e'; x.fillRect(0, 330, W, 570);
      for (let i = 0; i < 8; i++) { const ax = i * 256 + 128; x.fillStyle = '#0c0a0c'; x.beginPath(); x.moveTo(ax - 80, 900); x.lineTo(ax - 80, 520); x.quadraticCurveTo(ax, 400, ax + 80, 520); x.lineTo(ax + 80, 900); x.fill();
        x.fillStyle = '#2a2428'; x.fillRect(ax + 100, 330, 56, 570); x.fillStyle = '#3a3238'; for (let k = 0; k < 10; k++) x.fillRect(ax + 100, 340 + k * 56, 56, 4);
        x.fillStyle = '#ff9a3a'; x.beginPath(); x.moveTo(ax + 116, 560); x.quadraticCurveTo(ax + 128, 520, ax + 140, 560); x.fill(); x.fillStyle = '#3a3238'; x.fillRect(ax + 112, 560, 32, 14); }
      for (let k = 0; k < 7; k++) { x.strokeStyle = '#d8ccb4'; x.lineWidth = 10; x.beginPath(); x.moveTo(980, 380 + k * 40); x.quadraticCurveTo(1080, 360 + k * 46, 1120, 420 + k * 48); x.stroke(); x.beginPath(); x.moveTo(980, 380 + k * 40); x.quadraticCurveTo(880, 360 + k * 46, 840, 420 + k * 48); x.stroke(); }
      x.fillStyle = '#d8ccb4'; x.fillRect(972, 360, 16, 340);
      for (let i = 0; i < 4; i++) { const cx = 300 + i * 480; x.strokeStyle = '#0a080a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 330); x.lineTo(cx, 430); x.stroke(); x.strokeRect(cx - 22, 430, 44, 64); for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(cx - 22 + k * 11, 430); x.lineTo(cx - 22 + k * 11, 494); x.stroke(); } }
      out.cath = c; out.cathGlow = emissiveOf(c); }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      for (let i = 0; i < 4; i++) { const bx = i * 512 + 60; x.fillStyle = '#060406'; x.fillRect(bx, 200, 70, 700); x.fillRect(bx - 14, 200, 98, 30); for (let k = 0; k < 8; k++) { x.beginPath(); x.ellipse(bx + 90 + (k % 2) * 4, 260 + k * 22, 6, 10, 0, 0, TAU); x.lineWidth = 5; x.strokeStyle = '#060406'; x.stroke(); } }
      out.near = c; }
    return out;
  },
  throne() { // the end of all eras: a black sun over floating ruins of every age
    const out = {}, R = hwRng(51);
    { const c = mkCanvas(1600, 900), x = c.getContext('2d'); skyGrad(x, 1600, 900, ['#0a0000', '#2a0204', '#6a0a08', '#b02a10', '#200202']);
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, 1010, 290, 360, 'rgba(255,80,30,0.45)'); x.restore();
      x.beginPath(); x.arc(1010, 290, 120, 0, TAU); x.fillStyle = '#000'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#ffb060'; x.stroke();
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; x.beginPath(); x.moveTo(1010 + Math.cos(a) * 130, 290 + Math.sin(a) * 130); x.lineTo(1010 + Math.cos(a) * (170 + (i % 3) * 30), 290 + Math.sin(a) * (170 + (i % 3) * 30)); x.lineWidth = 4; x.strokeStyle = 'rgba(255,140,60,0.6)'; x.stroke(); }
      out.sky = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // floating islands, each carrying a ruin from a different era
      for (let i = 0; i < 7; i++) { const bx = i * 290 + R() * 60, by = 440 + R() * 200, w = 120 + R() * 120; wrapDraw(W, bx, w, (X) => { poly(x, [[X, by], [X + w, by], [X + w * 0.7, by + 60], [X + w * 0.5, by + 120 + R() * 40], [X + w * 0.3, by + 50]], '#1a0606');
        const k = i % 4; x.fillStyle = '#1a0606'; if (k === 0) x.fillRect(X + 20, by - 60, w * 0.4, 60); else if (k === 1) { x.fillRect(X + w * 0.4, by - 120, 14, 120); x.fillRect(X + w * 0.2, by - 50, w * 0.6, 10); } else if (k === 2) { x.fillRect(X + 10, by - 90, 30, 90); x.fillRect(X + 50, by - 140, 26, 140); } else { x.fillRect(X + w * 0.3, by - 80, w * 0.4, 80); poly(x, [[X + w * 0.3 - 6, by - 80], [X + w * 0.5, by - 140], [X + w * 0.7 + 6, by - 80]], '#1a0606'); } }); }
      out.spires = c; }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d'); // spines of bone and the silhouette of the throne
      for (let i = 0; i < 18; i++) { const bx = R() * W, h = 160 + R() * 320; wrapDraw(W, bx, 40, (X) => { poly(x, [[X - 22, 900], [X + (R() - 0.5) * 40, 800 - h], [X + 22, 900]], '#2a1410', 'rgba(255,170,120,0.25)', 2); }); }
      poly(x, [[900, 900], [900, 520], [940, 420], [980, 520], [1060, 520], [1100, 420], [1140, 520], [1140, 900]], '#0a0202');
      x.fillStyle = '#ff4a1a'; x.fillRect(1010, 560, 20, 30);
      out.cath = c; out.cathGlow = emissiveOf(c); }
    { const W = 2048, c = mkCanvas(W, 900), x = c.getContext('2d');
      for (let i = 0; i < 6; i++) { const bx = i * 340 + R() * 60; poly(x, [[bx - 40, 900], [bx - 10, 360 + R() * 100], [bx + 4, 330], [bx + 40, 900]], '#050101'); }
      out.near = c; }
    return out;
  },
};
const ERA_BG_CACHE = {};
setBackgrounds = function (key) {
  const e = ERAS[eraNow()] || ERAS[0];
  if (!ERA_BG_CACHE[e.key]) { const o = ERA_BG[e.key](); o.grain = BG_CACHE.grain || (BG_CACHE.grain = buildBackgrounds('cathedral').grain); ERA_BG_CACHE[e.key] = o; }
  BG = ERA_BG_CACHE[e.key];
};

// ================= era post effects =================
const ERA_FX = { tmp: null };
{
  const pf = postFx;
  postFx = function () {
    pf();
    if (Game.state === 'title') return;
    const era = eraOf(Game.level), lo = lowFx();
    if (era === 0 && !lo) { // the retro age: chunky pixels
      const k = 3, w = Math.ceil(VW / k), h = Math.ceil(VH / k);
      let c = ERA_FX.tmp; if (!c || c.width !== w) { c = ERA_FX.tmp = mkCanvas(w, h); c.g = c.getContext('2d'); }
      c.g.imageSmoothingEnabled = true; c.g.drawImage(canvas, OX, OY, VW * S, VH * S, 0, 0, w, h);
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, VW, VH); ctx.restore();
    } else if (era === 1) { // the void age: cold light and faint scanlines
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(60,120,220,0.35)'; ctx.fillRect(0, 0, VW, VH); ctx.restore();
      if (!lo) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < VH; y += 4) ctx.fillRect(0, y, VW, 1.5); }
    } else if (era === 2 && !lo) { // the modern age: hot bloom from below
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, VH, 0, VH * 0.4); g.addColorStop(0, 'rgba(255,110,40,0.16)'); g.addColorStop(1, 'rgba(255,110,40,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); ctx.restore();
    } else if (era === 3) { // the iron age: old, cold, desaturated
      ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,0.35)'; ctx.fillRect(0, 0, VW, VH); ctx.restore();
    } else if (era === 4 && !lo) { // the end of all eras: a pulsing red edge
      const a = 0.18 + Math.sin(G.time * 2) * 0.06, v = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.4, VW / 2, VH / 2, VH);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(120,0,0,${a})`); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
    }
  };
}
document.title = 'HELLWARD';

// ================= boss-fight resupply =================
// A boss arena has no small demons to drop ammo, so the Order airdrops crates while a boss lives and the Warden runs low.
{
  const up = updatePlay;
  updatePlay = function (dt) {
    up(dt);
    const p = G.player, b = G.boss;
    if (!p || p.dead || !b || b.dead || !(b.alive ? b.alive() : true) || !G.camLock) return;
    G._resupT = (G._resupT === undefined ? 6 : G._resupT) - dt;
    if (G._resupT > 0) return;
    G._resupT = 8;
    const low = p.owned().some((w) => { const a = ammoOf(w); return a && p.ammo[a[0]] < AMMO[a[0]].max * 0.25; });
    if (!low || G.pickups.filter((k) => k.kind === 'ammo').length >= 3) return;
    const x = clamp(p.cx + rand(-220, 220), (G.camLock.x0 || 0) * 1 + 80, (G.camLock.x1 || World.W * TS) - 80);
    const k = new Pickup(Number.isFinite(x) ? x : p.cx, 4 * TS, 'ammo'); G.pickups.push(k);
    G.text(k.x, 5 * TS, 'SUPPLY DROP', '#9ad8ff', 22, { max: 1.2 });
  };
}
