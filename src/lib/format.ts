/** Icelandic number agreement: a count ending in 1 takes the singular
    (1, 21, 101 færsla), except the teens (11, 111 færslur). */
export function plural(n: number, one: string, many: string): string {
  return n % 10 === 1 && n % 100 !== 11 ? one : many;
}

/** Names run together as a sentence does in Icelandic: "a, b og c". */
export function andList(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} og ${items[items.length - 1]}`;
}

/** A number as it is written in Iceland: a period between the thousands, a
    comma before the decimals, "1.234,5". Written out rather than left to the
    browser's locale data, which falls back to "1,234.5" wherever it carries
    no Icelandic, so a figure in pixel type reads the same on every device.
    `max` is how many decimals are kept (trailing zeros dropped), `min` how
    many are always shown. */
export function formatNumber(v: number, { max = 3, min = 0 }: { max?: number; min?: number } = {}): string {
  if (!Number.isFinite(v)) return '0';
  const [whole, frac = ''] = Math.abs(v).toFixed(max).split('.');
  const kept = frac.replace(/0+$/, '').padEnd(min, '0');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const negative = v < 0 && Number(`${whole}.${kept || '0'}`) !== 0;
  return `${negative ? '-' : ''}${grouped}${kept ? `,${kept}` : ''}`;
}

/** What is said in one breath and never parted by the end of a line: a
    figure from its unit, a day from its month, "kl." from the hour. */
export const NB = '\u00A0';

/* The months as Icelandic writes them short, the full name where it is
   already short (maí). */
const MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];

/** An ISO date as it is written in Iceland: "1. jan. 2025". Written out
    for the same reason as formatNumber: a browser without Icelandic
    locale data wrote "Oct 10, 2026" on the walls, and wrote it differently
    from the server, so a date drawn on both did not hydrate. Iceland keeps
    UTC all year, so the day is the UTC day. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCDate()}.${NB}${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** A moment to the minute: "24. des. kl. 16:05". */
export function formatMoment(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCDate()}.${NB}${MONTHS[d.getUTCMonth()]} kl.${NB}${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

/** The time to the second, "16:05:09": Iceland's own, whatever clock the reader's machine is on. */
export function formatClock(d: Date): string {
  return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(n => String(n).padStart(2, '0')).join(':');
}

/** Two days (YYYY-MM-DD) as a stretch of time: "4. til 11. okt.", or
    "28. sep. til 5. okt." across a month. */
export function formatDaySpan(from: string, to: string): string {
  const a = new Date(`${from}T12:00:00Z`), b = new Date(`${to}T12:00:00Z`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return '';
  const sameMonth = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  return `${a.getUTCDate()}.${sameMonth ? '' : `${NB}${MONTHS[a.getUTCMonth()]}`} til ${b.getUTCDate()}.${NB}${MONTHS[b.getUTCMonth()]}`;
}

/** How long ago an ISO moment was: "fyrir 3 dögum", "fyrir 2 klst.", "rétt í þessu". */
export function formatAge(iso: string): string {
  const diff  = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days  = Math.floor(hours / 24);
  if (days > 0) return `fyrir ${days} ${plural(days, 'degi', 'dögum')}`;
  if (hours > 0) return `fyrir ${hours} klst.`;
  if (mins  > 0) return `fyrir ${mins} mín.`;
  return 'rétt í þessu';
}
