import { describe, expect, it } from 'vitest';
import { FAER, stada } from '../dypt';

describe('the depth between the block and its sky', () => {
  it('moves the two against each other, and the names with the block', () => {
    expect(stada('himinn', 1, 0)).toBe('-14px 0px');
    expect(stada('mynd', 1, 0)).toBe('6px 0px');
    expect(stada('nofn', 0.4, -0.7)).toBe(stada('mynd', 0.4, -0.7));
  });
  it('rests on whole pixels, and never beyond its reach', () => {
    for (const x of [-3, -1, -0.37, 0.021, 0.5, 9]) for (const layer of ['himinn', 'mynd'] as const) {
      const [a, b] = stada(layer, x, x).split(' ').map(parseFloat);
      expect(Number.isInteger(a) && Number.isInteger(b)).toBe(true);
      expect(Math.abs(a)).toBeLessThanOrEqual(Math.abs(FAER[layer][0]));
      expect(Math.abs(b)).toBeLessThanOrEqual(Math.abs(FAER[layer][1]));
    }
    expect(stada('himinn', -0.01, 0.01)).toBe('0px 0px');
  });
});
