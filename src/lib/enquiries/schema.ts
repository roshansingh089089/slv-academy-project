import { z } from 'zod';
import { academy } from '@/content/academy';

export const programmeValues = academy.courseOptions as readonly string[];
export const consentVersion = 'guest-enquiry-local-v1';
export const consentWording = 'I am the student’s parent or guardian and agree to be contacted by SLV Academy about this enquiry.';
const optionalCampaign = z.string().trim().max(100).optional();

export const enquirySchema = z.object({
  studentName: z.string().trim().min(2).max(120),
  guardianMobile: z.string().trim().min(10).max(18),
  programme: z.string().refine(value => programmeValues.includes(value)),
  preferredMode: z.enum(['Online', 'Offline']),
  guardianConsent: z.literal(true),
  leadSource: z.string().trim().max(80).optional(),
  utmSource: optionalCampaign,
  utmMedium: optionalCampaign,
  utmCampaign: optionalCampaign,
  turnstileToken: z.string().max(2048).optional(),
}).strict();

export function normalizeIndianMobile(raw: string): string | null {
  const compact = raw.replace(/[\s()-]/g, '');
  const digits = compact.startsWith('+91') ? compact.slice(3) : compact.startsWith('91') && compact.length === 12 ? compact.slice(2) : compact;
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}
