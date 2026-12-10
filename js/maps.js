'use strict';
// Courses. Row 0 is the start line; racers drive towards higher rows.
// S = start, F = finish, . = road, space = sky (a long way down).
const CELL = 4;

const MAPS = [
  {
    name: 'Sky Switchback',
    desc: 'One road, four hairpins. Nowhere to hide.',
    rows: [
      '  SSSS        ',
      '  ....        ',
      '  ....        ',
      '  ....        ',
      '  ........... ',
      '  ........... ',
      '  ........... ',
      '         .... ',
      '         .... ',
      '         .... ',
      ' ............ ',
      ' ............ ',
      ' ............ ',
      ' ....         ',
      ' ....         ',
      ' ....         ',
      ' ....         ',
      ' .............',
      ' .............',
      ' .............',
      '          ....',
      '          ....',
      '          FFFF',
    ],
  },
  {
    name: 'Three Lanes',
    desc: 'Split lanes and an island. Block one, they take another.',
    rows: [
      '   SSSSSS   ',
      '   ......   ',
      '   ......   ',
      ' .......... ',
      ' .......... ',
      ' ...    ... ',
      ' ...    ... ',
      ' ...    ... ',
      ' ...    ... ',
      ' .......... ',
      ' .......... ',
      '   ......   ',
      '   ......   ',
      '   ......   ',
      ' .......... ',
      ' ..  ..  .. ',
      ' ..  ..  .. ',
      ' ..  ..  .. ',
      ' .......... ',
      '   ......   ',
      '   ......   ',
      '   FFFFFF   ',
    ],
  },
  {
    name: 'The Plaza',
    desc: 'Wide open square. Build your own road.',
    rows: [
      '    SSSS    ',
      '    ....    ',
      '  ........  ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      ' .......... ',
      '  ........  ',
      '    ....    ',
      '    FFFF    ',
    ],
  },
];

function buildMap(def) {
  const w = Math.max(...def.rows.map(r => r.length));
  const h = def.rows.length;
  const cells = def.rows.map(r => r.padEnd(w, ' ').split(''));
  const map = { name: def.name, w, h, cells, starts: [], finish: [] };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (cells[r][c] === 'S') map.starts.push([c, r]);
    if (cells[r][c] === 'F') map.finish.push([c, r]);
  }
  map.at = (c, r) => (r < 0 || r >= h || c < 0 || c >= w) ? ' ' : cells[r][c];
  map.isRoad = (c, r) => map.at(c, r) !== ' ';
  return map;
}
