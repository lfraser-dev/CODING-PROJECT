# TOTALLY LEGAL RACING SIMULATOR

A 3D party racer where the players build the track, and your co-driver has a gun. Race across floating islands to the finish line. If you make it, you pick a trap card and build it into the course (a buzz saw, a car cannon, a plank bridge to skip a corner) and then grab a weapon: a pistol, a sniper rifle, an RPG. Then everyone races again. Your crew are wobbly little people: the co-driver leans out of the window to shoot, and they both go flying when you get wrecked. Win coins and spend them in the garage on new cars, paint and hats. You can play solo against AI or online with friends.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## Online

Press **ONLINE** on the menu. One player presses **HOST A ROOM** and gets a 4-letter code. Friends type the code and press **JOIN**. The host picks the track and the points to win, then presses **START RACE**. Up to 4 players can join, and empty seats get AI drivers. If someone leaves mid-game, a bot takes over their car. Everyone brings their own car, paint and hat from their garage.

Players connect through a free public message server over a secure websocket (MQTT: HiveMQ, EMQX or Mosquitto, whichever answers), so it works across different home networks and on GitHub Pages with no server of your own. If none of those can be reached, it falls back to direct browser-to-browser connections (PeerJS). The host's browser runs the game. Each player drives their own car and shares its position about 15 times a second. Each machine only damages its own cars, so a hit on a friend's car is sent to their machine. Keep the host's tab in front, because browsers slow down background tabs.

For testing on one computer without internet, add `?net=local` to the address and open two tabs.

## How a round works

1. **Race.** 4 cars race along a long track with hills, banked corners, jumps and rides. You get 100 seconds. **Round 1 is a clean run** with nothing placed on the track (but everyone is armed).
2. **Draft.** Everyone who reached the finish picks, fastest first: one of **6 trap cards**, then one of **3 weapon cards** underneath (while any are left). Once a card is taken, nobody else can have it. Rare cards are marked. If you've still got bullets in your gun you can keep it instead.
3. **Build.** Everyone who picked places their piece at the same time, within 20 seconds. Pieces go **anywhere**, at **any angle**. R / Q / E turn them 15° at a time. A **blue** outline means the piece can go there. A **red** outline means it can't, and a note says why. Ramps, the Mega Ramp, the Plank Bridge and the Car Cannon can **hang off the edge**: only their back end needs to be on the road, so you can point them across a corner, or from one lane to another.
4. Race again on the new track.

If nobody finishes a race, everyone picks next round.

## Weapons

Weapons come from the draft, not the shop. You keep yours until the mag is empty, across rounds.

| Gun | Shots | What it does |
|---|---|---|
| Pistol | 6 | Hit a tyre to pop it, hit the driver to knock them out (they stop driving for a moment) |
| Sniper Rifle | 3 | Dead accurate and long range. Tyre: popped. Driver: out cold for 3 seconds |
| Shotgun | 4 | Close range spray that shoves cars about |
| Grenade Launcher | 4 | Lobs bouncing grenades that go off a second later |
| RPG | 2 | A rocket with a huge blast that sends cars flying |
| Harpoon Gun | 3 | Hooks a car: they get dragged back, you get pulled forward |

**Hold Space or right-click** and your co-driver leans out of the window holding the gun. A white icon of the gun appears next to him, with one white bullet curving round it for each round left in the mag. Aim with the mouse and **click to fire**. Against the AI, aiming puts the game in **bullet time**. Online it stays real time. **F** fires a quick shot straight at the nearest car in front, without aiming.

Shots hit what they hit: tyres pop, a hit on the driver knocks them out, a hit on the co-driver stops them shooting for a few seconds, and anything else just does damage.

## Damage and lasting effects

Cars have health now. Most traps hurt you instead of killing you outright, and what they do sticks:

- **Popped tyres** (Spike Trap, Tyre Shredder, gunshots): that corner sits low on its rim, throws sparks and has half the grip, for the rest of the race.
- **Fire** (Lava Splash, TNT): you keep burning for a few seconds after you get out.
- **Coated tyres**: mud, ice, glue and sand stay on your tyres for a couple of seconds after you leave a splash.
- **Knocked out**: a shot to the driver's head and the car coasts with nobody steering.
- **Dazed**: big hits and harpoons make the steering wobble.
- **Bits fall off**: bumpers and panels fly off as you take damage, then you start smoking, then you catch fire. At zero health you're wrecked and your crew goes flying.

The Crusher, Pits and falling off still kill you outright.

## Scoring and coins

- Finishing: **+2** points. Finishing first: **+1**. Being the only one to finish: **+1**.
- If **everyone** finishes, it was too easy and nobody scores.
- First to the target (5, 10 or 15 points) wins.

Coins are saved in your browser. You get them for finishing (more for a better place), for wrecking other cars, for damage you deal, and for winning the match. Spend them in the **GARAGE**.

## The garage

The garage is looks only. Every car drives exactly the same.

- **Cars**: Sport, Muscle, Buggy and Van, plus the Monster Truck (350), the Formula car (450, your co-driver rides on the back) and the Ice Cream Van (250, press H for its tune).
- **Look**: paint (or your team colour, or gold), skin tone and a hat for your driver: helmet, cap, party hat, traffic cone, top hat, cowboy hat, chef hat, viking helmet or a crown.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get big floaty air off jumps (with air control), can roll over and knock each other around. **There are no resets.** If you're upside down or on your side for 5 seconds, you're out. Steer left and right to rock the car back onto its wheels.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer (in the air: spin; flipped: rock back over) |
| Shift | Handbrake drift |
| Space or right mouse (hold) | Co-driver leans out and aims |
| Left click | Fire |
| F | Quick shot at the nearest car in front |
| C (hold) | Look back |
| H | Horn |
| V | Switch camera: chase / far / bonnet |
| M | Rear-view mirror on/off |
| Esc | Back to menu |

**Gamepad:** left stick steers, RT/A accelerate, LT/B brake, X handbrake, LB aim, right stick moves the crosshair, RB fire, Y look back.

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
- Nothing can be built near the start, the finish or the jumps, or on the spinning tube, the log rollers, the icy bobsleds or the drawbridges.
- Blocks, walls, bumpers, cannons, turrets, magnets and pits can't close off the only way through.
- There can be at most 22 pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.
- The deadliest cards (Pit, TNT, Bomb) are rare.

## Tracks

The tracks start empty: no obstacles until players build them. They're all big and sunny, with built-in features (not every track has every feature):

- **Spinning tube**: the floor twists side to side, most in the middle and not at all at the ends. The tube wall is solid.
- **Log roller**: a giant spinning drum you drive along the top of.
- **Icy bobsled**: a long, deep U-shaped halfpipe with solid slalom poles.
- **Drawbridge**: a castle drawbridge over a moat. Its two halves lift up and drop back down. Hit it fast while it's going up and it's a ramp over the gap; go too slow and you're in the moat.
- **Bouncy castle**: a stretch of inflatable road with puffy walls that keeps bouncing you up into the air.
- **Rolling boulder**: a giant boulder that keeps rolling down the hill at you, weaving side to side.
- **Wall-ride banks** and **cliff drops**.

The tracks:

- **Skyway**: a log roller, a wall ride, the spinning tube, a long icy bobsled and three jumps
- **Twin Peaks**: two huge climbs, a log roller, an icy bobsled, the spinning tube, a wall ride and a drop
- **The Big Drop**: starts way up high, with three cliff drops, an icy bobsled, a log roller and the spinning tube
- **Ice Caves**: three icy bobsled runs, the spinning tube and a log roller
- **Canyon Rush**: a narrow bridge, a log roller, a wall ride, the spinning tube, an icy bobsled and a drop
- **Castle Rampage**: two drawbridges over the moat, a bouncy castle, a log roller and a boulder chasing you down the hill
- **Rolling Hills**: a boulder run, a bouncy castle, two drawbridges and the spinning tube

Every track has a grandstand of wobbly fans and bunting at the start. There are no barriers past the finish line, so finishers fly straight off the end.

## Files

- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: the seven tracks; turns a curved centre line into a smooth banked road with jumps, drops and all the built-in rides (drawbridges, bouncy castles, boulders, tubes, rollers, bobsleds)
- `js/pieces.js`: cards, free placement rules (including pieces that hang off the edge), hazards and knock-back pieces, terrain meshes, decor, drawing
- `js/cars.js`: rigid-body car physics, popped tyres, collisions, AI driver, the seven car models
- `js/people.js`: the wobbly drivers and co-drivers, hats, and crews thrown out of wrecks
- `js/weapons.js`: guns, aiming and hit-testing (tyres, heads, body), grenades and rockets, damage and lasting effects, AI gunners
- `js/shop.js`: the garage (looks only), coins and saving
- `js/net.js`: online rooms (MQTT message server by default, PeerJS with `?net=peer`, BroadcastChannel with `?net=local`)
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, online lobby and sync, cameras, HUD, effects, input

**Updates:** every file loads with a build number (`window.BUILD` in `index.html`, matched by `version.json`), and the menu checks `version.json` and reloads itself when a newer build is online. Nobody has to hard-refresh, and online play refuses to mix different versions. When you change the game, bump the build in both places.

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
