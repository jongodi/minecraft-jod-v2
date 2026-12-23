'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { newestAt, stampsOf, type BoardItem, type BoardResponse } from '@/lib/board-types';
import { markSeen, takeStamps } from '@/components/board/news';
import { photoProps } from '@/components/badlands/photo';
import { useCrewSession, useDialogFocus, useMediaQuery } from '@/components/badlands/hooks';
import { lina, sidur, type Lina } from './ordin';

/* how many short lines a page holds before its text would run off it */
const ROOM = 7;

function Sida({ lines }: { lines: Lina[] | undefined }) {
  return (
    <div className="h-bok__sida">
      {lines?.map((l, i) => (
        <article key={l.id} className="h-bok__lina">
          {(i === 0 || lines[i - 1].when !== l.when) && <time>{l.when}</time>}
          <Link href={l.href} prefetch={false}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.photo && <img {...photoProps(l.photo, '(min-width: 900px) 340px, 80vw')} alt="" loading="lazy" />}
            <p>{l.who && <b>{l.who} </b>}{l.text}</p>
          </Link>
        </article>
      ))}
    </div>
  );
}

/** Taflan, read as the game reads a written book: the newest first, two
    pages at a time where there is room for them. Writing, answering and
    everything older is on the board's own page. */
export default function Bok({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<BoardItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  const [at, setAt] = useState(0);
  const { me } = useCrewSession();
  const spread = useMediaQuery('(min-width: 900px)');
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);

  useEffect(() => {
    let alive = true;
    fetch('/api/board', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: BoardResponse) => { if (!alive) return; setItems(d.items); setFailed(false); takeStamps(stampsOf(d.items)); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [asked]);
  /* the count on the book in the hotbar goes once it has been opened */
  useEffect(() => { if (items && me !== undefined) markSeen(newestAt(stampsOf(items), me), me); }, [items, me]);

  const pages = useMemo(() => sidur((items ?? []).slice(0, 48).map(lina), ROOM), [items]);
  const step = spread ? 2 : 1;
  const start = at - (at % step);
  const turn = (d: 1 | -1) => setAt(Math.max(0, Math.min(pages.length - 1, start + d * step)));

  return (
    <section className="h-bok" role="dialog" aria-label="Taflan">
      <header className="h-bok__haus">
        <h2>Taflan</h2>
        <button ref={close} type="button" className="h-loka" onClick={onClose} aria-label="Loka: Taflan">✕</button>
      </header>
      <div className="h-bok__opna">
        {pages.length > 0 ? <><Sida lines={pages[start]} />{spread && <Sida lines={pages[start + 1]} />}</> : (
          <div className="h-bok__sida h-bok__sida--tom">
            {failed ? <p role="alert">Náði ekki í töfluna. <button type="button" className="h-tengill" onClick={() => { setFailed(false); setAsked(n => n + 1); }}>Reyna aftur</button></p>
              : items ? <p>Taflan er auð. Þú gætir skrifað það fyrsta.</p> : <p role="status">Opna bókina…</p>}
          </div>
        )}
      </div>
      <footer className="h-rod h-bok__fotur">
        <button type="button" className="h-hnappur h-hnappur--or" disabled={start === 0} onClick={() => turn(-1)} aria-label="Fyrri síða">←</button>
        <span aria-live="polite">{pages.length ? `${start / step + 1} af ${Math.ceil(pages.length / step)}` : ''}</span>
        <button type="button" className="h-hnappur h-hnappur--or" disabled={start + step >= pages.length} onClick={() => turn(1)} aria-label="Næsta síða">→</button>
        <Link href="/taflan" className="h-hnappur h-hnappur--aftast">Skrifa á töfluna</Link>
      </footer>
    </section>
  );
}
