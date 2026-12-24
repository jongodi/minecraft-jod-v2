// One of the crew, stood up in three dimensions from their own skin, so they
// sit by the fire or stand before the town in the letters' pictures
// (src/lib/mail-scene.tsx) as the game would have them: built of its twelve
// boxes, turned, bent at the hip, lit from where the picture's light is, and
// with a shadow on the ground. Every point of the picture is a ray sent at
// the boxes. Lengths are the skin's own pixels: a grown figure is 32 tall.

type V3 = readonly [number, number, number];

/** A skin's sheet, 64 wide and 64 tall (or 32, as they were before 2014), four bytes to a pixel. */
export interface Skin { data: Uint8Array; width: number; height: number }

export interface Pose {
  /** how far they are turned, in degrees: 0 looks out of the picture, 90 to its right */
  turn: number;
  /** on a seat, knees bent */
  sit?: boolean;
  /** an arm in the air */
  wave?: boolean;
  /** the head, turned from the body */
  look?: number;
  /** only the head, on nothing, with its chin at the foot of the picture */
  head?: boolean;
}
export interface Light {
  /** where it stands, from the figure's feet, and how wide it is, which softens its shadow */
  at: V3; size: number;
  color: V3;
  /** what comes from all sides: from above and from below */
  sky: V3; ground: V3;
  /** how dark the shadow on the ground is, 0 to 1 */
  shadow: number;
}
export interface Figura { data: Uint8Array; width: number; height: number; /** where the feet (or the seat) are in it */ x: number; y: number }

interface Box { lo: V3; hi: V3; pivot: V3; bend: number; swing: number; yaw: number; u: number; v: number; w: number; h: number; d: number; over: boolean; mirror?: boolean }

/** A picture's twelve boxes: the six the skin is wrapped round, and the six it wears over them. */
function boxes(skin: Skin, pose: Pose): Box[] {
  const old = skin.height < 64;
  /* three-pixel arms leave a column of the sheet clear */
  const slim = !old && skin.data[(20 * skin.width + 54) * 4 + 3] === 0;
  const a = slim ? 3 : 4, up = pose.sit ? 0 : 12, leg = pose.sit ? 84 : 0, out: Box[] = [];
  const add = (lo: V3, u: number, v: number, w: number, h: number, d: number, o: Partial<Box> & { cover?: [number, number]; fat?: number }) => {
    const { cover, fat = 0.25, ...rest } = o, hi: V3 = [lo[0] + w, lo[1] + h, lo[2] + d], base: Box = { lo, hi, pivot: [0, 0, 0], bend: 0, swing: 0, yaw: 0, u, v, w, h, d, over: false, ...rest };
    out.push(base);
    if (cover) out.push({ ...base, lo: [lo[0] - fat, lo[1] - fat, lo[2] - fat], hi: [hi[0] + fat, hi[1] + fat, hi[2] + fat], u: cover[0], v: cover[1], over: true });
  };
  if (pose.head) { add([-4, 0, -4], 0, 0, 8, 8, 8, { cover: [32, 0], fat: 0.5 }); return out; }
  add([-4, up + 12, -4], 0, 0, 8, 8, 8, { cover: [32, 0], fat: 0.5, yaw: pose.look ?? 0, pivot: [0, up + 12, 0] });
  add([-4, up, -2], 16, 16, 8, 12, 4, { cover: old ? undefined : [16, 32] });
  /* the arm on the picture's left is their right one */
  const arm = up + 10;
  add([-4 - a, up, -2], 40, 16, a, 12, 4, { cover: old ? undefined : [40, 32], pivot: [-5, arm, 0], bend: pose.wave ? 168 : pose.sit ? 38 : 4, swing: pose.wave ? 14 : 3 });
  add([4, up, -2], old ? 40 : 32, old ? 16 : 48, a, 12, 4, { cover: old ? undefined : [48, 48], mirror: old, pivot: [5, arm, 0], bend: pose.sit ? 30 : -6, swing: -3 });
  add([-3.98, up - 12, -2], 0, 16, 4, 12, 4, { cover: old ? undefined : [0, 32], pivot: [-2, up, 0], bend: leg || 3, swing: pose.sit ? 9 : 0 });
  add([-0.02, up - 12, -2], old ? 0 : 16, old ? 16 : 48, 4, 12, 4, { cover: old ? undefined : [0, 48], mirror: old, pivot: [2, up, 0], bend: leg ? leg - 5 : -3, swing: pose.sit ? -11 : 0 });
  return out;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
/* three rows; the turns a box makes, one after another: forward about its joint, out to the side, and round */
type M3 = readonly [V3, V3, V3];
const mul = (a: M3, b: M3): M3 => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]) as unknown as V3) as unknown as M3;
const rx = (t: number): M3 => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];
const ry = (t: number): M3 => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]];
const rz = (t: number): M3 => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];
const to = (m: M3, v: V3): V3 => [m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
const flip = (m: M3): M3 => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];

/** Where on the sheet a face's point is: the faces lie round the front as if the box had been unfolded. */
function texel(b: Box, face: number, p: V3): [number, number] {
  const k = (i: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((p[i] - b.lo[i]) / (b.hi[i] - b.lo[i])) * n)));
  const { u, v, w, h, d } = b, x = b.mirror ? w - 1 - k(0, w) : k(0, w), y = h - 1 - k(1, h), z = k(2, d);
  switch (b.mirror && face < 2 ? 1 - face : face) {
    case 0: return [u + z, v + d + y];                       // the picture's left, their right
    case 1: return [u + d + w + (d - 1 - z), v + d + y];
    case 2: return [u + d + w + x, v + d - 1 - z];           // from under
    case 3: return [u + d + x, v + z];                       // from above
    case 4: return [u + 2 * d + w + (w - 1 - x), v + d + y]; // the back
    default: return [u + d + x, v + d + y];                  // the front
  }
}

const linear = Float32Array.from({ length: 256 }, (_, i) => ((i / 255 + 0.055) / 1.055) ** 2.4);
const shown = (v: number) => { const s = v / (1 + v * 0.18); return Math.max(0, Math.min(255, Math.round((s <= 0.0031308 ? s * 12.92 : 1.055 * s ** (1 / 2.4) - 0.055) * 255))); };

/** The figure on nothing, `unit` of the picture's pixels to one of the skin's, seen from a little above (`down`, in degrees), each of its pixels looked at `N` times across and down. */
export function figura(skin: Skin, pose: Pose, light: Light, unit: number, down = 13, N = 3): Figura {
  const view = rx(rad(down)), back = flip(view), parts = boxes(skin, pose).map(b => {
    const bent = mul(ry(rad(b.yaw)), mul(rz(rad(b.swing)), rx(rad(-b.bend))));
    return { b, m: mul(ry(rad(pose.turn)), bent), inv: flip(mul(ry(rad(pose.turn)), bent)), pivot: b.pivot, at: to(ry(rad(pose.turn)), b.pivot) };
  });
  /* the ray through a point, against one box: how far off it is hit, and on which face (0 to 5: -x +x -y +y -z +z) */
  const hit = (q: typeof parts[number], from: V3, dir: V3, far: number): { t: number; face: number; p: V3 } | null => {
    const o0 = to(q.inv, [from[0] - q.at[0], from[1] - q.at[1], from[2] - q.at[2]]), r = to(q.inv, dir), o: V3 = [o0[0] + q.pivot[0], o0[1] + q.pivot[1], o0[2] + q.pivot[2]];
    let a = 1e-4, z = far, face = -1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(r[i]) < 1e-9) { if (o[i] < q.b.lo[i] || o[i] > q.b.hi[i]) return null; continue; }
      let t0 = (q.b.lo[i] - o[i]) / r[i], t1 = (q.b.hi[i] - o[i]) / r[i], f = i * 2;
      if (t0 > t1) { const s = t0; t0 = t1; t1 = s; f++; }
      if (t0 > a) { a = t0; face = f; }
      if (t1 < z) z = t1;
      if (a > z) return null;
    }
    return face < 0 ? null : { t: a, face, p: [o[0] + r[0] * a, o[1] + r[1] * a, o[2] + r[2] * a] };
  };
  const solid = parts.filter(q => !q.b.over);
  const reach = pose.head ? 7 : pose.sit ? 15 : 17, tall = pose.head ? 8 : (pose.sit ? 20 : 32) + (pose.wave ? 8 : 2), floor = pose.sit ? 0 : 0, W = Math.ceil(reach * 2 * unit) + 2, H = Math.ceil((tall + (pose.head ? 6 : pose.sit ? 12 : 8)) * unit) + 2;
  const fx = W / 2, fy = H - Math.round((pose.head ? 3 : pose.sit ? 11 : 6) * unit), out = new Uint8Array(W * H * 4), dir = to(back, [0, 0, -1]);
  /* where the light is from a point, moved about a little so the shadow's edge is soft */
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
  const toLight = (p: V3): { n: V3; far: number } => { const v: V3 = [light.at[0] - p[0] + rnd() * light.size, light.at[1] - p[1] + rnd() * light.size, light.at[2] - p[2] + rnd() * light.size], far = Math.hypot(...v); return { n: [v[0] / far, v[1] / far, v[2] / far], far }; };
  const reachAt = Math.hypot(...light.at);
  /* where each box is in the picture, so a ray is only sent at those it can meet */
  const areas = parts.map(q => {
    const at = [0, 1, 2, 3, 4, 5, 6, 7].map(c => { const p = to(q.m, [0, 1, 2].map(i => ((c >> i) & 1 ? q.b.hi[i] : q.b.lo[i]) - q.pivot[i]) as unknown as V3), v = to(view, [p[0] + q.at[0], p[1] + q.at[1], p[2] + q.at[2]]); return [fx + v[0] * unit, fy - v[1] * unit]; });
    return { q, x0: Math.min(...at.map(p => p[0])) - 1, x1: Math.max(...at.map(p => p[0])), y0: Math.min(...at.map(p => p[1])) - 1, y1: Math.max(...at.map(p => p[1])) };
  });
  const shaded = light.shadow > 0 && !pose.sit;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const near = areas.filter(a => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1);
    if (!near.length && !shaded) continue;
    let r = 0, g = 0, b = 0, cover = 0, dark = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const from = to(back, [(x + (i + 0.5) / N - fx) / unit, (fy - (y + (j + 0.5) / N)) / unit, 60]);
      let best: { t: number; q: typeof parts[number]; face: number; c: number } | null = null;
      for (const { q } of near) {
        const h = hit(q, from, dir, best ? best.t : 1e9); if (!h) continue;
        const [u, v] = texel(q.b, h.face, h.p), c = (v * skin.width + u) * 4;
        if (skin.data[c + 3] > 127 || !q.b.over) best = { t: h.t, q, face: h.face, c };
      }
      if (!best) {
        const t = (floor - from[1]) / dir[1], p: V3 = [from[0] + dir[0] * t, floor, from[2] + dir[2] * t];
        if (shaded) { const l = toLight(p); if (solid.some(q => hit(q, p, l.n, l.far))) dark += Math.max(0, 1 - Math.hypot(p[0], p[2]) / 17); }
        continue;
      }
      const p: V3 = [from[0] + dir[0] * best.t, from[1] + dir[1] * best.t, from[2] + dir[2] * best.t], axis = best.face >> 1, n = to(best.q.m, [0, 1, 2].map(k => (k === axis ? (best!.face & 1 ? 1 : -1) : 0)) as unknown as V3);
      const l = toLight(p), facing = n[0] * l.n[0] + n[1] * l.n[1] + n[2] * l.n[2], self = best.q;
      const lit = facing > 0 && !solid.some(q => q.b.u !== self.b.u && !(self.b.over && q.at === self.at) && hit(q, [p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02], l.n, l.far)) ? facing * Math.min(2.2, (reachAt / l.far) ** 2) : 0, hemi = n[1] * 0.5 + 0.5;
      const shade = [0, 1, 2].map(k => linear[skin.data[best!.c + k]] * (light.color[k] * lit + light.sky[k] * hemi + light.ground[k] * (1 - hemi)));
      r += shade[0]; g += shade[1]; b += shade[2]; cover++;
    }
    const k = (y * W + x) * 4, a = cover / (N * N), s = (dark / (N * N)) * light.shadow;
    if (cover) { out[k] = shown(r / cover); out[k + 1] = shown(g / cover); out[k + 2] = shown(b / cover); }
    /* where the figure's edge lies over its shadow, the colour is the figure's part of it */
    const all = a + s * (1 - a);
    if (s && all) for (let c = 0; c < 3; c++) out[k + c] = Math.round((out[k + c] * a) / all);
    out[k + 3] = Math.round(all * 255);
  }
  return { data: out, width: W, height: H, x: fx, y: fy };
}

/** Whoever cannot be told apart, the skin services being out of reach: someone in a brown coat, with their back to nobody. */
export function stranger(): Skin {
  const data = new Uint8Array(64 * 64 * 4), paint = (x: number, y: number, w: number, h: number, [r, g, b]: V3) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const k = (j * 64 + i) * 4, n = 1 + (((i * 7 + j * 13) % 5) - 2) * 0.03; data[k] = r * n; data[k + 1] = g * n; data[k + 2] = b * n; data[k + 3] = 255; } };
  paint(0, 0, 32, 16, [58, 40, 27]); paint(8, 11, 8, 5, [186, 138, 108]); paint(9, 12, 2, 1, [40, 34, 34]); paint(13, 12, 2, 1, [40, 34, 34]);
  for (const [x, y] of [[16, 16], [40, 16], [32, 48]]) paint(x, y, x === 16 ? 24 : 16, 16, [92, 74, 54]);
  for (const [x, y] of [[0, 16], [16, 48]]) paint(x, y, 16, 16, [52, 48, 52]);
  return { data, width: 64, height: 64 };
}
