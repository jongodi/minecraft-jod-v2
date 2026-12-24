import { bytesOf, printBytes } from '@/lib/crew-og';
import { SITE_NAME, headUrl } from '@/components/badlands/data';
import { behind, card, figure, fit, framed, lines, sheet } from '@/lib/card';
import { findSign } from './page';

export const alt = 'Skilti á vegg JOÐ-félaga';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export const revalidate = 300;
/* drawn on a sign's first preview and kept its five minutes; without the list, even an empty one, drawn again for every crawler that asks */
export async function generateStaticParams() {
  return [];
}

/* The sign as a card: a board of oak on the wall it hangs on, with the words and who wrote them, and its print beside it in a frame. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const sign = await findSign((await params).id);
  const photo = sign?.entry.photos[0] ?? null;
  const [room, print, head] = await Promise.all([
    behind('rum/eftirlyst-b2.avif'),
    photo ? printBytes(photo.filename).catch(() => null) : null,
    sign ? bytesOf(headUrl(sign.profile.username, 64)).then(b => figure(b, 48)) : null,
  ]);
  const words = sign?.entry.text.trim() || photo?.caption || (sign ? 'Mynd af JOÐ' : 'Skiltið er farið');
  const width = print ? 452 : 820, height = print ? 384 : 330;
  /* as large as the words let the letters be */
  const column = width - 72, tall = height - 140, px = [72, 64, 56, 48, 40, 32].find(p => lines(words, p, column) * p * 1.25 <= tall && words.split(/\s+/).every(w => lines(w, p, column) === 1)) ?? 24;
  return card(room, [
    print ? await framed(new Uint8Array(print.bytes), { left: 108, top: 118, width: 512 }) : null,
    await sheet('fjol', { left: print ? 640 : 190, top: print ? 118 : 144, width, height }, (<>
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', fontSize: px, lineHeight: 1.25, color: '#26180c' }}>{fit(words, px, column, Math.max(1, Math.floor(tall / (px * 1.25))))}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 32, lineHeight: 1, color: '#5a3710' }}>
        {head && <img src={head} alt="" width={48} height={48} />}{sign?.profile.username ?? SITE_NAME}
      </div>
    </>), { style: { padding: '30px 36px 32px' } }),
  ]);
}
