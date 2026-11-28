import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';

export const dynamic = 'force-dynamic';
export async function GET() {
  const context = await requireAdmin();
  const headers = { 'Cache-Control': 'private, no-store, max-age=0', Pragma: 'no-cache' };
  if (!context.allowed) return NextResponse.json({ error: context.reason === 'unauthenticated' ? 'Authentication required.' : 'Access denied.' }, { status: context.reason === 'unauthenticated' ? 401 : 403, headers });
  return NextResponse.json({ user: { id: context.userId, email: context.email, role: 'admin' } }, { headers });
}
