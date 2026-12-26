'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mark } from '@/components/badlands/Bits';
import PlayerHead from '@/components/badlands/PlayerHead';
import { formatClock } from '@/lib/format';
import { Button, Notice, Panel, Stada, api, errText, type StadaTonn } from './ui';

interface ServerInfo {
  name: string; status: number; address?: string; motd?: string;
  players?: { count: number; max: number; list?: string[] };
  software?: { name: string; version: string };
  ram?: number;
}

const REFRESH_MS = 30_000;
/* Exaroton status codes */
const STATUS: Record<number, { label: string; tone: StadaTonn }> = {
  0: { label: 'Slökkt', tone: 'offline' }, 1: { label: 'Í gangi', tone: 'online' }, 2: { label: 'Ræsist', tone: 'busy' },
  3: { label: 'Stöðvast', tone: 'busy' }, 4: { label: 'Endurræsist', tone: 'busy' }, 5: { label: 'Vistar', tone: 'busy' },
  6: { label: 'Hleður', tone: 'busy' }, 7: { label: 'Hrundi', tone: 'offline' }, 8: { label: 'Bíður', tone: 'busy' }, 10: { label: 'Undirbýr', tone: 'busy' },
};
/* the state each action puts the server in on its way, as exaroton numbers them */
const IN_BETWEEN: Record<string, number> = { start: 2, restart: 4, stop: 3 };

const ACTIONS = [
  { id: 'start',   label: 'Ræsa',       confirm: null },
  { id: 'restart', label: 'Endurræsa',  confirm: 'Endurræsa þjóninn? Allir sem eru inni detta út í nokkrar mínútur.' },
  { id: 'stop',    label: 'Stöðva',     confirm: 'Stöðva þjóninn? Allir sem eru inni detta út.' },
] as const;

/** The bars at the end of a server's line in the game's own list: all of them when it answers, a cross when it does not, and one after another while it is on its way. */
function Samband({ tone }: { tone: StadaTonn }) {
  return (
    <svg className={`a-samband a-samband--${tone}`} viewBox="0 0 10 8" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={i * 2} y={6 - i} width="1" height={i + 2} />)}
      {tone === 'offline' && <path d="M1 0h2v1h1v1h2V1h1V0h2v1H8v1H7v1H6v1h1v1h1v1h1v1H7V6H6V5H4v1H3v1H1V6h1V5h1V4h1V3H3V2H2V1H1z" />}
    </svg>
  );
}

export default function ServerPanel({ onLook }: { onLook: () => void }) {
  const [info, setInfo] = useState<ServerInfo | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  /* the follow-up checks after start or stop, cleared if the tab is left */
  const followUps = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => followUps.current.forEach(clearTimeout), []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setInfo(await api<ServerInfo>('/api/admin/server/info'));
      setError('');
      setCheckedAt(new Date());
    } catch (e) {
      setError(errText(e, 'Ekki tókst að sækja upplýsingar um þjóninn. Athugaðu EXAROTON_API_KEY.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  async function run(action: typeof ACTIONS[number]) {
    if (action.confirm && !confirm(action.confirm)) return;
    setActing(action.id); setMsg('');
    try {
      await api(`/api/admin/server/${action.id}`, { method: 'POST' });
      /* The change under way at once, as exaroton will report it: the buttons
         came back against the status from before, Ræsa on again beside
         "Slökkt", and a second press got exaroton's refusal, which read as if
         the first had failed. The next refresh tells how it really stands. */
      setInfo(i => (i ? { ...i, status: IN_BETWEEN[action.id] } : i));
      setMsg(`✓ Beiðni send: ${action.label.toLowerCase()}. Staðan uppfærist á næstu sekúndum.`);
      followUps.current.push(setTimeout(load, 3000), setTimeout(load, 10000));
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setActing(null);
    }
  }

  const st = info ? (STATUS[info.status] ?? { label: `Staða ${info.status}`, tone: 'busy' as const }) : null;
  const busy = st?.tone === 'busy';

  return (
    <Panel className="a-saman__stor" title="Staðan" tools={<Button onClick={() => { load(); onLook(); }} disabled={loading || refreshing}>{refreshing && !loading ? 'Athuga…' : 'Endurhlaða'}</Button>}>
      {loading ? <p className="a-muted">Sæki upplýsingar um þjóninn</p> : error ? <Notice text={error} /> : info && st && (
        <div className="a-stack">
          {/* as the game lists a server: its picture, its name, what it runs, how many are in and how well it is heard */}
          <div className="a-thjonn a-svart">
            <Mark />
            <div>
              <b>JOÐcraft</b>
              {info.software && <span>{info.software.name} {info.software.version}{info.ram ? `, ${info.ram} GB minni` : ''}</span>}
              {info.address && <span>{info.address}</span>}
            </div>
            <div className="a-thjonn__h">
              <p>{info.players && <span>{info.players.count}/{info.players.max}</span>}<Samband tone={st.tone} /></p>
              <Stada tone={st.tone}>{st.label}</Stada>
            </div>
          </div>
          {info.players?.list && info.players.list.length > 0 && (
            <ul className="a-inni" aria-label="Leikmenn inni">{info.players.list.map(n => <li key={n}><span className="a-holf"><PlayerHead name={n} size={32} alt="" /></span>{n}</li>)}</ul>
          )}
          <div className="a-inline">
            {ACTIONS.map(a => (
              <Button key={a.id} disabled={!!acting || busy || (a.id === 'start' ? st.tone === 'online' : st.tone === 'offline')} onClick={() => run(a)}>
                {acting === a.id ? 'Sendi' : a.label}
              </Button>
            ))}
          </div>
          <Notice text={msg} />
          {checkedAt && <p className="a-muted">Athugað kl. {formatClock(checkedAt)}, og aftur á hálfrar mínútu fresti.</p>}
        </div>
      )}
    </Panel>
  );
}
