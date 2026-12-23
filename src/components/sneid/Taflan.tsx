'use client';

import '@/app/herbergi.css';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { newestAt, stampsOf, type BoardItem, type BoardResponse } from '@/lib/board-types';
import { markSeen, takeStamps } from '@/components/board/news';
import { photoProps } from '@/components/badlands/photo';
import { useCrewSession } from '@/components/badlands/hooks';
import { lina } from './ordin';
import Herbergi from './Herbergi';

/* what hangs in the room; everything older is on the board's own page */
const HANGS = 30;

/** Taflan: the newest from the crew and the server, each a note or a picture
    on the wall. Writing and answering is on the board's own page. */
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
  const lines = items?.slice(0, HANGS).map(lina) ?? [];
  return (
    <Herbergi id="taflan" onClose={onClose} aside={<Link href="/taflan" className="sn-hnappur sn-hnappur--gras">Skrifa á töfluna</Link>}>
      <div className="sn-tafla">
        {lines.length > 0 ? (
          <ul className="sn-midar">
            {lines.map(l => (
              <li key={l.id}>
                <Link href={l.href} prefetch={false} className={l.photo ? 'sn-midi sn-midi--mynd' : 'sn-midi'}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.photo && <img {...photoProps(l.photo, '(min-width: 900px) 300px, 90vw')} alt="" loading="lazy" />}
                  <time>{l.when}</time>
                  <p>{l.who && <b>{l.who} </b>}{l.text}</p>
                </Link>
              </li>
            ))}
          </ul>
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
