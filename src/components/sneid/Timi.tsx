import { klukka } from './rum';

/** Tími dags: the hour the block stands in, drawn along the day the way it
    is lit. It starts at what the clock says, and goes back to it. */
export default function Timi({ hour, own, onHour, onNear, onNow }: { hour: number; /** the visitor has moved it */ own: boolean; onHour: (h: number) => void; onNear: () => void; onNow: () => void }) {
  return (
    <div className="sn-timi sn-plata" onPointerEnter={onNear} onFocus={onNear}>
      <p><label htmlFor="timi">Tími dags</label>{own && <button type="button" onClick={onNow}>núna</button>}<output htmlFor="timi" suppressHydrationWarning>{klukka(hour)}</output></p>
      <input id="timi" type="range" min={0} max={23.75} step={0.25} value={Math.min(23.75, hour)} aria-valuetext={klukka(hour)} suppressHydrationWarning
        onPointerDown={onNear} onChange={e => onHour(Number(e.target.value))} />
    </div>
  );
}
