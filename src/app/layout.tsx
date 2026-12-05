import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SERVER_IP, SITE_NAME, TITLE_TEMPLATE } from '@/components/badlands/data';
import Offline from './Offline';

/* One family in two cuts, and the game's own face, self-hosted. Each
   carries þ ð æ ö á é í ó ú ý (the latin subset holds the Latin-1 block).
   The two cuts are made from Archivo (OFL, src/app/fonts/LICENSE-archivo.txt):
   the heavy expanded cut at one fixed width and weight for names, 12 kB,
   and the text cut as a variable face over 400 to 700 at the normal width,
   28 kB, both without TrueType hinting, renamed JOD Grotesk inside, since a
   changed copy is a modified version. Made with
   fonttools varLib.instancer (wdth=125 wght=850, and wght=400:700 wdth=100),
   then pyftsubset --no-hinting --flavor=woff2.
   The wide cut is the hero's and every page title's, and the text cut every
   other word's, so both are preloaded. The game's face is set only where the
   game itself speaks (its chat, its coordinates, its splash), never above
   the fold's words, so it is not. */
const wide = localFont({
  src: './fonts/jod-grotesk-wide-850.woff2',
  weight: '850',
  variable: '--font-wide-loaded',
  display: 'swap',
  adjustFontFallback: 'Arial',
});
const text = localFont({
  src: './fonts/jod-grotesk-text.woff2',
  weight: '400 700',
  variable: '--font-text-loaded',
  display: 'swap',
  adjustFontFallback: 'Arial',
});
/* What the game says, in the game's pixels: its chat, its F3 lines, the
   splash over the name, an advancement's toast. */
const game = localFont({
  src: [
    { path: './fonts/pixelify-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/pixelify-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-game-loaded',
  display: 'swap',
  preload: false,
});

/* Which deploy this is, for the lost-connection screen's worker (Offline.tsx):
   the commit Vercel built, which it sets the same at build and at run time,
   so a page made at build and a page made on request name the same worker. */
const DEPLOY = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || undefined;

const TITLE = `${SITE_NAME} · Minecraft-heimurinn okkar`;
const DESCRIPTION = `Minecraft-heimur átta vina síðan sumarið 2024. Staða þjónsins, hver er inni, landakort, myndir úr leiknum og tölfræði leikmanna. ${SERVER_IP}`;

export const metadata: Metadata = {
  metadataBase: new URL('https://jodcraft.world'),
  title: { default: TITLE, template: TITLE_TEMPLATE },
  description: DESCRIPTION,
  keywords: ['Minecraft', 'lífsbarátta', 'einkaþjónn', 'JOÐ', 'JOÐcraft', 'gagnapakkar'],
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: TITLE,
    siteName: SITE_NAME,
    description: `Átta vinir, einn Minecraft-heimur, frá 2024. ${SERVER_IP}`,
    type: 'website',
    locale: 'is_IS',
  },
};

export const viewport: Viewport = {
  themeColor: '#0A0E1D',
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
    <html lang="is" className={`${wide.variable} ${text.variable} ${game.variable}`} data-scroll-behavior="smooth">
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
