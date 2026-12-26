'use client';

import '@/app/sneid.css';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import type { BaseLink } from '@/lib/base-links';
import type { HomeData } from '@/lib/home-data';
import type { PlayNightResponse } from '@/app/api/playnight/route';
import type { Svif } from '@/effects/svif';
import { CREW, HEITI, SERVER_IP, SITE_NAME, plainClick } from '@/components/badlands/data';
import { copyText, modalOpen, seedStatus, useEffectsAllowed, useReducedMotionPref, useServerStatus } from '@/components/badlands/hooks';
import { lostLayer, lostEffect } from '@/components/badlands/lost';
import { seedNights, usePlayNight } from '@/components/badlands/night';
import { fullHouseOf } from '@/components/badlands/signal';
import { useSeason, YuleLad } from '@/components/badlands/Season';
import { useTabLantern } from '@/components/badlands/tabLantern';
import AdvancementToasts from '@/components/badlands/AdvancementToasts';
import NightTitle from '@/components/badlands/NightTitle';
import ToastHost, { toast } from '@/components/badlands/Toast';
import { useBoardNews } from '@/components/board/news';
import Jardlag from './Jardlag';
import Kubbur, { NARROW } from './Kubbur';
import Mynd from './Mynd';
import Stada, { useNightLine } from './Stada';
import { Vistfang } from '@/components/Vistfang';
import Timi from './Timi';
import type { Heim, Hvar } from './Gatt';
import { HREIN, LJOS, RUM, SIDA, birta, dimmt, himinn, innan, kassi, isRumId, ljosNu, ljosin, mal, midja, namedIn, op, opensAt, rumMynd, skref, TEIKNING, varpa, way, type Ljos, type OpnId, type RumId, type Snid, type Stadur } from './rum';

/* Each room is a file of its own, fetched when it is gone into, or a moment
   before, when the pointer comes to its door. */
const load = {
  eftirlyst: () => import('./Eftirlyst'), kvold: () => import('./Kvold'), hillan: () => import('./Hillan'),
  myndir: () => import('./Myndir'), einvigi: () => import('./Einvigi'), flug: () => import('./Gatt'), meira: () => import('./Meira'), stadur: () => import('./Stadarspjald'),
};
const Eftirlyst = dynamic(() => load.eftirlyst().catch(lostLayer), { ssr: false });
const Kvold = dynamic(() => load.kvold().catch(lostLayer), { ssr: false });
const Hillan = dynamic(() => load.hillan().catch(lostLayer), { ssr: false });
const Myndir = dynamic(() => load.myndir().catch(lostLayer), { ssr: false });
const Einvigi = dynamic(() => load.einvigi().catch(lostLayer), { ssr: false });
const Gatt = dynamic(() => load.flug().catch(lostLayer), { ssr: false });
const Meira = dynamic(() => load.meira().catch(lostLayer), { ssr: false });
const Stadarspjald = dynamic(() => load.stadur().catch(lostLayer), { ssr: false });
const Chat = dynamic(() => import('@/components/badlands/Chat').catch(lostEffect), { ssr: false });
const Vedur = dynamic(() => import('@/effects/Vedur').catch(lostEffect), { ssr: false });
/* whether the fire in the cave is out (Kvold.tsx), for its picture to be the right one when it is asked for ahead */
let slokkt = false;
const warm = (id: string) => {
  if (id in load) load[id as keyof typeof load]().catch(() => { /* asked again when it is gone into */ });
  if (isRumId(id)) new Image().src = rumMynd(id === 'kvold' && slokkt ? 'slokkt' : id);
};

/* The 3D map is a few megabytes, so it is not asked for by a pointer that only
   passes the portal by; and what was made ready for nobody is let go again. */
const BID_MS = 220, GEYMA_MS = 40_000;
/* into a room: the view closes in on its mouth, and the room opens before it is quite there */
const IN_MS = 560;
const OPEN_AT_MS = 400;
/* how near a place is come to, in pixels to a block */
const NEAR: Record<Snid, number> = { breid: 9, mjo: 6.5 };

/** The weather, when there is any: snow in winter, rockets on gamlárskvöld and over a full house. */
function Vedrid({ nights, snow, fireworks, list }: { nights: PlayNightResponse; snow: boolean; fireworks: boolean; list: string[] }) {
  const { state } = usePlayNight(nights);
  const full = !!state && state !== nights && fullHouseOf(state.nights, list);
  return snow || fireworks || full ? <Vedur snow={snow} fireworks={fireworks || full} /> : null;
}

const cutNow = (): Snid => (window.matchMedia(NARROW).matches ? 'mjo' : 'breid');

export interface SneidProps { bases: BaseLink[]; initial: HomeData; /** the place a link names (/stadur/<id>) */ place?: number }

/** The front page: a real piece of the world, cut out down to bedrock. The
    town stands on it, lit as the hour is, and the site's rooms are dug into
    its side. Going somewhere is going there. */
export default function Sneid({ bases, initial, place }: SneidProps) {
  seedStatus(initial.status);
  seedNights(initial.nights);
  const router = useRouter();
  const server = useServerStatus(initial.status);
  const season = useSeason(initial.season);
  const effects = useEffectsAllowed();
  const calm = useReducedMotionPref();
  const { count } = useBoardNews();
  useTabLantern(server);
  const { nights, plates, places, lines, facts } = initial;
  const night = useNightLine(nights, server);
  useEffect(() => { slokkt = !night && !(server.online && server.list.length > 0); });
  const says = useMemo(() => (night ? { ...lines, kvold: `${night.when}, ${night.who}` } : lines), [lines, night?.when, night?.who]); // eslint-disable-line react-hooks/exhaustive-deps

  const [open, setOpen] = useState<OpnId | null>(null);
  const [from, setFrom] = useState<'inn' | 'v' | 'h' | 'u' | 'n' | null>(null);   // the way the room is come into
  const [chosen, setChosen] = useState<number | null>(() => { const i = place === undefined ? -1 : places.findIndex(s => s.id === place); return i < 0 ? null : i; });
  const [errand, setErrand] = useState<{ to: Stadur | null; follow: string | null }>({ to: null, follow: null });
  const [away, setAway] = useState(false);        // the view has left home
  const [awake, setAwake] = useState(false);      // the first paint is over: what can wait comes now
  const seen = useRef(false);
  useEffect(() => { seen.current = awake; }, [awake]);
  const view = useRef<Svif | null>(null);
  const onReady = useCallback((v: Svif | null) => { view.current = v; }, []);
  const entering = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openNow = useRef<OpnId | null>(null);
  useEffect(() => { openNow.current = open; }, [open]);
  /* the portal: not there, the map on its other side being made ready, on the way through, or the visitor on that side */
  const [gate, setGate] = useState<'nei' | 'tilbuin' | 'ferd' | 'inni'>('nei');
  const straight = useRef(false);                 // no block to be seen on the way in: come by an address, or out of a room

  /* ── the light ─────────────────────────────────────────────────────── */
  const [clock, setClock] = useState(initial.hour);
  const [set, setSet] = useState<number | null>(null);     // the hour the visitor has put it at
  const hour = set ?? clock;
  /* the light that is most of the hour comes first, by itself; what else the hour has in it when the browser rests, so between two lights a phone does not wait for both */
  const [asked, setAsked] = useState<readonly Ljos[]>(() => [ljosNu(initial.hour)]);
  const [come, setCome] = useState<ReadonlySet<Ljos>>(() => new Set());
  const [lit, setLit] = useState(() => HREIN[ljosNu(initial.hour)]);   // the hour the block is drawn at: it waits for its pictures
  const ask = useCallback((l: readonly Ljos[]) => setAsked(was => (l.every(x => was.includes(x)) ? was : LJOS.filter(x => was.includes(x) || l.includes(x)))), []);
  const askAll = useCallback(() => ask(LJOS), [ask]);
  const moveHour = useCallback((h: number) => { askAll(); setSet(h); }, [askAll]);
  const onLight = useCallback((l: Ljos) => setCome(was => (was.has(l) ? was : new Set(was).add(l))), []);
  const need = ljosin(hour);
  if (lit !== hour && need.every(l => come.has(l))) setLit(hour);
  /* The page may have been drawn a while ago (it is kept between visits), and
     the evening goes on while it is open: the clock is read as the page is
     taken up, and every few minutes after. */
  useEffect(() => {
    const read = () => { const d = new Date(), h = d.getUTCHours() + d.getUTCMinutes() / 60; ask(awake ? ljosin(h) : [ljosNu(h)]); setClock(was => (Math.abs(was - h) < 0.05 ? was : h)); };
    const first = setTimeout(read, 0), id = setInterval(read, 300_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [ask, awake]);
  const weight = useMemo(() => { const b = birta(lit); return { dagur: 1, solsetur: b.solsetur, nott: b.nott }; }, [lit]);
  const dark = dimmt(hour);

  /* ── going about ───────────────────────────────────────────────────── */
  /** Where the view is for a place, set beside its card; null, the whole block, where it is not on this cut of it. */
  const stand = useCallback((s: Stadur | undefined): Heim => {
    const cut = cutNow(), g = mal(cut);
    if (!s?.world || !innan(cut, s.world)) return null;
    const p = varpa(cut, s.world), w = window.innerWidth, h = window.innerHeight, up = Math.min(40, Math.max(0, (s.roof ?? s.world.y) - s.world.y)) * 0.42 * p.b;
    const plane = document.querySelector<HTMLElement>('.sn-kubbur')?.offsetWidth ?? w;
    return { to: { u: p.u / g.pw, v: (p.v - up) / g.ph, k: (NEAR[cut] * g.pw) / (plane * p.b) }, at: cut === 'mjo' ? { x: w / 2, y: h * 0.3 } : { x: w > 1000 ? w * 0.4 : w * 0.32, y: h * 0.5 } };
  }, []);
  /** The view on a place, or on the whole again. On the way out of the portal the portal takes it there itself. */
  const lita = useCallback((s: Stadur | undefined, ms?: number) => {
    if (openNow.current === 'flug') return;
    const to = stand(s);
    if (to) view.current?.fara(to.to, to.at, ms); else view.current?.heim(ms);
  }, [stand]);

  /* ── the address says where one is: a room in its hash, a place in its path ── */
  const show = useCallback((id: OpnId | null, how: typeof from = null) => {
    clearTimeout(entering.current);
    if (id === 'flug') straight.current = !seen.current || (openNow.current !== null && isRumId(openNow.current));
    setFrom(how); setOpen(id);
  }, []);
  /** What is behind a door, made ready as the pointer or a thumb comes to it: a room's own files, or a page. */
  const til = useCallback((id: string) => {
    const page = isRumId(id) && SIDA[id];
    if (page) router.prefetch(page, { kind: 'full' }); else warm(id);
  }, [router]);
  /** The view and what is open, set by the address. */
  const read = useCallback((ms?: number) => {
    const { hash, pathname, search } = window.location, id = opensAt(hash, pathname), named = namedIn(pathname, search);
    const page = id && isRumId(id) && SIDA[id];
    if (page) { router.replace(page); return; }
    const i = id || named === null ? -1 : places.findIndex(s => s.id === named);
    show(id);
    setChosen(i < 0 ? null : i);
    if (i >= 0) lita(places[i], ms); else if (!id) lita(undefined);
  }, [places, lita, show, router]);
  /** One step in the history (skref, rum.ts). False when it is a step back, which the address answers for when it has gone. */
  const stiga = useCallback((to: Parameters<typeof skref>[1]) => {
    const step = skref({ pathname: window.location.pathname, search: window.location.search, hash: window.location.hash, state: history.state }, to);
    if (step.act === 'back') { history.back(); return false; }
    if (step.act !== 'kyrrt') history[step.act === 'push' ? 'pushState' : 'replaceState']({ ...history.state, jodRoom: undefined, jodPlace: undefined, ...step.mark }, '', step.url);
    return true;
  }, []);
  useEffect(() => {
    /* A link to a place carried #heimur when the world was a room of its own; the world is the page now. */
    if (window.location.hash === '#heimur') history.replaceState(history.state, '', window.location.pathname + window.location.search);
    if (opensAt(window.location.hash, window.location.pathname) || namedIn(window.location.pathname, window.location.search) !== null) read(1400);
    const moved = () => read();
    window.addEventListener('popstate', moved);
    return () => { clearTimeout(entering.current); window.removeEventListener('popstate', moved); };
  }, [read]);
  /* A phone turned on its side is shown the other cut of the block, in which nothing is where it was: the place one is at is found on it, and anything else is the whole again. */
  useEffect(() => {
    const q = window.matchMedia(NARROW), turned = () => { if (openNow.current === null) lita(chosen === null ? undefined : places[chosen], 0); };
    q.addEventListener('change', turned);
    return () => q.removeEventListener('change', turned);
  }, [chosen, places, lita]);
  /** To a place, or up from it to the whole world. */
  const velja = useCallback((i: number | null) => {
    if (i === null) { setChosen(null); lita(undefined); stiga(null); return; }
    show(null);
    setChosen(i);
    lita(places[i]);
    stiga({ place: places[i].id });
  }, [places, lita, show, stiga]);
  /** Into the rock: the view closes in on the mouth, and `then` opens. */
  const inn = useCallback((mouth: RumId, then: () => void) => {
    const cut = cutNow(), g = mal(cut), { mouth: o } = op(cut, mouth), m = midja(o), w = window.innerWidth;
    const plane = document.querySelector<HTMLElement>('.sn-kubbur')?.offsetWidth ?? w;
    view.current?.fara({ u: m.u / g.pw, v: m.v / g.ph, k: Math.min(26, (w * 1.05) / kassi(o).w) * (g.pw / plane) }, undefined, IN_MS);
    clearTimeout(entering.current);
    entering.current = setTimeout(then, OPEN_AT_MS);
  }, []);
  const opna = useCallback((id: OpnId) => {
    const was = openNow.current;
    til(id);
    const page = isRumId(id) && SIDA[id];
    if (page) {
      /* a room, or the drawer, is one entry in the history, and the page takes its place in it */
      const go = () => (opensAt(window.location.hash, window.location.pathname) ? router.replace(page) : router.push(page));
      if (calm || (was && was !== 'meira')) { go(); return; }
      setChosen(null); setOpen(null);
      inn(id, go);
      return;
    }
    stiga({ room: id });
    setChosen(null);
    if (id === 'meira' || id === 'flug') { show(id); return; }
    if (was && isRumId(was) && isRumId(id)) { show(id, was === id ? null : way(was, id)); return; }
    if (calm || (was && was !== 'meira')) { show(id); return; }
    if (was === 'meira') setOpen(null);
    inn(id, () => show(id, 'inn'));
  }, [show, inn, calm, stiga, til, router]);
  /** Up from a room, to where it was gone into from. */
  const loka = useCallback(() => {
    show(null);
    if (stiga(null)) read();
  }, [show, stiga, read]);
  const fara = useCallback((to: Stadur | null, follow: string | null = null) => { setErrand({ to, follow }); opna('flug'); }, [opna]);
  const gatt = useCallback(() => fara(null), [fara]);
  /* the pointer at the portal: its own small files come at once, and if it stays the map begins to load */
  const bid = useRef<ReturnType<typeof setTimeout>>(undefined), left = useRef(-1e9);
  const nalaegt = useCallback((id: string) => {
    til(id);
    /* the keyboard is put back on the portal when one is come out of it, and that is no wish to go in again */
    if (id !== 'flug' || calm || performance.now() - left.current < 600 || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    clearTimeout(bid.current);
    bid.current = setTimeout(() => setGate(g => (g === 'nei' ? 'tilbuin' : g)), BID_MS);
  }, [calm, til]);
  const fjarri = useCallback(() => clearTimeout(bid.current), []);
  useEffect(() => {
    if (gate !== 'tilbuin' || open === 'flug') return;
    const id = setTimeout(() => setGate(g => (g === 'tilbuin' ? 'nei' : g)), GEYMA_MS);
    return () => clearTimeout(id);
  }, [gate, open]);
  const hvar = useCallback((h: Hvar) => { if (h === 'uti') left.current = performance.now(); setGate(h === 'uti' ? 'nei' : h); }, []);

  const afrita = useCallback(async () => {
    const ok = await copyText(SERVER_IP);
    toast(ok ? 'Afritað' : 'Vistfangið er', SERVER_IP);
  }, []);
  const deila = useCallback(async (s: Stadur) => {
    const url = `${window.location.origin}/stadur/${s.id}`;
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await nav.share({ title: `${s.name} · ${SITE_NAME}`, url }); return; } catch (e) { if ((e as DOMException)?.name === 'AbortError') return; }
    }
    if (await copyText(url)) toast('Afritað', s.name); else window.prompt('Afritaðu hlekkinn:', url);
  }, []);

  /* ── the keys ──────────────────────────────────────────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || modalOpen()) return;
      const on = e.target instanceof HTMLElement ? e.target : null;
      if (on && (on.isContentEditable || on.closest('input, textarea, select'))) return;
      if (e.key === 'Escape') {
        if (open) { e.preventDefault(); loka(); } else if (chosen !== null) velja(null); else if (away) view.current?.heim();
        return;
      }
      if (/^[1-7]$/.test(e.key)) { const r = RUM[Number(e.key) - 1]; if (open !== 'flug') { if (r) opna(r.id); else gatt(); } return; }
      if (e.key.toLowerCase() === 'e' && !e.repeat) { if (open === 'meira') loka(); else if (!open) opna('meira'); return; }
      if (open) return;
      const side = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, down = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (side && chosen !== null) velja((chosen + side + places.length) % places.length);
      else if (side || down) view.current?.stiga(side * 0.16, down * 0.16);
      else if (e.key === '+' || e.key === '=') view.current?.nalgast(1.5);
      else if (e.key === '-') view.current?.nalgast(1 / 1.5);
      else if (e.key === '0') view.current?.heim();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, chosen, away, places.length, opna, loka, velja, gatt]);
  /* a link to one of the rooms (the status, a line of chat, a note) opens it here rather than through the address */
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
    const onFollow = (e: Event) => fara(null, (e as CustomEvent<string>).detail);
    document.addEventListener('click', onClick);
    window.addEventListener('jod:follow', onFollow);
    return () => { document.removeEventListener('click', onClick); window.removeEventListener('jod:follow', onFollow); };
  }, [opna, fara]);

  /* what can wait does, until the browser rests */
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => setAwake(true);
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
  }, []);
  /* the world on the other side of the portal tells which place was chosen there: the visitor comes back to it */
  const back = useRef<number | null>(null);
  const heimaftur = useCallback(() => { const i = back.current; back.current = null; if (i === null) loka(); else velja(i); }, [loka, velja]);

  const here = chosen === null ? undefined : places[chosen];
  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const inside = CREW.filter(n => lower.includes(n.toLowerCase())).length;
  const under = open !== null && isRumId(open);
  const through = gate === 'ferd' || (open === 'flug' && gate !== 'inni');
  const covered = under || gate === 'inni';
  return (
    <div className={`sn${under ? ' er-nidri' : ''}${covered ? ' er-hulid' : ''}${through ? ' er-i-ferd' : ''}${here ? ' er-a-stad' : ''}${away ? ' er-naer' : ''}${night ? ' er-kvold' : ''}${dark ? ' er-nott' : ''}${set === null ? ' er-klukka' : ''}`} style={{ '--himinn': himinn(hour) } as React.CSSProperties}>
      <main id="efni" onClick={e => { if (chosen !== null && !(e.target as Element).closest('button, a, .sn-spjald, .sn-fotur, .sn-horn')) velja(null); }}>
        <Kubbur places={places} chosen={chosen} lights={asked} weight={weight} onLight={onLight} online={!!server.online && !covered} onReady={onReady}
          onPlace={velja} onRoom={opna} onPortal={gatt} onNear={nalaegt} onFar={fjarri} onAway={setAway} news={count ?? 0} lines={says} covered={covered} alive={effects && !calm && awake && !covered && !through}>
          {/* the day's Yule Lad hides in one of three spots: up by the lighthouse, by the fire, or on the block's front corner */}
          {awake && !covered && (['mesa', 'fire', 'hero'] as const).map(spot => <YuleLad key={spot} season={season} spot={spot} mynd={`/sneid/lad-${weight.nott > 0.5 ? 'nott' : weight.solsetur > 0.5 ? 'solsetur' : 'dagur'}.webp${TEIKNING}`} />)}
        </Kubbur>
        {effects && !calm && awake && !covered && <Vedrid nights={nights} snow={season.snow} fireworks={season.fireworks} list={server.online ? server.list : []} />}

        {/* the title is built into the block; this is it for those who are read to */}
        <h1 className="sn-falid">{HEITI}</h1>
        <div className="sn-hud sn-horn">
          <Stada server={server} night={night} />
          <button type="button" className="sn-hnappur" aria-expanded={open === 'meira'} onClick={() => (open === 'meira' ? loka() : opna('meira'))} onPointerEnter={() => warm('meira')}>Meira</button>
        </div>
        <div className="sn-hud sn-spjallid">{awake && <Chat active={!covered} covered={covered} server={server} />}</div>
        <div className="sn-hud sn-fotur">
          <p className="sn-vistfang"><button type="button" onClick={afrita} aria-label={`Afrita ${SERVER_IP}`}><Vistfang /></button><button type="button" className="sn-hnappur" onClick={afrita} aria-hidden="true" tabIndex={-1}>Afrita</button></p>
          <nav className="sn-dyr" aria-label="Herbergin">
            {RUM.map(r => <a key={r.id} href={SIDA[r.id] ?? `#${r.id}`} onPointerEnter={() => til(r.id)} onFocus={() => til(r.id)} onClick={e => { if (plainClick(e.nativeEvent)) { e.preventDefault(); opna(r.id); } }}><Mynd n={r.icon} />{r.name}{r.id === 'taflan' && !!count && <em aria-label={`${count} ólesið`}>{count}</em>}</a>)}
          </nav>
          <div className="sn-fotur__timi">
            <Timi hour={hour} own={set !== null} night={dark} onHour={moveHour} onNear={askAll} onNow={() => setSet(null)} />
            <div className="sn-naerni">
              <button type="button" onClick={() => view.current?.nalgast(1 / 1.6)} aria-label="Fjær" disabled={!away}>−</button>
              <button type="button" onClick={() => view.current?.nalgast(1.6)} aria-label="Nær">+</button>
            </div>
          </div>
        </div>
        {away && !here && !covered && <button type="button" className="sn-hud sn-hnappur sn-ut" onClick={() => velja(null)}>Allur heimurinn</button>}
        {here && !open && !through && gate !== 'inni' && <Stadarspjald place={here} bases={bases} onStep={d => velja((chosen! + d + places.length) % places.length)} onFly={() => fara(here)} onShare={() => void deila(here)} onClose={() => velja(null)} />}
        {awake && <NightTitle nights={nights} />}

        {under && (
          <div key={open} className={`sn-undir${from ? ` kemur-${from}` : ''}`}>
            {open === 'eftirlyst' && <Eftirlyst server={server} onClose={loka} />}
            {open === 'kvold' && <Kvold server={server} onClose={loka} />}
            {open === 'hillan' && <Hillan version={server.version} onClose={loka} />}
            {open === 'myndir' && <Myndir plates={plates} places={places} onPlace={velja} onClose={loka} />}
            {open === 'einvigi' && <Einvigi onClose={loka} />}
          </div>
        )}
        {(open === 'flug' || gate !== 'nei') && <Gatt server={server} bases={bases} inside={open === 'flug'} view={view} cut={cutNow} straight={straight} hour={lit} calm={calm} to={errand.to} follow={errand.follow}
          home={() => stand(here)} onHvar={hvar} onClose={heimaftur} onPlace={id => { const i = places.findIndex(s => s.id === id); if (i >= 0) back.current = i; }} />}
        {open === 'meira' && <Meira inside={inside} planned={night !== null} facts={facts} onPortal={gatt} onClose={loka} />}
      </main>
      {under && <Jardlag here={open} news={count ?? 0} onGo={opna} onUp={loka} onNear={til} />}
      <ToastHost />
      {awake && <AdvancementToasts />}
    </div>
  );
}
