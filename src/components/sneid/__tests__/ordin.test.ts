import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BoardItem } from '@/lib/board-types';
import { lina, ordin } from '../ordin';
import { lag, slod } from '../filma';

const at = '2026-12-20T20:00:00Z';
describe('the words on a note', () => {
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

describe('the film of the flight', () => {
  it('stands on end for a phone held upright, and is asked for by its version', () => {
    expect([lag(1440, 900), lag(844, 390), lag(390, 844), lag(820, 1180)]).toEqual(['wide', 'wide', 'tall', 'tall']);
    for (const l of ['wide', 'tall'] as const) {
      const [file, v] = slod(l).slice(1).split('?v=');
      /* the version is the file's own, or a browser would keep an old film for good */
      expect(createHash('sha256').update(readFileSync(`public/${file}`)).digest('hex').slice(0, 10)).toBe(v);
    }
  });
});
