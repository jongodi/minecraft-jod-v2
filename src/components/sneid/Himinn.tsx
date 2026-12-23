import { memo } from 'react';
import { himinn } from './rum';

const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

/** The sky the block hangs in: one flat colour to an hour, with the sun and the moon square in it on
    their way from the east on the right to the west. The clouds are the
    block's (Kubbur.tsx), since they are of its size. */
function Himinn({ hour }: { hour: number }) {
  const turn = ((hour - 6) / 12) * Math.PI;
  /* each is gone soon after it is down, before it comes to the words at the foot */
  const arc = (a: number) => vars({ '--ax': (0.5 + Math.cos(a) * 0.44).toFixed(3), '--ay': (0.66 - Math.sin(a) * 0.52).toFixed(3), opacity: Math.min(1, Math.max(0, 1 + Math.sin(a) / 0.15)).toFixed(2) });
  return (
    <div className="sn-himinn" style={{ background: himinn(hour) }} aria-hidden="true">
      <i className="sn-stjornur" />
      <i className="sn-sol" style={arc(turn)} /><i className="sn-tungl" style={arc(turn + Math.PI)} />
    </div>
  );
}
export default memo(Himinn);
