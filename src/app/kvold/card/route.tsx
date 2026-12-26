import type { NextRequest } from 'next/server';
import { sharedNight } from '@/lib/night-share';
import { behind, card, fit, sheet, wide } from '@/lib/card';

export const dynamic = 'force-dynamic';

/* The play night's link card: the cave with the fire burning in it, and on a
   sheet of paper on its wall when the night is and how many are coming. A
   route of its own rather than an opengraph-image file, whose address never
   changes: chat apps keep a preview by its image's address, so /kvold asks
   for /kvold/card?v=<the night as it stands> (and /kvold/<id> adds &n=<id>)
   and a new fire, or a new answer, is a new picture. */
export async function GET(req: NextRequest) {
  /* ?n=<id> is that night's card (/kvold/<id>); without it, or once it is gone, the next night's */
  const id = req.nextUrl.searchParams.get('n') ?? undefined;
  /* from far enough to the right that the fire has its half of the card */
  const [night, cave] = await Promise.all([sharedNight(id).then(n => n ?? sharedNight()), behind('rum/kvold-b2.avif', 0.92)]);
  const lines = night.lines.slice(0, 5), size = lines.every(l => wide(l, 32) <= 536) ? 32 : 24;
  return card(cave, [
    await sheet('bladid', { left: 72, top: 128, width: 616 }, (<>
      <div style={{ display: 'flex', fontSize: wide(night.title, 56) > 530 ? 48 : 56, lineHeight: 1.1 }}>{night.title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 16 }}>
        {lines.map(l => <div key={l} style={{ display: 'flex', fontSize: size, lineHeight: '40px', color: '#9a3417' }}>{l}</div>)}
      </div>
      {night.note && <div style={{ display: 'flex', fontSize: 24, lineHeight: '32px', marginTop: 16, color: '#5a4022' }}>{fit(`„${night.note}“`, 24, 530, 3)}</div>}
    </>), { pin: true, style: { padding: '44px 40px 36px' } }),
  ], { 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300' });
}
