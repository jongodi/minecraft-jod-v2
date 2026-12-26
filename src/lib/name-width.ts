// How wide a member's name is in the site's typeface (Joðletur), in em, so
// the poster can set it as large as its column allows and never break it. A
// Minecraft name is 3 to 16 of A-Z, a-z, 0-9 and _, and the letters come in
// five widths, so those are the whole story: the face has no kerning.
const NARROW: Record<string, number> = { i: 0.25, l: 0.375, t: 0.5, I: 0.5, f: 0.625, j: 0.625, k: 0.625 };
const LETTER = 0.75;
/* anything outside a Minecraft name is counted wider than any letter, so it can only come out smaller, never break */
const UNKNOWN = 1;

/** The name's width in em, with a hair of room for rounding. */
export function nameEm(name: string): number {
  let em = 0;
  for (const c of name) em += NARROW[c] ?? (/\w/.test(c) ? LETTER : UNKNOWN);
  return Math.round(em * 1.02 * 1000) / 1000;
}
