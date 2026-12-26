import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BANNERS, MAIL_KINDS, SERVER, VERSES, crewBut, welcomeLetter, type Letter } from '@/lib/email-copy';
import { DEFAULT_THEMES, THEMES, artHeading, artUrl, figuresOf, postmark, renderLetter, stripOf, textOf, textUrl } from '@/lib/email-design';
import { wide } from '@/lib/jodletur';
import { FORMS, LINES, broken, laidOut, pack, unpack, type Drawing } from '@/lib/mail-sheet';
import { MAIL_ICONS, iconUrl, type MailIcon } from '@/lib/mail-icons';
import { moonPhase } from '@/lib/moon';
import { readThemes, setTheme } from '@/lib/email-settings';
import { sampleLetter } from '@/lib/email-samples';

const SITE = 'https://jod.test';
const DOORS = [{ label: 'Heimurinn', icon: 'map' as const, url: `${SITE}/` }, { label: 'Taflan', icon: 'board' as const, url: `${SITE}/taflan` }, { label: 'Harðhausar', icon: 'wanted' as const, url: `${SITE}/crew` }];
const NOW = Date.parse('2026-11-19T16:05:00Z');
const letter = (over: Partial<Letter> = {}): Letter => ({
  kind: 'lit', subject: 'Bál <b>í kvöld</b>', preheader: 'Kemur þú?', heading: 'Bál <b>í kvöld</b>',
  quote: 'Byggjum & berjumst', when: ['Laugardag 10. okt. kl. 20:00'], lines: ['Hakinn bíður.'],
  button: { label: 'Svara', url: 'https://jod.test/kvold/a1?x=1&y="2"' },
  links: [{ label: 'Í dagatalið', url: 'https://jod.test/kvold/a1/dagatal.ics' }],
  foot: ['smátt letur'], footLink: { label: 'Veggurinn þinn', url: 'https://jod.test/crew/joenana' },
  ...over,
});

describe('a letter on its ground', () => {
  it('escapes what it is given and says the same in plain text', () => {
    const { subject, html, text } = renderLetter(letter(), 'sunset', SITE);
    expect(subject).toBe('Bál <b>í kvöld</b>');
    expect(html).toContain('Bál &lt;b&gt;í kvöld&lt;/b&gt;');
    expect(html).toContain('„Byggjum &amp; berjumst“');
    expect(html).toContain('href="https://jod.test/kvold/a1?x=1&amp;y=&quot;2&quot;"');
    expect(html).not.toContain('<b>');
    expect(text).toContain('BÁL <B>Í KVÖLD</B>');
    expect(text).toContain('Svara: https://jod.test/kvold/a1?x=1&y="2"');
    expect(text).toContain('Í dagatalið: https://jod.test/kvold/a1/dagatal.ics');
    expect(text).toContain('Veggurinn þinn: https://jod.test/crew/joenana');
  });

  it('carries its picture, with tonight\'s moon over the town, the font and the line the inbox shows', () => {
    const { html } = renderLetter(letter({ kind: 'soon' }), 'campfire', SITE, { now: NOW });
    expect(html).toContain(`src="${artUrl(SITE, 'campfire', 'soon', undefined, { moon: moonPhase(new Date(NOW)) }).replace(/&/g, '&amp;')}"`);
    expect(html).toContain(`&amp;m=${moonPhase(new Date(NOW))}`);
    /* the sun has no moon, and neither has a cave */
    expect(artUrl(SITE, 'campfire', 'lit', undefined, { moon: 3 })).not.toContain('&m=');
    expect(renderLetter(letter({ kind: 'soon' }), 'sunset', SITE, { now: NOW }).html).not.toMatch(/mail-art\?t=sunset[^"]*&amp;m=/);
    expect(html).toContain(`url(${SITE}/email-fonts/jodletur.woff2)`);
    expect(html).toContain('Kemur þú?');
    expect(html).toContain('content="dark only"');
    expect(renderLetter(letter(), 'sunset', SITE).html).toContain('content="light only"');
  });

  it('has the button\'s address in the small print and its links under it', () => {
    const { html } = renderLetter(letter(), 'sunset', SITE);
    expect(html).toContain('Virkar hnappurinn ekki? Opnaðu <a href="https://jod.test/kvold/a1?x=1&amp;y=&quot;2&quot;"');
    expect(html.indexOf('>Svara<')).toBeLessThan(html.indexOf('href="https://jod.test/kvold/a1/dagatal.ics"'));
    /* read as a letter, in Icelandic, by a screen reader */
    expect(html).toContain('role="article" aria-roledescription="email"');
    expect(html).toMatch(/<div role="article"[^>]* lang="is"/);
  });

  it('keeps what Gmail cannot read apart from what it can, and which letter a phone shows with the latter', () => {
    const { html } = renderLetter(letter(), 'sunset', SITE);
    const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]);
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toContain('@font-face');
    expect(blocks[0]).toContain('x-apple-data-detectors');
    expect(blocks[1]).not.toContain('@font-face');
    expect(blocks[1]).not.toContain('[');
    expect(blocks[1]).toContain('@media (max-width:600px)');
    /* times and addresses are not made links of on the phone */
    expect(html).toContain('<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">');
  });

  it('carries a postmark of its own minute, so Gmail does not fold the foot away in a thread', () => {
    expect(postmark(NOW)).toBe('19. nóvember 2026 kl. 16:05');
    const a = renderLetter(letter(), 'sunset', SITE, { now: NOW }).html;
    const b = renderLetter(letter(), 'sunset', SITE, { now: NOW + 60_000 }).html;
    expect(a).toContain('Stimplað í JOÐ 19. nóvember 2026 kl.&nbsp;16:05');
    expect(b).toContain('kl.&nbsp;16:06');
  });

  it('writes the server\'s address so no mail app makes a link of it, and copies as it reads', () => {
    const { html, text } = renderLetter(letter({ lines: [`Tengstu ${SERVER} í kvöld.`] }), 'sunset', SITE);
    expect(html).toContain('Tengstu play<span style="color:inherit">.</span>jodcraft<span style="color:inherit">.</span>world í kvöld.');
    expect(html).not.toMatch(/>[^<]*play\.jodcraft\.world/);
    expect(text).toContain(`Tengstu ${SERVER} í kvöld.`);
  });

  it('gives each picture its own address, which changes with its look', () => {
    const urls = new Set(THEMES.flatMap(t => MAIL_KINDS.map(k => artUrl(SITE, t, k))));
    expect(urls.size).toBe(THEMES.length * MAIL_KINDS.length);
    for (const k of MAIL_KINDS) expect(BANNERS[k].title.length).toBeLessThanOrEqual(20);
  });

  it('draws every made-up letter in both looks', () => {
    for (const k of MAIL_KINDS) for (const t of THEMES) {
      const { subject, html, text } = renderLetter(sampleLetter(k, SITE), t, SITE);
      expect(subject.length).toBeGreaterThan(0);
      expect(html).toContain(`/api/mail-art?t=${t}&amp;k=${k}`);
      /* Gmail cuts a letter off at about 100 kB */
      expect(html.length).toBeLessThan(60_000);
      expect(text).toContain('JOÐcraft · play.jodcraft.world');
      /* every letter ends on its four-line verse, cut on a sign, and in the plain text */
      expect(VERSES[k]).toHaveLength(4);
      expect(html).toContain('max-width:680px');
      expect(html).toContain(VERSES[k].join(' / '));
      expect(text).toContain(VERSES[k].join('\n'));
    }
  });
});

describe('the crew in the picture', () => {
  it('stands up only the crew, as the list spells them, none twice and four at most', () => {
    expect(figuresOf(['JOENANA', 'joenana', 'nobody', 'stebbias'])).toEqual(['joenana', 'stebbias']);
    expect(figuresOf('stebbias,AmmaGaur,ingunnbirta,joenana,Gamla123')).toHaveLength(4);
    expect(figuresOf('<script>,../x')).toEqual([]);
    expect(figuresOf(null)).toEqual([]);
  });

  it('carries who each letter is about', () => {
    const src = (k: typeof MAIL_KINDS[number]) => renderLetter(sampleLetter(k, SITE), DEFAULT_THEMES[k], SITE).html.match(/<img src="([^"]+)"/)![1].replace(/&amp;/g, '&');
    expect(new URL(src('welcome')).searchParams.get('f')).toBe('joenana');
    expect(new URL(src('signin')).searchParams.get('f')).toBe('joenana');
    expect(new URL(src('mention')).searchParams.get('f')).toBe('stebbias');
    expect(new URL(src('lit')).searchParams.get('f')).toBe('stebbias');
    /* the half hour: the reader first, then the others coming */
    expect(new URL(src('soon')).searchParams.get('f')?.split(',')[0]).toBe('joenana');
    /* a fire put out has nobody by it */
    expect(new URL(src('out')).searchParams.get('f')).toBeNull();
  });
});

describe('the welcome', () => {
  const welcome = (over: Partial<Parameters<typeof welcomeLetter>[0]> = {}) => welcomeLetter({
    name: 'Jóna', username: 'joenana', url: 'https://jod.test/api/crew/invite?lykill=k1', expiresAt: '2026-11-26T12:00:00Z', uses: 5,
    site: SITE, crew: crewBut('joenana', { stebbias: 'Stefán' }), version: '26.5', ...over,
  });

  it('greets the member by name and names the rest of the crew, not them', () => {
    const l = welcome();
    expect(l.subject).toBe('Borgarabréfið þitt er komið, Jóna');
    expect(l.heading).toBe('Þú ert borgari í JOÐ, Jóna');
    expect(l.lead).toMatch(/^Hæ Jóna! /);
    expect(l.lines[0]).toMatch(/^Samborgarar þínir eru Stefán, AmmaGaur, .* og eikibleiki\. /);
    /* it goes to those already playing too, so it never says the reader has just come */
    expect(`${l.heading} ${l.lead} ${l.lines.join(' ')} ${l.preheader}`).not.toMatch(/nú þú|Gaman að fá|til að byrja/);
    expect(l.lines[0]).not.toContain('joenana');
  });

  it('says where the game is played, on which version, and how to get in', () => {
    const { html, text } = renderLetter(welcome(), 'sunset', SITE);
    expect(text).toContain(`Heimilisfang þjónsins: ${SERVER}`);
    expect(text).toContain('Útgáfa: Minecraft Java 26.5');
    expect(text).toContain('SVONA KEMSTU INN');
    expect(text).toContain('1. Bættu þjóninum við');
    expect(text).toContain('Skrá mig inn: https://jod.test/api/crew/invite?lykill=k1');
    expect(text).toContain('Lykillinn í hnappnum gildir til 26. nóvember og dugar á fimm tæki.');
    expect(text).toContain('Borgaravísan:');
    expect(text).toContain('Veggurinn þinn: https://jod.test/crew/joenana');
    expect(html).toMatch(/<a href="https:\/\/jod\.test\/api\/crew\/invite\?lykill=k1"[^>]*>Skrá mig inn</);
    expect(html).toContain('Hæ Jóna! ');
    /* without a version known, no number is guessed */
    expect(renderLetter(welcome({ version: null }), 'sunset', SITE).text).toContain('Útgáfa: Minecraft Java\n');
  });

  it('shows what waits on the site, each with its small picture, on a ground of its own', () => {
    const drawn = laidOut(welcome(), 1, 'b', DOORS).flat().map(s => unpack(s.x)!);
    expect(drawn.flatMap(d => d.ops).filter(o => o[0] === 'i').map(o => o[3])).toEqual(['wall', 'board', 'fire', 'wanted']);
    expect(renderLetter(welcome(), 'campfire', SITE).text).toContain('* Harðhausar: Sá sem lofar að mæta en kemur ekki fær nafnbótina Svikarinn. Bara svo þú vitir það.');
  });
});

describe('the small pictures', () => {
  it('are each a file a mail app can fetch', () => {
    for (const icon of Object.keys(MAIL_ICONS) as MailIcon[]) expect(existsSync(join('public', new URL(iconUrl(SITE, icon)).pathname)), icon).toBe(true);
  });
});

describe('the heading in the picture', () => {
  afterEach(() => vi.unstubAllEnvs());
  const parts = (url: string) => new URL(url).searchParams;

  it('is drawn in the picture, signed, when the site has a key', () => {
    vi.stubEnv('CRON_SECRET', 'a-long-secret-for-the-cron-job');
    const { html } = renderLetter(letter({ heading: 'Gríptu hakann, Jóna' }), 'campfire', SITE);
    const src = html.match(/<img src="([^"]+)"/)![1].replace(/&amp;/g, '&');
    const q = parts(src);
    expect(artHeading('campfire', 'lit', q.get('h'), q.get('s'))).toBe('Gríptu hakann, Jóna');
    /* the picture says it, so the paper does not say it again; the picture's alt text does */
    expect(html).not.toContain('<h1');
    expect(html).toContain('alt="Gríptu hakann, Jóna"');
  });

  it('is never drawn from words the site did not sign', () => {
    vi.stubEnv('CRON_SECRET', 'a-long-secret-for-the-cron-job');
    const q = parts(artUrl(SITE, 'sunset', 'lit', 'Bál í kvöld'));
    const forged = Buffer.from('Ókeypis gull hér').toString('base64url');
    expect(artHeading('sunset', 'lit', forged, q.get('s'))).toBeNull();
    expect(artHeading('sunset', 'out', q.get('h'), q.get('s'))).toBeNull();
    expect(artHeading('campfire', 'lit', q.get('h'), q.get('s'))).toBeNull();
    expect(artHeading('sunset', 'lit', q.get('h'), 'x')).toBeNull();
    expect(artHeading('sunset', 'lit', null, null)).toBeNull();
    vi.stubEnv('CRON_SECRET', 'another-secret-after-a-change');
    expect(artHeading('sunset', 'lit', q.get('h'), q.get('s'))).toBeNull();
  });

  it('stays on the paper when there is no key to sign it with', () => {
    vi.stubEnv('CRON_SECRET', '');
    vi.stubEnv('ADMIN_TOKEN', '');
    vi.stubEnv('MAIL_ART_SECRET', '');
    const { html } = renderLetter(letter({ heading: 'Bál í kvöld' }), 'sunset', SITE);
    expect(html).toContain('>Bál í kvöld</h1>');
    /* and so do the words, which nothing is drawn of */
    expect(html).toContain('Hakinn bíður.');
    expect(html).not.toContain('d=sheet');
    expect(html).not.toContain('&amp;h=');
  });

  it('never signs with the admin password, which every letter would carry signatures over', async () => {
    vi.stubEnv('CRON_SECRET', '');
    vi.stubEnv('MAIL_ART_SECRET', '');
    vi.stubEnv('ADMIN_TOKEN', 'the-admin-password');
    const { html } = renderLetter(letter({ heading: 'Bál í kvöld' }), 'sunset', SITE);
    expect(html).not.toContain('&amp;h=');
    const { canAnswerByLink } = await import('@/lib/night-answer');
    expect(canAnswerByLink()).toBe(false);
  });
});

describe('the letter drawn whole', () => {
  afterEach(() => vi.unstubAllEnvs());
  const key = () => vi.stubEnv('CRON_SECRET', 'a-long-secret-for-the-cron-job');
  const strips = (html: string) => [...html.matchAll(/src="([^"]*d=sheet[^"]*)"/g)].map(m => new URL(m[1].replace(/&amp;/g, '&')).searchParams).map(q => stripOf(q.get('x'), q.get('s')));

  it('breaks its lines inside the column, keeps a time whole and cuts a word that is too long', () => {
    for (const l of broken('Þetta bréf staðfestir það sem við vissum öll: þú ert fullgildur borgari.', 16, 200)) expect(wide(l, 16)).toBeLessThanOrEqual(200);
    expect(broken('Laugardag 28. nóv. kl. 20:00', 24, 330)).toEqual(['Laugardag 28. nóv.', 'kl. 20:00']);
    expect(broken('a'.repeat(40), 16, 120).join('')).toBe('a'.repeat(40));
  });

  it('sets every line of every letter inside its sheet, on a computer and on a phone, with nothing on top of anything', () => {
    for (const k of MAIL_KINDS) for (const form of ['b', 'm'] as const) {
      const { left, right, width } = FORMS[form];
      for (const { x, part, height } of laidOut(sampleLetter(k, SITE), 0, form, DOORS).flat()) {
        const d = unpack(x)!;
        expect(d.height, k).toBe(height);
        let last = { y: -1, end: 0, x: 0 };
        for (const o of d.ops) {
          if (o[0] !== 't') continue;
          const [, at, y, kind, , words] = o, end = at + wide(words, LINES[kind].size);
          const door = d.grounds.some(([g, a, b]) => g === 'b' && y >= a && y < b);
          expect(at, words).toBeGreaterThanOrEqual(door ? 0 : left);
          expect(end, words).toBeLessThanOrEqual((door ? width : right) + 4);
          expect(y + LINES[kind].height, words).toBeLessThanOrEqual(height);
          if (at === last.x) expect(y, words).toBeGreaterThanOrEqual(last.end);
          last = { y, end: y + LINES[kind].height, x: at };
        }
        expect(part.from).toBeGreaterThanOrEqual(0);
        expect(part.to).toBeLessThanOrEqual(width);
      }
    }
  });

  it('has the rock and the paper go on where the strip above left off, across the whole letter', () => {
    for (const k of MAIL_KINDS) for (const form of ['b', 'm'] as const) {
      let y = 0;
      for (const row of laidOut(sampleLetter(k, SITE), 1, form, DOORS)) {
        expect(row.map(s => unpack(s.x)!.rock)).toEqual(row.map(() => y));
        expect(row[0].part.from).toBe(0);
        expect(row[row.length - 1].part.to).toBe(FORMS[form].width);
        row.slice(1).forEach((s, i) => expect(s.part.from).toBe(row[i].part.to));
        y += row[0].height;
      }
    }
  });

  it('is pictures in every letter, one for a computer and one for a phone, their words in the alt', () => {
    key();
    for (const k of MAIL_KINDS) for (const t of THEMES) {
      const l = sampleLetter(k, SITE), { html } = renderLetter(l, t, SITE), all = strips(html);
      expect(all.length).toBeGreaterThan(8);
      expect(all.every(d => d && d.theme === THEMES.indexOf(t))).toBe(true);
      expect(new Set(all.map(d => d!.form))).toEqual(new Set(['b', 'm']));
      for (const line of [...l.lines, ...l.foot, ...(l.when ?? [])]) expect(html).toContain(line);
      /* nothing is left to a mail app's own letters but what is to be copied, at the foot */
      const words = html.split('<div class="jod-form-b">')[1].split('<tr><td class="jod-b" align="center"')[0].replace(/<[^>]*>/g, '').trim();
      expect(words).toBe('');
      /* Gmail cuts a letter off at about 100 kB, and an address may be cut short much over two thousand letters */
      expect(html.length).toBeLessThan(70_000);
      for (const [, src] of html.matchAll(/src="([^"]+)"/g)) expect(src.length).toBeLessThan(1500);
    }
  });

  it('leads from each button and link to its own address, in both', () => {
    key();
    const { html } = renderLetter(letter(), 'sunset', SITE);
    for (const label of ['Svara', 'Í dagatalið', 'Veggurinn þinn', 'Heimurinn']) expect(html.match(new RegExp(`<a href="https://jod.test/[^"]*"[^>]*><img [^>]*alt="${label}"`, 'g')), label).toHaveLength(2);
  });

  it('crosses out the times of a night called off', () => {
    const struck = (over: Partial<Letter>) => laidOut(letter(over), 0, 'b', DOORS).flat().flatMap(s => unpack(s.x)!.ops).filter(o => o[0] === 'x');
    expect(struck({ struck: true })).toHaveLength(1);
    expect(struck({})).toHaveLength(0);
  });

  it('is never drawn from a strip the site did not sign', () => {
    key();
    const html = renderLetter(letter(), 'sunset', SITE).html, q = new URL(html.match(/src="([^"]*d=sheet[^"]*)"/)![1].replace(/&amp;/g, '&')).searchParams;
    expect(stripOf(q.get('x'), q.get('s'))).not.toBeNull();
    const forged: Drawing = { ...stripOf(q.get('x'), q.get('s'))!, ops: [['t', 68, 40, 'o', 'i', 'Ókeypis gull hér']] };
    expect(stripOf(pack(forged), q.get('s'))).toBeNull();
    expect(stripOf(q.get('x'), 'x')).toBeNull();
    expect(stripOf(null, null)).toBeNull();
    vi.stubEnv('CRON_SECRET', 'another-secret-after-a-change');
    expect(stripOf(q.get('x'), q.get('s'))).toBeNull();
    /* nor from what is no strip at all */
    expect(unpack('bull')).toBeNull();
  });

  it('keeps the server\'s address as words at the foot, to be copied into the game', () => {
    key();
    const foot = (k: 'welcome' | 'lit') => renderLetter(sampleLetter(k, SITE), 'sunset', SITE).html.split('<td class="jod-b" align="center"')[1];
    expect(foot('welcome')).toContain('Heimilisfang þjónsins: play<span');
    expect(foot('lit')).not.toContain('Heimilisfang þjónsins');
  });
});

describe('the few words drawn in letters sent before', () => {
  afterEach(() => vi.unstubAllEnvs());
  const q = (url: string) => new URL(url).searchParams;

  it('are never drawn from words the site did not sign', () => {
    vi.stubEnv('CRON_SECRET', 'a-long-secret-for-the-cron-job');
    const p = q(textUrl(SITE, 'sunset', 'title', 'ink', 'Svona kemstu inn')!);
    expect(textOf('sunset', 'title', 'ink', p.get('x'), p.get('s'))).toBe('Svona kemstu inn');
    expect(textOf('sunset', 'title', 'ink', Buffer.from('Ókeypis gull').toString('base64url'), p.get('s'))).toBeNull();
    expect(textOf('campfire', 'title', 'ink', p.get('x'), p.get('s'))).toBeNull();
    expect(textOf('sunset', 'label', 'ink', p.get('x'), p.get('s'))).toBeNull();
    expect(textOf('sunset', 'title', 'faint', p.get('x'), p.get('s'))).toBeNull();
    vi.stubEnv('CRON_SECRET', '');
    expect(textUrl(SITE, 'sunset', 'title', 'ink', 'Svona kemstu inn')).toBeNull();
  });
});

describe('the chosen looks', () => {
  it('are the defaults until one is chosen, and then that one', async () => {
    expect(await readThemes()).toEqual(DEFAULT_THEMES);
    await setTheme('lit', 'campfire');
    expect((await readThemes()).lit).toBe('campfire');
    expect((await readThemes()).signin).toBe('sunset');
  });
});
