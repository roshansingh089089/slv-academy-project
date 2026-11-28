# Implementation plan

## Phase 1 completed

- Preserved the approved landing page, content, branding, responsive layout and interactions.
- Verified Chromium and WebKit responsiveness and modal behavior; see the audit reports.

## Phase 2 completed: local database foundation

- Installed the Supabase CLI as a development dependency and the Supabase JavaScript and SSR clients.
- Started an isolated local Supabase stack in Docker without a remote project link.
- Added versioned migrations for profiles, students, teachers, courses, batches, class slots, enquiries, follow-ups, bookings, enrollments, guardian relationships and consent records.
- Enabled RLS on every application table; restricted anonymous access; protected privileged roles and personal information.
- Added synthetic seed data, generated TypeScript schema types, local-only client factories, 49 pgTAP checks and three local REST authorization tests.
- Replayed migrations and seed from scratch on the new synthetic local stack; confirmed the existing Playwright UI suite, typecheck and production build.

## Decisions still pending after the local enquiry foundation

1. Admissions flow, required fields, booking confirmation and expiry, duplicate handling, and notification recipients.
2. Guardian consent language and versioning, the exact point when each consent is required, privacy policy and retention/deletion rules.
3. Admin provisioning, role-change audit trail, staff permissions and whether teachers need a limited student roster.
4. Verified production course, faculty, batch, fee, schedule, review and rating data.
5. Production Supabase project ownership, migration promotion process, backups and monitoring.
6. Cloudflare Workers adapter, domain, environment variables and preview environment.

Registration pages, booking confirmation APIs, remote database operations and deployment remain pending. The Phase 3 enquiry API records interest only and does not reserve a class slot.

## Phase 3 — implemented locally

- Added `POST /api/enquiries`, Zod validation, Indian phone normalization, supported programme/mode checks, configurable guest consent, lead/UTM capture, safe errors and accepted-only confirmation.
- Added a server-only restricted persistence function with transactional idempotency and rate limiting; no direct guest table access or login requirement.
- Connected the approved demo dialog with loading, validation, retry and success states. A submitted enquiry does not confirm a demo.
- Added SQL security tests and Chromium/WebKit API and form tests.

## Pending before remote deployment

Approve guardian consent wording/version and retention period; add and test the Turnstile widget with its server-side secret; define trusted proxy IP handling and abuse thresholds; approve the final follow-up policy and notifications; provision production secrets and operational monitoring. Registration and admin work remain separate future phases.

## Phase 4 — local admin authentication

- Disabled public signup in local Auth configuration and added an interactive local-only admin provisioning command.
- Added a branded responsive `/admin/login`, email/password Auth, HttpOnly cookie sessions, session refresh, logout and a protected `/admin` dashboard shell.
- Added a reusable verified-identity and database-role guard, plus a proxy protecting all admin pages and API paths by default.
- Added synthetic tests for valid and invalid login, unauthenticated and non-admin access, direct endpoint access, role removal, expired-token refresh, logout, and mobile/desktop layout. The final local Playwright suite passed 63 tests with one intentional WebKit skip.

## Production admin work

The admissions CRM is implemented locally. Before production, configure Supabase Cloud signup policy, admin invitation/provisioning and recovery procedures, MFA, production cookie/domain settings and Cloudflare Workers runtime validation. Keep the local provisioning script out of production.


## Phase 5 — local admissions CRM implemented

- Added RLS-protected enquiry stage history, validated status transitions, optimistic versions, follow-up outcomes, search indexes and live summary functions.
- Built a responsive admin overview, server-paginated and filtered enquiry list, detail panel, manual entry, contact actions, stage history, and Today/Overdue/Upcoming/Completed follow-ups.
- Kept the admin's authenticated RLS client for all CRM access. No production resources, student accounts, booking reservations, paid messaging or payments were added.
- Added pgTAP and browser tests for authorization, website intake visibility, pagination, filters, transitions, audit records, follow-up updates, statistics and mobile/desktop workflows.

## Pending Phase 6 decisions

Approve final stage definitions, whether an admitted CRM lead requires a separate admissions consent, who may reopen closed records, notification rules, staff assignment, retention/deletion periods, and when student/enrollment creation should occur. A production Cloudflare/Supabase deployment still needs explicit approval, live secrets, migration review and an operational backup plan. Local synthetic records must never be promoted as production seed data.
