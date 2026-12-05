'use client';

// A member's wall: their wanted poster at the top, the pin slot under it
// when it is their own, and everything they have pinned, newest first.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { lostLayer } from '@/components/badlands/lost';
import type { CrewProfile, CrewEntry } from '@/lib/crew-types';
import type { SignWood } from '@/lib/sign-wood';
import { nameEm } from '@/lib/name-width';
import { LIMITS, NAME_MAX, PASSWORD_MIN, allPhotos, coverPhoto, sameUser } from '@/lib/crew-types';
import type { PlayerStat, StatsResponse } from '@/app/api/stats/route';
import { andList, formatDate } from '@/lib/format';
import { creaseLabel } from './crease';
import { errorFrom, failure, OFFLINE } from '@/lib/crew-upload';
import AddressBar from '@/components/badlands/AddressBar';
import Footer from '@/components/badlands/Footer';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CloseIcon, Lantern, Seal } from '@/components/badlands/Bits';
import type { CornerMark } from '@/lib/corner-layout';
import { PAGE_LINKS, STAT_TABS, type StatKey } from '@/components/badlands/data';
import type { Charge } from '@/components/badlands/outlaws';
import NightSky from '@/components/badlands/NightSky';
import { landFocus, seedSession, useBackCloses, useBackdropClose, useCrewSession, useDialogFocus, useRestored, useScrollLock, type CrewSessionSeed } from '@/components/badlands/hooks';
import { photoProps, PHOTO_SIZES } from '@/components/badlands/photo';
import type { WallAdvancement } from '@/lib/advancements';
import Advancements from './Advancements';
import NextMarks from './NextMarks';
import { standingOf, wallPosted } from './bounty';
import PosterCharge from './PosterCharge';
import Composer from './Composer';
import Print from './Print';

/* The lightbox and the motion library it throws with are a chunk of their
   own, fetched once the page is idle; the wall itself needs neither. */
const WallLightbox = dynamic(() => import('./WallLightbox').catch(lostLayer), { ssr: false });

/** A place on the map, as the wall needs it: to pin things at and to list what the member built. */
export interface WallPlace { id: number; label: string; sublabel: string; builders: string[]; wood: SignWood }

/** What the member built, seen in the world: the still of the flight down
    (src/lib/map-flight.ts) that shows their places best, and where each of
    them stands in it, as fractions of its width and height, numbered and
    parted so no two marks touch (src/lib/corner-layout.ts). Worked out on
    the server, so the wall carries the picture and the spots, not the
    flight's cameras. */
export interface WallCorner { src: string; pins: CornerMark[] }

// ─── Login: the password, or a link by post ───────────────────────────────────

function LoginModal({ username, onSuccess, onClose }: { username: string; onSuccess: () => void | Promise<void>; onClose: () => void }) {
  const [token,   setToken]   = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  /* a sign-in link asked for by post: on its way, or asked for */
  const [mail,    setMail]    = useState<'idle' | 'sending' | 'sent'>('idle');
  const { box, backdrop } = useWallDialog(onClose);

  async function askForLink() {
    setMail('sending');
    setError('');
    try {
      const res = await fetch('/api/crew/invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
      if (res.ok) setMail('sent');
      else { setError(await errorFrom(res)); setMail('idle'); }
    } catch { setError(OFFLINE); setMail('idle'); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/crew/auth', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, token }),
      });
      /* the wall is drawn as the member's own before the slip is taken down: closed first, the keyboard's
         focus went back to "Þetta er ég", which was gone a moment later, and was dropped to the top of the page */
      if (res.ok) { await onSuccess(); onClose(); }
      else setError(await errorFrom(res));
    } catch { setError(OFFLINE); }
    finally   { setLoading(false); }
  }

  return (
    <div ref={box} tabIndex={-1} className="b-modal" {...backdrop} role="dialog" aria-modal="true" aria-label="Skrá inn">
      <form className="b-paper b-modal__box" onSubmit={submit}>
        <p className="b-modal__title">Skrá inn sem {username}</p>
        <p className="b-modal__sub">Notaðu lykilorðið sem þú valdir þér á veggnum. Áttu ekki lykilorð eða manstu það ekki? Fáðu tengil í pósti eða biddu stjórnandann um einn.</p>
        <label className="b-visually-hidden" htmlFor="w-login-pw">Lykilorð</label>
        <input id="w-login-pw" type="password" className={`b-input${error ? ' is-error' : ''}`} value={token} onChange={e => setToken(e.target.value)} placeholder="Lykilorð" autoFocus autoComplete="current-password" />
        {error && <p className="b-err" role="alert">{error}</p>}
        {mail === 'sent'
          ? <p className="b-modal__ok" role="status">Sé netfang skráð á {username} kemur tengill í pósti eftir smástund. Opnaðu hann í tækinu sem þú vilt nota.</p>
          : <p className="b-modal__alt"><button type="button" className="b-link" onClick={askForLink} disabled={mail === 'sending'}>{mail === 'sending' ? 'Sendi…' : 'Senda mér innskráningartengil í pósti'}</button></p>}
        <div className="b-modal__actions">
          <button type="submit" className="b-btn b-btn--solid" disabled={loading || !token}>{loading ? 'Athuga…' : 'Skrá inn'}</button>
          <button type="button" className="b-btn" onClick={onClose}>Hætta við</button>
        </div>
      </form>
    </div>
  );
}

/* The wall's dialogs share one frame: Escape and the phone's back gesture
   close it, the page stays still behind it, and only a click that starts on
   the dark closes it, so a password dragged-to-select past the paper's edge
   is not thrown away. */
function useWallDialog(onClose: () => void) {
  /* the dialog itself, which holds focus until a field inside can take it */
  const box = useRef<HTMLDivElement>(null);
  useScrollLock();
  useDialogFocus(box);
  useBackCloses(true, onClose);
  /* the latest onClose through a ref: every caller passes a fresh arrow, and the key was unbound and bound again on each render of the wall */
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return { box, backdrop: useBackdropClose(onClose) };
}

// ─── A password of the member's own ───────────────────────────────────────────
// Chosen on the wall once they are in; from then on "Þetta er ég" works on
// any phone or computer without a link from the admin.

function PasswordModal({ username, change, onDone, onClose }: { username: string; change: boolean; onDone: () => void; onClose: () => void }) {
  const [pw,      setPw]      = useState('');
  const [again,   setAgain]   = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { box, backdrop } = useWallDialog(onClose);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw !== again) { setError('Lykilorðin eru ekki eins.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/crew/${username}/password`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      if (res.ok) { onDone(); onClose(); }
      else setError(await errorFrom(res));
    } catch { setError(OFFLINE); }
    finally   { setLoading(false); }
  }

  return (
    <div ref={box} tabIndex={-1} className="b-modal" {...backdrop} role="dialog" aria-modal="true" aria-label="Lykilorð">
      <form className="b-paper b-modal__box" onSubmit={submit}>
        <p className="b-modal__title">{change ? 'Nýtt lykilorð' : 'Veldu þér lykilorð'}</p>
        <p className="b-modal__sub">Með lykilorði skráirðu þig inn í hvaða síma eða tölvu sem er undir „Þetta er ég“, án þess að fá tengil frá stjórnandanum. Minnst {PASSWORD_MIN} stafir.</p>
        <label className="b-visually-hidden" htmlFor="w-pw-new">{change ? 'Nýtt lykilorð' : 'Lykilorð'}</label>
        <input id="w-pw-new" type="password" className={`b-input${error ? ' is-error' : ''}`} value={pw} onChange={e => setPw(e.target.value)} placeholder="Lykilorð" autoFocus autoComplete="new-password" />
        <label className="b-visually-hidden" htmlFor="w-pw-again">Lykilorðið aftur</label>
        <input id="w-pw-again" type="password" className={`b-input${error ? ' is-error' : ''}`} value={again} onChange={e => setAgain(e.target.value)} placeholder="Aftur, til öryggis" autoComplete="new-password" style={{ marginTop: '0.5rem' }} />
        {error && <p className="b-err" role="alert">{error}</p>}
        <div className="b-modal__actions">
          <button type="submit" className="b-btn b-btn--solid" disabled={loading || pw.length < PASSWORD_MIN || !again}>{loading ? 'Vista…' : 'Vista'}</button>
          <button type="button" className="b-btn" onClick={onClose}>Hætta við</button>
        </div>
      </form>
    </div>
  );
}

// ─── A name and an email address of the member's own ──────────────────────────
// The address is where a sign-in link goes when they ask for one, and word of
// the play nights; the name is what the letters call them instead of their
// Minecraft name. Seen only here, by its owner, and by the admin.

interface Contact { email: { address: string; nights: boolean; mentions?: boolean } | null; name: string | null }

function ContactModal({ username, onClose }: { username: string; onClose: () => void }) {
  /* The saved ones are fetched first. Until they are in, nothing can be
     saved: empty fields saved over a load that failed would erase them. */
  const [state,   setState]   = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const ready = state === 'ready';
  const [name,    setName]    = useState('');
  const [address, setAddress] = useState('');
  const [nights,  setNights]  = useState(true);
  const [mentions, setMentions] = useState(true);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const { box, backdrop } = useWallDialog(onClose);

  useEffect(() => {
    let live = true;
    setState('loading');
    /* given up on after a quarter of a minute, so the fields do not sit at "sæki…" with no way to ask again */
    fetch(`/api/crew/${username}/email`, { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => { if (!r.ok) throw new Error(); return r.json() as Promise<Contact>; })
      .then(d => {
        if (!live) return;
        if (d.email) { setAddress(d.email.address); setNights(d.email.nights); setMentions(d.email.mentions !== false); }
        if (d.name) setName(d.name);
        setState('ready');
      })
      .catch(() => { if (live) setState('failed'); });
    return () => { live = false; };
  }, [username, attempt]);

  /* the first field takes focus once it can be typed in */
  useEffect(() => { if (ready) nameRef.current?.focus(); }, [ready]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/crew/${username}/email`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email: address, nights, mentions }) });
      if (res.ok) onClose();
      else setError(await errorFrom(res));
    } catch { setError(OFFLINE); }
    finally   { setLoading(false); }
  }

  return (
    <div ref={box} tabIndex={-1} className="b-modal" {...backdrop} role="dialog" aria-modal="true" aria-label="Nafn og netfang">
      <form className="b-paper b-modal__box" onSubmit={submit}>
        <p className="b-modal__title">Nafn og netfang</p>
        <p className="b-modal__sub">Fyrir póstinn frá JOÐ. Enginn annar sér þetta á vefnum og nafnið birtist bara í bréfunum.</p>
        <label className="b-modal__label" htmlFor="w-contact-name">Hvað eiga bréfin að kalla þig?</label>
        <input ref={nameRef} id="w-contact-name" className={`b-input${error ? ' is-error' : ''}`} value={name} onChange={e => setName(e.target.value)} placeholder={ready ? username : state === 'loading' ? 'sæki…' : ''} disabled={!ready} maxLength={NAME_MAX} autoComplete="given-name" />
        <label className="b-modal__label" htmlFor="w-contact-email">Netfang</label>
        <input id="w-contact-email" type="email" className={`b-input${error ? ' is-error' : ''}`} value={address} onChange={e => setAddress(e.target.value)} placeholder={ready ? 'nafn@dæmi.is' : state === 'loading' ? 'sæki…' : ''} disabled={!ready} autoComplete="email" />
        <label className="b-modal__check">
          <input type="checkbox" checked={nights} onChange={e => setNights(e.target.checked)} disabled={!ready} />
          Fá póst þegar bál er kveikt, þegar kvöldið er ákveðið og hálftíma áður en það hefst
        </label>
        <label className="b-modal__check">
          <input type="checkbox" checked={mentions} onChange={e => setMentions(e.target.checked)} disabled={!ready} />
          Fá póst þegar einhver nefnir mig á töflunni (@{username})
        </label>
        <p className="b-modal__ok">Ef nafnið er autt nota bréfin {username}. Ef netfangið er autt færðu engan póst.</p>
        {state === 'failed' && (
          <p className="b-err" role="alert">
            Náði ekki í það sem er skráð, svo ekkert verður vistað í bili.{' '}
            <button type="button" className="b-link" onClick={() => setAttempt(a => a + 1)}>Reyna aftur</button>
          </p>
        )}
        {error && <p className="b-err" role="alert">{error}</p>}
        <div className="b-modal__actions">
          <button type="submit" className="b-btn b-btn--solid" disabled={loading || !ready}>{loading ? 'Vista…' : 'Vista'}</button>
          <button type="button" className="b-btn" onClick={onClose}>Hætta við</button>
        </div>
      </form>
    </div>
  );
}

// ─── The wall ─────────────────────────────────────────────────────────────────

interface Props {
  initial: CrewProfile;
  places:  WallPlace[];
  /** the member's numbers from the last snapshot, so the poster is drawn whole before the live ones come */
  initialStats?: PlayerStat | null;
  /** the charges they are the outlaw of, by the same snapshot */
  initialLed?: StatKey[];
  /** the charge they stand highest on, by the same snapshot, whose number is the bounty */
  initialBest?: Charge | null;
  /** the game's advancements, newest first, and how many there are to earn; null before the first daily read */
  advancements?: { list: WallAdvancement[]; of: number; missing?: WallAdvancement[] } | null;
  /** true when the page was opened from a sign-in link */
  justSignedIn?: boolean;
  /** what they built, seen in the world; null when none of it stands on the main map's ground */
  corner?: WallCorner | null;
  /** who the server found signed in, so the owner's own wall is drawn whole from the first paint */
  session: CrewSessionSeed;
  /** which drawing of the wall this is (useRestored) */
  drawn?: string;
}

export default function Wall({ initial, places, initialStats = null, initialLed = [], initialBest = null, advancements = null, justSignedIn = false, corner = null, session, drawn }: Props) {
  const [profile, setProfile] = useState<CrewProfile>(initial);
  /* Back to a wall brings it as it was first drawn: a sign pinned since, or
     one taken down, was missing or back. The wall is read again at once. */
  const restored = useRestored(drawn);
  useEffect(() => {
    if (!restored) return;
    let live = true;
    fetch(`/api/crew/${encodeURIComponent(initial.username)}`, { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => (r.ok ? r.json() : null))
      .then((p: CrewProfile | null) => { if (live && p && Array.isArray(p.entries)) { setProfile(p); setBioText(p.bio); } })
      .catch(() => {});
    return () => { live = false; };
  // once, as the kept drawing comes back
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restored]);
  /* The session the server drew the page for is the store's first answer, so
     the pin slot, the banner and the reply lines are in the markup and the
     signs under them do not drop a moment in. */
  seedSession(session);
  const { me, hasPassword, refresh, signOut } = useCrewSession(session);
  const isOwner = sameUser(me, profile.username);

  const [showLogin,   setShowLogin]   = useState(false);
  const [showPw,      setShowPw]      = useState(false);
  const [showEmail,   setShowEmail]   = useState(false);
  const [editingBio,  setEditingBio]  = useState(false);
  /* the bio's button leaves the page while it is edited; the keyboard comes back to it after */
  const bioBtn = useRef<HTMLButtonElement>(null);
  const backToBio = useRef(false);
  const closeBio = () => { backToBio.current = true; setEditingBio(false); };
  useEffect(() => {
    if (editingBio || !backToBio.current) return;
    backToBio.current = false;
    bioBtn.current?.focus();
  }, [editingBio]);
  const [bioText,     setBioText]     = useState(initial.bio);
  const [bioError,    setBioError]    = useState('');
  const [bioSaving,   setBioSaving]   = useState(false);
  /* a change made from an entry (the cover print) that did not go through */
  const [wallError,   setWallError]   = useState('');
  const [stats,       setStats]       = useState<PlayerStat | null>(initialStats);
  const [statsMeta,   setStatsMeta]   = useState<{ source: string; cachedAt: string | null } | null>(null);
  const [led,         setLed]         = useState<StatKey[]>(initialLed);
  /* the charge they stand highest on, whose number is the bounty, as the
     roll call posts it (bounty.ts): read on the server from the whole crew's
     snapshot, so it is known at first paint for everyone, and read again
     from the live numbers when they come */
  const [best,        setBest]        = useState<Charge | null>(initialBest);
  /* the print held up, by its own id (see onOpen) */
  const [held,        setHeld]        = useState<string | null>(null);
  const [origin,      setOrigin]      = useState<DOMRect | null>(null);
  const [welcome,     setWelcome]     = useState(justSignedIn);
  /* Come from the board's heads (?skra=inn): the way in opens by itself for
     a visitor, once it is known nobody is signed in on this device. */
  const askedIn = useRef(false);
  useEffect(() => {
    if (askedIn.current || me !== null) return;
    askedIn.current = true;
    if (new URLSearchParams(window.location.search).get('skra') === 'inn') setShowLogin(true);
  }, [me]);
  /* the sign put up from this page, which swings in on its chains */
  const [fresh,       setFresh]       = useState<string | null>(null);
  /* on a phone the poster is folded under the bio: the charges and the advancements wait behind the crease */
  const [unfolded,    setUnfolded]    = useState(false);

  const username = profile.username;

  useEffect(() => {
    fetch('/api/stats')
      .then(r => (r.ok ? r.json() : null))
      .then((data: StatsResponse | null) => {
        /* an error, or an answer with nothing for them, keeps the snapshot the page was drawn with */
        if (!data || !Array.isArray(data.players)) return;
        setStats(s => data.players.find(p => sameUser(p.username, username)) ?? s);
        setStatsMeta({ source: data.source, cachedAt: data.cachedAt });
        if (data.players.length) {
          const standing = standingOf(data.players, username);
          setLed(standing?.led ?? []);
          setBest(standing?.best ?? null);
        }
      })
      .catch(() => {});
  }, [username]);

  /* From 1024 px the poster rides down the wall beside the signs instead of
     leaving an empty column under it. It sticks under the bar while it fits
     the screen; a poster taller than the screen scrolls with the page until its
     foot is in view and holds there, so no part of it is ever out of reach. */
  const posterRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const poster = posterRef.current;
    if (!poster) return;
    let frame = 0;
    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        /* the bar as it stands on the screen (a phone's notch grows it), its strata and a step of night */
        const top = (document.querySelector<HTMLElement>('.b-bar')?.offsetHeight ?? rem * 3.5) + rem * 2;
        const foot = rem * 1.5;
        poster.style.setProperty('--poster-top', `${Math.min(top, window.innerHeight - poster.offsetHeight - foot)}px`);
      });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(poster);
    window.addEventListener('resize', place);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); window.removeEventListener('resize', place); };
  }, []);

  const prints = useMemo(() => allPhotos(profile), [profile]);
  const lightboxPhotos = useMemo(() => prints.map(p => ({ src: p.filename, title: p.caption || undefined, sub: p.takenAt ? `tekin ${formatDate(p.takenAt)}` : formatDate(p.uploadedAt) })), [prints]);
  /* a wall with prints fetches the lightbox's code once the page is idle, so the first print opens at once */
  useEffect(() => {
    if (prints.length === 0) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const warm = () => { import('./WallLightbox'); };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(warm, { timeout: 4000 }); return () => w.cancelIdleCallback?.(id); }
    const id = setTimeout(warm, 2500);
    return () => clearTimeout(id);
  }, [prints.length]);
  const cover  = coverPhoto(profile);
  const built  = places.filter(p => p.builders.some(b => sameUser(b, username)));
  /* The place in hand on the poster's corner of the world, pointed at or
     focused either on its lantern or in the line of what they built: its
     lantern takes the light and says its name, its line in the list is lit. */
  const [inHand, setInHand] = useState<number | null>(null);
  const markOf = useMemo(() => new Map((corner?.pins ?? []).map(m => [m.id, m])), [corner]);
  /* one place is named where it stands; two or more are numbered, the line of what they built their key */
  const numbered = (corner?.pins.length ?? 0) > 1;
  const hand = (id: number) => ({
    onMouseEnter: () => setInHand(id), onMouseLeave: () => setInHand(h => (h === id ? null : h)),
    onFocus: () => setInHand(id), onBlur: () => setInHand(h => (h === id ? null : h)),
  });
  /* the same lines the roll call's poster of them posts, so the poster pressed is the poster arrived at */
  const wanted = wallPosted(best, stats?.playTimeHours);

  const patchProfile = useCallback(async (body: { bio?: string; coverPhotoId?: string | null }) => {
    const res = await fetch(`/api/crew/${username}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(await errorFrom(res));
    const p = await res.json() as CrewProfile;
    setProfile(p);
    return p;
  }, [username]);

  async function saveBio() {
    if (bioSaving) return;
    setBioError(''); setBioSaving(true);
    try { await patchProfile({ bio: bioText }); closeBio(); }
    catch (e) { setBioError(failure(e, 'Ekki tókst að vista kynninguna.')); }
    finally { setBioSaving(false); }
  }

  const onPinned  = useCallback((entry: CrewEntry) => { setFresh(entry.id); setProfile(p => ({ ...p, entries: [entry, ...p.entries] })); }, []);
  const onChange  = useCallback((id: string, update: (entry: CrewEntry) => CrewEntry) => setProfile(p => ({ ...p, entries: p.entries.map(e => (e.id === id ? update(e) : e)) })), []);
  const onRemove  = useCallback((id: string) => setProfile(p => ({ ...p, entries: p.entries.filter(e => e.id !== id) })), []);
  /* One cover change at a time: two quick presses could come back in either
     order and leave the poster on the one pressed first. */
  const covering  = useRef(false);
  const onCover   = useCallback((photoId: string | null) => {
    if (covering.current) return;
    covering.current = true;
    setWallError('');
    patchProfile({ coverPhotoId: photoId })
      .catch(e => setWallError(failure(e, 'Ekki tókst að skipta um mynd á plakatinu.')))
      .finally(() => { covering.current = false; });
  }, [patchProfile]);
  /* The prints are read through a ref, so the callback every sign holds stays
     the same when a lantern or a reply changes the wall, and the signs that
     did not change are not drawn again. */
  const printsNow = useRef(prints);
  printsNow.current = prints;
  /* Held by its own id, and where it stands worked out as the wall is drawn:
     the wall asked again on the way back to it moves the prints along, and
     kept by its place the lightbox swapped the print for another under the
     finger. One no longer on the wall is put down. */
  const heldAt    = held === null ? -1 : prints.findIndex(p => p.id === held);
  const lightbox  = heldAt < 0 ? null : heldAt;
  const onOpen    = useCallback((photoId: string, rect: DOMRect) => { if (printsNow.current.some(p => p.id === photoId)) { setOrigin(rect); setHeld(photoId); } }, []);

  const closeLightbox = useCallback(() => setHeld(null), []);
  const stepPhoto     = useCallback((by: number) => setHeld(id => {
    const ps = printsNow.current;
    const i = ps.findIndex(p => p.id === id);
    return i < 0 ? null : ps[(i + by + ps.length) % ps.length].id;
  }), []);
  const prevPhoto     = useCallback(() => stepPhoto(-1), [stepPhoto]);
  const nextPhoto     = useCallback(() => stepPhoto(1), [stepPhoto]);

  return (
    <div className="b">
      <AddressBar links={PAGE_LINKS} activeId="hopur" always />
      <NightSky scene="/screenshots/balloon-island.webp" />
      <main id="efni" className="b-wrap b-page w-page">

        {welcome && isOwner && (
          <p className="w-welcome" role="status">
            Velkomin á vegginn þinn, {username}. Þetta tæki man eftir þér í eitt ár.
            {!hasPassword && <> <button type="button" className="b-link w-welcome__act" onClick={() => setShowPw(true)}>Veldu þér lykilorð</button> til að komast líka inn á öðrum tækjum.</>}
            <button type="button" onClick={() => setWelcome(false)} aria-label="Loka"><CloseIcon /></button>
          </p>
        )}
        {!welcome && isOwner && me && !hasPassword && (
          <p className="w-welcome" role="status">
            Þú ert ekki með lykilorð enn. <button type="button" className="b-link w-welcome__act" onClick={() => setShowPw(true)}>Veldu þér eitt</button> svo þú komist inn á símanum og öðrum tækjum án tengils.
          </p>
        )}

        <section ref={posterRef} className={`b-paper w-poster${cover ? ' has-cover' : ''}`} aria-label={`Eftirlýsingaspjald: ${username}`}>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="w-poster__cover" {...photoProps(cover.filename, PHOTO_SIZES.cover)} alt="" aria-hidden="true" decoding="async" />
          )}
          <span className="b-paper__nail" aria-hidden="true" />
          {/* the word every wanted poster leads with, across the top: the room's posters and the roll call carry the same */}
          <span className="b-poster__mast w-poster__mast" aria-hidden="true">Eftirlýst</span>
          {/* the largest thing on the wall's first screen: fetched first, not when it scrolls near */}
          <div className="w-poster__skin"><PlayerHead name={username} size={96} full priority /></div>
          <div className="w-poster__body">
            <div className="w-poster__top">
              <div>
                {/* the masthead says Eftirlýst; the kicker says what of */}
                <div className="b-paper__kicker">JOÐ-félagi</div>
                <h1 className="w-poster__name" style={{ '--name-em': nameEm(username) } as CSSProperties}>{username}</h1>
                {wanted && <div className="w-poster__wanted"><PosterCharge p={wanted} /></div>}
              </div>
              <div className="b-inline">
                {isOwner ? (
                  <>
                    <button className="b-btn b-btn--small" onClick={() => setShowPw(true)}>{hasPassword ? 'Breyta lykilorði' : 'Velja lykilorð'}</button>
                    <button className="b-btn b-btn--small" onClick={() => setShowEmail(true)}>Nafn og netfang</button>
                    <button className="b-btn b-btn--small" onClick={() => { const at = document.activeElement as HTMLElement | null; signOut().then(() => landFocus(at)); }}>Skrá út</button>
                  </>
                ) : me === null ? (
                  <button className="b-btn b-btn--small" onClick={() => setShowLogin(true)}>Þetta er ég</button>
                ) : me === undefined ? (
                  /* held open while the session is asked, as a visitor's button most often is, so the poster's words don't drop under it a moment in */
                  <span className="b-btn b-btn--small" aria-hidden="true" style={{ visibility: 'hidden' }}>Þetta er ég</span>
                ) : null}
              </div>
            </div>

            {editingBio && isOwner ? (
              <div className="w-poster__biorow">
                <textarea className={`b-textarea${bioError ? ' is-error' : ''}`} value={bioText} onChange={e => setBioText(e.target.value)} maxLength={LIMITS.bio} rows={3} placeholder="Ein eða tvær línur um þig" aria-label="Kynning" autoFocus />
                <div className="b-inline">
                  <button className="b-btn b-btn--solid b-btn--small" onClick={saveBio} disabled={bioSaving}>{bioSaving ? 'Vista…' : 'Vista'}</button>
                  <button className="b-btn b-btn--small" onClick={() => { closeBio(); setBioError(''); setBioText(profile.bio); }}>Hætta við</button>
                </div>
                {bioError && <p className="b-err" role="alert">{bioError}</p>}
              </div>
            ) : isOwner ? (
              <button ref={bioBtn} type="button" className={`w-poster__bio w-poster__bio--edit b-tip${profile.bio ? '' : ' is-empty'}`} onClick={() => setEditingBio(true)} data-tip="Breyta kynningu">
                {/* the tip is for the eye; a screen reader hears what the button does before the words it holds */}
                <span className="b-visually-hidden">Breyta kynningu: </span>
                {profile.bio || 'Skrifaðu eina eða tvær línur um þig…'}
              </button>
            ) : (
              <p className={`w-poster__bio${profile.bio ? '' : ' is-empty'}`}>{profile.bio || 'engin kynning enn'}</p>
            )}

            {/* What they built, as a line of the poster's print, when none of
                it stands where the flight's stills can show it */}
            {built.length > 0 && !(corner && corner.pins.length > 0) && (
              <p className="w-poster__built">
                <span className="b-paper__kicker">Byggði</span>{' '}
                {built.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Link href={`/?stadur=${p.id}#heimur`} className="b-link">{p.label}</Link></span>)}
              </p>
            )}
            {/* Their corner of the world: what they built, where it stands,
                on the still of the flight that shows it best, the night
                behind the land as on the home page, each place a lantern
                that opens its postcard in the world. Two or more carry a
                numeral, as a photograph pinned to a poster carries its
                numbered marks, and the key under the picture says which is
                which; the name comes up on the lantern in hand, and one
                place alone is named where it stands. */}
            {/* the poster's right-hand side on a wide screen: the places they built and their numbers (wall.css) */}
            <div className="w-poster__side">
            {corner && corner.pins.length > 0 && (
              <figure className="w-corner">
                <figcaption className="w-corner__head"><span className="b-paper__kicker">Byggði</span> í heiminum, séð úr lofti</figcaption>
                <div className="w-corner__photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a still of the flight, drawn at the size it was taken */}
                  <img src={corner.src} alt={`${andList(corner.pins.map(p => p.label))} í heiminum, séð úr lofti`} width={1280} height={720} loading="lazy" decoding="async" />
                  {corner.pins.map(p => (
                    <Link key={p.id} href={`/?stadur=${p.id}#heimur`} aria-label={p.label} {...hand(p.id)}
                      className={`w-corner__pin is-${p.side}${numbered ? '' : ' is-named'}${inHand === p.id ? ' is-lit' : ''}`}
                      style={{ left: `${(p.x * 100).toFixed(2)}%`, top: `${(p.y * 100).toFixed(2)}%` }}>
                      <Lantern lit />
                      {numbered && <span className="w-corner__tag w-corner__tag--no" aria-hidden="true">{p.n}</span>}
                      <span className="w-corner__tag w-corner__tag--name" aria-hidden="true">{p.label}</span>
                    </Link>
                  ))}
                </div>
                {/* the key: each place on the map by its numeral, then what they
                    built that the picture cannot show (another base, the deep) */}
                <ol className={`w-corner__key${numbered ? '' : ' is-plain'}${built.length > 5 ? ' is-cols' : ''}`} role="list">
                  {[...built].sort((a, b) => (markOf.get(a.id)?.n ?? Infinity) - (markOf.get(b.id)?.n ?? Infinity)).map(p => {
                    const m = numbered ? markOf.get(p.id) : undefined;
                    return (
                      <li key={p.id}>
                        <Link href={`/?stadur=${p.id}#heimur`} className={`w-corner__place${inHand === p.id ? ' is-lit' : ''}`} {...(markOf.has(p.id) ? hand(p.id) : {})}>
                          {numbered && <span className="w-corner__no" aria-hidden="true">{m?.n ?? ''}</span>}
                          <span className="b-link">{p.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </figure>
            )}

            {/* The crease: on a phone the poster folds here, the charges and the
                advancements behind it, so the first sign starts on the first screen;
                the line on the crease is amber because it can be pressed (wall.css) */}
            {(stats || advancements) && (
              <button type="button" className="w-poster__crease" aria-expanded={unfolded} onClick={() => setUnfolded(v => !v)}>
                {unfolded ? 'Fella saman' : creaseLabel(stats ? STAT_TABS.filter(t => (stats[t.id] ?? 0) > 0).length : null, advancements?.list.length ?? 0)}
              </button>
            )}
            <div className={`w-poster__fold${unfolded ? ' is-open' : ''}`}>
            {stats && (
              <>
                {/* The charges as a printed poster lists its rewards: each on one
                    line, a run of dots, the number. What they are the outlaw of
                    comes first, under the alias the board gives them in red; the
                    aliases they are not the outlaw of are someone else's. */}
                <dl className="b-stats">
                  {STAT_TABS.filter(t => (stats[t.id] ?? 0) > 0)
                    .sort((a, b) => Number(led.includes(b.id)) - Number(led.includes(a.id)))
                    .map(t => (
                    <div key={t.id} className={`b-stat${led.includes(t.id) ? ' is-led' : ''}`}>
                      <dt className="b-stat__k">{led.includes(t.id) && <b>„{t.nick}“</b>}<small>{t.label}</small></dt>
                      <dd className="b-stat__v">{t.unit(stats[t.id] ?? 0)}</dd>
                    </div>
                  ))}
                </dl>
                {statsMeta?.source === 'cached' && statsMeta.cachedAt && (
                  <p className="b-note" style={{ marginTop: '0.75rem' }}>tölurnar eru úr síðasta afriti, frá {formatDate(statsMeta.cachedAt)}</p>
                )}
              </>
            )}
            {stats && <NextMarks stats={stats} />}
            {advancements && <Advancements list={advancements.list} of={advancements.of} missing={advancements.missing} mine={isOwner} />}
            </div>
            </div>
          </div>
          {/* the poster made good: JOÐ's seal in its corner */}
          <Seal className="w-poster__seal" />
        </section>

        {wallError && <p className="b-err w-page__err" role="alert">{wallError}</p>}
        {isOwner && <Composer username={username} places={places} onPinned={onPinned} />}

        <section className="w-wall" aria-label="Veggurinn">
          {profile.entries.length === 0 ? (
            /* the bar and its chains, with nothing hung on them yet */
            <p className="w-sign w-wall__empty">
              {isOwner ? 'veggurinn er auður; hentu inn skjámynd eða skrifaðu miða hér fyrir ofan' : `${username} hefur ekki fest neitt upp enn`}
            </p>
          ) : (
            profile.entries.map(entry => (
              <Print key={entry.id} username={username} entry={entry} places={places} me={me} isOwner={isOwner}
                coverPhotoId={profile.coverPhotoId} shownCoverId={cover?.id ?? null} fresh={entry.id === fresh} onChange={onChange} onRemove={onRemove} onCover={onCover} onOpen={onOpen} />
            ))
          )}
        </section>
      </main>
      <Footer />

      {showLogin && <LoginModal username={username} onSuccess={async () => { await refresh(); setWelcome(true); }} onClose={() => setShowLogin(false)} />}
      {showPw && isOwner && <PasswordModal username={username} change={hasPassword} onDone={() => { refresh(); setWelcome(false); }} onClose={() => setShowPw(false)} />}
      {showEmail && isOwner && <ContactModal username={username} onClose={() => setShowEmail(false)} />}
      {prints.length > 0 && (
        <WallLightbox photos={lightboxPhotos}
          index={lightbox} origin={origin} onClose={closeLightbox} onPrev={prevPhoto} onNext={nextPhoto} />
      )}
    </div>
  );
}
