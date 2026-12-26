import { NextRequest, NextResponse } from 'next/server';
import { badJson, jsonObject, tooMany, tooManyWrites } from '@/lib/http';
import { getCrewSession, updateProfile, wallError } from '@/lib/crew';

export const dynamic = 'force-dynamic';

/* A target seen, aimed at and hit quicker than this is not a human hand; the
   game itself calls anything under 450 a sheriff. */
const MIN_MS = 150;
const MAX_MS = 5000;

/** Post a hit from the range (Taka mið) to the board. Only a better time replaces the old one. */
export async function POST(req: NextRequest) {
  const session = await getCrewSession();
  if (!session) return NextResponse.json({ error: 'Skráðu þig inn á veggnum þínum til að komast á spjaldið.' }, { status: 401 });
  if (await tooManyWrites(session.username)) return tooMany();

  let body: { ms?: unknown };
  { const parsed = await jsonObject(req); if (!parsed) return badJson(); body = parsed; }
  const ms = typeof body.ms === 'number' && Number.isFinite(body.ms) ? Math.round(body.ms) : NaN;
  if (!(ms >= MIN_MS && ms <= MAX_MS)) return NextResponse.json({ error: 'Þessi tími er ekki trúverðugur.' }, { status: 400 });

  let best = ms;
  let improved = false;
  try {
    await updateProfile(session.username, p => {
      improved = false;   /* the change may run again on a newer wall */
      const had = p.bestAimMs ?? null;
      if (had === null || ms < had) { p.bestAimMs = ms; improved = true; }
      best = p.bestAimMs ?? ms;
    });
  } catch (e) {
    return wallError(e, 'Tíminn komst ekki á spjaldið.', 'POST duel');
  }
  return NextResponse.json({ username: session.username, bestAimMs: best, improved });
}
