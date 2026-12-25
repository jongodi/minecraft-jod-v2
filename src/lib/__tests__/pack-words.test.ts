import { describe, expect, it } from 'vitest';
import { localizeContent, versionLabel } from '@/lib/icelandic';
import { toPublicPack, type PackView } from '@/lib/datapacks-store';
import { PACK_GLYPHS, glyphFor } from '@/components/badlands/packGlyphs';

const pack = (p: Partial<PackView>): PackView => ({ id: 1000, name: 'x', description: '', category: 'QOL', source: 'manual', gameVersion: '26.3', hidden: false, glyph: null, order: 1, isCustom: true, isOverridden: false, ...p });

describe('a pack on the shelf', () => {
  it('is told in Icelandic, whatever its maker wrote, and as typed when the crew wrote it', () => {
    expect(localizeContent('A fun little data pack that tells you a random joke every Minecraft day!')).toBe('Einn brandari á hverjum degi í leiknum. Misgóðir.');
    expect(localizeContent('Víkingaskip! Hægt að búa til skip og sigla um heiminn')).toBe('Víkingaskip! Hægt að búa til skip og sigla um heiminn');
  });
  it('is not cut in the middle of a word', () => {
    const cut = 'Grunnpakkinn: íslenskt dagsetningar- og klukkukerfi, kveðjuskilaboð með nótnalagi þegar spilari tengist, dánarhnit og au';
    expect(localizeContent(cut)).toMatch(/og fleira\.$/);
  });
  it('keeps its own picture though its name is put in Icelandic', () => {
    const p = toPublicPack(pack({ name: 'JOD Plotur', currentVersion: 'v1.0' }));
    expect(p).toMatchObject({ name: 'JOÐ Plötur', currentVersion: '1.0' });
    expect(glyphFor(p)).toBe(PACK_GLYPHS['Plata']);
    /* one chosen in the admin panel stands */
    expect(glyphFor(toPublicPack(pack({ name: 'JOD Skip', glyph: 'Tannhjól' })))).toBe(PACK_GLYPHS['Tannhjól']);
  });
  it('has a version that reads as a number', () => {
    expect(['1.3.8-datapack', 'v4.4.0.0', '26.3', 'vex'].map(versionLabel)).toEqual(['1.3.8', '4.4.0.0', '26.3', 'vex']);
  });
});
