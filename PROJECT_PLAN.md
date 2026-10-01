# FPL Companion — Project Plan

An AI-assisted **companion** app for the official Fantasy Premier League. It reads
your real FPL team and data, runs AI squad-building + a prediction game, and
deep-links you into the official FPL app to commit changes.

## The key constraint (read this first)

The official FPL has **no public/OAuth API and no supported way to write changes
back**. Reading is easy and reliable; writing (transfers, captain, XI) requires
authenticating against Premier League servers, which is undocumented, bot-blocked,
and against ToS.

**Decision:** build a companion/advisory app.
- ✅ Read the user's real team, data, leagues (public JSON API)
- ✅ All AI + engagement features run on our side
- ➡️ To *commit* changes, deep-link the user into official FPL
- 🏆 Our own leagues/tournaments + invites live entirely in our DB (no limitation)

## Architecture

- **Next.js (App Router) + TypeScript + Tailwind** — frontend + API proxy in one app
- **/api/fpl/\*** — server proxy to the FPL API (avoids browser CORS block, adds caching)
- **Supabase (Postgres + auth)** — users, our leagues, invites, prediction entries/scores *(Phase 3)*
- **Claude API** — squad optimizer explanations + advisor *(Phase 2)*

## Phases

### Phase 1 — Data + connect (DONE ✅)
- FPL API client with in-process caching (`src/lib/fpl/client.ts`)
- Typed + normalized data (`src/lib/fpl/types.ts`, `normalize.ts`)
- API routes: `/api/fpl/bootstrap`, `/api/fpl/entry/[id]`
- UI: connect-your-team by Manager ID / URL, manager summary, pitch view, player database

### Auth (DONE ✅) — Supabase
- Email/password + **Sign in with Google** (`src/app/login`, `src/app/auth/`)
- `profiles` table stores each user's linked FPL manager ID (`supabase/schema.sql`)
- One-time link → auto-load team on every visit; "Save my team" prompt
- Graceful when unconfigured: manual Manager-ID entry still works
- **Setup steps for the user: `AUTH_SETUP.md`** (needs a Supabase project + Google OAuth creds)

### Fantasy Challenge mode (DONE ✅)
- Separate game/API: `fplchallenge.premierleague.com/api/` (`src/lib/challenge/`)
- 6-player, all-play game; the weekly **twist** = per-club limit + allowed
  positions, decoded to plain English (`decodeTwist`)
- `/challenge` page: current twist card + live countdown, twist-aware
  **Suggested 6** (`suggestSquad` — greedy preview of the Phase-2 optimizer),
  player pool, deep-link to the official Challenge game
- Classic ↔ Challenge switcher (`ModeNav`)

### Fantasy Draft mode (NOT YET — deferred by choice)
- Draft API verified public: `draft.premierleague.com/api/` — player pool,
  league details, `element-status` (free agents), `draft/{id}/choices` (draft
  board). Writes (picks/waivers/trades) login-gated → deep-link.

### Phase 2 — AI features (IN PROGRESS)
- **Best XV / Best XI optimizer (DONE ✅)** — `src/lib/optimize/squad.ts`,
  route `/api/optimize`, page `/build`. Cheap-feasible build + hill-climb on an
  **XI-focused objective** (premiums start, cheap enablers benched). Respects
  £100m, max 3/club, 2-5-5-3, valid formation. Picks best XI + formation +
  captain (GK never captained; price tie-break). Projection = ep_next, with
  points_per_game as a pre-season proxy. Reasoning bullets are rule-based today.
- **Improve my squad (DONE ✅)** — `src/lib/optimize/transfers.ts`, "Improve"
  tab in the connected-team view. Proposes same-position upgrades within bank +
  max-3-per-club, ranked by projected points gain, with a "beats a −4 hit" flag.
  Selling price approximated by current price (no per-user purchase price).
- **GW prediction game (DONE ✅)** — `/predict`, `src/lib/predict/questions.ts`.
  5 curated matchups/GW from live xP; picks lock at deadline and auto-score from
  real event points. Persists in localStorage (Supabase sync + leaderboards next).
- **Prediction leaderboards & mini-leagues (DONE ✅)** — private leagues via
  invite codes, ranked boards (correct picks across settled GWs), account-synced
  picks, auto-settlement from real per-GW points. Supabase + security-definer
  SQL. `src/lib/predict/server.ts`, `src/app/predict/actions.ts`,
  `src/components/Leaderboards.tsx`. Needs Supabase keys to go live.
- **Optional Claude layer** — enrich the rule-based reasoning with natural
  language when ANTHROPIC_API_KEY is set.

### Phase 3 — Social
- Our own private leagues + invite links / tournament invites (Supabase).
- Optional: read the user's official mini-leagues for standings.

### Phase 4 — (Experimental) commit flow
- Deep-link into official FPL to apply proposed changes.

## FPL API reference (endpoints used)

| Endpoint | Use | Auth |
|---|---|---|
| `/api/bootstrap-static/` | players, teams, gameweeks, prices | none |
| `/api/fixtures/` | fixtures + difficulty | none |
| `/api/entry/{id}/` | manager profile & summary | none |
| `/api/entry/{id}/event/{gw}/picks/` | squad for a GW (only *after* deadline) | none |
| `/api/leagues-classic/{id}/standings/` | league standings (Phase 3) | none |

**Note:** `picks` 404s before a GW deadline — pre-season shows no squad. Handled in UI.

## Run

```bash
npm run dev   # http://localhost:3000
```
