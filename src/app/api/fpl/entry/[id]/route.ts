// GET /api/fpl/entry/[id]
// Loads a manager's profile + their squad for the active gameweek,
// joined with full player detail so the client can render it directly.

import { NextRequest, NextResponse } from "next/server";
import { getBootstrap, getEntry, getEntryPicks } from "@/lib/fpl/client";
import { activeGameweek, normalizeSquad } from "@/lib/fpl/normalize";

export const revalidate = 0;

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const entryId = Number(id);

  if (!Number.isInteger(entryId) || entryId <= 0) {
    return NextResponse.json(
      { error: "Invalid manager ID. It should be a positive number." },
      { status: 400 },
    );
  }

  try {
    const boot = await getBootstrap();
    const gw = activeGameweek(boot);

    // Profile first — this 404s cleanly for unknown IDs.
    const entry = await getEntry(entryId);

    // Picks can 404 before a manager has set a team for the GW; tolerate it.
    let squad = null;
    let history = null;
    try {
      const picks = await getEntryPicks(entryId, gw);
      squad = normalizeSquad(picks, boot);
      history = picks.entry_history;
    } catch {
      // squad stays null — manager exists but no team for this GW yet.
    }

    return NextResponse.json({
      gameweek: gw,
      manager: {
        id: entry.id,
        managerName:
          `${entry.player_first_name} ${entry.player_last_name}`.trim(),
        teamName: entry.name,
        overallPoints: entry.summary_overall_points,
        overallRank: entry.summary_overall_rank,
        gwPoints: entry.summary_event_points,
        favouriteTeam: entry.favourite_team,
      },
      history: history
        ? {
            bank: history.bank / 10,
            squadValue: history.value / 10,
            freeTransfers: null, // not exposed here; computed later if needed
          }
        : null,
      squad,
    });
  } catch (err) {
    const status = err instanceof Error && "status" in err ? Number((err as { status: number }).status) : 500;
    if (status === 404) {
      return NextResponse.json(
        { error: `No FPL manager found with ID ${entryId}.` },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { error: "Failed to load manager", detail: String(err) },
      { status: 502 },
    );
  }
}
