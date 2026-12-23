'use client';

import '@/app/hendi.css';
import '@/app/umgjord.css';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { SERVER_IP } from '@/components/badlands/data';
import { copyText, modalOpen, useCrewSession, useServerStatus } from '@/components/badlands/hooks';
import { photoProps } from '@/components/badlands/photo';
import { useTabLantern } from '@/components/badlands/tabLantern';
import AdvancementToasts from '@/components/badlands/AdvancementToasts';
import PlayerHead from '@/components/badlands/PlayerHead';
import ToastHost, { toast } from '@/components/badlands/Toast';
import { useBoardNews } from '@/components/board/news';
import Belti from './Belti';
import { HLUTIR, type HlutId } from './hlutir';

/* the two things in the hotbar with a page of their own; the rest are opened on the front page */
const PAGE: Partial<Record<HlutId, string>> = { taflan: '/taflan', eftirlyst: '/crew' };
const leads = (id: HlutId) => (id === 'vistfang' ? null : PAGE[id] ?? `/#${id}`);

/** What every page beside the front page stands in: the world, dimmed as the
    game dims it behind a window, the same hotbar under the same keys, and
    the experience bar over it, filling as the page is read. */
export default function Umgjord({ held, children }: { held: HlutId; children: ReactNode }) {
  const server = useServerStatus();
  const { me } = useCrewSession();
  const { count } = useBoardNews();
  const router = useRouter();
  const path = usePathname();
  useTabLantern(server);
  const use = async (id: HlutId) => {
    if (id !== 'vistfang') return;
    toast((await copyText(SERVER_IP)) ? 'Afritað' : 'Vistfangið er', SERVER_IP);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || modalOpen()) return;
      const on = e.target instanceof HTMLElement ? e.target : null;
      if (on && (on.isContentEditable || on.closest('input, textarea, select'))) return;
      const h = HLUTIR[Number(e.key) - 1];
      if (!h) return;
      e.preventDefault();
      const to = leads(h.id);
      if (to) router.push(to); else void use(h.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  const inside = server.online ? server.players : 0;
  return (
    <div className="b u">
      <div className="u-heimur" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...photoProps('/screenshots/the-village.webp', '(max-aspect-ratio: 3/4) 90vw, 60vw')} alt="" decoding="async" />
      </div>
      <header className="u-haus">
        <Link href="/" aria-label="JOÐcraft, forsíða">JOÐcraft</Link>
        <Link href="/#eftirlyst" prefetch={false} className={`u-haus__stada${server.online ? ' is-on' : ''}`}>{server.online ? (inside ? `${inside} inni` : 'opið') : server.life === 'off' ? 'slökkt' : ''}</Link>
        {me && path !== `/crew/${me}` && <Link href={`/crew/${me}`} className="u-haus__eg" aria-label={`Veggurinn þinn, ${me}`}><PlayerHead name={me} size={32} alt="" /></Link>}
      </header>
      {children}
      <div className="h h-ramma">
        <span className="h-reynsla" aria-hidden="true" />
        <Belti held={held} counts={{ taflan: count ?? 0 }} href={leads} onUse={use} onMore={() => router.push('/#birgdir')} />
        <ToastHost />
        <AdvancementToasts />
      </div>
    </div>
  );
}
