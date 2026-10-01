// Decodes the Challenge weekly "twist" into a plain-English shape, and
// normalizes players for the Challenge view (no price — there's no budget).

import { ELEMENT_TYPE_TO_POSITION, Position } from "@/lib/fpl/types";
import { ChallengeBootstrap, ChallengeEvent } from "./client";

export interface ChallengePlayer {
  id: number;
  name: string;
  teamId: number;
  teamShort: string;
  position: Position;
  totalPoints: number;
  form: number;
  epNext: number;
  selectedByPercent: number;
  status: string;
}

export interface ChallengeTwist {
  gw: number;
  name: string;
  deadline: string;
  squadSize: number;
  playAll: boolean;
  teamLimit: number; // max players per club this week
  allowedPositions: Position[]; // some weeks exclude a position (e.g. GK)
  positionRules: { position: Position; min: number; max: number }[];
  summary: string; // one-line human description of the twist
}

const SHORT_TO_POS: Record<string, Position> = {
  GKP: "GK",
  DEF: "DEF",
  MID: "MID",
  FWD: "FWD",
};

export function decodeTwist(ev: ChallengeEvent): ChallengeTwist {
  const r = ev.overrides.rules;
  const posRules = ev.overrides.element_types.map((et) => ({
    position: SHORT_TO_POS[et.singular_name_short] ?? "MID",
    min: et.squad_min_select,
    max: et.squad_max_select,
  }));
  const allowed = posRules.map((p) => p.position);

  const all: Position[] = ["GK", "DEF", "MID", "FWD"];
  const excluded = all.filter((p) => !allowed.includes(p));

  const parts = [
    `Pick ${r.squad_squadsize} players${r.squad_squadplay === r.squad_squadsize ? " — all of them score" : ""}`,
    `max ${r.squad_team_limit} per club`,
  ];
  if (excluded.length) parts.push(`no ${excluded.join("/")} this week`);

  return {
    gw: ev.id,
    name: ev.name,
    deadline: ev.deadline_time,
    squadSize: r.squad_squadsize,
    playAll: r.squad_squadplay === r.squad_squadsize,
    teamLimit: r.squad_team_limit,
    allowedPositions: allowed,
    positionRules: posRules,
    summary: parts.join(" · "),
  };
}

export function activeChallengeEvent(boot: ChallengeBootstrap): ChallengeEvent {
  return (
    boot.events.find((e) => e.is_current) ??
    boot.events.find((e) => e.is_next) ??
    boot.events[0]
  );
}

export function normalizeChallengePlayers(
  boot: ChallengeBootstrap,
): ChallengePlayer[] {
  const teamShort = new Map(boot.teams.map((t) => [t.id, t.short_name]));
  return boot.elements.map((el) => ({
    id: el.id,
    name: el.web_name,
    teamId: el.team,
    teamShort: teamShort.get(el.team) ?? "?",
    position: ELEMENT_TYPE_TO_POSITION[el.element_type],
    totalPoints: el.total_points,
    form: Number(el.form) || 0,
    epNext: Number(el.ep_next) || 0,
    selectedByPercent: Number(el.selected_by_percent) || 0,
    status: el.status,
  }));
}

/**
 * Greedy "suggested squad" that respects THIS week's twist: allowed
 * positions, per-position min/max, per-club limit, and squad size.
 * A quick preview of the Phase-2 AI optimizer — ranks by form then xPts.
 */
export function suggestSquad(
  players: ChallengePlayer[],
  twist: ChallengeTwist,
): ChallengePlayer[] {
  const allowed = new Set(twist.allowedPositions);
  const maxByPos = new Map(
    twist.positionRules.map((r) => [r.position, r.max]),
  );
  const minByPos = new Map(
    twist.positionRules.map((r) => [r.position, r.min]),
  );

  const ranked = players
    .filter((p) => allowed.has(p.position) && p.status === "a")
    .sort((a, b) => b.form - a.form || b.epNext - a.epNext);

  const pick: ChallengePlayer[] = [];
  const perClub = new Map<number, number>();
  const perPos = new Map<Position, number>();

  const canAdd = (p: ChallengePlayer) => {
    if (pick.length >= twist.squadSize) return false;
    if ((perClub.get(p.teamId) ?? 0) >= twist.teamLimit) return false;
    if ((perPos.get(p.position) ?? 0) >= (maxByPos.get(p.position) ?? 99))
      return false;
    return true;
  };
  const add = (p: ChallengePlayer) => {
    pick.push(p);
    perClub.set(p.teamId, (perClub.get(p.teamId) ?? 0) + 1);
    perPos.set(p.position, (perPos.get(p.position) ?? 0) + 1);
  };

  // Pass 1: satisfy each position's minimum.
  for (const [pos, min] of minByPos) {
    for (const p of ranked) {
      if ((perPos.get(pos) ?? 0) >= min) break;
      if (p.position === pos && !pick.includes(p) && canAdd(p)) add(p);
    }
  }
  // Pass 2: fill remaining slots with the best available.
  for (const p of ranked) {
    if (pick.length >= twist.squadSize) break;
    if (!pick.includes(p) && canAdd(p)) add(p);
  }

  return pick;
}
