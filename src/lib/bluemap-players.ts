/* BlueMap marks a player as `foreign` when they are in another world than the
   map's, and both the 3D map and the block leave those out. On 26.4.1 it
   marked someone so who stood by the town. The coordinates tell: the map is
   over ten thousand blocks from the middle of the world, and the Nether under
   the town has an eighth of its numbers. So whoever stands inside the edges
   of the map is taken to be on it, whatever the mark says. */
import { onMap, type MapBounds } from '@/lib/base-links';

interface Player { foreign?: boolean; position?: { x?: number; z?: number } }

/** players.json as BlueMap wrote it, with those who stand on the map marked as being there. Anything unexpected goes through as it is. */
export function playersOnMap(text: string, bounds: MapBounds | null): string {
  if (!bounds) return text;
  try {
    const body = JSON.parse(text) as { players?: Player[] };
    if (!Array.isArray(body?.players)) return text;
    const players = body.players.map(p => {
      const { x, z } = p?.position ?? {};
      return p?.foreign && Number.isFinite(x) && Number.isFinite(z) && onMap(bounds, { x: x!, z: z! }) ? { ...p, foreign: false } : p;
    });
    return JSON.stringify({ ...body, players });
  } catch { return text; }
}
