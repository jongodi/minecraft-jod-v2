// How wide words are in Joðletur, the site's one typeface, for pictures that
// are drawn on the server: the link cards (card.tsx) and the letters' (mail-text.ts,
// mail-scene.tsx), whose size has to be known before they are drawn.

/* Joðletur's letters in eighths of their size, on the grid they are drawn on: six for all but these (src/app/fonts/jodletur.ttf). A letter is sharp at a multiple of eight, so every size on a card is one. */
const EIGHTHS: [string, number][] = [["!',.:;i|·ı’", 2], ['líîï', 3], [' "()I[]t{}°Í“”„', 4], ['-<>fjk–', 5], ['Ð~', 7], ['Ææ', 8]];
const NARROW: Record<string, number> = Object.fromEntries(EIGHTHS.flatMap(([set, n]) => [...set].map(c => [c, n])));
/** How wide words are set at `size`. */
export const wide = (s: string, size: number) => [...s].reduce((n, c) => n + (NARROW[c] ?? 6), 0) * (size / 8);
/** How many lines words take in a column. */
export function lines(s: string, size: number, column: number): number {
  let n = 1, x = 0;
  for (const word of s.split(/\s+/)) {
    const w = wide(word, size), gap = x ? wide(' ', size) : 0;
    if (x && x + gap + w > column) { n++; x = 0; }
    x += (x ? gap : 0) + w;
    if (x > column) { n += Math.ceil(x / column) - 1; x %= column; }
  }
  return n;
}
/** The words, cut at a whole one when they are more than `most` lines. */
export function fit(s: string, size: number, column: number, most: number): string {
  if (lines(s, size, column) <= most) return s;
  const words = s.split(/\s+/);
  while (words.length > 1 && lines(`${words.join(' ')}…`, size, column) > most) words.pop();
  return `${words.join(' ')}…`;
}
