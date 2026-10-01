"use server";

// Mutations for the prediction game: saving picks, creating/joining leagues.

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { freezeQuestions } from "@/lib/predict/server";

export type ActionResult =
  | { error: string }
  | { ok: true; code?: string; id?: string };

function randomCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/** Persist a signed-in user's picks for a gameweek (and freeze the questions). */
export async function savePicks(
  gw: number,
  picks: Record<string, number>,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { error: "Sign-in isn't set up yet." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save your predictions." };

  await freezeQuestions(gw).catch(() => {});

  const rows = Object.entries(picks).map(([question_id, element_id]) => ({
    user_id: user.id,
    gw,
    question_id,
    element_id,
  }));
  if (rows.length === 0) return { ok: true };

  const { error } = await supabase
    .from("prediction_picks")
    .upsert(rows, { onConflict: "user_id,gw,question_id" });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function createLeague(name: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { error: "Sign-in isn't set up yet." };
  const clean = name.trim().slice(0, 40);
  if (!clean) return { error: "Give your league a name." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to create a league." };

  const code = randomCode();
  const { data: league, error } = await supabase
    .from("prediction_leagues")
    .insert({ name: clean, code, owner: user.id })
    .select("id, code")
    .single();
  if (error || !league) return { error: error?.message ?? "Could not create." };

  const displayName = (user.email ?? "player").split("@")[0];
  await supabase.from("prediction_league_members").insert({
    league_id: league.id,
    user_id: user.id,
    display_name: displayName,
  });

  revalidatePath("/predict");
  return { ok: true, code: league.code, id: league.id };
}

export async function joinLeague(code: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { error: "Sign-in isn't set up yet." };
  const clean = code.trim().toUpperCase();
  if (clean.length < 4) return { error: "Enter a valid invite code." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to join a league." };

  const { error } = await supabase.rpc("join_league_by_code", {
    join_code: clean,
  });
  if (error) return { error: error.message };

  revalidatePath("/predict");
  return { ok: true };
}
