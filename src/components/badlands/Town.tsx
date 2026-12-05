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
