/* The way through the portal. The page's view closes in on the portal in the
   block's west face until its opening is the whole screen, and the swirl in
   the opening (ida.ts) goes with it: it lies in the frame as the camera sees
   the frame, on a slant, and has turned square to the eye when it is come up
   to. The way out is the same way back. All of it is a run of pictures
   reckoned beforehand and handed to the browser at once, so it goes evenly
   though the page's own thread is busy with the map all the while. */
import { himinnAf, synAf, type Rammi, type Syn } from './svif';
import { DALKAR, RADIR } from './ida';

/** How many pictures are reckoned; the browser draws what is between them. */
const STEPS = 44;
/** The way in, and the way out, in milliseconds. */
export const INN_MS = 1050, UT_MS = 950;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (p: number) => { const q = clamp(p, 0, 1); return q * q * (3 - 2 * q); };

/** The portal in the picture of the block, in parts of the picture's width and height. */
export interface Gatt {
  /** the corners of its opening: lower left, lower right, upper right, upper left */
  op: readonly { u: number; v: number }[];
  /** the piece of the picture round it that is drawn sharper: its left, top, width and height */
  naer: { u: number; v: number; w: number; h: number };
}
/** What each moving part does: one entry for each picture, first to last. */
export interface Ferd {
  /** the block, and the sky behind it */
  block: Syn[]; sky: Syn[];
  /** the sharp piece: where its left and top are and how large it is, in parts of the size `naer` lays it out at */
  naer: { x: number; y: number; k: number }[];
  /** the swirl, laid out at `size` from the screen's corner: CSS matrix(a, b, c, d, e, f) */
  ida: [number, number, number, number, number, number][];
  size: { w: number; h: number };
  /** how much of the swirl the screen shows once it is come up to */
  sees: { w: number; h: number };
}

/** How large the swirl is laid out: a block of it is as wide as half the screen or as tall as a third of it, whichever covers. */
export function staerd(r: Pick<Rammi, 'sw' | 'sh'>): { w: number; h: number } {
  const b = Math.max(r.sw / 2, r.sh / 3) * 1.03;
  return { w: b * 2, h: b * 3 };
}

/** The way from a view of the block to where the portal's opening is all there is. */
export function ferd(from: Syn, g: Gatt, r: Rammi, h: { l: number; t: number; r: number; b: number }): Ferd {
  const size = staerd(r), mid = { u: g.op.reduce((n, c) => n + c.u, 0) / 4, v: g.op.reduce((n, c) => n + c.v, 0) / 4 };
  /* the opening's own two directions, in the page's pixels when the block is at home */
  const at = (i: number) => ({ x: g.op[i].u * r.w, y: g.op[i].v * r.h }), [ll, lr, ur, ul] = [0, 1, 2, 3].map(at);
  const along = { x: (lr.x - ll.x + ur.x - ul.x) / 2, y: (lr.y - ll.y + ur.y - ul.y) / 2 }, down = { x: (ll.x - ul.x + lr.x - ur.x) / 2, y: (ll.y - ul.y + lr.y - ur.y) / 2 };
  const kEnd = size.h / Math.hypot(down.x, down.y), start = { x: r.x + from.x + mid.u * r.w * from.k, y: r.y + from.y + mid.v * r.h * from.k };
  const out: Ferd = { block: [], sky: [], naer: [], ida: [], size, sees: { w: r.sw / size.w, h: r.sh / size.h } };
  for (let i = 0; i <= STEPS; i++) {
    const p = i / STEPS;
    /* slow to start, quick in the middle, and still moving as the opening is reached */
    const k = from.k * (kEnd / from.k) ** (smooth(p) * 0.8 + p * p * 0.2), m = smooth(p / 0.66);
    const c = { x: start.x + (r.sw / 2 - start.x) * m, y: start.y + (r.sh / 2 - start.y) * m };
    const s = synAf({ ...mid, k }, c, r);
    out.block.push(s); out.sky.push(himinnAf(s, r, h));
    out.naer.push({ x: r.x + s.x + g.naer.u * r.w * k, y: r.y + s.y + g.naer.v * r.h * k, k });
    /* the opening as it lies in the frame, turning square to the eye */
    const t = smooth((p - 0.42) / 0.5), up = Math.hypot(down.x, down.y) * k;
    const e = { x: along.x * k + ((up * 2) / 3 - along.x * k) * t, y: along.y * k * (1 - t) }, d = { x: down.x * k * (1 - t), y: down.y * k + (up - down.y * k) * t };
    const corner = { x: c.x - (e.x + d.x) / 2, y: c.y - (e.y + d.y) / 2 };
    out.ida.push([e.x / size.w, e.y / size.w, d.x / size.h, d.y / size.h, corner.x, corner.y]);
  }
  return out;
}

/** From which picture on the sharp piece covers the whole screen, so the block behind it need not move any more. */
export function hylur(f: Ferd, piece: { w: number; h: number }, r: Pick<Rammi, 'sw' | 'sh'>): number {
  const i = f.naer.findIndex(n => n.x <= 0 && n.y <= 0 && n.x + piece.w * n.k >= r.sw && n.y + piece.h * n.k >= r.sh);
  return i < 0 ? STEPS : i;
}

const n = (v: number, places = 3) => v.toFixed(places);
export const synCss = (s: { x: number; y: number; k: number }) => `translate3d(${n(s.x, 2)}px, ${n(s.y, 2)}px, 0) scale(${n(s.k, 4)})`;
export const idaCss = (m: Ferd['ida'][number]) => `matrix(${m.map(v => n(v, 5)).join(', ')})`;
/** The run of pictures as the browser takes it, the other way round when it is the way out. */
export const myndir = (css: readonly string[], back: boolean): Keyframe[] => (back ? [...css].reverse() : css).map(transform => ({ transform }));

/** Texels in the swirl's canvas to a pixel of the page, for its size in the stylesheet. */
export const TEXEL = { w: DALKAR, h: RADIR };
