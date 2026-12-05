// What the site's pictures are drawn with, since the renderer reads no CSS
// variables and takes woff, not woff2. Two sets: BRAND and brandFonts() are
// the site as it is now (tokens.css: the afternoon sky over the night, the
// wide grotesk, the game's pixel face for its numbers), which the link cards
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
  skyHigh: '#5E8BEE', sky: '#7EA6FF', skyLow: '#A9C4FF', skyHaze: '#D3E2FF',
  cloud: '#FFFFFF', cloudSide: '#DCE5F8', cloudUnder: '#B9C6E6',
  ink: '#0F1430', inkSoft: '#3B4570', inkFaint: '#5C6890',
  night: '#0A0E1D', night2: '#121933', night3: '#1B2446', night4: '#263160', pitch: '#05070F',
  text: '#EEF1FB', textSoft: '#B4BEDB', textFaint: '#8590B3',
  lamp: '#FFB547', lampDeep: '#E58F22', blossom: '#F7A9CC', grass: '#86D85E', grassDeep: '#4E9A2E',
  redstone: '#FF7A6B', redstoneInk: '#A32214', sun: '#FFF1B8', iron: '#59617E', ironLight: '#9AA3C2',
  skyNightTop: '#070A17', duskHigh: '#232A63', duskMid: '#4B4A8E', duskLow: '#C9789A',
  /* Hrekkjavaka's evening, as badlands.css turns it (.b.is-halloween) */
  hallowHigh: '#1E0F24', hallowMid: '#4A1C2E', hallowLow: '#A3421C',
};

/** The cloud bank's edge as the site draws it (Clouds.tsx): a white top face
    stepped along its rim, its shaded side, and its underside over the night.
    Steps as [x, width, rise] in card pixels along a 1200-wide card. */
export const CLOUD_STEPS: [number, number, number][] = [
  [0, 160, 24], [160, 120, 48], [280, 200, 32], [480, 140, 56], [620, 220, 24], [840, 120, 40], [960, 240, 16],
];

/** The site's faces for the link cards: the wide cut for names and titles,
    the text face for words, the game's pixel face for its numbers. */
export async function brandFonts() {
  const [wide, text, bold, game] = await Promise.all([
    readFile(join(BRAND_FONT_DIR, 'jod-grotesk-wide-850.woff')),
    readFile(join(BRAND_FONT_DIR, 'jod-grotesk-text-400.woff')),
    readFile(join(BRAND_FONT_DIR, 'jod-grotesk-text-700.woff')),
    readFile(join(FONT_DIR, 'pixelify-sans/files/pixelify-sans-latin-400-normal.woff')),
  ]);
  return [
    { name: 'JOD Grotesk Wide', data: wide, weight: 800 as const, style: 'normal' as const },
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
