// Server-only prediction leaderboard logic: settling finished gameweeks and
// reading league boards. Safe to import from Server Components / actions.

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getBootstrap,
  getElementPointsInGw,
} from "@/lib/fpl/client";
import { buildTeamShortMap, normalizePlayer } from "@/lib/fpl/normalize";
import { buildQuestions } from "./questions";

export interface LeagueBoard {
  id: string;
  name: string;
  code: string;
  rows: { name: string; score: number; isMe: boolean }[];
}

export interface LeaderboardData {
  configured: boolean;
  signedIn: boolean;
  myScore: number;
  leagues: LeagueBoard[];
}

/** Freeze the option sets for a gameweek so scoring stays stable. */
export async function freezeQuestions(gw: number) {
  if (!isSupabaseConfigured()) return;
  const boot = await getBootstrap();
  const teamShort = buildTeamShortMap(boot);
  const players = boot.elements.map((e) => normalizePlayer(e, teamShort));
  const rows = buildQuestions(players).map((q) => ({
    gw,
    question_id: q.id,
    option_ids: q.options.map((o) => o.id),
  }));
  const supabase = await createClient();
  await supabase
    .from("prediction_questions")
    .upsert(rows, { onConflict: "gw,question_id", ignoreDuplicates: true });
}

/** For each finished, frozen-but-unsettled question, store the winning option
 *  (the one that scored the most points that gameweek). Best-effort. */
export async function settleFinishedGameweeks() {
  if (!isSupabaseConfigured()) return;
  const supabase = await createClient();
  const boot = await getBootstrap();
  const finished = new Set(
    boot.events.filter((e) => e.finished).map((e) => e.id),
  );
  if (finished.size === 0) return;

  const { data: questions } = await supabase
    .from("prediction_questions")
    .select("gw, question_id, option_ids")
    .in("gw", [...finished]);
  if (!questions?.length) return;

  const { data: settled } = await supabase
    .from("prediction_results")
    .select("gw, question_id")
    .in("gw", [...finished]);
  const done = new Set((settled ?? []).map((r) => `${r.gw}:${r.question_id}`));

  const inserts: { gw: number; question_id: string; winner_id: number }[] = [];
  for (const q of questions) {
    if (done.has(`${q.gw}:${q.question_id}`)) continue;
    let winner: number | null = null;
    let bestPts = -1;
    for (const id of q.option_ids as number[]) {
      const pts = await getElementPointsInGw(id, q.gw);
      if (pts > bestPts) {
        bestPts = pts;
        winner = id;
      }
    }
    if (winner != null && bestPts > 0) {
      inserts.push({ gw: q.gw, question_id: q.question_id, winner_id: winner });
    }
  }
  if (inserts.length) {
    await supabase
      .from("prediction_results")
      .upsert(inserts, { onConflict: "gw,question_id", ignoreDuplicates: true });
  }
}

export async function getLeaderboardData(): Promise<LeaderboardData> {
  const empty: LeaderboardData = {
    configured: isSupabaseConfigured(),
    signedIn: false,
    myScore: 0,
    leagues: [],
  };
  if (!isSupabaseConfigured()) return empty;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return empty;

  await settleFinishedGameweeks().catch(() => {});

  const { data: scoreData } = await supabase.rpc("my_prediction_score");
  const myScore = Number(scoreData ?? 0);

  const { data: memberships } = await supabase
    .from("prediction_league_members")
    .select("league_id")
    .eq("user_id", user.id);

  const leagues: LeagueBoard[] = [];
  for (const m of memberships ?? []) {
    const { data: league } = await supabase
      .from("prediction_leagues")
      .select("id, name, code")
      .eq("id", m.league_id)
      .single();
    if (!league) continue;

    const { data: board } = await supabase.rpc("league_leaderboard", {
      p_league: league.id,
    });
    leagues.push({
      id: league.id,
      name: league.name,
      code: league.code,
      rows: (board ?? []).map(
        (r: { user_id: string; display_name: string; score: number }) => ({
          name: r.display_name ?? "player",
          score: Number(r.score),
          isMe: r.user_id === user.id,
        }),
      ),
    });
  }

  return { configured: true, signedIn: true, myScore, leagues };
}
