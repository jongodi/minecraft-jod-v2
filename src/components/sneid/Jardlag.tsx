import type { ComponentType } from 'react';
import Mynd from './Mynd';
import { RUM, type RumId } from './rum';

interface Props {
  /** the room the visitor is in */
  here: RumId;
  /** unread notes on the board */
  news: number;
  /** on the front page a room is stepped into; on the other pages these are links */
  onGo?: (id: RumId) => void;
  onUp?: () => void;
  onNear?: (id: RumId) => void;
  href?: (id: RumId) => string;
  link?: ComponentType<{ href: string; className?: string; 'aria-current'?: 'page'; 'aria-label'?: string; prefetch?: boolean; children?: React.ReactNode }>;
}

/** The way about underground: a strip of the ground itself, the grass that
    leads up to the world and the rooms in the order they lie in the block. */
export default function Jardlag({ here, news, onGo, onUp, onNear, href, link: A }: Props) {
  const inner = (icon: React.ReactNode, name: string, n = 0) => <>{icon}<span>{name}</span>{n > 0 && <em aria-hidden="true">{n > 99 ? '99' : n}</em>}</>;
  const label = (name: string, n: number) => (n > 0 ? `${name}, ${n} ólesið` : name);
  return (
    <nav className="sn-jardlag" aria-label="Herbergin">
      {A && href ? <A href="/" className="sn-jardlag__upp" aria-label="Upp í heiminn">{inner(<i className="sn-stigi" aria-hidden="true" />, 'Upp')}</A>
        : <button type="button" className="sn-jardlag__upp" aria-label="Upp í heiminn" onClick={onUp}>{inner(<i className="sn-stigi" aria-hidden="true" />, 'Upp')}</button>}
      {RUM.map(r => {
        const n = r.id === 'taflan' ? news : 0, icon = <Mynd n={r.icon} />;
        return A && href
          ? <A key={r.id} href={href(r.id)} prefetch={false} aria-current={r.id === here ? 'page' : undefined} aria-label={label(r.name, n)}>{inner(icon, r.name, n)}</A>
          : <button key={r.id} type="button" aria-current={r.id === here || undefined} aria-label={label(r.name, n)} onClick={() => onGo?.(r.id)} onPointerEnter={() => onNear?.(r.id)}>{inner(icon, r.name, n)}</button>;
      })}
    </nav>
  );
}
