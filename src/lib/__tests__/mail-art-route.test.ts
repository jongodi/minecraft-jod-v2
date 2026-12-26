import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { MAIL_KINDS } from '@/lib/email-copy';
import { ART, THEMES, VERSE_ART, artUrl, renderLetter, textUrl } from '@/lib/email-design';
import { sampleLetter } from '@/lib/email-samples';
import { drawnWidth, DRAWN } from '@/lib/mail-text';

const { GET } = await import('../../app/api/mail-art/route');
const SITE = 'https://jod.test';
const get = (url: string) => GET(new NextRequest(url));
const size = async (res: Response) => { const { width, height, format } = await sharp(Buffer.from(await res.arrayBuffer())).metadata(); return { width, height, format }; };

describe('the pictures in the letters', () => {
  beforeEach(() => { vi.stubEnv('CRON_SECRET', 'a-long-secret-for-the-cron-job'); vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no skins here'); })); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('draws only the looks and letters there are', async () => {
    for (const q of ['t=sunset&k=nope', 't=nope&k=lit', 'k=lit', '', 'd=icon&i=nope', 'd=text&t=sunset&y=title&c=ink&x=abc&s=def', 'd=text&t=sunset&y=nope&c=ink']) {
      expect((await get(`${SITE}/api/mail-art?${q}`)).status, q).toBe(404);
    }
  });

  it('draws every letter\'s place at twice the size it is shown, with a stranger where a skin does not come', async () => {
    for (const kind of MAIL_KINDS) for (const theme of THEMES) {
      const res = await get(artUrl(SITE, theme, kind, 'Bál í kvöld', { figures: ['stebbias'], moon: 3 }));
      expect(res.headers.get('content-type')).toBe('image/jpeg');
      /* a picture that lacks someone's skin is drawn again before long; a fire put out has nobody by it */
      expect(res.headers.get('cache-control')).toContain(kind === 'out' ? 'immutable' : 'max-age=600');
      expect(await size(res)).toEqual({ width: ART.width * 2, height: ART.height * 2, format: 'jpeg' });
    }
  }, 60_000);

  it('draws every strip of a letter as large as the letter says, twice over for a computer and three times for a phone', async () => {
    const { html } = renderLetter(sampleLetter('welcome', SITE), 'sunset', SITE);
    for (const [, src, w, h] of html.matchAll(/<img src="([^"]*d=sheet[^"]*)" width="(\d+)" height="(\d+)"/g)) {
      const res = await get(src.replace(/&amp;/g, '&')), scale = src && html.indexOf(src) > html.indexOf('jod-form-m" style') ? 3 : 2;
      expect(res.headers.get('cache-control')).toContain('immutable');
      expect(await size(res)).toEqual({ width: Number(w) * scale, height: Number(h) * scale, format: 'jpeg' });
    }
    expect((await get(`${SITE}/api/mail-art?d=sheet&x=abc&s=def`)).status).toBe(404);
  }, 60_000);

  it('still draws the verse on its sign and signed words, for letters sent before', async () => {
    for (const theme of THEMES) expect(await size(await get(`${SITE}/api/mail-art?d=verse&t=${theme}&k=lit&v=x`))).toEqual({ width: VERSE_ART.width * 2, height: VERSE_ART.height * 2, format: 'png' });
    const res = await get(textUrl(SITE, 'campfire', 'button', 'stone', 'Ég mæti')!);
    expect(await size(res)).toEqual({ width: drawnWidth('button', 'Ég mæti') * 2, height: DRAWN.button.height * 2, format: 'png' });
  }, 30_000);

  it('still answers for the small pictures of letters sent before', async () => {
    const res = await get(`${SITE}/api/mail-art?d=icon&i=wall&v=7`);
    expect(await size(res)).toEqual({ width: 64, height: 64, format: 'png' });
  });
});
