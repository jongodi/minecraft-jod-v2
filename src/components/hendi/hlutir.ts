/* What the visitor can hold. The hotbar is the site's menu, and what is in
   the hand is where they are: each thing opens one part of the site, and has
   a hash of its own so a link can hand it over. */
import type { MapConfig } from '@/lib/map-types';
import type { PlacePrints } from '@/lib/crew-places';
import { handCase, sentenceCase, titleCase, type Plate } from '@/components/badlands/data';

export type HlutId = 'heimur' | 'taflan' | 'eftirlyst' | 'kvold' | 'hillan' | 'flug' | 'myndir' | 'einvigi' | 'vistfang';
export type OpnId = HlutId | 'birgdir';

export interface Hlutur {
  id: HlutId;
  name: string;
  /** its picture in public/hendi/hlutir.png, a strip of 16 px squares */
  icon: number;
  /** what the hand holds: a picture drawn with the game's own first person transforms (scripts/hendi), or a map held in the hand itself */
  held: 'kort' | 'spjald' | keyof typeof GEOM;
}

/* Where each picture lies in the game's view, in parts of its height, from
   the middle of the screen: `scripts/hendi/teikna.py` works them out with a
   70 degree view, so the hand and what it holds keep the game's proportions
   at any size. `kort` is the map in one hand, `opid` the map in two. */
export const GEOM = {
  hond:     { x: 0.4823,  y: 0.2038,  w: 0.8177, h: 1.0915 },
  hendur:   { x: -1.3,    y: 0.2145,  w: 2.6,    h: 1.4627 },
  bok:      { x: 0.44,    y: -0.049,  w: 0.86,   h: 0.932 },
  kista:    { x: 0.31,    y: 0.273,   w: 0.561,  h: 0.815 },
  flug:     { x: 0.509,   y: -0.006,  w: 0.499,  h: 0.854 },
  myndavel: { x: 0.457,   y: 0.102,   w: 0.812,  h: 0.721 },
  bal:      { x: 0.448,   y: 0.039,   w: 0.852,  h: 1.031 },
  bogi:     { x: 0.492,   y: -0.093,  w: 0.5,    h: 0.771 },
  nafn:     { x: 0.423,   y: 0.002,   w: 0.877,  h: 0.768 },
} as const;
/** The map's own square, one hand and two. */
export const KORT = { x: 0.4039, y: -0.0055, w: 0.4014 } as const;
export const OPID = { x: -0.4181, y: -0.4578, w: 0.8362 } as const;

export const HLUTIR: readonly Hlutur[] = [
  { id: 'heimur',    name: 'Kort af heiminum',     icon: 22, held: 'kort' },
  { id: 'taflan',    name: 'Taflan',               icon: 5,  held: 'bok' },
  { id: 'eftirlyst', name: 'Eftirlýst',            icon: 35, held: 'spjald' },
  { id: 'kvold',     name: 'Spilakvöld',           icon: 31, held: 'bal' },
  { id: 'hillan',    name: 'Á hillunni',           icon: 30, held: 'kista' },
  { id: 'flug',      name: 'Fljúga um heiminn',    icon: 32, held: 'flug' },
  { id: 'myndir',    name: 'Myndir',               icon: 7,  held: 'myndavel' },
  { id: 'einvigi',   name: 'Einvígi',              icon: 34, held: 'bogi' },
  { id: 'vistfang',  name: 'Vistfangið',           icon: 33, held: 'nafn' },
];
export const hlutur = (id: HlutId): Hlutur => HLUTIR.find(h => h.id === id)!;
export const isHlutId = (s: string): s is HlutId => HLUTIR.some(h => h.id === s);

/** What a hash opens. `#hopur` is older than the hotbar: it was the crew's
    room, which held both the nights and the wanted board, so on a night's own
    address it is the night, and everywhere else the wanted board. */
export function opensAt(hash: string, pathname: string): OpnId | null {
  const h = hash.replace(/^#/, '');
  if (h === 'hopur') return pathname.startsWith('/kvold') ? 'kvold' : 'eftirlyst';
  if (h === 'birgdir') return h;
  return isHlutId(h) && h !== 'vistfang' ? h : null;
}

/** The place an address names: `/stadur/<id>`, or a wall's `/?stadur=<id>`. */
export function namedIn(pathname: string, search: string): number | null {
  const id = Number(/^\/stadur\/(\d+)\/?$/.exec(pathname)?.[1] ?? new URLSearchParams(search).get('stadur') ?? NaN);
  return Number.isInteger(id) ? id : null;
}

/** The slot a turn of the wheel or an arrow leads to, round the ends as in the game. */
export const beside = (id: HlutId, step: 1 | -1): HlutId =>
  HLUTIR[(HLUTIR.findIndex(h => h.id === id) + step + HLUTIR.length) % HLUTIR.length].id;

/** A place as the page stands in it. */
export interface Stadur {
  id: number;
  name: string;
  sub: string;
  photo: string | null;
  world: { x: number; y: number; z: number } | null;
  builders: string[];
}

/** Every place on the map, with the picture to stand in: its own from the
    album, else the first print the crew have pinned to it. */
export function stadir({ map, plates, pinned }: { map: MapConfig; plates: readonly Plate[]; pinned: Record<string, PlacePrints> }): Stadur[] {
  return map.locations.map(l => ({
    id: l.id,
    name: titleCase(handCase(l.label)),
    sub: l.sublabel ? sentenceCase(l.sublabel) : '',
    photo: plates.find(p => p.id === l.photoId)?.src ?? pinned[String(l.id)]?.prints[0]?.filename ?? null,
    world: l.world ?? null,
    builders: l.builders ?? [],
  }));
}

/* the town's main street, where the page opens unless a link says otherwise */
const START = 9;
/** Where the visit starts: the place a link names, else the main street, else the first place with a picture. */
export function startAt(all: readonly Stadur[], wanted?: number): number {
  const find = (ok: (s: Stadur) => boolean) => all.findIndex(ok);
  const named = wanted === undefined ? -1 : find(s => s.id === wanted);
  if (named >= 0) return named;
  const home = find(s => s.id === START && s.photo !== null);
  return home >= 0 ? home : Math.max(0, find(s => s.photo !== null));
}

/* The map in the hand: public/hendi/kort.webp, one block to a pixel, drawn
   from the world's own top view in the game's map colours. */
export const KORT_STORT = { src: '/hendi/kort.webp', x: -7012, z: -9100, size: 384 } as const;

/** Where a point of the world lies on the map, in parts of its side; past the
    edge it is held at the edge, as the game holds a marker that is off the map. */
export function onKort(p: { x: number; z: number }): { left: number; top: number; off: boolean } {
  const left = (p.x - KORT_STORT.x) / KORT_STORT.size, top = (p.z - KORT_STORT.z) / KORT_STORT.size;
  const hold = (v: number) => Math.min(0.985, Math.max(0.015, v));
  return { left: hold(left), top: hold(top), off: left < 0 || left > 1 || top < 0 || top > 1 };
}

/** The marker nearest a tap, within reach: in the town they stand closer
    together than a finger is wide, so the map answers for all of them. */
export function nearest<T extends { left: number; top: number }>(marks: readonly T[], at: { left: number; top: number }, reach: number): T | null {
  let best: T | null = null, d = reach;
  for (const m of marks) {
    const far = Math.hypot(m.left - at.left, m.top - at.top);
    if (far <= d) { d = far; best = m; }
  }
  return best;
}
