import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CREW, SERVER_IP, SITE_NAME } from '@/components/badlands/data';
import { DEPTH, FACE, LIT, RIM, ROWS, WIDTH, WINDOWS } from '@/components/badlands/Logotype';
import { getStatus } from '@/lib/server-status';
import { seasonAt } from '@/lib/season';
import { BRAND, brandFonts } from '@/lib/og-card';

/* Drawn afresh every minute: the card a pasted link shows wears tonight, the
   windows in the name lit and the lantern burning with who is in, or dark
   with when it last burned, so a link in a chat says whether the server is on. */
export const revalidate = 60;

export const alt = `${SITE_NAME} · Minecraft-heimurinn okkar. ${SERVER_IP}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/* The link preview: the title screen as the page opens on it. The world's
   panorama (a small cut of public/screenshots/night-sky, src/lib/og-panorama.jpg)
   darkened toward its foot, JOÐ in blocks across it, the line under the name,
   and the address and tonight's lantern where the title screen keeps its
   menu. Same tokens as tokens.css; Satori cannot read CSS variables. */
const C = BRAND;
const PANORAMA = `data:image/jpeg;base64,${await readFile(join(process.cwd(), 'src/lib/og-panorama.jpg'), 'base64')}`;
const LOGO_W = 720;
const LOGO_H = Math.round(LOGO_W * (ROWS + DEPTH + 2) / (WIDTH + 2));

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
  const season = seasonAt(new Date());
  const lamp = await tonight();
  const fonts = await brandFonts();
  /* Hrekkjavaka turns the evening purple over the world, as the hero does */
  const veil = season.halloween
    ? 'linear-gradient(180deg, rgba(30,15,36,0.55) 0%, rgba(74,28,46,0.35) 45%, rgba(30,15,36,0.92) 100%)'
    : 'linear-gradient(180deg, rgba(5,7,15,0.5) 0%, rgba(5,7,15,0.2) 40%, rgba(5,7,15,0.9) 100%)';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: C.night, fontFamily: 'JOD Grotesk' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori draws a plain img; next/image has no place in a picture */}
        <img src={PANORAMA} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630 }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, background: veil, display: 'flex' }} />
        <div style={{ position: 'absolute', left: 0, top: 64, width: 1200, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* the name in blocks, its windows lit while somebody is in (Logotype.tsx) */}
          <svg width={LOGO_W} height={LOGO_H} viewBox={`-1 -1 ${WIDTH + 2} ${ROWS + DEPTH + 2}`} shapeRendering="crispEdges">
            <path d={RIM} transform="translate(-1 -1)" fill="rgba(5,7,15,0.72)" />
            <path d={FACE} transform={`translate(0 ${DEPTH})`} fill="#262E5C" />
            <path d={FACE} transform="translate(0 1)" fill="#67729F" />
            {lamp.lit && WINDOWS.map(w => <rect key={w.x} x={w.x} y={w.y} width={w.w} height={w.h} fill={C.lamp} />)}
            {lamp.lit && WINDOWS.map(w => <rect key={`v${w.x}`} x={w.x + w.w / 2 - 0.25} y={w.y} width={0.5} height={w.h} fill="#3A2405" />)}
            {lamp.lit && WINDOWS.map(w => <rect key={`h${w.x}`} x={w.x} y={w.y + w.h / 2 - 0.25} width={w.w} height={0.5} fill="#3A2405" />)}
            <path d={FACE} fill="#E4E8F4" />
            <path d={LIT} fill="#FFFFFF" />
          </svg>
          <div style={{ display: 'flex', marginTop: 28, fontSize: 34, fontWeight: 700, color: C.text }}>Minecraft-heimur átta vina síðan sumarið 2024</div>
        </div>
        {/* the address and tonight's lantern, where the title screen keeps its menu */}
        <div style={{ position: 'absolute', left: 0, bottom: 64, width: 1200, display: 'flex', justifyContent: 'center', alignItems: 'stretch', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 28px', background: C.lamp, boxShadow: `inset 0 -6px 0 ${C.lampDeep}`, color: C.ink, fontWeight: 700, fontSize: 36 }}>{SERVER_IP}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '10px 24px', background: C.night2, boxShadow: `inset 0 0 0 4px ${C.night4}` }}>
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
