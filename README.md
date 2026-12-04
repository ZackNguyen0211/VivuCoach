# ViVuCoach

ViVuCoach is a full-stack intercity coach booking platform built with Next.js, React, Supabase, and TypeScript. It supports public trip search, seat selection, account booking history, operator cash-payment confirmation, and administrator dashboards.

## Payment flow

ViVuCoach currently supports one payment method only:

1. The user searches for a trip and selects seats.
2. The user submits passenger details and creates a pending booking.
3. The ticket is displayed as **Unpaid** in **My Tickets**.
4. The user pays the operator directly in cash.
5. The operator confirms or rejects the booking.
6. Confirmation changes the ticket to **Valid**; rejection changes it to **Cancelled - unpaid**.
7. Clicking an unpaid ticket shows a reminder to pay the operator in cash.

SePay, VietQR, MoMo, payment webhooks, and online QR payment flows are not part of this project.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase Auth and PostgreSQL
- pnpm
- Supabase Row Level Security and RPC functions

## Supabase SQL files

The database setup is kept to four ordered migrations and one separate demo-data seed:

| File | Purpose |
| --- | --- |
| `supabase/migrations/202611200001_core_schema.sql` | Core tables, RLS policies, cash-only payments, and booking and trip-seat indexes |
| `supabase/migrations/202611200002_auth_partner.sql` | User profile trigger, partner applications, and optional demo accounts |
| `supabase/migrations/202611200003_cash_booking.sql` | Booking, operator, and admin dashboard RPCs, including per-operator upcoming trip counts |
| `supabase/migrations/202612010001_partner_application_review.sql` | Verified partner-application submission, admin review, and operator-account activation |
| `supabase/seed.sql` | Optional demo operators, routes, trips, and related records |

## Getting started

Requirements:

- Node.js 20 or newer
- pnpm 10 or newer
- A Supabase project

Install dependencies:

```bash
pnpm install
```

Create the local environment file:

```bash
cp .env.example .env.local
```

Set:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Run the four database migrations in numeric order in the Supabase SQL Editor:

1. `supabase/migrations/202611200001_core_schema.sql`
2. `supabase/migrations/202611200002_auth_partner.sql`
3. `supabase/migrations/202611200003_cash_booking.sql`
4. `supabase/migrations/202612010001_partner_application_review.sql`

Set Supabase Auth **Site URL** to the app's origin and add the callback URL to **Redirect URLs** (replace the host with each local or deployed app origin). The app callback is `/api/auth/callback`; it is different from the Supabase callback used by Google.

```text
https://your-domain.example/api/auth/callback
http://localhost:3000/api/auth/callback
https://your-domain.example/api/auth/callback?redirect=%2Fpartner%2Fregister
http://localhost:3000/api/auth/callback?redirect=%2Fpartner%2Fregister
```

### Optional Google sign-in setup

Google sign-in is available only after OAuth is configured in both Google Cloud and Supabase:

1. In Google Cloud Console, configure the OAuth consent screen (or Google Auth Platform). For a class/demo project, use **External** and **Testing**, then add each tester's Google account as a test user.
2. Create an OAuth client ID of type **Web application**.
3. In that client's **Authorized redirect URIs**, add the Supabase callback URL shown on the Supabase Google provider page, in this form:
   `https://<project-ref>.supabase.co/auth/v1/callback`
4. In Supabase **Authentication → Sign In / Providers → Google**, enable the provider and enter the Google OAuth client ID and client secret.
5. In Supabase Auth **URL Configuration → Redirect URLs**, allow the app callback URLs listed above for local and deployed hosts.

Creating and using Google OAuth credentials for basic sign-in does not incur a fee. The Google Cloud callback must point to Supabase (`/auth/v1/callback`); the Supabase redirect allowlist must contain the app callback (`/api/auth/callback`).

If Supabase returns `Unsupported provider: provider is not enabled`, the Google provider is not enabled in that Supabase project. After enabling it, also verify the client ID/secret and both callback configurations. Keep the client secret private.

For Google sign-in to reach an approved operator account, use the same Google identity/email associated with that Supabase Auth user. The app role is attached to the Auth user ID; a separate Auth user will not inherit the operator role.

For a demo environment only, load sample data after the migrations:

```sql
-- Execute the complete contents of supabase/seed.sql in the Supabase SQL Editor.
```

Start the application:

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@vivucoach.vn` | `ViVuCoach@2026` |
| Operator | `shop@vivucoach.vn` | `ViVuCoach@2026` |
| User | `user@vivucoach.vn` | `ViVuCoach@2026` |

Change or remove demo accounts before any public deployment.

## Main routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/search` | Search available trips |
| `/trips/[tripId]/seats` | Select seats and pickup/drop-off stops |
| `/checkout` | Enter passenger details and choose cash payment |
| `/me/bookings` | View and refresh personal tickets |
| `/bookings/[code]` | Open a valid electronic ticket |
| `/login` | Register or sign in with Google or email/password |
| `/partner/register` | Create an account and submit a coach-operator application |
| `/operator/seat-manifest` | Confirm or reject pending cash bookings |
| `/operator/trips` | Review operator trips |
| `/admin/dashboard` | View platform metrics and review pending partner applications |
| `/admin/reconciliation` | Review reconciliation data |

## Customer account registration and login

- Customers can sign up or log in with Google (when the provider is configured as described above), or use an email address and password. Phone/OTP is not supported.
- Email signup asks for the customer's name and a password of at least eight characters. New accounts receive the `USER` role from the database trigger.
- If email confirmation is enabled in Supabase, the confirmation link returns through `/api/auth/callback`; otherwise the new account is signed in immediately.
- The callback routes administrators to `/admin/dashboard`, operators to `/operator/trips`, and customers to a requested in-app page when supplied or `/`.

## Partner registration and approval

1. The form creates an account with the default `USER` role. A shop/operator account is not a separate login: the partner application is linked to this same Supabase Auth user. If email confirmation is required, the form waits for the confirmation link before submitting the application.
2. The form temporarily saves the non-password fields in browser storage for up to 24 hours, then restores them after the email-confirmation callback. The applicant returns to `/partner/register` and submits the form.
3. The application is stored as `PENDING` and appears in the admin dashboard. An admin can approve or reject it.
4. Approval creates an active operator row and changes the same user's profile role from `USER` to `OPERATOR`, assigning its `operator_id`; the account keeps the same login credentials and does not have both roles simultaneously. Rejection leaves the account as `USER`. Routes and coaches must be configured separately; the app does not email applicants about the decision.

## Validation

```bash
pnpm lint
pnpm build
```

## Security notes

- Never add `SUPABASE_SERVICE_ROLE_KEY` to browser or `NEXT_PUBLIC_` variables.
- Operator confirmation and rejection RPC functions verify the authenticated user's `OPERATOR` role and assigned operator.
- Partner applications require an authenticated account with a confirmed matching email; admin review RPCs independently require the `ADMIN` role.
- Row Level Security policies restrict ticket access to the account owner or matching customer email.


## Project tree

```
project-vivu-test
├─ .tsupgrader
│  └─ runtime-validation
│     ├─ eval-plan.json
│     ├─ playwright-scripts
│     ├─ recording-requests
│     │  ├─ artifacts
│     │  │  └─ c8450b391b2d4649930f09a39286263b
│     │  │     ├─ capture.json
│     │  │     ├─ driver.cjs
│     │  │     └─ electron-node-preload.cjs
│     │  ├─ c8450b391b2d4649930f09a39286263b.json
│     │  └─ reservations
│     │     └─ public-homepage-smoke.lock
│     ├─ standalone-result.json
│     └─ tests
│        └─ admin-dashboard-prerender.test.cjs
├─ AGENTS.md
├─ Document for ViVuCoach.md
├─ eslint.config.mjs
├─ next.config.ts
├─ package.json
├─ pnpm-lock.yaml
├─ pnpm-workspace.yaml
├─ README.md
├─ src
│  ├─ app
│  │  ├─ (customer)
│  │  │  ├─ bookings
│  │  │  │  ├─ lookup
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [code]
│  │  │  │     └─ page.tsx
│  │  │  ├─ checkout
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ me
│  │  │  │  └─ bookings
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ partner
│  │  │  │  └─ register
│  │  │  │     └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  └─ trips
│  │  │     └─ [tripId]
│  │  │        └─ seats
│  │  │           └─ page.tsx
│  │  ├─ 403
│  │  │  └─ page.tsx
│  │  ├─ admin
│  │  │  ├─ dashboard
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  └─ reconciliation
│  │  │     └─ page.tsx
│  │  ├─ api
│  │  │  ├─ admin
│  │  │  │  └─ partner-applications
│  │  │  │     └─ review
│  │  │  │        └─ route.ts
│  │  │  ├─ auth
│  │  │  │  └─ callback
│  │  │  │     └─ route.ts
│  │  │  ├─ bookings
│  │  │  │  └─ create
│  │  │  │     └─ route.ts
│  │  │  └─ operator
│  │  │     ├─ bookings
│  │  │     │  ├─ confirm
│  │  │     │  │  └─ route.ts
│  │  │     │  └─ reject
│  │  │     │     └─ route.ts
│  │  │     ├─ manifest
│  │  │     │  └─ route.ts
│  │  │     └─ trips
│  │  │        ├─ create
│  │  │        │  └─ route.ts
│  │  │        └─ status
│  │  │           └─ route.ts
│  │  ├─ globals.css
│  │  ├─ layout.tsx
│  │  └─ operator
│  │     ├─ layout.tsx
│  │     ├─ seat-manifest
│  │     │  └─ page.tsx
│  │     └─ trips
│  │        ├─ loading.tsx
│  │        └─ page.tsx
│  ├─ components
│  │  ├─ admin
│  │  │  └─ PartnerApplicationsClient.tsx
│  │  ├─ auth
│  │  │  └─ LoginClient.tsx
│  │  ├─ checkout
│  │  │  └─ CheckoutPaymentClient.tsx
│  │  ├─ home
│  │  │  ├─ HeroSearchSection.tsx
│  │  │  ├─ PopularRoutesSection.tsx
│  │  │  ├─ TestimonialsAndCta.tsx
│  │  │  ├─ ValuePropsSection.tsx
│  │  │  └─ VerifiedOperatorsSection.tsx
│  │  ├─ layout
│  │  │  ├─ BookingStepHeader.tsx
│  │  │  ├─ BookingStepProgress.tsx
│  │  │  ├─ CustomerFooter.tsx
│  │  │  ├─ CustomerHeader.tsx
│  │  │  └─ PortalShell.tsx
│  │  ├─ my-bookings
│  │  │  └─ MyBookingsClient.tsx
│  │  ├─ operator
│  │  │  ├─ OperatorTripsClient.tsx
│  │  │  └─ SeatManifestClient.tsx
│  │  ├─ partner
│  │  │  └─ PartnerRegistrationClient.tsx
│  │  ├─ search
│  │  │  └─ SearchScheduleClient.tsx
│  │  ├─ seats
│  │  │  └─ SeatSelectionClient.tsx
│  │  └─ ticket
│  │     ├─ ElectronicTicketClient.tsx
│  │     └─ TicketLookupClient.tsx
│  ├─ lib
│  │  └─ supabase
│  │     ├─ admin.ts
│  │     ├─ client.ts
│  │     ├─ config.ts
│  │     └─ server.ts
│  ├─ proxy.ts
│  ├─ services
│  │  ├─ admin.service.ts
│  │  ├─ booking.service.ts
│  │  ├─ home.service.ts
│  │  └─ operator.service.ts
│  └─ types
│     ├─ booking.ts
│     ├─ home.ts
│     └─ portal.ts
├─ supabase
│  ├─ migrations
│  │  ├─ 202611200001_core_schema.sql
│  │  ├─ 202611200002_auth_partner.sql
│  │  ├─ 202611200003_cash_booking.sql
│  │  └─ 202612010001_partner_application_review.sql
│  └─ seed.sql
├─ TEAM_CONTRIBUTION_PLAN.md
└─ tsconfig.json

```