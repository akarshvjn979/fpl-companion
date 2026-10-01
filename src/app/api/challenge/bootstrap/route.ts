// GET /api/challenge/bootstrap
// Current Challenge gameweek + decoded weekly twist + normalized players.

import { NextResponse } from "next/server";
import { getChallengeBootstrap } from "@/lib/challenge/client";
import {
  activeChallengeEvent,
  decodeTwist,
  normalizeChallengePlayers,
} from "@/lib/challenge/normalize";

export const revalidate = 0;

export async function GET() {
  try {
    const boot = await getChallengeBootstrap();
    const active = activeChallengeEvent(boot);
    return NextResponse.json({
      twist: decodeTwist(active),
      upcoming: boot.events
        .filter((e) => !e.finished)
        .slice(0, 5)
        .map((e) => ({ ...decodeTwist(e) })),
      players: normalizeChallengePlayers(boot),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to load Challenge data", detail: String(err) },
      { status: 502 },
    );
  }
}
