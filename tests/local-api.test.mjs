import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';

const local = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const api = new URL(local.REST_URL);
assert.ok(['127.0.0.1', 'localhost'].includes(api.hostname), 'Only a local Supabase stack may be tested');

function tokenFor(userId) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({ aud: 'authenticated', role: 'authenticated', sub: userId, exp: Math.floor(Date.now() / 1000) + 3600 });
  const signature = createHmac('sha256', local.JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

async function getRows(table, token) {
  const response = await fetch(`${api}/${table}?select=id`, {
    headers: { apikey: local.ANON_KEY, Authorization: `Bearer ${token || local.ANON_KEY}` },
  });
  return { status: response.status, body: await response.json() };
}

test('anonymous can read public courses but not private students', async () => {
  const courses = await getRows('courses');
  assert.equal(courses.status, 200);
  assert.equal(courses.body.length, 4);
  const students = await getRows('students');
  assert.ok([401, 403].includes(students.status));
});

test('guardian, unrelated user, teacher, and admin have distinct student visibility', async () => {
  const ids = [
    ['10000000-0000-0000-0000-000000000001', 2],
    ['10000000-0000-0000-0000-000000000005', 0],
    ['10000000-0000-0000-0000-000000000003', 0],
    ['10000000-0000-0000-0000-000000000004', 2],
  ];
  for (const [id, expected] of ids) {
    const result = await getRows('students', tokenFor(id));
    assert.equal(result.status, 200);
    assert.equal(result.body.length, expected);
  }
});

test('guardian cannot promote own role through the REST API', async () => {
  const id = '10000000-0000-0000-0000-000000000001';
  const response = await fetch(`${api}/profiles?id=eq.${id}`, {
    method: 'PATCH',
    headers: {
      apikey: local.ANON_KEY,
      Authorization: `Bearer ${tokenFor(id)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role: 'admin' }),
  });
  assert.equal(response.status, 403);
});
