import { describe, expect, it } from 'vitest';
import { sig, type Bil, type Veggur } from '../hengja';

const wall: Veggur = { under: 140, ledge: 700, before: [] };
const bil = (top: number, foot: number, left = 100, right = 300): Bil => ({ top, foot, left, right });
/** a paper from `top`, with lines of 20 px from 16 px below its top */
const paper = (top: number, n: number): [Bil, Bil[]] => [bil(top, top + 32 + n * 20), Array.from({ length: n }, (_, i) => bil(top + 16 + i * 20, top + 36 + i * 20))];

describe('what hangs over a ledge', () => {
  it('stays where it is when all of it is read', () => {
    expect(sig(...paper(400, 6), wall)).toBe(0);
    /* only the foot of the paper is behind the ledge */
    expect(sig(...paper(564, 6), wall)).toBe(0);
  });
  it('is hung lower when a line would be cut, until none of it is above the ledge', () => {
    const [b, lines] = paper(620, 6), by = sig(b, lines, wall);
    expect(by).toBe(64);
    for (const l of lines) expect(l.top + by).toBeGreaterThanOrEqual(wall.ledge);
    /* but the top of the paper is still seen */
    expect(b.top + by).toBeLessThan(wall.ledge);
  });
  it('is hung lower too when the ledge falls between two of its lines', () => {
    expect(sig(bil(600, 760), [bil(616, 636), bil(710, 730)], wall)).toBe(84);
  });
  it('is hung lower when a line is behind what stands on the floor, and only then', () => {
    const [b, lines] = paper(500, 6);
    expect(sig(b, lines, { ...wall, before: [bil(620, 900, 250, 400)] })).toBe(184);
    expect(sig(b, lines, { ...wall, before: [bil(620, 900, 310, 400)] })).toBe(0);
    expect(sig(b, lines, { ...wall, before: [bil(640, 900, 250, 400)] })).toBe(0);
  });
  it('stays when only a picture is cut, or when the wall would be left bare', () => {
    expect(sig(bil(500, 760), [bil(720, 740)], wall)).toBe(0);
    expect(sig(bil(170, 720), [bil(690, 712)], wall)).toBe(0);
    expect(sig(bil(300, 960), [bil(320, 940)], wall)).toBe(0);
    expect(sig(...paper(620, 6), wall, 56)).toBe(0);
  });
});
