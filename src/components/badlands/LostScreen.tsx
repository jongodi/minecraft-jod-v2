import '@/app/sneid.css';
import type { ReactNode } from 'react';

export interface StrayProps {
  title: string;
  /** what happened, as the game words a death: "Þú féllst út úr heiminum." */
  cause?: string;
  /** the score line under it; the 404 shows the game's own nothing */
  score?: number;
  children: ReactNode;
  actions: ReactNode;
}

/** The game's death screen: the red veil, what happened, the score, and the
    ways back stacked in the middle, as the game stacks Respawn over Title
    Screen. Behind the veil is the block, seen from the void under it, for whoever
    fell out of it. The 404 and the error screen are boundaries of the root layout, so
    every page carries this in its first load: it asks for no script of its
    own and no picture until it is drawn, and it stands without the picture
    when there is no network (/offline). */
export default function LostScreen({ title, cause, score, children, actions }: StrayProps) {
  return (
    <div className="sn sn-dauda">
      <main id="efni" className="sn-dauda__ord">
        <h1>{title}</h1>
        {cause && <p>{cause}</p>}
        {score !== undefined && <p>Stig: <b>{score}</b></p>}
        <p className="sn-dauda__text">{children}</p>
        <div className="sn-dauda__takkar">{actions}</div>
      </main>
    </div>
  );
}
