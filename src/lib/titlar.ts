/* The titles the game itself hands out (the pack JOÐ Titlar), which the site
   has under the same names. Both go by the one rule here, from the same
   numbers: the whole crew is counted whether they are in the game or not, the
   best one with enough behind them holds the title, and a draw is whoever
   held it. The pack's side of it is in datapacks/JOD Titlar in the jodcraft
   repo (titill/meta and hopur/); a change to one is a change to both. */

/** By the number each goes by: its name in the pack, and the least that is needed to hold it. */
export const TITLAR = {
  raidWins:       { key: 'verndari',  min: 1 },
  bedNights:      { key: 'thyrniros', min: 10 },
  timeSinceDeath: { key: 'odaudlegi', min: 24_000 },
  hitRatio:       { key: 'berserkur', min: 0 },
  damageRatio:    { key: 'boxpudi',   min: 0 },
} as const;
export type TitleStat = keyof typeof TITLAR;

/** Who holds each title in the game, by the number it goes by. */
export type Holders = Partial<Record<TitleStat, string>>;

const isTitle = (id: string): id is TitleStat => id in TITLAR;

/* so nobody takes a title for one blow at a skeleton: both ways, in tenths of a heart */
const LEAST_DAMAGE = 1000;

/** One damage over the other, to a ten-thousandth as the pack counts it; 0 while there is too little of either to tell. */
export const damageOver = (a: number, b: number): number => (a >= LEAST_DAMAGE && b >= LEAST_DAMAGE ? Math.floor((a * 10_000) / b) / 10_000 : 0);

/* The game's files are written a few minutes apart, so its book of titles and
   its numbers can be a moment out of step. Whoever the book names stands while
   they are this close to the best; further behind, the book is the older. */
const CLOSE = 0.95;

/** The crew in order on one number, best first (`low` where less is more),
    without those who have nothing on it or too little for its title. Whoever
    holds the title in the game comes first. */
export function ranked(id: string, rows: readonly { name: string; value: number }[], { low = false, holders }: { low?: boolean; holders?: Holders | null } = {}): { name: string; value: number }[] {
  const min = isTitle(id) ? TITLAR[id].min : 0;
  const order = rows.filter(r => r.value > 0 && r.value >= min).sort((a, b) => (low ? a.value - b.value : b.value - a.value));
  const holder = isTitle(id) ? holders?.[id]?.toLowerCase() : undefined;
  const at = holder ? order.findIndex(r => r.name.toLowerCase() === holder) : -1;
  if (at > 0 && order[at].value >= order[0].value * CLOSE) order.unshift(...order.splice(at, 1));
  return order;
}
