/* Everything the front page is drawn with on the server, so it is whole at
   first paint and nothing moves when the browser's own answers arrive: the
   server's status, the play nights, the places with a picture of each, the
   album and the time of year. The page is regenerated every half minute
   (revalidate in src/app/page.tsx), so none of it is older than that plus a
   status answer's own keep. Each read has a fallback and a short cap: a
   store that is slow or down costs a few seconds of regeneration, never the
   page. Server only. */
import { getStatus } from '@/lib/server-status';
import { NO_STATUS, toServerState, type ServerState } from '@/lib/server-state';
import { NO_NIGHTS, viewNights, type PlayNightResponse } from '@/lib/play-night-view';
import { readGallery } from '@/lib/gallery';
import { readMap } from '@/lib/map';
import { placePrints } from '@/lib/crew-places';
import { DEFAULT_CONFIG } from '@/lib/map-types';
import { stadir, type RumId, type Stadur } from '@/components/sneid/rum';
import { lina } from '@/components/sneid/ordin';
import { readBoard } from '@/lib/board';
import heights from './sneid-haed.json';
import { CREW, PLATES, STAT_TABS, sentenceCase, titleCase, type Plate } from '@/components/badlands/data';
import { seasonAt, type Season } from '@/lib/season';
import { getPublicPacks } from '@/lib/datapacks-store';
import { DATAPACKS } from '@/data/datapacks';
import { getCachedStats } from '@/lib/stats';
import { ADVANCEMENT_COUNT, readStoredAdvancements } from '@/lib/advancements';
import { heldNights } from '@/lib/play-night';
import { formatNumber, plural } from '@/lib/format';

export interface HomeData {
  status: ServerState;
  nights: PlayNightResponse;
  plates: Plate[];
  /** every place on the map, with the picture to stand in */
  places: Stadur[];
  season: Season;
  /** the line under each room's name: the newest thing in it */
  lines: Record<RumId, string>;
  /** the world's own numbers, as splash lines by the gold letters (Upphropun.tsx) */
  facts: string[];
  /** the hour in the crew's own time zone as the page was drawn, 0 to 24: the light it opens in */
  hour: number;
}

/** What is newest in the rooms the store knows about, and facts counted from
    the world: the crew's hours in it, the advancements any of them has, the
    fires held, the mobs felled. Without a store there is nothing to read, and
    a build must not reach for one. */
async function newest(): Promise<{ lines: Partial<Record<RumId, string>>; facts: string[] }> {
  const lines: Partial<Record<RumId, string>> = {}, facts: string[] = [];
  if (!process.env.REDIS_URL) return { lines, facts };
  const [board, stats, nights, crew] = await Promise.all([
    readBoard().catch(() => null), getCachedStats().catch(() => null), heldNights().catch(() => []), readStoredAdvancements().catch(() => null),
  ]);
  const first = board?.items[0];
  if (first) { const l = lina(first); lines.taflan = `${l.who ? `${l.who} ` : ''}${l.text}`.slice(0, 120); }
  if (stats) {
    const known = new Set(CREW.map(n => n.toLowerCase()));
    const top = stats.players.filter(p => known.has(p.username.toLowerCase())).sort((a, b) => b.playTimeHours - a.playTimeHours)[0];
    if (top?.playTimeHours) lines.eftirlyst = `${top.username}: ${STAT_TABS[0].unit(top.playTimeHours)} inni`;
    /* from the ticks: each member's hours are floored, and eight floors lose most of a day */
    const hours = Math.round(stats.players.reduce((a, p) => a + (p.playTimeTicks ?? 0), 0) / 72000);
    const mobs = stats.players.reduce((a, p) => a + (p.mobKills ?? 0), 0);
    if (hours > 0) facts.push(`${formatNumber(hours)} ${plural(hours, 'klukkustund', 'klukkustundir')} í heiminum!`);
    if (mobs > 0) facts.push(`${formatNumber(mobs)} ${plural(mobs, 'vera felld', 'verur felldar')}!`);
  }
  if (crew) {
    const done = new Set(Object.values(crew.players).flatMap(d => Object.keys(d)));
    if (done.size > 0) facts.push(`${done.size} af ${ADVANCEMENT_COUNT} afrekum!`);
  }
  /* every night held, the annals' too: the fires let one go a week after its evening */
  if (nights.length > 0) { lines.kvold = `${nights.length} kvöld við eldinn`; facts.push(`${nights.length} spilakvöld við eldinn!`); }
  return { lines, facts };
}

/** The hour in Reykjavík, which keeps the same clock the year round. */
export const hourIn = (now: number): number => { const d = new Date(now); return d.getUTCHours() + d.getUTCMinutes() / 60; };

/** How high the roofs round a point of the town reach (sneid-haed.json, a square of eight blocks at a time), or null off the block. */
export function roofAt(p: { x: number; z: number }): number | null {
  const c = Math.floor((p.x - heights.x) / heights.step), r = Math.floor((p.z - heights.z) / heights.step);
  if (heights.rows[r]?.[c] === undefined) return null;
  let top = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) top = Math.max(top, heights.rows[r + j]?.[c + i] ?? 0);
  return top;
}

const WAIT_MS = 5000;

/** The answer, or the fallback if it fails or takes longer than the cap. */
async function within<T>(work: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const capped = new Promise<T>(resolve => { timer = setTimeout(() => resolve(fallback), WAIT_MS); });
  try { return await Promise.race([work.catch(() => fallback), capped]); }
  finally { clearTimeout(timer); }
}

export async function loadHomeData(): Promise<HomeData> {
  const now = Date.now();
  const [status, nights, gallery, map, pinned, packs, news] = await Promise.all([
    within(getStatus({ live: false }).then(s => toServerState(s, now)), { ...NO_STATUS, online: false, life: 'unknown', checkedAt: now }),
    within(viewNights(null, now), NO_NIGHTS),
    within(readGallery(), []),
    within(readMap(), DEFAULT_CONFIG),
    within(placePrints(), {}),
    within(getPublicPacks().then(l => l.length), DATAPACKS.length),
    within(newest(), { lines: {}, facts: [] }),
  ]);
  const shown = gallery.filter(p => p.active).sort((a, b) => a.order - b.order);
  const plates = shown.length ? shown.map(p => ({ id: p.id, src: p.filename, title: titleCase(p.title), sub: sentenceCase(p.sublabel) })) : PLATES;
  return {
    status, nights, plates,
    places: stadir({ map: map.locations.length ? map : DEFAULT_CONFIG, plates, pinned, roofAt }),
    season: seasonAt(new Date(now)),
    lines: {
      taflan: 'það nýjasta úr hópnum',
      eftirlyst: 'hópurinn og metin',
      kvold: 'kveiktu bál fyrir kvöldið',
      hillan: `${packs} ${plural(packs, 'gagnapakki', 'gagnapakkar')}`,
      myndir: `${plates.length} ${plural(plates.length, 'mynd', 'myndir')} úr heiminum`,
      einvigi: 'þrjú skot á skífuna',
      ...news.lines,
    },
    facts: news.facts,
    hour: hourIn(now),
  };
}
