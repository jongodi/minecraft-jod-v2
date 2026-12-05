import { ImageResponse } from 'next/og';
import { CREW, SERVER_IP, SITE_NAME } from '@/components/badlands/data';
import { getStatus } from '@/lib/server-status';
import { seasonAt } from '@/lib/season';
import { MOON_COLUMNS, moonPhase } from '@/lib/moon';
import { BRAND, CLOUD_STEPS, brandFonts } from '@/lib/og-card';

/* Drawn afresh every minute: the card a pasted link shows wears tonight, the
   lantern lit with who is in or dark with when it last burned, the season's
   sky and tonight's moon, so a link in a chat says whether the server is on. */
export const revalidate = 60;

export const alt = `${SITE_NAME} · Minecraft-heimurinn okkar. ${SERVER_IP}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/* The link preview: the hero as the page opens on it. JOÐ in the wide cut
   on the afternoon sky, the mark and the name over it, the address and
   tonight's lantern under it, the cloud bank across the foot with the night
   showing under it. Same tokens as tokens.css; Satori cannot read CSS variables. */
const C = BRAND;
const NAME = { fontSize: 250, lineHeight: 0.86, letterSpacing: -9, fontFamily: 'JOD Grotesk Wide', fontWeight: 800, display: 'flex' } as const;

/** What the lantern says tonight: the word, the line under it and whether it burns. */
async function tonight(): Promise<{ word: string; row: string; lit: boolean }> {
  try {
    const s = await getStatus({ live: false });
    const crew = new Set(CREW.map(n => n.toLowerCase()));
    const inside = (s.players?.list ?? []).map(p => p.name).filter(n => crew.has(n.toLowerCase()));
    if (s.online) return { word: 'Kveikt á þjóninum', row: inside.length ? `${inside.length} inni: ${inside.join(', ')}` : 'enginn inni enn, en það er opið', lit: true };
    const last = s.lastOnline ? new Date(s.lastOnline.at) : null;
    const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];
    return { word: 'Slökkt á þjóninum', row: last ? `síðast kveikt ${last.getUTCDate()}. ${months[last.getUTCMonth()]}` : 'enginn inni', lit: false };
  } catch {
    return { word: 'Minecraft-heimurinn okkar', row: 'átta vinir, einn heimur', lit: false };
  }
}

export default async function Image() {
  const now = new Date();
  const season = seasonAt(now);
  const phase = moonPhase(now);
  const lamp = await tonight();
  /* Hrekkjavaka turns the afternoon to its purple evening, as the hero does */
  const sky = season.halloween
    ? `linear-gradient(180deg, ${C.hallowHigh} 0%, ${C.hallowMid} 55%, ${C.hallowLow} 100%)`
    : `linear-gradient(180deg, ${C.skyHigh} 0%, ${C.sky} 45%, ${C.skyLow} 80%, ${C.skyHaze} 100%)`;
  const word = season.halloween ? C.cloud : C.ink;
  const fonts = await brandFonts();
  const BANK = 470;   /* where the cloud bank's top face lies, the night under it */
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: sky, fontFamily: 'JOD Grotesk' }}>
        {/* tonight's moon, the game's square one in its phase (src/lib/moon.ts), pale in the day's sky */}
        <div style={{ position: 'absolute', left: 1080, top: 48, width: 60, height: 60, display: 'flex', opacity: season.halloween ? 1 : 0.85 }}>
          {MOON_COLUMNS[phase].flatMap((col, x) => col.map(([a, b]) => (
            <div key={`${x}-${a}`} style={{ position: 'absolute', left: x * 6, top: (a - 1) * 6, width: 6, height: (b - a + 1) * 6, background: C.cloud, display: 'flex' }} />
          )))}
        </div>
        {/* the cloud bank: the night under it, its underside, its side and its stepped top face */}
        <div style={{ position: 'absolute', left: 0, top: BANK + 40, width: 1200, height: 630 - BANK - 40, background: C.night, display: 'flex' }} />
        {CLOUD_STEPS.map(([x, w, rise]) => (
          <div key={x} style={{ position: 'absolute', left: x, top: BANK - rise, width: w, height: rise + 56, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', flexGrow: 1, background: C.cloud }} />
            <div style={{ display: 'flex', height: 16, background: C.cloudSide }} />
            <div style={{ display: 'flex', height: 16, background: C.cloudUnder }} />
          </div>
        ))}
        {/* three windows lit in the town under the clouds */}
        {[[132, 0], [540, 1], [1010, 2]].map(([x, i]) => (
          <div key={i} style={{ position: 'absolute', left: x, top: 572 + (i % 2) * 14, width: 14, height: 14, background: C.lamp, display: 'flex' }} />
        ))}
        <div style={{ position: 'absolute', left: 80, top: 60, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <svg width="64" height="64" viewBox="0 0 32 32" shapeRendering="crispEdges">
              <rect width="32" height="32" fill={C.sky} /><rect y="22" width="32" height="5" fill={C.cloud} /><rect y="27" width="32" height="5" fill={C.cloudUnder} />
              <g fill={C.ink}><rect x="10" y="4" width="14" height="4" /><rect x="16" y="8" width="4" height="14" /><rect x="8" y="14" width="4" height="8" /><rect x="12" y="18" width="4" height="4" /></g>
            </svg>
            <div style={{ fontSize: 40, fontWeight: 700, color: word, display: 'flex' }}>{SITE_NAME} · Minecraft-heimurinn okkar</div>
          </div>
          <div style={{ ...NAME, color: word, marginTop: 16, marginLeft: -10 }}>JOÐ</div>
        </div>
        {/* the address and tonight's lantern, standing on the cloud bank */}
        <div style={{ position: 'absolute', left: 80, top: BANK - 84, display: 'flex', alignItems: 'stretch', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 24px', border: `4px solid ${C.ink}`, background: C.cloud, color: C.ink, fontWeight: 700, fontSize: 36 }}>{SERVER_IP}</div>
          {/* the hero's lantern plate: lit or dark, with its line */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '10px 22px', background: C.night2, boxShadow: `inset 0 4px 0 ${C.night4}` }}>
            <svg width="32" height="48" viewBox="0 0 12 18" shapeRendering="crispEdges">
              <g fill={lamp.lit ? C.ironLight : C.iron}>
                <rect x="4" y="0" width="4" height="1" /><rect x="3" y="1" width="1" height="2" /><rect x="8" y="1" width="1" height="2" /><rect x="2" y="3" width="8" height="2" /><rect x="2" y="5" width="1" height="8" /><rect x="9" y="5" width="1" height="8" /><rect x="1" y="13" width="10" height="2" /><rect x="3" y="15" width="6" height="1" />
              </g>
              <rect x="3" y="5" width="6" height="8" fill={lamp.lit ? C.lamp : C.night3} />
              {lamp.lit && <rect x="5" y="8" width="2" height="3" fill={C.sun} />}
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: lamp.lit ? C.grass : C.text, display: 'flex' }}>{lamp.word}</div>
              <div style={{ fontSize: 22, color: C.textSoft, display: 'flex' }}>{lamp.row}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
