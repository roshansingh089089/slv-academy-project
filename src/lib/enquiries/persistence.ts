import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createHash, createHmac } from 'node:crypto';
import type { Database } from '@/lib/supabase/database.types';
import { getServerEnv } from '@/lib/env/server';
import { consentVersion, type enquirySchema } from './schema';
import type { z } from 'zod';

type Input = z.infer<typeof enquirySchema>;

export async function persistGuestEnquiry(input: Input, phone: string, idempotencyKey: string, clientAddress: string) {
  const { url, SUPABASE_SECRET_KEY: secret } = getServerEnv();
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');
  const keyedDigest = (value: string) => createHmac('sha256', secret).update(value).digest('hex');
  const payloadHash = digest(JSON.stringify({ studentName: input.studentName, phone, programme: input.programme, mode: input.preferredMode, consentVersion, leadSource: input.leadSource ?? null, utmSource: input.utmSource ?? null, utmMedium: input.utmMedium ?? null, utmCampaign: input.utmCampaign ?? null }));
  const client = createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc('submit_guest_enquiry', {
    p_student_name: input.studentName,
    p_phone: phone,
    p_programme: input.programme,
    p_mode: input.preferredMode.toLowerCase() as 'online' | 'offline',
    p_consent_version: consentVersion,
    p_lead_source: input.leadSource ?? 'landing_demo_modal',
    p_utm_source: input.utmSource ?? '',
    p_utm_medium: input.utmMedium ?? '',
    p_utm_campaign: input.utmCampaign ?? '',
    p_idempotency_hash: keyedDigest(idempotencyKey),
    p_payload_hash: payloadHash,
    p_client_hash: keyedDigest(clientAddress),
  });
  if (error) throw new Error('Enquiry persistence failed');
  return data as { result: 'accepted' | 'invalid' | 'limited' | 'conflict'; id?: string; replayed?: boolean };
}
