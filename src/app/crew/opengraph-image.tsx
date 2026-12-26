import { CREW } from '@/components/badlands/data';
import { hausar } from '@/lib/felagi';
import { Letters, behind, card, sheet } from '@/lib/card';

/* The card of Harðhausar is its wall: the crew's heads, each on its plaque.
   A wall (./[username]) draws a card of its own. */
export const revalidate = 300;

export const alt = 'Harðhausar: hópurinn á JOÐcraft';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function Image() {
  const [room, heads] = await Promise.all([behind('rum/eftirlyst-b2.avif'), hausar(CREW, 134)]);
  /* between the two posts */
  const w = 128, gap = 10, from = 600 - (CREW.length * w + (CREW.length - 1) * gap) / 2, left = (i: number) => Math.round(from + i * (w + gap)), top = (i: number) => 236 + (i % 2) * 22;
  const signs = await Promise.all(CREW.map((n, i) => sheet('greni', { left: left(i), top: top(i) + 128, width: w, height: 58 }, <div style={{ display: 'flex', width: w, justifyContent: 'center', marginTop: 30, fontSize: 16, lineHeight: 1, color: '#fff' }}>{n}</div>)));
  return card(room, [
    <div key="t" style={{ position: 'absolute', left: 0, top: 112, width: 1200, display: 'flex', justifyContent: 'center' }}><Letters size={80} px={4}>Harðhausar</Letters></div>,
    ...signs,
    ...heads.map((h, i) => <img key={CREW[i]} src={h.src} alt="" width={h.width} height={h.height} style={{ position: 'absolute', left: left(i) + (w - h.width) / 2, top: top(i) }} />),
  ]);
}
