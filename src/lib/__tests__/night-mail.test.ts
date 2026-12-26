import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Night } from '@/lib/play-night';

/* Redis, in memory: strings, hashes and sets */
const kv = new Map<string, string>();
const hashes = new Map<string, Map<string, string>>();
const sets = new Map<string, Set<string>>();
const hash = (k: string) => { if (!hashes.has(k)) hashes.set(k, new Map()); return hashes.get(k)!; };
const set = (k: string) => { if (!sets.has(k)) sets.set(k, new Set()); return sets.get(k)!; };
vi.mock('@/lib/redis', () => ({
  getRedis: () => ({
    get: async (k: string) => kv.get(k) ?? null,
    del: async (k: string) => (kv.delete(k) ? 1 : 0),
    hgetall: async (k: string) => Object.fromEntries(hash(k)),
    hset: async (k: string, f: string, v: string) => { hash(k).set(f, v); return 1; },
    hget: async (k: string, f: string) => hash(k).get(f) ?? null,
    /* the one script the nights run: write a night only if it still stands as it was read */
    eval: async (_script: string, _keys: number, k: string, f: string, was: string, next: string) => { if ((hash(k).get(f) ?? '') !== was) return 0; hash(k).set(f, next); return 1; },
    hdel: async (k: string, f: string) => (hash(k).delete(f) ? 1 : 0),
    sadd: async (k: string, ...v: string[]) => v.filter(x => !set(k).has(x) && !!set(k).add(x)).length,
    srem: async (k: string, ...v: string[]) => v.filter(x => set(k).delete(x)).length,
    smembers: async (k: string) => [...set(k)],
    expire: async () => 1,
  }),
}));
const readers = [
  { username: 'stebbias', address: 'stebbi@dæmi.is' },
  { username: 'joenana', address: 'jo@dæmi.is' },
  { username: 'AmmaGaur', address: 'amma@dæmi.is' },
];
let names: Record<string, string> = {};
vi.mock('@/lib/crew-email', () => ({ nightReaders: async () => readers, getNames: async () => names }));

const { dueNotices, recipientsOf, nightLetter, mailNights, mailNightOut } = await import('@/lib/night-mail');

const H = 3600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const night = (over: Partial<Night> = {}): Night => ({
  id: 'n1', by: 'stebbias', createdAt: iso(0), note: '', chosen: null, chosenBy: null, cancelled: false, startedBy: null, outcome: null,
  options: [{ id: 'a', at: iso(100 * H) }, { id: 'b', at: iso(124 * H) }],
  ...over,
});

describe('which letters a night owes', () => {
  it('tells of a fresh fire, and not of an old one', () => {
    expect(dueNotices(night(), 1 * H)).toEqual(['lit']);
    expect(dueNotices(night(), 13 * H)).toEqual([]);
  });

  it('tells when a night of several times is decided, and half an hour before', () => {
    expect(dueNotices(night({ chosen: 'a', chosenBy: 'auto' }), 98 * H)).toEqual(['chosen']);
    expect(dueNotices(night({ chosen: 'a', chosenBy: 'auto' }), 99.6 * H)).toEqual(['chosen', 'soon']);
  });

  it('says nothing more of a night of one time until the half hour', () => {
    const one = night({ chosen: 'a', chosenBy: 'stebbias', options: [{ id: 'a', at: iso(100 * H) }] });
    expect(dueNotices(one, 1 * H)).toEqual(['lit']);
    expect(dueNotices(one, 50 * H)).toEqual([]);
    expect(dueNotices(one, 99.6 * H)).toEqual(['soon']);
  });

  it('sends no half-hour word for a fire lit inside the half hour', () => {
    const late = night({ createdAt: iso(99.8 * H), chosen: 'a', options: [{ id: 'a', at: iso(100 * H) }] });
    expect(dueNotices(late, 99.9 * H)).toEqual(['lit']);
  });

  it('owes nothing once a night is put out, under way or over', () => {
    expect(dueNotices(night({ cancelled: true }), 1 * H)).toEqual([]);
    expect(dueNotices(night({ chosen: 'a', createdAt: iso(99 * H) }), 100.5 * H)).toEqual([]);
    expect(dueNotices(night({ chosen: 'a' }), 107 * H)).toEqual([]);
  });
});

describe('who gets them', () => {
  const names = (rs: { username: string }[]) => rs.map(r => r.username);
  const votes = { stebbias: ['a', 'b'], ammagaur: ['b'], joenana: [] };

  it('a fire lit goes to everyone but the one who lit it', () => {
    expect(names(recipientsOf('lit', night(), votes, readers))).toEqual(['joenana', 'AmmaGaur']);
  });

  it('a night chosen goes to everyone but the one who chose, and to all when it chose itself', () => {
    expect(names(recipientsOf('chosen', night({ chosen: 'b', chosenBy: 'joenana' }), votes, readers))).toEqual(['stebbias', 'AmmaGaur']);
    expect(names(recipientsOf('chosen', night({ chosen: 'b', chosenBy: 'auto' }), votes, readers))).toHaveLength(3);
  });

  it('the half hour goes to those who said they would come to the chosen time', () => {
    expect(names(recipientsOf('soon', night({ chosen: 'b' }), votes, readers))).toEqual(['stebbias', 'AmmaGaur']);
    expect(names(recipientsOf('soon', night({ chosen: 'a' }), votes, readers))).toEqual(['stebbias']);
  });

  it('a fire put out goes to those who said yes to any time, not to the one who put it out', () => {
    expect(names(recipientsOf('out', night(), votes, readers))).toEqual(['AmmaGaur']);
  });
});

describe('the letters', () => {
  const reader = readers[1];

  it('a fire lit lists its times and asks for an answer', () => {
    const m = nightLetter('lit', night({ note: 'Byggjum brúna' }), {}, reader);
    expect(m.to).toBe('jo@dæmi.is');
    expect(m.subject).toBe('stebbias kveikti bál: Byggjum brúna');
    expect(m.text).toContain('„Byggjum brúna“');
    expect(m.text).toContain('kl. 04:00');
    expect(m.text).toContain('Svara kallinu: https://jodcraft.world/kvold/n1#hopur');
    expect(m.text).toContain('https://jodcraft.world/crew/joenana');
  });

  it('carries the reader\'s own answer buttons when the links can be signed', () => {
    vi.stubEnv('CRON_SECRET', 'a-secret-long-enough-for-tests');
    const lit = nightLetter('lit', night(), {}, reader);
    /* a button per time, in place of the list of times and the one button */
    expect(lit.text).toMatch(/Mánudag 5\. jan\. kl\. 04:00: https:\/\/jodcraft\.world\/kvold\/n1\?svar=a&lykill=am9lbmFuYQ\.[0-9a-z]+\.[\w-]{22}#hopur/);
    expect(lit.text).toContain('Kemst ekki: https://jodcraft.world/kvold/n1?svar=ekki&lykill=am9lbmFuYQ.');
    expect(lit.text).not.toContain('Svara kallinu');
    expect(lit.html).toContain('Sjá bálið á vefnum');

    const chosen = nightLetter('chosen', night({ chosen: 'b', chosenBy: 'auto' }), {}, reader);
    expect(chosen.text).toContain('Ég mæti: https://jodcraft.world/kvold/n1?svar=b&lykill=');
    expect(chosen.text).toContain('https://jodcraft.world/kvold/n1/dagatal.ics');
    vi.unstubAllEnvs();
  });

  it('a night decided carries the calendar entry and who is coming', () => {
    const m = nightLetter('chosen', night({ chosen: 'b', chosenBy: 'auto' }), { stebbias: ['b'], AmmaGaur: ['b'] }, reader);
    expect(m.subject).toMatch(/^Kvöldið er ákveðið: /);
    expect(m.text).toContain('2 ætla að mæta: AmmaGaur og stebbias.');
    expect(m.text).toContain('https://jodcraft.world/kvold/n1/dagatal.ics');
  });

  it('wears the look it is given, the evening\'s by the fire unless told otherwise', () => {
    const lit = nightLetter('lit', night(), {}, reader);
    expect(lit.html).toContain('/api/mail-art?t=sunset&amp;k=lit');
    expect(nightLetter('lit', night(), {}, reader, 'campfire').html).toContain('/api/mail-art?t=campfire&amp;k=lit');
    expect(nightLetter('soon', night({ chosen: 'a' }), {}, reader).html).toContain('/api/mail-art?t=campfire&amp;k=soon');
  });

  it('calls the crew by the names given, and by username where none is', () => {
    const named = { stebbias: 'Stefán', ammagaur: 'Amma', joenana: 'Jóna' };
    const lit = nightLetter('lit', night({ note: 'Brúin' }), {}, reader, 'sunset', named);
    expect(lit.subject).toBe('Stefán kveikti bál: Brúin');
    expect(lit.text).toContain('Kveikt er bál og creeper eytt,');
    expect(lit.text).toContain('STEFÁN KALLAR HÓPINN SAMAN');
    const soon = nightLetter('soon', night({ chosen: 'a' }), { stebbias: ['a'], AmmaGaur: ['a'], ingunnbirta: ['a'], joenana: ['a'] }, reader, 'campfire', named);
    expect(soon.text).toContain('GRÍPTU HAKANN, JÓNA');
    expect(soon.text).toContain('3 ætla að mæta: Amma, ingunnbirta og Stefán.');
    expect(soon.text).toContain('https://jodcraft.world/crew/joenana');
  });

  it('the half hour names the others coming, not the reader', () => {
    const m = nightLetter('soon', night({ chosen: 'a' }), { stebbias: ['a'], joenana: ['a'] }, reader);
    expect(m.subject).toBe('Hálftími í bál: kl. 04:00');
    expect(m.text).toContain('1 ætlar að mæta: stebbias.');
  });

  it('a fire put out says which evening falls through', () => {
    const m = nightLetter('out', night({ chosen: 'a', note: 'Brúin' }), {}, reader);
    expect(m.subject).toBe('Bálið slokknaði: Brúin');
    expect(m.text).toContain('Ekkert verður af kvöldinu á mánudag 5. jan. kl. 04:00. Leggjum frá okkur hakana, það kemur annað kvöld.');
    expect(m.text).toContain('(aflýst) Mánudag 5. jan. kl. 04:00');
  });
});

describe('sending, once', () => {
  const fetchMock = vi.fn();
  const NOW = Date.parse('2026-10-03T12:00:00Z');
  const ok = () => new Response(JSON.stringify({ data: [{ id: 'e1' }, { id: 'e2' }] }), { status: 200 });
  const lit = (id: string): Night => night({ id, createdAt: iso(NOW - H), options: [{ id: 'a', at: iso(NOW + 48 * H) }, { id: 'b', at: iso(NOW + 72 * H) }] });
  const store = (n: Night) => hash('playnight:nights').set(n.id, JSON.stringify(n));

  beforeEach(() => {
    kv.clear(); hashes.clear(); sets.clear();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('REDIS_URL', 'redis://test');
    vi.stubEnv('RESEND_API_KEY', 're_test');
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('reads the nights, and so decides one whose time has come, even when nobody takes the letters', async () => {
    const taking = readers.splice(0);
    try {
      /* two times offered, the first under three hours off: it is decided on the read, and with no answers it is put out */
      store(night({ id: 'n9', createdAt: iso(NOW - 24 * H), options: [{ id: 'a', at: iso(NOW + 2 * H) }, { id: 'b', at: iso(NOW + 26 * H) }] }));
      expect(await mailNights(NOW)).toEqual([]);
      const after = hash('playnight:nights').get('n9');
      const decided = after ? JSON.parse(after) as Night : null;
      /* cleared away as put out, or kept as decided: either way it was read and acted on */
      expect(decided === null || decided.cancelled || decided.chosen !== null).toBe(true);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      readers.push(...taking);
    }
  });

  it('sends a letter once however often it is asked, calling the crew by name', async () => {
    names = { stebbias: 'Stefán' };
    store(lit('n1'));
    fetchMock.mockResolvedValue(ok());
    expect(await mailNights(NOW)).toEqual([{ id: 'n1', kind: 'lit', to: 2 }]);
    expect(await mailNights(NOW + 5 * 60_000)).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.map((m: { to: string[] }) => m.to[0])).toEqual(['jo@dæmi.is', 'amma@dæmi.is']);
    expect(sent[0].subject).toBe('Stefán kveikti bál á JOÐcraft');
    names = {};
  });

  it('lets a letter that did not go be tried again on the next run', async () => {
    store(lit('n2'));
    fetchMock.mockResolvedValueOnce(new Response('{"message":"down"}', { status: 500 })).mockResolvedValueOnce(ok());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await mailNights(NOW)).toEqual([]);
    expect(await mailNights(NOW)).toEqual([{ id: 'n2', kind: 'lit', to: 2 }]);
  });

  it('sends nothing without a key', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    store(lit('n3'));
    expect(await mailNights(NOW)).toEqual([]);
    expect(await mailNightOut(lit('n3'), { joenana: ['a'] })).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('tells those who said yes when the fire is put out, once', async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"e1"}', { status: 200 }));
    const n = lit('n4');
    expect(await mailNightOut(n, { stebbias: ['a'], joenana: ['b'], AmmaGaur: [] })).toEqual([{ id: 'n4', kind: 'out', to: 1 }]);
    expect(await mailNightOut(n, { stebbias: ['a'], joenana: ['b'] })).toEqual([]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).to).toEqual(['jo@dæmi.is']);
  });

  it("tries the 'out' letter again on the next run, though its night is cleared away", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"message":"down"}', { status: 500 })).mockResolvedValue(ok());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const n = lit('n5');
    expect(await mailNightOut(n, { joenana: ['a'] })).toEqual([]);
    /* the night itself is gone from the store; the run still owes its letter */
    expect(await mailNights(NOW)).toEqual([{ id: 'n5', kind: 'out', to: 1 }]);
    expect(await mailNights(NOW + 5 * 60_000)).toEqual([]);
  });

  it("keeps trying the 'out' letter while the chosen night is ahead, though an earlier time it offered has passed", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"message":"down"}', { status: 500 })).mockResolvedValue(ok());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const n = night({ id: 'n6', createdAt: iso(NOW - 72 * H), chosen: 'b', chosenBy: 'auto', options: [{ id: 'a', at: iso(NOW - 24 * H) }, { id: 'b', at: iso(NOW + 72 * H) }] });
    expect(await mailNightOut(n, { joenana: ['b'] })).toEqual([]);
    expect(await mailNights(NOW)).toEqual([{ id: 'n6', kind: 'out', to: 1 }]);
  });

  it("lets the 'out' letter go once the chosen night would have begun", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"message":"down"}', { status: 500 })).mockResolvedValue(ok());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const n = night({ id: 'n7', createdAt: iso(NOW - 72 * H), chosen: 'a', chosenBy: 'auto', options: [{ id: 'a', at: iso(NOW - H) }, { id: 'b', at: iso(NOW + 72 * H) }] });
    expect(await mailNightOut(n, { joenana: ['a'] })).toEqual([]);
    expect(await mailNights(NOW)).toEqual([]);
    expect(hash('playnight:out-pending').size).toBe(0);
  });
});
