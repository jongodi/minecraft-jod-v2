import { describe, expect, it, vi } from 'vitest';
import type { PublicNight } from '@/lib/play-night-view';

vi.mock('@/components/badlands/PlayNight', () => ({ NightBoard: () => null }));
const { vidEldinn } = await import('../Kvold');
const night = (over: Partial<PublicNight>): PublicNight => ({ id: 'n', by: 'stebbias', note: '', phase: 'open', options: [], answered: [], chosen: null, chosenBy: null, decidesAt: '', startedBy: null, came: [], numbers: null, ...over });

describe('who sits by the fire', () => {
  it('is those who can come, the one who lit it first, four at most', () => {
    const n = night({ options: [{ id: 'a', at: '', yes: ['AmmaGaur', 'stebbias'] }, { id: 'b', at: '', yes: ['joenana', 'ingunnbirta', 'Gamla123'] }] });
    expect(vidEldinn([n], ['eikibleiki'])).toEqual(['stebbias', 'AmmaGaur', 'joenana', 'ingunnbirta']);
  });
  it('is those of the time that was chosen, once there is one', () => {
    const n = night({ phase: 'chosen', chosen: 'b', options: [{ id: 'a', at: '', yes: ['AmmaGaur'] }, { id: 'b', at: '', yes: ['joenana'] }] });
    expect(vidEldinn([n], [])).toEqual(['stebbias', 'joenana']);
  });
  it('is those in the game when no night is ahead, and nobody who is not of the crew', () => {
    expect(vidEldinn([night({ phase: 'over', came: ['stebbias'] })], ['JOENANA', 'gestur'])).toEqual(['joenana']);
    expect(vidEldinn([], [])).toEqual([]);
  });
});
