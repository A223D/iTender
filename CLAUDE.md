# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # Run ESLint
node scripts/generate-seo-assets.mjs  # Regenerate favicon/app icon/OG assets
```

No test suite is configured.

## What This App Is

**Scout** — a marketplace connecting small businesses with micro-influencer creators for paid and in-kind collaborations. Two distinct user types, both on this web app: **businesses** (post campaigns, review applicants, message matched creators) and **creators** (discover campaigns, apply with a pitch, chat, deliver, rate). The creator side is **mobile-first**. The old Flutter mobile app (`ambe`) is retired; it shared this Supabase project.

**One role per account.** An email is either a creator or a business (`users.role`), chosen at sign-up and never changed; switching means deleting the account. Rules live in [src/lib/roles.ts](src/lib/roles.ts).

## Architecture

**Stack**: Next.js App Router · TypeScript · Supabase (Postgres + Auth + Storage + Realtime) · TailwindCSS · Radix UI · Resend (email)

### Supabase Client Pattern

Three separate clients — always use the right one:

- [src/utils/supabase/client.ts](src/utils/supabase/client.ts) — browser client (use in `"use client"` components)
- [src/utils/supabase/server.ts](src/utils/supabase/server.ts) — server client with cookie handling (use in Server Components, Route Handlers, Server Actions)
- [src/utils/supabase/service.ts](src/utils/supabase/service.ts) — service-role client (bypasses RLS; only for admin API routes)

### Auth Flow

`/login` (email OTP; `?role=creator|business` opens sign-up with the role picked) → `signInUser()` in [src/lib/user-auth.ts](src/lib/user-auth.ts) (also used by `/auth/callback`):
- existing role + different pick → signed out, `/login?error=role_conflict&existing=…`
- no role + pick → `users` row created with that role
- no role + no pick → `/welcome` to choose
- then home (`/creator` or `/dashboard`) or onboarding (`/onboarding/creator|business`).

`/home` redirects any signed-in user by role. Each area's layouts call `requireRole()` ([src/lib/session.ts](src/lib/session.ts)) so creators can't open business pages and vice versa.

### Creator Portal

Routes under `src/app/creator/` (feed, `campaigns/[id]`, `brands/[id]`, `chats`, `chats/[matchId]`, `profile`, `profile/edit`, `settings`) plus `/onboarding/creator`. Shell: see Responsive layout. Rules: feed ordering [src/lib/feed.ts](src/lib/feed.ts), profile/pitch validation [src/lib/creator-profile.ts](src/lib/creator-profile.ts), delivery/rating [src/lib/collab.ts](src/lib/collab.ts). The chat ([src/components/matches/chat-view.tsx](src/components/matches/chat-view.tsx)) is shared by both roles. Applying = `swipes` row (`direction`, `pitch`); accepting = `matches` row.

### Launch Mode

[src/lib/launch.ts](src/lib/launch.ts) controls how open the app is. `NEXT_PUBLIC_APP_OPEN` (businesses) and `NEXT_PUBLIC_CREATORS_OPEN` (creators) open sign-up per role; closed roles go to `/waitlist`, which is retired (redirects to `/login`) when both are open. `NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON=true` requires a 100% coupon to publish (default: free). Use `getStartedHref()` / `canPublishCampaign()` instead of hard-coding destinations or rules.

**Publishing is server-only.** The database refuses campaigns created (or set live) by users directly; the wizard calls `POST /api/campaigns/publish`, which runs `publish_campaign()` ([migration](supabase/migrations/20261221150000_coupon_paywall.sql)) to check and spend the coupon in one transaction. Coupons are readable only by the server.

User role is stored in the `users` table (`role: 'business' | 'creator'`). The audience/role toggle on the homepage uses a `scout_audience` cookie, handled in [src/lib/audience.ts](src/lib/audience.ts).

### Key Data Models

Defined in [src/types/models.ts](src/types/models.ts) and [src/types/jobs.ts](src/types/jobs.ts):

- `users` → `business_profiles` / `creator_profiles` (1:1)
- `campaigns` (owned by `business_profiles.id`)
- `matches` (campaign × creator; has `status`)
- `messages` (belong to a `match`)

Campaign creation is a 3-step wizard: [src/components/campaigns/steps/](src/components/campaigns/steps/) — Step 1 (basics), Step 2 (content requirements), Step 3 (compensation/deadline). Orchestrated by [src/components/campaigns/campaign-builder-form.tsx](src/components/campaigns/campaign-builder-form.tsx).

### Real-time

Supabase Realtime subscriptions are used for:
- In-app notifications ([src/components/notifications/](src/components/notifications/))
- Live chat in [src/components/matches/chat-view.tsx](src/components/matches/chat-view.tsx)

Always open channels with `openLiveChannel()` ([src/lib/live-channel.ts](src/lib/live-channel.ts)), never `.subscribe()` directly: a channel that joins before the session is attached is anonymous and silently receives nothing. `NotificationListener` is mounted for every signed-in page of both roles (`BusinessArea`, creator layout).

### API Routes

Located in [src/app/api/](src/app/api/):
- `send-welcome` / `validate-coupon` / `campaigns/publish` — business logic endpoints
- `users/delete` — cascading account deletion via service-role client
- `webhooks/supabase/new-match` — DB webhook on `matches` INSERT; emails the creator at once
- `cron/email-notices` — called every 5 minutes by a Supabase job; sends the grouped message and application emails

Sign-in code emails are sent by Supabase Auth; their templates are in [supabase/templates/](supabase/templates/) (pasted into the Supabase dashboard). `/llms.txt` summarises Scout for AI tools.

Email sending uses Resend; templates live in [src/lib/email.ts](src/lib/email.ts). `RESEND_FROM_EMAIL` must be on a domain verified in Resend: a `resend.dev` sender only delivers to the Resend account owner. Refused emails throw (webhook and cron routes return 500).

**Never email per chat message or per application.** `due_message_emails()` and `due_application_emails()` ([migration](supabase/migrations/20261221140000_grouped_emails.sql)) decide what is due: one email per chat after 15 unread minutes, silent until the chat is opened; one email of new applicants per business, at most daily. [src/lib/email-notices.ts](src/lib/email-notices.ts) sends them and records them in `email_notices`. The SQL is tested on in-memory Postgres (`tests/unit/lib/grouped-emails-sql.test.ts`). `match_reads.last_read_at` must stay the server time of the newest message seen, written only while the chat is visible.

A trigger on `auth.users` creates the `users` row at sign-up with role `pending` and the email username as `name`. Use `realName()` ([src/lib/person-name.ts](src/lib/person-name.ts)) before showing or prefilling it.

### SEO

Shared SEO constants and helpers live in [src/lib/seo.ts](src/lib/seo.ts). The root layout declares global metadata, app icons, manifest, OpenGraph/Twitter defaults, Apple web app metadata, and Organization/WebSite/WebApplication JSON-LD. Metadata routes are [src/app/robots.ts](src/app/robots.ts), [src/app/sitemap.ts](src/app/sitemap.ts), and [src/app/manifest.ts](src/app/manifest.ts).

Public, indexable pages: `/`, `/discover-campaigns` (+ `/discover-campaigns/[id]` with JobPosting data), `/for-creators`, `/for-businesses`, `/help` (FAQPage), and `/influencer-marketing/[city]` (only for cities in `CANADIAN_CITIES` that have live campaigns; otherwise 404). They use `PublicPage` ([src/components/public/public-page.tsx](src/components/public/public-page.tsx)); data in [src/lib/public-campaigns.ts](src/lib/public-campaigns.ts). The sitemap lists them all. `APP_URL`/`SITE_URL` go through `siteOrigin()`, which never returns a `*.vercel.app` address, and middleware redirects production `*.vercel.app` traffic to www.getscout.now. `GOOGLE_SITE_VERIFICATION` adds the Search Console tag; `NEXT_PUBLIC_SUPPORT_EMAIL` shows a support address (hidden when unset). `/waitlist` is retired: it redirects to sign-up (creator when no role is given). Private/auth route groups use layout-level noindex metadata for admin, campaigns, creators, dashboard, login, matches, onboarding, and settings. Production canonical, sitemap, and robots URLs depend on `NEXT_PUBLIC_APP_URL` being set to the real domain.

### Path Alias

`@/*` resolves to `./src/*` (configured in [tsconfig.json](tsconfig.json)).

### UI Components

Shared primitives live in [src/components/ui/](src/components/ui/): `Button`/`buttonVariants`, `Card`, `Badge`, `ScoutLogo`, `BrandGlow`, and Radix wrappers (Input, Label, Select, Textarea, DatePicker). Use them instead of hand-rolled class strings.

### Styling and Theme

**Read [design.md](design.md) before any styling work.** The site has a single dark theme. All colours, radii and shadows are tokens in [src/styles/tokens.css](src/styles/tokens.css), mapped to Tailwind names (`bg-surface`, `text-fg-muted`, `bg-brand`, `border-line`, …) in [tailwind.config.ts](tailwind.config.ts). To change a colour, edit the token, not components.

For mobile performance: no `backdrop-blur`/`backdrop-filter`, `blur-*`, blend modes, `dark:` variants, canvas/WebGL effects, or hex/rgba literals in components. `npm test` enforces these rules and WCAG AA contrast (`tests/unit/theme/`).

Responsive layout: both roles share one frame, `AppShell` in [src/components/layout/app-shell.tsx](src/components/layout/app-shell.tsx) (desktop sidebar, phone tab bar, `PageHeader`, sign-out). Business sections live in the `src/app/(business)/` route group, whose one layout renders [business-area.tsx](src/components/layout/business-area.tsx) (Chats sits in a further `(chats)` group so its skeleton can show while the chat list loads); creators get it through `src/app/creator/layout.tsx`. Pages render only their content.

**Every signed-in page needs a `loading.tsx`** built from [src/components/ui/skeleton.tsx](src/components/ui/skeleton.tsx): Next.js prefetches it, so a tap shows the skeleton at once instead of freezing while the server loads data. Keep data loading out of layouts where possible, since a layout's data must arrive before its skeleton can show. Change navigation there, never per role.

Vercel Analytics is mounted in the root layout via [src/components/analytics.tsx](src/components/analytics.tsx), which masks ids and drops query strings ([src/lib/analytics.ts](src/lib/analytics.ts)).
