import { z } from 'zod';
import { academy } from '@/content/academy';

const programmes = academy.courseOptions as readonly string[];
export const stages = ['new','contacted','demo_scheduled','demo_attended','admitted','closed','cancelled'] as const;
export const stageSchema = z.enum(stages);
export const uuidSchema = z.uuid();
const dateSchema = z.iso.date();
const optionalText = (max: number) => z.string().trim().max(max).optional();
const timestamp = z.iso.datetime({ offset: true });

export const dateRangeSchema = z.object({ from: dateSchema.optional(), to: dateSchema.optional() });
export function istRange(from?: string, to?: string) {
  const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0,10);
  const endDay = to || today;
  const startDay = from || new Date(Date.parse(`${endDay}T00:00:00+05:30`) - 29 * 86_400_000 + 330 * 60_000).toISOString().slice(0,10);
  const start = new Date(`${startDay}T00:00:00+05:30`);
  const end = new Date(Date.parse(`${endDay}T00:00:00+05:30`) + 86_400_000);
  if (!Number.isFinite(start.valueOf()) || !Number.isFinite(end.valueOf()) || start >= end || end.valueOf()-start.valueOf() > 366*86_400_000) return null;
  return { from: start.toISOString(), to: end.toISOString(), fromDay: startDay, toDay: endDay };
}
export function courseTitle(programme: string) {
  if (['Class 7','Class 8','Class 9','Class 10'].includes(programme)) return 'Class 7–10';
  if (['Class 11','Class 12'].includes(programme)) return 'Class 11–12';
  return programme;
}
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(80).regex(/^[\p{L}\p{N} +'\-]*$/u).optional(),
  status: stageSchema.optional(),
  programme: z.string().refine(value => programmes.includes(value)).optional(),
  source: z.string().trim().max(80).regex(/^[a-zA-Z0-9 _-]+$/).optional(),
  mode: z.enum(['online','offline']).optional(),
  from: dateSchema.optional(), to: dateSchema.optional(),
  sort: z.enum(['created_at','updated_at','student_name']).default('created_at'),
  direction: z.enum(['asc','desc']).default('desc'),
});
export const createEnquirySchema = z.object({
  studentName: z.string().trim().min(2).max(120),
  guardianPhone: z.string().trim().min(10).max(18),
  guardianName: optionalText(160),
  programme: z.string().refine(value => programmes.includes(value)),
  mode: z.enum(['online','offline']),
  source: z.enum(['phone','referral','whatsapp','walk_in','other']),
  message: optionalText(4000),
}).strict();
export const updateEnquirySchema = createEnquirySchema.omit({ source: true }).partial().extend({
  source: z.string().trim().min(2).max(80).optional(),
  expectedVersion: z.number().int().min(0),
}).strict();
export const transitionSchema = z.object({
  to: stageSchema,
  expectedVersion: z.number().int().min(0),
  demoAt: timestamp.optional(),
  closedReason: z.string().trim().min(3).max(1000).optional(),
  note: z.string().trim().min(3).max(4000),
}).strict();
export const createFollowupSchema = z.object({
  note: z.string().trim().min(2).max(4000),
  dueAt: timestamp.optional(),
}).strict();
export const updateFollowupSchema = z.object({
  expectedVersion: z.number().int().min(0),
  dueAt: timestamp.nullable().optional(),
  completed: z.boolean().optional(),
  outcome: z.string().trim().min(2).max(1000).nullable().optional(),
  note: z.string().trim().min(2).max(4000).optional(),
}).strict();
export const followupQuerySchema = z.object({
  bucket: z.enum(['today','overdue','upcoming','completed']).default('today'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export function istDayBounds() {
  const today = new Date(Date.now() + 330*60_000).toISOString().slice(0,10);
  const start = new Date(`${today}T00:00:00+05:30`);
  return { start: start.toISOString(), end: new Date(start.valueOf()+86_400_000).toISOString() };
}
