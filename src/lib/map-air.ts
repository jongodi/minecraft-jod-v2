/* The town from the air (scripts/map-air.mjs): stills of the 3D map from high
   over the whole world down to its start view, each with the camera it was
   taken with, so a wall or a link card can pin a place on one. Pure, so the
   page and the tests share it. */
import airFile from './map-air.json';
import type { WorldPoint } from './map-types';

export type Vec3 = [number, number, number];

/** One still and the camera it was taken with. */
export interface AirShot {
  /** projection × view, column-major as three.js keeps it */
  m: number[];
  /** where the camera stood */
  eye: Vec3;
  /** the point it looked at, in the middle of the still */
  look: Vec3;
  /** how far the camera stood from that point, in blocks */
  d: number;
}
export interface AirSet { width: number; height: number; /** from the farthest to the nearest */ shots: AirShot[] }

/** The stills map:air took last, or null before they have been taken. */
export const AIR: (AirSet & { version: string }) | null = (() => {
  /* checked, not trusted: a file from an older recording has another shape */
  const f = airFile as unknown as Partial<AirSet & { version: string }>;
  return f.version && f.width && f.height && Array.isArray(f.shots) && f.shots.length > 1 ? { version: f.version, width: f.width, height: f.height, shots: f.shots } : null;
})();

/** A still's address: versioned, so the CDN keeps it for a year. */
export const airStill = (air: { version: string }, n: number): string => `/map-air/${n}.webp?v=${air.version}`;

/** Where a world point falls in a still, as a fraction of its width and height
    (0 to 1 inside it), or null behind the camera. */
export function projectPoint(m: readonly number[], [x, y, z]: readonly number[]): { x: number; y: number } | null {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (!(w > 0)) return null;
  const nx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  const ny = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  return { x: (nx + 1) / 2, y: (1 - ny) / 2 };
}

/** Where a place is pinned in a still: where its lantern stands in the 3D
    map, the middle of its block, a block up. */
export const project = (m: readonly number[], p: WorldPoint) => projectPoint(m, [p.x + 0.5, p.y + 1, p.z + 0.5]);

/** A place's link card seen from the air: the still, how it is laid on the
    card, and where the place's lantern stands on the card. */
export interface CardShot {
  k: number;
  /** the still drawn at `width`×`height` with its corner at `left`, `top` (zero or less) */
  left: number;
  top: number;
  width: number;
  height: number;
  /** the place on the card, in its pixels */
  x: number;
  y: number;
}

/** The still that shows a place nearest with its lantern clear of what the
    card lays over it (`clear`, in the card's pixels), and how it is cropped.
    The still covers the card, drawn no larger than it needs to be: at the
    least that covers, and only where that leaves the lantern under the
    postcard, a little closer (up to `zoom` times the still's own size), the
    spare width and height used to bring the place toward `aim`. The nearest
    still where it stands clear wins; failing that the nearest that shows it
    on the card at all, away from the very edge; null where none does. */
export function cardShot(
  set: AirSet,
  point: readonly number[],
  card: { width: number; height: number },
  clear: (x: number, y: number) => boolean,
  aim: { x: number; y: number } = { x: card.width * 0.78, y: card.height * 0.34 },
  zoom = 1.2,
): CardShot | null {
  const least = Math.max(card.width / set.width, card.height / set.height);
  const scales = [least, ...[1, 1.1, zoom].filter(z => z > least && z <= zoom)];
  const place = (k: number, scale: number): CardShot | null => {
    const p = projectPoint(set.shots[k].m, point);
    if (!p || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return null;
    const width = set.width * scale, height = set.height * scale;
    const px = p.x * width, py = p.y * height;
    const left = -Math.min(width - card.width, Math.max(0, px - aim.x));
    const top = -Math.min(height - card.height, Math.max(0, py - aim.y));
    return { k, left, top, width, height, x: px + left, y: py + top };
  };
  const margin = 40;
  let seen: CardShot | null = null;
  for (let k = set.shots.length - 1; k >= 0; k--) {
    for (const scale of scales) {
      const s = place(k, scale);
      if (!s) break;
      if (clear(s.x, s.y)) return s;
      if (!seen && scale === least && s.x >= margin && s.x <= card.width - margin && s.y >= margin && s.y <= card.height - margin) seen = s;
    }
  }
  return seen;
}

/** The still that shows these points best, for a member's wall:
    the one that has the most of them inside it with a margin, and of those
    the one they spread widest across, so a corner of the world is seen close
    rather than as dots on the overview. Where each point falls in it, as a
    fraction of its width and height (null for one it does not show). */
export function frameFor(set: AirSet, points: readonly (readonly number[])[]): { k: number; at: ({ x: number; y: number } | null)[] } | null {
  if (points.length === 0) return null;
  type Pick = { k: number; at: ({ x: number; y: number } | null)[]; score: number };
  let best: Pick | null = null;
  for (let k = 0; k < set.shots.length; k++) {
    const at = points.map(p => {
      const pr = projectPoint(set.shots[k].m, p);
      return pr && pr.x >= 0.12 && pr.x <= 0.88 && pr.y >= 0.15 && pr.y <= 0.9 ? pr : null;
    });
    const inside = at.filter((a): a is { x: number; y: number } => a !== null);
    if (inside.length === 0) continue;
    const xs = inside.map(a => a.x), ys = inside.map(a => a.y);
    /* one point alone is best seen at the middle distance of them all, not right under the camera */
    const spread = inside.length > 1
      ? (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
      : 1 - Math.abs(k / Math.max(1, set.shots.length - 1) - 0.5);
    const score = inside.length * 10 + Math.min(1, spread);
    if (!best || score > best.score) best = { k, at, score };
  }
  return best && { k: best.k, at: best.at };
}
