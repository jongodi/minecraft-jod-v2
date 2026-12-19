# CLAUDE.md: JOÐcraft website (jodcraft.world)

The site of the private JOÐcraft Minecraft server: one evening on the server, from badlands sunset into night, with the 3D world map, the notice board (Taflan), the crew's walls, Eftirlýst and the datapack shelf. README.md is the full spec, in Icelandic; DESIGN.md records the design.

## Status
- Last: 2026-12-16, `motion` 15 replaced `framer-motion` 11, ESLint 9 with flat config; before that CLAUDE.md, the dash check in CI, em dashes swept.
- Next: refactor the 64 places the React Compiler lint rules warn about, then make those rules errors again.
- Decisions (newest first, ten at most):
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
- Design goes through smekkur; this project's canon section is JOÐcraft. The five rules in the README hold: terracotta strata as dividers and the base of the mark, amber lantern light only on what can be clicked, all type drawn on a pixel grid, paper only for what was pinned up, surfaces warm and dark, never cold grey.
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
