'use client';

import { useRef, type ReactNode } from 'react';
import { useDialogFocus } from '@/components/badlands/hooks';
import { rum, type RumId } from './rum';

interface Props {
  id: RumId;
  onClose: () => void;
  /** on the name's line: a way to the full page, a count */
  aside?: ReactNode;
  /** what stands on the floor */
  floor?: ReactNode;
  children: ReactNode;
}

/** A room in the earth, stood in: its own wall fills the screen, under a
    beam and over a floor, and what the room is for is on the wall. As deep as
    it needs to be: the visitor goes down through it, and Escape leads up. */
export default function Herbergi({ id, onClose, aside, floor, children }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const { name } = rum(id);
  return (
    <section className={`sn-rum sn-rum--${id}`} role="dialog" aria-label={name}>
      <div className="sn-rum__salur">
        <header className="sn-rum__haus">
          <h2>{name}</h2>
          <div className="sn-rod">{aside}<button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Upp</button></div>
        </header>
        <div className="sn-rum__innihald">{children}</div>
        <div className="sn-rum__golf" aria-hidden="true">{floor}</div>
      </div>
    </section>
  );
}
