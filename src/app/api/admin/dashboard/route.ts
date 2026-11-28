import { NextRequest } from 'next/server';
import { adminContext, json } from '@/lib/crm/http';
import { dateRangeSchema, istRange } from '@/lib/crm/contracts';

export async function GET(request: NextRequest) {
  const auth = await adminContext();
  if (auth.error) return auth.error;
  const parsed = dateRangeSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const range = parsed.success && istRange(parsed.data.from, parsed.data.to);
  if (!range) return json({ error: 'Invalid date range.' }, 400);
  const { data, error } = await auth.context!.client.rpc('admin_crm_summary', { p_from: range.from, p_to: range.to });
  if (error) return json({ error: 'Unable to load dashboard.' }, 500);
  return json({ data, range: { from: range.fromDay, to: range.toDay } });
}
