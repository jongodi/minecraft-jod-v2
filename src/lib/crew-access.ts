// How a member gets in: a password of their own choosing, or a sign-in link
// the admin hands out. Server only.
//
// Passwords are kept apart from the wall itself (a wall is public JSON), as
// scrypt hashes: Redis in production, a small file beside the profiles in
// development. Links are keys with a use count and a life, so one link can
// carry a phone and a laptop, and the admin can close it early.
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { PASSWORD_MIN, canonicalUsername } from '@/lib/crew-types';

const hasKV = () => !!process.env.REDIS_URL;

/* ─── passwords ─────────────────────────────────────────────────────────── */

export { PASSWORD_MIN };
export const PASSWORD_MAX = 128;
const KEY_LEN = 64;

/* OWASP's scrypt floor: N = 2^17, r = 8, p = 1
   (https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt).
   That takes 128 * N * r = 128 MiB, four times Node's default maxmem, so the
   limit is raised for this call only. The cost is stored with the hash, so it
   can be raised again later without breaking the hashes already stored. */
export const SCRYPT_COST = { ln: 17, r: 8, p: 1 };
/* Hashes from before December 2026 are `scrypt$<salt>$<hash>` at Node's
   default N = 2^14, r = 8, p = 1. They still verify, and the member's next
   sign-in rewrites them at today's cost (needsRehash). */
const LEGACY_COST = { ln: 14, r: 8, p: 1 };

type Cost = typeof SCRYPT_COST;

async function derive(password: string, salt: Buffer, len: number, cost: Cost): Promise<Buffer> {
  const maxmem = 2 * 128 * 2 ** cost.ln * cost.r;
  return new Promise((resolve, reject) => {
    scryptCb(password.normalize('NFKC'), salt, len, { N: 2 ** cost.ln, r: cost.r, p: cost.p, maxmem }, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

/** Reads `ln=17,r=8,p=1`; null for anything else or outside sane bounds. */
function parseCost(text: string): Cost | null {
  const m = /^ln=(\d{1,2}),r=(\d{1,2}),p=(\d)$/.exec(text);
  if (!m) return null;
  const cost = { ln: Number(m[1]), r: Number(m[2]), p: Number(m[3]) };
  if (cost.ln < 14 || cost.ln > 20 || cost.r < 1 || cost.r > 16 || cost.p < 1 || cost.p > 4) return null;
  return cost;
}

/** The parts of a stored hash in either format; null if it is neither. */
function parseStored(stored: string): { cost: Cost; salt: Buffer; hash: Buffer } | null {
  const parts = stored.split('$');
  if (parts[0] !== 'scrypt') return null;
  if (parts.length === 3 && parts[1] && parts[2]) {
    return { cost: LEGACY_COST, salt: Buffer.from(parts[1], 'base64url'), hash: Buffer.from(parts[2], 'base64url') };
  }
  if (parts.length === 4 && parts[2] && parts[3]) {
    const cost = parseCost(parts[1]);
    if (!cost) return null;
    return { cost, salt: Buffer.from(parts[2], 'base64url'), hash: Buffer.from(parts[3], 'base64url') };
  }
  return null;
}

/** `scrypt$ln=17,r=8,p=1$<salt>$<hash>`, salt and hash base64url. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, KEY_LEN, SCRYPT_COST);
  const { ln, r, p } = SCRYPT_COST;
  return `scrypt$ln=${ln},r=${r},p=${p}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  const parsed = parseStored(stored);
  if (!parsed || parsed.hash.length === 0) return false;
  const got = await derive(password, parsed.salt, parsed.hash.length, parsed.cost);
  return got.length === parsed.hash.length && timingSafeEqual(got, parsed.hash);
}

/** True when a stored hash is cheaper than what hashPassword writes today. */
export function needsRehash(stored: string | null | undefined): boolean {
  if (!stored) return false;
  const parsed = parseStored(stored);
  if (!parsed) return false;
  const { cost } = parsed;
  return cost.ln < SCRYPT_COST.ln || cost.r < SCRYPT_COST.r || cost.p < SCRYPT_COST.p;
}

/** What is wrong with a password someone wants to set, or null if nothing. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string') return 'Lykilorðið verður að vera texti.';
  if (password.length < PASSWORD_MIN) return `Lykilorðið þarf að vera minnst ${PASSWORD_MIN} stafir.`;
  if (password.length > PASSWORD_MAX) return `Lykilorðið má mest vera ${PASSWORD_MAX} stafir.`;
  return null;
}

const passwordsFile = () => path.join(process.env.VERCEL && !hasKV() ? '/tmp/jod-profiles' : path.join(process.cwd(), 'src', 'data', 'profiles'), '_passwords.json');

async function readPasswordFile(): Promise<Record<string, string>> {
  try { return JSON.parse(await fs.readFile(passwordsFile(), 'utf-8')) as Record<string, string>; }
  catch { return {}; }
}

export async function getPasswordHash(username: string): Promise<string | null> {
  const name = canonicalUsername(username).toLowerCase();
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    return (await getRedis().get(`crew:password:${name}`)) ?? null;
  }
  return (await readPasswordFile())[name] ?? null;
}

/** Set (a hash) or clear (null) a member's password. */
export async function setPasswordHash(username: string, hash: string | null): Promise<void> {
  const name = canonicalUsername(username).toLowerCase();
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    if (hash) await getRedis().set(`crew:password:${name}`, hash);
    else await getRedis().del(`crew:password:${name}`);
    return;
  }
  const all = await readPasswordFile();
  if (hash) all[name] = hash; else delete all[name];
  await fs.mkdir(path.dirname(passwordsFile()), { recursive: true });
  await fs.writeFile(passwordsFile(), JSON.stringify(all, null, 2) + '\n', 'utf-8');
}

export const hasPassword = async (username: string) => (await getPasswordHash(username)) !== null;

/* ─── sign-in links ──────────────────────────────────────────────────────── */

export const INVITE_TTL = 60 * 60 * 24 * 7;
export const INVITE_USES = 5;

export interface Invite {
  key:       string;
  username:  string;
  uses:      number;
  maxUses:   number;
  createdAt: string;
  expiresAt: string;
}

const g = globalThis as typeof globalThis & { __jodInvites?: Map<string, Invite> };
const memInvites = (g.__jodInvites ??= new Map());
const inviteKey = (key: string) => `crew-invite:${key}`;
const userIndex = (username: string) => `crew-invites:${username.toLowerCase()}`;
const KEY_SHAPE = /^[A-Za-z0-9_-]{20,64}$/;

const alive = (inv: Invite | null | undefined): inv is Invite =>
  !!inv && inv.uses < inv.maxUses && Date.parse(inv.expiresAt) > Date.now();

async function readInvite(key: string): Promise<Invite | null> {
  if (!KEY_SHAPE.test(key)) return null;
  if (hasKV()) {
    const { rGet } = await import('./redis');
    return rGet<Invite>(inviteKey(key));
  }
  return memInvites.get(key) ?? null;
}

async function writeInvite(inv: Invite): Promise<void> {
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    const ttl = Math.max(1, Math.ceil((Date.parse(inv.expiresAt) - Date.now()) / 1000));
    await getRedis().set(inviteKey(inv.key), JSON.stringify(inv), 'EX', ttl);
    return;
  }
  memInvites.set(inv.key, inv);
}

export async function createInvite(username: string, maxUses = INVITE_USES): Promise<Invite> {
  const name = canonicalUsername(username);
  const now = Date.now();
  const inv: Invite = {
    key:       randomBytes(24).toString('base64url'),
    username:  name,
    uses:      0,
    maxUses:   Math.max(1, Math.min(50, Math.floor(maxUses))),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + INVITE_TTL * 1000).toISOString(),
  };
  await writeInvite(inv);
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    await getRedis().multi().rpush(userIndex(name), inv.key).expire(userIndex(name), INVITE_TTL * 2).exec();
  }
  return inv;
}

/* The use count is moved in the store itself, in one step: read here and
   written back, two phones opening the last use at once both got in, and a
   use counted after the admin had shut the link opened it again. The link's
   life is left as it is. Returns the link as it stands, or nothing for one
   that is unknown, used up or shut. */
const SPEND_USE = `
local raw = redis.call('GET', KEYS[1])
if not raw then return nil end
local inv = cjson.decode(raw)
if ARGV[1] == 'close' then inv.uses = inv.maxUses
elseif inv.uses >= inv.maxUses then return nil
else inv.uses = inv.uses + 1 end
local out = cjson.encode(inv)
redis.call('SET', KEYS[1], out, 'KEEPTTL')
return out
`;
async function spendInvite(key: string, how: 'use' | 'close'): Promise<Invite | null> {
  if (!KEY_SHAPE.test(key)) return null;
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    const raw = await getRedis().eval(SPEND_USE, 1, inviteKey(key), how) as string | null;
    if (!raw) return null;
    try { return JSON.parse(raw) as Invite; } catch { return null; }
  }
  const inv = memInvites.get(key);
  if (!inv) return null;
  if (how === 'close') inv.uses = inv.maxUses;
  else if (inv.uses >= inv.maxUses) return null;
  else inv.uses += 1;
  return inv;
}

/** Who a key is for, without spending it: the page a link opens reads this
    and the member's own press spends the use. Null for a key that is unknown,
    closed, used up or past its week. */
export async function peekInvite(key: string): Promise<string | null> {
  const inv = await readInvite(key);
  return alive(inv) ? inv.username : null;
}

/** Spend one use of a key. Returns the member it is for, or null if it is
    unknown, closed, used up or past its week. */
export async function consumeInvite(key: string): Promise<string | null> {
  /* a link past its week is gone from the store on its own; the check here is for the file in development */
  const before = await readInvite(key);
  if (!alive(before)) return null;
  const inv = await spendInvite(key, 'use');
  return inv ? inv.username : null;
}

/** Shut a link before its time: used up on the spot. */
export async function closeInvite(key: string): Promise<boolean> {
  return (await spendInvite(key, 'close')) !== null;
}

/** Shut every open link a member has. A new password, or one cleared, signs
    out whoever got in on an old link; a link still open let them straight
    back in, for a year, as long as it had a use left. Returns how many were shut. */
export async function closeInvitesOf(username: string): Promise<number> {
  let closed = 0;
  for (const inv of await listInvites(username)) if (await closeInvite(inv.key)) closed++;
  return closed;
}

/** A member's open links, newest first, for the admin panel. */
export async function listInvites(username: string): Promise<Invite[]> {
  const name = canonicalUsername(username);
  let all: Invite[] = [];
  if (hasKV()) {
    const { getRedis } = await import('./redis');
    const keys = await getRedis().lrange(userIndex(name), 0, -1);
    const found = await Promise.all(keys.map(k => readInvite(k)));
    all = found.filter(alive);
  } else {
    all = Array.from(memInvites.values()).filter(inv => inv.username === name).filter(alive);
  }
  return all.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** The link a key is opened with. */
export const inviteUrl = (origin: string, key: string) => `${origin.replace(/\/$/, '')}/api/crew/invite?lykill=${key}`;
