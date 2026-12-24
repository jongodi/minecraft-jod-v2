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

/* what is said in each state the server can be in, and the line under it */
const SAID: Record<ServerLife, { word: string; row: string }> = {
  on:         { word: 'Kveikt á þjóninum',      row: 'enginn inni enn' },
  off:        { word: 'Slökkt á þjóninum',      row: 'enginn inni' },
  starting:   { word: 'Þjónninn er að vakna',   row: 'tekur eina til tvær mínútur' },
  restarting: { word: 'Þjónninn endurræsist',   row: 'kemur aftur eftir augnablik' },
  stopping:   { word: 'Þjónninn er að slokkna', row: 'slökkt eftir augnablik' },
  crashed:    { word: 'Þjónninn hrundi',        row: 'þarf að kveikja aftur á honum' },
  unknown:    { word: 'Náði ekki sambandi',     row: 'reyni aftur eftir smástund' },
};

/** The next night at the fire, in a line: when, and how many of the crew have said yes. */
export function useNightLine(nights: PlayNightResponse, server: ServerState): { when: string; who: string } | null {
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
  if (night.phase === 'open' || !chosen) return { when: 'Kvöld í kortunum', who: `${night.options.length} ${plural(night.options.length, 'tími', 'tímar')}` };
  if (night.phase === 'live') return { when: 'Kvöldið er hafið', who: `${cameOf(night, own && server.online ? server.list : []).length} af ${yes} komin` };
  const until = untilAt(chosen.at);
  return { when: `${WhenAt(chosen.at)}${until ? `, ${until}` : ''}`, who: `${yes} ${plural(yes, 'mætir', 'mæta')}` };
}

/** Whether the server is on and who is in, up in the corner; it leads to the crew. */
function Stada({ server, night }: { server: ServerState; night: ReturnType<typeof useNightLine> }) {
  const own = useMounted();
  const { life, online, list, players, lastOnline } = server;
  const said = life ? SAID[life] : { word: 'Athuga stöðuna', row: '' };
  const lower = list.map(n => n.toLowerCase());
  const inside = CREW.filter(n => lower.includes(n.toLowerCase()));
  /* one or two by name, more by their heads. On a phone the button is beside it: there two names are too wide, and so is all of when it went out */
  const stutt = online && inside.length === 2 ? `${players} inni` : life === 'off' && lastOnline && own ? `síðast ${sinceAt(lastOnline.at).replace(/^(?!í (?:dag|gær))(.*) kl\..*$/, '$1')}` : null;
  const row = online && players > 0 ? (inside.length && inside.length < 3 ? `${andList(inside)} ${plural(inside.length, 'er inni', 'eru inni')}` : `${players} inni`)
    /* when it last burned is told from the clock, so only once the page is the browser's */
    : life === 'off' && lastOnline && own ? (lastOnline.names?.length ? `${andList(lastOnline.names)} ${plural(lastOnline.names.length, 'var', 'voru')} síðast inni ${sinceAt(lastOnline.at)}` : `síðast kveikt ${sinceAt(lastOnline.at)}`)
    : said.row;
  return (
    <div className="sn-stada">
      <a href="#eftirlyst" className={online ? 'is-on' : undefined}>
        {/* with somebody in, the heads say that it is on */}
        <span className={online && players > 0 ? 'sn-falid' : 'sn-stada__ord'} role="status" aria-live="polite">{said.word}</span>
        <span key={own ? 'own' : 'drawn'} className="sn-stada__rod" suppressHydrationWarning>
          {online && inside.map(n => <PlayerHead key={n} name={n} size={24} alt={inside.length < 3 ? '' : n} />)}{stutt ? <><span className="sn-vitt">{row}</span><span className="sn-mjott">{stutt}</span></> : row}
        </span>
      </a>
      {/* told from the clock, which the server read before the browser does */}
      {night && <a key={own ? 'k' : 'd'} href="#kvold" className="sn-stada__kvold" suppressHydrationWarning>{night.when}<i>, {night.who}</i></a>}
    </div>
  );
}
export default memo(Stada);
