import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { birta } from '@/components/sneid/rum';

/* The live map's light (public/bluemap-jod/ljos.js) is the front page's own:
   the numbers its block is drawn with (scripts/sneid/ljos.c), by the hours the
   page goes by (rum.ts). The script is plain JavaScript served as it is, so it
   carries copies, and this holds them together. */
interface Ljos { birta: (t: number) => { solsetur: number; nott: number }; set: (w: { solsetur: number; nott: number }) => void; put: (map: unknown) => boolean; uniforms: Record<string, { value: number | number[] }>; tables: Record<string, number[] | number[][]> }
const window_: { jodLjos?: Ljos } = {};
vm.runInNewContext(readFileSync('public/bluemap-jod/ljos.js', 'utf8'), { window: window_ });
const ljos = window_.jodLjos!;
const c = readFileSync('scripts/sneid/ljos.c', 'utf8').replace(/\s+/g, '');
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** the three rows of a table of the renderer's */
const rows = (name: string): number[][] => {
  const m = new RegExp(`[,;]?(?:float|constfloat|staticfloat|staticconstfloat|)?\\*?${name}\\[3\\]\\[3\\]=\\{(.*?)\\}\\}`).exec(c) ?? new RegExp(`${name}\\[3\\]\\[3\\]=\\{(.*?)\\}\\}`).exec(c);
  if (!m) throw new Error(`${name} is not in ljos.c`);
  return `${m[1]}}`.match(/\{[^}]*\}/g)!.map(r => r.slice(1, -1).split(',').map(v => parseFloat(v)));
};

describe("the live map's light", () => {
  it('goes by the same hours as the page', () => {
    for (let t = 0; t < 24; t += 0.25) {
      const a = plain(ljos.birta(t)), b = birta(t);
      expect(a.solsetur).toBeCloseTo(b.solsetur, 6); expect(a.nott).toBeCloseTo(b.nott, 6);
    }
  });
  it("has the block's sun and sky", () => {
    expect(plain(ljos.tables.SUN)).toEqual(rows('SD'));
    expect(plain(ljos.tables.SUN_COLOR)).toEqual(rows('SC'));
  });
  it('is the light of one hour, whole, and nothing in between but a mixture', () => {
    ljos.set({ solsetur: 1, nott: 1 });
    const night = plain(ljos.uniforms.jodExposure.value);
    ljos.set({ solsetur: 0, nott: 0 });
    const day = plain(ljos.uniforms.jodExposure.value);
    ljos.set({ solsetur: 1, nott: 0.5 });
    const dusk = plain(ljos.uniforms.jodExposure.value) as number;
    expect(day).toBe(0.88); expect(night).toBe(1.35);
    expect(dusk).toBeCloseTo((0.8 + 1.35) / 2, 6);
    expect(Math.hypot(...(ljos.uniforms.jodSun.value as number[]))).toBeCloseTo(1, 6);
  });
  it("is put on this BlueMap's own shaders, and leaves another's alone", () => {
    const viewer = readFileSync(`public/bluemap/assets/${/assets\/(index-[\w-]+\.js)/.exec(readFileSync('public/bluemap/index.html', 'utf8'))![1]}`, 'utf8');
    const shader = (has: string) => { const at = viewer.indexOf(has), from = viewer.lastIndexOf('`', at) + 1; return viewer.slice(from, viewer.indexOf('`', at)); };
    const hiresF = shader('//apply ao'), hiresV = shader('float distFac = smoothstep(1000.0, 50.0, distance)'), lowresF = shader('aoStrength = smoothstep(PI - 0.8'), lowresV = shader('#ifdef USE_LOGDEPTHBUF_EXT') ;
    const material = () => ({ vertexShader: hiresV, fragmentShader: hiresF, uniforms: {} as Record<string, unknown>, needsUpdate: false });
    const loader = { vertexShader: `varying vec3 vPosition;\n${lowresV.includes('void main() {') ? lowresV : 'void main() {\n}'}`, fragmentShader: lowresF, uniforms: {} as Record<string, unknown> };
    const map = { hiresMaterial: [material(), material()], lowresTileManager: [{ tileLoader: loader, tiles: new Map() }] };
    expect(ljos.put(map)).toBe(true);
    expect(map.hiresMaterial[1].fragmentShader).toContain('jodLit(');
    expect(map.hiresMaterial[1].fragmentShader).not.toContain('mix(ambientLight, 1.0');
    expect(map.hiresMaterial[1].vertexShader).toContain('jodView =');
    expect(loader.fragmentShader).toContain('jodFar(jodLit(');
    /* one set of numbers for them all, so the hour changes everywhere at once */
    expect(map.hiresMaterial[0].uniforms.jodSun).toBe(loader.uniforms.jodSun);
    const other = { hiresMaterial: [{ vertexShader: 'void main() {}', fragmentShader: 'void main() {}', uniforms: {} }], lowresTileManager: [{ tileLoader: { vertexShader: '', fragmentShader: '', uniforms: {} } }] };
    expect(ljos.put(other)).toBe(false);
    expect(other.hiresMaterial[0].fragmentShader).toBe('void main() {}');
  });
});
