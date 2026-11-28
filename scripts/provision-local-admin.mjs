import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import readline from 'node:readline/promises';

if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run this command in an interactive terminal.');
process.loadEnvFile('.env.local');
if (process.env.APP_ENV !== 'local' || process.env.NEXT_PUBLIC_APP_ENV !== 'local') throw new Error('Local mode is required.');
const status = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const url = new URL(status.API_URL);
if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname)
  || process.env.NEXT_PUBLIC_SUPABASE_URL !== status.API_URL
  || process.env.SUPABASE_SECRET_KEY !== status.SECRET_KEY) throw new Error('The active local Supabase stack must match .env.local.');

async function hiddenQuestion(prompt) {
  process.stdout.write(prompt);
  return new Promise((resolve, reject) => {
    let value = '';
    process.stdin.setRawMode(true);
    process.stdin.resume();
    const finish = () => { process.stdin.setRawMode(false); process.stdin.off('data', onData); process.stdin.pause(); process.stdout.write('\n'); };
    const onData = chunk => {
      for (const key of chunk.toString('utf8')) {
        if (key === '\r' || key === '\n') { finish(); resolve(value); return; }
        if (key === '\u0003') { finish(); reject(new Error('Cancelled.')); return; }
        if (key === '\u007f') value = value.slice(0, -1);
        else if (key >= ' ') value += key;
      }
    };
    process.stdin.on('data', onData);
  });
}

const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
const email = (await prompt.question('Local admin email: ')).trim().toLowerCase();
const name = (await prompt.question('Display name: ')).trim();
prompt.close();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2 || name.length > 160) throw new Error('Enter a valid email and display name.');
const password = await hiddenQuestion('Password (at least 12 characters; hidden): ');
if (password.length < 12) throw new Error('Password must be at least 12 characters.');
const client = createClient(status.API_URL, status.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await client.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
if (error || !data.user) throw new Error('Could not create local administrator.');
const { error: roleError } = await client.from('profiles').update({ role: 'admin', full_name: name }).eq('id', data.user.id);
if (roleError) {
  await client.auth.admin.deleteUser(data.user.id);
  throw new Error('Could not assign local administrator role. The new account was removed.');
}
console.log('Local administrator created. Sign in at /admin/login.');
