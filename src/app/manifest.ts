import type { MetadataRoute } from 'next';
import { SITE_NAME } from '@/components/badlands/data';

/* So a phone can keep the site on its home screen under the map from
   the hand, and open it without the browser's frame. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} · Minecraft-heimurinn okkar`,
    short_name: 'JOÐ',
    description: 'Minecraft-heimur vinahópsins síðan sumarið 2024. play.jodcraft.world',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#14161a',
    theme_color: '#14161a',
    lang: 'is',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      /* the size an Android home screen and a splash want; the map stands inside
         the mark's safe middle, so the same picture serves a rounded or circled icon */
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  };
}
