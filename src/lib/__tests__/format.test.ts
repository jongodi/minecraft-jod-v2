import { describe, expect, it } from 'vitest';
import { STAT_TABS } from '@/components/badlands/data';
import { andList, formatClock, formatDate, formatDaySpan, formatMoment, formatNumber, plural } from '@/lib/format';

const plain = (s: string) => s.replace(/\u00A0/g, ' ');

describe('dates written as in Iceland', () => {
  it('writes the clock over twenty-four hours, to the second', () => {
    expect(formatClock(new Date('2026-12-26T02:07:05Z'))).toBe('02:07:05');
    expect(formatClock(new Date('2026-12-26T16:40:00Z'))).toBe('16:40:00');
  });

  it('writes the day, the short month and the year, whatever the browser carries', () => {
    expect(plain(formatDate('2026-10-10T14:34:00Z'))).toBe('10. okt. 2026');
    expect(plain(formatDate('2026-03-19'))).toBe('19. mar. 2026');
    expect(plain(formatDate('2026-05-01T00:00:00Z'))).toBe('1. maí 2026');
    expect(plain(formatDate('2025-08-31T23:59:59Z'))).toBe('31. ágú. 2025');
  });
  it('keeps the day Iceland has, which is the UTC day', () => {
    expect(plain(formatDate('2026-12-31T23:30:00Z'))).toBe('31. des. 2026');
    expect(plain(formatDate('2026-01-01T00:10:00+01:00'))).toBe('31. des. 2025');
  });
  it('says nothing for a date it cannot read', () => {
    expect(plain(formatDate('ekki dagsetning'))).toBe('');
  });
});

describe('numbers written as in Iceland', () => {
  it('puts a period between the thousands and a comma before the decimals', () => {
    expect(formatNumber(900)).toBe('900');
    expect(formatNumber(5000)).toBe('5.000');
    expect(formatNumber(1234567)).toBe('1.234.567');
    expect(formatNumber(12.5)).toBe('12,5');
    expect(formatNumber(1234.567)).toBe('1.234,567');
  });
  it('keeps as many decimals as asked, and always as many as required', () => {
    expect(formatNumber(1234.5678)).toBe('1.234,568');
    expect(formatNumber(3, { max: 1, min: 1 })).toBe('3,0');
    expect(formatNumber(2.26, { max: 1, min: 1 })).toBe('2,3');
    expect(formatNumber(0.04, { max: 1 })).toBe('0');
    expect(formatNumber(1.5, { max: 0 })).toBe('2');
  });
  it('handles the odd ones', () => {
    expect(formatNumber(-1234.5)).toBe('-1.234,5');
    expect(formatNumber(-0.0001, { max: 1 })).toBe('0');
    expect(formatNumber(NaN)).toBe('0');
    expect(formatNumber(0)).toBe('0');
  });
});

describe('Icelandic number agreement', () => {
  it('takes the singular for a count ending in one, except the teens', () => {
    expect(plural(1, 'mynd', 'myndir')).toBe('mynd');
    expect(plural(21, 'mynd', 'myndir')).toBe('mynd');
    expect(plural(11, 'mynd', 'myndir')).toBe('myndir');
    expect(plural(111, 'mynd', 'myndir')).toBe('myndir');
    expect(plural(0, 'mynd', 'myndir')).toBe('myndir');
  });
});

describe('what is said in one breath', () => {
  it('is never parted by the end of a line', () => {
    expect(formatMoment('2026-12-24T16:05:00Z')).toBe('24.\u00A0des. kl.\u00A016:05');
    expect(formatDate('2026-05-01')).toBe('1.\u00A0maí 2026');
    expect(STAT_TABS.find(t => t.id === 'timeSinceDeath')!.unit((5 * 24 + 19) * 72000)).toBe('5\u00A0d. 19\u00A0klst.');
  });
});

describe('formatDaySpan', () => {
  it('writes a week as Icelandic does, the month once when it is one', () => {
    expect(plain(formatDaySpan('2026-10-04', '2026-10-11'))).toBe('4. til 11. okt.');
    expect(plain(formatDaySpan('2026-09-28', '2026-10-05'))).toBe('28. sep. til 5. okt.');
    expect(plain(formatDaySpan('2026-12-28', '2027-01-04'))).toBe('28. des. til 4. jan.');
  });
});

describe('names in a row', () => {
  it('runs them together with commas and an og before the last', () => {
    expect(andList([])).toBe('');
    expect(andList(['stebbias'])).toBe('stebbias');
    expect(andList(['stebbias', 'joenana'])).toBe('stebbias og joenana');
    expect(andList(['stebbias', 'joenana', 'AmmaGaur'])).toBe('stebbias, joenana og AmmaGaur');
  });
});
