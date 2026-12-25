import { describe, expect, it } from 'vitest';
import type { BoardItem } from '@/lib/board-types';
import { dalkar, fremst, lina, ordin, type Lina } from '../ordin';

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

describe('the notes in columns', () => {
  const l = (id: string, photo = false): Lina => ({ id, who: null, text: 'stutt', when: '', href: '', photo: photo ? 'x' : null });
  it('puts the newest along the top, and loses none', () => {
    const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => l(id, i === 1));
    const cols = dalkar(all, 3);
    expect(cols.map(c => c[0].id)).toEqual(['a', 'b', 'c']);
    expect(cols.flat().map(x => x.id).sort()).toEqual(all.map(x => x.id));
    /* nothing more under the picture while there is room beside it */
    expect(cols[1].length).toBe(1);
  });
  it('leaves the columns under the largest until the others have come as far down', () => {
    const cols = dalkar(['a', 'b', 'c', 'd'].map(id => l(id)), 4, [20, 20]);
    expect(cols.map(c => c.length)).toEqual([0, 0, 2, 2]);
  });
  it('is one column on a phone, in order', () => {
    const all = ['a', 'b', 'c'].map(id => l(id));
    expect(dalkar(all, 1)).toEqual([all]);
  });
});

describe('the one that hangs largest', () => {
  const shelf: BoardItem = { kind: 'shelf', id: 'k', at, who: null, packs: [] };
  const post = (id: string): BoardItem => ({ kind: 'post', id, at, who: 'stebbias', entry: { id: `e-${id}`, text: 'verk í vinnslu', photos: [], createdAt: at } } as unknown as BoardItem);
  it('is a friend\'s, though the shelf changed later', () => {
    expect(fremst([shelf, post('a'), post('b')])).toBe(1);
    expect(fremst([shelf])).toBe(0);
    expect(fremst([])).toBe(0);
  });
  it('leads to the note itself on the friend\'s wall', () => {
    expect(lina(post('a')).href).toBe('/crew/stebbias#e-a');
  });
});
