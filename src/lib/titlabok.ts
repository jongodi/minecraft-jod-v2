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
    if (!holders) await logCounts(serverId, headers);
    if (!holders) console.info('titlabók leiksins er úr eldri útgáfu pakkans:', JSON.stringify(inside(inside(inside(readNbt(file), 'data'), 'contents'), 'handhafi') ?? null).slice(0, 400));
    return holders;
  } catch (err) {
    console.info('titlabók leiksins var ekki lesin:', err instanceof Error ? err.message : err);
    return null;
  }
}

/* Once, for the pack's move to the site's rule: its scoreboard has counted only since the pack was put in, so the
   difference from the real numbers is carried over into it. Taken out again once the numbers are read. */
async function logCounts(serverId: string, headers: Record<string, string>): Promise<void> {
  const get = (path: string) => fetch(`https://api.exaroton.com/v1/servers/${serverId}/files/${path}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(BOOK_TIMEOUT_MS) });
  try {
    const res = await get('data/world/data/minecraft/scoreboard.dat');
    if (!res.ok) { console.info(`stigataflan: svar ${res.status}`); return; }
    const scores = inside(inside(readNbt(new Uint8Array(await res.arrayBuffer())), 'data'), 'PlayerScores');
    const mine: Record<string, Record<string, Nbt>> = {};
    for (const row of Array.isArray(scores) ? scores : []) {
      const [name, objective, score] = [inside(row, 'Name'), inside(row, 'Objective'), inside(row, 'Score')];
      if (typeof name === 'string' && typeof objective === 'string' && objective.startsWith('t.') && score !== undefined) (mine[objective] ??= {})[name] = score;
    }
    for (const [objective, rows] of Object.entries(mine)) console.info('stig', objective, JSON.stringify(rows));
    const packs = await get('info/world/datapacks').then(r => r.json()) as { data?: { children?: { name: string }[] } };
    console.info('pakkar', JSON.stringify((packs.data?.children ?? []).map(c => c.name)));
  } catch (err) { console.info('stigataflan var ekki lesin:', err instanceof Error ? err.message : err); }
}
