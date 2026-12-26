import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '@/lib/map-types';
import { PLATES } from '@/components/badlands/data';
import { hourIn, roofAt } from '@/lib/home-data';
import { birta, himinn, hittir, inni, innan, kassi, klukka, LJOS, ljosin, ljosNu, LJOS_STRAX, mal, midja, namedIn, nofn, op, opensAt, RUM, type Snid, stadir, TILE, varpa, skref, type Spor, way } from '../rum';

const CUTS: Snid[] = ['breid', 'mjo'];
/* the town's own places, as the map's editor has them */
const TOWN: [number, string, number, number, number][] = [
  [6, 'Seyðaturninn', -7015, 94, -8903],
  [7, 'Feneyjar', -6781, 84, -8842],
  [8, 'Ráðhúsið', -6846, 62, -8922],
  [9, 'Þorpið', -6935, 64, -8933],
  [10, 'Blöðruparadís', -6989, 164, -8861],
  [11, 'Nýibær', -6918, 66, -8928],
  [12, 'Vitinn', -6657, 64, -8825],
  [13, 'Blómasafn', -6728, 79, -8828],
  [14, 'Dýragarður', -6919, 69, -8855],
  [15, 'Bankinn', -6826, 67, -8873],
  [16, 'Höfðasetur', -6797, 64, -9034],
  [17, 'Goðasetur', -7007, 62, -8929],
];
const map = { ...DEFAULT_CONFIG, locations: TOWN.map(([id, label, x, y, z]) => ({ ...DEFAULT_CONFIG.locations[0], id, label, world: { x, y, z } })) };
const all = stadir({ map, plates: PLATES, pinned: {}, roofAt });

describe('what a hash opens', () => {
  it('opens the room it names, the portal and the drawer', () => {
    expect(opensAt('#taflan', '/')).toBe('taflan');
    expect(opensAt('#hillan', '/')).toBe('hillan');
    expect(opensAt('#flug', '/')).toBe('flug');
    expect(opensAt('#meira', '/')).toBe('meira');
  });
  it('keeps the older names: the drawer, and the room the crew had, which is the night on a night\'s address', () => {
    expect(opensAt('#birgdir', '/')).toBe('meira');
    expect(opensAt('#hopur', '/')).toBe('eftirlyst');
    expect(opensAt('#hopur', '/kvold')).toBe('kvold');
    expect(opensAt('#hopur', '/kvold/abc')).toBe('kvold');
  });
  it('opens the night on a night\'s own address, with or without a hash', () => {
    expect(opensAt('', '/kvold')).toBe('kvold');
    expect(opensAt('', '/kvold/abc')).toBe('kvold');
    expect(opensAt('#taflan', '/kvold')).toBe('taflan');
  });
  it('opens the crew\'s room on /crew, but not on a wall', () => {
    expect(opensAt('', '/crew')).toBe('eftirlyst');
    expect(opensAt('', '/crew/')).toBe('eftirlyst');
    expect(opensAt('#kvold', '/crew')).toBe('kvold');
    expect(opensAt('', '/crew/joenana')).toBeNull();
  });
  it('opens nothing for no hash, one it does not know, or the world, which is the page itself', () => {
    for (const h of ['', '#', '#top', '#heimur', '#vistfang', '#%E0']) expect(opensAt(h, '/')).toBeNull();
  });
});

describe('how the address follows the visitor', () => {
  /* a history of its own, walked as Sneid.tsx walks the browser's */
  const walk = (start: string) => {
    const all: { url: URL; state: Spor | null }[] = [{ url: new URL(start, 'https://jodcraft.world'), state: null }];
    let at = 0;
    const go = (to: Parameters<typeof skref>[1]) => {
      const { url: u, state } = all[at], s = skref({ pathname: u.pathname, search: u.search, hash: u.hash, state }, to);
      if (s.act === 'back') at--;
      else if (s.act !== 'kyrrt') {
        const next = { url: new URL(s.url, u), state: s.mark };
        if (s.act === 'push') all.splice(++at, all.length, next); else all[at] = next;
      }
      return where();
    };
    const where = () => all[at].url.pathname + all[at].url.search + all[at].url.hash;
    return { go, back: () => { at--; return where(); }, depth: () => at };
  };
  it('keeps a visit underground in one entry, and Back leads up', () => {
    const w = walk('/');
    expect(w.go({ room: 'taflan' })).toBe('/#taflan');
    expect(w.go({ room: 'kvold' })).toBe('/#kvold');
    expect(w.depth()).toBe(1);
    expect(w.go(null)).toBe('/');
    expect(w.depth()).toBe(0);
  });
  it('gives a place its own address, one entry for all that are looked at', () => {
    const w = walk('/');
    expect(w.go({ place: 6 })).toBe('/stadur/6');
    expect(w.go({ place: 7 })).toBe('/stadur/7');
    expect(w.depth()).toBe(1);
    expect(w.go(null)).toBe('/');
    expect(w.depth()).toBe(0);
  });
  it('comes up from a room to the place it was gone into from', () => {
    const w = walk('/');
    w.go({ place: 6 });
    expect(w.go({ room: 'myndir' })).toBe('/stadur/6#myndir');
    expect(w.go(null)).toBe('/stadur/6');
    expect(w.go(null)).toBe('/');
    expect(w.depth()).toBe(0);
  });
  it('goes from a room straight to a place, and Back from there is the world', () => {
    const w = walk('/');
    w.go({ room: 'myndir' });
    expect(w.go({ place: 6 })).toBe('/stadur/6');
    expect(w.back()).toBe('/');
  });
  it('never leaves the site from a link that was arrived at', () => {
    for (const [link, up] of [['/stadur/6', '/'], ['/?stadur=7', '/'], ['/kvold', '/'], ['/crew', '/'], ['/crew?lykill=abc&felagi=joenana', '/'], ['/kvold/abc?svar=ja#hopur', '/'], ['/#taflan', '/'], ['/stadur/6#taflan', '/stadur/6']]) {
      const w = walk(link);
      expect(w.go(null), link).toBe(up);
      expect(w.depth()).toBe(0);
    }
  });
});

describe('the place an address names', () => {
  it('reads both kinds of link', () => {
    expect(namedIn('/stadur/6', '')).toBe(6);
    expect(namedIn('/', '?stadur=7')).toBe(7);
    expect(namedIn('/', '')).toBeNull();
    expect(namedIn('/', '?stadur=x')).toBeNull();
  });
  it('takes a print the crew pinned where the album has no picture', () => {
    const bare = { ...DEFAULT_CONFIG, locations: [{ ...DEFAULT_CONFIG.locations[0], photoId: '' }] };
    const print = { id: 'p', filename: '/api/blob/x.webp', caption: '', uploadedAt: '', takenAt: null, username: 'joenana', entryId: 'e' };
    expect(stadir({ map: bare, plates: PLATES, pinned: { 1: { count: 1, prints: [print] } } })[0].photo).toBe('/api/blob/x.webp');
    expect(stadir({ map: bare, plates: PLATES, pinned: {} })[0].photo).toBeNull();
  });
});

describe('the rooms in the block', () => {
  /* whether a point is inside four corners that go round one way */
  const inside = (f: readonly { u: number; v: number }[], p: { u: number; v: number }) => f.every((c, i) => { const n = f[(i + 1) % 4]; return (n.u - c.u) * (p.v - c.v) - (n.v - c.v) * (p.u - c.u) <= 0; });
  it('has a door inside the picture for every room and the portal, in both cuts, and no two of them overlap', () => {
    for (const s of CUTS) {
      const g = mal(s), doors = [...RUM.map(r => r.id), 'gatt' as const].map(id => ({ id, ...op(s, id) }));
      for (const { id, door, mouth } of doors) {
        const k = kassi(door);
        expect(k.u, id).toBeGreaterThan(0); expect(k.v, id).toBeGreaterThan(0); expect(k.u + k.w, id).toBeLessThan(g.pw); expect(k.v + k.h, id).toBeLessThan(g.ph);
        expect(k.w, id).toBeGreaterThan(8); expect(k.h, id).toBeGreaterThan(8);
        expect(inside(door, midja(mouth)), id).toBe(true);
      }
      for (const a of doors) for (const b of doors) if (a.id !== b.id) for (const c of [...b.door, midja(b.door)]) expect(inside(a.door, c), `${s}: ${a.id} and ${b.id}`).toBe(false);
    }
  });
  it('knows which way each lies from another', () => {
    expect(way('taflan', 'eftirlyst')).toBe('h');
    expect(way('kvold', 'taflan')).toBe('v');
    expect(way('taflan', 'hillan')).toBe('n');
    expect(way('einvigi', 'kvold')).toBe('u');
  });
});

describe('where a point of the world falls in the picture', () => {
  it('puts the corners of the cut on the picture, south and west in front of north and east', () => {
    for (const s of CUTS) {
      const g = mal(s), at = (x: number, z: number, y = 62) => varpa(s, { x: g.x + x, y, z: g.z + z });
      const front = at(g.ex, g.d), back = at(g.w, 0), left = at(g.ex, 0), right = at(g.w, g.d);
      expect(front.v).toBeGreaterThan(back.v);
      expect(left.u).toBeLessThan(front.u);
      expect(right.u).toBeGreaterThan(front.u);
      expect(at(g.ex, g.d, -64).v).toBeLessThan(g.ph);
      expect(left.u).toBeGreaterThanOrEqual(0);
      expect(right.u).toBeLessThanOrEqual(g.pw);
    }
  });
  it('rises with height, and is larger the nearer it is', () => {
    const low = varpa('breid', { x: -6800, y: 62, z: -8900 }), high = varpa('breid', { x: -6800, y: 162, z: -8900 });
    expect(Math.abs(high.u - low.u)).toBeLessThan(8);
    expect(low.v - high.v).toBeGreaterThan(80);
    for (const s of CUTS) { const g = mal(s), at = (x: number, z: number) => varpa(s, { x: g.x + x, y: 62, z: g.z + z }).b; expect(at(g.ex, g.d)).toBeGreaterThan(1); expect(at(g.w, 0)).toBeLessThan(1); }
  });
  it('is where the camera says the doors are: the front corner of the block lies between the west face and the south', () => {
    for (const s of CUTS) { const g = mal(s), { u } = varpa(s, { x: g.x + g.ex, y: 0, z: g.z + g.d }); expect(Math.max(...op(s, 'gatt').door.map(c => c.u))).toBeLessThan(u); expect(Math.min(...RUM.flatMap(r => op(s, r.id).door.map(c => c.u)))).toBeGreaterThan(u); }
  });
  it('leaves out what is off the block', () => {
    expect(innan('breid', { x: 9607, z: 4364 })).toBe(false);
    expect(innan('mjo', { x: -6657, z: -8825 })).toBe(false);
    expect(innan('breid', { x: -6657, z: -8825 })).toBe(true);
    expect(roofAt({ x: 9607, z: 4364 })).toBeNull();
  });
});

describe('the names over the roofs', () => {
  it('lays no two shown from afar over each other, and keeps each on the picture', () => {
    for (const s of CUTS) {
      const wide = (id: number) => all.find(p => p.id === id)!.name.length * (s === 'breid' ? 4.4 : 5.9);
      const shown = nofn(s, all).filter(n => !n.late).map(n => ({ n, mid: n.u + n.o, half: wide(n.id) / 2, top: n.v - n.l }));
      expect(shown.length).toBeGreaterThan(4);
      for (const a of shown) {
        expect(a.mid - a.half).toBeGreaterThanOrEqual(0);
        expect(a.mid + a.half).toBeLessThanOrEqual(mal(s).pw);
        for (const b of shown) if (a.n.id !== b.n.id) expect(Math.abs(a.mid - b.mid) >= a.half + b.half || Math.abs(a.top - b.top) >= 10, `${s}: ${a.n.id} and ${b.n.id}`).toBe(true);
      }
    }
  });
});

describe('those who are in the game', () => {
  const at = (name: string, x: number, z: number, y = 66) => ({ name, x, y, z });
  /* by more than the rounding of where they are drawn */
  const over = (a: { a: number; b: number; t: number; h: number }, b: typeof a, d = 0.2) => a.b >= b.a + d && a.a <= b.b - d && a.t - a.h <= b.t - d && a.t >= b.t - b.h + d;

  it('stand on the block where they stand in the world, and nobody who is off it', () => {
    const [one, ...rest] = inni('breid', [at('joenana', -6860, -8880), at('AmmaGaur', -7062, -8910), at('Gamla123', -881, -1120)]);
    expect(rest).toEqual([]);
    const v = varpa('breid', { x: -6860, y: 66, z: -8880 });
    expect(one).toMatchObject({ names: ['joenana'], says: 'joenana', u: +v.u.toFixed(1), v: +v.v.toFixed(1) });
  });

  it('have one label when they stand together, and one each when the visitor is near', () => {
    const crew = ['stebbias', 'AmmaGaur', 'joenana', 'ingunnbirta', 'eikibleiki'].map((n, i) => at(n, -6880 + i * 3, -8860 + i));
    for (const s of CUTS) {
      expect(inni(s, crew).map(g => [g.says, g.names.length])).toEqual([['5 saman', 5]]);
      expect(inni(s, crew.slice(0, 2)).map(g => g.says)).toEqual([s === 'breid' ? 'stebbias og AmmaGaur' : '2 saman']);
      expect(inni(s, crew, false).map(g => g.says).sort()).toEqual(crew.map(p => p.name).sort());
    }
  });

  it('never lie over each other, nor the names of the houses over them, wherever they stand', () => {
    for (const s of CUTS) for (let k = 0; k < 200; k++) {
      const crew = ['stebbias', 'AmmaGaur', 'joenana', 'ingunnbirta', 'eikibleiki'].map((n, i) => at(n, -6990 + ((k * 37 + i * i * 53) % 360), -9068 + ((k * 61 + i * 97) % 280)));
      const seen = inni(s, crew), tall = s === 'breid' ? 10 : 14;
      expect(seen.flatMap(g => g.names)).toHaveLength(crew.filter(p => innan(s, p)).length);
      for (const a of seen) for (const b of seen) if (a !== b) expect(over(a.reitur, b.reitur), `${s} ${k}: ${a.says} and ${b.says}`).toBe(false);
      for (const n of nofn(s, all, seen.map(p => p.reitur)).filter(x => !x.late)) {
        const half = all.find(p => p.id === n.id)!.name.length * (s === 'breid' ? 4.4 : 6.2) / 2, mid = n.u + n.o;
        for (const p of seen) expect(over({ a: mid - half, b: mid + half, t: n.v - n.l, h: tall }, p.reitur), `${s} ${k}: house ${n.id} and ${p.says}`).toBe(false);
      }
    }
  });
});

describe('a press on the town itself', () => {
  const mid = (s: 'breid' | 'mjo', id: number) => { const n = nofn(s, all).find(x => x.id === id)!; return { u: n.u, v: n.v - n.l / 2 }; };
  it('finds the building under it, in both cuts', () => {
    for (const s of CUTS) for (const n of nofn(s, all)) {
      const i = hittir(s, all, mid(s, n.id))!;
      expect(i).not.toBeNull();
      /* where two stand close together the nearer one answers, and it is never farther off than the one asked for */
      const got = nofn(s, all).find(x => x.id === all[i].id)!, at = mid(s, n.id);
      expect(Math.abs(got.u - at.u)).toBeLessThanOrEqual(24);
    }
  });
  it('finds nothing in the sky', () => {
    expect(hittir('breid', all, { u: 4, v: 4 })).toBeNull();
    expect(hittir('mjo', all, { u: 4, v: 236 })).toBeNull();
  });
});

describe('the sky of the hour', () => {
  const rgb = (t: number) => himinn(t).match(/\d+/g)!.map(Number);
  it('is one colour from midnight round to midnight, with no jump in it', () => {
    expect(himinn(0)).toBe(himinn(23.99));
    for (let t = 0; t < 23.75; t += 0.25) for (const [i, v] of rgb(t).entries()) expect(Math.abs(v - rgb(t + 0.25)[i])).toBeLessThanOrEqual(48);
  });
});

describe('the light of the hour', () => {
  it('is day at noon, sunset at half past six and night at midnight', () => {
    expect(ljosin(12)).toEqual(['dagur']);
    expect(ljosin(18.5)).toEqual(['solsetur']);
    expect(ljosin(0)).toEqual(['nott']);
    expect(ljosin(23.75)).toEqual(['nott']);
    expect(ljosin(17)).toEqual(['dagur', 'solsetur']);
    expect(ljosin(20)).toEqual(['solsetur', 'nott']);
  });
  it('never jumps: a quarter of an hour changes it a little', () => {
    for (let t = 0; t < 23.75; t += 0.25) {
      const a = birta(t), b = birta(t + 0.25);
      if (a.nott < 1 || b.nott < 1) expect(Math.abs(a.solsetur - b.solsetur)).toBeLessThanOrEqual(0.2);
      expect(Math.abs(a.nott - b.nott)).toBeLessThanOrEqual(0.2);
    }
  });
  it('is told the page before it is painted by a script that says the same', () => {
    for (let m = 0; m < 1440; m += 5) {
      const el = { dataset: {} as Record<string, string> };
      class At extends Date { constructor() { super(Date.UTC(2026, 0, 1, 0, m)); } }
      const link = { href: '' }, page = { currentScript: { parentElement: el }, createElement: () => link, head: { appendChild: () => {} } };
      for (const [wide, dots, piece] of [[390, 2, 'h'], [390, 3, 'h2'], [640, 2, 'h2'], [1440, 1, 'b1'], [1440, 2, 'b3'], [1920, 1, 'b2'], [1920, 2, 'b3'], [2560, 1, 'b2'], [2560, 2, 'b4']] as const) {
        new Function('document', 'Date', 'innerWidth', 'devicePixelRatio', LJOS_STRAX)(page, At, wide, dots);
        expect(el.dataset.ljos, klukka(m / 60)).toBe(ljosNu(m / 60));
        expect(link.href).toBe(`/sneid/utsyni/${ljosNu(m / 60)}-${piece}.avif`);
      }
    }
  });
  it('writes the clock, and keeps the hour of Reykjavík', () => {
    expect(klukka(9.75)).toBe('09:45');
    expect(klukka(0)).toBe('00:00');
    expect(klukka(23.999)).toBe('00:00');
    expect(hourIn(Date.UTC(2026, 6, 1, 13, 30))).toBe(13.5);
  });
});

describe('the pictures', () => {
  it('has every one the page can ask for', () => {
    const missing: string[] = [];
    const want = (f: string) => { if (!existsSync(join(process.cwd(), 'public/sneid', f))) missing.push(f); };
    for (const s of CUTS) for (const l of LJOS) {
      for (const w of mal(s).widths) want(`${s}-${l}-${w}.avif`);
      want(`${s}-${l}-${mal(s).fall}.webp`);
      want(`${s}-hraun.webp`);
      want(`gatt-${s}-${l}.avif`);
      for (const n of mal(s).tiles) want(`${s}/${l}/${Math.floor(n / 100)}-${n % 100}.avif`);
    }
    for (const l of LJOS) for (const k of ['b1', 'b2', 'b3', 'b4', 'h', 'h2']) want(`utsyni/${l}-${k}.avif`);
    expect(missing).toEqual([]);
    expect(TILE).toBeGreaterThan(0);
  });
});
