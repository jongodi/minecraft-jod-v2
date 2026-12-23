'use client';

import '@/app/hendi.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { BaseLink } from '@/lib/base-links';
import type { HomeData } from '@/lib/home-data';
import type { PlayNightResponse } from '@/app/api/playnight/route';
import { andList } from '@/lib/format';
import { horfa } from '@/effects/horfa';
import { CREW, SERVER_IP, SITE_NAME, plainClick } from '@/components/badlands/data';
import { copyText, modalOpen, seedStatus, useEffectsAllowed, useReducedMotionPref, useServerStatus, useStats } from '@/components/badlands/hooks';
import { lostLayer, lostEffect } from '@/components/badlands/lost';
import { seedNights, usePlayNight } from '@/components/badlands/night';
import { fullHouseOf } from '@/components/badlands/signal';
import { useSeason, YuleLad } from '@/components/badlands/Season';
import { useTabLantern } from '@/components/badlands/tabLantern';
import AdvancementToasts from '@/components/badlands/AdvancementToasts';
import NightTitle from '@/components/badlands/NightTitle';
import ToastHost, { toast } from '@/components/badlands/Toast';
import { useBoardNews } from '@/components/board/news';
import { outlaws } from '@/components/badlands/outlaws';
import PlayerHead from '@/components/badlands/PlayerHead';
import Belti from './Belti';
import Hond from './Hond';
import Mynd from './Mynd';
import Sjon, { heimsmynd, type Utsyni } from './Sjon';
import Stada from './Stada';
import StoraKort from './StoraKort';
import Upphropun from './Upphropun';
import { HLUTIR, KORT_STORT, beside, hlutur, namedIn, opensAt, startAt, type HlutId, type OpnId, type Stadur } from './hlutir';

/* Each window is a file of its own, fetched when it is opened, or a moment
   before, when the pointer comes to its slot. */
const load = {
  taflan: () => import('./Bok'), eftirlyst: () => import('./Eftirlyst'), kvold: () => import('./Kvold'), hillan: () => import('./Kista'),
  flug: () => import('./Flug'), myndir: () => import('./Myndir'), einvigi: () => import('./Einvigi'), birgdir: () => import('./Birgdir'),
};
const Bok = dynamic(() => load.taflan().catch(lostLayer), { ssr: false });
const Eftirlyst = dynamic(() => load.eftirlyst().catch(lostLayer), { ssr: false });
const Kvold = dynamic(() => load.kvold().catch(lostLayer), { ssr: false });
const Kista = dynamic(() => load.hillan().catch(lostLayer), { ssr: false });
const Flug = dynamic(() => load.flug().catch(lostLayer), { ssr: false });
const Myndir = dynamic(() => load.myndir().catch(lostLayer), { ssr: false });
const Einvigi = dynamic(() => load.einvigi().catch(lostLayer), { ssr: false });
const Birgdir = dynamic(() => load.birgdir().catch(lostLayer), { ssr: false });
const Chat = dynamic(() => import('@/components/badlands/Chat').catch(lostEffect), { ssr: false });
const Vedur = dynamic(() => import('@/effects/Vedur').catch(lostEffect), { ssr: false });
const warm = (id: string) => { if (id in load) load[id as keyof typeof load]().catch(() => { /* asked again when it is opened */ }); };

/* one turn of the wheel is one slot: a trackpad's glide is many small ones */
const NOTCH = 60;
/* the name of the place arrived at, over the middle of the screen, as the game titles it */
const TITLE_MS = 2600;

const Letur = ['#ffefb8', '#ffe49a', '#ffd877', '#ffcb62', '#ffb84a', '#ffa23b', '#fb8a34', '#f27431'];

/** The weather, when there is any: snow in winter, rockets on gamlárskvöld and over a full house. */
function Himinn({ nights, snow, fireworks, list }: { nights: PlayNightResponse; snow: boolean; fireworks: boolean; list: string[] }) {
  const { state } = usePlayNight(nights);
  const full = !!state && state !== nights && fullHouseOf(state.nights, list);
  return snow || fireworks || full ? <Vedur snow={snow} fireworks={fireworks || full} /> : null;
}

/** The head of the most wanted, on their poster's slot: once the poster has been looked at, since it costs the statistics. */
function Haus() {
  const { mostWanted } = outlaws(useStats().players);
  return mostWanted ? <PlayerHead name={mostWanted} size={48} alt="" className="h-ic h-ic--haus" /> : <Mynd n={35} />;
}

export interface HendiProps { bases: BaseLink[]; initial: HomeData; /** the place a link names (/stadur/<id>) */ place?: number }

/** The front page, played in first person: the world is the page, the hotbar
    is the menu, and what is in the hand is where the visitor is. */
export default function Hendi({ bases, initial, place }: HendiProps) {
  seedStatus(initial.status);
  seedNights(initial.nights);
  const server = useServerStatus(initial.status);
  const season = useSeason(initial.season);
  const effects = useEffectsAllowed();
  const calm = useReducedMotionPref();
  const news = useBoardNews();
  useTabLantern(server);
  const { nights, plates, places, packs, facts } = initial;

  const [at, setAt] = useState(() => startAt(places, place));
  const [plate, setPlate] = useState(0);
  const [held, setHeld] = useState<HlutId>('heimur');
  const [open, setOpen] = useState<OpnId | null>(null);
  const [travelled, setTravelled] = useState(false);
  const [title, setTitle] = useState<Stadur | null>(null);
  const [flight, setFlight] = useState<{ to: Stadur | null; follow: string | null }>({ to: null, follow: null });
  const [awake, setAwake] = useState(false);       // the first paint is over: what can wait comes now
  const [poster, setPoster] = useState(false);     // the wanted poster has been in the hand
  const root = useRef<HTMLDivElement>(null);
  const here = places[at] as Stadur | undefined;

  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const inside = CREW.filter(n => lower.includes(n.toLowerCase())).length;

  /* ── opening and closing: the hash says what is open ───────────────── */
  const show = useCallback((id: OpnId | null) => {
    setOpen(id);
    if (id && id !== 'birgdir') { setHeld(id); if (id === 'eftirlyst') setPoster(true); }
  }, []);
  useEffect(() => {
    const read = () => show(opensAt(window.location.hash, window.location.pathname));
    /* A link to a place carried #heimur before the hotbar was the menu. It
       means the place, so the map is not raised in front of it. */
    const named = namedIn(window.location.pathname, window.location.search);
    if (named !== null) {
      const i = places.findIndex(s => s.id === named);
      if (i >= 0) { setAt(i); setTravelled(true); }
      if (window.location.hash === '#heimur') history.replaceState(history.state, '', window.location.pathname + window.location.search);
    }
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  // the address is read once, as the page is arrived at
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);
  /* One entry in the history for a visit to the windows, however many are
     looked in, so Back always leads out to the world. */
  const opna = useCallback((id: OpnId) => {
    const hash = `#${id}`;
    if (window.location.hash !== hash) {
      if (opensAt(window.location.hash, window.location.pathname)) history.replaceState({ ...history.state }, '', hash);
      else history.pushState({ ...history.state, jodRoom: true }, '', hash);
    }
    show(id);
  }, [show]);
  const loka = useCallback(() => {
    if (window.location.hash) {
      if (history.state?.jodRoom) history.back();
      else history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setOpen(null);
  }, []);

  const afrita = useCallback(async () => {
    const ok = await copyText(SERVER_IP);
    toast(ok ? 'Afritað' : 'Vistfangið er', SERVER_IP);
  }, []);
  const equip = useCallback((id: HlutId) => { setHeld(id); if (id === 'eftirlyst') setPoster(true); warm(id); }, []);
  /** What a tap on a slot, or on the thing in the hand, does: use it. */
  const nota = useCallback((id: HlutId) => {
    if (id === 'vistfang') { setHeld(id); if (window.location.hash) loka(); void afrita(); return; }
    if (id === 'flug') setFlight({ to: null, follow: null });
    if (open === id) loka(); else opna(id);
  }, [open, opna, loka, afrita]);

  /* ── going about the world ─────────────────────────────────────────── */
  const ferdast = useCallback((i: number) => {
    const n = (i + places.length) % places.length;
    setAt(n); setTravelled(true); setTitle(places[n] ?? null);
  }, [places]);
  useEffect(() => {
    if (!title) return;
    const t = setTimeout(() => setTitle(null), TITLE_MS);
    return () => clearTimeout(t);
  }, [title]);
  const flettaMynd = useCallback((step: 1 | -1) => setPlate(p => (p + step + plates.length) % plates.length), [plates.length]);
  const fljuga = useCallback((to: Stadur | null, follow: string | null = null) => { setFlight({ to, follow }); opna('flug'); }, [opna]);
  const deila = useCallback(async (s: Stadur) => {
    const url = `${window.location.origin}/stadur/${s.id}`;
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await nav.share({ title: `${s.name} · ${SITE_NAME}`, url }); return; } catch (e) { if ((e as DOMException)?.name === 'AbortError') return; }
    }
    if (await copyText(url)) toast('Afritað', s.name); else window.prompt('Afritaðu hlekkinn:', url);
  }, []);

  /* ── the visitor's hands: keys, wheel, pointer ─────────────────────── */
  useEffect(() => (root.current ? horfa(root.current) : undefined), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || modalOpen()) return;
      const on = e.target instanceof HTMLElement ? e.target : null;
      if (on && (on.isContentEditable || on.closest('input, textarea, select'))) return;
      if (e.key === 'Escape') { if (open) { e.preventDefault(); loka(); } return; }
      if (/^[1-9]$/.test(e.key)) { const h = HLUTIR[Number(e.key) - 1]; if (h) { if (open) nota(h.id); else equip(h.id); } return; }
      if (e.key.toLowerCase() === 'e' && !e.repeat) { if (open) loka(); else opna('birgdir'); return; }
      if (open) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const step = e.key === 'ArrowRight' ? 1 : -1;
        if (e.shiftKey) root.current?.dispatchEvent(new CustomEvent('jod:turn', { detail: step }));
        else ferdast(at + step);
      } else if (e.key === 'Enter' && (!on || on === document.body)) nota(held);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, held, at, nota, equip, opna, loka, ferdast]);
  useEffect(() => {
    if (open) return;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      sum += e.deltaMode === 0 ? e.deltaY : e.deltaY * 40;
      if (Math.abs(sum) < NOTCH) return;
      const step = sum > 0 ? 1 : -1; sum = 0;
      setHeld(h => { const next = beside(h, step); if (next === 'eftirlyst') setPoster(true); warm(next); return next; });
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [open]);
  /* a link to one of the windows (the boss bar's, a line of chat) opens it here rather than through the address */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || !plainClick(e)) return;
      const href = (e.target as Element | null)?.closest?.('a[href*="#"]')?.getAttribute('href');
      if (!href) return;
      const [to, hash] = href.split('#');
      const id = (to === '' || to === '/' || to === window.location.pathname) ? opensAt(hash, to || window.location.pathname) : null;
      if (id) { e.preventDefault(); opna(id); }
    };
    /* a friend who just came in, pressed in the chat: the live map goes to them */
    const onFollow = (e: Event) => fljuga(null, (e as CustomEvent<string>).detail);
    document.addEventListener('click', onClick);
    window.addEventListener('jod:follow', onFollow);
    return () => { document.removeEventListener('click', onClick); window.removeEventListener('jod:follow', onFollow); };
  }, [opna, fljuga]);

  /* what can wait does, until the browser rests; then the pictures on either side, so going there is at once */
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => setAwake(true);
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
  }, []);
  /* the hands and the map they raise, so it comes up at the first tap */
  useEffect(() => {
    if (!awake) return;
    for (const src of ['/hendi/hendur.webp', KORT_STORT.src]) { const i = new Image(); i.fetchPriority = 'low'; i.src = src; }
  }, [awake]);
  useEffect(() => {
    if (!travelled) return;
    for (const step of [1, -1]) {
      const src = places[(at + step + places.length) % places.length]?.photo;
      if (src) { const p = heimsmynd(src), i = new Image(); i.sizes = p.sizes ?? ''; i.srcset = p.srcSet ?? ''; }
    }
  }, [at, travelled, places]);

  const start = places.find(s => s.photo)?.photo ?? null;
  const view: Utsyni = open === 'myndir' && plates[plate] ? { key: `m${plates[plate].id}`, src: plates[plate].src }
    : here?.photo ? { key: `s${here.id}`, src: here.photo }
    : here?.world ? { key: `s${here.id}`, over: here.world }
    : { key: 'fyrsta', src: start ?? '/screenshots/the-village.webp' };
  const windowed = open !== null && open !== 'heimur' && open !== 'myndir' && open !== 'einvigi' && open !== 'flug';

  return (
    <div ref={root} className={`h${open ? ` er-opid er-${open}` : ''}${windowed ? ' er-gluggi' : ''}${travelled ? ' er-farid' : ''}`}>
      <div className="h-sjon"><Sjon view={view} /></div>
      {effects && !calm && awake && open !== 'flug' && <Himinn nights={nights} snow={season.snow} fireworks={season.fireworks} list={server.online ? server.list : []} />}
      {awake && <NightTitle nights={nights} />}

      <main id="efni">
        <div className="h-efri">
          <Stada server={server} nights={nights} />
          <header className="h-titill">
            <h1 aria-label={SITE_NAME}>{[...SITE_NAME].map((c, i) => <span key={i} aria-hidden="true" style={{ color: Letur[i] }}>{c}</span>)}</h1>
            <p>Heimur vinahópsins <span>síðan sumarið 2024</span></p>
            {!travelled && <Upphropun inside={inside} planned={nights.nights.some(n => n.phase !== 'over')} facts={facts} />}
          </header>
          {awake && <Chat active={open === null} covered={open !== null} server={server} />}
        </div>
        {title && <p key={title.id} className="h-komid" role="status"><b>{title.name}</b><span>{title.sub}</span></p>}

        {here && (
          <section className="h-f3" aria-label="Hvar þú ert">
            <p>{here.name}</p>
            {here.world && <p className="h-f3__hnit">{here.world.x} / {here.world.y} / {here.world.z}</p>}
            {here.builders.length > 0 && <p className="h-f3__byggt">Byggði: {andList(here.builders)}</p>}
            <div className="h-rod">
              <button type="button" className="h-hnappur h-hnappur--or" onClick={() => ferdast(at - 1)} aria-label="Fyrri staður">←</button>
              <button type="button" className="h-hnappur h-hnappur--or" onClick={() => ferdast(at + 1)} aria-label="Næsti staður">→</button>
            </div>
          </section>
        )}

        <div className="h-midja">
          <div className="h-sveifla"><Hond held={held} away={open === 'heimur' || open === 'flug' || open === 'myndir' || windowed} place={here} onUse={() => nota(held)} /></div>
        </div>

        {windowed && <div className="h-skuggi" onClick={loka} aria-hidden="true" />}
        {open === 'heimur' && <StoraKort places={places} bases={bases} current={at} online={!!server.online} onClose={loka} onShare={deila}
          onGo={i => { ferdast(i); loka(); }} onFly={id => fljuga(places.find(s => s.id === id) ?? null)} />}
        {open === 'taflan' && <Bok onClose={loka} />}
        {open === 'eftirlyst' && <Eftirlyst server={server} onClose={loka} />}
        {open === 'kvold' && <Kvold server={server} onClose={loka} />}
        {open === 'hillan' && <Kista version={server.version} onClose={loka} />}
        {open === 'myndir' && <Myndir plates={plates} at={plate} onTurn={flettaMynd} onClose={loka} />}
        {open === 'einvigi' && <Einvigi onClose={loka} />}
        {open === 'birgdir' && <Birgdir held={held} onTake={nota} onClose={loka} />}
        {open === 'flug' && <Flug server={server} bases={bases} to={flight.to} follow={flight.follow} onClose={loka}
          onPlace={id => { const i = places.findIndex(s => s.id === id); if (i >= 0) { setAt(i); setTravelled(true); } }} />}
      </main>

      {/* the day's Yule Lad hides in one of three spots */}
      {awake && open === null && (['mesa', 'fire', 'hero'] as const).map(spot => <YuleLad key={spot} season={season} spot={spot} />)}
      <p className="h-heiti" aria-live="polite">{hlutur(held).name}</p>
      <Belti held={held} counts={{ taflan: news.count ?? 0, hillan: packs, myndir: plates.length }} haus={poster ? <Haus /> : undefined}
        onUse={nota} onNear={warm} more={open === 'birgdir'} onMore={() => (open === 'birgdir' ? loka() : opna('birgdir'))} />
      <ToastHost />
      {awake && <AdvancementToasts />}
    </div>
  );
}
