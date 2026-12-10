# ROAD WORKS

A 3D party racer where the players build the track. Race to the finish line. If you make it, you pick a card and build a trap into the course. Then everyone races again.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own small WebGL2 renderer, and all the sound is generated with WebAudio.

## How a round works

1. **Race.** 4 racers (you and 3 AI) set off from the green start line. You get 45 seconds.
2. **Draft.** Everyone who reached the finish picks a card from a shared hand of 9, fastest first. Once someone takes a card, nobody else can have it.
3. **Build.** Everyone who picked places their piece at the same time, within 15 seconds. A **blue** outline means it can go there. A **red** outline means it can't, and a note says why (off the road, too close to the start, something already there, or it would block the only way through).
4. Race again on the new track.

The first round starts with an opening draft where everyone picks. If nobody finishes a race, everyone picks next round.

## Scoring

- Finishing: **+2**
- Finishing first: **+1**
- Being the only one to finish: **+1**
- If **everyone** finishes, it was too easy and nobody scores.

First to the target (5, 10 or 15 points) wins. If the top two are tied, play carries on.

## Cards

| Deadly | Blocking / tricky | Helpful |
|---|---|---|
| ⚡ Laser Gate: blinks on and off | 🧱 Block / Long Wall | ⏩ Boost Pad |
| 🌀 Spin Laser: two rotating arms | 🔵 Bumper | 📐 Ramp: jump pits, or fly off the edge |
| ⚙️ Buzz Saw: slides side to side | 🛢️ Oil Slick: no grip | 💣 Bomb: clears every piece it lands on |
| 🔺 Spike Trap | 🟫 Mud: slows you down | |
| 🔨 Crusher | | |
| 🎯 Cannon: fires the way it faces | | |
| 🕳️ Pit | | |

## Controls

| Input | Action |
|---|---|
| W A S D / arrow keys | Drive |
| Mouse | Choose cards, aim your piece |
| Click | Place |
| R / right-click / scroll | Rotate |
| Space / click | Continue after results |
| Esc | Back to menu |

## Tracks

- **Sky Switchback**: one road with four hairpins
- **Three Lanes**: split lanes, so blocking one lane just pushes people into another
- **The Plaza**: a wide open square where the pieces make the road

## Files

- `js/gl.js`: matrices, meshes, shader
- `js/maps.js`: track layouts
- `js/pieces.js`: cards, placement rules, hazards, drawing pieces
- `js/cars.js`: driving physics, collisions, AI driver
- `js/audio.js`: generated sound effects
- `js/game.js`: game flow, camera, HUD, input

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.
