'use client';

import '@/app/gatt.css';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { baseUrl, type BaseLink } from '@/lib/base-links';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW, GATT_URL } from '@/components/badlands/data';
import { landFocus, useDialogFocus, type ServerState } from '@/components/badlands/hooks';
import { gluggi, type Gluggi } from '@/effects/gluggi';
import { INN_MS, UT_MS, ferd, hylur, idaCss, myndir, staerd, synCss } from '@/effects/gegnum';
import type { Svif } from '@/effects/svif';
import { LJOS, TEIKNING, birta, gattin, ljosin, mal, type Ljos, type Snid, type Stadur } from './rum';

/** What public/bluemap-jod/jod.js offers the page, once the viewer's map has loaded. */
interface JodViewer {
  ready: boolean;
  pause: (on: boolean) => void;
  setHour: (hour: number, instant?: boolean) => void;
  setNight: (on: boolean, instant?: boolean) => void;
  flyTo: (point: { x: number; y: number; z: number }, id?: number) => void;
  /** 'outside': beyond the rendered world; 'missing': not on the map right now */
  follow: (name: string) => 'ok' | 'outside' | 'missing';
  unfollow: () => void;
  /** BlueMap's own tools stay hidden while this is on */
  glass?: (on: boolean) => void;
  /** done when the detailed tiles in view are in and the map draws without a hitch */
  settled?: () => Promise<void>;
}
type Message = { source?: string; type?: string; tiles?: number; of?: number; id?: number; on?: boolean; open?: boolean; name?: string | null; outside?: string; gone?: string };

/** Where the visitor is: on the page, on the way through, or on the other side. */
export type Hvar = 'uti' | 'ferd' | 'inni';
/** Where the page's view goes on the way out: a point of the block and where on the screen, or the whole of it. */
export type Heim = { to: { u: number; v: number; k: number }; at: { x: number; y: number } } | null;

interface Props {
  server: ServerState;
  /** the other bases, each with a 3D map of its own */
  bases: readonly BaseLink[];
  /** false while the map is only being made ready, and when it is to be left */
  inside: boolean;
  /** the page's view of the block, and which cut of it is on the screen */
  view: React.RefObject<Svif | null>;
  cut: () => Snid;
  /** no block to be seen first: the visitor came by an address, or out of a room */
  straight: React.RefObject<boolean>;
  /** the hour the page is drawn at, which the map takes on */
  hour: number;
  calm: boolean;
  /** fly on to this place once the world is there */
  to: Stadur | null;
  /** and keep with this friend */
  follow: string | null;
  /** where the page's view is to be when the visitor is out again */
  home: () => Heim;
  onHvar: (h: Hvar) => void;
  /** a place chosen in the 3D world, so the visitor stands in it when they come back */
  onPlace: (id: number) => void;
  onClose: () => void;
}

/* the swirl opens onto the map in this long, and shuts over it */
const OPNA_MS = 800, LOKA_MS = 420;
/* it is never gone through quicker than this, or there would be nothing to go through */
const HOLD_MS = 350;
/* a wait longer than this is told of */
const BID_MS = 1200;
/* a viewer that has said nothing at all in this long will not */
const DEAD_MS = 25_000;
/* how much larger than at home the sharp piece is laid out, so the browser draws it once, at about its own size */
const LAGT = 10;
const sleep = (ms: number) => new Promise<void>(go => { setTimeout(go, ms); });
const frames = () => new Promise<void>(go => { requestAnimationFrame(() => requestAnimationFrame(() => go())); });

/** Takes the keyboard to the way back while the visitor is inside. */
function Fokus({ on }: { on: React.RefObject<HTMLButtonElement | null> }) { useDialogFocus(on); return null; }

/** The way through the portal and the 3D world on the other side of it. The
    page closes in on the portal until its swirl is all there is; the map has
    been loading behind it since the pointer came near, and when what is
    nearest is in and draws evenly the swirl opens onto the harbour by the
    village, in the page's own hour. The way out is the same way back. */
export default function Gatt({ server, bases, inside, view, cut, straight, hour, calm, to, follow, home, onHvar, onPlace, onClose }: Props) {
  const root = useRef<HTMLElement>(null), frame = useRef<HTMLIFrameElement>(null), close = useRef<HTMLButtonElement>(null);
  const place = useRef<HTMLDivElement>(null), near = useRef<HTMLDivElement>(null), ida = useRef<Gluggi>(undefined);
  const [open, setOpen] = useState(false);        // the visitor is in the world
  const [slow, setSlow] = useState(false);        // the wait is long enough to be told of
  const [tiles, setTiles] = useState(0);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [night, setNight] = useState(false);
  const [with_, setWith] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [menu, setMenu] = useState(false);        // the map's own, over the same edge as this page's row
  const [more, setMore] = useState(false);        // the other maps
  const [snid] = useState(cut);

  const jod = useCallback((): JodViewer | null => {
    try {
      const w = frame.current?.contentWindow as (Window & { jod?: JodViewer }) | null | undefined;
      return w?.jod?.ready ? w.jod : null;
    } catch { return null; }
  }, []);
  /* the newest of what the way through asks about as it goes */
  const now = useRef({ inside, straight, hour, calm, to, follow, home, onHvar, onPlace });
  useEffect(() => { now.current = { inside, straight, hour, calm, to, follow, home, onHvar, onPlace }; });

  /* ── the map ── */
  const ready = useRef<{ is: boolean; waits: (() => void)[] }>({ is: false, waits: [] });
  const drawing = useRef(false);
  const heard = useRef(false);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data as Message | null;
      if (m?.source !== 'jod-map') return;
      heard.current = true;
      /* until it is come to, it takes in its tiles and draws nothing */
      if (!drawing.current) jod()?.pause(true);
      if (m.type === 'progress') setTiles(m.of ? Math.min(1, (m.tiles ?? 0) / m.of) : 0);
      else if (m.type === 'ready') { setFailed(false); ready.current.is = true; ready.current.waits.splice(0).forEach(go => go()); }
      else if (m.type === 'failed') { setFailed(true); ready.current.is = false; }
      else if (m.type === 'night') setNight(!!m.on);
      else if (m.type === 'menu') { setMenu(!!m.open); setMore(false); }
      else if (m.type === 'place' && typeof m.id === 'number') now.current.onPlace(m.id);
      else if (m.type === 'follow') {
        setWith(m.name ?? null);
        if (m.outside) setNote(`${m.outside} fór út fyrir kortið`);
        else if (m.gone) setNote(`${m.gone} fór úr leiknum`);
      }
    };
    /* a tab nobody looks at draws nothing */
    const look = () => jod()?.pause(document.hidden || !drawing.current);
    window.addEventListener('message', hear);
    document.addEventListener('visibilitychange', look);
    return () => { window.removeEventListener('message', hear); document.removeEventListener('visibilitychange', look); };
  }, [jod]);
  useEffect(() => {
    if (failed) return;
    heard.current = false;
    const id = setTimeout(() => { if (!heard.current) setFailed(true); }, DEAD_MS);
    return () => clearTimeout(id);
  }, [round, failed]);
  const again = () => { setFailed(false); setTiles(0); ready.current.is = false; setRound(n => n + 1); };
  const keep = useCallback((name: string) => {
    const said = jod()?.follow(name);
    setNote(said === 'outside' ? `${name} er utan kortsins` : said === 'missing' ? `${name} sést ekki á kortinu núna` : '');
    if (said === 'ok') setWith(name);
  }, [jod]);

  /* ── the way through ── */
  useEffect(() => { const w = gluggi(place.current!); ida.current = w; return () => { w.stop(); }; }, []);
  const at = useRef<Hvar>('uti'), going = useRef(false), turn = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  /* whatever was pressed to come in gets the keyboard back; read before the way back takes it (Fokus) */
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => { if (inside) opener.current = document.activeElement as HTMLElement | null; }, [inside]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  /** The page's view, the sharp piece and the swirl, all moved together through the pictures of one journey. False when it was turned round. */
  const reisa = useCallback(async (back: boolean): Promise<boolean> => {
    const v = view.current, w = ida.current, piece = near.current;
    if (!v || !w || !piece) return true;
    const s = cut(), g = gattin(s), home = back ? now.current.home() : undefined;
    const { syn, r, himinn } = back ? (home ? v.hvar(home.to, home.at) : v.hvar('heim')) : v.hvar();
    const f = ferd(syn, g, r, himinn), ms = back ? UT_MS : INN_MS;
    const box = { w: g.naer.w * r.w, h: g.naer.h * r.h };
    piece.style.width = `${box.w * LAGT}px`; piece.style.height = `${box.h * LAGT}px`;
    w.canvas.style.width = `${f.size.w}px`; w.canvas.style.height = `${f.size.h}px`;
    w.sees(f.sees);
    /* the sharp piece only if it has come */
    const sharp = [...piece.querySelectorAll('img')], has = sharp.length > 0 && sharp.every(i => i.complete && i.naturalWidth > 0);
    const from = has ? hylur(f, box, r) : f.block.length - 1, held = <T,>(l: T[]) => l.map((x, i) => l[Math.min(i, from)]);
    const how: KeyframeAnimationOptions = { duration: ms, easing: 'linear', fill: 'both' }, turned = (k: Keyframe[]) => (back ? k.map((x): Keyframe => ({ ...x, offset: 1 - (x.offset as number) })).reverse() : k);
    const trip = v.leika(myndir(held(f.block).map(synCss), back), myndir(held(f.sky).map(synCss), back), ms, syn);
    const own = [
      piece.animate(myndir(f.naer.map(n => synCss({ x: n.x, y: n.y, k: n.k / LAGT })), back), how),
      piece.animate(turned([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.2 }, { opacity: has ? 1 : 0, offset: 0.38 }, { opacity: has ? 1 : 0, offset: 1 }]), how),
      w.canvas.animate(myndir(f.ida.map(idaCss), back), how),
      w.canvas.animate(turned([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.62 }, { opacity: 1, offset: 1 }]), how),
    ];
    turn.current = () => { trip.snua(); for (const a of own) a.reverse(); };
    const whole = await trip.done;
    turn.current = null;
    /* come up to, the swirl stays where it is; back on the page there is none */
    const full = back !== whole;
    w.canvas.style.opacity = full ? '1' : '0';
    w.canvas.style.transform = full ? idaCss(f.ida[f.ida.length - 1]) : '';
    for (const a of own) a.cancel();
    return whole;
  }, [view, cut]);

  const inn = useCallback(async (): Promise<Hvar> => {
    const { calm } = now.current, straight = now.current.straight.current, w = ida.current!, box = root.current!;
    now.current.onHvar('ferd');
    const began = performance.now(), late = setTimeout(() => setSlow(true), (calm || straight ? 0 : INN_MS) + BID_MS);
    try {
      if (!calm) {
        if (!straight && !document.hidden) { if (!(await reisa(false))) return 'uti'; }
        else {
          const s = staerd({ sw: window.innerWidth, sh: window.innerHeight });
          Object.assign(w.canvas.style, { width: `${s.w}px`, height: `${s.h}px`, transform: `translate(${(window.innerWidth - s.w) / 2}px, ${(window.innerHeight - s.h) / 2}px)`, opacity: '1' });
          w.sees({ w: window.innerWidth / s.w, h: window.innerHeight / s.h });
        }
        box.dataset.fullt = '';
        now.current.onHvar('inni');
      }
      const covered = performance.now();
      /* the nearest of the world is in, or the visitor has thought better of it */
      while (!ready.current.is && now.current.inside && alive.current) await Promise.race([new Promise<void>(go => { ready.current.waits.push(go); }), sleep(120)]);
      if (!now.current.inside || !alive.current) return 'inni';
      drawing.current = true;
      const v = jod();
      v?.setHour(now.current.hour, true);
      v?.pause(false);
      await (v?.settled?.() ?? Promise.resolve());
      const left = HOLD_MS - (performance.now() - covered);
      if (!calm && left > 0) await sleep(left);
      if (!now.current.inside || !alive.current) return 'inni';
    } finally { clearTimeout(late); setSlow(false); }
    box.dataset.opid = '';
    if (calm) {
      await box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' }).finished.catch(() => {});
      box.dataset.fullt = '';
      now.current.onHvar('inni');
      setOpen(true);
    } else {
      frame.current?.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: OPNA_MS + 250, easing: 'cubic-bezier(0.16, 0.7, 0.2, 1)' });
      setTimeout(() => { if (alive.current && now.current.inside) setOpen(true); }, OPNA_MS * 0.6);
      await w.opna(true, OPNA_MS);
    }
    box.dataset.ms = String(Math.round(performance.now() - began));
    /* where the visit was going, now there is a world to go there in */
    const { to, follow } = now.current;
    jod()?.glass?.(false);
    if (follow) keep(follow); else if (to?.world) jod()?.flyTo(to.world, to.id);
    return 'inni';
  }, [jod, keep, reisa]);

  const ut = useCallback(async (): Promise<Hvar> => {
    const { calm } = now.current, w = ida.current!, box = root.current!;
    setOpen(false);
    jod()?.glass?.(true);
    if (calm) {
      now.current.onHvar('ferd');
      await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'linear', fill: 'forwards' }).finished.catch(() => {});
    } else await w.opna(false, LOKA_MS);
    drawing.current = false;
    jod()?.pause(true);
    delete box.dataset.opid; delete box.dataset.fullt;
    if (!calm) { now.current.onHvar('ferd'); await frames(); await reisa(true); }
    return 'uti';
  }, [jod, reisa]);

  /* one way at a time: whatever is asked for on the way is done when the way is over, but a visitor who turns round on the way in is turned round there */
  useEffect(() => {
    if (!inside && at.current === 'ferd') turn.current?.();
    if (going.current || (!inside && at.current === 'uti')) return;
    going.current = true;
    void (async () => {
      while (alive.current && now.current.inside !== (at.current === 'inni')) {
        const next = now.current.inside ? inn : ut;
        at.current = 'ferd';
        at.current = await next();
      }
      going.current = false;
      if (alive.current && at.current === 'uti') { now.current.onHvar('uti'); if (opener.current) landFocus(opener.current); }
    })();
  }, [inside, inn, ut]);

  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const inni = CREW.filter(n => lower.includes(n.toLowerCase()));
  const { solsetur, nott } = birta(hour), much: Record<Ljos, number> = { dagur: 1, solsetur, nott }, needs = ljosin(hour);
  return (
    <section ref={root} className={`sn-gatt${inside ? ' er-a-leid' : ''}${open ? ' is-open' : ''}`} role="dialog" aria-label="Heimurinn í þrívídd" aria-hidden={!inside}>
      {!failed && <iframe key={round} ref={frame} className="sn-gatt__kort" src={GATT_URL[snid]} title="Þrívíddarkort af heimasvæðinu" allow="fullscreen" tabIndex={inside ? undefined : -1} />}
      <div ref={near} className="sn-gatt__naer" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture laid over the block's own, moved with it */}
        {LJOS.filter(l => needs.includes(l)).map(l => <img key={l} src={`/sneid/gatt-${snid}-${l}.avif${TEIKNING}`} alt="" draggable={false} style={{ opacity: much[l] }} />)}
      </div>
      <div ref={place} className="sn-gatt__ida" />
      {inside && (failed || slow) && (
        <div className="sn-hled" role="status">
          {failed ? <><p>Kortið svarar ekki.</p><button type="button" className="sn-hnappur" onClick={again}>Reyna aftur</button></> : (
            <><p>Hleð heiminum</p><span className="sn-stika" style={{ '--part': tiles } as React.CSSProperties} /></>
          )}
        </div>
      )}
      <div className={`sn-gatt__takkar sn-rod${open || slow || failed ? ' is-in' : ''}`} hidden={menu || !inside}>
        <button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Til baka</button>
        {open && <button type="button" className="sn-hnappur" aria-pressed={night} onClick={() => jod()?.setNight(!night)}>Nótt</button>}
        {open && inni.map(n => (
          <button key={n} type="button" className="sn-hnappur sn-hnappur--haus" aria-pressed={with_ === n} aria-label={with_ === n ? `Hætta að elta: ${n}` : `Elta: ${n}`}
            onClick={() => { if (with_ === n) { jod()?.unfollow(); setWith(null); } else keep(n); }}><PlayerHead name={n} size={24} alt="" /></button>
        ))}
        {open && bases.length > 0 && (
          <div className="sn-gatt__fleiri">
            <button type="button" className="sn-hnappur" aria-expanded={more} aria-controls="sn-fleiri" onClick={() => setMore(m => !m)}>Fleiri kort</button>
            {more && <ul id="sn-fleiri">{bases.map(b => <li key={b.id}><a className="sn-hnappur" href={baseUrl(b.id)}>{b.name}</a></li>)}</ul>}
          </div>
        )}
      </div>
      {inside && <Fokus on={close} />}
      <p className="sn-gatt__ord" role="status">{open ? note || (with_ ? `Fylgi: ${with_}` : '') : ''}</p>
    </section>
  );
}
