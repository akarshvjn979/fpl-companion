// Optimal-squad builder for classic FPL.
//
// Respects the real rules: 15 players (2 GK, 5 DEF, 5 MID, 3 FWD), £100.0m
// budget, max 3 players per club. Then picks the best starting XI + formation
// + captain from those 15.
//
// It's a heuristic (constrained knapsack is NP-hard): build a cheap feasible
// squad, then hill-climb single swaps to maximise projected points. Fast and
// gives strong, explainable squads.

import type { NormalPlayer } from "@/lib/fpl/normalize";
import type { SquadPlayer } from "@/lib/fpl/normalize";
import type { Position } from "@/lib/fpl/types";
import { projected } from "./projection";

const SQUAD_REQ: Record<Position, number> = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
const BUDGET = 100.0;
const MAX_PER_CLUB = 3;

export interface OptimizedSquad {
  squad: SquadPlayer[];
  formation: string; // e.g. "3-5-2" (DEF-MID-FWD)
  totalCost: number;
  bank: number;
  projectedXI: number; // sum of starters' projected pts, captain doubled
  reasoning: string[];
}

export function optimizeSquad(all: NormalPlayer[]): OptimizedSquad {
  // Only pick available players.
  const pool = all.filter((p) => p.status === "a" && p.price > 0);
  const byPos = (pos: Position) =>
    pool.filter((p) => p.position === pos);

  const picked = new Set<number>();
  const clubCount = new Map<number, number>();
  const squad: NormalPlayer[] = [];

  const clubOk = (p: NormalPlayer, removing?: NormalPlayer) => {
    let c = clubCount.get(p.teamId) ?? 0;
    if (removing && removing.teamId === p.teamId) c -= 1;
    return c < MAX_PER_CLUB;
  };
  const addPlayer = (p: NormalPlayer) => {
    squad.push(p);
    picked.add(p.id);
    clubCount.set(p.teamId, (clubCount.get(p.teamId) ?? 0) + 1);
  };

  // 1) Cheap feasible squad: fill each position with the cheapest legal players.
  (Object.keys(SQUAD_REQ) as Position[]).forEach((pos) => {
    const need = SQUAD_REQ[pos];
    const cheap = byPos(pos).sort((a, b) => a.price - b.price);
    let taken = 0;
    for (const p of cheap) {
      if (taken >= need) break;
      if (picked.has(p.id) || !clubOk(p)) continue;
      addPlayer(p);
      taken++;
    }
  });

  const totalCost = () => squad.reduce((s, p) => s + p.price, 0);

  // Objective = projected points of the BEST XI + a small weight on bench
  // quality. Optimising the XI (not all 15) makes premiums fill the starting
  // line-up and pushes cheap "enablers" onto the bench — how managers build.
  const objective = (fifteen: NormalPlayer[]) => {
    const xi = bestXI(fifteen);
    const benchSum = fifteen
      .filter((p) => !xi.starterIds.has(p.id))
      .reduce((s, p) => s + projected(p), 0);
    return xi.xiSum + 0.1 * benchSum;
  };

  // 2) Hill-climb from the cheap base: apply the single swap that most
  //    improves the objective, spending spare budget on starters first.
  const candByPos = new Map<Position, NormalPlayer[]>();
  (Object.keys(SQUAD_REQ) as Position[]).forEach((pos) =>
    candByPos.set(
      pos,
      byPos(pos)
        .sort((a, b) => projected(b) - projected(a))
        .slice(0, 60),
    ),
  );

  for (let iter = 0; iter < 500; iter++) {
    let best: { i: number; newP: NormalPlayer; gain: number } | null = null;
    const spend = totalCost();
    const baseObj = objective(squad);

    for (let i = 0; i < squad.length; i++) {
      const oldP = squad[i];
      for (const newP of candByPos.get(oldP.position)!) {
        if (picked.has(newP.id)) continue;
        if (spend - oldP.price + newP.price > BUDGET) continue;
        if (!clubOk(newP, oldP)) continue;
        const trial = [...squad];
        trial[i] = newP;
        const gain = objective(trial) - baseObj;
        if (gain > 1e-9 && (!best || gain > best.gain)) {
          best = { i, newP, gain };
        }
      }
    }

    if (!best) break;
    const oldP = squad[best.i];
    squad[best.i] = best.newP;
    picked.delete(oldP.id);
    picked.add(best.newP.id);
    clubCount.set(oldP.teamId, (clubCount.get(oldP.teamId) ?? 1) - 1);
    clubCount.set(best.newP.teamId, (clubCount.get(best.newP.teamId) ?? 0) + 1);
  }

  return finalize(squad);
}

interface XIResult {
  starters: NormalPlayer[];
  starterIds: Set<number>;
  formation: string; // DEF-MID-FWD
  xiSum: number;
}

/** Best valid starting XI from a 15-man squad, maximising projected points. */
function bestXI(squad: NormalPlayer[]): XIResult {
  const pos = (p: Position) =>
    squad
      .filter((x) => x.position === p)
      .sort((a, b) => projected(b) - projected(a));
  const gks = pos("GK");
  const defs = pos("DEF");
  const mids = pos("MID");
  const fwds = pos("FWD");

  let best: { def: number; mid: number; fwd: number; total: number } | null =
    null;
  for (let d = 3; d <= 5; d++) {
    for (let m = 2; m <= 5; m++) {
      const f = 10 - d - m;
      if (f < 1 || f > 3) continue;
      const total =
        sumTop(defs, d) + sumTop(mids, m) + sumTop(fwds, f) + projected(gks[0]);
      if (!best || total > best.total) best = { def: d, mid: m, fwd: f, total };
    }
  }
  const { def, mid, fwd } = best!;
  const starters = [
    gks[0],
    ...defs.slice(0, def),
    ...mids.slice(0, mid),
    ...fwds.slice(0, fwd),
  ];
  return {
    starters,
    starterIds: new Set(starters.map((p) => p.id)),
    formation: `${def}-${mid}-${fwd}`,
    xiSum: best!.total,
  };
}

/** Choose the best XI + formation + captain, and shape into SquadPlayers. */
function finalize(squad: NormalPlayer[]): OptimizedSquad {
  const xi = bestXI(squad);
  const { starters, starterIds } = xi;

  const bench = squad
    .filter((p) => !starterIds.has(p.id))
    .sort((a, b) => {
      // outfield bench first (by projected), bench GK last
      if (a.position === "GK") return 1;
      if (b.position === "GK") return -1;
      return projected(b) - projected(a);
    });

  // Captain the best outfield starter — FPL managers never captain a keeper.
  // Tie-break on price (a proxy for ceiling), so a premium forward beats a
  // defender on equal projected points.
  const ranked = [...starters]
    .filter((p) => p.position !== "GK")
    .sort((a, b) => projected(b) - projected(a) || b.price - a.price);
  const captainId = ranked[0].id;
  const viceId = ranked[1].id;

  const toSquadPlayer = (
    p: NormalPlayer,
    squadPosition: number,
    isStarter: boolean,
  ): SquadPlayer => ({
    ...p,
    squadPosition,
    isStarter,
    isCaptain: p.id === captainId && isStarter,
    isViceCaptain: p.id === viceId && isStarter,
    multiplier: !isStarter ? 0 : p.id === captainId ? 2 : 1,
  });

  const out: SquadPlayer[] = [
    ...starters.map((p, i) => toSquadPlayer(p, i + 1, true)),
    ...bench.map((p, i) => toSquadPlayer(p, 12 + i, false)),
  ];

  const totalCost = squad.reduce((s, p) => s + p.price, 0);
  const projectedXI =
    starters.reduce((s, p) => s + projected(p), 0) +
    projected(starters.find((p) => p.id === captainId)!);

  return {
    squad: out,
    formation: xi.formation,
    totalCost,
    bank: BUDGET - totalCost,
    projectedXI,
    reasoning: buildReasoning(out, xi.formation, totalCost, captainId),
  };
}

function sumTop(list: NormalPlayer[], n: number): number {
  return list.slice(0, n).reduce((s, p) => s + projected(p), 0);
}

function buildReasoning(
  squad: SquadPlayer[],
  formation: string,
  totalCost: number,
  captainId: number,
): string[] {
  const starters = squad.filter((p) => p.isStarter);
  const captain = squad.find((p) => p.id === captainId)!;
  const premium = [...starters]
    .sort((a, b) => b.price - a.price)
    .slice(0, 3)
    .map((p) => `${p.name} (£${p.price.toFixed(1)}m)`);
  const value = [...starters]
    .sort((a, b) => b.epNext / b.price - a.epNext / a.price)
    .slice(0, 2)
    .map((p) => `${p.name} (£${p.price.toFixed(1)}m)`);

  return [
    `Spent £${totalCost.toFixed(1)}m of £100.0m — £${(100 - totalCost).toFixed(1)}m in the bank.`,
    `${formation} maximises projected points from this squad.`,
    `Captain: ${captain.name} — highest projected points in the XI.`,
    `Premium picks: ${premium.join(", ")}.`,
    `Best value starters: ${value.join(", ")}.`,
  ];
}
