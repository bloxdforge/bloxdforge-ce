# PlanetBloxd — Supabase

PlanetBloxd uses a single Supabase project as its backend:

- **Project ref:** `rubkszgqpjjlsbadoxur`
- **API URL:** `https://rubkszgqpjjlsbadoxur.supabase.co`

The app reads the following environment variables (already configured on Vercel for the
`planet-bloxd` project and in `.env.local` for local development):

| Variable                       | Used by            | Notes                                          |
| ------------------------------ | ------------------ | ---------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`     | Browser + Server   | Project URL. Safe to expose.                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`| Browser + Server   | Publishable/anon key. RLS protects your data.  |
| `SUPABASE_DB_URL`              | Server tooling     | Direct Postgres connection string (secret).    |

## Applying the schema

The schema (tables, RLS policies, triggers, and storage buckets) lives in
[`migrations/0001_init.sql`](./migrations/0001_init.sql). Apply it with **one** of:

1. **Supabase SQL Editor** — paste the file's contents and run it, or
2. **Supabase CLI** —
   ```bash
   supabase link --project-ref rubkszgqpjjlsbadoxur
   supabase db push
   ```

The statement is idempotent (`IF NOT EXISTS` / `ON CONFLICT DO NOTHING`), so re-running is safe.

## Data model

| Table             | Purpose                                                       |
| ----------------- | ------------------------------------------------------------- |
| `profiles`        | 1:1 with `auth.users`; username, display name, avatar, bio.   |
| `assets`          | Community uploads: `pack`, `script`, `model`, `world`, `shader`. |
| `asset_likes`     | Which users liked which assets.                                |
| `asset_comments`  | Comments on assets.                                           |
| `follows`         | User-to-user follows.                                         |

Storage buckets: `assets` (public) and `avatars` (public, 5 MB limit).

## Authentication

PlanetBloxd uses passwordless **magic-link** sign-in (`supabase.auth.signInWithOtp`). Configure
Auth in the Supabase dashboard:

- **Site URL:** `https://planet-bloxd.vercel.app`
- **Redirect URLs:** add `https://planet-bloxd.vercel.app/**` and `http://localhost:3000/**` for local dev.

## Graceful degradation

If Supabase is not configured, the app still works fully offline:

- `lib/supabase/config.ts` exposes `isSupabaseConfigured`.
- `getSupabaseBrowser()` / `getSupabaseServer()` return `null` when unconfigured.
- The sign-in UI is hidden, and `/api/community` returns `{ configured: false, assets: [] }`.

## API

- `GET  /api/community?type=pack` — list public assets (read-through Supabase).
- `POST /api/community` — create an asset (requires a signed-in user).
