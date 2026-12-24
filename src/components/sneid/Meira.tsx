'use client';

import { useRef } from 'react';
import Link from 'next/link';
import AmbienceToggle from '@/effects/AmbienceToggle';
import { SITE_NAME } from '@/components/badlands/data';
import { useCrewSession, useDialogFocus } from '@/components/badlands/hooks';
import Upphropun from './Upphropun';

/** The game's own menu over a world that waits: its name with the splash
    under it, and a column of buttons for what belongs to the one playing and
    has no room of its own. */
export default function Meira({ inside, planned, facts, onPortal, onClose }: { inside: number; planned: boolean; facts: string[]; onPortal: () => void; onClose: () => void }) {
  const { me, signOut } = useCrewSession();
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  return (
    <section className="sn-meira" role="dialog" aria-label="Meira" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sn-meira__dalkur">
        <h2><span>{SITE_NAME.slice(0, 3)}</span>{SITE_NAME.slice(3)}</h2>
        <Upphropun inside={inside} planned={planned} facts={facts} />
        <button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Aftur í heiminn</button>
        <button type="button" className="sn-hnappur" onClick={onPortal}>Fljúga um heiminn í 3D</button>
        {me ? <Link href={`/crew/${me}`} className="sn-hnappur">Veggurinn minn</Link> : <Link href="/crew" className="sn-hnappur">{me === null ? 'Skrá mig inn' : 'Veggirnir'}</Link>}
        <button type="button" className="sn-hnappur" onClick={() => { onClose(); window.dispatchEvent(new Event('jod:chat')); }}>Spjallið</button>
        <AmbienceToggle className="sn-hnappur" />
        {me && <button type="button" className="sn-hnappur" onClick={() => void signOut()}>Skrá mig út</button>}
      </div>
    </section>
  );
}
