import type { Posted } from './bounty';

/* What is said of a member under their name: what they are called for a
   record they hold, or their place on it; what it is counted in; and the
   number, in its own unit. One component for the signs under the heads
   (RollCall.tsx) and the paper under the member's own on their wall
   (Wall.tsx). */
export default function PosterCharge({ p }: { p: Posted }) {
  return (
    <>
      {p.alias !== null
        ? <span className="b-poster__alias">„{p.alias}“</span>
        : p.place !== null && <span className="b-poster__place">{p.place}. sæti</span>}
      <span className="b-poster__charge">{p.charge}</span>
      <span className="b-poster__bounty"><span className="b-poster__val">{p.bounty}</span></span>
    </>
  );
}
