import { klukka } from './rum';

/** Tími dags: the hour the block stands in, a line from midnight to midnight
    with the sun on it, or the moon. It starts at what the clock says, and
    goes back to it. */
export default function Timi({ hour, own, night, onHour, onNear, onNow }: { hour: number; /** the visitor has moved it */ own: boolean; night: boolean; onHour: (h: number) => void; onNear: () => void; onNow: () => void }) {
  return (
    <div className={`sn-timi${night ? ' er-tungl' : ''}`} onPointerEnter={onNear} onFocus={onNear}>
      <p><label htmlFor="timi">Tími dags</label> <output htmlFor="timi" suppressHydrationWarning>{klukka(hour)}</output>{own && <button type="button" onClick={onNow}>núna</button>}</p>
      <input id="timi" type="range" min={0} max={23.75} step={0.25} value={Math.min(23.75, hour)} aria-valuetext={klukka(hour)} suppressHydrationWarning
        onPointerDown={onNear} onChange={e => onHour(Number(e.target.value))} />
    </div>
  );
}
