import { getPublicEnv } from '@/lib/env/public';

/** Publishable Supabase configuration; safe for browser and request-scoped clients. */
export const getSupabasePublicConfig = getPublicEnv;
