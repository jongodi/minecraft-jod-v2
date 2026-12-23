'use client';

import { useEffect, useRef } from 'react';

/* The weather over the world: snow in the darkest weeks, and rockets on
   gamlárskvöld and when everyone who said they would come has (season.ts,
   signal.ts). One canvas at a third of the screen's size, stretched with its
   pixels showing, moved on the game's own tick, twenty steps a second, and
   still while the tab is out of sight. Not drawn at all under reduced
   motion, and not fetched when there is neither (Sneid.tsx). */

const TICK_MS = 50;
const CELL = 3;
const FLAKES = 1 / 2600;      // to each of the canvas's own pixels
const BURST_MS = 1200;
const COLOURS = ['#ffd84d', '#ff5a4d', '#8ff07a', '#8fd0ff', '#ffffff'];

interface Flake { x: number; y: number; v: number; d: number; s: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; c: string }

export default function Vedur({ snow, fireworks }: { snow: boolean; fireworks: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let flakes: Flake[] = [], sparks: Spark[] = [];
    let t = 0, since = 0, timer = 0;
    const size = () => {
      canvas.width = Math.ceil(canvas.clientWidth / CELL); canvas.height = Math.ceil(canvas.clientHeight / CELL);
      flakes = snow ? Array.from({ length: Math.round(canvas.width * canvas.height * FLAKES) }, () => {
        const near = Math.random();
        return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, v: 0.35 + near * 0.75, d: Math.random() * 6.3, s: near > 0.72 ? 2 : 1 };
      }) : [];
    };
    const step = () => {
      t++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v; f.x += Math.sin(t / 22 + f.d) * 0.22;
        if (f.y > canvas.height) { f.y = -2; f.x = Math.random() * canvas.width; }
        ctx.globalAlpha = f.s === 2 ? 0.9 : 0.6;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      }
      if (fireworks && (since += TICK_MS) >= BURST_MS) {
        since = 0;
        const x = canvas.width * (0.15 + Math.random() * 0.7), y = canvas.height * (0.12 + Math.random() * 0.25), c = COLOURS[Math.floor(Math.random() * COLOURS.length)];
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, v = 1.6 + Math.random() * 0.8; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 26, c }); }
      }
      sparks = sparks.filter(s => s.life-- > 0);
      for (const s of sparks) {
        s.x += s.vx; s.y += s.vy; s.vx *= 0.94; s.vy = s.vy * 0.94 + 0.05;
        ctx.globalAlpha = Math.min(1, s.life / 12); ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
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
