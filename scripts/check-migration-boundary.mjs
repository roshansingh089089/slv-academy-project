import { readFileSync, readdirSync } from 'node:fs';

const migrations = readdirSync('supabase/migrations');
if (!migrations.length || migrations.some(name => !/^\d{14}_[a-z0-9_]+\.sql$/.test(name))) {
  throw new Error('Migrations must be timestamped SQL files.');
}
for (const name of migrations) {
  const sql = readFileSync(`supabase/migrations/${name}`, 'utf8');
  if (/example\.invalid|sample (student|guardian|teacher)|synthetic (student|guardian|teacher)/i.test(sql)) {
    throw new Error(`Test seed data found in migration ${name}.`);
  }
}
const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
if (Object.values(scripts).some(value => /supabase\s+(?:db\s+(?:reset|push)|link)\b|--include-seed/i.test(value))) {
  throw new Error('Package scripts must not reset, link, or push a database.');
}
console.log('Migration package contains no synthetic seed records or remote database commands.');
