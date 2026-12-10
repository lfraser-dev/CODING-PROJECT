# ROAD WORKS

A 3D party racer where the players build the track. Race across floating sky islands to the finish line. If you make it, you pick a card and build something into the course: a wrecking ball, a windmill, a buzz saw, a wind fan, TNT. Then everyone races again.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## How a round works

1. **Race.** 4 cars (you and 3 AI) race down a long, hilly track with banked corners and jumps over gaps. You get 75 seconds. **Round 1 is a clean run** with only the track's own hazards.
2. **Draft.** Everyone who reached the finish picks from a shared hand of 9 cards, fastest first. Once a card is taken, nobody else can have it.
3. **Build.** Everyone who picked places their piece at the same time, within 20 seconds. Pieces go **anywhere**, at **any angle**: they line up with the road under your mouse, and R / Q / E turn them 15° at a time. A **blue** outline means it can go there. A **red** outline means it can't, and a note says why.
4. Race again on the new track.

If nobody finishes a race, everyone picks next round.

## Keeping it fair

- Traps can't be placed right next to other traps.
- Nothing can be built near the start, the finish or the jumps.
- Blocks, walls, bumpers, cannons and pits can't close off the only way through.
- There can be at most 22 player pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.
- Each track's own hazards are permanent. Bombs and the road crew can't remove them.

## Scoring

- Finishing: **+2**
- Finishing first: **+1**
- Being the only one to finish: **+1**
- If **everyone** finishes, it was too easy and nobody scores.

First to the target (5, 10 or 15 points) wins.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get air off ramps, can roll over and knock each other around. **There are no resets.** If you're upside down or on your side for 5 seconds, you're out. Steer left and right to rock the car back onto its wheels.

There are four cars to choose from on the menu: **Sport**, **Muscle**, **Buggy** and **Van**. They look different but drive the same.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer (in the air: spin) |
| Space | Handbrake drift |
| Esc | Back to menu |

**Building:** use the mouse to aim, click to place, **R** / right-click / **Q** / **E** to turn, **W A S D** to move the camera and scroll to zoom.

## Cards

| Deadly | Knock-back | Blocking / tricky | Helpful |
|---|---|---|---|
| ⚙️ Buzz Saw | ⛓️ Wrecking Ball | 🧱 Block / Long Wall | ⏩ Boost Pad |
| 🔺 Spike Trap | 🌬️ Windmill | 🛢️ Oil Slick (no grip) | 📐 Ramp |
| 🔨 Crusher | 💨 Wind Fan (blows you sideways) | 🟫 Mud | 🦘 Spring Pad |
| 🎯 Cannon | 🔵 Bumper | | 💣 Bomb (clears pieces) |
| 🕳️ Pit | | | |
| 🧨 TNT (blows up when touched, kills anyone close and throws everyone nearby; chains to other TNT) | | | |

## Tracks

Each track has its own built-in hazards.

- **Skyway**: windmills, a crosswind fan before a jump, wrecking balls, two jumps
- **Twin Peaks**: boost pads up the climbs, wrecking balls, a windmill and a spring, three jumps
- **The Big Drop**: downhill and wide, with crosswinds, windmills, TNT and a wrecking ball

There are no barriers past the finish line, so finishers fly straight off the end.

## Files

- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: turns a curved centre line into a smooth banked track with jumps, plus each track's built-in hazards
- `js/pieces.js`: cards, free placement rules, hazards and knock-back pieces, terrain meshes, drawing pieces
- `js/cars.js`: rigid-body car physics, collisions, AI driver, the four car models
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, cameras, HUD, effects, input

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
