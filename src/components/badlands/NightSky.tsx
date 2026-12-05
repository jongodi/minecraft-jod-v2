'use client';

import Image from 'next/image';

/** The top of every page but the home page: a place in the world, as the
    title screen has its panorama. Each page stands in a place of its own
    (`scene`, one of the world's screenshots in public/screenshots): the
    board in front of Ráðhúsið, the crew over Feneyjar at dusk, a wall
    under the balloons. The picture fades into the page's night toward its
    foot, and the page's title stands in it. Nothing here moves. */
export default function NightSky({ scene = '/screenshots/the-tavern.webp' }: { scene?: string }) {
  return (
    <div className="b-nightsky" aria-hidden="true">
      <Image src={scene} alt="" fill loading="eager" sizes="100vw" className="b-nightsky__scene" />
    </div>
  );
}
