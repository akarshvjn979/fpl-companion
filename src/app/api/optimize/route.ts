// GET /api/optimize
// Builds the optimal 15 + best XI + captain from live FPL data.

import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/fpl/client";
import { buildTeamShortMap, normalizePlayer } from "@/lib/fpl/normalize";
import { optimizeSquad } from "@/lib/optimize/squad";

export const revalidate = 0;

export async function GET() {
  try {
    const boot = await getBootstrap();
    const teamShort = buildTeamShortMap(boot);
    const players = boot.elements.map((e) => normalizePlayer(e, teamShort));
    const result = optimizeSquad(players);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to build squad", detail: String(err) },
      { status: 502 },
    );
  }
}
