/* Player stats, read from the Minecraft world through exaroton's file API
   (world/players/stats/<uuid>.json). Shared by /api/stats, which the wanted
   board reads, and /api/cron/daily, which keeps a copy of each day's counters. */
import { CREW_USERNAMES, bountyCounts, readAllProfiles } from '@/lib/crew';
import { canonicalUsername } from '@/lib/crew-types';
import { getExarotonServerId } from '@/lib/exaroton';
import { damageOver, type Holders } from '@/lib/titlar';
import { readHolders } from '@/lib/titlabok';

export interface PlayerStat {
  username:      string;
  deaths:        number;
  mobKills:      number;
  playerKills:   number;
  playTimeTicks: number;
  playTimeHours: number;
  distanceWalked: number; // in cm (Minecraft stat unit)
  itemsCrafted:  number;
  /** ticks since the player last slept in a bed */
  timeSinceRest:  number;
  /** ticks since the player last died */
  timeSinceDeath: number;
  /** cm moved under one's own power: walk, sprint, crouch, climb and swim, averaged over the five */
  travelCm:       number;
  /** nights begun in a bed */
  bedNights:      number;
  /** in tenths of a heart */
  damageDealt:    number;
  damageTaken:    number;
  /** damage taken over damage dealt, once there is enough of both: the higher, the more of a punching bag */
  damageRatio:    number;
  /** and the other way: dealt over taken */
  hitRatio:       number;
  raidWins:       number;
  recordsPlayed:  number;
  /** the fastest draw at the campfire, in milliseconds; 0 until one is posted. Lower is better. */
  drawMs:         number;
  /** play nights said yes to and not come to */
  noShows:        number;
  /** play nights come to, the counterpart of noShows: Fastagesturinn */
  attended:       number;
  /** advancements this member was the first of the crew to earn (src/lib/advancements.ts) */
  firsts:         number;
  /** calls on the board (Óskast) this member took on and the poster called done */
  bounties:       number;
}

export const EMPTY: Omit<PlayerStat, 'username'> = {
  deaths: 0, mobKills: 0, playerKills: 0, playTimeTicks: 0, playTimeHours: 0, distanceWalked: 0, itemsCrafted: 0,
  timeSinceRest: 0, timeSinceDeath: 0, travelCm: 0, bedNights: 0, damageDealt: 0, damageTaken: 0, damageRatio: 0, hitRatio: 0, raidWins: 0, recordsPlayed: 0, drawMs: 0, noShows: 0, attended: 0, firsts: 0, bounties: 0,
};

export interface StatsResponse {
  players:  PlayerStat[];
  source:   'live' | 'cached' | 'unavailable';
  cachedAt: string | null;
  /** the week's numbers, from the daily copies; null until there are two */
  week:     WeekStats | null;
  /** who holds the game's own titles, by the game's book; null when only the numbers can say */
  titles:   Holders | null;
}

/** A member's week: how much each counter rose between two daily copies. */
export interface WeekPlayer {
  username:      string;
  /** to one decimal */
  playTimeHours: number;
  deaths:        number;
  mobKills:      number;
  travelCm:      number;
  raidWins:      number;
  recordsPlayed: number;
  /** damage taken over dealt within the week; 0 when nothing was dealt */
  damageRatio:   number;
}

export interface WeekStats {
  /** the two copies' days, YYYY-MM-DD */
  from:    string;
  to:      string;
  players: WeekPlayer[];
}

/** The week's numbers from the daily copies, or null without the store or
    before there are two copies. Never throws: the board posts the week
    only when it is there. */
export async function readWeek(now = new Date()): Promise<WeekStats | null> {
  if (!hasKV()) return null;
  try {
    const { readRecentDays, weekOf } = await import('@/lib/daily-stats');
    const week = weekOf(await readRecentDays(now));
    return week && { ...week, players: week.players.map(asInTheCrew) };
  } catch {
    return null;
  }
}

const KV_KEY = 'stats:snapshot';
const UUID_KEY = 'mojang:uuids';
const UUID_TTL_MS = 24 * 3600_000;
const UUID_RETRY_MS = 3600_000;

export function hasKV(): boolean {
  return !!process.env.REDIS_URL;
}

export interface StatsSnapshot { players: PlayerStat[]; cachedAt: string; /** missing from a copy kept before the site read them */ titles?: Holders | null }

export async function getCachedStats(): Promise<StatsSnapshot | null> {
  if (!hasKV()) return null;
  try {
    const { rGet } = await import('@/lib/redis');
    return await rGet<StatsSnapshot>(KV_KEY);
  } catch {
    return null;
  }
}

export async function setCachedStats(players: PlayerStat[], titles: Holders | null = null): Promise<void> {
  if (!hasKV()) return;
  try {
    const { rSet } = await import('@/lib/redis');
    await rSet(KV_KEY, { players, cachedAt: new Date().toISOString(), titles } satisfies StatsSnapshot);
  } catch { /* non-fatal */ }
}

interface MinecraftStatsJson {
  stats?: {
    'minecraft:custom'?:  Record<string, number>;
    'minecraft:crafted'?: Record<string, number>;
  };
}

export function extractStats(statsJson: MinecraftStatsJson): Omit<PlayerStat, 'username'> {
  const custom  = statsJson?.stats?.['minecraft:custom'] ?? {};
  const crafted = statsJson?.stats?.['minecraft:crafted'] ?? {};

  const deaths         = custom['minecraft:deaths']        ?? 0;
  const mobKills       = custom['minecraft:mob_kills']     ?? 0;
  const playerKills    = custom['minecraft:player_kills']  ?? 0;
  const playTimeTicks  = custom['minecraft:play_time']     ?? custom['minecraft:play_one_minute'] ?? 0;
  const distanceWalked = custom['minecraft:walk_one_cm']   ?? 0;
  const itemsCrafted   = Object.values(crafted as Record<string, number>).reduce((s, v) => s + (v as number), 0);

  /* moved under one's own power: no horse, boat, elytra or minecart */
  const legs = ['minecraft:walk_one_cm', 'minecraft:sprint_one_cm', 'minecraft:crouch_one_cm', 'minecraft:climb_one_cm', 'minecraft:swim_one_cm'];
  const travelCm = legs.reduce((s, k) => s + (custom[k] ?? 0), 0) / legs.length;
  const dealt = custom['minecraft:damage_dealt'] ?? 0;
  const taken = custom['minecraft:damage_taken'] ?? 0;

  return {
    deaths, mobKills, playerKills, playTimeTicks,
    playTimeHours: Math.floor(playTimeTicks / 20 / 3600),
    distanceWalked, itemsCrafted,
    timeSinceRest:  custom['minecraft:time_since_rest']  ?? 0,
    timeSinceDeath: custom['minecraft:time_since_death'] ?? 0,
    travelCm,
    bedNights:      custom['minecraft:sleep_in_bed'] ?? 0,
    damageDealt:    dealt,
    damageTaken:    taken,
    damageRatio:    damageOver(taken, dealt),
    hitRatio:       damageOver(dealt, taken),
    raidWins:       custom['minecraft:raid_win']    ?? 0,
    recordsPlayed:  custom['minecraft:play_record'] ?? 0,
    drawMs:         0,
    noShows:        0,
    attended:       0,
    firsts:         0,
    bounties:       0,
  };
}

/** UUID → username for the crew. Mojang is asked once a day, not on every
    request; without Redis the answer lives in the function's memory. */
let memUuids: { at: number; map: Record<string, string> } | null = null;
/* a hung lookup would otherwise hold up the daily job until its time runs out */
const MOJANG_TIMEOUT_MS = 4000;
export async function crewUuids(): Promise<Record<string, string>> {
  if (memUuids && Date.now() - memUuids.at < UUID_TTL_MS) return memUuids.map;
  /* the last full answer, however old: a UUID is its member's for good, so it
     stands in for whoever Mojang does not name this time */
  let last: Record<string, string> = memUuids?.map ?? {};
  if (hasKV()) {
    try {
      const { rGet } = await import('@/lib/redis');
      const cached = await rGet<{ at: number; map: Record<string, string> }>(UUID_KEY);
      if (cached && Object.keys(cached.map).length === CREW_USERNAMES.length) {
        if (Date.now() - cached.at < UUID_TTL_MS) {
          memUuids = cached;
          return cached.map;
        }
        last = cached.map;
      }
    } catch { /* ask Mojang */ }
  }
  const map: Record<string, string> = {};
  await Promise.all(
    CREW_USERNAMES.map(async (name) => {
      try {
        const res = await fetch(`https://api.mojang.com/users/profiles/minecraft/${name}`, { cache: 'no-store', signal: AbortSignal.timeout(MOJANG_TIMEOUT_MS) });
        if (res.ok) {
          const data = await res.json() as { id: string; name: string };
          const uuid = data.id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
          map[uuid] = data.name;
        }
      } catch { /* skip */ }
    })
  );
  const full = Object.keys(map).length === CREW_USERNAMES.length;
  if (!full) {
    /* Mojang is down, or a member took a new name in the game and the old one
       answers nothing: they keep the UUID they had, under the name the crew knows */
    const named = new Set(Object.values(map).map(n => n.toLowerCase()));
    for (const [uuid, name] of Object.entries(last)) {
      if (!(uuid in map) && !named.has(name.toLowerCase())) map[uuid] = name;
    }
  }
  /* a partial answer is not kept: a name Mojang did not return would stay missing for a day */
  if (Object.keys(map).length === CREW_USERNAMES.length) {
    /* one pieced together from the last is asked for again in an hour, not a day */
    memUuids = { at: full ? Date.now() : Date.now() - UUID_TTL_MS + UUID_RETRY_MS, map };
    if (hasKV()) {
      try { const { rSet } = await import('@/lib/redis'); await rSet(UUID_KEY, memUuids); } catch { /* non-fatal */ }
    }
  }
  return map;
}

/** The game may spell a name otherwise than the crew list does, and then the
    same friend stood under two names on one wall. What is stored keeps the
    game's spelling; what is shown has the crew's. */
const asInTheCrew = <P extends { username: string }>(p: P): P => ({ ...p, username: canonicalUsername(p.username) });

/** The charges not in the stats files: the quickest hit at the range (Taka mið), posted
    from each member's wall; the play nights someone said they would come to
    and didn't (src/lib/play-night.ts); and the advancements each was first
    of the crew to, from the daily copy (src/lib/advancements.ts). */
export async function withCharges(players: PlayerStat[]): Promise<PlayerStat[]> {
  let out = players.map(asInTheCrew);
  try {
    const walls = await readAllProfiles();
    const best = new Map(walls.map(p => [p.username.toLowerCase(), p.bestAimMs ?? 0]));
    const bounties = bountyCounts(walls);
    out = out.map(p => ({ ...p, drawMs: best.get(p.username.toLowerCase()) ?? 0, bounties: bounties[p.username.toLowerCase()] ?? 0 }));
  } catch { /* the draws and the calls stay as they were */ }
  if (hasKV()) {
    try {
      const { readNoShows, heldNights } = await import('@/lib/play-night');
      const tally = new Map(Object.entries(await readNoShows()).map(([u, n]) => [u.toLowerCase(), n]));
      /* and who came to the most nights that were held: Fastagesturinn, the
         counterpart of Svikarinn. Every night held, the annals' too: the
         fires let a night go a week after it, while Svikarinn's tally is kept for good */
      const came = new Map<string, number>();
      for (const n of await heldNights()) for (const u of n.came) came.set(u.toLowerCase(), (came.get(u.toLowerCase()) ?? 0) + 1);
      out = out.map(p => ({ ...p, noShows: tally.get(p.username.toLowerCase()) ?? 0, attended: came.get(p.username.toLowerCase()) ?? 0 }));
    } catch { /* no tally, no charge */ }
    try {
      const { firstCounts, readStoredAdvancements } = await import('@/lib/advancements');
      const crew = await readStoredAdvancements();
      if (crew) {
        const firsts = new Map(Object.entries(firstCounts(crew.players)).map(([u, n]) => [u.toLowerCase(), n]));
        out = out.map(p => ({ ...p, firsts: firsts.get(p.username.toLowerCase()) ?? 0 }));
      }
    } catch { /* no copy, no charge */ }
  }
  return out;
}


/** The running totals kept each day, straight from the game: what a week or
    an evening is measured by, as the difference between two days. */
export interface Counters {
  playTimeTicks: number;
  deaths:        number;
  mobKills:      number;
  playerKills:   number;
  /** cm under one's own power, averaged over walk, sprint, crouch, climb and swim, as the board counts it */
  travelCm:      number;
  /** tenths of a heart */
  damageTaken:   number;
  damageDealt:   number;
  raidWins:      number;
  recordsPlayed: number;
}

export function countersOf(statsJson: MinecraftStatsJson): Counters {
  const s = extractStats(statsJson);
  return {
    playTimeTicks: s.playTimeTicks,
    deaths:        s.deaths,
    mobKills:      s.mobKills,
    playerKills:   s.playerKills,
    travelCm:      s.travelCm,
    damageTaken:   s.damageTaken,
    damageDealt:   s.damageDealt,
    raidWins:      s.raidWins,
    recordsPlayed: s.recordsPlayed,
  };
}

export interface GameStats {
  /** every crew member, as the board shows them (nothing read = all zero) */
  players:  PlayerStat[];
  /** only those whose stats file was read, by username */
  counters: Record<string, Counters>;
  /** crew whose stats file is there but could not be read */
  failed:   string[];
  /** who holds the game's own titles (src/lib/titlabok.ts), or null when its book says nothing */
  titles:   Holders | null;
}

const STATS_TIMEOUT_MS = 8000;

/** Reads every crew member's stats file off the server. Throws when the
    server or its stats folder can't be reached at all. */
export async function readGameStats(token: string): Promise<GameStats> {
  const id = await getExarotonServerId(token);
  const headers = { Authorization: `Bearer ${token}` };

  /* each request capped, so a hung one fails into the last copy instead of leaving the board on "sæki tölurnar" */
  const listRes = await fetch(`https://api.exaroton.com/v1/servers/${id}/files/info/world/players/stats`, { headers, cache: 'no-store', signal: AbortSignal.timeout(STATS_TIMEOUT_MS) });
  if (!listRes.ok) throw new Error(`stats folder not found (${listRes.status})`);
  const listData = await listRes.json() as { data?: { children?: Array<{ name: string }> } };
  const files = new Set((listData.data?.children ?? []).map(f => f.name).filter(f => /^[0-9a-f-]{36}\.json$/i.test(f)));

  /* Every member, in the crew list's order. One Mojang did not answer for is
     not someone who never played: they are counted as failed, so the board
     keeps their last numbers and the snapshot is not saved without them. */
  const uuidOf = new Map(Object.entries(await crewUuids()).map(([uuid, name]) => [name.toLowerCase(), { uuid, name }]));
  const counters: Record<string, Counters> = {};
  const failed: string[] = [];
  const book = readHolders(id, headers);   // beside the files, and it never throws
  const players = await Promise.all(
    CREW_USERNAMES.map(async (member): Promise<PlayerStat> => {
      const known = uuidOf.get(member.toLowerCase());
      if (!known) { failed.push(member); return { username: member, ...EMPTY }; }
      const { uuid, name: username } = known;
      /* never played on this world */
      if (!files.has(`${uuid}.json`)) return { username, ...EMPTY };
      try {
        const res = await fetch(`https://api.exaroton.com/v1/servers/${id}/files/data/world/players/stats/${uuid}.json`, { headers, cache: 'no-store', signal: AbortSignal.timeout(STATS_TIMEOUT_MS) });
        if (!res.ok) throw new Error(`file fetch failed (${res.status})`);
        const json = await res.json() as MinecraftStatsJson;
        counters[username] = countersOf(json);
        return { username, ...extractStats(json) };
      } catch {
        failed.push(username);
        return { username, ...EMPTY };
      }
    })
  );
  return { players, counters, failed, titles: await book };
}
