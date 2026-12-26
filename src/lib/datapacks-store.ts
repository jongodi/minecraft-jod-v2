/* Everything the site knows about datapacks, in one place.
   The static list in src/data/datapacks.ts is the seed; custom packs live in
   Redis; per-pack settings (installed version, hidden, glyph, order) live in
   Redis too and apply to both kinds. */
import { DATAPACKS, type DatapackMeta } from '@/data/datapacks';
import { PACK_GLYPHS } from '@/components/badlands/packGlyphs';
import { localizeContent, versionLabel } from '@/lib/icelandic';

const SETTINGS_KEY = 'datapacks:settings';
const LEGACY_VERSIONS_KEY = 'datapacks:versions';
const CUSTOM_KEY = 'datapacks:custom';
export const CUSTOM_ID_START = 1000;

export interface PackSettings {
  version?: string;   // the version installed on the server, if it differs from the seed
  hidden?:  boolean;  // not shown on the public site
  glyph?:   string;   // key into PACK_GLYPHS; the pack name is the default
  order?:   number;   // position on the shelf; seed order when missing
}

/** A pack as the admin panel and the public site see it. */
export interface PackView extends DatapackMeta {
  hidden:       boolean;
  glyph:        string | null;
  order:        number;
  isCustom:     boolean;
  isOverridden: boolean;   // the installed version comes from settings, not the seed
}

const hasRedis = () => !!process.env.REDIS_URL;

/* `strict` for a read that is about to be changed and written back: there a
   storage error must throw, or the write would replace every custom pack or
   setting with the empty list the failed read looked like. A plain read for
   the page falls back to the seed list instead. */
async function readKey<T>(key: string, strict = false): Promise<T | null> {
  if (!hasRedis()) return null;
  if (strict) {
    const { rGetStrict } = await import('@/lib/redis');
    try { return await rGetStrict<T>(key); }
    catch (e) { console.error('Redis read error:', e); throw new Error('Ekki tókst að lesa úr geymslunni; ekkert var vistað.'); }
  }
  try {
    const { rGet } = await import('@/lib/redis');
    return await rGet<T>(key);
  } catch { return null; }
}
async function writeKey(key: string, value: unknown): Promise<void> {
  if (!hasRedis()) throw new Error('Geymslan (Redis) er ekki tengd, svo ekkert vistast.');
  const { rSet } = await import('@/lib/redis');
  await rSet(key, value);
}

// ─── custom packs ─────────────────────────────────────────────────────────────

export async function getCustomPacks(strict = false): Promise<DatapackMeta[]> {
  return (await readKey<DatapackMeta[]>(CUSTOM_KEY, strict)) ?? [];
}

export async function addCustomPack(data: Omit<DatapackMeta, 'id'>): Promise<DatapackMeta> {
  const existing = await getCustomPacks(true);
  const nextId = existing.reduce((max, p) => Math.max(max, p.id), CUSTOM_ID_START - 1) + 1;
  const pack: DatapackMeta = { id: nextId, ...data };
  await writeKey(CUSTOM_KEY, [...existing, pack]);
  return pack;
}

export async function updateCustomPack(id: number, data: Partial<Omit<DatapackMeta, 'id'>>): Promise<DatapackMeta | null> {
  const existing = await getCustomPacks(true);
  const idx = existing.findIndex(p => p.id === id);
  if (idx === -1) return null;
  existing[idx] = { ...existing[idx], ...data, id };
  await writeKey(CUSTOM_KEY, existing);
  return existing[idx];
}

export async function deleteCustomPack(id: number): Promise<void> {
  const existing = await getCustomPacks(true);
  await writeKey(CUSTOM_KEY, existing.filter(p => p.id !== id));
  /* A new pack takes the next free id, which can be this one again; the old
     version map must not hand it this pack's installed version. */
  const settings = await getSettings(true);
  const legacy = (await readKey<Record<number, string>>(LEGACY_VERSIONS_KEY, true)) ?? {};
  if (settings[id]) { delete settings[id]; await writeKey(SETTINGS_KEY, settings); }
  if (legacy[id] !== undefined) { delete legacy[id]; await writeKey(LEGACY_VERSIONS_KEY, legacy); }
}

/** Seed packs plus custom packs, without settings applied. */
export async function getAllPacks(strict = false): Promise<DatapackMeta[]> {
  return [...DATAPACKS, ...(await getCustomPacks(strict))];
}

// ─── settings ─────────────────────────────────────────────────────────────────

/** Per-pack settings. Versions saved by the old admin (a flat id → version map) are folded in. */
export async function getSettings(strict = false): Promise<Record<number, PackSettings>> {
  const settings = (await readKey<Record<number, PackSettings>>(SETTINGS_KEY, strict)) ?? {};
  const legacy = (await readKey<Record<number, string>>(LEGACY_VERSIONS_KEY, strict)) ?? {};
  for (const [id, version] of Object.entries(legacy)) {
    const n = Number(id);
    if (!settings[n]?.version && version) settings[n] = { ...settings[n], version };
  }
  return settings;
}

/** Merge a patch into the stored settings. `null` for a field clears it. */
export async function saveSettings(patch: Record<number, Partial<Record<keyof PackSettings, unknown>>>): Promise<Record<number, PackSettings>> {
  const settings = await getSettings(true);
  const known = new Set((await getAllPacks(true)).map(p => p.id));
  for (const [idStr, fields] of Object.entries(patch)) {
    const id = Number(idStr);
    if (!known.has(id) || !fields || typeof fields !== 'object') continue;
    const next: PackSettings = { ...settings[id] };
    if ('version' in fields) {
      const v = typeof fields.version === 'string' ? fields.version.trim() : '';
      if (v) next.version = v; else delete next.version;
    }
    if ('hidden' in fields) { if (fields.hidden === true) next.hidden = true; else delete next.hidden; }
    if ('glyph' in fields) {
      const g = typeof fields.glyph === 'string' ? fields.glyph.trim() : '';
      if (g) next.glyph = g; else delete next.glyph;
    }
    if ('order' in fields) {
      if (typeof fields.order === 'number' && Number.isFinite(fields.order)) next.order = Math.round(fields.order); else delete next.order;
    }
    if (Object.keys(next).length) settings[id] = next; else delete settings[id];
  }
  await writeKey(SETTINGS_KEY, settings);
  /* keep the old key in step so nothing that still reads it goes stale */
  const versions: Record<number, string> = {};
  for (const [id, s] of Object.entries(settings)) if (s.version) versions[Number(id)] = s.version;
  await writeKey(LEGACY_VERSIONS_KEY, versions);
  return settings;
}

// ─── views ────────────────────────────────────────────────────────────────────

/** Every pack with its settings applied, in shelf order. `strict` throws on
    a storage error rather than falling back to the seed list (readKey). */
export async function getPacksView(strict = false): Promise<PackView[]> {
  const [all, settings] = await Promise.all([getAllPacks(strict), getSettings(strict)]);
  return all
    .map((p, i) => {
      const s = settings[p.id] ?? {};
      return {
        ...p,
        currentVersion: s.version ?? p.currentVersion,
        hidden:         s.hidden === true,
        glyph:          s.glyph ?? null,
        order:          s.order ?? i + 1,
        isCustom:       p.id >= CUSTOM_ID_START,
        isOverridden:   s.version !== undefined,
      };
    })
    .sort((a, b) => a.order - b.order || a.id - b.id);
}

/** What the public site shows: visible packs only. */
export async function getPublicPacks(strict = false): Promise<PackView[]> {
  return (await getPacksView(strict)).filter(p => !p.hidden);
}

/** The fields of a pack that visitors need, with nothing about how it was
    stored, in the words a visitor reads. Its picture goes by the stored name,
    so it is looked up before the name is put in Icelandic. */
export function toPublicPack(p: PackView) {
  const { source: _s, modrinthSlug: _m, githubRepo: _g, serverFile: _f, isOverridden: _o, ...rest } = p;
  return {
    ...rest,
    glyph: rest.glyph ?? (rest.name in PACK_GLYPHS ? rest.name : null),
    name: localizeContent(rest.name),
    description: localizeContent(rest.description),
    ...(rest.currentVersion ? { currentVersion: versionLabel(rest.currentVersion) } : {}),
  };
}
export type PublicPack = ReturnType<typeof toPublicPack>;
