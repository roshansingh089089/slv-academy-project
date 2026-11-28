import 'server-only';
import { z } from 'zod';
import { getPublicEnv } from './public';

const serverSchema = z.object({
  APP_ENV: z.enum(['local', 'preview', 'production']),
  SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_').min(20),
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
});

/** Runtime-only values. Never import this module from a Client Component. */
export function getServerEnv() {
  const result = serverSchema.safeParse({
    APP_ENV: process.env.APP_ENV,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY || undefined,
  });
  if (!result.success || result.data.SUPABASE_SECRET_KEY.startsWith('REPLACE_WITH_')) {
    throw new Error('Server environment configuration is missing or invalid.');
  }
  const publicEnv = getPublicEnv();
  if (result.data.APP_ENV !== publicEnv.mode) {
    throw new Error('Public and server environment modes do not match.');
  }
  if (result.data.APP_ENV !== 'local' && !result.data.TURNSTILE_SECRET_KEY) {
    throw new Error('Cloud mode requires server-side Turnstile verification.');
  }
  return { ...publicEnv, ...result.data };
}
