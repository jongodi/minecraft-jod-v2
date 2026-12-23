'use client';

import { useRef, type ReactNode } from 'react';
import { useDialogFocus } from '@/components/badlands/hooks';
import { rum, type RumId } from './rum';

interface Props {
  id: RumId;
  onClose: () => void;
  /** on the sign's line: a way to the full page, a count */
  aside?: ReactNode;
  /** what stands on the floor */
  floor?: ReactNode;
  children: ReactNode;
}

/** A room in the earth, seen from the front where the block is cut: stone
    round it, a ceiling with lanterns, its name on a sign that hangs from it,
    what the room is for on its back wall, and a floor. As deep as it needs
    to be: the visitor goes down through it, and Escape or the ladder leads up. */
export default function Herbergi({ id, onClose, aside, floor, children }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const { name } = rum(id);
  return (
    <section className={`sn-rum sn-rum--${id}`} role="dialog" aria-label={name}>
      <div className="sn-rum__salur">
        <i className="sn-ljosker" aria-hidden="true" /><i className="sn-ljosker" aria-hidden="true" /><i className="sn-ljosker" aria-hidden="true" />
        <header className="sn-rum__haus">
          <h2 className="sn-skilti">{name}</h2>
          <div className="sn-rod">{aside}<button ref={close} type="button" className="sn-hnappur sn-hnappur--upp" onClick={onClose}><i aria-hidden="true" />Upp</button></div>
        </header>
        <div className="sn-rum__innihald">{children}</div>
        <div className="sn-rum__golf" aria-hidden="true">{floor}</div>
      </div>
    </section>
  );
}
