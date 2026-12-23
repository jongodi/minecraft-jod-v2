'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useDialogFocus } from '@/components/badlands/hooks';
import { TEIKNING, rum, type RumId } from './rum';

interface Props {
  id: RumId;
  onClose: () => void;
  /** on the name's line: a way to the full page, a count */
  aside?: ReactNode;
  /** what moves in front of the wall: the cave's fire */
  front?: ReactNode;
  children: ReactNode;
}

const url = (id: RumId, n: string) => `url("/sneid/rum/${id}-${n}${TEIKNING}")`;
/** A room's pictures, for the wide view (b) and the tall one (h): the room
    itself in two sizes, and the mask of what stands in front of its wall. */
const myndir = (id: RumId) => ({
  '--b1': url(id, 'b1.avif'), '--b2': url(id, 'b2.avif'), '--bm': url(id, 'bm.webp'),
  '--h1': url(id, 'h1.avif'), '--h2': url(id, 'h2.avif'), '--hm': url(id, 'hm.webp'),
}) as CSSProperties;

/** A room in the earth, stood in. The room is a picture, built of the same
    blocks as the one seen in the rock (scripts/sneid/opin.py), and it is
    there twice: once behind what hangs on the wall, and once in front of it,
    cut down to what stands before the wall. So the visitor goes down along
    the wall, and a note goes in behind the barrel. Escape leads up. */
export default function Herbergi({ id, onClose, aside, front, children }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const { name } = rum(id);
  return (
    <section className={`sn-rum sn-rum--${id}`} role="dialog" aria-label={name} style={myndir(id)}>
      <div className="sn-rum__salur">
        <div className="sn-rum__veggur" aria-hidden="true" />
        <div className="sn-rum__framan" aria-hidden="true"><i />{front}</div>
        <header className="sn-rum__haus">
          <h2>{name}</h2>
          <div className="sn-rod">{aside}<button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Upp</button></div>
        </header>
        <div className="sn-rum__innihald">{children}</div>
      </div>
    </section>
  );
}
