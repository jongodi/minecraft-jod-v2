/* The swirl's canvas, set in its place in the page and kept going: by a
   worker where the browser lets one draw, else by the page itself. */
import { DALKAR, RADIR, rennsli, type Ida, type IduOrd } from './ida';

export interface Gluggi {
  canvas: HTMLCanvasElement;
  /** how much of it the screen shows */
  sees: (s: { w: number; h: number }) => void;
  /** opens or shuts it, and answers when it is done */
  opna: (open: boolean, ms: number) => Promise<void>;
  stop: () => void;
}

export function gluggi(place: HTMLElement): Gluggi {
  const canvas = document.createElement('canvas');
  canvas.width = DALKAR; canvas.height = RADIR;
  canvas.setAttribute('aria-hidden', 'true');
  place.append(canvas);
  let waits: { open: boolean; go: () => void }[] = [];
  const done = (open: boolean) => { waits.filter(w => w.open === open).forEach(w => w.go()); waits = waits.filter(w => w.open !== open); };
  let worker: Worker | null = null, own: Ida | null = null;
  /* a canvas can be given away only once, and one that has been drawn on not at all, so which it is to be is settled first */
  if (typeof Worker === 'function' && 'transferControlToOffscreen' in canvas && typeof OffscreenCanvas === 'function') {
    try {
      worker = new Worker(new URL('./ida.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ open: boolean }>) => done(e.data.open);
      const off = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: off }, [off]);
    } catch { worker?.terminate(); worker = null; }
  }
  if (!worker) { const ctx = canvas.getContext('2d'); if (ctx) own = rennsli(ctx, cb => requestAnimationFrame(cb), id => cancelAnimationFrame(id), done); }
  const say = (o: IduOrd) => { if (worker) worker.postMessage(o); else own?.say(o); };
  return {
    canvas,
    sees: s => say({ sees: s }),
    opna: (open, ms) => new Promise(go => {
      waits.push({ open, go });
      say({ open, ms });
      /* never hangs on a swirl that has died */
      setTimeout(go, ms + 1500);
    }),
    stop: () => { worker?.terminate(); own?.stop(); canvas.remove(); },
  };
}
