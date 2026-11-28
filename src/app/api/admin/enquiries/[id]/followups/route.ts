import {NextRequest} from 'next/server';
import {adminContext,json,readJson} from '@/lib/crm/http';
import {createFollowupSchema,uuidSchema} from '@/lib/crm/contracts';
type Params={params:Promise<{id:string}>};
export async function POST(request:NextRequest,{params}:Params){
 const auth=await adminContext();if(auth.error)return auth.error;
 const {id}=await params;if(!uuidSchema.safeParse(id).success)return json({error:'Invalid enquiry.'},400);
 const input=await readJson(request);if(input.error)return input.error;
 const parsed=createFollowupSchema.safeParse(input.body);if(!parsed.success)return json({error:'Check the follow-up details.',fields:parsed.error.flatten().fieldErrors},400);
 const {data,error}=await auth.context!.client.from('enquiry_followups').insert({enquiry_id:id,note:parsed.data.note,due_at:parsed.data.dueAt||null}).select('id,version').single();
 if(error)return json({error:'Unable to save follow-up.'},500);
 return json({followup:data},201);
}
