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

**Scout** — a marketplace connecting small businesses with micro-influencer creators for paid and in-kind collaborations. Two distinct user types: **businesses** (post campaigns, review applicants, message matched creators) and **creators** (discover campaigns, apply, chat with businesses).

## Architecture

**Stack**: Next.js App Router · TypeScript · Supabase (Postgres + Auth + Storage + Realtime) · TailwindCSS · Radix UI · Resend (email)

### Supabase Client Pattern

Three separate clients — always use the right one:

- [src/utils/supabase/client.ts](src/utils/supabase/client.ts) — browser client (use in `"use client"` components)
- [src/utils/supabase/server.ts](src/utils/supabase/server.ts) — server client with cookie handling (use in Server Components, Route Handlers, Server Actions)
- [src/utils/supabase/service.ts](src/utils/supabase/service.ts) — service-role client (bypasses RLS; only for admin API routes)

### Auth Flow

Login → Google OAuth or Email OTP → `/auth/callback` → `signInBusinessUser()` in [src/lib/user-auth.ts](src/lib/user-auth.ts) → creator accounts are signed out (the web app is business-only; never convert them), new accounts get a `users` row, then `/dashboard` if a business profile exists, else `/onboarding/business`.

### Launch Mode

[src/lib/launch.ts](src/lib/launch.ts) controls how open the app is. `NEXT_PUBLIC_APP_OPEN=true` sends business CTAs and `/signup` to `/login` and makes `/waitlist` creator-only; off = waitlist mode. `NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON=true` requires a 100% coupon to publish (default: free). Use `getStartedHref()` / `canPublishCampaign()` instead of hard-coding destinations or rules.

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

### API Routes

Located in [src/app/api/](src/app/api/):
- `send-welcome` / `validate-coupon` / `redeem-coupon` — business logic endpoints
- `users/delete` — cascading account deletion via service-role client
- `webhooks/supabase` — receives DB webhook events (e.g., triggers emails on new applications)

Email sending uses Resend; templates live in [src/lib/email.ts](src/lib/email.ts).

### SEO

Shared SEO constants and helpers live in [src/lib/seo.ts](src/lib/seo.ts). The root layout declares global metadata, app icons, manifest, OpenGraph/Twitter defaults, Apple web app metadata, and Organization/WebSite/WebApplication JSON-LD. Metadata routes are [src/app/robots.ts](src/app/robots.ts), [src/app/sitemap.ts](src/app/sitemap.ts), and [src/app/manifest.ts](src/app/manifest.ts).

Public metadata overrides exist on `/waitlist` and `/discover-campaigns`. Private/auth route groups use layout-level noindex metadata for admin, campaigns, creators, dashboard, login, matches, onboarding, and settings. Production canonical, sitemap, and robots URLs depend on `NEXT_PUBLIC_APP_URL` being set to the real domain.

### Path Alias

`@/*` resolves to `./src/*` (configured in [tsconfig.json](tsconfig.json)).

### UI Components

Shared primitives live in [src/components/ui/](src/components/ui/): `Button`/`buttonVariants`, `Card`, `Badge`, `ScoutLogo`, `BrandGlow`, and Radix wrappers (Input, Label, Select, Textarea, DatePicker). Use them instead of hand-rolled class strings.

### Styling and Theme

**Read [design.md](design.md) before any styling work.** The site has a single dark theme. All colours, radii and shadows are tokens in [src/styles/tokens.css](src/styles/tokens.css), mapped to Tailwind names (`bg-surface`, `text-fg-muted`, `bg-brand`, `border-line`, …) in [tailwind.config.ts](tailwind.config.ts). To change a colour, edit the token, not components.

For mobile performance: no `backdrop-blur`/`backdrop-filter`, `blur-*`, blend modes, `dark:` variants, canvas/WebGL effects, or hex/rgba literals in components. `npm test` enforces these rules and WCAG AA contrast (`tests/unit/theme/`).

Responsive layout: desktop shows [src/components/layout/business-sidebar.tsx](src/components/layout/business-sidebar.tsx); mobile shows [src/components/layout/mobile-header.tsx](src/components/layout/mobile-header.tsx).
