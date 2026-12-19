import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { randomBytes, scryptSync } from 'crypto';

/* A password hash from before the scrypt cost was raised is rewritten at
   today's cost at the member's next sign-in with that password, and never
   otherwise: not on a wrong password, not on a sign-in by token. */
const stored = new Map<string, string>();
vi.mock('@/lib/redis', () => ({
  getRedis: () => ({
    incr: async () => 1,
    ttl: async () => 900,
    expire: async () => 1,
    del: async () => 1,
  }),
}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock('@/lib/crew', async () => {
  const types = await vi.importActual<typeof import('@/lib/crew-types')>('@/lib/crew-types');
  return {
    isCrewUsername: types.isCrewUsername,
    canonicalUsername: types.canonicalUsername,
    getCrewToken: (name: string) => ({ stebbias: 'right-a' } as Record<string, string>)[name.toLowerCase()],
    createCrewSession: async () => 'session',
    deleteCrewSession: async () => {},
    CREW_COOKIE: 'crew',
    SESSION_TTL: 60,
  };
});
vi.mock('@/lib/crew-access', async () => {
  const real = await vi.importActual<typeof import('@/lib/crew-access')>('@/lib/crew-access');
  return {
    ...real,
    getPasswordHash: async (name: string) => stored.get(name.toLowerCase()) ?? null,
    setPasswordHash: async (name: string, hash: string | null) => { if (hash) stored.set(name.toLowerCase(), hash); },
  };
});

process.env.REDIS_URL = 'redis://test';
const { POST } = await import('@/app/api/crew/auth/route');
afterAll(() => { delete process.env.REDIS_URL; });

const legacy = (password: string) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('base64url')}$${scryptSync(password.normalize('NFKC'), salt, 64).toString('base64url')}`;
};
const signIn = (username: string, token: string) => POST(new Request('http://x/api/crew/auth', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-forwarded-for': '85.220.1.9' },
  body: JSON.stringify({ username, token }),
}) as never);

describe('rehashing an old password hash at sign-in', () => {
  let old: string;
  beforeEach(() => { old = legacy('gamla-orðið'); stored.set('stebbias', old); });

  it('rewrites it at the OWASP cost on a right password, and the password still works', async () => {
    expect((await signIn('stebbias', 'gamla-orðið')).status).toBe(200);
    expect(stored.get('stebbias')).toMatch(/^scrypt\$ln=17,r=8,p=1\$/);
    expect((await signIn('stebbias', 'gamla-orðið')).status).toBe(200);
  });

  it('leaves it alone on a wrong password and on a sign-in by token', async () => {
    expect((await signIn('stebbias', 'rangt')).status).toBe(401);
    expect((await signIn('stebbias', 'right-a')).status).toBe(200);
    expect(stored.get('stebbias')).toBe(old);
  });
});
