import { memo } from 'react';
import { Sun } from './Bits';
import { FAR, MID, NEAR, type Plateau } from './ridges';

/* The badlands under the title screen's sunset: three ridges of terracotta,
   stepped as the game steps them, one block at a time, each banded with the
   clays the biome lays down in it, and the game's square sun going down
   behind the furthest. The sky itself is the page's (Sky.tsx); the hour comes
   from CSS (--evening, badlands.css): each ridge is its rock drawn once in
   its sunset colours, with the night laid over it as a second drawing of the
   same outline whose opacity rises with the evening, and each sinks a few
   pixels as the page goes down, the far one most. So a scroll frame moves a
   layer and fades its night, on the compositor, and repaints nothing. */

export const W = 480;
export const H = 120;

function outline(plateaus: readonly Plateau[]): string {
  let x = 0;
  let d = `M0 ${H}`;
  for (const [w, h] of plateaus) {
    d += ` V${H - h} H${x + w}`;
    x += w;
  }
  return `${d} V${H} Z`;
}

/** The top of every plateau, a row lighter: the sky falls on it, as it falls on the top of a block. */
function lips(plateaus: readonly Plateau[]): string {
  let x = 0;
  return plateaus.map(([w, h]) => { const d = `M${x} ${H - h}h${w}v2h-${w}z`; x += w; return d; }).join('');
}

/* The strata, as the biome lays them: [y, height, clay], clipped to the
   ridge. The near ridge carries them thick and full, the middle one thinner,
   the far one faint, so they never take the edge off the name in front. */
type Band = readonly [number, number, string];
const NEAR_BANDS: Band[] = [[H - 31, 4, 'var(--tc-red)'], [H - 25, 2, 'var(--tc-white)'], [H - 21, 5, 'var(--tc-orange)'], [H - 13, 3, 'var(--tc-yellow)'], [H - 7, 2, 'var(--tc-plain)']];
const MID_BANDS: Band[]  = [[H - 46, 2, 'var(--tc-white)'], [H - 40, 3, 'var(--tc-yellow)'], [H - 33, 2, 'var(--tc-red)'], [H - 26, 4, 'var(--tc-white)'], [H - 18, 3, 'var(--tc-brown)'], [H - 10, 2, 'var(--tc-yellow)']];
const FAR_BANDS: Band[]  = [[H - 60, 2, 'var(--tc-white)'], [H - 52, 3, 'var(--tc-yellow)'], [H - 43, 2, 'var(--tc-white)'], [H - 36, 3, 'var(--tc-orange)']];

/* the three ridges, furthest first; shared with the link card (opengraph-image.tsx) */
export const RIDGES = [
  { mod: 'far', d: outline(FAR), lip: lips(FAR), bands: FAR_BANDS, faint: true },
  { mod: 'mid', d: outline(MID), lip: lips(MID), bands: MID_BANDS, faint: false },
  { mod: 'near', d: outline(NEAR), lip: lips(NEAR), bands: NEAR_BANDS, faint: false },
] as const;

const BOX = `0 0 ${W} ${H}`;

/* `snow`: in the season of it (src/lib/season.ts) the tops of the plateaus are white */
function Mesas({ snow = false }: { snow?: boolean }) {
  return (
    <div className={`b-mesa${snow ? ' is-snow' : ''}`} aria-hidden="true">
      {/* the sun, low over the far ridge, and its light in the air round it */}
      <div className="b-mesa__glow" />
      <div className="b-mesa__sun"><Sun /></div>
      {RIDGES.map(({ mod, d, lip, bands, faint }) => (
        <div key={mod} className={`b-mesa__layer b-mesa__layer--${mod}`}>
          <svg viewBox={BOX} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
            <defs><clipPath id={`b-mesa-${mod}`}><path d={d} /></clipPath></defs>
            <path className="b-mesa__rock" d={d} />
            <g clipPath={`url(#b-mesa-${mod})`} fillOpacity={faint ? 0.38 : undefined}>
              {bands.map(([y, h, fill]) => <rect key={y} x="0" y={y} width={W} height={h} fill={fill} />)}
            </g>
            <path className="b-mesa__lip" d={lip} />
            {/* the haze between the far ridge and the eye: the horizon's gold, thicker the lower it is */}
            {mod === 'far' && (
              <g className="b-mesa__haze" clipPath="url(#b-mesa-far)">
                <rect x="0" y={H - 44} width={W} height="10" fillOpacity="0.18" />
                <rect x="0" y={H - 34} width={W} height="34" fillOpacity="0.4" />
              </g>
            )}
          </svg>
          <svg className="b-mesa__shade" viewBox={BOX} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges"><path d={d} /></svg>
        </div>
      ))}
      {/* the clays cut through at the foot, where the badlands give onto the world below */}
      <div className="b-mesa__strata" />
    </div>
  );
}

/* Memoised: the hero re-renders as the server and the nights change, and none of it reaches the land. */
export default memo(Mesas);
