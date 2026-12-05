/* Reykmerki: on the day a fire is lit for, the game's signal fire burns
   under the cloud layer and its column of smoke comes up through the clouds
   beside the name (Hero.tsx), and the footer's fire stands on a hay bale.
   Kept apart from the components so the day can be tested without a
   browser. */
import type { PublicNight } from '@/app/api/playnight/route';

const DAY_MS = 86_400_000;
/* Iceland keeps UTC all year, so the day is the UTC day */
const dayOf = (ms: number) => Math.floor(ms / DAY_MS);

/** Whether the signal stands now: a night chosen for today, a fire about to
    be lit, or an evening under way, which may have begun before midnight.
    Once the evening is over, it is gone. */
export function signalOf(nights: readonly PublicNight[], now = Date.now()): boolean {
  return nights.some(n => {
    if (n.phase === 'soon' || n.phase === 'live') return true;
    if (n.phase !== 'chosen') return false;
    const at = n.options.find(o => o.id === n.chosen)?.at;
    return !!at && dayOf(Date.parse(at)) === dayOf(now);
  });
}

/** Who of those who said yes to a night has come: noted by the server
    during the evening (`came`), or in the game right now (`inGame`, the live
    list, where the caller has one). The server notes who it sees every five
    minutes, so its note alone trails the lantern; the hero's line counted by
    it said "2 af 3 komin" beside a room that said three. Names are matched
    as the game matches them, whatever their capitals. */
export function cameOf(night: PublicNight, inGame: readonly string[] = []): string[] {
  const here = new Set([...night.came, ...inGame].map(n => n.toLowerCase()));
  const yes = night.options.find(o => o.id === night.chosen)?.yes ?? [];
  return yes.filter(y => here.has(y.toLowerCase()));
}

/** Fullt hús: an evening under way that everyone who said they would come
    has come to (cameOf), when two or more said so. The fireworks of
    gamlárskvöld go up over the fire then (NightParticles in
    BadlandsHome.tsx, Particles.tsx) and the hero's line says it in words.
    Over with the evening. */
export function fullHouseOf(nights: readonly PublicNight[], inGame: readonly string[] = []): boolean {
  return nights.some(n => {
    if (n.phase !== 'live') return false;
    const yes = n.options.find(o => o.id === n.chosen)?.yes ?? [];
    return yes.length >= 2 && cameOf(n, inGame).length === yes.length;
  });
}

/** The night that has just begun: one now under way that this page last saw
    waiting for its hour (`before`, each night's phase at the last answer).
    The game's title is shown for it once (NightTitle.tsx). A night first
    seen already under way has not just begun: a page opened mid-evening
    shows no title. */
export function justBegun(before: Readonly<Record<string, PublicNight['phase']>>, nights: readonly PublicNight[]): PublicNight | null {
  return nights.find(n => n.phase === 'live' && (before[n.id] === 'soon' || before[n.id] === 'chosen')) ?? null;
}
