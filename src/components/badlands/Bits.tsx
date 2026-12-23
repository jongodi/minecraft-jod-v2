import type { CSSProperties } from 'react';

/* Small pixel-drawn things shared across the site. Every shape is made of
   whole-unit rectangles so it stays crisp at any integer scale. */


/** JOÐ's mark, the same picture as the tab's icon: the map from the hand with the Ð on it. */
export function Mark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src="/icon.svg" alt="" width={40} height={40} />;
}

/** A lantern. Lit or dark is decided by the parent's class. */
export function Lantern({ lit, className, style }: { lit: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span className={`b-lantern${lit ? ' is-lit' : ''}${className ? ` ${className}` : ''}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 12 18">
        <g fill="currentColor">
          <rect x="4" y="0" width="4" height="1" />
          <rect x="3" y="1" width="1" height="2" />
          <rect x="8" y="1" width="1" height="2" />
          <rect x="2" y="3" width="8" height="2" />
          <rect x="2" y="5" width="1" height="8" />
          <rect x="9" y="5" width="1" height="8" />
          <rect x="1" y="13" width="10" height="2" />
          <rect x="3" y="15" width="6" height="1" />
        </g>
        <rect className="b-lantern__glass" x="3" y="5" width="6" height="8" />
        <rect className="b-lantern__flame" x="5" y="8" width="2" height="3" />
      </svg>
    </span>
  );
}

/* The game's clouds: flat slabs on a grid, ragged at the ends. Each is rows
   of [x, y, width] one cell tall; the last row is the underside, which the
   sunset lights from below. */
type CloudShape = { w: number; h: number; rows: ReadonlyArray<readonly [number, number, number]> };
export const CLOUDS: Record<'a' | 'b' | 'c' | 'd', CloudShape> = {
  a: { w: 30, h: 4, rows: [[10, 0, 8], [4, 1, 21], [0, 2, 30], [6, 3, 13]] },
  b: { w: 24, h: 4, rows: [[6, 0, 9], [2, 1, 18], [0, 2, 24], [4, 3, 13]] },
  c: { w: 16, h: 3, rows: [[3, 0, 7], [0, 1, 16], [2, 2, 10]] },
  d: { w: 12, h: 3, rows: [[2, 0, 6], [0, 1, 12], [3, 2, 6]] },
};

const STAR_TILE: Array<[number, number, number]> = [
  [12, 18, 2], [58, 7, 1], [91, 40, 2], [140, 22, 1], [176, 66, 2], [33, 84, 1], [118, 96, 2], [64, 132, 1],
  [160, 150, 2], [21, 168, 1], [99, 176, 1], [189, 118, 1], [136, 184, 2], [76, 52, 1], [8, 120, 1], [172, 12, 1],
];

/** Stars at pixel scale, tiled. */
export function Stars({ className }: { className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <defs>
        <pattern id="b-stars" width="200" height="200" patternUnits="userSpaceOnUse">
          {STAR_TILE.map(([x, y, s]) => <rect key={`${x}-${y}`} x={x} y={y} width={s} height={s} fill="currentColor" />)}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#b-stars)" />
    </svg>
  );
}

const FLAMES: ReadonlyArray<ReadonlyArray<[number, number, number, number, string]>> = [
  /* x, y, w, h, colour: three frames of the same fire */
  [[7, 2, 2, 2, 'var(--sun)'], [6, 4, 4, 2, 'var(--sun)'], [5, 6, 6, 2, 'var(--ember)'], [4, 8, 8, 3, 'var(--ember)'], [6, 6, 2, 4, 'var(--sun)']],
  [[8, 1, 2, 3, 'var(--sun)'], [6, 4, 5, 2, 'var(--sun)'], [4, 6, 7, 2, 'var(--ember)'], [4, 8, 8, 3, 'var(--ember)'], [7, 6, 2, 4, 'var(--sun)']],
  [[6, 3, 2, 2, 'var(--sun)'], [5, 5, 5, 1, 'var(--sun)'], [5, 6, 6, 2, 'var(--ember)'], [3, 8, 10, 3, 'var(--ember)'], [6, 6, 3, 4, 'var(--sun)']],
];

/* The stones round the footer's fire, [x, y, w, h]: two at its sides, a row in
   front, each with a pixel of light on its top where the fire catches it. */
const STONES: ReadonlyArray<readonly [number, number, number, number]> = [[0, 12, 1, 3], [15, 12, 1, 3], [1, 14, 2, 2], [4, 15, 2, 1], [7, 14, 3, 2], [11, 15, 2, 1], [13, 14, 2, 2]];

/* The hay bale a signal fire stands on, under the logs, [x, y, w, h, colour]:
   the straw, lit along its top, bound by two rows of twine, a few straws
   catching the light. */
const BALE: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [0, 14, 16, 6, 'var(--tc-yellow)'], [0, 14, 16, 1, 'var(--sun)'], [0, 16, 16, 1, 'var(--tc-orange)'], [0, 18, 16, 1, 'var(--tc-orange)'],
  [3, 15, 1, 1, 'var(--sun)'], [11, 17, 1, 1, 'var(--sun)'], [6, 19, 1, 1, 'var(--sun)'],
];

/** The campfire in the footer: a three-frame pixel flame on two logs, in a
    ring of stones there. A play night's fire is the same one, without the
    stones; burnt down, only embers glow on the logs. `signal`: the game's
    signal fire, on a hay bale, its column of smoke taller than a plain
    fire's, on the day a fire is lit for (signal.ts); the bale stands where
    the ring's sides were, with the ring's front row on the ground before it. */
const SMOKE = [0, 1, 2, 3, 4, 5];
const SIGNAL_SMOKE = [0, 1, 2, 3, 4, 5, 6, 7];

export function Campfire({ embers = false, stones = false, signal = false, className }: { embers?: boolean; stones?: boolean; signal?: boolean; className?: string } = {}) {
  /* On the bale everything stands six of the fire's pixels higher, so the
     drawing is that much taller; its foot is the bale's, or with the ring,
     the front row of stones on the ground before it, two pixels lower. */
  const lift = signal ? 6 : 0;
  const tall = signal ? (stones ? 22 : 20) : 16;
  return (
    <span className={`b-fire${signal ? ' is-signal' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg viewBox={`0 0 16 ${tall}`}>
        {embers ? (
          <g>
            <rect x="5" y="10" width="2" height="1" fill="var(--ember)" />
            <rect x="8" y="9" width="1" height="2" fill="var(--ember)" />
            <rect x="10" y="10" width="1" height="1" fill="var(--sun)" />
          </g>
        ) : FLAMES.map((frame, i) => (
          <g key={i} className="b-fire__frame" style={{ animationDelay: `${-i * 300}ms` }}>
            {frame.map(([x, y, w, h, fill]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={fill} />)}
          </g>
        ))}
        <rect x="2" y="11" width="12" height="2" fill="var(--wood)" />
        <rect x="1" y="13" width="14" height="1" fill="var(--wood)" />
        <rect x="3" y="12" width="3" height="1" fill="var(--tc-red)" />
        <rect x="10" y="12" width="3" height="1" fill="var(--tc-red)" />
        {signal && BALE.map(([x, y, w, h, fill]) => <rect key={`${x}-${y}-${fill}`} x={x} y={y} width={w} height={h} fill={fill} />)}
        {stones && STONES.filter(([, y]) => !signal || y >= 14).map(([x, y, w, h]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y + lift} width={w} height={h} fill="var(--ink-faint)" />
            <rect x={x} y={y + lift} width={w} height="1" fill="var(--text-faint)" />
          </g>
        ))}
      </svg>
      {/* the column of smoke a campfire in the game sends up, the signal the
          crew is camped: square puffs that rise, drift with the wind, grow
          and thin out (badlands.css). Only the fire in its ring of stones,
          and the signal fire, whose column is taller and has more puffs. */}
      {(stones || signal) && !embers && <span className="b-fire__smoke">{(signal ? SIGNAL_SMOKE : SMOKE).map(i => <i key={i} style={signal ? { ['--i' as string]: i } : undefined} />)}</span>}
    </span>
  );
}

/** A pixel arrow pointing left or right. */
export function ArrowIcon({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" style={flip ? { transform: 'scaleX(-1)' } : undefined} shapeRendering="crispEdges">
      <path d="M2 7h8V5h2v2h2v2h-2v2h-2V9H2V7z" />
    </svg>
  );
}

/** A pixel cross, the way out of anything that opens over the page. The
    system's own ✕ is not in any of the three faces, so it would be drawn
    smooth in a fallback font; this one is on the grid. */
export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path d="M3 3h2v2H3zm2 2h2v2H5zm6-2h2v2h-2zm-2 2h2v2H9zM7 7h2v2H7zM5 9h2v2H5zm4 0h2v2H9zm-6 2h2v2H3zm8 0h2v2h-2z" />
    </svg>
  );
}

/** A pixel tick: an answer given. */
export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path d="M12 3h2v2h-2zm-2 2h2v2h-2zM8 7h2v2H8zM6 9h2v2H6zM2 7h2v2H2zm2 2h2v2H4zm2 2h2v2H6z" />
    </svg>
  );
}

export function FoldedMapIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path fillRule="evenodd" d="M0 3h5v11H0zm1 7v2h2v-2z" />
      <path fillRule="evenodd" d="M5 1h6v11H5zm1 6v2h2V7z" opacity="0.55" />
      <path fillRule="evenodd" d="M11 3h5v11h-5zm1 2h1v1h-1zm2 0h1v1h-1zm-1 1h1v1h-1zm-1 1h1v1h-1zm2 0h1v1h-1z" />
    </svg>
  );
}

export function PictureIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path fillRule="evenodd" d="M1 2h14v12H1zm2 2v8h10V4z" />
      <path d="M10 5h2v2h-2zM6 7h2v1H6zM5 8h4v1H5zM4 9h6v1H4zm7 0h1v1h-1zm-7 1h8v2H4z" />
    </svg>
  );
}

/** A wall calendar: two rings, the month's band and a few days, for the day a fire is lit for. */
export function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path d="M4 0h2v2H4zm6 0h2v2h-2z" />
      <path fillRule="evenodd" d="M1 2h14v13H1zm1 4v8h12V6z" />
      <path d="M4 8h2v2H4zm3 0h2v2H7zm3 0h2v2h-2zm-6 3h2v2H4zm3 0h2v2H7z" />
    </svg>
  );
}

/** The pixel chevron: the way a month is turned, the way back up the evening. */
export function ChevronIcon({ dir, className }: { dir: 'left' | 'right' | 'down' | 'up'; className?: string }) {
  const d = {
    left:  'M9 3h2v2H9zM7 5h2v2H7zM5 7h2v2H5zm2 2h2v2H7zm2 2h2v2H9z',
    right: 'M5 3h2v2H5zm2 2h2v2H7zm2 2h2v2H9zM7 9h2v2H7zm-2 2h2v2H5z',
    down:  'M3 5h2v2H3zm2 2h2v2H5zm2 2h2v2H7zm2-2h2v2H9zm2-2h2v2h-2z',
    up:    'M7 5h2v2H7zM5 7h2v2H5zm4 0h2v2H9zM3 9h2v2H3zm8 0h2v2h-2z',
  }[dir];
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path d={d} />
    </svg>
  );
}

/** Sound: a small pixel speaker, with two waves when on. */
export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">
      <path d="M2 6h3v4H2zM5 4h2v8H5zM7 2h2v12H7z" />
      {on && <path d="M11 5h2v6h-2zm3-2h1v10h-1z" />}
    </svg>
  );
}

/* A wax seal on the 16 by 16 grid: a blob of wax with a pixel or two run
   over its edge, the raised disc pressed into it, and the light along its top
   (only there: light at the left rim ran into the Ð's crossbar, and the Ð
   read as a D). The link cards draw the same three shapes (src/lib/og-seal.tsx). */
export const SEAL_WAX = 'M5 0h6v1h2v1h1v2h1v1h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-1H1v-2H0V5h1V3h1V2h1V1h2zM15 7h1v2h-1zM7 15h2v1H7z';
export const SEAL_DISC = 'M6 2h4v1h2v1h1v2h1v4h-1v2h-1v1h-2v1H6v-1H4v-1H3v-2H2V6h1V4h1V3h2z';
export const SEAL_LIGHT = 'M6 2h4v1H6zM4 3h2v1H4zM10 3h2v1h-2z';

/** The seal of the place: JOÐ's Ð pressed into red wax, the way a notice on
    the frontier was made good. Set at 48 px or larger, where the Ð reads as
    Ð (a pixel Ð closed into a D at 32 px and under). Three places carry it:
    the foot of a wanted poster, the copy toast, and a member's poster. */
export function Seal({ className }: { className?: string }) {
  return (
    <span className={`b-seal${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges">
        <path d={SEAL_WAX} fill="currentColor" />
        <path d={SEAL_DISC} fill="var(--seal-deep)" />
        <path d={SEAL_LIGHT} fill="var(--seal-light)" />
      </svg>
      <span className="b-seal__eth">Ð</span>
    </span>
  );
}

