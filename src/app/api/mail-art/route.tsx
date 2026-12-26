import type { NextRequest } from 'next/server';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MAIL_KINDS, VERSES, type MailKind } from '@/lib/email-copy';
import { VERSE_ART, artHeading, figuresOf, isTheme, stripOf, textOf, toneColor, toneShadow, type Theme } from '@/lib/email-design';
import { MAIL_ICONS, isMailIcon } from '@/lib/mail-icons';
import { scene } from '@/lib/mail-scene';
import { DRAWN, drawnWidth, isDrawnStyle, isTone } from '@/lib/mail-text';
import { signpost } from '@/lib/mail-sign';
import { strip } from '@/lib/mail-strip';

/* The pictures in a letter (src/lib/email-design.ts), drawn here so they are
   the same in every mail app, Gmail included.

     ?t=&k=        the picture at the top (src/lib/mail-scene.tsx): ?t= what
                   the letter is written on, ?k= the letter, ?h= its own
                   heading with ?s= the site's signature on it, ?f= the crew in
                   it (Minecraft names, the crew's only) and ?m= the moon's
                   phase over the town by night
     ?d=sheet      a strip of the letter itself (src/lib/mail-strip.tsx): ?x=
                   everything on it, packed (src/lib/mail-sheet.ts), with ?s=
                   the site's signature

   and three for the letters sent before those were drawn whole, which are
   opened still:

     ?d=verse      the letter's verse on a sign that hangs from a beam (?t=, ?k=)
     ?d=text       a few words in Joðletur (src/lib/mail-text.ts): ?y= the
                   style, ?c= the colour's part in the look, ?x= the words with
                   ?s= the site's signature on them, on no ground of their own
     ?d=icon&i=    a small picture (src/lib/mail-icons.ts)

   Words are only drawn when the signature holds, so nobody can have the
   site draw a picture saying anything it did not write; without one (or with
   a stale one) the picture at the top says the letter's title from BANNERS in
   email-copy.ts. ?v= changes with the words and the drawing, so a mail app
   fetches the new picture once they do, and otherwise keeps it.

   Drawn at twice the size it is shown, for sharp phone screens. */

const IMMUTABLE = 'public, max-age=31536000, s-maxage=31536000, immutable';
/* a picture whose crew could not be fetched is drawn again before long, so the skins come in */
const SHORT = 'public, max-age=600, s-maxage=600';
const none = () => new Response('Not found', { status: 404 });

/** Words on nothing, twice as large as they are shown. */
async function draw(width: number, height: number, words: ReactElement): Promise<Response> {
  const font = await readFile(join(process.cwd(), 'src/app/fonts/jodletur.ttf'));
  return new ImageResponse(words, { width: width * 2, height: height * 2, fonts: [{ name: 'Jodletur', data: font, weight: 400, style: 'normal' }], headers: { 'Cache-Control': IMMUTABLE } });
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, d = q.get('d');

  if (d === 'icon') {
    const icon = q.get('i');
    if (!isMailIcon(icon)) return none();
    return new Response(new Uint8Array(await readFile(join(process.cwd(), 'public/email', `${MAIL_ICONS[icon]}.png`))), { headers: { 'Content-Type': 'image/png', 'Cache-Control': IMMUTABLE } });
  }

  if (d === 'sheet') {
    /* a strip the site did not sign is never drawn */
    const drawing = stripOf(q.get('x'), q.get('s'));
    if (!drawing) return none();
    return new Response(new Uint8Array(await strip(drawing)), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': IMMUTABLE } });
  }

  const t = q.get('t');
  if (!isTheme(t)) return none();
  const theme: Theme = t;

  if (d === 'text') {
    const y = q.get('y'), tone = q.get('c');
    if (!isDrawnStyle(y) || !isTone(tone)) return none();
    /* words the site did not sign are never drawn */
    const text = textOf(theme, y, tone, q.get('x'), q.get('s'));
    if (!text) return none();
    const { size, height, strike } = DRAWN[y], width = drawnWidth(y, text), shadow = toneShadow(theme, tone), color = toneColor(theme, tone), px = size / 8 * 2;
    const word = (x: number, c: string) => <div key={c} style={{ position: 'absolute', left: x, top: x, display: 'flex', whiteSpace: 'nowrap', color: c }}>{text}</div>;
    return draw(width, height, (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jodletur', fontSize: size * 2, lineHeight: 1.2 }}>
        {shadow ? word(px, shadow) : null}{word(0, color)}
        {strike ? <div style={{ position: 'absolute', left: 0, right: 0, top: size + px * 1.5, height: px, display: 'flex', background: toneColor(theme, 'edge') }} /> : null}
      </div>
    ));
  }

  const k = q.get('k') as MailKind | null;
  if (!k || !MAIL_KINDS.includes(k)) return none();
  if (d === 'verse') {
    const png = await signpost(VERSES[k], theme, { width: VERSE_ART.width * 2, height: VERSE_ART.height * 2 });
    return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': IMMUTABLE } });
  }

  /* a heading the site did not sign is never drawn; the picture says the title instead */
  return scene({
    kind: k, theme, heading: artHeading(theme, k, q.get('h'), q.get('s')), names: k === 'out' ? [] : figuresOf(q.get('f')),
    moon: /^[0-7]$/.test(q.get('m') ?? '') ? Number(q.get('m')) : 4,
  }, known => ({ 'Cache-Control': known ? IMMUTABLE : SHORT }));
}
