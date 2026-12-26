import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FYRIR, SKURDIR, type Skurdur } from '../Himinn';
import { LJOS } from '../rum';

const css = readFileSync(join(process.cwd(), 'src/app/sneid.css'), 'utf8');
const px = (w: number, h: number, safe = 0) => {
  /* --e of sneid.css: how many pixels a unit is, and how far the block's middle is from the screen's */
  if (w / h > 4 / 5) return { e: Math.min(w / 484, h / 388), up: 0 };
  const above = 60 + safe, below = h <= 700 ? 192 : 276;
  return { e: Math.min(w / 236, (h - above - below) / 238), up: (below - above) / 2 };
};
const cutFor = (w: number, h: number): Skurdur => (w / h <= 4 / 5 ? 'm' : w / h <= 5 / 4 ? 'k' : w / h >= 49 / 20 ? 'y' : w / h >= 37 / 20 ? 'x' : 'b');

describe('the sky', () => {
  it('has every picture the page can ask for', () => {
    const missing: string[] = [], want = (f: string) => { if (!existsSync(join(process.cwd(), 'public/sneid', f))) missing.push(f); };
    for (const [s, c] of Object.entries(SKURDIR).filter(([s]) => s !== 'v')) for (const l of LJOS) {
      for (const w of c.widths) want(`himinn-${s}-${l}-${w}.avif`);
      if (s === 'm' || s === 'b') want(`himinn-${s}-${l}-${c.fall}.webp`);
    }
    expect(missing).toEqual([]);
  });
  it('is laid out by the stylesheet as it was cut', () => {
    const says = (s: Skurdur, block: string) => {
      const c = SKURDIR[s], of = (n: string) => Number(new RegExp(`--${n}: (\\d+)`).exec(block)?.[1] ?? NaN);
      expect([of('hx'), of('hw')], s).toEqual([-c.x, c.w]);
      if (s !== 'x' && s !== 'y') expect([of('hy'), of('hh')], s).toEqual([-c.y, c.h]); else expect([-c.y, c.h]).toEqual([-SKURDIR.b.y, SKURDIR.b.h]);
    };
    says('b', css.slice(0, css.indexOf('position: fixed')));
    const after = (media: string) => { const i = css.indexOf(`@media ${media} {`); expect(i, media).toBeGreaterThan(0); return css.slice(i, i + 700); };
    for (const [s, media] of FYRIR) says(s, after(media));
  });
  it('covers every common screen at home, and is as sharp as it on a plain one', () => {
    for (const [w, h] of [[390, 844], [360, 800], [360, 640], [430, 932], [344, 882], [820, 1180], [1024, 1024], [1180, 820], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080], [2560, 1440], [3440, 1440]]) {
      const { e, up } = px(w, h), s = cutFor(w, h), c = SKURDIR[s], name = `${w}x${h}`;
      expect(-c.x * e, name).toBeGreaterThanOrEqual(w / 2);
      expect((c.w + c.x) * e, name).toBeGreaterThanOrEqual(w / 2);
      expect(-c.y * e, name).toBeGreaterThanOrEqual(h / 2 - up);
      expect((c.h + c.y) * e, name).toBeGreaterThanOrEqual(h / 2 + up);
      expect(Math.max(...c.widths), name).toBeGreaterThanOrEqual(c.w * e);
    }
  });
  it('is as sharp as a screen with two pixels to one, too', () => {
    for (const [w, h, d] of [[390, 844, 3], [430, 932, 3], [820, 1180, 2], [1440, 900, 2], [1920, 1080, 2], [2560, 1440, 2]]) {
      const c = SKURDIR[cutFor(w, h)];
      expect(Math.max(...c.widths), `${w}x${h}`).toBeGreaterThanOrEqual(c.w * px(w, h).e * d);
    }
  });
});
