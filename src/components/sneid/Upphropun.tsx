'use client';

import { useEffect, useState } from 'react';
import { plural } from '@/lib/format';
import { WORLD_BORN } from '@/components/badlands/data';

/* The title screen's splash: what the game tilts in yellow by its logo, one
   line picked at random each time the title comes up. The logo here is the
   gold in the rock, so it is cut into the rock under it. These are facts about
   this world, in the game's exclaiming voice; what is true tonight (who is
   in, a night planned) is picked first when there is any. A press brings the
   next, so every one of them can be read. */
const SPLASHES = ['Aldrei endurræst!', 'Eigin gagnapakkar!', 'Útlitspakki fylgir!', 'Heimurinn í þrívídd!', 'Bærinn er ekta!', 'Alla leið niður á berggrunn!'];
/* the keys, said only where there is likely a keyboard to press them on */
const KEYS_SPLASH = 'Ýttu á 1 til 7!';

const shuffled = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

/* What is true tonight stands in the round as itself, and is said as it
   stands when it comes up, not as it was when the page was opened. */
const INSIDE = 'inside';
const PLANNED = 'planned';

/** "Heimurinn tveggja ára í dag!" on the day the world was born (data.ts), said first. */
function birthdayLine(now: Date): string | null {
  if (!WORLD_BORN) return null;
  const born = new Date(WORLD_BORN);
  if (born.getUTCMonth() !== now.getUTCMonth() || born.getUTCDate() !== now.getUTCDate()) return null;
  const years = now.getUTCFullYear() - born.getUTCFullYear();
  const word = ['', 'eins', 'tveggja', 'þriggja', 'fjögurra', 'fimm', 'sex', 'sjö', 'átta', 'níu', 'tíu'][years] ?? String(years);
  return years >= 1 ? `Heimurinn ${word} ${plural(years, 'árs', 'ára')} í dag!` : null;
}

export default function Upphropun({ inside, planned, facts }: { inside: number; planned: boolean; facts: string[] }) {
  /* picked in the browser, once: a pick in the server's markup would differ from the browser's */
  const [lines, setLines] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const tonight = [...(inside > 0 ? [INSIDE] : []), ...(planned ? [PLANNED] : [])];
    const keys = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? [KEYS_SPLASH] : [];
    const lines = [...SPLASHES, ...facts, ...keys];
    const first = birthdayLine(new Date()) ?? shuffled(tonight.length > 0 && Math.random() < 0.6 ? tonight : lines)[0];
    setLines([first, ...shuffled([INSIDE, PLANNED, ...lines].filter(l => l !== first))]);
  // the title screen picks once, as the game does
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!lines) return null;
  const shown = lines.filter(l => (l !== INSIDE || inside > 0) && (l !== PLANNED || planned));
  const pick = shown[at % shown.length];
  return (
    <button type="button" className="sn-upphropun" onClick={() => setAt(v => v + 1)}>
      <span key={at}>{pick === INSIDE ? `${inside} inni núna!` : pick === PLANNED ? 'Spilakvöld á dagskrá!' : pick}</span>
    </button>
  );
}
