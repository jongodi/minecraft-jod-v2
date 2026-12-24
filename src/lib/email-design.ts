// How a letter looks: two grounds for the same words (src/lib/email-copy.ts).
//
//   Á blaði   the words on a sheet of paper, as the notes on Taflan are, under
//             a picture of the town by day or at sunset
//   Á fjöl    the words on spruce boards in white, under the town by night
//
// A letter comes from the place it is about. At its top is a picture of that
// place with the crew in it in their own skins, and the letter's heading over
// it (src/lib/mail-scene.tsx); under it is the rock the site's rooms are dug
// into, and the words hang there on their sheet or their boards, the verse on
// a sign from a beam. The pictures are drawn by /api/mail-art.
//
// The heading, the titles, the times and what the buttons say are drawn in
// Joðletur (src/lib/mail-text.ts), so they are the same in every mail app,
// Gmail included. Every word that is drawn is signed, so the site only ever
// draws words it wrote itself. The rest stays words asking for Joðletur
// (served from /email-fonts); Apple Mail and some others show it, while Gmail
// and Outlook show Verdana, as wide and as plain, a little smaller.
//
// Mail apps read only the simplest HTML: tables, inline styles, no scripts.
// Gmail keeps a <style> only if it can read every rule in it, so what it
// cannot read (the font, Apple's detectors) sits in a block of its own and
// the phone's rules in another. Its phone app at night turns light grounds
// dark and dark words light but leaves a picture behind them as it was, so
// no picture is ever behind words there: the grain of the paper and the wood
// is in the block Gmail drops, and it shows them as plain colours. And it
// folds away the end of a letter that matches one before it in a thread, so
// the foot carries a postmark of its own minute.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { BANNERS, BRAND, SERVER, VERSES, type Letter, type MailKind } from '@/lib/email-copy';
import { isCrewUsername, canonicalUsername } from '@/lib/crew-types';
import { iconUrl, type MailIcon } from '@/lib/mail-icons';
import { moonPhase } from '@/lib/moon';
import { DRAWN, drawnChunks, drawnWidth, type DrawnStyle, type Tone } from '@/lib/mail-text';

/* The names are kept from an earlier look: the choices kept in Redis and the
   pictures' addresses in letters already sent go by them. */
export type Theme = 'sunset' | 'campfire';
export const THEMES: Theme[] = ['sunset', 'campfire'];
export const THEME_NAMES: Record<Theme, string> = { sunset: 'Á blaði', campfire: 'Á fjöl' };

/** What each letter is written on until another is chosen in the admin panel:
    paper for those to be kept or answered, the boards for the evening's own. */
export const DEFAULT_THEMES: Record<MailKind, Theme> = {
  welcome: 'sunset', signin: 'sunset', lit: 'sunset', chosen: 'sunset', mention: 'sunset', soon: 'campfire', out: 'campfire',
};

export const isTheme = (v: unknown): v is Theme => v === 'sunset' || v === 'campfire';

/** Bump to make mail apps fetch every picture afresh after the drawing changes. */
const DRAW_VERSION = 8;
/** What a heading's signature is made with. Changing it costs every letter
    already sent its heading (the picture falls back to the plain title), so
    it is kept apart from the drawing's version. */
const SIGN_VERSION = 4;

/** The picture's size as shown, as wide as the letter; it is drawn at twice this, as the others are. */
export const ART = { width: 680, height: 272 };
/** The verse's sign, with the beam it hangs from. */
export const VERSE_ART = { width: 480, height: 240 };

interface Look {
  /** what the words are on, as a colour and as the picture of it, and the line it is parted with */
  ground: string; grain: string; edge: string;
  ink: string; label: string; strong: string; link: string;
  /** the shadow the game's letters have, on the boards */
  shadow: string;
  scheme: 'light' | 'dark';
}
const LOOKS: Record<Theme, Look> = {
  sunset:   { ground: '#ecdfc0', grain: 'bladid',      edge: '#cdbb8f', ink: '#35281a', label: '#7a5526', strong: '#8a2a16', link: '#8a2a16', shadow: '', scheme: 'light' },
  campfire: { ground: '#4a3622', grain: 'fjol-spruce', edge: '#2c1e12', ink: '#ffffff', label: '#ffd76a', strong: '#ff9d7a', link: '#ffd76a', shadow: '#1d130a', scheme: 'dark' },
};
/* the rock, the strip small words are read on over it, and the bar at the foot, as on the site */
const ROCK = '#292624', STRIP = '#17120f', BAR = '#15100d', PALE = '#cfc6b8';
const FONT = `font-family:Jodletur,Verdana,Geneva,Tahoma,sans-serif;font-weight:400;font-synthesis:none`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The server's address, kept from being made a link of: Gmail turns a bare
   address into one, blue and underlined, and this one opens no page. A dot
   in a span of its own breaks what it looks for, and copies as it reads. */
const SERVER_HTML = esc(SERVER).replace(/\./g, '<span style="color:inherit">.</span>');
/** Text as HTML, the server's address in it kept from being made a link of. */
const words = (s: string) => esc(s).split(esc(SERVER)).join(SERVER_HTML);

/** A short stable hash, so a picture's address changes whenever its words or drawing do. */
function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/* The key a picture's heading is signed with: a secret the site already
   keeps, so there is nothing new to set up. Changing it only costs old
   letters their heading; their picture falls back to the plain one. */
const artKey = () => process.env.MAIL_ART_SECRET || process.env.CRON_SECRET || '';
const sign = (theme: Theme, kind: MailKind, heading: string) =>
  createHmac('sha256', artKey()).update(`mail-art|${SIGN_VERSION}|${theme}|${kind}|${heading}`).digest('base64url').slice(0, 22);

/** The crew a picture may stand up: members of the crew, as the list spells them, none twice. */
export function figuresOf(v: readonly string[] | string | null | undefined): string[] {
  const list = typeof v === 'string' ? v.split(',') : v ?? [];
  return [...new Set(list.filter(isCrewUsername).map(canonicalUsername))].slice(0, 4);
}

/** The letters whose picture is of the town, with the moon over it by night; the others come from a room. */
export const fromTown = (kind: MailKind) => kind === 'welcome' || kind === 'signin' || kind === 'soon';

export interface ArtExtras {
  /** the crew standing in the picture, by their Minecraft names */
  figures?: readonly string[];
  /** the moon's phase over the town by night, 0 (new) to 7 */
  moon?: number;
}

/** Where a letter's picture is drawn. With a heading (and a key to sign it
    with), the picture carries the heading; otherwise the letter's title.
    The crew in it and the moon need no signature: the picture only ever
    stands up members of the crew, and there are only eight moons. */
export function artUrl(assets: string, theme: Theme, kind: MailKind, heading?: string, { figures, moon }: ArtExtras = {}): string {
  const who = figuresOf(figures);
  const m = theme === 'campfire' && fromTown(kind) && Number.isInteger(moon) && moon! >= 0 && moon! <= 7 ? moon! : null;
  const extra = `${who.length ? `&f=${who.join(',')}` : ''}${m !== null ? `&m=${m}` : ''}`;
  const base = `${assets}/api/mail-art?t=${theme}&k=${kind}&v=${hash(`${DRAW_VERSION}|${theme}|${BANNERS[kind].tag}|${BANNERS[kind].title}`)}${extra}`;
  if (!heading || !artKey()) return base;
  return `${base}&h=${Buffer.from(heading, 'utf8').toString('base64url')}&s=${sign(theme, kind, heading)}`;
}

/** The heading a picture's address carries, if the site signed it; null for none, or for one it did not. */
export function artHeading(theme: Theme, kind: MailKind, h: string | null, s: string | null): string | null {
  if (!h || !s || !artKey()) return null;
  let heading: string;
  try { heading = Buffer.from(h, 'base64url').toString('utf8'); } catch { return null; }
  const want = Buffer.from(sign(theme, kind, heading)), got = Buffer.from(s);
  return heading.length <= 120 && want.length === got.length && timingSafeEqual(want, got) ? heading : null;
}

/** What a look's drawn words are coloured: the ink, a label's, the red of a night called off, and a button's white. */
export const toneColor = (theme: Theme, tone: Tone) => (tone === 'stone' ? '#ffffff' : LOOKS[theme][({ ink: 'ink', faint: 'label', edge: 'strong' } as const)[tone]]);
/** The shadow under them, down and to the right as the game has it; none on paper. */
export const toneShadow = (theme: Theme, tone: Tone) => (tone === 'stone' ? '#373737' : LOOKS[theme].shadow);

const signText = (theme: Theme, style: DrawnStyle, tone: Tone, text: string) =>
  createHmac('sha256', artKey()).update(`mail-text|${SIGN_VERSION}|${theme}|${style}|${tone}|${text}`).digest('base64url').slice(0, 22);

/** Where a few words are drawn in Joðletur (src/lib/mail-text.ts),
    signed like a heading so the site only draws words it wrote; null without
    a key to sign with, and the words are then written as words. */
export function textUrl(assets: string, theme: Theme, style: DrawnStyle, tone: Tone, text: string): string | null {
  if (!artKey()) return null;
  return `${assets}/api/mail-art?d=text&t=${theme}&y=${style}&c=${tone}&v=${DRAW_VERSION}&x=${Buffer.from(text, 'utf8').toString('base64url')}&s=${signText(theme, style, tone, text)}`;
}

/** The words a drawn picture's address carries, if the site signed them; null otherwise. */
export function textOf(theme: Theme, style: DrawnStyle, tone: Tone, x: string | null, sig: string | null): string | null {
  if (!x || !sig || !artKey()) return null;
  let text: string;
  try { text = Buffer.from(x, 'base64url').toString('utf8'); } catch { return null; }
  const want = Buffer.from(signText(theme, style, tone, text)), got = Buffer.from(sig);
  return text.length <= 60 && want.length === got.length && timingSafeEqual(want, got) ? text : null;
}

/** Where a letter's verse is drawn on its sign: the verse is the site's own (VERSES), so nothing is signed. */
export const verseUrl = (assets: string, theme: Theme, kind: MailKind) =>
  `${assets}/api/mail-art?d=verse&t=${theme}&k=${kind}&v=${hash(`${DRAW_VERSION}|${theme}|${VERSES[kind].join('|')}`)}`;

/** When a letter was stamped, as the foot says it: "19. nóvember 2026 kl. 16:05" (Iceland keeps UTC). */
export function postmark(now: number): string {
  const d = new Date(now);
  const date = d.toLocaleDateString('is-IS', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `${date} kl. ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export interface Rendered { subject: string; html: string; text: string }

export interface RenderOptions {
  /** false leaves out the font and the grain of the grounds, as Gmail does */
  webFonts?: boolean;
  /** when the letter is written: its postmark, and the moon over the town */
  now?: number;
}

/** The letter on its ground. `assets` is the site address the pictures and
    the font are fetched from and the foot's links lead to. */
export function renderLetter(letter: Letter, theme: Theme, assets: string, { webFonts = true, now = Date.now() }: RenderOptions = {}): Rendered {
  const c = LOOKS[theme], shadow = c.shadow ? `;text-shadow:2px 2px 0 ${c.shadow}` : '';
  /* the heading is drawn in the picture when it can be signed; otherwise it is written over the words */
  const art = artUrl(assets, theme, letter.kind, letter.heading, { figures: letter.figures, moon: moonPhase(new Date(now)) });
  const headingInArt = art.includes('&h=');
  const table = (attrs: string, style: string, rows: string) => `<table role="presentation" cellpadding="0" cellspacing="0" ${attrs} style="${style}">${rows}</table>`;

  /** Words drawn in Joðletur, a picture to each few words so a line breaks
      between them on a phone; each picture's alt says its words where
      pictures are not shown. Null when there is no key to sign them with:
      the words are then written. */
  const drawn = (text: string, style: DrawnStyle, tone: Tone): string | null => {
    const d = DRAWN[style], imgs = drawnChunks(style, text).map((chunk, i, all) => {
      const url = textUrl(assets, theme, style, tone, chunk), w = drawnWidth(style, chunk);
      return url && `<img src="${esc(url)}" width="${w}" height="${d.height}" alt="${esc(chunk)}" style="display:inline-block;vertical-align:top;margin:0 ${i < all.length - 1 ? d.size / 2 : 0}px 0 0;max-width:100%;height:auto;border:0;${FONT};font-size:${d.size - 2}px;line-height:${d.height}px;color:${toneColor(theme, tone)}">`;
    });
    return imgs.every(Boolean) ? imgs.join('') : null;
  };
  /** A line of drawn words, or of the same words written; `cls` is what the written ones go by in the phone's rules. */
  const line = (text: string, style: DrawnStyle, tone: Tone, { tag = 'p', gap = 8, cls = '' }: { tag?: string; gap?: number; cls?: string } = {}) => {
    const pic = drawn(text, style, tone), d = DRAWN[style];
    return pic ? `<${tag} style="margin:0 0 ${gap}px;font-size:0;line-height:0">${pic}</${tag}>`
      : `<${tag}${cls ? ` class="${cls}"` : ''} style="margin:0 0 ${gap}px;${FONT};font-size:${d.size}px;line-height:${d.height}px;color:${toneColor(theme, tone)}${d.strike ? ';text-decoration:line-through' : ''}${shadow}">${esc(text)}</${tag}>`;
  };
  const p = (s: string, gap = 16, color = c.ink) => `<p class="jod-ord" style="margin:0 0 ${gap}px;${FONT};font-size:15px;line-height:24px;color:${color}${shadow}">${words(s)}</p>`;
  /** One of the game's slots, with a number or an item in it. */
  const slot = (inner: string) => table('', 'border-collapse:separate', `<tr><td width="40" height="40" align="center" valign="middle" bgcolor="#8b8b8b" style="width:40px;height:40px;background:#8b8b8b;border:2px solid;border-color:#373737 #ffffff #ffffff #373737;font-size:0;line-height:0">${inner}</td></tr>`);
  /** What a slot holds, and what is said of it beside it. */
  const held = (inner: string, title: string, text: string, last: boolean) =>
    table('width="100%"', '', `<tr><td width="60" valign="top" style="width:60px;padding:0 0 ${last ? 0 : 16}px">${slot(inner)}</td><td valign="top" style="padding:0 0 ${last ? 0 : 16}px">${line(title, 'item', 'edge', { gap: 2 })}${p(text, 0)}</td></tr>`);
  const digit = (n: string) => { const pic = drawn(n, 'value', 'stone'); return pic ?? `<span style="${FONT};font-size:24px;line-height:32px;color:#ffffff;text-shadow:2px 2px 0 #373737">${n}</span>`; };

  /* the button: the site's own stone, lit from above and to the left, with a black edge */
  const button = (b: { label: string; url: string }, gap = 12) =>
    table('class="jod-takki"', `margin:0 0 ${gap}px;border:2px solid #000000;border-collapse:separate`, `<tr><td bgcolor="#6e6e6e" align="center" style="background:#6e6e6e;border:2px solid;border-color:#a9a9a9 #4c4c4c #4c4c4c #a9a9a9;border-bottom-width:4px"><a href="${esc(b.url)}" style="display:block;padding:12px 24px 10px;${FONT};font-size:16px;line-height:20px;color:#ffffff;text-decoration:none;text-shadow:2px 2px 0 #373737">${drawn(b.label, 'button', 'stone') ?? esc(b.label).replace(/ kl\. /g, ' kl.&nbsp;')}</a></td></tr>`);
  const link = (l: { label: string; url: string }) => `<a class="jod-ord" href="${esc(l.url)}" style="${FONT};font-size:15px;line-height:28px;white-space:nowrap;color:${c.link};text-decoration:underline${shadow}">${esc(l.label)}</a>`;

  const heading = headingInArt ? '' : `<h1 class="jod-h1" style="margin:0 0 20px;${FONT};font-size:32px;line-height:40px;color:${c.ink}${shadow}">${esc(letter.heading)}</h1>`;
  const lead = letter.lead ? `<p class="jod-lead" style="margin:0 0 16px;${FONT};font-size:17px;line-height:28px;color:${c.ink}${shadow}">${words(letter.lead)}</p>` : '';
  const when = letter.when?.length
    ? `${line(letter.struck ? 'Aflýst' : letter.when.length > 1 ? 'Tímarnir' : 'Hvenær', 'label', letter.struck ? 'edge' : 'faint', { gap: 4 })}${letter.when.map((w, i, all) => line(w, letter.struck ? 'struck' : 'value', 'ink', { gap: i < all.length - 1 ? 4 : 20, cls: 'jod-when' })).join('')}`
    : '';
  /* the server's address in the game's own field, to be copied from */
  const facts = letter.facts?.length
    ? letter.facts.map((f, i) => i === 0
      ? `${line(f.label, 'label', 'faint', { gap: 4 })}${table('width="100%"', 'margin:0 0 16px;border-collapse:separate;max-width:420px', `<tr><td bgcolor="#000000" style="background:#000000;border:2px solid #a0a0a0;padding:10px 12px 8px"><p class="jod-fact" style="margin:0;${FONT};font-size:17px;line-height:24px;color:#ffffff">${words(f.value)}</p></td></tr>`)}`
      : `${line(f.label, 'label', 'faint', { gap: 2 })}${p(f.value, 24)}`).join('')
    : '';
  const steps = letter.steps ? `${line(letter.steps.title, 'title', 'ink', { tag: 'h2', gap: 16 })}${letter.steps.list.map((s, i, all) => held(digit(String(i + 1)), s.title, s.text, i === all.length - 1)).join('')}<div style="height:24px;line-height:24px;font-size:0">&nbsp;</div>` : '';

  /* answers straight from the letter: a button each, one under another, all as wide; a quiet one ("Kemst ekki") first of the links under them */
  const loud = (letter.answers ?? []).filter(a => !a.quiet), buttons = [...loud, ...(letter.button ? [letter.button] : [])];
  const links = [...(letter.answers ?? []).filter(a => a.quiet), ...(letter.links ?? [])].map(link).join('<span style="font-size:15px">&nbsp;&nbsp; </span>');
  const actions = `${buttons.length ? table('class="jod-takkar"', 'margin:4px 0 0', `<tr><td>${buttons.map(b => button(b).replace('class="jod-takki"', 'class="jod-takki" width="100%"')).join('')}</td></tr>`) : ''}${links ? `<p style="margin:0 0 4px;font-size:0;line-height:28px">${links}</p>` : ''}`;

  /** What the words are on, hung on the rock: a sheet of paper on a pin, or boards. */
  const hung = (inner: string, last = false) => table(`class="jod-blad" width="100%" bgcolor="${c.ground}"`, `margin:0 0 ${last ? 0 : 24}px;background-color:${c.ground};border-bottom:4px solid ${c.edge};box-shadow:0 2px 3px rgba(0,0,0,0.4),0 12px 20px rgba(0,0,0,0.45)`,
    `<tr><td align="center" height="28" style="height:28px;padding:6px 0 0;font-size:0;line-height:0" valign="top">${theme === 'sunset' ? `<img src="${esc(`${assets}/email/naglinn.png`)}" width="12" height="12" alt="" style="display:inline-block;width:12px;height:12px;border:0">` : ''}</td></tr>
<tr><td class="jod-pad" align="left" style="padding:0 36px 24px">
${inner}
</td></tr>`);
  /* what one of the crew said, on a board of oak over the letter */
  const quote = letter.quote
    ? table('class="jod-fjol" width="100%" bgcolor="#be9d68"', 'margin:0 0 24px;background-color:#be9d68;border-top:2px solid #dcc08c;border-bottom:4px solid #7a5a35;box-shadow:0 2px 3px rgba(0,0,0,0.4),0 12px 20px rgba(0,0,0,0.45)',
      `<tr><td class="jod-pad" align="left" style="padding:18px 36px 14px"><p class="${letter.quote.length > 70 ? 'jod-ord' : 'jod-stort'}" style="margin:0;${FONT};font-size:${letter.quote.length > 70 ? 15 : 19}px;line-height:${letter.quote.length > 70 ? 24 : 28}px;color:#2a1a0c">„${esc(letter.quote)}“</p></td></tr>`)
    : '';
  const sheet = hung(`${heading}${lead}${when}${letter.lines.map(l => p(l)).join('\n')}${facts}${steps}${actions}`);
  const items = letter.items
    ? hung(`${line(letter.items.title, 'title', 'ink', { tag: 'h2', gap: 16 })}${letter.items.list.map((it, i, all) => held(`<img src="${esc(iconUrl(assets, it.icon))}" width="32" height="32" alt="" style="display:block;margin:0 auto;width:32px;height:32px;border:0">`, it.title, it.text, i === all.length - 1)).join('')}`)
    : '';
  const verse = letter.verse?.length
    ? `<img src="${esc(verseUrl(assets, theme, letter.kind))}" width="${VERSE_ART.width}" height="${VERSE_ART.height}" alt="${esc(letter.verse.join(' / '))}" style="display:block;margin:0 auto 24px;width:100%;max-width:${VERSE_ART.width}px;height:auto;border:0;${FONT};font-size:15px;line-height:24px;text-align:center;color:${PALE}">`
    : '';

  const small = `margin:0 0 8px;${FONT};font-size:12px;line-height:20px;color:${PALE}`;
  const foot = letter.foot.map(f => `<p class="jod-smatt" style="${small}">${words(f)}</p>`).join('')
    + (letter.button ? `<p class="jod-smatt" style="${small};word-break:break-all">Virkar hnappurinn ekki? Opnaðu <a href="${esc(letter.button.url)}" style="color:${PALE}">${esc(letter.button.url)}</a></p>` : '')
    + (letter.footLink ? `<p class="jod-smatt" style="${small}"><a href="${esc(letter.footLink.url)}" style="color:#ffd76a">${esc(letter.footLink.label)}</a></p>` : '');

  /* back to the site, with the rooms' own items */
  const doors = ([['Heimurinn', 'map', '/'], ['Taflan', 'board', '/taflan'], ['Harðhausar', 'wanted', '/crew']] as [string, MailIcon, string][])
    .map(([label, icon, path]) => `<td align="center" style="padding:0 12px"><a href="${esc(`${assets}${path}`)}" style="display:block;${FONT};font-size:13px;line-height:24px;color:#ffffff;text-decoration:none" class="jod-ord"><img src="${esc(iconUrl(assets, icon))}" width="32" height="32" alt="" style="display:block;margin:0 auto 4px;width:32px;height:32px;border:0">${esc(label)}</a></td>`).join('');

  const html = `<!doctype html>
<html lang="is" dir="ltr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<meta name="color-scheme" content="${c.scheme} only">
<meta name="supported-color-schemes" content="${c.scheme} only">
<title>${esc(letter.subject)}</title>
<style>
${webFonts ? `@font-face{font-family:Jodletur;font-style:normal;font-weight:400;src:url(${assets}/email-fonts/jodletur.woff2) format('woff2')}
.jod-ord,.jod-smatt,.jod-fact{font-size:16px!important}.jod-lead,.jod-stort{font-size:24px!important;line-height:32px!important}.jod-smatt{line-height:22px!important}
.jod-blad{background-image:url(${assets}/email/${c.grain}.jpg)!important}.jod-fjol{background-image:url(${assets}/email/fjol-oak.jpg)!important}
@media (max-width:700px){.jod-lead{font-size:16px!important;line-height:24px!important}}
` : ''}:root{color-scheme:${c.scheme} only}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;font-size:inherit!important;font-family:inherit!important;font-weight:inherit!important;line-height:inherit!important}
</style>
<style>
body{margin:0;padding:0;word-spacing:normal;-webkit-text-size-adjust:100%;text-size-adjust:100%}
a{text-decoration-thickness:2px;text-underline-offset:4px}
@media (max-width:700px){.jod-berg{padding-left:12px!important;padding-right:12px!important}.jod-pad{padding-left:20px!important;padding-right:20px!important}.jod-takkar,.jod-takki{width:100%!important}}
</style>
</head>
<body style="margin:0;padding:0;word-spacing:normal">
<div role="article" aria-roledescription="email" aria-label="${esc(letter.subject)}" lang="is" dir="ltr">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(letter.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:0">
<table role="presentation" width="${ART.width}" cellpadding="0" cellspacing="0" bgcolor="${ROCK}" style="width:100%;max-width:${ART.width}px;background-color:${ROCK}">
<tr><td bgcolor="${ROCK}" style="background-color:${ROCK};font-size:0;line-height:0"><a href="${esc(assets)}" style="text-decoration:none"><img src="${esc(art)}" width="${ART.width}" height="${ART.height}" alt="${esc(headingInArt ? letter.heading : `${BRAND} · ${BANNERS[letter.kind].title}`)}" style="display:block;width:100%;max-width:${ART.width}px;height:auto;border:0;${FONT};font-size:24px;line-height:32px;text-align:center;color:#ffffff"></a></td></tr>
<tr><td class="jod-berg" align="center" background="${esc(`${assets}/email/berg.jpg`)}" bgcolor="${ROCK}" style="background-color:${ROCK};background-image:url(${assets}/email/berg.jpg);background-position:top center;padding:24px 32px 32px">
${quote}${sheet}${items}${verse}
${table(`width="100%" bgcolor="${STRIP}"`, `background-color:${STRIP}`, `<tr><td class="jod-pad" align="left" style="padding:16px 24px 8px">${foot}</td></tr>`)}
</td></tr>
<tr><td align="center" bgcolor="${BAR}" style="background-color:${BAR};padding:20px 12px 16px">
${table('align="center"', 'margin:0 auto 12px', `<tr>${doors}</tr>`)}
<p class="jod-smatt" style="margin:0;${FONT};font-size:11px;line-height:20px;color:#a3988a">Stimplað í JOÐ ${esc(postmark(now)).replace(' kl. ', ' kl.&nbsp;')}</p>
</td></tr>
</table>
</td></tr>
</table>
</div>
</body>
</html>`;

  const text = [
    letter.heading.toUpperCase(),
    '',
    ...(letter.lead ? [letter.lead, ''] : []),
    ...(letter.quote ? [`„${letter.quote}“`, ''] : []),
    ...(letter.when?.length ? [...letter.when.map(w => `${letter.struck ? '(aflýst) ' : ''}${w}`), ''] : []),
    ...letter.lines.flatMap(l => [l, '']),
    ...(letter.facts ?? []).flatMap(f => [`${f.label}: ${f.value}`]),
    ...(letter.facts?.length ? [''] : []),
    ...(letter.steps ? [letter.steps.title.toUpperCase(), ...letter.steps.list.flatMap((s, i) => [`${i + 1}. ${s.title}`, `   ${s.text}`]), ''] : []),
    ...(letter.answers ?? []).flatMap(a => [`${a.label}: ${a.url}`, '']),
    ...(letter.button ? [`${letter.button.label}: ${letter.button.url}`, ''] : []),
    ...(letter.links ?? []).flatMap(l => [`${l.label}: ${l.url}`, '']),
    ...(letter.items ? [letter.items.title.toUpperCase(), ...letter.items.list.flatMap(it => [`* ${it.title}: ${it.text}`]), ''] : []),
    ...(letter.verse?.length ? [...(letter.verseIntro ? [`${letter.verseIntro}:`, ''] : []), ...letter.verse, ''] : []),
    '--',
    ...letter.foot,
    ...(letter.footLink ? [`${letter.footLink.label}: ${letter.footLink.url}`] : []),
    '',
    `${BRAND} · ${SERVER}`,
  ].join('\n').trim() + '\n';

  return { subject: letter.subject, html, text };
}
