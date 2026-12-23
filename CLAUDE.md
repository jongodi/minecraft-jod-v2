# CLAUDE.md: JOÐcraft website (jodcraft.world)

The site of the private JOÐcraft Minecraft server, played in first person: the world is the page, the hotbar is the menu, and what is in the hand is where you are. Behind the slots: the map, the notice board (Taflan), Eftirlýst, play nights, the datapack shelf, the 3D world, photos and a duel; beside them the crew's walls. README.md is the full spec, in Icelandic; DESIGN.md records the design.

## Status
- Last: 2026-12-23, the front page rebuilt as "Í hendi" (`src/components/hendi`), the other pages framed to match, the old evening removed. Before that, 2026-12-16, `motion` 15 replaced `framer-motion` 11, ESLint 9 with flat config; before that CLAUDE.md, the dash check in CI, em dashes swept.
- Next: redraw the map in the hand (`public/hendi/kort*.webp`) as part of `map-sync`; it is a picture from 2026-12-23. Then refactor the places the React Compiler lint rules warn about, then make those rules errors again.
- Decisions (newest first, ten at most):
  - Front page: idea 2 "Í hendi". The arm is drawn with the game's transforms (`scripts/hendi`), never resized by hand. Idea 1 "Sneiðin" is liked and may come later.
  - The site lives at jodcraft.world only, never play.jod.cool.
  - Plain CSS with tokens in `src/app/tokens.css`; no UI framework. Motion is only used for pointer movement (map, photos, menu).

## Commands
- `npm run dev`, then http://localhost:3000
- Before a commit: `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`. CI runs them, plus the dash check.
- Screenshots and overflow check at 1440 and 390 px: `node scripts/shots.mjs shots / /crew` (`REDUCE=1` for reduced motion). Performance: `node scripts/perf.mjs fyrir /`.
- Signed-in local data: start Redis, set `REDIS_URL` and the local `CREW_TOKEN_*` values from the README, then `npm run seed` (writes only to localhost).
- New Minecraft version: `npm run advancements -- <version>` refreshes `src/lib/advancements.json` with the Icelandic names.
- Map tooling: the `map:*` scripts and the `map-sync`, `map-bases` and `map-flight` workflows.

## Rules
- Design goes through smekkur; this project's canon section is JOÐcraft. DESIGN.md holds the parts and the "Never" list: one typeface on an 8 px grid, the interface in the game's grey, paper and wood only for what the crew made, no page scroll on the front page.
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
