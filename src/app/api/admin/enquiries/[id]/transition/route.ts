import { NextRequest } from 'next/server';
import { adminContext, json, readJson } from '@/lib/crm/http';
import { transitionSchema, uuidSchema } from '@/lib/crm/contracts';
type Params={params:Promise<{id:string}>};
export async function POST(request:NextRequest,{params}:Params){
  const auth=await adminContext();if(auth.error)return auth.error;
  const {id}=await params;if(!uuidSchema.safeParse(id).success)return json({error:'Invalid enquiry.'},400);
  const input=await readJson(request);if(input.error)return input.error;
  const parsed=transitionSchema.safeParse(input.body);if(!parsed.success)return json({error:'Check the stage details.',fields:parsed.error.flatten().fieldErrors},400);
  const v=parsed.data;
  if((v.to==='closed'||v.to==='cancelled')&&!v.closedReason)return json({error:'A closing reason is required.'},400);
  const {data,error}=await auth.context!.client.rpc('admin_transition_enquiry',{p_enquiry_id:id,p_expected_version:v.expectedVersion,p_to:v.to,p_demo_at:v.demoAt,p_closed_reason:v.closedReason,p_note:v.note});
  if(error)return json({error:error.code==='23514'?'Invalid stage transition or missing demo date.':'Unable to change stage.'},error.code==='23514'?422:500);
  if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'Unable to change stage.'},500);
  if(data.result==='conflict')return json({error:'Enquiry changed or is unavailable. Refresh and retry.'},409);
  if(data.result!=='updated')return json({error:'Invalid stage change.'},400);
  return json({enquiry:data});
}
