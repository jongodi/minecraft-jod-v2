import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KLEFAR } from '../Klefi';

describe('the rooms the panel is worked in', () => {
  it('each have their picture, wide and tall, in both sizes', () => {
    for (const id of KLEFAR) for (const n of ['b1', 'b2', 'h1', 'h2']) expect(existsSync(`public/sneid/rum/${id}-${n}.avif`), `${id}-${n}`).toBe(true);
  });
});
