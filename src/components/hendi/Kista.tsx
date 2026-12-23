'use client';

import { useEffect, useState } from 'react';
import { DATAPACKS } from '@/data/datapacks';
import type { PublicPack } from '@/lib/datapacks-store';
import PixelGlyph from '@/components/badlands/PixelGlyph';
import { glyphFor } from '@/components/badlands/packGlyphs';
import Gluggi from './Gluggi';

/* shown until /api/datapacks answers, and if it never does */
const SEED: PublicPack[] = DATAPACKS.map((p, i) => ({ id: p.id, name: p.name, description: p.description, category: p.category, currentVersion: p.currentVersion, gameVersion: p.gameVersion, hidden: false, glyph: null, order: i + 1, isCustom: false }));

const KIND: Record<string, string> = { BUILD: 'Byggingar', COMBAT: 'Bardagar', QOL: 'Þægindi', SOCIAL: 'Samspil', STRUCTURE: 'Mannvirki', SURVIVAL: 'Lífsbarátta' };

/** Á hillunni: a chest of the datapacks the server runs. Point at one, or
    tap it, and the game's own tooltip says what it does. */
export default function Kista({ version, onClose }: { version: string | null; onClose: () => void }) {
  const [packs, setPacks] = useState<PublicPack[]>(SEED);
  const [picked, setPicked] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  useEffect(() => {
    fetch('/api/datapacks', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(r => (r.ok ? r.json() : null))
      .then((l: PublicPack[] | null) => { if (Array.isArray(l) && l.length) setPacks(l); })
      .catch(() => { /* the site's own list stands */ });
  }, []);
  const shown = packs.find(p => p.id === (near ?? picked)) ?? null;
  /* a chest has whole rows: the empty slots are drawn too */
  const empty = Math.max(0, Math.ceil(packs.length / 9) * 9 - packs.length);
  return (
    <Gluggi title="Á hillunni" onClose={onClose} aside={<span className="h-gluggi__tala">{version ? `Minecraft ${version.replace(/\s*\([^)]*\)\s*$/, '')} · Java` : ''}</span>}>
      <ul className="h-kista" aria-label="Uppsettir gagnapakkar">
        {packs.map(p => (
          <li key={p.id}>
            <button type="button" className="h-holf" aria-pressed={picked === p.id} aria-label={`${p.name}: ${p.description}`}
              onPointerEnter={e => { if (e.pointerType === 'mouse') setNear(p.id); }} onPointerLeave={() => setNear(null)}
              onFocus={() => setNear(p.id)} onBlur={() => setNear(null)} onClick={() => setPicked(p.id)}>
              <PixelGlyph rows={glyphFor(p)} />
            </button>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => <li key={`tom-${i}`} className="h-holf h-holf--tomt" aria-hidden="true" />)}
      </ul>
      <div className="h-midi" aria-live="polite">
        {shown ? (
          <><b>{shown.name}</b><i>{KIND[shown.category] ?? shown.category}{shown.currentVersion && ` · útg. ${shown.currentVersion}`}</i><p>{shown.description}</p></>
        ) : (
          <><b>{packs.length} gagnapakkar</b><p>Þú þarft ekkert að setja upp. Útlitspakkinn sækist sjálfkrafa þegar þú tengist. Veldu hlut til að lesa um hann.</p></>
        )}
      </div>
    </Gluggi>
  );
}
