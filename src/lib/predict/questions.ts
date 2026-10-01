// Generates the weekly prediction questions from live FPL data.
// Each question: "Who scores the most points this gameweek?" over ~5 options.
// Pure + deterministic so the same gameweek yields the same questions.

import type { NormalPlayer } from "@/lib/fpl/normalize";
import type { Position } from "@/lib/fpl/types";

export interface PredictOption {
  id: number;
  name: string;
  teamShort: string;
  position: Position;
  price: number;
  epNext: number;
  eventPoints: number; // actual points this GW — for resolving after deadline
}

export interface PredictQuestion {
  id: string;
  title: string;
  subtitle: string;
  options: PredictOption[];
}

function toOption(p: NormalPlayer): PredictOption {
  return {
    id: p.id,
    name: p.name,
    teamShort: p.teamShort,
    position: p.position,
    price: p.price,
    epNext: p.epNext,
    eventPoints: p.eventPoints,
  };
}

const byEp = (a: NormalPlayer, b: NormalPlayer) => b.epNext - a.epNext;

export function buildQuestions(players: NormalPlayer[]): PredictQuestion[] {
  const avail = players.filter((p) => p.status === "a" && p.price > 0);
  const inPos = (pos: Position) => avail.filter((p) => p.position === pos);

  const questions: PredictQuestion[] = [];

  // Captain of the week — best 5 outfielders by expected points.
  questions.push({
    id: "captain",
    title: "Captain of the week",
    subtitle: "Who racks up the most points this gameweek?",
    options: avail
      .filter((p) => p.position !== "GK")
      .sort(byEp)
      .slice(0, 5)
      .map(toOption),
  });

  // Premium forwards.
  questions.push({
    id: "forwards",
    title: "Premium forward shootout",
    subtitle: "Which striker finds the net?",
    options: inPos("FWD").sort(byEp).slice(0, 5).map(toOption),
  });

  // Magic midfielders.
  questions.push({
    id: "mids",
    title: "Magic in midfield",
    subtitle: "Which midfielder tops the charts?",
    options: inPos("MID").sort(byEp).slice(0, 5).map(toOption),
  });

  // Best defender for attacking returns / clean sheet.
  questions.push({
    id: "defenders",
    title: "Defender for points",
    subtitle: "Clean sheet or a goal from the back?",
    options: inPos("DEF").sort(byEp).slice(0, 5).map(toOption),
  });

  // Differential of the week — under-owned attackers who could win a mini-league.
  questions.push({
    id: "differential",
    title: "Differential of the week",
    subtitle: "The under-owned attacker who could win your mini-league",
    options: avail
      .filter(
        (p) =>
          p.selectedByPercent < 10 &&
          (p.position === "MID" || p.position === "FWD"),
      )
      .sort(byEp)
      .slice(0, 5)
      .map(toOption),
  });

  // Drop any question that couldn't fill enough options.
  return questions.filter((q) => q.options.length >= 3);
}

/** After the deadline, the winning option is the one with the most points. */
export function resolveWinner(q: PredictQuestion): number | null {
  if (!q.options.length) return null;
  const max = Math.max(...q.options.map((o) => o.eventPoints));
  if (max <= 0) return null; // GW not played yet
  return q.options.find((o) => o.eventPoints === max)?.id ?? null;
}
