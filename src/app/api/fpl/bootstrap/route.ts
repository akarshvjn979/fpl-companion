// GET /api/fpl/bootstrap
// Returns a slimmed, normalized player list + teams + gameweeks for the client.

import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/fpl/client";
import {
  activeGameweek,
  buildTeamShortMap,
  normalizePlayer,
} from "@/lib/fpl/normalize";

export const revalidate = 0;

export async function GET() {
  try {
    const boot = await getBootstrap();
    const teamShort = buildTeamShortMap(boot);
    const players = boot.elements.map((e) => normalizePlayer(e, teamShort));

    return NextResponse.json({
      gameweek: activeGameweek(boot),
      events: boot.events.map((e) => ({
        id: e.id,
        name: e.name,
        deadline: e.deadline_time,
        isCurrent: e.is_current,
        isNext: e.is_next,
        finished: e.finished,
      })),
      teams: boot.teams.map((t) => ({
        id: t.id,
        name: t.name,
        short: t.short_name,
      })),
      players,
    });
  } catch (err) {
    const status = err instanceof Error && "status" in err ? 502 : 500;
    return NextResponse.json(
      { error: "Failed to load FPL data", detail: String(err) },
      { status },
    );
  }
}
