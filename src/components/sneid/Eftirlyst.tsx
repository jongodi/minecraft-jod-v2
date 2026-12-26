'use client';

import '@/app/herbergi.css';

import Link from 'next/link';
import PlayerHead from '@/components/badlands/PlayerHead';
import { CREW, STAT_TABS, type StatKey } from '@/components/badlands/data';
import { hardest, orderOn, outlaws } from '@/components/badlands/outlaws';
import { useStats, type ServerState } from '@/components/badlands/hooks';
import { sinceAt } from '@/components/badlands/night';
import { formatDaySpan } from '@/lib/format';
import type { WeekPlayer } from '@/app/api/stats/route';
import Herbergi from './Herbergi';
import Tengill from './Tengill';

/* The charges that can be counted for a week, from the daily copies: a
   running total's rise between two days. */
const WEEK_OF: Partial<Record<StatKey, keyof WeekPlayer>> = {
  playTimeHours: 'playTimeHours', mobKills: 'mobKills', deaths: 'deaths', travelCm: 'travelCm',
  damageRatio: 'damageRatio', raidWins: 'raidWins', recordsPlayed: 'recordsPlayed',
};

/** The number on a sign: the figures large and what they count small, and a
    figure never parted from its unit, so „5 d. 19 klst.“ breaks between the two or not at all. */
function Tala({ children }: { children: string }) {
  return [...children.matchAll(/([\d.,×]+)\s*([^\d]*)/g)].map(([, n, u], i) => <span key={i}>{i > 0 && ' '}{n}{u && <small> {u.trim()}</small>}</span>);
}

/** Harðhausar: the crew's heads along the wall, each the way to their own
    wall, and under them a head on a plaque for every record of the game's:
    whoever holds it, and on the sign beside it the number, as large as it
    comes, what they are called for it, and the two who come after. Whoever
    holds the most of them hangs first and largest, with all they are called:
    Harðasti hausinn á JOÐ. */
export default function Eftirlyst({ server, onClose }: { server: ServerState; onClose: () => void }) {
  const stats = useStats();
  const lower = server.online ? server.list.map(n => n.toLowerCase()) : [];
  const rows = STAT_TABS.flatMap(tab => {
    const top = orderOn(tab.id, stats.players, stats.titles).slice(0, 3);
    const key = WEEK_OF[tab.id];
    const week = key && stats.week ? stats.week.players.map(p => ({ name: p.username, val: p[key] as number })).filter(r => r.val > 0).sort((a, b) => b.val - a.val)[0] ?? null : null;
    return top.length ? [{ tab, first: top[0], rest: top.slice(1), week }] : [];
  });
  const top = hardest(outlaws(stats.players, stats.titles));
  const held = top ? rows.filter(r => top.led.includes(r.tab.id)) : [];
  return (
    <Herbergi id="eftirlyst" onClose={onClose}>
      <Tengill />
      <ul className="sn-hausar" aria-label="Hópurinn">
        {CREW.map(n => {
          const on = lower.includes(n.toLowerCase());
          return <li key={n}><Link href={`/crew/${n}`} className={on ? 'is-inni' : undefined}><PlayerHead name={n} size={64} alt="" /><span>{n}</span>{on && <em>inni</em>}</Link></li>;
        })}
      </ul>
      {rows.length === 0 ? (
        <p className="sn-tomt" role="status">{stats.source === null && !stats.failed ? 'Sæki tölurnar…' : 'Engar tölur úr leiknum í augnablikinu.'}</p>
      ) : (
        <ol className="sn-spjold" data-hengt>
          {top && (
            <li className="sn-hardhaus sn-hardhaus--mestur">
              <Link href={`/crew/${top.name}`}>
                <PlayerHead name={top.name} size={85} platti alt="" />
                <strong>Harðasti hausinn á{'\u00A0'}JOÐ</strong>
                <span className="sn-hardhaus__nafn">{top.name}</span>
                <b>{held.length} met af {rows.length}</b>
              </Link>
              <p>{held.map(({ tab, first }) => <span key={tab.id}><span>{tab.nick}</span> <i>{tab.unit(first.value)}</i></span>)}</p>
            </li>
          )}
          {rows.map(({ tab, first, rest, week }) => (
            <li key={tab.id} className="sn-hardhaus">
              <Link href={`/crew/${first.name}`}>
                <PlayerHead name={first.name} size={85} platti alt="" />
                <strong><Tala>{tab.unit(first.value)}</Tala></strong>
                <span className="sn-hardhaus__nafn">{first.name}, <span>„{tab.nick}“</span></span>
                <b>{tab.label}</b>
              </Link>
              {(rest.length > 0 || week) && (
                <p>
                  {rest.map((r, i) => <span key={r.name}><span>{i + 2}. {r.name}</span> <i>{tab.unit(r.value)}</i></span>)}
                  {week && <span><span>Í vikunni: {week.name}</span> <i>{tab.unit(week.val)}</i></span>}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      {stats.titles && <p className="sn-smatt">Verndarinn, Þyrnirós, Ódauðlegi, Berserkurinn og Boxpúðinn eru titlarnir úr leiknum: þau sem bera þá þar eiga þá hér.</p>}
      {stats.source && rows.length > 0 && <p className="sn-smatt">{stats.source === 'live' ? 'Beint frá þjóninum' : 'Úr síðasta afriti'}{stats.cachedAt ? `, sótt ${sinceAt(stats.cachedAt)}` : ''}.{stats.week && ` Vikan er ${formatDaySpan(stats.week.from, stats.week.to).replace(/\.$/, '')}.`}</p>}
    </Herbergi>
  );
}
