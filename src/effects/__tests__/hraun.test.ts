import { describe, expect, it } from 'vitest';
import { mal } from '@/components/sneid/rum';
import { Hrauntjorn, lagtA, litaspjald } from '../hraun';

/* the same numbers every time, so a run can be compared with itself */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const boil = (w: number, h: number, steps: number) => { const p = new Hrauntjorn(w, h, dice(7)); for (let i = 0; i < steps; i++) p.step(); return p; };

describe('the lava', () => {
  it('starts cold, warms up, and then stays lava: neither gone out nor all white', () => {
    expect(boil(48, 32, 0).heat.every(v => v === 0)).toBe(true);
    for (const steps of [130, 400, 900]) {
      const { heat } = boil(48, 32, steps), sum = heat.reduce((n, v) => n + v, 0) / heat.length, hot = heat.filter(v => v >= 0.5).length / heat.length;
      expect(sum, `${steps}`).toBeGreaterThan(0.08);
      expect(hot, `${steps}`).toBeLessThan(0.6);
      expect(heat.every(v => v >= 0 && Number.isFinite(v))).toBe(true);
    }
  });
  it('moves a little at a time', () => {
    const p = boil(48, 32, 200), was = Float32Array.from(p.heat);
    p.step();
    const moved = p.heat.reduce((n, v, i) => n + Math.abs(v - was[i]), 0) / was.length;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(0.08);
  });
});

describe('its colours', () => {
  it('run from the coolest to the hottest, in each light and between them', () => {
    for (const s of ['breid', 'mjo'] as const) for (const weight of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1]] as const) {
      const sum = [...litaspjald(mal(s).hraun.litir, weight)].map(c => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255));
      expect(sum.every((v, i) => i === 0 || v >= sum[i - 1] - 3)).toBe(true);
      expect(sum[255]).toBeGreaterThan(sum[0] + 120);
    }
  });
});

describe('the sheet it is drawn on', () => {
  it('lies with each corner where the camera sees that corner of the face', () => {
    for (const s of ['breid', 'mjo'] as const) {
      const { w, h, q } = mal(s).hraun, m = lagtA(w, h, q).match(/-?[\d.e-]+/g)!.slice(1).map(Number);
      [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], i) => {
        const d = m[3] * x + m[7] * y + m[15];
        expect((m[0] * x + m[4] * y + m[12]) / d).toBeCloseTo(q[i * 2], 0);
        expect((m[1] * x + m[5] * y + m[13]) / d).toBeCloseTo(q[i * 2 + 1], 0);
      });
    }
  });
});
