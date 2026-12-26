'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { lostRoom } from '@/components/badlands/lost';
import Mynd from '@/components/sneid/Mynd';
import Klefi, { type Klefamynd } from '@/components/admin/Klefi';
import { Button } from '@/components/admin/ui';
import ServerPanel from '@/components/admin/ServerPanel';
import FramkollunPanel from '@/components/admin/FramkollunPanel';
import MapSyncPanel from '@/components/admin/MapSyncPanel';
import MapBasesPanel from '@/components/admin/MapBasesPanel';
import DatapacksPanel from '@/components/admin/DatapacksPanel';
import GalleryPanel from '@/components/admin/GalleryPanel';
import CrewPanel from '@/components/admin/CrewPanel';
import EmailPanel from '@/components/admin/EmailPanel';
import { confirmLeave, hasUnsaved } from '@/components/admin/unsaved';

const MapPanel = dynamic(() => import('@/components/admin/MapPanel').catch(lostRoom), { ssr: false });

/* the panel's parts: the name on the beam, the item in the bar, and the room each is worked in */
const TABS = [
  { id: 'server',    label: 'Þjónninn',    icon: 60, room: 'velar' },
  { id: 'datapacks', label: 'Gagnapakkar', icon: 30, room: 'hillan' },
  { id: 'gallery',   label: 'Myndir',      icon: 7,  room: 'myndir' },
  { id: 'map',       label: 'Landakort',   icon: 22, room: 'kort' },
  { id: 'crew',      label: 'Hópurinn',    icon: 51, room: 'eftirlyst' },
  { id: 'mail',      label: 'Póstur',      icon: 61, room: 'taflan' },
] as const satisfies readonly { id: string; label: string; icon: number; room: Klefamynd }[];
type Tab = typeof TABS[number]['id'];

const isTab = (v: string): v is Tab => TABS.some(t => t.id === v);

/** The tab lives in the URL hash, so a reload or a shared link lands on the same one.
    Back and Forward move between the tabs too, and ask first, as a click on a
    tab does, when the panel being left has unsaved work; told to stay, the
    address goes back to that panel's tab. */
function useHashTab(): [Tab, (t: Tab) => void] {
  const [tab, setTabState] = useState<Tab>('server');
  const shown = useRef<Tab>('server');
  useEffect(() => {
    const read = (e?: HashChangeEvent) => {
      const h = window.location.hash.slice(1);
      if (!isTab(h) || h === shown.current) return;
      /* the map keeps its work behind the other tabs; every other panel goes with its tab */
      if (e && shown.current !== 'map' && !confirmLeave([shown.current])) { history.pushState(null, '', `#${shown.current}`); return; }
      shown.current = h;
      setTabState(h);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const setTab = useCallback((t: Tab) => { shown.current = t; window.location.hash = t; setTabState(t); }, []);
  return [tab, setTab];
}

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useHashTab();
  /* The map editor holds work in progress (painted ground, moved pins) until
     it is saved, so once opened it stays mounted behind the other tabs rather
     than being thrown away by a click on one of them. With nothing unsaved it
     is loaded afresh on the way back, since the gallery tab links photos to
     places and writes the map too. */
  const [mapOpened, setMapOpened] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  useEffect(() => {
    if (tab !== 'map') return;
    setMapOpened(true);
    if (!hasUnsaved('map')) setMapKey(k => k + 1);
  }, [tab]);

  async function logout() {
    if (!confirmLeave()) return;
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
    router.push('/admin/login');
    router.refresh();
  }
  const guardLeave = (e: React.MouseEvent) => { if (!confirmLeave()) e.preventDefault(); };

  /* a room is come into under its beam, however far down the last one was read */
  const room = useRef<HTMLElement>(null);
  useEffect(() => { room.current?.scrollTo(0, 0); }, [tab]);
  /* one press looks at everything on the server's wall again */
  const [look, setLook] = useState(0);
  const here = TABS.find(t => t.id === tab)!;

  const bar = (
    <nav className="sn-jardlag" aria-label="Hlutar stjórnborðs">
      <Link href="/" className="sn-jardlag__upp" aria-label="Upp á forsíðuna" onClick={guardLeave}><i className="sn-stigi" aria-hidden="true" /><span>Upp</span></Link>
      {TABS.map(t => (
        <a key={t.id} href={`#${t.id}`} aria-label={t.label} aria-current={tab === t.id ? 'page' : undefined} onClick={e => {
            e.preventDefault();
            /* every panel but the map's goes away with its tab, and its unsaved work with it */
            if (t.id !== tab && tab !== 'map' && !confirmLeave([tab])) return;
            setTab(t.id);
          }}>
          <Mynd n={t.icon} /><span>{t.label}</span>
        </a>
      ))}
    </nav>
  );

  return (
    <Klefi id={here.room} name={here.label} room={room} bar={bar} aside={<Button onClick={logout}>Skrá út</Button>}>
      <h1 className="a-sr">Stjórnborð</h1>
      {tab === 'server'    && <div className="a-saman"><ServerPanel onLook={() => setLook(n => n + 1)} /><FramkollunPanel look={look} /><MapSyncPanel look={look} /><MapBasesPanel look={look} /></div>}
      {tab === 'datapacks' && <DatapacksPanel />}
      {tab === 'gallery'   && <GalleryPanel />}
      {mapOpened && <div hidden={tab !== 'map'}><MapPanel key={mapKey} /></div>}
      {tab === 'crew'      && <CrewPanel />}
      {tab === 'mail'      && <EmailPanel />}
    </Klefi>
  );
}
