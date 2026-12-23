'use client';

import { memo, useMemo, useRef, useState } from 'react';
import { baseUrl, mapAt, type BaseLink, type MapBounds } from '@/lib/base-links';
import viewerFiles from '@/lib/bluemap-viewer.json';
import { andList } from '@/lib/format';
import PlayerHead from '@/components/badlands/PlayerHead';
import { useLivePlayers } from '@/components/badlands/livePlayers';
import { CREW } from '@/components/badlands/data';
import { useDialogFocus } from '@/components/badlands/hooks';
import { GEOM, KORT_STORT, OPID, nearest, onKort, type Stadur } from './hlutir';

const MAIN_BOUNDS = (viewerFiles as { bounds?: MapBounds | null }).bounds ?? null;
/* a tap this far from a marker, in parts of the map's side, still means it */
const REACH = 0.09;

interface Props {
  places: readonly Stadur[];
  bases: readonly BaseLink[];
  current: number;
  online: boolean;
  onGo: (index: number) => void;
  onFly: (id: number) => void;
  onShare: (s: Stadur) => void;
  onClose: () => void;
}

/** The map held up in both hands. Every place is a marker on it; a tap goes
    there, and the hands go down. Who is in the game stands on it too. */
function StoraKort({ places, bases, current, online, onGo, onFly, onShare, onClose }: Props) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const [near, setNear] = useState<number | null>(null);
  const players = useLivePlayers(online, CREW);
  const marks = useMemo(() => places.flatMap((s, i) => (s.world ? [{ i, s, ...onKort(s.world) }] : [])), [places]);
  const shown = places[near ?? current];
  const spot = shown?.world ? mapAt(bases, MAIN_BOUNDS, shown.world) : null;

  const where = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { left: (e.clientX - r.left) / r.width, top: (e.clientY - r.top) / r.height };
  };
  return (
    <section className="h-opid" role="dialog" aria-label="Kort af heiminum">
      <div className="h-opid__tak">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="h-opid__hendur" src="/hendi/hendur.webp" alt="" width={2860} height={1609} draggable={false}
          style={{ '--x': GEOM.hendur.x / OPID.w, '--y': (GEOM.hendur.y - OPID.y) / OPID.w, '--w': GEOM.hendur.w / OPID.w } as React.CSSProperties} />
        <div className="h-opid__blad">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={KORT_STORT.src} alt="" width={KORT_STORT.size} height={KORT_STORT.size} draggable={false} />
          <div className="h-opid__pinnar"
            onPointerMove={e => { if (e.pointerType === 'mouse') setNear(nearest(marks, where(e), REACH)?.i ?? null); }}
            onPointerLeave={() => setNear(null)}
            onClick={e => { if (e.target === e.currentTarget) { const m = nearest(marks, where(e), REACH); if (m) onGo(m.i); } }}>
            {marks.map(m => (
              <button key={m.s.id} type="button" className={`h-pinni${m.i === current ? ' is-her' : ''}${m.i === near ? ' is-near' : ''}${m.off ? ' is-off' : ''}`}
                style={{ left: `${m.left * 100}%`, top: `${m.top * 100}%` }} aria-label={m.s.name} aria-current={m.i === current || undefined}
                onFocus={() => setNear(m.i)} onBlur={() => setNear(null)} onClick={() => onGo(m.i)}><i /></button>
            ))}
            {players.map(p => { const o = onKort(p); return <span key={p.name} className="h-inni" style={{ left: `${o.left * 100}%`, top: `${o.top * 100}%` }} title={p.name}><PlayerHead name={p.name} size={16} alt={`${p.name} er hér`} /></span>; })}
          </div>
        </div>
      </div>
      <div className="h-opid__fotur">
        <p aria-live="polite">
          <b>{shown ? shown.name : 'Veldu stað'}</b>
          {shown && <span>{shown.builders.length ? `Byggði: ${andList(shown.builders)}` : shown.sub}</span>}
        </p>
        <div className="h-rod">
          {shown?.world && spot === 'main' && <button type="button" className="h-hnappur" onClick={() => onFly(shown.id)}>Sjá í 3D</button>}
          {spot && spot !== 'main' && <a className="h-hnappur" href={baseUrl(spot.id)}>Sjá í 3D</a>}
          {shown && <button type="button" className="h-hnappur" onClick={() => onShare(shown)}>Deila</button>}
          <button ref={close} type="button" className="h-hnappur" onClick={onClose}>Loka</button>
        </div>
      </div>
    </section>
  );
}
export default memo(StoraKort);
