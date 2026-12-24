import { useRef, useEffect, useCallback, memo } from 'react';
import geo from './himinn.json';
import type { Ljos } from './rum';

/** How the sky is cut: for a phone held upright, a screen near square, the common wide ones, and two for the widest. */
export type Skurdur = 'm' | 'k' | 'b' | 'x' | 'y';
export const SKURDIR: Record<Skurdur, { x: number; y: number; w: number; h: number; widths: number[]; fall: number }> = geo;
/** Which screen gets which, asked in this order; what is left gets `b`. The stylesheet asks the same (sneid.css, .sn-haf). */
export const FYRIR: readonly (readonly [Exclude<Skurdur, 'b'>, string])[] = [
  ['m', '(max-aspect-ratio: 4/5)'], ['k', '(max-aspect-ratio: 5/4)'], ['y', '(min-aspect-ratio: 49/20)'], ['x', '(min-aspect-ratio: 37/20)'],
];
const url = (s: Skurdur, l: Ljos, w: number, type: 'avif' | 'webp') => `/sneid/himinn-${s}-${l}-${w}.${type}?v=${geo.v}`;
const set = (s: Skurdur, l: Ljos) => SKURDIR[s].widths.map(w => `${url(s, l, w, 'avif')} ${w}w`).join(', ');

/* As wide as --e draws it (sneid.css), and a little over, since the sky is
   never to be drawn larger than it is. Close up it has come nearer, so it asks for more. */
const OVER = 1.03, NEAR = 1.3;
const sizes = (s: Skurdur, near: boolean) => {
  const n = SKURDIR[s].w * OVER * (near ? NEAR : 1), of = (blocks: number) => ((n * 100) / blocks).toFixed(1);
  return s === 'm' ? `min(${of(236)}vw, calc(${of(238)}vh - ${Math.round((n * 252) / 238)}px))` : `min(${of(484)}vw, ${of(388)}vh)`;
};

/** The sky the block hangs in, in one light. */
function Himinn({ light, first, near, onLoad }: { light: Ljos; first: boolean; /** close up, and still */ near: boolean; onLoad: () => void }) {
  const img = useRef<HTMLImageElement>(null), done = useRef(false);
  /* one that came from the cache is there before React listens */
  const look = useCallback(() => {
    if (done.current || !img.current?.complete || !img.current.naturalWidth) return;
    done.current = true; onLoad();
  }, [onLoad]);
  useEffect(look, [look]);
  return (
    <picture className="sn-haf">
      {FYRIR.map(([s, media]) => <source key={s} type="image/avif" media={media} srcSet={set(s, light)} sizes={sizes(s, near)} />)}
      <source type="image/avif" srcSet={set('b', light)} sizes={sizes('b', near)} />
      <source media={FYRIR[0][1]} srcSet={url('m', light, SKURDIR.m.fall, 'webp')} />
      <img ref={img} src={url('b', light, SKURDIR.b.fall, 'webp')} alt="" draggable={false} decoding="async" fetchPriority={first ? 'high' : 'low'} onLoad={look} />
    </picture>
  );
}
export default memo(Himinn);
