'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { plural } from '@/lib/format';
import type { GalleryPhoto } from '@/lib/gallery';
import type { MapConfig, MapLocation } from '@/lib/map-types';
import { photoProps } from '@/components/badlands/photo';
import GalleryUploader from './GalleryUploader';
import ScreenshotFormat from './ScreenshotFormat';
import { Button, Field, Notice, Panel, api, errText } from './ui';
import { confirmLeave, setUnsaved } from './unsaved';

/** A gallery photo as the admin API returns it: with the id of the map pin it is linked to. */
export type AdminPhoto = GalleryPhoto & { locationId: number | null };

type Filter = 'all' | 'shown' | 'hidden' | 'unlinked';

export default function GalleryPanel() {
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: '', sublabel: '', locationId: null as number | null });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  /* a photo open for editing with changes in it is lost with the panel, so leaving it asks first */
  const open = editing ? photos.find(p => p.id === editing) : undefined;
  const unsaved = !!open && (draft.title !== open.title || draft.sublabel !== open.sublabel || draft.locationId !== open.locationId);
  useEffect(() => { setUnsaved('gallery', unsaved); return () => setUnsaved('gallery', false); }, [unsaved]);
  const unsavedNow = useRef(unsaved);
  unsavedNow.current = unsaved;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ps, cfg] = await Promise.all([api<AdminPhoto[]>('/api/admin/gallery'), api<MapConfig>('/api/admin/map')]);
      setPhotos(ps);
      setLocations([...cfg.locations].sort((a, b) => a.id - b.id));
    } catch (e) { setMsg(errText(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const sorted = useMemo(() => [...photos].sort((a, b) => a.order - b.order), [photos]);
  /* A photo's place is where it stands in the order, counted from one. The
     stored number is not that: a deleted photo leaves a gap in the numbers,
     and moving by them sent a photo to the end, or nowhere. */
  const places = useMemo(() => new Map(sorted.map((p, i) => [p.id, i + 1])), [sorted]);
  const placeOf = (photo: AdminPhoto) => places.get(photo.id) ?? photo.order;
  const shown = sorted.filter(p => filter === 'all' || (filter === 'shown' && p.active) || (filter === 'hidden' && !p.active) || (filter === 'unlinked' && p.locationId === null));
  const locById = (id: number | null) => (id === null ? null : locations.find(l => l.id === id) ?? null);

  async function patch(photo: AdminPhoto, body: Record<string, unknown>, ok: string) {
    setSaving(true); setMsg('');
    try {
      const saved = await api<Partial<AdminPhoto>>(`/api/admin/gallery/${photo.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      const newLoc = saved.locationId !== undefined ? saved.locationId : photo.locationId;
      setPhotos(ps => ps.map(p => {
        if (p.id === photo.id) return { ...p, ...saved, locationId: newLoc };
        if (newLoc !== null && p.locationId === newLoc) return { ...p, locationId: null };
        return p;
      }));
      setMsg(ok);
      return true;
    } catch (e) { setMsg(errText(e)); return false; }
    finally { setSaving(false); }
  }

  async function saveEdit(photo: AdminPhoto) {
    const body: Record<string, unknown> = { title: draft.title, sublabel: draft.sublabel };
    if (draft.locationId !== photo.locationId) body.locationId = draft.locationId;
    const loc = locById(draft.locationId);
    if (await patch(photo, body, loc ? `✓ Vistað. Myndin birtist á stað ${loc.id}, ${loc.label}.` : '✓ Vistað.')) setEditing(null);
  }

  async function remove(photo: AdminPhoto) {
    if (!confirm(`Eyða myndinni „${photo.title}“? Hún hverfur líka af kortinu. Þetta er ekki hægt að afturkalla.`)) return;
    try {
      await api(`/api/admin/gallery/${photo.id}`, { method: 'DELETE' });
      setPhotos(ps => ps.filter(p => p.id !== photo.id));
      setMsg('✓ Myndinni eytt.');
    } catch (e) { setMsg(errText(e)); }
  }

  async function reorder(next: AdminPhoto[]) {
    const renumbered = next.map((p, i) => ({ ...p, order: i + 1 }));
    setPhotos(renumbered);
    try { await api('/api/admin/gallery/reorder', { method: 'POST', body: JSON.stringify({ ids: renumbered.map(p => p.id) }) }); }
    catch (e) { setMsg(errText(e)); load(); }
  }
  /** Put a photo at a given 1-based position, sliding the rest along. */
  /* A cleared or half-typed position is not "first": Number('') is 0, which
     moveTo clamps to 1 and saves. Only a whole number moves the photo. */
  function placeAt(photo: AdminPhoto, input: HTMLInputElement) {
    const raw = input.value.trim();
    const v = Number(raw);
    if (!raw || !Number.isInteger(v)) { input.value = String(placeOf(photo)); return; }
    if (v !== placeOf(photo)) moveTo(photo, v);
  }
  function moveTo(photo: AdminPhoto, pos: number) {
    const target = Math.max(1, Math.min(sorted.length, Math.round(pos))) - 1;
    const from = sorted.findIndex(p => p.id === photo.id);
    if (from === -1 || from === target) return;
    const next = [...sorted];
    const [moved] = next.splice(from, 1);
    next.splice(target, 0, moved);
    reorder(next);
  }
  const moveBy = (photo: AdminPhoto, dir: -1 | 1) => moveTo(photo, placeOf(photo) + dir);
  function drop(targetId: string) {
    if (!dragId || dragId === targetId) { setDragId(null); setOverId(null); return; }
    const next = [...sorted];
    const from = next.findIndex(p => p.id === dragId);
    const [moved] = next.splice(from, 1);
    next.splice(next.findIndex(p => p.id === targetId), 0, moved);
    setDragId(null); setOverId(null);
    reorder(next);
  }

  /* another photo opened for editing, or the first of an upload landing, took the place of one with
     changes in it without a word: the open one asks first, and an upload leaves it open */
  const startEdit = (p: AdminPhoto) => {
    if (p.id !== editing && unsaved && !confirmLeave(['gallery'])) return;
    setEditing(p.id); setDraft({ title: p.title, sublabel: p.sublabel, locationId: p.locationId });
  };
  const onUploaded = useCallback((p: AdminPhoto, first: boolean) => {
    setPhotos(ps => (ps.some(x => x.id === p.id) ? ps : [...ps, p]));
    setMsg('✓ Mynd komin í safnið. Gefðu henni titil og tengdu hana við stað á kortinu.');
    if (first && !unsavedNow.current) { setEditing(p.id); setDraft({ title: p.title, sublabel: p.sublabel, locationId: p.locationId }); }
  }, []);

  const counts = { shown: photos.filter(p => p.active).length, linked: photos.filter(p => p.locationId !== null).length };

  return (
    <>
      <Panel
        title={loading ? 'Sæki myndirnar' : `${counts.shown} af ${photos.length} ${plural(photos.length, 'mynd', 'myndum')} á veggnum`}
        sub={loading ? undefined : `${counts.linked} ${plural(counts.linked, 'er tengd', 'eru tengdar')} stað á kortinu. Þær hanga hér í sömu röð og á vefnum: dragðu mynd, ýttu á ör eða skrifaðu sæti í hornið og ýttu á Enter.`}
        tools={(['all', 'shown', 'hidden', 'unlinked'] as Filter[]).map(f => (
          <Button key={f} on={filter === f} onClick={() => setFilter(f)}>{{ all: 'Allar', shown: 'Sýndar', hidden: 'Faldar', unlinked: 'Án staðar' }[f]}</Button>
        ))}
      >
        <div className="a-stack">
          <GalleryUploader onUploaded={onUploaded} />
          <ScreenshotFormat onChanged={load} />
        </div>
      </Panel>
      <Notice text={msg} />
      {!loading && shown.length === 0 && <p className="a-lina">Engin mynd passar við síuna.</p>}
      <ul className="a-myndir">
        {shown.map(photo => {
          const loc = locById(photo.locationId);
          const isEdit = editing === photo.id;
          const at = placeOf(photo);
          return (
            <li
              key={photo.id}
              className={`${photo.active ? '' : 'er-falin'}${overId === photo.id ? ' er-undir' : ''}`}
              draggable={!isEdit}
              onDragStart={() => setDragId(photo.id)}
              onDragOver={e => { e.preventDefault(); setOverId(photo.id); }}
              onDragLeave={() => setOverId(null)}
              onDrop={e => { e.preventDefault(); drop(photo.id); }}
              onDragEnd={() => { setDragId(null); setOverId(null); }}
            >
              <div className="a-rammi">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...photoProps(photo.filename, '(min-width: 1000px) 400px, (min-width: 640px) 45vw, 92vw')} alt={photo.title} loading="lazy" />
                <input
                  type="number"
                  min={1}
                  max={sorted.length}
                  defaultValue={at}
                  key={`pos-${photo.id}-${at}`}
                  aria-label={`Sæti myndarinnar ${photo.title}`}
                  title="Skrifaðu nýtt sæti og ýttu á Enter"
                  onClick={e => e.stopPropagation()}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); placeAt(photo, e.currentTarget); } }}
                  onBlur={e => placeAt(photo, e.currentTarget)}
                />
              </div>
              {isEdit ? (
                <div className="a-midi a-blad a-stack">
                  <Field label="Titill"><input className="a-input" value={draft.title} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} maxLength={100} autoFocus /></Field>
                  <Field label="Undirtitill"><input className="a-input" value={draft.sublabel} onChange={e => setDraft(d => ({ ...d, sublabel: e.target.value }))} maxLength={100} placeholder="t.d. Nýja byggðin" /></Field>
                  <Field label="Staður á kortinu">
                    <select className="a-select" value={draft.locationId === null ? '' : String(draft.locationId)} onChange={e => setDraft(d => ({ ...d, locationId: e.target.value === '' ? null : Number(e.target.value) }))}>
                      <option value="">Enginn</option>
                      {locations.map(l => {
                        const holder = photos.find(p => p.locationId === l.id && p.id !== photo.id);
                        return <option key={l.id} value={String(l.id)}>{l.id}. {l.label}{holder ? ` (nú: ${holder.title})` : ''}</option>;
                      })}
                    </select>
                  </Field>
                  <div className="a-inline">
                    <Button onClick={() => saveEdit(photo)} disabled={saving}>{saving ? 'Vista…' : 'Vista'}</Button>
                    <Button onClick={() => setEditing(null)} disabled={saving}>Hætta við</Button>
                    <Button onClick={() => remove(photo)}>Eyða</Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="a-myndir__heiti"><b>{photo.title}</b>{!photo.active && ', falin'}</p>
                  <p>{photo.sublabel || 'enginn undirtitill'}{loc ? `, staður ${loc.id}` : ', ekki á kortinu'}</p>
                  <div className="a-inline">
                    <Button onClick={() => startEdit(photo)} aria-label={`Breyta ${photo.title}`}>Breyta</Button>
                    <Button onClick={() => patch(photo, { active: !photo.active }, photo.active ? '✓ Myndin er falin á vefnum og á kortinu.' : '✓ Myndin er sýnd á vefnum.')} aria-label={`${photo.active ? 'Fela' : 'Sýna'} ${photo.title}`}>{photo.active ? 'Fela' : 'Sýna'}</Button>
                    <Button icon onClick={() => moveBy(photo, -1)} disabled={at === 1} aria-label={`Færa ${photo.title} framar`} title="Færa framar">←</Button>
                    <Button icon onClick={() => moveBy(photo, 1)} disabled={at === sorted.length} aria-label={`Færa ${photo.title} aftar`} title="Færa aftar">→</Button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
