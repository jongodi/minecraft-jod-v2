/* The way down into the world, as a film: the stills map:flight took from
   high over the land down to the start view of the 3D map, each drawn where
   the camera between it and the next would have seen it (src/lib/map-flight.ts),
   so a third of them make an even flight. Drawn on a canvas once they are
   here; the live map loads behind it and takes over where it lands. */
import { cameraAt, cover, easeFlight, flightFrame, flightShape, warp, type Flight, type FlightShape } from '@/lib/map-flight';

const EVERY = 3;
const FLIGHT_MS = 4200;

/** Which of the stills are fetched: every third, and always the last. */
export function stills(frames: number, every = EVERY): number[] {
  const out: number[] = [];
  for (let n = 0; n < frames - 1; n += every) out.push(n);
  return [...out, frames - 1];
}

const load = (src: string, signal: AbortSignal) => new Promise<HTMLImageElement>((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => no(new Error(src));
  signal.addEventListener('abort', () => { img.src = ''; no(new DOMException('', 'AbortError')); }, { once: true });
  img.src = src;
});

export async function filma(canvas: HTMLCanvasElement, flight: Flight, { signal, onLoad }: { signal: AbortSignal; onLoad: (part: number) => void }): Promise<void> {
  const box = canvas.getBoundingClientRect();
  const shape: FlightShape = flightShape(flight, box.width, box.height);
  const set = flight[shape]!;
  const list = stills(flight.frames);
  let done = 0;
  const pictures = await Promise.all(list.map(n => load(flightFrame(flight, shape, n), signal).then(i => { onLoad(++done / list.length); return i; })));
  await Promise.all(pictures.map(p => p.decode().catch(() => {})));
  if (signal.aborted) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const size = () => { canvas.width = Math.round(canvas.clientWidth); canvas.height = Math.round(canvas.clientHeight); };
  size();
  const put = (k: number, look: readonly number[], d: number, alpha: number) => {
    const w = warp(set.shots[list[k]], look, d, set.width, set.height);
    const c = cover(canvas.width, canvas.height, set.width, set.height), s = c.width / set.width;
    ctx.globalAlpha = alpha;
    /* a point x of the still is drawn at centre + (x - from) * scale, in the still's own pixels, then laid on the screen */
    ctx.drawImage(pictures[k], c.x + (set.width / 2 - w.from.x * w.scale) * s, c.y + (set.height / 2 - w.from.y * w.scale) * s, set.width * w.scale * s, set.height * w.scale * s);
  };
  await new Promise<void>(end => {
    const t0 = performance.now();
    const step = (now: number) => {
      if (signal.aborted) { end(); return; }
      const p = Math.min(1, (now - t0) / FLIGHT_MS);
      const at = easeFlight(p) * (flight.frames - 1);
      let k = 0;
      while (k < list.length - 2 && at >= list[k + 1]) k++;
      const f = Math.min(1, (at - list[k]) / (list[k + 1] - list[k]));
      const cam = cameraAt(set.shots[list[k]], set.shots[list[k + 1]], f);
      put(k, cam.look, cam.d, 1);
      if (f > 0) put(k + 1, cam.look, cam.d, f);
      if (p < 1) requestAnimationFrame(step); else end();
    };
    requestAnimationFrame(step);
  });
}
