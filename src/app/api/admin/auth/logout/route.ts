import { NextRequest, NextResponse } from 'next/server';
import { createCookieSupabaseClient } from '@/lib/auth/cookies';
import { isSameOriginPost } from '@/lib/auth/origin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';

export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store, max-age=0', Pragma: 'no-cache' };
  if (!isSameOriginPost(request)) {
    return NextResponse.json({ error: 'Unable to sign out.' }, { status: 403, headers });
  }
  const response = NextResponse.json({ ok: true }, { headers });
  const client = createCookieSupabaseClient(
    () => request.cookies.getAll(),
    values => values.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
  );
  await client.auth.signOut({ scope: 'local' });
  // Clear local cookies even if the Auth sign-out request could not reach Supabase.
  for (const cookie of request.cookies.getAll()) {
    if (/^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/.test(cookie.name)) {
      response.cookies.set(cookie.name, '', { httpOnly: true, sameSite: 'lax', secure: getSupabasePublicConfig().mode === 'production', path: '/', maxAge: 0 });
    }
  }
  return response;
}
