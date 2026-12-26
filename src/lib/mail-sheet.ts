// What a letter's words are laid out as, so the whole of it can be drawn: the
// rock, the sheet of paper or the boards, every line of text, the slots, the
// field with the server's address, the buttons and the links, each at its
// place to the pixel. Gmail and Outlook load no fonts and drop the grain of
// the paper, so a letter written as words was another letter there; drawn, it
// is the same everywhere.
//
// It is laid out twice, for a computer and for a phone, since a picture does
// not break its lines anew, and cut into strips where something can be
// clicked. A strip's address carries what is drawn on it (`Strip.x`, packed),
// signed in email-design.ts, and src/lib/mail-strip.tsx draws it. Joðletur's
// letters are a whole number of eighths wide (jodletur.ts), so every line is
// known before it is drawn.
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { VERSES, type Letter, type MailKind } from '@/lib/email-copy';
import { wide } from '@/lib/jodletur';
import { MAIL_ICONS, isMailIcon, type MailIcon } from '@/lib/mail-icons';

/** The letter as wide as it is shown on a computer, and as wide as it is laid out for a phone. */
export type Form = 'b' | 'm';
interface Frame { width: number; /** where the sheet starts and ends */ left: number; right: number; /** from the sheet's edge to the words */ pad: number; /** drawn at this many times its size */ scale: number }
export const FORMS: Record<Form, Frame> = {
  b: { width: 680, left: 32, right: 648, pad: 36, scale: 2 },
  m: { width: 390, left: 12, right: 378, pad: 20, scale: 3 },
};

/** How large a line is set, and how tall it stands. */
export const LINES = {
  o: { size: 16, height: 24 },   // the words
  s: { size: 24, height: 32 },   // the first ones, the times and the titles
  l: { size: 16, height: 20 },   // a label, a step's name, a button
  f: { size: 16, height: 22 },   // the small print
  t: { size: 16, height: 28 },   // a link
} as const;
export type LineKind = keyof typeof LINES;
/** What a line is coloured by: the letter's own ink, label, red and link; white on stone, white in the field, the small print's pale, gold, and the ink on oak. */
export type Ink = 'i' | 'l' | 'r' | 't' | 'w' | 'v' | 'p' | 'g' | 'e';

/** What is drawn: x from the letter's left edge, y from the top of the strip. */
export type Op =
  | ['t', number, number, LineKind, Ink, string]   // a line of words
  | ['x', number, number, number]                  // a line struck through, so wide
  | ['u', number, number, number, Ink]             // a line under a link
  | ['s', number, number]                          // one of the game's slots
  | ['i', number, number, MailIcon]                // an item in it
  | ['f', number, number, number]                  // the game's text field, so wide
  | ['b', number, number, number]                  // a button of stone, so wide
  | ['v', number, MailKind]                        // the verse on its sign
  | ['d', number, number, MailIcon];               // the small picture over a door at the foot
/** What the words are on, from and to a height: the letter's own ground, an oak board, the dark strip under the small print, the bar at the foot. */
export type Ground = ['p' | 'o' | 'd' | 'b', number, number];

/** One strip of a letter: all a picture is drawn from. */
export interface Drawing {
  form: Form; theme: 0 | 1;
  /** how far down the rock it starts */
  rock: number;
  /** the part of the letter's width it shows */
  from: number; to: number;
  height: number;
  grounds: Ground[]; ops: Op[];
}

/* ── packed into an address ───────────────────────────────────────────── */
export const pack = (d: Drawing): string =>
  deflateRawSync(JSON.stringify([d.form, d.theme, d.rock, d.from, d.to, d.height, d.grounds, d.ops]), { level: 9 }).toString('base64url');
export function unpack(x: string): Drawing | null {
  try {
    const [form, theme, rock, from, to, height, grounds, ops] = JSON.parse(inflateRawSync(Buffer.from(x, 'base64url'), { maxOutputLength: 64 * 1024 }).toString('utf8'));
    if (!(form in FORMS) || !(height > 0 && height <= 4000) || !(from >= 0 && to > from && to <= FORMS[form as Form].width)) return null;
    return { form, theme, rock, from, to, height, grounds, ops };
  } catch { return null; }
}

/* ── the lines ────────────────────────────────────────────────────────── */
/** The words broken into lines no wider than the column, "kl. 20:00" and "2. janúar" kept whole and a word wider than it cut. */
export function broken(text: string, size: number, column: number): string[] {
  const words = text.trim().replace(/\bkl\. (?=\d)/g, 'kl.\u00a0').replace(/(\d\.) (?=\p{Ll})/gu, '$1\u00a0').split(/[ \n\t]+/).flatMap(w => {
    if (wide(w, size) <= column) return [w];
    const parts = [''];
    for (const c of w) { if (wide(parts[parts.length - 1] + c, size) > column) parts.push(c); else parts[parts.length - 1] += c; }
    return parts;
  });
  const out: string[] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last !== undefined && wide(`${last} ${w}`, size) <= column) out[out.length - 1] = `${last} ${w}`; else out.push(w);
  }
  return out.map(l => l.replace(/\u00a0/g, ' '));
}

/* ── the letter ───────────────────────────────────────────────────────── */
/** A part of a strip: what it says to those who do not see it, and where it leads. */
export interface Part { from: number; to: number; alt: string; href?: string }
export interface Strip { x: string; part: Part; height: number; /** what it is on, for a mail app that shows no pictures */ on: Ground[0] | 'k' }
/** A row of the letter: one strip, or several side by side. */
export type Row = Strip[];

/* an address longer than this may be cut short on its way through a mail app's own servers, so a long part of a letter is two strips */
const LONGEST = 1100;
const GAP = 24, PIN = 34, FOOT = 24, EDGE = 4;

interface Block { top: number; bottom: number; on: Strip['on']; parts: Part[]; /** nothing to click, so it may share a strip with what is next to it */ still: boolean }

/** The letter as rows of strips. `links` are the way back to the site at its foot. */
export function laidOut(letter: Letter, theme: 0 | 1, form: Form, links: { label: string; icon: MailIcon; url: string }[]): Row[] {
  const F = FORMS[form], x0 = F.left + F.pad, column = F.right - F.left - F.pad * 2, ops: Op[] = [], grounds: Ground[] = [], blocks: Block[] = [];
  let y = 0;
  /** What is set between here and where `set` leaves off, as a block of its own. */
  const block = (on: Block['on'], alt: string, set: () => void, parts?: Part[]) => {
    const top = y; set();
    blocks.push({ top, bottom: y, on, parts: parts ?? [{ from: 0, to: F.width, alt }], still: !parts });
  };
  const text = (s: string, kind: LineKind, ink: Ink, { x = x0, within = column, gap = 0, struck = false }: { x?: number; within?: number; gap?: number; struck?: boolean } = {}) => {
    const { size, height } = LINES[kind];
    for (const l of broken(s, size, within)) {
      ops.push(['t', x, y, kind, ink, l]);
      if (struck) ops.push(['x', x, y + height / 2 + 1, wide(l, size) - size / 8]);
      y += height;
    }
    y += gap;
  };
  const rock = (h: number) => block('k', '', () => { y += h; });
  /** The game's slot with a number or an item in it, and what is said of it beside it. */
  const held = (what: string | MailIcon, title: string, words: string, last: boolean) => {
    const top = y, x = x0 + 60;
    ops.push(['s', x0, top]);
    if (isMailIcon(what)) ops.push(['i', x0 + 6, top + 6, what]); else ops.push(['t', x0 + 22 - (wide(what, 24) - 3) / 2, top + 6, 's', 'w', what]);
    text(title, 'l', 'r', { x, within: column - 60, gap: 2 });
    text(words, 'o', 'i', { x, within: column - 60 });
    y = Math.max(y, top + 44) + (last ? 0 : 16);
  };
  /** What the words hang on: `set` between its top and its bottom. */
  const hung = (set: () => void) => {
    const top = y;
    block('p', '', () => { y += PIN; });
    set();
    block('p', '', () => { y += FOOT + EDGE; });
    grounds.push(['p', top, y]);
  };

  rock(GAP);
  /* what one of the crew said, on a board of oak over the letter */
  if (letter.quote) {
    const top = y, small = letter.quote.length > 70 || form === 'm';
    block('o', `„${letter.quote}“`, () => { y += 20; text(`„${letter.quote}“`, small ? 'o' : 's', 'e'); y += 16 + EDGE; });
    grounds.push(['o', top, y]);
    rock(GAP);
  }

  hung(() => {
    if (letter.lead) block('p', letter.lead, () => text(letter.lead!, form === 'm' ? 'o' : 's', 'i', { gap: 16 }));
    if (letter.when?.length) {
      const label = letter.struck ? 'Aflýst' : letter.when.length > 1 ? 'Tímarnir' : 'Hvenær';
      block('p', `${label}: ${letter.when.join(', ')}.`, () => {
        text(label, 'l', letter.struck ? 'r' : 'l', { gap: 4 });
        letter.when!.forEach((w, i, all) => text(w, 's', 'i', { gap: i < all.length - 1 ? 4 : 20, struck: letter.struck }));
      });
    }
    for (const l of letter.lines) block('p', l, () => text(l, 'o', 'i', { gap: 16 }));
    letter.facts?.forEach((f, i) => block('p', `${f.label}: ${f.value}.`, () => {
      text(f.label, 'l', 'l', { gap: i ? 2 : 4 });
      if (i) return text(f.value, 'o', 'i', { gap: 24 });
      ops.push(['f', x0, y, Math.min(column, 420)]);
      /* an address to be typed: a pixel of the letters' own more on either side of each dot, as on the site (Vistfang.tsx) */
      let x = x0 + 14;
      for (const part of f.value.split(/(\.)/)) {
        const air = part === '.' ? 2 : 0;
        ops.push(['t', x + air, y + 12, 'o', 'v', part]);
        x += wide(part, 16) + air * 2;
      }
      y += 46 + 16;
    }));
    if (letter.steps) {
      const { title, list } = letter.steps;
      block('p', `${title}:`, () => text(title, 's', 'i', { gap: 16 }));
      list.forEach((s, i, all) => block('p', `${i + 1}. ${s.title}: ${s.text}`, () => { held(String(i + 1), s.title, s.text, i === all.length - 1); if (i === all.length - 1) y += 24; }));
    }
    /* the answers, a button each and as wide as the widest; a quiet one ("Kemst ekki") first of the links under them */
    const loud = [...(letter.answers ?? []).filter(a => !a.quiet), ...(letter.button ? [letter.button] : [])];
    const quiet = [...(letter.answers ?? []).filter(a => a.quiet), ...(letter.links ?? [])];
    const across = form === 'm' ? column : Math.min(column, Math.max(0, ...loud.map(b => wide(b.label, 16))) + 56);
    if (loud.length) block('p', '', () => { y += 4; });
    for (const b of loud) {
      const parts: Part[] = form === 'm' ? [{ from: 0, to: F.width, alt: b.label, href: b.url }] : [{ from: 0, to: x0 + across, alt: b.label, href: b.url }, { from: x0 + across, to: F.width, alt: '' }];
      block('p', '', () => { ops.push(['b', x0, y, across], ['t', Math.round(x0 + (across - wide(b.label, 16) + 2) / 2), y + 16, 'l', 'w', b.label]); y += 52 + 12; }, parts);
    }
    /* the links beside each other on a computer, as many as there is room for, and under each other on a phone */
    for (let i = 0; i < quiet.length;) {
      const parts: Part[] = [];
      let x = x0;
      do {
        const l = quiet[i++], w = wide(l.label, 16);
        ops.push(['t', x, y, 't', 't', l.label], ['u', x, y + 26, w - 2, 't']);
        const next = quiet[i], ends = form === 'm' || !next || x + w + 24 + wide(next.label, 16) > x0 + column;
        parts.push({ from: parts.length ? parts[parts.length - 1].to : 0, to: ends && form === 'm' ? F.width : x + w + (ends ? 8 : 12), alt: l.label, href: l.url });
        x += w + 24;
        if (ends) break;
      } while (i < quiet.length);
      const end = parts[parts.length - 1].to;
      if (end < F.width) parts.push({ from: end, to: F.width, alt: '' });
      block('p', '', () => { y += LINES.t.height + 4; }, parts);
    }
  });
  rock(GAP);

  if (letter.items) {
    const { title, list } = letter.items;
    hung(() => {
      block('p', `${title}:`, () => text(title, 's', 'i', { gap: 16 }));
      list.forEach((it, i, all) => block('p', `${it.title}: ${it.text}`, () => held(it.icon, it.title, it.text, i === all.length - 1)));
    });
    rock(GAP);
  }
  if (letter.verse?.length) {
    block('k', letter.verse.join(' / '), () => { ops.push(['v', y, letter.kind]); y += signSize(form).height + GAP; });
  }

  /* the small print on its strip */
  const strip = y;
  block('d', '', () => { y += 16; });
  const small = { x: F.left + (form === 'm' ? 20 : 24), within: F.right - F.left - (form === 'm' ? 40 : 48) };
  for (const f of letter.foot) block('d', f, () => text(f, 'f', 'p', { ...small, gap: 8 }));
  if (letter.footLink) {
    const { label, url } = letter.footLink;
    block('d', '', () => { ops.push(['t', small.x, y, 'f', 'g', label], ['u', small.x, y + 23, wide(label, 16) - 2, 'g']); y += 22 + 8; }, [{ from: 0, to: small.x + wide(label, 16) + 12, alt: label, href: url }, { from: small.x + wide(label, 16) + 12, to: F.width, alt: '' }]);
  }
  block('d', '', () => { y += 8; });
  grounds.push(['d', strip, y]);
  rock(32);

  /* back to the site, with the rooms' own items */
  const bar = y, broad = links.map(l => wide(l.label, 16) - 2), apart = Math.min(64, Math.floor((F.width - 40 - broad.reduce((a, b) => a + b, 0)) / Math.max(1, links.length - 1)));
  const starts = broad.map((_, i) => broad.slice(0, i).reduce((a, b) => a + b + apart, Math.round((F.width - broad.reduce((a, b) => a + b, 0) - apart * (links.length - 1)) / 2)));
  block('b', '', () => {
    links.forEach((l, i) => ops.push(['d', Math.round(starts[i] + broad[i] / 2 - 16), y + 20, l.icon], ['t', starts[i], y + 56, 'o', 'v', l.label]));
    y += 92;
  }, links.map((l, i, all) => ({ from: i ? starts[i] - Math.round(apart / 2) : 0, to: i === all.length - 1 ? F.width : starts[i + 1] - Math.round(apart / 2), alt: l.label, href: l.url })));
  grounds.push(['b', bar, y]);

  /* cut into strips: what has nothing to click goes together, as much of it as an address holds */
  const cut = (top: number, bottom: number, p: Part, on: Strip['on']): Strip => ({
    part: p, height: bottom - top, on,
    x: pack({
      form, theme, rock: top, from: p.from, to: p.to, height: bottom - top,
      grounds: grounds.filter(([, a, b]) => b > top - 40 && a < bottom + 40).map(([g, a, b]) => [g, a - top, b - top]),
      ops: ops.filter(o => { const at = o[0] === 'v' ? o[1] : o[2]; return at >= top && at < bottom && (o[0] === 'v' || (o[1] >= p.from && o[1] < p.to)); })
        .map(o => (o[0] === 'v' ? ['v', o[1] - top, o[2]] : [o[0], o[1], o[2] - top, ...o.slice(3)]) as Op),
    }),
  });
  const rows: Row[] = [];
  for (let i = 0; i < blocks.length;) {
    const b = blocks[i];
    if (!b.still) { rows.push(b.parts.map(p => cut(b.top, b.bottom, p, b.on))); i++; continue; }
    const whole = (n: number) => {
      const some = blocks.slice(i, n), say = some.map(s => s.parts[0].alt).filter(Boolean).join(' ');
      return cut(b.top, some[some.length - 1].bottom, { from: 0, to: F.width, alt: say }, (some.find(s => s.parts[0].alt) ?? some.find(s => s.on !== 'k') ?? b).on);
    };
    let n = i + 1, strip = whole(n);
    while (n < blocks.length && blocks[n].still) { const more = whole(n + 1); if (more.x.length > LONGEST) break; strip = more; n++; }
    rows.push([strip]); i = n;
  }
  return rows;
}

/** The verse's sign, as wide as there is room for. */
export const signSize = (form: Form) => (form === 'b' ? { width: 480, height: 240 } : { width: 366, height: 183 });
export const verseOf = (kind: MailKind) => VERSES[kind];
export const iconFile = (icon: MailIcon) => `${MAIL_ICONS[icon]}.png`;
