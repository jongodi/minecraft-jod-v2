'use client';

import { useEffect, useRef } from 'react';
import type { HraunGogn, Ljos } from '@/components/sneid/rum';
import { Hrauntjorn, lagtA, litaspjald } from './hraun';

/* The lava on the block's west face, alive: a small canvas laid on the face
   as the camera sees it, and shown only where the picture has lava. The
   picture under it has its own, still, so nothing is missing before this has
   come or where it does not run: under reduced motion, while a room is open,
   when the block's face is off the screen or the tab out of sight. */

const STEP_MS = 85;          // so much lava moves slowly
const WARM = 130;            // steps before it looks like lava, and how many of them at a time
const WARM_AT_ONCE = 5;
const FALL = 0.55;           // how many points it runs down a fall at each step

export interface HraunProps {
  gogn: HraunGogn;
  /** the picture of where it is seen */
  grima: string;
  /** how many units wide the block's picture is */
  breidd: number;
  weight: Record<Ljos, number>;
}
export default function Hraun({ gogn, grima, breidd, weight }: HraunProps) {
  const ref = useRef<HTMLCanvasElement>(null), shade = useRef<Uint32Array>(undefined);
  const { solsetur, nott } = weight;
  useEffect(() => { shade.current = litaspjald(gogn.litir, [solsetur, nott]); }, [gogn, solsetur, nott]);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;
    const { w, h, foss } = gogn, pool = new Hrauntjorn(w, h), image = ctx.createImageData(w, h), out = new Uint32Array(image.data.buffer);
    const at = (v: number) => (v >= 0.5 ? 255 : (v * 510) | 0);
    const paint = (run: number) => {
      const s = shade.current!, { heat } = pool;
      for (let i = 0; i < out.length; i++) out[i] = s[at(heat[i])];
      const down = Math.floor(run) % h;
      for (const [x0, x1, y0, y1] of foss) for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) out[y * w + x] = s[at(heat[((y - down + h) % h) * w + x])];
      ctx.putImageData(image, 0, 0);
    };
    let raf = 0, last = 0, steps = 0, run = 0, seen = true;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (steps < WARM) {
        for (let i = 0; i < WARM_AT_ONCE; i++, steps++) pool.step();
        if (steps >= WARM) { paint(0); canvas.classList.add('is-in'); }
        return;
      }
      if (t - last < STEP_MS) return;
      last = t;
      pool.step(); run += FALL; paint(run);
    };
    const go = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else { cancelAnimationFrame(raf); raf = 0; } });
    eye.observe(canvas.parentElement!);
    /* the face's corners are in the picture's units, and how large one of them is follows the screen */
    const plane = canvas.closest<HTMLElement>('[data-svif="mynd"]')!, lie = `${lagtA(w, h, gogn.q.map((v, i) => v - gogn.m[i % 2]))}`;
    const lay = new ResizeObserver(() => { canvas.style.transform = `scale(${plane.offsetWidth / breidd}) ${lie}`; });
    lay.observe(plane);
    return () => { cancelAnimationFrame(raf); eye.disconnect(); lay.disconnect(); };
  }, [gogn, breidd]);
  const [u, v, w, h] = gogn.m;
  return (
    <div className="sn-hraun" aria-hidden="true" style={{ '--u': u, '--v': v, '--w': w, '--h': h, maskImage: `url(${grima})`, WebkitMaskImage: `url(${grima})` } as React.CSSProperties}>
      <canvas ref={ref} width={gogn.w} height={gogn.h} />
    </div>
  );
}
