# Through Vacations (`web/`) — Security Audit & Agent Handoff

This document summarizes the completed Cloudflare `security-audit` (`standard` profile) on `web/`, all security fixes already implemented and verified, and the exact remaining tasks for the next AI agent or operator to finish.

---

## 1. Context & Audit Artifacts

- **Target Repository:** `web/` (`throughvacations.com` — Next.js 16.4.6, React 19.3.0, Better Auth 1.7.29, Drizzle ORM, Cloudflare Workers via `@opennextjs/cloudflare`, Cloudflare D1 `TRAVEL_DB`)
- **Baseline Commit:** `44e2d68abb3beb4e0931760260f43c4fbc86b682` (dirty worktree with pre-existing UI/CSS edits + `app/hero-preview/`)
- **Full Audit Run (`~/security-audit-skill/through-vacations/run-1/`):**
  - `REPORT.md` — Executive summary, confirmed findings table, `NEEDS VALIDATION` table, hardening notes, coverage summary
  - `FINDINGS-DETAIL.md` — Full traces, bounded local reproductions, and remediations for medium/high findings
  - `NEEDS-VALIDATION.md` — Detailed deployment/edge blockers and owner-observed validation plans
  - `findings.json` — `17` schema-validated records (`10` `confirmed`, `7` `needs_validation`)
  - `coverage-ledger.json` — `19` deterministic coverage units across 3 waves (`Final-Clean Coverage Critic` passed with `stop: true`)

---

## 2. What Has Already Been Done & Verified

All **10 confirmed vulnerabilities** and **source-fixable hardening / `needs_validation` defenses** have been implemented in `web/`:

### A. Authentication, Secrets & Admin Guards
- **`lib/auth/server.ts`:**
  - Removed `process.env.BETTER_AUTH_SECRET` fallback in non-development (`NODE_ENV !== "development"` now fails closed if Worker binding `env.BETTER_AUTH_SECRET` is missing, preventing OpenNext build-time `.env.local` placeholder leakage).
  - Added `advanced.ipAddress.ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"]` so Better Auth rate limiting uses Cloudflare's real client IP instead of collapsing multi-hop/headerless requests into `"no-trusted-ip"`.
  - Set `storeOTP: "hashed"` in `emailOTP()` so 6-digit OTPs are not stored in plaintext in D1 `verification`.
  - Disabled unused password-reset endpoints via `disabledPaths: ["/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password"]`.
  - Added `requireEmailVerification: true` to `socialProviders.google` and enforced `user.emailVerified === true` inside `isTeamMember()`.
  - Gated `http://localhost:*` and `http://127.0.0.1:*` in `trustedOrigins` behind `NODE_ENV === "development"`.
  - Added `databaseHooks.user.update.before` (`isAllowedUserImage`) to reject `javascript:` or oversized/unsafe `user.image` payloads.
- **`components/auth/auth-form.tsx`:**
  - Hardened `safeRedirect()` to reject backslashes (`\`), ASCII control characters (`[\u0000-\u001f\u007f-\u009f]`), encoded slashes (`%2f`/`%5c`), origin mismatches, and dot-segment collapses (`/.//`, `/..//`) under WHATWG `URL` parsing.
- **`app/admin/invoice/[id]/page.tsx`:**
  - Added SSR `travelTeamAccess()` check matching `app/admin/website/page.tsx`.
- **`app/hero-preview/page.tsx`:**
  - Gated `/hero-preview` behind `if (process.env.NODE_ENV !== "development") notFound();`.

### B. Travel API, Booking Logic & Hold Expiry
- **`migrations/0007_hold_expiry.sql` (NEW MIGRATION — must be applied!):**
  - Updated `travel_departure_availability` SQLite view so `'held'` rows are only counted while `unixepoch(COALESCE(json_extract(r.details, '$.holdExpiresAt'), datetime(r.created_at, '+48 hours'))) >= unixepoch('now')`.
- **`lib/travel/db.ts` & `lib/travel/hold-monitor.ts`:**
  - Added `expireStaleHolds(db)` (invoked in `departures()`, `getActiveDepartureHold()`, and before departure-hold `insertRequest()`), and updated `runExpiredHoldCheck()` to cancel all expired `'held'` bookings (`status = 'cancelled'`) so seats return to availability and `travel_requests_one_active_per_departure` unlocks.
- **`app/api/travel/[resource]/route.ts` & `components/booking/booking-flow.tsx`:**
  - Filtered `GET /api/travel/packages` and `GET /api/travel/cms` for non-team callers (`published`/`active`/`enabled` only; team sessions still see drafts).
  - Enforced `group.travellerTypes` and a 10-seat cap on unpaid departure seat holds in `makeBooking`.
  - Enforced `minPax` and `pkg.validUntil` on `matchedTierPlan` in `makeBooking`.
  - Bound `POST /api/travel/booking` contact/notification email to verified `session.user.email` (rejecting mismatched `lead.email`), capped open non-departure bookings at 5 per user (`429`), and prevented silent overwrites of existing `travel_user_profiles` fields. Made email read-only for signed-in users in `BookingFlow`.

### C. Services API, Media Buffers, URL Safety & Exports
- **`lib/url-safety.ts` (NEW FILE):**
  - Added `isSafeHttpUrl(raw, allowRelative)` and `isSafeTestimonialPhoto(raw)` (allowing only `/media/...` paths without `.`/`..` traversal or `data:image/(webp|jpeg|png|avif);base64,...`).
- **`lib/travel/schemas.ts` & `app/api/services/route.ts` & `components/layout/newsletter.tsx`:**
  - Restricted `customerReviewInput.photos` (max 4, `<= 500 KB` UTF-8 JSON total) and `photoListSchema` (max 8, `<= 800 KB` UTF-8 JSON total) using `isSafeTestimonialPhoto`.
  - Closed subscriber email enumeration on `POST /api/services` (`kind=subscribe`) by returning uniform `200 { ok: true }` and uniform toast text.
  - Enforced `Content-Type: application/json` (`415` otherwise) on `PATCH /api/services`.
- **Client Sinks & Exports:**
  - `components/saved/saved-provider.tsx` & `lib/auth/client.ts`: Stopped writing authenticated D1 wishlists to `localStorage["tv-saved"]` and cleared `tv-saved` on merge and sign-out.
  - `lib/travel/csv-export.ts` & `lib/csv.ts`: Neutralized leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'` and quoted all CSV cells.
  - `lib/travel/calendar-ics.ts`: Escaped standalone `\r` in `escapeIcs`.
  - `components/profile/profile-dashboard.tsx`, `components/layout/contact-sync.tsx`, `components/journal/story-view.tsx`, `components/travel/testimonials-admin.tsx`, `components/services/testimonial-photos.tsx`, `components/services/testimonials-hero.tsx`: Enforced `isSafeHttpUrl` / `isSafeTestimonialPhoto` before rendering links/images.
  - `lib/travel/notify.ts` & `lib/travel/hold-monitor.ts`: Escaped `'` as `&#39;` in `esc()`, stripped CR/LF from subjects, and removed the 6-digit OTP from OTP email subjects.
- **`custom-worker.ts`:**
  - Blocked external `http(s)://` URLs on `/cdn-cgi/image/*` with `400`, added `X-Content-Type-Options: nosniff` + `Content-Security-Policy: default-src 'none'` on local `/cdn-cgi/image/*` responses, and added `.catch()` to `scheduled()`.

### D. Verification Already Run (Post-Final Edit)
- `./node_modules/.bin/tsc --noEmit --incremental false`: **0 errors**
- Targeted `eslint` across all 24 modified/created files: **0 errors, 0 warnings**
- Offline `bwrap --unshare-net --clearenv` (`NODE_ENV=production`) regression suite: **All 9 checks (`PASS 1`–`PASS 5`) passed** against in-memory SQLite (`migrations/0001`–`0007`), transpiled modules, Better Auth `v1.7.29`, and mocked `fetch`.

---

## 3. Remaining Work for Next Agent / Operator

Pick up from here in order:

### 1. Clean Up Pre-Existing Lint & Git State
- [ ] **Fix or remove `app/hero-preview/`:** Repo-wide `npm run lint` currently fails with 2 pre-existing `@next/next/no-html-link-for-pages` errors in untracked `app/hero-preview/heroes.tsx:40` and `app/hero-preview/preview.tsx:51`. Either convert those `<a>` tags to `<Link>` or remove `app/hero-preview/` if no longer needed.
- [ ] **Review & commit changes:** Inspect `git status` and `git diff` in `web/` (note there are pre-existing UI edits in `app/(site)/`, `app/globals.css`, `components/` alongside the security fixes).

### 2. Apply New D1 Migration & Verify Production User Data
- [ ] **Local D1:** Run `npx wrangler d1 migrations apply TRAVEL_DB --local` in `web/`.
- [ ] **Production D1:** Run `npx wrangler d1 migrations apply TRAVEL_DB --env production --remote` in `web/`.
- [ ] **Verify Team `email_verified`:** Because `isTeamMember()` now requires `user.emailVerified === true`, query production D1 (`through-vacations-prod`) to confirm every address in `TRAVEL_TEAM_EMAILS` / `ADMIN_EMAILS` has `email_verified = 1` in the `user` table.

### 3. Cloudflare Deployment, Secrets & Edge Controls (`NEEDS VALIDATION` Items)
- [ ] **Verify Worker Secrets:** Run `npx wrangler secret list --env production` and confirm `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` are set.
- [ ] **Clean Build & Deploy:** Build without `.env.local` in the build environment (`npm run build:cloudflare`), and deploy with `--env production` (`npx opennextjs-cloudflare deploy --config wrangler.jsonc --env production`). Also check Cloudflare Workers & Pages to confirm `through-vacations-preview` (`workers_dev: true`) is not left exposed unintentionally.
- [ ] **Configure Cloudflare WAF / Turnstile:** Add edge Rate Limiting and/or Turnstile challenges for:
  - `POST /api/auth/email-otp/*` & `/api/auth/sign-in/email-otp` (and optionally add durable D1/KV `rateLimit` storage in `lib/auth/server.ts` so limits do not reset across Worker isolates)
  - `POST /api/travel/quote`
  - `POST /api/travel/lookup`
  - `POST /api/services`
  Also monitor Resend account sending quotas/alerts.

### 4. Remaining Low-Priority Hardening Backlog
- [ ] **Add Zod schemas for admin CMS & package writes:** `POST /api/travel/cms` and `POST /api/travel/packages` in `app/api/travel/[resource]/route.ts` currently accept unvalidated JSON.
- [ ] **Enforce request kind in `POST /api/travel/trip-details`:** Match the kind check used by `POST /api/travel/requests` so booking-only statuses cannot be applied to quotes.
- [ ] **Paginate/bound `getCustomersDirectory()`** in `lib/travel/db.ts` (currently queries full tables without `LIMIT` or `IN` clauses).
- [ ] **Add `Content-Security-Policy` header** in `next.config.ts` (test thoroughly with Three.js/WebGL, Leaflet, and the inline `paletteScript` in `app/layout.tsx`).
- [ ] **Add an automated test script** in `web/package.json` (e.g., `node --test`) so security invariants run in CI/local checks.
