// Transfer advisor — proposes changes to the user's REAL squad.
//
// For each owned player it finds the best same-position replacement that fits
// the budget and the max-3-per-club rule and increases projected points.
// Pure + client-safe.

import type { NormalPlayer, SquadPlayer } from "@/lib/fpl/normalize";
import { projected } from "./projection";

export interface TransferSuggestion {
  out: SquadPlayer;
  in: NormalPlayer;
  gain: number; // projected points added next GW
  costChange: number; // £m: positive = spends money, negative = frees money
  worthAHit: boolean; // gain beats the -4 point cost of an extra transfer
}

const MAX_PER_CLUB = 3;

export interface AdviseOptions {
  bank: number; // £m available (defaults 0)
}

/**
 * Ranked single-transfer suggestions. Selling price is approximated by the
 * player's current price (we don't have per-user purchase price), so the
 * budget maths is a close estimate.
 */
export function suggestTransfers(
  squad: SquadPlayer[],
  pool: NormalPlayer[],
  opts: AdviseOptions,
): TransferSuggestion[] {
  const ownedIds = new Set(squad.map((p) => p.id));
  const clubCount = new Map<number, number>();
  for (const p of squad)
    clubCount.set(p.teamId, (clubCount.get(p.teamId) ?? 0) + 1);

  const available = pool.filter(
    (p) => p.status === "a" && p.price > 0 && !ownedIds.has(p.id),
  );

  const suggestions: TransferSuggestion[] = [];

  for (const out of squad) {
    const budget = opts.bank + out.price; // sell ≈ current price
    // club count if `out` leaves
    let best: TransferSuggestion | null = null;

    for (const inP of available) {
      if (inP.position !== out.position) continue;
      if (inP.price > budget + 1e-9) continue;
      // club rule: adding inP, having removed out
      const inClubAfter =
        (clubCount.get(inP.teamId) ?? 0) - (inP.teamId === out.teamId ? 1 : 0);
      if (inClubAfter >= MAX_PER_CLUB) continue;

      const gain = projected(inP) - projected(out);
      if (gain <= 0) continue;
      if (!best || gain > best.gain) {
        best = {
          out,
          in: inP,
          gain,
          costChange: inP.price - out.price,
          worthAHit: gain > 4,
        };
      }
    }
    if (best) suggestions.push(best);
  }

  // Keep only the best suggestion per incoming player, so the list shows
  // distinct upgrades rather than the same premium target repeatedly.
  const bestPerIncoming = new Map<number, TransferSuggestion>();
  for (const s of suggestions) {
    const prev = bestPerIncoming.get(s.in.id);
    if (!prev || s.gain > prev.gain) bestPerIncoming.set(s.in.id, s);
  }

  return [...bestPerIncoming.values()].sort((a, b) => b.gain - a.gain);
}
