// Does every piece of writing fit where it is? Goes through the rooms and the
// pages at the window sizes people have, and says what is cut, covered, laid
// over other writing, off its paper, or sliced by a room's ledge.
// Usage: node scripts/passar.mjs [path ...]     (the dev server running; every room and page by default)
// Env: BASE (default http://localhost:3000), CHROME (executable), OUT=<dir> (keeps a picture of each),
//      SIZES="1886x927 390x844", COOKIE and STAGE_NIGHT as in shots.mjs.
// The staged numbers (stage.mjs) are as long as the crew's own, and longer. Exits 1 when something does not fit.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { restatus, stage } from './stage.mjs';

const BASE = process.env.BASE ?? 'http://localhost:3000', OUT = process.env.OUT;
const SIZES = (process.env.SIZES ?? '1886x927 1366x768 1280x720 1024x768 768x1024 390x844 360x740 1920x1080 2560x1440').split(' ').map(s => s.split('x').map(Number));
const PAGES = ['/', '/#eftirlyst', '/#kvold', '/#hillan', '/#myndir', '/#einvigi', '/taflan', '/crew?lykill=x&felagi=ingunnbirta', '/crew?lykill=utrunninn', '/crew/ingunnbirta', '/stadur/1', '/offline'];

/* measured in the page: every line of writing, against what holds it and against every other line */
const measure = () => {
  const out = [], vis = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const name = e => (e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')).slice(0, 60);
  const top = [...document.querySelectorAll('[role=dialog][aria-modal=true], .sn-staerri')].pop() || document.querySelector('.sn-rum') || document.body;
  const roots = [top, ...document.querySelectorAll('.sn-stika, nav')].filter((e, i, a) => !a.some((o, j) => j !== i && o.contains(e)));
  const lines = [];
  for (const root of roots) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const t = n.data.trim(), el = n.parentElement;
      if (!t || !el || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE', 'OPTION'].includes(el.tagName) || !vis(el) || (el.closest('.sn-folk') && innerWidth / innerHeight <= 0.65)) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const anc = []; let hid = false, fixed = false, clamp = false;
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a), b = a.getBoundingClientRect();
        if (s.clipPath !== 'none' && b.width <= 2 || b.width <= 1 && s.overflow === 'hidden' || +s.opacity < 0.05) { hid = true; break; }
        if (s.position === 'fixed' || s.position === 'sticky') fixed = true;
        anc.push({ a, s, b });
      }
      if (hid) continue;
      for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1) {
        const x0 = q.left, x1 = q.right, m = (q.top + q.bottom) / 2, fs = parseFloat(getComputedStyle(el).fontSize), y0 = m - fs * 0.42, y1 = m + fs * 0.42;
        let cut = false, sk = null;
        for (const { a, s, b } of anc) {
          const ox = s.overflowX, oy = s.overflowY;
          if ((ox === 'hidden' || ox === 'clip') && (x0 < b.left - 2 || x1 > b.right + 2)) { if (s.textOverflow !== 'ellipsis') out.push(['cut at the side', name(a), t]); else out.push(['shortened with …', name(a), t]); cut = true; break; }
          if ((oy === 'hidden' || oy === 'clip') && (y0 < b.top - 2 || y1 > b.bottom + 2)) { if (s.webkitLineClamp !== 'none') { cut = true; break; } if (a !== document.body) out.push(['cut above or below', name(a), t]); cut = true; break; }
          if (/auto|scroll/.test(ox + oy)) { if (x1 > b.right + 2 && !/auto|scroll/.test(ox)) out.push(['out of its scroller', name(a), t]); sk = a; break; }
          const bg = s.backgroundImage !== 'none' || !/rgba?\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor);
          if (bg && a !== document.body && s.display !== 'inline' && (x0 < b.left - 1 || x1 > b.right + 1 || y0 < b.top - 1 || y1 > b.bottom + 1)) out.push(['off its paper', name(a), t]);
        }
        if (cut) continue;
        if (!anc.some(({ s }) => /auto|scroll/.test(s.overflowX)) && (x0 < -1 || x1 > innerWidth + 1)) out.push(['off the screen', name(el), t]);
        const sb = sk?.getBoundingClientRect(); lines.push({ x0, x1, y0, y1, el, t, fixed, sk, inni: !sb || (y1 > sb.top && y0 < sb.bottom && x1 > sb.left && x0 < sb.right) });
      }
      if ((el.closest('button, .sn-hnappur')) && !el.closest('li, .sn-midill, .sn-einvigi') && r.getClientRects().length > 1 && new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) out.push(['button in two lines', name(el), t]);
    }
  }
  for (const e of top.querySelectorAll('*')) { const s = getComputedStyle(e), n = +s.webkitLineClamp; if (n > 0 && e.clientHeight > 0) { const r = document.createRange(); r.selectNodeContents(e); const b = e.getBoundingClientRect(), t = new Set([...r.getClientRects()].filter(q => q.top < b.bottom - 4).map(q => Math.round(q.top / 6))); if (t.size > n + 1) out.push(['more lines than its clamp', name(e), e.textContent.slice(0, 60)]); } }
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j];
    if (a.el === b.el || a.fixed !== b.fixed || !!a.el.closest('.sn-jardlag') !== !!b.el.closest('.sn-jardlag') || (a.sk !== b.sk && !(a.inni && b.inni))) continue;
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ox > 2 && oy > 2) out.push(['on other text', name(a.el) + ' × ' + name(b.el), a.t.slice(0, 40) + ' × ' + b.t.slice(0, 40)]);
  }
  for (const l of lines) { const x = (l.x0 + l.x1) / 2, y = (l.y0 + l.y1) / 2; if (l.inni && x > 0 && x < innerWidth && y > 0 && y < innerHeight) { let o = false; for (let a = l.el; a; a = a.parentElement) if (getComputedStyle(a).pointerEvents === 'none') o = true; const e = document.elementFromPoint(x, y); if (!o && e && !l.el.contains(e) && !e.contains(l.el) && !(e.closest('.sn-jardlag') && !document.querySelector('.sn-staerri')) && !e.closest('nextjs-portal')) out.push(['covered by ' + name(e).slice(0, 30), name(l.el), l.t]); } }
  /* the ledge, as the room stands when it is come into */
  const rum = document.querySelector('.sn-rum');
  if (rum && !document.querySelector('.sn-staerri')) {
    const brun = document.querySelector('.sn-rum__milli').getBoundingClientRect().bottom;
    const at = rum.querySelector('.sn-rum__innihald'), fyrir = [...rum.querySelectorAll('.sn-rum__fyrir')].map(f => f.getBoundingClientRect()).filter(r => r.height);
    for (const l of lines) if (at?.contains(l.el) && l.y0 < brun && fyrir.some(f => l.y1 > f.top + 2 && l.x1 > f.left + 2 && l.x0 < f.right - 2) && !l.el.closest('.sn-einvigi')) out.push(['behind furniture', name(l.el), l.t]);
    for (const l of lines) if (at?.contains(l.el) && l.y0 < brun - 2 && l.y1 > brun + 2 && !l.el.closest('.sn-einvigi')) out.push(['cut by the ledge', name(l.el), l.t]);
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push(['page scrolls sideways', String(document.documentElement.scrollWidth - innerWidth), '']);
  return [...new Map(out.map(o => [o.join('|'), o])).values()];
};

const pages = process.argv.slice(2).length ? process.argv.slice(2) : PAGES;
if (OUT) mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
let bad = 0;
for (const [width, height] of SIZES) {
  const phone = Math.min(width, height) < 500;
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  if (process.env.COOKIE) { const at = process.env.COOKIE.indexOf('='); await ctx.addCookies([{ name: process.env.COOKIE.slice(0, at), value: process.env.COOKIE.slice(at + 1), url: BASE }]); }
  const page = await ctx.newPage();
  await stage(page);
  for (const path of pages) {
    await page.goto('about:blank');   // a room is a hash, and a new hash alone loads nothing
    await page.goto(BASE + path, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await restatus(page);
    const found = await page.evaluate(measure);
    if (OUT) await page.screenshot({ path: join(OUT, `${path.replace('#', 'rum-').replace(/[^\w-]+/g, '_')}-${width}x${height}.png`) });
    if (!found.length) continue;
    bad += found.length;
    console.log(`${path}  ${width}x${height}`);
    for (const [what, where, text] of found.slice(0, 8)) console.log(`  ${what}: ${where} | ${text.slice(0, 90)}`);
  }
  await ctx.close();
}
await browser.close();
console.log(bad ? `${bad} do not fit` : `Everything fits: ${pages.length} pages at ${SIZES.length} sizes.`);
process.exit(bad ? 1 : 0);
