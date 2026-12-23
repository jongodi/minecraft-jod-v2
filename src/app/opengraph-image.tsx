import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CREW, SERVER_IP, SITE_NAME } from '@/components/badlands/data';
import { getStatus } from '@/lib/server-status';

/* Drawn afresh every minute: the card a pasted link shows is the front page
   as it opens, with the boss bar over it saying whether the server is on and
   who is in, so a link in a chat says it too. The page itself is a picture
   taken of it (public/hendi/deiling.jpg). */
export const revalidate = 60;

export const alt = `${SITE_NAME} · Minecraft-heimurinn okkar. ${SERVER_IP}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** What the boss bar says tonight: the word, the line under it and how full the bar is. */
async function tonight(): Promise<{ word: string; row: string; part: number }> {
  try {
    const s = await getStatus({ live: false });
    const crew = new Set(CREW.map(n => n.toLowerCase()));
    const inside = (s.players?.list ?? []).map(p => p.name).filter(n => crew.has(n.toLowerCase()));
    if (s.online) return { word: 'Kveikt á þjóninum', row: inside.length ? `${inside.length} inni: ${inside.join(', ')}` : 'enginn inni enn, en það er opið', part: Math.max(0.12, inside.length / CREW.length) };
    const last = s.lastOnline ? new Date(s.lastOnline.at) : null;
    const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];
    return { word: 'Slökkt á þjóninum', row: last ? `síðast kveikt ${last.getUTCDate()}. ${months[last.getUTCMonth()]}` : 'enginn inni', part: 0 };
  } catch {
    return { word: 'Minecraft-heimurinn okkar', row: SERVER_IP, part: 0 };
  }
}

const SHADE = '3px 3px 0 #3f3f3f';

export default async function Image() {
  const [now, picture, font] = await Promise.all([
    tonight(),
    readFile(join(process.cwd(), 'public/hendi/deiling.jpg')),
    readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf')),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur', color: '#fff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/jpeg;base64,${picture.toString('base64')}`} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ position: 'absolute', left: 300, top: 14, width: 600, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.1, textShadow: SHADE }}>{now.word}</div>
          <div style={{ display: 'flex', width: 600, height: 24, marginTop: 6, padding: 4, background: '#000' }}>
            <div style={{ display: 'flex', width: 592, height: 16, background: '#26262b' }}>
              <div style={{ display: 'flex', width: Math.round(592 * now.part), height: 16, background: '#61c93f' }} />
            </div>
          </div>
          <div style={{ display: 'flex', marginTop: 6, fontSize: 24, lineHeight: 1.1, textShadow: SHADE }}>{now.row}</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }] },
  );
}
