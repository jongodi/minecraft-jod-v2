'use client';

import { useCallback, useEffect, useState } from 'react';
import type { MapSyncRun, MapSyncState } from '@/app/api/admin/map-sync/route';
import { MAP_POSTER } from '@/components/badlands/data';
import { formatMoment } from '@/lib/format';
import { Button, Keyrslur, Notice, Panel, Tolur, api, errText, type StadaTonn } from './ui';

/* Starts the map copy (the "Map sync" GitHub Action) and follows its runs.
   While a run is under way the list is checked every ten seconds. */

const WATCH_MS = 10_000;

const when = formatMoment;

function runState(run: MapSyncRun): { state: string; tone: StadaTonn } {
  if (run.status === 'queued' || run.status === 'waiting' || run.status === 'pending' || run.status === 'requested') return { state: 'Í biðröð', tone: 'busy' };
  if (run.status !== 'completed') return { state: 'Afritar', tone: 'busy' };
  if (run.conclusion === 'success') return { state: 'Lokið', tone: 'online' };
  if (run.conclusion === 'cancelled') return { state: 'Hætt við', tone: 'offline' };
  return { state: 'Mistókst', tone: 'offline' };
}

export default function MapSyncPanel({ look }: { look: number }) {
  const [state, setState] = useState<MapSyncState | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      setState(await api<MapSyncState>('/api/admin/map-sync'));
      setError('');
    } catch (e) {
      setError(errText(e, 'Ekki tókst að sækja stöðu afritunarinnar.'));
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

  async function start() {
    setStarting(true); setMsg('');
    try {
      const { offline } = await api<{ offline?: boolean }>('/api/admin/map-sync', { method: 'POST' });
      setMsg(`✓ Afritun ræst${offline ? ' af slökktum þjóni' : ''}. Hún tekur yfirleitt nokkrar mínútur; hafi kortið breyst birtist nýja afritið á vefnum skömmu eftir að henni lýkur.`);
      /* GitHub lists a new run a moment after it is asked for one; the
         button stays down until then, so a second press can't start another */
      setTimeout(() => { load().finally(() => setStarting(false)); }, 4000);
    } catch (e) {
      setMsg(errText(e));
      setStarting(false);
    }
  }

  return (
    <Panel
      className="a-saman__litill"
      title="Þrívíddarkortið"
      sub="Afritar kortið af þjóninum yfir á vefinn, hafi það breyst."
    >
      {loading ? <p className="a-muted">Sæki stöðu afritunarinnar</p> : error ? <Notice text={error} /> : state && (
        <div className="a-stack">
          {/* a still of it; each copy that changes the map takes a new one */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="a-poster" src={MAP_POSTER} alt="Kyrrmynd af kortinu" width={1920} height={1080} loading="lazy" />
          <Tolur rows={[['Afritið á vefnum', state.syncedAt ? when(state.syncedAt) : 'ekkert enn']]} />
          <div className="a-inline">
            <Button onClick={start} disabled={starting || running}>
              {starting ? 'Sendi' : running ? 'Afritun í gangi' : 'Afrita kortið núna'}
            </Button>
          </div>
          <Notice text={msg} />
          <Keyrslur label="Síðustu afritanir" runs={state.runs.map(r => ({ id: r.id, ...runState(r), url: r.url, text: `${when(r.createdAt)}${r.offline ? ', af slökktum þjóni' : ''}` }))} />
          <p className="a-help">Þjónninn má vera slökktur á meðan. Það tekur jafn langan tíma.</p>
        </div>
      )}
    </Panel>
  );
}
