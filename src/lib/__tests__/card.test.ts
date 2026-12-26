import { describe, expect, it } from 'vitest';
import { fit, lines, wide } from '../card';

describe('the words on a link card', () => {
  it('are measured in the font\'s own eighths', () => {
    expect(wide('Taflan', 8)).toBe(32);
    expect(wide('JOÐ', 80)).toBe(190);
    expect(wide('i.', 24)).toBe(12);
  });
  it('are broken into as many lines as the column needs', () => {
    expect(lines('Tvo stafla af dökkri eik', 24, 2000)).toBe(1);
    expect(lines('Tvo stafla af dökkri eik', 24, 200)).toBeGreaterThan(1);
    expect(lines('steinmúrsteinahelluþrepagerðarmann', 32, 300)).toBeGreaterThan(2);
  });
  it('are cut at a whole word, and only when they must be', () => {
    expect(fit('Tvo stafla af dökkri eik', 24, 2000, 1)).toBe('Tvo stafla af dökkri eik');
    const cut = fit('Tvo stafla af dökkri eik í þakið á hlöðunni', 24, 200, 2);
    expect(cut.endsWith('…')).toBe(true);
    expect(lines(cut, 24, 200)).toBeLessThanOrEqual(2);
    expect('Tvo stafla af dökkri eik í þakið á hlöðunni'.startsWith(cut.slice(0, -1))).toBe(true);
  });
});
