'use client';

import { useEffect, useRef } from 'react';
import type { Plate } from '@/components/badlands/data';
import { useDialogFocus } from '@/components/badlands/hooks';

/** Myndir: the camera is up and each screenshot is the whole world, one
    after another. The scene behind draws the picture itself (Hendi.tsx). */
export default function Myndir({ plates, at, onTurn, onClose }: { plates: readonly Plate[]; at: number; onTurn: (step: 1 | -1) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') onTurn(1); else if (e.key === 'ArrowLeft') onTurn(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onTurn]);
  const p = plates[at];
  if (!p) return null;
  return (
    <section className="h-myndir" role="dialog" aria-label="Myndir úr heiminum">
      <div className="h-myndir__rammi" aria-hidden="true" />
      <div className="h-myndir__fotur">
        <p aria-live="polite"><b>{p.title}</b><span>{p.sub}</span></p>
        <div className="h-rod">
          <button type="button" className="h-hnappur h-hnappur--or" onClick={() => onTurn(-1)} aria-label="Fyrri mynd">←</button>
          <span className="h-myndir__tala">{at + 1} af {plates.length}</span>
          <button type="button" className="h-hnappur h-hnappur--or" onClick={() => onTurn(1)} aria-label="Næsta mynd">→</button>
          <button ref={close} type="button" className="h-hnappur" onClick={onClose}>Loka</button>
        </div>
      </div>
    </section>
  );
}
