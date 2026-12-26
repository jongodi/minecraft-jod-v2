'use client';

import '@/app/herbergi.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '@/effects/ambience';
import { useCrewSession } from '@/components/badlands/hooks';
import Herbergi from './Herbergi';
import Mynd from './Mynd';
import { hittirSkot, nyStadur, rankOf, visar, type Stadsetning } from './skot';

/* One game is three shots. Each: a random hold, then the target somewhere on
   the range. It has to be hit: a shot beside it is a miss, one before it is a
   foul, and it drops if it is left hanging. Each of those loses the shot. */
const ROUNDS = 3;
const NEXT_MS = 1600;
const HANGS_MS = 3000;
/* kept apart from the times of the older game, where a press anywhere was a hit */
const BEST_KEY = 'jod-einvigi-best';

type Phase = 'idle' | 'hold' | 'draw' | 'result' | 'done';
type Tap = 'foul' | 'miss' | 'late';
type Shot = number | Tap;
const SAID: Record<Tap, [string, string]> = { foul: ['Of snemma', 'skotið er farið'], miss: ['Framhjá', 'miðaðu á skotmarkið'], late: ['Of seint', 'skotmarkið datt'] };
const isHit = (s: Shot | undefined): s is number => typeof s === 'number';

/** Taka mið, the range deep in the block: wait for the target, then hit it.
    A signed in member's best goes up among the hard heads as Beinagrindin's record. */
export default function Einvigi({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [shots, setShots] = useState<Shot[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const [spot, setSpot] = useState<Stadsetning>({ x: 50, y: 64 });
  const [arrow, setArrow] = useState<Stadsetning | null>(null);   // where the last arrow stands
  const [posted, setPosted] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lit = useRef(0);
  const range = useRef<HTMLButtonElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const { me } = useCrewSession();

  useEffect(() => { try { const v = Number(localStorage.getItem(BEST_KEY)); if (v > 0) setBest(v); } catch { /* none kept */ } }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  /* what a shot leads to is told to the timer that is running, so it always knows the shots before it */
  const end = useRef<(shot: Shot) => void>(() => {});
  const round = useCallback(() => {
    setPhase('hold');
    setArrow(null);
    lit.current = 0;
    timer.current = setTimeout(() => {
      setSpot(s => nyStadur(s));
      setPhase('draw');
      /* counted from the frame the target is on */
      requestAnimationFrame(() => { lit.current = performance.now(); });
      timer.current = setTimeout(() => end.current('late'), HANGS_MS);
    }, 1200 + Math.random() * 2400);
  }, []);
  useEffect(() => {
    end.current = shot => {
      clearTimeout(timer.current);
      lit.current = 0;
      playSound(isHit(shot) ? 'ding' : 'thud');
      const all = [...shots, shot];
      setShots(all);
      setPhase('result');
      if (isHit(shot) && (best === null || shot < best)) { setBest(shot); try { localStorage.setItem(BEST_KEY, String(shot)); } catch { /* this visit only */ } }
      timer.current = setTimeout(() => {
        if (all.length < ROUNDS) { round(); return; }
        setPhase('done');
        const hits = all.filter(isHit);
        if (!hits.length || !me) return;
        fetch('/api/duel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ms: Math.min(...hits) }), signal: AbortSignal.timeout(15_000) })
          .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((d: { bestAimMs: number; improved: boolean }) => setPosted(d.improved ? 'Nýr besti tími þinn er kominn á spjaldið.' : `Besti tími þinn á spjaldinu er ${d.bestAimMs} ms.`))
          .catch(() => setPosted('Náði ekki að skrá tímann á spjaldið.'));
      }, NEXT_MS);
    };
  }, [shots, best, me, round]);
  const begin = () => { setShots([]); setPosted(''); round(); };
  /** An arrow loosed: `at` is where it lands, `hit` whether that is on the target. */
  const loose = (at: Stadsetning, hit: boolean) => {
    if (phase === 'hold') { setArrow(at); end.current('foul'); }
    else if (phase === 'draw' && lit.current) { const ms = Math.round(performance.now() - lit.current); setArrow(at); end.current(hit ? ms : 'miss'); }
  };
  const press = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (phase === 'idle' || phase === 'done') { begin(); return; }
    const r = range.current!.getBoundingClientRect(), t = target.current?.getBoundingClientRect();
    loose({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }, !!t && hittirSkot({ x: e.clientX, y: e.clientY }, t, e.pointerType === 'mouse' ? 0 : 8));
  };
  const key = (e: React.KeyboardEvent) => {
    const start = e.key === ' ' || e.key === 'Enter', way = e.key.startsWith('Arrow');
    if (!start && !way) return;
    e.preventDefault();
    /* a held key is one press: its repeats would loose before the target and foul the shot */
    if (e.repeat) return;
    if (phase === 'idle' || phase === 'done') { if (start) begin(); return; }
    const hit = way && visar(e.key, spot);
    loose(hit ? spot : { x: 50 + (e.key === 'ArrowRight' ? 22 : e.key === 'ArrowLeft' ? -22 : 0), y: 58 + (e.key === 'ArrowDown' ? 22 : e.key === 'ArrowUp' ? -16 : 0) }, hit);
  };

  const last = shots[shots.length - 1], hits = shots.filter(isHit);
  const top = hits.length ? Math.min(...hits) : null;
  const call = phase === 'idle' ? ['Þrjú skot', 'Bíddu eftir skotmarkinu og hittu það. Ýttu til að byrja.']
    : phase === 'hold' ? ['Bíddu…', '']
    : phase === 'draw' ? ['Skjóttu!', '']
    : phase === 'result' ? (isHit(last) ? [`${last} ms`, rankOf(last)] : SAID[last ?? 'foul'])
    : top !== null ? [`${top} ms`, `${rankOf(top)}, ${hits.length} af ${ROUNDS} hittu. Ýttu til að reyna aftur.`] : ['Ekkert hitti', 'Ýttu til að reyna aftur.'];
  const hung = phase === 'idle' || phase === 'draw' || (phase === 'result' && last !== 'foul');
  return (
    <Herbergi id="einvigi" onClose={onClose}>
      <div className={`sn-einvigi is-${phase}${phase === 'result' ? (isHit(last) ? ' is-hitt' : ` is-ogilt is-${last}`) : ''}`}>
        <button ref={range} type="button" className="sn-einvigi__vollur" aria-label={phase === 'idle' || phase === 'done' ? 'Byrja að miða' : 'Skotbrautin. Örvalykill í átt að skotmarkinu hittir það.'} onPointerDown={press} onKeyDown={key}>
          <span className="sn-einvigi__kall" aria-hidden="true"><b>{call[0]}</b><span>{call[1]}</span></span>
          {hung && <span ref={target} className="sn-skotmark" style={{ left: `${phase === 'idle' ? 50 : spot.x}%`, top: `${phase === 'idle' ? 64 : spot.y}%` }} aria-hidden="true" />}
          {phase === 'result' && arrow && <span className="sn-or" style={{ left: `${arrow.x}%`, top: `${arrow.y}%` }} aria-hidden="true" />}
        </button>
        <p className="sn-falid" role="status">{phase === 'draw' ? `Skotmarkið er ${spot.x < 44 ? 'til vinstri' : spot.x > 56 ? 'til hægri' : spot.y < 52 ? 'uppi' : 'niðri'}` : call.filter(Boolean).join('. ')}</p>
        <div className="sn-einvigi__stig">
          {Array.from({ length: ROUNDS }, (_, i) => <span key={i} className={`sn-holf${shots[i] !== undefined && !isHit(shots[i]) ? ' is-ogilt' : ''}`}>{shots[i] === undefined ? <Mynd n={34} /> : isHit(shots[i]) ? shots[i] : '✕'}</span>)}
          {best !== null && <span className="sn-einvigi__best">Best: {best} ms</span>}
        </div>
        {posted && <p className="sn-einvigi__skrad" role="status">{posted}</p>}
      </div>
    </Herbergi>
  );
}
