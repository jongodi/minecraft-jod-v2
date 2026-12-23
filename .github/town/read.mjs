// Fetches the part of the 3D map's copy the town stands on, from the site
// itself as any visitor's browser does, into a folder: the detailed tiles, the map's settings and
// its list of textures. Reads only. Usage: node .github/town/read.mjs <folder>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const BASE = 'https://jodcraft.world', OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });
const site = await (await fetch(`${BASE}/bluemap/settings.json`)).json();
const ROOT = `${site.mapDataRoot}/world`;
const open = b => (b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
async function get(path) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`${BASE}${ROOT}/${path}`, { signal: AbortSignal.timeout(60_000) });
      if (r.status === 404 || r.status === 204) return null;
      if (!r.ok) throw new Error(String(r.status));
      return open(Buffer.from(await r.arrayBuffer()));
    } catch (e) { if (i > 4) throw new Error(`${path}: ${e.message}`); await new Promise(ok => setTimeout(ok, 800 * 2 ** i)); }
  }
}
const settings = await get('settings.json'), textures = await get('textures.json.gz');
writeFileSync(`${OUT}/settings.json`, settings);
writeFileSync(`${OUT}/textures.json`, textures);
writeFileSync(`${OUT}/snapshot.json`, JSON.stringify((({ syncedAt, version }) => ({ syncedAt, version }))(JSON.parse(readFileSync('src/lib/bluemap-snapshot.json', 'utf8')))));
const { tileSize, translate = [2, 2] } = JSON.parse(settings).hires;
/* the cut on the front page (scripts/sneid/teikna.sh), and as far again as a shadow falls */
const box = { x0: -7500 + 476 - 48, z0: -9500 + 430 - 48, x1: -7500 + 476 + 396 + 48, z1: -9500 + 430 + 286 + 48 };
const part = v => { const t = String(Math.abs(v)).split('').join('/'); return (v < 0 ? '-' : '') + t; };
const tiles = [];
for (let x = Math.floor((box.x0 - translate[0]) / tileSize[0]); x * tileSize[0] + translate[0] <= box.x1; x++)
  for (let z = Math.floor((box.z0 - translate[1]) / tileSize[1]); z * tileSize[1] + translate[1] <= box.z1; z++) tiles.push([x, z]);
let next = 0, bytes = 0, none = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < tiles.length) {
    const [x, z] = tiles[next++], b = await get(`tiles/0/x${part(x)}/z${part(z)}.prbm.gz`);
    if (!b) { none++; continue; }
    bytes += b.length;
    writeFileSync(`${OUT}/${x}_${z}.prbm`, b);
  }
}));
console.log('tiles', tiles.length, 'not there', none, 'MB', (bytes / 1e6).toFixed(1), 'textures MB', (textures.length / 1e6).toFixed(1));
if (none > tiles.length / 2) throw new Error('most of the tiles did not come');
