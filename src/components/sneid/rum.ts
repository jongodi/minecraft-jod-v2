/* The block the front page stands on: a real piece of the world, cut out down
   to bedrock, with the site's rooms dug into its side. This is what the page
   knows about it: which rooms there are, what an address opens, where a point
   of the world lies in the picture, and which light an hour is in. */
import type { MapConfig } from '@/lib/map-types';
import type { PlacePrints } from '@/lib/crew-places';
import { handCase, sentenceCase, titleCase, type Plate } from '@/components/badlands/data';
import geo from './sneid.json';

/* ── the rooms ─────────────────────────────────────────────────────────── */
export type RumId = 'taflan' | 'eftirlyst' | 'kvold' | 'hillan' | 'myndir' | 'einvigi';
/** What can stand open over the block: a room, the portal's 3D world, or the drawer with the rest. */
export type OpnId = RumId | 'flug' | 'meira';

export interface Rum {
  id: RumId;
  name: string;
  /** its picture in public/sneid/hlutir.png, a strip of 16 px squares */
  icon: number;
  /** where it lies in the block, column and row, so going between two of them goes the right way */
  at: readonly [number, number];
}
export const RUM: readonly Rum[] = [
  { id: 'taflan',    name: 'Taflan',     icon: 5,  at: [0, 0] },
  { id: 'eftirlyst', name: 'Eftirlýst',  icon: 35, at: [1, 0] },
  { id: 'kvold',     name: 'Spilakvöld', icon: 31, at: [2, 0] },
  { id: 'hillan',    name: 'Á hillunni', icon: 30, at: [0, 1] },
  { id: 'myndir',    name: 'Myndir',     icon: 7,  at: [1, 1] },
  { id: 'einvigi',   name: 'Einvígi',    icon: 34, at: [2, 1] },
];
export const isRumId = (s: string): s is RumId => RUM.some(r => r.id === s);
export const rum = (id: RumId): Rum => RUM.find(r => r.id === id)!;

/** What a hash opens. `#hopur` is from before the rooms: it was the crew's
    room, which held both the nights and the wanted board, so on a night's own
    address it is the night and everywhere else the wanted board. `#heimur`
    is the world itself, which nothing has to be opened for. */
export function opensAt(hash: string, pathname: string): OpnId | null {
  const h = hash.replace(/^#/, '');
  if (h === 'hopur') return pathname.startsWith('/kvold') ? 'kvold' : 'eftirlyst';
  if (h === 'birgdir' || h === 'meira') return 'meira';
  if (h === 'flug') return h;
  return isRumId(h) ? h : null;
}

/** The place an address names: `/stadur/<id>`, or a wall's `/?stadur=<id>`. */
export function namedIn(pathname: string, search: string): number | null {
  const id = Number(/^\/stadur\/(\d+)\/?$/.exec(pathname)?.[1] ?? new URLSearchParams(search).get('stadur') ?? NaN);
  return Number.isInteger(id) ? id : null;
}

/** Which way the room lies from another: the wall it slides in over. */
export function way(from: RumId, to: RumId): 'v' | 'h' | 'u' | 'n' {
  const [a, b] = rum(from).at, [c, d] = rum(to).at;
  return c > a ? 'h' : c < a ? 'v' : d > b ? 'n' : 'u';
}

/* ── the picture ───────────────────────────────────────────────────────── */
/** The two cuts: the wide one, and the narrow one a phone held upright sees. */
export type Snid = 'breid' | 'mjo';
export const TILE = geo.tile;
/** Which drawing of the block this is, in the address of every picture of it, so a browser may keep them for good. */
export const TEIKNING = `?v=${geo.v}`;
interface Mal { x: number; z: number; w: number; d: number; ex: number; oy: number; pw: number; ph: number; widths: number[]; rooms: Record<string, number[]>; tiles: number[] }
export const mal = (s: Snid): Mal => geo[s];

const YAW = Math.PI / 4, PITCH = (33 * Math.PI) / 180;
const C = Math.cos(YAW), UX = Math.sin(YAW) * Math.sin(PITCH), UY = Math.cos(PITCH);
/** Sea level, and the renderer's own middle of the block, in its own heights (scripts/sneid/sneid.c). */
const FLOOR = -64, MID = 126;

export interface Punktur { x: number; y: number; z: number }
/** Where a point of the world falls in a cut's picture, in the picture's own
    units (a block seen straight on is one), from its upper left corner. */
export function varpa(s: Snid, p: Punktur): { u: number; v: number } {
  const g = mal(s);
  const x = p.x - g.x - (g.w + g.ex) / 2, y = p.y - FLOOR - MID, z = p.z - g.z - g.d / 2;
  return { u: g.pw / 2 + C * (x + z), v: g.ph / 2 - (UX * (x - z) + UY * y + g.oy) };
}
/** Whether a point stands on the cut's own ground. West of it is a strip of air where only the balloons hang. */
export function innan(s: Snid, p: { x: number; z: number }): boolean {
  const g = mal(s), x = p.x - g.x, z = p.z - g.z;
  return x >= g.ex && x < g.w && z >= 0 && z < g.d;
}

/** A room's mouth in the picture: its lower left corner, how far it runs, how tall it stands, and which face it is in. */
export interface Op { u: number; v: number; w: number; h: number; right: boolean }
export const op = (s: Snid, id: RumId | 'gatt'): Op => { const [u, v, w, h, f] = mal(s).rooms[id]; return { u, v, w, h, right: f === 1 }; };
/** How much a face's lines fall over their run: the slope of every floor in the block. */
export const HALLI = UX / C;
/** The middle of a room's mouth. */
export const midja = (o: Op): { u: number; v: number } => ({ u: o.u + o.w / 2, v: o.v + (o.right ? -1 : 1) * (HALLI * o.w) / 2 - o.h / 2 });

/* ── the places ────────────────────────────────────────────────────────── */
export interface Stadur {
  id: number;
  name: string;
  sub: string;
  photo: string | null;
  world: Punktur | null;
  builders: string[];
  /** how high the roofs round it reach, so its name can stand over them; absent off the block */
  roof?: number;
}

/** Every place on the map, with a picture of it: its own from the album,
    else the first print the crew have pinned to it. */
export function stadir({ map, plates, pinned, roofAt }: { map: MapConfig; plates: readonly Plate[]; pinned: Record<string, PlacePrints>; roofAt?: (p: Punktur) => number | null }): Stadur[] {
  return map.locations.map(l => {
    const roof = l.world ? roofAt?.(l.world) ?? null : null;
    return {
      id: l.id,
      name: titleCase(handCase(l.label)),
      sub: l.sublabel ? sentenceCase(l.sublabel) : '',
      photo: plates.find(p => p.id === l.photoId)?.src ?? pinned[String(l.id)]?.prints[0]?.filename ?? null,
      world: l.world ?? null,
      builders: l.builders ?? [],
      ...(roof === null ? {} : { roof }),
    };
  });
}

/* ── the hour ──────────────────────────────────────────────────────────── */
export type Ljos = 'dagur' | 'solsetur' | 'nott';
export const LJOS: readonly Ljos[] = ['dagur', 'solsetur', 'nott'];
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** How much of the sunset and of the night lies over the day at an hour from 0 to 24. */
export function birta(t: number): { solsetur: number; nott: number } {
  if (t < 12) return { solsetur: 1 - ramp(t, 7.5, 9), nott: 1 - ramp(t, 5.5, 7) };
  return { solsetur: ramp(t, 16, 18), nott: ramp(t, 19, 21) };
}
/** The pictures an hour needs, the lowest first. */
export function ljosin(t: number): Ljos[] {
  const { solsetur, nott } = birta(t);
  if (nott >= 1) return ['nott'];
  if (nott > 0) return ['solsetur', 'nott'];
  return solsetur >= 1 ? ['solsetur'] : solsetur > 0 ? ['dagur', 'solsetur'] : ['dagur'];
}
/** The hour as a clock says it. */
export function klukka(t: number): string {
  const m = Math.round(t * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/* ── the names over the roofs ──────────────────────────────────────────── */
export interface Nafn {
  id: number;
  /** the foot of its pole in the picture, and how tall the pole is */
  u: number; v: number; l: number;
  /** how far the plate is moved along so it stays on the screen */
  o: number;
  /** it would lie over another name from afar, so it waits until the visitor is near */
  late: boolean;
}
/* how wide a name is and how tall its plate, in blocks, on the screens each cut is laid out for */
const PLATE: Record<Snid, { letter: number; pad: number; tall: number; sky: number }> = { breid: { letter: 4.4, pad: 8, tall: 13, sky: 2 }, mjo: { letter: 5.9, pad: 10, tall: 23, sky: -24 } };
const LIFTS = [0, 9, 18, 28, 38];

/** Where the names stand: each over the roofs round its place, raised until
    it is clear of those before it, and kept back if it never is. */
export function nofn(s: Snid, places: readonly Stadur[]): Nafn[] {
  const { letter, pad, tall, sky } = PLATE[s], g = mal(s), out: Nafn[] = [], put: { a: number; b: number; t: number }[] = [];
  /* the longest poles stand at the back, so the front ones are laid first */
  const inn = places.filter((p): p is Stadur & { world: Punktur } => !!p.world && innan(s, p.world));
  for (const p of [...inn].sort((a, b) => a.id - b.id)) {
    const foot = varpa(s, p.world), up = Math.max(12, ((p.roof ?? p.world.y) - p.world.y) * UY + 9);
    const half = (p.name.length * letter + pad) / 2, mid = Math.min(g.pw - half - 3, Math.max(half + 3, foot.u));
    const clear = (l: number) => put.every(o => mid + half < o.a || mid - half > o.b || Math.abs(foot.v - l - o.t) > tall);
    const lift = LIFTS.map(x => up + x).find(l => foot.v - l > tall + sky && clear(l)) ?? [0.7, 0.45].map(x => up * x).find(l => foot.v - l > tall + sky && clear(l));
    out.push({ id: p.id, u: +foot.u.toFixed(1), v: +foot.v.toFixed(1), l: +(lift ?? up).toFixed(1), o: +(mid - foot.u).toFixed(1), late: lift === undefined });
    if (lift !== undefined) put.push({ a: mid - half, b: mid + half, t: foot.v - lift });
  }
  return out;
}
