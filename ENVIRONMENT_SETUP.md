# Environment setup

Three modes are defined: `local` for Docker Supabase, `preview` for a synthetic-data Cloudflare testing Worker and dedicated Supabase Free project, and `production` for a separate future Worker and database. No cloud project, Worker, or remote link has been configured yet. See `DEPLOYMENT.md` for exact setup steps.

## Configuration contract

`src/lib/env/public.ts` validates browser-safe values; Next embeds `NEXT_PUBLIC_*` at build time. `src/lib/env/server.ts` validates privileged values if the public enquiry persistence path is used. Admin authentication uses only the Supabase publishable key and request-scoped cookies. The public enquiry route stays closed in both cloud modes, so the testing Worker does not need a privileged Supabase key or Turnstile secret.

| Variable | Local | Cloud testing | Future production |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_ENV` | `local` | `preview` | `production` |
| `NEXT_PUBLIC_SUPABASE_URL` | Loopback API URL from `supabase status` | Dedicated test project HTTPS URL | Separate production project HTTPS URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Local publishable key | Test publishable key | Production publishable key |
| `APP_ENV` | `local` | `preview` | `production` |
| `SUPABASE_SECRET_KEY` | Local secret key | Unset while public enquiries are closed | Provision only before approved public enquiry launch |
| `TURNSTILE_SECRET_KEY` | Unset | Unset while public enquiries are closed | Provision with a matching widget before launch |
| `ENABLE_PUBLIC_ENQUIRIES` | Unset by default; `true` for synthetic local tests only | Unset | Unset |

Cloud URL validation accepts standard `https://<project-ref>.supabase.co` hosts. Preview and production must use different projects. Never place privileged or Turnstile keys in `NEXT_PUBLIC_*`, Wrangler `vars`, GitHub variables, or committed files. A Supabase secret key bypasses RLS; the app's server-only enquiry module is its sole intended user.

## Local development

```sh
nvm use 24
npm ci
npm run db:start
cp .env.example .env.local
npx supabase status --output pretty
```

Set the two local keys in `.env.local` from the status output, keeping both mode fields as `local`. Run `npm run dev` for Next development. For verification, run `npm run check:migrations`, `npm run test:env`, `npm run typecheck`, `npm run build:worker`, `npm run test:worker:auth`, and `ENABLE_PUBLIC_ENQUIRIES=true npm run test:responsive`. The Worker auth test starts local `workerd` at port 3100 and uses only synthetic local accounts. The regular Playwright suite uses local Next and Supabase; `ENABLE_PUBLIC_ENQUIRIES=true` is set only for that synthetic test command. Local secrets and Worker files are ignored by Git.

`supabase/config.jsonc` has a distinct local project ID. `supabase/seed.sql` is for local resets only. No CI job links or pushes a remote database. `npm run admin:provision:local` verifies the local stack and cannot provision a cloud project.

## GitHub and Cloudflare

GitHub Actions `ci.yml` runs verification on `develop` and `main` without cloud credentials. The testing Worker is configured separately with Cloudflare Workers Builds from `develop`. Supply `NEXT_PUBLIC_APP_ENV=preview`, the test Supabase URL and publishable key, and `APP_ENV=preview` in **Build variables and secrets**. Supply the same values in the testing Worker's **runtime Variables and Secrets**. OpenNext and `wrangler.jsonc` provide the Workers adapter and `nodejs_compat`. The Worker deploy command uses `--keep-vars` to preserve dashboard runtime variables.

The local OpenNext Worker build and Wrangler dry run passed. Local `workerd` returned 200 for `/`, 307 for unauthenticated `/admin`, 401 for `/api/admin/session`, and 503 for `/api/enquiries`. The admin auth suite passed 24 Chromium/WebKit tests in local `workerd`, including login, refresh, logout, and role checks. A synthetic preview-mode build passed without a privileged key. OpenNext warns that Node.js proxy support is experimental; verify cookies again after the authorized cloud testing deployment. Free plan CPU usage cannot be proven locally.

References: [Cloudflare Workers environment variables](https://developers.cloudflare.com/workers/configuration/environment-variables/), [OpenNext environment variables](https://opennext.js.org/cloudflare/howtos/env-vars), [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
