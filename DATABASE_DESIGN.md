# Database design — local foundation

This schema is implemented by the versioned SQL files in `supabase/migrations/`. It runs only in the isolated local Supabase stack `slv-academy-local`. The local seed in `supabase/seed.sql` contains synthetic records and no passwords. The generated `src/lib/supabase/database.types.ts` comes from the live local PostgreSQL schema.

## Entities

| Table | Purpose and key relationships |
| --- | --- |
| `profiles` | One row per `auth.users` account; server-controlled role (`guardian`, `student`, `teacher`, `admin`), name, optional phone. |
| `students` | Student record, with optional unique account link. Children can exist without their own login. |
| `student_guardians` | Many-to-many student-to-guardian link; at most one primary guardian per student. One guardian can manage several students. |
| `guardian_consents` | Versioned, per-student and guardian consent record with kind, source, recorded time and optional revocation time. |
| `teachers` | Teacher identity linked one-to-one to a teacher profile; no qualifications or results are inferred. |
| `courses` | Public programme catalogue; only active courses are visible anonymously. |
| `batches` | Course offering with optional teacher, mode, status, dates and capacity. |
| `class_slots` | Timezone-aware scheduled sessions within batches, each with a capacity. |
| `enquiries` | A registered-student enquiry refers to a student; a guest enquiry stores minimal guest contact fields instead. Guests have no account relationship or direct read access. |
| `enquiry_followups` | Internal staff notes and optional due/completed times for an enquiry. |
| `bookings` | Demo booking from an enquiry into one class slot, with validated status. |
| `enrollments` | Student membership of a batch, with validated status and admission timestamp. |

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  PROFILES o|--o| STUDENTS : student_account
  PROFILES ||--o{ STUDENT_GUARDIANS : guardian
  STUDENTS ||--o{ STUDENT_GUARDIANS : child
  STUDENT_GUARDIANS ||--o{ GUARDIAN_CONSENTS : records
  PROFILES ||--o| TEACHERS : teacher_account
  COURSES ||--o{ BATCHES : offers
  TEACHERS o|--o{ BATCHES : teaches
  BATCHES ||--o{ CLASS_SLOTS : schedules
  STUDENTS o|--o{ ENQUIRIES : registered_interest
  PROFILES o|--o{ ENQUIRIES : guardian_contact
  COURSES o|--o{ ENQUIRIES : interested_in
  ENQUIRIES ||--o{ ENQUIRY_FOLLOWUPS : followed_up
  ENQUIRIES ||--o{ BOOKINGS : requests
  CLASS_SLOTS ||--o{ BOOKINGS : reserves
  STUDENTS ||--o{ ENROLLMENTS : joins
  BATCHES ||--o{ ENROLLMENTS : contains
```

All application tables use UUID keys except the two-column `student_guardians` join key. Foreign keys, uniqueness and check constraints protect relationships. `created_at` and `updated_at` use `timestamptz`; database triggers update `updated_at`. Slots use `timestamptz` and require `ends_at > starts_at`. Batch capacity and slot capacity are positive; slot capacity cannot exceed its batch. Confirmed bookings and active enrollments acquire a row lock on their slot or batch before counting occupancy, preventing concurrent overbooking. Reducing capacity below existing allocations is rejected.

Statuses are PostgreSQL enums: `batch_status` (`planned`, `open`, `in_progress`, `completed`, `cancelled`), `enquiry_status` (`new`, `contacted`, `demo_scheduled`, `demo_attended`, `admitted`, `closed`, `cancelled`; `qualified` and `withdrawn` retained for legacy records), `booking_status` (`requested`, `confirmed`, `completed`, `cancelled`, `no_show`) and `enrollment_status` (`applied`, `active`, `paused`, `completed`, `cancelled`). Role consistency triggers require student accounts, guardians and teachers to have matching profile roles and block changes that would break an existing link.

## Security policy summary

RLS is enabled on all application tables, including the Phase 5 `enquiry_events` table. Anonymous clients may select active `courses` only; they have no grant to private tables. A signed-in guardian can read their own profile, linked students, consent records, registered enquiries, bookings, enrollments and related batch/slot details. A student account can read its own student record and related non-guardian-private records. A teacher can read their own teacher record and assigned batch and slot details, but cannot directly read student, guardian, enquiry or booking personal information. An administrator can read and manage application rows, except profile role promotion through the client. Profiles default to `guardian` on Auth user creation; client update privileges are limited to `full_name` and `phone`. Privileged role assignment requires a trusted server/database operation. Guest enquiries are created only through the trusted server intake function and are never directly readable by guests.

`private` schema authorization helpers use `SECURITY DEFINER` with an empty search path and are not exposed by the Data API. Browser and request-scoped session clients use only the publishable key, so RLS applies. The guest-enquiry persistence module alone reads a server-only Supabase secret key and calls a restricted RPC; that key never crosses into a client bundle.

## Verification

`npm run db:test` executes 70 pgTAP assertions for schema, RLS, unauthorized writes and relational integrity, followed by three local REST API checks. The REST checks use short-lived, test-only JWTs signed from the isolated local stack, without printing or persisting its secret. `npx supabase db reset` was used only on this newly created synthetic local stack to verify that both migrations and seed replay from scratch; never run it against a database containing real information.

## Decisions pending before collecting real data

Confirm the legal consent text/version and when admission or communications consent is required; the booking confirmation and expiry rules; whether teachers need a limited student roster view; the real course/batch taxonomy; data retention and deletion periods; admin provisioning and audit requirements. Do not collect live guardian or student details until these are settled.

## Phase 3 guest enquiry additions

Migration `20261128000300` adds the selected programme, lead source, UTM source/medium/campaign, guest consent version/time, idempotency digest, and payload digest to `enquiries`. Guardian name becomes optional for guests because the approved form does not ask for it. The idempotency digest has a partial unique index. The new RLS-enabled `enquiry_submission_limits` table stores a keyed client-address digest and hourly attempt count. Corrective migrations `00400` and `00500` align the course lookup with `courses.is_active` and cap the blocked counter. No anonymous grants or policies were added. The `service_role`-only function performs the complete rate-limit and insert transaction. Guest consent is separate from authenticated `guardian_consents`, which still requires a registered guardian/student relationship.


## Phase 5 CRM additions

Migrations `20261128000600`–`00900` add the CRM stage enum values, optimistic `version` columns on enquiries and follow-ups, an optional `demo_at`, `closed_reason`, staff attribution, follow-up outcome and the RLS-protected `enquiry_events` audit table. Stage changes require a nonempty note, legal transition and the current version. A trigger inserts history atomically; clients have no direct insert grant to the history table. Closed and cancelled stages require a reason. Follow-up and enquiry edits also require version increments. Search and date/filter indexes cover the expected 500–5,000 monthly enquiry volume without a separate search service.

The `admin_enquiry_list` view uses `security_invoker` and an administrator condition; underlying table RLS still applies. `admin_crm_summary` and `admin_transition_enquiry` also run as the authenticated caller and check the authoritative profile role. Anonymous and non-admin users cannot read the CRM view, summary, history or guest contacts. Only the admin's RLS-scoped client performs normal CRM operations. The guest intake service credential remains isolated to the public enquiry submission route.

```mermaid
erDiagram
  ENQUIRIES ||--o{ ENQUIRY_EVENTS : has_stage_history
  ENQUIRIES ||--o{ ENQUIRY_FOLLOWUPS : has_followups
  PROFILES o|--o{ ENQUIRY_EVENTS : changed_by
  PROFILES o|--o{ ENQUIRY_FOLLOWUPS : recorded_by
```

`admitted` is a CRM status, separate from `enrollments`: a real student record or account is not created automatically. Follow-up due times and demo times are stored as `timestamptz` and shown in Asia/Kolkata. Legacy `qualified`/`withdrawn` values remain readable and have controlled next stages. The old booking/enrollment tables retain their operational meanings.
