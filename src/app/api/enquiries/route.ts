import { NextRequest, NextResponse } from 'next/server';
import { enquirySchema, normalizeIndianMobile } from '@/lib/enquiries/schema';
import { persistGuestEnquiry } from '@/lib/enquiries/persistence';
import { getServerEnv } from '@/lib/env/server';

export const runtime = 'nodejs';
const reply = (body: object, status: number) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function verifyTurnstile(token: string | undefined, request: NextRequest): Promise<boolean> {
  const secret = getServerEnv().TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Only local mode permits this; getServerEnv guards production.
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) });
  if (!response.ok) return false;
  const result = await response.json() as { success?: boolean; hostname?: string };
  const expectedHost = request.headers.get('host')?.split(':')[0];
  return result.success === true && !!expectedHost && result.hostname === expectedHost;
}

export async function POST(request: NextRequest) {
  // Public submissions remain closed until the widget, trusted client address,
  // and production abuse controls have been reviewed together.
  if (process.env.ENABLE_PUBLIC_ENQUIRIES !== 'true' || process.env.APP_ENV !== 'local') {
    return reply({ error: 'Online enquiries are temporarily unavailable. Please call or WhatsApp us.' }, 503);
  }
  const key = request.headers.get('idempotency-key');
  if (!key || !/^[a-zA-Z0-9_-]{16,100}$/.test(key)) return reply({ error: 'A valid Idempotency-Key header is required.' }, 400);
  if (Number(request.headers.get('content-length') ?? '0') > 4096) return reply({ error: 'Request is too large.' }, 413);
  let raw: unknown;
  try {
    const body = await request.text();
    if (body.length > 4096) return reply({ error: 'Request is too large.' }, 413);
    raw = JSON.parse(body);
  } catch { return reply({ error: 'Invalid JSON body.' }, 400); }
  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) return reply({ error: 'Please check the enquiry details.', fields: parsed.error.issues.map(issue => issue.path.join('.')) }, 422);
  const phone = normalizeIndianMobile(parsed.data.guardianMobile);
  if (!phone) return reply({ error: 'Enter a valid Indian mobile number.', fields: ['guardianMobile'] }, 422);
  try {
    if (!await verifyTurnstile(parsed.data.turnstileToken, request)) return reply({ error: 'Verification failed. Please try again.' }, 403);
    // Trust only the server connection for local development; production proxy rules need explicit review.
    const clientAddress = request.headers.get('cf-connecting-ip') ?? 'local-client';
    const outcome = await persistGuestEnquiry(parsed.data, phone, key, clientAddress);
    if (outcome.result === 'limited') return reply({ error: 'Too many requests. Please try again later.' }, 429);
    if (outcome.result === 'conflict') return reply({ error: 'This request key was already used for different details.' }, 409);
    if (outcome.result !== 'accepted') return reply({ error: 'Please check the enquiry details.' }, 422);
    return reply({ id: outcome.id, status: 'received', replayed: !!outcome.replayed, message: 'Thank you. SLV Academy will contact you about your enquiry.' }, outcome.replayed ? 200 : 201);
  } catch { return reply({ error: 'We could not submit your enquiry. Please try again.' }, 503); }
}
