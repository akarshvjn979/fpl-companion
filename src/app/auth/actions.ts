"use server";

// Server actions for auth + linking the user's FPL manager ID.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthResult = { error: string } | { ok: true };

export async function signInWithPassword(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Auth is not configured yet." };
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/");
}

export async function signUpWithPassword(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Auth is not configured yet." };
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: error.message };
  return { ok: true }; // caller shows "check your email to confirm"
}

export async function signInWithGoogle() {
  if (!isSupabaseConfigured()) return;
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error) return;
  if (data.url) redirect(data.url);
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

/** Saves the user's FPL manager ID to their profile (one-time link). */
export async function linkFplId(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Auth is not configured yet." };
  const raw = String(formData.get("fplId") ?? "").trim();
  const match = raw.match(/(\d+)/);
  const fplId = match ? Number(match[1]) : NaN;
  if (!Number.isInteger(fplId) || fplId <= 0) {
    return { error: "Enter a valid numeric FPL Manager ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase
    .from("profiles")
    .update({ fpl_manager_id: fplId })
    .eq("id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/");
  return { ok: true };
}
