import 'server-only';
import { cookies } from 'next/headers';
import { createCookieSupabaseClient } from '@/lib/auth/cookies';

/** Request-scoped, RLS-scoped client. A proxy refreshes cookies before Server Components render. */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createCookieSupabaseClient(
    () => cookieStore.getAll(),
    values => {
      try {
        values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch (error) {
        if (!(error instanceof Error && error.message.includes('Cookies can only be modified'))) throw error;
      }
    },
  );
}
