'use client';

import { useCallback, useEffect, useState } from 'react';
import { plural } from '@/lib/format';
import type { SwapItem } from '@/lib/gallery-swap';
import { Button, Notice, api, errText } from './ui';

/* The bundled screenshots ship as both .png and .webp. The gallery in KV was
   seeded while the committed list still named the .png originals, so that is
   what the site asks for, and the 43MB of originals cannot be removed until
   the stored records point at the .webp files instead.

   This shows exactly which photos would move before anything is written, and
   moves them back just as readily, so the originals are only deleted once the
   site has been seen working without them. */

interface Plan { toWebp: SwapItem[]; toPng: SwapItem[] }

function Rows({ items }: { items: SwapItem[] }) {
  return (
    <ul className="a-skrar a-svart">
      {items.map(i => (
        <li key={i.id}>
          <b>{i.title || i.id}</b>
          <span className="a-muted a-brjota">
            {i.from.replace('/screenshots/', '')} → {i.to.replace('/screenshots/', '')}
          </span>
          {!i.ready && <span className="a-vara">{i.reason}</span>}
        </li>
      ))}
    </ul>
  );
}

export default function ScreenshotFormat({ onChanged }: { onChanged: () => void }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try { setPlan(await api<Plan>('/api/admin/gallery/swap')); }
    catch { /* the rest of the gallery panel still works without this */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (to: 'webp' | 'png') => {
    const dir = to === 'webp' ? 'yfir í WebP' : 'til baka í PNG';
    if (!confirm(`Færa myndirnar ${dir}? Myndirnar sjálfar breytast ekki, aðeins hvor skráin er sótt.`)) return;
    setBusy(true); setMsg('');
    try {
      const res = await api<{ moved: SwapItem[]; skipped: SwapItem[] }>('/api/admin/gallery/swap', {
        method: 'POST', body: JSON.stringify({ to }),
      });
      setMsg(`✓ ${res.moved.length} ${plural(res.moved.length, 'mynd færð', 'myndir færðar')} ${dir}${res.skipped.length ? `, ${res.skipped.length} sleppt` : ''}. Opnaðu forsíðuna og athugaðu að þær birtist allar.`);
      await load();
      onChanged();
    } catch (e) { setMsg(errText(e)); }
    finally { setBusy(false); }
  };

  if (!plan) return null;
  const { toWebp, toPng } = plan;
  if (toWebp.length === 0 && toPng.length === 0) return null;

  const pending  = toWebp.length > 0;
  const items    = pending ? toWebp : toPng;
  const ready    = items.filter(i => i.ready).length;

  const list = <Button onClick={() => setOpen(o => !o)}>{open ? 'Fela listann' : `Sjá ${items.length} ${plural(items.length, 'mynd', 'myndir')}`}</Button>;
  return (
    <div className="a-stack">
      {pending ? (
        <>
          <Notice tone="warn" text={`${toWebp.length} ${plural(toWebp.length, 'mynd er enn sótt', 'myndir eru enn sóttar')} sem PNG. WebP-útgáfurnar eru sömu myndir og margfalt léttari.`} />
          <div className="a-inline">
            {list}
            <Button disabled={busy || ready === 0} onClick={() => run('webp')}>{busy ? 'Færi…' : `Skipta ${ready} ${plural(ready, 'mynd', 'myndum')} yfir í WebP`}</Button>
          </div>
        </>
      ) : (
        /* nothing is asked for once they are moved, so then it is one line with the way back */
        <div className="a-inline a-inline--gleitt">
          <p className="a-help">Safnið sækir WebP. Frumritunum (PNG) má eyða úr public/screenshots.</p>
          <div className="a-inline">{list}<Button disabled={busy || ready === 0} onClick={() => run('png')}>{busy ? 'Færi…' : 'Til baka í PNG'}</Button></div>
        </div>
      )}
      {open && <Rows items={items} />}
      <Notice text={msg} />
    </div>
  );
}
