import { describe, expect, it } from 'vitest';
import { sest, springa, tikk, tomur } from '../flugeldar';

/* the same throws every time */
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('the rockets on gamlárskvöld', () => {
  it('go up, burst over the town and burn out', () => {
    const s = tomur(), rnd = dice(), w = 480, h = 300;
    let most = 0, burst = 0;
    for (let i = 0; i < 400; i++) {
      const before = s.leiftur.length;
      tikk(s, w, h, rnd);
      most = Math.max(most, s.neistar.length);
      if (s.leiftur.length > before) { burst++; expect(s.leiftur.at(-1)!.y).toBeLessThan(h * 0.5); }
    }
    expect(burst).toBeGreaterThan(8);
    expect(most).toBeGreaterThan(100);
    /* never so many that a phone is slowed by them */
    expect(most).toBeLessThan(1400);
  });

  it('spread to all sides and stay on a small screen', () => {
    const stars = springa(50, 50, 30, dice(3)), far = (v: number) => v / (1 - 0.925);
    expect(stars.some(n => n.vx > 0) && stars.some(n => n.vx < 0) && stars.some(n => n.vy > 0) && stars.some(n => n.vy < 0)).toBe(true);
    for (const n of stars) expect(Math.hypot(far(n.vx), far(n.vy))).toBeLessThanOrEqual(34);
  });

  it('fade from one colour to the other', () => {
    const [n] = springa(0, 0, 30, dice());
    expect(sest(n)?.c).toBe(n.a);
    expect(sest({ ...n, blink: false, life: 3 })).toMatchObject({ c: n.b });
  });
});
