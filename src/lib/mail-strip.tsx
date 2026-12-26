// A strip of a letter drawn: the rock, what hangs on it with its shadow, and
// every word in Joðletur, laid out to the pixel by src/lib/mail-sheet.ts. The
// rock and the grain of the paper and the wood start where the strip above
// left off, so the strips lie under each other as one picture. Server only.
import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LOOKS, PALE, STRIP, BAR, THEMES } from '@/lib/email-design';
import { FORMS, LINES, iconFile, signSize, verseOf, type Drawing, type Ink } from '@/lib/mail-sheet';
import { signpost } from '@/lib/mail-sign';

const EMAIL = join(process.cwd(), 'public/email');
const sharpOf = async () => (await import('sharp')).default;

/* ── the materials ────────────────────────────────────────────────────── */
interface Tile { data: Buffer; width: number; height: number }
const tiles = new Map<string, Promise<Tile>>();
/** A material as raw pixels, at the scale the strip is drawn at. Kept, since every strip of every letter is on the same few. */
function tile(file: string, scale: number): Promise<Tile> {
  const key = `${file}@${scale}`;
  let t = tiles.get(key);
  if (!t) {
    t = (async () => {
      const sharp = await sharpOf(), input = await readFile(join(EMAIL, `${file}.jpg`)), { width = 0, height = 0 } = await sharp(input).metadata();
      const { data, info } = await sharp(input).resize(width * scale, height * scale, { kernel: 'cubic' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height };
    })();
    t.catch(() => tiles.delete(key));
    tiles.set(key, t);
  }
  return t;
}
/** Lays a material over part of the canvas, starting `ox` and `oy` into its tile. */
function lay(canvas: Buffer, W: number, H: number, t: Tile, x0: number, x1: number, y0: number, y1: number, ox: number, oy: number) {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    const row = (((y - y0 + oy) % t.height) + t.height) % t.height * t.width;
    for (let x = x0; x < x1;) {
      const from = (((x - x0 + ox) % t.width) + t.width) % t.width, n = Math.min(x1 - x, t.width - from);
      t.data.copy(canvas, (y * W + x) * 3, (row + from) * 3, (row + from + n) * 3);
      x += n;
    }
  }
}
/* how much of a soft edge has been passed at x: the bell curve summed up to there */
const passed = (x: number) => { const k = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), z = Math.exp(-x * x / 2), e = 1 - ((((1.061405429 * k - 1.453152027) * k + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k * z; return x < 0 ? (1 - e) / 2 : (1 + e) / 2; };
/** Casts the shadow of a sheet on what is round it, `down` pixels below it. A straight edge's shadow is known without blurring anything, which took seconds on a long letter. */
function cast(canvas: Buffer, W: number, H: number, [x0, y0, x1, y1]: [number, number, number, number], down: number, soft: number, dark: number) {
  const across = Array.from({ length: W }, (_, x) => passed((x + 0.5 - x0) / soft) - passed((x + 0.5 - x1) / soft)), reach = soft * 3;
  for (let y = Math.max(0, Math.floor(y0 + down - reach)); y < Math.min(H, Math.ceil(y1 + down + reach)); y++) {
    const a = dark * (passed((y + 0.5 - y0 - down) / soft) - passed((y + 0.5 - y1 - down) / soft)), under = y >= y0 && y < y1;
    if (a < 0.004) continue;
    for (let x = 0; x < W; x++) {
      /* nothing is seen of it behind the sheet itself */
      if (under && x === x0) x = x1;
      if (x >= W) break;
      const k = 1 - a * across[x], i = (y * W + x) * 3;
      canvas[i] *= k; canvas[i + 1] *= k; canvas[i + 2] *= k;
    }
  }
}
const flat = (hex: string): Tile => ({ data: Buffer.from(hex.slice(1), 'hex'), width: 1, height: 1 });

/* ── the words and the game's own parts ───────────────────────────────── */
const OAK = { ink: '#2a1a0c', light: '#dcc08c', edge: '#7a5a35' };

/** A strip as a JPEG. */
export async function strip(d: Drawing): Promise<Buffer> {
  const sharp = await sharpOf(), F = FORMS[d.form], S = F.scale, theme = THEMES[d.theme] ?? THEMES[0], look = LOOKS[theme];
  const W = F.width * S, H = d.height * S, left = F.left * S, right = F.right * S;

  /* the rock, and on it the shadows of what hangs there */
  const rock = await tile('berg', S), ground = Buffer.alloc(W * H * 3);
  lay(ground, W, H, rock, 0, W, 0, H, Math.round((rock.width - W) / 2), d.rock * S);
  for (const [g, y0, y1] of d.grounds) {
    if (g !== 'p' && g !== 'o') continue;
    cast(ground, W, H, [left, y0 * S, right, y1 * S], 12 * S, 10 * S, 0.45);
    cast(ground, W, H, [left, y0 * S, right, y1 * S], 2 * S, 1.5 * S, 0.4);
  }
  for (const [g, a, b] of d.grounds) {
    const y0 = a * S, y1 = b * S;
    if (g === 'b') lay(ground, W, H, flat(BAR), 0, W, y0, y1, 0, 0);
    else if (g === 'd') lay(ground, W, H, flat(STRIP), left, right, y0, y1, 0, 0);
    else {
      lay(ground, W, H, await tile(g === 'o' ? 'fjol-oak' : look.grain, S), left, right, y0, y1, 0, 0);
      if (g === 'o') lay(ground, W, H, flat(OAK.light), left, right, y0, y0 + 2 * S, 0, 0);
      lay(ground, W, H, flat(g === 'o' ? OAK.edge : look.edge), left, right, y1 - 4 * S, y1, 0, 0);
    }
  }

  /* the pin, the items and the sign */
  const over: { input: Buffer; left: number; top: number }[] = [];
  const small = async (file: string, own: number, shown: number) => sharp(await readFile(join(EMAIL, file))).resize(own, own, { kernel: 'nearest' }).resize(shown * S, shown * S, { kernel: 'nearest' }).png().toBuffer();
  if (theme === 'sunset') {
    for (const [g, y] of d.grounds) if (g === 'p' && y + 6 >= 0 && y + 18 <= d.height) over.push({ input: await small('naglinn.png', 12, 12), left: Math.round((W - 12 * S) / 2), top: (y + 6) * S });
  }
  for (const o of d.ops) {
    if (o[0] === 'i' || o[0] === 'd') over.push({ input: await small(iconFile(o[3]), 16, 32), left: Math.round(o[1] * S), top: o[2] * S });
    if (o[0] === 'v') {
      const { width, height } = signSize(d.form), png = await signpost(verseOf(o[2]), theme, { width: 960, height: 480 });
      over.push({ input: await sharp(png).resize(width * S, height * S).png().toBuffer(), left: Math.round((W - width * S) / 2), top: o[1] * S });
    }
  }

  const color: Record<Ink, [string, string]> = {
    i: [look.ink, look.shadow], l: [look.label, look.shadow], r: [look.strong, look.shadow], t: [look.link, look.shadow],
    w: ['#ffffff', '#373737'], v: ['#ffffff', ''], p: [PALE, ''], g: ['#ffd76a', ''], e: [OAK.ink, ''],
  };
  const box = (key: string, x: number, y: number, w: number, h: number, background: string) => <div key={key} style={{ position: 'absolute', left: x * S, top: y * S, width: w * S, height: h * S, display: 'flex', background }} />;
  /** A box with an edge lit from one side, as the game draws its own. */
  const edged = (key: string, x: number, y: number, w: number, h: number, fill: string, light: string, dark: string, foot = 2) => [
    box(`${key}a`, x, y, w, h, light), box(`${key}b`, x + 2, y + h - foot, w - 2, foot, dark), box(`${key}c`, x + w - 2, y + 2, 2, h - 2, dark), box(`${key}d`, x + 2, y + 2, w - 4, h - 2 - foot, fill),
  ];
  const drawn = d.ops.map((o, i): ReactElement[] => {
    const k = String(i);
    switch (o[0]) {
      case 't': {
        const [, x, y, kind, ink, words] = o, { size, height } = LINES[kind], [fill, shade] = color[ink], px = size / 8;
        const word = (off: number, c: string) => <div key={`${k}${off}`} style={{ position: 'absolute', left: (x + off) * S, top: (y + off) * S, height: height * S, display: 'flex', whiteSpace: 'pre', fontSize: size * S, lineHeight: `${height * S}px`, color: c }}>{words}</div>;
        return shade ? [word(px, shade), word(0, fill)] : [word(0, fill)];
      }
      case 'x': return [box(k, o[1], o[2], o[3], 3, look.strong)];
      case 'u': return [box(k, o[1], o[2], o[3], 2, color[o[4]][0])];
      case 's': return edged(k, o[1], o[2], 44, 44, '#8b8b8b', '#373737', '#ffffff');
      case 'f': return [box(`${k}a`, o[1], o[2], o[3], 46, '#a0a0a0'), box(`${k}b`, o[1] + 2, o[2] + 2, o[3] - 4, 42, '#000000')];
      case 'b': return [box(k, o[1], o[2], o[3], 52, '#000000'), ...edged(k, o[1] + 2, o[2] + 2, o[3] - 4, 48, '#6e6e6e', '#a9a9a9', '#4c4c4c', 4)];
      default: return [];
    }
  });
  if (drawn.some(o => o.length)) {
    const font = await readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf'));
    /* the boxes first, then the words that stand in them, and what strikes a word out over it */
    const layer = (kinds: string) => d.ops.flatMap((o, i) => (kinds.includes(o[0]) ? drawn[i] : []));
    const words = new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur' }}>{[...layer('sfbu'), ...layer('t'), ...layer('x')]}</div>, { width: W, height: H, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }] });
    /* under the items, which lie in the slots */
    over.unshift({ input: Buffer.from(await words.arrayBuffer()), left: 0, top: 0 });
  }

  const whole = await sharp(ground, { raw: { width: W, height: H, channels: 3 } }).composite(over).removeAlpha().raw().toBuffer();
  return sharp(whole, { raw: { width: W, height: H, channels: 3 } })
    .extract({ left: Math.round(d.from * S), top: 0, width: Math.max(1, Math.round((d.to - d.from) * S)), height: H })
    .jpeg({ quality: 80, chromaSubsampling: '4:4:4', optimiseCoding: true }).toBuffer();
}
