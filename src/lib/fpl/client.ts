// Server-side client for the official FPL API.
//
// Runs only on the server (API routes / server components) because:
//  - the FPL API blocks browser calls via CORS, and
//  - we cache responses so we don't hammer their servers.
//
// bootstrap-static is ~1.5MB and changes at most a few times a day (prices,
// news), so we cache it in-process for a few minutes. Manager/entry data is
// per-request and cached briefly.

import type {
  BootstrapStatic,
  EntryPicksResponse,
  EntrySummary,
  Fixture,
} from "./types";

const FPL_BASE = "https://fantasy.premierleague.com/api";

// A browser-like UA avoids some edge blocking on the FPL endpoints.
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
  Accept: "application/json",
};

interface CacheEntry<T> {
  value: T;
  expires: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

async function fetchJson<T>(path: string, ttlMs: number): Promise<T> {
  const key = path;
  const now = Date.now();
  const hit = cache.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expires > now) return hit.value;

  const res = await fetch(`${FPL_BASE}${path}`, {
    headers: HEADERS,
    // Next.js fetch cache off; we manage our own in-process cache.
    cache: "no-store",
  });

  if (!res.ok) {
    throw new FplError(
      `FPL API ${path} responded ${res.status}`,
      res.status,
    );
  }

  const value = (await res.json()) as T;
  cache.set(key, { value, expires: now + ttlMs });
  return value;
}

export class FplError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "FplError";
  }
}

const MIN = 60_000;

export function getBootstrap(): Promise<BootstrapStatic> {
  return fetchJson<BootstrapStatic>("/bootstrap-static/", 5 * MIN);
}

export function getFixtures(): Promise<Fixture[]> {
  return fetchJson<Fixture[]>("/fixtures/", 10 * MIN);
}

export function getEntry(entryId: number): Promise<EntrySummary> {
  return fetchJson<EntrySummary>(`/entry/${entryId}/`, 2 * MIN);
}

export function getEntryPicks(
  entryId: number,
  gameweek: number,
): Promise<EntryPicksResponse> {
  return fetchJson<EntryPicksResponse>(
    `/entry/${entryId}/event/${gameweek}/picks/`,
    2 * MIN,
  );
}

interface ElementSummary {
  history: { round: number; total_points: number }[];
}

/** A player's per-gameweek points history — used to settle predictions for
 *  any finished gameweek (not just the current one). */
export async function getElementPointsInGw(
  elementId: number,
  gameweek: number,
): Promise<number> {
  const data = await fetchJson<ElementSummary>(
    `/element-summary/${elementId}/`,
    10 * MIN,
  );
  return data.history
    .filter((h) => h.round === gameweek)
    .reduce((s, h) => s + h.total_points, 0);
}
