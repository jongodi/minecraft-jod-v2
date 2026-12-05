import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import type { PlayNightResponse, PublicNight } from '@/app/api/playnight/route';
import { cameOf, fullHouseOf, justBegun, signalOf } from '../signal';
import { useSignal } from '../night';

const night = (phase: PublicNight['phase'], at: string, chosen: string | null = 'o1'): PublicNight => ({
  id: 'n1', by: 'stebbias', note: '', phase, options: [{ id: 'o1', at, yes: ['stebbias'] }], answered: ['stebbias'],
  chosen, chosenBy: chosen ? 'stebbias' : null, decidesAt: at, startedBy: null, came: [], numbers: null,
});

describe('signalOf', () => {
  const now = Date.parse('2026-11-07T10:00:00Z');

  it('stands on the day a fire is chosen for, in Iceland, which is UTC', () => {
    expect(signalOf([night('chosen', '2026-11-07T20:00:00Z')], now)).toBe(true);
    expect(signalOf([night('chosen', '2026-11-07T23:30:00Z')], now)).toBe(true);
  });

  it('waits for the day itself', () => {
    expect(signalOf([night('chosen', '2026-11-08T00:30:00Z')], now)).toBe(false);
    expect(signalOf([night('chosen', '2026-11-09T20:00:00Z')], now)).toBe(false);
  });

  it('stands while the fire is about to be lit and through an evening that runs past midnight', () => {
    expect(signalOf([night('soon', '2026-11-07T20:00:00Z')], Date.parse('2026-11-07T19:45:00Z'))).toBe(true);
    expect(signalOf([night('live', '2026-11-06T23:00:00Z')], Date.parse('2026-11-07T01:00:00Z'))).toBe(true);
  });

  it('is gone once the evening is over, and for a night not yet decided', () => {
    expect(signalOf([night('over', '2026-11-07T08:00:00Z')], now)).toBe(false);
    expect(signalOf([night('open', '2026-11-07T20:00:00Z', null)], now)).toBe(false);
    expect(signalOf([], now)).toBe(false);
  });

  it('looks past an evening that is over to the next', () => {
    expect(signalOf([night('over', '2026-11-06T20:00:00Z'), { ...night('chosen', '2026-11-07T21:00:00Z'), id: 'n2' }], now)).toBe(true);
  });
});

describe('the signal as the page was drawn', () => {
  /* a fire chosen for 8 November; the page drawn at ten the evening before,
     and opened by the first visitor of the fire's day */
  const nights: PlayNightResponse = { nights: [night('chosen', '2026-11-08T20:00:00Z')], me: null, max: 5 };
  const drawnAt = Date.parse('2026-11-07T22:00:00Z');
  const openedAt = Date.parse('2026-11-08T09:00:00Z');
  function Probe({ drawn }: { drawn: boolean }) {
    return createElement('i', null, useSignal(nights, drawn) ? 'fire' : 'none');
  }
  afterEach(() => { vi.useRealTimers(); });

  it("is the same for the server and the browser's first drawing over its markup, whatever the browser's clock says", () => {
    const drawn = signalOf(nights.nights, drawnAt);
    vi.useFakeTimers();
    vi.setSystemTime(drawnAt);
    const server = renderToString(createElement(Probe, { drawn }));
    /* the browser's clock alone would stand the fire, which the markup has not got */
    vi.setSystemTime(openedAt);
    expect(signalOf(nights.nights)).toBe(true);
    /* hydration draws with the same server snapshot renderToString takes, so this is the browser's first drawing */
    const first = renderToString(createElement(Probe, { drawn }));
    expect(server).toBe('<i>none</i>');
    expect(first).toBe(server);
  });

  it("carries the page's answer either way, a fire drawn on its day as much as none", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-11-09T09:00:00Z'));
    expect(renderToString(createElement(Probe, { drawn: true }))).toBe('<i>fire</i>');
  });
});

describe('fullHouseOf', () => {
  const at = '2026-11-07T20:00:00Z';
  const live = (yes: string[], came: string[], phase: PublicNight['phase'] = 'live'): PublicNight =>
    ({ ...night(phase, at), options: [{ id: 'o1', at, yes }], came });

  it('is everyone who said yes having come, whatever the capitals of their names', () => {
    expect(fullHouseOf([live(['stebbias', 'IMlonely', 'joenana'], ['joenana', 'imlonely', 'Stebbias'])])).toBe(true);
  });

  it('is not while one of them is still missing, and a guest who said nothing does not stand in', () => {
    expect(fullHouseOf([live(['stebbias', 'joenana', 'eikibleiki'], ['stebbias', 'joenana', 'Gamla123'])])).toBe(false);
  });

  it('takes two or more to be a house', () => {
    expect(fullHouseOf([live(['stebbias'], ['stebbias'])])).toBe(false);
    expect(fullHouseOf([live([], [])])).toBe(false);
  });

  it('counts whoever is in the game now as come, before the server has noted them', () => {
    const n = live(['stebbias', 'joenana', 'eikibleiki'], ['stebbias']);
    expect(cameOf(n)).toEqual(['stebbias']);
    expect(cameOf(n, ['JOENANA', 'Gamla123'])).toEqual(['stebbias', 'joenana']);
    expect(fullHouseOf([n], ['joenana'])).toBe(false);
    expect(fullHouseOf([n], ['joenana', 'eikibleiki'])).toBe(true);
  });

  it('is only of an evening under way', () => {
    for (const phase of ['open', 'chosen', 'soon', 'over'] as const) {
      expect(fullHouseOf([live(['stebbias', 'joenana'], ['stebbias', 'joenana'], phase)])).toBe(false);
    }
    expect(fullHouseOf([])).toBe(false);
  });
});

describe('justBegun', () => {
  const at = '2026-11-07T20:00:00Z';
  it('is the night whose hour came since the page last looked', () => {
    expect(justBegun({ n1: 'soon' }, [night('live', at)])?.id).toBe('n1');
    expect(justBegun({ n1: 'chosen' }, [night('live', at)])?.id).toBe('n1');
  });

  it('is none for a night first seen under way, one still under way, or one not yet begun', () => {
    expect(justBegun({}, [night('live', at)])).toBeNull();
    expect(justBegun({ n1: 'live' }, [night('live', at)])).toBeNull();
    expect(justBegun({ n1: 'chosen' }, [night('soon', at)])).toBeNull();
    expect(justBegun({ n1: 'soon' }, [night('over', at)])).toBeNull();
  });
});
