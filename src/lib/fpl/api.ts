// Client-side fetch helpers + response types for our own /api/fpl routes.

import type { NormalPlayer, SquadPlayer } from "./normalize";

export type { NormalPlayer, SquadPlayer };

export interface BootstrapResponse {
  gameweek: number;
  events: {
    id: number;
    name: string;
    deadline: string;
    isCurrent: boolean;
    isNext: boolean;
    finished: boolean;
  }[];
  teams: { id: number; name: string; short: string }[];
  players: NormalPlayer[];
}

export interface EntryResponse {
  gameweek: number;
  manager: {
    id: number;
    managerName: string;
    teamName: string;
    overallPoints: number | null;
    overallRank: number | null;
    gwPoints: number | null;
    favouriteTeam: number | null;
  };
  history: {
    bank: number;
    squadValue: number;
    freeTransfers: number | null;
  } | null;
  squad: SquadPlayer[] | null;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }
  return body as T;
}

export function fetchBootstrap(): Promise<BootstrapResponse> {
  return getJson<BootstrapResponse>("/api/fpl/bootstrap");
}

export function fetchEntry(entryId: number): Promise<EntryResponse> {
  return getJson<EntryResponse>(`/api/fpl/entry/${entryId}`);
}

/** Pull a manager ID out of a raw ID or a pasted FPL URL. */
export function parseManagerId(input: string): number | null {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  // e.g. https://fantasy.premierleague.com/entry/12345/event/1
  const m = trimmed.match(/entry\/(\d+)/);
  if (m) return Number(m[1]);
  return null;
}
