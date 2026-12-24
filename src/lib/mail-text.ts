// Words drawn as small pictures in a letter (src/lib/email-design.ts): the
// titles, the times, the small labels and what the buttons say. Gmail and
// Outlook load no fonts, so these few words are drawn by /api/mail-art?d=text
// in Joðletur, as the heading in the picture at the top is; the paragraphs
// and the server's address stay words, to be read aloud, selected and copied.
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

/** The widest one picture is: longer words are drawn as several, so a line breaks between them on a phone. */
const WIDEST = 292;

/** How wide the words are drawn, in the pixels they are shown at: the letters, and two for the shadow beside the last. */
export const drawnWidth = (style: DrawnStyle, text: string) => Math.ceil(wide(text, DRAWN[style].size)) + 2;

/** The words in pieces no wider than a phone has room for, broken between
    words (and before "kl." in a time), each drawn as a picture of its own. */
export function drawnChunks(style: DrawnStyle, text: string): string[] {
  const out: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = out[out.length - 1];
    if (last !== undefined && word !== 'kl.' && drawnWidth(style, `${last} ${word}`) <= WIDEST) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}
