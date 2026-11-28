# Architecture

SLV Academy is a single Next.js App Router repository. Node.js 24 LTS runs development and builds. React, TypeScript and Tailwind CSS provide the UI, while the approved prototype stylesheet remains in `src/app/globals.css` for visual fidelity. The landing page is statically prerendered and its demo form posts to the local enquiry API.

## Boundaries

- `src/app`: routing, page metadata and styles.
- `src/components`: landing page presentation and browser interactions.
- `src/content/academy.ts`: typed academy content, separate from UI components.
- `src/lib/supabase`: generated database types and browser/server session client factories. Neither factory uses a privileged key.
- `src/lib/enquiries`: input rules and the server-only, narrowly scoped enquiry persistence module.
- `supabase/migrations`: versioned PostgreSQL schema, RLS policies and integrity triggers.
- `supabase/tests`: pgTAP schema, access and constraint tests.
- `supabase/seed.sql`: synthetic local records only.
- `tests/local-api.test.mjs`: live local REST authorization checks.
- `references` and `public/images`: unchanged approved prototype and extracted artwork.

Supabase PostgreSQL and Auth run in Docker for local development. The CLI starts only the API, Auth, Studio and PostgreSQL services needed for this phase. `supabase/config.jsonc` has a distinct local project ID; there is no remote link or production credential. Validated configuration accepts loopback HTTP only in local mode and Supabase Cloud HTTPS only in future production mode. RLS, grants and server-controlled profile roles form the access boundary. See `DATABASE_DESIGN.md` for the relational model and policy details.

Future content and identity features stay in domain modules inside this repository. The local-only enquiry endpoint uses a server-only privileged key for its restricted RPC; other server features require separate access reviews. Cloudflare Workers deployment remains unconfigured; the inactive `wrangler.example.jsonc` is only a compatibility baseline. No deployment or production connection is active.

## Phase 3 guest admission enquiry

`src/app/api/enquiries/route.ts` validates the JSON body with Zod, normalizes Indian mobile numbers, checks a retry key and optionally verifies a Turnstile token. `src/lib/enquiries/persistence.ts` is server-only and uses the local secret credential solely to invoke `public.submit_guest_enquiry`. That key bypasses RLS, so it must never enter the browser, logs, or a public environment variable. The database function is executable only by `service_role`, validates essential values again, atomically serializes retries, applies a five-new-enquiries-per-hour client limit, resolves an active course, and inserts a guest enquiry. Anonymous/authenticated clients retain no direct write or guest read rights.

The form preserves the approved dialog and submits without registration. A confirmation appears only after the API returns an accepted database result. `src/lib/enquiries/schema.ts` holds the supported programme values and configurable consent version/wording. Guest consent is recorded on the enquiry; registered student consent remains in `guardian_consents`. Local mode accepts loopback URLs; future production mode accepts standard Supabase Cloud HTTPS URLs. Before deployment, configure a trusted proxy address source, Turnstile widget and server verification, approved consent wording, retention policy, and production secrets.

## Environment boundary

`src/lib/env/public.ts` validates public build variables for local or production mode. `src/lib/env/server.ts` validates runtime secrets and rejects mode or endpoint mismatches. The local-only CI stack and future main-branch deployment process are documented in `ENVIRONMENT_SETUP.md` and `DEPLOYMENT.md`. The existing Workers example remains inactive.

## Phase 4 admin authentication

Local Supabase Auth has public signup disabled (`supabase/config.jsonc`). `scripts/provision-local-admin.mjs` is an interactive, local-only operator command that creates an Auth user and assigns the database `admin` role after checking that `.env.local` matches the active local stack. The public app has no registration or role-assignment route.

The `/admin/login` form posts credentials to `/api/admin/auth/login`. The route uses Supabase Auth password sign-in, calls `getUser()` to verify identity, and reads `profiles.role` through the authenticated RLS-scoped client before returning a cookie. Invalid credentials and non-admin accounts receive the same generic error. The login route accepts only same-origin JSON POSTs. It redirects only to the fixed `/admin` path. `/api/admin/auth/logout` accepts only same-origin POSTs and clears the local session.

`src/lib/auth/cookies.ts` uses `@supabase/ssr` with HttpOnly, SameSite=Lax cookies and Secure cookies in production. `src/proxy.ts` refreshes sessions and protects every `/admin/*` page and `/api/admin/*` endpoint except the exact login and logout paths. It verifies the Auth user and database role, then marks responses private and non-cacheable. `src/lib/auth/require-admin.ts` repeats both checks at page and endpoint boundaries; future admin APIs must call it and use its authenticated client for data access. The public Supabase key is used for ordinary admin operations, so RLS remains in force. The privileged secret key is reserved for the existing guest-enquiry operation and local provisioning script.

`/admin` is a protected admissions CRM. Registration UI and production identity integration remain pending. The proxy is a route boundary; role checks in page and route code remain required. See the current [Supabase SSR guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client) and [Next.js Proxy guidance](https://nextjs.org/docs/app/api-reference/file-conventions/proxy).


## Phase 5 admissions CRM

`src/lib/crm/contracts.ts` holds Zod request schemas, stage names, and Asia/Kolkata date boundaries. `src/lib/crm/http.ts` centralizes the existing server-side admin guard and private, no-store JSON responses. Every `/api/admin/dashboard`, `/api/admin/enquiries` and `/api/admin/followups` route repeats identity and role checks, then uses the authenticated, RLS-scoped Supabase client. The browser only calls relative API paths. The existing service-role key is not used for ordinary CRM access.

`src/app/admin/crm-portal.tsx` renders overview, enquiry and follow-up screens in the existing navy and teal identity. Database queries apply filtering, sorting and pagination before returning rows. `admin_enquiry_list` is a security-invoker view joining the guest or registered student identity to the enquiry for admin search. `admin_crm_summary` computes counts and source/programme breakdowns from actual rows. For a selected IST date range, the denominator is all enquiries created in the range and the numerator is those currently in `admitted`; conversion is numerator / denominator × 100, rounded to one decimal. Due and overdue counts use follow-ups attached to the same enquiry cohort.

The stage workflow is `new → contacted → demo_scheduled → demo_attended → admitted`, with `closed` and `cancelled` exits and controlled reopen to `contacted`. Legacy `qualified` and `withdrawn` rows have migration paths. The versioned, RLS-scoped `admin_transition_enquiry` RPC changes the stage and inserts an `enquiry_events` history record in one database transaction. PostgreSQL triggers enforce legal transitions, audit notes and optimistic version increments even if a client bypasses the Next.js route. Other enquiry and follow-up updates also require the current version. `admitted` means staff have confirmed admission in the CRM; this phase does not create a student Auth account, enrollment or class-slot booking.
