# SLV Academy: Free cloud testing deployment

**State:** configuration prepared; no Cloudflare deployment, GitHub connection, or Supabase Cloud database connection has been performed. The first cloud target is a synthetic-data testing environment on `develop`. `main` and a production database remain unconnected.

## Environment map

| Environment | Source | Worker | Supabase | Data |
| --- | --- | --- | --- | --- |
| Local | workstation / CI | Next or local `workerd` | Supabase CLI on loopback | synthetic |
| Cloud testing | `develop` | `slv-academy-testing.<account-subdomain>.workers.dev` | first dedicated Supabase Free project | synthetic only |
| Future production | protected `main` | separate Worker, to be configured later | second, separate Supabase project | no connection yet |

The repository uses OpenNext with Next.js 16, `nodejs_compat`, static assets and Node.js route handlers. `src/proxy.ts` protects admin routes and is bundled as middleware. Supabase auth uses HTTP APIs; request-scoped cookie clients set `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` for cloud environments. The public enquiry POST returns 503 in cloud testing and production. `ENABLE_PUBLIC_ENQUIRIES=true` works **only** with `APP_ENV=local` for synthetic local tests. Do not add this variable to Cloudflare.

Cloudflare Workers Free currently allows 100,000 requests/day, 10 ms CPU/request, 128 MB memory and a 64 MiB Worker size. The CPU limit is the main unverified live constraint; network wait time does not count as CPU. Supabase Free currently allows two active projects, with 500 MB database storage per project, and can pause inactive projects after about a week. These are service limits, not performance guarantees. Check the [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Supabase pricing](https://supabase.com/pricing), and [Supabase pausing policy](https://supabase.com/docs/guides/platform/free-project-pausing/) before activating accounts.

## 1. Local verification, before any cloud setup

Run from `slv-academy-project` with Node 24 (`nvm use 24`). Keep `.env.local` ignored and pointed at the local Supabase CLI. Do not copy a cloud secret into it.

```sh
npm ci
npm run db:start
npm run check:migrations
npm run test:env
npm run typecheck
npm run build:worker
npx wrangler deploy --dry-run --outdir /tmp/slv-worker-dry-run
npm run test:worker:auth
npm run preview:worker
```

`preview:worker` starts local `workerd` at `http://127.0.0.1:8787`. In another terminal:

```sh
curl -i http://127.0.0.1:8787/
curl -i http://127.0.0.1:8787/admin
curl -i http://127.0.0.1:8787/api/admin/session
curl -i -X POST http://127.0.0.1:8787/api/enquiries
```

Expected: 200, 307 to `/admin/login`, 401, and 503 respectively. `test:worker:auth` starts `workerd` on port 3100 and checks login, refreshed session cookies, logout, role rejection and mobile layout with synthetic local accounts in Chromium and WebKit. The CI Playwright suite runs against local Next and Supabase and uses `ENABLE_PUBLIC_ENQUIRIES=true` only for local synthetic tests. OpenNext warns that Node.js proxy support is experimental; local runtime success does not prove the Free plan CPU limit or cloud cookie behavior.

## 2. Supabase Cloud Free testing project, after configuration review

1. Create a **Free** Supabase organization/project named for testing. Do not create or connect the production project yet. Choose the closest suitable region. Record the project ref locally, never in committed configuration. Check the plan is Free before continuing.
2. In **Authentication → Providers → Email**, disable public signups. Keep email/password sign-in available for a synthetic admin. In **Project Settings → API**, copy the HTTPS project URL and `sb_publishable_...` key. These may be used as public build variables. Do **not** put `sb_secret_...`, service-role keys, database passwords, or personal tokens in GitHub or Wrangler config.
3. Review `supabase/migrations` and `supabase/seed.sql`. The seed is for local CLI resets only; it must not be applied to Cloud. After explicit approval to populate this **testing** project, run `npx supabase login`, `npx supabase link --project-ref <TEST_PROJECT_REF>`, `npx supabase migration list --remote`, and `npx supabase db push --dry-run --remote`. Review the pending list and target, then run `npx supabase db push --remote`. The explicit `--remote` flag matters with Supabase CLI v3, whose default database target is local. Never substitute a production ref or use `--include-seed`. No migration command belongs in GitHub CI or Workers Builds.
4. Create only synthetic test accounts and records. For a test admin, create a confirmed synthetic email/password user in the Supabase Auth dashboard, find its UUID, then run `update public.profiles set role = 'admin' where id = '<SYNTHETIC_USER_UUID>'::uuid;` in the **testing** project's SQL editor. Confirm exactly one row was updated. Never use a real student, guardian phone, or production export. Delete test records when finished.

The Worker testing environment does not need the Supabase **secret** key or Turnstile secret while the public enquiry route is closed. Admin auth uses only the publishable key and user cookies. See [Supabase migration deployment](https://supabase.com/docs/guides/deployment/database-migrations).

## 3. Cloudflare Workers Free testing Worker and GitHub integration

Do this only after the local checks and testing project configuration have been reviewed. Do not buy a domain or enable a paid plan.

1. Create a Cloudflare account on **Workers Free** and note the account's `workers.dev` subdomain. Confirm the account is on Free. The checked-in `wrangler.jsonc` names the testing Worker `slv-academy-testing`, enables `workers.dev`, and defines no custom route or domain. Its URL will be `https://slv-academy-testing.<account-subdomain>.workers.dev`.
2. In **Workers & Pages**, prepare a testing Worker from the GitHub repository. Set **root directory** to `slv-academy-project` and **production branch of this testing Worker** to `develop`. A push to `develop` will deploy this **testing Worker** only. Do not connect `main` to this Worker. Leave other branch previews disabled initially; enable them later only with separately reviewed preview settings. The first build may start when the Git connection is saved: enter the build variables in the connection flow before confirming it. If the dashboard requires an existing Worker for runtime settings, create an empty `slv-academy-testing` Worker first, add the runtime values, then connect GitHub.
3. In **Settings → Build**, set Node version to 24 (`.nvmrc` already specifies `24`), **build command** to `npm run build:worker`, and **deploy command** to `npx opennextjs-cloudflare deploy -- --keep-vars`. The root directory must contain `package.json` and `wrangler.jsonc`. Workers Builds installs dependencies from `package-lock.json`. Do not add GitHub repository deploy secrets; Cloudflare's Git integration manages its own build token.
4. In **Settings → Build → Build variables and secrets**, set `NEXT_PUBLIC_APP_ENV=preview`, `NEXT_PUBLIC_SUPABASE_URL=https://<TEST_PROJECT_REF>.supabase.co`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`. They are build variables because Next inlines `NEXT_PUBLIC_` values. Set `APP_ENV=preview` there as well. Do not supply any secret key to the build.
5. In **Settings → Variables and Secrets** for the **testing Worker runtime**, set `APP_ENV=preview`, `NEXT_PUBLIC_APP_ENV=preview`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the same test values. The publishable key is public; choose Secret type for any future sensitive runtime value. The deploy command's `--keep-vars` preserves dashboard variables. Leave `SUPABASE_SECRET_KEY`, `TURNSTILE_SECRET_KEY`, and `ENABLE_PUBLIC_ENQUIRIES` unset.
6. Confirm the Git connection points only to `develop`, the build settings point to the test Supabase project, and the Worker name is `slv-academy-testing`. After review, allow the first `develop` build. No custom domain or paid feature is required. See [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [workers.dev routing](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), and [OpenNext environment variables](https://opennext.js.org/cloudflare/howtos/env-vars).

GitHub Actions `ci.yml` remains verification only. It runs on `develop` and `main` without cloud credentials. Cloudflare Workers Builds handles the eventual `develop` deployment. A green CI run does not itself authorize creating cloud resources or pushing migrations.

## 4. Testing Worker smoke checks, after the first authorized deployment

Use only synthetic credentials and data. Check `/` (200), `/admin` (redirect before login), `/api/admin/session` (401 before login), and `POST /api/enquiries` (503). Sign in with the synthetic admin and verify a `Secure; HttpOnly; SameSite=Lax` session cookie, admin page and API access, token refresh, logout, and rejection of a synthetic non-admin. Verify the UI at 390px and desktop width in Chromium and WebKit. Inspect Worker logs and Supabase metrics for errors and watch Free plan CPU usage; local `workerd` cannot establish that cloud traffic stays under 10 ms CPU. If the CPU cap is exceeded, stop the rollout and revise the architecture or plan before inviting users.

Do not submit real enquiries. Keep the public enquiry endpoint closed until a Turnstile widget, verified token, trusted client address, rate limits, consent wording and production security review are complete.

## Future production, not part of the initial rollout

Create a separate Worker with its own Wrangler configuration and a separate Supabase project, sourced from protected `main`. Review and apply production migrations manually and independently. Configure production build variables and runtime secrets separately. Require reviewed CI and an explicit release approval before connecting `main` or enabling public enquiry submission. The Free plan's two active Supabase project allowance can cover one testing and one future production project, subject to current quotas.
