import { ImageResponse } from 'next/og';
import { readProfile, isCrewUsername, coverPhoto } from '@/lib/crew';
import { skinDataUrl, printDataUrl, playTimeHours } from '@/lib/crew-og';
import { SERVER_IP } from '@/components/badlands/data';
import { formatNumber } from '@/lib/format';
import { CardSeal } from '@/lib/og-seal';
import { BRAND, brandFonts } from '@/lib/og-card';
import { nameEm } from '@/lib/name-width';

export const alt = 'Eftirlýsingaspjald JOÐ-félaga';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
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

/* The member's link card: their wanted poster, as the wall hangs it. The
   print they chose stands behind it under the night, the poster is a slab
   of cloud with its masthead, the skin in its ink frame on the sky, the name
   in the wide cut and the bounty in the game's pixel face. Same tokens as
   tokens.css; Satori cannot read CSS variables. */
const C = BRAND;

const hours = (h: number) => `${formatNumber(h)} klst.`;

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const fonts = await brandFonts();

  const known = isCrewUsername(username);
  const profile = known ? await readProfile(username) : null;
  const cover = profile ? coverPhoto(profile) : null;
  const [skin, backdrop, playtime] = await Promise.all([
    profile ? skinDataUrl(profile.username) : null,
    cover ? printDataUrl(cover.filename) : null,
    profile ? playTimeHours(profile.username) : null,
  ]);
  const name = profile?.username ?? 'Fannst ekki';
  /* as large as the column takes the name whole, as the wall sets it (name-width.ts) */
  const nameSize = Math.min(96, Math.floor(640 / Math.max(1, nameEm(name))));
  const bio = profile?.bio ? profile.bio.slice(0, 140) : profile ? 'Félagi síðan sumarið 2024' : '';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: C.night, fontFamily: 'JOD Grotesk' }}>
        {backdrop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={backdrop} alt="" width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, objectFit: 'cover', opacity: 0.9 }} />
        )}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex', background: 'linear-gradient(180deg, rgba(10,14,29,0.35) 0%, rgba(10,14,29,0.75) 100%)' }} />

        {/* the poster: a slab of cloud, its shaded foot and its hard shadow on the night */}
        <div style={{ position: 'absolute', left: 90, top: 56, width: 1020, height: 504, display: 'flex', background: C.cloud, boxShadow: `inset 0 -8px 0 ${C.cloudSide}, 0 14px 0 rgba(5,7,15,0.55)` }}>
          {/* the skin in its ink frame, on the afternoon sky */}
          <div style={{ position: 'absolute', left: 52, top: 52, width: 200, height: 400, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', background: C.skyLow, border: `6px solid ${C.ink}` }}>
            {skin
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={skin} alt="" width={160} height={320} style={{ width: 160, height: 320, imageRendering: 'pixelated' }} />
              : <div style={{ width: 120, height: 280, background: C.inkFaint, display: 'flex' }} />}
          </div>

          <div style={{ position: 'absolute', left: 300, top: 48, width: 660, display: 'flex', flexDirection: 'column' }}>
            {/* the masthead, as the wall's poster carries it, over its double rule */}
            <div style={{ fontFamily: 'JOD Grotesk Wide', fontWeight: 800, fontSize: 36, letterSpacing: 1, color: C.ink, display: 'flex' }}>EFTIRLÝST</div>
            <div style={{ display: 'flex', height: 4, marginTop: 10, background: C.ink }} />
            <div style={{ display: 'flex', height: 2, marginTop: 4, background: C.ink }} />
            <div style={{ fontSize: 26, fontWeight: 700, color: C.inkFaint, marginTop: 22, display: 'flex' }}>JOÐ-félagi</div>
            <div style={{ fontFamily: 'JOD Grotesk Wide', fontWeight: 800, fontSize: nameSize, letterSpacing: -0.035 * nameSize, whiteSpace: 'nowrap', lineHeight: 1, color: C.ink, marginTop: 4, display: 'flex' }}>{name}</div>
            {playtime !== null && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 18 }}>
                <span style={{ fontSize: 26, fontWeight: 700, color: C.inkSoft }}>Verðlaun</span>
                <span style={{ fontFamily: 'Pixelify Sans', fontSize: 40, color: C.redstoneInk }}>{hours(playtime)}</span>
              </div>
            )}
            {/* kept clear of the seal in the poster's corner */}
            {bio && <div style={{ fontSize: 28, lineHeight: 1.4, color: C.inkSoft, marginTop: 16, maxWidth: 560, display: 'flex' }}>{bio}</div>}
          </div>

          <div style={{ position: 'absolute', left: 300, bottom: 44, display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ padding: '10px 20px', border: `4px solid ${C.ink}`, color: C.ink, fontWeight: 700, fontSize: 28, display: 'flex' }}>{SERVER_IP}</div>
          </div>

          {/* the poster made good: JOÐ's seal in its corner, as the wall's poster carries it */}
          {profile && <CardSeal style={{ right: 40, bottom: 36 }} />}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
