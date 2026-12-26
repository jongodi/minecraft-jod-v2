# CLAUDE.md: JOÐcraft website (jodcraft.world)

The site of the private JOÐcraft Minecraft server: the front page is a real piece of the world cut out down to bedrock, with the site's rooms dug into its side. The rooms: the notice board (Taflan), the hard heads (Harðhausar), play nights, the datapack shelf, photos and a shooting range (Taka mið); a portal leads to the 3D world, and beside them are the crew's walls. README.md is the full spec, in Icelandic; DESIGN.md records the design.

## Status
- Last: 2026-12-26, idea 1, "Sneiðin", is on `main` and live (#151), and the mark carries a J, never the Ð (`scripts/sneid/taekn.py`; drawn anew it needs a new `?v`, see `layout.tsx`). The letters are drawn whole, the same in Gmail as anywhere (`mail-sheet.ts`). Before that: the way in ends at the big portal at -7049 69 -8962 (`GATT_URL`), and a pass over the whole site: the view keeps its aim when the screen changes size (`svif.ts`), the ð reads as one (`scripts/letur.py`), the rooms hang on boards under the block on a phone, the cave's fire is out when no night is planned, and the map loads ahead of the eye. Later the same day, with the crew's real data: a friend's picture hangs largest on the board, every pack has its own item and Icelandic words, and gamlárskvöld has the game's rockets. Then the titles: Harðhausar goes by the game's own (`src/lib/titlar.ts`, `titlabok.ts`); the new pack is on the server since that evening, and the site reads the holders from it. On 2026-12-26 the server was on 26.4.1, and the advancements follow. Then the admin panel moved into the rooms, two of them new (`velar` and `kort` in `opin.py`). `feat/i-hendi` holds idea 2, "Í hendi", and is not to be merged.
- To check on a real phone: that the way through the portal runs at sixty frames a second. It could not be measured here, without a graphics card.
- Then: let `map-sync` redraw the block after a new copy of the world (`scripts/sneid/teikna.sh` reads the town off the site's own 3D map); the town on it is that of the last copy, 2026-10-04. Then refactor the places the React Compiler lint rules warn about, then make those rules errors again.
- Decisions (newest first, ten at most):
  - The admin panel is worked at in the site's own rooms, each part in the room it looks after (`src/components/admin/Klefi.tsx`), and what is worked on lies in the game's grey window. A new part gets a room, never a tab over a dark box.
  - There is one board, `/taflan`: its door on the block, key 1 and the old `/#taflan` all lead there (`SIDA`, `rum.ts`). And there is one Harðhausar, the room: `/crew` opens it, with the slip of a sign-in link in it (`Tengill.tsx`). Never two of either again.
  - The five titles of the pack JOÐ Titlar are one and the same in the game and in Harðhausar: one name, one rule, one holder. The rule is in `src/lib/titlar.ts` and in the pack; change both or neither.
  - Ids, addresses and stored data keep their old names (`eftirlyst`, `einvigi`, `#flug`, `outlaws.ts`, `b-poster`); only what a visitor sees changed. New visible words come from the game, the rock or friends' talk, never the old west.
  - Nothing that moves on the way through the portal is drawn by the page's own thread: the camera is one run of Web Animations, the swirl a worker's canvas.
  - JOÐ on the block is lava, never gold, and it moves (`src/effects/hraun.ts`). The block is broken out of the world and seen by a real camera (`scripts/sneid/myndavel.py`) over clouds rendered as well as the town, never as a clean isometric box on a flat sky.
  - The block is his real town, drawn with the 3D map's own blocks and textures in better light (`scripts/sneid/teikna.sh`, `ljos.c`), never an invented one or drawings of our own beside it; so are the rooms. The title "Heimur JOÐ síðan sumarið 2024" and the rooms' names are built into it: they are moved in the plan files and the block drawn again. The map's tiles and textures stay out of the repo (`scripts/sneid/.vinna`); only the pictures go in.
  - The site lives at jodcraft.world only, never play.jod.cool.
  - A letter is drawn whole, so it is the same in Gmail as anywhere: laid out in `mail-sheet.ts`, drawn by `mail-strip.tsx`, signed in `email-design.ts`. Only what has to be copied stays words, at its foot. Never a letter written as words again: Gmail loads no fonts and drops the paper.
  - Plain CSS with tokens in `src/app/tokens.css`; no UI framework. Motion is only used for pointer movement (map, photos, menu).

## Commands
- `npm run dev`, then http://localhost:3000
- Before a commit: `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`. CI runs them, plus the dash check.
- Screenshots and overflow check at 1440 and 390 px: `node scripts/shots.mjs shots / /crew` (`REDUCE=1` for reduced motion). After any change to what holds text: `node scripts/passar.mjs`, which finds text that is cut, covered or overlapping in every room and page at nine window sizes. Performance: `node scripts/perf.mjs fyrir /`.
- Signed-in local data: start Redis, set `REDIS_URL` and the local `CREW_TOKEN_*` values from the README, then `npm run seed` (writes only to localhost).
- One letter of the typeface drawn again: `scripts/letur.py` (fonttools, brotli). It writes all three files.
- New Minecraft version: `npm run advancements -- <version>` refreshes `src/lib/advancements.json` with the Icelandic names.
- The block: `scripts/sneid/teikna.sh` draws it again, and the rooms and the sky (two hours; needs gcc, node and python with numpy, scipy, opencv, cairosvg, pillow). `P=4 S=2` in front of it for a quick look.
- The sky alone, without the block: `cd scripts/sneid/.vinna && python3 ../himinn.py [m k b x y]` (gcc and numpy, opencv, pillow; about half an hour for all five pieces), then `SKY=1 python3 ../utsyni.py` for the town over the board and the letters. Judge it on a plain screen (one pixel to a point): twice the sharpness hides what is soft.
- Map tooling: the `map:*` scripts and the `map-sync`, `map-bases` and `map-air` workflows. The stills from the air (`npm run map:air`) are for the walls and the places' link cards.

## Rules
- Design goes through smekkur; this project's canon section is JOÐcraft. DESIGN.md holds the parts and the "Never" list: one typeface on an 8 px grid, no panels or cards, the game's own parts for the interface, paper for what the crew made, no page scroll on the front page.
- `src/app/badlands.css` is for the board and the walls. Nothing the front page or the 404 imports may pull it in.
- Every effect is its own module in `src/effects/` and switches off under `prefers-reduced-motion`.
- All user-facing text is Icelandic, with `is-IS` dates and numbers. Display names for internal ids live in `src/lib/icelandic.ts`; what crew members write is stored exactly as typed.
- Never use em dashes anywhere: copy, code, comments, commits, docs. En dashes only as an unspaced range sign. `AGENTS.md` is skipped because `next dev` rewrites it.
- The owner is "Jón Goði" (handle "jogo").

## Security
- `/admin` is guarded in `src/proxy.ts`, and every admin API route checks the session again with `requireAdmin()` or `isValidAdminSession()` (`src/lib/auth.ts`). Keep it that way for new routes.
- Crew passwords are scrypt hashes at N = 2^17, r = 8, p = 1 (OWASP), the cost stored with each hash, kept apart from the walls. Older N = 2^14 hashes are rewritten at the next sign-in. Sign-in links last a week and five devices.
- Cron routes refuse requests without `CRON_SECRET`; `/api/myndavel` refuses images not signed with `MYNDAVEL_INGEST_SECRET`.

## Environment
See the README table. Required in production: `EXAROTON_API_KEY`, `ADMIN_TOKEN`, `CRON_SECRET`, `REDIS_URL`, `BLOB_READ_WRITE_TOKEN`; mail needs `RESEND_API_KEY`.

## Deploy
Push to `main`; Vercel builds and serves jodcraft.world and runs two crons (`vercel.json`): `/api/cron/daily` at 12:05 and `/api/cron/nights` every five minutes.
