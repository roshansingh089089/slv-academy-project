import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

if (process.env.CI !== 'true') throw new Error('This helper is only for CI.');
if (process.env.APP_ENV === 'production' || process.env.SUPABASE_DB_URL || process.env.SUPABASE_PROJECT_REF) {
  throw new Error('CI must not receive production database configuration.');
}
const status = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const url = new URL(status.API_URL);
if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('CI Supabase must be local.');
if (!status.PUBLISHABLE_KEY?.startsWith('sb_publishable_') || !status.SECRET_KEY?.startsWith('sb_secret_')) throw new Error('Local Supabase keys are unavailable.');
writeFileSync('.env.local', `APP_ENV=local\nNEXT_PUBLIC_APP_ENV=local\nNEXT_PUBLIC_SUPABASE_URL=${status.API_URL}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${status.PUBLISHABLE_KEY}\nSUPABASE_SECRET_KEY=${status.SECRET_KEY}\n`, { mode: 0o600 });
console.log('Prepared ignored local-only CI environment.');
