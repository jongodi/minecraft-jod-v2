import type { MetadataRoute } from 'next';
import { HEITI } from '@/components/badlands/data';

/* So a phone can keep the site on its home screen under its own mark, and open it without the browser's frame. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: HEITI,
    short_name: 'JOÐ',
    description: 'Minecraft-heimur vinahópsins. play.jodcraft.world',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#14161a',
    theme_color: '#14161a',
    lang: 'is',
    icons: [
      { src: '/icon.svg?v=j', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png?v=j', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png?v=j', sizes: '512x512', type: 'image/png', purpose: 'any' },
      /* what an Android home screen cuts to a shape of its own: the block smaller, so its corners stay in a circle */
      { src: '/icon-maskable-512.png?v=j', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-touch-icon.png?v=j', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  };
}
