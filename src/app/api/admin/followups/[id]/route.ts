import {NextRequest} from 'next/server';
import {adminContext,json,readJson} from '@/lib/crm/http';
import {updateFollowupSchema,uuidSchema} from '@/lib/crm/contracts';
import type { Database } from '@/lib/supabase/database.types';
type Params={params:Promise<{id:string}>};
export async function PATCH(request:NextRequest,{params}:Params){
 const auth=await adminContext();if(auth.error)return auth.error;
 const {id}=await params;if(!uuidSchema.safeParse(id).success)return json({error:'Invalid follow-up.'},400);
 const input=await readJson(request);if(input.error)return input.error;
 const parsed=updateFollowupSchema.safeParse(input.body);if(!parsed.success)return json({error:'Check the follow-up details.',fields:parsed.error.flatten().fieldErrors},400);
 const v=parsed.data;
 const updates:Database['public']['Tables']['enquiry_followups']['Update']={version:v.expectedVersion+1};
 if(v.dueAt!==undefined)updates.due_at=v.dueAt;
 if(v.note!==undefined)updates.note=v.note;
 if(v.outcome!==undefined)updates.outcome=v.outcome;
 if(v.completed!==undefined)updates.completed_at=v.completed?new Date().toISOString():null;
 if(Object.keys(updates).length===1)return json({error:'No changes provided.'},400);
 const {data,error}=await auth.context!.client.from('enquiry_followups').update(updates).eq('id',id).eq('version',v.expectedVersion).select('id,version').maybeSingle();
 if(error)return json({error:'Unable to update follow-up.'},500);
 if(!data)return json({error:'Follow-up changed or is unavailable. Refresh and retry.'},409);
 return json({followup:data});
}
