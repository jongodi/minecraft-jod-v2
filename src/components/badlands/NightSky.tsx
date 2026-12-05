'use client';

import { Moon, Stars } from './Bits';
import { CloudEdge } from './Clouds';
import { CloudSet } from './Sky';
import { useMoonPhase } from './Season';

/** The sky over the top of every page but the home page: the evening the
    home page goes down into, held at its turn, the last of the day low in
    the west and the first stars over it, tonight's moon risen (src/lib/moon.ts),
    and along its foot the underside of the cloud layer, which the page's
    night begins under. The page's title stands in it. Nothing here moves;
    the moon comes out once the browser knows which night it is. */
export default function NightSky() {
  const moon = useMoonPhase();
  return (
    <div className="b-nightsky" aria-hidden="true">
      <Stars className="b-nightsky__stars" />
      {moon !== null && <Moon phase={moon} className="b-nightsky__moon" />}
      {/* the far clouds, grey against the dusk, drifting a few cells east with the scroll */}
      <CloudSet tone="night" />
      <CloudEdge className="b-nightsky__edge" />
    </div>
  );
}
