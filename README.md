# TOTALLY LEGAL RACING SIMULATOR

A 3D party racer where the players build the track, and everyone has a co-driver with a gun. Race across floating islands to the finish line. If you make it, you pick a card and build something into the course: a buzz saw, a car cannon, a plank bridge to skip a corner, a lava splash, an auto turret. Then everyone races again. Your crew are wobbly little people who lean out of the window to shoot, and go flying when you get wrecked. Win coins, spend them in the garage on new cars, weapons and hats. You can play solo against AI or online with friends.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## Online

Press **ONLINE** on the menu. One player presses **HOST A ROOM** and gets a 4-letter code. Friends type the code and press **JOIN**. The host picks the track and the points to win, then presses **START RACE**. Up to 4 players can join, and empty seats get AI drivers. If someone leaves mid-game, a bot takes over their car. Everyone brings their own car, loadout and hat from their garage.

Players connect through a free public message server over a secure websocket (MQTT: HiveMQ, EMQX or Mosquitto, whichever answers), so it works across different home networks and on GitHub Pages with no server of your own. If none of those can be reached, it falls back to direct browser-to-browser connections (PeerJS). The host's browser runs the game. Each player drives their own car and shares its position about 15 times a second. Each machine only damages its own cars, so a hit on a friend's car is sent to their machine. Keep the host's tab in front, because browsers slow down background tabs.

For testing on one computer without internet, add `?net=local` to the address and open two tabs.

## How a round works

1. **Race.** 4 cars race along a long track with hills, banked corners, jumps and rides. You get 100 seconds. **Round 1 is a clean run** with nothing placed on the track (but everyone is armed).
2. **Draft.** Everyone who reached the finish picks from a shared hand of **6 cards**, fastest first. Once a card is taken, nobody else can have it. Rare cards are marked.
3. **Build.** Everyone who picked places their piece at the same time, within 20 seconds. Pieces go **anywhere**, at **any angle**. R / Q / E turn them 15° at a time. A **blue** outline means the piece can go there. A **red** outline means it can't, and a note says why. Ramps, the Mega Ramp, the Plank Bridge and the Car Cannon can **hang off the edge**: only their back end needs to be on the road, so you can point them across a corner, or from one lane to another.
4. Race again on the new track.

If nobody finishes a race, everyone picks next round.

## Weapons

Every car carries three things, picked in the garage before the match. **They're locked in for the whole match.**

| Slot | Key | Options |
|---|---|---|
| Tyres & body | Q (or automatic) | 📍 Spike Tyres (pop tyres when you hit someone, better grip on ice) · 🛡️ Armour Plating (40% less damage, knocked about less) · 🐏 Ram Bar (nose-first hits launch cars) · 🦘 Jump Jacks (Q to hop: jump traps or hop the rail to skip a corner) |
| Heavy | E | 💥 Knockback Cannon (roof turret, its shell blasts cars along its path; hold C to fire behind) · 💣 Bomb Trail (three mines) · 🌫️ Smoke Screen · 📌 Spike Drop |
| Co-driver gun | hold Space | 🔫 Minigun (overheats) · 🎨 Paintball Gun (splats their screen) · 🪝 Harpoon (yank yourself towards the car ahead) · 🎺 Blunderbuss (short range, huge kick) |

The co-driver aims at the nearest car in front of you, or behind you while you hold C. Your loadout is bolted onto the car where everyone can see it.

## Damage and lasting effects

Cars have health now. Most traps hurt you instead of killing you outright, and what they do sticks:

- **Popped tyres** (Spike Trap, Tyre Shredder, Spike Drop, Spike Tyres): that corner sits low on its rim, throws sparks and has half the grip, for the rest of the race.
- **Fire** (Lava, TNT, lava edges): you keep burning for a few seconds after you get out.
- **Coated tyres**: mud, ice, glue and sand stay on your tyres for a couple of seconds after you leave a splash.
- **Dazed**: big hits, paint and smoke make the steering wobble.
- **Bits fall off**: bumpers and panels fly off as you take damage, then you start smoking, then you catch fire. At zero health you're wrecked and your crew goes flying.

The Crusher, Pits and falling off still kill you outright.

## Scoring and coins

- Finishing: **+2** points. Finishing first: **+1**. Being the only one to finish: **+1**.
- If **everyone** finishes, it was too easy and nobody scores.
- First to the target (5, 10 or 15 points) wins.

Coins are saved in your browser. You get them for finishing (more for a better place), for wrecking other cars, for damage you deal, and for winning the match. Spend them in the **GARAGE**.

## The garage

- **Cars** (each one trades something off):
  - **Sport**: the all-rounder.
  - **Muscle**: fast but loose.
  - **Buggy**: light and grippy but fragile.
  - **Van**: slow but tough.
  - **Monster Truck** (350): huge wheels, the heaviest.
  - **Formula** (450): the fastest, but made of paper.
  - **Ice Cream Van** (250): a tank that plays a tune when you press H.
- **Weapons**: the options in each of the three slots above.
- **Look**: paint (or your team colour, or gold), skin tone and a hat for your driver: helmet, cap, party hat, traffic cone, top hat, cowboy hat, chef hat, viking helmet or a crown.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get big floaty air off jumps (with air control), can roll over and knock each other around. Heavier cars shove lighter ones. **There are no resets.** If you're upside down or on your side for 5 seconds, you're out. Steer left and right to rock the car back onto its wheels.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer (in the air: spin; flipped: rock back over) |
| Shift | Handbrake drift |
| Space (hold) | Co-driver shoots |
| E | Heavy weapon |
| Q | Jump Jacks |
| C (hold) | Look back (and aim behind) |
| H | Horn |
| V | Switch camera: chase / far / bonnet |
| M | Rear-view mirror on/off |
| Esc | Back to menu |

**Gamepad:** left stick steers, RT/A accelerate, LT/B brake, X handbrake, RB shoot, LB heavy weapon, d-pad up hop, Y look back.

**Building:** use the mouse to aim, click to place, **R** / right-click / **Q** / **E** to turn, **W A S D** to move the camera and scroll to zoom.

## Cards

| Deadly | Knock-back | Surfaces & blocks | Helpful & shortcuts |
|---|---|---|---|
| ⚙️ Buzz Saw | ⛓️ Wrecking Ball | 🟤 Mud Splash (slippy) | ⏩ Boost Pad |
| 🔺 Spike Trap (pops tyres) | 🌬️ Windmill | 🏜️ Sand Splash (slow) | 📐 Ramp (can hang off the edge) |
| 📌 Tyre Shredder | 💨 Wind Fan | 🧊 Ice Splash (super slippy but fast) | 🛫 Mega Ramp |
| 🔨 Crusher | 🔵 Bumper | 🍯 Glue Puddle (sticky) | 🌉 Plank Bridge (lay it across a gap) |
| 🎯 Cannon | 🧲 Big Magnet (drags cars in) | 🧱 Block / Long Wall | 🚀 Car Cannon (fires you across the map) |
| 🔫 Auto Turret | | | 🦘 Spring Pad |
| 🌋 Lava Splash (sets you on fire) | | | 💣 Bomb (rare, clears pieces) |
| 🕳️ Pit (rare) · 🧨 TNT (rare) | | | |

## Keeping it fair

- Traps can't be placed right next to other traps.
- Nothing can be built near the start, the finish or the jumps, or on the spinning tube, the log rollers, the icy bobsleds, turntables or pistons.
- Blocks, walls, bumpers, cannons, turrets, magnets and pits can't close off the only way through.
- There can be at most 22 pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.
- The deadliest cards (Pit, TNT, Bomb) are rare.

## Tracks

The tracks start empty: no obstacles until players build them. Each one has its own look and features built into the road (not every track has every feature):

- **Spinning tube**: the floor twists side to side, most in the middle and not at all at the ends. The tube wall is solid.
- **Log roller**: a giant spinning drum you drive along the top of.
- **Icy bobsled**: a long, deep U-shaped halfpipe with solid slalom poles.
- **Turntable**: a giant spinning disc across the road that drags you round.
- **Pistons**: a grid of floor blocks that pop up and down under you.
- **Conveyor belts**: strips that shove you sideways, alternating left and right.
- **Pinball bumpers**: a field of bumpers bolted into the road.
- **Lava edges**: the verges are lava. Touch them and you burn.
- **Crosswind**: gusts blow you sideways, with windsocks to warn you.
- **Wall-ride banks** and **cliff drops**.

The tracks:

- **Skyway** (sunny sky islands): a log roller, a wall ride, the spinning tube, a long icy bobsled and three jumps
- **Twin Peaks** (alpine): two huge climbs, a log roller, an icy bobsled, the spinning tube, a wall ride and a drop
- **The Big Drop**: starts 120 m up, with three cliff drops (one about 30 m), an icy bobsled, a log roller and the spinning tube
- **Ice Caves** (snow): three icy bobsled runs, the spinning tube and a log roller
- **Canyon Rush** (desert at sunset, with cacti and mesas): a narrow bridge, a log roller, a wall ride, the spinning tube, an icy bobsled and a drop
- **Hairpin Heights** (mountains): switchbacks down a mountain, with the lanes running side by side. Bridge, ramp or launch across to skip a hairpin. Pistons, a turntable, belts and crosswind.
- **Pinball Palace** (neon night): bumper fields, two turntables, conveyor belts and the spinning tube
- **Lava Foundry** (volcanoes): lava edges, two piston fields, belts, a log roller, the spinning tube and a drop
- **Windy Bridges** (sunset): thin bridges in a gale, a turntable, an icy bobsled and a wall ride

Every track has a grandstand of wobbly fans and bunting at the start. There are no barriers past the finish line, so finishers fly straight off the end.

## Files

- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: the nine tracks and their themes; turns a curved centre line into a smooth banked road with jumps, drops and all the built-in rides
- `js/pieces.js`: cards, free placement rules (including pieces that hang off the edge), hazards and knock-back pieces, terrain meshes, decor, drawing
- `js/cars.js`: rigid-body car physics with stats, popped tyres, collisions, AI driver, the seven car models and their bolted-on loadouts
- `js/people.js`: the wobbly drivers and co-drivers, hats, and crews thrown out of wrecks
- `js/weapons.js`: loadouts, guns, shells, mines, smoke, spike strips, damage and lasting effects, AI trigger fingers
- `js/shop.js`: the garage, coins and saving
- `js/net.js`: online rooms (MQTT message server by default, PeerJS with `?net=peer`, BroadcastChannel with `?net=local`)
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, online lobby and sync, cameras, HUD, effects, input

**Updates:** every file loads with a build number (`window.BUILD` in `index.html`, matched by `version.json`), and the menu checks `version.json` and reloads itself when a newer build is online. Nobody has to hard-refresh, and online play refuses to mix different versions. When you change the game, bump the build in both places.

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
