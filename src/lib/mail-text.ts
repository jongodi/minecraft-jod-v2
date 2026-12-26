// A few words drawn as a small picture of their own: how the titles, the times,
// the labels and the buttons were in letters sent before the whole letter was
// drawn (src/lib/mail-sheet.ts). Those are opened still, so /api/mail-art?d=text
// goes on drawing them.
//
// A picture must be given its size before it is drawn. Joðletur's letters are
// a whole number of eighths wide, so the size is known to the pixel (jodletur.ts).
import { wide } from '@/lib/jodletur';

export type DrawnStyle = 'title' | 'label' | 'item' | 'value' | 'struck' | 'button';
export const DRAWN_STYLES: DrawnStyle[] = ['title', 'label', 'item', 'value', 'struck', 'button'];
export const isDrawnStyle = (v: unknown): v is DrawnStyle => typeof v === 'string' && (DRAWN_STYLES as string[]).includes(v);

/** The colour a drawn word takes from the letter's look; `stone` is a button's white. */
export type Tone = 'ink' | 'faint' | 'edge' | 'stone';
export const TONES: Tone[] = ['ink', 'faint', 'edge', 'stone'];
export const isTone = (v: unknown): v is Tone => typeof v === 'string' && (TONES as string[]).includes(v);

interface Style {
  /** the size as shown, a multiple of eight, and the line's height */
  size: number; height: number;
  /** crossed out (a night called off) */
  strike?: boolean;
}

export const DRAWN: Record<DrawnStyle, Style> = {
  title:  { size: 24, height: 32 },
  label:  { size: 16, height: 20 },
  item:   { size: 16, height: 20 },
  value:  { size: 24, height: 32 },
  struck: { size: 24, height: 32, strike: true },
  button: { size: 16, height: 20 },
};

/** How wide the words are drawn, in the pixels they are shown at: the letters, and two for the shadow beside the last. */
export const drawnWidth = (style: DrawnStyle, text: string) => Math.ceil(wide(text, DRAWN[style].size)) + 2;
