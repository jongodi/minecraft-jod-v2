'use client';

import '@/app/sneid.css';
import '@/app/umgjord.css';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { preload } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { modalOpen, useCrewSession, useServerStatus } from '@/components/badlands/hooks';
import { useTabLantern } from '@/components/badlands/tabLantern';
import AdvancementToasts from '@/components/badlands/AdvancementToasts';
import PlayerHead from '@/components/badlands/PlayerHead';
import ToastHost from '@/components/badlands/Toast';
import { useBoardNews } from '@/components/board/news';
import Jardlag from './Jardlag';
import { LJOS_STRAX, RUM, SIDA, ljosNu, type RumId } from './rum';

/* the board is a page, and the crew has one beside its room; the rest are gone into from the front page */
const PAGE: Partial<Record<RumId, string>> = { ...SIDA, eftirlyst: '/crew' };
const leads = (id: RumId) => PAGE[id] ?? `/#${id}`;

/* where the ground is drawn from the piece of it cut for a phone (umgjord.css) */
const NARROW = '(max-width: 440px)';
/* on the server there is nothing to lay out, and React says so of a layout effect there */
const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const hourNow = () => { const d = new Date(); return d.getUTCHours() + d.getUTCMinutes() / 60; };

/** What every page beside the front page stands in: the ground under the
    town. The town itself stands on the horizon in the light of the hour, the
    rock gets deeper as the page is read, and the same strip of rooms is at
    the foot, under the same keys. */
export default function Umgjord({ here, children }: { here: RumId; children: ReactNode }) {
  const server = useServerStatus();
  const { me } = useCrewSession();
  const { count } = useBoardNews();
  const router = useRouter();
  const path = usePathname();
  useTabLantern(server);
  for (const [part, media] of [['-h', NARROW], ['', `not all and ${NARROW}`]]) for (const f of ['gras', 'berg']) preload(`/sneid/rum/${f}${part}.avif`, { as: 'image', type: 'image/avif', fetchPriority: 'high', media });
  /* The page may have been drawn hours ago, so the light is read here: by the
     script below while the page is read, before anything of it is painted,
     and by this for a visit from inside the site and as the evening goes on. */
  const page = useRef<HTMLDivElement>(null);
  useEarly(() => {
    const read = () => { if (page.current) page.current.dataset.ljos = ljosNu(hourNow()); };
    read();
    const id = setInterval(read, 300_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || modalOpen()) return;
      const on = e.target instanceof HTMLElement ? e.target : null;
      if (on && (on.isContentEditable || on.closest('input, textarea, select'))) return;
      const r = RUM[Number(e.key) - 1];
      if (!r) return;
      e.preventDefault();
      router.push(leads(r.id));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  const state = server.online ? (server.players ? `${server.players} inni` : 'þjónninn er opinn') : server.life === 'off' ? 'slökkt á þjóninum' : '';
  return (
    <div className="b u" ref={page} data-ljos="dagur" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LJOS_STRAX }} />
      <div className="u-utsyni" aria-hidden="true" /><div className="u-jord" aria-hidden="true" />
      <header className="u-haus">
        <Link href="/" aria-label="JOÐcraft, forsíða">JOÐcraft</Link>
        {state && <Link href="/#eftirlyst" prefetch={false} className={`u-haus__stada${server.online ? ' is-on' : ''}`}>{state}</Link>}
        {me && path !== `/crew/${me}` && <Link href={`/crew/${me}`} className="u-haus__eg" aria-label={`Veggurinn þinn, ${me}`}><PlayerHead name={me} size={32} alt="" /></Link>}
      </header>
      {children}
      <div className="sn sn--ramma">
        <Jardlag here={here} news={count ?? 0} href={leads} link={Link} />
        <ToastHost />
        <AdvancementToasts />
      </div>
    </div>
  );
}
