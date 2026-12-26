'use client';

// Póstur: every letter the site sends, as it will arrive, with made-up words.
// Each letter wears one of two grounds (Á blaði or Á fjöl), chosen here and
// kept from then on, and a test of any of them can be sent to any address.
// What the letters say is in src/lib/email-copy.ts.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminMailResponse } from '@/app/api/admin/email/route';
import type { MailKind } from '@/lib/email-copy';
import type { Theme } from '@/lib/email-design';
import { Button, Field, Notice, Panel, Toggle, Tolur, api, errText } from './ui';

const TO_KEY = 'jod-admin-mail-test-to';

/** How wide a phone is at the least that a letter is made for. */
const SIMI = 390;

/** The letter in its frame, drawn smaller where the frame is narrower than a phone. */
function Bref({ title, src }: { title: string; src: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current!;
    const seen = new ResizeObserver(() => el.style.setProperty('--s', String(Math.min(1, el.clientWidth / SIMI))));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return <div ref={frame} className="a-bref"><iframe title={title} src={src} sandbox="allow-popups allow-popups-to-escape-sandbox" /></div>;
}

export default function EmailPanel() {
  const [data, setData]     = useState<AdminMailResponse | null>(null);
  const [to, setTo]         = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy]     = useState<string | null>(null);
  /* a test's answer, said beside the button that sent it: the notice at the top of the tab was a screen or more above it */
  const [sent, setSent]     = useState<{ kind: MailKind; text: string } | null>(null);
  /* Gmail and Outlook show no fonts of their own; this shows the letters as they do */
  const [plain, setPlain]   = useState(false);
  /* one letter lies on the desk at a time; the rest are in the list beside it */
  const [open, setOpen]     = useState<MailKind | null>(null);

  const load = useCallback(async () => {
    try { setData(await api<AdminMailResponse>('/api/admin/email')); }
    catch (e) { setNotice(errText(e)); }
  }, []);
  useEffect(() => {
    load();
    try { setTo(localStorage.getItem(TO_KEY) ?? ''); } catch { /* no storage */ }
  }, [load]);

  const themeName = (t: Theme) => data?.themes.find(x => x.id === t)?.name ?? t;

  function rememberTo(v: string) {
    setTo(v);
    try { localStorage.setItem(TO_KEY, v); } catch { /* no storage */ }
  }

  async function choose(kind: MailKind, theme: Theme) {
    setNotice('');
    setData(d => d && { ...d, mails: d.mails.map(m => (m.kind === kind ? { ...m, theme } : m)) });
    try { await api('/api/admin/email', { method: 'PUT', body: JSON.stringify({ kind, theme }) }); }
    catch (e) { setNotice(errText(e)); load(); }
  }

  async function test(kind: MailKind, theme: Theme, name: string) {
    setBusy(kind); setSent(null);
    try {
      await api('/api/admin/email', { method: 'POST', body: JSON.stringify({ kind, theme, to }) });
      setSent({ kind, text: `✓ Prufa af „${name}“ var send á ${to.trim()}.` });
    } catch (e) { setSent({ kind, text: errText(e) }); }
    finally { setBusy(null); }
  }

  const m = data?.mails.find(x => x.kind === open) ?? data?.mails[0];

  return (
    <Panel>
      <Notice text={notice} />
      {data === null ? <p className="a-muted">Sæki bréfin…</p> : (
        <div className="a-postur">
          {/* on a narrow screen the list would push the letter off it */}
          <select className="a-select a-postur__val" aria-label="Bréfið" value={m?.kind} onChange={e => { setOpen(e.target.value as MailKind); setSent(null); }}>{data.mails.map(x => <option key={x.kind} value={x.kind}>{x.name}</option>)}</select>
          <nav className="a-listi a-svart" aria-label="Bréfin">
            {data.mails.map(x => <button key={x.kind} type="button" aria-current={x.kind === m?.kind || undefined} onClick={() => { setOpen(x.kind); setSent(null); }}>{x.name}</button>)}
          </nav>
          {m && (
            <section className="a-stack" aria-label={m.name}>
              <div className="a-gluggi__haus">
                <div>
                  <h3 className="a-gluggi__heiti">{m.name}</h3>
                  <p className="a-gluggi__um">{m.when}</p>
                </div>
                <div className="a-inline" role="group" aria-label={`Útlit: ${m.name}`}>
                  {data.themes.map(t => <Button key={t.id} on={m.theme === t.id} onClick={() => choose(m.kind, t.id)}>{t.name}</Button>)}
                </div>
              </div>
              <div className="a-efnislina"><Tolur rows={[['Efni', m.subject], ['Forsýn', m.preheader]]} /></div>
              <Bref key={m.kind} title={`${m.name}: ${themeName(m.theme)}`} src={`/api/admin/email?kind=${m.kind}&theme=${m.theme}${plain ? '&fonts=0' : ''}`} />
              <Toggle checked={plain} onChange={setPlain} label="Sýna eins og í Gmail, án leturs vefsins" />
              <div className="a-prufa">
                <Field label="Senda prufu á" help={data.canSend ? 'Efnislínan byrjar þá á [Prufa].' : 'Póstur er ekki tengdur hér (RESEND_API_KEY vantar); prufur fara aðeins frá vefnum sjálfum.'}>
                  <input className="a-input" type="email" value={to} onChange={e => rememberTo(e.target.value)} placeholder="nafn@dæmi.is" autoComplete="email" />
                </Field>
                <Button onClick={() => test(m.kind, m.theme, m.name)} disabled={busy !== null || !data.canSend || !to.trim()}>{busy === m.kind ? 'Sendi…' : 'Senda prufu'}</Button>
              </div>
              <Notice text={sent?.kind === m.kind ? sent.text : ''} />
            </section>
          )}
        </div>
      )}
    </Panel>
  );
}
