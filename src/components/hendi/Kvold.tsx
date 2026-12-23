'use client';

import '@/app/kvold.css';

import { NightBoard } from '@/components/badlands/PlayNight';
import Annall from '@/components/badlands/Annall';
import type { ServerState } from '@/components/badlands/hooks';
import Gluggi from './Gluggi';

/** Spilakvöld: the fires, lit and answered here, and under them the nights
    that have been. */
export default function Kvold({ server, onClose }: { server: ServerState; onClose: () => void }) {
  return (
    <Gluggi title="Spilakvöld" onClose={onClose} className="h-gluggi--kvold">
      <NightBoard server={server} />
      <Annall />
    </Gluggi>
  );
}
