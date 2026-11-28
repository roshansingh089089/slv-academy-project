import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminCheck =
  | { allowed: true; userId: string; email: string; client: Awaited<ReturnType<typeof createSupabaseServerClient>> }
  | { allowed: false; reason: 'unauthenticated' | 'forbidden' };

/** Verify with Supabase Auth, then read the authoritative role through the user's RLS session. */
export async function requireAdmin(): Promise<AdminCheck> {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return { allowed: false, reason: 'unauthenticated' };
  const { data: profile, error: roleError } = await client.from('profiles').select('role').eq('id', data.user.id).single();
  if (roleError || profile?.role !== 'admin') return { allowed: false, reason: 'forbidden' };
  return { allowed: true, userId: data.user.id, email: data.user.email || '', client };
}
