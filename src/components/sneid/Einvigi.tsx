'use client';

import '@/app/herbergi.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '@/effects/ambience';
import { useCrewSession } from '@/components/badlands/hooks';
import Herbergi from './Herbergi';
import Mynd from './Mynd';

/* One game is three draws. Each draw: a random hold, then the target.
   A press during the hold is a foul and that draw is lost. */
const ROUNDS = 3;
const NEXT_MS = 1600;
const BEST_KEY = 'jod-qd-best';

type Phase = 'idle' | 'hold' | 'draw' | 'result' | 'done';
type Shot = number | null;

export function rankOf(ms: number): string {
  if (ms < 200) return 'Sýslumaður';
  if (ms < 300) return 'Aðstoðarsýslumaður';
  if (ms < 450) return 'Kúreki';
  return 'Nýliði';
}

/** Einvígi, on the range deep in the block: wait for the target, then loose.
    A signed in member's best goes to the wanted board as Fógetinn's charge. */
export default function Einvigi({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [shots, setShots] = useState<Shot[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 45 });
  const [posted, setPosted] = useState<string>('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lit = useRef(0);
  const { me } = useCrewSession();

  useEffect(() => { try { const v = Number(localStorage.getItem(BEST_KEY)); if (v > 0) setBest(v); } catch { /* none kept */ } }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const round = useCallback(() => {
    setPhase('hold');
    timer.current = setTimeout(() => {
      setSpot({ x: 18 + Math.random() * 64, y: 46 + Math.random() * 34 });
      setPhase('draw');
      /* counted from the frame the target is on */
      requestAnimationFrame(() => { lit.current = performance.now(); });
    }, 1600 + Math.random() * 2400);
  }, []);
  const begin = useCallback(() => { setShots([]); setPosted(''); round(); }, [round]);
  const end = useCallback((shot: Shot) => {
    playSound(shot === null ? 'thud' : 'ding');
    const all = [...shots, shot];
    setShots(all);
    setPhase('result');
    if (shot !== null && (best === null || shot < best)) { setBest(shot); try { localStorage.setItem(BEST_KEY, String(shot)); } catch { /* this visit only */ } }
    timer.current = setTimeout(() => {
      if (all.length < ROUNDS) { round(); return; }
      setPhase('done');
      const hits = all.filter((s): s is number => s !== null);
      if (!hits.length || !me) return;
      fetch('/api/duel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ms: Math.min(...hits) }), signal: AbortSignal.timeout(15_000) })
        .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: { bestDrawMs: number; improved: boolean }) => setPosted(d.improved ? 'Nýr besti tími þinn er kominn á spjaldið.' : `Besti tími þinn á spjaldinu er ${d.bestDrawMs} ms.`))
        .catch(() => setPosted('Náði ekki að skrá tímann á spjaldið.'));
    }, NEXT_MS);
  }, [shots, best, me, round]);
  const press = useCallback(() => {
    if (phase === 'idle' || phase === 'done') begin();
    else if (phase === 'hold') { clearTimeout(timer.current); end(null); }
    else if (phase === 'draw' && lit.current) { const ms = Math.round(performance.now() - lit.current); lit.current = 0; end(ms); }
  }, [phase, begin, end]);

  const last = shots[shots.length - 1];
  const hits = shots.filter((s): s is number => s !== null);
  const top = hits.length ? Math.min(...hits) : null;
  const call = phase === 'idle' ? ['Þrjú skot', 'Skjóttu um leið og skotmarkið birtist. Ýttu til að byrja.']
    : phase === 'hold' ? ['Bíddu…', 'ekki strax']
    : phase === 'draw' ? ['Skjóttu!', '']
    : phase === 'result' ? (last === null ? ['Of snemma', 'þetta skot telst ekki'] : [`${last} ms`, rankOf(last)])
    : top !== null ? [`${top} ms`, `${rankOf(top)}. Ýttu til að reyna aftur.`] : ['Allt ógilt', 'Rólega á gikknum! Ýttu til að reyna aftur.'];
  return (
    <Herbergi id="einvigi" onClose={onClose}>
      <div className={`sn-einvigi is-${phase}${phase === 'result' ? (last === null ? ' is-ogilt' : ' is-hitt') : ''}`}>
        <button type="button" className="sn-einvigi__vollur" aria-label={phase === 'idle' || phase === 'done' ? 'Byrja einvígi' : 'Skjóta'}
          onPointerDown={e => { if (e.button === 0) press(); }}
          /* a held key is one press: its repeats would loose before the target and foul the draw */
          onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }}>
          <span className="sn-einvigi__kall" aria-hidden="true"><b>{call[0]}</b><span>{call[1]}</span></span>
          {(phase === 'draw' || (phase === 'result' && last !== null)) && <span className="sn-skotmark" style={{ left: `${spot.x}%`, top: `${spot.y}%` }} aria-hidden="true" />}
          {/* the target hangs in the middle until the game is on */}
          {phase === 'idle' && <span className="sn-skotmark" style={{ left: '50%', top: '64%' }} aria-hidden="true" />}
        </button>
        <p className="sn-falid" role="status">{call.join('. ')}</p>
        <div className="sn-einvigi__stig">
          {Array.from({ length: ROUNDS }, (_, i) => <span key={i} className={`sn-holf${shots[i] === null ? ' is-ogilt' : ''}`}>{shots[i] === undefined ? <Mynd n={34} /> : shots[i] === null ? '✕' : shots[i]}</span>)}
          {best !== null && <span className="sn-einvigi__best">Best: {best} ms</span>}
        </div>
        {posted && <p className="sn-einvigi__skrad" role="status">{posted}</p>}
      </div>
    </Herbergi>
  );
}
