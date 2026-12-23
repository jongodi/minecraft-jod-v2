import type { Metadata } from 'next';
import Link from 'next/link';
import LostScreen from '@/components/badlands/LostScreen';

export const metadata: Metadata = { title: 'Fannst ekki' };

/* Any address the site doesn't have, and a wall for a name that isn't in the
   crew: the game's death screen, as the game words a fall out of the world.
   Respawn takes the visitor back onto the block, which hangs in the dark
   over whoever fell off it. */
export default function NotFound() {
  return (
    <LostScreen
      title="Þú dóst!"
      cause="Þú féllst út úr heiminum."
      score={0}
      actions={<>
        <Link href="/" className="sn-hnappur">Lifna aftur við</Link>
        <Link href="/taflan" className="sn-hnappur">Á töfluna</Link>
      </>}
    >
      {/* the game's screen has no paragraph: the cause says it */}
      {null}
    </LostScreen>
  );
}
