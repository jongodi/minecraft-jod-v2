import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* The page scrolls up and down, never sideways. Kept by two things, read
   here from the stylesheets: the root itself does not scroll sideways (a
   browser that lets something past the body's own clip is still held), and
   what is wider than the screen, the world's picture, lies in a box that is
   fixed to it. */
const css = (name: string) => readFileSync(join(__dirname, '../../app', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sheet: string, selector: string) => {
  const at = sheet.indexOf(`${selector} {`);
  expect(at, `${selector} is in the sheet`).toBeGreaterThan(-1);
  return sheet.slice(at, sheet.indexOf('}', at));
};

describe('no sideways scroll', () => {
  it('the root does not scroll sideways', () => {
    expect(rule(css('globals.css'), 'html')).toMatch(/overflow-x:\s*hidden/);
  });

  it('the front page stands still in the screen and hides what leaves it, and the ground behind the others ends where they do', () => {
    expect(rule(css('sneid.css'), '.sn')).toMatch(/position:\s*fixed[\s\S]*overflow:\s*hidden/);
    expect(rule(css('umgjord.css'), '.u')).toMatch(/position:\s*relative/);
    expect(rule(css('umgjord.css'), '.u-jord')).toMatch(/position:\s*absolute;[\s\S]*inset:\s*var\(--y\) 0 0;/);
    expect(rule(css('umgjord.css'), '.u-utsyni')).toMatch(/position:\s*absolute;[\s\S]*inset:\s*0 0 auto;/);
  });
});
