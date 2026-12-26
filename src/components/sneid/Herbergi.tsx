'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useDialogFocus } from '@/components/badlands/hooks';
import { hengja } from './hengja';
import { TEIKNING, rum, type RumId, type Utlit } from './rum';

interface Props {
  id: RumId;
  /** the room's picture, when it is not as it usually is: the cave with its fire out */
  utlit?: Utlit;
  onClose: () => void;
  /** on the name's line: a way to the full page, a count */
  aside?: ReactNode;
  /** what moves in front of the wall: the cave's fire */
  front?: ReactNode;
  /** what stands before the wall and behind what hangs on it */
  back?: ReactNode;
  children: ReactNode;
}

const url = (id: Utlit, n: string) => `url("/sneid/rum/${id}-${n}${TEIKNING}")`;
/** A room's pictures, for the wide view (b) and the tall one (h): the room
    itself in two sizes, and the mask of what stands in front of its wall. */
const myndir = (id: RumId, utlit: Utlit) => ({
  '--b1': url(utlit, 'b1.avif'), '--b2': url(utlit, 'b2.avif'), '--bm': url(id, 'bm.webp'),
  '--h1': url(utlit, 'h1.avif'), '--h2': url(utlit, 'h2.avif'), '--hm': url(id, 'hm.webp'),
}) as CSSProperties;

/** A room in the earth, stood in. The room is a picture, built of the same
    blocks as the one seen in the rock (scripts/sneid/opin.py), and it is
    there twice: once behind what hangs on the wall, and once in front of it,
    cut down to what stands before the wall. So the visitor goes down along
    the wall, and a note goes in behind the barrel. A list marked `data-hengt`
    is hung so that the ledge cuts nothing written in it. Escape leads up. */
export default function Herbergi({ id, utlit = id, onClose, aside, front, back, children }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const { name } = rum(id);
  const room = useRef<HTMLElement>(null), wall = useRef<HTMLElement>(null), inni = useRef<HTMLDivElement>(null);
  useEffect(() => hengja(room.current!, inni.current!, () => {
    const el = room.current!, w = wall.current!, top = el.getBoundingClientRect().top;
    const before = [...el.querySelectorAll('.sn-rum__fyrir')].map(f => f.getBoundingClientRect()).filter(r => r.height).map(r => ({ top: r.top - top, foot: r.bottom - top, left: r.left, right: r.right }));
    return { under: w.offsetTop, ledge: w.offsetTop + w.offsetHeight, before };
  }), []);
  return (
    <section className={`sn-rum sn-rum--${id}`} role="dialog" aria-label={name} style={myndir(id, utlit)} ref={room}>
      <i ref={wall} className="sn-rum__milli" aria-hidden="true" />
      <div className="sn-rum__salur">
        <div className="sn-rum__veggur" aria-hidden="true">{back}</div>
        <div className="sn-rum__framan" aria-hidden="true"><i /><span className="sn-rum__fyrir" /><span className="sn-rum__fyrir" />{front}</div>
        <header className="sn-rum__haus">
          <h2>{name}</h2>
          <div className="sn-rod">{aside}<button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Upp</button></div>
        </header>
        <div className="sn-rum__innihald" ref={inni}>{children}</div>
      </div>
    </section>
  );
}
