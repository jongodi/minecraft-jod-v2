'use client';

import '@/app/sneid.css';
import '@/app/umgjord.css';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { modalOpen, useCrewSession, useServerStatus } from '@/components/badlands/hooks';
import { useTabLantern } from '@/components/badlands/tabLantern';
import AdvancementToasts from '@/components/badlands/AdvancementToasts';
import PlayerHead from '@/components/badlands/PlayerHead';
import ToastHost from '@/components/badlands/Toast';
import { useBoardNews } from '@/components/board/news';
import Jardlag from './Jardlag';
import { RUM, type RumId } from './rum';

/* the two rooms with a page of their own; the rest are gone into from the front page */
const PAGE: Partial<Record<RumId, string>> = { taflan: '/taflan', eftirlyst: '/crew' };
const leads = (id: RumId) => PAGE[id] ?? `/#${id}`;

/** What every page beside the front page stands in: the ground under the
    town. The grass is at the top, the rock gets deeper as the page is read,
    and the same strip of rooms is at the foot, under the same keys. */
export default function Umgjord({ here, children }: { here: RumId; children: ReactNode }) {
  const server = useServerStatus();
  const { me } = useCrewSession();
  const { count } = useBoardNews();
  const router = useRouter();
  const path = usePathname();
  useTabLantern(server);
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
    <div className="b u">
      <div className="u-jord" aria-hidden="true" />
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
