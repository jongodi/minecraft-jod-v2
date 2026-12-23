import { describe, expect, it } from 'vitest';
import { hold, milli, synAf } from '../svif';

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
