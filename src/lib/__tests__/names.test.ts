import { describe, expect, it, vi } from 'vitest';
import { boardItems } from '@/lib/board';
import { EMPTY, readWeek, withCharges } from '@/lib/stats';

/* The game had one of the crew as "ImLonely" and the crew list as "IMlonely",
   so the same friend stood under two names on the wall of heads. */
vi.mock('@/lib/daily-stats', () => ({
  readRecentDays: async () => [],
  weekOf: () => ({ from: '2026-12-18', to: '2026-12-24', players: [{ username: 'ImLonely', deaths: 2 }] }),
}));

describe('the names on the numbers', () => {
  it('are spelled as the crew list does, whatever the game says', async () => {
    const out = await withCharges([{ username: 'ImLonely', ...EMPTY, deaths: 4 }, { username: 'stebbias', ...EMPTY }]);
    expect(out.map(p => p.username)).toEqual(['IMlonely', 'stebbias']);
    expect(out[0].deaths).toBe(4);
  });

  it('and so are the week\'s', async () => {
    vi.stubEnv('REDIS_URL', 'redis://nowhere.invalid:1');
    expect((await readWeek())?.players[0].username).toBe('IMlonely');
    vi.unstubAllEnvs();
  });

  it('and the ones on the board\'s notices', () => {
    const at = '2026-12-24T12:00:00.000Z';
    const [item] = boardItems({ walls: [], map: { points: [] } as never, gallery: [], nights: [], past: [], news: [], syncedAt: null, now: Date.parse(at) + 3600_000,
      advancements: { readAt: at, players: { ImLonely: { 'minecraft:story/mine_stone': at } } } as never });
    expect(item.who).toBe('IMlonely');
  });
});
