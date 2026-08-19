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

### Phase 2 — AI features (NEXT)
- **Best XV / Best XI** optimizer — respects FPL rules (£100m, max 3/club,
  2-5-5-3 squad, valid formation). Linear-program style pick maximizing xPts,
  then a Claude layer to explain choices.
- **Improve my squad** — read the user's real team, propose transfers within
  budget + free transfers, show expected point delta.
- **GW prediction game** — "Which of these 5 scores most in GW_N?" Auto-scored
  after the GW using real event points.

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
