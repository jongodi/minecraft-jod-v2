/* What each thing on the notice board is in one line: who, and what happened.
   The board's page draws every item in full (src/components/board); the
   block says the newest of them at the board's door. */
import type { BoardItem } from '@/lib/board-types';
import { andList, formatNumber, plural } from '@/lib/format';

export interface Lina { who: string | null; text: string }

const quote = (s: string) => (s.trim() ? `„${s.trim()}“` : '');

/** The words, without the name in front of them. */
export function ordin(i: BoardItem): string {
  switch (i.kind) {
    case 'post': {
      const e = i.entry;
      if (e.bounty) return `óskar eftir: ${e.text.trim()}`;
      if (e.poll) return `spyr: ${e.text.trim()}`;
      if (e.text.trim()) return e.text.trim();
      const n = e.photos.length;
      return `hengdi upp ${n === 1 ? 'mynd' : `${n} ${plural(n, 'mynd', 'myndir')}`}`;
    }
    case 'fire': return i.cancelled ? `slökkti bálið ${quote(i.note)}`.trim() : `kveikti bál ${quote(i.note)}`.trim();
    case 'decided': return `Kvöldið ${quote(i.note)} er ákveðið`.replace('  ', ' ');
    case 'held': return i.came.length ? `${andList(i.came)} ${plural(i.came.length, 'mætti', 'mættu')} á spilakvöld` : 'Spilakvöldið er liðið';
    case 'advancement': return i.list.length === 1 ? `hefur áunnið sér [${i.list[0].title}]` : `hefur áunnið sér ${i.list.length} ${plural(i.list.length, 'afrek', 'afrek')}, síðast [${i.list[i.list.length - 1].title}]`;
    case 'milestone': {
      const n = formatNumber(i.mark);
      return { hours: `hefur verið ${n} ${plural(i.mark, 'klukkustund', 'klukkustundir')} í heiminum`, deaths: `dó í ${n}. sinn`, mobs: `hefur fellt ${n} ${plural(i.mark, 'veru', 'verur')}`, km: `hefur farið ${n} km á eigin fótum` }[i.what];
    }
    case 'place': return `Nýr staður á kortinu: ${i.label}`;
    case 'photo': return i.label ? `Ný mynd af heiminum: ${i.label}` : `Ný mynd af heiminum${i.title ? `: ${i.title}` : ''}`;
    case 'painted': return 'Kortið var teiknað upp á nýtt';
    case 'synced': return 'Þrívíddarkortið var uppfært';
    case 'version': return `Þjónninn er kominn í ${i.to}`;
    case 'shelf': return i.packs.length === 1 ? `${i.packs[0].added ? 'Nýr pakki á hillunni' : 'Pakki uppfærður'}: ${i.packs[0].name}` : `${i.packs.length} ${plural(i.packs.length, 'pakki', 'pakkar')} á hillunni ${plural(i.packs.length, 'breyttist', 'breyttust')}`;
  }
}

/* the kinds whose words begin with the name of whoever did it */
const NAMED = new Set<BoardItem['kind']>(['post', 'fire', 'advancement', 'milestone']);

export const lina = (i: BoardItem): Lina => ({ who: NAMED.has(i.kind) ? i.who : null, text: ordin(i) });
