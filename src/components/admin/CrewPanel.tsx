'use client';

// The crew, from the admin's side: who has a password of their own, how much
// hangs on each wall, each member's email address, and the sign-in links. A
// link is handed over in the group chat, scanned, or sent by post; it is good
// for a week and a handful of devices, and can be closed early. A member who
// forgets their password gets it cleared here and a fresh link.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { formatDate, plural } from '@/lib/format';
import { NAME_MAX } from '@/lib/crew-types';
import type { AdminCrewRow, InviteResponse } from '@/app/api/admin/crew/route';
import PlayerHead from '@/components/badlands/PlayerHead';
import { Button, Field, Modal, Notice, Toggle, api, errText } from './ui';

const when = (iso: string | null) => (iso ? formatDate(iso) : 'ekkert enn');

export default function CrewPanel() {
  const [rows, setRows]     = useState<AdminCrewRow[] | null>(null);
  const [notice, setNotice] = useState('');
  const [invite, setInvite] = useState<(InviteResponse & { username: string }) | null>(null);
  const [busy, setBusy]     = useState<string | null>(null);
  /* the dialog's copy: done, or refused by the browser, said in the dialog itself */
  const [copied, setCopied] = useState<boolean | 'refused'>(false);
  const [editing, setEditing] = useState<AdminCrewRow | null>(null);

  const load = useCallback(async () => {
    try { setRows(await api<AdminCrewRow[]>('/api/admin/crew')); }
    catch (e) { setNotice(errText(e)); setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  /* A new link, shown with its QR code; with `send` it is mailed to the
     member too, on its own or ('welcome') in the welcome letter. True once it is made. */
  async function mint(username: string, send: boolean | 'welcome' = false): Promise<boolean> {
    setBusy(`${username}${send === 'welcome' ? ':welcome' : send ? ':send' : ''}`); setNotice(''); setCopied(false);
    try {
      const res = await api<InviteResponse>('/api/admin/crew', { method: 'POST', body: JSON.stringify({ username, send }) });
      setInvite({ ...res, username });
      load();
      return true;
    } catch (e) { setNotice(errText(e)); return false; }
    finally { setBusy(null); }
  }

  /* A link handed out in the group chat dies with this, so it asks first,
     once at a time; and the list is read again whatever the answer, so a
     link already gone (run out, or closed in another tab) leaves the list. */
  const [closing, setClosing] = useState<string | null>(null);
  async function close(url: string, username: string) {
    if (closing || !confirm(`Loka innskráningartengli ${username}? Hann hættir strax að virka, á hvaða tæki sem hann hefur ekki enn verið opnaður.`)) return;
    setNotice('');
    setClosing(url);
    try { await api('/api/admin/crew', { method: 'DELETE', body: JSON.stringify({ url }) }); setNotice('✓ Tenglinum var lokað.'); }
    catch (e) { setNotice(errText(e)); }
    finally { setClosing(null); load(); }
  }

  /* The clear shuts the member's open links too, so whoever got in on one
     cannot use it to come back; the new link they need to choose another
     password is made only once the clear has answered. Made before it, the
     new link was shut with the rest. */
  async function clearPassword(username: string) {
    if (!confirm(`Hreinsa lykilorð ${username}? Opnir tenglar lokast þá líka, og nýr innskráningartengill verður til hér á eftir svo hægt sé að velja annað.`)) return;
    setNotice('');
    let closed = 0;
    try { closed = (await api<{ linksClosed?: number }>('/api/admin/crew', { method: 'DELETE', body: JSON.stringify({ username, password: null }) })).linksClosed ?? 0; }
    catch (e) { setNotice(errText(e)); return; }
    /* a link that could not be made says why at the top, and the row's own "Nýr tengill" is there to try again */
    if (await mint(username)) setNotice(`✓ Lykilorð ${username} var hreinsað${closed ? ` og ${closed} ${plural(closed, 'opnum tengli', 'opnum tenglum')} lokað` : ''}.`);
    else load();
  }

  /* from the new link's dialog, the dialog says so (a refusal went to the panel's notice, behind it); from a row, the notice at the top does */
  async function copy(url: string, fromRow = false) {
    try {
      await navigator.clipboard.writeText(url);
      if (fromRow) setNotice('✓ Tengillinn er afritaður.'); else setCopied(true);
    } catch {
      if (fromRow) setNotice(`✗ Vafrinn leyfði ekki að afrita. Tengillinn: ${url}`); else setCopied('refused');
    }
  }

  return (
    <>
      <Notice text={notice} />
      {rows === null ? <p className="a-lina">Sæki hópinn…</p> : (
        <ul className="a-hopur">
          {rows.map(r => (
            <li key={r.username} className="a-felagi a-fjol">
              <PlayerHead name={r.username} size={85} platti alt="" className="a-felagi__haus" />
              <h3><a href={`/crew/${r.username}`} target="_blank" rel="noreferrer">{r.username}</a></h3>
              <dl>
                <div>
                  <dt>Nafn</dt>
                  <dd>{r.name ?? <span className="a-muted">ekkert, bréfin segja {r.username}</span>}</dd>
                </div>
                <div>
                  <dt>Netfang</dt>
                  <dd className="a-brjota">{r.email ? r.email.address : <span className="a-muted">ekkert</span>}{r.email && !r.email.nights && <span className="a-muted"> (ekki um spilakvöld)</span>}</dd>
                  <dd><Button onClick={() => setEditing(r)} aria-label={`Nafn og netfang: ${r.username}`}>{r.email || r.name ? 'Breyta' : 'Setja inn'}</Button></dd>
                </div>
                <div>
                  <dt>Lykilorð</dt>
                  <dd>{r.hasPassword ? <span className="a-ok">valið</span> : <span className="a-muted">ekkert enn{r.hasToken ? ', aðgangslykill í umhverfi' : ''}</span>}</dd>
                  {r.hasPassword && <dd><Button onClick={() => clearPassword(r.username)} aria-label={`Hreinsa lykilorð: ${r.username}`}>Hreinsa</Button></dd>}
                </div>
                <div>
                  <dt>Veggur</dt>
                  <dd>{r.lastEntry ? `${r.entryCount} ${plural(r.entryCount, 'færsla', 'færslur')}, ${r.photoCount} ${plural(r.photoCount, 'mynd', 'myndir')}, síðast ${when(r.lastEntry)}` : <span className="a-muted">auður enn</span>}</dd>
                </div>
                {r.invites.map((inv, i) => (
                  <div key={inv.url}>
                    <dt>{i === 0 ? 'Tenglar' : ''}</dt>
                    <dd>{inv.uses} af {inv.maxUses} tækjum, til {when(inv.expiresAt)}</dd>
                    <dd className="a-inline">
                      <Button onClick={() => copy(inv.url, true)}>Afrita</Button>
                      <Button onClick={() => close(inv.url, r.username)} disabled={closing !== null} aria-label={`Loka tengli: ${r.username}`}>Loka</Button>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="a-inline">
                <Button onClick={() => mint(r.username)} disabled={busy !== null}>{busy === r.username ? 'Bý til…' : 'Nýr tengill'}</Button>
                {r.email && <Button onClick={() => mint(r.username, true)} disabled={busy !== null} title={`Sendir nýjan tengil á ${r.email.address}`}>{busy === `${r.username}:send` ? 'Sendi…' : 'Senda í pósti'}</Button>}
                {r.email && <Button onClick={() => mint(r.username, 'welcome')} disabled={busy !== null} title={`Sendir borgarabréfið, með nýjum tengli, á ${r.email.address}`}>{busy === `${r.username}:welcome` ? 'Sendi…' : 'Senda borgarabréf'}</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="a-midi a-blad">
        <p>Félagi kemst inn með lykilorði sem hann velur sér á veggnum, eða með tengli héðan. Tengill gildir í viku og fyrir nokkur tæki, og tækið er svo inni í heilt ár.</p>
        <p><b>Gleymt lykilorð?</b> Hreinsaðu það og sendu tengilinn sem verður þá til. Gömlu tenglarnir lokast um leið.</p>
        <p><b>Borgarabréfið</b> er fyrir nýjan félaga: hvað JOÐ er, hvernig á að komast inn og nýr tengill með. Það má skoða undir Póstur.</p>
      </div>

      {editing && <ContactModal row={editing} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); setNotice(msg); load(); }} />}

      {invite && (
        <Modal title={`Nýr tengill: ${invite.username}`} onClose={() => setInvite(null)} width="34rem">
          <div className="a-stack">
            {invite.sentTo && <Notice text={invite.welcome ? `✓ Borgarabréfið, með tenglinum, var sent á ${invite.sentTo}.` : `✓ Tengillinn var sendur á ${invite.sentTo}.`} />}
            <p className="a-help">{invite.sentTo ? 'Hann er líka hér, til að afrita eða skanna.' : `Sendu ${invite.username} tengilinn eða láttu skanna kóðann.`} Hann gildir til {when(invite.expiresAt)} og fyrir {invite.maxUses} tæki; hvert tæki sem opnar hann er skráð inn sem {invite.username} í eitt ár. Á veggnum getur {invite.username} svo valið sér lykilorð.</p>
            <div className="a-qr" role="img" dangerouslySetInnerHTML={{ __html: invite.svg }} aria-label="QR-kóði með tenglinum" />
            <input className="a-input" readOnly value={invite.url} onFocus={e => e.target.select()} aria-label="Tengill" />
            <div className="a-inline">
              <Button onClick={() => copy(invite.url)}>{copied === true ? 'Afritað' : 'Afrita tengil'}</Button>
            </div>
            {copied === 'refused' && <Notice text="✗ Vafrinn leyfði ekki að afrita. Tengillinn er í reitnum hér fyrir ofan, valinn þegar ýtt er á hann." />}
          </div>
        </Modal>
      )}
    </>
  );
}

/** A member's name and address, set or cleared by the admin, so a link can
    be mailed to someone who has never been in, and the letters call them by
    name. An empty field clears it. */
function ContactModal({ row, onClose, onSaved }: { row: AdminCrewRow; onClose: () => void; onSaved: (msg: string) => void }) {
  const [name, setName]       = useState(row.name ?? '');
  const [address, setAddress] = useState(row.email?.address ?? '');
  const [nights, setNights]   = useState(row.email?.nights ?? true);
  const [error, setError]     = useState('');
  const [saving, setSaving]   = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await api('/api/admin/crew', { method: 'PUT', body: JSON.stringify({ username: row.username, name, email: address, nights }) });
      onSaved(`✓ Vistað fyrir ${row.username}.`);
    } catch (err) { setError(errText(err)); }
    finally { setSaving(false); }
  }

  return (
    <Modal title={`Nafn og netfang: ${row.username}`} onClose={onClose} width="30rem">
      <form className="a-stack" onSubmit={save}>
        <Field label="Nafn" help={`Það sem bréfin kalla ${row.username}, til dæmis fornafnið. Autt nafn: bréfin segja ${row.username}. Sést aðeins í pósti, ekki á vefnum.`}>
          <input className="a-input" value={name} onChange={e => setName(e.target.value)} placeholder={row.username} maxLength={NAME_MAX} autoComplete="off" autoFocus />
        </Field>
        <Field label="Netfang" help="Þangað fara innskráningartenglar og póstur um spilakvöld. Félaginn sér þetta og getur breytt því á veggnum sínum; aðrir sjá það ekki. Autt netfang: enginn póstur.">
          <input className="a-input" type="email" value={address} onChange={e => setAddress(e.target.value)} placeholder="nafn@dæmi.is" autoComplete="off" />
        </Field>
        <Toggle checked={nights} onChange={setNights} label="Póstur um spilakvöld" />
        <Notice text={error} />
        <div className="a-inline">
          <Button type="submit" disabled={saving}>{saving ? 'Vista…' : 'Vista'}</Button>
          <Button onClick={onClose}>Hætta við</Button>
        </div>
      </form>
    </Modal>
  );
}
