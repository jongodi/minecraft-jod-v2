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
/** The picture of a room this screen will stand in, the one herbergi.css picks, so it can be fetched on the way there. */
export function rumMynd(id: RumId): string {
  const dense = window.devicePixelRatio > 1, tall = window.matchMedia('(max-aspect-ratio: 13 / 20)').matches;
  return `/sneid/rum/${id}-${tall ? (dense ? 'h2' : 'h1') : dense || window.innerHeight >= 1100 ? 'b2' : 'b1'}.avif${TEIKNING}`;
}
interface Mal { x: number; z: number; w: number; d: number; ex: number; oy: number; pw: number; ph: number; widths: number[]; fall: number; rooms: Record<string, number[]>; tiles: number[] }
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
/* The sky's colour through the day. It goes from blue to the sunset by way of
   pale gold, and into the night by way of violet, as a sky does: straight
   from the one to the other it would be grey halfway. */
const LITIR: readonly (readonly [number, number, number, number])[] = [
  [5.5, 16, 18, 44], [6.5, 72, 58, 116], [7.4, 236, 150, 104], [8.2, 243, 208, 160], [9.2, 150, 196, 232],
  [15.8, 150, 196, 232], [16.8, 243, 208, 160], [17.8, 236, 150, 104], [19, 186, 92, 118], [20, 72, 58, 116], [21, 16, 18, 44],
];
function litur(t: number): [number, number, number] {
  const i = LITIR.findIndex(k => k[0] > t);
  if (i <= 0) return [16, 18, 44];
  const [a, ...c] = LITIR[i - 1], [b, ...d] = LITIR[i], p = (t - a) / (b - a);
  return [0, 1, 2].map(n => Math.round(c[n] + (d[n] - c[n]) * p)) as [number, number, number];
}
export const himinn = (t: number): string => `rgb(${litur(t).join(' ')})`;
/** Whether the sky is so dark at this hour that what is written on it is white. */
export function dimmt(t: number): boolean {
  const [r, g, b] = litur(t).map(v => (v / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18;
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

/* ── the clouds ────────────────────────────────────────────────────────── */
/** The clouds round the block, drawn at its own scale (scripts/sneid/sky.py):
    where each one's upper left corner is in either cut, and how large it is, in the picture's units. */
export const SKY = geo.sky as { n: number; u: number; v: number; mu: number; mv: number; w: number; h: number }[];

/* ── the names over the roofs ──────────────────────────────────────────── */
export interface Nafn {
  id: number;
  /** the place's foot in the picture, and how far over it the name stands */
  u: number; v: number; l: number;
  /** how far the name is moved along so it stays on the screen */
  o: number;
  /** it would lie over another name from afar, so it waits until the visitor is near, or on the building */
  late: boolean;
}
/* how wide a letter is and how tall a line, in blocks, on the screens each cut is laid out for, and the sky it may reach into */
const LINA: Record<Snid, { letter: number; pad: number; tall: number; sky: number }> = { breid: { letter: 4.4, pad: 6, tall: 10, sky: 2 }, mjo: { letter: 6.2, pad: 9, tall: 14, sky: -20 } };
/** How far over a place's foot its roofs reach in the picture. */
const upp = (p: Stadur & { world: Punktur }): number => Math.max(5, ((p.roof ?? p.world.y) - p.world.y) * UY + 3);
const aBlokkinni = (s: Snid, places: readonly Stadur[]) => places.filter((p): p is Stadur & { world: Punktur } => !!p.world && innan(s, p.world));

/** Where the names stand: each right over the roofs of its place, a step
    higher if another is there already, and kept back if that is not enough. */
export function nofn(s: Snid, places: readonly Stadur[]): Nafn[] {
  const { letter, pad, tall, sky } = LINA[s], g = mal(s), out: Nafn[] = [], put: { a: number; b: number; t: number }[] = [];
  for (const p of [...aBlokkinni(s, places)].sort((a, b) => a.id - b.id)) {
    const foot = varpa(s, p.world), up = upp(p);
    const half = (p.name.length * letter + pad) / 2, mid = Math.min(g.pw - half - 3, Math.max(half + 3, foot.u));
    const clear = (l: number) => put.every(o => mid + half < o.a || mid - half > o.b || Math.abs(foot.v - l - o.t) > tall);
    const lift = [up, up + 7].find(l => foot.v - l > tall + sky && clear(l));
    out.push({ id: p.id, u: +foot.u.toFixed(1), v: +foot.v.toFixed(1), l: +(lift ?? up).toFixed(1), o: +(mid - foot.u).toFixed(1), late: lift === undefined });
    if (lift !== undefined) put.push({ a: mid - half, b: mid + half, t: foot.v - lift });
  }
  return out;
}

/** The place whose buildings a point of the picture is on, if it is on any:
    the nearest one, measured from the line between its foot and its roof. */
export function hittir(s: Snid, places: readonly Stadur[], at: { u: number; v: number }): number | null {
  let best: number | null = null, least = s === 'breid' ? 24 : 20;
  for (const p of aBlokkinni(s, places)) {
    const foot = varpa(s, p.world), top = foot.v - upp(p), v = Math.min(foot.v, Math.max(top, at.v)), d = Math.hypot(at.u - foot.u, at.v - v);
    if (d < least) { least = d; best = places.indexOf(p); }
  }
  return best;
}
