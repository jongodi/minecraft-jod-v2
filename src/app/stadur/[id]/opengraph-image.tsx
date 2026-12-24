import { sharedPlace } from '@/lib/place-share';
import { printBytes } from '@/lib/crew-og';
import { CARD, Letters, behind, card, crop, sheet, wide } from '@/lib/card';
import { SITE_NAME } from '@/components/badlands/data';
import { onMap, type MapBounds } from '@/lib/base-links';
import { FLIGHT, cardShot, flightFrame, type CardShot } from '@/lib/map-flight';
import type { MapLocation } from '@/lib/map-types';
import viewerFiles from '@/lib/bluemap-viewer.json';
import { andList } from '@/lib/format';

export const alt = 'Póstkort af stað í Minecraft-heimi JOÐ';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export const revalidate = 300;
/* drawn on a place's first preview and kept its five minutes; without the list, even an empty one, drawn again for every crawler that asks */
export async function generateStaticParams() {
  return [];
}

/* The main map's rendered edges, as map:brand wrote them */
const BOUNDS = (viewerFiles as { bounds?: MapBounds | null }).bounds ?? null;

/* What the card lays over the picture, in its pixels: the postcard at the
   foot on the left (as wide as a long name makes it) and the site's name at
   the top right. A lantern stands clear above the postcard, or beside it. */
const clear = (x: number, y: number) =>
  (y >= 120 && y <= 290 && x >= 70 && x <= CARD.width - 70) || (x >= 900 && x <= CARD.width - 60 && y >= 130 && y <= CARD.height - 70);

/** A place with no photo of its own, seen from the air: the still of the
    flight down that shows it nearest with its lantern clear of the postcard,
    for a place standing on the main map's ground; null for one elsewhere, or
    before a flight has been taken. */
function fromTheAir(place: MapLocation): CardShot | null {
  if (!FLIGHT || !place.world || (BOUNDS && !onMap(BOUNDS, place.world))) return null;
  /* its lantern stands in the middle of its block, a block up */
  return cardShot(FLIGHT.wide, [place.world.x + 0.5, place.world.y + 1, place.world.z + 0.5], CARD, clear);
}

/* A place's link card: its photo full bleed, and a postcard's slip of paper
   on it with the name, what it is and who built it. A place without a photo
   is seen from the air, on the still of the flight down that shows it best,
   its lantern lit where it stands, so the link says where in the world it is;
   one the flight never sees lies over the map's still. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const shared = await sharedPlace((await params).id);
  const air = shared && !shared.photo && FLIGHT ? fromTheAir(shared.place) : null;
  const read = (f: string) => printBytes(f).then(b => (b ? new Uint8Array(b.bytes) : null), () => null);
  const still = air && FLIGHT ? await read(flightFrame(FLIGHT, 'wide', air.k)) : null;
  const flat = still ? null : (shared?.photo ? await read(shared.photo.filename) : null) ?? await read('/map-poster.webp');
  const picture = still && air ? await crop(still, CARD.width, CARD.height, -air.left / Math.max(1, air.width - CARD.width), -air.top / Math.max(1, air.height - CARD.height), air) : flat ? await crop(flat, CARD.width, CARD.height) : await behind('utsyni/dagur-b2.avif');
  const name = shared?.title ?? 'Staður fannst ekki';
  const builders = shared?.place.builders ?? [];
  /* what it is; a place with neither a subtitle nor builders says where it is.
     Cut out of the description, a place with builders and no subtitle said
     "byggt af" twice. */
  const sub = shared ? shared.sub || (builders.length ? '' : shared.description) : '';
  const by = builders.length ? `byggt af ${andList(builders)}` : '', big = wide(name, 56) > 760 ? 40 : 56;
  const width = Math.min(832, Math.ceil(Math.max(wide(name, big), Math.min(wide(sub, 24), 480), wide(by, 24)) + 80));
  return card(picture, [
    /* the place's lantern, lit where it stands, its foot on the spot, in a pool of its own light */
    still && air ? (
      <div key="l" style={{ position: 'absolute', left: air.x - 90, top: air.y - 117, width: 180, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(closest-side, rgba(255,190,90,0.55), rgba(255,190,90,0.18) 55%, rgba(255,190,90,0))' }}>
        <svg width="36" height="54" viewBox="0 0 12 18">
          <g fill="#3a3a44">
            <rect x="4" y="0" width="4" height="1" />
            <rect x="3" y="1" width="1" height="2" />
            <rect x="8" y="1" width="1" height="2" />
            <rect x="2" y="3" width="8" height="2" />
            <rect x="2" y="5" width="1" height="8" />
            <rect x="9" y="5" width="1" height="8" />
            <rect x="1" y="13" width="10" height="2" />
            <rect x="3" y="15" width="6" height="1" />
          </g>
          <rect x="3" y="5" width="6" height="8" fill="#ffb23a" />
          <rect x="5" y="8" width="2" height="3" fill="#fff2c4" />
        </svg>
      </div>
    ) : null,
    <div key="j" style={{ position: 'absolute', right: 40, top: 32, display: 'flex' }}><Letters size={32} px={3}>{SITE_NAME}</Letters></div>,
    await sheet('bladid', { left: 48, bottom: 48, width }, (<>
      <div style={{ display: 'flex', fontSize: big, lineHeight: 1 }}>{name}</div>
      {sub && <div style={{ display: 'flex', fontSize: 24, lineHeight: '32px', marginTop: 10, color: '#5a4022' }}>{sub}</div>}
      {by && <div style={{ display: 'flex', fontSize: 24, lineHeight: '32px', marginTop: 6, color: '#9a3417' }}>{by}</div>}
    </>), { style: { padding: '32px 36px 28px' } }),
  ]);
}
