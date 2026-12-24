'use client';

import '@/app/herbergi.css';
import '@/app/kvold.css';

import { NightBoard } from '@/components/badlands/PlayNight';
import Annall from '@/components/badlands/Annall';
import { CREW } from '@/components/badlands/data';
import type { ServerState } from '@/components/badlands/hooks';
import { usePlayNight } from '@/components/badlands/night';
import type { PublicNight } from '@/lib/play-night-view';
import Herbergi from './Herbergi';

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
  const folk = state ? vidEldinn(state.nights, server.online ? server.list : []) : [];
  return (
    <Herbergi id="kvold" onClose={onClose} front={<>
      <b className="sn-bjarmi" />
      {folk.map((n, i) => (
        <span key={n} className={`sn-felagi sn-felagi--${i + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/felagi/${n}/eldur-${i + 1}`} alt="" decoding="async" onLoad={e => e.currentTarget.parentElement?.classList.add('er-kominn')} />
          <i>{n}</i>
        </span>
      )).reverse()}
      <b className="sn-bal" />
    </>}>
      <div className="sn-kvold">
        <NightBoard server={server} />
        <Annall />
      </div>
    </Herbergi>
  );
}
