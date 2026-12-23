'use client';

import type { ReactNode } from 'react';
import type Link from 'next/link';
import Mynd from './Mynd';
import { HLUTIR, type HlutId } from './hlutir';

/* on a phone the hotbar holds the first four, a fifth, and the way to the rest */
const FIMM = 4;

interface Props {
  held: HlutId;
  /** how many of a thing there are, written on its slot as the game writes a stack's count */
  counts?: Partial<Record<HlutId, number>>;
  /** the most wanted's own head on the wanted slot, once it is known */
  haus?: ReactNode;
  onUse: (id: HlutId) => void;
  /** the pointer or the keyboard has come to a slot */
  onNear?: (id: HlutId) => void;
  onMore: () => void;
  more?: boolean;
  /** on the pages beside the front page each slot is a link to where it leads */
  href?: (id: HlutId) => string | null;
  /** next/link, handed in by those pages: the front page has no use for it and need not carry it */
  link?: typeof Link;
}

/** The hotbar: the site's menu, on every page, one slot to a key. */
export default function Belti({ held, counts = {}, haus, onUse, onNear, onMore, more = false, href, link: To }: Props) {
  /* on a phone the fifth slot is what was last taken out of the inventory */
  const at = HLUTIR.findIndex(h => h.id === held);
  const fifth = at >= FIMM ? at : FIMM;
  return (
    <nav className="h-belti" aria-label="Það sem þú heldur á">
      {HLUTIR.map((h, i) => {
        const n = counts[h.id] ?? 0;
        const all = {
          className: `h-holf${i >= FIMM && i !== fifth ? ' h-holf--adrir' : ''}`,
          'aria-keyshortcuts': String(i + 1),
          'aria-label': n ? `${h.name}, ${n}${h.id === 'taflan' ? ' nýtt' : ''}` : h.name,
          title: h.name,
          onPointerEnter: () => onNear?.(h.id),
          onFocus: () => onNear?.(h.id),
        };
        const inner = <>
          {h.id === 'eftirlyst' && haus ? haus : <Mynd n={h.icon} />}
          {n > 0 && <span className={`h-holf__tala${h.id === 'taflan' ? ' h-holf__tala--ny' : ''}`} aria-hidden="true">{n}</span>}
        </>;
        const to = href?.(h.id);
        return to && To
          ? <To key={h.id} {...all} href={to} prefetch={false} aria-current={h.id === held ? 'page' : undefined}>{inner}</To>
          : <button key={h.id} {...all} type="button" aria-pressed={h.id === held} onClick={() => onUse(h.id)}>{inner}</button>;
      })}
      <button type="button" className="h-holf h-holf--meira" aria-label="Birgðir" aria-expanded={more} onClick={onMore}><i /><i /><i /></button>
    </nav>
  );
}
