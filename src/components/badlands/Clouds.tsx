import { memo } from 'react';

/* The cloud layer. The game draws its clouds as flat slabs four blocks
   thick at one height over the whole world; from above, in its fancy
   setting, a slab shows a white top and a greyer side. The site is drawn
   from above that layer: the arrival is the afternoon over it, and every
   place the visitor goes is under it, in the night. So the clouds are the
   one divider the site has between the sky and the night (DESIGN.md).

   Every shape here is whole cells of a grid, as the game's clouds are, and
   each bank is drawn twice in the same outline: once in the day's colours
   and once in the night's, the night's copy laid over the day's and faded
   in with the evening (badlands.css), so a scroll frame is one opacity. */

/** One row of slabs: [x, width] in cells, standing at `y` with a top face
    `top` cells deep and a side `side` cells deep under it. */
type Row = { y: number; top: number; side: number; slabs: ReadonlyArray<readonly [number, number]> };

/** A bank of rows on a grid `w` cells wide and `h` deep. The last row is the
    near edge of the layer and runs to the foot of the drawing, its underside
    in the shade the sun never reaches. `steps` are that edge's plateaus,
    [width, rise] in cells, so it is never a ruled line. */
interface Bank { w: number; h: number; rows: Row[]; near: { y: number; top: number; side: number; steps: ReadonlyArray<readonly [number, number]> } }

function nearPath(b: Bank, depth: 'top' | 'side' | 'under'): string {
  const { y, top, side, steps } = b.near;
  let x = 0;
  let d = '';
  for (const [w, rise] of steps) {
    const at = y - rise;
    const from = depth === 'top' ? at : depth === 'side' ? at + top : at + top + side;
    d += `M${x} ${from}H${x + w}V${b.h}H${x}Z`;
    x += w;
  }
  return d;
}

function Drawing({ bank, tone, className }: { bank: Bank; tone: 'day' | 'night'; className: string }) {
  return (
    <svg className={`${className} b-bank--${tone}`} viewBox={`0 0 ${bank.w} ${bank.h}`} preserveAspectRatio="none" aria-hidden="true" shapeRendering="crispEdges">
      {bank.rows.map(r => (
        <g key={r.y}>
          {r.slabs.map(([x, w]) => (
            <g key={x}>
              <rect className="b-bank__side" x={x} y={r.y + r.top} width={w} height={r.side} />
              <rect className="b-bank__top" x={x} y={r.y} width={w} height={r.top} />
            </g>
          ))}
        </g>
      ))}
      {/* each depth runs to the foot of the drawing, so they are laid top
          first and the deeper ones over it: the side over the top's lower
          part, the underside over the side's */}
      <path className="b-bank__top" d={nearPath(bank, 'top')} />
      <path className="b-bank__side" d={nearPath(bank, 'side')} />
      <path className="b-bank__under" d={nearPath(bank, 'under')} />
    </svg>
  );
}

/* The hero's banks. The back one stands behind the name, the near one in
   front of its feet, so the letters stand in the layer. The near edge runs
   level over the right two thirds, the crew's floor (Hero.tsx): they stand
   at a height the stylesheet knows, whatever the width. A phone draws the
   same idea on a narrower grid, so a cell stays near square at its width. */
const BACK_WIDE: Bank = {
  w: 240, h: 40,
  rows: [
    { y: 8,  top: 2, side: 2, slabs: [[0, 26], [34, 38], [84, 16], [108, 46], [166, 24], [198, 42]] },
    { y: 16, top: 3, side: 3, slabs: [[-4, 44], [52, 28], [92, 58], [160, 38], [206, 38]] },
  ],
  near: { y: 30, top: 3, side: 3, steps: [[240, 0]] },
};
const NEAR_WIDE: Bank = {
  w: 240, h: 40,
  rows: [],
  near: { y: 24, top: 4, side: 4, steps: [[18, 2], [26, 0], [12, 3], [34, 1], [10, 3], [140, 0]] },
};
const BACK_PHONE: Bank = {
  w: 80, h: 40,
  rows: [
    { y: 9,  top: 2, side: 2, slabs: [[0, 12], [18, 20], [44, 10], [60, 22]] },
    { y: 17, top: 3, side: 3, slabs: [[-2, 26], [30, 18], [54, 28]] },
  ],
  near: { y: 30, top: 3, side: 3, steps: [[80, 0]] },
};
const NEAR_PHONE: Bank = {
  w: 80, h: 40,
  rows: [],
  near: { y: 24, top: 4, side: 4, steps: [[10, 2], [12, 0], [6, 3], [52, 0]] },
};

/** One of the hero's two banks, `back` or `near`, in both lights and both widths. */
function CloudBankDrawn({ layer }: { layer: 'back' | 'near' }) {
  const wide = layer === 'back' ? BACK_WIDE : NEAR_WIDE;
  const phone = layer === 'back' ? BACK_PHONE : NEAR_PHONE;
  return (
    <div className={`b-bank b-bank--${layer}`} aria-hidden="true">
      <Drawing bank={wide} tone="day" className="b-bank__draw b-bank__draw--wide" />
      <Drawing bank={wide} tone="night" className="b-bank__draw b-bank__draw--wide" />
      <Drawing bank={phone} tone="day" className="b-bank__draw b-bank__draw--phone" />
      <Drawing bank={phone} tone="night" className="b-bank__draw b-bank__draw--phone" />
    </div>
  );
}
export const CloudBank = memo(CloudBankDrawn);

/* The edge of the layer seen from under it, along the foot of a page's sky
   (NightSky.tsx): one ragged row, its underside towards the visitor. */
const EDGE: Bank = {
  w: 160, h: 16,
  rows: [{ y: 2, top: 2, side: 2, slabs: [[6, 18], [40, 26], [92, 14], [120, 30]] }],
  near: { y: 8, top: 2, side: 2, steps: [[14, 2], [22, 0], [10, 3], [30, 1], [12, 2], [26, 0], [16, 2], [30, 0]] },
};
export function CloudEdge({ className }: { className?: string }) {
  return (
    <div className={`b-edge${className ? ` ${className}` : ''}`} aria-hidden="true">
      <Drawing bank={EDGE} tone="night" className="b-edge__draw" />
    </div>
  );
}

/* The town at night, along the horizon behind the campfire (Footer.tsx):
   the roofs, the castle's tower and the lighthouse of the screenshots,
   in the night's blue, with a few windows lit. [x, y, w, h] on a grid 240
   by 40, each shape a whole number of cells. */
const TOWN: ReadonlyArray<readonly [number, number, number, number]> = [
  /* ground line of the far shore */
  [0, 34, 240, 6],
  /* houses, west */
  [6, 28, 10, 6], [8, 26, 6, 2], [10, 24, 2, 2],
  [18, 30, 8, 4], [20, 28, 4, 2],
  [30, 26, 12, 8], [32, 24, 8, 2], [34, 22, 4, 2],
  /* the castle: a keep and two towers */
  [52, 22, 26, 12], [50, 18, 6, 16], [74, 16, 6, 18], [50, 16, 2, 2], [54, 16, 2, 2], [74, 14, 2, 2], [78, 14, 2, 2],
  [60, 18, 10, 4], [62, 14, 6, 4], [64, 10, 2, 4],
  /* the street */
  [90, 29, 10, 5], [92, 27, 6, 2], [102, 27, 12, 7], [104, 25, 8, 2], [106, 23, 4, 2],
  [118, 30, 8, 4], [128, 26, 10, 8], [130, 24, 6, 2], [132, 22, 2, 2],
  /* the lighthouse, striped in the screenshots, here one dark column with its lamp */
  [150, 12, 6, 22], [149, 10, 8, 2], [151, 6, 4, 4], [152, 4, 2, 2],
  /* houses, east */
  [166, 28, 12, 6], [168, 26, 8, 2], [170, 24, 4, 2],
  [182, 30, 6, 4], [192, 26, 14, 8], [194, 24, 10, 2], [196, 22, 6, 2], [198, 20, 2, 2],
  [212, 29, 10, 5], [214, 27, 6, 2], [226, 27, 10, 7], [228, 25, 6, 2],
];
const WINDOWS: ReadonlyArray<readonly [number, number]> = [
  [10, 30], [34, 28], [38, 30], [56, 26], [66, 24], [70, 28], [76, 20], [94, 30], [106, 29], [110, 31],
  [132, 28], [170, 30], [196, 28], [200, 30], [216, 31], [230, 29],
];
/* Where snow lies in winter: every cell along a shape's top that no other
   shape covers from above, merged into runs. Worked out once. */
const SNOW: ReadonlyArray<readonly [number, number, number]> = (() => {
  const covered = (x: number, y: number) => TOWN.some(([sx, sy, sw, sh]) => x >= sx && x < sx + sw && y >= sy && y < sy + sh);
  const runs: [number, number, number][] = [];
  for (const [sx, sy, sw] of TOWN) {
    let from = -1;
    for (let x = sx; x <= sx + sw; x++) {
      const open = x < sx + sw && !covered(x, sy - 1);
      if (open && from < 0) from = x;
      if (!open && from >= 0) { runs.push([from, sy, x - from]); from = -1; }
    }
  }
  return runs;
})();

/** The town at night; `snow` lays a cell of it on every roof and on the shore. */
export function Town({ className, snow = false }: { className?: string; snow?: boolean }) {
  return (
    <svg className={`b-town${className ? ` ${className}` : ''}`} viewBox="0 0 240 40" preserveAspectRatio="xMidYMax slice" aria-hidden="true" shapeRendering="crispEdges">
      <g className="b-town__land">{TOWN.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} />)}</g>
      {snow && <g className="b-town__snow">{SNOW.map(([x, y, w]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="1" />)}</g>}
      <g className="b-town__lit">{WINDOWS.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="2" height="2" />)}</g>
      {/* the lighthouse's lamp, the one light that is a little more than a window */}
      <rect className="b-town__lamp" x="151" y="7" width="4" height="2" />
    </svg>
  );
}
