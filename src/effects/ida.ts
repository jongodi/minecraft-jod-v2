/* The portal's swirl, which the page goes through (gegnum.ts): two of its
   blocks across and three up, sixteen texels to a block, as it stands in its
   frame in the game, turning in on itself about the middle. It is reckoned
   anew for every picture, so it flows evenly at any speed and never comes
   round to where it began. What is behind it comes through from the middle
   out, texel by texel, and is taken back the same way from the edges in. It
   is drawn in a worker of its own (ida.worker.ts), since the 3D map's viewer
   is read and started on the page's own thread at that very moment. */
export const DALKAR = 32, RADIR = 48;

const TAU = Math.PI * 2;
/* the swirl from its deepest to its brightest */
const LITIR = [[42, 7, 78], [82, 15, 128], [134, 34, 180], [190, 76, 220], [238, 164, 252]] as const;
/** The same number for the same texel, always, from 0 to 1. */
const korn = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/* what does not change from picture to picture: how each texel lies to the middle, and its own small difference from the next */
const LEGA = Array.from({ length: DALKAR * RADIR }, (_, i) => {
  const x = i % DALKAR, y = Math.floor(i / DALKAR), dx = x + 0.5 - DALKAR / 2, dy = y + 0.5 - RADIR / 2;
  return { l: Math.log(Math.hypot(dx, dy) + 1.2), a: Math.atan2(dy, dx), grain: korn(x + 40, y + 70) };
});

/** The swirl, each texel from 0 to 1, `t` seconds in. */
export function flot(t: number, out = new Float32Array(DALKAR * RADIR)): Float32Array {
  for (let i = 0; i < out.length; i++) {
    const { l, a, grain } = LEGA[i];
    /* three arms drawn in, crossed by two that go the other way, and each texel flickers a little by itself */
    const v = 0.47 + Math.sin(l * 4.4 + a * 3 + t * TAU * 0.62) * 0.25 + Math.sin(l * 7.3 - a * 2 + t * TAU * 0.41 + 1.7) * 0.15 + (grain - 0.5) * 0.22 + Math.sin(t * 3.1 + grain * TAU) * 0.05;
    out[i] = Math.min(1, Math.max(0, v));
  }
  return out;
}

/** How much of the swirl still covers a texel, `p` of the way (0 to 1) from
    shut to open. `r` is how far the texel is from the middle of what the
    screen shows, 1 in its corners. */
export function hula(p: number, r: number, grain: number): number {
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  const front = p * 1.95 - (r * 0.95 + (grain - 0.5) * 0.3);
  return 1 - Math.min(1, Math.max(0, front / 0.62));
}

const now = new Float32Array(DALKAR * RADIR);
/** One picture of it into `out` (RGBA, DALKAR by RADIR): `t` seconds in, `p`
    of the way open, on a screen that shows `sees` of its width and height. */
export function mala(out: Uint8ClampedArray, t: number, p: number, sees: { w: number; h: number }): void {
  flot(t, now);
  for (let y = 0; y < RADIR; y++) for (let x = 0; x < DALKAR; x++) {
    const i = y * DALKAR + x, dx = (x + 0.5) / DALKAR - 0.5, dy = (y + 0.5) / RADIR - 0.5, r = Math.min(1, Math.hypot(dx / sees.w, dy / sees.h) * Math.SQRT2);
    /* brighter at its heart, as the light behind it is */
    const v = Math.min(0.999, now[i] * (1.16 - r * 0.36)) * (LITIR.length - 1), n = Math.floor(v), f = Math.round((v - n) * 3) / 3;
    const a = LITIR[n], b = LITIR[Math.min(n + 1, LITIR.length - 1)];
    out[i * 4] = a[0] + (b[0] - a[0]) * f; out[i * 4 + 1] = a[1] + (b[1] - a[1]) * f; out[i * 4 + 2] = a[2] + (b[2] - a[2]) * f;
    out[i * 4 + 3] = Math.round(hula(p, r, LEGA[i].grain) * 255);
  }
}

/** What the swirl is told: how much of it the screen shows, and to open or shut, and in how long. */
export type IduOrd = { sees: { w: number; h: number } } | { open: boolean; ms: number };
export interface Ida { say: (o: IduOrd) => void; stop: () => void }

type Pensill = { createImageData: (w: number, h: number) => ImageData; putImageData: (d: ImageData, x: number, y: number) => void };
/** Keeps a canvas flowing until it is stopped, on whichever thread it is called; `done` is told when it has come to be open or shut. */
export function rennsli(ctx: Pensill, frame: (cb: (t: number) => void) => number, unframe: (id: number) => void, done: (open: boolean) => void): Ida {
  const picture = ctx.createImageData(DALKAR, RADIR);
  let sees = { w: 1, h: 1 }, p = 0, going: { from: number; to: number; t0: number | null; ms: number } | null = null, began: number | null = null;
  const step = (now: number) => {
    began ??= now;
    let told: boolean | null = null;
    if (going) {
      going.t0 ??= now;
      const q = Math.min(1, (now - going.t0) / Math.max(1, going.ms));
      p = going.from + (going.to - going.from) * q;
      if (q === 1) { told = going.to === 1; going = null; }
    }
    mala(picture.data, (now - began) / 1000, p, sees);
    ctx.putImageData(picture, 0, 0);
    /* nothing of it is seen once it is open, so it rests until it is to shut */
    id = p === 1 && !going ? 0 : frame(step);
    if (told !== null) done(told);
  };
  let id = frame(step);
  return {
    say: o => {
      if ('sees' in o) { sees = o.sees; return; }
      const to = o.open ? 1 : 0;
      going = { from: p, to, t0: null, ms: o.ms * Math.abs(to - p) };
      if (!id) id = frame(step);
    },
    stop: () => unframe(id),
  };
}
