import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

const local = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
if (!['127.0.0.1', 'localhost'].includes(new URL(local.API_URL).hostname)) throw new Error('Local stack required');
const operator = createClient(local.API_URL, local.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const accounts: Record<string, { id: string; email: string; password: string }> = {};

async function makeAccount(role: 'admin' | 'guardian' | 'student' | 'teacher') {
  const email = `synthetic-${role}-${randomUUID()}@example.invalid`;
  const password = randomBytes(24).toString('base64url');
  const { data, error } = await operator.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Synthetic ${role}` } });
  if (error || !data.user) throw new Error(`Could not create synthetic ${role}`);
  if (role !== 'guardian') {
    const update = await operator.from('profiles').update({ role }).eq('id', data.user.id);
    if (update.error) throw new Error(`Could not assign synthetic ${role}`);
  }
  accounts[role] = { id: data.user.id, email, password };
}

async function sessionCookie(role: keyof typeof accounts) {
  const jar = new Map<string, string>();
  const client = createServerClient(local.API_URL, local.PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: values => values.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { error } = await client.auth.signInWithPassword({ email: accounts[role].email, password: accounts[role].password });
  if (error) throw new Error('Could not create synthetic session');
  const [name, value] = [...jar][0];
  return { name, value, url: 'http://127.0.0.1:3100', httpOnly: true, sameSite: 'Lax' as const };
}

function expireCookie(cookie: Awaited<ReturnType<typeof sessionCookie>>, refreshValid: boolean) {
  const state = JSON.parse(Buffer.from(cookie.value.slice(7), 'base64').toString());
  const [header, payload] = state.access_token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  claims.exp = Math.floor(Date.now() / 1000) - 60;
  const stalePayload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = createHmac('sha256', local.JWT_SECRET).update(`${header}.${stalePayload}`).digest('base64url');
  state.access_token = `${header}.${stalePayload}.${signature}`;
  state.expires_at = claims.exp;
  state.expires_in = 0;
  if (!refreshValid) state.refresh_token = 'invalid-refresh-token';
  return { ...cookie, value: `base64-${Buffer.from(JSON.stringify(state)).toString('base64')}` };
}

async function signIn(page: import('@playwright/test').Page, role: keyof typeof accounts) {
  await page.goto('/admin/login?next=https://example.invalid');
  await page.getByRole('textbox', { name: 'Email address' }).fill(accounts[role].email);
  await page.getByLabel('Password').fill(accounts[role].password);
  await page.getByRole('button', { name: 'Sign in securely' }).click();
}

test.beforeAll(async () => {
  for (const role of ['admin', 'guardian', 'student', 'teacher'] as const) await makeAccount(role);
});
test.afterAll(async () => {
  for (const account of Object.values(accounts)) await operator.auth.admin.deleteUser(account.id);
});

test('signup is disabled and unauthenticated pages and endpoints are protected', async ({ page, request }) => {
  const signup = await request.post(`${local.API_URL}/auth/v1/signup`, {
    headers: { apikey: local.PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    data: { email: `synthetic-public-${randomUUID()}@example.invalid`, password: randomBytes(24).toString('base64url') },
  });
  expect([403, 422]).toContain(signup.status());
  const endpoint = await request.get('/api/admin/session');
  expect(endpoint.status()).toBe(401);
  expect(endpoint.headers()['cache-control']).toContain('no-store');
  expect((await request.get('/api/admin/future-route')).status()).toBe(401);
  const pageResponse = await page.goto('/admin');
  expect(pageResponse?.url()).toContain('/admin/login');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  expect(pageResponse?.headers()['cache-control']).toContain('no-store');
});

test('invalid credentials and cross-origin login are rejected generically', async ({ page, request }) => {
  await page.goto('/admin/login');
  await page.getByRole('textbox', { name: 'Email address' }).fill(accounts.admin.email);
  await page.getByLabel('Password').fill('incorrect-password');
  await page.getByRole('button', { name: 'Sign in securely' }).click();
  await expect(page.locator('.admin-login-form').getByRole('alert')).toContainText('Unable to sign in');
  await expect(page).toHaveURL(/\/admin\/login$/);
  const denied = await request.post('/api/admin/auth/login', { headers: { Origin: 'https://example.invalid' }, data: { email: accounts.admin.email, password: accounts.admin.password } });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).error).toBe('Unable to sign in.');
});

for (const role of ['guardian', 'student', 'teacher'] as const) {
  test(`${role} credentials cannot enter admin`, async ({ page }) => {
    await signIn(page, role);
    await expect(page.locator('.admin-login-form').getByRole('alert')).toContainText('Unable to sign in');
    await expect(page).toHaveURL(/\/admin\/login\?next=https:\/\/example\.invalid$/);
    const cookies = await page.context().cookies();
    expect(cookies.filter(cookie => cookie.name.includes('auth-token'))).toHaveLength(0);
  });
}

test('admin login, verified endpoint, and logout', async ({ page }) => {
  await signIn(page, 'admin');
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Welcome to SLV Academy.' })).toBeVisible();
  const cookies = (await page.context().cookies()).filter(cookie => cookie.name.includes('auth-token'));
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every(cookie => cookie.httpOnly && cookie.sameSite === 'Lax')).toBeTruthy();
  const endpoint = await page.request.get('/api/admin/session');
  expect(endpoint.status()).toBe(200);
  expect(endpoint.headers()['cache-control']).toContain('no-store');
  expect((await endpoint.json()).user).toMatchObject({ id: accounts.admin.id, role: 'admin' });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await page.request.get('/api/admin/session')).status()).toBe(401);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('role removal is enforced on the next protected request', async ({ page }) => {
  await signIn(page, 'admin');
  await expect(page).toHaveURL(/\/admin$/);
  const change = await operator.from('profiles').update({ role: 'guardian' }).eq('id', accounts.admin.id);
  expect(change.error).toBeNull();
  expect((await page.request.get('/api/admin/session')).status()).toBe(403);
  const deniedPage = await page.goto('/admin');
  expect(deniedPage?.status()).toBe(403);
  const restore = await operator.from('profiles').update({ role: 'admin' }).eq('id', accounts.admin.id);
  expect(restore.error).toBeNull();
});

for (const role of ['guardian', 'student', 'teacher'] as const) {
  test(`${role} direct session cannot access protected page or endpoint`, async ({ page }) => {
    await page.context().addCookies([await sessionCookie(role)]);
    const endpoint = await page.request.get('/api/admin/session');
    expect(endpoint.status()).toBe(403);
    expect(endpoint.headers()['cache-control']).toContain('no-store');
    const protectedPage = await page.goto('/admin');
    expect(protectedPage?.status()).toBe(403);
    await expect(page.getByText('Access denied.')).toBeVisible();
  });
}

test('expired access token refreshes, but invalid refresh token is denied', async ({ page }) => {
  const cookie = await sessionCookie('admin');
  await page.context().addCookies([expireCookie(cookie, true)]);
  const refreshed = await page.request.get('/api/admin/session');
  expect(refreshed.status()).toBe(200);
  const after = (await page.context().cookies()).find(item => item.name === cookie.name);
  expect(after).toBeDefined();
  const state = JSON.parse(Buffer.from(after!.value.slice(7), 'base64').toString());
  expect(state.expires_at).toBeGreaterThan(Math.floor(Date.now() / 1000));
  expect(after!.httpOnly).toBeTruthy();
  await page.context().addCookies([expireCookie(cookie, false)]);
  const denied = await page.request.get('/api/admin/session');
  expect(denied.status()).toBe(401);
});

test('login page fits mobile and desktop viewports', async ({ page, browserName }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/admin/login');
    const card = page.locator('.admin-login-card');
    await expect(card).toBeVisible();
    const bounds = await card.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(15);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 15);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `artifacts/admin-${browserName}-${width}.png`, animations: 'disabled' });
  }
});
