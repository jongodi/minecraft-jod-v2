import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { DATAPACKS } from '@/data/datapacks';
import { GENERIC_GLYPHS, PACK_GLYPHS, glyphFor } from '../packGlyphs';

describe('a datapack\'s item', () => {
  it('is on the sheet, for every name there is to choose', async () => {
    const { width, height } = await sharp('public/sneid/hlutir.png').metadata();
    expect(height).toBe(16);
    for (const [name, n] of Object.entries(PACK_GLYPHS)) expect(n, name).toBeLessThan(width! / 16);
    for (const name of GENERIC_GLYPHS) expect(PACK_GLYPHS, name).toHaveProperty(name);
  });

  it('is its own for each of the server\'s packs, then its category\'s, then a chest', () => {
    expect(new Set(DATAPACKS.map(glyphFor)).size).toBe(DATAPACKS.length);
    expect(glyphFor({ name: 'MVP', glyph: 'Sverð' })).toBe(PACK_GLYPHS['Sverð']);
    expect(glyphFor({ name: 'Eitthvað nýtt', category: 'combat' })).toBe(PACK_GLYPHS['Skjöldur']);
    expect(glyphFor({ name: 'Eitthvað nýtt', category: 'NEITT' })).toBe(PACK_GLYPHS['Kista']);
  });
});
