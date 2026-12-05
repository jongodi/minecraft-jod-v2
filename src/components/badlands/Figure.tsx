import Link from 'next/link';
import PlayerHead from './PlayerHead';
import { Phantom } from './Bits';
import type { OnRidge } from './roster';
import { awakeWords } from '@/lib/sleepless';

/** Nobody awake past their bed: the default for the hero's figures. */
export const NONE_AWAKE: Record<string, number> = {};

/** One of the crew who is in, standing as the game draws a player: the whole
    skin, and over the head the name tag the game floats over every player,
    white on a veil of dark. A way to that member's wall. One who comes in
    while the page is looked at climbs up onto the clouds, and one who went
    out climbs down off them (`phase`, from useRoster; badlands.css), and
    `onWalked` says the climb is over. `awake` is the nights this member has
    gone without a bed, when the game would send phantoms after them
    (src/lib/sleepless.ts): two circle over their head as the sky goes dark,
    and pointed at or focused, the tag says why. */
export function Rider({ name, className, phase = 'here', onWalked, awake }: { name: string; className: string; phase?: OnRidge['phase']; onWalked?: (name: string) => void; awake?: number }) {
  return (
    <Link href={`/crew/${name}`} className={`b-figure ${className}${phase !== 'here' ? ` is-${phase}` : ''}`}
      aria-label={phase === 'going' ? `${name} fór út. Veggurinn` : `${name} er inni${awake ? ` og ${awakeWords(awake)}` : ''}. Veggurinn`}
      onAnimationEnd={e => { if (e.target === e.currentTarget && phase !== 'here') onWalked?.(name); }}>
      <span className="b-nametag" aria-hidden="true">{name}</span>
      {awake ? <span className="b-nametag b-nametag--awake" aria-hidden="true">{name}, {awakeWords(awake)}</span> : null}
      <PlayerHead name={name} size={32} full alt="" />
      {awake ? <span className="b-phantoms" aria-hidden="true"><Phantom /><Phantom /></span> : null}
    </Link>
  );
}
