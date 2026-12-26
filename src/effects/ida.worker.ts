/* The portal's swirl on a thread of its own (ida.ts). It is handed the canvas once, and then what to do with it. */
import { DALKAR, RADIR, rennsli, type Ida, type IduOrd } from './ida';

const here = self as unknown as {
  onmessage: ((e: MessageEvent<{ canvas: OffscreenCanvas } | IduOrd>) => void) | null;
  postMessage: (m: { open: boolean }) => void;
  requestAnimationFrame?: (cb: (t: number) => void) => number; cancelAnimationFrame?: (id: number) => void;
};
let ida: Ida | null = null;
here.onmessage = ({ data }) => {
  if (!('canvas' in data)) { ida?.say(data); return; }
  data.canvas.width = DALKAR; data.canvas.height = RADIR;
  const ctx = data.canvas.getContext('2d');
  if (!ctx) return;
  ida = rennsli(ctx,
    cb => (here.requestAnimationFrame ? here.requestAnimationFrame(cb) : setTimeout(() => cb(performance.now()), 16) as unknown as number),
    id => (here.cancelAnimationFrame ? here.cancelAnimationFrame(id) : clearTimeout(id)),
    open => here.postMessage({ open }));
};
