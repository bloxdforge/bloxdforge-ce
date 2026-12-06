# PlanetBloxd Community Edition

PlanetBloxd is the all-in-one utility and resource platform for **Bloxd.io** — a free, browser-based
suite for creating texture packs, writing game scripts with AI assistance, remixing worlds, and sharing
community mods. This repository is the **Community Edition** of the PlanetBloxd web app.

> Some features may differ or be missing from the managed version because of sensitive information,
> intellectual property protection, or other reasons.

See `public/README.md` for instructions on setting up the required assets.

## Tech stack

- **Next.js 15** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4** (CSS-based theme tokens in `app/globals.css`)
- **Supabase** for auth, a Postgres database, and storage
  (project: `rubkszgqpjjlsbadoxur` — see [`supabase/README.md`](./supabase/README.md))
- **Monaco Editor** for the scripting workspace
- **Three.js** / `@react-three/fiber` for 3D model previews
- Deployed on **Vercel** (project: `planet-bloxd`)

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase credentials
npm run dev
```

The app runs without Supabase configured, but account features and the community data API are
disabled until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set.

## Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the dev server (Turbopack)         |
| `npm run build`   | Production build                         |
| `npm run start`   | Run the production build                 |
| `npm run lint`    | ESLint                                  |
| `npm run test`    | Jest unit tests                         |

## Branding

PlanetBloxd uses a cosmic violet/cyan identity. The primary brand color is `#7c5cff` (with `#9b7cff`
hover and `#6a3df0` accent) and a secondary cyan `#22d3ee`. See `app/globals.css` for the full token
set and `public/logo.svg` for the logo source.

## Supabase setup

See [`supabase/README.md`](./supabase/README.md) for the schema, Row Level Security policies, and how
to apply the migration to your PlanetBloxd Supabase project.

## License

PlanetBloxd Community Edition (khrotu) is licensed under the Apache License, Version 2.0.

Voxel Builder (nimadez) is licensed under the GNU General Public License, Version 3.0.

Monaco Editor (Microsoft) is licensed under the MIT License.
