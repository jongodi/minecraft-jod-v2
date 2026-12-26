/* The block the front page stands on: a real piece of the world, cut out down
   to bedrock, with the site's rooms dug into its side. This is what the page
   knows about it: which rooms there are, what an address opens, where a point
   of the world lies in the picture, and which light an hour is in. */
import type { MapConfig } from '@/lib/map-types';
import type { PlacePrints } from '@/lib/crew-places';
import { handCase, sentenceCase, titleCase, type Plate } from '@/components/badlands/data';
import type { Gatt } from '@/effects/gegnum';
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
  { id: 'eftirlyst', name: 'Harðhausar', icon: 51, at: [1, 0] },
  { id: 'kvold',     name: 'Spilakvöld', icon: 31, at: [2, 0] },
  { id: 'hillan',    name: 'Á hillunni', icon: 30, at: [0, 1] },
  { id: 'myndir',    name: 'Myndir',     icon: 7,  at: [1, 1] },
  { id: 'einvigi',   name: 'Taka mið',   icon: 34, at: [2, 1] },
];
/** The board has one place: its door on the block, its key and its old hash
    (`#taflan`) all lead to its page, and there is no room to stand in. */
export const SIDA: Partial<Record<RumId, string>> = { taflan: '/taflan' };
export const isRumId = (s: string): s is RumId => RUM.some(r => r.id === s);
export const rum = (id: RumId): Rum => RUM.find(r => r.id === id)!;

/** What a hash opens. `#hopur` is from before the rooms: it was the crew's
    room, which held both the nights and the crew's records, so on a night's own
    address it is the night and everywhere else the hard heads, which `/crew`
    opens too. `#heimur` is the world itself, which nothing has to be opened for. */
export function opensAt(hash: string, pathname: string): OpnId | null {
  const h = hash.replace(/^#/, '');
  if (!h) return /^\/kvold(\/|$)/.test(pathname) ? 'kvold' : /^\/crew\/?$/.test(pathname) ? 'eftirlyst' : null;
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

/** What an entry in the history was put there for: a room gone into, or a place looked at. */
export interface Spor { jodRoom?: boolean; jodPlace?: boolean }
export type Skref = { act: 'kyrrt' } | { act: 'back' } | { act: 'push' | 'replace'; url: string; mark: Spor };
/** How the address follows the visitor. A visit underground is one entry in
    the history, however many rooms are looked into, and so is a look at the
    places, so Back always leads up: out of a room to where it was gone into
    from, and from a place to the whole world. `to` is a room, a place, or
    null for the way up. */
export function skref(now: { pathname: string; search: string; hash: string; state: Spor | null }, to: { room: OpnId } | { place: number } | null): Skref {
  const inRoom = opensAt(now.hash, now.pathname) !== null, atPlace = namedIn(now.pathname, now.search) !== null;
  const { jodRoom, jodPlace } = now.state ?? {};
  if (to && 'room' in to) {
    const url = `#${to.room}`;
    if (now.hash === url) return { act: 'kyrrt' };
    return inRoom ? { act: 'replace', url, mark: { jodRoom, jodPlace } } : { act: 'push', url, mark: { jodRoom: true } };
  }
  if (to) {
    const url = `/stadur/${to.place}`;
    if (inRoom) return { act: 'replace', url, mark: { jodPlace: !!jodRoom && !atPlace } };
    return atPlace ? { act: 'replace', url, mark: { jodPlace } } : { act: 'push', url, mark: { jodPlace: true } };
  }
  if (inRoom) return jodRoom ? { act: 'back' } : { act: 'replace', url: atPlace ? now.pathname + now.search : '/', mark: {} };
  if (atPlace) return jodPlace ? { act: 'back' } : { act: 'replace', url: '/', mark: {} };
  return { act: 'kyrrt' };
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
/** What a room's picture is of: the room, or the cave with its fire out, which is what it is when no play night is ahead. */
export type Utlit = RumId | 'slokkt';
/** The picture of a room this screen will stand in, the one herbergi.css picks, so it can be fetched on the way there. */
export function rumMynd(id: Utlit): string {
  const dense = window.devicePixelRatio > 1, tall = window.matchMedia('(max-aspect-ratio: 7 / 10)').matches;
  return `/sneid/rum/${id}-${tall ? (dense ? 'h2' : 'h1') : dense || window.innerHeight >= 1100 ? 'b2' : 'b1'}.avif${TEIKNING}`;
}
type Thrir = readonly number[];
/** What the lava on the block's west face is drawn from (src/effects/hraun.ts). */
export interface HraunGogn {
  /** how many points of lava across and down, and where the corners of that piece of the face fall in the picture */
  w: number; h: number; q: number[];
  /** the part of the picture the lava is seen in: its upper left corner, width and height */
  m: number[];
  /** where it runs: from and to across, from and to down */
  foss: number[][];
  /** its colours from the coolest to the hottest, for each of the three lights */
  litir: string[];
}
interface Mal {
  x: number; z: number; w: number; d: number; ex: number; pw: number; ph: number; widths: number[]; fall: number; rooms: Record<string, number[]>; tiles: number[];
  /** where the camera stands in the world, the way it looks, its right and its up, and how long its lens is (scripts/sneid/myndavel.py) */
  cam: { e: Thrir; f: Thrir; r: Thrir; u: Thrir; k: number };
  /** the portal's own opening, its corners as a room's, and the piece of the picture round it that is drawn sharper (scripts/sneid/gatt.py) */
  gatt: { op: number[]; naer: number[] };
  hraun: HraunGogn;
}
export const mal = (s: Snid): Mal => geo[s];

export interface Punktur { x: number; y: number; z: number }
/** Where a point of the world falls in a cut's picture, in the picture's own
    units from its upper left corner, and how many of them a block is there. */
export function varpa(s: Snid, p: Punktur): { u: number; v: number; b: number } {
  const { cam, pw, ph } = mal(s), x = p.x - cam.e[0], y = p.y - cam.e[1], z = p.z - cam.e[2];
  const along = (a: Thrir) => a[0] * x + a[1] * y + a[2] * z, b = cam.k / along(cam.f);
  return { u: pw / 2 + along(cam.r) * b, v: ph / 2 - along(cam.u) * b, b };
}
/** Whether a point stands on the cut's own ground. West of it is a strip of air where only the balloons hang. */
export function innan(s: Snid, p: { x: number; z: number }): boolean {
  const g = mal(s), x = p.x - g.x, z = p.z - g.z;
  return x >= g.ex && x < g.w && z >= 0 && z < g.d;
}

type Horn = { u: number; v: number };
/** Four corners in the picture: lower left, lower right, upper right, upper left. */
export type Flotur = readonly [Horn, Horn, Horn, Horn];
const flotur = (n: readonly number[]): Flotur => [0, 2, 4, 6].map(i => ({ u: n[i], v: n[i + 1] })) as unknown as Flotur;
/** A room's mouth, and its door: the mouth with the board its name is on. */
export function op(s: Snid, id: RumId | 'gatt'): { mouth: Flotur; door: Flotur } {
  const n = mal(s).rooms[id];
  return { mouth: flotur(n), door: flotur(n.length > 8 ? n.slice(8) : n) };
}
/** The portal, as the way through it is reckoned (src/effects/gegnum.ts): in parts of the picture. */
export function gattin(s: Snid): Gatt {
  const { pw, ph, gatt } = mal(s), [u, v, w, h] = gatt.naer;
  return { op: flotur(gatt.op).map(c => ({ u: c.u / pw, v: c.v / ph })), naer: { u: u / pw, v: v / ph, w: w / pw, h: h / ph } };
}
/** The square of the picture four corners stand in. */
export function kassi(f: Flotur): { u: number; v: number; w: number; h: number } {
  const u = Math.min(...f.map(c => c.u)), v = Math.min(...f.map(c => c.v));
  return { u, v, w: Math.max(...f.map(c => c.u)) - u, h: Math.max(...f.map(c => c.v)) - v };
}
/** The middle of four corners. */
export const midja = (f: Flotur): Horn => ({ u: f.reduce((n, c) => n + c.u, 0) / 4, v: f.reduce((n, c) => n + c.v, 0) / 4 });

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
/* What the sky and its clouds come to in each light, taken together: what is
   behind the block before its picture has come. */
const HIMNAR: Record<Ljos, readonly [number, number, number]> = { dagur: [166, 188, 214], solsetur: [176, 146, 164], nott: [14, 22, 54] };
function litur(t: number): [number, number, number] {
  const { solsetur, nott } = birta(t);
  return [0, 1, 2].map(i => { const c = HIMNAR.dagur[i] + (HIMNAR.solsetur[i] - HIMNAR.dagur[i]) * solsetur; return Math.round(c + (HIMNAR.nott[i] - c) * nott); }) as [number, number, number];
}
export const himinn = (t: number): string => `rgb(${litur(t).join(' ')})`;
/** Whether it is the moon that is up. */
export const dimmt = (t: number): boolean => birta(t).nott > 0.5;
/** The one light that is most of what is seen at an hour, for what is drawn in a single one. */
export function ljosNu(t: number): Ljos {
  const { solsetur, nott } = birta(t);
  return nott > 0.5 ? 'nott' : solsetur > 0.5 ? 'solsetur' : 'dagur';
}
/** An hour when there is nothing but that light. */
export const HREIN: Record<Ljos, number> = { dagur: 12, solsetur: 18.5, nott: 0 };
/** The same, as a script for the page to run while it is read: it sets the
    light on the element it stands in, and asks at once for the town in that
    light (umgjord.css), which the page would else find when its stylesheets
    have come. A test holds the two together. */
export const LJOS_STRAX = "(function(e,d,p){var w=innerWidth,q=devicePixelRatio,t=d.getUTCHours()+d.getUTCMinutes()/60,l=e.dataset.ljos=t<6.25||t>20?'nott':t<8.25||t>17?'solsetur':'dagur';p.rel='preload';p.as='image';p.fetchPriority='high';p.href='/sneid/utsyni/'+l+'-'+(w<=480?q>2?'h2':'h':w<=700?'h2':q>1?w<=1280?'b2':w<=1920?'b3':'b4':w<=1440?'b1':w<=2560?'b2':'b3')+'.avif';document.head.appendChild(p)})(document.currentScript.parentElement,new Date,document.createElement('link'))";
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
const upp = (s: Snid, p: Stadur & { world: Punktur }): number => Math.max(5, varpa(s, p.world).v - varpa(s, { ...p.world, y: p.roof ?? p.world.y }).v + 3);
const aBlokkinni = (s: Snid, places: readonly Stadur[]) => places.filter((p): p is Stadur & { world: Punktur } => !!p.world && innan(s, p.world));

/** What a label covers of the picture: from side to side, its foot, and how tall it is. */
interface Reitur { a: number; b: number; t: number; h: number }
const laust = (put: readonly Reitur[], r: Reitur): boolean => put.every(o => r.b < o.a || r.a > o.b || r.t - r.h > o.t || r.t < o.t - o.h);
const breidd = (s: Snid, name: string, u: number, least = 0) => {
  const { letter, pad } = LINA[s], half = Math.max(name.length * letter + pad, least) / 2, mid = Math.min(mal(s).pw - half - 3, Math.max(half + 3, u));
  return { a: mid - half, b: mid + half, o: +(mid - u).toFixed(1) };
};
/* a head with its frame, in blocks, on the screens each cut is laid out for */
const HAUS: Record<Snid, number> = { breid: 13, mjo: 18 };
/** Those who are in the game and stand on the block: one, or a few so close that they have one label from afar. */
export interface Inni { names: string[]; says: string; u: number; v: number; o: number; reitur: Reitur }
/** Where those who are in stand in the picture, whoever is nearest first: the
    head at their feet and the name over it. Those whose labels would lie over
    each other stand together, until the visitor is near and sees them each on
    their own (`saman` false). */
export function inni(s: Snid, players: readonly (Punktur & { name: string })[], saman = true): Inni[] {
  const h = HAUS[s] + LINA[s].tall;
  const midi = (names: string[], u: number, v: number): Inni => {
    /* two names are half the width of a phone, and would reach those who stand well off */
    const says = names.length > (s === 'breid' ? 2 : 1) ? `${names.length} saman` : names.join(' og ');
    const { a, b, o } = breidd(s, says, u, names.length * HAUS[s]);
    return { names, says, u: +u.toFixed(1), v: +v.toFixed(1), o, reitur: { a, b, t: v, h } };
  };
  const out = players.filter(p => innan(s, p)).map(p => ({ name: p.name, ...varpa(s, p) }))
    .sort((x, y) => y.v - x.v || x.name.localeCompare(y.name)).map(p => midi([p.name], p.u, p.v));
  /* a label grows as another joins it, so it is asked again until none are left */
  for (let i = 0; saman && i < out.length; i++) {
    const j = out.findIndex((o, k) => k > i && !laust([out[i].reitur], o.reitur));
    if (j < 0) continue;
    const [far] = out.splice(j, 1), near = out[i];
    out[i] = midi([...near.names, ...far.names], near.u, near.v);
    i = -1;
  }
  return out;
}

/** Where the names stand: each right over the roofs of its place, a step
    higher if another is there already, and kept back if that is not enough.
    Those who are in the game come before the houses (`taken`). */
export function nofn(s: Snid, places: readonly Stadur[], taken: readonly Reitur[] = []): Nafn[] {
  const { tall, sky } = LINA[s], out: Nafn[] = [], put: Reitur[] = [...taken];
  for (const p of [...aBlokkinni(s, places)].sort((a, b) => a.id - b.id)) {
    const foot = varpa(s, p.world), up = upp(s, p);
    const { a, b, o } = breidd(s, p.name, foot.u);
    const lift = [up, up + 7].find(l => foot.v - l > tall + sky && laust(put, { a, b, t: foot.v - l, h: tall }));
    out.push({ id: p.id, u: +foot.u.toFixed(1), v: +foot.v.toFixed(1), l: +(lift ?? up).toFixed(1), o, late: lift === undefined });
    if (lift !== undefined) put.push({ a, b, t: foot.v - lift, h: tall });
  }
  return out;
}

/** The place whose buildings a point of the picture is on, if it is on any:
    the nearest one, measured from the line between its foot and its roof. */
export function hittir(s: Snid, places: readonly Stadur[], at: { u: number; v: number }): number | null {
  let best: number | null = null, least = s === 'breid' ? 24 : 20;
  for (const p of aBlokkinni(s, places)) {
    const foot = varpa(s, p.world), top = foot.v - upp(s, p), v = Math.min(foot.v, Math.max(top, at.v)), d = Math.hypot(at.u - foot.u, at.v - v);
    if (d < least) { least = d; best = places.indexOf(p); }
  }
  return best;
}
