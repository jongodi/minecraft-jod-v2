/* Looking around. With a mouse the world leans a little against the pointer
   and the hand comes after it, a beat late, as the game's does; with a finger
   the world is dragged, which on a phone held upright shows what lies to
   either side. Nothing runs while nothing moves. Under reduced motion the
   lean and the lag are off and the world stays where it is dragged. */

const LEAN = 26;          // how far the world leans against the mouse, in pixels
const EASE_MS = 90;       // how quickly the view comes to where it is going
const HAND_MS = 190;      // the hand takes about twice as long
const HAND_PART = 0.55;   // and makes this much of the difference

export function horfa(root: HTMLElement): () => void {
  const world = root.querySelector<HTMLElement>('.h-heimur');
  if (!world) return () => {};
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let tx = 0, ty = 0, x = 0, y = 0, hx = 0, hy = 0, raf = 0, last = 0;
  let drag: { id: number; x: number; y: number; tx: number; ty: number } | null = null;

  /* how far the picture reaches past the screen on each side */
  const room = () => ({ x: Math.max(0, (world.offsetWidth - root.clientWidth) / 2), y: Math.max(0, (world.offsetHeight - root.clientHeight) / 2) });
  const hold = (v: number, r: number) => Math.max(-r, Math.min(r, v));

  const draw = () => {
    world.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0)`;
    const hand = root.querySelector<HTMLElement>('.h-sveifla');
    if (hand) hand.style.transform = calm.matches ? '' : `translate3d(${((hx - x) * HAND_PART).toFixed(1)}px, ${((hy - y) * HAND_PART).toFixed(1)}px, 0)`;
  };
  const step = (now: number) => {
    const dt = Math.min(50, now - last); last = now;
    const k = calm.matches ? 1 : 1 - Math.exp(-dt / EASE_MS), h = calm.matches ? 1 : 1 - Math.exp(-dt / HAND_MS);
    x += (tx - x) * k; y += (ty - y) * k; hx += (x - hx) * h; hy += (y - hy) * h;
    draw();
    raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(hx - x) + Math.abs(hy - y) > 0.2 ? requestAnimationFrame(step) : 0;
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };

  const move = (e: PointerEvent) => {
    if (drag) {
      if (e.pointerId !== drag.id) return;
      const r = room();
      tx = hold(drag.tx + (e.clientX - drag.x) * 1.15, r.x); ty = hold(drag.ty + (e.clientY - drag.y) * 1.15, r.y);
      go();
    } else if (e.pointerType === 'mouse' && !calm.matches) {
      const r = room();
      tx = -(e.clientX / root.clientWidth - 0.5) * 2 * Math.min(LEAN, r.x); ty = -(e.clientY / root.clientHeight - 0.5) * 2 * Math.min(LEAN, r.y);
      go();
    }
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || !(e.target as Element).closest('.h-sjon')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx, ty };
  };
  const up = (e: PointerEvent) => { if (drag?.id === e.pointerId) drag = null; };
  /* the arrow keys turn the head too, for whoever has no pointer: fired by the page (Hendi.tsx) */
  const turn = (e: Event) => { const r = room(); tx = hold(tx - (e as CustomEvent<number>).detail * r.x * 0.4, r.x); go(); };

  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerdown', down, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  root.addEventListener('jod:turn', turn);
  return () => {
    cancelAnimationFrame(raf);
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerdown', down);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    root.removeEventListener('jod:turn', turn);
  };
}
