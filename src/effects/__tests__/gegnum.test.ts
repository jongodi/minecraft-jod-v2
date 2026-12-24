import { describe, expect, it } from 'vitest';
import { ferd, hylur, idaCss, myndir, staerd, synCss } from '../gegnum';
import { gattin, type Snid } from '@/components/sneid/rum';

/* the block as it lies on a computer's screen and on a phone's */
const SKJAIR: [Snid, { x: number; y: number; w: number; h: number; sw: number; sh: number }][] = [
  ['breid', { x: -36, y: -76, w: 1512, h: 1209.6, sw: 1440, sh: 900 }],
  ['breid', { x: -20, y: -60, w: 884, h: 707, sw: 844, sh: 390 }],
  ['mjo', { x: -3, y: 200, w: 396, h: 396, sw: 390, sh: 844 }],
  ['mjo', { x: 20, y: 160, w: 780, h: 780, sw: 820, sh: 1180 }],
];
const heim = { x: 0, y: 0, k: 1 };

describe('the way through the portal', () => {
  for (const [s, r] of SKJAIR) {
    const h = { l: -60, t: -100, r: r.sw + 60, b: r.sh + 60 }, g = gattin(s), f = ferd(heim, g, r, h), last = f.ida.length - 1;
    /** where a corner of the swirl is on the screen in one of the pictures */
    const corner = (i: number, u: number, v: number) => { const [a, b, c, d, x, y] = f.ida[i]; return { x: x + u * f.size.w * a + v * f.size.h * c, y: y + u * f.size.w * b + v * f.size.h * d }; };
    it(`begins where the page stands and ends with nothing but the swirl, ${r.sw} by ${r.sh}`, () => {
      expect(f.block[0]).toEqual({ x: expect.closeTo(0, 5), y: expect.closeTo(0, 5), k: 1 });
      const a = corner(last, 0, 0), b = corner(last, 1, 1);
      expect(a.x).toBeLessThanOrEqual(0); expect(a.y).toBeLessThanOrEqual(0);
      expect(b.x).toBeGreaterThanOrEqual(r.sw); expect(b.y).toBeGreaterThanOrEqual(r.sh);
      /* square to the eye, and as large as it is laid out */
      expect(f.ida[last].slice(0, 4).map(v => +v.toFixed(4) + 0)).toEqual([1, 0, 0, 1]);
    });
    it(`keeps the swirl in the portal's own opening while that is what is seen, ${r.sw} by ${r.sh}`, () => {
      for (const i of [0, 6, 12, 18]) {
        const at = (c: { u: number; v: number }) => ({ x: r.x + f.block[i].x + c.u * r.w * f.block[i].k, y: r.y + f.block[i].y + c.v * r.h * f.block[i].k }), near = 0.35 * f.block[i].k;
        const [ll, , ur] = g.op;
        expect(Math.hypot(corner(i, 0, 1).x - at(ll).x, corner(i, 0, 1).y - at(ll).y)).toBeLessThan(near);
        expect(Math.hypot(corner(i, 1, 0).x - at(ur).x, corner(i, 1, 0).y - at(ur).y)).toBeLessThan(near);
      }
    });
    it(`closes in all the while and never jumps, ${r.sw} by ${r.sh}`, () => {
      for (let i = 1; i <= last; i++) {
        const by = f.block[i].k / f.block[i - 1].k;
        expect(by).toBeGreaterThan(1); expect(by).toBeLessThan(1.26);
      }
    });
    it(`has the sharp piece over the whole screen before the swirl is, ${r.sw} by ${r.sh}`, () => {
      const i = hylur(f, { w: g.naer.w * r.w, h: g.naer.h * r.h }, r);
      expect(i).toBeGreaterThan(10); expect(i).toBeLessThan(last * 0.8);
    });
  }
  it('goes back the way it came', () => {
    const there = myndir(['a', 'b', 'c'], false), back = myndir(['a', 'b', 'c'], true);
    expect(back.map(k => k.transform)).toEqual(there.map(k => k.transform).reverse());
  });
  it('is written so that a browser moves it by itself', () => {
    expect(synCss({ x: 1.234, y: -5, k: 2 })).toBe('translate3d(1.23px, -5.00px, 0) scale(2.0000)');
    expect(idaCss([1, 0, 0, 1, 2, 3])).toBe('matrix(1.00000, 0.00000, 0.00000, 1.00000, 2.00000, 3.00000)');
    expect(staerd({ sw: 390, sh: 844 }).h).toBeGreaterThanOrEqual(844);
  });
});
