import { ImageResponse } from 'next/og';
import { CREW, SERVER_IP, SITE_NAME } from '@/components/badlands/data';
import { DEPTH, FACE, LIT, RIM, ROWS, STRATA, WIDTH, WINDOWS } from '@/components/badlands/Logotype';
import { H as LAND_H, RIDGES, W as LAND_W } from '@/components/badlands/Mesas';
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

/* The link preview: the title screen as the page opens on it. The badlands
   at sunset (the same ridges and clays as Mesas.tsx, the game's square sun
   going down behind them), JOÐ in blocks across the sky banded with the
   clays, the line under the name, and the address and tonight's lantern
   where the title screen keeps its menu. Same tokens as tokens.css; Satori
   cannot read CSS variables. */
const C = BRAND;
const CLAY: Record<string, string> = {
  'var(--tc-white)': C.clayWhite, 'var(--tc-yellow)': C.clayYellow, 'var(--tc-orange)': C.clayOrange,
  'var(--tc-red)': C.clayRed, 'var(--tc-brown)': C.clayBrown, 'var(--tc-plain)': '#985E43',
};
const ROCK = { far: '#B4553A', mid: C.clayOrange, near: C.clayBrown } as const;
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
  /* Hrekkjavaka turns the evening purple over the badlands, as the hero does */
  const sky = season.halloween
    ? `linear-gradient(180deg, ${C.hallowHigh} 0%, ${C.hallowMid} 50%, ${C.hallowLow} 100%)`
    : `linear-gradient(180deg, ${C.skyHigh} 0%, ${C.sky} 42%, ${C.skyLow} 76%, ${C.skyHaze} 100%)`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: sky, fontFamily: 'JOD Grotesk' }}>
        {/* the sun, low over the far ridge, in its ring of light */}
        <div style={{ position: 'absolute', right: -6, top: 276, width: 300, height: 300, display: 'flex', background: 'radial-gradient(closest-side, rgba(233,178,74,0.75), rgba(216,113,47,0.3) 55%, rgba(216,113,47,0))' }} />
        <svg width={108} height={108} viewBox="0 0 12 12" shapeRendering="crispEdges" style={{ position: 'absolute', right: 90, top: 372 }}>
          <rect x="0" y="0" width="12" height="12" fill={C.sun} opacity="0.35" />
          <rect x="1" y="1" width="10" height="10" fill={C.sun} />
          <rect x="3" y="3" width="6" height="6" fill="#FFFFFF" />
        </svg>
        {/* the three ridges, banded with the clays, across the foot */}
        <svg width={1200} height={300} viewBox={`0 0 ${LAND_W} ${LAND_H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <defs>{RIDGES.map(r => <clipPath key={r.mod} id={`og-${r.mod}`}><path d={r.d} /></clipPath>)}</defs>
          {RIDGES.map(r => (
            <g key={r.mod}>
              <path d={r.d} fill={ROCK[r.mod]} />
              <g clipPath={`url(#og-${r.mod})`} fillOpacity={r.faint ? 0.38 : 1}>
                {r.bands.map(([y, h, fill]) => <rect key={y} x="0" y={y} width={LAND_W} height={h} fill={CLAY[fill] ?? fill} />)}
              </g>
              {r.mod === 'far' && <rect x="0" y={LAND_H - 34} width={LAND_W} height="34" fill={C.skyHaze} fillOpacity="0.4" clipPath="url(#og-far)" />}
            </g>
          ))}
        </svg>
        <div style={{ position: 'absolute', left: 0, top: 48, width: 1200, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* the name in blocks, banded with the clays, its windows lit while somebody is in (Logotype.tsx) */}
          <svg width={LOGO_W} height={LOGO_H} viewBox={`-1 -1 ${WIDTH + 2} ${ROWS + DEPTH + 2}`} shapeRendering="crispEdges">
            <defs>
              <linearGradient id="og-strata" x1="0" y1="0" x2="0" y2={ROWS} gradientUnits="userSpaceOnUse">
                {STRATA.flatMap(([row, colour], i) => {
                  const end = STRATA[i + 1]?.[0] ?? ROWS;
                  return [<stop key={`${row}a`} offset={row / ROWS} stopColor={colour} />, <stop key={`${row}b`} offset={end / ROWS} stopColor={colour} />];
                })}
              </linearGradient>
            </defs>
            <path d={RIM} transform="translate(-1 -1)" fill={C.pitch} />
            <path d={FACE} transform={`translate(0 ${DEPTH})`} fill="#4A2216" />
            <path d={FACE} transform="translate(0 1)" fill="#8A3A24" />
            {lamp.lit && WINDOWS.map(w => <rect key={w.x} x={w.x} y={w.y} width={w.w} height={w.h} fill={C.lamp} />)}
            {lamp.lit && WINDOWS.map(w => <rect key={`v${w.x}`} x={w.x + w.w / 2 - 0.25} y={w.y} width={0.5} height={w.h} fill="#3A2405" />)}
            {lamp.lit && WINDOWS.map(w => <rect key={`h${w.x}`} x={w.x} y={w.y + w.h / 2 - 0.25} width={w.w} height={0.5} fill="#3A2405" />)}
            <path d={FACE} fill="url(#og-strata)" />
            <path d={LIT} fill="#FFF8EA" />
          </svg>
          <div style={{ display: 'flex', marginTop: 24, padding: '6px 20px', background: 'rgba(11,8,6,0.66)', fontSize: 34, fontWeight: 700, color: C.text }}>Minecraft-heimur átta vina síðan sumarið 2024</div>
        </div>
        {/* the address and tonight's lantern, where the title screen keeps its menu */}
        <div style={{ position: 'absolute', left: 0, bottom: 64, width: 1200, display: 'flex', justifyContent: 'center', alignItems: 'stretch', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 28px', background: C.lamp, border: `4px solid ${C.pitch}`, boxShadow: `inset 4px 4px 0 #FFD27A, inset -4px -6px 0 #B8741E`, color: C.ink, fontWeight: 700, fontSize: 36 }}>{SERVER_IP}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '10px 24px', background: C.night2, border: `4px solid ${C.pitch}`, boxShadow: `inset 0 0 0 4px ${C.night4}` }}>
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
