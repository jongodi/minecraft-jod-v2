import { describe, expect, it } from 'vitest';
import type { BoardItem } from '@/lib/board-types';
import { lina, ordin, sidur, type Lina } from '../ordin';
import { stills } from '../filma';

const at = '2026-12-20T20:00:00Z';
describe('the words in the book', () => {
  it('says each thing with its number bent as Icelandic bends it', () => {
    expect(ordin({ kind: 'milestone', id: '1', at, who: 'joenana', what: 'hours', mark: 1000 })).toBe('hefur verið 1.000 klukkustundir í heiminum');
    expect(ordin({ kind: 'held', id: '1', at, who: 'a', nightId: 'n', note: '', came: ['joenana', 'stebbias'], noShows: [] })).toBe('joenana og stebbias mættu á spilakvöld');
    expect(ordin({ kind: 'version', id: '1', at, who: null, from: '26.2', to: '26.3' })).toBe('Þjónninn er kominn í 26.3');
  });
  it('leads to where the thing is, and names who did it', () => {
    const place: BoardItem = { kind: 'place', id: '1', at, who: null, placeId: 7, label: 'Feneyjar', sublabel: '', photo: '/x.webp' };
    expect(lina(place)).toMatchObject({ who: null, href: '/stadur/7', photo: '/x.webp', text: 'Nýr staður á kortinu: Feneyjar' });
  });
});

describe('the pages of the book', () => {
  const line = (id: string, photo: string | null = null, text = 'stutt'): Lina => ({ id, who: null, text, when: '', href: '/', photo });
  it('gives a picture the room of three lines and loses nothing', () => {
    const all = [line('1'), line('2', '/p'), line('3', '/p'), line('4')];
    const pages = sidur(all, 6);
    expect(pages.map(p => p.length)).toEqual([2, 2]);
    expect(pages.flat()).toEqual(all);
  });
  it('puts even what is larger than a page on one', () => expect(sidur([line('1', '/p')], 2)).toHaveLength(1));
});

describe('the stills of the flight', () => {
  it('are every other one, always with the first and the last', () => {
    expect(stills(6)).toEqual([0, 2, 4, 5]);
    expect(stills(40).at(-1)).toBe(39);
    expect(stills(40)[0]).toBe(0);
    expect(stills(40).length).toBeLessThan(22);
  });
});
