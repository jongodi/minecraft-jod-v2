'use client';

import '@/app/badlands.css';
import Umgjord from '@/components/sneid/Umgjord';
import type { BoardFilter, BoardResponse } from '@/lib/board-types';
import { seedSession, type CrewSessionSeed } from '@/components/badlands/hooks';
import Board from './Board';
import { seedNights } from '@/components/badlands/night';
import type { PlayNightResponse } from '@/lib/play-night-view';

/** The board on its own page: the book from the front page opened out, to
    read all of it and to write in. */
export default function BoardPage({ initial, session, initialFilter, drawn, nights }: { initial: BoardResponse | null; session: CrewSessionSeed; initialFilter: BoardFilter; drawn: string; nights?: PlayNightResponse }) {
  /* the nights the page was drawn with, for the line beside the board, as on the home page */
  if (nights) seedNights(nights);
  /* who the server found looking, so a member's slot is in the markup */
  seedSession(session);
  return (
    <Umgjord here="taflan">
      <main id="efni" className="b-wrap b-page t-page">
        <div className="b-page__head t-page__head">
          <div>
            {/* named as the door that leads here */}
            <h1 className="b-title">Taflan</h1>
            <p className="b-lede">Það sem gerist á JOÐ, nýjast efst: myndir og miðar hópsins, óskir og spurningar, bálin og kvöldin, afrekin og það sem bættist við kortið.</p>
          </div>
        </div>
        <Board initial={initial} initialFilter={initialFilter} session={session} drawn={drawn} nights={nights} />
      </main>
    </Umgjord>
  );
}
