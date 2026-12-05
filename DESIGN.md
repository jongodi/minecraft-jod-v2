# JOÐ: Title screen

The design of play.jodcraft.world as it stands. It replaced *Above the clouds*,
which replaced *Last Light in the Badlands* (kept in `docs/design-badlands.md`).
The rooms, the doors, the flight down into the world, the walls and every
behaviour that document describes still hold; what changed is the look and
the layout of every page. Where the documents disagree, this one wins. The
values live in `src/app/tokens.css`; components use names only.

## Concept

The site is the game's own front end. The home page opens as the game does, on
its title screen: a panorama of the real world drifting behind the name, the
name built of blocks with a yellow splash beside it, and a menu under it. The
server sits next to the menu as one entry in the multiplayer list does. The
doors are the hotbar at the foot of the screen, with the experience bar over
it filling as one reads down. A room opens as a game menu: a pixel title
centred over a darker band, and *Aftur í heiminn* to close it. Every other page
opens on a photo of a place in the world.

The world is the subject, so the pictures, the palette and the shapes come from
it: the screenshots, the night, the lamp light in the town's windows, the
cherry groves, the grass, the game's menus and slots.

## Four rules

1. **The world behind, the night in front.** The home page stands on the
   panorama (`/screenshots/night-sky`). Each secondary page stands in a place
   of its own (`NightSky.tsx`, `scene`): Taflan and a sign in front of the
   tavern, the crew over the waterfront, a wall under the balloons, the death
   screen in the hall under a red veil. The picture fades into the night
   toward its foot and the page's title stands in it.
2. **Titles are the game's menus; our words are in type.** Page, room, panel
   and section titles are set in the pixel face at 600, as the game sets its
   menu titles, and so are the game's own voice (chat, splash, counts on a
   slot, an advancement's toast). Everything we write is in the grotesk. The
   wanted poster keeps the wide cut for its masthead and the name.
3. **Lamp light marks what can be pressed.** Nothing else is amber on the
   night. Words that are only words are never lamp-coloured.
4. **The game's layout, not a web page's.** The doors are a hotbar at every
   width, a room is a menu screen, the server is a server-list entry, the
   footer ends in the fire. No cards for the sake of cards.

## Layout

- **Title screen** (`Hero.tsx`, `Logotype.tsx`). The block name across the
  middle, its counters windows that light in the lamp while somebody is in;
  the splash leaning off its corner; the line under it; then the menu and the
  server side by side on a wide screen (22rem and 27rem), stacked below 960
  px. The menu's first button copies the address; the others open the rooms.
  The crew who are in stand on the server entry's top edge.
- **Hotbar** (`AddressBar.tsx`). Fixed at the foot of every page. On a phone it
  runs the full width; from 760 px it floats centred, three 10rem slots with
  their key numbers, the slot one is behind framed in the lamp, the XP bar
  over it.
- **Rooms** (`Drawer.tsx`). Full-screen menu screens from 900 px: the title
  centred, the body in a darker band, a close button and *Aftur í heiminn* at
  the foot. Below 900 px a room is a sheet from the bottom.
- **Secondary pages**. From 1100 px Taflan and the crew are two panes: a
  19rem column (Taflan's filters and what is on; the crew's title and lede)
  that stays in view, and the posts or posters beside it. A wall from 1024 px
  is a broadside: the skin down the left, the name and their own lines in the
  middle, the places and the numbers down the right.
- **Footer** (`Footer.tsx`). The town and the fire, then a dark base in three
  columns: the name and the address, the ways in, the small print. The base
  runs under the hotbar to the foot of the page.
- **Admin** (`admin/page.tsx`). A rail down the left from 1024 px (the name,
  the sections with the open one framed in the lamp, the ways out at its foot);
  below that a bar across the top with the sections in a strip that scrolls.

## Palette

| Token | Hex | Role |
|---|---|---|
| `--sky-high` / `--sky` / `--sky-low` / `--sky-haze` | #5E8BEE / #7EA6FF / #A9C4FF / #D3E2FF | The overworld sky: behind a skin on a poster, and the home page's backdrop before the evening covers it |
| `--cloud` / `--cloud-side` / `--cloud-under` | #FFFFFF / #DCE5F8 / #B9C6E6 | A cloud's top face, side and underside; also the paper of a poster or a slip |
| `--ink` / `--ink-soft` / `--ink-faint` | #0F1430 / #3B4570 / #5C6890 | Words on paper and on the lamp (18:1, 9.7:1, 5.5:1 on a cloud) |
| `--night` / `--night-2` / `--night-3` / `--night-4` | #0A0E1D / #121933 / #1B2446 / #263160 | The night and the slabs laid on it: a panel, a pressed control, a lit edge |
| `--pitch` | #05070F | The deepest dark: a field, the chat's plate, a scrim |
| `--text` / `--text-soft` / `--text-faint` | #EEF1FB / #B4BEDB / #8590B3 | Words on the night (17:1, 10:1, 6.1:1) |
| `--lamp` (`--lamp-deep`, `--lamp-ink`) | #FFB547 | The town's window light: what can be pressed (10.9:1 on the night; `--lamp-ink` #8A4B00 is the same light written on a cloud, 6.0:1) |
| `--blossom` | #F7A9CC | The cherry groves: what is new since last time (a count on a door, a tag) |
| `--grass` | #86D85E | Who is in, a server that is up |
| `--redstone` (`--redstone-ink` on a cloud) | #FF7A6B | What went wrong; a bounty's number |

The game's own colours (the sun, the fire, a lantern's iron, the wood of a
sign, an item) keep their names for the pixel drawings in `Bits.tsx` and the
map's sheet. A member's sign is edged in the wood they chose (`sign-wood.ts`,
`--wood-tone`), so a wall still says whose it is.

## Type

One family in two cuts, made from Archivo (OFL) and renamed JOD Grotesk inside
the files (`src/app/layout.tsx` has how they were cut), and the game's face.

| Face | Cut | Used for |
|---|---|---|
| Pixelify Sans | 400, 600 | Titles (rule 2) and the game's own voice; never below 16 px (`--fs-game`), where its strokes break up. Common ligatures are off (`.b`), so *fl* stays two letters as the game draws them |
| JOD Grotesk | 400 to 700 | Everything we write. Labels are 650 in sentence case; there are no tracked capitals |
| JOD Grotesk Wide | 850, expanded | A wanted poster's masthead and the name on it |

Scale (`--fs-*`): 13, 15, 17 (the body), 21, 24 to 28, 32 to 50, 42 to 88;
`--fs-game` 16 and `--fs-game-lg` 20 for the pixel face at its small sizes.
The name on the title screen is a drawing, not type: as wide as
`min(88vw, 40rem)` and no taller than the screen leaves room for. Body text
runs at `--lh-text` 1.55 and no wider than about 70 characters. The name on a
wanted poster is set as large as its column takes it whole, from per-letter
widths of the wide cut measured in Chromium (`src/lib/name-width.ts`).

## Surfaces

- **Paper.** White with its shaded side as an inset at the foot and a hard
  shadow straight down: a wanted poster, a postcard, a slip.
- **Night slab.** `--night-2` lit along its top edge, with a hard shadow: a
  panel, the server entry, the admin's panels.
- **Menu band.** A room's body: a darker band across the screen under the
  title, as the game's lists sit.
- **Sign.** A night slab whose top edge and hanging bar are in the member's
  wood, hung on iron chains: every entry on a wall and on Taflan.
- **Shadows** are hard and straight down, as the game lights a block:
  `--lift-1` 2 px, `--lift-2` 6 px, `--lift-3` 14 px. No soft or coloured
  shadows, no blur. **Corners** are square everywhere.

## Controls

- **Buttons.** The main action is a solid lamp button with ink words, standing
  on a 4 px lip it loses when pressed. Menu buttons (`.b-menu__btn`) are night
  slabs with a 2 px edge and pixel words, framed in the lamp on hover and
  focus. A button that is not ready is a flat stone (`--night-3`,
  `--text-faint`), not a dimmed lamp.
- **Slots and tabs** (the hotbar, the admin's rail) frame the one in hand in a
  3 px lamp inset; Taflan's filters are lit along their foot.
- **Fields** written on a sign are a line on the night; a form field elsewhere
  is paper with an ink line; in the admin a field is `--pitch` with a
  hairline. Focus turns the line lamp or ink and adds the ring.
- **Focus** is a solid ring in `--focus`: lamp on the night, ink on paper.
- **Touch targets** are at least `--tap` (44 px) wherever there is a thumb.

## States

- **Loading** keeps the place of what is coming, so nothing shifts when it
  lands: the world opens as its still until the 3D viewer is ready, and the
  server entry stands with unlit ping bars until the server answers; while
  the server is starting up its bars blink in the lamp.
- **Empty** says what to do next, in the site's voice, never "no data".
- **Errors** say what happened and the way on: the game's death screen for a
  page that is missing (*Þú dóst!*), *Ljósið slokknaði* for one that broke,
  *Tengingin rofnaði* for one that cannot be reached; a redstone edge on a
  notice. A server that is down shows a redstone × where its ping would be.
- **New** things since the last visit are blossom; who is in is grass.

## Motion

One orchestrated moment: the title screen. The panorama drifts slowly (90 s
each way), paused while the hero is out of sight, and the evening falls over
it as one scrolls (`--evening`, a scroll timeline with a script fallback).
Everything else moves only to answer a hand: a door opens a room, a press
sinks onto its lip, a toast arrives. Durations are 60, 120, 240, 480 and 960
ms (`--dur-0` to `--dur-4`). Under `prefers-reduced-motion` the panorama
stands still, nothing loops and a room simply appears.

## Link cards and icons

The link cards (`opengraph-image.tsx` files, `/kvold/card`) are drawn in the
same palette and faces, from static woff cuts in `src/app/fonts` (Satori reads
neither woff2 nor variable fonts). The site's card is the title screen: the
panorama (a 1200×630 cut in `src/lib/og-panorama.jpg`), the block name with
its windows lit while somebody is in, and the address and tonight's lantern. A
member's card is their wanted poster, a sign is its slab, a place is its
postcard. The icon is the mark: a block J on the night, its sides in the
shade below it.

The pictures and styling in the letters (`/api/mail-art`, `email-design.ts`)
still use an earlier look; they are a separate medium with their own
constraints in mail clients.

## Where things are

- `src/app/tokens.css`: every value.
- `src/app/badlands.css`: the home page, the hotbar, the rooms, the footer and
  the shared parts; `board.css` the crew's room and roll call, `wall.css` the
  walls, `taflan.css` the board, `admin/admin.css` the panel.
- `src/components/badlands/Hero.tsx`, `Logotype.tsx`, `StatusLantern.tsx`: the
  title screen, the block name and the server entry; `NightSky.tsx` the places
  the secondary pages open on; `Bits.tsx` the pixel drawings.
- `public/bluemap-jod/jod.css` and `jod.js`: the 3D map's skin in the same
  palette and faces.
