'use client';

import Link from 'next/link';
import AmbienceToggle from '@/effects/AmbienceToggle';
import { SERVER_IP } from '@/components/badlands/data';
import { useCrewSession } from '@/components/badlands/hooks';
import Gluggi from './Gluggi';
import Mynd from './Mynd';
import { HLUTIR, type HlutId } from './hlutir';

/** Birgðir: everything the hotbar holds, by name, and what belongs to the
    one playing: their wall, the sound, the way out. On a phone the hotbar
    has room for five, and the rest is here, as on the game's own phone. */
export default function Birgdir({ held, onTake, onClose }: { held: HlutId; onTake: (id: HlutId) => void; onClose: () => void }) {
  const { me, signOut } = useCrewSession();
  return (
    <Gluggi title="Birgðir" onClose={onClose} className="h-gluggi--mjo">
      <ul className="h-birgdir">
        {HLUTIR.map((h, i) => (
          <li key={h.id}>
            <button type="button" className="h-birgdir__rod" onClick={() => onTake(h.id)} aria-current={h.id === held || undefined}>
              <span className="h-holf"><Mynd n={h.icon} /></span><span>{h.name}</span><kbd>{i + 1}</kbd>
            </button>
          </li>
        ))}
      </ul>
      <div className="h-birgdir__meira">
        <p className="h-smatt">{SERVER_IP}</p>
        <div className="h-rod">
          {me ? <Link href={`/crew/${me}`} className="h-hnappur">Veggurinn minn</Link> : <Link href="/crew" className="h-hnappur">{me === null ? 'Skrá mig inn' : 'Veggirnir'}</Link>}
          <AmbienceToggle className="h-hnappur" />
          {me && <button type="button" className="h-hnappur" onClick={() => void signOut()}>Skrá mig út</button>}
        </div>
      </div>
    </Gluggi>
  );
}
