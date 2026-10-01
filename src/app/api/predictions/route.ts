// GET /api/predictions
// Weekly prediction questions built from live FPL data, plus the current GW
// deadline and whether it has finished (so the client can resolve answers).

import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/fpl/client";
import { buildTeamShortMap, normalizePlayer } from "@/lib/fpl/normalize";
import { activeGameweek } from "@/lib/fpl/normalize";
import { buildQuestions } from "@/lib/predict/questions";

export const revalidate = 0;

export async function GET() {
  try {
    const boot = await getBootstrap();
    const gw = activeGameweek(boot);
    const event = boot.events.find((e) => e.id === gw);
    const teamShort = buildTeamShortMap(boot);
    const players = boot.elements.map((e) => normalizePlayer(e, teamShort));

    return NextResponse.json({
      gameweek: gw,
      gameweekName: event?.name ?? `Gameweek ${gw}`,
      deadline: event?.deadline_time ?? null,
      finished: event?.finished ?? false,
      questions: buildQuestions(players),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to build predictions", detail: String(err) },
      { status: 502 },
    );
  }
}
