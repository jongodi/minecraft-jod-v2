// How wide a member's name is in the wide face (JOD Grotesk Wide at 850,
// with the page's --track-wide), in em, so the poster can set it as large as
// its column allows and never break it. A Minecraft name is 3 to 16 of A-Z,
// a-z, 0-9 and _, so the advance of each of those 63 glyphs is the whole
// story: the sum matches the drawn width (measured in Chromium at 1000px,
// letter spacing included, against every crew name).
const ADVANCE: Record<string, number> = {
  A: 0.908, B: 0.887, C: 0.906, D: 0.898, E: 0.826, F: 0.768, G: 0.977, H: 0.964, I: 0.349, J: 0.714, K: 0.935, L: 0.735, M: 1.128,
  N: 0.962, O: 0.975, P: 0.828, Q: 0.975, R: 0.903, S: 0.84, T: 0.828, U: 0.944, V: 0.886, W: 1.186, X: 0.915, Y: 0.907, Z: 0.832,
  a: 0.757, b: 0.745, c: 0.755, d: 0.745, e: 0.761, f: 0.469, g: 0.747, h: 0.737, i: 0.294, j: 0.292, k: 0.718, l: 0.294, m: 1.149,
  n: 0.737, o: 0.76, p: 0.745, q: 0.745, r: 0.462, s: 0.694, t: 0.488, u: 0.737, v: 0.693, w: 1.087, x: 0.762, y: 0.693, z: 0.638,
  0: 0.763, 1: 0.763, 2: 0.763, 3: 0.763, 4: 0.763, 5: 0.763, 6: 0.763, 7: 0.763, 8: 0.763, 9: 0.763, _: 0.632,
};
/* anything outside a Minecraft name is counted as wide as the widest capital, so it can only come out smaller, never break */
const UNKNOWN = 1.21;

/** The name's width in em in the wide face, with a hair of room for rounding. */
export function nameEm(name: string): number {
  let em = 0;
  for (const c of name) em += ADVANCE[c] ?? UNKNOWN;
  return Math.round(em * 1.02 * 1000) / 1000;
}
