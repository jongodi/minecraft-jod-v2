/* What the duel goes by, apart from what it looks like (Einvigi.tsx): where
   the target may hang, whether a shot hit it, and what a time is worth. */

/** A point on the range, in hundredths of its width and height. */
export interface Stadsetning { x: number; y: number }

/** The target hangs somewhere new each time, clear of the words over it and
    never straight ahead, so an arrow key always has a way to point. */
export function nyStadur(last: Stadsetning | null, rnd: () => number = Math.random): Stadsetning {
  for (let i = 0; ; i++) {
    const s = { x: 10 + rnd() * 80, y: 36 + rnd() * 46 };
    const off = Math.hypot(s.x - 50, (s.y - 58) * 1.4), far = last ? Math.hypot(s.x - last.x, s.y - last.y) : 99;
    if (i > 20 || (off > 16 && far > 22)) return s;
  }
}

/** Whether a shot at `at` lands on the target, whose face is the square `r`.
    A finger covers what it presses, so it is given `slack` pixels round it. */
export function hittirSkot(at: { x: number; y: number }, r: { left: number; top: number; right: number; bottom: number }, slack = 0): boolean {
  return at.x >= r.left - slack && at.x <= r.right + slack && at.y >= r.top - slack && at.y <= r.bottom + slack;
}

/** With the keys there is no pointer to aim: the arrow that points from the
    middle of the range towards the target hits it. */
export function visar(key: string, s: Stadsetning): boolean {
  const dx = s.x - 50, dy = s.y - 58;
  return (key === 'ArrowLeft' && dx < -6) || (key === 'ArrowRight' && dx > 6) || (key === 'ArrowUp' && dy < -6) || (key === 'ArrowDown' && dy > 6);
}

export function rankOf(ms: number): string {
  if (ms < 450) return 'Sýslumaður';
  if (ms < 600) return 'Aðstoðarsýslumaður';
  if (ms < 850) return 'Kúreki';
  return 'Nýliði';
}
