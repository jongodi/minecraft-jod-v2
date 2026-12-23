'use client';

import Link from 'next/link';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW, STAT_TABS, isLowerBetter, type StatKey } from '@/components/badlands/data';
import { useStats, type ServerState } from '@/components/badlands/hooks';
import { sinceAt } from '@/components/badlands/night';
import { formatDaySpan } from '@/lib/format';
import type { WeekPlayer } from '@/app/api/stats/route';
import Gluggi from './Gluggi';

/* The charges that can be counted for a week, from the daily copies: a
   running total's rise between two days. */
const WEEK_OF: Partial<Record<StatKey, keyof WeekPlayer>> = {
  playTimeHours: 'playTimeHours', mobKills: 'mobKills', deaths: 'deaths', travelCm: 'travelCm',
  damageRatio: 'damageRatio', raidWins: 'raidWins', recordsPlayed: 'recordsPlayed',
};

/** Eftirlýst: what each of the crew is wanted for, as the game lists its
    statistics, and the crew themselves, each head the way to their wall. */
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
    <Gluggi title="Eftirlýst" onClose={onClose} className="h-gluggi--vid">
      <ul className="h-folk" aria-label="Hópurinn">
        {CREW.map(n => {
          const on = lower.includes(n.toLowerCase());
          return <li key={n}><Link href={`/crew/${n}`} className={on ? 'is-inni' : undefined}><PlayerHead name={n} size={48} alt="" /><span>{n}</span>{on && <em>inni</em>}</Link></li>;
        })}
      </ul>
      {rows.length === 0 ? (
        <p className="h-tomt" role="status">{stats.source === null && !stats.failed ? 'Sæki tölurnar…' : 'Engar tölur úr leiknum í augnablikinu.'}</p>
      ) : (
        <ol className="h-listi">
          {rows.map(({ tab, first, rest, week }) => (
            <li key={tab.id}>
              <Link href={`/crew/${first.name}`} className="h-listi__rod">
                <PlayerHead name={first.name} size={48} alt="" />
                <span className="h-listi__ord"><b>{first.name}</b><span>„{tab.nick}“</span><small>{tab.label}</small></span>
                <span className="h-listi__tala">{tab.unit(first.val)}</span>
              </Link>
              {rest.length > 0 && <p className="h-listi__naest">{rest.map((r, i) => <span key={r.name}>{i + 2}. {r.name} <i>{tab.unit(r.val)}</i></span>)}</p>}
              {week && <p className="h-listi__vika">Í vikunni: {week.name} <i>{tab.unit(week.val)}</i></p>}
            </li>
          ))}
        </ol>
      )}
      {stats.source && rows.length > 0 && <p className="h-smatt">{stats.source === 'live' ? 'Beint frá þjóninum' : 'Úr síðasta afriti'}{stats.cachedAt ? `, sótt ${sinceAt(stats.cachedAt)}` : ''}.{stats.week && ` Vikan er ${formatDaySpan(stats.week.from, stats.week.to)}.`}</p>}
    </Gluggi>
  );
}
