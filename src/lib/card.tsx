// What a link to the site looks like in a chat. Every card is a picture drawn
// for the site already (a room, the town, someone's photo) with a few words
// laid over it: the words by next/og, which reads neither WebP nor AVIF and
// answers in PNG, the pictures and the finished card by sharp, which Next
// brings along. A card leaves as a JPEG of 100 to 200 KB, since a chat drops
// one that is large. Server only.
import { Fragment, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const CARD = { width: 1200, height: 630 };
export const CARD_TYPE = 'image/jpeg';

const SNEID = join(process.cwd(), 'public/sneid');
const lib = async () => (await import('sharp')).default;
const url = (jpeg: Buffer) => `data:image/jpeg;base64,${jpeg.toString('base64')}`;

/** Words over a picture: the game's own letters, white with an edge of `px` all
    round. The renderer draws one shadow of a list, so the edge is the words
    themselves, set in black round the white. */
export function Letters({ children, size, px, style }: { children: string; size: number; px: number; style?: CSSProperties }) {
  const word = (x: number, y: number, color: string) => <div key={`${x},${y}`} style={{ position: x || y ? 'absolute' : 'relative', left: x * px, top: y * px, display: 'flex', whiteSpace: 'nowrap', color }}>{children}</div>;
  return (
    <div style={{ display: 'flex', position: 'relative', fontSize: size, lineHeight: 1.2, ...style }}>
      {[-1, 0, 1].flatMap(x => [-1, 0, 1, 2].filter(y => x || y).map(y => word(x, y, '#17171b')))}
      {word(0, 0, '#fff')}
    </div>
  );
}

/** One of the site's pictures over the whole card, or the part of it that starts `x` of the way across and `y` of the way down what is left over. */
export async function behind(file: string, x = 0.5, y = 0.5): Promise<Buffer> {
  return crop(await readFile(join(SNEID, file)), CARD.width, CARD.height, x, y);
}
/** The part of a picture that fills `width` by `height`; `at` is how large the picture is drawn when it is larger than that. */
export async function crop(bytes: Uint8Array, width: number, height: number, x = 0.5, y = 0.5, at?: { width: number; height: number }): Promise<Buffer> {
  const sharp = await lib(), pic = sharp(bytes).rotate(), { width: w = width, height: h = height } = await pic.metadata();
  const k = Math.max(width / w, height / h), W = Math.max(width, Math.round(at?.width ?? w * k)), H = Math.max(height, Math.round(at?.height ?? h * k));
  return pic.resize(W, H).extract({ left: Math.round((W - width) * x), top: Math.round((H - height) * y), width, height }).flatten({ background: '#17171b' }).jpeg({ quality: 92 }).toBuffer();
}

/* the materials, as wide as one tile of them is drawn on the site */
const TILE = { bladid: ['rum/bladid.webp', 512], skinn: ['rum/skinn.webp', 512], fjol: ['efni/fjol-oak.webp', 768] } as const;
const SHADOW = '0 2px 3px rgba(0,0,0,0.4), 0 10px 18px rgba(0,0,0,0.45)';
async function tiled(kind: keyof typeof TILE, width: number, height: number): Promise<string> {
  const sharp = await lib(), [file, across] = TILE[kind];
  const input = await sharp(await readFile(join(SNEID, file))).resize({ width: across }).toBuffer();
  return url(await sharp({ create: { width: Math.max(width, across), height: Math.max(height, across), channels: 3, background: '#e0c792' } })
    .composite([{ input, tile: true, left: 0, top: 0 }]).jpeg({ quality: 88 }).toBuffer()
    .then(b => sharp(b).extract({ left: 0, top: 0, width, height }).jpeg({ quality: 88 }).toBuffer()));
}

/* Joðletur's letters in eighths of their size, on the grid they are drawn on: six for all but these (src/app/fonts/jodletur.ttf). A letter is sharp at a multiple of eight, so every size on a card is one. */
const EIGHTHS: [string, number][] = [["!',.:;i|·ı’", 2], ['líîï', 3], [' "()I[]t{}°Í“”„', 4], ['-<>fjk–', 5], ['Ð~', 7], ['Ææ', 8]];
const NARROW: Record<string, number> = Object.fromEntries(EIGHTHS.flatMap(([set, n]) => [...set].map(c => [c, n])));
/** How wide words are set at `size`. */
export const wide = (s: string, size: number) => [...s].reduce((n, c) => n + (NARROW[c] ?? 6), 0) * (size / 8);
/** How many lines words take in a column. */
export function lines(s: string, size: number, column: number): number {
  let n = 1, x = 0;
  for (const word of s.split(/\s+/)) {
    const w = wide(word, size), gap = x ? wide(' ', size) : 0;
    if (x && x + gap + w > column) { n++; x = 0; }
    x += (x ? gap : 0) + w;
    if (x > column) { n += Math.ceil(x / column) - 1; x %= column; }
  }
  return n;
}
/** The words, cut at a whole one when they are more than `most` lines. */
export function fit(s: string, size: number, column: number, most: number): string {
  if (lines(s, size, column) <= most) return s;
  const words = s.split(/\s+/);
  while (words.length > 1 && lines(`${words.join(' ')}…`, size, column) > most) words.pop();
  return `${words.join(' ')}…`;
}

/** A sheet of paper, a hide or a board of oak, as tall as what is written on it unless `height` says otherwise. */
export async function sheet(kind: keyof typeof TILE, at: { left: number; top?: number; bottom?: number; width: number; height?: number }, children: ReactNode, o: { pin?: boolean; style?: CSSProperties } = {}): Promise<ReactElement> {
  const tall = at.height ?? 440, src = await tiled(kind, at.width, tall);
  /* the renderer lays a fragment out as a box of its own, in a row */
  const words = isValidElement<{ children: ReactNode }>(children) && children.type === Fragment ? children.props.children : children;
  return (
    <div key={`${at.left}-${at.top}`} style={{ position: 'absolute', ...at, display: 'flex', boxShadow: SHADOW }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: at.width, ...(at.height ? { height: at.height } : {}), overflow: 'hidden', overflowWrap: 'break-word', wordBreak: 'break-word', color: '#35240f', ...o.style }}>
        <img src={src} alt="" width={at.width} height={tall} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, display: 'flex', boxShadow: kind === 'fjol' ? 'inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -3px 0 rgba(60,36,12,0.45)' : 'inset 0 0 34px rgba(120,78,26,0.4)' }} />
        {o.pin && <div style={{ position: 'absolute', left: at.width / 2 - 6, top: 8, width: 12, height: 12, background: '#b8301c', boxShadow: '3px 6px 5px rgba(0,0,0,0.5)', display: 'flex' }} />}
        {words}
      </div>
    </div>
  );
}

/** A print in the frame the photos hang in. The frame is 512 by 384 with a hole of 448 by 320 in it. */
export async function framed(bytes: Uint8Array, at: { left: number; top: number; width: number }): Promise<ReactElement> {
  const sharp = await lib(), k = at.width / 512, height = Math.round(384 * k), rim = Math.floor(31 * k);
  const print = await crop(bytes, at.width - rim * 2, height - rim * 2);
  const frame = await sharp(await readFile(join(SNEID, 'rum/rammi.webp'))).resize(at.width, height).png().toBuffer();
  const src = `data:image/png;base64,${(await sharp(frame).composite([{ input: print, left: rim, top: rim, blend: 'dest-over' }]).png().toBuffer()).toString('base64')}`;
  return <div style={{ position: 'absolute', left: at.left, top: at.top, width: at.width, height, display: 'flex', boxShadow: SHADOW }}><img src={src} alt="" width={at.width} height={height} /></div>;
}

/** Someone's head or whole figure at a whole number of card pixels to one of the skin's. `brown` prints it on a hide, as the wanted posters are. */
export async function figure(bytes: Uint8Array | null, width: number, brown = false): Promise<string | null> {
  if (!bytes) return null;
  try {
    const pic = (await lib())(bytes).resize({ width, kernel: 'nearest' });
    if (brown) pic.recomb([[0.42, 0.42, 0.12], [0.3, 0.36, 0.1], [0.17, 0.2, 0.07]]);
    return `data:image/png;base64,${(await pic.png().toBuffer()).toString('base64')}`;
  } catch { return null; }
}

/** The card: the picture, the words over it, one JPEG. */
export async function card(picture: Buffer, over: ReactElement | (ReactElement | null)[], headers: Record<string, string> = {}): Promise<Response> {
  const font = await readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf'));
  const words = new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur' }}>{over}</div>, { ...CARD, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }] });
  const input = Buffer.from(await words.arrayBuffer());
  const jpeg = await (await lib())(picture).composite([{ input }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': CARD_TYPE, 'Cache-Control': 'public, max-age=0, must-revalidate', ...headers } });
}
