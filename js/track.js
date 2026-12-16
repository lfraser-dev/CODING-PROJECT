'use strict';
// A track is a smooth centre line (x, z, height, half-width). The road is a continuous ribbon
// around it with grass verges, banked corners, jumps (some of them big drops) and special sections:
// icy bobsled halfpipes, wall-ride banks, the rocking spinning tube and log rollers you drive on top of.
// A coarse grid (4-unit cells) is kept for the AI's route map and fast lookups.

const CELL = 4;
const SHOULDER = 6, KICK = 20, KICK_H = 4.2, GAP = 12;

// jumps: [where 0..1, how far the road drops after the gap]
// sections: [type, from 0..1, to 0..1]
//   ice (icy bobsled halfpipe) | wallride | spin (twisting tube) | roller (giant log you drive on top of)
//   drawbridge (two halves that lift up and drop back down: time it, or jump it) | bouncy (a bouncy castle you hop along)
//   boulder (a giant boulder that keeps rolling down the hill at you)
// Every track is scaled up by MAP_SCALE when it's built.
const MAP_SCALE = 1.3;
const DAY = { sky: ['#3478d1', '#cfe6ff'], sun: [1.05, .98, .88], grass: ['#5c9a44', '#6ca650'], lip: '#557f3a', dirt: ['#6b4d33', '#4b3626'], tree: ['#2c6b3a', '#377a43', '#468a4c'], trunk: '#7a5232', rail: '#ff4d5e', back: 'islands' };
// each track's look: ground and tree colours, which trees grow, and what stands by the road (pieces.js draws them)
const THEMES = {
  sky: { trees: ['pine', 'round'], prop: 'flags' },
  alpine: { grass: ['#5fa04a', '#68aa52'], lip: '#4f9040', tree: ['#24603e', '#2b6e46', '#337a4f'], trees: ['pine', 'pine', 'poplar'], prop: 'rocks', sky: ['#2f74cf', '#d6ebff'] },
  falls: { grass: ['#5a9e48', '#68aa52'], lip: '#4c843c', tree: ['#2f7440', '#3b8549', '#4d9653'], trees: ['round', 'round', 'pine', 'poplar'], prop: 'ferns', sky: ['#2c7ad6', '#d2ecff'] },
  snow: { grass: ['#eef4fa', '#e2ebf4'], lip: '#cddbea', dirt: ['#8a96a6', '#6b7686'], tree: ['#2e5e4a', '#356b53', '#3d7a5e'], trunk: '#5a4032', trees: ['snowpine'], prop: 'snowmen', sky: ['#4a86d0', '#e6f2ff'] },
  desert: { grass: ['#e2b47a', '#d8a86a'], lip: '#c98f55', dirt: ['#b95a32', '#8c3f22'], tree: ['#4e8f3c', '#5a9e44', '#447f34'], trunk: '#8a6a4a', trees: ['cactus'], prop: 'desert', sky: ['#3f8ad8', '#ffe6c2'], rail: '#ff8a1f' },
  castle: { grass: ['#4f9a3f', '#58a347'], dirt: ['#6e5a46', '#4f4033'], trees: ['pine', 'round'], prop: 'banners' },
  farm: { grass: ['#74a850', '#83b45b'], lip: '#5f8f42', tree: ['#356f3a', '#427f43', '#2c6334'], trees: ['round', 'round', 'poplar'], prop: 'farm' },
  air: { grass: ['#5a9e48', '#68aa52'], lip: '#4c843c', tree: ['#2c6b3a', '#377a43', '#468a4c'], trees: ['pine', 'round', 'poplar'], prop: 'flags', sky: ['#2c7ad6', '#d2ecff'] },
  rail: { grass: ['#7aa65a', '#83af62'], lip: '#6a9450', dirt: ['#6b5a4a', '#4b3f33'], trees: ['pine', 'round'], prop: 'signals' },
  neon: { night: 1, sky: ['#070424', '#34186a'], sun: [.62, .58, .95], grass: ['#1a1636', '#211c42'], lip: '#2c2558', dirt: ['#2c2840', '#1d1a30'], tree: ['#2a1f5a', '#33246a', '#1f6a7a'], trunk: '#2a2440', trees: ['round'], prop: 'neon', rail: '#33e6ff' },
  volcano: { grass: ['#3d3532', '#463c38'], lip: '#2f2826', dirt: ['#2c2422', '#1e1817'], tree: ['#3a3328', '#433a2e', '#2f2a22'], trunk: '#1c1512', trees: ['pine'], prop: 'rocks', sky: ['#3b2228', '#e3925e'], sun: [1.12, .82, .62], rail: '#ff6a1f' },
  mine: { grass: ['#7f9a4e', '#8aa457'], lip: '#6f8a42', dirt: ['#8a6a48', '#6a4e34'], tree: ['#2a5e3a', '#326a42', '#3a744a'], trunk: '#4a3626', trees: ['pine', 'pine', 'poplar'], prop: 'mine', sky: ['#3d82d6', '#e2efff'], sun: [1.1, 1.02, .9], rail: '#ffb21f' },
  dam: { grass: ['#5fa04a', '#68aa52'], lip: '#4f9040', tree: ['#24603e', '#2b6e46', '#337a4f'], trees: ['pine', 'pine', 'round'], prop: 'rocks', sky: ['#2f74cf', '#d6ebff'] },
  city: { sky: ['#24306a', '#f09a6a'], sun: [1.02, .8, .66], grass: ['#5a5e66', '#52565e'], lip: '#45484f', dirt: ['#4a4d54', '#35373c'], tree: ['#2f5a3a', '#376642', '#2a5034'], trunk: '#3a2e24', trees: ['round'], prop: 'city', rail: '#ffd23a' },
  beach: { grass: ['#ead6a0', '#e2cc90'], lip: '#d3bc80', dirt: ['#c9a874', '#a8885a'], tree: ['#3f9a3a', '#4aa842', '#358a32'], trunk: '#8a6a44', trees: ['palm'], prop: 'beach', sky: ['#1f8ad6', '#c4ecff'], sun: [1.12, 1.04, .92] },
  sat: { night: 1, sky: ['#000000', '#04050c'], sun: [1.15, 1.08, 1], grass: ['#3e4651', '#454e5a'], lip: '#2a3038', dirt: ['#c9a24a', '#a8862f'], tree: ['#9aa1ab', '#8f96a0', '#868d97'], trunk: '#5a6068', trees: [], prop: 'sat', rail: '#ffb02a' },
  moon: { night: 1, sky: ['#000000', '#0a0a16'], sun: [1, 1, 1.02], grass: ['#9c9ca2', '#909096'], lip: '#7c7c82', dirt: ['#6e6e74', '#56565b'], tree: ['#9c9ca2', '#909096', '#88888e'], trunk: '#6e6e74', trees: [], prop: 'moon', rail: '#33e6ff' },
  jungle: { grass: ['#3d7a33', '#46863a'], lip: '#36682b', dirt: ['#5a4030', '#3e2c20'], tree: ['#1f5a2a', '#2a6b30', '#3a7d36'], trunk: '#6a5040', trees: ['jungle', 'jungle', 'jungle', 'palm', 'round', 'fern'], prop: 'jungle', sky: ['#4f92c4', '#e4f2dc'], sun: [1.08, 1.0, .84], rail: '#d9a441' },
  wind: { grass: ['#86ad58', '#93b862'], lip: '#6f9447', tree: ['#4f8238', '#5c8f3f', '#436f31'], trees: ['poplar', 'round'], prop: 'windmills' },
};
const TRACKS = [
  {
    name: 'Skyway', theme: 'sky', desc: 'Log roller, wall ride, spinning tube and a long icy bobsled. Three jumps.',
    pts: [[0,0,0,15],[0,90,2,15],[20,180,8,15],[80,240,12,16],[170,250,12,16],[240,210,8,15],[260,140,4,15],[300,80,0,16],
      [370,60,0,16],[440,90,6,15],[470,160,10,15],[450,240,14,15],[400,300,16,16],[320,330,16,16],[230,340,14,15],[150,360,12,15]],
    jumps: [[.35, 0], [.62, 7], [.89, 0]],
    sections: [['roller', .15, 0], ['wallride', .27, .33], ['spin', .5, 0], ['ice', .66, .85]],
  },
  {
    name: 'Twin Peaks', theme: 'alpine', desc: 'Two huge climbs, a log roller, an icy bobsled, a wall ride and a drop.',
    pts: [[0,0,0,16],[0,90,6,16],[-25,170,16,14],[10,240,26,14],[80,270,32,15],[160,250,30,15],[200,180,20,16],[205,100,10,17],
      [240,40,6,16],[310,20,8,15],[370,60,16,14],[390,140,26,14],[360,220,32,15],[380,300,24,16],[450,330,14,16],[520,320,8,16]],
    jumps: [[.38, 0], [.68, 9], [.9, 0]],
    sections: [['roller', .2, 0], ['ice', .42, .57], ['spin', .62, 0], ['wallride', .76, .82]],
  },
  {
    name: 'The Big Drop', theme: 'air', desc: 'All airtime. Start way up high and throw yourself off mega kickers and huge drops all the way down. Eight giant kickers and some enormous drops.',
    pts: [[0,0,170,18],[0,90,166,18],[30,170,160,19],[100,210,154,20],[190,210,148,20],[250,160,140,18],[260,80,132,17],[300,15,124,17],
      [380,0,116,18],[450,40,108,18],[470,130,100,18],[440,210,92,18],[360,250,84,18],[280,280,76,18],[220,340,68,20],[250,420,60,20],[330,440,54,20]],
    jumps: [[.08, 0, 1.4], [.2, 22, 1.2], [.32, 0, 1.6], [.44, 36, 1.5], [.56, 14, 1.3], [.68, 0, 1.7], [.8, 26, 1.4], [.92, 10, 1.2]],
    sections: [['roller', .62, 0]],
  },

  {
    name: 'Ice Caves', theme: 'snow', desc: 'Three icy bobsled runs, a spinning tube and a log roller.',
    pts: [[0,0,0,15],[0,80,0,15],[40,150,-4,15],[110,170,-8,15],[170,130,-10,14],[180,60,-12,14],[230,0,-14,15],[310,-10,-14,15],
      [360,40,-10,15],[360,120,-6,15],[320,190,-4,15],[350,260,-2,16],[430,270,0,16],[490,230,2,16]],
    jumps: [[.35, 0], [.6, 5], [.9, 0]],
    sections: [['ice', .06, .3], ['roller', .42, 0], ['ice', .52, .62], ['spin', .7, 0], ['ice', .8, .88]],
  },
  {
    name: 'Canyon Rush', theme: 'desert', desc: 'A narrow bridge, a log roller, a wall ride, an icy bobsled and a drop.',
    pts: [[0,0,10,16],[0,90,10,16],[50,160,14,16],[130,170,18,12],[200,140,22,8],[250,80,22,8],[300,30,18,14],[370,20,14,16],
      [430,70,10,16],[440,150,8,16],[400,220,6,15],[330,250,4,15],[270,300,2,16],[290,370,0,16],[360,400,0,16]],
    jumps: [[.25, 0], [.47, 10], [.66, 0]],
    sections: [['roller', .12, 0], ['wallride', .33, .38], ['spin', .56, 0], ['ice', .69, .86]],
  },
  {
    name: 'Castle Rampage', theme: 'castle', desc: 'Storm the castle: over the drawbridge, under a portcullis that slams shut, across the courtyard while catapults lob boulders at you (watch for the red circles), up onto the narrow battlements, then back out through the second gate and the moat. The catapults outside have you in range too.',
    pts: [[0.0,0.0,10,15],[-0.2,16.0,10,15],[-0.5,32.0,10,15],[-0.7,48.1,10,15],[-0.7,64.1,10,15],[-0.4,80.1,10,15],[0.3,96.1,10,15],[1.0,112.1,10,15],[1.9,128.1,10,15],[4.1,144.0,10,15],[9.5,159.0,10.2,15],[19.0,171.9,10.7,15],[31.3,182.0,11.4,15],[45.4,189.6,11.9,15],[60.5,195.1,12,15],[76.2,198.2,12,15],[92.2,199.2,12,16.2],[108.2,199.4,12,19.5],[124.2,199.5,12,21.9],[140.2,200.0,12,22],[156.2,200.5,12,22],[172.3,200.6,12,22],[188.3,200.9,12,22],[204.2,202.5,12,21.9],[219.7,206.7,12,19.6],[234.1,213.5,12,16.3],[247.3,222.6,12,15],[258.3,234.2,12.2,15],[265.7,248.3,14.4,15],[269.5,263.9,18.2,15],[270.6,279.9,22.6,15],[269.0,295.8,26.6,15],[263.8,310.9,29.4,15],[255.4,324.5,30,12.5],[244.4,336.1,30,12.5],[231.4,345.3,30,12.5],[216.6,351.6,30,12.5],[201.2,355.8,30,12.5],[185.4,358.7,30,12.5],[169.5,360.9,30,12.5],[153.6,362.6,30,12.5],[137.6,363.6,30,12.5],[121.6,363.8,30,12.5],[105.6,363.5,30,12.5],[89.6,362.7,30,12.5],[73.6,361.5,30,12.5],[57.6,360.1,30,12.5],[41.7,358.2,29.3,15],[26.0,355.1,25.9,15],[10.7,350.3,21.1,15],[-3.7,343.4,16.3,15],[-17.2,334.7,12.8,15],[-29.4,324.3,12,15],[-39.8,312.2,12,15],[-47.8,298.3,12,15],[-53.4,283.3,12,15],[-57.7,267.9,12,15],[-61.4,252.3,12,15],[-64.3,236.6,12,15],[-65.5,220.6,12,15],[-66.7,204.6,12.4,15],[-69.3,188.8,14.2,15],[-74.9,173.8,16.9,15],[-83.8,160.5,19.9,15],[-94.0,148.2,22.8,15],[-103.8,135.5,25.0,15],[-111.4,121.5,26.0,15],[-116.3,106.2,26,15],[-119.9,90.6,26,15],[-122.2,74.7,25.7,15],[-123.2,58.7,24.3,15],[-122.4,42.8,22.1,15],[-118.8,27.2,19.6,15],[-112.8,12.3,17.5,15],[-105.6,-2.0,16.2,15],[-97.7,-16.0,16,15],[-90.0,-30.0,16,15]],
    jumps: [],
    catapults: [[.25, 1], [.3, -1], [.82, 1], [.88, -1], [.94, 1]],
    sections: [['drawbridge', .09, 0], ['portcullis', .175, 0], ['court', .19, .345], ['wall', .44, .6], ['portcullis', .685, 0], ['drawbridge', .775, 0]],
  },
  {
    name: 'Rolling Hills', theme: 'farm', desc: 'A rollercoaster through the countryside: crest after crest that throw you into the air if you keep it pinned. Giant hay bales come rolling down the hills at you, and halfway round there is a river to splash through.',
    pts: [[0.0,0.0,26.0,16],[-0.7,16.0,26.8,16],[-1.6,32.0,27.6,16],[-2.4,47.9,28.4,16],[-2.9,63.9,29.2,16],[-2.8,79.9,29.5,16],[-1.9,95.9,29.8,16],[0.4,111.7,33.0,16],[4.1,127.3,36.2,16],[8.8,142.6,34.7,16],[14.5,157.5,28.2,16],[21.3,172.0,23.5,16],[29.4,185.8,26.8,16],[38.9,198.6,34.6,16],[49.7,210.3,39.8,16],[61.8,220.9,37.5,16],[74.7,230.3,29.4,16],[88.5,238.3,22.4,16],[103.1,244.9,22.5,16],[118.4,249.6,28.9,16],[134.2,252.1,35.3,16],[150.2,252.6,35.1,16],[166.1,251.7,27.9,16],[182.0,249.5,19.4,16],[197.6,246.3,16.6,16],[213.1,242.2,21.3,16],[228.2,237.1,28.5,16],[243.0,230.8,31.0,16],[257.2,223.5,26.0,16],[270.9,215.2,17.3,16],[283.7,205.7,12.4,16],[295.5,194.9,15.3,16],[305.3,182.3,23.0,16],[311.3,167.5,28.3,16],[315.2,152.0,26.3,16],[318.7,136.4,18.7,16],[323.6,121.2,12.5,16],[331.9,107.6,13.5,16],[342.6,95.7,20.9,16],[354.3,84.8,27.6,16],[367.1,75.3,27.5,16],[380.9,67.2,23.3,16],[395.7,61.2,22.0,16],[411.4,57.9,23.8,16],[427.3,57.0,25.0,16],[443.3,57.9,26.5,16],[459.1,60.3,29.9,16],[474.6,64.2,30.0,16],[489.6,69.8,25.0,16],[503.6,77.6,21.2,16],[516.4,87.1,24.6,16],[528.0,98.1,33.0,16],[538.2,110.4,39.1,16],[546.9,123.8,37.5,16],[553.5,138.4,30.2,16],[558.2,153.7,24.1,16],[561.3,169.3,24.9,16],[562.8,185.3,32.0,16],[562.7,201.3,39.0,16],[560.6,217.1,39.4,16],[556.3,232.5,32.7,16],[550.2,247.3,24.6,16],[542.7,261.4,22.1,16],[533.8,274.7,27.0,16],[523.7,287.1,34.3,16],[512.2,298.2,36.8,16],[498.7,306.7,31.6,16],[483.6,311.8,22.7,16],[467.9,315.2,17.4,16],[452.2,318.2,19.8,16],[436.8,322.2,27.0,16],[422.2,328.7,31.7,16],[409.1,337.8,29.0,16],[396.7,348.0,20.7,16],[385.2,359.1,13.7,16],[374.7,371.2,13.9,16],[365.9,384.5,20.6,16],[360.2,399.4,27.4,16],[359.2,415.3,27.9,16],[361.9,431.0,21.4,16],[367.1,446.1,13.8,16],[374.4,460.4,12.0,16],[383.7,473.4,17.7,16],[395.3,484.3,26.1,16],[408.9,492.6,29.8,16],[423.6,498.9,25.6,16],[438.9,503.6,19.5,16],[454.5,507.0,18.4,16],[470.4,509.3,21.9,16],[486.4,510.1,25.4,16],[502.3,508.7,26.0,16],[518.0,505.9,26.4,16],[533.6,502.4,27.3,16],[549.1,498.3,28.1,16],[564.5,494.0,28.8,16],[580.0,490.0,29.5,16]],
    jumps: [[.84, 0]],
    sections: [['hay', .2, .29], ['ford', .456, .466], ['hay', .6, .69]],
  },
  {
    name: 'Express Junction', theme: 'rail', desc: 'Race through Grand Central with the express coming at you head-on down the middle of the station street, then dodge five shunting freight trains sliding across the road in the container yard, like the world\'s worst game of Frogger. One more level crossing before the finish.',
    pts: [[0,0,4,16],[0,100,4,16],[30,190,6,16],[100,240,8,16],[190,250,8,16],[280,252,8,16],[370,250,8,16],[440,230,8,16],[500,180,8,16],[530,110,10,16],
      [540,20,10,16],[620,0,8,16],[680,50,6,16],[690,140,4,16],[650,220,4,16],[680,300,4,16]],
    jumps: [[.5, 6], [.95, 0]],
    sections: [['street', .24, .44], ['yard', .57, .65], ['train', .8, 0]],
  },
  {
    name: 'Pinball Palace', theme: 'neon', desc: 'Midnight inside a giant pinball machine, and you are the ball. Four tilted tables run downhill through pop bumpers, slingshots and drop targets; at the bottom of each, a pair of giant flippers fires you up through the air onto the next table.',
    pts: [[0.0,0.0,40.0,17],[-0.9,27.9,40.0,17],[-1.7,55.9,40.0,17],[-1.7,83.8,40.0,17],[0.2,111.7,38.6,17],[4.4,139.3,37.1,17],[10.7,166.5,35.6,17],[20.9,192.5,34.1,17],[36.1,215.9,32.6,17],[55.3,236.1,31.1,17],[77.6,252.9,29.6,17],[102.4,265.7,28.1,17],[129.1,274.0,26.6,17],[156.6,278.7,25.2,17],[184.5,280.0,25.8,17],[212.3,277.6,33.6,17],[239.6,271.8,41.5,17],[265.8,262.1,42.9,17],[289.5,247.4,41.2,17],[310.0,228.5,39.6,17],[326.7,206.1,37.9,17],[337.0,180.3,36.3,17],[340.6,152.6,34.6,17],[340.3,124.7,33.0,17],[334.9,97.4,31.3,17],[325.1,71.2,29.7,17],[319.7,44.0,28.0,17],[326.2,16.9,35.8,17],[339.4,-7.7,43.6,17],[358.0,-28.4,47.3,17],[382.4,-41.7,45.6,17],[409.4,-48.5,44.0,17],[437.3,-50.1,42.3,17],[464.9,-46.0,40.7,17],[491.3,-37.1,39.0,17],[515.6,-23.4,37.4,17],[535.3,-3.7,35.7,17],[549.5,20.3,34.1,17],[559.1,46.5,32.4,17],[563.8,74.0,37.9,17],[564.1,101.9,45.7,17],[561.6,129.7,51.6,17],[555.4,156.9,49.8,17],[544.5,182.6,48.0,17],[533.9,208.5,46.1,17],[530.2,236.0,44.3,17],[534.8,263.5,42.5,17],[545.1,289.4,40.7,17],[561.8,311.6,38.8,17],[586.2,324.9,38.0,17],[613.0,333.0,38.0,17],[640.0,340.0,38.0,17]],
    jumps: [],
    sections: [['pinball', .06, .27], ['pingap', .27, .32], ['pinball', .32, .51], ['pingap', .51, .56], ['pinball', .56, .75], ['pingap', .75, .8], ['pinball', .8, .95]],
  },
  {
    name: 'Turbine Ridge', theme: 'wind', desc: 'A road along the top of a windy ridge, right through a wind farm. Giant turbines straddle the road and their blades sweep down across it: time your run between them. On the narrow exposed stretches, gusts of crosswind shove you sideways.',
    pts: [[0.0,0.0,40.0,16],[1.2,27.8,45.7,16],[2.2,55.6,50.5,16],[1.7,83.5,53.5,16],[-2.5,110.9,54.6,16],[-13.0,136.7,54.0,16],[-24.4,162.0,52.1,16],[-30.0,189.1,50.0,16],[-24.7,216.4,48.4,16],[-13.2,241.7,47.9,16],[3.5,263.9,48.6,11],[25.6,280.6,50.1,11],[51.1,291.6,51.8,11],[78.1,298.2,52.8,11],[105.9,299.8,52.3,11],[133.3,295.5,49.9,11],[159.7,286.6,45.8,16],[184.3,273.8,40.4,16],[204.3,254.8,34.5,16],[218.0,230.5,29.4,16],[232.7,207.0,25.6,16],[254.8,190.2,23.9,16],[280.0,178.5,24.1,16],[306.9,171.5,25.9,16],[334.6,170.0,28.4,16],[362.2,173.5,30.8,16],[389.0,180.9,32.3,16],[414.3,192.4,32.6,16],[437.1,208.4,31.8,16],[456.4,228.3,30.5,16],[470.9,252.0,29.4,11],[479.6,278.4,29.4,11],[483.5,305.9,31.0,11],[481.6,333.6,34.5,11],[471.1,359.3,39.4,11],[454.4,381.4,45.1,16],[434.0,400.3,50.5,16],[410.2,414.6,54.8,16],[383.0,420.4,57.2,16],[355.4,423.5,57.5,16],[328.6,430.6,55.9,16],[303.5,442.7,53.2,16],[279.9,457.4,50.2,16],[261.2,477.7,47.8,16],[254.9,504.6,46.4,16],[257.8,532.2,46.3,16],[268.4,557.8,47.1,16],[288.6,576.7,48.1,16],[313.2,589.5,48.5,16],[339.7,597.9,47.6,16],[367.3,601.1,45.0,16],[395.0,598.9,40.7,16],[422.5,594.6,35.4,16],[450.0,590.0,29.9,16]],
    jumps: [[.4, 0], [.83, 6]],
    sections: [['gust', .18, .29], ['gust', .55, .65]],
    turbines: [.1, .33, .47, .71, .78, .9],
  },
  {
    name: 'Rush Hour', theme: 'city', desc: 'An elevated motorway through a city at night, and you are on the wrong side of it. On both long straights the traffic comes straight at you: lorries, buses and cars, three lanes of them. Pick a gap.',
    pts: [[0.0,0.0,40,17],[0.0,14.0,40,17],[0.0,28.0,40,17],[0.0,41.9,40,21],[0.0,55.9,40,21],[0.0,69.9,40,21],[0.0,83.9,40,21],[0.0,97.9,40,21],[-0.0,111.8,40,21],[-0.1,125.8,40,21],[-0.2,139.8,40,21],[-0.3,153.8,40,21],[-0.4,167.8,40,21],[-0.3,181.7,40,21],[-0.1,195.7,40,21],[0.2,209.7,40,21],[0.2,223.7,40,21],[0.2,237.6,40,21],[0.3,251.6,40,21],[0.8,265.6,40,21],[1.8,279.5,40,21],[3.7,293.4,40,21],[6.7,307.0,40,17],[10.6,320.5,40,17],[15.3,333.6,40,17],[21.3,346.2,40,17],[28.8,358.0,40,17],[38.2,368.3,40,17],[49.2,377.0,40,17],[61.3,383.8,40,17],[74.2,389.2,40,17],[87.6,393.4,40,17],[101.2,396.6,40,17],[114.9,399.2,40,17],[128.8,401.0,40,17],[142.7,402.0,40.2,17],[156.7,402.2,41.5,17],[170.7,402.1,43.6,17],[184.6,401.6,46.1,17],[198.6,401.1,48.7,17],[212.6,400.6,50.7,17],[226.5,400.2,51.9,17],[240.5,400.0,52,17],[254.5,400.2,52,17],[268.5,400.6,52,17],[282.4,401.1,52,17],[296.4,401.7,52,17],[310.4,402.1,52,17],[324.4,402.2,52,17],[338.3,401.9,52,17],[352.3,400.9,52,17],[366.1,399.0,52,17],[379.9,396.4,52.0,17],[393.4,393.1,51.0,17],[406.7,388.7,49.0,17],[419.5,383.2,46.5,17],[431.6,376.2,44.0,17],[442.7,367.7,41.7,17],[452.4,357.6,40.3,17],[460.7,346.4,40,17],[467.7,334.3,40,21],[473.4,321.5,40,21],[477.8,308.3,40,21],[481.1,294.7,40,21],[482.6,280.8,40,21],[483.0,266.8,40,21],[482.5,252.9,40,21],[481.8,238.9,40,21],[480.9,225.0,40,21],[480.2,211.0,40,21],[480.0,197.0,40,21],[480.4,183.0,40,21],[481.0,169.1,40,21],[481.6,155.1,40,21],[482.1,141.1,40,21],[482.2,127.2,40,21],[481.6,113.2,40,21],[479.9,99.3,40,21],[477.3,85.6,40,21],[474.2,72.0,40,21],[470.2,58.6,40,21],[465.3,45.5,40,21],[459.1,33.0,40,17],[451.2,21.5,40,17],[441.4,11.5,40,17],[430.0,3.4,40,17],[417.6,-3.0,40,17],[404.6,-8.1,40,17],[391.2,-12.2,40,17],[377.6,-15.5,40,17],[363.9,-17.9,40,17],[350.0,-19.3,40,17],[336.0,-20.1,40,17],[322.0,-20.5,40,17],[308.1,-20.5,40,17],[294.1,-20.3,40.3,17],[280.1,-20.0,41.7,17],[266.1,-19.6,43.6,17],[252.2,-19.0,45.7,17],[238.2,-17.9,47.3,17],[224.4,-16.2,48.0,17],[210.7,-13.4,48,17],[197.5,-8.9,48,17],[185.9,-1.1,48,17],[176.0,8.7,47.9,17],[166.5,19.0,47.0,17],[155.7,27.8,45.6,17],[142.2,30.5,43.9,17],[128.6,27.4,42.2,17],[116.1,21.2,40.9,17],[104.5,13.4,40.1,17],[93.9,4.4,40,17],[84.6,-6.1,40,17],[76.2,-17.2,40,17],[68.1,-28.6,40,17],[60.0,-40.0,40,17]],
    jumps: [],
    sections: [['traffic', .03, .17], ['traffic', .535, .69]],
  },
  {
    name: 'Pirate Cove', theme: 'beach', desc: 'A pirate island. Along the beach road, where the kraken lurks just offshore and slams its tentacles across the road, then up over the headland. Over the cliff top and down to the harbour and the pier, with the pirate ship in the bay firing its cannons at you all the way.',
    pts: [[0.0,0.0,7.0,16],[4.1,13.4,7.1,16],[7.8,26.9,7.3,16],[11.9,40.3,7.8,16],[16.6,53.5,8.2,16],[22.1,66.3,8.4,16],[29.0,78.5,8.5,16],[37.5,89.6,8.5,16],[46.9,100.0,8.4,16],[57.0,109.7,8.2,16],[67.7,118.7,8.0,16],[78.9,127.1,7.7,16],[90.7,134.7,7.3,16],[102.9,141.5,7.0,16],[115.7,147.2,6.6,16],[128.9,151.9,6.3,16],[142.3,155.8,6.0,16],[155.9,159.1,5.7,16],[169.6,161.9,5.6,16],[183.5,164.1,5.5,16],[197.4,165.7,5.5,16],[211.3,166.2,5.6,16],[225.3,165.4,5.8,16],[239.2,163.6,6.1,16],[253.0,161.3,6.4,16],[266.8,158.7,6.8,16],[280.4,155.6,8.3,16],[293.9,151.9,10.5,16],[307.3,147.8,13.1,16],[320.6,143.3,15.5,16],[333.8,138.7,17.5,16],[347.0,133.9,18.4,16],[360.1,129.1,18.5,16],[373.1,123.8,18.5,16],[385.8,117.9,18.4,16],[398.0,111.2,18.2,16],[409.9,103.7,17.9,16],[421.3,95.7,17.6,16],[432.4,87.1,17.2,16],[442.9,77.9,16.9,16],[452.9,68.0,16.5,16],[462.1,57.5,16.2,16],[470.5,46.3,16.8,16],[478.2,34.6,18.8,16],[485.2,22.5,21.7,16],[491.6,10.0,24.8,16],[497.3,-2.8,27.5,16],[502.1,-15.9,29.4,16],[506.2,-29.3,29.9,16],[509.5,-42.9,30.1,16],[511.4,-56.8,30.5,16],[511.4,-70.8,30.8,16],[508.8,-84.5,31.2,16],[503.6,-97.5,31.1,16],[496.6,-109.6,28.6,16],[488.2,-120.8,24.2,16],[478.9,-131.3,19.0,16],[468.9,-141.0,14.0,16],[458.0,-149.8,10.1,16],[446.4,-157.6,8.5,16],[434.2,-164.6,8.3,16],[421.7,-170.9,8.1,16],[408.9,-176.5,7.8,16],[395.8,-181.5,7.5,16],[382.5,-185.9,7.1,16],[369.1,-189.7,6.8,16],[355.4,-193.0,6.4,16],[341.7,-195.7,6.1,16],[327.9,-198.0,5.8,16],[314.0,-199.6,5.6,16],[300.0,-200.7,5.5,16],[286.0,-201.2,5.5,16],[272.0,-201.2,5.6,16],[258.1,-200.6,5.7,16],[244.1,-199.2,5.9,16],[230.3,-197.1,6.2,16],[216.6,-194.1,6.5,16],[203.3,-189.8,6.9,16],[190.3,-184.6,7.3,16],[177.6,-178.7,7.6,16],[165.0,-172.6,7.9,16],[152.6,-166.2,8.2,16],[140.0,-160.0,8.4,16]],
    ship: [250, -20], sea: 2.5,
    shots: [.07, .14, .22, .6, .67, .76, .9],
    jumps: [],
    sections: [['kraken', .09, 0, 0], ['kraken', .2, 0, 0], ['kraken', .36, 0, 0], ['pier', .77, .85], ['kraken', .92, 0, 0]],
  },

  {
    name: 'Moon Base', theme: 'moon', desc: 'Racing on the Moon. Gravity is less than half of normal, so every crest throws you into a long floaty jump, and the four big jumps go on for ever. Meteors keep slamming into the track: watch for the red circles. Earth is watching.',
    pts: [[0.0,0.0,40.0,17],[-0.6,13.9,42.7,17],[-1.5,27.9,45.1,17],[-2.5,41.8,46.9,17],[-3.4,55.7,48.1,17],[-4.0,69.6,48.5,17],[-4.4,83.6,48.2,17],[-4.4,97.5,47.4,17],[-3.8,111.5,46.2,17],[-2.6,125.4,44.9,17],[-0.2,139.1,43.8,17],[3.3,152.6,43.0,17],[7.5,165.9,42.7,17],[12.4,179.0,42.9,17],[17.9,191.8,43.5,17],[24.1,204.3,44.3,17],[31.2,216.3,45.1,17],[39.1,227.8,45.6,17],[48.1,238.5,45.7,17],[58.0,248.3,45.1,17],[69.0,256.9,43.8,17],[80.8,264.4,41.9,17],[93.1,270.8,39.5,17],[105.9,276.4,36.9,17],[119.0,281.1,34.4,17],[132.5,284.8,32.2,17],[146.1,287.7,30.6,17],[160.0,289.5,29.8,17],[173.9,290.1,29.7,17],[187.8,289.4,30.4,17],[201.7,287.6,31.8,17],[215.3,284.8,33.5,17],[228.8,281.3,35.3,17],[242.1,277.0,36.9,17],[255.2,272.1,38.2,17],[267.9,266.5,39.0,17],[280.4,260.2,39.3,17],[292.4,253.1,39.1,17],[303.8,245.1,38.6,17],[314.3,235.9,38.0,17],[323.7,225.6,37.6,17],[332.1,214.4,37.7,17],[339.5,202.6,38.2,17],[345.9,190.2,39.3,17],[351.3,177.4,41.0,17],[355.6,164.1,43.1,17],[358.6,150.5,45.4,17],[360.0,136.6,47.6,17],[358.9,122.8,49.4,17],[353.8,109.8,50.6,17],[346.2,98.1,51.0,17],[337.5,87.2,50.6,17],[328.3,76.7,49.4,17],[319.3,66.0,47.6,17],[310.9,54.9,45.4,17],[304.0,42.8,43.1,17],[299.9,29.5,41.0,17],[298.8,15.6,39.3,17],[299.0,1.7,38.2,17],[300.5,-12.2,37.7,17],[303.0,-25.9,37.6,17],[306.6,-39.4,38.0,17],[311.5,-52.4,38.6,17],[317.9,-64.8,39.1,17],[326.2,-76.1,39.3,17],[336.6,-85.3,39.0,17],[348.4,-92.7,38.2,17],[361.0,-98.6,36.9,17],[374.2,-103.2,35.3,17],[387.7,-106.9,33.5,17],[401.4,-109.5,31.8,17],[415.2,-111.1,30.4,17],[429.1,-111.7,29.7,17],[443.1,-110.9,29.8,17],[456.8,-108.6,30.6,17],[470.2,-104.6,32.2,17],[483.1,-99.4,34.4,17],[495.7,-93.4,36.9,17],[507.8,-86.5,39.5,17],[519.5,-78.8,41.9,17],[530.7,-70.5,43.8,17],[541.2,-61.4,45.1,17],[551.0,-51.4,45.7,17],[559.6,-40.5,45.6,17],[566.7,-28.4,45.1,17],[572.1,-15.6,44.3,17],[576.1,-2.2,43.5,17],[579.0,11.4,42.9,17],[580.8,25.2,42.7,17],[581.8,39.2,43.0,17],[582.0,53.1,43.8,17],[581.3,67.0,44.9,17],[579.8,80.9,46.2,17],[576.6,94.5,47.4,17],[571.8,107.5,48.2,17],[565.8,120.2,48.5,17],[559.2,132.4,48.1,17],[552.1,144.4,46.9,17],[544.6,156.2,45.1,17],[537.1,168.0,42.7,17],[530.0,180.0,40.0,17]],
    grav: .45,
    meteors: [.1, .22, .33, .45, .57, .68, .8, .9],
    jumps: [[.18, 0], [.42, 4], [.63, 0], [.83, 3]],
    sections: [],
  },
  {
    name: 'Satellite', theme: 'sat', desc: 'Lap a gigantic space station in orbit, Earth far below. The track runs across its huge solar-panel wings: hit the ramp in the middle of each wing to jump the gap onto the next panel, every one higher than the last, then dive off the top one for the finish. Low gravity, and nothing but space if you miss.',
    pts: [[0.0,330.0,45,15],[12.2,323.0,45,15],[24.3,316.0,45,15],[36.5,308.9,45,15],[48.7,301.9,45,15],[60.8,294.9,45,15],[73.0,287.9,45,15],[85.2,280.8,45,15],[97.3,273.8,45,15],[109.5,266.8,45,15],[121.7,259.8,45,15],[133.8,252.7,45,15],[146.0,245.7,45,15],[158.2,238.7,45,15],[170.3,231.7,45,15],[182.5,224.6,45,15],[194.7,217.6,45,15],[206.8,210.6,45,15],[219.1,203.7,45,15],[231.8,197.8,45,15],[244.8,192.4,45,15],[257.7,186.8,45,15],[270.0,180.1,45,15],[281.0,171.4,45,15],[288.3,159.5,45,15],[290.9,145.8,45,15],[290.7,131.7,45,15],[289.3,117.8,45,15],[287.4,103.8,45,15],[286.0,89.8,45,15],[285.8,75.8,45,15],[285.8,61.8,45,15],[285.8,47.7,45,15],[285.8,33.7,45,15],[285.8,19.6,45,15],[285.8,5.6,45,15],[285.8,-8.5,45,15],[285.8,-22.5,45,15],[285.8,-36.6,45,15],[285.8,-50.6,45,15],[285.8,-64.7,45,15],[285.8,-78.7,45,15],[286.3,-92.8,45,15],[287.8,-106.7,45,15],[289.6,-120.7,45,15],[290.9,-134.6,45,15],[290.6,-148.7,45,15],[287.2,-162.2,45,15],[278.9,-173.5,45,15],[267.5,-181.6,45,15],[255.0,-188.0,45,15],[242.1,-193.5,45,15],[229.1,-198.9,45,15],[216.5,-205.1,45,15],[204.3,-212.0,45,15],[192.1,-219.1,45,15],[180.0,-226.1,45,15],[167.8,-233.1,45,15],[155.6,-240.1,45,15],[143.5,-247.2,45,15],[131.3,-254.2,45,15],[119.1,-261.2,45,15],[107.0,-268.2,45,15],[94.8,-275.3,45,15],[82.6,-282.3,45,15],[70.5,-289.3,45,15],[58.8,-297.1,45,15],[47.6,-305.6,45,15],[36.4,-314.1,45,15],[24.7,-321.8,45,15],[12.0,-327.8,45,15],[-1.8,-329.9,45,15],[-15.4,-326.6,45,15],[-27.7,-320.0,45,15],[-39.3,-311.9,45,15],[-50.4,-303.4,45,15],[-61.7,-295.0,45,15],[-73.6,-287.5,45,15],[-85.7,-280.5,45,15],[-97.9,-273.5,45,15],[-110.1,-266.5,45,15],[-122.2,-259.4,45,15],[-134.4,-252.4,45,15],[-146.6,-245.4,45,15],[-158.7,-238.4,45,15],[-170.9,-231.3,45,15],[-183.1,-224.3,45,15],[-195.2,-217.3,45,15],[-207.4,-210.3,45,15],[-219.7,-203.4,45,15],[-232.4,-197.5,45,15],[-245.4,-192.1,45,15],[-258.3,-186.5,45,15],[-270.6,-179.8,45,15],[-281.4,-170.9,45,15],[-288.5,-158.9,45,15],[-290.9,-145.1,45,15],[-290.7,-131.1,45,15],[-289.2,-117.1,45,15],[-287.4,-103.2,45,15],[-286.0,-89.2,45,15],[-285.8,-75.1,45,15],[-285.8,-61.1,45,15],[-285.8,-47.0,45,15],[-285.8,-33.0,45,15],[-285.8,-19.0,45,15],[-285.8,-4.9,45,15],[-285.8,9.1,45,15],[-285.8,23.2,45,15],[-285.8,37.2,45,15],[-285.8,51.3,45,15],[-285.8,65.3,45,15],[-285.8,79.4,45,15],[-286.3,93.4,45,15],[-287.9,107.4,45,15],[-289.7,121.3,45,15],[-290.9,135.3,45,15],[-290.6,149.3,45,15],[-286.9,162.8,45,15],[-278.4,173.9,45,15],[-267.0,182.0,45,15],[-254.4,188.3,45,15],[-241.5,193.8,45,15],[-228.5,199.2,45,15],[-215.9,205.4,45,15],[-203.7,212.4,45,15],[-191.6,219.4,45,15],[-179.4,226.4,45,15],[-167.2,233.5,45,15],[-155.1,240.5,45,15],[-142.9,247.5,45,15]],
    grav: .55,
    meteors: [.1, .6, .86],
    jumps: [[.273, -4.5, 1.25], [.454, -4.5, 1.25], [.638, -4.5, 1.25], [.82, -4.5, 1.25], [.955, 16, 1.4]],
    sections: [['panel', .2, .353], ['panel', .37, .538], ['panel', .555, .723], ['panel', .74, .9]],
  },
];

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

function buildTrack(def) {
  // 1. dense spline, then resample every 2 units
  const P = def.pts.map(q => [q[0] * MAP_SCALE, q[1] * MAP_SCALE, q[2] * 1.1, q[3] + 1]), raw = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 30; k++) {
    const t = k / 30, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    raw.push([0, 1, 2, 3].map(j => catmull(a[j], b[j], c[j], d[j], t)));
  }
  raw.push(P[P.length - 1].slice());
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[cum.length - 1], S = [];
  let j = 0;
  for (let s = 0; s <= L; s += 2) {
    while (j < raw.length - 2 && cum[j + 1] < s) j++;
    const k = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    S.push({ s, x: raw[j][0] + (raw[j + 1][0] - raw[j][0]) * k, z: raw[j][1] + (raw[j + 1][1] - raw[j][1]) * k,
      y: raw[j][2] + (raw[j + 1][2] - raw[j][2]) * k, w: raw[j][3] + (raw[j + 1][3] - raw[j][3]) * k,
      gap: false, kick: false, surf: null, tunnel: 0, spin: -1, roller: -1, db: -1, bouncy: 0, pipe: 0, bankMul: 1, pin: 0, updraft: 0, train: -1, pinGap: -1, street: 0, ledge: 0, yard: 0, gust: 0, ford: 0, court: 0, wallTop: 0, pc: 0, chute: 0, pier: 0, traffic: 0, mtn: 0, lift: 0 });
  }
  const N = S.length;
  S.forEach((p, i) => p.i = i);
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l; S[i].ang = Math.atan2(S[i].tx, S[i].tz);
  }
  const turnOver = (i0, i1) => { let t = 0; for (let k = Math.max(1, i0); k < Math.min(N - 1, i1); k++) t += Math.abs(angDiff(S[k].ang, S[k - 1].ang)); return t; };
  const idx = f => Math.max(0, Math.min(N - 1, Math.round(f * L / 2)));

  // 2. jumps on the straightest bit of road near where they were asked for
  const jumps = def.jumps.map(([f, drop, k = 1]) => {
    const c = idx(f); let best = c, bt = Infinity;
    for (let i = Math.max(30, c - 35); i <= Math.min(N - 40, c + 35); i++) { const t = turnOver(i - 25, i + 25 + drop) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
    return { s: S[best].s, drop, k, gap: GAP * k + drop * .35 };
  });
  const jumpS = jumps.map(j => j.s);
  const nearJump = (s, before, after) => jumps.some(j => s > j.s - before * Math.sqrt(j.k) && s < j.s + after + j.gap - GAP);

  // 3. sections
  const boulders = [], trains = [], portc = [], flows = [], traffic = [], krakens = [], lifts = [];
  // stretches of road (ice, wall rides, bouncy castles) go down first, then the rides find a clear spot that doesn't overlap them
  const PLACED = ['spin', 'roller', 'drawbridge', 'collapse'];
  const order = (def.sections || []).slice().sort((a, b) => PLACED.includes(a[0]) - PLACED.includes(b[0]));
  T0: for (const [type, f0, f1, side] of order) {
    if (type === 'boulder') { boulders.push({ s0: f0 * L, s1: f1 * L }); continue; }
    if (type === 'idol') { boulders.push({ s0: f0 * L, s1: f1 * L, rev: 1, r: 3.6, per: 9 }); continue; }   // a giant stone ball rolling down the temple steps at you
    if (type === 'kraken') { const c = idx(f0); krakens.push({ i: c, ph: krakens.length * 2.6 }); for (let k = c - 8; k <= c + 8; k++) if (S[k]) S[k].lf = 1; continue; }
    if (type === 'lift') { lifts.push({ s0: f0 * L }); continue; }
    if (type === 'panel') { const id = (S.panelN = (S.panelN || 0) + 1); for (const p of S) { const a = f0 * L, b = f1 * L, u = Math.max(0, Math.min(1, (p.s - a + 24) / 24, (b + 24 - p.s) / 24)); if (p.s >= a && p.s <= b) p.panel = id; p.w *= 1 + .4 * u * u * (3 - 2 * u); } continue; }   // a solar-panel wing: wide, flat, and the road is solar cells
    if (type === 'traffic') { traffic.push({ s0: f0 * L, s1: f1 * L, k: traffic.length }); for (let i = 0; i < N; i++) if (S[i].s >= f0 * L - 4 && S[i].s <= f1 * L + 4) S[i].traffic = 1; continue; }
    if (type === 'wave') { const c = idx(f0); flows.push({ i: c, side: side || 0, ph: flows.length * 2.3, wave: 1 }); for (let k = c - 7; k <= c + 7; k++) if (S[k]) S[k].lf = 1; continue; }
    if (type === 'lavaflow') { const c = idx(f0); flows.push({ i: c, side: side || 1, ph: flows.length * 3.1 }); for (let k = c - 7; k <= c + 7; k++) if (S[k]) S[k].lf = 1; continue; }
    if (type === 'portcullis') { const c = idx(f0); portc.push({ i: c, ph: portc.length * 2.7 }); for (let k = c - 5; k <= c + 5; k++) if (S[k]) S[k].pc = 1; continue; }
    if (type === 'hay') { for (let j = 0; j < 3; j++) boulders.push({ s0: f0 * L, s1: f1 * L, hay: 1, r: 2.3, lat: [-.55, 0, .55][j], ph: j * 2.4 + f0 * 7, per: 7.5 }); continue; }   // three giant hay bales, rolling back down the hill at you
    if (type === 'train') { // a level crossing on the straightest bit of road nearby, away from jumps
      const c = idx(f0); let best = -1, bt = Infinity;
      for (let i = Math.max(40, c - 40); i <= Math.min(N - 40, c + 40); i++) { if (nearJump(S[i].s, KICK + 40, GAP + 30)) continue; const t = turnOver(i - 12, i + 12) + Math.abs(i - c) * .002; if (t < bt) { bt = t; best = i; } }
      if (best >= 0) { trains.push({ i: best }); for (let k = best - 10; k <= best + 10; k++) if (S[k]) S[k].train = trains.length - 1; }
      continue;
    }
    if (type === 'spin' || type === 'roller' || type === 'drawbridge' || type === 'collapse') {
      const key = type === 'drawbridge' || type === 'collapse' ? 'db' : type;
      const c = idx(f0), len = type === 'drawbridge' ? 18 : type === 'collapse' ? 24 : 34; let best = -1, bt = Infinity;
      for (let i = Math.max(40, c - 60); i <= Math.min(N - 60, c + 60); i++) {
        if (nearJump(S[i].s, KICK + 50, GAP + 30) || nearJump(S[i + len].s, KICK + 50, GAP + 30)) continue;
        let busy = false;
        for (let k = i - 16; k <= i + len + 16; k++) { const q = S[k]; if (q && (q.spin >= 0 || q.roller >= 0 || q.db >= 0 || q.pipe || q.bouncy || q.bankMul > 1 || q.pc || q.court)) busy = true; }
        if (busy) continue;
        const t = turnOver(i, i + len) + Math.abs(i - c) * .001; if (t < bt) { bt = t; best = i; }
      }
      if (best < 0) continue T0;
      for (let i = best; i <= best + len; i++) { S[i][key] = 0; if (type === 'collapse') S[i].clp = 1; }
      continue;
    }
    for (let i = idx(f0); i <= idx(f1); i++) {
      const p = S[i];
      if (type === 'ice') { p.surf = 'ice'; p.pipe = 1; }
      if (type === 'tunnel') p.tunnel = 1;
      if (type === 'wallride') p.bankMul = 3.2;
      if (type === 'bouncy') p.bouncy = 1;
      if (type === 'pinball') p.pin = 1;
      if (type === 'gust') p.gust = 1;
      if (type === 'ford') p.ford = 1;
      if (type === 'court') p.court = 1;
      if (type === 'chute') p.chute = 1;
      if (type === 'mountain') { p.tunnel = 4; p.mtn = side ? 2 : 1; }
      if (type === 'pier') p.pier = 1;
      if (type === 'wall') p.wallTop = 1;
      if (type === 'cannon') { p.gap = true; p.pinGap = 1; p.cannon = 1; }
      if (type === 'pingap') { p.pin = 1; p.gap = true; p.pinGap = 1; }
      if (type === 'updraft') p.updraft = 1;
      if (type === 'street') p.street = 1;
      if (type === 'ledge') p.ledge = side || 1;
      if (type === 'cave') p.tunnel = 3;
      if (type === 'yard') p.yard = 1;
    }
  }

  // the pinball tables are much wider than the road, easing out and back in
  for (let i = 0; i < N; i++) if (S[i].pin) { let d = 0; while (d < 14 && S[i - d - 1] && S[i - d - 1].pin && S[i + d + 1] && S[i + d + 1].pin) d++; const f = Math.min(1, (d + 1) / 14); S[i].w *= 1 + .75 * f * f * (3 - 2 * f); }
  for (let i = 0; i < N; i++) if (!S[i].pin) for (let k = 1; k <= 14; k++) { const q = S[i - k] || {}, r = S[i + k] || {}; if (q.pin || r.pin) { const f = (15 - k) / 15 * .1; S[i].w *= 1 + f; break; } }
  // the station street is wide enough to dodge a train down either side
  for (let i = 0; i < N; i++) if (S[i].street) { let d = 0; while (d < 14 && S[i - d - 1] && S[i - d - 1].street && S[i + d + 1] && S[i + d + 1].street) d++; const f = Math.min(1, (d + 1) / 14); S[i].w *= 1 + .9 * f * f * (3 - 2 * f); }
  // 4. banking: lean into the corners (inside of the bend lower); wall-ride sections lean a lot
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 6)], b = S[Math.min(N - 1, i + 6)];
    const curv = angDiff(b.ang, a.ang) / Math.max(2, b.s - a.s);
    S[i].bank = Math.max(-.2 * S[i].bankMul, Math.min(.2 * S[i].bankMul, curv * 7 * S[i].bankMul));
  }
  for (let k = 0; k < 4; k++) for (let i = 1; i < N - 1; i++) S[i].bank = (S[i - 1].bank + S[i].bank * 2 + S[i + 1].bank) / 4;
  for (const p of S) if (p.panel) p.bank = 0;
  for (const p of S) if (p.pin || p.train >= 0 || p.updraft || p.street || p.yard || p.court || p.pc || p.chute || p.pier) p.bank = 0;
  for (const [f0, f1] of def.panels || []) for (const p of S) if (p.s >= f0 * L && p.s <= f1 * L) { p.panel = 1; p.bank = 0; }   // the space station's solar panels: dead flat
  for (const p of S) if (p.wallTop) p.bank *= .3;
  for (const p of S) if (p.ledge || p.tunnel === 3) p.bank *= .3;   // level crossings, tables and gorges are dead flat
  for (const p of S) if (p.updraft) p.gap = true;

  // the ford: the road dips into a hollow where the river crosses it (level water fills the bottom)
  { const fi = []; S.forEach((p, i) => { if (p.ford) fi.push(i); });
    if (fi.length) for (let i = 0; i < N; i++) { const d = Math.max(0, fi[0] - i, i - fi[fi.length - 1]); if (d < 14) { const u = 1 - d / 14; S[i].y -= 1.5 * u * u * (3 - 2 * u); S[i].bank *= 1 - u; } } }
  // the freight lift: an open shaft (the cages are the only floor), and the road after it far below
  for (const lf of lifts) { lf.len = 20; for (const p of S) { if (p.s > lf.s0 && p.s < lf.s0 + lf.len) { p.gap = true; p.lift = 1; p.tunnel = 0; } if (p.s >= lf.s0 + lf.len) p.y -= def.liftDrop || 80; } }
  // 5. jump kickers, gaps, and drops (the road after a drop is lower)
  for (const { s: s0, drop, k, gap } of jumps) for (const p of S) {   // k > 1: a mega kicker, taller with a longer gap
    const kl = KICK * Math.sqrt(k);
    if (p.s > s0 - kl && p.s <= s0) { p.y += KICK_H * k * Math.pow((p.s - (s0 - kl)) / kl, 1.8); p.kick = true; }
    if (p.s > s0 && p.s < s0 + gap) p.gap = true;
    if (p.s >= s0 + gap) p.y -= drop;
    if (Math.abs(p.s - s0) < 30) { p.bank *= Math.min(1, Math.abs(p.s - s0) / 30); p.tunnel = 0; }
    if (p.s > s0 - kl - 4 && p.s < s0 + gap + 4) p.tunnel = 0;
  }
  for (const p of S) { p.E = p.w + SHOULDER; p.rail = p.s < L - 30 && p.spin < 0 && !p.ledge; if (p.spin >= 0 || p.roller >= 0) p.bank = 0; if (p.gap || p.kick) p.pipe = p.bouncy = 0; }
  // drawbridges: dead level, the road eases into them, and the leaves hinge at each end
  const DB = [];
  for (let i = 0; i < N; i++) if (S[i].db >= 0 && (i === 0 || S[i - 1].db < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].db >= 0) e++;
    const y = (S[i].y + S[e].y) / 2;
    for (let k = Math.max(0, i - 14); k <= Math.min(N - 1, e + 14); k++) {
      const f = k < i ? (i - k) / 14 : k > e ? (k - e) / 14 : 0, sm = f * f * (3 - 2 * f);
      S[k].y = S[k].y * sm + y * (1 - sm); S[k].bank *= sm;
      if (k >= i && k <= e) { S[k].db = DB.length; S[k].rail = false; }
    }
    DB.push({ i0: i, i1: e, s0: S[i].s, s1: S[e].s, y, clp: !!S[i].clp, n: 8 });
  }
  // halfpipe walls grow and shrink smoothly at each end
  const raw01 = S.map(p => p.pipe);
  for (let i = 0; i < N; i++) if (raw01[i]) {
    let d = 0; while (d < 12 && raw01[i - d - 1] && raw01[i + d + 1]) d++;
    S[i].pipe = Math.min(1, (d + 1) / 12); S[i].bank *= 1 - S[i].pipe;
  }

  // 6. shift so the grid starts at 0,0
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of S) { minX = Math.min(minX, p.x - p.E); minZ = Math.min(minZ, p.z - p.E); maxX = Math.max(maxX, p.x + p.E); maxZ = Math.max(maxZ, p.z + p.E); }
  const M = 16;
  for (const p of S) { p.x += M - minX; p.z += M - minZ; }
  const spire = def.spire ? [def.spire[0] * MAP_SCALE + M - minX, def.spire[1] * MAP_SCALE + M - minZ] : null;
  const W = Math.ceil((maxX - minX + 2 * M) / CELL), H = Math.ceil((maxZ - minZ + 2 * M) / CELL);
  const T = { name: def.name, w: W, h: H, S, L, jumpS, jumps, fixtures: [], time: 0, theme: Object.assign({}, DAY, THEMES[def.theme || 'sky'], { key: def.theme || 'sky' }), tts: [], dbs: DB, boulders, trains, spire };
  for (const tr of trains) { const p = S[tr.i]; Object.assign(tr, { x: p.x, y: p.y, z: p.z, tx: p.tx, tz: p.tz, dx: p.tz, dz: -p.tx, R: p.E + 70, E0: p.E }); }
  // how far each drawbridge is lifted (radians): shut, lifts, holds, drops. T.time < 0 means 'all shut'
  T.dbA = (k, t) => DB[k].clp ? (t < 0 ? 0 : T.clpRisk(k, t)) : t < 0 ? 0 : .6 * Math.max(0, Math.min(1, (Math.sin(t * .5 + k * 2.1) + .15) * 1.8));
  // crumbling stone bridges: every 10 s the slabs shake, then fall away into the gorge from the middle outwards, and later
  // grind back up into place. st: 0 solid, 1 shaking, 2 falling (v 0..1), 3 gone, 4 rising back (v 0..1)
  T.slab = (k, j, t) => {
    if (t < 0) return { st: 0, v: 0 };
    const d = DB[k], u = ((t + k * 3.7) % 12 + 12) % 12, ord = Math.abs(j - (d.n - 1) / 2), t0 = 6 + ord * .3, tf = t0 + .9;
    if (u < t0) return { st: 0, v: 0 };
    if (u < tf) return { st: 1, v: (u - t0) / .9 };
    if (u < tf + 1.4) return { st: 2, v: (u - tf) / 1.4 };
    if (u < 10.8) return { st: 3, v: 1 };
    return { st: 4, v: Math.min(1, (u - 10.8) / 1) };
  };
  T.slabGone = (k, j, t) => { const q = T.slab(k, j, t); return (q.st === 2 && q.v > .12) || q.st === 3 || (q.st === 4 && q.v < .9); };
  T.clpRisk = (k, t) => { const u = ((t + k * 3.7) % 12 + 12) % 12; return u > 5.9 && u < 11.95 ? .3 : 0; };

  // spinning tube: a straight-ish piece of road that rocks side to side around its own axis
  T.spins = [];
  for (let i = 0; i < N; i++) if (S[i].spin >= 0 && (i === 0 || S[i - 1].spin < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].spin >= 0) e++;
    const a = S[i], b = S[e], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const sp = { i0: i, i1: e, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: (a.z + b.z) / 2 };
    for (let k = i; k <= e; k++) S[k].spin = T.spins.length;
    T.spins.push(sp);
  }
  T.SPIN_MAX = .55;
  T.spinPhi = t => T.SPIN_MAX * Math.sin(t * 1.25);   // rocks about 31 degrees each way
  // the floor twists: full tilt in the middle, none at either end, so both ends always line up with the road
  // the twist eases in over the first 40% and out over the last 40% (smoothly, with no kink at the joins), full tilt in between
  T.spinBank = (p, t) => { const sp = T.spins[p.spin], u = (p.i - sp.i0) / Math.max(1, sp.i1 - sp.i0), e = Math.max(0, Math.min(1, u / .4, (1 - u) / .4)); return -Math.sin(T.spinPhi(t)) * e * e * (3 - 2 * e); };
  T.tubeR = p => p.E / Math.cos(T.SPIN_MAX) + .9;   // wide enough that the tilted floor's edges stay inside
  // log rollers: a giant drum lying along the road, spinning; you drive along its top
  T.rollers = [];
  for (let i = 0; i < N; i++) if (S[i].roller >= 0 && (i === 0 || S[i - 1].roller < 0)) {
    let e = i; while (e + 1 < N && S[e + 1].roller >= 0) e++;
    const a = S[i], b = S[e], R = 22;
    const ax = a.x, ay = a.y - R, az = a.z, bx = b.x, by = b.y - R, bz = b.z, l = Math.hypot(bx - ax, by - ay, bz - az) || 1;
    const ro = { i0: i, i1: e, R, ax, ay, az, bx, by, bz, len: l, tx: (bx - ax) / l, ty: (by - ay) / l, tz: (bz - az) / l,
      cx: (ax + bx) / 2, cy: (ay + by) / 2, cz: (az + bz) / 2, w: (T.rollers.length % 2 ? 1 : -1) * .28 };
    for (let k = i; k <= e; k++) S[k].roller = T.rollers.length;
    T.rollers.push(ro);
  }
  // height of the road surface across a sample (banking, halfpipe walls)
  T.prof = (p, lat, bank) => {
    let y = -lat * bank;
    if (p.pipe) { // a proper U: flat floor, then walls curving up to nearly vertical
      const Rw = 12, flat = Math.max(2, p.E - Rw * .97), a = Math.min(Rw * .97, Math.max(0, Math.abs(lat) - flat));
      y += p.pipe * (Rw - Math.sqrt(Rw * Rw - a * a));
    }
    return y;
  };

  // 7. nearest sample for every cell (seed for fast local searches)
  const si = [];
  for (let r = 0; r < H; r++) {
    si.push(new Int32Array(W));
    for (let c = 0; c < W; c++) {
      const x = (c + .5) * CELL, z = (r + .5) * CELL;
      let best = 0, bd = Infinity;
      for (let i = 0; i < N; i++) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
      si[r][c] = best;
    }
  }
  T.si = si;

  // where is (x, z) relative to the road?
  T.info = (x, z) => {
    const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
    if (c < 0 || r < 0 || c >= W || r >= H) return null;
    let b = si[r][c], bd = Infinity;
    const lo = Math.max(0, b - 9), hi = Math.min(N - 1, b + 9);
    for (let i = lo; i <= hi; i++) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } }
    const p = S[b], dx = x - p.x, dz = z - p.z;
    const along = dx * p.tx + dz * p.tz; let lat = dx * p.tz - dz * p.tx, al = Math.abs(lat);
    const q = along > 0 ? S[Math.min(N - 1, b + 1)] : S[Math.max(0, b - 1)];
    const f = Math.min(1, Math.abs(along) / 2), yc = p.y + (q.y - p.y) * f;
    const bank = p.spin >= 0 ? T.spinBank(p, T.time) : p.bank + (q.bank - p.bank) * f;
    const ends = (b === 0 && along < -1) || (b === N - 1 && along > 1);
    let gap = p.gap || (q.gap && f > .5), y = yc + T.prof(p, lat, bank);
    if (p.db >= 0 && T.dbs[p.db].clp) { // a crumbling stone bridge: solid unless the slab here has fallen
      const d = T.dbs[p.db], u0 = p.s + along - d.s0, j = Math.max(0, Math.min(d.n - 1, Math.floor(u0 / ((d.s1 - d.s0) / d.n))));
      if (al > p.E - .2) gap = true; else if (u0 >= 0 && u0 <= d.s1 - d.s0 && T.slabGone(p.db, j, T.time)) gap = true;
      y = d.y;
    } else if (p.db >= 0) { // a drawbridge: two leaves hinged at the ends
      const d = T.dbs[p.db], ss = p.s + along, a = T.dbA(p.db, T.time), Lf = (d.s1 - d.s0) / 2, reach = Lf * Math.cos(a), ta = Math.tan(a);
      const u0 = ss - d.s0, u1 = d.s1 - ss;
      if (al > p.E - .2) gap = true;
      else if (u0 >= 0 && u0 < reach) y = d.y + u0 * ta;
      else if (u1 >= 0 && u1 < reach) y = d.y + u1 * ta;
      else if (u0 >= 0 && u1 >= 0) gap = true;
    }
    if (p.roller >= 0) { // the drum is a straight cylinder: measure everything from its own axis, not the road's centre line
      const ro = T.rollers[p.roller], hl = Math.hypot(ro.tx, ro.tz), ux = ro.tx / hl, uz = ro.tz / hl, Lh = ro.len * hl;
      const ax = (x - ro.ax) * ux + (z - ro.az) * uz, d = (x - ro.ax) * uz - (z - ro.az) * ux, u = Math.max(0, Math.min(1, ax / Lh));
      if (ax >= 0 && ax <= Lh) {   // past either end it's just the road leading on and off
        lat = d; al = Math.abs(d);
        if (al > ro.R * .52) gap = true;
        else y = ro.ay + (ro.by - ro.ay) * u + Math.sqrt(ro.R * ro.R - al * al);
      }
    }
    return { b, p, s: p.s + along, lat, al, along, y, inside: !ends && !gap && al < p.E, road: !ends && !gap && al < p.w, gap };
  };
  T.height = (x, z) => { const i = T.info(x, z); return i ? i.y : 0; };
  // the nearest bit of road's own height (for aiming at empty air)
  T.baseY = (x, z) => { const i = T.info(x, z); return i ? i.p.y : T.midY; };
  T.sampleAt = s => S[Math.max(0, Math.min(N - 1, Math.round(s / 2)))];
  T.noBuildS = s => s < 45 || s > L - 18 || jumps.some(j => s > j.s - KICK * Math.sqrt(j.k) - 8 && s < j.s + j.gap + 14) || T.sampleAt(s).spin >= 0 || T.sampleAt(s).roller >= 0 || T.sampleAt(s).pipe > 0 || T.sampleAt(s).db >= 0 || T.sampleAt(s).train >= 0 || T.sampleAt(s).street || T.sampleAt(s).yard || T.sampleAt(s).pc || T.sampleAt(s).lf || T.sampleAt(s).chute || T.sampleAt(s).updraft > 0 || (T.pinGaps || []).some(g => s > g.pad0 - 30 && s < S[g.land].s + 12);

  T.shortcut = def.shortcut ? [idx(def.shortcut[0]), idx(def.shortcut[1])] : null;
  // pinball launch gaps: the last stretch of each table before a gap is a mega launch bumper that fires you to the next table
  // wind turbines standing over the road (turbine ridge), and the gusts across its exposed stretches
  // swinging logs (jungle temple): a log hung on ropes from a stone arch, swinging across the road
  T.logs = (def.logs || []).map((f, k) => { const i = Math.max(2, Math.min(N - 3, Math.round(f * (N - 1)))); return { i, ph: k * 1.9, w: 1.35 + (k % 3) * .12 }; });
  T.logAng = (k, t) => 1.2 * Math.sin(Math.max(0, t) * T.logs[k].w + T.logs[k].ph);
  T.turbines = (def.turbines || []).map((f, k) => { const i = Math.max(2, Math.min(N - 3, Math.round(f * (N - 1)))); return { i, side: k % 2 ? 1 : -1, w: .75 + (k % 3) * .12, ph: k * 1.3 }; });
  T.gustAt = (s, t) => { // -1..1: which way and how hard the wind is shoving across the road right now
    const g = Math.sin(t * .9 + s * .011) * .65 + Math.sin(t * 2.3 + s * .03) * .35, burst = Math.max(0, Math.sin(t * .55 + s * .004));
    return Math.max(-1, Math.min(1, g * (.6 + 1 * burst)));
  };
  T.fords = S.some(p => p.ford);
  // the castle: portcullis gates (1 open, 0 shut: open a while, slam, stay shut, wind back up) and catapults on the verges
  T.portc = portc;
  // lava rivers that surge across the road: 0 dry, 1 all the way across (it pours in from one side)
  T.flows = flows;
  T.flowWarn = (k, t) => { if (t < 0 || flows[k].wave) return 0; const u = (t + flows[k].ph) % 7.5; return u > 2.6 && u < 4.3 ? (u - 2.6) / 1.7 : 0; };   // the cracks glow brighter just before a surge
  // the ship, the sea, gravity, and the things that come at you
  const sc = (x, z) => [x * MAP_SCALE + M - minX, z * MAP_SCALE + M - minZ];
  T.grav = def.grav || 1;
  T.sea = def.sea != null ? def.sea * 1.1 : null;
  T.ship = def.ship ? (([x, z]) => ({ x, z }))(sc(...def.ship)) : null;
  T.dam = def.dam ? (([x, z]) => ({ rx: x, rz: z }))(sc(...def.dam.res)) : null;
  for (const kr of krakens) { const p = S[kr.i]; kr.side = T.ship ? (Math.sign((T.ship.x - p.x) * p.tz - (T.ship.z - p.z) * p.tx) || 1) : 1; }
  for (const fl of flows) if (fl.wave && !fl.side && T.ship) { const p = S[fl.i]; fl.side = Math.sign((T.ship.x - p.x) * p.tz - (T.ship.z - p.z) * p.tx) || 1; }   // the waves roll in from the sea side
  // the spillway: a surge of water released from the sluice gates every 10 s, racing down the chute
  { const ci = S.findIndex(p => p.chute); if (ci >= 0) { let ce = ci; while (ce + 1 < N && S[ce + 1].chute) ce++; T.chute = { i0: ci, i1: ce, s0: S[ci].s, s1: S[ce].s }; } }
  // the Satellite's solar surges: an energy wave sweeps along each solar wing in turn (every 9 s, a quarter-cycle apart).
  // 0 = dark, ramps up over .5 s, holds, fades; while it's above .5 the wing gives you a shove forwards
  T.solar = (id, t) => { if (t < 0) return 0; const u = ((t + 9 - (id - 1) * 2.25) % 9 + 9) % 9; return u < .5 ? u / .5 : u < 3.6 ? 1 : u < 4.1 ? 1 - (u - 3.6) / .5 : 0; };
  T.solarWarn = (id, t) => { const u = ((t + 9 - (id - 1) * 2.25) % 9 + 9) % 9; return u > 7.8; };
  T.surge = t => { if (!T.chute || t < 0) return null; const u = (t + 3) % 10, front = T.chute.s0 + u * 34; return front > T.chute.s1 + 50 ? { u, front: null } : { u, front, back: front - 46 }; };
  // the motorway traffic, coming the wrong way: three lanes, each its own speed and spacing
  T.traffic = traffic;
  T.trafficAt = t => { const out = []; if (t < -3) return out;
    for (const tr of traffic) { const Ls = tr.s1 - tr.s0 + 60;
      for (let j = 0; j < 3; j++) { const v = 14 + j * 2.5, gap = j === 1 ? 210 : 135, n = Math.ceil(Ls / gap);
        for (let m = 0; m < n; m++) { let d = (Math.max(0, t) * v + m * gap + j * 37 + tr.k * 23) % (n * gap); const s = tr.s1 + 20 - d; if (s < tr.s0 - 30 || s > tr.s1 + 20) continue;
          const kind = ['lorry', 'bus', 'car', 'car', 'lorry', 'van'][(m * 3 + j * 5 + tr.k) % 6];
          out.push({ s, lane: j - 1, v, kind, len: kind === 'lorry' ? 10 : kind === 'bus' ? 11 : kind === 'van' ? 5.5 : 4.6, id: tr.k * 100 + j * 20 + m, fade: Math.min(1, (tr.s1 + 20 - s) / 55) }); } } }   // fade: 0 just appeared at the far end .. 1 fully there (only then is it solid)
    return out; };
  // the lift cages: k = 0 the left-hand one, 1 the right. A 12 s cycle each, half a cycle apart
  T.lift = null;
  if (lifts.length) { const lf = lifts[0], i0 = S.findIndex(p => p.lift); let i1 = i0; while (i1 + 1 < N && S[i1 + 1].lift) i1++;
    const top = S[i0 - 1].y, bot = S[i1 + 1].y, mid = S[Math.round((i0 + i1) / 2)];
    T.lift = { i0, i1, s0: S[i0 - 1].s, s1: S[i1 + 1].s, top, bot, x: mid.x, z: mid.z, ang: Math.atan2(S[i1 + 1].x - S[i0 - 1].x, S[i1 + 1].z - S[i0 - 1].z), w: Math.min(S[i0 - 1].w, S[i1 + 1].w), len: Math.hypot(S[i1 + 1].x - S[i0 - 1].x, S[i1 + 1].z - S[i0 - 1].z) };
    const Lt = T.lift; Lt.tx = Math.sin(Lt.ang); Lt.tz = Math.cos(Lt.ang); }
  // where cage k is at time t: y, and which gates are open
  T.cage = (k, t) => { const Lt = T.lift, u = ((Math.max(0, t) + 2.5 + k * 5.8) % 11.6), H = Lt.top - Lt.bot;
    if (u < 3.4) return { y: Lt.top, inTop: true, openTop: u > .3 && u < 3.1, openBot: false, u };
    if (u < 6.8) { const x = (u - 3.4) / 3.4, x0 = .6, f = x < x0 ? x0 * (x / x0) ** 2 : x0 + (1 - x0) * (1 - ((1 - x) / (1 - x0)) ** 2); return { y: Lt.top - H * f, moving: -1, u }; }   // drops like a stone, then brakes hard
    if (u < 9.6) return { y: Lt.bot, inBot: true, openTop: false, openBot: u > 7 && u < 9.4, u };
    const x = (u - 9.6) / 2; return { y: Lt.bot + H * x * x * (3 - 2 * x), moving: 1, u }; };
  T.krakens = krakens;
  T.mountains = []; for (let i = 0; i < N; i++) if (S[i].tunnel === 4 && !(S[i - 1] && S[i - 1].tunnel === 4)) { let e = i; while (e + 1 < N && S[e + 1].tunnel === 4) e++; T.mountains.push({ i0: i, i1: e, skull: S[i].mtn === 2 }); }
  T.krakenAt = (k, t) => { const u = ((Math.max(0, t) + krakens[k].ph) % 7.5);   // 0 under the sea .. 1 rearing up .. 2 slammed across the road
    return u < 3 ? { st: 0, v: 0 } : u < 4.6 ? { st: 1, v: (u - 3) / 1.6 } : u < 4.95 ? { st: 2, v: (u - 4.6) / .35 } : u < 6 ? { st: 3, v: 1 } : { st: 4, v: (u - 6) / 1.5 }; };   // st 4: pulling back into the sea, v 0..1
  T.flowAt = (k, t) => { if (t < 0) return 0; if (flows[k].wave) { const u = (t + flows[k].ph) % 6; return u < 3.6 ? 0 : u < 4.4 ? (u - 3.6) / .8 : u < 4.9 ? 1 : 1 - (u - 4.9) / 1.1; } const u = (t + flows[k].ph) % 7.5; return u < 4.3 ? 0 : u < 5 ? (u - 4.3) / .7 : u < 6.7 ? 1 : 1 - (u - 6.7) / .8; };
  // the volcano (where its crater is) and the lava bombs it throws at the road
  T.volcano = def.volcano ? { x: def.volcano[0] * MAP_SCALE + M - minX, z: def.volcano[1] * MAP_SCALE + M - minZ, y: S[0].y + 135, base: S[0].y - 75 } : null;
  T.bombs = (def.bombs || []).map((f, k) => ({ i: Math.max(4, Math.min(N - 16, Math.round(f * (N - 1)))), per: 5.6, ph: k * 1.7, kind: 'lava' }))
    .concat((def.meteors || []).map((f, k) => ({ i: Math.max(4, Math.min(N - 16, Math.round(f * (N - 1)))), per: 6.2, ph: k * 1.9, kind: 'meteor' })))
    .concat((def.shots || []).map((f, k) => ({ i: Math.max(4, Math.min(N - 16, Math.round(f * (N - 1)))), per: 4.6, ph: k * 1.3, kind: 'ship' })));
  T.portAt = (k, t) => { if (t < 0) return 1; const u = (t + portc[k].ph) % 6.5; return u < 4.2 ? 1 : u < 4.42 ? 1 - (u - 4.2) / .22 : u < 5.7 ? 0 : (u - 5.7) / .8; };
  T.catapults = (def.catapults || []).map(([f, side], k) => ({ i: Math.max(4, Math.min(N - 5, Math.round(f * (N - 1)))), side, per: 5.2, ph: k * 1.9 }));
  T.pinGaps = [];
  for (let i = 1; i < N; i++) if (S[i].pinGap >= 0 && S[i - 1].pinGap < 0) {
    let e = i; while (e + 1 < N && S[e + 1].pinGap >= 0) e++;
    for (let k = i; k <= e; k++) S[k].pinGap = T.pinGaps.length;
    T.pinGaps.push({ i0: i, i1: e, pad0: S[i - 6].s, pad1: S[i - 1].s + 1, land: Math.min(N - 1, e + 8) });
  }
  // the railway: one closed loop through every level crossing (and along the station street, if there is one),
  // up on a viaduct between them and high over any road it passes
  T.rail = null;
  let streetI0 = -1, streetI1 = -1;
  for (let i = 0; i < N; i++) if (S[i].street) { if (streetI0 < 0) streetI0 = i; streetI1 = i; }
  T.street = streetI0 >= 0 ? { i0: streetI0, i1: streetI1 } : null;
  if (trains.length + (T.street ? 1 : 0) >= 2) {
    const ST = 34, half = tr => tr.E0 + ST;
    // each piece of the loop the trains must pass through, in each way it can be run: its points, and its ends
    const segs = trains.map(tr => ({ i: tr.i, tr, variants: [-1, 1].map(sg => {
      const h = half(tr), pts = [];
      for (let r = -h; r <= h; r += 2) pts.push([tr.x + tr.dx * sg * r, tr.y, tr.z + tr.dz * sg * r]);
      return { sg, pts, d0: [tr.dx * sg, tr.dz * sg], d1: [tr.dx * sg, tr.dz * sg] };
    }) }));
    if (T.street) { // the street: the line swings in from one side, runs down the middle against the traffic, and swings out the other
      const { i0, i1 } = T.street, variants = [];
      for (const sIn of [-1, 1]) for (const sOut of [-1, 1]) {
        const pts = [];
        for (let i = i1 + 22; i >= i0 - 22; i--) {
          const p = S[Math.max(0, Math.min(N - 1, i))], fa = Math.max(0, Math.min(1, (i1 + 22 - i) / 30)), fb = Math.max(0, Math.min(1, (i - (i0 - 22)) / 30));
          const ea = fa * fa * (3 - 2 * fa), eb = fb * fb * (3 - 2 * fb), lat = (1 - ea) * sIn * (p.E + 16) + (1 - eb) * sOut * (p.E + 16);
          pts.push([p.x + p.tz * lat, p.y, p.z - p.tx * lat]);
        }
        const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; };
        variants.push({ sg: 1, sIn, sOut, pts, d0: dir(pts[0], pts[1]), d1: dir(pts[pts.length - 2], pts[pts.length - 1]) });
      }
      segs.push({ i: i0, street: true, variants });
    }
    segs.sort((a, b) => a.i - b.i);
    const herm = (P0, T0, P1, T1, u) => { const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2; return [h1 * P0[0] + h2 * P1[0] + h3 * T0[0] + h4 * T1[0], h1 * P0[1] + h2 * P1[1] + h3 * T0[1] + h4 * T1[1]]; };
    // the bend from the end of one piece to the start of the next: points, and how high it has to arch to clear the road
    const bend = (A, B) => {
      const a = A.pts[A.pts.length - 1], b = B.pts[0], P0 = [a[0], a[2]], P1 = [b[0], b[2]];
      const D = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), m = Math.max(60, D * 1.1);
      const T0 = [A.d1[0] * m, A.d1[1] * m], T1 = [B.d0[0] * m, B.d0[1] * m], pts = [];
      let len = 0, prev = P0, H = 0, bad = 0;
      const n = Math.ceil(D / 3) + 30;
      for (let k = 0; k <= n; k++) { const u = k / n, q = herm(P0, T0, P1, T1, u); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; pts.push([q[0], q[1], u]); }
      for (const [x, z, u] of pts) {
        const inf = T.info(x, z); if (!inf || inf.al > inf.p.E + 14) continue;
        if (Math.hypot(x - P0[0], z - P0[1]) < 26 || Math.hypot(x - P1[0], z - P1[1]) < 26) continue;
        const base = a[1] + (b[1] - a[1]) * u, sn = Math.sin(Math.PI * u), need = inf.p.y + 16 - base;
        if (need <= 0) continue;
        if (sn < .12) { bad++; continue; }
        H = Math.max(H, need / sn);
      }
      return { pts, len, H: Math.min(90, Math.max(18, H)), bad, y0: a[1], y1: b[1] };
    };
    let best = null;
    const nv = segs.map(sg => sg.variants.length), total = nv.reduce((a, b) => a * b, 1);
    for (let code = 0; code < total; code++) {
      let c = code; const pick = segs.map((sg, k) => { const v = c % nv[k]; c = Math.floor(c / nv[k]); return sg.variants[v]; });
      let cost = 0; const bends = [];
      for (let k = 0; k < segs.length; k++) { const b = bend(pick[k], pick[(k + 1) % segs.length]); bends.push(b); cost += b.len + b.bad * 5000 + b.H * 4; }
      if (!best || cost < best.cost) best = { cost, pick, bends };
    }
    // walk the loop: through piece k, then the bend to piece k + 1
    const P = [], flat = [];
    const push = (x, y, z, f) => { const l = P[P.length - 1]; if (l && Math.hypot(x - l[0], z - l[2], y - l[1]) < 1.5) return; P.push([x, y, z]); flat.push(f); };
    segs.forEach((sg, k) => {
      const v = best.pick[k]; if (sg.tr) sg.tr.sg = v.sg; else T.street.v = v;
      for (const q of v.pts) push(q[0], q[1], q[2], true);
      const bd = best.bends[k];
      for (const [x, z, u] of bd.pts) { const e = u * u * (3 - 2 * u); push(x, bd.y0 + (bd.y1 - bd.y0) * e + bd.H * Math.pow(Math.sin(Math.PI * u), .8), z, false); }
    });
    // smooth the heights a bit so the climbs flow, but keep the crossings and the street flat
    const n = P.length;
    for (let it = 0; it < 30; it++) { const y = P.map(q => q[1]); for (let k = 0; k < n; k++) if (!flat[k]) P[k][1] = (y[(k - 1 + n) % n] + y[k] * 2 + y[(k + 1) % n]) / 4; }
    const cum = [0]; for (let k = 1; k <= n; k++) { const a = P[k - 1], b = P[k % n]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
    const RL = cum[n];
    const at = s0 => { // position and direction along the loop at distance s0
      let s1 = ((s0 % RL) + RL) % RL, lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s1) lo = m; else hi = m; }
      const a = P[lo], b = P[(lo + 1) % n], f = (s1 - cum[lo]) / Math.max(1e-6, cum[lo + 1] - cum[lo]), l = cum[lo + 1] - cum[lo] || 1;
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dz: (b[2] - a[2]) / l };
    };
    // where along the loop each crossing's centre is
    for (const tr of trains) { let bk = 0, bd = Infinity; for (let k = 0; k < n; k++) { const d = Math.hypot(P[k][0] - tr.x, P[k][2] - tr.z); if (d < bd) { bd = d; bk = k; } } tr.sc = cum[bk]; tr.dx *= tr.sg; tr.dz *= tr.sg; }
    T.rail = { P, cum, L: RL, at, n: 3, spd: 36, Lt: 41 };
  }

  // 8. coarse cell types for the AI route map (with the drawbridges shut)
  const type = [];
  T.time = -1;
  for (let r = 0; r < H; r++) {
    type.push(new Array(W).fill(' '));
    for (let c = 0; c < W; c++) {
      const i = T.info((c + .5) * CELL, (r + .5) * CELL);
      if (!i) continue;
      const ends = (i.b === 0 && i.along < -1) || (i.b === N - 1 && i.along > 1);
      if (ends || i.al >= i.p.E) continue;
      if (i.gap) { if (i.al < i.p.w) type[r][c] = 'J'; continue; }
      type[r][c] = i.s > L - 8 ? 'F' : i.al < i.p.w ? (i.s < 8 ? 'S' : '.') : ',';
    }
  }
  T.time = 0;
  T.type = type;
  T.at = (c, r) => (r < 0 || r >= H || c < 0 || c >= W) ? ' ' : type[r][c];
  T.walkable = (c, r) => T.at(c, r) !== ' ';
  T.isRoad = (c, r) => { const t = T.at(c, r); return t === '.' || t === 'S' || t === 'F'; };

  const st = S[3];
  T.grid = [-.55, -.18, .18, .55].map(f => ({ x: st.x + st.tz * f * st.w, z: st.z - st.tx * f * st.w, h: st.ang }));
  T.minY = Math.min(...S.map(s => s.y));
  T.midY = S.reduce((a, s) => a + s.y, 0) / N;
  return T;
}
