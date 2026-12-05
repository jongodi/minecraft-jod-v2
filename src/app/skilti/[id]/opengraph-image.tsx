import { ImageResponse } from 'next/og';
import { printDataUrl, skinDataUrl } from '@/lib/crew-og';
import { BRAND, brandFonts } from '@/lib/og-card';
import { SITE_NAME } from '@/components/badlands/data';
import { findSign } from './page';

export const alt = 'Skilti á vegg JOÐ-félaga';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 300;
/* drawn on a sign's first preview and kept its five minutes; without the list, even an empty one, drawn again for every crawler that asks */
export async function generateStaticParams() {
  return [];
}

/* The sign as a card, as the wall hangs it: a slab of the night lit along
   its top edge in oak, its print large on the left when it has one, the
   words in the text face, the writer's head and name under them in the wide
   cut. Same tokens as tokens.css; Satori cannot read CSS variables. */
const C = BRAND;
const OAK = '#B88A55';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [fonts, sign] = await Promise.all([brandFonts(), findSign(id)]);
  const photo = sign?.entry.photos[0] ?? null;
  const [print, skin] = await Promise.all([photo ? printDataUrl(photo.filename, 600) : null, sign ? skinDataUrl(sign.profile.username) : null]);
  const words = (sign?.entry.text.trim() || photo?.caption || 'Mynd af JOÐ').slice(0, 220);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: `linear-gradient(180deg, ${C.skyNightTop} 0%, ${C.night} 100%)`, padding: 40, fontFamily: 'JOD Grotesk' }}>
        <div style={{ flex: 1, display: 'flex', background: C.night2, boxShadow: `inset 0 10px 0 ${OAK}, 0 14px 0 rgba(5,7,15,0.6)`, paddingTop: 10 }}>
          {print && (
            // eslint-disable-next-line @next/next/no-img-element -- a card drawn by Satori
            <img src={print} alt="" width={560} height={510} style={{ width: 560, height: 510, objectFit: 'cover', margin: 20, border: `6px solid ${C.pitch}` }} />
          )}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 36, gap: 28 }}>
            <div style={{ fontSize: print ? 38 : 52, lineHeight: 1.3, color: C.text, display: 'flex' }}>{words}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {skin && (
                // eslint-disable-next-line @next/next/no-img-element -- a card drawn by Satori
                <img src={skin} alt="" width={48} height={48} style={{ width: 48, height: 48, imageRendering: 'pixelated' }} />
              )}
              <div style={{ fontFamily: 'JOD Grotesk Wide', fontWeight: 800, fontSize: 34, letterSpacing: -1, color: C.text, display: 'flex' }}>{sign?.profile.username ?? SITE_NAME}</div>
              <div style={{ fontSize: 26, color: C.textSoft, display: 'flex' }}>{SITE_NAME}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
