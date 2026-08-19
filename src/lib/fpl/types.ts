// Types for the official (unofficial) Fantasy Premier League API.
// Source: https://fantasy.premierleague.com/api/
// Only the fields we actually use are typed; the API returns many more.

export type Position = "GK" | "DEF" | "MID" | "FWD";

/** element_type -> position. FPL uses 1=GK, 2=DEF, 3=MID, 4=FWD. */
export const ELEMENT_TYPE_TO_POSITION: Record<number, Position> = {
  1: "GK",
  2: "DEF",
  3: "MID",
  4: "FWD",
};

export interface FplTeam {
  id: number;
  name: string;
  short_name: string;
  strength: number;
  strength_overall_home: number;
  strength_overall_away: number;
}

export interface FplElementType {
  id: number;
  singular_name_short: string; // GKP, DEF, MID, FWD
  squad_select: number;
  squad_min_play: number;
  squad_max_play: number;
}

export interface FplEvent {
  id: number;
  name: string; // "Gameweek 1"
  deadline_time: string;
  is_current: boolean;
  is_next: boolean;
  finished: boolean;
}

/** A player. `now_cost` is in tenths of a million (55 => £5.5m). */
export interface FplElement {
  id: number;
  code: number;
  first_name: string;
  second_name: string;
  web_name: string;
  team: number; // FplTeam.id
  element_type: number; // 1..4
  now_cost: number;
  total_points: number;
  event_points: number;
  points_per_game: string;
  form: string;
  selected_by_percent: string;
  minutes: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  bonus: number;
  ep_this: string | null; // expected points this GW
  ep_next: string | null; // expected points next GW
  status: string; // a=available, i=injured, d=doubtful, s=suspended, u=unavailable
  chance_of_playing_next_round: number | null;
  news: string;
}

export interface BootstrapStatic {
  events: FplEvent[];
  teams: FplTeam[];
  element_types: FplElementType[];
  elements: FplElement[];
}

export interface Fixture {
  id: number;
  event: number | null; // gameweek id
  team_h: number;
  team_a: number;
  team_h_difficulty: number;
  team_a_difficulty: number;
  kickoff_time: string | null;
  finished: boolean;
}

/** GET /entry/{id}/ — a manager's profile & season summary. */
export interface EntrySummary {
  id: number;
  player_first_name: string;
  player_last_name: string;
  name: string; // the team name
  summary_overall_points: number | null;
  summary_overall_rank: number | null;
  summary_event_points: number | null;
  current_event: number | null;
  favourite_team: number | null;
}

/** GET /entry/{id}/event/{gw}/picks/ — the squad picked for a GW. */
export interface EntryPick {
  element: number; // FplElement.id
  position: number; // 1..15 (1..11 starters, 12..15 bench)
  multiplier: number; // 0 bench, 1 normal, 2 captain, 3 triple-captain
  is_captain: boolean;
  is_vice_captain: boolean;
}

export interface EntryPicksResponse {
  active_chip: string | null;
  entry_history: {
    event: number;
    points: number;
    total_points: number;
    rank: number | null;
    event_transfers: number;
    bank: number; // tenths of a million
    value: number; // squad value, tenths of a million
  };
  picks: EntryPick[];
}
