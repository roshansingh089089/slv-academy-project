import { NextRequest, NextResponse } from 'next/server';
import { createCookieSupabaseClient } from '@/lib/auth/cookies';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0', Pragma: 'no-cache', 'X-Robots-Tag': 'noindex, nofollow' };

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === '/admin/login' || path === '/api/admin/auth/login' || path === '/api/admin/auth/logout') {
    const response = NextResponse.next({ request });
    Object.entries(privateHeaders).forEach(([name, value]) => response.headers.set(name, value));
    return response;
  }
  let response = NextResponse.next({ request });
  const client = createCookieSupabaseClient(
    () => request.cookies.getAll(),
    values => {
      values.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    },
  );
  const finish = (result: NextResponse) => {
    response.cookies.getAll().forEach(cookie => result.cookies.set(cookie));
    Object.entries(privateHeaders).forEach(([name, value]) => result.headers.set(name, value));
    return result;
  };
  const { data, error } = await client.auth.getUser();
  const api = path.startsWith('/api/');
  if (error || !data.user) {
    return finish(api
      ? NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
      : NextResponse.redirect(new URL('/admin/login', request.url)));
  }
  const { data: profile, error: roleError } = await client.from('profiles').select('role').eq('id', data.user.id).single();
  if (roleError || profile?.role !== 'admin') {
    return finish(api
      ? NextResponse.json({ error: 'Access denied.' }, { status: 403 })
      : new NextResponse('Access denied.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
  }
  return finish(response);
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
