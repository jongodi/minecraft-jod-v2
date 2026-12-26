import { describe, expect, it, vi } from 'vitest';
import { DALKAR, RADIR, flot, hula, mala, rennsli } from '../ida';

const alphas = (p: number) => { const b = new Uint8ClampedArray(DALKAR * RADIR * 4); mala(b, 1, p, { w: 1, h: 0.42 }); return Array.from({ length: DALKAR * RADIR }, (_, i) => b[i * 4 + 3]); };

describe("the portal's swirl", () => {
  it('hides everything while it is shut and nothing once it is open', () => {
    expect(new Set(alphas(0))).toEqual(new Set([255]));
    expect(new Set(alphas(1))).toEqual(new Set([0]));
    for (const r of [0, 0.5, 1]) for (const g of [0, 1]) { expect(hula(0.001, r, g)).toBeGreaterThan(0.6); expect(hula(0.999, r, g)).toBeLessThan(0.02); }
  });
  it('opens from the middle out', () => {
    const a = alphas(0.4), mid = a[(RADIR / 2) * DALKAR + DALKAR / 2], side = a[(RADIR / 2) * DALKAR];
    expect(mid).toBeLessThan(60); expect(side).toBeGreaterThan(150);
  });
  it('never stands still', () => {
    for (const t of [0.4, 3, 47]) {
      const a = Float32Array.from(flot(t)), b = flot(t + 1 / 60);
      expect(a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length).toBeGreaterThan(0.004);
    }
  });
  it('rests while it is open, and wakes to shut', () => {
    let t = 0, next: ((t: number) => void) | null = null;
    const done = vi.fn(), ctx = { createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) as ImageData, putImageData: vi.fn() };
    const ida = rennsli(ctx, cb => { next = cb; return 1; }, () => { next = null; }, done);
    const run = (ms: number) => { for (const end = t + ms; t < end && next; t += 16) { const f = next; next = null; f(t); } };
    run(200);
    expect(done).not.toHaveBeenCalled();
    ida.say({ open: true, ms: 300 }); run(400);
    expect(done).toHaveBeenLastCalledWith(true);
    expect(next).toBeNull();
    ida.say({ open: false, ms: 300 }); run(400);
    expect(done).toHaveBeenLastCalledWith(false);
    expect(next).not.toBeNull();
  });
});
