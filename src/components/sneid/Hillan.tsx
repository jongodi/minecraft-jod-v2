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

/** a chest's rows of nine, and never fewer than three of them */
const HOLF = 9;

/** Á hillunni: a chest stands open, with a datapack in each slot. Point at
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
  /* sorted, as a tidy player keeps a chest: one kind after another */
  const inni = useMemo(() => {
    const kinds = [...new Set(packs.map(p => p.category))];
    return [...packs].sort((a, b) => kinds.indexOf(a.category) - kinds.indexOf(b.category));
  }, [packs]);
  const holf = Math.max(3 * HOLF, Math.ceil(inni.length / HOLF) * HOLF);
  const shown = packs.find(p => p.id === (near ?? picked)) ?? null;
  return (
    <Herbergi id="hillan" onClose={onClose}>
      <div className="sn-kista">
        <h3>Gagnapakkar</h3>
        <ul>
          {inni.map(p => (
            <li key={p.id}>
              <button type="button" aria-pressed={picked === p.id} aria-label={`${p.name}: ${p.description}`}
                onPointerEnter={e => { if (e.pointerType === 'mouse') setNear(p.id); }} onPointerLeave={() => setNear(null)}
                onFocus={() => setNear(p.id)} onBlur={() => setNear(null)} onClick={() => setPicked(v => (v === p.id ? null : p.id))}>
                <PixelGlyph rows={glyphFor(p)} />
              </button>
            </li>
          ))}
          {Array.from({ length: holf - inni.length }, (_, i) => <li key={`t${i}`} aria-hidden="true" />)}
        </ul>
      </div>
      <div className={`sn-midill${shown ? ' is-valinn' : ''}`} aria-live="polite">
        {shown ? (
          <><b>{shown.name}</b><i>{KIND[shown.category] ?? shown.category}{shown.currentVersion && `, útg. ${shown.currentVersion}`}</i><p>{shown.description}</p></>
        ) : (
          <><b>{packs.length} gagnapakkar{version ? ` á Minecraft ${version.replace(/\s*\([^)]*\)\s*$/, '')}` : ''}</b><p>Þú þarft ekkert að setja upp. Útlitspakkinn sækist sjálfkrafa þegar þú tengist. Veldu hlut í kistunni til að lesa um hann.</p></>
        )}
      </div>
    </Herbergi>
  );
}
