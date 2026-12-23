'use client';

import '@/app/herbergi.css';

import Link from 'next/link';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW, STAT_TABS, isLowerBetter, type StatKey } from '@/components/badlands/data';
import { useStats, type ServerState } from '@/components/badlands/hooks';
import { sinceAt } from '@/components/badlands/night';
import { formatDaySpan } from '@/lib/format';
import type { WeekPlayer } from '@/app/api/stats/route';
import Herbergi from './Herbergi';

/* The charges that can be counted for a week, from the daily copies: a
   running total's rise between two days. */
const WEEK_OF: Partial<Record<StatKey, keyof WeekPlayer>> = {
  playTimeHours: 'playTimeHours', mobKills: 'mobKills', deaths: 'deaths', travelCm: 'travelCm',
  damageRatio: 'damageRatio', raidWins: 'raidWins', recordsPlayed: 'recordsPlayed',
};

/** Eftirlýst: the crew's heads along the wall, each the way to their own
    wall, and under them a poster for everything one of them is wanted for. */
export default function Eftirlyst({ server, onClose }: { server: ServerState; onClose: () => void }) {
  const stats = useStats();
  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const rows = STAT_TABS.flatMap(tab => {
    const top = stats.players.map(p => ({ name: p.username, val: p[tab.id] ?? 0 })).filter(r => r.val > 0)
      .sort((a, b) => (isLowerBetter(tab.id) ? a.val - b.val : b.val - a.val)).slice(0, 3);
    const key = WEEK_OF[tab.id];
    const week = key && stats.week ? stats.week.players.map(p => ({ name: p.username, val: p[key] as number })).filter(r => r.val > 0).sort((a, b) => b.val - a.val)[0] ?? null : null;
    return top.length ? [{ tab, first: top[0], rest: top.slice(1), week }] : [];
  });
  return (
    <Herbergi id="eftirlyst" onClose={onClose}>
      <ul className="sn-hausar" aria-label="Hópurinn">
        {CREW.map(n => {
          const on = lower.includes(n.toLowerCase());
          return <li key={n}><Link href={`/crew/${n}`} className={on ? 'is-inni' : undefined}><PlayerHead name={n} size={64} alt="" /><span>{n}</span>{on && <em>inni</em>}</Link></li>;
        })}
      </ul>
      {rows.length === 0 ? (
        <p className="sn-tomt" role="status">{stats.source === null && !stats.failed ? 'Sæki tölurnar…' : 'Engar tölur úr leiknum í augnablikinu.'}</p>
      ) : (
        <ol className="sn-spjold">
          {rows.map(({ tab, first, rest, week }) => (
            <li key={tab.id} className="sn-eftirlystur">
              <Link href={`/crew/${first.name}`}>
                <span className="sn-eftirlystur__ord">Eftirlýst</span>
                <b>{tab.label}</b>
                <PlayerHead name={first.name} size={96} alt="" />
                <span className="sn-eftirlystur__nafn">{first.name}</span>
                <span className="sn-eftirlystur__vid">„{tab.nick}“</span>
                <strong>{tab.unit(first.val)}</strong>
              </Link>
              {(rest.length > 0 || week) && (
                <p>
                  {rest.map((r, i) => <span key={r.name}>{i + 2}. {r.name} <i>{tab.unit(r.val)}</i></span>)}
                  {week && <span className="sn-eftirlystur__vika">Í vikunni: {week.name} <i>{tab.unit(week.val)}</i></span>}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      {stats.source && rows.length > 0 && <p className="sn-smatt">{stats.source === 'live' ? 'Beint frá þjóninum' : 'Úr síðasta afriti'}{stats.cachedAt ? `, sótt ${sinceAt(stats.cachedAt)}` : ''}.{stats.week && ` Vikan er ${formatDaySpan(stats.week.from, stats.week.to)}.`}</p>}
    </Herbergi>
  );
}
