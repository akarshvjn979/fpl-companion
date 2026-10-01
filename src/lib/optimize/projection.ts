// Shared projected-points metric used by the squad builder and transfer advisor.

import type { NormalPlayer } from "@/lib/fpl/normalize";

/**
 * Forward-looking value: FPL's expected points next GW (`ep_next`), falling
 * back to last season's points-per-game as a pre-season proxy (better than
 * total/38 — it ignores games a player missed).
 */
export function projected(p: Pick<
  NormalPlayer,
  "epNext" | "pointsPerGame" | "totalPoints"
>): number {
  if (p.epNext > 0) return p.epNext;
  if (p.pointsPerGame > 0) return p.pointsPerGame;
  return p.totalPoints / 38;
}
