/* What hangs in a room goes in behind its ledge and is scrolled up past it.
   As the room is come into, a line of writing could stand there cut in two,
   or behind the barrels and the lantern on the floor. So whatever would be
   cut is hung lower: either all of it is read, or no more is seen than the
   top of its paper, which says there is more below. */

/** A line of writing, or the thing it is on: measured down from the top of the room, and across the screen. */
export interface Bil { top: number; foot: number; left: number; right: number }

/** The wall that is seen, from the beam's underside to its ledge, and what stands before it on the floor. */
export interface Veggur { under: number; ledge: number; before: readonly Bil[] }

/** How much lower a thing must hang for none of the writing on it to be cut:
    until its first line is behind the ledge. Nothing, if every line is read
    already, or if it would leave the wall bare: the first thing on it, one
    taller than it, or one that would go down more than `most`. */
export function sig(thing: Bil, lines: readonly Bil[], { under, ledge, before }: Veggur, most = (ledge - under) / 2): number {
  const high = ledge - under;
  if (!lines.length || thing.foot - thing.top > high || thing.top - under < high * 0.12) return 0;
  const first = Math.min(...lines.map(l => l.top)), by = Math.ceil(ledge - first);
  const cut = (l: Bil) => l.foot > ledge || before.some(b => l.foot > b.top && l.right > b.left && l.left < b.right);
  return by > 0 && by < most && lines.some(cut) ? by : 0;
}

const LAUST = 2;   // a line's box is taller than its letters
const BLAD = 56;   // a part of one paper goes down no further than this: past it the gap looks like something is missing

function linesOf(li: HTMLElement, from: number): Bil[] {
  const walk = document.createTreeWalker(li, NodeFilter.SHOW_TEXT), range = document.createRange(), out: Bil[] = [];
  const add = (r: DOMRect, loose: number) => { if (r.height) out.push({ top: r.top - from + loose, foot: r.bottom - from - loose, left: r.left, right: r.right }); };
  while (walk.nextNode()) {
    if (!walk.currentNode.nodeValue?.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) add(r, LAUST);
  }
  /* a button is read as a whole */
  for (const b of li.querySelectorAll('.b-btn')) add(b.getBoundingClientRect(), 0);
  return out;
}

/** Keeps what is hung in a room clear of its ledge, now and whenever the
    room, or anything in it, changes size: everything in a list marked
    `data-hengt`, and what is marked `data-hengir` itself. `wall` measures
    the wall. Returns what ends it. */
export function hengja(room: HTMLElement, inside: HTMLElement, wall: () => Veggur): () => void {
  let frame = 0;
  const hang = () => {
    const items = inside.querySelectorAll<HTMLElement>('[data-hengt] > *, [data-hengir]');
    for (const li of items) li.style.marginTop = '';
    const at = wall(), from = room.getBoundingClientRect().top - room.scrollTop;
    const high = Math.min(at.ledge, ...at.before.map(b => b.top));
    /* one hung lower moves those after it, so each is measured where the last has left it */
    for (const li of items) {
      const r = li.getBoundingClientRect(), thing: Bil = { top: r.top - from, foot: r.bottom - from, left: r.left, right: r.right };
      if (thing.top > at.ledge || thing.foot < high) continue;
      const by = sig(thing, linesOf(li, from), at, li.closest('[data-blad]') ? BLAD : undefined);
      if (by) li.style.marginTop = `${by + (parseFloat(getComputedStyle(li).marginTop) || 0)}px`;
    }
  };
  const seen = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(hang); });
  seen.observe(room);
  seen.observe(inside);
  return () => { seen.disconnect(); cancelAnimationFrame(frame); };
}
