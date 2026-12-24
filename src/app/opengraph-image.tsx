import { CREW, HEITI, SERVER_IP } from '@/components/badlands/data';
import { Letters, behind, card } from '@/lib/card';
import { getStatus } from '@/lib/server-status';

/* Drawn afresh every minute: the card a pasted link shows is the block in its
   sky (public/sneid/deiling.jpg, made by scripts/sneid/taekn.py), and beside
   it whether the server is on and who is in, so a link in a chat says it too. */
export const revalidate = 60;

export const alt = `${HEITI}. ${SERVER_IP}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

/** What is said of the server tonight: the word, and the line under it. */
async function tonight(): Promise<string> {
  try {
    const s = await getStatus({ live: false });
    const crew = new Set(CREW.map(n => n.toLowerCase()));
    const inside = (s.players?.list ?? []).map(p => p.name).filter(n => crew.has(n.toLowerCase()));
    if (s.online) return inside.length ? `${inside.length} inni: ${inside.join(', ')}` : 'Kveikt á þjóninum';
    const last = s.lastOnline ? new Date(s.lastOnline.at) : null;
    const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];
    return last ? `Slökkt, síðast kveikt ${last.getUTCDate()}. ${months[last.getUTCMonth()]}` : 'Slökkt á þjóninum';
  } catch {
    return '';
  }
}

export default async function Image() {
  const [now, sky] = await Promise.all([tonight(), behind('deiling.jpg')]);
  /* the title is on the block; what is said is where to go and who is there, in the open sky under the block's far corner */
  return card(sky, (
    <div style={{ position: 'absolute', right: 48, bottom: 40, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      <Letters size={40} px={3}>{SERVER_IP}</Letters>
      {now && <Letters size={32} px={3} style={{ marginTop: 10 }}>{now}</Letters>}
    </div>
  ));
}
