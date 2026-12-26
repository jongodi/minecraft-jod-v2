'use client';

import { useCallback, useEffect, useState } from 'react';
import type { MapBasesRun, MapBasesState } from '@/app/api/admin/map-bases/route';
import { formatMoment, formatNumber } from '@/lib/format';
import { Button, Keyrslur, Notice, Panel, Toggle, api, errText, type StadaTonn } from './ui';

/* Sends the base maps to the site (the "Map bases" GitHub Action), one or
   all of them, and follows its runs; redraws a base on the server with its
   own drawing settings, and freezes the bases again once that is done
   (src/lib/bluemap-redraw.ts). While a run is under way the list is checked
   every ten seconds. */

const WATCH_MS = 10_000;

const when = formatMoment;

const mb = (bytes: number) => `${formatNumber(bytes / 1024 / 1024, { max: bytes < 10 * 1024 * 1024 ? 1 : 0 })} MB`;

function runState(run: MapBasesRun): { state: string; tone: StadaTonn } {
  if (run.status === 'queued' || run.status === 'waiting' || run.status === 'pending' || run.status === 'requested') return { state: 'Í biðröð', tone: 'busy' };
  if (run.status !== 'completed') return { state: 'Sendir', tone: 'busy' };
  if (run.conclusion === 'success') return { state: 'Lokið', tone: 'online' };
  if (run.conclusion === 'cancelled') return { state: 'Hætt við', tone: 'offline' };
  return { state: 'Mistókst', tone: 'offline' };
}

export default function MapBasesPanel({ look }: { look: number }) {
  const [state, setState] = useState<MapBasesState | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  /* what is being asked for: a base's id or 'all' (sending), 'redraw:<id>', or 'freeze' */
  const [starting, setStarting] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [force, setForce] = useState(false);

  const load = useCallback(async () => {
    try {
      setState(await api<MapBasesState>('/api/admin/map-bases'));
      setError('');
    } catch (e) {
      setError(errText(e, 'Ekki tókst að sækja stöðu grunnkortanna.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, look]);

  const running = state?.runs.some(r => r.status !== 'completed') ?? false;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => { if (!document.hidden) load(); }, WATCH_MS);
    return () => clearInterval(id);
  }, [running, load]);

  const names = new Map(state?.bases.map(b => [b.id, b.name]) ?? []);

  async function start(ids: string[]) {
    setStarting(ids.length === 1 ? ids[0] : 'all'); setMsg('');
    try {
      const { offline } = await api<{ offline?: boolean }>('/api/admin/map-bases', { method: 'POST', body: JSON.stringify({ bases: ids, force }) });
      setMsg(`✓ Sending ræst${offline ? ' af slökktum þjóni' : ''}. Hvert kort er borið saman við afritið á vefnum og aðeins sent ef það hefur breyst; nýtt afrit birtist á vefnum skömmu eftir að henni lýkur.`);
      /* GitHub lists a new run a moment after it is asked for one; the
         buttons stay down until then, so a second press can't start another */
      setTimeout(() => { load().finally(() => setStarting(null)); }, 4000);
    } catch (e) {
      setMsg(errText(e));
      setStarting(null);
    }
  }

  /* a redraw and a freeze are console commands, answered at once */
  async function onServer(action: 'redraw' | 'freeze', ids: string[]) {
    const name = names.get(ids[0]) ?? ids[0];
    if (action === 'redraw' && !confirm(`Teikna ${name} upp á nýtt á þjóninum, með stærð þess og eigin stillingum? Teiknaðir reitir þess á þjóninum eru fjarlægðir og það teiknað aftur frá grunni, sem tekur nokkrar mínútur. Afritið á vefnum er óbreytt á meðan; sendu kortið ekki fyrr en teikningunni er lokið.`)) return;
    setStarting(action === 'redraw' ? `redraw:${ids[0]}` : 'freeze'); setMsg('');
    try {
      await api('/api/admin/map-bases', { method: 'POST', body: JSON.stringify({ action, bases: ids }) });
      setMsg(action === 'redraw'
        ? `✓ ${name} er í teikningu á þjóninum. /bluemap í leiknum sýnir framvinduna. Þegar henni er lokið: Frysta öll, og svo Senda.`
        : '✓ Grunnkortin eru fryst: þau breytast ekki á þjóninum fyrr en þau eru teiknuð upp á nýtt.');
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setStarting(null);
    }
  }

  return (
    <Panel
      className="a-saman__stor"
      title="Grunnkortin"
      sub="Kort hinna stöðvanna, hvert á sinni síðu á vefnum. Þau standa í stað á þjóninum þar til þau eru teiknuð upp á nýtt."
    >
      {loading ? <p className="a-muted">Sæki stöðu grunnkortanna</p> : error ? <Notice text={error} /> : state && (
        <div className="a-stack">
          <ul className="a-radir" aria-label="Grunnkortin">
            {state.bases.map(b => (
              <li key={b.id} className="a-grunnkort">
                <div>
                  <b>{b.name}</b>
                  <p className="a-muted">{b.syncedAt ? `Sent ${when(b.syncedAt)}, ${formatNumber(b.files)} skrár, ${mb(b.bytes)}` : 'Ekki á vefnum enn'}</p>
                </div>
                <div className="a-inline">
                  {b.syncedAt && <a className="a-btn" href={`/kort/${b.id}`} target="_blank" rel="noreferrer">Skoða</a>}
                  <Button onClick={() => onServer('redraw', [b.id])} disabled={starting !== null} aria-label={`Teikna ${b.name} upp á nýtt`}>
                    {starting === `redraw:${b.id}` ? 'Sendi' : 'Teikna'}
                  </Button>
                  <Button onClick={() => start([b.id])} disabled={starting !== null || running} aria-label={`Senda ${b.name} á vefinn`}>
                    {starting === b.id ? 'Sendi' : 'Senda'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="a-inline">
            <Button onClick={() => start([])} disabled={starting !== null || running}>
              {starting === 'all' ? 'Sendi' : running ? 'Sending í gangi' : 'Senda öll'}
            </Button>
            <Button onClick={() => onServer('freeze', [])} disabled={starting !== null}>
              {starting === 'freeze' ? 'Sendi skipun' : 'Frysta öll'}
            </Button>
            <Toggle checked={force} onChange={setForce} disabled={starting !== null || running} label="Senda þótt ekkert hafi breyst" />
          </div>
          <Notice text={msg} />
          <Keyrslur label="Síðustu sendingar" runs={state.runs.map(r => ({
            id: r.id, ...runState(r), url: r.url,
            text: `${when(r.createdAt)}, ${r.bases ? r.bases.map(id => names.get(id) ?? id).join(', ') : 'öll'}${r.forced ? ', þótt ekkert hefði breyst' : ''}${r.offline ? ', af slökktum þjóni' : ''}${r.inspect ? ', aðeins skoðað' : ''}`,
          }))} />
          <p className="a-help">Til að teikna kort upp á nýtt: Teikna, bíða þar til <code>/bluemap</code> í leiknum segir því lokið, Frysta öll og loks Senda. Þjónninn þarf að vera í gangi til að teikna og frysta, en má vera slökktur þegar sent er. Það sem hefur ekki breyst er ekki sent.</p>
        </div>
      )}
    </Panel>
  );
}
