import { readProfile, isCrewUsername, coverPhoto } from '@/lib/crew';
import { bytesOf, playTimeHours, printBytes } from '@/lib/crew-og';
import { bodyUrl } from '@/components/badlands/data';
import { behind, card, figure, fit, framed, sheet, wide } from '@/lib/card';
import { formatNumber } from '@/lib/format';

export const alt = 'Eftirlýsingaspjald JOÐ-félaga';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
/* Drawn again at most every five minutes, as a place's card is: a link
   pasted into a chat is fetched by every crawler that sees it, and nothing
   here depends on who asks. */
export const revalidate = 300;
/* Drawn on a member's first preview and kept its five minutes; without the
   list, even an empty one, drawn again for every crawler that asks. Empty
   rather than the crew's names: those would be drawn while the site is
   built, reaching the store and the skin service from the build. */
export async function generateStaticParams() {
  return [];
}

/* The member's card: their wanted poster on the wall it hangs on, the same
   hide as on the site, and beside it the print they chose, in its frame, or
   what they wrote about themselves. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = isCrewUsername(username) ? await readProfile(username) : null;
  const cover = profile ? coverPhoto(profile) : null;
  const [room, skin, print, hours] = await Promise.all([
    behind('rum/eftirlyst-b2.avif'),
    profile ? bytesOf(bodyUrl(profile.username, 192)).then(b => figure(b, 96)) : null,
    cover ? printBytes(cover.filename).catch(() => null) : null,
    profile ? playTimeHours(profile.username) : null,
  ]);
  const name = profile?.username ?? 'Fannst ekki';
  const bio = profile?.bio.trim() || (profile ? 'JOÐ-félagi síðan sumarið 2024' : '');
  return card(room, [
    await sheet('skinn', { left: 156, top: 108, width: 340, height: 420 }, (<>
      <div style={{ display: 'flex', fontSize: 40, lineHeight: 1 }}>Eftirlýst</div>
      <div style={{ display: 'flex', width: 270, height: 8, marginTop: 12, borderTop: '2px solid #35240f', borderBottom: '2px solid #35240f' }} />
      <div style={{ display: 'flex', height: 192, marginTop: 18, alignItems: 'flex-end' }}>
        {skin ? <img src={skin} alt="" width={96} height={192} /> : <div style={{ display: 'flex', fontSize: 160, lineHeight: 1.2, color: '#7a5526' }}>?</div>}
      </div>
      <div style={{ display: 'flex', marginTop: 18, fontSize: wide(name, 48) > 310 ? 40 : 48, lineHeight: 1 }}>{name}</div>
      {hours !== null && <div style={{ display: 'flex', marginTop: 10, fontSize: 24, lineHeight: 1, color: '#664718' }}>Verðlaun<span style={{ color: '#7a1f10', marginLeft: 10 }}>{`${formatNumber(hours)} klst.`}</span></div>}
    </>), { pin: true, style: { alignItems: 'center', paddingTop: 34 } }),
    print ? await framed(new Uint8Array(print.bytes), { left: 544, top: 118, width: 512 })
      : bio ? await sheet('bladid', { left: 556, top: 190, width: 480 }, <div style={{ display: 'flex', fontSize: 32, lineHeight: '40px' }}>{fit(bio, 32, 416, 5)}</div>, { pin: true, style: { padding: '40px 32px 32px' } }) : null,
  ]);
}
