import {NextRequest} from 'next/server';
import {adminContext,json} from '@/lib/crm/http';
import {followupQuerySchema,istDayBounds} from '@/lib/crm/contracts';
export async function GET(request:NextRequest){
 const auth=await adminContext();if(auth.error)return auth.error;
 const parsed=followupQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
 if(!parsed.success)return json({error:'Invalid filters.'},400);
 const f=parsed.data,{start,end}=istDayBounds();
 let query=auth.context!.client.from('enquiry_followups').select('id,enquiry_id,note,due_at,completed_at,outcome,created_at,version,enquiries!inner(id,guest_student_name,guest_contact_phone,requested_programme,status)',{count:'exact'});
 if(f.bucket==='completed')query=query.not('completed_at','is',null);
 else {query=query.is('completed_at',null).not('due_at','is',null);if(f.bucket==='today')query=query.gte('due_at',start).lt('due_at',end);if(f.bucket==='overdue')query=query.lt('due_at',start);if(f.bucket==='upcoming')query=query.gte('due_at',end);}
 const {data,count,error}=await query.order(f.bucket==='completed'?'completed_at':'due_at',{ascending:f.bucket!=='completed'}).range((f.page-1)*f.pageSize,f.page*f.pageSize-1);
 if(error)return json({error:'Unable to load follow-ups.'},500);
 return json({items:data,total:count??0,page:f.page,pageSize:f.pageSize});
}
