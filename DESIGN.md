# Design: JOÐcraft, "Í hendi"

**The idea.** The site is played in first person. The world is the page, the hotbar is the menu, and what you hold is where you are.
**Shows up in.** Layout: one screen that never scrolls, a real screenshot of a place the crew built, with the game's interface over it. Navigation: nine slots under the keys 1 to 9, the wheel, and a thumb. Components: windows open the way the game opens a chest, a book, a map. Motion: the hand drops and comes up with the next thing; the view leans and the hand comes after it. Words: the server's own, in the game's Icelandic.

It replaced "Last Light in the Badlands" in December 2026. What the crew make (posters, signs, notes) kept its paper and its wood; the plank bar, the lanterns, the mesas and the evening that ran with the scroll are gone.

## Tokens

`src/app/tokens.css` holds the site's; `.h` in `src/app/hendi.css` holds the interface's.

| Token | Value | Job |
|---|---|---|
| `--u` | 3 px, 2 px on a phone, 4 px from 1700 by 960 | One pixel of the game's interface: every border, bevel and gap |
| `--i` | 3 px, 4 px on a big screen | One pixel of the things in the slots |
| `--v` | the lesser of the screen's height and 124 % of its width | The height of the game's view: the hand and everything in it are measured by it |
| `--cx`, `--cy` | worked out from `--v` | The middle of that view, moved in and up where the hand would leave the screen or meet the hotbar |
| `--t`, `--s` | 24 and 16 px, 16 and 16 on a phone, 32 and 16 on a big screen | What the screen says, what a window says |

Colour: the world gives it. The interface is grey: `#c6c6ca` for a window (ink `#3a3a40`, 6.6:1), `#6d6d74` for a stone button (white, 5.1:1), black at 50 to 72 % under text that lies on the world. Yellow `#ffff55` is what the game says itself, green `#61c93f` is on, orange is the fire. The name runs `#ffefb8` to `#f27431` over brown `#5a3014`. Tooltips are the game's: `#17081f` with a purple rim.

Type: Joðletur alone, one file of 3 kB, on an 8 px grid. Sizes are multiples of 8 px and nothing else, or it goes soft. No bold, no italic. Text on the world carries a hard shadow of an eighth of its size, as the game's does.

Shape: no radius, no blur, no soft shadow. A raised edge is light above and left, dark below and right; a slot is the other way round.

Motion: steps, not curves, for anything the interface does. The hand 110 ms down, 160 up. The two hands raise the map in 260 ms. The flight 4.2 s. Under `prefers-reduced-motion` nothing moves by itself and the world is still dragged by a finger.

## Parts

**The hand.** Drawn by `scripts/hendi/teikna.py` with the game's own first person transforms and its 70 degree view, so the arm is 55 to 60 % as wide as the map it holds. A bare hand in a lopapeysa sleeve, ours and not one of the game's. The map and the wanted poster are held in the hand; anything that is an item floats in its place with no arm, as in the game. A held map faces you flat: it never tilts. The end of the arm is never on the screen.

**The map.** One picture, small in one hand and large in two, in the game's map colours, one block to a pixel. Markers are white, the place you stand in is red, the one nearest the pointer is yellow and larger. A place beyond the edge sits on the edge. In the town the markers stand closer than a finger is wide, so the map takes the tap and picks the nearest.

**The hotbar.** 182 by 22 of the interface's pixels, as the game's. Nine slots on a computer; on a phone the first four, a fifth that is whatever was last taken out, and three dots for the inventory. Yellow counts are news, white counts are stacks. It is on every page.

**The bars.** The server is a boss bar, green and as full as the crew who are in. The next night is an orange one under it.

**The windows.** Grey for lists, a book for Taflan, a chest for the packs, the open world for photos, the duel and the flight. The world is dimmed behind a window and the hotbar stays lit.

**The death screen.** The 404, a page that broke and no network are the game's own: the red veil, the score, two stone buttons.

Quiet: F3 lines say where you are. The chat prints what happened and goes after ten seconds. The splash is a fact, tilted 8 degrees. Snow falls in December. The day's Yule Lad stands on the hotbar.

## Layout and navigation

- **Front page, desktop.** The world, the name in the upper third, the map in the lower right, where you are in the upper left, chat lower left, hotbar in the middle of the foot. After the first journey the name steps aside for good and the world is the picture.
- **Front page, phone.** The bars and the name on top, chat under them (where the game's phone version prints it, clear of the thumbs), the map half the screen's width above the hotbar, the place and its two arrows beside the arm. The picture is twice the screen's width: drag to look.
- **Taflan, the walls, a wall.** They scroll. The same world, dimmed, the same hotbar, and the experience bar filling as you read. Paper and wood for what the crew made, stone for the site's own buttons.
- **Back** always leads out to the world, however many windows were looked in. Every window has a hash, every place an address.

## Speed

The first load is one picture of the world (about 37 kB on a phone), the arm (16 kB), the small map (12 kB), the font (3 kB) and 14 kB of styles. Every window is a file of its own, fetched when its slot is approached. Nothing heavy is imported by `Hendi.tsx`. `src/app/badlands.css` belongs to the board and the walls and must not reach the front page: the 404 is in every page's first load, so what it imports, every page pays for.

## Never

- A tilted or resized hand. Change the transforms in `scripts/hendi` and draw it again: a thin arm was the first thing he saw on a phone.
- A type size off the 8 px grid, bold, or a second typeface. It stops being pixels.
- A page scroll on the front page. The wheel is the hotbar's.
- A plain nav bar or a hamburger beside the hotbar. The hotbar is the idea.
- Text straight on the picture without its shadow or a dark strip under it.
- Rounded corners, glass, glow or gradients on the interface.
- A drawn or generated scene where a real screenshot exists. The world is theirs.
- The game's own textures, or Steve and Alex. Everything held is drawn for the site.
- How many friends there are. Write "vinahópurinn".

## Dómar

- 2026-12-06 | JOÐcraft | approved | the "Y-ásinn" mockup's direction, not its execution | authentic Minecraft, but blockier type, less tacky and more immersive
- 2026-12-06 | JOÐcraft | rejected | soft pixel type | it has to be real blocky letters
- 2026-12-23 | JOÐcraft | approved | idea 2 "Í hendi", first person with the hotbar as the menu | build this one first
- 2026-12-23 | JOÐcraft | approved | idea 1 "Sneiðin", a cutaway of the world | liked, may come later
- 2026-12-23 | JOÐcraft | rejected | a long thin arm on the phone | the hand must be accurate and the right size on desktop and phone
