import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* The site was once a western, and its words were a sheriff's: a wanted room,
   a duel, a bounty hunter, horses to saddle. The words now come from the game
   and the rock, and none of the old ones may come back where a visitor sees
   it. Ids and addresses keep their old names, which are written without
   accents (eftirlyst, einvigi), so only the words themselves are looked for. */
const GOMUL = /eftirlýs|einvíg|sýslumað|kúrek|fóget|hausaveið|ræningjab|á slóðinni|kominn á slóðina|söðla|hnakk|hestan|plakat|ákær/i;

describe('the words of the site', () => {
  it('have nothing left of the old west in them', () => {
    const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'src', 'public/bluemap-jod', 'README.md'], { encoding: 'utf8' }).split('\n')
      .filter(f => /\.(tsx?|mjs|js|css|md)$/.test(f) && !/__tests__|advancements/.test(f));
    expect(files.length).toBeGreaterThan(200);
    const found = files.flatMap(f => { try { return readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (GOMUL.test(l) ? [`${f}:${i + 1} ${GOMUL.exec(l)![0]}`] : [])); } catch { return []; } });
    expect(found).toEqual([]);
  });
});
