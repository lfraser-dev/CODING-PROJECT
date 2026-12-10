# ROAD WORKS

A 3D party racer where the players build the track. Race across floating sky islands to the finish line. If you make it, you pick a card and build something into the course: a laser gate, a buzz saw, a pit, a boost pad. Then everyone races again.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## How a round works

1. **Race.** 4 cars (you and 3 AI) race down a long, hilly track with real jumps over gaps. You get 75 seconds.
2. **Draft.** Everyone who reached the finish picks from a shared hand of 9 cards, fastest first. Once a card is taken, nobody else can have it.
3. **Build.** Everyone who picked places their piece at the same time, within 20 seconds. A **blue** outline means it can go there. A **red** outline means it can't, and a note says why.
4. Race again on the new track.

The first round starts with an opening draft where everyone picks.

## Keeping it fair

- Traps can't be placed right next to other traps.
- Nothing can be built near the start, the finish or the jumps.
- Blocks, walls, bumpers, cannons and pits can't close off the only way through.
- There can be at most 24 pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.

## Scoring

- Finishing: **+2**
- Finishing first: **+1**
- Being the only one to finish: **+1**
- If **everyone** finishes, it was too easy and nobody scores.

First to the target (5, 10 or 15 points) wins.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get air off ramps, can roll over and knock each other around. If you end up stuck or upside down, the car resets itself, or you can press **R**.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer (in the air: spin) |
| Space | Handbrake drift |
| R | Reset car |
| Esc | Back to menu |

**Building:** use the mouse to aim, click to place, **R** / right-click to rotate, **W A S D** to move the camera and scroll to zoom.

## Cards

| Deadly | Blocking / tricky | Helpful |
|---|---|---|
| ⚡ Laser Gate | 🧱 Block / Long Wall | ⏩ Boost Pad |
| 🌀 Spin Laser | 🔵 Bumper (launches cars) | 📐 Ramp |
| ⚙️ Buzz Saw | 🛢️ Oil Slick (no grip) | 💣 Bomb (clears every piece it lands on) |
| 🔺 Spike Trap | 🟫 Mud | |
| 🔨 Crusher | | |
| 🎯 Cannon | | |
| 🕳️ Pit | | |

## Tracks

- **Skyway**: a long sweeping S with two jumps
- **Twin Peaks**: climbs and drops with three jumps
- **The Big Drop**: fast, wide and downhill

## Files

- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: turns a curved centre line into a heightfield track with jumps
- `js/pieces.js`: cards, placement rules, hazards, terrain meshes, drawing pieces
- `js/cars.js`: rigid-body car physics, collisions, AI driver, car model
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, cameras, HUD, effects, input

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
