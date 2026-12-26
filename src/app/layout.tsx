import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { HEITI, SERVER_IP, SITE_NAME, TITLE_TEMPLATE } from '@/components/badlands/data';
import Offline from './Offline';

/* One family, one file of three kilobytes: Joðletur, drawn for the site on
   an eight pixel grid as the game's own type is, with every letter Icelandic
   asks for. It is sharp only at multiples of eight pixels, which is what the
   sizes in tokens.css are. Blocked rather than swapped: it is here before the
   first paint, and a line in another face first would be a line that jumps. */
const jod = localFont({
  src: './fonts/jodletur.woff2',
  weight: '400',
  variable: '--font-jod',
  display: 'block',
});

/* Which deploy this is, for the lost-connection screen's worker (Offline.tsx):
   the commit Vercel built, which it sets the same at build and at run time,
   so a page made at build and a page made on request name the same worker. */
const DEPLOY = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || undefined;

const TITLE = HEITI;
const DESCRIPTION = `Minecraft-heimur vinahópsins: staða þjónsins, hver er inni, landakort, myndir úr leiknum og tölfræði leikmanna. ${SERVER_IP}`;

export const metadata: Metadata = {
  metadataBase: new URL('https://jodcraft.world'),
  title: { default: TITLE, template: TITLE_TEMPLATE },
  description: DESCRIPTION,
  keywords: ['Minecraft', 'lífsbarátta', 'einkaþjónn', 'JOÐ', 'JOÐcraft', 'gagnapakkar'],
  /* browsers hold on to an icon by its address: the mark drawn anew needs a new ?v,
     here, in manifest.ts and in the map's page (scripts/bluemap-brand.mjs) */
  icons: {
    icon: [
      { url: '/icon.svg?v=j', type: 'image/svg+xml' },
      { url: '/icon-32.png?v=j', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png?v=j', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icon.svg?v=j',
    apple: '/apple-touch-icon.png?v=j',
  },
  openGraph: {
    title: TITLE,
    siteName: SITE_NAME,
    description: `Minecraft-heimur vinahópsins. ${SERVER_IP}`,
    type: 'website',
    locale: 'is_IS',
  },
};

export const viewport: Viewport = {
  themeColor: '#14161a',
  width: 'device-width',
  initialScale: 1,
  /* a phone draws the page under its notch and home bar, and the bar, the
     gutters, the hotbar and the frame keep out of them (tokens.css, --safe-*) */
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    /* data-scroll-behavior: globals.css scrolls smoothly, and this keeps Next
       from smooth-scrolling to the top on a route change */
    <html lang="is" className={jod.variable} data-scroll-behavior="smooth">
      <head>
        {/* Player portraits come from minotar; opening the connection while the
            page is still parsing saves a DNS + TLS round trip. mc-heads is only
            asked when minotar fails, so it gets the name looked up and no more:
            a connection opened on every visit and almost never used. */}
        <link rel="preconnect" href="https://minotar.net" />
        <link rel="dns-prefetch" href="https://mc-heads.net" />
      </head>
      {/* extensions like Grammarly write their own attributes onto <body> before React loads */}
      <body suppressHydrationWarning>
        {/* the first stop for a keyboard: past the bar, straight to the page's main landmark */}
        <a href="#efni" className="b-skip">Beint í efnið</a>
        {children}
        <Offline version={DEPLOY} />
      </body>
    </html>
  );
}
