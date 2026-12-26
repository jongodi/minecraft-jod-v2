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
// All of it is drawn in Joðletur and in the site's own materials, because Gmail
// and Outlook load no fonts and drop the paper: a letter written as words was
// another letter there. It is laid out to the pixel, once for a computer and
// once for a phone (src/lib/mail-sheet.ts), cut into strips where something can
// be clicked, and drawn by /api/mail-art?d=sheet (src/lib/mail-strip.tsx). The
// address of a strip carries what is on it and is signed, so the site only ever
// draws words it wrote itself. What a strip says is in its alt, for those who
// hear the letter read and where pictures are not shown, and the whole letter
// goes along as plain text. Without a key to sign with, the words are written.
//
// Only what has to be copied stays words, at the very foot: the button's
// address, the server's, and the postmark, which is another each minute, since
// Gmail folds away the end of a letter that matches one before it in a thread.
//
// Mail apps read only the simplest HTML: tables, inline styles, no scripts.
// Gmail keeps a <style> only if it can read every rule in it, so what it
// cannot read (the font, Apple's detectors) sits in a block of its own and the
// rest in another: which of the two letters is shown, and the grounds under the
// strips. Those are gradients of one colour, because Gmail's phone app at night
// turns a plain ground dark but leaves a picture, and a gradient, as it was.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { BANNERS, BRAND, SERVER, type Letter, type MailKind } from '@/lib/email-copy';
import { isCrewUsername, canonicalUsername } from '@/lib/crew-types';
import type { MailIcon } from '@/lib/mail-icons';
import { moonPhase } from '@/lib/moon';
import { FORMS, laidOut, unpack, type Drawing, type Form, type Row, type Strip } from '@/lib/mail-sheet';
import type { DrawnStyle, Tone } from '@/lib/mail-text';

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
const DRAW_VERSION = 9;
/** What a heading's signature is made with. Changing it costs every letter
    already sent its heading (the picture falls back to the plain title), so
    it is kept apart from the drawing's version. */
const SIGN_VERSION = 4;

/** The picture's size as shown, as wide as the letter; it is drawn at twice this, as the others are. */
export const ART = { width: 680, height: 272 };
/** The verse's sign, with the beam it hangs from. */
export const VERSE_ART = { width: 480, height: 240 };

export interface Look {
  /** what the words are on, as a colour and as the picture of it, and the line it is parted with */
  ground: string; grain: string; edge: string;
  ink: string; label: string; strong: string; link: string;
  /** the shadow the game's letters have, on the boards */
  shadow: string;
  scheme: 'light' | 'dark';
}
export const LOOKS: Record<Theme, Look> = {
  sunset:   { ground: '#ecdfc0', grain: 'bladid',      edge: '#cdbb8f', ink: '#35281a', label: '#7a5526', strong: '#8a2a16', link: '#8a2a16', shadow: '', scheme: 'light' },
  campfire: { ground: '#4a3622', grain: 'fjol-spruce', edge: '#2c1e12', ink: '#ffffff', label: '#ffd76a', strong: '#ff9d7a', link: '#ffd76a', shadow: '#1d130a', scheme: 'dark' },
};
/* the rock, the strip small words are read on over it, and the bar at the foot, as on the site */
const ROCK = '#292624';
export const STRIP = '#17120f', BAR = '#15100d', PALE = '#cfc6b8';
/* what is round the letter where the window is wider than it */
const ROUND = '#1b1815';
const FONT = `font-family:Jodletur,Verdana,Geneva,Tahoma,sans-serif;font-weight:400;font-synthesis:none`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The server's address, kept from being made a link of: Gmail turns a bare
   address into one, blue and underlined, and this one opens no page. A dot
   in a span of its own breaks what it looks for, and copies as it reads. */
const SERVER_HTML = esc(SERVER).replace(/\./g, '<span style="color:inherit">.</span>');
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

/** Where a few words were drawn in letters sent before the whole letter was
    (src/lib/mail-text.ts). Those letters are opened still, so the site goes
    on answering for them. Null without a key to sign with. */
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

const signSheet = (x: string) => createHmac('sha256', artKey()).update(`mail-sheet|${SIGN_VERSION}|${x}`).digest('base64url').slice(0, 22);
/** Where a strip of a letter is drawn, signed; null without a key to sign it with. */
export const stripUrl = (assets: string, x: string): string | null => (artKey() ? `${assets}/api/mail-art?d=sheet&v=${DRAW_VERSION}&s=${signSheet(x)}&x=${x}` : null);
/** What a strip's address says to draw, if the site signed it; null otherwise. */
export function stripOf(x: string | null, s: string | null): Drawing | null {
  if (!x || !s || !artKey()) return null;
  const want = Buffer.from(signSheet(x)), got = Buffer.from(s);
  return want.length === got.length && timingSafeEqual(want, got) ? unpack(x) : null;
}

/** When a letter was stamped, as the foot says it: "19. nóvember 2026 kl. 16:05" (Iceland keeps UTC). */
export function postmark(now: number): string {
  const d = new Date(now);
  const date = d.toLocaleDateString('is-IS', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `${date} kl. ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export interface Rendered { subject: string; html: string; text: string }

export interface RenderOptions {
  /** when the letter is written: its postmark, and the moon over the town */
  now?: number;
}

/* what each part of a letter is on, and the words there where pictures are not shown */
const under = (c: Look): Record<Strip['on'], [ground: string, ink: string]> => ({ p: [c.ground, c.ink], o: ['#be9d68', '#2a1a0c'], d: [STRIP, PALE], b: [BAR, '#ffffff'], k: [ROCK, PALE] });

/** The letter on its ground. `assets` is the site address the pictures and
    the font are fetched from and the foot's links lead to. */
export function renderLetter(letter: Letter, theme: Theme, assets: string, { now = Date.now() }: RenderOptions = {}): Rendered {
  const c = LOOKS[theme], on = under(c), table = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%">';
  /* the heading is drawn in the picture when it can be signed; otherwise it is written over the words */
  const art = artUrl(assets, theme, letter.kind, letter.heading, { figures: letter.figures, moon: moonPhase(new Date(now)) });
  const headingInArt = art.includes('&h=');
  /* back to the site, with the rooms' own items */
  const doors: { label: string; icon: MailIcon; url: string }[] = [{ label: 'Heimurinn', icon: 'map', url: `${assets}/` }, { label: 'Taflan', icon: 'board', url: `${assets}/taflan` }, { label: 'Harðhausar', icon: 'wanted', url: `${assets}/crew` }];

  /** A strip drawn. Words that lead nowhere of their own lead to the site: Gmail lays its own buttons over a picture that is not a link. */
  const drawn = ({ part, height, on: ground, x }: Strip, form: Form, alone: boolean) => {
    const w = part.to - part.from, share = Math.floor(w / FORMS[form].width * 1e6) / 1e4;
    const img = `<img src="${esc(stripUrl(assets, x)!)}" width="${w}" height="${height}" alt="${esc(part.alt)}" style="display:${alone ? 'block' : 'inline-block'};vertical-align:top;width:${alone ? 100 : share}%;height:auto;border:0;background-color:${on[ground][0]};${FONT};font-size:15px;line-height:22px;color:${on[ground][1]}">`;
    return part.alt ? `<a href="${esc(part.href ?? `${assets}/`)}" style="text-decoration:none;color:${on[ground][1]}">${img}</a>` : img;
  };
  /** The same as words, when there is no key to sign a picture with. */
  const written = (row: Row) => row.filter(s => s.part.alt).map(({ part, on: ground }) => {
    const color = on[ground][1], said = esc(part.alt).split(esc(SERVER)).join(SERVER_HTML);
    return `<p style="margin:0;padding:8px 36px;${FONT};font-size:15px;line-height:24px;color:${color}">${part.href ? `<a href="${esc(part.href)}" style="color:${color}">${said}</a>` : said}</p>`;
  }).join('');
  const stack = (form: Form) => `${table}${laidOut(letter, theme === 'sunset' ? 0 : 1, form, doors).map(row => {
    const inner = artKey() ? row.map(s => drawn(s, form, row.length === 1)).join('') : written(row), ground = row[0].on;
    return inner && `<tr><td class="jod-${ground}" bgcolor="${on[ground][0]}" style="background-color:${on[ground][0]}${artKey() ? ';font-size:0;line-height:0' : ''}">${inner}</td></tr>`;
  }).join('\n')}</table>`;
  /* the ground goes on under the seam between two strips, which a phone may draw a hair apart */
  const seam = (form: Form) => {
    const { left, right, width } = FORMS[form], a = `${(left / width * 100).toFixed(3)}%`, b = `${(right / width * 100).toFixed(3)}%`;
    return (['p', 'o', 'd'] as const).map(g => `.jod-form-${form} .jod-${g}{background-image:linear-gradient(to right,${ROCK} ${a},${on[g][0]} ${a},${on[g][0]} ${b},${ROCK} ${b})}`).join('');
  };
  const plain = (cls: string, color: string) => `.${cls}{background-image:linear-gradient(${color},${color})}`;

  const small = `margin:0 0 6px;${FONT};font-size:12px;line-height:20px;color:#a3988a`;
  /* to be copied: the button's address, and the one the game asks for */
  const foot = (letter.button ? `<p style="${small};word-break:break-all">Virkar hnappurinn ekki? Opnaðu <a href="${esc(letter.button.url)}" style="color:#a3988a">${esc(letter.button.url)}</a></p>` : '')
    + (letter.facts ? `<p style="${small}">Heimilisfang þjónsins: ${SERVER_HTML}</p>` : '')
    + `<p style="${small}">Stimplað í JOÐ ${esc(postmark(now)).replace(' kl. ', ' kl.&nbsp;')}</p>`;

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
@font-face{font-family:Jodletur;font-style:normal;font-weight:400;src:url(${assets}/email-fonts/jodletur.woff2) format('woff2')}
:root{color-scheme:${c.scheme} only}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;font-size:inherit!important;font-family:inherit!important;font-weight:inherit!important;line-height:inherit!important}
</style>
<style>
body{margin:0;padding:0;word-spacing:normal;-webkit-text-size-adjust:100%;text-size-adjust:100%}
${plain('jod-um', ROUND)}${plain('jod-k', ROCK)}${plain('jod-b', BAR)}
${seam('b')}
${seam('m')}
@media (max-width:600px){.jod-form-b{display:none!important}.jod-form-m{display:block!important;max-height:none!important;overflow:visible!important}}
</style>
</head>
<body style="margin:0;padding:0;word-spacing:normal">
<div role="article" aria-roledescription="email" aria-label="${esc(letter.subject)}" lang="is" dir="ltr">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(letter.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${ROUND}" class="jod-um" style="background-color:${ROUND}">
<tr><td align="center" style="padding:0">
<table role="presentation" width="${ART.width}" cellpadding="0" cellspacing="0" style="width:100%;max-width:${ART.width}px">
<tr><td class="jod-k" bgcolor="${ROCK}" style="background-color:${ROCK};font-size:0;line-height:0"><a href="${esc(assets)}" style="text-decoration:none"><img src="${esc(art)}" width="${ART.width}" height="${ART.height}" alt="${esc(headingInArt ? letter.heading : `${BRAND} · ${BANNERS[letter.kind].title}`)}" style="display:block;width:100%;max-width:${ART.width}px;height:auto;border:0;${FONT};font-size:24px;line-height:32px;text-align:center;color:#ffffff"></a></td></tr>
${headingInArt ? '' : `<tr><td bgcolor="${c.ground}" style="background-color:${c.ground}"><h1 style="margin:0;padding:24px 36px 8px;${FONT};font-size:32px;line-height:40px;color:${c.ink}">${esc(letter.heading)}</h1></td></tr>`}
<tr><td align="left" style="padding:0">
<div${artKey() ? ' class="jod-form-b"' : ''}>${stack('b')}</div>
${artKey() ? `<div class="jod-form-m" style="display:none;max-height:0;overflow:hidden;mso-hide:all">${stack('m')}</div>` : ''}
</td></tr>
<tr><td class="jod-b" align="center" bgcolor="${BAR}" style="background-color:${BAR};padding:8px 20px 20px">
${foot}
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
