import { createServerClient } from '@supabase/ssr';
import type { CookieOptions } from '@supabase/ssr';
import type { Database } from '@/lib/supabase/database.types';
import { getSupabasePublicConfig } from '@/lib/supabase/config';

type Cookie = { name: string; value: string; options: CookieOptions };

/** Auth cookies are server-managed; admin UI does not read tokens in browser JavaScript. */
export function createCookieSupabaseClient(
  getAll: () => { name: string; value: string }[],
  setAll: (cookies: Cookie[]) => void,
) {
  const { url, publishableKey, mode } = getSupabasePublicConfig();
  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll,
      setAll(values) {
        setAll(values.map(({ name, value, options }) => ({
          name, value,
          options: { ...options, httpOnly: true, secure: mode === 'production', sameSite: 'lax', path: '/' },
        })));
      },
    },
  });
}
