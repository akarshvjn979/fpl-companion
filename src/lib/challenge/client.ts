// Server-side client for the FPL Challenge API.
// Separate game, separate host: https://fplchallenge.premierleague.com/api/
// Read-only + cached, same pattern as the classic FPL client.

import type { FplElement, FplElementType, FplTeam } from "@/lib/fpl/types";

const CH_BASE = "https://fplchallenge.premierleague.com/api";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
  Accept: "application/json",
};

/** Per-gameweek override that defines the weekly "twist". */
export interface ChallengeOverrides {
  rules: {
    squad_squadplay: number; // players that score (6)
    squad_squadsize: number; // players to pick (6)
    squad_total_spend: number; // budget (9999 => effectively none)
    squad_team_limit: number; // max players from one club (varies weekly)
  };
  scoring: Record<string, number>;
  element_types: {
    id: number;
    singular_name_short: string; // GKP/DEF/MID/FWD
    squad_min_select: number;
    squad_max_select: number;
  }[];
}

export interface ChallengeEvent {
  id: number;
  name: string;
  deadline_time: string;
  finished: boolean;
  is_current: boolean;
  is_next: boolean;
  average_entry_score: number;
  most_selected: number | null;
  most_captained: number | null;
  top_element: number | null;
  overrides: ChallengeOverrides;
}

export interface ChallengeBootstrap {
  events: ChallengeEvent[];
  teams: FplTeam[];
  element_types: FplElementType[];
  elements: FplElement[];
}

interface CacheEntry<T> {
  value: T;
  expires: number;
}
const cache = new Map<string, CacheEntry<unknown>>();

async function fetchJson<T>(path: string, ttlMs: number): Promise<T> {
  const now = Date.now();
  const hit = cache.get(path) as CacheEntry<T> | undefined;
  if (hit && hit.expires > now) return hit.value;

  const res = await fetch(`${CH_BASE}${path}`, {
    headers: HEADERS,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Challenge API ${path} responded ${res.status}`);

  const value = (await res.json()) as T;
  cache.set(path, { value, expires: now + ttlMs });
  return value;
}

export function getChallengeBootstrap(): Promise<ChallengeBootstrap> {
  return fetchJson<ChallengeBootstrap>("/bootstrap-static/", 5 * 60_000);
}
