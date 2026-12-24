// The picture at the top of a letter: the place it was written in. A play
// night's letters come from the cave, with the crew who are coming sat round
// the fire, and from the same cave gone dark when the fire is out; a call
// from the board comes from the board's room; and a key or a citizen's letter
// stands before the town, with the reader on the grass. The rooms and the
// town are the site's own pictures (scripts/sneid), the crew stand in them in
// their own skins (figura.ts), and the heading is laid over them in the
// game's letters. Server only.
import type { ReactElement } from 'react';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Letters, behind, card, lines, wide, type Layer } from '@/lib/card';
import { bytesOf } from '@/lib/crew-og';
import { BANNERS, BRAND, type MailKind } from '@/lib/email-copy';
import { ART, fromTown, type Theme } from '@/lib/email-design';
import { figura, stranger, type Light, type Pose, type Skin } from '@/lib/figura';
import { MOON_COLUMNS, MOON_CRATERS } from '@/lib/moon';

const SIZE = { width: ART.width * 2, height: ART.height * 2 };
const { width: W, height: H } = SIZE;
const sharpOf = async () => (await import('sharp')).default;

/** A place to stand or sit in a picture, and how the light falls there. */
interface Spot { x: number; y: number; unit: number; pose: Pose; light: Light; down?: number }
/** Where a heading may run, its size chosen to fit. */
interface Room { left: number; top: number; width: number; most: number; /** no larger than this */ size?: number }

/* ── the light in each place, as it is in the picture ─────────────────── */
const fire = (dx: number, dz: number): Light => ({ at: [dx, 9, dz], size: 9, color: [2.5, 1.3, 0.5], sky: [0.26, 0.2, 0.15], ground: [0.2, 0.13, 0.08], shadow: 0.6 });
const LAMPS: Light = { at: [-60, 120, 90], size: 40, color: [1.5, 1.12, 0.72], sky: [0.42, 0.33, 0.24], ground: [0.22, 0.13, 0.08], shadow: 0.55 };
type Hour = 'dagur' | 'solsetur' | 'nott';
const SKY: Record<Hour, Light> = {
  dagur:    { at: [-420, 460, 320], size: 40, color: [1.5, 1.4, 1.2], sky: [0.42, 0.48, 0.58], ground: [0.2, 0.22, 0.13], shadow: 0 },
  solsetur: { at: [-480, 230, 260], size: 40, color: [1.7, 1.02, 0.56], sky: [0.42, 0.36, 0.4], ground: [0.2, 0.17, 0.11], shadow: 0 },
  nott:     { at: [-380, 420, 300], size: 40, color: [0.34, 0.42, 0.66], sky: [0.13, 0.16, 0.27], ground: [0.09, 0.09, 0.1], shadow: 0 },
};

/* the seats by the fire: a log on each side of it, and two places behind it. Whoever the letter is about first sits on the left. */
const BY_THE_FIRE: Spot[] = [
  { x: 756, y: 486, unit: 5.4, pose: { turn: 58, sit: true, look: -14 }, light: fire(33, 7) },
  { x: 1122, y: 486, unit: 5.4, pose: { turn: -58, sit: true, look: 12 }, light: fire(-34, 7) },
  { x: 838, y: 486, unit: 5, pose: { turn: 26, look: 10 }, light: fire(20, 11) },
  { x: 1024, y: 486, unit: 5, pose: { turn: -28, look: -8 }, light: fire(-18, 11) },
];
const AT_THE_BOARD: Spot = { x: 1138, y: 512, unit: 5.8, pose: { turn: -24, wave: true, look: 8 }, light: LAMPS };
/* on the edge of the ground before the town: one alone waves, more stand about as they do before a ride */
const ON_THE_GRASS = (hour: Hour, n: number): Spot[] => (n < 2
  ? [{ x: 264, y: H - 54, unit: 6, pose: { turn: 26, wave: true, look: -8 } }]
  : [
    { x: 300, y: H - 54, unit: 5.4, pose: { turn: 34, look: 12 } }, { x: 520, y: H - 54, unit: 5.4, pose: { turn: -30, look: -14 } },
    { x: 760, y: H - 54, unit: 5.4, pose: { turn: 26, wave: true, look: -8 } }, { x: 990, y: H - 54, unit: 5.4, pose: { turn: -38, look: 6 } },
  ]).map(s => ({ ...s, light: SKY[hour], down: 5 }));

interface Place { picture: string; heading: Room; spots: Spot[]; /** a room has a beam over it, which bears the letter's name as it does on the site */ beam: boolean; hour?: Hour }

/** The light over the town: a citizen's letter comes by day, the others at sunset, and by night whatever is written on the boards. */
const hourOf = (kind: MailKind, theme: Theme): Hour => (theme === 'campfire' ? 'nott' : kind === 'welcome' ? 'dagur' : 'solsetur');

/** Where a letter is from, with room for as many as it is about. */
export function placeOf(kind: MailKind, theme: Theme, crew: number): Place {
  if (kind === 'mention') return { picture: 'rum/taflan-b2.avif', heading: { left: 292, top: 118, width: 768, most: 3 }, spots: [AT_THE_BOARD], beam: true };
  if (kind === 'out') return { picture: 'bref/slokkt.avif', heading: { left: 60, top: 124, width: 1240, most: 2 }, spots: [], beam: true };
  if (fromTown(kind)) { const hour = hourOf(kind, theme); return { picture: `bref/baer-${hour}.avif`, heading: { left: 404, top: 84, width: 760, most: 2, ...(crew > 1 ? { size: 64 } : {}) }, spots: ON_THE_GRASS(hour, crew), beam: false, hour }; }
  return { picture: 'rum/kvold-b2.avif', heading: { left: 60, top: 118, width: 1240, most: 2 }, spots: BY_THE_FIRE, beam: true };
}

/** The largest the heading can be in its room; every size is a whole number of the drawn pixels. */
export function headingSize(text: string, room: Room): number {
  return [96, 80, 64, 56, 48].find(s => s <= (room.size ?? 96) && lines(text, s, room.width) <= Math.min(room.most, s >= 80 ? 2 : room.most) && text.split(/\s+/).every(w => wide(w, s) <= room.width)) ?? 40;
}
/** The heading's lines, shared evenly, so no word is left alone on the last. */
export function headingLines(text: string, size: number, width: number): string[] {
  const words = text.split(/\s+/), n = lines(text, size, width), set = (column: number) => {
    const out: string[] = [];
    for (const w of words) { const last = out[out.length - 1]; if (last !== undefined && wide(`${last} ${w}`, size) <= column) out[out.length - 1] = `${last} ${w}`; else out.push(w); }
    return out;
  };
  for (let c = Math.ceil(wide(text, size) / n); c < width; c += size / 4) { const l = set(c); if (l.length <= n) return l; }
  return set(width);
}

/* ── the crew ─────────────────────────────────────────────────────────── */
const skinUrls = (name: string) => [`https://minotar.net/skin/${name}`, `https://mc-heads.net/skin/${name}`];

/** Their skin's sheet, from either skin service; null when neither answers with one. */
async function skinOf(name: string): Promise<Skin | null> {
  for (const url of skinUrls(name)) {
    const bytes = await bytesOf(url); if (!bytes) continue;
    try {
      const { data, info } = await (await sharpOf())(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width === 64 && (info.height === 64 || info.height === 32)) return { data, width: 64, height: info.height };
    } catch { /* the next one, or none */ }
  }
  return null;
}

async function stand(spot: Spot, skin: Skin): Promise<Layer & { top: number }> {
  const f = figura(skin, spot.pose, spot.light, spot.unit, spot.down ?? 13);
  return { input: await (await sharpOf())(f.data, { raw: { width: f.width, height: f.height, channels: 4 } }).png().toBuffer(), left: Math.round(spot.x - f.x), top: Math.round(spot.y - f.y), width: f.width, height: f.height };
}
/** The name the game floats over a head. */
function Name({ children, spot, size }: { children: string; spot: Spot; size: number }) {
  const w = Math.ceil(wide(children, size)) + 20, h = size + 10, tall = (spot.pose.sit ? 20 : 32) * spot.unit * 0.98 + (spot.pose.wave ? 34 : 0);
  return <div style={{ position: 'absolute', left: Math.round(spot.x - w / 2), top: Math.round(spot.y - tall - 12 - h), width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)', color: '#fff', fontSize: size, lineHeight: 1 }}>{children}</div>;
}

/* ── the moon and the smoke ───────────────────────────────────────────── */
/** The game's square moon in tonight's phase (src/lib/moon.ts), `c` pixels to one of its own. */
function Moon({ phase, x, y, c }: { phase: number; x: number; y: number; c: number }) {
  const columns = MOON_COLUMNS[phase] ?? MOON_COLUMNS[4], lit = (cx: number, cy: number) => (columns[cx - 1] ?? []).some(([a, b]) => cy >= a && cy <= b), at = (cx: number, cy: number, w: number, h: number, fill: string) => <rect key={`${cx}.${cy}.${fill}`} x={cx * c} y={cy * c} width={w * c} height={h * c} fill={fill} />;
  return (
    <svg width={12 * c} height={12 * c} viewBox={`0 0 ${12 * c} ${12 * c}`} shapeRendering="crispEdges" style={{ position: 'absolute', left: x, top: y }}>
      {phase > 0 && <rect x={0} y={0} width={12 * c} height={12 * c} fill="#dfe6ff" opacity={0.1} />}
      {at(1, 1, 10, 10, '#16203f')}
      {columns.flatMap((runs, i) => runs.map(([a, b]) => at(i + 1, a, 1, b - a + 1, '#eef0f2')))}
      {MOON_CRATERS.filter(([cx, cy, w, h]) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (!lit(cx + i, cy + j)) return false; return true; }).map(([cx, cy, w, h]) => at(cx, cy, w, h, '#c3cad6'))}
    </svg>
  );
}
/* what still rises off the logs: the game's smoke, a few squares that thin out as they go up */
const SMOKE: [number, number, number][] = [[928, 440, 0.42], [944, 398, 0.36], [922, 350, 0.28], [938, 300, 0.2], [958, 246, 0.12], [946, 196, 0.07]];
const Smoke = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" style={{ position: 'absolute', left: 0, top: 0 }}>
    {SMOKE.flatMap(([x, y, a], i) => [[1, 0, 2, 1], [0, 1, 4, 2], [1, 3, 2, 1]].map(([cx, cy, w, h]) => <rect key={`${i}.${cy}`} x={x + cx * 7} y={y + cy * 7} width={w * 7} height={h * 7} fill="#9aa0a8" opacity={a} />))}
  </svg>
);

/** A letter's picture. Without a heading it says the letter's title instead. `known` is false when someone's skin did not come. */
export async function scene({ kind, theme, heading, names, moon }: { kind: MailKind; theme: Theme; heading: string | null; names: string[]; moon: number }, headers: (known: boolean) => Record<string, string>): Promise<Response> {
  const place = placeOf(kind, theme, names.length), { tag, title } = BANNERS[kind], who = names.slice(0, place.spots.length);
  const skins = await Promise.all(who.map(skinOf)), layers: Layer[] = [];
  /* the furthest off first, so whoever sits in front covers whoever stands behind */
  const order = who.map((_, i) => i).sort((a, b) => place.spots[a].unit - place.spots[b].unit);
  for (const i of order) layers.push(await stand(place.spots[i], skins[i] ?? stranger()));
  if (!place.beam) {
    const turf = await (await sharpOf())(await readFile(join(process.cwd(), 'public/sneid/bref/brun.webp'))).modulate({ nott: { brightness: 0.42, saturation: 0.7 }, solsetur: { brightness: 0.86, saturation: 0.95 }, dagur: {} }[place.hour!]).png().toBuffer();
    layers.push({ input: turf, left: -40, top: H - 134, width: 1440, height: 160 });
  }
  const text = heading ?? title, size = headingSize(text, place.heading), name = heading ? title : tag, over: (ReactElement | null)[] = [
    kind === 'out' ? <Smoke key="s" /> : null,
    place.hour === 'nott' ? <Moon key="m" phase={moon} x={1196} y={36} c={8} /> : null,
    ...(place.beam ? [
      <div key="t" style={{ position: 'absolute', left: 60, top: 22, display: 'flex' }}><Letters size={40} px={3}>{name}</Letters></div>,
      <div key="b" style={{ position: 'absolute', right: 60, top: 26, display: 'flex' }}><Letters size={32} px={3}>{BRAND}</Letters></div>,
    ] : [<div key="t" style={{ position: 'absolute', left: place.heading.left, top: 32, display: 'flex' }}><Letters size={32} px={3}>{`${BRAND} · ${name}`}</Letters></div>]),
    <div key="h" style={{ position: 'absolute', left: place.heading.left, top: place.heading.top, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      {headingLines(text, size, place.heading.width).map(l => <Letters key={l} size={size} px={size >= 64 ? 5 : 4} style={{ lineHeight: 1.12 }}>{l}</Letters>)}
    </div>,
    ...who.map((n, i) => <Name key={n} spot={place.spots[i]} size={place.beam && who.length > 1 ? 24 : 32}>{n}</Name>),
  ];
  return card(await behind(place.picture, 0.5, 0.5, SIZE), over, headers(skins.every(Boolean)), { size: SIZE, layers });
}
