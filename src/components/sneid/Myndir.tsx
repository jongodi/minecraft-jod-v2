'use client';

import '@/app/herbergi.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Plate } from '@/components/badlands/data';
import { useDialogFocus } from '@/components/badlands/hooks';
import { photoProps } from '@/components/badlands/photo';
import Herbergi from './Herbergi';
import type { Stadur } from './rum';

/** One picture, as large as the screen: over the wall it hangs on. */
function Staerri({ plate, at, of, onStep, onClose }: { plate: Plate; at: number; of: number; onStep: (step: 1 | -1) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); }
      else if (e.key === 'ArrowRight') onStep(1); else if (e.key === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onStep, onClose]);
  return (
    <div className="sn-staerri" role="dialog" aria-modal="true" aria-label={plate.title}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={plate.id} {...photoProps(plate.src, '100vw')} alt={`Skjáskot: ${plate.title}`} onClick={onClose} />
      <div className="sn-staerri__fotur">
        <p aria-live="polite"><b>{plate.title}</b><span>{plate.sub}</span></p>
        <div className="sn-rod">
          <button type="button" className="sn-hnappur sn-hnappur--or" onClick={() => onStep(-1)} aria-label="Fyrri mynd">←</button>
          <span>{at + 1} af {of}</span>
          <button type="button" className="sn-hnappur sn-hnappur--or" onClick={() => onStep(1)} aria-label="Næsta mynd">→</button>
          <button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Loka</button>
        </div>
      </div>
    </div>
  );
}

/** Myndir: the crew's screenshots, hung in frames, and a sign for every
    place on the map, which leads out to it. */
export default function Myndir({ plates, places, onPlace, onClose }: { plates: readonly Plate[]; places: readonly Stadur[]; onPlace: (index: number) => void; onClose: () => void }) {
  const [big, setBig] = useState<number | null>(null);
  const step = useCallback((d: 1 | -1) => setBig(b => (b === null ? b : (b + d + plates.length) % plates.length)), [plates.length]);
  const shut = useCallback(() => setBig(null), []);
  return (
    <Herbergi id="myndir" onClose={onClose}>
      <ul className="sn-rammar" data-hengt>
        {plates.map((p, i) => (
          <li key={p.id}>
            <button type="button" onClick={() => setBig(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...photoProps(p.src, i === 0 ? '(min-width: 1200px) min(76vw, 1200px), (min-width: 1001px) 92vw, (min-width: 640px) 45vw, 92vw' : '(min-width: 1000px) 400px, (min-width: 640px) 45vw, 92vw')} alt="" loading="lazy" />
              <span>{p.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="sn-stadir__heiti">Staðirnir í heiminum</h3>
      <ul className="sn-stadir" data-hengt>
        {places.map((s, i) => <li key={s.id}><button type="button" onClick={() => onPlace(i)}><b>{s.name}</b>{s.sub && <span>{s.sub}</span>}</button></li>)}
      </ul>
      {big !== null && plates[big] && <Staerri plate={plates[big]} at={big} of={plates.length} onStep={step} onClose={shut} />}
    </Herbergi>
  );
}
