'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import type { PublicNight } from '@/app/api/playnight/route';
import { CalendarIcon, CheckIcon, ChevronIcon, CloseIcon } from './Bits';
import Calendar from './Calendar';
import type { ServerState } from './hooks';
import { expectStarting, useMounted } from './hooks';
import { isChanging } from '@/lib/server-state';
import { DAYS_PLURAL, DECIDE_MS, LAST_DAY_AHEAD, SOON_MS, TIME_CHOICES, WhenAt, dayLabel, dayLong, dayNum, dayOf, dayValue, isLate, letterAnswer, usePlayNight, whenAt, type LetterAnswer } from './night';
import type { NightHabit } from '@/lib/play-night-view';
import { Fire, Heads, chosenOf, lower } from './NightLine';
import { NB, andList, plural } from '@/lib/format';
import { toast } from './Toast';
import { CREW, SITE_NAME } from './data';
import NightNumbers from './NightNumbers';

/* Spilakvöld (src/lib/play-night.ts). The crew's room holds the fires
   themselves, up to five planned at once, soonest first: lighting one,
   answering, choosing the night, starting the server. The hero's one line
   about the next one is NightLine.tsx, so the first bundle carries that
   line and not this room. */

/* ─── the fires in the crew's room ────────────────────────────────────── */

export function NightBoard({ server }: { server: ServerState }) {
  const { state, failed, act, refresh } = usePlayNight();
  const mounted = useMounted();
  const [lighting, setLighting] = useState(false);
  const [busy, setBusy] = useState(false);
  /* an error goes by the fire it came from, or the new one ('new') */
  const [err, setErr] = useState<{ at: string; text: string } | null>(null);
  /* /kvold/<id> is one night's link: that fire is lit up and brought into view */
  const [picked, setPicked] = useState<string | null>(null);
  /* a letter's answer button opens that link with the answer to fill in (night.ts) */
  const [letter, setLetter] = useState<LetterAnswer | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    setPicked(/^\/kvold\/([^/]+)/.exec(window.location.pathname)?.[1] ?? null);
    setLetter(letterAnswer(window.location.search));
  }, []);
  useEffect(() => {
    if (!picked || shown.current || !state) return;
    const el = document.querySelector<HTMLElement>(`[data-night="${CSS.escape(picked)}"]`);
    if (!el) return;
    shown.current = true;
    /* Only the room scrolls, to the fire: scrollIntoView moved the page as
       well, cut short the page's own way down to the world, and put the
       room's plank and its ✕ under the bar. */
    const room = el.closest<HTMLElement>('.sn-rum');
    if (!room) return;
    const top = el.getBoundingClientRect().top - room.getBoundingClientRect().top + room.scrollTop - parseFloat(getComputedStyle(el).scrollMarginTop || '0');
    room.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [picked, state]);

  if (!mounted || state === undefined) return null;
  const { nights, me, max } = state;
  const planned = nights.filter(n => n.phase !== 'over').length;
  /* Not asked, rather than signed out: the fires in hand are the page's own,
     which names nobody, so the room says it could not ask, in place of
     sending a member who is signed in to sign in again. What can be pressed
     still goes by `me`, so nothing is offered that the store could not take. */
  const lost = failed && !me;

  const run = async (at: string, body: Record<string, unknown>) => {
    setBusy(true); setErr(null);
    const e = await act(body);
    setBusy(false);
    if (e) setErr({ at, text: e });
    /* the server was asked to start: the lantern kindles at once, and the status is asked again soon */
    else if (body.action === 'start') expectStarting();
    return !e;
  };

  /* The answer from the letter goes when it is confirmed here, and the
     address loses it then, so a reload or a shared link does not carry it on. */
  const dropLetter = () => {
    setLetter(null);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.hash}`);
  };
  const answerFromLetter = async (id: string, yes: string[]) => {
    if (!letter) return;
    if (await run(id, { action: 'vote', night: id, yes, lykill: letter.lykill })) {
      toast('Svarið skráð', letter.user);
      dropLetter();
    }
  };

  const share = async (id: string) => {
    const url = `${window.location.origin}/kvold/${id}#hopur`;
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share && matchMedia('(pointer: coarse)').matches) {
      try { await nav.share({ title: `Spilakvöld · ${SITE_NAME}`, url }); return; } catch (e) { if ((e as DOMException)?.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('Afritað', 'hlekkur á kvöldið'); }
    catch { window.prompt('Afritaðu hlekkinn:', url); }
  };

  const lightFire = (
    <LightFire
      busy={busy}
      habit={state?.habit ?? null}
      err={err?.at === 'new' ? err.text : ''}
      onCancel={() => { setLighting(false); setErr(null); }}
      onLight={async (times, note) => { if (await run('new', { action: 'propose', times, note })) setLighting(false); }}
    />
  );

  if (nights.length === 0) {
    if (lighting && me) return lightFire;
    /* the crew in the game now: they sit round the fire (Kvold.tsx), so it is not said to be out */
    const inni = server.online ? CREW.filter(n => server.list.some(l => l.toLowerCase() === n.toLowerCase())) : [];
    return (
      <section className="b-night b-night--none" data-blad aria-label="Næsta spilakvöld">
        <div className="b-night__body">
          <h3 className="b-night__title">{lost ? 'Næsta spilakvöld' : inni.length ? 'Ekkert kvöld á dagskrá' : 'Ekkert bál logar'}</h3>
          {!lost && inni.length > 0 && <p className="b-note">{inni.length > 3 ? `${inni.length} eru í leiknum núna.` : `${andList(inni)} ${plural(inni.length, 'er', 'eru')} í leiknum núna.`}</p>}
          {!lost && <p className="b-note">{me ? 'Kveiktu bál, veldu kvöld og sjáðu hver kemur.' : inni.length ? 'Þegar kvöld er ákveðið stendur hér hvenær það er og hver kemur.' : 'Þegar einhver í hópnum kveikir í því stendur hér hvenær á að spila og hver kemur.'}</p>}
          {!lost && state.habit && <p className="b-note">{usualLine(state.habit)}</p>}
          <Unanswered lost={lost} onRetry={refresh} />
          {me && !lost && <Subscribe />}
        </div>
        {me ? <button type="button" className="b-btn b-btn--small" onClick={() => setLighting(true)}>Kveikja bál</button>
            : !lost && <Link href="/crew" className="b-btn b-btn--small">Skrá mig inn</Link>}
      </section>
    );
  }

  return (
    <div className="b-nights">
      <Unanswered lost={lost} onRetry={refresh} />
      {nights.map((n, i) => (
        <NightFire
          key={n.id}
          night={n}
          kicker={n.phase === 'over' ? 'Síðasta spilakvöld' : i === 0 ? 'Næsta spilakvöld' : 'Á dagskrá'}
          me={me}
          lost={lost}
          server={server}
          busy={busy}
          err={err?.at === n.id ? err.text : ''}
          picked={picked === n.id}
          letter={letter && picked === n.id ? letter : null}
          onRun={body => run(n.id, { ...body, night: n.id })}
          onShare={() => share(n.id)}
          onLetter={yes => answerFromLetter(n.id, yes)}
          onDropLetter={dropLetter}
        />
      ))}
      {me && (lighting ? lightFire : planned < max ? (
        <button type="button" className="b-btn b-btn--small b-nights__more" data-hengir onClick={() => { setErr(null); setLighting(true); }}>
          {planned === 0 ? 'Kveikja nýtt bál' : '+ Kveikja annað bál'}
        </button>
      ) : (
        <p className="b-note b-nights__full">Það eru {max} kvöld á dagskrá og fleiri komast ekki fyrir. Þú getur kveikt nýtt bál þegar eitt þeirra er búið.</p>
      ))}
      {!lost && <Subscribe />}
    </div>
  );
}

/** When the crew is used to playing, read off the nights that were held. */
const usualLine = (h: NightHabit) => `Oftast er spilað á ${DAYS_PLURAL[h.weekday]} kl. ${h.hour} (${h.of} af ${h.total} kvöldum).`;

/** Every night in the phone's own calendar: one calendar it subscribes to
    (/kvold/dagatal.ics, src/lib/night-ics.ts), which then carries each new
    fire whose time is chosen without anyone adding it. A webcal address is
    what a phone's or a Mac's calendar takes as a subscription; a calendar on
    the web wants the address pasted in, so it can be copied too. */
function Subscribe() {
  const path = '/kvold/dagatal.ics';
  const copy = async () => {
    const url = `${window.location.origin}${path}`;
    try { await navigator.clipboard.writeText(url); toast('Afritað', 'slóð dagatalsins'); }
    catch { window.prompt('Afritaðu slóðina:', url); }
  };
  return (
    <p className="b-note b-nights__feed" data-hengir>
      <CalendarIcon className="b-nights__feedicon" />
      <span>
        <a className="b-link" href={`webcal://${window.location.host}${path}`}>Fáðu öll kvöldin í dagatalið þitt</a>
        . Ný bál bætast þá sjálfkrafa við. <button type="button" className="b-link" onClick={copy}>Afrita slóðina</button>
      </span>
    </p>
  );
}

/** The fires could not be asked for: said by them, with a way to ask again.
    The words reach a screen reader through a live region that is on the
    page before they come: one put up already holding its words is not read.
    While the question is out the button says so and the region is emptied,
    so a second failure is said again, aloud as well: a retry that failed
    changed nothing on the page, and the button looked dead. Pressed again
    meanwhile it does nothing; it is not disabled, which would drop the
    keyboard to the foot of the page. */
function Unanswered({ lost, onRetry }: { lost: boolean; onRetry: () => Promise<void> }) {
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    if (retrying) return;
    setRetrying(true);
    onRetry().finally(() => setRetrying(false));
  };
  return (
    <>
      {lost && (
        <p className="b-note">Náði ekki í bálin núna. <button type="button" className="b-link" aria-disabled={retrying || undefined} onClick={retry}>{retrying ? 'Reyni aftur…' : 'Reyna aftur'}</button></p>
      )}
      <span className="b-visually-hidden" role="status">{lost && !retrying ? 'Náði ekki í bálin núna.' : ''}</span>
    </>
  );
}

/** One fire: the times it offers and who can make each, or the night chosen
    and who is coming. `lost`: the fires could not be asked for, so nobody
    is told to sign in to answer (the room says why above). */
function NightFire({ night, kicker, me, lost, server, busy, err, picked, letter, onRun, onShare, onLetter, onDropLetter }: {
  night: PublicNight; kicker: string; me: string | null; lost: boolean; server: ServerState;
  busy: boolean; err: string; picked: boolean; letter: LetterAnswer | null;
  onRun: (body: Record<string, unknown>) => void; onShare: () => void;
  onLetter: (yes: string[]) => void; onDropLetter: () => void;
}) {
  const chosen = chosenOf(night);
  /* Once a time is chosen only it is answered: a yes the store keeps for a
     time that was not chosen is no yes to the night, and the server would
     refuse its holder the start. */
  const mine = me ? night.options.filter(o => (!chosen || o.id === chosen.id) && o.yes.some(y => lower(y) === lower(me))).map(o => o.id) : [];
  /* said they cannot come, rather than not said at all (a page drawn before answers were told apart has no list) */
  const saidNo = !!me && mine.length === 0 && (night.answered ?? []).some(a => lower(a) === lower(me));
  const mineIsBy = !!me && lower(night.by) === lower(me);
  const online = !!server.online;
  const inGame = (n: string) => online && server.list.some(p => lower(p) === lower(n));
  const came = (n: string) => inGame(n) || night.came.some(c => lower(c) === lower(n));
  const toggle = (id: string) => onRun({ action: 'vote', yes: mine.includes(id) ? mine.filter(x => x !== id) : [...mine, id] });
  const title = night.phase === 'open' ? 'Kvöld í kortunum' :
    night.phase === 'live' ? 'Kvöldið er hafið' :
    night.phase === 'over' ? dayOf(chosen!.at) :
    WhenAt(chosen!.at);

  return (
    <section className={`b-night b-night--${night.phase}${picked ? ' is-picked' : ''}`} data-night={night.id} data-blad aria-label={`${kicker}: ${title}`}>
      <header className="b-night__top">
        <span className="b-night__kicker">{kicker}</span>
        <h3 className="b-night__title">{title}</h3>
        <p className="b-note">
          {night.note && <><q>{night.note}</q>{NB}· </>}{night.by} kveikti bálið
          {night.phase === 'open' && `. Tíminn sem flest komast á verður valinn sjálfkrafa ${whenAt(night.decidesAt)}.`}
        </p>
      </header>

      {letter && <LetterSlip night={night} letter={letter} busy={busy} onSend={onLetter} onDrop={onDropLetter} />}

      {night.phase === 'open' ? (
        <ul className="b-night__options" data-hengt>
          {night.options.map(o => {
            const on = mine.includes(o.id);
            return (
              <li key={o.id} className={`b-night__option${on ? ' is-on' : ''}`}>
                {/* each time is a campsite of its own: its fire, and who can come gathered by it */}
                <div className="b-night__camp"><Fire count={o.yes.length} /><Heads names={o.yes} /></div>
                <span className="b-night__when">{WhenAt(o.at)}</span>
                <span className="b-note">{o.yes.length ? `${o.yes.length} ${plural(o.yes.length, 'kemst', 'komast')}` : 'enginn enn'}</span>
                {me && (
                  <span className="b-inline">
                    <button type="button" className="b-btn b-btn--small" aria-pressed={on} disabled={busy} onClick={() => toggle(o.id)}>Ég kemst{on && <CheckIcon className="b-btn__icon" />}</button>
                    {mineIsBy && <button type="button" className="b-btn b-btn--small" disabled={busy} onClick={() => onRun({ action: 'choose', option: o.id })}>Velja</button>}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="b-night__one">
          {/* the crew at the fire: the fire on its ground, and the heads of who is coming (or came) gathered by it */}
          <div className="b-night__camp">
            <Fire count={chosen!.yes.length} embers={night.phase === 'over'} big />
            <Heads names={night.phase === 'over' ? night.came : chosen!.yes} lit={night.phase === 'live' ? came : undefined} />
          </div>
          <div className="b-night__body">
            {night.phase === 'over' ? (
              <p className="b-night__count">{night.came.length} {plural(night.came.length, 'mætti', 'mættu')}</p>
            ) : night.phase === 'live' ? (
              <p className="b-night__count">{chosen!.yes.filter(came).length} af {chosen!.yes.length} komin</p>
            ) : (
              <p className="b-night__count">{chosen!.yes.length} {plural(chosen!.yes.length, 'mætir', 'mæta')}</p>
            )}
            {night.startedBy && night.phase !== 'over' && <p className="b-note">{night.startedBy} kveikti á þjóninum.</p>}
          </div>
        </div>
      )}

      {/* the morning after: what the game counted of the evening, once the daily job has settled it */}
      {night.phase === 'over' && night.numbers && <NightNumbers numbers={night.numbers} />}

      {me && night.phase !== 'over' && (
        <div className="b-inline b-night__mine" data-hengir>
          {night.phase !== 'open' && night.phase !== 'live' && (
            <>
              <button type="button" className="b-btn b-btn--small" aria-pressed={mine.length > 0} disabled={busy} onClick={() => onRun({ action: 'vote', yes: [chosen!.id] })}>Mæti</button>
              <button type="button" className={`b-btn b-btn--small${saidNo ? ' is-on' : ''}`} aria-pressed={saidNo} disabled={busy} onClick={() => onRun({ action: 'vote', yes: [] })}>Kemst ekki</button>
            </>
          )}
          {night.phase === 'open' && mine.length > 0 && (
            <button type="button" className="b-btn b-btn--small" disabled={busy} onClick={() => onRun({ action: 'vote', yes: [] })}>Kemst ekki</button>
          )}
          {(night.phase === 'soon' || night.phase === 'live') && mine.length > 0 && (server.life === 'off' || server.life === 'crashed') && (
            <button type="button" className="b-btn" disabled={busy} onClick={() => onRun({ action: 'start' })}>Kveikja á þjóninum</button>
          )}
          {(night.phase === 'soon' || night.phase === 'live') && isChanging(server.life) && (
            <span className="b-note">{server.life === 'stopping' ? 'Þjónninn er að slokkna.' : 'Þjónninn er að vakna, komdu inn eftir augnablik.'}</span>
          )}
          {/* the same words for a screen reader, in a live region that is there before they come: one put up already holding them is not read */}
          {(night.phase === 'soon' || night.phase === 'live') && (
            <span className="b-visually-hidden" role="status">{isChanging(server.life) ? (server.life === 'stopping' ? 'Þjónninn er að slokkna.' : 'Þjónninn er að vakna, komdu inn eftir augnablik.') : ''}</span>
          )}
          <button type="button" className="b-btn b-btn--small" onClick={onShare}>Deila</button>
          {/* a chosen night goes in the phone's calendar: a calendar file, opened by the calendar app */}
          {night.phase !== 'open' && night.phase !== 'live' && (
            <a href={`/kvold/${night.id}/dagatal.ics`} className="b-btn b-btn--small"><CalendarIcon className="b-btn__icon" />Í dagatalið</a>
          )}
          {mineIsBy && night.phase !== 'live' && (
            <button type="button" className="b-btn b-btn--small" disabled={busy} onClick={() => { if (confirm('Slökkva bálið? Kvöldið fellur niður.')) onRun({ action: 'cancel' }); }}>Slökkva bálið</button>
          )}
        </div>
      )}
      {!me && !lost && !letter && night.phase !== 'over' && night.phase !== 'live' && <p className="b-note" data-hengir><Link href="/crew" className="b-link">Skráðu þig inn</Link> til að svara.</p>}
      {err && <p className="b-err" role="alert">{err}</p>}
    </section>
  );
}

/* ─── an answer from a letter ─────────────────────────────────────────── */

/** The answer a letter's button carried, filled in on a slip of paper by its
    fire, and sent only when it is confirmed here: opening the link wrote
    nothing, as mail scanners open links too. The slip says whose answer it
    is, since a letter needs nobody signed in. */
function LetterSlip({ night, letter, busy, onSend, onDrop }: {
  night: PublicNight; letter: LetterAnswer; busy: boolean;
  onSend: (yes: string[]) => void; onDrop: () => void;
}) {
  const chosen = chosenOf(night);
  const has = (id: string) => night.options.some(o => o.id === id);
  /* what they answered before, with the letter's choice added to it (or none, for "Kemst ekki") */
  const before = night.options.filter(o => o.yes.some(y => lower(y) === lower(letter.user))).map(o => o.id);
  const [yes, setYes] = useState<string[]>(() =>
    /* once a time is chosen, a letter's yes to another time is not a yes to
       this one: an old letter's button for the time that lost stood ready as
       "Mæti" for the one that won */
    letter.svar === 'ekki' ? [] : chosen ? (letter.svar === chosen.id || before.includes(chosen.id) ? [chosen.id] : []) : [...new Set([...before, letter.svar])].filter(has));
  const toggle = (id: string) => setYes(y => (y.includes(id) ? y.filter(x => x !== id) : [...y, id]));
  const closed = night.phase === 'live' || night.phase === 'over';

  return (
    <div className="b-hang b-night__slip">
      <div className="b-paper b-night__slipbody" role="group" aria-label={`Svar úr bréfinu fyrir ${letter.user}`}>
        <p className="b-paper__kicker">Svar úr bréfinu</p>
        {closed ? (
          <p className="b-night__sliptext">{night.phase === 'over' ? 'Kvöldið er liðið' : 'Kvöldið er hafið'}, svo ekki er lengur hægt að svara.</p>
        ) : (
          <>
            <p className="b-night__sliptext">Svar fyrir <b>{letter.user}</b>. Það er sent þegar þú staðfestir.</p>
            {night.phase === 'open' ? (
              <div className="b-inline">
                {night.options.map(o => {
                  const on = yes.includes(o.id);
                  return <button key={o.id} type="button" className="b-btn b-btn--small" aria-pressed={on} disabled={busy} onClick={() => toggle(o.id)}>{WhenAt(o.at)}{on && <CheckIcon className="b-btn__icon" />}</button>;
                })}
              </div>
            ) : (
              <div className="b-inline">
                <button type="button" className="b-btn b-btn--small" aria-pressed={yes.length > 0} disabled={busy} onClick={() => setYes([chosen!.id])}>Mæti</button>
                <button type="button" className="b-btn b-btn--small" aria-pressed={yes.length === 0} disabled={busy} onClick={() => setYes([])}>Kemst ekki</button>
              </div>
            )}
          </>
        )}
        <div className="b-inline">
          {!closed && <button type="button" className="b-btn" disabled={busy} onClick={() => onSend(yes)}>{busy ? 'Sendi…' : yes.length ? 'Staðfesta svarið' : 'Staðfesta: kemst ekki'}</button>}
          <button type="button" className="b-btn b-btn--small" onClick={onDrop}>{closed ? 'Loka' : 'Hætta við'}</button>
        </div>
      </div>
    </div>
  );
}

/* ─── lighting a fire ─────────────────────────────────────────────────── */

function LightFire({ busy, err, habit, onLight, onCancel }: { busy: boolean; err: string; habit?: NightHabit | null; onLight: (times: string[], note: string) => void; onCancel: () => void }) {
  /* the clock as the form opened; the server checks the times again when the fire is lit */
  const [now] = useState(() => Date.now());
  const today = Math.floor(now / 86_400_000);
  const last = today + LAST_DAY_AHEAD;
  /* the crew's usual evening (play-night-view.ts): the form opens on the next
     of them, at the usual hour, rather than on tonight at eight */
  const usual = (() => {
    if (!habit) return null;
    const time = `${String(habit.hour).padStart(2, '0')}:00`;
    for (let d = today; d <= today + 7; d++) {
      if (new Date(d * 86_400_000).getUTCDay() === habit.weekday && !isLate(dayValue(d), time, now)) return { day: dayValue(d), time };
    }
    return null;
  })();
  /* each row keeps a key of its own: keyed by its place, a row removed from the
     middle handed its field, and the keyboard's focus in it, to the one after */
  const nextKey = useRef(2);
  const [rows, setRows] = useState(() => [usual ? { key: 1, ...usual } : { key: 1, day: dayValue(isLate(dayValue(today), '20:00', now) ? today + 1 : today), time: '20:00' }]);
  /* How far off a time must be: a quarter of an hour for a single time, which
     is chosen as it is lit; with more than one, three hours, so the crew can
     answer before the night is decided on its own. Times nearer than that are
     greyed out in the list and the calendar starts on the first day that has one. */
  const rule = (several: boolean) => {
    const ahead = several ? DECIDE_MS : SOON_MS;
    const late = (day: string, time: string) => isLate(day, time, now, ahead);
    const first = TIME_CHOICES.some(t => !late(dayValue(today), t)) ? today : today + 1;
    /** the time kept when the day changes, or the first that is still far enough off */
    const fit = (day: string, time: string) => (late(day, time) ? TIME_CHOICES.find(t => !late(day, t)) ?? time : time);
    /** a row moved onto the first day and time the rule allows, if it fell short */
    const fitRow = (r: { day: string; time: string }) => { const day = dayNum(r.day) < first ? dayValue(first) : r.day; return { day, time: fit(day, r.time) }; };
    return { late, first, fit, fitRow };
  };
  const { late, first, fit } = rule(rows.length > 1);
  /* A second time moved a chosen one (too soon now), or greys out times on a
     day already chosen that a single time could have: the form says why,
     rather than leave a choice changed or a time unpickable without a word. */
  const [moved, setMoved] = useState(false);
  const held = rows.length > 1 && (moved || rows.some(r => TIME_CHOICES.some(t => late(r.day, t) && !isLate(r.day, t, now))));
  const addTime = () => {
    setOpen(null);
    const { fitRow } = rule(true);
    /* the times already chosen first, then the new one the day after the last of
       them: one moved off tonight would otherwise land on the new one's day and time */
    const fitted = rows.map(row => ({ ...fitRow(row), key: row.key }));
    const r = fitted[fitted.length - 1];
    setMoved(rows.some((was, i) => was.day !== fitted[i].day || was.time !== fitted[i].time));
    setRows([...fitted, { ...fitRow({ day: dayValue(Math.min(last, dayNum(r.day) + 1)), time: r.time }), key: nextKey.current++ }]);
  };
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  const trigger = (i: number) => `${id}-dagur-${i}`;
  const set = (i: number, key: 'day' | 'time', v: string) => setRows(rs => rs.map((r, k) => (k !== i ? r : key === 'day' ? { ...r, day: v, time: fit(v, r.time) } : { ...r, time: v })));
  const pick = (i: number, v: string) => {
    set(i, 'day', v);
    setOpen(null);
    document.getElementById(trigger(i))?.focus();
  };
  const close = useCallback(() => setOpen(null), []);

  return (
    <form className="b-night b-night--light" aria-label="Kveikja bál" onSubmit={e => { e.preventDefault(); onLight(rows.map(r => `${r.day}T${r.time}:00Z`), note); }}>
      <header className="b-night__top">
        <h3 className="b-night__title">Kveikja bál</h3>
        <p className="b-note">Stingdu upp á einum til þremur tímum. Hópurinn merkir við þá sem henta og tíminn er valinn sjálfkrafa þremur klukkustundum fyrir þann fyrsta, nema þú veljir hann fyrr.</p>
        {habit && usual && <p className="b-note">{usualLine(habit)}</p>}
      </header>
      {rows.map((r, i) => (
        <div key={r.key} className="b-inline b-night__row">
          <button
            type="button"
            id={trigger(i)}
            className={`b-input b-night__day${open === i ? ' is-open' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={open === i}
            aria-label={`Dagur ${i + 1}: ${dayLong(r.day)}`}
            onClick={() => setOpen(o => (o === i ? null : i))}
          >
            <CalendarIcon className="b-night__dayicon" />
            <span className="b-night__daytext">{dayLabel(r.day, new Date(now))}</span>
            <ChevronIcon dir="down" className="b-night__daycaret" />
          </button>
          <select className="b-input b-night__select" aria-label={`Tími ${i + 1}, klukkan`} value={r.time} onChange={e => set(i, 'time', e.target.value)}>
            {TIME_CHOICES.map(t => <option key={t} value={t} disabled={late(r.day, t)}>kl. {t}</option>)}
          </select>
          {rows.length > 1 && <button type="button" className="b-btn b-btn--small b-night__drop" aria-label={`Fjarlægja tíma ${i + 1}`} onClick={() => { setOpen(null); setRows(rs => rs.filter((_, k) => k !== i)); }}><CloseIcon className="b-btn__icon" /></button>}
          {open === i && <Calendar value={r.day} today={today} min={first} max={last} triggerId={trigger(i)} onPick={v => pick(i, v)} onClose={close} />}
        </div>
      ))}
      {held && <p className="b-note">Ef tímarnir eru fleiri en einn þarf sá fyrsti að vera eftir minnst þrjár klukkustundir, svo hópurinn nái að svara.</p>}
      <p className="b-visually-hidden" role="status">{held ? 'Ef tímarnir eru fleiri en einn þarf sá fyrsti að vera eftir minnst þrjár klukkustundir, svo hópurinn nái að svara.' : ''}</p>
      {rows.length < 3 && (
        /* a second time brings the three-hour rule in: any time that falls short of it moves to the first that does not */
        <button type="button" className="b-btn b-btn--small" onClick={addTime}>+ Annar tími</button>
      )}
      <input className="b-input" placeholder="Hvað á að gera? (má sleppa)" maxLength={80} value={note} onChange={e => setNote(e.target.value)} aria-label="Hvað á að gera" />
      {err && <p className="b-err" role="alert">{err}</p>}
      <div className="b-inline">
        <button type="submit" className="b-btn" disabled={busy}>{busy ? 'Kveiki…' : 'Kveikja bál'}</button>
        <button type="button" className="b-btn" onClick={onCancel}>Hætta við</button>
      </div>
    </form>
  );
}
