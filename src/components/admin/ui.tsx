'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useBackCloses, useBackdropClose, useDialogFocus, useScrollLock } from '@/components/badlands/hooks';
import { KLEFI } from './Klefi';

/* The small vocabulary every admin panel is built from. What something lies on
   decides the colour of the words on it (admin.css): the game's grey window,
   its black field, a board of spruce or paper. */

/** A window as the game opens one over a chest or a table: what is worked on
    lies in it. The room's own name is on the beam, so a window needs a title
    only where there is more than one. */
export function Panel({ title, sub, tools, className, children }: { title?: string; sub?: ReactNode; tools?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`a-gluggi${className ? ` ${className}` : ''}`}>
      {(title || sub || tools) && (
        <div className="a-gluggi__haus">
          <div>
            {title && <h3 className="a-gluggi__heiti">{title}</h3>}
            {sub && <p className="a-gluggi__um">{sub}</p>}
          </div>
          {tools && <div className="a-inline">{tools}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** The one kind of button there is, the site's own stone one. */
export function Button({ icon, on, className, type = 'button', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: boolean; on?: boolean }) {
  const cls = ['a-btn', icon ? 'a-btn--icon' : '', className ?? ''].filter(Boolean).join(' ');
  /* a button that is on or off says so, not only in its colour (the gallery's filters, the map's tools) */
  return <button type={type} className={cls} aria-pressed={on} {...rest} />;
}

export function Field({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) {
  return (
    <label className="a-field">
      <span className="a-label">{label}</span>
      {children}
      {help && <span className="a-help">{help}</span>}
    </label>
  );
}

/** `name` is what the switch does, where its label says only how it stands. */
export function Toggle({ checked, onChange, label, name, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; name?: string; disabled?: boolean }) {
  return (
    <label className="a-toggle">
      <input type="checkbox" checked={checked} disabled={disabled} aria-label={name} onChange={e => onChange(e.target.checked)} />
      <span className="a-toggle__box" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

export type StadaTonn = 'online' | 'offline' | 'busy';
/** How something stands: a square of its colour, and the word for it. */
export function Stada({ tone, children }: { tone: StadaTonn; children: ReactNode }) { return <span className={`a-stada a-stada--${tone}`}>{children}</span>; }

/** What is known of a thing, a line to each: what it is on the left, how it stands on the right. */
export function Tolur({ rows }: { rows: readonly (readonly [string, ReactNode] | null | false | undefined)[] }) {
  return <dl className="a-tolur">{rows.map(r => r && <div key={r[0]}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl>;
}

/** What was run last, newest first, with the way to its log. */
export function Keyrslur({ label, runs }: { label: string; runs: readonly { id: number; tone: StadaTonn; state: string; text: ReactNode; url: string }[] }) {
  if (runs.length === 0) return null;
  return (
    <ul className="a-keyrslur" aria-label={label}>
      {runs.map(r => <li key={r.id}><Stada tone={r.tone}>{r.state}</Stada><span>{r.text}</span><a href={r.url} target="_blank" rel="noreferrer">GitHub</a></li>)}
    </ul>
  );
}

/** A status line. Messages starting with a check mark read as success, with a cross as failure. */
export function Notice({ text, tone }: { text: string; tone?: 'ok' | 'err' | 'warn' }) {
  /* mounted empty and filled, never mounted holding its words: a live region
     put on the page already holding them is not read out */
  const t = text ? tone ?? (text.startsWith('✓') ? 'ok' : text.startsWith('✗') ? 'err' : undefined) : undefined;
  return <p className={`a-notice${t ? ` a-notice--${t}` : ''}`} role="status" aria-live="polite">{text}</p>;
}

export function Modal({ title, onClose, width, children, foot }: { title: string; onClose: () => void; width?: string; children: ReactNode; foot?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const backdrop = useBackdropClose(onClose);
  useScrollLock();
  useDialogFocus(box);
  /* Back closes the dialog, as it does the site's own: it used to move the
     tabs instead, and a dialog left open on the hidden map kept the page
     from scrolling and Tab from going anywhere */
  useBackCloses(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  /* over the room and the bar both, so it is put beside them and not in the room it was opened from */
  return createPortal(
    <div className="a-modal" {...backdrop} role="dialog" aria-modal="true" aria-label={title}>
      <div ref={box} tabIndex={-1} className="a-modal__box a-blad" style={width ? ({ '--w': width } as React.CSSProperties) : undefined}>
        <div className="a-modal__head">
          <h3 className="a-modal__title">{title}</h3>
          <Button onClick={onClose}>Loka</Button>
        </div>
        {children}
        {foot && <div className="a-modal__foot">{foot}</div>}
      </div>
    </div>,
    document.getElementById(KLEFI) ?? document.body,
  );
}

export function Kbd({ children }: { children: ReactNode }) { return <kbd className="a-kbd">{children}</kbd>; }

/** Fetch JSON and turn any failure into an Icelandic message. */
export async function api<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, { cache: 'no-store', ...init, headers: { ...(init?.body && typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(init?.headers ?? {}) } });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error
      ?? (res.status === 401 ? 'Innskráningin er útrunnin. Skráðu þig inn aftur.' : res.status === 413 ? 'Skráin er of stór fyrir þjóninn.' : `Villa ${res.status}`);
    throw new Error(msg);
  }
  return data as T;
}
export const errText = (e: unknown, fallback = 'Villa í nettengingu') => `✗ ${e instanceof Error && e.message ? e.message : fallback}`;
