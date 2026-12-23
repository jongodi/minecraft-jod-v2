'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { photoProps } from '@/components/badlands/photo';
import { KORT_STORT, onKort } from './hlutir';

/* The picture fills the screen by its height on a phone held upright, about
   twice the screen's width: there is world to either side to look at. It is
   asked for a little narrower than it is drawn, since a screenshot this
   large under a hand and a hotbar does not show the difference and half the
   bytes do. */
const SIZES = '(max-aspect-ratio: 3/4) 125vw, 100vw';
export const heimsmynd = (src: string) => photoProps(src, SIZES);

export type Utsyni =
  | { key: string; src: string }
  /** no picture of the place: the world from above, over the place itself */
  | { key: string; over: { x: number; z: number } };

function Lag({ view, first, onShown }: { view: Utsyni; first: boolean; onShown: () => void }) {
  const [ready, setReady] = useState(first);
  const img = useRef<HTMLImageElement>(null);
  /* a picture already in the browser's cache can be done before React listens */
  useEffect(() => { if ('over' in view || img.current?.complete) setReady(true); }, [view]);
  const cls = `h-lag${ready ? ' is-in' : ''}${first ? ' is-first' : ''}`;
  const done = (e: React.SyntheticEvent) => { if (e.target === e.currentTarget) onShown(); };
  if ('over' in view) {
    const at = onKort(view.over);
    return <div className={`${cls} h-lag--ofan`} onAnimationEnd={done} style={{ backgroundImage: `url(${KORT_STORT.src})`, backgroundPosition: `${at.left * 100}% ${at.top * 100}%` }} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} {...heimsmynd(view.src)} alt="" className={cls} draggable={false} decoding={first ? 'sync' : 'async'}
      fetchPriority={first ? 'high' : 'auto'} onLoad={() => setReady(true)} onError={() => setReady(true)} onAnimationEnd={done} />
  );
}

/** The world the visitor stands in. Going to another place lays its picture
    over the last once it has come, and takes the last away after. */
function Sjon({ view }: { view: Utsyni }) {
  const [layers, setLayers] = useState<Utsyni[]>([view]);
  const [first] = useState(view.key);
  const top = layers[layers.length - 1];
  if (top.key !== view.key) setLayers([...layers.filter(l => l.key !== view.key).slice(-1), view]);
  return (
    <div className="h-heimur" aria-hidden="true">
      {layers.map(l => (
        <Lag key={l.key} view={l} first={l.key === first} onShown={() => setLayers(ls => (ls[ls.length - 1].key === l.key ? [l] : ls))} />
      ))}
    </div>
  );
}
export default memo(Sjon);
