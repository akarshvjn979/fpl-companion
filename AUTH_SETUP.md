# Auth setup (Supabase + Google)

The login code is already built. To make it live you need a free Supabase
project and (for the Google button) a Google OAuth client. These steps involve
creating accounts and handling secrets, so they're on your side — follow the
checklist below and the login works.

Until you do this, the app still runs: users can enter their Manager ID
manually. Login/"Save my team" is simply disabled.

---

## 1. Create a Supabase project (2 min)

1. Go to **https://supabase.com** → sign in → **New project**.
2. Pick a name + a database password (save it somewhere).
3. When it's ready, go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** key

## 2. Add the keys locally

Create `.env.local` in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

Restart `npm run dev` after editing env files.

## 3. Create the database tables

In Supabase: **SQL Editor → New query**, paste the contents of
[`supabase/schema.sql`](supabase/schema.sql), and **Run**. This creates the
`profiles` table (with row-level security), the sign-up trigger, and the
**prediction game tables** (picks, results, and mini-leagues + their scoring
functions). The script is idempotent — safe to re-run after updates.

## 4. (Email/password) — nothing extra needed

Email/password sign-up works out of the box. By default Supabase sends a
confirmation email. To skip that during testing:
**Authentication → Providers → Email → turn off "Confirm email"**.

## 5. (Google button) Enable Google sign-in

1. **Google Cloud Console** (https://console.cloud.google.com) → create/select a
   project → **APIs & Services → Credentials → Create credentials → OAuth client
   ID → Web application**.
2. Under **Authorized redirect URIs** add the callback Supabase shows you:
   `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.
4. In Supabase: **Authentication → Providers → Google** → paste the Client ID +
   secret → **Enable**.

## 6. Redirect URLs

In Supabase **Authentication → URL Configuration**, add your app URLs to
**Redirect URLs**:
- `http://localhost:3000/auth/callback` (local dev)
- your production URL + `/auth/callback` (when you deploy)

---

That's it. Sign up, sign in, click **Save my team**, and your FPL team
auto-loads on every future visit.
