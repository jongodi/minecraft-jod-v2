'use client';

import '@/app/herbergi.css';
import '@/app/kvold.css';

import { useEffect, useState } from 'react';
import { NightBoard } from '@/components/badlands/PlayNight';
import Annall from '@/components/badlands/Annall';
import { CREW } from '@/components/badlands/data';
import type { ServerState } from '@/components/badlands/hooks';
import { usePlayNight } from '@/components/badlands/night';
import type { PublicNight } from '@/lib/play-night-view';
import Herbergi from './Herbergi';
import { rumMynd } from './rum';

/** Who sits by the fire: those who can come to the next night, the one who lit
    it first; with no night ahead, those who are in the game now. */
export function vidEldinn(nights: readonly PublicNight[], online: readonly string[]): string[] {
  const next = nights.find(n => n.phase !== 'over');
  const said = next ? [next.by, ...(next.options.find(o => o.id === next.chosen)?.yes ?? next.options.flatMap(o => o.yes))] : online;
  const lower = said.map(n => n.toLowerCase());
  return CREW.filter(n => lower.includes(n.toLowerCase())).sort((a, b) => lower.indexOf(a.toLowerCase()) - lower.indexOf(b.toLowerCase())).slice(0, 4);
}

/** Spilakvöld: the cave with the fire on its floor. The nights are lit and
    answered here, and further in are the ones that have been. Round the fire
    is the crew, in their own skins (src/lib/felagi.ts), with their names over
    them as in the game. */
export default function Kvold({ server, onClose }: { server: ServerState; onClose: () => void }) {
  const { state } = usePlayNight();
  /* The fire is the evening: lit when one is ahead or the crew is in the game
     now, and otherwise burnt out, with its coals glowing. Whoever lights one
     here sees the cave light up. */
  const kulnad = !!state && !state.nights.some(n => n.phase !== 'over') && !(server.online && server.list.length > 0);
  /* it is seen to be lit, or to have gone out, when the picture of it has come: until then the cave stays as it was */
  const [slokkt, setSlokkt] = useState(kulnad);
  /* the cave first: figures not drawn before are slow to come, and four of them could hold the room itself back */
  const [hellir, setHellir] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = img.onerror = () => { setSlokkt(kulnad); setHellir(true); };
    img.src = rumMynd(kulnad ? 'slokkt' : 'kvold');
    return () => { img.onload = img.onerror = null; };
  }, [kulnad]);
  const folk = hellir && state ? vidEldinn(state.nights, server.online ? server.list : []) : [];
  const hopur = (
    <div className="sn-folk">
      {folk.map((n, i) => (
        <span key={n} className={`sn-felagi sn-felagi--${i + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/felagi/${n}/eldur-${i + 1}`} alt="" decoding="async" fetchPriority="low" onLoad={e => e.currentTarget.parentElement?.classList.add('er-kominn')} />
          <i>{n}</i>
        </span>
      )).reverse()}
    </div>
  );
  /* there is no wall beside them on a phone: there they stand behind the paper, with only their feet drawn before it (herbergi.css) */
  return (
    <Herbergi id="kvold" utlit={slokkt ? 'slokkt' : undefined} onClose={onClose} back={hopur}
      front={slokkt ? <><b className="sn-bjarmi sn-bjarmi--glod" /><b className="sn-reykur"><i /><i /><i /><i /></b></> : <><b className="sn-bjarmi" />{hopur}<b className="sn-bal" /></>}>
      <div className="sn-kvold">
        <NightBoard server={server} />
        <Annall />
      </div>
    </Herbergi>
  );
}
