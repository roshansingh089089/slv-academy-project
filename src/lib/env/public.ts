import { z } from 'zod';

const publicSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(['local', 'preview', 'production']),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_').min(20),
});

/** These are the only values allowed in browser bundles. Next inlines NEXT_PUBLIC_* at build time. */
export function getPublicEnv() {
  const result = publicSchema.safeParse({
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!result.success || result.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith('REPLACE_WITH_')) {
    throw new Error('Public Supabase configuration is missing or invalid.');
  }
  const url = new URL(result.data.NEXT_PUBLIC_SUPABASE_URL);
  if (url.username || url.password || url.search || url.hash || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
    throw new Error('Public Supabase URL is invalid.');
  }
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (result.data.NEXT_PUBLIC_APP_ENV === 'local' && (url.protocol !== 'http:' || !loopback)) {
    throw new Error('Local mode requires a loopback HTTP Supabase URL.');
  }
  if (result.data.NEXT_PUBLIC_APP_ENV !== 'local' && (url.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname))) {
    throw new Error(`${result.data.NEXT_PUBLIC_APP_ENV === 'production' ? 'Production' : 'Preview'} mode requires a Supabase Cloud HTTPS URL.`);
  }
  return {
    mode: result.data.NEXT_PUBLIC_APP_ENV,
    url: url.toString().replace(/\/$/, ''),
    publishableKey: result.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
