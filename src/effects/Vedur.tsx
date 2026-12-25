'use client';

import { useEffect, useRef } from 'react';
import { sest, tikk, tomur } from './flugeldar';

/* The weather over the world: snow in the darkest weeks, and rockets on
   gamlárskvöld and when everyone who said they would come has (season.ts,
   signal.ts). One canvas at a third of the screen's size, stretched with its
   pixels showing, moved on the game's own tick, twenty steps a second, and
   still while the tab is out of sight. Not drawn at all under reduced
   motion, and not fetched when there is neither (Sneid.tsx). */

const TICK_MS = 50;
const CELL = 3;
const FLAKES = 1 / 850;      // to each of the canvas's own pixels

/* three depths of it: how fast it falls, how far it is blown, how bright and how large it is */
const DYPI = [
  { v: 0.3, s: 1, alpha: 0.42, blown: 0.1 },
  { v: 0.55, s: 1, alpha: 0.8, blown: 0.2 },
  { v: 0.95, s: 2, alpha: 0.95, blown: 0.34 },
] as const;
/* half of it far off, and only one flake in seven close by */
const dypi = (r: number) => DYPI[r < 0.5 ? 0 : r < 0.86 ? 1 : 2];

interface Flake { x: number; y: number; d: number; at: (typeof DYPI)[number] }

export default function Vedur({ snow, fireworks }: { snow: boolean; fireworks: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let flakes: Flake[] = [], t = 0, timer = 0;
    const sky = tomur();
    const size = () => {
      canvas.width = Math.ceil(canvas.clientWidth / CELL); canvas.height = Math.ceil(canvas.clientHeight / CELL);
      flakes = snow ? Array.from({ length: Math.round(canvas.width * canvas.height * FLAKES) }, () => ({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, d: Math.random() * 6.3, at: dypi(Math.random()) }))
        .sort((a, b) => a.at.v - b.at.v) : [];
    };
    const step = () => {
      t++;
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (fireworks) {
        tikk(sky, w, h);
        for (const l of sky.leiftur) {
          const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
          g.addColorStop(0, l.c); g.addColorStop(1, `${l.c}00`);
          ctx.globalAlpha = l.life * 0.09; ctx.fillStyle = g; ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
        }
        for (const n of sky.neistar) {
          const seen = sest(n);
          if (!seen) continue;
          ctx.fillStyle = seen.c;
          /* the way it came, fainter behind it */
          ctx.globalAlpha = seen.alpha * 0.4; ctx.fillRect(Math.round(n.x - n.vx * 1.6), Math.round(n.y - n.vy * 1.6), 1, 1);
          const s = n.of > 12 && n.life / n.of > 0.25 ? 2 : 1;
          ctx.globalAlpha = seen.alpha; ctx.fillRect(Math.round(n.x), Math.round(n.y), s, s);
        }
      }
      ctx.fillStyle = '#fff';
      /* the wind comes and goes, slowly, and takes the near ones furthest */
      const wind = Math.sin(t / 190) + Math.sin(t / 71) * 0.4;
      for (const f of flakes) {
        f.y += f.at.v; f.x += Math.sin(t / 22 + f.d) * 0.16 + wind * f.at.blown;
        if (f.y > h) { f.y = -2; f.x = Math.random() * w; }
        if (f.x < -2) f.x = w; else if (f.x > w) f.x = -2;
        ctx.globalAlpha = f.at.alpha;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.at.s, f.at.s);
      }
    };
    const run = () => { clearInterval(timer); if (!document.hidden) timer = window.setInterval(step, TICK_MS); };
    size(); run();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    document.addEventListener('visibilitychange', run);
    return () => { clearInterval(timer); ro.disconnect(); document.removeEventListener('visibilitychange', run); };
  }, [snow, fireworks]);
  return <canvas ref={ref} className="sn-vedur" aria-hidden="true" />;
}
