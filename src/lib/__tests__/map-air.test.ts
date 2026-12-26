import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AIR, airStill, cardShot, frameFor, project, projectPoint, type AirShot } from '../map-air';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/* w = z, as a camera at the origin looking down +z would give */
const DEPTH = (() => { const m = [...IDENTITY]; m[15] = 0; m[11] = 1; return m; })();

describe('project', () => {
  it('pins a place on its lantern: the middle of the block, a block up', () => {
    /* identity: the screen is the world's x and y, -1 to 1 across the frame */
    expect(project(IDENTITY, { x: -1, y: -1, z: 0 })).toEqual({ x: 0.25, y: 0.5 });
  });

  it('divides by depth', () => {
    const p = projectPoint(DEPTH, [3.5, 2, 7.5]);
    expect(p!.x).toBeCloseTo((3.5 / 7.5 + 1) / 2);
    expect(p!.y).toBeCloseTo((1 - 2 / 7.5) / 2);
  });

  it('leaves out a place behind the camera', () => {
    expect(project(DEPTH, { x: 0, y: 0, z: -10 })).toBeNull();
  });
});

describe('the stills', () => {
  it('are all there, from the farthest to the nearest, by their version', () => {
    expect(AIR).not.toBeNull();
    AIR!.shots.forEach((shot, n) => {
      expect(existsSync(`public${airStill(AIR!, n).split('?')[0]}`)).toBe(true);
      if (n) expect(shot.d).toBeLessThan(AIR!.shots[n - 1].d);
      /* what a still looks at is in the middle of it, across at least */
      expect(projectPoint(shot.m, shot.look)!.x).toBeCloseTo(0.5, 2);
    });
  });
});

describe('a corner of the world on a wall', () => {
  /* a camera that sees x and y from -1 to 1 at a distance, wider as it backs off */
  const at = (span: number): AirShot => {
    const m = [...IDENTITY];
    m[0] = 1 / span; m[5] = 1 / span;
    return { m, eye: [0, 0, 0], look: [0, 0, 0], d: span };
  };
  const set = { width: 1280, height: 720, shots: [at(100), at(10), at(3)] };

  it('takes the still that has them all, as close as it still has them', () => {
    const pick = frameFor(set, [[-5, -5, 0], [5, 5, 0]])!;
    expect(pick.k).toBe(1);
    expect(pick.at.every(a => a !== null)).toBe(true);
  });

  it('takes the still with the most of them when none has all', () => {
    const pick = frameFor(set, [[-5, 0, 0], [5, 0, 0], [500, 0, 0]])!;
    expect(pick.at.filter(Boolean)).toHaveLength(2);
    expect(pick.at[2]).toBeNull();
  });

  it('has nothing to show for no places', () => {
    expect(frameFor(set, [])).toBeNull();
  });
});

describe("a place's card seen from the air", () => {
  const at = (span: number): AirShot => {
    const m = [...IDENTITY];
    m[0] = 1 / span; m[5] = 1 / span;
    return { m, eye: [0, 0, 0], look: [0, 0, 0], d: span };
  };
  /* the overview, then nearer and nearer */
  const set = { width: 1280, height: 720, shots: [at(100), at(10), at(3)] };
  const CARD = { width: 1200, height: 630 };
  const anywhere = () => true;

  it('takes the nearest still, cropped to bring the place up toward the aim', () => {
    const s = cardShot(set, [0, 0, 0], CARD, anywhere)!;
    expect(s.k).toBe(2);
    expect(s.width).toBeCloseTo(1200);
    expect(s.height).toBeCloseTo(675);
    /* the still is 45 px taller than the card, all of it spent lifting the place */
    expect(s.top).toBeCloseTo(-45);
    expect(s.x).toBeCloseTo(600);
    expect(s.y).toBeCloseTo(337.5 - 45);
  });

  it('takes the nearest still where the lantern stands clear of the postcard', () => {
    /* far left: the nearest still puts it under the postcard, the next one clear of it */
    const s = cardShot(set, [-2.4, 0, 0], CARD, (x) => x >= 400 && x <= 700)!;
    expect(s.k).toBe(1);
    expect(s.x).toBeGreaterThanOrEqual(400);
  });

  it('draws a still a little closer when that brings the lantern clear', () => {
    /* three quarters across the nearest still: 900 on the card at the least
       scale, short of the clear ground, which starts at 920 */
    const s = cardShot(set, [1.5, 1.5, 0], CARD, (x, y) => x >= 920 && y <= 250)!;
    expect(s.k).toBe(2);
    expect(s.width).toBeGreaterThan(1200);
    expect(s.width).toBeLessThanOrEqual(1280 * 1.2 + 1e-9);
    expect(s.x).toBeGreaterThanOrEqual(920);
    expect(s.y).toBeLessThanOrEqual(250);
  });

  it('falls back to the nearest still that has it on the card at all', () => {
    expect(cardShot(set, [0, 0, 0], CARD, () => false)!.k).toBe(2);
  });

  it("never crops past the still's edge", () => {
    for (const point of [[0, 0, 0], [2.9, 2.9, 0], [-2.9, -2.9, 0]]) {
      const s = cardShot(set, point, CARD, anywhere)!;
      expect(s.left).toBeLessThanOrEqual(0);
      expect(s.left).toBeGreaterThanOrEqual(CARD.width - s.width - 1e-9);
      expect(s.top).toBeLessThanOrEqual(0);
      expect(s.top).toBeGreaterThanOrEqual(CARD.height - s.height - 1e-9);
    }
  });

  it('has no card from the air for a place no still shows', () => {
    expect(cardShot(set, [500, 0, 0], CARD, anywhere)).toBeNull();
  });
});
