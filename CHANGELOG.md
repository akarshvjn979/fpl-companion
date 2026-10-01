# Changelog

All notable changes to FPL Companion. An AI-assisted **companion** for the
official Fantasy Premier League: read your real team + data, get AI help, and
deep-link into the official app to commit changes.

## [v4.3] — Prediction Leaderboards & mini-leagues (Phase 2)
- **Private prediction leagues** with invite codes: create a league (get a
  6-char code), share it, friends join by code. Also delivers the "invite
  others to a group/tournament" idea from the original brief.
- **Ranked leaderboards** per league — correct predictions per member across
  settled gameweeks, with you highlighted. Plus your all-time score.
- **Signed-in picks persist to the account** (in addition to localStorage) and
  are auto-settled: when a gameweek finishes, winners are computed from real
  per-GW points (`element-summary` history) and stored, then boards update.
- Built on Supabase; scoring + join-by-code run in security-definer SQL
  (non-recursive RLS). Degrades gracefully when Supabase/sign-in isn't set up.
- Files: `supabase/schema.sql` (prediction tables + RPCs),
  `src/lib/predict/server.ts`, `src/app/predict/actions.ts`,
  `src/components/PredictGame.tsx`, `src/components/Leaderboards.tsx`,
  `getElementPointsInGw` in the FPL client.
- Note: needs Supabase keys + a re-run of `supabase/schema.sql` to go live;
  the live multi-user path is untested pre-season (no match results yet).

## [v4.2] — Prediction Game (Phase 2)
- **"Beat the Gameweek"** engagement game (`/predict`, new "Predict" tab):
  5 curated matchups per gameweek — Captain of the week, premium forwards,
  midfielders, defenders, and an under-owned differential — built from live
  expected points.
- Pick who scores most in each; picks **lock at the deadline** (live countdown)
  and **auto-score** once the gameweek is played (winner = most actual points),
  showing correct/incorrect and a running X/5 score.
- Persists picks in `localStorage` today; sign-in-synced scores + mini-league
  leaderboards are the next step (Supabase).
- Files: `src/lib/predict/questions.ts`, `src/app/api/predictions/route.ts`,
  `src/app/predict/page.tsx`; added `eventPoints` to the normalized player.

## [v4.1] — Improve My Squad (Phase 2)
- **Transfer advisor** in the connected-team view (new "Improve" tab): reads
  your real squad and proposes same-position upgrades that add projected points,
  within your bank and the max-3-per-club rule.
- Ranked list of distinct upgrades with points gain, squad-value change, and a
  "beats a −4 hit" flag for transfers worth taking a points hit.
- Reuses the shared projection metric; deduped by incoming player.
- Files: `src/lib/optimize/transfers.ts`, `src/lib/optimize/projection.ts`
  (extracted/shared), `src/components/ImproveSquad.tsx`, `HomeClient` tab.

## [v4] — AI Team Builder (Phase 2)
- **Optimal squad builder** (`/build`, "AI Builder" tab): builds the best 15
  within £100m, max 3 per club, and a valid 2-5-5-3 composition.
- Optimises the **starting XI** (not just the 15), so premiums start and cheap
  "enablers" go to the bench by design; picks the best **formation**, **captain**
  and **vice** (GKs never captained; price tie-break for equal projections).
- Rule-based **reasoning** (spend, formation, premiums, best value). Optional
  Claude layer can enrich this when `ANTHROPIC_API_KEY` is set.
- Deterministic engine — needs no API key. Projection uses FPL `ep_next`, with
  `points_per_game` as a pre-season proxy.
- Files: `src/lib/optimize/squad.ts`, `src/app/api/optimize/route.ts`,
  `src/app/build/page.tsx`.

## [v3] — Fantasy Challenge mode
- New **Challenge** section (`/challenge`) using the separate Challenge API
  (`fplchallenge.premierleague.com`).
- Decodes each gameweek's **twist** into plain English (per-club limit, allowed
  positions, squad size), with a live deadline countdown.
- Twist-aware **Suggested 6** (a preview of the AI optimizer) + player pool +
  deep-link to the official Challenge game.
- Added the **Classic / Challenge** mode switcher (`ModeNav`).
- Files: `src/lib/challenge/*`, `src/app/challenge/page.tsx`,
  `src/app/api/challenge/bootstrap/route.ts`, `src/components/ModeNav.tsx`.

## [v2] — Login (Supabase auth)
- **Email/password** and **Sign in with Google**, so users don't re-enter their
  Manager ID every visit.
- `profiles` table stores each user's linked FPL Manager ID; the app auto-loads
  their team on return, with a one-time "Save my team" link.
- Runs gracefully **without** keys (manual Manager-ID entry still works).
- Setup guide for Supabase + Google in `AUTH_SETUP.md`.
- Files: `src/lib/supabase/*`, `src/app/auth/*`, `src/app/login/page.tsx`,
  `src/middleware.ts`, `supabase/schema.sql`, `src/components/AuthHeader.tsx`.

## [v1] — Foundation (Classic companion)
- **Live FPL data layer**: cached server proxy over the public FPL API
  (avoids browser CORS), typed + normalized.
- API routes: `/api/fpl/bootstrap` (players/teams/gameweeks) and
  `/api/fpl/entry/[id]` (any real manager's team by ID).
- **UI**: connect-by-Manager-ID, manager summary, pitch view (captain/injury
  badges), and a searchable/sortable player database.
- FPL-themed dark design. Handles the pre-season "no squad set yet" case.
- Established the core model: **read official data → advise → deep-link to
  commit** (official FPL has no supported write API).
- Files: `src/lib/fpl/*`, `src/app/api/fpl/*`, `src/components/PitchView.tsx`,
  `src/components/PlayerTable.tsx`, `src/app/page.tsx`.

---

### Not yet built
- Phase 2 remainder: "Improve my squad" transfer advisor, GW prediction game,
  optional Claude reasoning layer.
- Fantasy Draft companion (API verified public: draft board, free agents,
  standings).
- Our own private leagues / tournament invites.
