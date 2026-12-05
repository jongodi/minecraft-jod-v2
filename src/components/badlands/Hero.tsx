'use client';

import { plural } from '@/lib/format';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { NONE_AWAKE, Rider } from './Figure';
import CopyAddress from './CopyAddress';
import Logotype from './Logotype';
import { useBoardNews } from '@/components/board/news';
import StatusLantern from './StatusLantern';
import { NightLine } from './NightLine';
import { usePlayNight, useSignal } from './night';
import { isLive, useAway, type ServerState } from './hooks';
import type { Season } from '@/lib/season';
import type { PlayNightResponse } from '@/app/api/playnight/route';
import { YuleLad } from './Season';
import { CREW, WORLD_BORN } from './data';
import { beyond, useRoster } from './roster';

/* The title screen's splash: what the game tilts in yellow over its logo,
   one line picked at random each time the title screen comes up. These are
   facts about this world, in the game's exclaiming voice; what is true
   tonight (who is in, a night planned) is picked first when there is any.
   It pops as it comes, as the game's swells, once rather than for as long
   as the page is open; a press brings the next, so every fact can be read.
   None repeats the line printed just above the name (eight friends, since
   2024, by invitation): a splash is a fact the visitor has not read yet. */
const SPLASHES = ['Aldrei endurræst!', 'Eigin gagnapakkar!', 'Útlitspakki fylgir!', 'Heimurinn í þrívídd!', 'Ofar skýjunum!'];
/* the hotbar's keys, one to a door (AddressBar.tsx), said only where there is likely a keyboard to press them on */
const KEYS_SPLASH = 'Ýttu á 1, 2 eða 3!';

const shuffled = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

/* What is true tonight stands in the round as itself, and is said as it
   stands when it comes up: the count of who is in was written once from the
   page's first answer, which can be hours old, and said "3 inni núna!" all
   evening to a page whose lantern had long since gone dark. */
const INSIDE = 'inside';
const PLANNED = 'planned';

/* "Heimurinn tveggja ára í dag!" on the day the world was born (data.ts), said first */
function birthdayLine(now: Date): string | null {
  if (!WORLD_BORN) return null;
  const born = new Date(WORLD_BORN);
  if (born.getUTCMonth() !== now.getUTCMonth() || born.getUTCDate() !== now.getUTCDate()) return null;
  const years = now.getUTCFullYear() - born.getUTCFullYear();
  const word = ['', 'eins', 'tveggja', 'þriggja', 'fjögurra', 'fimm', 'sex', 'sjö', 'átta', 'níu', 'tíu'][years] ?? String(years);
  return years >= 1 ? `Heimurinn ${word} ${plural(years, 'árs', 'ára')} í dag!` : null;
}

function Splash({ inside, planned, live, facts }: { inside: number; planned: boolean; live: boolean; facts: string[] }) {
  /* picked in the browser, once: a pick in the server's markup would differ
     from the browser's. The first as the game picks it, the rest in a
     shuffled round, so a press never brings the same line twice running. */
  const [lines, setLines] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const tonight = [
      ...(live && inside > 0 ? [INSIDE] : []),
      ...(planned ? [PLANNED] : []),
    ];
    const keys = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? [KEYS_SPLASH] : [];
    /* the fixed lines, and the world's own numbers counted on the server (home-data.ts) */
    const lines = [...SPLASHES, ...facts, ...keys];
    const all = [INSIDE, PLANNED, ...lines];
    const birthday = birthdayLine(new Date());
    const first = birthday ?? shuffled(tonight.length > 0 && Math.random() < 0.6 ? tonight : lines)[0];
    setLines([first, ...shuffled(all.filter(l => l !== first))]);
  // the title screen picks once, as the game does
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!lines) return null;
  /* tonight's lines only while they are true, the count as it stands */
  const shown = lines.filter(l => (l !== INSIDE || (live && inside > 0)) && (l !== PLANNED || planned));
  const pick = shown[at % shown.length];
  const line = pick === INSIDE ? `${inside} inni núna!` : pick === PLANNED ? 'Spilakvöld á dagskrá!' : pick;
  return (
    <span className="b-hero__splash">
      <button type="button" className="b-hero__splashbtn" onClick={() => setAt(v => v + 1)}>
        {/* keyed, so each line pops as it comes */}
        <span key={at} className="b-hero__splashword">{line}</span>
      </button>
    </span>
  );
}

/* How many of the crew stand on the clouds: three on a wide screen, two on
   a phone (badlands.css hides the third), and a count for the rest. */
const ON_CLOUDS = 3;

/* The crew who are in stand on the near edge of the cloud layer, right of
   the name, their name tags over them as the game floats them. One who
   comes in while the page is looked at climbs up onto the clouds; one who
   goes out climbs down. Phantoms circle over whoever has gone three of the
   game's days without a bed, as the sky darkens. */
function Perch({ names, known, awake }: { names: string[]; known: boolean; awake: Record<string, number> }) {
  const { roster, settle } = useRoster(names, known);
  if (roster.length === 0) return null;
  const shown = roster.slice(0, ON_CLOUDS);
  const wide = beyond(names.length, shown);
  const narrow = beyond(names.length, shown.slice(0, 2));
  return (
    <div className="b-perch">
      {shown.map(r => <Rider key={r.name} name={r.name} phase={r.phase} onWalked={settle} awake={awake[r.name.toLowerCase()]} className="b-perch__one" />)}
      {narrow > 0 && <span className="b-nametag b-perch__more b-perch__more--narrow">+{narrow}</span>}
      {wide > 0 && <span className="b-nametag b-perch__more b-perch__more--wide">+{wide}</span>}
    </div>
  );
}

/* Reykmerki: on the day a fire is lit for, the signal fire burns somewhere
   under the clouds and its column of smoke comes up through them beside the
   J, so the day is said before a word is read. The game's square puffs, as
   the footer's fire sends them (badlands.css, .b-fire__smoke). */
const PUFFS = [0, 1, 2, 3, 4, 5, 6, 7];
function Signal() {
  return (
    <span className="b-hero__signal" aria-hidden="true">
      <span className="b-fire b-fire--signal is-signal"><span className="b-fire__smoke">{PUFFS.map(i => <i key={i} style={{ ['--i' as string]: i }} />)}</span></span>
    </span>
  );
}

/* `sleepless`: who has gone three of the game's days without a bed, counted
   on the server (src/lib/home-data.ts), so the phantoms over them are in the
   page's markup and nothing is asked for to draw them. `signal`: whether the
   signal stood by the clock the page was drawn with, worked out there too,
   so the browser's first drawing over the markup says the same */
function Hero({ server, season, nights, packs, facts = [], sleepless = NONE_AWAKE, signal: drawn = false }: { server: ServerState; season: Season; nights?: PlayNightResponse; packs: number; facts?: string[]; sleepless?: Record<string, number>; signal?: boolean }) {
  /* someone's home: the server is up and somebody is in it */
  const home = server.online === true && server.players > 0;
  /* one list for as long as the same names are in */
  const names = server.online ? server.list.map(n => n.toLowerCase()).join('|') : '';
  const inside = useMemo(() => (names ? CREW.filter(n => names.split('|').includes(n.toLowerCase())) : []), [names]);
  /* the names are a live answer, so a change in them is someone coming or going (isLive) */
  const known = isLive(server);
  /* the fires as they stand now, not as the page was drawn */
  const { state: tonight } = usePlayNight(nights);
  /* the day of a fire, the smoke comes up through the clouds: drawn first as
     the page was, then told by the browser's clock at each answer of the
     nights (useSignal, signal.ts) */
  const signal = useSignal(tonight ?? nights, drawn);
  /* scrolled past, the hero's figures and smoke hold still (useAway) */
  const root = useRef<HTMLElement>(null);
  useAway(root);
  /* what is new on the board, on its button as on its slot in the hotbar */
  const fresh = useBoardNews().count ?? 0;
  return (
    <section ref={root} id="top" className="b-hero" aria-label="Titilskjár">
      {/* The title screen. Behind it the world itself, as the game puts its
          panorama behind its own: Nýibær at night, drifting slowly across.
          Over it the name built of blocks with the splash on its corner, the
          one line that says what this is, and the menu: the address (the one
          action) and the four ways in. Beside the menu the server as the
          game lists one, with the crew who are in standing on it. Scrolling
          on is the evening coming down over the panorama, and then the
          world. */}
      <div className="b-hero__pano" aria-hidden="true">
        <div className="b-hero__panoimg">
          <Image src="/screenshots/night-sky.webp" alt="" fill loading="eager" fetchPriority="high" sizes="130vw" />
        </div>
      </div>
      {signal && <Signal />}
      <div className="b-wrap b-hero__stage">
        <div className="b-hero__title">
          <h1 className="b-hero__mark">
            <span className="b-visually-hidden">JOÐ</span>
            <Logotype home={home} />
          </h1>
          <Splash inside={inside.length} planned={(tonight?.nights ?? []).some(n => n.phase !== 'over')} live={known} facts={facts} />
        </div>
        {/* one line says what this is and who it is for; the resource pack is the shelf's to mention */}
        <p className="b-hero__sub">Minecraft-heimur átta vina síðan sumarið 2024. Aðeins fyrir boðsgesti.</p>
        <div className="b-hero__deck">
          <nav className="b-menu" aria-label="Valmynd">
            <CopyAddress className="b-menu__play" />
            <a href="#heimur" className="b-menu__btn">Heimurinn</a>
            <a href="#taflan" className="b-menu__btn">
              Taflan
              {fresh > 0 && <span className="b-news" aria-hidden="true">{fresh > 99 ? '99+' : fresh}</span>}
              {fresh > 0 && <span className="b-visually-hidden">, {fresh} {plural(fresh, 'nýtt', 'ný')}</span>}
            </a>
            <a href="#hopur" className="b-menu__btn">Eftirlýst</a>
            <a href="#hillan" className="b-menu__btn">Á hillunni</a>
          </nav>
          <div className="b-hero__server">
            <div className="b-hero__floor">
              <Perch names={inside} known={known} awake={sleepless} />
              <YuleLad season={season} spot="clouds" />
            </div>
            <StatusLantern server={server} packs={packs} habit={tonight?.habit ?? nights?.habit ?? null} />
            <NightLine initial={nights} />
            <YuleLad season={season} spot="hero" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Memoised: the home page also re-renders when the lit door and the open
   room change, and this section reads neither. */
export default memo(Hero);
