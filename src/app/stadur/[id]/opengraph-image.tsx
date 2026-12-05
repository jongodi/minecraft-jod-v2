import { ImageResponse } from 'next/og';
import { sharedPlace } from '@/lib/place-share';
import { printDataUrl } from '@/lib/crew-og';
import { BRAND, CARD, brandFonts } from '@/lib/og-card';
import { onMap, type MapBounds } from '@/lib/base-links';
import { FLIGHT, cardShot, flightFrame, type CardShot } from '@/lib/map-flight';
import type { MapLocation } from '@/lib/map-types';
import viewerFiles from '@/lib/bluemap-viewer.json';
import { andList } from '@/lib/format';

export const alt = 'Póstkort af stað í Minecraft-heimi JOÐ';
export const size = CARD;
export const contentType = 'image/png';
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

const C = BRAND;

/* A place's link card: its photo full bleed, and a postcard on a slab of
   cloud with the name, what it is and who built it, as the world's room
   opens a place's card. A place without a photo is seen from the air, on the
   still of the flight down that shows it best, its lantern lit where it
   stands, so the link says where in the world it is; one the flight never
   sees lies over the map's still. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const [shared, fonts] = await Promise.all([sharedPlace((await params).id), brandFonts()]);
  const air = shared && !shared.photo && FLIGHT ? fromTheAir(shared.place) : null;
  const backdrop = shared?.photo
    ? await printDataUrl(shared.photo.filename)
    : air && FLIGHT ? await printDataUrl(flightFrame(FLIGHT, 'wide', air.k), air.width) : await printDataUrl('/map-poster.webp');
  const name = shared?.title ?? 'Staður fannst ekki';
  const builders = shared?.place.builders ?? [];
  /* what it is; a place with neither a subtitle nor builders says where it is.
     Cut out of the description, a place with builders and no subtitle said
     "byggt af" twice. */
  const sub = shared ? shared.sub || (builders.length ? '' : shared.description) : '';
  const long = name.length > 18;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: C.night, fontFamily: 'JOD Grotesk' }}>
        {backdrop && (air ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={backdrop} alt="" width={air.width} height={air.height} style={{ position: 'absolute', left: air.left, top: air.top, width: air.width, height: air.height }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={backdrop} alt="" width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, objectFit: 'cover', opacity: shared?.photo ? 1 : 0.7 }} />
        ))}
        {/* the place's lantern, lit where it stands, its foot on the spot, in a pool of its own light */}
        {backdrop && air && (
          <div style={{ position: 'absolute', left: air.x - 90, top: air.y - 117, width: 180, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(closest-side, rgba(255,181,71,0.5), rgba(255,181,71,0.16) 55%, rgba(255,181,71,0))' }}>
            <svg width="36" height="54" viewBox="0 0 12 18">
              <g fill={C.ironLight}>
                <rect x="4" y="0" width="4" height="1" />
                <rect x="3" y="1" width="1" height="2" />
                <rect x="8" y="1" width="1" height="2" />
                <rect x="2" y="3" width="8" height="2" />
                <rect x="2" y="5" width="1" height="8" />
                <rect x="9" y="5" width="1" height="8" />
                <rect x="1" y="13" width="10" height="2" />
                <rect x="3" y="15" width="6" height="1" />
              </g>
              <rect x="3" y="5" width="6" height="8" fill={C.lamp} />
              <rect x="5" y="8" width="2" height="3" fill={C.sun} />
            </svg>
          </div>
        )}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex', background: 'linear-gradient(180deg, rgba(10,14,29,0) 35%, rgba(10,14,29,0.7) 100%)' }} />

        {/* where it is from */}
        <div style={{ position: 'absolute', right: 48, top: 44, display: 'flex', padding: '8px 16px', background: C.night2, boxShadow: `inset 0 4px 0 ${C.night4}`, fontWeight: 700, fontSize: 24, color: C.text }}>jodcraft.world</div>

        {/* the postcard */}
        <div style={{ position: 'absolute', left: 56, bottom: 64, maxWidth: 820, display: 'flex', flexDirection: 'column', padding: '26px 34px 34px', background: C.cloud, boxShadow: `inset 0 -8px 0 ${C.cloudSide}, 0 12px 0 rgba(5,7,15,0.55)` }}>
          <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: C.inkFaint }}>Póstkort frá JOÐ</div>
          <div style={{ display: 'flex', fontFamily: 'JOD Grotesk Wide', fontWeight: 800, fontSize: long ? 54 : 70, letterSpacing: long ? -1.9 : -2.4, lineHeight: 1.05, color: C.ink, marginTop: 8 }}>{name}</div>
          {sub && <div style={{ display: 'flex', fontSize: 30, lineHeight: 1.35, color: C.inkSoft, marginTop: 10 }}>{sub}</div>}
          {builders.length > 0 && (
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: C.inkSoft, marginTop: 14 }}>{`Byggt af ${andList(builders)}`}</div>
          )}
        </div>

      </div>
    ),
    { ...size, fonts },
  );
}
