/* The way down into the world, as a film: from high over the land to the very
   view the live 3D map opens on, sixty frames a second, drawn from the stills
   of the real map (scripts/flug). It is fetched whole before it is played, so
   it never waits on the way, and a film is played off the page's own thread,
   so the map loading behind it can't hold it up. */
import film from './film.json';

export type Lag = 'wide' | 'tall';
/** The film for the screen: the standing one for a phone held upright. */
export const lag = (w: number, h: number): Lag => (h > w ? 'tall' : 'wide');
export const slod = (l: Lag) => `/flug/${l}.mp4?v=${film[l]}`;

/** Longer than this for the film to come, and the visitor is better off landing at once. */
const PATIENCE_MS = 9000;

type Sott = { file: Promise<Blob>; part: number; hear: Set<(part: number) => void> };
const sott = new Map<Lag, Sott>();

/** Fetches a film once: when the pointer nears the portal, or when it is opened. */
export function saekja(l: Lag): Sott {
  const had = sott.get(l);
  if (had) return had;
  const s: Sott = { part: 0, hear: new Set(), file: Promise.resolve(new Blob()) };
  const say = (p: number) => { s.part = p; s.hear.forEach(f => f(p)); };
  s.file = (async () => {
    const r = await fetch(slod(l), { signal: AbortSignal.timeout(PATIENCE_MS) });
    if (!r.ok || !r.body) throw new Error(String(r.status));
    const of = Number(r.headers.get('Content-Length')) || 3_500_000, parts: BlobPart[] = [], from = r.body.getReader();
    for (let got = 0; ;) {
      const { done, value } = await from.read();
      if (done) break;
      parts.push(value);
      say(Math.min(1, (got += value.length) / of));
    }
    say(1);
    return new Blob(parts, { type: 'video/mp4' });
  })();
  /* one that failed may be asked for again */
  s.file.catch(() => { sott.delete(l); });
  sott.set(l, s);
  return s;
}

/** Plays the film in `v` and is done when it has landed. Rejects when it can't be had or played. */
export async function filma(v: HTMLVideoElement, l: Lag, { signal, onLoad, onFly }: { signal: AbortSignal; onLoad: (part: number) => void; onFly: () => void }): Promise<void> {
  const s = saekja(l);
  onLoad(s.part);
  s.hear.add(onLoad);
  signal.addEventListener('abort', () => s.hear.delete(onLoad), { once: true });
  const file = await s.file;
  if (signal.aborted) return;
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((ok, no) => {
      let slow: ReturnType<typeof setTimeout> | undefined;
      const end = (f: () => void) => () => { clearTimeout(slow); f(); };
      v.onended = end(ok);
      v.onerror = end(() => no(new Error('film')));
      signal.addEventListener('abort', end(ok), { once: true });
      v.onplaying = () => { onFly(); clearTimeout(slow); slow = setTimeout(ok, (v.duration || 6) * 1000 + 1500); };
      slow = setTimeout(() => no(new Error('film')), 4000);
      v.src = url;
      v.play().catch(no);
    });
  } finally { v.onended = v.onerror = v.onplaying = null; URL.revokeObjectURL(url); }
}

/** A visitor who has asked for less data, or less motion, lands at once. */
export function viljaFilm(): boolean {
  const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !save && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
