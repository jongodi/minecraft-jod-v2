'use client';

import PlayerHead from './PlayerHead';
import { CREW, SITE_NAME } from './data';
import { Mark } from './Bits';
import { useAgo, type ServerState } from './hooks';
import { sinceAt, DAYS_PLURAL, clockHour } from './night';
import type { ServerLife } from '@/lib/server-state';
import type { NightHabit } from '@/lib/play-night-view';

/** "logar oftast á fimmtudagskvöldum", or on that day before the hour, "logar oftast í kvöld kl. 20" */
function usualLine(h: NightHabit, now: Date): string {
  if (now.getUTCDay() === h.weekday && now.getUTCHours() < h.hour) return `logar oftast í kvöld ${clockHour(h.hour)}`;
  return `logar oftast á ${DAYS_PLURAL[h.weekday]}`;
}
import { andList, formatDate, plural } from '@/lib/format';

/* What the lantern says in each state the server can be in: the word in
   the pixel face, a line under it, and how the lantern burns. A server on
   its way up or down is kindling: a small unsteady flame behind the glass. */
const SAID: Record<ServerLife, { word: string; row: string; burn: 'lit' | 'kindling' | 'dark' }> = {
  on:         { word: 'Kveikt á þjóninum',      row: '',                               burn: 'lit' },
  off:        { word: 'Slökkt á þjóninum',      row: 'enginn inni',                    burn: 'dark' },
  starting:   { word: 'Þjónninn er að vakna',   row: 'tekur eina til tvær mínútur',    burn: 'kindling' },
  restarting: { word: 'Þjónninn endurræsist',   row: 'kemur aftur eftir augnablik',    burn: 'kindling' },
  stopping:   { word: 'Þjónninn er að slokkna', row: 'slökkt eftir augnablik',         burn: 'kindling' },
  crashed:    { word: 'Þjónninn hrundi',        row: 'þarf að kveikja aftur á honum',  burn: 'dark' },
  unknown:    { word: 'Náði ekki sambandi',     row: 'reyni aftur eftir smástund',     burn: 'dark' },
};

/* The moment of the last answer is said only once it is stale: two polls
   missed. Every minute it was "rétt í þessu" or "fyrir 40 sek.", which said
   nothing a lit or dark lantern did not. */
const STALE_MS = 120_000;
/* The version as a player picks it in the launcher: the server's build
   number in brackets after it ("26.3 (182)") is the host's, not theirs. */
const launcherVersion = (v: string) => v.replace(/\s*\([^)]*\)\s*$/, '');

/** The server's own light. Lit with the player count and the heads of who is
    in when the server is up, kindling while it is on its way up or down, dark
    and labelled when it is not, and it opens the crew's room, where the same
    people are shown by name. Under it, on the same plate, the version the
    game is opened in and what is on the shelf, which is the shelf's way in:
    the shelf is a room without a door in the bar (data.ts). Plain anchors:
    the hash is what opens a room, so they work before the page's script has
    run and from any other page as /#hopur and /#hillan.
    `packs` is what the shelf holds, counted on the server (home-data.ts). */
export default function StatusLantern({ server, packs, habit }: { server: ServerState; packs: number; habit?: NightHabit | null }) {
  const { online, life, players, list, version, lastOnline, onSince, versionSince, checkedAt } = server;
  /* the crew's habit, said by a dark lantern: on the usual day before the usual hour, that it is tonight */
  const usual = habit ? usualLine(habit, new Date()) : '';
  /* '' until the page has hydrated (useAgo), so the first render matches the markup however old the cached page is */
  const ago = useAgo(checkedAt);
  const stale = ago !== '' && checkedAt !== null && Date.now() - checkedAt >= STALE_MS;
  const said = life ? SAID[life] : null;
  const word = said?.word ?? 'Athuga stöðuna';
  const burn = said?.burn ?? null;
  const state = burn === 'lit' ? ' is-on' : burn === 'kindling' ? ' is-kindling' : burn === 'dark' ? ' is-off' : '';
  const lower = list.map(n => n.toLowerCase());
  const inside = CREW.filter(n => lower.includes(n.toLowerCase()));
  /* a dark lantern says when it last burned, and shows who was in then */
  const last = life === 'off' && lastOnline ? lastOnline : null;
  const heads = online ? inside : (last?.names ?? []);
  /* The link is named by what it shows, word for word, and by where it leads:
     a label written beside the text drifted from it (the moment it was
     checked was on the screen but not in the name). */
  return (
    <div className={`b-status${state}`}>
      <a href="#hopur" className="b-status__link">
      {/* The server as the game lists one: its icon, its name over the
          line it gives, and the bars of its connection: all five in grass
          while it is up, flickering in the lamp while it wakes or goes
          down, dark with the redstone cross when out. */}
      <span className="b-status__icon" aria-hidden="true"><Mark /></span>
      <span className="b-status__ping" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} style={{ ['--i' as string]: i }} />)}</span>
      <span className="b-status__text">
        <span className="b-status__name">{SITE_NAME}</span>
        <span className="b-status__word" role="status" aria-live="polite">{word}</span>
        {/* How stale the answer is, and "í dag" or "í gær", are told from the
            clock, which the server read before the browser does. React keeps
            the server's words in a node that suppresses the warning, so the
            row is put up anew once the page is the browser's (`ago` is ''
            until then): a page kept from last night went on saying "síðast
            kveikt í dag" the morning after. */}
        <span key={ago === '' ? 'drawn' : 'own'} className="b-status__row" suppressHydrationWarning>
          {!said ? 'bíð eftir svari' :
           online ? (players === 0 ? 'enginn inni enn, en það er opið' : <>inni núna: <b>{players}</b></>) :
           last ? `síðast kveikt ${sinceAt(last.at)}` :
           said.row}
          {/* a lit lantern says since when it burns; a dark one, when the crew usually light it */}
          {online && onSince ? ` · kveikt ${sinceAt(onSince)}` : ''}
          {!online && (life === 'off' || life === 'crashed') && usual ? ` · ${usual}` : ''}
          {stale && ago && burn !== 'kindling' ? `, athugað ${ago}` : ''}
        </span>
        {heads.length > 0 && (
          <span className="b-status__row b-status__meta">
            <span className={`b-status__heads b-tip${online ? '' : ' b-status__heads--then'}`} data-tip={`${online ? 'inni' : 'síðast inni'}: ${andList(heads)}`} aria-hidden="true">
              {heads.map(n => <PlayerHead key={n} name={n} size={16} />)}
            </span>
          </span>
        )}
        <span className="b-visually-hidden">. Sjá hver er inni og eftirlýsingaspjöldin.</span>
      </span>
      </a>
      {/* the version a player opens the game in, and the shelf: the packs are
          part of what the server is, and the word that can be pressed is lit */}
      <a href="#hillan" className="b-status__shelf">
        {version && (
          <span className="b-nowrap">
            Minecraft {launcherVersion(version)} · Java
            {/* the game moved to this version within the week: the board's own paper tag, the way it marks what came since last time */}
            {versionSince && <span className="t-new b-status__new">Nýtt<span className="b-visually-hidden">: ný útgáfa síðan {formatDate(versionSince)}</span></span>}
          </span>
        )}
        <span className="b-nowrap">{packs} {plural(packs, 'gagnapakki', 'gagnapakkar')} <b className="b-status__shelfword">á hillunni</b></span>
      </a>
    </div>
  );
}
