'use client';

import { useRef } from 'react';
import Link from 'next/link';
import AmbienceToggle from '@/effects/AmbienceToggle';
import { useCrewSession, useDialogFocus } from '@/components/badlands/hooks';

/** What belongs to the one playing, and has no room of its own: their wall, the sound, the way out, and the way into the 3D world. */
export default function Meira({ onPortal, onClose }: { onPortal: () => void; onClose: () => void }) {
  const { me, signOut } = useCrewSession();
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close);
  return (
    <section className="sn-meira sn-plata" role="dialog" aria-label="Meira">
      <button type="button" className="sn-hnappur" onClick={onPortal}>Fljúga um heiminn í 3D</button>
      {me ? <Link href={`/crew/${me}`} className="sn-hnappur">Veggurinn minn</Link> : <Link href="/crew" className="sn-hnappur">{me === null ? 'Skrá mig inn' : 'Veggirnir'}</Link>}
      <button type="button" className="sn-hnappur" onClick={() => { onClose(); window.dispatchEvent(new Event('jod:chat')); }}>Spjallið</button>
      <AmbienceToggle className="sn-hnappur" />
      {me && <button type="button" className="sn-hnappur" onClick={() => void signOut()}>Skrá mig út</button>}
      <button ref={close} type="button" className="sn-hnappur" onClick={onClose}>Loka</button>
    </section>
  );
}
