/* Depth: the block hangs in front of clouds that are far off, so when the
   pointer goes across the screen the two shift against each other by a few
   pixels, as they would to someone who leans to look past the block's edge.
   It is the pointer that moves it and nothing else. A transition carries each
   layer, off the page's own thread, and they come to rest on whole pixels, so
   the blocks' textures are as sharp as if nothing had moved. Only with a
   mouse, and not at all under reduced motion. */

/** How far each layer goes, in pixels, with the pointer at the edge of the screen: across and up. */
export const FAER = { himinn: [-14, -8], mynd: [6, 4], nofn: [6, 4] } as const;

/** Where a layer stands with the pointer at (x, y), each from -1 at one edge to 1 at the other. */
export function stada(layer: keyof typeof FAER, x: number, y: number): string {
  const [ax, ay] = FAER[layer], at = (v: number) => Math.min(1, Math.max(-1, v));
  return `${Math.round(at(x) * ax) + 0}px ${Math.round(at(y) * ay) + 0}px`;
}

export function dypt(stage: HTMLElement): () => void {
  const hand = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const layers = (Object.keys(FAER) as (keyof typeof FAER)[]).flatMap(name => {
    const el = stage.querySelector<HTMLElement>(`[data-svif="${name}"]`);
    return el ? [{ name, el }] : [];
  });
  let raf = 0, x = 0, y = 0;
  const rest = () => { cancelAnimationFrame(raf); raf = 0; for (const { el } of layers) el.style.translate = ''; };
  const lay = () => {
    raf = 0;
    /* while it is dragged the block goes with the hand alone; and close up, or on the way through the portal, it stands where it is put */
    if (stage.classList.contains('er-dregid')) return;
    if (stage.closest('.er-naer, .er-i-ferd')) { rest(); return; }
    for (const { name, el } of layers) el.style.translate = stada(name, x, y);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !hand.matches) return;
    x = (e.clientX / window.innerWidth) * 2 - 1; y = (e.clientY / window.innerHeight) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(lay);
  };
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', rest);
  hand.addEventListener('change', rest);
  return () => {
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', rest);
    hand.removeEventListener('change', rest);
    rest();
  };
}
