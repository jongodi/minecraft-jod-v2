import { describe, expect, it } from 'vitest';
import { hittirSkot, nyStadur, rankOf, visar } from '../skot';

describe('the duel', () => {
  const r = { left: 100, top: 100, right: 212, bottom: 212 };
  it('is hit on the target and nowhere else', () => {
    expect(hittirSkot({ x: 156, y: 156 }, r)).toBe(true);
    expect(hittirSkot({ x: 100, y: 212 }, r)).toBe(true);
    expect(hittirSkot({ x: 99, y: 156 }, r)).toBe(false);
    expect(hittirSkot({ x: 156, y: 213 }, r)).toBe(false);
  });
  it('gives a finger a little room, and no more', () => {
    expect(hittirSkot({ x: 94, y: 156 }, r, 8)).toBe(true);
    expect(hittirSkot({ x: 90, y: 156 }, r, 8)).toBe(false);
  });
  it('hangs the target on the range, off the middle and away from the last one', () => {
    let last = { x: 50, y: 64 }, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      const s = nyStadur(last, rnd);
      expect(s.x).toBeGreaterThanOrEqual(10); expect(s.x).toBeLessThanOrEqual(90);
      expect(s.y).toBeGreaterThanOrEqual(36); expect(s.y).toBeLessThanOrEqual(82);
      expect(Math.hypot(s.x - last.x, s.y - last.y)).toBeGreaterThan(22);
      /* and some arrow key always points at it, and never all of them */
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].filter(k => visar(k, s));
      expect(keys.length).toBeGreaterThan(0); expect(keys.length).toBeLessThan(3);
      last = s;
    }
  });
  it('calls a quick hit a sheriff\'s', () => {
    expect([300, 500, 700, 1200].map(rankOf)).toEqual(['Sýslumaður', 'Aðstoðarsýslumaður', 'Kúreki', 'Nýliði']);
  });
});
