# JOÐ: Last Light, on the title screen

The design of play.jodcraft.world as it stands. It brings back the identity of
*Last Light in the Badlands* (`docs/design-badlands.md`): the sunset over
terracotta mesas, the clays in their bands, lanterns, wanted posters, dark oak
and the slab. It sets that identity on the game's own front end: the title
screen, the hotbar, the menu screens and the GUI panels. The rooms, the doors,
the flight down into the world, the walls and every behaviour the earlier
documents describe still hold. Where the documents disagree, this one wins.
The values live in `src/app/tokens.css`; components use names only.

## Concept

The site is the game's front end, opened in the badlands at the last of the
light. The home page opens on its title screen. The sun goes down behind three
ridges of banded clay, and the name stands over it, built of blocks and cut
from the same clays. A yellow splash sits on its corner and the menu is under
it. The server sits beside the menu, as one entry in the multiplayer list
does. Scrolling down, the sun sets, the night comes over the mesas, and the
world opens below. The doors are the hotbar at the foot of the screen, on a
bar of dark oak. A room opens as the game's options screen does: its list on
darkened dirt, with *Aftur í heiminn* at the foot. The crew are wanted
posters. The small print of the footer lies underground, below the clays.

## Four rules

1. **The sunset above, the badlands night below.** The home page stands in
   the sunset (`Sky.tsx`, `Mesas.tsx`). Each secondary page opens on a place
   in the world (`NightSky.tsx`), warmed to the same evening and fading into
   the night where the page begins.
2. **The clays in their bands are the one divider.** Where one ground gives
   onto another, the strata (`--strata`) cut through. This happens at the foot
   of the title screen, under the oak bar, and between the footer's ground and
   its small print. No hairlines stand in for them.
3. **Lantern light marks what can be pressed.** Nothing else is amber on the
   night, and words that are only words are never lamp-coloured.
4. **The game's own controls are drawn as the game draws them.** These are
   buttons with a lit edge, a shaded foot and a dark rim; slots sunk into a
   panel; an item's purple-edged tooltip; the grey GUI panel; the chat's
   plate of shade; the hotbar and its XP bar.

## Layout

- **Title screen** (`Hero.tsx`, `Logotype.tsx`, `Mesas.tsx`). The block name
  is across the middle. Its counters are windows that light in the lamp while
  somebody is in. The splash leans off its corner, and the line under it sits
  on the chat's plate. Below that are the menu and the server: side by side
  on a wide screen, stacked below 960 px. The mesas are across the foot (the
  middle ridge drops below 760 px). The square sun sits low over the far
  ridge, right of the name. In the snow season the plateau tops are white.
- **Hotbar** (`AddressBar.tsx`). This is fixed at the foot of every page. On a
  phone it runs the full width. From 760 px it floats centred, three slots
  with their key numbers. The slot one is behind is framed in the lamp, with
  the XP bar over it. The top bar is dark oak edged in the clays once scrolled.
- **Rooms** (`Drawer.tsx`). From 900 px a room is a full-screen menu screen.
  The title is centred, the list sits on darkened dirt between two ridges,
  and the foot has a game-button close and *Aftur í heiminn*. Below 900 px a
  room is a sheet from the bottom. On the shelf, the label is the grey GUI
  panel with its sunk slot.
- **Secondary pages**. From 1100 px Taflan and the crew are two panes. A 19rem
  column stays in view and the posts or posters sit beside it. From 1024 px a
  wall is a broadside: the skin down the left, the name and their own lines
  in the middle, the places and the numbers down the right.
- **Footer** (`Footer.tsx`). The town and the fire are on the ground. Below
  is a cut through the clays, then the small print on the dirt in three
  columns, running under the hotbar to the foot of the page.
- **Admin** (`admin/page.tsx`). From 1024 px a rail of dark oak runs down the
  left, with the open section framed in the lamp. Below that, the rail
  becomes a bar across the top.

## Palette

| Token | Hex | Role |
|---|---|---|
| `--sky-high` / `--sky` / `--sky-low` / `--sky-haze` | #3B1A20 / #8F3D2E / #D8712F / #E9B24A | The sunset over the mesas, wine overhead to the sun's gold on the horizon |
| `--tc-white` / `--tc-yellow` / `--tc-orange` / `--tc-red` / `--tc-brown` | #D1B2A1 / #BA8523 / #A15325 / #8F3D2E / #4D3323 | The game's terracottas: the strata, the ridges, the mark |
| `--night` / `--night-2` / `--night-3` / `--night-4` | #15100D / #211812 / #2D2119 / #3F2E22 | The badlands night and the slabs laid on it |
| `--pitch` | #0B0806 | The deepest dark: a button's rim, the chat's plate, a scrim |
| `--text` / `--text-soft` / `--text-faint` | #F0E6D2 / #D2BFA5 / #A48F77 | Words on the night (15.2:1, 10.6:1, 6.1:1) |
| `--cloud` / `--cloud-side` | #EADFC8 / #D3C3A6 | The paper of a poster or a slip |
| `--ink` / `--ink-soft` / `--ink-faint` | #1E1611 / #5A4634 / #6E5A45 | Words on paper (13.5:1, 6.7:1, 4.9:1) |
| `--lamp` (`--lamp-ink` on paper) | #F2A63B (#7A4A0C) | Lantern light: what can be pressed (9.3:1 on the night; ink on it 8.7:1) |
| `--oak` / `--oak-light` / `--oak-dark` | #3E2912 / #553A1F / #2A1C0C | The dark oak of the bar and the admin's rail |
| `--gui` / `--gui-slot` / `--gui-ink` | #C6C6C6 / #8B8B8B / #3F3F3F | The game's GUI panel, its slot and its words (6.2:1) |
| `--blossom` | #F7A9CC | What is new since last time |
| `--grass` | #86D85E | Who is in, a server that is up |
| `--redstone` (`--redstone-ink` on paper) | #FF7A6B | What went wrong; a bounty's number |

The game buttons are dark clay (#6E4A35, lit #9A6A4E, shaded #432B1E) with
words in `--text` (6.3:1). The tooltip keeps the game's purple edge. Textures
are 16-texel tiles drawn as SVG in `tokens.css` (`--tex-oak`, `--tex-dirt`,
`--tex-terracotta`), each texel `--texel` (3 px), drawn pixelated.

## Type

| Face | Cut | Used for |
|---|---|---|
| Pixelify Sans | 400, 600 | Titles and the game's own voice (chat, splash, buttons, slots); never below 16 px (`--fs-game`) |
| JOD Grotesk | 400 to 700 | Everything we write. Labels are 650 in sentence case; there are no tracked capitals |
| JOD Slab (Alfa Slab One) | 400 | A wanted poster's masthead and the name on it, and names on the link cards |

The name on the title screen is a drawing, not type. The name on a wanted
poster is set as large as its column takes it whole, from the slab's measured
widths (`src/lib/name-width.ts`).

## Surfaces

- **Paper.** A wanted poster, a postcard or a slip: paper with its shaded
  foot and a hard shadow straight down.
- **Night slab.** A panel or the server entry, lit along its top edge.
- **Menu band.** A room's list, on darkened dirt between two ridges of shade
  and light.
- **GUI panel.** The shelf's label: grey, lit top and left, shaded right and
  foot, in a black rim, with a slot sunk into it.
- **Sign.** A night slab whose bar is in the member's wood, hung on iron
  chains. Every entry on a wall and on Taflan is one.
- **Shadows** are hard and straight down: `--lift-1` 2 px, `--lift-2` 6 px,
  `--lift-3` 14 px. There is no blur, and corners are square.

## Controls

- **Buttons** are drawn as the game draws its own: a face, a 2 px lit edge
  top-left, a shaded foot, and a dark rim. Pressed, the bevel inverts. On
  hover the rim turns to lantern light and the words to the game's hover
  yellow. The main action is the same button in the lamp, with ink words. A
  button that is not ready is grey stone.
- **Slots** (the hotbar, the admin's tabs) frame the one in hand in a 3 px
  lamp inset.
- **Focus** is a solid ring in `--focus`: lamp on the night, ink on paper.
- **Touch targets** are at least `--tap` (44 px).

## States

- **Loading** keeps the place of what is coming, so nothing shifts.
- **Empty** says what to do next, never "no data".
- **Errors** say what happened and the way on: the game's death screen for a
  missing page (*Þú dóst!*), *Ljósið slokknaði* for one that broke,
  *Tengingin rofnaði* for one that cannot be reached.
- **New** things are blossom; who is in is grass.

## Motion

There is one orchestrated moment: the sunset. As the page is scrolled over the
first 120svh (`--evening`, a scroll timeline with a script fallback), the sun
goes down behind the far ridge in whole-pixel steps, and the gold leaves the
air. The night is laid over each ridge, and the ridges settle, the far one
most. Everything else moves only to answer a hand. Under
`prefers-reduced-motion` nothing moves; only the light changes.

## Link cards and icons

The link cards are drawn in the same palette and faces, from static woff cuts
(Satori reads neither woff2 nor variable fonts). The site's card is the title
screen: the sunset, the same ridges (`RIDGES` in `Mesas.tsx`), the banded
name with its windows lit while somebody is in, and the address and tonight's
lantern. A member's card is their wanted poster. The icon is the mark: a
block J standing in a slice of the clays.

The letters (`/api/mail-art`, `email-design.ts`) keep their own look, for the
constraints of mail clients.

## Where things are

- `src/app/tokens.css`: every value, the textures and the strata.
- `src/app/badlands.css`: the home page, the hotbar, the rooms, the footer and
  the shared parts. `board.css` covers the crew's room, the shelf and the roll
  call, `wall.css` the walls, `taflan.css` the board, and `admin/admin.css`
  the panel.
- `src/components/badlands/Hero.tsx`, `Logotype.tsx`, `Mesas.tsx`,
  `StatusLantern.tsx`: the title screen. `NightSky.tsx` holds the places the
  secondary pages open on, and `Bits.tsx` the pixel drawings.
- `public/bluemap-jod/jod.css` and `jod.js`: the 3D map's skin, in the
  badlands palette.
