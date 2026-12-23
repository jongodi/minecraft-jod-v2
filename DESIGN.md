# Design: JOÐcraft, "Sneiðin"

**The idea.** The site is a real piece of the world, cut out down to bedrock. The town stands on it, lit as the hour is, and the site's rooms are dug into its side.
**Shows up in.** Layout: one screen that never scrolls, the block in the middle of its sky. Navigation: you go to things, into the rock for a room, down to a roof for a place, through a portal for the 3D world. Components: rooms built of blocks, with what they are for on the back wall. Motion: one camera. Words: names on poles, and little else.

This is the second of the two directions he liked on 23 December 2026. The first, "Í hendi", is on `feat/i-hendi`.

## The block

It is his town, not a drawing of it. The top is the map's own top view, a block at a time. The walls are carved and coloured from the 80 stills of the 3D map in `public/map-flight`, which each know the camera they were taken with: a block the stills see sky through, or disagree on the colour of, is not there. That is why the lighthouse is red and white and the clock tower stands where it does. Drawn by `scripts/sneid/teikna.sh` in about fifteen minutes; it is a picture and does not change by itself when something is built.

What is guessed: walls no still ever saw (most that face south) take the nearest wall's colour, and the lit windows are placed by rule.

Two cuts: `breid`, 366 by 286 blocks, and `mjo`, 172 by 156, for a screen on its end. Three lights: day, sunset, night. Three widths of each, and tiles of ten pixels to a block for close up. `sneid.json` holds where everything lies in the picture, in blocks, and the page places names, players and doors by the same sums (`varpa` in `rum.ts`).

## Tokens

`src/app/tokens.css` holds the site's; `.sn` in `src/app/sneid.css` holds the front page's.

| Token | Value | Job |
|---|---|---|
| `--e` | the lesser of a 490th of the screen's width and a 402nd of its height | One block of the picture, in pixels. Everything on the block is placed in it, so it is right before any script runs |
| `--x`, `--y`, `--k` | set by the camera | How far the view has moved and how near it is |
| `--b` | 64 px, 48 on a phone | One block of a room: sixteen drawn pixels |

Colour: the world and the hour give it. What is said over the picture stands on a plate, `#1f2a44` with `#4a5d8c` above and `#111828` below (white, 14:1; soft text `#b9c6e6`, 8:1). Gold `#ffd76a` is what can be pressed inside a plate and what is new. Paper `#ecdfc0` with ink `#35281a` is what the crew wrote. Purple is the portal and the game's tooltip.

Type: Joðletur alone, on an 8 px grid. Sizes are multiples of 8 px and nothing else, or it goes soft. No bold, no italic. Text on the sky carries a hard shadow.

Shape: no radius, no blur, no soft shadow. Shade is laid a drawn pixel at a time, as the game shades a corner.

Motion: into a room 560 ms, the room open at 400; to a place 900 ms; home 700. Between rooms the next slides in from where it lies in the block. The fire has three frames. Under `prefers-reduced-motion` every journey is a cut.

## Parts

**The rooms.** Six in the south face, in the order they lie: Taflan, Eftirlýst, Spilakvöld, over Á hillunni, Myndir, Einvígi. The upper row lies under the grass, the lower in the deep rock. Each has its own walls (oak, stone brick, bare cave, spruce, pale stone, red brick), a sign on two chains, lanterns, and a floor. A room is as deep as it needs to be and scrolls by itself.

**The gold.** JOÐ in the west face is the logo. The yellow splash is cut into the rock under it, along the face, where the screen is wide enough.

**The portal.** Under the gold, the way into the live 3D map, which begins with the flight down.

**The names.** Each stands over the roofs round its place and is raised until it is clear of the others; one that never is waits until the view is near.

**The strip of ground.** Underground and on every other page the way about is a strip of the ground itself: grass on top, the ladder up, the six rooms.

**The hour.** The slider is a whole day, and starts at what the clock in Reykjavík says.

**The death screen.** Whoever falls out of the world sees the block from the void, through the red veil.

## Layout and navigation

- **Front page, desktop.** Title and address upper left, chat under them, the server upper right, the hour lower left, the six doors lower right with the newest thing in each.
- **Front page, phone.** The same, stacked: title, address, server, the narrow block, the doors in the order the rooms lie, the hour. Chat is opened from Meira.
- **Taflan, the walls, a wall.** They scroll down through the rock.
- **Back** always leads up to the world, however many rooms were looked in. Every room has a hash, every place an address.

## Speed

A phone's first load is about 300 kB in all: one picture of the block (38 to 119 kB by its screen), 183 kB of script, 12 kB of styles and the font. The other two lights are fetched when the hour is touched, tiles when the view is near, a room when its door is approached. Nothing heavy is imported by `Sneid.tsx`. `src/app/badlands.css` belongs to the board and the walls and must not reach the front page.

## Never

- A generic isometric island. If it is not his town, it does not go on the page.
- Moving a room in the plan files without drawing the block again: the doors are placed by `sneid.json`, which comes out of the same run.
- A type size off the 8 px grid, bold, or a second typeface. It stops being pixels.
- A page scroll on the front page. The wheel is the camera's.
- Text straight on the block. It goes on a plate.
- Rounded corners, glass, glow or gradients on the interface.
- The game's own textures. Every block in the rooms is drawn by `scripts/sneid/flisar.py`.
- How many friends there are. Write "vinahópurinn".

## Dómar

- 2026-12-06 | JOÐcraft | approved | the "Y-ásinn" mockup's direction, not its execution | authentic Minecraft, but blockier type, less tacky and more immersive
- 2026-12-06 | JOÐcraft | rejected | soft pixel type | it has to be real blocky letters
- 2026-12-23 | JOÐcraft | approved | idea 2 "Í hendi", first person with the hotbar as the menu | build this one first
- 2026-12-23 | JOÐcraft | approved | idea 1 "Sneiðin", a cutaway of the world | liked, may come later
- 2026-12-23 | JOÐcraft | asked for | idea 1 built in full on a branch of its own, after idea 2 | both are to be seen side by side; no verdict yet
- 2026-12-23 | JOÐcraft | rejected | a long thin arm on the phone | the hand must be accurate and the right size on desktop and phone
