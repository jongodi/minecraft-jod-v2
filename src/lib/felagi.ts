// The crew in their own skins, stood or sat where the site has them: round
// the fire in the cave (the room, the night's link card, the letters) and on
// their own wanted posters. figura.ts draws them; here is how each place
// holds them and what lights them there. Server only.
import { bytesOf } from '@/lib/crew-og';
import { figura, stranger, type Figura, type Light, type Pose, type Skin } from '@/lib/figura';

const fire = (dx: number, dz: number): Light => ({ at: [dx, 9, dz], size: 9, color: [2.5, 1.3, 0.5], sky: [0.26, 0.2, 0.15], ground: [0.2, 0.13, 0.08], shadow: 0.6 });

export type Stada = 'eldur-1' | 'eldur-2' | 'eldur-3' | 'eldur-4' | 'spjald';
/** By the fire: a log on each side of it, and two places behind. On a poster: a photograph, taken a little from the side. */
export const STODUR: Record<Stada, { pose: Pose; light: Light }> = {
  'eldur-1': { pose: { turn: 58, sit: true, look: -14 }, light: fire(33, 7) },
  'eldur-2': { pose: { turn: -58, sit: true, look: 12 }, light: fire(-34, 7) },
  'eldur-3': { pose: { turn: 26, look: 10 }, light: fire(20, 11) },
  'eldur-4': { pose: { turn: -28, look: -8 }, light: fire(-18, 11) },
  spjald: { pose: { turn: 30, look: -12 }, light: { at: [-46, 62, 60], size: 14, color: [1.35, 1.26, 1.1], sky: [0.4, 0.38, 0.34], ground: [0.24, 0.2, 0.15], shadow: 0 } },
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

/** One of the crew as the pages ask for them (/api/felagi), ten pixels to one of the skin's.
    A poster is cut close, twice as tall as it is wide; the others keep the room figura.ts
    gives a pose, which kvold.css counts on. `known` is false when the skin did not come. */
export async function felagi(name: string, stada: Stada): Promise<{ webp: Buffer; known: boolean }> {
  const skin = await skinOf(name), { pose, light } = STODUR[stada], u = stada === 'spjald' ? 12 : 10;
  const f = figura(skin ?? stranger(), pose, light, u);
  const pic = (await sharpOf())(f.data, { raw: { width: f.width, height: f.height, channels: 4 } });
  if (stada === 'spjald') pic.extract({ left: Math.round(f.x - 9.5 * u), top: Math.round(f.y - 36 * u), width: 19 * u, height: 38 * u });
  return { webp: await pic.webp({ quality: 88, alphaQuality: 100 }).toBuffer(), known: skin !== null };
}
