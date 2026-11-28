import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';
import { isSameOriginPost } from '@/lib/auth/origin';

export const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0', Pragma: 'no-cache' };
export const json = (data: object, status = 200) => NextResponse.json(data, { status, headers: privateHeaders });
export async function adminContext() {
  const context = await requireAdmin();
  return context.allowed ? { context } : { error: json({ error: context.reason === 'unauthenticated' ? 'Authentication required.' : 'Access denied.' }, context.reason === 'unauthenticated' ? 401 : 403) };
}
export async function readJson(request: NextRequest) {
  if (!isSameOriginPost(request) || !request.headers.get('content-type')?.startsWith('application/json')) return { error: json({ error: 'Invalid request.' }, 403) };
  try {
    const raw = await request.text();
    if (raw.length > 10000) return { error: json({ error: 'Request is too large.' }, 413) };
    return { body: JSON.parse(raw) as unknown };
  } catch { return { error: json({ error: 'Invalid JSON.' }, 400) }; }
}
