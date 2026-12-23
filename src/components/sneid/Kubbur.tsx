'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW } from '@/components/badlands/data';
import { useLivePlayers } from '@/components/badlands/livePlayers';
import { svif, type Syn, type Svif } from '@/effects/svif';
import { HALLI, LJOS, RUM, TEIKNING, TILE, innan, mal, midja, nofn, op, varpa, type Ljos, type Op, type RumId, type Snid, type Stadur } from './rum';

const SNID: readonly Snid[] = ['breid', 'mjo'];
/** The narrow cut is for a screen that stands on end; the stylesheet draws the same line. */
export const NARROW = '(max-aspect-ratio: 4/5)';
const vars = (o: Record<string, string | number | undefined>) => o as React.CSSProperties;
const px = (n: number) => +n.toFixed(2);

const set = (s: Snid, l: Ljos) => mal(s).widths.map(w => `/sneid/${s}-${l}-${w}.webp${TEIKNING} ${w}w`).join(', ');
/* asked for a little smaller than it is drawn: the blocks are soft-edged from afar, and close up the tiles take over */
const SIZES: Record<Snid, string> = { breid: 'min(82vw, 102vh)', mjo: 'min(90vw, 50vh)' };

/** One light's picture of the whole block, the cut for the screen it is on. */
function Mynd({ light, first, onLoad }: { light: Ljos; first: boolean; onLoad: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const told = useRef(onLoad);
  useEffect(() => { told.current = onLoad; }, [onLoad]);
  /* one that came from the cache is done before React listens */
  useEffect(() => { if (img.current?.complete && img.current.naturalWidth) told.current(); }, []);
  return (
    <picture>
      <source media={NARROW} srcSet={set('mjo', light)} sizes={SIZES.mjo} />
      <img ref={img} src={`/sneid/breid-${light}-1200.webp${TEIKNING}`} srcSet={set('breid', light)} sizes={SIZES.breid} draggable={false}
        alt={first ? 'Bærinn á JOÐ, skorinn út úr heiminum niður að berggrunni, með herbergjum í jörðinni' : ''} decoding={first ? 'sync' : 'async'} fetchPriority={first ? 'high' : 'low'} onLoad={onLoad} />
    </picture>
  );
}

/** The parts of the picture the screen is looking at, drawn sharp, once the view is near enough to need them. */
function Flisar({ snid, light, seen }: { snid: Snid; light: Ljos; seen: readonly number[] }) {
  const g = mal(snid);
  return seen.map(n => {
    const r = Math.floor(n / 100), c = n % 100;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={`${snid}-${n}`} className="sn-flis" src={`/sneid/${snid}/${light}/${r}-${c}.webp${TEIKNING}`} alt="" draggable={false} decoding="async"
        onLoad={e => e.currentTarget.classList.add('is-in')}
        style={{ left: `${(c * TILE * 100) / g.pw}%`, top: `${(r * TILE * 100) / g.ph}%`, width: `${(TILE * 100) / g.pw}%`, height: `${(TILE * 100) / g.ph}%` }} />
    );
  });
}

/** Which tiles lie on the screen. */
export function sjast(snid: Snid, s: Syn, r: { x: number; y: number; w: number; h: number; sw: number; sh: number }): number[] {
  const g = mal(snid), e = (r.w * s.k) / g.pw, x = -(r.x + s.x) / e, y = -(r.y + s.y) / e;
  const inn = (i: number, from: number, span: number) => (i + 1) * TILE > from && i * TILE < from + span;
  return g.tiles.filter(n => inn(n % 100, x, r.sw / e) && inn(Math.floor(n / 100), y, r.sh / e));
}

export interface KubburProps {
  places: readonly Stadur[];
  chosen: number | null;
  /** the lights whose pictures are asked for, and how much of each is laid over the one below */
  lights: readonly Ljos[];
  weight: Record<Ljos, number>;
  onLight: (l: Ljos) => void;
  online: boolean;
  onPlace: (index: number) => void;
  onRoom: (id: RumId) => void;
  onPortal: () => void;
  onNear: (id: string) => void;
  onAway: (away: boolean) => void;
  /** handed the way to move the view once it is there, and null when it goes */
  onReady: (view: Svif | null) => void;
  /** what else stands on the block (the day's Yule Lad) */
  children?: React.ReactNode;
}

const face = (o: Op) => ({ u: o.u, v: o.v, w: o.w, h: o.h, s: o.right ? -HALLI : HALLI });

/** The block itself: the picture, the rooms in its side, the names over its
    roofs and whoever is in the game, where they stand. */
function Kubbur({ places, chosen, lights, weight, onLight, online, onPlace, onRoom, onPortal, onNear, onAway, onReady, children }: KubburProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [snid, setSnid] = useState<Snid>('breid');
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState<readonly number[]>([]);
  const cut = useRef<Snid>('breid');
  const away = useRef(onAway);
  useEffect(() => { away.current = onAway; }, [onAway]);

  useEffect(() => {
    const q = window.matchMedia(NARROW);
    const read = () => { cut.current = q.matches ? 'mjo' : 'breid'; setSnid(cut.current); };
    read();
    q.addEventListener('change', read);
    const s = svif(stage.current!, {
      blocks: () => mal(cut.current).pw,
      onView: (now, r) => {
        const perBlock = (r.w * now.k) / mal(cut.current).pw;
        setNear(now.k > 1.7);
        away.current(now.k > 1.05);
        /* the sharpest whole picture has five pixels to a block, or four and a half on a phone */
        const list = perBlock * Math.min(2, window.devicePixelRatio) > 4.6 && now.k > 1.2 ? sjast(cut.current, now, r) : [];
        setSeen(was => (was.length === list.length && was.every((n, i) => n === list[i]) ? was : list));
      },
    });
    onReady(s);
    return () => { q.removeEventListener('change', read); s.stop(); onReady(null); };
  }, [onReady]);

  const names = useMemo(() => {
    const [b, m] = SNID.map(s => new Map(nofn(s, places).map(n => [n.id, n])));
    return places.flatMap((p, i) => {
      const w = b.get(p.id), t = m.get(p.id);
      return w || t ? [{ p, i, w, t }] : [];
    });
  }, [places]);
  const players = useLivePlayers(online, CREW);
  const inn = players.filter(p => innan('breid', p));

  const mouth = (id: RumId | 'gatt') => {
    const b = face(op('breid', id)), m = face(op('mjo', id));
    return vars({ '--bu': b.u, '--bv': b.v, '--bw': b.w, '--bh': b.h, '--mu': m.u, '--mv': m.v, '--mw': m.w, '--mh': m.h, '--s': b.s });
  };
  const over = (id: RumId | 'gatt') => { const o = op('breid', id), m = midja(o); return vars({ '--bu': px(m.u), '--bv': px(m.v - o.h / 2 + 2) }); };

  return (
    <div ref={stage} className={`sn-svid${near ? ' er-nar' : ''}`}>
      <div className="sn-kubbur" data-svif="mynd">
        {LJOS.filter(l => lights.includes(l)).map((l, i) => (
          <div key={l} className="sn-ljos" style={{ opacity: weight[l] }}>
            <Mynd light={l} first={i === 0} onLoad={() => onLight(l)} />
            {weight[l] > 0 && seen.length > 0 && <Flisar snid={snid} light={l} seen={seen} />}
          </div>
        ))}
        {RUM.map(r => (
          <button key={r.id} type="button" className="sn-op" style={mouth(r.id)} aria-label={r.name} onClick={() => onRoom(r.id)} onPointerEnter={() => onNear(r.id)} onFocus={() => onNear(r.id)} />
        ))}
        <button type="button" className="sn-op sn-op--gatt" style={mouth('gatt')} aria-label="Gáttin: heimurinn í þrívídd" onClick={onPortal} onPointerEnter={() => onNear('flug')} onFocus={() => onNear('flug')} />
      </div>
      <div className="sn-nofn" data-svif="nofn">
        {RUM.map(r => <span key={r.id} className="sn-rumnafn" style={over(r.id)} aria-hidden="true">{r.name}</span>)}
        <span className="sn-rumnafn sn-rumnafn--gatt" style={over('gatt')} aria-hidden="true">Gáttin</span>
        {names.map(({ p, i, w, t }) => (
          <button key={p.id} type="button" className={`sn-nafn${w ? '' : ' er-bara-mjo'}${t ? '' : ' er-bara-breid'}${w?.late ? ' er-seint-breid' : ''}${t?.late ? ' er-seint-mjo' : ''}`} aria-pressed={chosen === i}
            style={vars({ '--bu': w?.u, '--bv': w?.v, '--bl': w?.l, '--bo': w?.o || undefined, '--mu': t?.u, '--mv': t?.v, '--ml': t?.l, '--mo': t?.o || undefined })} onClick={() => onPlace(i)}>
            <b>{p.name}</b>
          </button>
        ))}
        {inn.map(p => {
          const b = varpa('breid', p), m = innan('mjo', p) ? varpa('mjo', p) : null;
          return (
            <span key={p.name} className={`sn-inni${m ? '' : ' er-bara-breid'}`} style={vars({ '--bu': px(b.u), '--bv': px(b.v), '--mu': m ? px(m.u) : undefined, '--mv': m ? px(m.v) : undefined })}>
              <b>{p.name}</b><PlayerHead name={p.name} size={24} alt="" />
            </span>
          );
        })}
        {children}
      </div>
    </div>
  );
}
export default memo(Kubbur);
