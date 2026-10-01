// Central place to read Supabase env + decide whether auth is configured.
// The app is designed to run BEFORE keys are added: if Supabase isn't
// configured, auth UI shows a "not set up yet" state and the manual
// manager-ID entry still works.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}
