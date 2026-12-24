/* Lava, moving. It is worked out the way the game itself first did it, in
   2009, when lava was not a picture yet: every point takes on the heat round
   it, heat wells up under it, spreads and dies out, and now and then a new
   spring opens. scripts/sneid/idur.py draws the still lava by the same rule,
   so the two are the same stuff. Nothing here knows about the page. */

/** The lava's colours from the coolest to the hottest, two hex digits to a part: `rrggbb` over and over. */
export type Litir = string;

const SPRINGS = 0.005;       // to each point, at every step
const PALE = 255;

/** A field of lava `w` points wide and `h` tall. It has no edges: what leaves on one side comes in on the other. */
export class Hrauntjorn {
  readonly heat: Float32Array;
  private next: Float32Array; private rows: Float32Array; private box: Float32Array;
  private under: Float32Array; private rise: Float32Array;
  private readonly sx: Int8Array; private readonly sy: Int8Array;
  constructor(readonly w: number, readonly h: number, private readonly random: () => number = Math.random) {
    const n = w * h, field = () => new Float32Array(n);
    this.heat = field(); this.next = field(); this.rows = field(); this.box = field(); this.under = field(); this.rise = field();
    const lean = (i: number) => Math.trunc(Math.sin((i * Math.PI) / 8) * 1.2);
    this.sx = Int8Array.from({ length: h }, (_, y) => lean(y)); this.sy = Int8Array.from({ length: w }, (_, x) => lean(x));
  }
  step(): void {
    const { w, h, heat, next, rows, box, under, rise, sx, sy } = this, n = w * h;
    /* the heat of the nine points about each, across first and then down */
    for (let y = 0; y < h; y++) {
      const o = y * w;
      rows[o] = heat[o + w - 1] + heat[o] + heat[o + 1];
      for (let x = 1; x < w - 1; x++) rows[o + x] = heat[o + x - 1] + heat[o + x] + heat[o + x + 1];
      rows[o + w - 1] = heat[o + w - 2] + heat[o + w - 1] + heat[o];
    }
    for (let i = 0; i < n; i++) box[i] = rows[i < w ? i + n - w : i - w] + rows[i] + rows[i + w < n ? i + w : i + w - n];
    for (let y = 0; y < h; y++) {
      const o = y * w, down = y + 1 < h ? o + w : 0, lean = sx[y];
      for (let x = 0; x < w; x++) {
        const right = x + 1 < w ? x + 1 : 0, fx = (x + lean + w) % w, fy = (y + sy[x] + h) % h;
        next[o + x] = box[fy * w + fx] * 0.1 + (under[o + x] + under[o + right] + under[down + x] + under[down + right]) * 0.2;
      }
    }
    for (let i = 0; i < n; i++) { const v = under[i] + rise[i] * 0.01; under[i] = v > 0 ? v : 0; rise[i] -= 0.06; }
    for (let k = Math.round(n * SPRINGS); k > 0; k--) rise[(this.random() * n) | 0] = 1.5;
    heat.set(next);
  }
}

/** 256 colours as a canvas keeps them, from three lights' lists laid over each other by how much of each there is. */
export function litaspjald(litir: readonly Litir[], weight: readonly [number, number]): Uint32Array {
  const out = new Uint32Array(256), many = litir[0].length / 6;
  const part = (l: Litir, i: number, c: number) => parseInt(l.substr(i * 6 + c * 2, 2), 16);
  for (let i = 0; i < 256; i++) {
    const at = (i / 255) * (many - 1), a = Math.floor(at), b = Math.min(many - 1, a + 1), rgb = [0, 1, 2].map(c => {
      const [day, sunset, night] = litir.map(l => part(l, a, c) + (part(l, b, c) - part(l, a, c)) * (at - a));
      const v = day + (sunset - day) * weight[0];
      return Math.round(v + (night - v) * weight[1]);
    });
    out[i] = (PALE << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0];
  }
  return out;
}

/** The transform that lays a `w` by `h` sheet on four points (upper left, upper right, lower right, lower left), as CSS writes it. */
export function lagtA(w: number, h: number, q: readonly number[]): string {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, ax = x1 - x2, bx = x3 - x2, ay = y1 - y2, by = y3 - y2, det = ax * by - bx * ay;
  const g = (sx * by - bx * sy) / det, i = (ax * sy - sx * ay) / det;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map(v => +v.toFixed(9)).join(',')})`;
}
