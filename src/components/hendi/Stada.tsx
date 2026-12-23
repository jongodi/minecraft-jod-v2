'use client';

import { memo, useEffect, useState } from 'react';
import type { ServerLife, ServerState } from '@/lib/server-state';
import type { PlayNightResponse } from '@/app/api/playnight/route';
import { andList, plural } from '@/lib/format';
import { CREW } from '@/components/badlands/data';
import PlayerHead from '@/components/badlands/PlayerHead';
import { WhenAt, sinceAt, untilAt, usePlayNight } from '@/components/badlands/night';
import { useMounted } from '@/components/badlands/hooks';
import { cameOf } from '@/components/badlands/signal';

/* what the bar says in each state the server can be in, and the line under it */
const SAID: Record<ServerLife, { word: string; row: string }> = {
  on:         { word: 'Kveikt á þjóninum',      row: 'enginn inni enn' },
  off:        { word: 'Slökkt á þjóninum',      row: 'enginn inni' },
  starting:   { word: 'Þjónninn er að vakna',   row: 'tekur eina til tvær mínútur' },
  restarting: { word: 'Þjónninn endurræsist',   row: 'kemur aftur eftir augnablik' },
  stopping:   { word: 'Þjónninn er að slokkna', row: 'slökkt eftir augnablik' },
  crashed:    { word: 'Þjónninn hrundi',        row: 'þarf að kveikja aftur á honum' },
  unknown:    { word: 'Náði ekki sambandi',     row: 'reyni aftur eftir smástund' },
};
const CHANGING: ServerLife[] = ['starting', 'restarting', 'stopping'];

/** The next night at the fire, as a bar of its own: how many of the crew have said yes. */
function Kvoldid({ nights, server }: { nights: PlayNightResponse; server: ServerState }) {
  const { state } = usePlayNight(nights);
  const own = useMounted();
  const night = (own ? state : nights)?.nights.find(n => n.phase !== 'over');
  const counting = night?.phase === 'chosen' || night?.phase === 'soon';
  const [, tick] = useState(0);
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => tick(m => m + 1), 30_000);
    return () => clearInterval(id);
  }, [counting]);
  if (!night) return null;
  const chosen = night.options.find(o => o.id === night.chosen) ?? null;
  const yes = chosen ? chosen.yes.length : Math.max(...night.options.map(o => o.yes.length));
  const text = night.phase === 'open' || !chosen ? `Kvöld í kortunum · ${night.options.length} ${plural(night.options.length, 'tími', 'tímar')}`
    : night.phase === 'live' ? `Kvöldið er hafið · ${cameOf(night, own && server.online ? server.list : []).length} af ${yes} komin`
    : `${WhenAt(chosen.at)}${untilAt(chosen.at) ? `, ${untilAt(chosen.at)}` : ''}`;
  const coming = chosen && night.phase !== 'open' && night.phase !== 'live' ? ` · ${yes} ${plural(yes, 'mætir', 'mæta')}` : '';
  return (
    <a href="#kvold" className="h-stada__kvold">
      {/* told from the clock, which the server read before the browser does: put up anew once the page is the browser's */}
      <span key={own ? 'own' : 'drawn'} suppressHydrationWarning>{text}<span className="h-stada__fjoldi">{coming}</span></span>
      <span className="h-stika h-stika--bal" style={{ '--part': yes / CREW.length } as React.CSSProperties} aria-hidden="true" />
    </a>
  );
}

/** The boss bar: whether the server is on and who is in, and under it the
    next night. Both lead to where the same is said in full. */
function Stada({ server, nights }: { server: ServerState; nights: PlayNightResponse }) {
  const own = useMounted();
  const { life, online, list, players, max, lastOnline } = server;
  const said = life ? SAID[life] : { word: 'Athuga stöðuna', row: '' };
  const lower = list.map(n => n.toLowerCase());
  const inside = CREW.filter(n => lower.includes(n.toLowerCase()));
  /* one or two by name, more by their heads: three names are wider than a phone */
  const row = online && players > 0 ? (inside.length && inside.length < 3 ? `${andList(inside)} ${plural(inside.length, 'er inni', 'eru inni')}` : `${players} inni`)
    /* when it last burned is told from the clock, so only once the page is the browser's */
    : life === 'off' && lastOnline && own ? (lastOnline.names?.length ? `${andList(lastOnline.names)} ${plural(lastOnline.names.length, 'var', 'voru')} síðast inni ${sinceAt(lastOnline.at)}` : `síðast kveikt ${sinceAt(lastOnline.at)}`)
    : said.row;
  return (
    <div className="h-stada">
      <a href="#eftirlyst" className={`h-stada__thjonn${online ? ' is-on' : ''}${life && CHANGING.includes(life) ? ' is-changing' : ''}`}>
        <span role="status" aria-live="polite">{said.word}</span>
        <span className="h-stika" style={{ '--part': online ? Math.max(0.12, players / Math.max(1, Math.min(max, CREW.length))) : 0 } as React.CSSProperties} aria-hidden="true" />
        <span key={own ? 'own' : 'drawn'} className="h-stada__rod" suppressHydrationWarning>
          {online && inside.map(n => <PlayerHead key={n} name={n} size={16} alt={inside.length < 3 ? '' : n} />)}{row}
        </span>
      </a>
      <Kvoldid nights={nights} server={server} />
    </div>
  );
}
export default memo(Stada);
