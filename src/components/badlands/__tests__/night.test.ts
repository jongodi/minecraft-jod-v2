import { describe, expect, it } from 'vitest';
import { DECIDE_MS, SOON_MS, afterAsking, isLate, sinceAt, untilAt, whenAt } from '../night';
import { CHOOSE_BEFORE_MS } from '@/lib/play-night';

const plain = (s: string) => s.replace(/\u00A0/g, ' ');

describe('a moment gone by, in Icelandic', () => {
  const now = new Date('2026-10-02T22:30:00Z');
  it('is today, yesterday, or a day with its date', () => {
    expect(plain(sinceAt('2026-10-02T21:40:00Z', now))).toBe('í dag kl. 21:40');
    expect(plain(sinceAt('2026-10-01T23:05:00Z', now))).toBe('í gær kl. 23:05');
    expect(plain(sinceAt('2026-09-25T20:00:00Z', now))).toBe('föstudag 25. sep. kl. 20:00');
  });
  it('names the year only for a day far off in another year', () => {
    expect(plain(sinceAt('2025-12-31T23:59:00Z', now))).toBe('miðvikudag 31. des. 2025 kl. 23:59');
    expect(plain(sinceAt('2026-01-10T20:00:00Z', now))).toBe('laugardag 10. jan. kl. 20:00');
  });
  it('reads the clock in Iceland, which keeps UTC', () => {
    expect(plain(whenAt('2026-10-02T20:00:00Z', now))).toBe('í kvöld kl. 20:00');
    expect(plain(whenAt('2026-10-03T14:00:00Z', now))).toBe('á morgun kl. 14:00');
  });
});

describe('the count down to a fire', () => {
  const now = Date.parse('2026-10-02T17:46:00Z');
  it('is minutes under an hour, hours and minutes under five, whole hours after', () => {
    expect(untilAt('2026-10-02T18:26:00Z', now)).toBe('eftir 40 mín.');
    expect(untilAt('2026-10-02T20:00:00Z', now)).toBe('eftir 2 klst. 14 mín.');
    expect(untilAt('2026-10-02T19:46:00Z', now)).toBe('eftir 2 klst.');
    expect(untilAt('2026-10-02T23:30:00Z', now)).toBe('eftir 5 klst.');
  });
  it('says nothing a day or more off, or once the fire is lit', () => {
    expect(untilAt('2026-10-03T18:00:00Z', now)).toBe('');
    expect(untilAt('2026-10-02T17:40:00Z', now)).toBe('');
  });
});

describe('which times the fire form offers', () => {
  const now = Date.parse('2026-10-11T18:00:00Z');
  it('greys out a time less than a quarter of an hour off for a single time', () => {
    expect(isLate('2026-10-11', '18:00', now)).toBe(true);
    expect(isLate('2026-10-11', '18:30', now)).toBe(false);
  });
  it('greys out a time less than three hours off once there are several, as the server refuses them', () => {
    expect(isLate('2026-10-11', '20:30', now, DECIDE_MS)).toBe(true);
    expect(isLate('2026-10-11', '21:00', now, DECIDE_MS)).toBe(false);
    expect(isLate('2026-10-12', '10:00', now, DECIDE_MS)).toBe(false);
  });
  it("holds the server's own numbers", () => {
    expect(DECIDE_MS).toBe(CHOOSE_BEFORE_MS);
    expect(SOON_MS).toBe(15 * 60_000);
  });
});

describe("the browser's own question for the fires", () => {
  const seeded = { nights: [], me: null, max: 5 };
  const own = { nights: [], me: 'stebbias', max: 5 };
  it('takes the answer, and says nothing went wrong', () => {
    expect(afterAsking(seeded, own)).toEqual({ value: own, failed: false });
  });
  /* the page's own answer names nobody: kept without a word, it told a member who is signed in to sign in */
  it('unanswered, keeps what it held and says the fires could not be asked for', () => {
    expect(afterAsking(seeded, null)).toEqual({ value: seeded, failed: true });
    expect(afterAsking(own, null)).toEqual({ value: own, failed: true });
    expect(afterAsking(undefined, null)).toEqual({ value: { nights: [], me: null, max: 5 }, failed: true });
  });
});
