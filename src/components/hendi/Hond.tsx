'use client';

import { memo, useEffect, useState } from 'react';
import PlayerHead from '@/components/badlands/PlayerHead';
import { STAT_TABS, isLowerBetter } from '@/components/badlands/data';
import { outlaws } from '@/components/badlands/outlaws';
import { useStats } from '@/components/badlands/hooks';
import { GEOM, KORT, hlutur, onKort, type HlutId, type Stadur } from './hlutir';

/* down and up again, as the game swaps what is held */
const DROP_MS = 110;

const at = (g: { x: number; y: number; w: number; h?: number }) =>
  ({ '--x': g.x, '--y': g.y, '--w': g.w, '--h': g.h ?? g.w }) as React.CSSProperties;

/* Asked for at a little over half the size it is drawn at: it is flat colours
   on a four pixel arm, and the small file is a quarter of the large one. */
const Armur = () => (
  // eslint-disable-next-line @next/next/no-img-element
  <img className="h-p" src="/hendi/hond.webp" srcSet="/hendi/hond-480.webp 480w, /hendi/hond.webp 1063w" sizes="min(48vh, 58vw)" alt="" width={1063} height={1419} style={at(GEOM.hond)} draggable={false} fetchPriority="high" />
);

/** The map in one hand: the same map the two hands raise, small, with where the visitor is on it. */
function Kort({ place }: { place: Stadur | undefined }) {
  const at = place?.world ? onKort(place.world) : null;
  return (
    <span className="h-kort">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hendi/kort-litid.webp" alt="" width={192} height={192} draggable={false} fetchPriority="high" />
      {at && <i className="h-her" style={{ left: `${at.left * 100}%`, top: `${at.top * 100}%` }} />}
    </span>
  );
}

/** The most wanted, on a poster held as a map is held. */
function Spjald() {
  const stats = useStats();
  const { byName, mostWanted } = outlaws(stats.players);
  const best = mostWanted ? byName.get(mostWanted.toLowerCase())?.best : null;
  const tab = best && STAT_TABS.find(t => t.id === best.id);
  const row = tab && [...stats.players].sort((a, b) => ((a[tab.id] ?? 0) - (b[tab.id] ?? 0)) * (isLowerBetter(tab.id) ? 1 : -1)).find(p => p.username === mostWanted);
  return (
    <span className="h-spjald">
      <b>Eftirlýst</b>
      <span className="h-spjald__mynd">{mostWanted && <PlayerHead name={mostWanted} size={64} alt="" />}</span>
      <span>{mostWanted ?? 'enginn enn'}</span>
      {tab && row && <small>{tab.unit(row[tab.id] ?? 0)}</small>}
    </span>
  );
}

/** The right hand and what it holds, drawn where the game draws them
    (hlutir.ts, GEOM). A map, and a poster, are held in the hand itself; what
    is an item floats where the arm would be, as the game leaves the arm out. */
function Hond({ held, away, place, onUse }: { held: HlutId; away: boolean; place: Stadur | undefined; onUse: () => void }) {
  const [shown, setShown] = useState(held);
  useEffect(() => {
    if (shown === held) return;
    const t = setTimeout(() => setShown(held), DROP_MS);
    return () => clearTimeout(t);
  }, [held, shown]);
  const kind = hlutur(shown).held;
  const down = away || shown !== held;
  return (
    <div className={`h-tak${down ? ' is-down' : ''}`}>
      {/* the slot in the hotbar is this same button for the keyboard and a screen reader */}
      {kind === 'kort' || kind === 'spjald' ? (
        <>
          <Armur />
          <button type="button" className="h-p h-ihendi" style={at(KORT)} tabIndex={-1} aria-hidden="true" onClick={onUse}>
            {kind === 'kort' ? <Kort place={place} /> : <Spjald />}
          </button>
        </>
      ) : (
        <button type="button" className="h-p h-hlutur" style={at(GEOM[kind])} tabIndex={-1} aria-hidden="true" onClick={onUse}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/hendi/${kind}.webp`} alt="" draggable={false} />
        </button>
      )}
    </div>
  );
}
export default memo(Hond);
