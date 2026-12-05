# JOÐ: Above the clouds

The design of play.jodcraft.world as it stands. It replaced *Last Light in the
Badlands* (kept in `docs/design-badlands.md`). The structure, the rooms, the
doors, the flight down into the world, the walls and every behaviour that
document describes still hold; what changed is the look: the palette, the type,
the surfaces and the dividers. Where the two disagree about how something
looks, this document wins. The values themselves live in `src/app/tokens.css`;
components use names only.

## Concept

The page opens in the afternoon over the cloud layer, as the game does when you
fly up out of the world: the game's own blue sky, its flat white clouds, and
the name JOÐ standing on them with its windows lit. Scrolling sinks through the
clouds into the night under them, where the town is lit and everything one does
on the site happens: the world, the board, the walls, the rooms and the fire.

The world is the subject, so the palette and the shapes are taken from it, as
the screenshots show it: the overworld sky, the flat clouds, the night, the
lamp light in the town's windows, the cherry groves, the grass.

## Four rules

1. **Sky above, night below.** The arrival is daylight over the cloud layer.
   Everything one does is in the night under it. Secondary pages (`/crew`,
   `/taflan`, a wall, 404, offline, the admin's login) open in the night sky
   with the clouds' underside as their first edge (`NightSky.tsx`).
2. **The cloud bank is the one divider.** No rules, strata or bands between
   sections. The bank (`Clouds.tsx`) is drawn as the game draws a cloud from
   the side: a white top face stepped along its rim, a shaded side, an
   underside over the night.
3. **Lamp light marks what can be pressed, on the night; on the sky and on a
   cloud, ink does.** Nothing else is amber on the night. Words that are only
   words are never lamp-coloured.
4. **Our words are set in type; only the game's own voice is set in pixels.**
   The game's chat, its F3 lines, coordinates, counts on a slot, the splash,
   an advancement's toast and the numbers on a wanted poster are in the pixel
   face. Everything we write is in the grotesk.

## Palette

| Token | Hex | Role |
|---|---|---|
| `--sky-high` / `--sky` / `--sky-low` / `--sky-haze` | #5E8BEE / #7EA6FF / #A9C4FF / #D3E2FF | The overworld sky, deeper overhead, hazed toward the horizon |
| `--cloud` / `--cloud-side` / `--cloud-under` | #FFFFFF / #DCE5F8 / #B9C6E6 | A cloud's top face, side and underside; also the paper of a poster or a slip |
| `--ink` / `--ink-soft` / `--ink-faint` | #0F1430 / #3B4570 / #5C6890 | Words on the sky and on a cloud (18:1, 9.7:1, 5.5:1 on a cloud) |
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
| JOD Grotesk Wide | 850, expanded, tracked `-0.035em` (`-0.055em` for the hero) | The name, page titles, a member's name, a poster's masthead |
| JOD Grotesk | 400 to 700 | Everything else we write. Labels are 650 in sentence case; there are no tracked capitals |
| Pixelify Sans | 400, 600 | Only the game's voice (rule 4), never below 16 px (`--fs-game`), where its strokes break up |

Scale (`--fs-*`): 13, 15, 17 (the body), 21, 24 to 28, 32 to 50, 42 to 88, and
the hero's `clamp(5.5rem, min(25vw, 40svh), 30rem)` (to 28rem on a wide
screen). Body text runs at `--lh-text` 1.55 and no wider than about 70
characters. The name on a wanted poster is set as large as its column takes it
whole, from per-letter widths of the wide cut measured in Chromium
(`src/lib/name-width.ts`).

Capitals stay only where the genre has them: the masthead of a wanted poster
(EFTIRLÝST) and a stamp pressed onto paper.

## Surfaces

- **Cloud slab.** White with its shaded side as an inset at the foot
  (`inset 0 -4px 0 var(--cloud-side)`) and a hard shadow straight down. Paper:
  a wanted poster, the status card in the hero, a postcard, a slip.
- **Night slab.** `--night-2` lit along its top edge (`inset 0 4px 0
  var(--night-4)`), with a hard shadow. A panel, a room, the admin's panels.
- **Sign.** A night slab whose top edge and hanging bar are in the member's
  wood, hung on iron chains. Every entry on a wall and on Taflan.
- **Shadows** are hard and straight down, as the game lights a block:
  `--lift-1` 2 px, `--lift-2` 6 px, `--lift-3` 14 px. No soft or coloured
  shadows, no blur.
- **Corners** are square everywhere.

## Controls

- **Buttons** are square, 2 px lamp outline on the night (ink on the sky or a
  cloud), and fill on hover. A solid button stands on a 4 px lip
  (`--bevel`), which it loses when pressed (`--bevel-in`). A button that is
  not ready yet is a flat stone (`--night-3`, `--text-faint`), not a dimmed
  lamp.
- **Doors and tabs** (the bar, Taflan's filters, the admin's tabs) are lit
  along their foot when in hand, in lamp on the night and in ink on the sky.
- **Fields** written on a sign (the wall's composer, an answer) are a line
  on the night, as one writes on a sign; a form field elsewhere (`.b-input`)
  is a cloud with an ink line; in the admin panel a field is `--pitch` with a
  hairline. Focus turns the line ink or lamp and adds the ring.
- **Focus** is a solid ring in `--focus`: lamp on the night, ink on the sky
  and on a cloud. Every control has one; where a control is a drawing (the
  fire in the footer) the ring goes on the sign it carries.
- **Touch targets** are at least `--tap` (44 px) wherever there is a thumb.

## States

- **Loading** keeps the place of what is coming, so nothing shifts when it
  lands: the world opens as its still until the 3D viewer is ready, and the
  bar's server lantern stands dark with an ellipsis until the server answers.
- **Empty** says what to do next, in the site's voice, never "no data".
- **Errors** say what happened and the way on: the game's death screen for a
  page that is missing (*Þú dóst!*), *Ljósið slokknaði* for one that broke,
  *Tengingin rofnaði* for one that cannot be reached; a redstone edge on a
  notice.
- **Not ready** is a flat stone (see buttons), never a faded lamp.
- **New** things since the last visit are blossom.

## Motion

One orchestrated moment: the descent. In the hero, scroll is the evening: the
sky darkens, the clouds turn from day to night and the name's windows light,
all from one scroll timeline (`animation-timeline: scroll(root)`, with a
script fallback that sets `--evening`). Everything else moves only to answer
a hand: a door opens a room, a press sinks onto its lip, a toast arrives.

Durations are 60, 120, 240, 480 and 960 ms (`--dur-0` to `--dur-4`). The
only loops are the game's own small life: a lantern's flicker, the campfire's
frames and smoke, the town's beacon, the splash's swell and the phantoms
overhead; the footer's stop while it is out of sight. Under
`prefers-reduced-motion` nothing loops and nothing drifts: the descent is left
as a change of colour tied to the reader's own scrolling, with no movement.

## Link cards and icons

The link cards (`opengraph-image.tsx` files, `/kvold/card`) are drawn in the
same palette and faces, from static woff cuts of the grotesk in
`src/app/fonts` (Satori reads neither woff2 nor variable fonts). The site's
card is the hero: JOÐ on the sky over the cloud bank. A member's card is their
wanted poster, a sign is its slab, a place is its postcard. The app icon is the
mark: a square of the sky, a slab of cloud across its foot, the pixel J in ink.

The pictures and styling in the letters (`/api/mail-art`, `email-design.ts`)
still use the earlier look; they are a separate medium with their own
constraints in mail clients.

## Where things are

- `src/app/tokens.css`: every value.
- `src/app/badlands.css`: the home page, the bar, the footer and the shared
  parts, built from the hero down; `board.css` the crew's room and roll call,
  `wall.css` the walls, `taflan.css` the board, `admin/admin.css` the panel.
- `src/components/badlands/Clouds.tsx`, `NightSky.tsx`, `Bits.tsx`: the
  cloud bank, the night sky of the secondary pages, the pixel drawings.
- `public/bluemap-jod/jod.css` and `jod.js`: the 3D map's skin in the same
  palette and faces.
