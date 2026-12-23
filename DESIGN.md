# Design: JOÐcraft, "Sneiðin"

**The idea.** The site is a real piece of the world, cut out down to bedrock. The town stands on it, lit as the hour is, and the site's rooms are dug into its side. Whatever belongs to the world is built in the world, the title too.
**Shows up in.** Layout: one screen that never scrolls, the block as large as the screen allows, in a sky of one flat colour. Title: *Heimur JOÐ síðan sumarið 2024*, built across the west face with JOÐ in gold blocks. Navigation: you go to things, in through a door for a room, down to a building for a place, through a portal for the 3D world. Components: the game's own and no others. Motion: one camera.

This is the second of the two directions he liked on 23 December 2026. The first, "Í hendi", is on `feat/i-hendi`.

## The block

It is his town, not a drawing of it, as it stood when the map was last copied, 4 October 2026. The top is the map's own top view, a block at a time. The walls are carved and coloured from the 80 stills of the 3D map in `public/map-flight`, which each know the camera they were taken with: a block the stills see sky through, or disagree on the colour of, is not there. That is why the lighthouse is red and white and the clock tower stands where it does. Drawn by `scripts/sneid/teikna.sh` in about twenty five minutes; it is a picture and does not change by itself when something is built.

**What it is made of.** The map gives each block's own average colour, which is as good as its name: `#7b5d39` is spruce planks, `#63b799` old copper, `#ffab51` a shroomlight. `efni.py` sorts every block by it into one of thirty materials, and each has a picture of its own, sixteen by sixteen, drawn by `aferd.py`. Grass has dirt under it, leaves have holes and stand on trunks, petals lie flat in the grass, and a lamp post is as thin as a lamp post. Sixteen pixels to a block when it is drawn, so a brick is a brick close up.

What is guessed: a wall is what the stills saw of it, in small pictures taken at night, given back the light BlueMap takes from a side and snapped to real blocks. A landmark must be right, so theirs were read off the 3D map by eye and written down in `scripts/sneid/hus.txt`: the lighthouse is red and white and its stripes climb the way they do there, the clock tower is rose with its clock. Look at the 3D map before believing the block. Walls no still ever saw (most that face south) take after the nearest one, the lit windows are placed by rule, and a trunk stands where a crown is highest.

The words are part of it. The title and the rooms' names are set in Joðletur by `stafir.py` and built into the rock by `sneid.c`, a block or three to each drawn pixel, with the game's own text shadow cut behind them. They catch the sun, light up at night, and are read by nobody but the eye: the page's `h1` and the doors' labels say the same to a screen reader. No ore is left beside a word, where a speck of it reads as a full stop.

Two cuts: `breid`, 366 by 286 blocks, and `mjo`, 172 by 156, for a screen on its end. Three lights: day, sunset, night. Seven widths of the wide one and five of the narrow, close enough together that a plain screen gets a picture of its own size and not a stretched one, given back the edge that making them smaller takes. Tiles of sixteen pixels to a block come as soon as the view is nearer than that picture is sharp. `sneid.json` holds where everything lies in the picture, in blocks, and the page places names, players and doors by the same sums (`varpa` in `rum.ts`).

## Tokens

`src/app/tokens.css` holds the site's; `.sn` in `src/app/sneid.css` holds the front page's.

| Token | Value | Job |
|---|---|---|
| `--e` | the lesser of a 484th of the screen's width and a 388th of its height | One block of the picture, in pixels. Everything on the block is placed in it, so it is right before any script runs |
| `--x`, `--y`, `--k` | set by the camera | How far the view has moved and how near it is |
| `--p` | 4 px, 3 on a phone | One drawn pixel of a room's wall |
| `--blek` | `#0b1428`, white in the dark | The ink on the sky |
| `--lina` | `rgb(18 18 24 / 0.68)` | The strip under a line of words when there is a picture behind it |

**Colour.** The sky is one flat colour and the hour gives it (`himinn` in `rum.ts`): `#96c4e8` by day, `#ec9668` at sunset by way of pale gold, `#10122c` at night by way of violet. The ink turns from dark to white where the sky does, and a test holds it above 4:1 all day. Gold is JOÐ and nothing else. Yellow `#ffff55` is the game's own, for where you are and what you point at. Paper `#ecdfc0` with ink `#35281a` is what the crew wrote.

**Type.** Joðletur alone, on an 8 px grid. Sizes are multiples of 8 px and nothing else, or it goes soft. No bold, no italic. A room's name is 64 px, and a number people play for is 32 to 64.

**Shape.** No radius, no blur, no soft shadow. Shade is laid a drawn pixel at a time, and light falls off a block at a time, as the game counts it.

**Motion.** Into a room 560 ms, the room open at 400; to a place 900 ms; home 700. Between rooms the next slides in from where it lies in the block. The fire has three frames. The clouds drift west. Under `prefers-reduced-motion` every journey is a cut.

## Parts

The parts are the game's own, each used for what the game uses it for. A thing that has none is plain words.

| Part | In the game | Here |
|---|---|---|
| Stone button | Every menu | The only button there is |
| Portal | A portal | The way to the 3D map; it swirls until there is somewhere to fly |
| Tooltip, dark purple | Over an item | By the pointer over a door, with what is new inside; beside the chest |
| Lines on dark strips | F3 | A place: its name, who built it, XYZ |
| Darkened world and a column of buttons | The pause menu | Meira, with the yellow splash under the name |
| Chest window, nine to a row | A chest | The datapacks |
| Chat lines | Chat | What happened since last time |

**The doors.** Six in the south face, each with its name over it. The name is part of the door. On a phone the rooms are too small to carry names, so they stand under the block as a list of words, in the same two columns as the rooms.

**The names of places.** With a mouse the town is left in peace: a name comes up over the building the pointer is on. Close up, and on a touch screen, they are all there. A building can be pressed itself.

**The rooms.** Stood in, not looked at: the room's own wall fills the screen, under a beam and over a floor. No two are laid out alike. Taflan: notes on oak, the newest large. Eftirlýst: posters that are mostly a face, in one ink, and a number. Spilakvöld: the cave and its fire. Á hillunni: the chest. Myndir: a gallery wall with one large picture. Einvígi: the range. The target hangs somewhere new each time and has to be hit; the arrow stays in the wall where it struck, so a miss is seen for what it was.

**The flight.** A film, sixty frames a second, from high over the land to the very view the 3D map opens on. It is under way as the portal lets go and slows down to a stand. The film's last picture, the still under it and the map's first view are the same view, so the hand-over is a change of nothing. Nothing that loads may be seen loading, and nothing that moves may be drawn by the page's own thread.

**The clouds.** Twelve blocks to a square and four thick, at the block's own scale and moving with it.

**The hour.** A line from midnight to midnight with the sun on it, or the moon. It starts at what the clock in Reykjavík says.

**The death screen.** Whoever falls out of the world sees the block from the void, through the red veil.

## Layout and navigation

- **Front page, desktop.** Four things in the corners and nothing more: chat, who is in and Meira, the address, the hour.
- **Front page, phone.** Who is in and Meira, the narrow block, the address, the six rooms, the hour. Chat is opened from Meira.
- **Close up.** The same words, each on its strip, and a way back out.
- **Taflan, the walls, a wall.** They scroll down through the rock. The roll call hangs the same posters as the room.
- **Back** always leads up to the world, however many rooms were looked in. Every room has a hash, every place an address.

## Speed

A phone's first load is about 330 kB in all: one picture of the block (43 to 171 kB by its screen and the hour), 185 kB of script, 12 kB of styles and the font. The other two lights are fetched when the hour is touched, tiles when the view is near, a room when its door is approached, the film of the flight (3.4 MB, 2.5 on a phone) when the portal is. Nothing heavy is imported by `Sneid.tsx`. `src/app/badlands.css` belongs to the board and the walls and must not reach the front page.

## Never

- A generic isometric island. If it is not his town, it does not go on the page.
- A panel, a card or a pill for what the interface says. If words need something behind them, it is a strip as long as the line.
- The same thing twice: a door on the block needs no card beside it, and the title no second title.
- A second kind of button.
- A gradient sky, a glow, rounded corners or glass.
- A frame inside a frame. A room is its wall.
- Moving a room or a word in the plan files without drawing the block again: the doors are placed by `sneid.json`, which comes out of the same run.
- A type size off the 8 px grid, bold, or a second typeface. It stops being pixels.
- A page scroll on the front page. The wheel is the camera's.
- The game's own textures. Every block in the rooms is drawn by `scripts/sneid/flisar.py`, and every one on the big block by `scripts/sneid/aferd.py`.
- A block of one flat colour, or a tree, a flower or a post that is a cube.
- A flight made of stills on a canvas. It waits for the page, and shows it.
- How many friends there are. Write "vinahópurinn".

## Dómar

- 2026-12-06 | JOÐcraft | approved | the "Y-ásinn" mockup's direction, not its execution | authentic Minecraft, but blockier type, less tacky and more immersive
- 2026-12-06 | JOÐcraft | rejected | soft pixel type | it has to be real blocky letters
- 2026-12-23 | JOÐcraft | approved | idea 2 "Í hendi", first person with the hotbar as the menu | build this one first
- 2026-12-23 | JOÐcraft | approved | idea 1 "Sneiðin", a cutaway of the world | liked, may come later
- 2026-12-23 | JOÐcraft | asked for | idea 1 built in full on a branch of its own, after idea 2 | both are to be seen side by side; no verdict yet
- 2026-12-23 | JOÐcraft | rejected | a long thin arm on the phone | the hand must be accurate and the right size on desktop and phone
- 2026-12-23 | JOÐcraft | rejected | the first dress of "Sneiðin": navy panels in every corner, a grid of six cards, name pills on poles, a gradient sky, rooms framed inside frames | "like ai-made or ai slop"; it could have been any game's site
- 2026-12-23 | JOÐcraft | asked for | the title is "Heimur JOÐ síðan sumarið 2024" | his own words; they replace "Heimur vinahópsins síðan sumarið 2024"
- 2026-12-23 | JOÐcraft | rejected | the block's texture: flat blocks in smudged colours, soft on a plain screen | "looks low quality"; it looked better in screenshots taken at twice the sharpness than on his own screen
- 2026-12-23 | JOÐcraft | rejected | the fly-in as a cross-fade of stills | "it stutters and is almost like a slideshow"; it has to be smooth all the way down to the landing
- 2026-12-23 | JOÐcraft | asked for | Einvígi: the target has to be hit, a shot beside it is a miss | a duel is about aim, not only about being quick
