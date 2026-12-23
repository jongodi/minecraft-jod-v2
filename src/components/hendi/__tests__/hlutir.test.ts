import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '@/lib/map-types';
import { PLATES } from '@/components/badlands/data';
import { GEOM, HLUTIR, KORT, KORT_STORT, beside, namedIn, nearest, onKort, opensAt, stadir, startAt } from '../hlutir';

describe('what a hash opens', () => {
  it('opens the thing it names', () => {
    expect(opensAt('#taflan', '/')).toBe('taflan');
    expect(opensAt('#hillan', '/')).toBe('hillan');
    expect(opensAt('#birgdir', '/')).toBe('birgdir');
  });
  it("keeps the crew's old room: the night on a night's address, the wanted board elsewhere", () => {
    expect(opensAt('#hopur', '/')).toBe('eftirlyst');
    expect(opensAt('#hopur', '/kvold')).toBe('kvold');
    expect(opensAt('#hopur', '/kvold/abc')).toBe('kvold');
  });
  it('opens nothing for no hash, one it does not know, or the address, which is copied and not opened', () => {
    for (const h of ['', '#', '#top', '#vistfang', '#%E0']) expect(opensAt(h, '/')).toBeNull();
  });
});

describe('the place an address names', () => {
  it('reads both kinds of link', () => {
    expect(namedIn('/stadur/6', '')).toBe(6);
    expect(namedIn('/', '?stadur=7')).toBe(7);
    expect(namedIn('/', '')).toBeNull();
    expect(namedIn('/', '?stadur=x')).toBeNull();
  });
  it('starts there, or in the main street, or at the first place with a picture', () => {
    const all = stadir({ map: DEFAULT_CONFIG, plates: PLATES, pinned: {} });
    expect(all[startAt(all, 3)].id).toBe(3);
    expect(all[startAt(all)].id).toBe(9);
    expect(all[startAt(all, 999)].id).toBe(9);
    expect(startAt(all.filter(s => s.id !== 9).map((s, i) => ({ ...s, photo: i < 2 ? null : s.photo })))).toBe(2);
    expect(startAt([])).toBe(0);
  });
  it('takes a print the crew pinned where the album has no picture', () => {
    const map = { ...DEFAULT_CONFIG, locations: [{ ...DEFAULT_CONFIG.locations[0], photoId: '' }] };
    const print = { id: 'p', filename: '/api/blob/x.webp', caption: '', uploadedAt: '', takenAt: null, username: 'joenana', entryId: 'e' };
    expect(stadir({ map, plates: PLATES, pinned: { 1: { count: 1, prints: [print] } } })[0].photo).toBe('/api/blob/x.webp');
    expect(stadir({ map, plates: PLATES, pinned: {} })[0].photo).toBeNull();
  });
});

describe('the hotbar', () => {
  it('goes round the ends', () => {
    expect(beside('heimur', -1)).toBe('vistfang');
    expect(beside('vistfang', 1)).toBe('heimur');
    expect(HLUTIR).toHaveLength(9);
  });
});

describe('the hand', () => {
  it("keeps the game's proportions: the arm is a little over half as wide as the map it holds", () => {
    /* the arm is four of its texture's pixels wide and stands a little askew, so its picture is wider than itself */
    const arm = (4 / 16) * 0.9375 / 0.75 * (0.5 / Math.tan((35 * Math.PI) / 180));
    expect(arm / KORT.w).toBeGreaterThan(0.5);
    expect(arm / KORT.w).toBeLessThan(0.65);
    /* and it reaches past the foot of the view, so no end of it is ever seen */
    expect(GEOM.hond.y + GEOM.hond.h).toBeGreaterThan(1);
  });
});

describe('the map', () => {
  it('puts a point where it is, and holds one beyond the edge at the edge', () => {
    expect(onKort({ x: KORT_STORT.x + 192, z: KORT_STORT.z + 96 })).toEqual({ left: 0.5, top: 0.25, off: false });
    const far = onKort({ x: 9607, z: 4364 });
    expect(far.off).toBe(true);
    expect(far.left).toBeLessThan(1);
    expect(far.top).toBeLessThan(1);
  });
  it('answers a tap with the nearest marker within reach', () => {
    const marks = [{ left: 0.5, top: 0.5, n: 'a' }, { left: 0.54, top: 0.5, n: 'b' }];
    expect(nearest(marks, { left: 0.53, top: 0.51 }, 0.09)?.n).toBe('b');
    expect(nearest(marks, { left: 0.9, top: 0.9 }, 0.09)).toBeNull();
  });
});
