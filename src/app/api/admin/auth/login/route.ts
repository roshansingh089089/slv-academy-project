import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCookieSupabaseClient } from '@/lib/auth/cookies';
import { isSameOriginPost } from '@/lib/auth/origin';

export const runtime = 'nodejs';
const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(1024) }).strict();
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Pragma: 'no-cache' };

export async function POST(request: NextRequest) {
  if (!isSameOriginPost(request) || !request.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 403, headers });
  }
  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return NextResponse.json({ error: 'Unable to sign in.' }, { status: 400, headers });
    input = JSON.parse(raw);
  } catch { return NextResponse.json({ error: 'Unable to sign in.' }, { status: 400, headers }); }
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: 'Unable to sign in.' }, { status: 401, headers });

  const response = NextResponse.json({ ok: true }, { headers });
  const client = createCookieSupabaseClient(
    () => request.cookies.getAll(),
    values => values.forEach(({ name, value, options }) => {
      request.cookies.set(name, value);
      response.cookies.set(name, value, options);
    }),
  );
  const { error } = await client.auth.signInWithPassword(parsed.data);
  if (error) return NextResponse.json({ error: 'Unable to sign in.' }, { status: 401, headers });
  const { data: identity, error: identityError } = await client.auth.getUser();
  if (identityError || !identity.user) {
    await client.auth.signOut({ scope: 'local' });
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 401, headers });
  }
  const { data: profile, error: roleError } = await client.from('profiles').select('role').eq('id', identity.user.id).single();
  if (roleError || profile?.role !== 'admin') {
    await client.auth.signOut({ scope: 'local' });
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 401, headers });
  }
  return response;
}
