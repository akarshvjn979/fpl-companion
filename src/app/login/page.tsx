"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AuthResult,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
} from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const configured = isSupabaseConfigured();

  const action = mode === "signin" ? signInWithPassword : signUpWithPassword;
  const [state, formAction, pending] = useActionState<AuthResult | null, FormData>(
    action,
    null,
  );

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-6 text-sm text-muted hover:text-foreground">
        ← Back
      </Link>

      <h1 className="text-2xl font-bold">
        {mode === "signin" ? "Sign in" : "Create account"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        Sign in once and we&apos;ll remember your FPL team — no more hunting for
        your Manager ID.
      </p>

      {!configured && (
        <p className="mt-4 rounded-lg border border-pl-magenta/40 bg-surface p-3 text-xs text-pl-magenta">
          Auth isn&apos;t configured yet. Add your Supabase keys to{" "}
          <code>.env.local</code> (see AUTH_SETUP.md) to enable login. You can
          still use the app by entering your Manager ID on the home page.
        </p>
      )}

      {/* Google */}
      <form action={signInWithGoogle} className="mt-6">
        <button
          type="submit"
          disabled={!configured}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50"
        >
          <GoogleIcon /> Continue with Google
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>

      {/* Email + password */}
      <form action={formAction} className="space-y-3">
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-pl-cyan"
        />
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="Password"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-pl-cyan"
        />
        <button
          type="submit"
          disabled={!configured || pending}
          className="w-full rounded-lg bg-pl-magenta px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {pending
            ? "…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      {state && "error" in state && (
        <p className="mt-3 text-sm text-pl-magenta">{state.error}</p>
      )}
      {state && "ok" in state && mode === "signup" && (
        <p className="mt-3 text-sm text-pl-green">
          Check your email to confirm your account, then sign in.
        </p>
      )}

      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="mt-5 text-sm text-muted hover:text-foreground"
      >
        {mode === "signin"
          ? "New here? Create an account"
          : "Already have an account? Sign in"}
      </button>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.6l-6.5 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C40.9 35.7 44 30.4 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}
