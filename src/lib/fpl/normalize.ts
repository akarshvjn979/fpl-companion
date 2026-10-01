// Turns raw FPL API shapes into friendly, frontend-ready objects.

import {
  BootstrapStatic,
  ELEMENT_TYPE_TO_POSITION,
  EntryPicksResponse,
  FplElement,
  Position,
} from "./types";

export interface NormalPlayer {
  id: number;
  name: string; // web_name
  fullName: string;
  teamId: number;
  teamShort: string;
  position: Position;
  price: number; // in £m, e.g. 5.5
  totalPoints: number;
  eventPoints: number; // points scored in the current gameweek
  pointsPerGame: number;
  form: number;
  selectedByPercent: number;
  status: string;
  news: string;
  epNext: number; // expected points next GW
}

export interface SquadPlayer extends NormalPlayer {
  squadPosition: number; // 1..15
  isStarter: boolean; // positions 1..11
  isCaptain: boolean;
  isViceCaptain: boolean;
  multiplier: number;
}

export function normalizePlayer(
  el: FplElement,
  teamShortById: Map<number, string>,
): NormalPlayer {
  return {
    id: el.id,
    name: el.web_name,
    fullName: `${el.first_name} ${el.second_name}`.trim(),
    teamId: el.team,
    teamShort: teamShortById.get(el.team) ?? "?",
    position: ELEMENT_TYPE_TO_POSITION[el.element_type],
    price: el.now_cost / 10,
    totalPoints: el.total_points,
    eventPoints: el.event_points,
    pointsPerGame: Number(el.points_per_game) || 0,
    form: Number(el.form) || 0,
    selectedByPercent: Number(el.selected_by_percent) || 0,
    status: el.status,
    news: el.news,
    epNext: Number(el.ep_next) || 0,
  };
}

export function buildTeamShortMap(boot: BootstrapStatic): Map<number, string> {
  return new Map(boot.teams.map((t) => [t.id, t.short_name]));
}

export function buildPlayerMap(boot: BootstrapStatic): Map<number, FplElement> {
  return new Map(boot.elements.map((e) => [e.id, e]));
}

/** Joins a manager's picks with player detail into a renderable squad. */
export function normalizeSquad(
  picks: EntryPicksResponse,
  boot: BootstrapStatic,
): SquadPlayer[] {
  const teamShort = buildTeamShortMap(boot);
  const players = buildPlayerMap(boot);

  return picks.picks
    .map((p) => {
      const el = players.get(p.element);
      if (!el) return null;
      const base = normalizePlayer(el, teamShort);
      return {
        ...base,
        squadPosition: p.position,
        isStarter: p.position <= 11,
        isCaptain: p.is_captain,
        isViceCaptain: p.is_vice_captain,
        multiplier: p.multiplier,
      } satisfies SquadPlayer;
    })
    .filter((x): x is SquadPlayer => x !== null)
    .sort((a, b) => a.squadPosition - b.squadPosition);
}

/** Current or next gameweek id from bootstrap. Falls back to 1. */
export function activeGameweek(boot: BootstrapStatic): number {
  const current = boot.events.find((e) => e.is_current);
  if (current) return current.id;
  const next = boot.events.find((e) => e.is_next);
  if (next) return next.id;
  return 1;
}
