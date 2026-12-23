import { memo } from 'react';

const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

/** The sky the block hangs in: the day's, with the sunset's and the night's
    laid over it as the hour goes, the sun and the moon square as the game
    has them, on their way from the east on the right to the west, and three
    clouds that drift. */
function Himinn({ hour, solsetur, nott }: { hour: number; solsetur: number; nott: number }) {
  const turn = ((hour - 6) / 12) * Math.PI;
  const arc = (a: number) => vars({ '--ax': (0.5 + Math.cos(a) * 0.46).toFixed(3), '--ay': (0.62 - Math.sin(a) * 0.54).toFixed(3) });
  return (
    <div className="sn-himinn" style={vars({ '--so': solsetur, '--no': nott })} aria-hidden="true">
      <i className="sn-himinn__solsetur" /><i className="sn-himinn__nott" /><i className="sn-stjornur" />
      <i className="sn-sol" style={arc(turn)} /><i className="sn-tungl" style={arc(turn + Math.PI)} />
      <i className="sn-sky sn-sky--1" /><i className="sn-sky sn-sky--2" /><i className="sn-sky sn-sky--3" />
    </div>
  );
}
export default memo(Himinn);
