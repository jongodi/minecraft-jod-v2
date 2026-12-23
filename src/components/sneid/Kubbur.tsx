'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW } from '@/components/badlands/data';
import { useLivePlayers } from '@/components/badlands/livePlayers';
import { svif, type Syn, type Svif } from '@/effects/svif';
import { HALLI, LJOS, RUM, SKY, TEIKNING, TILE, hittir, innan, mal, nofn, op, varpa, type Ljos, type Op, type RumId, type Snid, type Stadur } from './rum';

const SNID: readonly Snid[] = ['breid', 'mjo'];
/** The narrow cut is for a screen that stands on end; the stylesheet draws the same line. */
export const NARROW = '(max-aspect-ratio: 4/5)';
const vars = (o: Record<string, string | number | undefined>) => o as React.CSSProperties;
const px = (n: number) => +n.toFixed(2);

const set = (s: Snid, l: Ljos) => mal(s).widths.map(w => `/sneid/${s}-${l}-${w}.avif${TEIKNING} ${w}w`).join(', ');
/* as wide as --e draws it (src/app/sneid.css), and a little over: a picture made larger goes soft, one made smaller does not */
const SIZES: Record<Snid, string> = { breid: 'min(105vw, 131vh)', mjo: 'min(103vw, calc(103vh - 330px))' };
/** for a browser without avif: one size of each */
const fall = (s: Snid, l: Ljos) => `/sneid/${s}-${l}-${mal(s).fall}.webp${TEIKNING}`;

/** One light's picture of the whole block, the cut for the screen it is on. */
function Mynd({ light, first, onLoad }: { light: Ljos; first: boolean; onLoad: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const told = useRef(onLoad);
  useEffect(() => { told.current = onLoad; }, [onLoad]);
  /* one that came from the cache is done before React listens */
  useEffect(() => { if (img.current?.complete && img.current.naturalWidth) told.current(); }, []);
  return (
    <picture>
      <source type="image/avif" media={NARROW} srcSet={set('mjo', light)} sizes={SIZES.mjo} />
      <source type="image/avif" srcSet={set('breid', light)} sizes={SIZES.breid} />
      <source media={NARROW} srcSet={fall('mjo', light)} />
      <img ref={img} src={fall('breid', light)} draggable={false}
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
      <img key={`${snid}-${n}`} className="sn-flis" src={`/sneid/${snid}/${light}/${r}-${c}.avif${TEIKNING}`} alt="" draggable={false} decoding="async"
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
  /** unread notes, said on the board's own door */
  news: number;
  /** what is new in each room, said where the pointer is */
  lines: Record<RumId, string>;
  /** handed the way to move the view once it is there, and null when it goes */
  onReady: (view: Svif | null) => void;
  /** what else stands on the block (the day's Yule Lad) */
  children?: React.ReactNode;
}

const face = (o: Op) => ({ u: o.u, v: o.v, w: o.w, h: o.h, s: o.right ? -HALLI : HALLI });

/** The block itself: the picture, with the site's title and the rooms' names
    built into it, the doors to the rooms, the names over its roofs and
    whoever is in the game, where they stand. A building can be pressed
    itself; its name need not be. */
function Kubbur({ places, chosen, lights, weight, onLight, online, onPlace, onRoom, onPortal, onNear, onAway, onReady, news, lines, children }: KubburProps) {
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
        /* nearer than the whole picture is sharp: how many pixels to a block the one the browser chose has */
        const has = Number(/-(\d+)\.\w+/.exec(stage.current?.querySelector('img')?.currentSrc ?? '')?.[1] ?? 0) / mal(cut.current).pw;
        const list = now.k > 1.15 && perBlock * Math.min(2, window.devicePixelRatio) > has * 1.15 ? sjast(cut.current, now, r) : [];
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
  /* the game's tooltip, by the pointer, over a door */
  const [door, setDoor] = useState<RumId | 'gatt' | null>(null);
  const tip = useRef<HTMLParagraphElement>(null), spot = useRef({ x: 0, y: 0 });
  const lay = useCallback((t: HTMLParagraphElement | null) => {
    tip.current = t;
    if (t) t.style.transform = `translate(${Math.min(spot.current.x + 18, window.innerWidth - t.offsetWidth - 8)}px, ${Math.max(8, spot.current.y - t.offsetHeight - 6)}px)`;
  }, []);
  const follow = (e: { clientX: number; clientY: number }) => { spot.current = { x: e.clientX, y: e.clientY }; lay(tip.current); };
  const come = (id: RumId | 'gatt') => (e: React.PointerEvent) => { onNear(id === 'gatt' ? 'flug' : id); if (e.pointerType === 'mouse') { follow(e); setDoor(id); } };
  const go = () => setDoor(null);
  /* which building the pointer is on: the picture is one image, so it is asked of the map */
  const [hot, setHot] = useState<number | null>(null);
  const under = useCallback((e: { clientX: number; clientY: number; target: EventTarget }): number | null => {
    if ((e.target as Element).closest('button, a')) return null;
    const plane = stage.current?.querySelector('.sn-kubbur')?.getBoundingClientRect(), g = mal(cut.current);
    return plane ? hittir(cut.current, places, { u: ((e.clientX - plane.left) / plane.width) * g.pw, v: ((e.clientY - plane.top) / plane.height) * g.ph }) : null;
  }, [places]);

  return (
    <div ref={stage} className={`sn-svid${near ? ' er-nar' : ''}${hot !== null ? ' er-yfir' : ''}`}
      onPointerMove={e => { if (e.pointerType !== 'mouse') return; if (!e.buttons) setHot(under(e)); if (door) follow(e); }} onPointerLeave={() => setHot(null)}
      onClick={e => { const i = under(e); if (i !== null) { e.stopPropagation(); onPlace(i); } }}>
      <div className="sn-kubbur" data-svif="mynd">
        {SKY.map(s => <i key={s.n} className="sn-sky" aria-hidden="true" style={vars({ '--bu': s.u, '--bv': s.v, '--mu': s.mu, '--mv': s.mv, '--w': s.w, '--h': s.h, backgroundImage: `url(/sneid/sky-${s.n}.webp${TEIKNING})` })} />)}
        {LJOS.filter(l => lights.includes(l)).map((l, i) => (
          <div key={l} className="sn-ljos" style={{ opacity: weight[l] }}>
            <Mynd light={l} first={i === 0} onLoad={() => onLight(l)} />
            {weight[l] > 0 && seen.length > 0 && <Flisar snid={snid} light={l} seen={seen} />}
          </div>
        ))}
        {RUM.map(r => (
          <button key={r.id} type="button" className="sn-op" style={mouth(r.id)} aria-label={r.id === 'taflan' && news > 0 ? `${r.name}, ${news} ólesið` : r.name} onClick={() => { go(); onRoom(r.id); }} onPointerEnter={come(r.id)} onPointerLeave={go} onFocus={() => onNear(r.id)}>
            {r.id === 'taflan' && news > 0 && <em aria-hidden="true">{news > 99 ? '99' : news}</em>}
          </button>
        ))}
        <button type="button" className="sn-op sn-op--gatt" style={mouth('gatt')} aria-label="Gáttin: heimurinn í þrívídd" onClick={() => { go(); onPortal(); }} onPointerEnter={come('gatt')} onPointerLeave={go} onFocus={() => onNear('flug')} />
      </div>
      <div className="sn-nofn" data-svif="nofn">
        {names.map(({ p, i, w, t }) => (
          <button key={p.id} type="button" className={`sn-nafn${w ? '' : ' er-bara-mjo'}${t ? '' : ' er-bara-breid'}${w?.late ? ' er-seint-breid' : ''}${t?.late ? ' er-seint-mjo' : ''}${hot === i ? ' er-heitt' : ''}`} aria-pressed={chosen === i}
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
      {door && <p key={door} ref={lay} className="sn-abending" aria-hidden="true"><b>{door === 'gatt' ? 'Gáttin' : RUM.find(r => r.id === door)!.name}</b>{door === 'gatt' ? 'heimurinn í þrívídd' : lines[door]}</p>}
    </div>
  );
}
export default memo(Kubbur);
