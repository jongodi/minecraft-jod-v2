import { canonicalUsername, isCrewUsername } from '@/lib/crew-types';
import { felagi, isStada } from '@/lib/felagi';

/* One of the crew in three dimensions, out of their own skin: by the fire in
   Spilakvöld (eldur-1 to eldur-4), whole on their wall (spjald), and as a head
   on a plaque (haus). Only the crew and only those poses, so there is nothing here to make the server work
   with. A drawing takes about a second, so the CDN keeps it: a new skin is
   seen the day after it is put on. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string; stada: string }> }) {
  const { name, stada } = await params;
  if (!isCrewUsername(name) || !isStada(stada)) return new Response('Not found', { status: 404 });
  const { webp, known } = await felagi(canonicalUsername(name), stada);
  return new Response(new Uint8Array(webp), { headers: {
    'Content-Type': 'image/webp',
    'Cache-Control': known ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=2592000' : 'public, max-age=60, s-maxage=300',
  } });
}
