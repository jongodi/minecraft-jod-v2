import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readNbt } from '../nbt';
import { holdersIn } from '../titlabok';
import { damageOver, ranked, TITLAR } from '../titlar';

/* a data file as the game writes one: compounds of strings, numbers and lists */
type V = string | number | V[] | { [k: string]: V };
const u16 = (n: number) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const i32 = (n: number) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const text = (s: string) => { const b = Buffer.from(s, 'utf8'); return Buffer.concat([u16(b.length), b]); };
const kind = (v: V) => (typeof v === 'string' ? 8 : typeof v === 'number' ? 3 : Array.isArray(v) ? 9 : 10);
const body = (v: V): Buffer =>
  typeof v === 'string' ? text(v)
    : typeof v === 'number' ? i32(v)
      : Array.isArray(v) ? Buffer.concat([Buffer.from([v.length ? kind(v[0]) : 0]), i32(v.length), ...v.map(body)])
        : Buffer.concat([...Object.entries(v).flatMap(([k, x]) => [Buffer.from([kind(x)]), text(k), body(x)]), Buffer.from([0])]);
const file = (v: V) => gzipSync(Buffer.concat([Buffer.from([10]), text(''), body(v)]));
const book = (handhafi: V) => file({ data: { contents: { nofn: { stebbias: 'Jón Góði' }, frettir: { logg: [] }, handhafi } }, DataVersion: 4900 });

describe('the order on a title', () => {
  const rows = [{ name: 'stebbias', value: 400 }, { name: 'joenana', value: 390 }, { name: 'IMlonely', value: 100 }, { name: 'Gamla123', value: 0 }];

  it('goes by the number, and leaves out those with nothing', () => {
    expect(ranked('mobKills', rows).map(r => r.name)).toEqual(['stebbias', 'joenana', 'IMlonely']);
    expect(ranked('drawMs', rows, { low: true }).map(r => r.name)).toEqual(['IMlonely', 'joenana', 'stebbias']);
  });

  it('asks for as much as the game does before anyone holds one of its titles', () => {
    expect(ranked('timeSinceDeath', [{ name: 'a', value: 24_000 }, { name: 'b', value: 23_999 }])).toEqual([{ name: 'a', value: 24_000 }]);
    expect(ranked('bedNights', [{ name: 'a', value: 9 }])).toEqual([]);
    expect(ranked('raidWins', [{ name: 'a', value: 1 }])).toHaveLength(1);
  });

  it('puts whoever holds the title in the game first on a draw, whatever the case of the name', () => {
    const draw = [{ name: 'IMlonely', value: 1.1777 }, { name: 'ingunnbirta', value: 1.1777 }];
    expect(ranked('damageRatio', draw)[0].name).toBe('IMlonely');
    expect(ranked('damageRatio', draw, { holders: { damageRatio: 'INGUNNBIRTA' } })[0].name).toBe('ingunnbirta');
  });

  it('lets the book of the game stand while it is close, and the numbers when it has fallen behind', () => {
    const lives = [{ name: 'stebbias', value: 100_000 }, { name: 'joenana', value: 99_000 }, { name: 'fafnir1994', value: 30_000 }];
    expect(ranked('timeSinceDeath', lives, { holders: { timeSinceDeath: 'joenana' } }).map(r => r.name)).toEqual(['joenana', 'stebbias', 'fafnir1994']);
    expect(ranked('timeSinceDeath', lives, { holders: { timeSinceDeath: 'fafnir1994' } })[0].name).toBe('stebbias');
    /* and only on the game's own titles */
    expect(ranked('mobKills', lives, { holders: { timeSinceDeath: 'joenana' } })[0].name).toBe('stebbias');
  });

  it('counts one damage over the other as the pack does: enough of both, to a ten-thousandth', () => {
    expect(damageOver(1178, 1000)).toBe(1.178);
    expect(damageOver(10_000, 30_000)).toBe(0.3333);
    expect(damageOver(999, 5000)).toBe(0);
    expect(damageOver(5000, 0)).toBe(0);
  });
});

describe('the game\'s book of titles', () => {
  it('names the holders by the number each title goes by, spelled as in the crew', () => {
    const at = holdersIn(book({ odaudlegi: { n: 'stebbias', heiti: 'Jón Góði' }, boxpudi: { n: 'imlonely', heiti: '1.90cm Alpha' }, berserkur: { n: 'ókunnur', heiti: 'x' } }));
    expect(at).toEqual({ timeSinceDeath: 'stebbias', damageRatio: 'IMlonely' });
  });

  it('is left alone from before the two went by one rule, when it held only what they call themselves', () => {
    expect(holdersIn(book({ odaudlegi: 'Jón Góði' }))).toBeNull();
    expect(holdersIn(file({ data: { contents: {} } }))).toBeNull();
  });

  it('is not read past its end, nor when it is something else', () => {
    const whole = Buffer.concat([Buffer.from([10]), text(''), body({ a: 'b', n: [1, 2] })]);
    expect(readNbt(whole)).toEqual({ a: 'b', n: [1, 2] });
    expect(() => readNbt(whole.subarray(0, whole.length - 3))).toThrow();
    expect(() => readNbt(Buffer.from('{"error":true}'))).toThrow();
  });

  it('has a key of the pack for every title', () => {
    expect(Object.values(TITLAR).map(t => t.key)).toEqual(['verndari', 'thyrniros', 'odaudlegi', 'berserkur', 'boxpudi']);
  });
});
