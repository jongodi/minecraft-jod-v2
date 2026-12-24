'use client';

import '@/app/flug.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import { baseUrl, type BaseLink } from '@/lib/base-links';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW, MAP_POSTER, MAP_URL } from '@/components/badlands/data';
import { useDialogFocus, type ServerState } from '@/components/badlands/hooks';
import { filma, lag, saekja, viljaFilm } from './filma';
import type { Stadur } from './rum';

/** What public/bluemap-jod/jod.js offers the page, once the viewer's map has loaded. */
interface JodViewer {
  ready: boolean;
  pause: (on: boolean) => void;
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

/* this file is asked for when the pointer nears the portal, and the film with it */
if (typeof window !== 'undefined' && viljaFilm()) saekja(lag(window.innerWidth, window.innerHeight));

type Message = { source?: string; type?: string; tiles?: number; of?: number; id?: number; on?: boolean; open?: boolean; name?: string | null; outside?: string; gone?: string };

interface Props {
  server: ServerState;
  /** the other bases, each with a 3D map of its own */
  bases: readonly BaseLink[];
  /** fly on to this place once the world is there */
  to: Stadur | null;
  /** and keep with this friend */
  follow: string | null;
  /** a place chosen in the 3D world, so the visitor stands in it when they come back */
  onPlace: (id: number) => void;
  onClose: () => void;
}

/** The other side of the portal: the whole screen is the 3D world. The
    portal swirls until the film of the way down is here; the visitor comes
    down from high over the land to the view the live map opens on. The map
    loads behind it all that while, and draws nothing until the landing; then
    it is let draw behind the still the film ends on, and comes in once it
    does so without a hitch. */
export default function Flug({ server, bases, to, follow, onPlace, onClose }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  const [loaded, setLoaded] = useState(0);        // the film
  const [flying, setFlying] = useState(false);
  const [landed, setLanded] = useState(false);
  const [ready, setReady] = useState(false);      // the live map has its first view
  const [open, setOpen] = useState(false);        // and the visitor is in it
  const [tiles, setTiles] = useState(0);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [night, setNight] = useState(false);
  const [with_, setWith] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [menu, setMenu] = useState(false);        // the map's own, over the same edge as this page's row
  const [more, setMore] = useState(false);        // the other maps

  const jod = useCallback((): JodViewer | null => {
    try {
      const w = frame.current?.contentWindow as (Window & { jod?: JodViewer }) | null | undefined;
      return w?.jod?.ready ? w.jod : null;
    } catch { return null; }
  }, []);

  useEffect(() => {
    if (!viljaFilm() || !film.current) { setLanded(true); return; }
    const stop = new AbortController();
    filma(film.current, lag(window.innerWidth, window.innerHeight), { signal: stop.signal, onLoad: setLoaded, onFly: () => setFlying(true) })
      /* a film that would not come: the still it lands on stands in, and the live map comes as it can */
      .catch(() => {})
      .then(() => { if (!stop.signal.aborted) setLanded(true); });
    return () => stop.abort();
  }, []);

  /* until the landing the map takes in its tiles and draws nothing */
  const down = useRef(false);
  useEffect(() => { down.current = landed; }, [landed]);
  const place = useRef(onPlace);
  useEffect(() => { place.current = onPlace; }, [onPlace]);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data as Message | null;
      if (m?.source !== 'jod-map') return;
      if (!down.current) jod()?.pause(true);
      if (m.type === 'progress') setTiles(m.of ? Math.min(1, (m.tiles ?? 0) / m.of) : 0);
      else if (m.type === 'ready') setReady(true);
      else if (m.type === 'failed') { setFailed(true); setReady(false); }
      else if (m.type === 'night') setNight(!!m.on);
      else if (m.type === 'menu') { setMenu(!!m.open); setMore(false); }
      else if (m.type === 'place' && typeof m.id === 'number') place.current(m.id);
      else if (m.type === 'follow') {
        setWith(m.name ?? null);
        if (m.outside) setNote(`${m.outside} fór út fyrir kortið`);
        else if (m.gone) setNote(`${m.gone} fór úr leiknum`);
      }
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [jod]);

  /* a tab nobody looks at draws nothing */
  useEffect(() => {
    const look = () => jod()?.pause(document.hidden || !down.current);
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [jod]);

  useEffect(() => {
    if (!ready || !landed) return;
    let on = true;
    const v = jod();
    v?.pause(false);
    (v?.settled?.() ?? Promise.resolve()).then(() => { if (on) setOpen(true); });
    return () => { on = false; };
  }, [ready, landed, jod]);
  const keep = useCallback((name: string) => {
    const said = jod()?.follow(name);
    setNote(said === 'outside' ? `${name} er utan kortsins` : said === 'missing' ? `${name} sést ekki á kortinu núna` : '');
    if (said === 'ok') setWith(name);
  }, [jod]);
  /* where the visit was going, once there is a world to go there in */
  useEffect(() => {
    if (!open) return;
    jod()?.glass?.(false);
    if (follow) keep(follow);
    else if (to?.world) jod()?.flyTo(to.world, to.id);
  // once, as the world opens
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const inside = CREW.filter(n => lower.includes(n.toLowerCase()));
  const part = failed ? 0 : landed ? tiles : loaded;
  return (
    <section className={`sn-flug${open ? ' is-open' : ''}${flying || landed ? ' is-farid' : ''}`} role="dialog" aria-label="Heimurinn í þrívídd">
      {/* the still the flight lands on, and the live map's own first view */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sn-flug__mynd" src={MAP_POSTER} alt="" />
      {!failed && <iframe key={round} ref={frame} className="sn-flug__kort" src={MAP_URL} title="Þrívíddarkort af heimasvæðinu" allow="fullscreen" />}
      {!open && <video ref={film} className={`sn-flug__filma${flying ? ' is-flying' : ''}${landed ? ' is-lent' : ''}`} muted playsInline disablePictureInPicture disableRemotePlayback aria-hidden="true" tabIndex={-1} />}
      <i className="sn-flug__gatt" aria-hidden="true" />
      {!open && (!flying || landed) && (
        <div className="sn-hled" role="status">
          {failed && landed ? <><p>Kortið svarar ekki.</p><button type="button" className="sn-hnappur" onClick={() => { setFailed(false); setOpen(false); setTiles(0); setRound(n => n + 1); }}>Reyna aftur</button></> : (
            <><p>Hleð heiminum</p><span className="sn-stika" style={{ '--part': part } as React.CSSProperties} /></>
          )}
        </div>
      )}
      <div className="sn-flug__takkar sn-rod" hidden={menu}>
        <button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Til baka</button>
        {open && <button type="button" className="sn-hnappur" aria-pressed={night} onClick={() => jod()?.setNight(!night)}>Nótt</button>}
        {open && inside.map(n => (
          <button key={n} type="button" className="sn-hnappur sn-hnappur--haus" aria-pressed={with_ === n} aria-label={with_ === n ? `Hætta að elta: ${n}` : `Elta: ${n}`}
            onClick={() => { if (with_ === n) { jod()?.unfollow(); setWith(null); } else keep(n); }}><PlayerHead name={n} size={24} alt="" /></button>
        ))}
        {open && bases.length > 0 && (
          <div className="sn-flug__fleiri">
            <button type="button" className="sn-hnappur" aria-expanded={more} aria-controls="sn-fleiri" onClick={() => setMore(m => !m)}>Fleiri kort</button>
            {more && <ul id="sn-fleiri">{bases.map(b => <li key={b.id}><a className="sn-hnappur" href={baseUrl(b.id)}>{b.name}</a></li>)}</ul>}
          </div>
        )}
      </div>
      <p className="sn-flug__ord" role="status">{note || (with_ ? `Fylgi: ${with_}` : '')}</p>
    </section>
  );
}
