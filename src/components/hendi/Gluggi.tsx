'use client';

import { useRef, type ReactNode } from 'react';
import { useDialogFocus } from '@/components/badlands/hooks';

interface Props {
  title: string;
  onClose: () => void;
  /** beside the title: a way to the full page, a count */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A window over the world, as the game opens a chest: the world stays behind
    it, the hotbar under it, and Escape, the ✕ or Back closes it. */
export default function Gluggi({ title, onClose, aside, className, children }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  return (
    <section className={`h-gluggi${className ? ` ${className}` : ''}`} role="dialog" aria-label={title}>
      <header className="h-gluggi__haus">
        <h2>{title}</h2>
        {aside}
        <button ref={close} type="button" className="h-loka" onClick={onClose} aria-label={`Loka: ${title}`}>✕</button>
      </header>
      <div className="h-gluggi__innihald">{children}</div>
    </section>
  );
}
