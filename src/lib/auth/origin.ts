import { getSupabasePublicConfig } from '@/lib/supabase/config';
import type { NextRequest } from 'next/server';

/** Require a browser POST from this host; reject missing, foreign, or downgraded origins. */
export function isSameOriginPost(request: NextRequest) {
  const header = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!header || !host) return false;
  try {
    const origin = new URL(header);
    const protocol = getSupabasePublicConfig().mode === 'production' ? 'https:' : 'http:';
    return origin.protocol === protocol && origin.host === host && origin.pathname === '/';
  } catch { return false; }
}
