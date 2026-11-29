# Tracker

Short links with visitor locations. Sign in with Google, get a personal code, and
every link you create lives at:

```
https://your-domain.com/<your-code>/<link-name>
          e.g.  /k7m2qx9a/summer-promo
```

When someone opens a link they see who shared it, where it goes and exactly what
will be shared. They can **share their location** or **continue without sharing**.
You see everyone who shared on a map, with full detail per visitor.

## Features

- **Google-only sign-in** — no passwords. First sign-in creates the account and a
  unique 8-character code (e.g. `k7m2qx9a`) that prefixes all of that user's links.
- **Per-user link names** — two users can both have `/promo`; each is under their own code.
- **Admin dashboard** — overview with stats and a 14-day chart, link manager
  (search, filter, sort, pause/resume, edit destination, delete), live
  name-availability check, copy-to-clipboard, toasts, loading skeletons, mobile layout.
- **Visitor detail** — for each visitor: place, city, region, country, coordinates,
  accuracy (drawn as a circle on the map), altitude, device, browser, OS, language,
  timezone, referrer and time (in your local timezone).
- **Explore & export** — filter by time range / device / country / shared-or-not,
  search, per-country and per-device breakdowns, CSV export.
- **Privacy-first visitor page** — clear disclosure, an equal-weight
  "Continue without sharing" button, no IP address stored.

## Setup

```bash
npm install
cp .env.example .env.local     # then fill it in
npm run dev
```

### Google OAuth

1. Open <https://console.cloud.google.com/apis/credentials> → **Create credentials → OAuth client ID** → *Web application*.
2. Add **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://YOUR-DOMAIN/api/auth/google/callback`
3. Copy the client ID / secret into `.env.local` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
4. In production also set `APP_URL=https://YOUR-DOMAIN`.

### Upgrading an existing database

Older versions used email + password and globally-unique link names.

```bash
node --env-file=.env.local scripts/migrate-indexes.mjs
```

- Existing accounts are matched by email on first Google sign-in, keep all their
  links and visits, and receive a unique code.
- **Old links change address:** `/<name>` → `/<your-code>/<name>`. The dashboard shows the new URL.
- Old visits keep working but have no country/browser details (only newly recorded ones do).
- Old password hashes remain in the database unused; they can be removed with
  `db.users.updateMany({}, { $unset: { password: "" } })`.

## Project layout

| Path | Purpose |
| --- | --- |
| `app/[userCode]/[code]` | Public visitor page (consent + redirect) |
| `app/dashboard/*` | Admin: overview, links, link detail, visitors |
| `app/api/auth/google/*` | Google OAuth (authorization-code flow, CSRF `state`) |
| `app/api/short-links` | Create / list / pause / edit / delete links |
| `app/api/visit` | Records a visit (shared or skipped) |
| `components/dashboard/*` | Shell, dialogs, map, visitor explorer |
| `lib/stats.ts` | Aggregations for the dashboard |

## Notes

- Place names come from OpenStreetMap Nominatim (`REVERSE_GEOCODE=false` disables it).
  Their usage policy limits heavy use; use a paid/self-hosted geocoder at scale.
- The visit endpoint has a small in-memory rate limit per server instance.
  Use a shared store (e.g. Redis) if you run several instances.
- The dashboard loads the latest 1,000 visits per page; counts always reflect everything.
