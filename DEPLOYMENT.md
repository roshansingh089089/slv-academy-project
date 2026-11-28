# Deployment strategy (not activated)

No deployment or production database connection exists yet. CI is verification only. The intended production source is a protected `main` branch; `develop` remains the integration branch.

## Release sequence

1. Open a reviewed pull request from `develop` to `main`. Require CI to pass and review changes to `supabase/migrations`, environment code, and public content.
2. Prepare a migration plan from the version-controlled SQL files, review data and rollback impact, and obtain explicit production approval. Never edit the production schema in the Dashboard as a substitute for migration files. Do not run `supabase db reset`, `supabase seed`, or `db push --include-seed` against production.
3. Once a Supabase Cloud project exists and approval is granted, apply pending migrations **manually**, one release operator at a time, using the documented Supabase CLI remote migration workflow. Compare remote migration history first. Do not run migration commands from the current CI workflow.
4. Configure a Cloudflare Workers adapter and test the app in the Workers runtime. Provision production public build variables and runtime secrets as described in `ENVIRONMENT_SETUP.md`. Add and verify the Turnstile widget and trusted client-address handling before accepting live enquiries.
5. Only after database, secrets, abuse controls, and Workers smoke tests are approved, create a separate release workflow restricted to `main` and a protected GitHub `production` environment. Require a human reviewer before that workflow can access deployment secrets or run migration/deployment steps. Pin dependencies and serialize releases.
6. Verify the deployed route, logs, and database metrics without submitting real student data as a test. Keep a rollback plan for the Worker and a separate reviewed forward migration for database changes.

## Hard boundaries in the current repository

- `.github/workflows/ci.yml` contains no cloud credentials, remote database commands, or deploy job.
- `supabase/seed.sql` contains synthetic local data and is separate from `supabase/migrations`; it is configured only for local CLI resets. The migration check rejects sample records in migrations.
- There is no `db:reset` package command and no automated `db push`. Local database scripts use the local CLI stack.
- Production environment validation rejects loopback or non-Supabase URLs and requires a Turnstile secret. The current form lacks a Turnstile widget, so production launch is intentionally blocked pending that work.
- Production migrations require a separate explicit approval. A branch merge or passing CI does not authorize a database change or deployment.

GitHub environment protection features depend on repository visibility and plan; verify that required reviewers and branch restrictions are available before relying on them. If unavailable, use a documented manual approval and operator-run process. Do not place production secrets in general CI variables.

References: [Supabase migration deployment](https://supabase.com/docs/guides/deployment/database-migrations), [GitHub deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments), [Cloudflare Next.js deployment](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/).

## Approval still needed

Before any production action, the repository owner must configure `main` branch protection and decide whether GitHub environment reviewers are available for this repository plan. They must approve the Supabase Cloud project, the exact pending migration set, Workers adapter choice, Turnstile and proxy configuration, consent wording, and rollback procedure. This document is a release plan, not authorization to perform those steps.

## Admin authentication production prerequisites

Before enabling production admin access, disable public signup in Supabase Cloud, provision administrators through an approved operator process, require MFA or an equivalent policy, and test account recovery and revocation. The `admin:provision:local` command explicitly rejects production and must not be used in a release workflow. Test the HttpOnly cookie and refresh behavior in the chosen Cloudflare Workers adapter before deployment.
