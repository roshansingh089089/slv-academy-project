# SLV Academy

Next.js, React and TypeScript application for SLV Academy. The approved landing page now submits a guest admission enquiry from its demo form. An enquiry is not a confirmed demo booking. Only the **local** Supabase stack is configured; there is no production database connection or deployment.

## Requirements

- Node.js 24 LTS (`.nvmrc`)
- Docker Desktop or a Docker-compatible runtime, running locally
- Playwright Chromium and WebKit for UI regression tests

## Start locally

```bash
cd /Users/shristysingh/Documents/SLV-ACADEMY/slv-academy-project
nvm use 24
npm ci
npm run db:start
npx supabase migration up
cp .env.example .env.local
npx supabase status --output pretty
```

Copy the **local Publishable** key into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the **local secret** key into the server-only `SUPABASE_SECRET_KEY` in `.env.local`. The file is ignored by Git. Never put the secret key in a `NEXT_PUBLIC_` variable. The API uses it only to call the restricted guest-enquiry database function. Then start the website:

```bash
npm run dev
```

Open <http://localhost:3000>. The landing page posts enquiries to the local API; it never receives the privileged key. `npm run db:stop` stops the local containers without clearing data. `npm run db:start` restarts the same local stack. Do not use `supabase link`, `--remote`, or a production URL for this phase.

## Inspect the local database

Supabase Studio: <http://127.0.0.1:54323>. Open **Table Editor → public** to inspect the synthetic profiles, students, courses and related tables. The **SQL Editor** can run, for example:

```sql
select id, slug, title from public.courses order by slug;
select id, full_name, grade, board from public.students order by full_name;
```

The local API is at <http://127.0.0.1:54321>. `npx supabase status --output pretty` displays the current local URLs and keys. The seed records use `example.invalid` emails and sample names; they are not login accounts and contain no passwords.

## Verify

```bash
npm run db:test
npm run db:types
npm run typecheck
npm run build
npm run test:responsive
```

`db:test` runs pgTAP and local REST authorization tests. `db:types` regenerates TypeScript definitions from the actual local PostgreSQL schema. `test:responsive` starts the production build locally and runs the existing Chromium/WebKit UI suite; install browser binaries once with `npx playwright install chromium webkit` if needed. Browser screenshots and earlier responsive findings are in `RESPONSIVE_AUDIT.md` and `MODAL_FIX_REPORT.md`.

The schema and security model are documented in `DATABASE_DESIGN.md`; module boundaries and future work are in `ARCHITECTURE.md` and `IMPLEMENTATION_PLAN.md`.

## Submit a synthetic test enquiry

Open the site, choose **Book a free demo**, enter a synthetic student name and a test Indian mobile number, select a programme and mode, acknowledge the configurable guardian consent text, and submit. Success means the enquiry was stored; no class slot is reserved. In Studio, open **Table Editor → public → enquiries** or run:

```sql
select id, guest_student_name, guest_contact_phone, requested_programme, preferred_mode, status, consent_version, consent_acknowledged_at, lead_source, utm_source, utm_campaign, created_at
from public.enquiries order by created_at desc limit 10;
```

API example (replace the idempotency key for a new enquiry):

```bash
curl -i http://localhost:3000/api/enquiries \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000' \
  -d '{"studentName":"Synthetic Student","guardianMobile":"9876543210","programme":"Class 10","preferredMode":"Online","guardianConsent":true,"leadSource":"local-test"}'
```

A new enquiry returns HTTP `201` with `{ "id": "<uuid>", "status": "received", "replayed": false, "message": "Thank you. SLV Academy will contact you about your enquiry." }`. Repeating the same request and key returns `200` with `replayed: true`; changing the payload with the same key returns `409`. Validation returns `422`, rate limiting returns `429`, and storage failure returns `503`. Errors contain no personal data. `TURNSTILE_SECRET_KEY` is optional preparation only; enabling it requires a frontend widget and approved production configuration.

Environment separation and CI are documented in `ENVIRONMENT_SETUP.md`; the approval-gated future release process is in `DEPLOYMENT.md`. No production deployment is configured.

## Local administrator access

Public signup is disabled in the local Supabase Auth configuration. To create an administrator, first start local Supabase and configure `.env.local` as above, then run:

```bash
npm run admin:provision:local
npm run dev
```

The provisioning command prompts for an email, display name and a hidden password of at least 12 characters. It refuses non-interactive use, production mode, or a `.env.local` that does not match the running local stack. It creates a Supabase Auth user, then assigns the `admin` role in `profiles` using the local secret key; credentials are never placed in the repository. Open <http://localhost:3000/admin/login>. The admissions CRM is at `/admin`; sign out with its **Sign out** button. To check a protected endpoint in the browser after login, open `/api/admin/session`; unauthenticated requests return 401 and other roles return 403. The local role and session model is described in `ARCHITECTURE.md`.

Synthetic admin browser tests create and remove their own accounts. Run `npm run test:responsive` with local Supabase running to verify login, role denial, token refresh, logout, mobile and desktop layouts, and the existing landing page.

For a quick unauthenticated check, `curl -i http://localhost:3000/api/admin/session` should return `401` with `Cache-Control: private, no-store`. To run just the synthetic admin checks after building, use `npx playwright test tests/admin.spec.ts`; they create and remove local admin, guardian, student and teacher accounts. Review the boundaries in `src/proxy.ts`, `src/lib/auth/require-admin.ts`, and `src/lib/auth/cookies.ts`.


## Phase 5: admissions CRM

After provisioning a local administrator, open <http://localhost:3000/admin/login>, then `/admin`. The overview shows live database totals, stage counts, follow-ups, conversion and breakdowns. The **Enquiries** area supports search, server-side pagination and filters, manual entry, editing, contact links, stage changes and history. **Follow-ups** has Today, Overdue, Upcoming and Completed views. All displayed dates use Asia/Kolkata. The CRM does not create a student account, class-slot booking or enrollment when an enquiry is marked admitted.

To test a website enquiry, submit a synthetic record through the public demo form, then sign in as an administrator and search its student name in Enquiries. Inspect `public.enquiries`, `public.enquiry_events` and `public.enquiry_followups` in local Supabase Studio. Example SQL:

```sql
select id, guest_student_name, status, version, lead_source, created_at from public.enquiries order by created_at desc limit 20;
select enquiry_id, previous_status, new_status, note, created_at from public.enquiry_events order by created_at desc limit 20;
select enquiry_id, note, due_at, completed_at, outcome from public.enquiry_followups order by created_at desc limit 20;
```

All `/api/admin/*` endpoints require a verified administrator session. Mutating requests require a same-origin JSON request. Representative contracts:

| Method and path | Body or query | Success |
| --- | --- | --- |
| `GET /api/admin/dashboard` | `from`, `to` as optional IST calendar dates | `{data,range}`; current status counts and cohort conversion |
| `GET /api/admin/enquiries` | `page`, `pageSize`, `q`, `status`, `programme`, `source`, `mode`, `from`, `to`, `sort`, `direction` | `{items,total,page,pageSize}` |
| `POST /api/admin/enquiries` | `studentName`, `guardianPhone`, `programme`, `mode`, `source`; optional `guardianName`, `message` | 201 `{enquiry:{id,version}}` |
| `GET /api/admin/enquiries/:id` | — | `{enquiry,followups,events}` |
| `PATCH /api/admin/enquiries/:id` | Changed contact fields and `expectedVersion` | `{enquiry:{id,version}}` |
| `POST /api/admin/enquiries/:id/transition` | `to`, `expectedVersion`, `note`; `demoAt` for scheduling; `closedReason` for closing | `{enquiry:{result,id,version,status}}` |
| `POST /api/admin/enquiries/:id/followups` | `note`, optional `dueAt` | 201 `{followup:{id,version}}` |
| `GET /api/admin/followups` | `bucket=today|overdue|upcoming|completed`, `page`, `pageSize` | `{items,total,page,pageSize}` |
| `PATCH /api/admin/followups/:id` | `expectedVersion` and changed `dueAt`, `note`, `outcome`, `completed` | `{followup:{id,version}}` |

Write validation returns 400, invalid stage transitions return 422, concurrent version conflicts return 409, and unauthenticated or forbidden access returns 401 or 403. No endpoint logs contact details. Run `npm run db:test`, `npm run typecheck`, `npm run build`, then `npm run test:responsive` with local Supabase running. The local verification result is 70 pgTAP assertions, 3 REST checks, 3 environment checks, a passing production build, and 79 passing Playwright tests with one intentional WebKit performance-test skip. Phase 5 screenshots are in `artifacts/crm-390.png`, `artifacts/crm-1440.png`, `artifacts/crm-enquiries-320.png` and the matching detail views.
