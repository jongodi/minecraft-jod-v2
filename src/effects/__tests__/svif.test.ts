import { describe, expect, it } from 'vitest';
import { aftur, himinnAf, hold, milli, synAf } from '../svif';

const r = { x: 100, y: 50, w: 1000, h: 800, sw: 1200, sh: 900 };
/** where a point of the picture is on the screen */
const on = (s: { x: number; y: number; k: number }, u: number, v: number) => ({ x: r.x + s.x + u * r.w * s.k, y: r.y + s.y + v * r.h * s.k });

describe('the view over the block', () => {
  it('has nowhere to go at home', () => {
    const s = hold({ x: 340, y: -90, k: 1 }, r);
    expect(s.x).toBeCloseTo(0, 6);
    expect(s.y).toBeCloseTo(0, 6);
  });
  it('can reach every corner close up, and never loses the picture', () => {
    const far = hold({ x: -99999, y: -99999, k: 4 }, r), corner = on(far, 1, 1);
    expect(corner.x).toBeGreaterThan(0);
    expect(corner.x).toBeLessThan(r.sw);
    expect(corner.y).toBeGreaterThan(0);
    expect(corner.y).toBeLessThan(r.sh);
    const mid = synAf({ u: 0.9, v: 0.9, k: 4 }, { x: 600, y: 450 }, r);
    const kept = hold(mid, r);
    expect(kept.x).toBeCloseTo(mid.x, 6);
    expect(kept.y).toBeCloseTo(mid.y, 6);
  });
  it('puts a point where it is asked to', () => {
    const s = synAf({ u: 0.25, v: 0.5, k: 3 }, { x: 480, y: 270 }, r);
    expect(on(s, 0.25, 0.5)).toEqual({ x: 480, y: 270 });
  });
  it('starts and ends a journey where it should, and closes in evenly', () => {
    const a = { x: 0, y: 0, k: 1 }, b = synAf({ u: 0.2, v: 0.7, k: 4 }, { x: 600, y: 450 }, r);
    expect(milli(a, b, 0)).toEqual(a);
    const end = milli(a, b, 1);
    expect(end.x).toBeCloseTo(b.x, 6);
    expect(end.y).toBeCloseTo(b.y, 6);
    expect(milli(a, b, 0.5).k).toBeCloseTo(2, 6);
  });
});

describe('the sky behind it', () => {
  const h = { l: -30, t: -20, r: 1230, b: 930 };
  const edge = (s: { x: number; y: number; k: number }) => ({ l: r.x + s.x + (h.l - r.x) * s.k, t: r.y + s.y + (h.t - r.y) * s.k, r: r.x + s.x + (h.r - r.x) * s.k, b: r.y + s.y + (h.b - r.y) * s.k });
  it('lies as it was laid at home', () => {
    const s = himinnAf({ x: 0, y: 0, k: 1 }, r, h);
    expect([s.k, s.x + 0, s.y + 0]).toEqual([1, 0, 0]);
  });
  it('covers the screen wherever the view goes, and grows much less than the block', () => {
    for (const k of [1, 1.1, 1.6, 3, 7]) for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) {
      const at = hold(synAf({ u, v, k }, { x: r.sw / 2, y: r.sh / 2 }, r), r), s = himinnAf(at, r, h), e = edge(s);
      expect(e.l).toBeLessThanOrEqual(1e-6); expect(e.t).toBeLessThanOrEqual(1e-6);
      expect(e.r).toBeGreaterThanOrEqual(r.sw - 1e-6); expect(e.b).toBeGreaterThanOrEqual(r.sh - 1e-6);
      expect(s.k).toBeLessThan(1.3);
    }
  });
  it('goes the way the block goes, only less', () => {
    const s = himinnAf(synAf({ u: 0.9, v: 0.5, k: 4 }, { x: 600, y: 450 }, r), r, h);
    /* what stood in the middle of the screen at home is now to the left */
    expect(r.x + s.x + (600 - r.x) * s.k).toBeLessThan(600);
  });

  it('finds the same spot on another size of screen, as large and in the same part of it', () => {
    const phone = { x: -4, y: 90, w: 397, h: 500, sw: 390, sh: 760 }, to = { u: 0.74, v: 0.31, k: 4.4 }, at = { x: 195, y: 228 };
    const m = { u: to.u, v: to.v, wide: to.k * phone.w, ax: at.x / phone.sw, ay: at.y / phone.sh };
    expect(aftur(m, phone, 20)).toEqual(synAf(to, at, phone));
    /* the address bar folded away, and the picture grew with the screen */
    const taller = { ...phone, x: -14, y: 100, w: 417, h: 525, sh: 844 }, s = aftur(m, taller, 20);
    expect(s.k * taller.w).toBeCloseTo(m.wide, 6);
    expect(taller.x + s.x + to.u * taller.w * s.k).toBeCloseTo(195, 6);
    expect(taller.y + s.y + to.v * taller.h * s.k).toBeCloseTo(0.3 * 844, 6);
  });
});
