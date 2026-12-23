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

  it('the front page and the world behind the others stand still in the screen and hide what leaves them', () => {
    expect(rule(css('hendi.css'), '.h')).toMatch(/position:\s*fixed[\s\S]*overflow:\s*hidden/);
    expect(rule(css('umgjord.css'), '.u-heimur')).toMatch(/position:\s*fixed/);
  });
});
