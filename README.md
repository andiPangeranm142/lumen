# LUMEN: The Daily Lightworks

A daily light-routing puzzle for the **Reddit Game of the Day Hackathon 2026** (entry #4). One board a day. One beam. Three crystals. How few mirrors can you do it with?

## The game

Every day at midnight UTC a new 6×6 board opens. A light source emits a beam; **3 crystals** must be lit. You place mirrors on empty cells (tap to place, default `/`), tap a placed mirror to rotate it (`/` ↔ `\`), and use the Remove toggle to take one back. The beam bends live as you play.

- **Mirrors** reflect the beam 90°.
- **Blockers** stop the beam.
- **Splitters** duplicate the beam: straight on, plus a second beam 90° clockwise.
- **Filters** recolor the beam (cyan, magenta, amber).
- Beams pass through crystals, and loop protection keeps a beam from circling forever.

Tap **"Light it up"** once all 3 crystals are lit. The server re-runs the exact same beam tracer on your submitted mirrors before any score is recorded — a client bug can never score.

### Difficulty (50-day cycle, from 6 Dec 2026)

The three bands interleave: Calm, Brisk, Wild, Calm, Brisk, Wild, and so on, by day in cycle mod 3. Every three-day stretch shows all three bands, so the judging window (9-16 Dec) sees every mechanic from day one.

| Day in cycle | Difficulty | Rules |
| --- | --- | --- |
| 0 mod 3 (days 0, 3, 6, ...) | **Calm** | 1 source, any color lights a crystal, 0-1 blockers, no splitter/filter |
| 1 mod 3 (days 1, 4, 7, ...) | **Brisk** | Color match, 1 splitter **or** 1 filter, 2 blockers |
| 2 mod 3 (days 2, 5, 8, ...) | **Wild** | 2 sources, color match, 1 splitter + 1-2 filters, 4 blockers |

Over the 50 days that is 17 Calm, 17 Brisk, 16 Wild.

Then the cycle wraps: day 51 is Calm again.

### Scoring (max 450/day)

- **100 points per crystal** (300 max)
- **Speed bonus:** `max(0, 50 - floor(seconds / 2))`
- **Perfect bonus:** +100 if you finish with `mirrorsUsed <= par` (par = the fewest mirrors the board can be solved in)

Your mirror inventory is always `par + 2` (capped at 8, minimum 5), so every board is winnable and the perfect chase is always live.

### Streaks and flair

Play consecutive days to build a streak. Milestones earn a user flair, applied automatically:

- **3 days** — ✦ Sparkkeeper
- **7 days** — ✦ Lightbender
- **30 days** — ✦ Master of Light

### Community

- **Light log** — the last 20 solves, anonymized ("Someone lit all 3 crystals with 4 mirrors · just now").
- **Board mood** — computed from real solve data: Quiet / Bright / Glowing, with the share solved at par and the average mirrors used.
- **Daily + streak leaderboards** — today's top 10 and the all-time streaks top 10, with your own row.
- **Yesterday panel** — yesterday's board with its par and the optimal-solution mini-board, so every board teaches.
- **Pinned discussion** — each daily post gets one pinned comment ("How many mirrors did you use today?"). Sharing your result posts it as a reply to that comment.
- **Practice mode** — an unranked random board (any seed) for warming up; solving it is automatic and nothing is recorded.

## How to play

1. Tap an empty cell to place a mirror. The beam bends live.
2. Tap a placed mirror to rotate it. Remove takes one back.
3. Light all 3 crystals, then tap "Light it up". Fewest mirrors wins — par is the chase.

On Brisk and Wild days each crystal needs its own beam color: route the right color through a filter, or split one beam into two.

## Architecture

- **Stack:** Devvit Web, React 19 + Tailwind 4 + Vite, Hono REST (not tRPC), Redis via `@devvit/web/server`, splash (`splash.html`) + game (`game.html`).
- **Precomputed rotation:** the 50-day rotation is generated at build time (`tools/verify-rotation.mjs` writes `src/shared/rotation.ts`). The generator **constructs** each board from a solved layout (solvability guaranteed by construction), a bounded solver computes the true par and the optimal mirror layout, and the verifier checks all 50 boards before writing the file. Runtime never solves — `GET /api/today` is a lookup by day number. Practice mode uses the construction-only generator with a random seed (no par needed, unranked).
- **Shared engine:** `src/shared/game.ts` holds the beam tracer (typed-array core), the generator, the solver (iterative deepening over the union of rows/columns containing sources, crystals, splitters, and filters — never brute force over all 36 cells), scoring, streaks, and flair. The server and the client run the **same** tracer: the client previews live, the server validates the finish.
- **Anti-spoil:** the server strips `par` and `optimal` from every board it sends to the client (`toPublicBoard`). Yesterday's board is the only one that reveals them — after the day is over.
- **Server:** Hono routes in `src/server/routes/` (`api`, `menu`, `scheduler`, `triggers`, `telemetry`), Redis layer in `src/server/core/store.ts`, pinned-comment helper in `src/server/core/pin.ts`, daily-post helper in `src/server/core/post.ts`.
- **API:** `GET /api/today`, `POST /api/finish`, `GET /api/practice?seed=`, `GET /api/leaderboard`, `GET /api/leaderboard/streaks`, `GET /api/stats`, `GET /api/yesterday`, `POST /api/share-comment`, `GET /api/splash`, `POST /api/telemetry/*`, plus internal menu/scheduler/trigger routes.
- **Redis keys:** `play:{userId}:{date}`, `lb:{date}` + `lbmeta:{date}`, `streak:{userId}` / `stats:{userId}` / `streaklb` / `streakmeta`, `posted:{date}`, `pincomment:{postId}` (30-day TTL), `lightlog:{date}`, `boardstats:{date}`.
- **Anonymous play:** logged-out visitors play as guests (scored, nothing persisted) or with a browser id (leaderboard row as "Anonymous", no streak, no flair).

## Development

```bash
npm install
npm run test:unit          # engine unit tests (tracer, generator, solver, scoring, streaks)
npm run verify:rotation    # regenerate + verify the 50-day rotation
npm run test:types         # tsc --build
npm run lint               # eslint
npm run build              # vite build
npm run test:stub          # server routes against the real server + in-memory Devvit stub
npm run test:qa-playtest   # Playwright browser QA (starts its own playtest server)
npm run test               # unit + rotation
```

Local playtest (no Reddit login needed):

```bash
npm run build
LUMEN_FAKE_DATE=2026-12-06 node tools/playtest-server.mjs
# splash: http://127.0.0.1:8947/   game: http://127.0.0.1:8947/game.html
```

`LUMEN_FAKE_DATE_FILE=<path>` makes the server read the date from a file on every clock read, so tests can advance days without restarting. `LUMEN_STUB_ANON=1` simulates a logged-out visitor. Requests carrying the header `x-lumen-stub-user: <name>` are treated as a different logged-in player (stub-only test hook).

## Journeys (telemetry) — honest note

Devvit Journeys is wired in from day one (`"journeys": true` in `devvit.json`, `appReady` / `start` / `progress` / `interaction` / `end` events via `@devvit/analytics`, with once-guards in the client and a failure-proof router on the server). **Telemetry events are dropped for playtest versions**: the analytics service answers "not recorded for playtest app versions" because versions created by `devvit upload` are playtest versions. Only `devvit publish` would fix that, and publishing is forbidden by the contest rules for this entry — so this is documented, not fixed. The telemetry router always answers 200 with an `UNSPECIFIED` receipt on error, so telemetry can never break gameplay.

## What this app deliberately does not have

- **No subscribe button.** The platform's subscribe action is broken on Devvit Web (verified across three entries), so it is not built. The QA script asserts its absence in the built output.
- **No Reddit theming.** No Snoo, no karma, no subreddit references anywhere in the UI or copy. Lumen is its own world: deep glass, light, and crystals.

## License

MIT — see [LICENSE](LICENSE).
