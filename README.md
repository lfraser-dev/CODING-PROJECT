# ROAD WORKS

A 3D party racer where the players build the track. Race across floating sky islands to the finish line. If you make it, you pick a card and build something into the course: a wrecking ball, a windmill, a buzz saw, a splash of ice, TNT. Then everyone races again. You can play solo against AI or online with friends.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## Online

Press **ONLINE** on the menu. One player presses **HOST A ROOM** and gets a 4-letter code. Friends type the code and press **JOIN**. The host picks the track and the points to win, then presses **START RACE**. Up to 4 players can join, and empty seats get AI drivers. If someone leaves mid-game, a bot takes over their car.

Players connect through a free public message server over a secure websocket (MQTT: HiveMQ, EMQX or Mosquitto, whichever answers), so it works across different home networks and on GitHub Pages with no server of your own. If none of those can be reached, it falls back to direct browser-to-browser connections (PeerJS). The host's browser runs the game. Each player drives their own car and shares its position about 15 times a second. Keep the host's tab in front, because browsers slow down background tabs.

For testing on one computer without internet, add `?net=local` to the address and open two tabs.

## How a round works

1. **Race.** 4 cars race along a long track (about 1–1.2 km) with hills, banked corners and jumps. You get 100 seconds. **Round 1 is a clean run** with nothing placed on the track.
2. **Draft.** Everyone who reached the finish picks from a shared hand of 9 cards, fastest first. Once a card is taken, nobody else can have it. Rare cards are marked.
3. **Build.** Everyone who picked places their piece at the same time, within 20 seconds. Pieces go **anywhere**, at **any angle**. They line up with the road under your mouse and lean with the road's slope. R / Q / E turn them 15° at a time. A **blue** outline means the piece can go there. A **red** outline means it can't, and a note says why.
4. Race again on the new track.

If nobody finishes a race, everyone picks next round.

## Keeping it fair

- Traps can't be placed right next to other traps.
- Nothing can be built near the start, the finish or the jumps, or on the spinning tube, the log rollers or the icy bobsleds.
- Blocks, walls, bumpers, cannons and pits can't close off the only way through.
- There can be at most 22 pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.
- The deadliest cards (Pit, TNT, Bomb) are rare.

## Scoring

- Finishing: **+2**
- Finishing first: **+1**
- Being the only one to finish: **+1**
- If **everyone** finishes, it was too easy and nobody scores.

First to the target (5, 10 or 15 points) wins.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get big floaty air off jumps (with air control), can roll over and knock each other around. Steering is quick to turn in and self-centres, and a stability assist stops spins unless you're drifting. **There are no resets.** If you're upside down or on your side for 5 seconds, you're out. Steer left and right to rock the car back onto its wheels.

There are four cars to choose from: **Sport**, **Muscle**, **Buggy** and **Van**, with smooth rounded bodies. They look different but drive the same.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer (in the air: spin; flipped: rock back over) |
| Space | Handbrake drift |
| C (hold) | Look back |
| V | Switch camera: chase / far / bonnet |
| M | Rear-view mirror on/off |
| Esc | Back to menu |

**Gamepad:** left stick steers, RT/A accelerate, LT/B brake, X or RB handbrake, Y look back.

**Building:** use the mouse to aim, click to place, **R** / right-click / **Q** / **E** to turn, **W A S D** to move the camera and scroll to zoom.

## Cards

| Deadly | Knock-back | Surfaces & blocks | Helpful |
|---|---|---|---|
| ⚙️ Buzz Saw | ⛓️ Wrecking Ball | 🟤 Mud Splash (slippy) | ⏩ Boost Pad |
| 🔺 Spike Trap | 🌬️ Windmill | 🏜️ Sand Splash (slow) | 📐 Ramp |
| 🔨 Crusher | 💨 Wind Fan | 🧊 Ice Splash (super slippy but fast) | 🦘 Spring Pad |
| 🎯 Cannon | 🔵 Bumper | 🧱 Block / Long Wall | 💣 Bomb (rare, clears pieces) |
| 🕳️ Pit (rare) | | | |
| 🧨 TNT (rare: blows up when touched) | | | |

## Tracks

The tracks start empty: no obstacles until players build them. Each one has its own features built into the road:

- **Spinning tube**: a spinning striped ring tube. The floor twists side to side, most in the middle and not at all at the ends. The tube wall is solid.
- **Log roller**: a giant spinning drum you drive along the top of. It pushes you sideways, and the sides drop off into the sky.
- **Icy bobsled**: a long, deep U-shaped halfpipe with walls that curve up to nearly vertical, and slalom poles to weave round (they're solid). Ice is slippy but fast.
- **Wall-ride banks** and **cliff drops**.

The tracks:

- **Skyway**: a log roller, a wall ride, the spinning tube, a long icy bobsled and three jumps
- **Twin Peaks**: two huge climbs, a log roller, an icy bobsled, the spinning tube, a wall ride and a drop
- **The Big Drop**: starts 120 m up, with three cliff drops (one about 30 m), an icy bobsled, a log roller and the spinning tube
- **Ice Caves**: three icy bobsled runs, the spinning tube and a log roller
- **Canyon Rush**: a narrow bridge, a log roller, a wall ride, the spinning tube, an icy bobsled and a drop

There are no barriers past the finish line, so finishers fly straight off the end.

## Files

- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: the five tracks; turns a curved centre line into a smooth banked road with jumps, drops, icy bobsleds, log rollers and the spinning tube
- `js/pieces.js`: cards, free placement rules, hazards and knock-back pieces, terrain meshes, drawing
- `js/cars.js`: rigid-body car physics, collisions, AI driver, the four car models
- `js/net.js`: online rooms (MQTT message server by default, PeerJS with `?net=peer`, BroadcastChannel with `?net=local`)
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, online lobby and sync, cameras, HUD, effects, input

**Updates:** every file loads with a build number (`window.BUILD` in `index.html`, matched by `version.json`), and the menu checks `version.json` and reloads itself when a newer build is online. Nobody has to hard-refresh, and online play refuses to mix different versions. When you change the game, bump the build in both places.

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
