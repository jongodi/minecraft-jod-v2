import { CREW, headUrl } from '@/components/badlands/data';
import { bytesOf } from '@/lib/crew-og';
import { Letters, behind, card, figure, sheet } from '@/lib/card';

/* The roll call's card is its wall: the eight of the crew on their hides.
   A wall (./[username]) draws a card of its own. */
export const revalidate = 300;

export const alt = 'Eftirlýst: hópurinn á JOÐcraft';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function Image() {
  const [room, heads] = await Promise.all([behind('rum/eftirlyst-b2.avif'), Promise.all(CREW.map(async n => figure(await bytesOf(headUrl(n, 128)), 80, true)))]);
  /* between the two posts */
  const w = 112, gap = 6, from = 600 - (CREW.length * w + (CREW.length - 1) * gap) / 2;
  return card(room, [
    <div key="t" style={{ position: 'absolute', left: 0, top: 128, width: 1200, display: 'flex', justifyContent: 'center' }}><Letters size={80} px={4}>Eftirlýst</Letters></div>,
    ...await Promise.all(CREW.map((n, i) => sheet('skinn', { left: Math.round(from + i * (w + gap)), top: 262 + (i % 2) * 16, width: w, height: 150 }, (<>
      {heads[i] ? <img src={heads[i]!} alt="" width={80} height={80} /> : <div style={{ display: 'flex', width: 80, height: 80, alignItems: 'center', justifyContent: 'center', fontSize: 72, color: '#7a5526' }}>?</div>}
      <div style={{ display: 'flex', marginTop: 14, fontSize: 16, lineHeight: 1 }}>{n}</div>
    </>), { style: { alignItems: 'center', paddingTop: 14 } }))),
  ]);
}
