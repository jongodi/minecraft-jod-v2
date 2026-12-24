// What a member's link card is drawn from. Server only: reads the store,
// the public folder and the skin service, and hands back the bytes.
import { promises as fs } from 'fs';
import path from 'path';
import { BLOB_PROXY_PREFIX, hasBlob, isBlobHost } from '@/lib/blob-store';

const TIMEOUT_MS = 4000;
/* The cards are kept for five minutes (`revalidate` beside each one), and a
   fetch marked no-store would make every card be drawn afresh for every
   crawler instead; the skin and the print are kept as long as the card is. */
const KEEP_S = 300;

async function fetchBytes(url: string): Promise<{ bytes: ArrayBuffer; type: string } | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: KEEP_S } });
    if (!res.ok) return null;
    return { bytes: await res.arrayBuffer(), type: res.headers.get('content-type') ?? 'image/png' };
  } catch {
    return null;
  }
}

/** What an address answers with (a skin, a head), or null if it cannot be reached. */
export async function bytesOf(url: string): Promise<Uint8Array | null> {
  const got = await fetchBytes(url);
  return got ? new Uint8Array(got.bytes) : null;
}

const TYPE_BY_EXT: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };

/** The bytes of a print wherever storeImage() put it, or null. */
export async function printBytes(filename: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  if (isBlobHost(filename)) {
    const got = await fetchBytes(filename);
    return got ? { bytes: new Uint8Array(got.bytes), type: got.type } : null;
  }
  if (filename.startsWith(BLOB_PROXY_PREFIX)) {
    if (!hasBlob()) return null;
    const { get } = await import('@vercel/blob');
    const pathname = decodeURIComponent(filename.slice(BLOB_PROXY_PREFIX.length));
    const result = await get(pathname, { access: 'private' });
    if (!result || result.statusCode !== 200) return null;
    return { bytes: new Uint8Array(await new Response(result.stream).arrayBuffer()), type: result.blob.contentType || 'image/png' };
  }
  /* the map's still, the site's own link card's backdrop */
  if (filename === '/map-poster.webp') {
    return { bytes: new Uint8Array(await fs.readFile(path.join(process.cwd(), 'public', 'map-poster.webp'))), type: 'image/webp' };
  }
  /* a still of the flight down, for a place's card seen from the air (src/app/stadur/[id]) */
  const still = /^\/map-flight\/wide-(\d{1,3})\.webp(?:\?v=[\w-]+)?$/.exec(filename);
  if (still) {
    return { bytes: new Uint8Array(await fs.readFile(path.join(process.cwd(), 'public', 'map-flight', `wide-${still[1]}.webp`))), type: 'image/webp' };
  }
  if (filename.startsWith('/screenshots/')) {
    const file = path.join(process.cwd(), 'public', 'screenshots', path.basename(filename));
    const ext = file.split('.').pop()?.toLowerCase() ?? 'png';
    return { bytes: new Uint8Array(await fs.readFile(file)), type: TYPE_BY_EXT[ext] ?? 'image/png' };
  }
  return null;
}

/** The member's play time from the last stats snapshot, in hours, or null. */
export async function playTimeHours(username: string): Promise<number | null> {
  if (!process.env.REDIS_URL) return null;
  try {
    const { rGet } = await import('@/lib/redis');
    const snap = await rGet<{ players: Array<{ username: string; playTimeHours: number }> }>('stats:snapshot');
    const row = snap?.players.find(p => p.username.toLowerCase() === username.toLowerCase());
    return row && row.playTimeHours > 0 ? row.playTimeHours : null;
  } catch {
    return null;
  }
}
