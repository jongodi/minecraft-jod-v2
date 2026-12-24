// What was pinned last, across every wall. Server only.
import { readAllProfiles, type CrewEntry } from '@/lib/crew';
import { readMap } from '@/lib/map';
import { woodOf } from '@/lib/map-types';
import type { SignWood } from '@/lib/sign-wood';

/** An entry with the wall it hangs on, and the wood of the place it belongs to. */
export interface FeedEntry extends CrewEntry { username: string; wood: SignWood }

/** The newest first, at most `limit` of them; `photos` keeps only those with a print. */
export async function newestEntries(limit: number, photos = false): Promise<FeedEntry[]> {
  const [profiles, map] = await Promise.all([readAllProfiles(), readMap().catch(() => null)]);
  const places = new Map((map?.locations ?? []).map(l => [l.id, l]));
  const entries: FeedEntry[] = profiles.flatMap(p => p.entries.map(e => ({ ...e, username: p.username, wood: woodOf(e.placeId !== null ? places.get(e.placeId) : null) })));
  return (photos ? entries.filter(e => e.photos.length > 0) : entries)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, limit);
}
