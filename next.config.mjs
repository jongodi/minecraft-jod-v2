import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/* Where the map copy is: written by `npm run map:sync`. */
const snapshot = JSON.parse(readFileSync(new URL('./src/lib/bluemap-snapshot.json', import.meta.url), 'utf8'));
const BLOB_DIR = 'bluemap-data';
/* The viewer reads the map from /bluemap-data/<version>/maps (map:brand writes
   the version into public/bluemap/settings.json). The store and the local copy
   keep one copy under unversioned paths, so the version is dropped on the way. */
const VERSIONED = `/${BLOB_DIR}/:v(v[0-9a-z]{1,16})/maps/:path*`;
const LOCAL_COPY = existsSync(new URL('./public/bluemap-data/maps', import.meta.url));
/* a base map's id (src/lib/map-bases.json), as its viewer's address names it */
const BASE_ID = '[a-z0-9-]+';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  /* A stray package-lock.json higher up (in the home folder) made Next guess that
     folder as the project root, which also skews what the file tracer matches. */
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),

  /* blob-store.ts builds paths into public/ at runtime (local screenshots), so the
     file tracer copies what it can reach under public/ into every function that
     imports it. The BlueMap viewer is static files the functions never read, and
     a local map copy under public/bluemap-data (development only, ignored by git)
     is hundreds of MB. */
  outputFileTracingExcludes: {
    '*': ['**/public/bluemap/**', '**/public/bluemap-data/**'],
    /* the card seen from the air reads the flight's wide stills only; the tracer takes the whole folder */
    '/stadur/[id]/opengraph-image': ['./public/map-flight/tall-*.webp'],
  },

  /* The link cards (src/lib/card.tsx) and the pictures atop the letters read
     their pictures and fonts by paths built at run time, which the tracer
     cannot follow, so without these they were missing from the functions and
     every card answered 500. The letters' renderer takes woff, not woff2. */
  outputFileTracingIncludes: {
    ...Object.fromEntries(['/opengraph-image', '/taflan/opengraph-image', '/crew/opengraph-image', '/crew/[username]/opengraph-image', '/skilti/[id]/opengraph-image', '/kvold/card', '/stadur/[id]/opengraph-image'].map(r => [r, [
      './src/app/fonts/jodletur.ttf',
      './public/sneid/deiling.jpg',
      './public/sneid/rum/{taflan,eftirlyst,kvold}-b2.avif',
      './public/sneid/rum/{bladid,skinn,rammi}.webp',
      './public/sneid/efni/fjol-oak.webp',
      './public/sneid/utsyni/dagur-b2.avif',
      './public/screenshots/*.webp',
      /* a place without a photo is seen from the air, on the flight's wide stills (about 4 MB) */
      ...(r.startsWith('/stadur') ? ['./public/map-poster.webp', './public/map-flight/wide-*.webp'] : []),
    ]])),
    '/api/mail-art': [
      './src/app/fonts/jodletur.ttf',
      './public/email/*.png',
      './public/sneid/bref/*',
      './public/sneid/rum/{taflan,kvold}-b2.avif',
      './public/sneid/efni/{biti,kedja,fjol-oak,fjol-spruce}.webp',
    ],
  },

  /* The map data lives in Vercel Blob, not in the deployment, in a few large
     packs the /bluemap-data route reads each file out of. A copy from before
     packs, in a public store, is served through these rewrites instead. A
     local copy under public/bluemap-data (development) is served as static
     files first. Player heads are never in the copy: they go to /api/map-head. */
  async rewrites() {
    const heads = [
      { source: `/${BLOB_DIR}/:v(v[0-9a-z]{1,16})/maps/:map/assets/playerheads/:file`, destination: '/api/map-head/:file' },
      { source: `/${BLOB_DIR}/maps/:map/assets/playerheads/:file`, destination: '/api/map-head/:file' },
    ];
    const local = LOCAL_COPY ? [{ source: VERSIONED, destination: `/${BLOB_DIR}/maps/:path*` }] : [];
    /* A base map's viewer (/kort/<id>) is the main viewer's page made over
       for one map: BlueMap loads its translations and a few pictures relative
       to the page, and they are the main viewer's own files. */
    const bases = [
      { source: `/kort/:id(${BASE_ID})/assets/:path*`, destination: '/bluemap/assets/:path*' },
      { source: `/kort/:id(${BASE_ID})/lang/:path*`, destination: '/bluemap/lang/:path*' },
    ];
    const blob = snapshot.blob;
    const store = blob?.base && blob.access === 'public' && !snapshot.packs
      ? [
          { source: VERSIONED, destination: `${blob.base}/${BLOB_DIR}/maps/:path*` },
          { source: `/${BLOB_DIR}/:path*`, destination: `${blob.base}/${BLOB_DIR}/:path*` },
        ]
      : [];
    return { beforeFiles: [...heads, ...local, ...bases], afterFiles: store, fallback: [] };
  },

  images: {
    /* Screenshots are 1920px and admin uploads up to 2560px, while the wall
       hangs them at ~200px and the map index at ~52px. These widths are what
       next/image is allowed to generate; the components ask for a slot with
       `sizes` and the browser picks. */
    deviceSizes: [360, 480, 640, 828, 1080, 1440, 1920],
    imageSizes: [64, 96, 128, 192, 256],
    formats: ['image/avif', 'image/webp'],
    /* 75 for the wall and the map, 82 for the lightbox's full-size view */
    qualities: [75, 82],
    /* Photos are immutable once uploaded: the admin panel writes a new name. */
    minimumCacheTTL: 31536000,
    /* Local pictures carry no query, except the map's still, whose ?v= is the
       sync that took it (data.ts) so a new still is never served from cache.
       Next 16 refuses a query on a local picture that is not allowed here. */
    localPatterns: [
      { pathname: '/map-poster.webp' },
      { pathname: '/**', search: '' },
    ],
    remotePatterns: [
      { protocol: 'https', hostname: 'blob.vercel-storage.com' },
      { protocol: 'https', hostname: '*.blob.vercel-storage.com' },
    ],
  },

  /* /heimskort used to frame the viewer on a page of its own; the world is on the
     home page now, and the button there opens the viewer itself. */
  async redirects() {
    return [
      { source: '/heimskort', destination: '/bluemap/index.html', permanent: false },
      /* a base map's viewer resolves everything relative to its folder, as /bluemap does */
      { source: `/kort/:id(${BASE_ID})`, destination: '/kort/:id/index.html', permanent: false },
    ];
  },

  async headers() {
    const isDev = process.env.NODE_ENV !== 'production';
    const csp = [
      "default-src 'self'",
      // 'unsafe-eval' is required by webpack/react-refresh in dev mode only
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data: https:",
      // the film of the flight into the 3D map is fetched whole, then played (filma.ts)
      "media-src 'self' blob:",
      // The admin panel uploads photos straight to Vercel Blob from the browser
      "connect-src 'self' https://vercel.com https://blob.vercel-storage.com https://*.blob.vercel-storage.com",
      // Joðletur is self-hosted (next/font/local)
      "font-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ');

    // The BlueMap viewer under /bluemap is framed by the home page, so it may be framed
    // by the site itself. It loads block textures as data: URLs and may start workers,
    // and its translations (vue-i18n) compile each message with new Function(), so it
    // needs 'unsafe-eval' in production too. This applies to BlueMap's own files only
    // (and the base maps' viewers under /kort, the same app); the site's pages keep the
    // stricter policy above.
    const bluemapCsp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data:",
      "connect-src 'self' blob: data:",
      "font-src 'self' data:",
      "frame-ancestors 'self'",
    ].join('; ');

    /* A versioned map address never changes, so a public store's answers may be
       kept by the CDN for good; a private store's route says so itself. */
    const store = snapshot.blob?.base && snapshot.blob.access === 'public'
      ? [{ source: VERSIONED, headers: [{ key: 'CDN-Cache-Control', value: 'public, max-age=31536000, immutable' }] }]
      : [];

    return [
      ...store,
      {
        // the letters' font is fetched from mail apps on other sites (and the admin's preview frame)
        source: '/email-fonts/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cache-Control', value: 'public, max-age=2592000' },
        ],
      },
      {
        // the viewer's own files carry a content hash in their names
        source: '/bluemap/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // the same files, as a base map's viewer reaches them (rewritten to /bluemap/assets)
        source: `/kort/:id(${BASE_ID})/assets/:path*`,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      /* The flight's stills, the town's lights, the map's still and the front
         page's block are asked for with the sync or the drawing that made them
         in ?v= (map-flight.ts, data.ts, components/sneid/rum.ts), so
         an address with a version never changes, and a return visit had sent
         forty requests back to the server for pictures it already held. Only
         an address that carries its version is kept for good; a bare one keeps
         the default, so a new sync is never answered with an old picture. */
      ...['/map-flight/:file', '/map-lights-:n(\\d+).webp', '/map-poster.webp', '/sneid/:path*', '/flug/:file'].map(source => ({
        source,
        has: [{ type: 'query', key: 'v' }],
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      })),
      /* The pictures a stylesheet names (the ground, the town, the wood and
         the paper) carry no version: shown at once from the browser's own
         copy for a week, which is looked after behind the page once an hour. */
      {
        source: '/sneid/:path*',
        missing: [{ type: 'query', key: 'v' }],
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=604800' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options',           value: 'DENY' },
          { key: 'X-Content-Type-Options',     value: 'nosniff' },
          { key: 'Referrer-Policy',            value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy',         value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security',  value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Content-Security-Policy',    value: csp },
        ],
      },
      {
        // listed after the catch-all so these two headers replace its values here
        source: '/bluemap/:path*',
        headers: [
          { key: 'X-Frame-Options',         value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: bluemapCsp },
        ],
      },
      {
        // the base maps' viewers are the same BlueMap app
        source: '/kort/:path*',
        headers: [
          { key: 'X-Frame-Options',         value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: bluemapCsp },
        ],
      },
      {
        // the admin panel shows each letter as it arrives in a frame of its own (Póstur)
        source: '/api/admin/email',
        headers: [
          { key: 'X-Frame-Options',         value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'") },
        ],
      },
    ];
  },
};

export default nextConfig;
