import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CREW, SERVER_IP, SITE_NAME } from '@/components/badlands/data';
import { getStatus } from '@/lib/server-status';

/* Drawn afresh every minute: the card a pasted link shows is the block in its
   sky (public/sneid/deiling.jpg, made by scripts/sneid/taekn.py), and beside
   it whether the server is on and who is in, so a link in a chat says it too. */
export const revalidate = 60;

export const alt = `${SITE_NAME} · Minecraft-heimurinn okkar. ${SERVER_IP}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** What is said of the server tonight: the word, the line under it, and whether it is on. */
async function tonight(): Promise<{ word: string; row: string; on: boolean }> {
  try {
    const s = await getStatus({ live: false });
    const crew = new Set(CREW.map(n => n.toLowerCase()));
    const inside = (s.players?.list ?? []).map(p => p.name).filter(n => crew.has(n.toLowerCase()));
    if (s.online) return { word: 'Kveikt á þjóninum', row: inside.length ? `${inside.length} inni: ${inside.join(', ')}` : 'enginn inni enn, en það er opið', on: true };
    const last = s.lastOnline ? new Date(s.lastOnline.at) : null;
    const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];
    return { word: 'Slökkt á þjóninum', row: last ? `síðast kveikt ${last.getUTCDate()}. ${months[last.getUTCMonth()]}` : 'enginn inni', on: false };
  } catch {
    return { word: 'Minecraft-heimurinn okkar', row: 'síðan sumarið 2024', on: false };
  }
}

const SHADE = '4px 4px 0 rgba(14, 24, 58, 0.6)';

export default async function Image() {
  const [now, picture, font] = await Promise.all([
    tonight(),
    readFile(join(process.cwd(), 'public/sneid/deiling.jpg')),
    readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf')),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur', color: '#fff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/jpeg;base64,${picture.toString('base64')}`} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ position: 'absolute', left: 56, top: 56, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', fontSize: 80, lineHeight: 1.1, textShadow: SHADE }}>{SITE_NAME}</div>
          <div style={{ display: 'flex', marginTop: 8, fontSize: 32, lineHeight: 1.25, textShadow: SHADE }}>Heimur vinahópsins</div>
        </div>
        <div style={{ position: 'absolute', left: 56, bottom: 56, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '20px 28px 14px', background: '#1f2a44', borderTop: '4px solid #4a5d8c', borderLeft: '4px solid #4a5d8c', borderRight: '4px solid #111828', borderBottom: '4px solid #111828' }}>
          <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.25, color: now.on ? '#a6ff8a' : '#fff' }}>{now.word}</div>
          <div style={{ display: 'flex', fontSize: 24, lineHeight: 1.35, color: '#b9c6e6' }}>{now.row}</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }] },
  );
}
