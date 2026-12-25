/* What a note says for each thing on the notice board: who, what happened,
   and where it leads. The board's own page draws every item in full
   (src/components/board); the room in the block gives the gist and the link. */
import type { BoardItem } from '@/lib/board-types';
import { andList, formatNumber, plural } from '@/lib/format';
import { formatDate } from '@/lib/format';

export interface Lina { id: string; who: string | null; text: string; when: string; href: string; photo: string | null }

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

export function lina(i: BoardItem): Lina {
  const photo = i.kind === 'post' ? i.entry.photos[0]?.filename ?? null : i.kind === 'photo' || i.kind === 'place' ? i.photo : null;
  const href = i.kind === 'place' ? `/stadur/${i.placeId}` : i.kind === 'photo' && i.placeId !== null ? `/stadur/${i.placeId}` : i.kind === 'shelf' ? '#hillan'
    : i.kind === 'post' ? `/crew/${i.who}#${i.entry.id}` : '/taflan';
  return { id: i.id, who: NAMED.has(i.kind) ? i.who : null, text: ordin(i), when: formatDate(i.at), href, photo };
}

/** How tall a note is, near enough to lay them out by: a picture, a line of
    the date, and the words at some 26 letters to a line, four lines at most. */
const haed = (l: Lina) => (l.photo ? 8.5 : 0) + 3.5 + Math.min(4, Math.ceil(((l.who?.length ?? 0) + l.text.length + 1) / 26));

/* what the server says by itself: news, but nobody made it */
const SJALFKRAFA = new Set<BoardItem['kind']>(['shelf', 'version', 'synced', 'painted', 'advancement', 'milestone']);

/** Which of them hangs largest: the newest that one of the crew did, or a
    place in the world. A pack that was updated never takes that room from a
    friend's picture; with nothing else on the board, it is the newest. */
export const fremst = (items: readonly BoardItem[]): number => Math.max(0, items.findIndex(i => !SJALFKRAFA.has(i.kind)));

/** How far down the largest reaches, over the two columns it has. */
export const haedFremst = (l: Lina) => (l.photo ? 14.5 : 0) + 5 + 1.6 * Math.min(6, Math.ceil(((l.who?.length ?? 0) + l.text.length + 1) / 38));

/** The notes in `n` columns, newest first: each goes up where there is most
    room, so the newest are along the top of the wall whatever they hold.
    `from` is what hangs in the first columns already. */
export function dalkar(lines: readonly Lina[], n: number, from: readonly number[] = []): Lina[][] {
  const cols: Lina[][] = Array.from({ length: n }, () => []), down = cols.map((_, i) => from[i] ?? 0);
  for (const l of lines) { const i = down.indexOf(Math.min(...down)); cols[i].push(l); down[i] += haed(l); }
  return cols;
}
