'use client';

import '@/app/herbergi.css';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { newestAt, stampsOf, type BoardItem, type BoardResponse } from '@/lib/board-types';
import { markSeen, takeStamps } from '@/components/board/news';
import { photoProps } from '@/components/badlands/photo';
import { useCrewSession } from '@/components/badlands/hooks';
import { dalkar, fremst, haedFremst, lina, type Lina } from './ordin';
import Herbergi from './Herbergi';

/* what hangs in the room; everything older is on the board's own page */
const HANGS = 30;
/* the narrowest a note is, and the wall between two */
const BREIDD = 272, BIL = 24;

function Midi({ l, nyjast = false }: { l: Lina; nyjast?: boolean }) {
  return (
    <Link href={l.href} prefetch={false} className={l.photo ? 'sn-midi sn-midi--mynd' : 'sn-midi'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {l.photo && <img {...photoProps(l.photo, nyjast ? '(min-width: 900px) 640px, 90vw' : '(min-width: 900px) 300px, 90vw')} alt="" loading={nyjast ? undefined : 'lazy'} />}
      <time>{l.when}</time>
      <p>{l.who && <b>{l.who} </b>}{l.text}</p>
    </Link>
  );
}

/** Taflan: the newest from the crew and the server, each a note or a picture
    pinned to the wall, and the newest that one of them did large enough to see
    from the door, with the rest hung round it. Writing and answering is on the board's own page. */
export default function Taflan({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<BoardItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  const { me } = useCrewSession();
  useEffect(() => {
    let alive = true;
    fetch('/api/board', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: BoardResponse) => { if (!alive) return; setItems(d.items); setFailed(false); takeStamps(stampsOf(d.items)); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [asked]);
  /* the count by the board's name goes once it has been looked at */
  useEffect(() => { if (items && me !== undefined) markSeen(newestAt(stampsOf(items), me), me); }, [items, me]);
  const shown = items?.slice(0, HANGS) ?? [], big = fremst(shown);
  const lines = shown.map(lina);
  /* as many columns as the wall has room for */
  const wall = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(1);
  useEffect(() => {
    const el = wall.current!, seen = new ResizeObserver(() => setN(Math.max(1, Math.floor((el.clientWidth + BIL) / (BREIDD + BIL)))));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const wide = Math.min(2, n), under = lines.length ? haedFremst(lines[big]) : 0;
  const cols = dalkar(lines.filter((_, i) => i !== big), n, Array(wide).fill(under));
  return (
    <Herbergi id="taflan" onClose={onClose} aside={<Link href="/taflan" className="sn-hnappur">Skrifa<span className="sn-breitt"> á töfluna</span></Link>}>
      <div ref={wall}>
        {lines.length > 0 ? (
          /* the largest is two columns wide with columns of its own under it, and the others go up beside it from the top */
          <div className="sn-tafla" style={{ '--dalkar': n } as CSSProperties}>
            <div className="sn-dalkar sn-dalkar--tveir">
              <div className="er-nyjast"><Midi l={lines[big]} nyjast /></div>
              {cols.slice(0, wide).map((d, i) => <ul key={i} data-hengt>{d.map(l => <li key={l.id}><Midi l={l} /></li>)}</ul>)}
            </div>
            {n > wide && <div className="sn-dalkar">{cols.slice(wide).map((d, i) => <ul key={i} data-hengt>{d.map(l => <li key={l.id}><Midi l={l} /></li>)}</ul>)}</div>}
          </div>
        ) : (
          <div className="sn-midi sn-midi--einn">
            {failed ? <p role="alert">Náði ekki í töfluna. <button type="button" onClick={() => { setFailed(false); setAsked(n => n + 1); }}>Reyna aftur</button></p>
              : items ? <p>Taflan er auð. Þú gætir skrifað það fyrsta.</p> : <p role="status">Sæki miðana…</p>}
          </div>
        )}
        {items && items.length > HANGS && <p className="sn-tafla__eldra"><Link href="/taflan" className="sn-hnappur">Eldri miðar</Link></p>}
      </div>
    </Herbergi>
  );
}
