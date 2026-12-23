'use client';

import '@/app/herbergi.css';

import { useEffect, useMemo, useState } from 'react';
import { DATAPACKS } from '@/data/datapacks';
import type { PublicPack } from '@/lib/datapacks-store';
import PixelGlyph from '@/components/badlands/PixelGlyph';
import { glyphFor } from '@/components/badlands/packGlyphs';
import Herbergi from './Herbergi';

/* shown until /api/datapacks answers, and if it never does */
const SEED: PublicPack[] = DATAPACKS.map((p, i) => ({ id: p.id, name: p.name, description: p.description, category: p.category, currentVersion: p.currentVersion, gameVersion: p.gameVersion, hidden: false, glyph: null, order: i + 1, isCustom: false }));

const KIND: Record<string, string> = { BUILD: 'Byggingar', COMBAT: 'Bardagar', QOL: 'Þægindi', SOCIAL: 'Samspil', STRUCTURE: 'Mannvirki', SURVIVAL: 'Lífsbarátta' };

/** Á hillunni: the datapacks the server runs, one kind to a shelf. Point at
    one, or tap it, and the game's own tooltip says what it does. */
export default function Hillan({ version, onClose }: { version: string | null; onClose: () => void }) {
  const [packs, setPacks] = useState<PublicPack[]>(SEED);
  const [picked, setPicked] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  useEffect(() => {
    fetch('/api/datapacks', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => (r.ok ? r.json() : null))
      .then((l: PublicPack[] | null) => { if (Array.isArray(l) && l.length) setPacks(l); })
      .catch(() => { /* the site's own list stands */ });
  }, []);
  /* the fullest shelf first */
  const shelves = useMemo(() => {
    const by = new Map<string, PublicPack[]>();
    for (const p of packs) by.set(p.category, [...(by.get(p.category) ?? []), p]);
    return [...by].sort((a, b) => b[1].length - a[1].length);
  }, [packs]);
  const shown = packs.find(p => p.id === (near ?? picked)) ?? null;
  return (
    <Herbergi id="hillan" onClose={onClose} floor={<><i className="sn-kista" /><i className="sn-kista" /><i className="sn-kista" /></>}>
      <div className="sn-hillur">
        {shelves.map(([kind, list]) => (
          <section key={kind} style={{ '--fjoldi': list.length } as React.CSSProperties}>
            <h3>{KIND[kind] ?? kind}</h3>
            <ul>
              {list.map(p => (
                <li key={p.id}>
                  <button type="button" aria-pressed={picked === p.id} aria-label={`${p.name}: ${p.description}`}
                    onPointerEnter={e => { if (e.pointerType === 'mouse') setNear(p.id); }} onPointerLeave={() => setNear(null)}
                    onFocus={() => setNear(p.id)} onBlur={() => setNear(null)} onClick={() => setPicked(v => (v === p.id ? null : p.id))}>
                    <PixelGlyph rows={glyphFor(p)} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className={`sn-midill${shown ? ' is-valinn' : ''}`} aria-live="polite">
        {shown ? (
          <><b>{shown.name}</b><i>{KIND[shown.category] ?? shown.category}{shown.currentVersion && `, útg. ${shown.currentVersion}`}</i><p>{shown.description}</p></>
        ) : (
          <><b>{packs.length} gagnapakkar{version ? ` á Minecraft ${version.replace(/\s*\([^)]*\)\s*$/, '')}` : ''}</b><p>Þú þarft ekkert að setja upp. Útlitspakkinn sækist sjálfkrafa þegar þú tengist. Veldu hlut til að lesa um hann.</p></>
        )}
      </div>
    </Herbergi>
  );
}
