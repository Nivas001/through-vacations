# Through Vacations

A travel planning and booking-request website for **Through Vacations Destinations LLP**, a travel agency based in Puducherry, India. Travellers can explore domestic and international holidays, request a tailored itinerary, or hold seats on a scheduled group trip. The travel team uses a sign-in-protected desk to manage requests, departures and published content.

[Visit the live site](https://throughvacations.com/) · [Browse holidays](https://throughvacations.com/packages) · [Try Trip Shaper](https://throughvacations.com/trip-shaper)

[![Through Vacations homepage with the Phi Phi Islands hero and destination finder](docs/screenshots/home.webp)](https://throughvacations.com/)

## What the site does

| Feature | What you can do |
| --- | --- |
| [Holiday catalogue](https://throughvacations.com/packages) | Filter trips by destination, travel style, duration or month. Open an itinerary to explore day plans, available package tiers, inclusions and maps. |
| [Trip Shaper](https://throughvacations.com/trip-shaper) and [custom quotes](https://throughvacations.com/plan) | Choose a departure airport, dates, travellers and pace, then send the planning team a request for an itinerary and price. |
| [Upcoming departures](https://throughvacations.com/upcoming) | View published group trips and live seat availability. Sign in to hold seats and coordinate payment and confirmation with the team. |
| [My Trip](https://throughvacations.com/my-trip) and [Profile](https://throughvacations.com/profile) | Track requests, review trip details, save holidays and message the team. Guests can look up a request using its reference and the contact information they submitted. |
| Travel desk | Publish departures, review bookings and quotes, reply to travellers, record payments arranged with the team, and manage website content. The live operations desk is at `/admin/website`. |
| [Travel services](https://throughvacations.com/services) and [journal](https://throughvacations.com/journal) | Explore flight, passport and ground-handling services, travel stories and destination guides. |

## Screenshots

The screenshots show public pages from the live site. Select an image to open its page.

| Holiday catalogue | Package detail |
| --- | --- |
| [![Desktop holiday catalogue with trip cards and region, style, duration and month filters](docs/screenshots/packages.webp)](https://throughvacations.com/packages) | [![Shimla, Manali and Amritsar package with destination photography and trip facts](docs/screenshots/itinerary.webp)](https://throughvacations.com/packages/shimla-manali-amritsar) |

| Trip Shaper | Mobile catalogue |
| --- | --- |
| [![Trip Shaper's departure airport selector on a map of India](docs/screenshots/trip-shaper.webp)](https://throughvacations.com/trip-shaper) | [![Mobile holiday catalogue with trip cards, filters and bottom navigation](docs/screenshots/mobile.webp)](https://throughvacations.com/packages) |

## How it was built

- **Frontend.** Next.js 16 App Router, React 19 and TypeScript. Tailwind CSS 4 and shadcn/ui provide the shared interface. Motion, Leaflet and WebGL support the animated pages, maps and globe.
- **Catalogue and content.** The public site uses a bundled catalogue for prerendering. At runtime, the catalogue and content APIs read published edits from D1. The package repository merges stored edits with bundled destinations and itinerary defaults by slug.
- **Requests and availability.** The travel API validates submissions with Zod and stores references in Cloudflare D1. A D1 view calculates availability from capacity, offline bookings and active website holds or bookings. Database constraints enforce capacity during seat allocation.
- **Accounts and notifications.** Better Auth stores sessions and accounts in D1 through Drizzle ORM. It supports Google sign-in and one-time email codes. Resend handles email delivery when configured. The scheduled Worker checks expired holds and can notify the travel desk.
- **Hosting.** OpenNext runs the app on Cloudflare Workers. Wrangler configures the `TRAVEL_DB` binding, static assets, image handling, custom domain and scheduled job.

### Repository guide

| Path | Responsibility |
| --- | --- |
| [`app/(site)/`](app/%28site%29/) | Public pages, package and destination routes, trip planning and traveller accounts |
| [`app/admin/`](app/admin/) | Protected travel desk, content tools and invoice views |
| [`app/api/`](app/api/) | Auth, travel operations and service enquiry endpoints |
| [`components/`](components/) | Shared UI, catalogue, trip planner, forms and account screens |
| [`lib/data/`](lib/data/) and [`lib/mock/`](lib/mock/) | Catalogue and CMS access, bundled itineraries and editorial content |
| [`lib/travel/`](lib/travel/) and [`lib/auth/`](lib/auth/) | D1 queries, travel rules, request validation, notifications and authentication |
| [`migrations/`](migrations/) | D1 schema and migration history |
| [`wrangler.jsonc`](wrangler.jsonc), [`open-next.config.ts`](open-next.config.ts), [`custom-worker.ts`](custom-worker.ts) | Worker bindings, build adapter, cache and scheduled tasks |

## Run locally

Use **Node.js 22.12 or newer** and npm. From a fresh clone, install the locked dependencies and apply the D1 migrations to the local database.

```bash
git clone https://github.com/Nivas001/through-vacations.git
cd through-vacations
npm ci
npx wrangler d1 migrations apply TRAVEL_DB --local
```

Create an ignored `.env.local` file in the repository root. Use your own development account email if you need access to the live desk on your local machine.

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
TRAVEL_TEAM_EMAILS=desk@example.test
```

Start the server with `npm run dev` and open [localhost:3000](http://localhost:3000). Visit `/plan` to try a guest quote or `/sign-in` to try account features. In local development, when Resend is unset, the email code is printed in the terminal running Next.js. A fresh database starts with no live group departures. Sign in with an approved email and publish a test departure from `/admin/website` to populate `/upcoming`.

### Common commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Next.js with local Cloudflare bindings |
| `npm run lint` | Run ESLint |
| `npm run build` | Build the Next.js app |
| `npm run build:cloudflare` | Build the OpenNext Worker and static assets |
| `npm run preview:cloudflare` | Preview the Cloudflare build locally |

## Cloudflare deployment

Use an account-specific Worker, custom domain and D1 database in [`wrangler.jsonc`](wrangler.jsonc). Keep a separate D1 database for each deployed environment. The public URL must be available to Next.js at build time. Put secrets in Worker secrets and use the same canonical origin for `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL`.

| Setting | Purpose |
| --- | --- |
| `TRAVEL_DB` | D1 binding for accounts, requests, content and departures |
| `BETTER_AUTH_SECRET` | Secret required by Better Auth in production |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL` | Auth origin and public site URL |
| `TRAVEL_TEAM_EMAILS`, `TRAVEL_TEAM_USER_IDS` | Comma-separated lists of approved team emails or user IDs |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Enable Google sign-in. Register `/api/auth/callback/google` on the site's origin as an authorised redirect URI. |
| `RESEND_API_KEY`, `RESEND_FROM`, `DESK_NOTIFY_EMAIL` | Enable email codes and notifications, set the verified sender and choose the desk notification address |

After configuring the intended production environment, apply its migrations, build the Worker, then deploy it.

```bash
npx wrangler d1 migrations apply TRAVEL_DB --env production --remote
NEXT_PUBLIC_SITE_URL=https://throughvacations.com npm run build:cloudflare
npm run deploy:cloudflare -- --env production
```

See the [OpenNext Cloudflare deployment guide](https://opennext.js.org/cloudflare/howtos/dev-deploy) for build and preview behaviour.

## Image credits

The [site credits](https://throughvacations.com/credits) and [image source manifest](lib/mock/image-sources.json) list photography sources and licences. The site uses Through Vacations branding, illustrative destination photography and decorative travel artwork.
