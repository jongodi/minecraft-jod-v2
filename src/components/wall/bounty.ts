/* What is said of a member under their name at the top of their wall
   (Wall.tsx): the record they hold, or the one they stand highest on. It is
   read from the same standing (outlaws.ts) as the plaques in the crew's room,
   so the head pressed there and the wall arrived at say the same. */
import { STAT_TABS, type StatKey } from '@/components/badlands/data';
import { outlaws, type Charge, type Outlaw, type StatRow } from '@/components/badlands/outlaws';
import type { Holders } from '@/lib/titlar';

export const tabOf = (id: StatKey) => STAT_TABS.find(t => t.id === id)!;

/** The three lines a poster prints under the name (PosterCharge.tsx). */
export interface Posted {
  /** the alias, when they are the charge's outlaw; it is printed in red in place of a place */
  alias: string | null;
  /** their place on the charge when someone else is its outlaw: 2 for "2. sæti"; null on a wall's play time, posted with no standing in hand */
  place: number | null;
  /** the charge itself */
  charge: string;
  /** the bounty: their number on the charge, in its own unit */
  bounty: string;
}

/** What a poster says a member is wanted for, read off the charge they stand highest on. */
export function posted(best: Charge): Posted {
  const tab = tabOf(best.id);
  const led = best.rank === 1;
  return { alias: led ? tab.nick : null, place: led ? null : best.rank, charge: tab.label, bounty: tab.unit(best.value) };
}

/** Where a member stands on the board, read off the crew's numbers the way
    the room reads them: the server reads it from the last snapshot, so
    a wall's first paint already says it (even
    for one who leads nothing, whose standing only the others' numbers can
    say), and the wall reads it again from the live numbers when they come. */
export function standingOf(players: StatRow[], username: string, holders?: Holders | null): Outlaw | undefined {
  return outlaws(players, holders).get(username.toLowerCase());
}

/** What a member's own poster posts under their name:
    from the standing the server reads for the first paint and the live
    numbers confirm. Where the numbers in hand carry no standing for them,
    their play time under its own charge, so the bounty is never a bare
    number with nothing to say what it counts. */
export function wallPosted(best: Charge | null, playTimeHours: number | null | undefined): Posted | null {
  if (best) return posted(best);
  if (!playTimeHours || playTimeHours <= 0) return null;
  const tab = tabOf('playTimeHours');
  return { alias: null, place: null, charge: tab.label, bounty: tab.unit(playTimeHours) };
}
