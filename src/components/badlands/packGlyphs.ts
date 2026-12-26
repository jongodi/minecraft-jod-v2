/* What each datapack looks like in the chest and on the board: one of the
   sixteen by sixteen items in public/sneid/hlutir.png, by its place on the
   row (Mynd.tsx, scripts/sneid/hlutir.py). The names are the admin panel's
   choices, and what is kept for a pack given another picture. */
export const PACK_GLYPHS: Record<string, number> = {
  'Hamar': 39, 'Skjöldur': 40, 'Epli': 0, 'Tannhjól': 41, 'Turn': 42, 'Talblaðra': 43, 'Smaragður': 44, 'Steðji': 45, 'Tré': 46,
  'Herobrine': 27, 'Kista': 30, 'Sverð': 47, 'Bók': 5, 'Stjarna': 48, 'Hús': 49, 'Merki JOÐ': 50, 'Myndavél': 7,
  'MVP': 24, 'Banner Flags': 1, 'Call of the King': 13, 'Colored Name Teams': 33, 'Dungeons & Taverns': 36, 'Ghast Mayhem': 23,
  'Holographic Tags': 28, 'LY Graves': 18, 'Show Player Health': 19, 'Better Mineshaft': 25, 'MC Paint': 6, 'Waystones': 29,
  'Vanilla Refresh': 37, 'Wabi-Sabi Structures': 38,
  'Rúm': 2, 'Bátur': 3, 'Klukka': 8, 'Króna': 9, 'Áttaviti': 10, 'Plata': 15, 'Seyði': 26,
  'Koparpípa': 52, 'Kýr': 53, 'Svefntal': 54, 'Úlfur': 55, 'Grínisti': 56, 'Hundur': 57, 'Ljósavél': 58, 'Gríma': 59,
  'Copper Item Pipes': 52, 'More Mobs': 53, 'Sleeping Messages': 54, "meerkatx's wolf variant changer": 55, 'Joke of the Day': 56, 'AllTheMasks': 59,
  'Sleep': 2, 'Date Time Display': 8, 'Death Coordinates Notification': 10, 'Recall Potion': 26,
  'JOD Pets': 57, 'JOD Tech': 58, 'JOD Skip': 3, 'JOD Krona': 9, 'JOD Plotur': 15, 'JOD Essentials': 50,
};

/** The generic labels, offered as choices in the admin panel. */
export const GENERIC_GLYPHS = [
  'Kista', 'Sverð', 'Bók', 'Stjarna', 'Hús', 'Merki JOÐ',
  'Hamar', 'Skjöldur', 'Epli', 'Tannhjól', 'Turn', 'Talblaðra', 'Smaragður', 'Steðji', 'Tré',
  'Rúm', 'Bátur', 'Klukka', 'Króna', 'Áttaviti', 'Plata', 'Seyði',
  'Koparpípa', 'Kýr', 'Svefntal', 'Úlfur', 'Grínisti', 'Hundur', 'Ljósavél', 'Gríma',
] as const;

/** Every category has an item, so a pack without its own still gets a real one. */
const CATEGORY_GLYPH: Record<string, string> = {
  BUILD: 'Hamar', COMBAT: 'Skjöldur', SURVIVAL: 'Epli', QOL: 'Tannhjól',
  STRUCTURE: 'Turn', SOCIAL: 'Talblaðra', LOOT: 'Kista', TRADE: 'Smaragður',
  CRAFT: 'Steðji', WORLD: 'Tré',
};

/** The item for a pack: the one it was given, else the one for its name, else its category's. */
export function glyphFor(pack: { name: string; glyph?: string | null; category?: string }): number {
  return PACK_GLYPHS[pack.glyph ?? ''] ?? PACK_GLYPHS[pack.name] ?? PACK_GLYPHS[CATEGORY_GLYPH[(pack.category ?? '').toUpperCase()] ?? 'Kista'];
}
