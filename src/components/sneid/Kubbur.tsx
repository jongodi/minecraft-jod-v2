'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW } from '@/components/badlands/data';
import { lostEffect } from '@/components/badlands/lost';
import { useLivePlayers } from '@/components/badlands/livePlayers';
import { dypt } from '@/effects/dypt';
import { svif, type Syn, type Svif } from '@/effects/svif';
import Himinn from './Himinn';
import { LJOS, RUM, TEIKNING, TILE, gattin, hittir, inni, kassi, mal, nofn, op, varpa, type Flotur, type Ljos, type RumId, type Snid, type Stadur } from './rum';

const Hraun = dynamic(() => import('@/effects/Hraun').catch(lostEffect), { ssr: false });

const SNID: readonly Snid[] = ['breid', 'mjo'];
/** The narrow cut is for a screen that stands on end; the stylesheet draws the same line. */
export const NARROW = '(max-aspect-ratio: 4/5)';
const vars = (o: Record<string, string | number | undefined>) => o as React.CSSProperties;
const px = (n: number) => +n.toFixed(2);

const set = (s: Snid, l: Ljos) => mal(s).widths.map(w => `/sneid/${s}-${l}-${w}.avif${TEIKNING} ${w}w`).join(', ');
/* as wide as --e draws it (src/app/sneid.css), and a little over: a picture made larger goes soft, one made smaller does not. The narrow one asks for just what it needs, or the largest phones would get a size twice as heavy */
const SIZES: Record<Snid, string> = { breid: 'min(105vw, 131vh)', mjo: 'min(100.5vw, calc(100.5vh - 322px))' };
/** for a browser without avif: one size of each */
const fall = (s: Snid, l: Ljos) => `/sneid/${s}-${l}-${mal(s).fall}.webp${TEIKNING}`;

/** The block in one light, in the cut for the screen it is on. */
function Mynd({ light, first, onLoad }: { light: Ljos; first: boolean; onLoad: () => void }) {
  const img = useRef<HTMLImageElement>(null), done = useRef(false);
  /* one that came from the cache is there before React listens */
  const look = useCallback(() => {
    if (done.current || !img.current?.complete || !img.current.naturalWidth) return;
    done.current = true; onLoad();
  }, [onLoad]);
  useEffect(look, [look]);
  return (
    <picture>
      <source type="image/avif" media={NARROW} srcSet={set('mjo', light)} sizes={SIZES.mjo} />
      <source type="image/avif" srcSet={set('breid', light)} sizes={SIZES.breid} />
      <source media={NARROW} srcSet={fall('mjo', light)} />
      <img ref={img} className="sn-bjarg" src={fall('breid', light)} draggable={false}
        alt={first ? 'Bærinn á JOÐ, skorinn út úr heiminum niður að berggrunni yfir skýjunum, með nafninu í hrauni og herbergjum í jörðinni' : ''} decoding={first ? 'sync' : 'async'} fetchPriority={first ? 'high' : 'low'} onLoad={look} />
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
  /** the pointer has left the portal again */
  onFar: () => void;
  onAway: (away: boolean) => void;
  /** unread notes, said on the board's own door */
  news: number;
  /** what is new in each room, said where the pointer is */
  lines: Record<RumId, string>;
  /** whether a room or the portal is over it */
  covered: boolean;
  /** whether the lava moves */
  alive: boolean;
  /** handed the way to move the view once it is there, and null when it goes */
  onReady: (view: Svif | null) => void;
  /** what else stands on the block (the day's Yule Lad) */
  children?: React.ReactNode;
}

/** A door as the page places it: the square it stands in, and its four corners in parts of that. */
function dyr(f: Flotur) {
  const k = kassi(f), at = f.map(c => [px(((c.u - k.u) / k.w) * 100), px(((c.v - k.v) / k.h) * 100)]);
  return { u: px(k.u), v: px(k.v), w: px(k.w), h: px(k.h), clip: `polygon(${at.map(([x, y]) => `${x}% ${y}%`).join(',')})`, points: at.map(p => p.join(' ')).join(',') };
}
const DYR = Object.fromEntries([...RUM.map(r => r.id), 'gatt' as const].map(id => [id, { b: dyr(op('breid', id).door), m: dyr(op('mjo', id).door) }])) as Record<RumId | 'gatt', Record<'b' | 'm', ReturnType<typeof dyr>>>;
const doorAt = (id: RumId | 'gatt') => { const { b, m } = DYR[id]; return vars({ '--bu': b.u, '--bv': b.v, '--bw': b.w, '--bh': b.h, '--bp': b.clip, '--mu': m.u, '--mv': m.v, '--mw': m.w, '--mh': m.h, '--mp': m.clip }); };
/** The line round a door under the pointer, or when the keys are on it. */
const Lina = ({ id }: { id: RumId | 'gatt' }) => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon className="a-breid" points={DYR[id].b.points} /><polygon className="a-mjo" points={DYR[id].m.points} /></svg>
);
/* where the light of the portal's opening is, for when it is pressed */
const GLOD = (() => { const at = (s: Snid) => { const { pw, ph } = mal(s), o = gattin(s).op; return { u: px((o[0].u + o[2].u) * pw / 2), v: px((o[0].v + o[2].v) * ph / 2) }; }; return { b: at('breid'), m: at('mjo') }; })();
/* what is unread is said by the upper right corner of the board's own sign */
const HORN = op('breid', 'taflan').door[2];

/** The block itself: the picture, with the site's title and the rooms' names
    built into it, the doors to the rooms, the names over its roofs and
    whoever is in the game, where they stand. A building can be pressed
    itself; its name need not be. */
function Kubbur({ places, chosen, lights, weight, onLight, online, onPlace, onRoom, onPortal, onNear, onFar, onAway, onReady, news, lines, covered, alive, children }: KubburProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [snid, setSnid] = useState<Snid>('breid');
  const [near, setNear] = useState(false);
  const [close, setClose] = useState(false);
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
        /* the sky has come nearer too, and is asked for larger once the view has come to rest */
        if (!stage.current?.classList.contains('er-a-ferd')) setClose(now.k > 2.2);
        away.current(now.k > 1.05);
        /* nearer than the whole picture is sharp: how many pixels to a block the one the browser chose has */
        const has = Number(/-(\d+)\.\w+/.exec(stage.current?.querySelector<HTMLImageElement>('.sn-bjarg')?.currentSrc ?? '')?.[1] ?? 0) / mal(cut.current).pw;
        const list = now.k > 1.15 && perBlock * Math.min(2, window.devicePixelRatio) > has * 1.15 ? sjast(cut.current, now, r) : [];
        setSeen(was => (was.length === list.length && was.every((n, i) => n === list[i]) ? was : list));
      },
    });
    onReady(s);
    return () => { q.removeEventListener('change', read); s.stop(); onReady(null); };
  }, [onReady]);

  useEffect(() => dypt(stage.current!), []);

  /* a light has come when both its pictures have, the sky's and the block's */
  const come = useRef(new Set<string>());
  /* the light the page came with is what is waited for; the others are not in its way */
  const [lead] = useState(lights[0]);
  const [skyIn, blockIn] = useMemo(() => {
    const one = (part: string, other: string) => Object.fromEntries(LJOS.map(l => [l, () => { come.current.add(part + l); if (come.current.has(other + l)) onLight(l); }])) as Record<Ljos, () => void>;
    return [one('h', 'b'), one('b', 'h')];
  }, [onLight]);

  const players = useLivePlayers(online, CREW);
  const inn = useMemo(() => SNID.map(s => inni(s, players)), [players]), each = useMemo(() => SNID.map(s => inni(s, players, false)), [players]);
  const names = useMemo(() => {
    const [b, m] = SNID.map((s, i) => new Map(nofn(s, places, inn[i].map(p => p.reitur)).map(n => [n.id, n])));
    return places.flatMap((p, i) => {
      const w = b.get(p.id), t = m.get(p.id);
      return w || t ? [{ p, i, w, t }] : [];
    });
  }, [places, inn]);

  /* the game's tooltip, by the pointer, over a door */
  const [door, setDoor] = useState<RumId | 'gatt' | null>(null);
  const tip = useRef<HTMLParagraphElement>(null), spot = useRef({ x: 0, y: 0 });
  const lay = useCallback((t: HTMLParagraphElement | null) => {
    tip.current = t;
    if (t) t.style.transform = `translate(${Math.min(spot.current.x + 18, window.innerWidth - t.offsetWidth - 8)}px, ${Math.max(8, spot.current.y - t.offsetHeight - 6)}px)`;
  }, []);
  const follow = (e: { clientX: number; clientY: number }) => { spot.current = { x: e.clientX, y: e.clientY }; lay(tip.current); };
  const over = (id: RumId | 'gatt') => (e: React.PointerEvent) => { onNear(id === 'gatt' ? 'flug' : id); if (e.pointerType === 'mouse') { follow(e); setDoor(id); } };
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
      <div className="sn-himinn" data-svif="himinn">
        {LJOS.filter(l => lights.includes(l)).map(l => (
          <div key={l} className="sn-ljos" style={{ opacity: weight[l] }}><Himinn light={l} first={l === lead} near={close && !covered} onLoad={skyIn[l]} /></div>
        ))}
      </div>
      <div className="sn-kubbur" data-svif="mynd">
        {LJOS.filter(l => lights.includes(l)).map(l => (
          <div key={l} className="sn-ljos" style={{ opacity: weight[l] }}>
            <Mynd light={l} first={l === lead} onLoad={blockIn[l]} />
            {weight[l] > 0 && seen.length > 0 && <Flisar snid={snid} light={l} seen={seen} />}
          </div>
        ))}
        {alive && <Hraun gogn={mal(snid).hraun} grima={`/sneid/${snid}-hraun.webp${TEIKNING}`} breidd={mal(snid).pw} weight={weight} key={snid} />}
        {RUM.map(r => (
          <button key={r.id} type="button" className="sn-op" style={doorAt(r.id)} aria-label={r.id === 'taflan' && news > 0 ? `${r.name}, ${news} ólesið` : r.name} onClick={() => { go(); onRoom(r.id); }} onPointerEnter={over(r.id)} onPointerLeave={go} onFocus={() => onNear(r.id)}><Lina id={r.id} /></button>
        ))}
        {news > 0 && <em className="sn-nytt" aria-hidden="true" style={vars({ '--bu': HORN.u, '--bv': HORN.v })}>{news > 99 ? '99' : news}</em>}
        <i className="sn-gattglod" aria-hidden="true" style={vars({ '--bu': GLOD.b.u, '--bv': GLOD.b.v, '--mu': GLOD.m.u, '--mv': GLOD.m.v })} />
        <button type="button" className="sn-op sn-op--gatt" style={doorAt('gatt')} aria-label="Gáttin: heimurinn í þrívídd" onClick={() => { go(); onPortal(); }} onPointerEnter={over('gatt')} onPointerLeave={() => { go(); onFar(); }} onFocus={() => onNear('flug')}><Lina id="gatt" /></button>
      </div>
      <div className="sn-nofn" data-svif="nofn">
        {names.map(({ p, i, w, t }) => (
          <button key={p.id} type="button" className={`sn-nafn${w ? '' : ' er-bara-mjo'}${t ? '' : ' er-bara-breid'}${w?.late ? ' er-seint-breid' : ''}${t?.late ? ' er-seint-mjo' : ''}${hot === i ? ' er-heitt' : ''}`} aria-pressed={chosen === i}
            style={vars({ '--bu': w?.u, '--bv': w?.v, '--bl': w?.l, '--bo': w?.o || undefined, '--mu': t?.u, '--mv': t?.v, '--ml': t?.l, '--mo': t?.o || undefined })} onClick={() => onPlace(i)}>
            <b>{p.name}</b>
          </button>
        ))}
        {each[0].map((b, i) => {
          const name = b.names[0], m = each[1].find(p => p.says === name), [wide, tall] = inn.map(c => c.find(g => g.names.length > 1 && g.names.includes(name))?.names.indexOf(name) ?? -1);
          return (
            <span key={name} className={`sn-inni${m ? '' : ' er-bara-breid'}${wide < 0 ? '' : ' er-saman-breid'}${tall < 0 ? '' : ' er-saman-mjo'}`} style={vars({ '--bu': b.u, '--bv': b.v, '--bo': b.o || undefined, '--br': wide > 0 ? wide : undefined, '--mu': m?.u, '--mv': m?.v, '--mo': m?.o || undefined, '--mr': tall > 0 ? tall : undefined, zIndex: 2 + each[0].length - i })}>
              <b>{name}</b><PlayerHead name={name} size={24} alt="" />
            </span>
          );
        })}
        {inn.flatMap((cut, i) => cut.filter(g => g.names.length > 1).map(g => (
          <span key={`${i}${g.names.join()}`} className={`sn-inni sn-inni--saman ${i ? 'er-bara-mjo' : 'er-bara-breid'}`} style={vars(i ? { '--mu': g.u, '--mv': g.v, '--mo': g.o || undefined } : { '--bu': g.u, '--bv': g.v, '--bo': g.o || undefined })}>
            <b>{g.says}</b><span className="sn-inni__rod">{g.names.map(n => <PlayerHead key={n} name={n} size={24} alt="" />)}</span>
          </span>
        )))}
        {children}
      </div>
      {door && <p key={door} ref={lay} className="sn-abending" aria-hidden="true"><b>{door === 'gatt' ? 'Gáttin' : RUM.find(r => r.id === door)!.name}</b>{door === 'gatt' ? 'heimurinn í þrívídd' : lines[door]}</p>}
    </div>
  );
}
export default memo(Kubbur);
