import type { NextRequest } from 'next/server';
import { ImageResponse } from 'next/og';
import { sharedNight } from '@/lib/night-share';
import { BRAND, CARD, CLOUD_STEPS, brandFonts } from '@/lib/og-card';
import { CardSeal } from '@/lib/og-seal';

export const dynamic = 'force-dynamic';

/* The play night's link card: the fire, as big as the crowd coming, on the
   night, with when it is and how many are coming. A route of its own rather
   than an opengraph-image file, whose address never changes: chat apps keep a
   preview by its image's address, so /kvold asks for /kvold/card?v=<the
   night as it stands> (and /kvold/<id> adds &n=<id>) and a new fire, or a new
   answer, is a new picture. */
const C = BRAND;
const FLAME: [number, number, number, number, string][] = [
  [7, 2, 2, 2, '#FFF1B8'], [6, 4, 4, 2, '#FFF1B8'], [5, 6, 6, 2, '#FF8A3D'], [4, 8, 8, 3, '#FF8A3D'], [6, 6, 2, 4, '#FFF1B8'],
];

export async function GET(req: NextRequest) {
  /* ?n=<id> is that night's card (/kvold/<id>); without it, or once it is gone, the next night's */
  const id = req.nextUrl.searchParams.get('n') ?? undefined;
  const [night, fonts] = await Promise.all([sharedNight(id).then(n => n ?? sharedNight()), brandFonts()]);
  const px = 14 + Math.min(8, night.count) * 2;   /* one fire pixel, in card pixels */
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: `linear-gradient(180deg, ${C.night2} 0%, ${C.night} 100%)`, fontFamily: 'JOD Grotesk' }}>
        {/* the cloud bank overhead, its underside over the night */}
        {CLOUD_STEPS.map(([x, w, rise]) => (
          <div key={x} style={{ position: 'absolute', left: x, top: 0, width: w, height: 18 + rise / 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: C.cloudSide }}>
            <div style={{ display: 'flex', height: 12, background: C.cloudUnder }} />
          </div>
        ))}
        {/* the fire */}
        <div style={{ position: 'absolute', right: 110, bottom: 60, width: 16 * px, height: 16 * px, display: 'flex' }}>
          {night.lit && FLAME.map(([x, y, w, h, c]) => <div key={`${x}-${y}`} style={{ position: 'absolute', left: x * px, top: y * px, width: w * px, height: h * px, background: c, display: 'flex' }} />)}
          {!night.lit && <div style={{ position: 'absolute', left: 5 * px, top: 10 * px, width: 2 * px, height: px, background: '#FF8A3D', display: 'flex' }} />}
          <div style={{ position: 'absolute', left: 2 * px, top: 11 * px, width: 12 * px, height: 2 * px, background: '#6B4A2E', display: 'flex' }} />
          <div style={{ position: 'absolute', left: 1 * px, top: 13 * px, width: 14 * px, height: px, background: C.iron, display: 'flex' }} />
        </div>
        <div style={{ position: 'absolute', left: 72, top: 96, width: 640, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: C.lamp }}>JOÐ · Spilakvöld</div>
          <div style={{ display: 'flex', fontFamily: 'JOD Grotesk Wide', fontWeight: 800, fontSize: 70, letterSpacing: -2.4, lineHeight: 1.05, color: C.text, marginTop: 14 }}>{night.title}</div>
          {night.note && <div style={{ display: 'flex', fontSize: 34, color: C.text, marginTop: 18 }}>{`„${night.note}“`}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 24, gap: 8 }}>
            {night.lines.map(l => <div key={l} style={{ display: 'flex', fontSize: 30, color: C.textSoft }}>{l}</div>)}
          </div>
        </div>
        {/* made good: JOÐ's seal at the card's foot, as a wanted poster carries it */}
        <CardSeal style={{ left: 72, bottom: 72 }} />
        {/* the ground the fire stands on */}
        <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1200, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', height: 8, background: C.grassDeep }} />
          <div style={{ display: 'flex', height: 16, background: '#3B2A1F' }} />
        </div>
      </div>
    ),
    {
      ...CARD, fonts,
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300' },
    },
  );
}
