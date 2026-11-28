# Environment setup

Two modes are defined: `local` for Docker Supabase, and `production` for a future Cloudflare Worker with Supabase Cloud. No production project, Worker, or remote link is configured in this repository.

## Configuration contract

`src/lib/env/public.ts` validates browser-safe build values. `src/lib/env/server.ts` validates request-time secrets, matches the mode to the public build, and refuses production without Turnstile verification. The browser and request-scoped Supabase clients use only the publishable key. The enquiry persistence module imports the server-only configuration and uses the privileged key only for its restricted RPC. The modal calls the relative path `/api/enquiries`.

| Variable | Scope | Local value/source | Future production source |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_ENV` | Public, build time | `local` | `production` build variable |
| `NEXT_PUBLIC_SUPABASE_URL` | Public, build time | Loopback API URL from `supabase status` | HTTPS `https://<project-ref>.supabase.co` build variable |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public, build time | Local publishable key from `supabase status` | Supabase Cloud publishable key build variable |
| `APP_ENV` | Server runtime | `local` | `production` Worker text binding |
| `SUPABASE_SECRET_KEY` | Server runtime secret | Local secret key from `supabase status` | Supabase Cloud privileged key, stored as a Worker secret |
| `TURNSTILE_SECRET_KEY` | Server runtime secret | Unset; local form works without it | Required Worker secret, after adding a matching widget |

The production URL guard intentionally accepts standard Supabase Cloud hostnames only. If a custom Supabase domain is approved later, update the guard and its tests before setting it. Do not place privileged or Turnstile secrets in `NEXT_PUBLIC_*`, Wrangler `vars`, GitHub build variables, or committed files. Supabase secret keys bypass RLS; the application limits their use to the server-only enquiry module and its restricted database function.

## Local development

```bash
nvm use 24
npm ci
npm run db:start
cp .env.example .env.local
npx supabase status --output pretty
```

Set the two local keys in `.env.local` from the status output. Keep both mode fields as `local`. Start the app with `npm run dev`; run `npm run db:test`, `npm run test:env`, `npm run typecheck`, `npm run build`, and `npm run test:responsive` for verification. `.env.local`, `.env.*` other than the safe example, `.dev.vars*`, and `.wrangler/` are ignored by Git. The example contains placeholders only. Do not add real student information to seed or tests.

`supabase/config.jsonc` has a distinct local project ID and seeds synthetic rows only during a **local** reset. The application never executes reset commands. No package script links to or pushes a remote project. `npm run check:migrations` checks that versioned migrations contain no sample records or remote mutation commands.

## CI environment

`.github/workflows/ci.yml` runs for pull requests and pushes to `develop` and `main`. It starts Docker Supabase, generates an ignored `.env.local` using `npm run ci:env`, and runs the environment checks, migration boundary check, database and REST tests, typecheck, build, and Chromium/WebKit Playwright suite. The helper refuses `APP_ENV=production` and remote database configuration; it writes local keys with restrictive file permissions and does not print them. CI needs no Supabase Cloud or Cloudflare credential.

## Future Cloudflare configuration

Next.js inlines `NEXT_PUBLIC_*` values at build time, so supply the three public variables to the Cloudflare build environment before building. Supply `APP_ENV` as a Worker text binding and the secret and Turnstile values as Worker **runtime secrets**. The selected Workers adapter must enable `nodejs_compat`; with a current compatibility date, Cloudflare exposes bindings through `process.env`, matching the server configuration module. Build and runtime modes and Supabase project URLs must agree. Changing a public value requires a new build, while rotating a runtime secret does not require placing it in a browser bundle.

The current `next build` verifies the Next application only; a Workers adapter and Workers-runtime smoke test are still required before deployment. Cloudflare currently recommends vinext for Next.js Workers deployment, so select and test that adapter when production work is approved. The inactive `wrangler.example.jsonc` is only a compatibility reference. Do not enable `TURNSTILE_SECRET_KEY` until the frontend widget is implemented; production mode deliberately fails closed without it.

References: [Cloudflare Workers environment variables](https://developers.cloudflare.com/workers/configuration/environment-variables/), [Cloudflare Next.js deployment](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).

## Verification performed locally

With Node.js 24 and the Docker stack, `npm run check:migrations` and all three `npm run test:env` checks passed. `npm run db:test` passed 57 pgTAP checks and three REST authorization checks; typecheck and `next build` passed. Playwright passed 39 Chromium/WebKit tests with one intentional WebKit skip for a Chromium-only performance case. A separate process started with `APP_ENV=production` against the local build returned a safe HTTP 503 from the enquiry endpoint, confirming mode mismatch fails closed. A scan of `.next/static` found no local secret-key value. The GitHub workflow has been added but has not been executed on GitHub yet.

## Local admin Auth

`npm run admin:provision:local` reads the ignored `.env.local`, confirms `APP_ENV=local`, compares its API URL and secret key to the active Docker stack, then prompts for credentials without echoing the password. It cannot provision against a remote project. The local Auth config sets `enable_signup=false`; do not rely on that local config to change a future Supabase Cloud project's Auth settings. Admin cookies are HttpOnly and Secure when `NEXT_PUBLIC_APP_ENV=production`; proxy and page/API code verify Auth identity and the database role on each protected request. No admin credential belongs in CI variables or seed data.
