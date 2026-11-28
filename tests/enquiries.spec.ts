import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const local = JSON.parse(execFileSync('./node_modules/.bin/supabase', ['status', '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const rest = new URL(local.REST_URL);
if (!['127.0.0.1', 'localhost'].includes(rest.hostname)) throw new Error('Local Supabase required');
const input = (name: string) => ({ studentName: name, guardianMobile: '98765 43210', programme: 'Class 10', preferredMode: 'Online', guardianConsent: true, leadSource: 'playwright', utmSource: 'synthetic-test', utmCampaign: 'phase3' });

async function rows(key: string) {
  const response = await fetch(`${rest}/enquiries?idempotency_hash=eq.${key}&select=id,status,guest_student_name,guest_contact_phone,requested_programme,consent_version,consent_acknowledged_at,utm_campaign`, { headers: { apikey: local.SERVICE_ROLE_KEY, Authorization: `Bearer ${local.SERVICE_ROLE_KEY}` } });
  expect(response.ok).toBeTruthy();
  return response.json();
}

for (const viewport of [{ width: 390, height: 700 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}px enquiry form persists and confirms only after success`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'cf-connecting-ip': `synthetic-form-${randomUUID()}` });
    await page.setViewportSize(viewport);
    await page.goto('/?utm_source=synthetic-test&utm_campaign=phase3');
    await page.getByRole('button', { name: 'Book a free demo' }).click();
    const name = `Synthetic Student ${randomUUID().slice(0, 8)}`;
    await page.getByRole('textbox', { name: 'Student name' }).fill(name);
    await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).fill('98765 43210');
    await page.getByRole('combobox', { name: 'Programme' }).selectOption('Class 10');
    await page.getByRole('combobox', { name: 'Preferred mode' }).selectOption('Online');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.getByRole('status')).toContainText('SLV Academy will contact you');
    await expect(page.getByRole('status')).toContainText('has not been confirmed');
    const response = await fetch(`${rest}/enquiries?guest_student_name=eq.${encodeURIComponent(name)}&select=id,status,guest_contact_phone,consent_version,utm_source`, { headers: { apikey: local.SERVICE_ROLE_KEY, Authorization: `Bearer ${local.SERVICE_ROLE_KEY}` } });
    const records = await response.json();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ status: 'new', guest_contact_phone: '+919876543210', consent_version: 'guest-enquiry-local-v1', utm_source: 'synthetic-test' });
  });
}

test('validation, idempotency, same guardian number for different students, and private access', async ({ request }) => {
  const key = randomUUID();
  const headers = { 'Idempotency-Key': key, 'Content-Type': 'application/json', 'cf-connecting-ip': `test-${key}` };
  const first = await request.post('/api/enquiries', { headers, data: input(`Synthetic A ${key.slice(0, 6)}`) });
  expect(first.status()).toBe(201);
  const firstBody = await first.json();
  expect(firstBody.status).toBe('received');
  const retry = await request.post('/api/enquiries', { headers, data: input(`Synthetic A ${key.slice(0, 6)}`) });
  expect(retry.status()).toBe(200);
  expect((await retry.json()).id).toBe(firstBody.id);
  const conflict = await request.post('/api/enquiries', { headers, data: input(`Synthetic B ${key.slice(0, 6)}`) });
  expect(conflict.status()).toBe(409);
  const second = await request.post('/api/enquiries', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: input(`Synthetic B ${key.slice(0, 6)}`) });
  expect(second.status()).toBe(201);
  expect((await second.json()).id).not.toBe(firstBody.id);
  const invalid = await request.post('/api/enquiries', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: { ...input('Synthetic Invalid'), guardianConsent: false } });
  expect(invalid.status()).toBe(422);
  const invalidPhone = await request.post('/api/enquiries', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: { ...input('Synthetic Invalid'), guardianMobile: '12345' } });
  expect(invalidPhone.status()).toBe(422);
  const invalidProgramme = await request.post('/api/enquiries', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: { ...input('Synthetic Invalid'), programme: 'Unsupported' } });
  expect(invalidProgramme.status()).toBe(422);
  const directRead = await request.get(`${rest}/enquiries?select=id`, { headers: { apikey: local.ANON_KEY, Authorization: `Bearer ${local.ANON_KEY}` } });
  expect([401, 403]).toContain(directRead.status());
  const directWrite = await request.post(`${rest}/enquiries`, { headers: { apikey: local.ANON_KEY, Authorization: `Bearer ${local.ANON_KEY}` }, data: { guest_student_name: 'Invalid' } });
  expect([401, 403]).toContain(directWrite.status());
});

test('rate limit rejects sixth distinct submission for one client', async ({ request }) => {
  const address = `synthetic-${randomUUID()}`;
  for (let i = 0; i < 5; i++) {
    const response = await request.post('/api/enquiries', { headers: { 'Idempotency-Key': randomUUID(), 'cf-connecting-ip': address }, data: input(`Rate Test ${i} ${address.slice(-6)}`) });
    expect(response.status()).toBe(201);
  }
  const denied = await request.post('/api/enquiries', { headers: { 'Idempotency-Key': randomUUID(), 'cf-connecting-ip': address }, data: input(`Rate Test 6 ${address.slice(-6)}`) });
  expect(denied.status()).toBe(429);
});

test('failed persistence never displays a success message', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.route('**/api/enquiries', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'We could not submit your enquiry. Please try again.' }) }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Book a free demo' }).click();
  await page.getByRole('textbox', { name: 'Student name' }).fill('Synthetic Failure');
  await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).fill('9876543210');
  await page.getByRole('combobox', { name: 'Programme' }).selectOption('Class 10');
  await page.getByRole('combobox', { name: 'Preferred mode' }).selectOption('Online');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('could not submit');
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Send enquiry' })).toBeEnabled();
});
