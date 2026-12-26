# Design: JOÐcraft, "Sneiðin"

**The idea.** The site is a real piece of the world, cut out down to bedrock. The town stands on it, lit as the hour is, and the site's rooms are dug into its side. Whatever belongs to the world is built in the world, the title too.
**Shows up in.** Layout: one screen that never scrolls, the block as large as the screen allows, hanging over a sea of clouds. Title: *Heimur JOÐ síðan sumarið 2024*, built across the west face, with JOÐ cut into the rock and full of lava. Navigation: you go to things, in through a door for a room, down to a building for a place, through a portal for the 3D world. Components: the game's own and no others. Motion: one camera.

This is the second of the two directions he liked on 23 December 2026. The first, "Í hendi", is on `feat/i-hendi`.

## The block

It is his town, not a drawing of it, as it stood when the map was last copied, 4 October 2026. Every block, stair, lantern, awning and animal has the shape and the picture it has on the 3D map: the geometry and the textures are read out of the map's own tiles (`lesa.py`, `bua.py`), six million faces of them, so there is nothing in it to guess at. What is ours is the light. `ljos.c` is a small path tracer: a sun with a width, a sky that lights, light that bounces off the grass on to the walls, water one sees down into, leaves the sun comes through, and lanterns that light what is round them at night. It is the map, photographed well. Drawn by `scripts/sneid/teikna.sh` in about an hour and a half; it is a picture and does not change by itself when something is built.

It is seen by a camera and not by a drawing board. `myndavel.py` holds a long lens that looks a little down on the near corner, so what is near is larger, lines run together and the far shore stands in haze. Bright things are let go white the way film lets them (AgX), and what shines has light round it, from the lens and the air (`ljomi.py`). The sun stands low, so houses throw long shadows and the rock shows how it is broken.

The cut is built round it (`berg.py`): grass and earth as deep as they are, stone with its veins, deepslate, bedrock, and the lake seen from the side. And it is broken out of the world, not sawn (`idur.py`): the faces lie in ledges, the corners are worn, the foot is ragged lumps of bedrock. There are caves in it, a green one with glow berries, one of dripstone and the portal's own, and a ladder shaft between the rooms. No ore is left beside a word, where a speck of it reads as a full stop.

**The lava.** JOÐ is not laid on the rock, it is cut three blocks into it, and what shows is what was under. The rock round it has gone to blackstone, basalt and magma. It has run over, down to a sea of lava at the world's foot, and from there over the edge. It lights the rock beside it at every hour and the clouds under it at night. The colour and the pattern are the game's own from 2009, when lava was worked out and not painted. On the page it moves by the same sums (`src/effects/hraun.ts`), on a small canvas laid on the face as the camera sees it and shown only where the picture has lava.

The words are part of it. The title is set in Joðletur by `stafir.py` and built into the rock by `kubbur.py`, of white quartz, three blocks to each drawn pixel. The rooms' names are on boards of spruce that hang on chains over them, with a lantern at each end. They light up a little at night, and are read by nobody but the eye: the page's `h1` and the doors' labels say the same to a screen reader.

Two cuts: `breid`, 366 by 286 blocks, and `mjo`, 172 by 156, for a screen on its end. Three lights: day, sunset, night. Seven widths of the wide one and six of the narrow, close enough together that a plain screen gets a picture of its own size and not a stretched one, given back the edge that making them smaller takes. Tiles of sixteen pixels to a block come as soon as the view is nearer than that picture is sharp. `sneid.json` holds where the camera stood and where every door's four corners lie, and the page places names, players and doors by the same sums (`varpa` in `rum.ts`).

**Under it.** The clouds are the game's, squares of twelve blocks, but with the thickness of real ones: heaps on a flat foot, with smaller heaps on their shoulders, six blocks to a step (`himinn.py`). They are drawn by a renderer of their own (`himinn.c`), because a cloud is not a lid that light falls on. It is mist, and light goes into it: an edge is thin and bright, a foot is dark, a cloud lays its shadow on the next and the block lays its own on them all. They lie in three layers, one near under the block, one far below it, one farther still, and between them is air that turns them blue, so the blue has a depth and is not a colour. The same camera saw them as the block. The sun stands a little more to the side than on the town, or everything would be lit from the front and flat. At night the lava under the block lights the clouds that are nearest to it. On a phone the horizon is in the picture, and the stars over it are the square ones.

**How the sky is served.** It is cut to the shape of the screen, five pieces in all (`SKURDIR` in `himinn.py`, `Himinn.tsx`, and the `--h` numbers in `sneid.css`; a test holds the three together), each in enough widths that no screen draws it larger than it is. It lies on a layer of its own behind the block. As the block comes nearer the sky follows an eighth as fast (`himinnAf` in `src/effects/svif.ts`), as something far behind does, so there is air between them and the sky is still sharp close up.

## Tokens

`src/app/tokens.css` holds the site's; `.sn` in `src/app/sneid.css` holds the front page's.

| Token | Value | Job |
|---|---|---|
| `--e` | the lesser of a 484th of the screen's width and a 388th of its height | One unit of the picture, in pixels: a block in the middle of it is one. Everything on the block is placed in it, so it is right before any script runs |
| `--x`, `--y`, `--k` | set by the camera | How far the view has moved and how near it is |
| `--k` in a room | the room's height over 10.5, over 13 where it is tall | One block of the room's wall. Whatever hangs there is measured in it |
| `--skuggi` | three shadows, near, middle and far | What the lanterns lay under paper on a wall |
| `--brun` | a black edge two pixels wide, all the way round | Large words on the sky and the names over the roofs. White at every hour: there are both white clouds and deep blue behind them |
| `--hx`, `--hy`, `--hw`, `--hh` | by the shape of the screen | Where the sky's picture lies about the block's middle, and its size |
| `--lina` | `rgb(18 18 24 / 0.68)` | The strip under a line of small words when there is a picture behind it, the sky too: an edge would clog letters of 16 px |

**Colour.** The sky is a picture and the hour gives it: deep blue under white clouds, violet under peach ones, the dark blue of the night with the lava's gold on it. `himinn` in `rum.ts` knows what each comes to, for what is behind before the picture has come. Lava is JOÐ and nothing else; nothing on the screen's own parts is orange. Yellow `#ffff55` is the game's own, for where you are and what you point at. Paper `#ecdfc0` with ink `#35281a` is what the crew wrote.

**Type.** Joðletur alone, on an 8 px grid. A letter that reads as another is drawn again, from its pixels (`scripts/letur.py`), as the ð and the j were. Sizes are multiples of 8 px and nothing else, or it goes soft. No bold, no italic. A room's name is 64 px, and a number people play for is 32 to 64.

**Shape.** No radius. The world is lit as a thing is lit, so what hangs in it throws a soft shadow. What belongs to the screen (the buttons, the strips of words, the tooltip, the chest window) is the game's own and stays hard, a drawn pixel at a time.

**Motion.** Into a room 560 ms, the room open at 400; to a place 900 ms; home 700. Between rooms the next slides in from where it lies in the block. The fire burns in four of the game's own frames, drawn in the light of the room. The lava takes a step twelve times a second, slowly, as that much of it would, and stands still when it is not seen. Through the portal 1.05 s to the swirl, a third of a second in it at the least, 0.8 s out of it on to the grass; back 0.4 and 0.95. Under `prefers-reduced-motion` every journey is a cut, and the portal one short fade.

## Parts

The parts are the game's own, each used for what the game uses it for. A thing that has none is plain words.

| Part | In the game | Here |
|---|---|---|
| Stone button | Every menu | The only button there is |
| Portal | A portal | The way to the 3D map, and back; it swirls until the other side is there |
| Tooltip, dark purple | Over an item | By the pointer over a door, with what is new inside; beside the chest |
| Lines on dark strips | F3 | A place: its name, who built it, XYZ |
| Darkened world and a column of buttons | The pause menu | Meira, with the yellow splash under the name |
| Chest window, nine to a row | A chest | The datapacks |
| The grey window, without the slots | A cartography table, an anvil | The panel: whatever is worked on |
| A server's line, with its bars | The list of servers | The panel: how the server is doing |
| The row of slots, one in a white frame | What is in the hand | The panel: the ground the map is painted with |
| The black box with a tick | A choice in a menu | On or off, in the panel |
| Chat lines | Chat | What happened since last time |

**The doors.** Six in the south face, each with its name over it. The name is part of the door. On a phone the rooms are too small to carry names, so they stand under the block as a list of words, in the same two columns as the rooms.

**The names of places.** With a mouse the town is left in peace: a name comes up over the building the pointer is on. Close up, and on a touch screen, they are all there. A building can be pressed itself.

**The rooms.** Stood in, not looked at. The six in the rock are built of real blocks (`herbergi.py`), and going into one is going into a real room (`opin.py`): one looks in under a beam that bears its name, at a wall, over a floor with what belongs there. The picture is laid down twice, behind what hangs on the wall and, cut to what stands before the wall, in front of it. So the visitor goes down along the wall while the room stands still, a poster goes in behind the barrel and comes out from under the beam. As a room is come into, nothing on its wall is cut in the middle of a word: what would be is hung lower (`hengja.ts`), so either all of a paper is read or only its top is seen. No two are laid out alike. Taflan is the one that is not stood in: its door leads to its own page, and there is only one board. Harðhausar: the crew's own heads on plaques, as the game hangs a head on a wall, one for every record, built out of their skins and lit from the side. First and largest is whoever holds the most of them, Harðasti hausinn á JOÐ, with every record they hold on the board. Beside each, half behind the plaque, a board of spruce with the number large, the name and what they are called for it. A board is as tall as its words and nothing on it is placed over anything else. The room has a smithy at its end, where the next plaque is made. Spilakvöld: the cave and its fire, and round it whoever is coming to the next night, or is in the game now, in their own skins with their names over them. Á hillunni: a storeroom full of chests, and one of them open, with an item in it for every datapack, drawn like the game's. Myndir: a gallery, its pictures in frames of dark oak with a gilt edge, one of them large. Taka mið: the range. The target hangs somewhere new each time and has to be hit; the arrow stays in the wall where it struck, so a miss is seen for what it was.

**The panel.** `/admin` is worked at in the rooms, each part in the one it looks after (`src/components/admin/Klefi.tsx`): the packs in the store, the pictures in the gallery, in the frames they hang in, the crew under their own heads on plaques, the letters at the writing desk in the board's room. Two rooms are the panel's own: the hall of machines the server is run from, command blocks, lamps and levers with redstone between them, and the map room, with the town itself in frames on its walls. The beam bears the name and the strip of bedrock leads between them, as on the site. What is worked on lies over the room in the game's grey window, so nothing on the floor stands before it, and goes up behind the beam. What a thing lies on decides the colour of its words: window, black field, spruce or paper (`admin.css`). A dialog is paper. No button is red: what cannot be undone asks first.

**Through the portal.** The visitor hangs over the town already, so there is nowhere to fly: the 3D map is what is on the other side of a door. The page walks up to the portal in the block's west face as it walks up to a room, the swirl in the frame is all there is, and it opens on the harbour in the hollow mountain, with the visitor a few steps in front of the big portal there (-7049 69 -8962), looking out over the water to the village. He stands on the ground: a roof far overhead is not climbed onto, and the height he came in at is let go over the first steps. It is the same hour on both sides: the map's own tiles are lit by the block's sun, sky, lamps and tone (`public/bluemap-jod/ljos.js`), under the game's square clouds, so nothing changes but the place. What loads, loads behind the swirl, and the swirl never stands still. The whole journey is reckoned beforehand and handed to the browser as one run (`src/effects/gegnum.ts`), and the swirl is drawn in a thread of its own (`src/effects/ida.ts`): nothing that moves here may wait for the page. The way out is the same way back. Out there the map loads what is ahead of the eye first and moves its detailed tiles with the look, and where the names of several places fall together the nearest is written and the others step back until there is room. The viewer's tools are stone, its names are written as on the front page, and nothing frames or darkens the view (`public/bluemap-jod/jod.css`).

**The Yule Lad.** Built of wool, eleven blocks tall, with a lantern (`jolasveinn.py`), and lit as the hour is. By the lighthouse, by the fire or on the front corner, by the day.

**The hour.** A line from midnight to midnight with the sun on it, or the moon. It is the only sun on the page: the camera looks down, and the light tells where the real one stands. It starts at what the clock in Reykjavík says.

**The death screen.** Whoever falls out of the world sees the block from the void, through the red veil.

## Layout and navigation

- **Front page, desktop.** Four things in the corners and nothing more: chat, who is in and Meira, the address, the hour.
- **Front page, phone.** Who is in and Meira, the narrow block, the address, the six rooms, the hour. Chat is opened from Meira.
- **Close up.** The same words, each on its strip, and a way back out.
- **Taflan, the walls, a wall.** One has gone down over the edge: the town stands on the horizon in the light of the hour, grass on the edge before it, and the page scrolls down through the soil into the rock. The words over the town are white with a black edge, so they read on a roof as on the sky. On a member's own wall the plaque is nailed over the top of a sheet of hide, which carries what they wrote and their numbers.
- **Back** always leads up to the world, however many rooms were looked in. Every room has a hash, every place an address (`/stadur/<id>`), and a night's address opens the night. One entry in the history for a visit underground and one for a look at the places (`skref` in `rum.ts`).

## What things are made of

Beside the block and the rooms, everything that hangs is drawn by the same renderer (`efnid.py`, `munir.py`) and used for one thing only. Anything else on these pages is plain words on the rock.

| Material | For |
|---|---|
| Planks on a beam and chains, in the wood of the place it is about | What the crew pinned: a sign |
| A shield of dark oak in a rim of stripped spruce | A member's head |
| A board of spruce, half behind the shield | Whose head it is and what for |
| Paper (`--bladid`), a red pin | Notices, what is wanted, what the site says to the one who is in, dialogs |
| Hide (`--skinn`) | The sheet under a member's own head, on their wall |
| Stone | Buttons. The one that is chosen is pressed in, its words yellow |
| The grey slot | What can be given: items under a sign, heads to press |

Labels are written as words are: no capitals, no letters set apart.

**Link cards.** A link in a chat shows the place it leads to, drawn from the site's own pictures with a slip, a head or a sign laid on them (`src/lib/card.tsx`). The words are measured in the font's own widths, and every size is a multiple of eight.

**Depth.** With a mouse the block and the clouds behind it shift a few pixels against each other as the pointer goes across the screen (`src/effects/dypt.ts`). It is the pointer that moves it, it rests on whole pixels, and it is off close up, on the way through the portal and under reduced motion.

**The fire is the evening.** Spilakvöld burns when a night is planned or the crew is in the game, with those who are there round it. Otherwise the fire is out: the same cave in cold light, coals glowing and a wisp of smoke (`slokkt-*` in `public/sneid/rum`). An empty state is a state of the room, never an empty room.

**The largest is a friend's.** On the board the big spot belongs to the newest thing one of the crew did, and the rest hang round it from the top of the wall. What the server says by itself (a pack updated, a round number reached) is news, never the headline.

**A thing for each pack.** Every datapack has an item of its own in the chest, drawn at sixteen by sixteen (`scripts/sneid/hlutir.py`). Two packs with the same picture is a drawing that is missing. Its words are Icelandic, whatever its maker wrote.

**Weather.** In the darkest weeks it snows, in three depths with a slow wind. On gamlárskvöld, nýársdagur and þrettándinn, and when all who said they would come are in, the game's own rockets go up from the town: balls, large balls and stars, in two colours each. One small canvas on the game's own tick (`src/effects/Vedur.tsx`), off under reduced motion and on weak machines.

**Letters.** A letter is written in the place it is about, and its picture is that place: the citizen's letter before the town by day, a key at sunset, the half hour before a night in the dark under tonight's moon, a fire and a night agreed on in the cave with the crew sat round it, a call from the board in the board's room, and a night called off in the same cave with nobody in it and the fire burnt out (`src/lib/mail-scene.tsx`). The crew are built in three dimensions out of their own skins and lit by what is there (`src/lib/figura.ts`), never a flat front view laid on. Under the picture is the rock, and on it hang what one of the crew said on a board of oak, the letter on paper or on spruce boards, the verse on a sign in chains, and the small print on a dark strip. What a mail app cannot do, it does without: no picture lies behind words where the app would turn the words' colour and leave the picture.

## Speed

A phone's first load is 375 to 425 kB in all, by how sharp its screen is: one picture of the block (47 to 168 kB by the screen and the hour) and one of the sky (30 to 79 kB), 194 kB of script, 13 kB of styles and the font. The light that is most of the hour comes first and by itself; between two lights the other is fetched when the browser rests, and fades in. On a phone with two or three pixels to a point the sky is packed harder, as nobody can see it there. A plain computer screen gets 470 kB, a sharp one 790. The other two lights are fetched when the hour is touched, tiles when the view is near, a room when its door is approached (its picture is 50 to 140 kB), the moving lava when the browser rests (a mask of 9 to 13 kB, and about two hundredths of one core), the 3D map (1.9 MB of viewer and the nine tiles nearest, 3 MB) and the sharper picture of the portal's cave when a pointer rests on the portal or a finger touches it. Nothing heavy is imported by `Sneid.tsx`. On the board and the walls the ground, the rock and the town are named in the page's head, and a phone gets the 440 pixels of the ground it sees: the largest paint on a slow phone came from 2.4 s down to 1.0 s. `src/app/badlands.css` belongs to the board and the walls and must not reach the front page.

## Never

- A generic isometric island. If it is not his town, it does not go on the page.
- A panel, a card or a pill for what the interface says. If words need something behind them, it is a strip as long as the line.
- The same thing twice: a door on the block needs no card beside it, and the title no second title.
- A second kind of button.
- A sky that is a gradient or a flat colour with white patches on it, a cloud without a lit and a shaded side, or a picture of the sky that is drawn larger than it is. Rounded corners or glass. A glow round anything but lava, fire, lanterns and what else gives light in the game.
- A drawing board's view of the block, with no near and far, or a block with sawn faces and sharp edges. It reads as made by a machine.
- A flat figure or a flat face, on the block, in a room, in a letter or on a plaque. Whoever stands there is built and lit like it.
- A pictogram in one or two inks where the game would show an item.
- A place that is left in an earlier look because few see it: the map's tools, the letters and the admin panel are the site too.
- A frame inside a frame. A room is a room, and only pictures have frames.
- Moving a room or a word in the plan files without drawing the block again: the doors are placed by `sneid.json`, which comes out of the same run.
- A type size off the 8 px grid, bold, or a second typeface. It stops being pixels.
- Words straight on a lit picture. They go on paper, or get the black edge.
- A page scroll on the front page. The wheel is the camera's.
- A picture tiled over a wall, or a block drawn by hand beside the map's. It is seen at once which is which.
- The map's tiles or its textures in the repo. They are read into `scripts/sneid/.vinna` when the block is drawn; what is kept is the pictures.
- A block of one flat colour, or a tree, a flower or a post that is a cube.
- A flight down to the town, or any film of it. The visitor is there already.
- Anything that moves on the way through the portal and is drawn by the page's own thread. It waits for the map, and shows it.
- A map in another light than the page it is come to from.
- Words from another world than this one: sheriffs, outlaws, horses, posters of the wanted. A word comes from the game, the rock or the way friends talk.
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
- 2026-12-24 | JOÐcraft | asked for | the letters in the look of the site, and nothing on it that looks generated | "must look authentic and impressive and creative"
- 2026-12-23 | JOÐcraft | asked for | Einvígi: the target has to be hit, a shot beside it is a miss | a duel is about aim, not only about being quick
- 2026-12-23 | JOÐcraft | rejected | the block and the rooms in textures of our own: houses carved from stills, walls tiled flat | "a bit AI like"; the houses must have the details they have on the real map
- 2026-12-23 | JOÐcraft | asked for | the map's own look in better graphics, on the block and in every room | "doesnt need to look like we are in game, can be some render of it in similar style"
- 2026-12-23 | JOÐcraft | rejected | JOÐ in gold blocks | "The JOÐ should be lava, not gold"
- 2026-12-23 | JOÐcraft | rejected | the block as a clean box seen without perspective: bare grey sides, a flat sky, clouds and words laid on | "kinda looks like ai generated"; it must look more real, impressive and authentic
- 2026-12-24 | JOÐcraft | asked for | a pass over the whole site: logic, design, speed, bugs | no verdict yet on the town over the board and the walls, the real materials and the link cards
- 2026-12-24 | JOÐcraft | rejected | words that do not fit what they are on: the large poster's text over itself, the small ones cut at the ledge | "The descriptions and such must fit in each card/component"; holds for every tab and screen, with the crew's real numbers and names
- 2026-12-24 | JOÐcraft | rejected | the clouds under the block: rendered small, blurred, stretched to twice their size, flat white on one flat blue | "the sky looks cheap"; they must be rendered as well as the town, and judged on a plain screen, where softness shows
- 2026-12-24 | JOÐcraft | rejected | the fly-in from high over the town, and the words from the old western site | "were made for the old western site"; the visitor already hangs over the town in the front page's light, so a flight down to it goes nowhere
- 2026-12-24 | JOÐcraft | approved | "Gegnum gáttina": up to the portal, through the game's swirl, out into the courtyard on Höfðasetur in the page's own hour | picked from four storyboards; it takes the place of the fly-in
- 2026-12-25 | JOÐcraft | asked for | the way in ends at the big portal at -7049 69 -8962, not in the courtyard on Höfðasetur | his own words: "Portal entry should be the other portal"
- 2026-12-24 | JOÐcraft | approved | the words "Harðhausar": Harðhausar, Taka mið, heads on plaques, Kjúklingur, Kind, Úlfur, Dreki, Beinagrindin, Hjálparinn, Járnþjarkinn | picked from three sets; they take the place of the western ones
- 2026-12-25 | JOÐcraft | asked for | the same titles in the game and on the site: five of the heads in Harðhausar are the titles of the pack JOÐ Titlar, by its names, its rule and its holders. Járnþjarkinn is Verndarinn, and Þyrnirós and Berserkurinn are new | his own words: "Same titles in game and on the site"; the game's names win, since they were there first
- 2026-12-26 | JOÐcraft | rejected | two boards, a room with the newest and a page with all of it | "there are 2 different taflan pages, always use this one": the page stays, every door leads to it, and the room is gone
- 2026-12-26 | JOÐcraft | rejected | Harðhausar twice, the room with the records and the page at /crew with the crew on boards | "use the #eftirlyst page": the room stays, and /crew opens it
- 2026-12-26 | JOÐcraft | approved | "Harðasti hausinn á JOÐ" back, first and largest on the wall of Harðhausar | it went with the page at /crew, and he wanted it in the room
- 2026-12-26 | JOÐcraft | asked for | the admin panel in sync with the site, in the same design | it had the site's stone and letters but was still a row of tabs over dark boxes; it has rooms now
- 2026-12-26 | JOÐcraft | rejected | the Ð in the mark (tab, home screen, admin sign, the wax seal) | "should not show Ð but show J"; the block is turned so the J faces us and reads at 16 px
- 2026-12-26 | JOÐcraft | rejected | letters in Gmail with the words in Verdana on a plain ground | "look like they do here (not like they do in gmail view)": the whole letter is drawn now, the same in every mail app
- 2026-12-26 | JOÐcraft | rejected | the dot in play.jodcraft.world lost in the tail of the j | "blends in with the j": the j is drawn again with a flat tail that stays inside the letter, and the address has a pixel more air round its dots (`Vistfang.tsx`)
