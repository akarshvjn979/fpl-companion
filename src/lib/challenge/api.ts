// Client-side fetch + types for our /api/challenge routes.

import type { ChallengePlayer, ChallengeTwist } from "./normalize";

export type { ChallengePlayer, ChallengeTwist };

export interface ChallengeResponse {
  twist: ChallengeTwist;
  upcoming: ChallengeTwist[];
  players: ChallengePlayer[];
}

export async function fetchChallenge(): Promise<ChallengeResponse> {
  const res = await fetch("/api/challenge/bootstrap");
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status})`);
  return body as ChallengeResponse;
}

export const CHALLENGE_URL = "https://fplchallenge.premierleague.com/";
