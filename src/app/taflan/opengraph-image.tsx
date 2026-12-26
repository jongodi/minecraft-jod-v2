import { bytesOf } from '@/lib/crew-og';
import { headUrl } from '@/components/badlands/data';
import { Letters, behind, card, figure, fit, sheet } from '@/lib/card';
import { newestEntries } from '@/lib/crew-feed';

/* The board's card is the board: its room, with the three newest slips that
   have words on them pinned to the wall. */
export const revalidate = 300;

export const alt = 'Taflan á JOÐcraft';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function Image() {
  const [room, all] = await Promise.all([behind('rum/taflan-b2.avif'), newestEntries(12).catch(() => [])]);
  const slips = all.filter(e => e.text.trim()).slice(0, 3);
  const heads = await Promise.all(slips.map(async e => figure(await bytesOf(headUrl(e.username, 64)), 48)));
  /* the wall between the two posts is 936 wide, from 132 */
  const w = slips.length < 3 ? 380 : 296, gap = 24, from = 600 - (slips.length * w + (slips.length - 1) * gap) / 2;
  return card(room, [
    <div key="t" style={{ position: 'absolute', left: 0, top: slips.length ? 112 : 220, width: 1200, display: 'flex', justifyContent: 'center' }}><Letters size={slips.length ? 72 : 112} px={4}>Taflan</Letters></div>,
    ...await Promise.all(slips.map((e, i) => sheet('bladid', { left: Math.round(from + i * (w + gap)), top: 226 + (i % 2) * 20, width: w, height: 250 }, (<>
      <div style={{ display: 'flex', flex: 1, fontSize: 24, lineHeight: '32px' }}>{fit(e.text.trim(), 24, w - 48, 5)}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, lineHeight: 1, color: '#7a5526' }}>
        {heads[i] && <img src={heads[i]!} alt="" width={32} height={32} />}{e.username}
      </div>
    </>), { pin: true, style: { padding: '32px 24px 20px' } }))),
  ]);
}
