'use client';

import { useState } from 'react';
import { CREW } from '@/components/badlands/data';
import { toast } from '@/components/badlands/Toast';

/* What the address holds when a sign-in link from a letter was opened
   (/api/crew/invite): the key and the member it is for, or that it is spent. */
function lesa(): { key: string; name: string } | 'utrunninn' | null {
  const q = new URLSearchParams(window.location.search), key = q.get('lykill') ?? '', name = q.get('felagi') ?? '';
  if (key === 'utrunninn') return key;
  return key && CREW.some(n => n === name) ? { key, name } : null;
}

/** The slip a sign-in link opens, first on the wall where the crew's heads
    are. The member's own press spends the link's use, so a mail scanner's
    look at it spends nothing; then they are signed in and go to their wall.
    Nothing hangs there on any other visit. */
export default function Tengill() {
  const [link, setLink] = useState(lesa);
  const [signing, setSigning] = useState(false);
  if (!link) return null;
  if (link === 'utrunninn') return <p className="sn-tengill" role="status">Þessi innskráningartengill er útrunninn eða þegar notaður. Fáðu nýjan í pósti undir „Þetta er ég“ á veggnum þínum, eða hjá stjórnandanum.</p>;
  const signIn = async () => {
    if (signing) return;
    setSigning(true);
    try {
      const r = await fetch('/api/crew/invite', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lykill: link.key }), signal: AbortSignal.timeout(15_000) });
      const d = await r.json().catch(() => null) as { next?: string; error?: string } | null;
      if (r.ok && d?.next) { window.location.assign(d.next); return; }
      if (r.status === 410) { setLink('utrunninn'); window.history.replaceState(window.history.state, '', '/crew?lykill=utrunninn'); }
      else toast('Tókst ekki', d?.error ?? 'reyndu aftur eftir smástund');
    } catch { toast('Tókst ekki', 'náði ekki sambandi'); }
    setSigning(false);
  };
  return (
    <div className="sn-tengill" role="status">
      <p>Innskráningartengill fyrir <b>{link.name}</b>. Þetta tæki man eftir þér í eitt ár.</p>
      <button type="button" className="sn-hnappur" onClick={signIn} disabled={signing}>{signing ? 'Skrái inn…' : 'Skrá mig inn'}</button>
    </div>
  );
}
