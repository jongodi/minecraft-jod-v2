// What the site's pictures are drawn with, since the renderer reads no CSS
// variables and takes woff, not woff2. Two sets: BRAND and brandFonts() are
// the site as it is now (tokens.css: the badlands at sunset and their night,
// the slab for names, the game's pixel face for its numbers), which the link cards
// use; C, STRATA and cardFonts() are the letters' older faces and clays,
// which the pictures in a letter (api/mail-art, email-design.ts) still use.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const CARD = { width: 1200, height: 630 };

export const C = {
  night: '#15100D', paper: '#E8DCC4', paper2: '#DCCDB0', ink: '#1E1611', inkSoft: '#5A4634', inkFaint: '#6E5A45',
  red: '#8F3D2E', orange: '#A15325', yellow: '#BA8523', white: '#D1B2A1', brown: '#4D3323', lantern: '#F2A63B',
};

/** The badlands' terracotta bands, top to bottom, as the strata under every section. */
export const STRATA = [C.orange, C.yellow, C.white, C.red, C.brown];

const FONT_DIR = join(process.cwd(), 'node_modules/@fontsource');
const BRAND_FONT_DIR = join(process.cwd(), 'src/app/fonts');

/** The site's palette, as tokens.css has it. */
export const BRAND = {
  skyHigh: '#3B1A20', sky: '#8F3D2E', skyLow: '#D8712F', skyHaze: '#E9B24A',
  cloud: '#EADFC8', cloudSide: '#D3C3A6', cloudUnder: '#B7A280',
  ink: '#1E1611', inkSoft: '#5A4634', inkFaint: '#6E5A45',
  night: '#15100D', night2: '#211812', night3: '#2D2119', night4: '#3F2E22', pitch: '#0B0806',
  text: '#F0E6D2', textSoft: '#D2BFA5', textFaint: '#A48F77',
  lamp: '#F2A63B', lampDeep: '#C97D1E', blossom: '#F7A9CC', grass: '#86D85E', grassDeep: '#4E9A2E',
  redstone: '#FF7A6B', redstoneInk: '#A32214', sun: '#FFF1B8', iron: '#6E6862', ironLight: '#A8A29A',
  skyNightTop: '#0C0A14', duskHigh: '#2A1420', duskMid: '#5A2430', duskLow: '#A2452E',
  /* the clays in their bands, top to bottom, as the mesas and the name carry them */
  clayWhite: '#D1B2A1', clayYellow: '#BA8523', clayOrange: '#A15325', clayRed: '#8F3D2E', clayBrown: '#4D3323',
  /* Hrekkjavaka's evening, as badlands.css turns it (.b.is-halloween) */
  hallowHigh: '#1E0F24', hallowMid: '#4A1C2E', hallowLow: '#A3421C',
};

/** The site's faces for the link cards: the slab for names and titles,
    the text face for words, the game's pixel face for its numbers. */
export async function brandFonts() {
  const [wide, text, bold, game] = await Promise.all([
    readFile(join(FONT_DIR, 'alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff')),
    readFile(join(BRAND_FONT_DIR, 'jod-grotesk-text-400.woff')),
    readFile(join(BRAND_FONT_DIR, 'jod-grotesk-text-700.woff')),
    readFile(join(FONT_DIR, 'pixelify-sans/files/pixelify-sans-latin-400-normal.woff')),
  ]);
  return [
    { name: 'JOD Slab', data: wide, weight: 400 as const, style: 'normal' as const },
    { name: 'JOD Grotesk', data: text, weight: 400 as const, style: 'normal' as const },
    { name: 'JOD Grotesk', data: bold, weight: 700 as const, style: 'normal' as const },
    { name: 'Pixelify Sans', data: game, weight: 400 as const, style: 'normal' as const },
  ];
}

export async function cardFonts() {
  const [display, data, text] = await Promise.all([
    readFile(join(FONT_DIR, 'alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff')),
    readFile(join(FONT_DIR, 'silkscreen/files/silkscreen-latin-400-normal.woff')),
    readFile(join(FONT_DIR, 'pixelify-sans/files/pixelify-sans-latin-400-normal.woff')),
  ]);
  return [
    { name: 'Alfa Slab One', data: display, weight: 400 as const, style: 'normal' as const },
    { name: 'Silkscreen', data, weight: 400 as const, style: 'normal' as const },
    { name: 'Pixelify Sans', data: text, weight: 400 as const, style: 'normal' as const },
  ];
}
