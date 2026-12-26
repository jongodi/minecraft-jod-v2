import type { Metadata } from 'next';
import Link from 'next/link';
import LostScreen from '@/components/badlands/LostScreen';

export const metadata: Metadata = { title: 'Tengingin rofnaði' };
export const dynamic = 'force-static';

/* The game's lost-connection screen, in the site's clothes: what a phone or
   a computer sees when it opens the site with no network (public/sw.js keeps
   this page, with its stylesheets and faces). The one button asks again, as
   the game's does. */
export default function OfflinePage() {
  return (
    <LostScreen
      title="Tengingin rofnaði"
      cause="Sambandið við JOÐ slitnaði."
      actions={<Link href="/" className="sn-hnappur">Aftur í heiminn</Link>}
    >
      Tækið nær ekki á netið núna. Reyndu aftur þegar sambandið er komið.
    </LostScreen>
  );
}
