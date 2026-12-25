/* The game's own firework rockets, a tick at a time: one goes up from the
   town with sparks behind it, bursts into a ball, a large one or a star, and
   its sparks slow, fall, change colour and at last blink out. Counted in the
   pixels of a small canvas (Vedur.tsx); nothing here draws. */

export interface Neisti { x: number; y: number; vx: number; vy: number; life: number; of: number; a: string; b: string; blink: boolean }
export interface Rakett { x: number; y: number; vx: number; vy: number; fuse: number }
export interface Leiftur { x: number; y: number; r: number; life: number; c: string }
export interface Himinn { rakettur: Rakett[]; neistar: Neisti[]; leiftur: Leiftur[]; next: number }

/* what a star is dyed with, and what it fades to */
const LITIR: readonly (readonly [string, string])[] = [
  ['#ffd84d', '#ff7a1c'], ['#ff5a4d', '#ffd84d'], ['#8ff07a', '#2fd0c0'], ['#8fd0ff', '#5b6cf0'], ['#f79cff', '#8a4dff'], ['#fff6dc', '#ffcf6a'],
];
const GERDIR = ['kula', 'stor', 'stjarna', 'kula', 'stor'] as const;
const FALL = 0.028, MOST = 1100;

export const tomur = (): Himinn => ({ rakettur: [], neistar: [], leiftur: [], next: 6 });

/** One rocket's stars, from where it burst. `size` is how far they reach. */
export function springa(x: number, y: number, size: number, rnd: () => number = Math.random): Neisti[] {
  const gerd = GERDIR[Math.floor(rnd() * GERDIR.length)], [a, b] = LITIR[Math.floor(rnd() * LITIR.length)], blink = rnd() < 0.4;
  /* a larger burst has more stars in it, or it would be thin on a wide screen */
  const many = Math.round((gerd === 'stor' ? 110 : 66) * Math.max(1, size / 34)), reach = size * (gerd === 'stor' ? 1 : 0.66), out: Neisti[] = [];
  const turn = rnd() * 6.283;
  for (let i = 0; i < many; i++) {
    let dx: number, dy: number;
    if (gerd === 'stjarna') {
      /* along the ten edges of a five-pointed star, two sparks wide */
      const t = (i / many) * 10, k = Math.floor(t), f = t - k, at = (j: number) => { const r = j % 2 ? 0.42 : 1, w = turn + (j * Math.PI) / 5; return [Math.cos(w) * r, Math.sin(w) * r]; };
      const p = at(k), q = at(k + 1);
      dx = p[0] + (q[0] - p[0]) * f; dy = p[1] + (q[1] - p[1]) * f;
    } else {
      /* out of a ball as it is seen from the side: most of them near its edge */
      const up = rnd() * 2 - 1, w = rnd() * 6.283, r = Math.sqrt(1 - up * up);
      dx = Math.cos(w) * r; dy = up;
    }
    const v = reach * 0.075 * (0.92 + rnd() * 0.16), of = 30 + Math.floor(rnd() * 16);
    out.push({ x, y, vx: dx * v, vy: dy * v, life: of, of, a, b, blink });
  }
  return out;
}

/** One tick of the sky, over a canvas `w` by `h`. */
export function tikk(s: Himinn, w: number, h: number, rnd: () => number = Math.random): void {
  if (--s.next <= 0) {
    /* now and then two go up together */
    for (let i = rnd() < 0.3 ? 2 : 1; i > 0; i--) s.rakettur.push({ x: w * (0.16 + rnd() * 0.68), y: h * (0.5 + rnd() * 0.12), vx: (rnd() - 0.5) * 0.7, vy: -h * (0.0135 + rnd() * 0.004), fuse: 20 + Math.floor(rnd() * 9) });
    s.next = Math.round((13 + rnd() * 16) / Math.min(1.7, Math.max(1, w / 280)));
  }
  const size = Math.min(64, Math.max(26, Math.min(w, h) * 0.24));
  s.rakettur = s.rakettur.filter(r => {
    r.x += r.vx; r.y += r.vy;
    if (s.neistar.length < MOST) s.neistar.push({ x: r.x, y: r.y + 1, vx: (rnd() - 0.5) * 0.25, vy: 0.3 + rnd() * 0.3, life: 9, of: 9, a: '#fff6dc', b: '#a9661a', blink: false });
    if (--r.fuse > 0) return true;
    if (s.neistar.length < MOST) { const stars = springa(r.x, r.y, size, rnd); s.neistar.push(...stars); s.leiftur.push({ x: r.x, y: r.y, r: size * 0.8, life: 4, c: stars[0].a }); }
    return false;
  });
  s.neistar = s.neistar.filter(n => { n.x += n.vx; n.y += n.vy; n.vx *= 0.925; n.vy = n.vy * 0.925 + FALL; return --n.life > 0; });
  s.leiftur = s.leiftur.filter(l => --l.life > 0);
}

/** Whether a spark is seen on this tick, and in which of its colours. */
export function sest(n: Neisti): { c: string; alpha: number } | null {
  const left = n.life / n.of;
  if (n.blink && left < 0.45 && n.life % 4 < 2) return null;
  return { c: left > 0.55 ? n.a : n.b, alpha: Math.min(1, left * 2.4) };
}
