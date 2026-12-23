'use client';

import { useRef } from 'react';
import { baseUrl, mapAt, type BaseLink, type MapBounds } from '@/lib/base-links';
import viewerFiles from '@/lib/bluemap-viewer.json';
import { andList } from '@/lib/format';
import { photoProps } from '@/components/badlands/photo';
import { useDialogFocus } from '@/components/badlands/hooks';
import type { Stadur } from './rum';

const MAIN_BOUNDS = (viewerFiles as { bounds?: MapBounds | null }).bounds ?? null;

interface Props {
  place: Stadur;
  bases: readonly BaseLink[];
  onStep: (step: 1 | -1) => void;
  onFly: () => void;
  onShare: () => void;
  onClose: () => void;
}

/** A place, come to: its picture, who built it, where it stands in the game, and the way into the 3D world there. */
export default function Stadarspjald({ place, bases, onStep, onFly, onShare, onClose }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const spot = place.world ? mapAt(bases, MAIN_BOUNDS, place.world) : null;
  return (
    <section className="sn-spjald sn-plata" role="dialog" aria-label={place.name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {place.photo && <img key={place.id} {...photoProps(place.photo, '(max-aspect-ratio: 4/5) 100vw, 400px')} alt={`Skjáskot: ${place.name}`} />}
      <button ref={close} type="button" className="sn-loka" onClick={onClose} aria-label={`Loka: ${place.name}`}>✕</button>
      <div className="sn-spjald__ord">
        <h2>{place.name}</h2>
        {place.sub && <p>{place.sub}</p>}
        {place.builders.length > 0 && <p className="sn-dauft">Byggði: {andList(place.builders)}</p>}
        {place.world && <p className="sn-dauft">{place.world.x} / {place.world.y} / {place.world.z}</p>}
      </div>
      <div className="sn-rod">
        {spot === 'main' && <button type="button" className="sn-hnappur" onClick={onFly}>Sjá í 3D</button>}
        {spot && spot !== 'main' && <a className="sn-hnappur" href={baseUrl(spot.id)}>Sjá í 3D</a>}
        <button type="button" className="sn-hnappur" onClick={onShare}>Deila</button>
        <span className="sn-rod sn-rod--thett">
          <button type="button" className="sn-hnappur sn-hnappur--or" onClick={() => onStep(-1)} aria-label="Fyrri staður">←</button>
          <button type="button" className="sn-hnappur sn-hnappur--or" onClick={() => onStep(1)} aria-label="Næsti staður">→</button>
        </span>
      </div>
    </section>
  );
}
