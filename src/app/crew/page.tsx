import Sneid from '@/components/sneid/Sneid';
import { baseLinks } from '@/lib/bluemap-bases';
import { loadHomeData } from '@/lib/home-data';

/* Harðhausar by its own address: the home page with that room open (opensAt,
   rum.ts), as /kvold is for the play night, with the card and the words of
   ./layout.tsx and ./opengraph-image.tsx. Letters lead here, and so does a
   sign-in link, whose slip hangs in the room (Tengill.tsx). Each member's
   wall is ./[username]. */
export const revalidate = 30;

export default async function Crew() {
  const initial = await loadHomeData();
  return <Sneid bases={baseLinks()} initial={initial} />;
}
