/* The crew's walls: types and pure helpers with no server imports, so the
   wall's client components and the API routes read the same definitions. */
import { isItem, type Reactions } from '@/lib/reactions';

export const CREW_USERNAMES = [
  'stebbias',
  'AmmaGaur',
  'joenana',
  'ingunnbirta',
  'Gamla123',
  'fafnir1994',
  'IMlonely',
  'eikibleiki',
] as const;

export function isCrewUsername(name: string | null | undefined): boolean {
  return !!name && CREW_USERNAMES.some(u => u.toLowerCase() === name.toLowerCase());
}

/** The username as it is spelled in the crew list, whatever case it came in. */
export function canonicalUsername(name: string): string {
  return CREW_USERNAMES.find(u => u.toLowerCase() === name.toLowerCase()) ?? name;
}

export const sameUser = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

/* ─── what hangs on a wall ────────────────────────────────────────────────── */

export interface CrewPhoto {
  id:         string;
  /** the URL the picture is shown from: a public blob, /api/blob/… or /screenshots/… */
  filename:   string;
  caption:    string;
  uploadedAt: string;
  /** when the screenshot was taken, read off Minecraft's file name; null when unknown */
  takenAt:    string | null;
}

export interface CrewReply {
  id:        string;
  username:  string;
  text:      string;
  createdAt: string;
}

/** Óskast: something the poster wants, gathered or built, with a reward for
    whoever brings it. One of the crew takes it on; the poster says when it is
    done, and the one who took it is credited on the wanted board as
    Hausaveiðarinn. Done with nobody on it, it is simply closed. */
export interface CrewBounty {
  /** what the poster pays, as they wrote it ("10 smaragðar") */
  reward:  string;
  /** who has taken it on; null while it is up for grabs */
  takenBy: string | null;
  /** when the poster called it done; null until then */
  doneAt:  string | null;
}

/** One answer a poll offers, and the heads of those who chose it. */
export interface CrewPollChoice { id: string; text: string; votes: string[] }

/** A question for the crew: the entry's text asks it, each member chooses
    one answer (and may change it) until the poster closes it. */
export interface CrewPoll {
  choices: CrewPollChoice[];
  closed:  boolean;
}

/** Where in the world a Myndavél photo was taken, to the block. */
export interface CrewShotSpot { x: number; y: number; z: number }

/** A shown spot and the dimension it is in, as the game names it. */
export interface CrewShotAt extends CrewShotSpot { dim: string }

/** A photo taken with the Myndavél in the game, which Framköllun developed and
    pinned to the photographer's wall. Its print is named by `job`. */
export interface CrewShot {
  /** the photo's id in the game; a second delivery of the same photo finds it here and pins nothing new */
  job:  string;
  /** set only when the photographer chose to show the spot and it is on the map */
  spot: CrewShotSpot | null;
  /** a spot the photographer chose to show that the map did not reach when
      the photo came in, with its dimension: a later copy of the map may */
  at?:  CrewShotAt;
  /** the others of the crew who stood in the camera's view, as the game recorded them */
  with?: string[];
}

/** One thing pinned to the wall: a note, a print, or a note with prints;
    or a call for something (bounty) or a question (poll), which are notes too. */
export interface CrewEntry {
  id:        string;
  text:      string;
  photos:    CrewPhoto[];
  /** the place on the map this belongs to, if any */
  placeId:   number | null;
  createdAt: string;
  /** who has lit a lantern under it */
  lanterns:  string[];
  replies:   CrewReply[];
  /** set on a call for something, with its reward; never together with a poll */
  bounty?:   CrewBounty;
  /** set on a question for the crew */
  poll?:     CrewPoll;
  /** the items the crew have given it (src/lib/reactions.ts); only once something has been */
  reactions?: Reactions;
  /** set on a photo from the Myndavél */
  shot?:     CrewShot;
}

export interface CrewProfile {
  username:     string;
  bio:          string;
  entries:      CrewEntry[];
  /** the print that stands behind the poster and on the link card */
  coverPhotoId: string | null;
  /** the fastest draw of the older duel, where a press anywhere was a hit, in milliseconds; kept, but no longer shown */
  bestDrawMs:   number | null;
  /** the quickest hit in Einvígi, in milliseconds; null or absent until posted */
  bestAimMs?:   number | null;
}

/* Walls written before the wall existed kept notes and pictures apart. */
interface LegacyPost  { id: string; text: string; createdAt: string }
interface LegacyPhoto { id: string; filename: string; caption: string; uploadedAt: string }
interface StoredProfile extends Partial<CrewProfile> {
  posts?:  LegacyPost[];
  photos?: LegacyPhoto[];
}

export const LIMITS = {
  bio:        500,
  text:       1000,
  caption:    200,
  reply:      300,
  photosPer:  12,
  entries:    400,
  replies:    100,
  reward:     80,
  choice:     60,
  choicesMin: 2,
  choicesMax: 4,
} as const;

/* How short a password may be (src/lib/crew-access.ts holds it to this) and
   how long the name the letters call a member (src/lib/crew-email.ts). Kept
   here, with no server imports, so the wall's fields say the same. */
export const PASSWORD_MIN = 6;
export const NAME_MAX = 40;

const str = (v: unknown, max: number) => (typeof v === 'string' ? v : '').slice(0, max);
const iso = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString());

export function normalizePhoto(raw: unknown): CrewPhoto | null {
  const p = raw as Partial<CrewPhoto> | null;
  if (!p || typeof p.id !== 'string' || typeof p.filename !== 'string') return null;
  return {
    id:         p.id,
    filename:   p.filename,
    caption:    str(p.caption, LIMITS.caption),
    uploadedAt: iso(p.uploadedAt),
    takenAt:    typeof p.takenAt === 'string' && !Number.isNaN(Date.parse(p.takenAt)) ? p.takenAt : null,
  };
}

/** A member's name as the crew list spells it, or null for anyone else. */
const crewName = (v: unknown) => (typeof v === 'string' && isCrewUsername(v) ? canonicalUsername(v) : null);
const names = (v: unknown) => Array.from(new Set((Array.isArray(v) ? v : []).map(crewName).filter((n): n is string => n !== null)));

export function normalizeBounty(raw: unknown): CrewBounty | null {
  const b = raw as Partial<CrewBounty> | null;
  if (!b || typeof b !== 'object') return null;
  const reward = str(b.reward, LIMITS.reward).trim();
  if (!reward) return null;
  return {
    reward,
    takenBy: crewName(b.takenBy),
    doneAt:  typeof b.doneAt === 'string' && !Number.isNaN(Date.parse(b.doneAt)) ? b.doneAt : null,
  };
}

export function normalizePoll(raw: unknown): CrewPoll | null {
  const p = raw as Partial<CrewPoll> | null;
  if (!p || typeof p !== 'object' || !Array.isArray(p.choices)) return null;
  /* one vote a member: the first choice that names them keeps it */
  const voted = new Set<string>();
  const choices = p.choices.flatMap(c => {
    const x = c as Partial<CrewPollChoice> | null;
    if (!x || typeof x.id !== 'string') return [];
    const text = str(x.text, LIMITS.choice).trim();
    if (!text) return [];
    const votes = names(x.votes).filter(n => { const k = n.toLowerCase(); if (voted.has(k)) return false; voted.add(k); return true; });
    return [{ id: x.id, text, votes }];
  }).slice(0, LIMITS.choicesMax);
  if (choices.length < LIMITS.choicesMin || new Set(choices.map(c => c.id)).size !== choices.length) return null;
  return { choices, closed: p.closed === true };
}

/** The items given, each list the crew's own names once, in the order the
    items were first given; null when nothing has been. */
export function normalizeReactions(raw: unknown): Reactions | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Reactions = {};
  for (const [id, who] of Object.entries(raw)) {
    const list = isItem(id) ? names(who) : [];
    if (isItem(id) && list.length) out[id] = list;
  }
  return Object.keys(out).length ? out : null;
}

const JOB = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/* past the world border is no place in the world */
const coord = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) <= max ? v : null);

const DIM = /^[a-z0-9_.-]{1,64}:[a-z0-9_./-]{1,64}$/;

export function normalizeShot(raw: unknown): CrewShot | null {
  const s = raw as Partial<CrewShot> | null;
  if (!s || typeof s !== 'object' || typeof s.job !== 'string' || !JOB.test(s.job)) return null;
  const at = s.spot as Partial<CrewShotSpot> | null | undefined;
  const x = coord(at?.x, 30_000_000), y = coord(at?.y, 4096), z = coord(at?.z, 30_000_000);
  const spot = x !== null && y !== null && z !== null ? { x, y, z } : null;
  const a = s.at as Partial<CrewShotAt> | null | undefined;
  const ax = coord(a?.x, 30_000_000), ay = coord(a?.y, 4096), az = coord(a?.z, 30_000_000);
  const kept = !spot && typeof a?.dim === 'string' && DIM.test(a.dim) && ax !== null && ay !== null && az !== null;
  const others = Array.isArray(s.with)
    ? Array.from(new Set(s.with.filter((n): n is string => typeof n === 'string' && isCrewUsername(n)).map(canonicalUsername)))
    : [];
  return {
    job: s.job, spot,
    ...(kept ? { at: { dim: a.dim as string, x: ax, y: ay, z: az } } : {}),
    ...(others.length ? { with: others } : {}),
  };
}

export function normalizeEntry(raw: unknown): CrewEntry | null {
  const e = raw as Partial<CrewEntry> | null;
  if (!e || typeof e.id !== 'string') return null;
  const photos = (Array.isArray(e.photos) ? e.photos : []).map(normalizePhoto).filter((p): p is CrewPhoto => p !== null);
  const text = str(e.text, LIMITS.text);
  if (!text.trim() && photos.length === 0) return null;
  /* a call and a question both need words to say what they are; a poll wins if both came */
  const poll = text.trim() ? normalizePoll(e.poll) : null;
  const bounty = text.trim() && !poll ? normalizeBounty(e.bounty) : null;
  const reactions = normalizeReactions(e.reactions);
  const shot = normalizeShot(e.shot);
  return {
    id:        e.id,
    text,
    photos,
    placeId:   typeof e.placeId === 'number' && Number.isFinite(e.placeId) ? Math.floor(e.placeId) : null,
    createdAt: iso(e.createdAt),
    lanterns:  Array.isArray(e.lanterns) ? Array.from(new Set(e.lanterns.filter((n): n is string => typeof n === 'string'))) : [],
    replies:   (Array.isArray(e.replies) ? e.replies : []).flatMap(r => {
      const x = r as Partial<CrewReply> | null;
      if (!x || typeof x.id !== 'string' || typeof x.username !== 'string') return [];
      const t = str(x.text, LIMITS.reply);
      return t.trim() ? [{ id: x.id, username: x.username, text: t, createdAt: iso(x.createdAt) }] : [];
    }),
    /* only when there is one, so a plain note is stored as it always was */
    ...(bounty ? { bounty } : {}),
    ...(poll ? { poll } : {}),
    ...(reactions ? { reactions } : {}),
    ...(shot ? { shot } : {}),
  };
}

const byNewest = (a: { createdAt: string }, b: { createdAt: string }) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

/** Read whatever is stored into today's shape: notes and pictures pinned
    before the wall existed become entries of their own, newest first. */
export function normalizeProfile(raw: unknown, username: string): CrewProfile {
  const s = (raw && typeof raw === 'object' ? raw : {}) as StoredProfile;
  const entries = (Array.isArray(s.entries) ? s.entries : []).map(normalizeEntry).filter((e): e is CrewEntry => e !== null);
  const seen = new Set(entries.map(e => e.id));

  for (const post of Array.isArray(s.posts) ? s.posts : []) {
    if (!post || typeof post.id !== 'string' || seen.has(post.id)) continue;
    const e = normalizeEntry({ id: post.id, text: post.text, photos: [], placeId: null, createdAt: post.createdAt });
    if (e) { entries.push(e); seen.add(e.id); }
  }
  for (const photo of Array.isArray(s.photos) ? s.photos : []) {
    if (!photo || typeof photo.id !== 'string' || seen.has(photo.id)) continue;
    const e = normalizeEntry({ id: photo.id, text: '', photos: [{ ...photo, takenAt: null }], placeId: null, createdAt: photo.uploadedAt });
    if (e) { entries.push(e); seen.add(e.id); }
  }
  entries.sort(byNewest);

  const photoIds = new Set(entries.flatMap(e => e.photos.map(p => p.id)));
  const cover = typeof s.coverPhotoId === 'string' && photoIds.has(s.coverPhotoId) ? s.coverPhotoId : null;
  const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null);
  const aim = time(s.bestAimMs);

  return {
    username:     typeof s.username === 'string' && s.username ? s.username : username,
    bio:          str(s.bio, LIMITS.bio),
    entries:      entries.slice(0, LIMITS.entries),
    coverPhotoId: cover,
    bestDrawMs:   time(s.bestDrawMs),
    ...(aim === null ? {} : { bestAimMs: aim }),
  };
}

/** Every print on the wall, newest first. */
export function allPhotos(profile: CrewProfile): Array<CrewPhoto & { entryId: string }> {
  return profile.entries.flatMap(e => e.photos.map(p => ({ ...p, entryId: e.id })));
}

export function coverPhoto(profile: CrewProfile): CrewPhoto | null {
  const all = allPhotos(profile);
  return (profile.coverPhotoId ? all.find(p => p.id === profile.coverPhotoId) : null) ?? all[0] ?? null;
}

/** Where a call for something stands: up for grabs, taken on by one of the
    crew, or done (closed, if nobody had taken it). */
export type BountyState = 'open' | 'taken' | 'done';
export const bountyState = (b: CrewBounty): BountyState => (b.doneAt ? 'done' : b.takenBy ? 'taken' : 'open');

/** How many calls each member has brought home: done, with them on it.
    The charge the wanted board names Hausaveiðarinn. Keyed by username in lower case. */
export function bountyCounts(walls: CrewProfile[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of walls) for (const e of w.entries) {
    const by = e.bounty?.doneAt ? e.bounty.takenBy : null;
    if (by) out[by.toLowerCase()] = (out[by.toLowerCase()] ?? 0) + 1;
  }
  return out;
}

/* ─── @nafn: a member called by name ─────────────────────────────────────── */

/* An @ that starts a word, then a Minecraft name's letters. The @ inside an
   email address follows a letter, so it is not one. */
const MENTION = /(^|[^\p{L}\p{N}_@])@([A-Za-z0-9_]{2,16})/gu;

/** The members a text calls by name (@stebbias), as the crew list spells
    them, each once, in the order first called. Anything else after an @ is
    just text. */
export function mentionsIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(MENTION)) {
    if (!isCrewUsername(m[2])) continue;
    const name = canonicalUsername(m[2]);
    if (!out.includes(name)) out.push(name);
  }
  return out;
}

/** A text cut where it calls a member by name, so the name can be drawn as a
    link: plain runs and `{ name }` for each @member, in order. */
export function splitMentions(text: string): Array<string | { name: string; raw: string }> {
  const parts: Array<string | { name: string; raw: string }> = [];
  let at = 0;
  for (const m of text.matchAll(MENTION)) {
    if (!isCrewUsername(m[2])) continue;
    const start = (m.index ?? 0) + m[1].length;
    if (start > at) parts.push(text.slice(at, start));
    parts.push({ name: canonicalUsername(m[2]), raw: `@${m[2]}` });
    at = start + 1 + m[2].length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

/** A bio or a note is stored as the text that was typed. Rendering escapes
    it; stored entities would be escaped a second time and shown as code.
    Text with nothing in it that shows (spaces and invisible format marks
    such as U+200B alone) is empty, so every check for an empty note holds. */
export function cleanText(text: unknown, max: number): string {
  const out = (typeof text === 'string' ? text : '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
  return out.replace(/[\s\p{Cf}]/gu, '') ? out : '';
}

/* ─── Minecraft's screenshot names ───────────────────────────────────────── */

/** `2026-09-10_20.15.33.png` is how the game names a screenshot, in the
    player's local time. Read the moment off the name; null if it is not one. */
export function takenAtFromFilename(name: string): Date | null {
  const m = /(?:^|[^\d])(\d{4})-(\d{2})-(\d{2})_(\d{2})\.(\d{2})\.(\d{2})(?:[^\d]|$)/.exec(name);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const date = new Date(y, mo - 1, d, h, mi, s);
  if (Number.isNaN(date.getTime()) || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  if (date.getTime() > Date.now() + 24 * 3600_000) return null;
  return date;
}

/** The blob path a member's print is uploaded to, and the check the server runs on it. */
export const crewBlobPath = (username: string, id: string, ext: string) => `crew/${username.toLowerCase()}/${id}.${ext}`;
export const CREW_PATH = /^crew\/([a-z0-9_]+)\/([0-9a-f-]{36})\.(png|jpe?g|webp|gif|avif)$/;
