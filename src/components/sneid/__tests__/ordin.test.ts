import { describe, expect, it } from 'vitest';
import type { BoardItem } from '@/lib/board-types';
import { lina, ordin } from '../ordin';

const at = '2026-12-20T20:00:00Z';
describe('the words on a note', () => {
  it('says each thing with its number bent as Icelandic bends it', () => {
    expect(ordin({ kind: 'milestone', id: '1', at, who: 'joenana', what: 'hours', mark: 1000 })).toBe('hefur verið 1.000 klukkustundir í heiminum');
    expect(ordin({ kind: 'held', id: '1', at, who: 'a', nightId: 'n', note: '', came: ['joenana', 'stebbias'], noShows: [] })).toBe('joenana og stebbias mættu á spilakvöld');
    expect(ordin({ kind: 'version', id: '1', at, who: null, from: '26.2', to: '26.3' })).toBe('Þjónninn er kominn í 26.3');
  });
  it('names who did it, and nobody where the world did', () => {
    const place: BoardItem = { kind: 'place', id: '1', at, who: null, placeId: 7, label: 'Feneyjar', sublabel: '', photo: '/x.webp' };
    expect(lina(place)).toEqual({ who: null, text: 'Nýr staður á kortinu: Feneyjar' });
    expect(lina({ kind: 'milestone', id: '1', at, who: 'joenana', what: 'hours', mark: 1000 }).who).toBe('joenana');
  });
});
