// The crew in their own skins, stood or sat where the site has them: round
// the fire in the cave (the room, the night's link card, the letters), whole
// at the top of their own wall, and as a head on a plaque, as the game hangs
// one, where the hard heads are (Harðhausar). figura.ts draws them; here is
// how each place holds them and what lights them there. Server only.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { bytesOf } from '@/lib/crew-og';
import { figura, stranger, type Figura, type Light, type Pose, type Skin } from '@/lib/figura';

const fire = (dx: number, dz: number): Light => ({ at: [dx, 9, dz], size: 9, color: [2.5, 1.3, 0.5], sky: [0.26, 0.2, 0.15], ground: [0.2, 0.13, 0.08], shadow: 0.6 });

export type Stada = 'eldur-1' | 'eldur-2' | 'eldur-3' | 'eldur-4' | 'spjald' | 'haus';
/** By the fire: a log on each side of it, and two places behind. On their wall: whole, taken a little from the side. On a plaque: the head alone, looking a little past you. */
export const STODUR: Record<Stada, { pose: Pose; light: Light }> = {
  'eldur-1': { pose: { turn: 58, sit: true, look: -14 }, light: fire(33, 7) },
  'eldur-2': { pose: { turn: -58, sit: true, look: 12 }, light: fire(-34, 7) },
  'eldur-3': { pose: { turn: 26, look: 10 }, light: fire(20, 11) },
  'eldur-4': { pose: { turn: -28, look: -8 }, light: fire(-18, 11) },
  spjald: { pose: { turn: 30, look: -12 }, light: { at: [-46, 62, 60], size: 14, color: [1.35, 1.26, 1.1], sky: [0.4, 0.38, 0.34], ground: [0.24, 0.2, 0.15], shadow: 0 } },
  haus: { pose: { turn: 27, head: true }, light: { at: [-22, 30, 34], size: 6, color: [1.7, 1.52, 1.22], sky: [0.44, 0.41, 0.36], ground: [0.2, 0.16, 0.12], shadow: 0 } },
};
export const isStada = (v: unknown): v is Stada => typeof v === 'string' && Object.hasOwn(STODUR, v);

const sharpOf = async () => (await import('sharp')).default;
const skinUrls = (name: string) => [`https://minotar.net/skin/${name}`, `https://mc-heads.net/skin/${name}`];

/** Their skin's sheet, from either skin service; null when neither answers with one. */
export async function skinOf(name: string): Promise<Skin | null> {
  for (const url of skinUrls(name)) {
    const bytes = await bytesOf(url); if (!bytes) continue;
    try {
      const { data, info } = await (await sharpOf())(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width === 64 && (info.height === 64 || info.height === 32)) return { data, width: 64, height: info.height };
    } catch { /* the next one, or none */ }
  }
  return null;
}

/** A figure's picture, and where its corner is when its feet (or its seat) are at x, y. */
export async function set(f: Figura, x: number, y: number) {
  return { input: await (await sharpOf())(f.data, { raw: { width: f.width, height: f.height, channels: 4 } }).png().toBuffer(), left: Math.round(x - f.x), top: Math.round(y - f.y), width: f.width, height: f.height };
}

/** How large a head on its plaque is drawn, plaque and all. */
export const HAUS = { width: 340, height: 390 } as const;
/** A head on its plaque, as a PNG: the shield (scripts/sneid/munir.py), the shadow the head throws on it, and the head. */
export async function haus(skin: Skin): Promise<Buffer> {
  const sharp = await sharpOf(), { width, height } = HAUS, { pose, light } = STODUR.haus, u = 21;
  const f = figura(skin, pose, light, u, 9, 2), left = Math.round(width / 2 - f.x), top = Math.round(height * 0.675 - f.y);
  const head = await sharp(f.data, { raw: { width: f.width, height: f.height, channels: 4 } }).png().toBuffer();
  const plaque = await sharp(await fs.readFile(path.join(process.cwd(), 'public', 'sneid', 'rum', 'platti.webp'))).resize(width, height, { fit: 'fill' }).ensureAlpha().png().toBuffer();
  /* the shadow: the head's own shape, a little below it and to the side the light does not come from, soft, and only on the wood */
  const dark = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, hx = x - left - 18, hy = y - top - 24;
    dark[i] = 14; dark[i + 1] = 6; dark[i + 2] = 2;
    if (hx >= 0 && hy >= 0 && hx < f.width && hy < f.height) dark[i + 3] = f.data[(hy * f.width + hx) * 4 + 3] * 0.74;
  }
  const shadow = await sharp(dark, { raw: { width, height, channels: 4 } }).blur(8).png().toBuffer();
  return sharp(plaque).composite([{ input: shadow, blend: 'atop' }, { input: head, left, top }]).png().toBuffer();
}

/** Heads on their plaques for a link card, `width` wide. Whoever has no skin to be had hangs as a stranger. */
export async function hausar(names: readonly string[], width: number): Promise<{ src: string; width: number; height: number }[]> {
  const sharp = await sharpOf(), height = Math.round((width * HAUS.height) / HAUS.width);
  return Promise.all(names.map(async n => {
    const png = await sharp(await haus((n ? await skinOf(n) : null) ?? stranger())).resize(width, height).png().toBuffer();
    return { src: `data:image/png;base64,${png.toString('base64')}`, width, height };
  }));
}

/** One of the crew as the pages ask for them (/api/felagi), ten pixels to one of the skin's.
    The one on a wall is cut close, twice as tall as it is wide; those by the fire keep the room
    figura.ts gives a pose, which kvold.css counts on. `known` is false when the skin did not come. */
export async function felagi(name: string, stada: Stada): Promise<{ webp: Buffer; known: boolean }> {
  if (stada === 'haus') {
    const skin = await skinOf(name);
    return { webp: await (await sharpOf())(await haus(skin ?? stranger())).webp({ quality: 86, alphaQuality: 100 }).toBuffer(), known: skin !== null };
  }
  const skin = await skinOf(name), { pose, light } = STODUR[stada], u = stada === 'spjald' ? 12 : 10;
  const f = figura(skin ?? stranger(), pose, light, u);
  const pic = (await sharpOf())(f.data, { raw: { width: f.width, height: f.height, channels: 4 } });
  if (stada === 'spjald') pic.extract({ left: Math.round(f.x - 9.5 * u), top: Math.round(f.y - 36 * u), width: 19 * u, height: 38 * u });
  return { webp: await pic.webp({ quality: 88, alphaQuality: 100 }).toBuffer(), known: skin !== null };
}
