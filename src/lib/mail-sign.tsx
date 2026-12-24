// The verse at the end of a letter, on the game's hanging sign: a beam, two
// chains and four boards with a line on each, in oak on a letter written on
// paper and in spruce on one written on boards. The wood is the site's own
// (public/sneid/efni). Server only.
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Theme } from '@/lib/email-design';
import { wide } from '@/lib/jodletur';

const EFNI = join(process.cwd(), 'public/sneid/efni');
/* the beam, the chain under it, then the boards, a line of the verse to each two of a block's four planks */
const BEAM = 48, CHAIN = 64, BOARD = 84, EDGE = 40;

export async function signpost(verse: string[], theme: Theme, { width, height }: { width: number; height: number }): Promise<Buffer> {
  const sharp = (await import('sharp')).default, oak = theme === 'sunset';
  const tile = async (file: string, across: number, w: number, h: number, tint = 1) => {
    const input = await sharp(await readFile(join(EFNI, file))).resize({ width: across }).modulate({ brightness: tint }).png().toBuffer(), { height: tall = 0 } = await sharp(input).metadata();
    const full = await sharp({ create: { width: Math.max(w, across), height: Math.max(h, tall), channels: 4, background: '#00000000' } }).composite([{ input, tile: true, left: 0, top: 0 }]).png().toBuffer();
    return sharp(full).extract({ left: 0, top: 0, width: w, height: h }).png().toBuffer();
  };
  const w = width - EDGE * 2, h = BOARD * 4, top = BEAM + CHAIN;
  const [beam, chain, boards] = await Promise.all([tile('biti.webp', 1024, width, BEAM), tile('kedja.webp', 44, 44, CHAIN + 8, 2.2), tile(oak ? 'fjol-oak.webp' : 'fjol-spruce.webp', BOARD * 2 * 8, w, h)]);
  const longest = Math.max(...verse.map(l => wide(l, 48))), size = longest <= w - 48 ? 48 : 40, ink = oak ? '#2a1a0c' : '#ffffff';
  const font = await readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf'));
  const words = new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur', fontSize: size, lineHeight: 1, color: ink }}>
      <div style={{ position: 'absolute', left: EDGE, top, width: w, height: h, display: 'flex', boxShadow: 'inset 0 4px 0 rgba(255,255,255,0.28), inset 0 -8px 0 rgba(30,16,4,0.5)' }} />
      {verse.slice(0, 4).map((l, i) => (
        <div key={l} style={{ position: 'absolute', left: EDGE, top: top + i * BOARD - 5, width: w, height: BOARD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {!oak && <div style={{ position: 'absolute', left: Math.round((w - wide(l, size)) / 2) + size / 8, top: Math.round((BOARD - size) / 2) + size / 8, display: 'flex', color: '#1d130a' }}>{l}</div>}
          <div style={{ display: 'flex' }}>{l}</div>
        </div>
      ))}
    </div>, { width, height, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }] });
  const shade = await sharp({ create: { width: w + 24, height: h + 24, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.5 } } }).extend({ top: 20, bottom: 20, left: 20, right: 20, background: '#00000000' }).blur(9).png().toBuffer();
  return sharp({ create: { width: width + 80, height: height + 120, channels: 4, background: '#00000000' } })
    .composite([
      { input: shade, left: EDGE - 32 + 40, top: top - 20 + 40 },
      { input: chain, left: EDGE + 72 + 40, top: BEAM - 4 + 40 }, { input: chain, left: width - EDGE - 72 - 44 + 40, top: BEAM - 4 + 40 },
      { input: beam, left: 40, top: 40 }, { input: boards, left: EDGE + 40, top: top + 40 },
      { input: Buffer.from(await words.arrayBuffer()), left: 40, top: 40 },
    ]).png().toBuffer().then(b => sharp(b).extract({ left: 40, top: 40, width, height }).png({ palette: true, colours: 200, dither: 0.6, compressionLevel: 9 }).toBuffer());
}
