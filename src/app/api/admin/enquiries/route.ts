import { NextRequest } from 'next/server';
import { adminContext, json, readJson } from '@/lib/crm/http';
import { createEnquirySchema, istRange, listQuerySchema, courseTitle } from '@/lib/crm/contracts';
import { normalizeIndianMobile } from '@/lib/enquiries/schema';

export async function GET(request: NextRequest) {
  const auth = await adminContext(); if (auth.error) return auth.error;
  const parsed = listQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return json({ error: 'Invalid filters.' }, 400);
  const f = parsed.data;
  const range = f.from || f.to ? istRange(f.from, f.to) : null;
  if ((f.from || f.to) && !range) return json({ error: 'Invalid date range.' }, 400);
  let query = auth.context!.client.from('admin_enquiry_list').select('id,student_name,guardian_phone,programme,preferred_mode,lead_source,status,created_at,updated_at,version,demo_at,closed_reason', { count: 'exact' });
  if (f.q) query = query.or(`student_name.ilike.*${f.q}*,guardian_phone.ilike.*${f.q}*`);
  if (f.status) query = query.eq('status', f.status);
  if (f.programme) query = query.eq('programme', f.programme);
  if (f.source) query = query.eq('lead_source', f.source);
  if (f.mode) query = query.eq('preferred_mode', f.mode);
  if (range) query = query.gte('created_at',range.from).lt('created_at',range.to);
  const { data, count, error } = await query.order(f.sort, { ascending: f.direction === 'asc' }).order('id').range((f.page-1)*f.pageSize,f.page*f.pageSize-1);
  if (error) return json({ error: 'Unable to load enquiries.' }, 500);
  return json({ items: data, total: count ?? 0, page: f.page, pageSize: f.pageSize });
}

export async function POST(request: NextRequest) {
  const auth = await adminContext(); if (auth.error) return auth.error;
  const input = await readJson(request); if (input.error) return input.error;
  const parsed = createEnquirySchema.safeParse(input.body);
  if (!parsed.success) return json({ error: 'Check the enquiry fields.', fields: parsed.error.flatten().fieldErrors }, 400);
  const v = parsed.data; const phone = normalizeIndianMobile(v.guardianPhone);
  if (!phone) return json({ error: 'Enter a valid Indian mobile number.', fields: { guardianPhone: ['Invalid mobile number.'] } }, 400);
  const { data: course } = await auth.context!.client.from('courses').select('id').eq('title',courseTitle(v.programme)).eq('is_active',true).maybeSingle();
  const { data, error } = await auth.context!.client.from('enquiries').insert({ guest_student_name:v.studentName,guest_contact_name:v.guardianName || 'Parent or guardian',guest_contact_phone:phone,requested_programme:v.programme,preferred_mode:v.mode,lead_source:v.source, message:v.message || null,course_id:course?.id || null,created_by:auth.context!.userId,status:'new' }).select('id,version').single();
  if (error) return json({ error: 'Unable to create enquiry.' }, 500);
  return json({ enquiry: data }, 201);
}
