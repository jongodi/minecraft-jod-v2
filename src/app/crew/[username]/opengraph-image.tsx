import { readProfile, isCrewUsername, coverPhoto } from '@/lib/crew';
import { playTimeHours, printBytes } from '@/lib/crew-og';
import { hausar } from '@/lib/felagi';
import { behind, card, fit, framed, sheet, wide } from '@/lib/card';
import { formatNumber } from '@/lib/format';

export const alt = 'Haus JOÐ-félaga á platta';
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

/* The member's card: their head on its plaque on the wall it hangs on, the
   board under it with their name and their hours, and beside them the print
   they chose, in its frame, or what they wrote about themselves. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = isCrewUsername(username) ? await readProfile(username) : null;
  const cover = profile ? coverPhoto(profile) : null;
  const [room, [head], print, hours] = await Promise.all([
    behind('rum/eftirlyst-b2.avif'),
    hausar([profile?.username ?? ''], 270),
    cover ? printBytes(cover.filename).catch(() => null) : null,
    profile ? playTimeHours(profile.username) : null,
  ]);
  const name = profile?.username ?? 'Fannst ekki';
  const bio = profile?.bio.trim() || (profile ? 'JOÐ-félagi síðan sumarið 2024' : '');
  return card(room, [
    await sheet('greni', { left: 156, top: 356, width: 340, height: 164 }, (<>
      <div style={{ display: 'flex', width: 340, justifyContent: 'center', marginTop: 72, fontSize: wide(name, 48) > 310 ? 40 : 48, lineHeight: 1, color: '#fff' }}>{name}</div>
      {hours !== null && <div style={{ display: 'flex', width: 340, justifyContent: 'center', marginTop: 10, fontSize: 24, lineHeight: 1, color: '#ffd76a' }}>{`${formatNumber(hours)} klst. í heiminum`}</div>}
    </>)),
    <img key="h" src={head.src} alt="" width={head.width} height={head.height} style={{ position: 'absolute', left: 326 - head.width / 2, top: 100 }} />,
    print ? await framed(new Uint8Array(print.bytes), { left: 544, top: 118, width: 512 })
      : bio ? await sheet('bladid', { left: 556, top: 190, width: 480 }, <div style={{ display: 'flex', fontSize: 32, lineHeight: '40px' }}>{fit(bio, 32, 416, 5)}</div>, { pin: true, style: { padding: '40px 32px 32px' } }) : null,
  ]);
}
