import { NextRequest, NextResponse } from 'next/server';
import { newestEntries } from '@/lib/crew-feed';

export type { FeedEntry } from '@/lib/crew-feed';

export const dynamic = 'force-dynamic';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 200;

/** What was pinned last, across every wall, newest first. `?limit=` caps it,
    `?photos=1` keeps only entries with a print. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(q.get('limit')) || DEFAULT_LIMIT));
  const onlyPhotos = q.get('photos') === '1';

  return NextResponse.json(await newestEntries(limit, onlyPhotos), { headers: { 'Cache-Control': 'no-store' } });
}
