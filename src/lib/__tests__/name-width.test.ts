import { describe, expect, it } from 'vitest';
import { nameEm } from '@/lib/name-width';
import { CREW_USERNAMES } from '@/lib/crew-types';

describe('nameEm', () => {
  it('matches the typeface as it is drawn, with a hair of room', () => {
    /* the advances in src/app/fonts/jodletur.ttf added up */
    expect(nameEm('AmmaGaur')).toBeCloseTo(6 * 1.02, 2);
    expect(nameEm('ingunnbirta')).toBeCloseTo(7 * 1.02, 2);
    expect(nameEm('stebbias')).toBeCloseTo(5.25 * 1.02, 2);
    expect(nameEm('fafnir1994')).toBeCloseTo(6.75 * 1.02, 2);
  });

  it('knows every glyph a crew name uses', () => {
    for (const name of CREW_USERNAMES) expect(nameEm(name)).toBeLessThanOrEqual(name.length * 0.75 * 1.02 + 0.001);
  });

  it('counts anything outside a Minecraft name as wide, so it can only come out smaller', () => {
    expect(nameEm('ÞÞÞ')).toBeCloseTo(3 * 1.02, 2);
    expect(nameEm('')).toBe(0);
  });
});
