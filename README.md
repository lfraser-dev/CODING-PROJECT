# TOTALLY LEGAL RACING SIMULATOR

A 3D party racer where the players build the track, and your co-driver has a gun. Race across floating islands to the finish line. If you make it, you pick one card: either a trap to build into the course (a buzz saw, flame jets, a Tesla coil, a plank bridge to skip a corner) or a weapon for your co-driver (a pistol, a sniper rifle, sticky bombs, an RPG). Then everyone races again. Your crew are wobbly little people: the co-driver leans out of the window to shoot, and they both go flying when you get wrecked. Win coins and spend them in the garage on new cars, paint and hats. You can play solo against AI or online with friends.

**Play:** open `index.html` in a browser. There's no build step and nothing to install. It has its own WebGL2 renderer with sun shadows and a sky, and all the sound is generated with WebAudio.

## Online

The main menu shows the selected track flying past behind it. Pick a track from the strip of cards along the bottom (each has a little map of the track with its special sections coloured in), or flip through them with **←** and **→**.

Press **ONLINE** on the menu. One player presses **HOST A ROOM** and gets a 4-letter code. Friends type the code and press **JOIN**. The host picks the track and the points to win, then presses **START RACE**. Up to 4 players can join. The host chooses whether empty seats get AI drivers (**Fill with AI**) or not (**No AI: just us**, the default): with no AI, only the real players race, from 1 to 4 cars. Other players' cars are played back from a small buffer of timestamped updates, so they move smoothly even when the connection is uneven. The race waits until everyone has loaded the track, and the countdown is synced to the host's clock, so GO! happens at the same moment on every screen. If someone leaves mid-game, a bot takes over their car. Everyone brings their own car, paint and hat from their garage.

**Dropping out and coming back:** if your wifi blips or your tab freezes, a bot keeps your car going and you get it straight back when you reconnect. A player who goes completely quiet for 9 seconds gets a bot so their car isn't left parked on the road. If you refresh the page mid-game, it rejoins the room by itself. You watch the rest of that race and take your car back when the next round starts.

**Joining late:** friends can join a game that's already going with the room code. They get the whole match so far (track, scores, traps, weapons) and watch the current race. When the next round starts they take over a bot's seat, or, in a room with no AI, get a brand new car of their own (in time to pick a card). A room is only full when all four cars have real drivers.

Players connect through a free public message server over a secure websocket (MQTT: HiveMQ, EMQX or Mosquitto, whichever answers), so it works across different home networks and on GitHub Pages with no server of your own. If none of those can be reached, it falls back to direct browser-to-browser connections (PeerJS). The host's browser runs the game. Each player drives their own car and shares its position about 15 times a second. Each machine only damages its own cars, so a hit on a friend's car is sent to their machine. Keep the host's tab in front, because browsers slow down background tabs.

For testing on one computer without internet, add `?net=local` to the address and open two tabs. Other test flags: `?hitbox` shows every collider near the camera as a red ghost, `?botme` lets a bot drive your car, and `?norender` runs the game without drawing (for headless online tests).

## How a round works

1. **Race.** 4 cars race along a long track with hills, banked corners, jumps and rides. You get 120 seconds. **Round 1 is a clean run** with nothing placed on the track and nobody armed yet.
2. **Draft.** **Everyone** picks one card every round. Whoever didn't finish picks first, and the winner picks last. Each round's deck has six traps plus three weapons to choose from; take a weapon and you don't build anything that round. Once a card is taken, nobody else can have it. Traps that span the road can be turned at an angle, and the AI drivers angle theirs too.

   **Timing traps stretch right across the road**, edge to edge, wherever you put them on it: saws, spikes, shredders, crushers, flame jets, boom gates, bulldozers, trapdoors, crumbling road, minefields, puddles, wrecking balls and tornadoes. You can't steer round them, so you have to time them or take the hit.
3. **Build.** Everyone who picked a trap places it at the same time, within 20 seconds. Pieces go **anywhere**, at **any angle**. R / Q / E turn them 15° at a time. A **blue** outline means the piece can go there. A **red** outline means it can't, and a note says why. Ramps, the Mega Ramp, the Plank Bridge and the Car Cannon can **hang off the edge**: only their back end needs to be on the road, so you can point them across a corner, or from one lane to another.
4. Race again on the new track.

If nobody finishes a race, everyone picks next round.

## Weapons

Weapons come from the draft, not the shop. You keep yours until the mag is empty, across rounds; picking a new one swaps it.

| Gun | Shots | What it does |
|---|---|---|
| Pistol | 6 | Pop a tyre, or knock the driver out (they stop driving for a moment) |
| Magnum | 2 | Two huge shots that shove the whole car sideways |
| Sniper Rifle | 3 | Dead accurate, long range, with a scope in first person. Driver: out cold for 3 seconds |
| Shotgun | 4 | Close range spray that shoves cars about |
| Taser | 3 | Fries the engine: no power for 2 seconds |
| Flare Gun | 3 | Sets the car on fire |
| Net Launcher | 2 | Throws a heavy net over a car and drags it to a crawl |
| Grenade Launcher | 4 | Lobs bouncing grenades that go off a second later |
| Sticky Bombs | 3 | Sticks a bomb to a car. Three seconds later, boom |
| RPG | 2 | A rocket with a huge blast that sends cars flying |
| Harpoon Gun | 3 | Hooks a car: they get dragged back, you get pulled forward |
| Cryo Blaster | 3 | Freezes a car in a block of ice for three seconds: almost no grip and hardly any power |
| Cluster Mortar | 2 | Lobs a shell high into the air that bursts into seven bomblets over the target |
| Shockwave Cannon | 2 | A blast of air in a cone: every car in front gets thrown away from you |
| Mine Layer | 4 | Drops a mine out the back. It arms after a second and blows up whoever drives over it |
| Oil Slick | 3 | Dumps a slick of oil out the back. Anyone who drives through it slides about for a couple of seconds |
| Chain Lightning | 3 | Zaps a car, then the bolt jumps to the two nearest cars. Every one of them loses its engine. A near miss still arcs onto the closest car in the line of fire |
| Smoke Launcher | 3 | Lobs a canister that pours out a thick grey cloud for seven seconds. Anyone inside can barely see (from inside it's a haze, so the screen never goes white) |
| Gravity Bomb | 2 | Switches gravity off where it lands: every car nearby floats up, spins and crashes back down |
| Bowling Ball Cannon | 3 | Fires a giant bowling ball that rolls down the road and skittles every car in its way |
| EMP Pulse | 2 | A pulse all round you: every car close by loses its engine and its gun jams for four seconds |

**Heavy weapons** are rarer: at most one turns up in the draft each round (marked HEAVY in red). They sit on a turret mount bolted to your car that swings round to where you aim: on the roof of cars with a proper flat roof, and on the rear deck of low supercars and the buggy, sized to fit each car.

| Heavy weapon | Shots | What it does |
|---|---|---|
| Minigun | 90 | Six spinning barrels. Hold the button: it spins up and shreds. The kick shoves small cars about |
| Flamethrower | 50 | A turret nozzle fed by two fuel tanks. Hold to pour fire on whatever's close in front |
| Railgun | 2 | Twin magnetic rails: the slug goes straight through every car in a line, as far as you can see, in a blue spiral |
| Airstrike | 1 | A radar dish calls in a jet. Point at the road: red markers show where its five bombs will land |
| Mini Nuke | 1 | Lobbed off a launcher: a fireball, a shockwave ring and a mushroom cloud. Throws every car near it into the air (yours too if you're too close) |

**Hold Space or right-click** and your co-driver leans out of the window holding the gun. A white icon of the gun appears next to him with its rounds curving round it, one per shot left; each shot pops a round out of the arc. Aim with the mouse and **click to fire**. **F** fires a quick shot straight at the nearest car in front.

**Bullet time:** against the AI, aiming slows everything down: the colour drains, letterbox bars slide in, and you can watch your bullets fly. The ring round the crosshair shows how much bullet time is left; it refills when you stop aiming. Online it stays real time.

**First person:** press **V** to switch to the cockpit camera: you sit in the driver's seat looking over your car's own bonnet, with a rounded dash, a speedo and rev counter with moving needles, a gear readout, a thick wheel that turns with your gloved hands, and the co-driver beside you. The view is steadied so bumps don't shake it, and the speed and health move to the side so the road stays clear. Aim from the cockpit and you look down the co-driver's gun: the mouse is locked and turns your view like a normal shooter (Esc frees it), and the shot goes exactly where the crosshair is. The sniper rifle zooms through a proper round scope with slower mouse turning.

Shots hit what they hit: tyres pop, a shot to the driver's head knocks them out, a shot to the co-driver stops them shooting for a few seconds, and anything else just does damage.

## Fire

Fire is drawn in the game's own faceted style: tongues of flame are five-sided cones, yellow at the heart and orange to red at the edges, flickering and twisting as they rise. Explosions are chunky faceted fireballs that cool from white-hot to orange and then into dark smoke lumps. The flamethrower throws the same flames.

## Replays and slow motion

Every wreck, big jump and close finish in a race is scored, and the best one is played back before the round's results: a slow-motion film camera circles the moment, with letterbox bars and a **● REPLAY** caption. Press **Space** or click to skip it. Against the AI, the game also drops into slow motion for a beat when you get wrecked or wreck someone. When you take damage, the edges of the screen flash red, and they pulse while you're nearly wrecked.

## Damage and lasting effects

Cars have health now. Most traps hurt you instead of killing you outright, and what they do sticks:

- **Popped tyres** (Spike Trap, Tyre Shredder, gunshots): that corner sits low on its rim, throws sparks and has half the grip, for the rest of the race.
- **Fire** (Lava Splash, TNT, Flame Jets, Flare Gun): you keep burning for a few seconds after you get out.
- **Coated tyres**: mud, ice, glue and sand stay on your tyres for a couple of seconds after you leave a splash.
- **Knocked out**: a shot to the driver's head and the car coasts with nobody steering.
- **Engine fried** (Taser, Tesla Coil): no power for a moment.
- **Netted**: dragging a heavy net, you crawl along for a few seconds.
- **Frozen** (Cryo Blaster): encased in ice, sliding about with almost no grip or power.
- **Painted** (Paint Cannon): paint splats all over your windscreen and slowly runs off. The AI drivers wobble about half blind.
- **Dazed**: big hits and harpoons make the steering wobble.
- **Bits fall off**: big hits knock parts off the side that got hit: bumpers, the bonnet (you can see the engine), the doors (you can see the seats) and the mirrors all fly off and bounce down the road. Badly damaged cars can lose a whole wheel, which rolls away while that corner drags on its hub. You start smoking, then you catch fire. At zero health you're wrecked and your crew goes flying.

The Crusher, Pits, Trapdoors and falling off still kill you outright. If you end up on your roof or your side, the car hops and rolls itself back onto its wheels after a second.

## Scoring and coins

- Finishing: **+2** points. Finishing first: **+1**. Being the only one to finish: **+1**.
- If **everyone** finishes, it was too easy and nobody scores.
- First to the target (5, 10 or 15 points) wins.

Coins are saved in your browser. You get them for finishing (more for a better place), for wrecking other cars, for damage you deal, and for winning the match. Spend them in the **GARAGE**.

## The garage

Each car drives a little differently, but every strength comes with a weakness, so buying a car never buys a win. Paint, hats and mods are looks only.

The cars have a proper car-paint finish: a clear coat that reflects the sky and the ground with a horizon line sliding over the curves, a sharp sun glint and a little metallic flake. The bodies are smoothed curves, with flared arches, skirts, door lines, chrome light surrounds and detailed wheels.

- **Cars**: GT Coupe, Muscle, Buggy and Saloon, plus the Touring car (250), the Rally car (300), the Hypercar (450) and the Supercar (450), and three big ones: the Stretch Limo (400), the Battle Wagon (450, an armoured 4x4) and the Monster Truck (500). New: the Bubble Car (200, tiny and darty), the Police Interceptor (350, with a flashing red and blue light bar and a push bar; not a real police car), the Ice Cream Van (350, with a giant waffle cone on the roof and a stripy awning over the serving hatch) and the Wedge Truck (500, a flat-panelled stainless wedge with light bars across the nose and tail, and extra armour). Every car has a proper lower air intake, fog lights and a black seal round its windows. The big cars really are bigger: they're heavier, shove other cars about, get knocked back less and have more health, but they're a bit slower and turn wider. Every closed car has a smooth body with proper wheel arches and lined wheel wells, a glass cabin, headlights and tail lights, and every add-on is fixed to the body all the way along. Hats are shrunk to fit under the roof.
- **The Totally Legal look**: a night-time street meet that swears it's all above board. A flickering neon TOTALLY LEGAL™ sign next to a gold "100% LEGAL, GUARANTEED*" rosette, a "*probably" scrawled after the tagline, a redacted word in the tagline and a rotating line of small print ("Every car has passed its MOT. Emotionally."). Every car's number plate reads LEGAL (white on the front, yellow on the back), and the windows have a nice dark tint.
- **First person** (<kbd>V</kbd>): you sit in the real car. You see your own bonnet, fenders and mirrors through a proper windscreen frame built from that car's pillars and roof, over a dashboard with moving dials, a glowing sat-nav and the wheel in your hands. The view turns with the car, and only the suspension jiggle is smoothed out. Aiming keeps you in the driver's seat: the mouse turns your head, the crosshair sits in the middle, and your co-driver leans out and fires (the sniper still uses its scope).
- **Graphics**: the game renders into a smooth-edged, high-range buffer, then adds bloom (headlights, brake lights, neon and the sun really glow), a filmic highlight roll-off, gentle colour grading and a vignette. Asphalt has aggregate, repaired patches and polished bits. Grass has lush and dry patches and fine blade grain, and steep banks are rocky. Every car has a soft contact shadow, and water reflects the sky. Fourteen trackside billboards advertise local, totally legal businesses ("Definitely Not Stolen Tyres: cash only"). The game watches its own frame rate and steps the quality down by itself if your computer struggles (and back up if there's room). Add `?lowfx` to the address to start at the lowest setting.
- **Handling**: each car drives differently, but they're balanced so no car is simply better. The Muscle car has big acceleration and a loose tail, the Hypercar is fastest flat out but turns wide, the Touring car corners on rails, the Rally car drifts on demand, and the Buggy and Rally barely slow down on grass and mud. The body squats, dives and rolls on its springs, tyres lose a little grip once they start sliding (so drifts hold), and flat out you get speed lines, a slight camera lean into corners and road buzz.
- **Engine sounds**: every car has its own voice: a lumpy V8 rumble for the Muscle car, a screaming V12 for the Hypercar, a quiet Saloon, a rattly Buggy, and exhaust crackles plus a turbo whistle and blow-off for the Rally car and Supercar. Other cars' engines sound like their own car too.
- **AI drivers**: each has a temperament. Aggressive drivers hunt down the car in front and lean on it, careful ones brake early and give you room, and steady ones just race. They also handle the icy halfpipes like a bobsled instead of crawling up the walls.
- **Mods**: an accent colour, rims, a livery (racing stripes, flames, checker band, two-tone, race number), a spoiler (lip, ducktail, GT wing, swan-neck wing), aero (front splitter, canards, rear diffuser), a bonnet (vents, carbon, scoop), a roof add-on (fin, scoop, light pod, rack) exhausts (twin, quad, or flame pops that bang when you lift off at speed), a front bumper (bull bar with spotlights, a steel ram plough with hazard stripes, spiked bumper), window tint (dark, limo, ice blue, mirror chrome, gold), tyre smoke colour and boost flame colour. Other players see your mods online, and the AI drivers pick their own.
- **Look**: paint (or your team colour, or gold), skin tone and a hat for your driver: helmet, cap, party hat, traffic cone, top hat, cowboy hat, chef hat, viking helmet or a crown.

## Driving

The cars are proper rigid bodies. Each wheel has its own suspension, the tyres have limited grip (so you can drift), and cars get big floaty air off jumps (with air control), can roll over and knock each other around. **There are no resets.** If you end up on your roof or side, the car hops and rolls itself back over after a second; you can also steer left and right to rock it. Only if it's still stuck after 6 seconds are you out.

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Accelerate / brake and reverse |
| A / D or ← / → | Steer: the wheel winds on smoothly rather than snapping (in the air: spin; flipped: rock back over) |
| Shift | Handbrake drift |
| Space or right mouse (hold) | Co-driver leans out and aims |
| Left click | Fire |
| F | Quick shot at the nearest car in front |
| C (hold) | Look back |
| V | Camera: chase / far / cockpit (aim first-person from the cockpit) |
| H | Horn |
| M | Rear-view mirror on/off |
| N | Music on/off |
| B | All sound on/off |
| Esc | Back to menu |

**Gamepad:** left stick steers, RT/A accelerate, LT/B brake, X handbrake, LB aim, right stick moves the crosshair, RB fire, Y look back.

**Building:** use the mouse to aim, click to place, **R** / right-click / **Q** / **E** to turn, **W A S D** to move the camera and scroll to zoom.

## Trap cards

Traps are big and strong: one well-placed trap really changes a track.

| Deadly | Knock-back | Surfaces & blocks | Helpful & shortcuts |
|---|---|---|---|
| ⚙️ Buzz Saw | ⛓️ Wrecking Ball | 🟤 Mud Splash (slippy) | ⏩ Boost Pad |
| 🔺 Spike Trap (pops tyres) | 🌬️ Windmill | 🏜️ Sand Splash (slow) | 📐 Ramp (can hang off the edge) |
| 📌 Tyre Shredder | 💨 Wind Fan | 🧊 Ice Splash (super slippy but fast) | 🛫 Mega Ramp |
| 🔨 Crusher | 🔵 Bumper | 🍯 Glue Puddle (sticky) | 🌉 Plank Bridge (lay it across a gap) |
| 🎯 Cannon | 🧲 Big Magnet (drags cars in) | 🧱 Block / Long Wall | 🚀 Car Cannon (fires you across the map) |
| 🔫 Auto Turret | 🥊 Side Ram (punches cars the way it points) | 🚧 Boom Gate (drops across the road, time it) | 🦘 Spring Pad |
| 🔥 Flame Jets (sets you alight) | 🛢️ Barrel Roller (rolls barrels down the road) | | 💣 Bomb (rare, clears pieces) |
| ⚡ Tesla Coil (zaps the nearest car's engine) | | | |
| 🚩 Minefield (seven mines that re-arm) | 🦾 Grabber Claw (a crane picks up a car and throws it the way it points) | | |
| 🚪 Trapdoor (two flaps drop open every few seconds) | 🎨 Paint Cannon (splats your windscreen) | | |
| 🪨 Crumbling Road (collapses under the first car, rebuilds a few seconds later) | 🚜 Bulldozer Blade (sweeps right across the road, shoving everything off the side) | | |
| | 💿 Turntable (a spinning disc that turns you round and flings you off at an angle) | | |
| | 🌪️ Tornado (wanders up and down the road, picks cars up, spins them and throws them) | | |
| 🟥 Laser Fence (a beam sweeps up and down between two posts) | ♨️ Steam Geyser (blasts cars straight up) | 🗜️ Piston Pillars (three pillars punch up out of the road in turn) | |
| 🔌 Electric Floor (nine panels go live in turns and fry your engine) | 🌀 Warp Pad (zaps you 70 metres back down the track) | 🔃 Conveyor Belt (point it backwards and drivers go nowhere fast) | |
| 🌋 Lava Splash · 🕳️ Pit (rare) · 🧨 TNT (rare) | | | |
| 🪓 Pendulum Axes (three huge blades swing across the road in turn) | ⚒️ Giant Hammer (a mallet by the road slams down flat across it; the lights flash first) | | |
| 🪵 Spiked Roller (a spiked log rolls side to side and eats tyres) | 📡 Missile Silo (launches a homing missile at the nearest car) | | |

## Keeping it fair

- Traps can't be placed right next to other traps.
- Nothing can be built near the start, the finish or the jumps, or on the spinning tube, the log rollers, the icy bobsleds or the drawbridges.
- Blocks, walls, bumpers, cannons, turrets, magnets, paint cannons and pits can't close off the only way through.
- There can be at most 22 pieces on the track. When there are more, the road crew takes away the oldest one.
- If nobody finishes two rounds in a row, the road crew clears 3 pieces.
- The deadliest cards (Pit, TNT, Bomb) are rare.

## Tracks

The tracks start empty: no obstacles until players build them. They're all big and sunny, with built-in features (not every track has every feature):

- **Spinning tube**: the floor twists side to side, most in the middle and not at all at the ends. Barriers along both edges of the floor tilt with it, so you slide into them instead of off the floor, and the tube wall is solid.
- **Log roller**: a giant spinning drum you drive along the top of.
- **Icy bobsled**: a long, deep U-shaped halfpipe with solid slalom poles.
- **Drawbridge**: a castle drawbridge over a moat. Its two halves lift up and drop back down. Hit it fast while it's going up and it's a ramp over the gap; go too slow and you're in the moat.
- **Bouncy castle**: a stretch of inflatable road with puffy walls that keeps bouncing you up into the air.
- **Rolling boulder**: a giant boulder that keeps rolling down the hill at you, weaving side to side.
- **Wall-ride banks** and **cliff drops**.
- **Railway loop and Grand Central**: a railway loop weaves through the sky on a viaduct, with pillars that drop away into the haze. It runs right down the middle of the station street through a grand station hall (iron arches, platforms full of waiting passengers, departure boards, a clock tower showing the real time), with the express coming at you head-on, so pick a side. Then it loops off and crosses the road twice more at level crossings, where the lights flash and the barriers swing down. The AI times the trains rather than waiting for every one, so you have to as well.
- **Freight yard**: five shunting freight trains slide back and forth across the road between stacks of containers, under a moving gantry crane, each at its own speed and timing. The signals at the road's edge turn red while one's coming through. Dodge them like Frogger.
- **Cliff ledge and water curtains**: a road cut into a sheer cliff face with no rail on the drop side. Curtains of water pour off the cliff across the road and shove you towards the edge.
- **Crystal cave**: a cave lit by glowing crystals, behind a mega waterfall you can see through gaps in the rock.
- **Pinball tables**: you are the ball. Wide neon tables with pop bumpers, flippers that bat you forward, spinner gates that whirl as you pass under them, and a backbox light show at the start of each table. Giant steel balls roll down the outside lanes at you, and the flippers lob them back up the table over your head.
- **Bumper bridge**: drive off the end of a pinball table and three giant bumpers on springs, rising out of the depths, catch you. Each one dings, squashes and bounces you on to the next, then onto the next table. Cars pass through each other while bouncing across.
- **Wind turbines**: giant turbines straddle the road, and their blades sweep down across its near half. Squeeze past on the far side, or time your run between the blades. Get clipped and you're swatted into the air.
- **Crosswinds**: on exposed, narrower stretches, gusts shove you sideways. Windsocks and streaks of wind show which way it's blowing and how hard.
- **Cannons**: the road runs into a giant iron cannon, and it fires you across the chasm to the road beyond.

The tracks:

The **spinning tube** rocks its floor about 31 degrees each way. The tilt builds up smoothly from the entrance and eases off before the exit, so the road joins it without a step.

- **Skyway**: a log roller, a wall ride, the spinning tube, a long icy bobsled and three jumps
- **Twin Peaks**: two huge climbs, a log roller, an icy bobsled, the spinning tube, a wall ride and a drop
- **The Big Drop**: all airtime. Start way up high and throw yourself off eight giant kickers and some enormous drops all the way down
- **Ice Caves**: three icy bobsled runs with slalom gates, a log roller between the first two and the spinning tube after the second
- **Canyon Rush**: a narrow bridge, a log roller, a wall ride, the spinning tube, an icy bobsled and a drop
- **Castle Rampage**: storm the castle over the drawbridge and under a slamming portcullis, through a courtyard where catapults lob boulders at red target circles, up along the narrow battlements, then back out through the second gate and moat
- **Rolling Hills**: a rollercoaster of crests that throw you into the air, giant hay bales rolling down the hills at you, and a splashy river ford
- **Express Junction**: the station street with the express coming head-on, then the freight yard's shunting trains, a drop and a level crossing
- **Pinball Palace**: midnight inside a giant pinball machine. Four glossy, glowing tables tilt downhill under a starry sky. At the bottom of each, a pair of giant flippers fires you up through the air, along a glowing dotted arc, onto the next table. Each table has pop bumpers in neon rings, glowing arrow inserts, rollover lanes, slingshots that kick you back into play, a bank of drop targets that clack down as you drive over them, a chrome wire ramp overhead, and a backbox showing the Totally Legal Racing League. Piling into someone as you land off a launch doesn't count as a crash.
- **Rush Hour**: an elevated city motorway at dusk, and you're on the wrong side of it. On both long straights lorries, buses, vans and cars come straight at you in three lanes. Pick a gap
- **Pirate Cove**: a pirate island. Along the beach road the kraken lurks offshore: its tentacles writhe in the water, then one rears up and slams across the road (bubbles warn you; it's solid while it's down). Over the headland and cliff top, down to the harbour and the pier, while the pirate ship in the bay runs out its guns and fires cannonballs at you, with a flash, a recoil and a cloud of smoke
- **Moon Base**: racing on the Moon. Gravity is less than half of normal, so every crest throws you into a long floaty jump, and meteors keep slamming into the track. Earth hangs in the sky
- **Satellite**: lap a gigantic space station in orbit (a huge hub, a spine of modules, a slowly turning habitat ring), Earth far below. The track runs across the station's solar-panel wings, each joined to the hub by a long truss boom: hit the ramp in the middle of each wing to jump the gap onto the next panel, every one higher than the last, then dive off the top one for the finish. Low gravity. **Solar surges:** each panel charges up in turn (amber edge lights flash first), and while it glows gold driving on it fires you forward with a big boost, so time your run to hit them lit.
- **Aurora Ice Road**: midnight on a frozen fjord under the northern lights, with a lighthouse sweeping its beam, an old ship frozen into the sea ice, icebergs, a research station and snow falling. **Ice floes:** twice the road crosses open water on floating floes that crack, tip and sink under you, then freeze back over. **Orcas** burst out of holes in the ice and leap right across the road (bubbles in the hole are the warning). Then up onto the glacier and a huge jump off its edge.
- **Lost Atlantis**: under the sea, along marble causeways on columns through the lost city: a great temple with a gold dome, the sea god's statue, crystal pylons, a sunken galleon, kelp forests and coral, a whale gliding overhead, jellyfish and shoals of fish, and a glass tunnel. Light ripples over everything from the surface. Gravity is floatier down here. **Hot vents** in the road rumble and bubble, then erupt and blast cars into the air. **Currents** sweep across the road and push you sideways; glowing arrows show which way.
- **Turbine Ridge**: a windy ridge road through a wind farm, with six giant turbines sweeping across the road, two exposed stretches with strong gusts that shove you sideways and two jumps

Every track has its own look: alpine peaks, lush waterfalls, snow with snowmen and ice crystals, a red-rock desert with cacti and mesas, castle banners, a farm with hay bales, sheep and barns, railway signals, neon, and wind turbines. Waterfalls pour off the islands. All water uses a proper water shader: rolling swell on open water, ripples, sky reflections that get stronger at a glancing angle, sun glitter, turquoise light through the wave crests and foam. Wherever a road goes underground it goes through a real mountain, with rock faces at both ends and lanterns inside. The verges have trees, bushes, flowers, grass tufts, rocks and lamp posts, and grass, vines or icicles hang over the islands' edges. The islands have rocky undersides hanging down into a sea of cloud, with floating rocks; distant islands with craggy undersides, dangling roots, cottages, windmills, lighthouses, castle towers, ruins and waterfalls; and flocks of birds overhead. Every track has three hovering grandstands on thrusters beside the road, full of fans who jump and wave their arms as you race past, plus bunting at the start. There are no barriers past the finish line, so finishers fly straight off the end.

## Files

- `js/ads.js`: the trackside sponsor boards and the soft shadow, painted onto one texture
- `js/gl.js`: matrices, meshes, shadow-mapped shader, sky
- `js/track.js`: the ten tracks; turns a curved centre line into a smooth banked road with jumps, drops and all the built-in rides (drawbridges, bouncy castles, boulders, tubes, rollers, bobsleds, railway crossings, pinball tables, cannons, wind turbines and crosswinds)
- `js/pieces.js`: cards, free placement rules (including pieces that hang off the edge), hazards and knock-back pieces, terrain meshes, decor, drawing
- `js/cars.js`: rigid-body car physics, popped tyres, collisions, AI driver, the seven car models
- `js/people.js`: the wobbly drivers and co-drivers, hats, and crews thrown out of wrecks
- `js/weapons.js`: guns, aiming and hit-testing (tyres, heads, body), grenades and rockets, damage and lasting effects, AI gunners
- `js/shop.js`: the garage, coins and saving
- `js/net.js`: online rooms (MQTT message server by default, PeerJS with `?net=peer`, BroadcastChannel with `?net=local`)
- `js/audio.js`: all the sound, generated live: an engine with gears, tyre squeal and wind, crunchy crashes, a crowd that cheers near the grandstands, and a little synth band for the music
- `js/game.js`: game flow, online lobby and sync, cameras, HUD, effects, input

**Updates:** every file loads with a build number (`window.BUILD` in `index.html`, matched by `version.json`), and the menu checks `version.json` and reloads itself when a newer build is online. Nobody has to hard-refresh, and online play refuses to mix different versions. When you change the game, bump the build in both places.

`?fast=4` speeds the game up and `?auto` starts a match with 4 AI drivers. Both are handy for testing.

## Sound

The engine, crashes, horns and the rev at the start use recorded sounds (in `audio/`, about 125 KB in all, loaded in the background); everything else is made live in the browser, and the made-up versions stand in until the recordings arrive. The engine is two recorded loops, a low one and a high, race-car one, pitched with the revs and crossfaded as they rise. It has gears: the revs climb, drop on each upshift and climb again, the note opens up when you're on the throttle, and you hear the tyres squeal when you slide and the wind at speed. Crashes are a thump, a crunch of metal and bits rattling away, scaled by how hard you hit. You hear the other cars' engines as they come past (louder as they get close, pitch rising as they close on you), a turbo hiss on each gear change, a thud when you land a jump and a metal grind when you scrape along a rail or wall. Near a grandstand you hear the crowd murmur, and it swells into cheers and whistles as cars go past. The music is a short loop played by a little synth band: calm in the menus and garage, with drums and an arpeggio once the race starts. **N** turns the music off and on, **B** mutes everything, and there are buttons for both on the main menu. Your choice is remembered.

## Balance

Traps and guns are tuned with a headless simulator that plays hundreds of AI-only races and counts what each trap and gun does: how often a pass through a trap wrecks a car, the damage per pass, each gun's hit rate, damage per shot and kills. The first run showed traps were far too weak (89% of cars finished every race and most traps never wrecked anyone), so the deadly traps now do much more damage, spikes and shredders grab your tyres and slow you right down, knock-back traps hit 45% harder, trapdoors stay open longer and cannonballs fly faster. Guns that rarely hit got bigger hit areas, and weak guns do more damage.

## Sound credits

Recorded sounds from Pixabay (Pixabay Content License): car crash and car honk by Dragon Studio, car horn by Universfield, engine roaring by Dragon Studio, and "auto5" and "crash scene during Le Mans" by freesound_community. They were trimmed, made mono and the engine ones turned into seamless loops.

## Party extras
- **Emotes**: press 1 to 6 to pop an emoji over your car that everyone sees (😂 😡 👋 🔥 😱 🤡). The bots gloat when they wreck you
- **Horn**: H, and everyone nearby hears it (each car has its own horn)
- **Nemesis**: whoever wrecks you gets a red 😈 tag. Wreck them back for a revenge bonus
- **Awards** at the end of a match: Demolition Expert, Professional Crash Dummy, Biggest Air, Speed Demon, Trigger Happy, Trap Master, Served Cold

## Damage you can see
Hits leave crumpled dents where you were hit, the windscreen cracks, white steam turns to black smoke and then fire, a wheel starts wobbling on its hub before it comes off, and bumpers, the bonnet, doors and mirrors fly off.
