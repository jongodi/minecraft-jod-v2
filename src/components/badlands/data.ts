import posterFile from '@/lib/map-poster.json';
import { NB, formatNumber, plural } from '@/lib/format';
export const SERVER_IP = 'play.jodcraft.world';
/* The name as it is written: every page's title ends in it, the manifest,
   the footer's credit and the link previews carry it. The mark and the hero
   keep the wordmark, JOÐ, which is also the word the players say. */
export const SITE_NAME = 'JOÐcraft';
/* The title: what the block has built into its west side (scripts/sneid/stafir.py),
   and what the front page is called in a tab and in a link. */
export const HEITI = 'Heimur JOÐ síðan sumarið 2024';
/* The day the world was born (its first day in the summer of 2024, as the
   hero says): the splash and the board mark its birthday. Set it to the real
   date, as the game's own files give it, before the first birthday is kept;
   null keeps the birthday off. */
export const WORLD_BORN: string | null = null;
export const TITLE_TEMPLATE = `%s · ${SITE_NAME}`;

export const CREW = [
  'stebbias', 'AmmaGaur', 'joenana', 'ingunnbirta',
  'Gamla123', 'fafnir1994', 'IMlonely', 'eikibleiki',
] as const;

/* Heads are asked for at four times their CSS size so the 8 by 8 face stays
   sharp on any screen. Minotar first: mc-heads keeps a separate cache per
   size, and a changed skin sat as the old one there for days at the sizes the
   page uses while the small sizes had already moved on. */
export const headUrl = (name: string, size = 512) => `https://minotar.net/helm/${name}/${size}`;
export const headFallback = (name: string, size = 512) => `https://mc-heads.net/head/${name}/${size}`;
/* The whole skin, front on, for the profile page. `size` is the width; the picture is twice as tall. */
export const bodyUrl = (name: string, size = 256) => `https://minotar.net/armor/body/${name}/${size}.png`;
export const bodyFallback = (name: string, size = 256) => `https://mc-heads.net/body/${name}/${size}`;

/** A plain click: one with a modifier keeps the link's own meaning (a new tab, a new window), so the doors open in place only on this. */
export const plainClick = (e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/* The view the 3D map opens on, in BlueMap's own link format:
   map:x:y:z:distance:rotation:angle:tilt:ortho:mode. To change it, open the map
   full screen, frame the view you want and copy everything after the # in the
   address bar. Passing it in the link beats webapp.conf's start-location, which
   has to survive the server, the sync and whatever the viewer remembered. */
export const MAP_START_VIEW = 'world:-6890:57:-8919:65:2.03:1.08:0:0:perspective';
/* Where the visitor comes out of the portal: on the grass of Höfðasetur's
   courtyard, a step in front of the portal that stands there, at the height of
   the eye, by the cut of the block the screen has (rum.ts). The height is three
   blocks over the ground, less the further the camera is from what it looks at
   (public/bluemap-jod/jod.js reads it back). */
export const GATT_URL = {
  breid: '/bluemap/index.html#world:-6799.91:64.35:-9036.19:5:-1.67:1.5697:0:0:perspective',
  /* a screen on its end sees a third as much across, so it looks along the path and up the tower */
  mjo: '/bluemap/index.html#world:-6800.87:64.22:-9033.63:6:-2.25:1.5357:0:0:perspective',
} as const;
/** The map looking at one block from close by, at the start view's angle: where a
    Myndavél photo was taken. /heimskort keeps the part after # through its redirect. */
export const mapAt = (x: number, y: number, z: number) => `/heimskort#world:${x}:${y}:${z}:40:2.03:1.08:0:0:perspective`;

/* The still the world opens as: one screenshot of the start view, taken by
   `npm run map:poster`. The viewer itself only loads when someone asks for it. */
/* The map's still, by the version map:poster wrote: the image optimiser keeps
   an address's images for a year, so a new still needs a new address. */
export const MAP_POSTER = `/map-poster.webp?v=${posterFile.version}`;
export interface Plate { id: string; src: string; title: string; sub: string }

/* Used until /api/gallery answers, and if it never does. */
export const PLATES: Plate[] = [
  { id: '1',  src: '/screenshots/the-castle.webp',     title: 'Kastali Goða',   sub: 'Fjarlæg lönd'                   },
  { id: '2',  src: '/screenshots/spawn-hill.webp',     title: 'Joðbær',         sub: 'Gamla byggðin, upphafsstaður'   },
  { id: '3',  src: '/screenshots/cherry-estate.webp',  title: 'Bleika setrið',  sub: 'Gamla byggðin'                  },
  { id: '4',  src: '/screenshots/j-club.webp',         title: 'J-klúbburinn',   sub: 'Leynilegur klúbbur neðanjarðar' },
  { id: '5',  src: '/screenshots/mushroom-isle.webp',  title: 'Sveppaeyja',     sub: 'Sveppaparadís'                  },
  { id: '6',  src: '/screenshots/the-hall.webp',       title: 'Seyðaturninn',   sub: 'Nýja byggðin'                   },
  { id: '7',  src: '/screenshots/waterfront.webp',     title: 'Feneyjar',       sub: 'Nýja byggðin, við ströndina'    },
  { id: '8',  src: '/screenshots/the-tavern.webp',     title: 'Ráðhúsið',       sub: 'Nýja byggðin'                   },
  { id: '9',  src: '/screenshots/the-village.webp',    title: 'Þorpið',         sub: 'Nýja byggðin, aðalgatan'        },
  { id: '10', src: '/screenshots/balloon-island.webp', title: 'Blöðruparadís',  sub: 'Nýja byggðin, úr lofti'         },
  { id: '11', src: '/screenshots/night-sky.webp',      title: 'Nýibær',         sub: 'Nýja byggðin að nóttu'          },
];

/* Older versions of the admin panel stored every caption in caps. Text typed
   since then keeps the casing the admin chose; only shouting gets calmed down. */
function isShouting(s: string): boolean {
  return s.length > 3 && s === s.toLocaleUpperCase('is-IS') && s !== s.toLocaleLowerCase('is-IS');
}
export function titleCase(s: string): string {
  const t = isShouting(s) ? s.toLocaleLowerCase('is-IS') : s;
  return t.charAt(0).toLocaleUpperCase('is-IS') + t.slice(1);
}
export function sentenceCase(s: string): string {
  const t = (isShouting(s) ? s.toLocaleLowerCase('is-IS') : s).replace(/\s*·\s*/g, ', ');
  return t.charAt(0).toLocaleUpperCase('is-IS') + t.slice(1);
}
/* For labels on the map: as typed, or lowercase if it was stored in caps. */
export function handCase(s: string): string {
  return isShouting(s) ? s.toLocaleLowerCase('is-IS') : s;
}

/* every figure the board posts is written out in Icelandic (src/lib/format.ts), never left to the browser's locale data */
const num = (v: number) => formatNumber(v);
const km  = (cm: number) => `${formatNumber(cm / 100000, { max: 1, min: 1 })}${NB}km`;
/* a stretch of game time, from ticks: days and hours, whole hours under a day, minutes under an hour */
const span = (ticks: number) => {
  const h = Math.floor(ticks / 72000);
  if (h >= 24) return `${Math.floor(h / 24)}${NB}d. ${h % 24}${NB}klst.`;
  if (h > 0) return `${h}${NB}klst.`;
  return `${Math.floor(ticks / 1200)}${NB}mín.`;
};

const ms = (v: number) => `${num(v)}${NB}ms`;

/* The hard heads. Every category is a record of the game's, and whoever
   holds it hangs on the wall as a head on a plaque, under a nickname.
   `low` marks the one where less is more: the quickest shot at the range.
   Every nickname longer than ten letters carries a soft hyphen at the join
   of its compound, so a member's sign on a 320 px phone and a phone's
   two-column stat list break it there instead of overflowing: ten letters
   are as many as such a sign holds on one line. */
export const STAT_TABS = [
  { id: 'playTimeHours',  nick: 'Innipúkinn',     label: 'Spilatími',                  unit: (v: number) => `${num(v)}${NB}klst.` },
  { id: 'mobKills',       nick: 'Slátrarinn',     label: 'Verur felldar',              unit: num },
  { id: 'deaths',         nick: 'Draugurinn',     label: 'Dauðsföll',                  unit: num },
  { id: 'timeSinceDeath', nick: 'Ódauðlegi',      label: 'Lifað samfleytt', unit: span },
  { id: 'timeSinceRest',  nick: 'Vöku\u00ADstaurinn',   label: 'Vakað samfleytt', unit: span },
  { id: 'travelCm',       nick: 'Flakkarinn',     label: 'Vegalengd á eigin fótum', unit: km },
  { id: 'damageRatio',    nick: 'Boxpúðinn',      label: 'Skaði tekinn á móti veittum', unit: (v: number) => `${formatNumber(v, { max: 1, min: 1 })}×` },
  { id: 'raidWins',       nick: 'Járn\u00ADþjarkinn', label: 'Árásir hraktar',             unit: num },
  { id: 'recordsPlayed',  nick: 'Plötu\u00ADsnúðurinn', label: 'Plötur spilaðar',            unit: num },
  { id: 'firsts',         nick: 'Braut\u00ADryðjandinn', label: 'Afrek unnin fyrst allra',    unit: (v: number) => `${num(v)}${NB}afrek` },
  { id: 'bounties',       nick: 'Hjálparinn', label: 'Óskir uppfylltar fyrir verðlaun', unit: (v: number) => `${num(v)}${NB}${plural(v, 'ósk', 'óskir')}` },
  { id: 'drawMs',         nick: 'Beina\u00ADgrindin', label: 'Hraðasta skotið í mark', unit: ms, low: true },
  { id: 'noShows',        nick: 'Svikarinn',      label: 'Sagðist mæta en kom ekki',  unit: (v: number) => `${num(v)}${NB}kvöld` },
  { id: 'attended',       nick: 'Fasta­gesturinn', label: 'Mætti á flest spilakvöld',  unit: (v: number) => `${num(v)}${NB}kvöld` },
] as const;
export const isLowerBetter = (id: StatKey) => STAT_TABS.some(t => t.id === id && 'low' in t && t.low);
export type StatKey = typeof STAT_TABS[number]['id'];
