/* The game's own book of who holds which title: what the pack JOÐ Titlar
   keeps in the world (storage jodtitlar:handhafi), read off the server beside
   the stats files. Each title has the holder's username there as `n`. A book
   from before the pack and the site went by the same rule has none, and is
   left alone: the numbers decide then, as they do when it cannot be read. */
import { canonicalUsername, isCrewUsername } from '@/lib/crew-types';
import { readNbt, type Nbt } from '@/lib/nbt';
import { TITLAR, type Holders, type TitleStat } from '@/lib/titlar';

export const BOOK_PATH = 'world/data/jodtitlar/command_storage.dat';
const BOOK_TIMEOUT_MS = 6000;

const inside = (v: Nbt | undefined, name: string): Nbt | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? v[name] : undefined);

export function holdersIn(file: Uint8Array): Holders | null {
  const root = readNbt(file);
  const book = inside(inside(inside(root, 'data'), 'contents'), 'handhafi');
  const out: Holders = {};
  for (const [stat, { key }] of Object.entries(TITLAR) as [TitleStat, { key: string }][]) {
    const n = inside(inside(book, key), 'n');
    if (typeof n === 'string' && isCrewUsername(n)) out[stat] = canonicalUsername(n);
  }
  return Object.keys(out).length ? out : null;
}

/** Never throws: with no book to read, the numbers say who holds what. */
export async function readHolders(serverId: string, headers: Record<string, string>): Promise<Holders | null> {
  try {
    const res = await fetch(`https://api.exaroton.com/v1/servers/${serverId}/files/data/${BOOK_PATH}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(BOOK_TIMEOUT_MS) });
    if (!res.ok) { console.info(`titlabók leiksins: svar ${res.status}`); return null; }
    const file = new Uint8Array(await res.arrayBuffer());
    const holders = holdersIn(file);
    if (!holders) console.info('titlabók leiksins er úr eldri útgáfu pakkans:', JSON.stringify(inside(inside(inside(readNbt(file), 'data'), 'contents'), 'handhafi') ?? null).slice(0, 400));
    return holders;
  } catch (err) {
    console.info('titlabók leiksins var ekki lesin:', err instanceof Error ? err.message : err);
    return null;
  }
}
