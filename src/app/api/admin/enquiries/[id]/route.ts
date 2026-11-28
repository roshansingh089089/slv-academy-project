import { NextRequest } from 'next/server';
import { adminContext, json, readJson } from '@/lib/crm/http';
import { updateEnquirySchema, uuidSchema, courseTitle } from '@/lib/crm/contracts';
import { normalizeIndianMobile } from '@/lib/enquiries/schema';
import type { Database } from '@/lib/supabase/database.types';

type Params = { params: Promise<{ id: string }> };
export async function GET(_request: NextRequest, { params }: Params) {
  const auth = await adminContext(); if (auth.error) return auth.error;
  const { id } = await params; if (!uuidSchema.safeParse(id).success) return json({ error:'Invalid enquiry.' },400);
  const client = auth.context!.client;
  const [enquiry, followups, events] = await Promise.all([
    client.from('admin_enquiry_list').select('*').eq('id',id).maybeSingle(),
    client.from('enquiry_followups').select('id,note,due_at,completed_at,outcome,created_at,updated_at,actor_profile_id,updated_by,version').eq('enquiry_id',id).order('created_at',{ascending:false}),
    client.from('enquiry_events').select('id,previous_status,new_status,note,created_at,actor_profile_id').eq('enquiry_id',id).order('created_at',{ascending:false}),
  ]);
  if (enquiry.error || followups.error || events.error) return json({ error:'Unable to load enquiry.' },500);
  if (!enquiry.data) return json({ error:'Enquiry not found.' },404);
  return json({ enquiry:enquiry.data,followups:followups.data,events:events.data });
}
export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await adminContext(); if (auth.error) return auth.error;
  const { id } = await params; if (!uuidSchema.safeParse(id).success) return json({ error:'Invalid enquiry.' },400);
  const input=await readJson(request); if(input.error)return input.error;
  const parsed=updateEnquirySchema.safeParse(input.body);
  if(!parsed.success)return json({error:'Check the enquiry fields.',fields:parsed.error.flatten().fieldErrors},400);
  const v=parsed.data; const phone=v.guardianPhone===undefined?undefined:normalizeIndianMobile(v.guardianPhone);
  if(v.guardianPhone!==undefined&&!phone)return json({error:'Enter a valid Indian mobile number.'},400);
  const updates: Database['public']['Tables']['enquiries']['Update']={version:v.expectedVersion+1};
  if(v.studentName!==undefined)updates.guest_student_name=v.studentName;
  if(v.guardianName!==undefined)updates.guest_contact_name=v.guardianName;
  if(phone!==undefined)updates.guest_contact_phone=phone;
  if(v.programme!==undefined){
    updates.requested_programme=v.programme;
    const {data:course}=await auth.context!.client.from('courses').select('id').eq('title',courseTitle(v.programme)).eq('is_active',true).maybeSingle();
    updates.course_id=course?.id||null;
  }
  if(v.mode!==undefined)updates.preferred_mode=v.mode;
  if(v.source!==undefined)updates.lead_source=v.source;
  if(v.message!==undefined)updates.message=v.message;
  if(Object.keys(updates).length===1)return json({error:'No changes provided.'},400);
  const {data,error}=await auth.context!.client.from('enquiries').update(updates).eq('id',id).is('student_id',null).eq('version',v.expectedVersion).select('id,version').maybeSingle();
  if(error)return json({error:'Unable to update enquiry.'},500);
  if(!data)return json({error:'Enquiry changed or is unavailable. Refresh and retry.'},409);
  return json({enquiry:data});
}
