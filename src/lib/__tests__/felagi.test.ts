import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';

const { GET } = await import('../../app/api/felagi/[name]/[stada]/route');
const get = (name: string, stada: string) => GET(new Request('https://jod.test/'), { params: Promise.resolve({ name, stada }) });

describe('one of the crew in three dimensions', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no skins here'); })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('is drawn for the crew only, and only where the site has them', async () => {
    expect((await get('gestur', 'spjald')).status).toBe(404);
    expect((await get('joenana', 'toString')).status).toBe(404);
    expect((await get('joenana', 'nope')).status).toBe(404);
  });

  it('is a stranger for a short while when their skin does not come, a poster twice as tall as it is wide', async () => {
    const res = await get('joenana', 'spjald');
    expect(res.headers.get('cache-control')).toContain('max-age=60');
    const { width, height, hasAlpha } = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    expect(height).toBe(width! * 2);
    expect(hasAlpha).toBe(true);
  }, 20_000);

  it('wears its own skin when there is one, and is then kept', async () => {
    const sheet = await sharp({ create: { width: 64, height: 64, channels: 4, background: '#20c040' } }).png().toBuffer();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(sheet), { headers: { 'Content-Type': 'image/png' } })));
    const res = await get('joenana', 'spjald');
    expect(res.headers.get('cache-control')).toContain('s-maxage=86400');
    const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).raw().toBuffer({ resolveWithObject: true });
    const k = (Math.round(info.height * 0.5) * info.width + Math.round(info.width / 2)) * 4;
    expect(data[k + 1]).toBeGreaterThan(data[k] * 1.5);
  }, 20_000);
});
