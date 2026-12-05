'use client';

import { memo, useEffect } from 'react';
import { Cloud, Moon, Stars, type CLOUDS } from './Bits';
import { useMoonPhase } from './Season';
import { startEveningFallback } from '@/effects/evening';

/** The sky behind the home page: the game's afternoon blue over the cloud
    layer, the turn of the evening laid over it, then the night. Each is a
    layer whose opacity reads `--evening`, which CSS drives from scroll where
    scroll-driven animations exist and a small script drives elsewhere. The
    sun is the hero's (it sets into the clouds there); the stars and
    tonight's moon come out here as the night does. */
function Sky() {
  useEffect(() => startEveningFallback(), []);
  const moon = useMoonPhase();
  return (
    <div className="b-sky" aria-hidden="true">
      <div className="b-sky__dusk" />
      <div className="b-sky__night" />
      <Stars className="b-sky__stars" />
      {moon !== null && <Moon phase={moon} className="b-sky__moon" />}
      {/* The far clouds, over the horizon behind the hero's banks: the same
          layer, further off, drifting a few cells east as the page goes down,
          white in the afternoon and grey against the stars at night. */}
      <div className="b-sky__clouds">
        <CloudSet tone="day" />
        <CloudSet tone="night" />
      </div>
    </div>
  );
}

/* Which cloud hangs where is the stylesheet's (badlands.css, .b-cloud--1 …). */
const SKY_CLOUDS: (keyof typeof CLOUDS)[] = ['a', 'b', 'c', 'd'];
/** The game's flat clouds, a set of four; the pages' sky hangs the night's (NightSky.tsx). */
export function CloudSet({ tone }: { tone: 'day' | 'night' }) {
  return (
    <div className={`b-clouds b-clouds--${tone}`}>
      {SKY_CLOUDS.map((shape, i) => <Cloud key={shape} shape={shape} className={`b-cloud b-cloud--${i + 1}`} />)}
    </div>
  );
}

/* Memoised: the home page re-renders whenever the server's status, the lit
   door or the open room changes, and this section depends on none of them. */
export default memo(Sky);
