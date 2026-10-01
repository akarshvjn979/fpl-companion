// Reads the current signed-in user and their linked FPL manager ID.
// Safe to call when auth isn't configured (returns nulls).

import { createClient } from "./server";
import { isSupabaseConfigured } from "./config";

export interface SessionProfile {
  userId: string | null;
  email: string | null;
  fplManagerId: number | null;
}

export async function getSessionProfile(): Promise<SessionProfile> {
  const empty: SessionProfile = {
    userId: null,
    email: null,
    fplManagerId: null,
  };
  if (!isSupabaseConfigured()) return empty;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return empty;

  const { data: profile } = await supabase
    .from("profiles")
    .select("fpl_manager_id")
    .eq("id", user.id)
    .single();

  return {
    userId: user.id,
    email: user.email ?? null,
    fplManagerId: profile?.fpl_manager_id ?? null,
  };
}
