/* What each of the crew is known for, read off the same numbers and in the
   same order as the plaques in the crew's room (Eftirlyst.tsx), so a wall
   and the room never disagree: on each record the crew are
   ranked by their number (lower first where lower is better), and the one
   on top holds it. The game's own titles go by the game (src/lib/titlar.ts). */
import { ranked, type Holders } from '@/lib/titlar';
import { STAT_TABS, isLowerBetter, type StatKey } from './data';

/** One charge as it stands against a member: their place on it and their number. */
export interface Charge { id: StatKey; rank: number; value: number }

export interface Outlaw {
  name: string;
  /** the charge they stand highest on (the board's order breaks a tie); null with nothing against them */
  best: Charge | null;
  /** the charges they are the outlaw of, in the board's order */
  led: StatKey[];
  /** how many charges they are in the top three of */
  top3: number;
}

export type StatRow = { username: string } & Partial<Record<StatKey, number>>;

/** The crew in order on one record, whoever holds it first. */
export const orderOn = (id: StatKey, players: readonly StatRow[], holders?: Holders | null) =>
  ranked(id, players.map(p => ({ name: p.username, value: p[id] ?? 0 })), { low: isLowerBetter(id), holders });

/** Every member's standing, by name in lower case. */
export function outlaws(players: StatRow[], holders?: Holders | null): Map<string, Outlaw> {
  const byName = new Map<string, Outlaw>(players.map(p => [p.username.toLowerCase(), { name: p.username, best: null, led: [], top3: 0 }]));
  for (const tab of STAT_TABS) {
    orderOn(tab.id, players, holders).forEach((r, i) => {
      const o = byName.get(r.name.toLowerCase());
      if (!o) return;
      const rank = i + 1;
      if (rank === 1) o.led.push(tab.id);
      if (rank <= 3) o.top3++;
      if (!o.best || rank < o.best.rank) o.best = { id: tab.id, rank, value: r.value };
    });
  }
  return byName;
}

/** Harðasti hausinn á JOÐ: whoever holds the most records, then has the most
    places in a top three, then comes first in the crew. Nobody, while no
    record is held. */
export function hardest(standings: ReadonlyMap<string, Outlaw>): Outlaw | null {
  let most: Outlaw | null = null;
  for (const o of standings.values()) {
    if (o.led.length && (!most || o.led.length > most.led.length || (o.led.length === most.led.length && o.top3 > most.top3))) most = o;
  }
  return most;
}
