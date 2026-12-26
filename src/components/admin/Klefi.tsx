'use client';

import '@/app/sneid.css';
import '@/app/herbergi.css';
import '@/app/admin/admin.css';

import type { CSSProperties, ReactNode, Ref } from 'react';
import { TEIKNING } from '@/components/sneid/rum';

/** The room each part of the panel is worked in. Four are the site's own, the
    one the part looks after: the store, the gallery, the crew's hall, and the
    board's room with its writing desk, which only letters are written in now.
    `velar` and `kort` are the panel's alone (scripts/sneid/opin.py). */
export const KLEFAR = ['velar', 'hillan', 'myndir', 'kort', 'eftirlyst', 'taflan'] as const;
export type Klefamynd = typeof KLEFAR[number];

const url = (id: Klefamynd, n: string) => `url("/sneid/rum/${id}-${n}.avif${TEIKNING}")`;
const mynd = (id: Klefamynd) => ({ '--b1': url(id, 'b1'), '--b2': url(id, 'b2'), '--h1': url(id, 'h1'), '--h2': url(id, 'h2') }) as CSSProperties;

/** What dialogs are put in (ui.tsx): over the room and the bar both. */
export const KLEFI = 'a-klefi';

/** Where the panel is worked: a room in the rock like the site's own, looked
    into under its beam (Herbergi.tsx). What is worked on lies over the room as
    a chest's window does in the game, so nothing on the floor stands before
    it, only the beam, which is there a second time in front. */
export default function Klefi({ id, name, aside, bar, room, children }: { id: Klefamynd; name?: string; aside?: ReactNode; bar?: ReactNode; room?: Ref<HTMLElement>; children: ReactNode }) {
  return (
    <div className={`sn a${bar ? '' : ' a--dyr'}`} id={KLEFI}>
      <main id="efni" className="sn-rum a-rum" style={mynd(id)} ref={room}>
        <div className="sn-rum__salur">
          <div key={id} className="sn-rum__veggur" aria-hidden="true" />
          <div className="sn-rum__framan" aria-hidden="true"><i /></div>
          {name && (
            <header className="sn-rum__haus">
              <h2>{name}</h2>
              {aside && <div className="sn-rod">{aside}</div>}
            </header>
          )}
          <div className="sn-rum__innihald">{children}</div>
        </div>
      </main>
      {bar}
    </div>
  );
}
