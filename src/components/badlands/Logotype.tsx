/* The name as the title screen sets it: JOÐ built of blocks, each letter
   three blocks thick, standing two blocks deep with its sides in the
   shade below it, as the game draws a block lit from overhead. Its face is
   cut from the badlands: the clays run through it in their bands, as they
   run through the mesas behind it (`STRATA`). Drawn once
   from the rows below into a handful of paths, so it is crisp at any size
   and costs a few nodes. The counters of the O and the Ð are windows: dark
   (the panorama through them) until the server is up with somebody in it,
   then lit in the lamp, with the cross of a window frame (`home`). The
   shapes are exported for the link card (opengraph-image.tsx), which draws
   the same name. */

const J = [
  '..######',
  '..######',
  '.....###',
  '.....###',
  '.....###',
  '.....###',
  '###..###',
  '###..###',
  '########',
  '.######.',
];
const O = [
  '.########.',
  '##########',
  '###....###',
  '###....###',
  '###....###',
  '###....###',
  '###....###',
  '###....###',
  '##########',
  '.########.',
];
/* the bar runs two blocks out to the left of the stem and one into the counter, so the letter never reads as a D */
const ETH = [
  '..#######...',
  '..#########.',
  '..###...####',
  '..###....###',
  '######...###',
  '######...###',
  '..###....###',
  '..###...####',
  '..#########.',
  '..#######...',
];

const GAP = 1;
export const DEPTH = 2;
const LETTERS = [J, O, ETH];
export const ROWS = J.length;

/* the three letters side by side on one grid */
const GRID: boolean[][] = Array.from({ length: ROWS }, (_, y) =>
  LETTERS.flatMap((l, i) => [...(i > 0 ? Array(GAP).fill('.') : []), ...l[y]]).map(c => c === '#'));
export const WIDTH = GRID[0].length;
const at = (g: boolean[][], x: number, y: number) => !!g[y]?.[x];

/** One path of the cells set in `g`, a rectangle per run along a row. */
function pathOf(g: boolean[][]): string {
  let d = '';
  g.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) { x += 1; continue; }
      let w = 1;
      while (row[x + w]) w += 1;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w;
    }
  });
  return d;
}

export const FACE = pathOf(GRID);
/* the clays through the face, top to bottom: [first row, colour], each band
   running to the next; the lightest at the top, where the sky lights it */
export const STRATA: readonly (readonly [number, string])[] = [
  [0, '#F6E9D2'], [4, '#EFBF72'], [6, '#F6E9D2'], [7, '#DF8F5E'],
];
/* the top edge of every block the sky falls on: a row lighter than the face */
export const LIT = pathOf(GRID.map((row, y) => row.map((on, x) => on && !at(GRID, x, y - 1))));
/* a rim of the night round the whole, face and sides, so the name holds on any part of the panorama */
export const RIM = pathOf(Array.from({ length: ROWS + DEPTH + 2 }, (_, yy) => Array.from({ length: WIDTH + 2 }, (_, xx) => {
  const x = xx - 1, y = yy - 1;
  for (let dy = -1; dy <= DEPTH + 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(GRID, x - dx, y - dy)) return true;
  return false;
})));

/* the windows, in the counters (x, y, width, height on the grid) */
export const WINDOWS = [
  { x: 12, y: 2, w: 4, h: 6 },   // the O
  { x: 26, y: 2, w: 3, h: 6 },   // the Ð, right of its bar
];

export default function Logotype({ home }: { home: boolean }) {
  return (
    <svg className={`b-logo${home ? ' is-home' : ''}`} viewBox={`-1 -1 ${WIDTH + 2} ${ROWS + DEPTH + 2}`} aria-hidden="true" shapeRendering="crispEdges">
      <defs>
        <linearGradient id="b-logo-strata" x1="0" y1="0" x2="0" y2={ROWS} gradientUnits="userSpaceOnUse">
          {STRATA.flatMap(([row, colour], i) => {
            const end = STRATA[i + 1]?.[0] ?? ROWS;
            return [<stop key={`${row}a`} offset={row / ROWS} stopColor={colour} />, <stop key={`${row}b`} offset={end / ROWS} stopColor={colour} />];
          })}
        </linearGradient>
      </defs>
      <path className="b-logo__rim" d={RIM} transform="translate(-1 -1)" />
      <path className="b-logo__side2" d={FACE} transform={`translate(0 ${DEPTH})`} />
      <path className="b-logo__side1" d={FACE} transform="translate(0 1)" />
      {WINDOWS.map(w => (
        <g key={w.x} className="b-logo__window">
          <rect x={w.x} y={w.y} width={w.w} height={w.h} />
          <rect className="b-logo__frame" x={w.x + w.w / 2 - 0.25} y={w.y} width="0.5" height={w.h} />
          <rect className="b-logo__frame" x={w.x} y={w.y + w.h / 2 - 0.25} width={w.w} height="0.5" />
        </g>
      ))}
      <path className="b-logo__face" d={FACE} />
      <path className="b-logo__lit" d={LIT} />
    </svg>
  );
}
