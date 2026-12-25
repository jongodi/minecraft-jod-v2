/* Reads Minecraft's own data files (NBT, https://minecraft.wiki/w/NBT_format),
   packed with gzip or plain. Only reading, and only what is needed to look
   something up: numbers as numbers, longs too. */
import { gunzipSync } from 'node:zlib';

export type Nbt = number | string | Nbt[] | { [name: string]: Nbt };

const MOST = 16 * 1024 * 1024;   // unpacked; the files read here are a few kilobytes
const DEEPEST = 64;

export function readNbt(file: Uint8Array): { [name: string]: Nbt } {
  let b = Buffer.from(file.buffer, file.byteOffset, file.byteLength);
  if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b, { maxOutputLength: MOST });
  let at = 0;
  const take = (n: number) => { const from = at; at += n; if (n < 0 || at > b.length) throw new Error('NBT: skráin endar of snemma'); return from; };
  const text = () => { const n = b.readUInt16BE(take(2)); return b.toString('utf8', take(n), at); };
  const list = <T>(size: number, one: () => T): T[] => { const n = b.readInt32BE(take(4)); if (n > 0 && n * size > b.length - at) throw new Error('NBT: of langur listi'); return Array.from({ length: Math.max(0, n) }, one); };
  const value = (type: number, deep: number): Nbt => {
    if (deep > DEEPEST) throw new Error('NBT: of djúpt');
    switch (type) {
      case 1: return b.readInt8(take(1));
      case 2: return b.readInt16BE(take(2));
      case 3: return b.readInt32BE(take(4));
      case 4: return Number(b.readBigInt64BE(take(8)));
      case 5: return b.readFloatBE(take(4));
      case 6: return b.readDoubleBE(take(8));
      case 7: return list(1, () => b.readInt8(take(1)));
      case 8: return text();
      case 9: { const of = b.readUInt8(take(1)); return list(of === 0 ? 0 : 1, () => (of === 0 ? 0 : value(of, deep + 1))); }
      case 10: {
        const out: { [name: string]: Nbt } = Object.create(null);
        for (let t = b.readUInt8(take(1)); t !== 0; t = b.readUInt8(take(1))) { const name = text(); out[name] = value(t, deep + 1); }
        return out;
      }
      case 11: return list(4, () => b.readInt32BE(take(4)));
      case 12: return list(8, () => Number(b.readBigInt64BE(take(8))));
      default: throw new Error(`NBT: óþekkt gerð ${type}`);
    }
  };
  if (b.readUInt8(take(1)) !== 10) throw new Error('NBT: skráin byrjar ekki rétt');
  text();
  return value(10, 0) as { [name: string]: Nbt };
}
