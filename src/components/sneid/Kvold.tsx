'use client';

import '@/app/herbergi.css';
import '@/app/kvold.css';

import { NightBoard } from '@/components/badlands/PlayNight';
import Annall from '@/components/badlands/Annall';
import type { ServerState } from '@/components/badlands/hooks';
import Herbergi from './Herbergi';

/** Spilakvöld: the cave with the fire on its floor. The nights are lit and
    answered here, and further in are the ones that have been. */
export default function Kvold({ server, onClose }: { server: ServerState; onClose: () => void }) {
  return (
    <Herbergi id="kvold" onClose={onClose} floor={<><i className="sn-drumbur" /><i className="sn-bal" /><i className="sn-drumbur" /></>}>
      <div className="sn-kvold">
        <NightBoard server={server} />
        <Annall />
      </div>
    </Herbergi>
  );
}
