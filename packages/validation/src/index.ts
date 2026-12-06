import { z } from 'zod'
import { isDayKey, isTimeOfDay, moduleKeys } from '@her-space/domain'

// Input schemas for Phase 1 writes. Each limit mirrors a CHECK constraint in
// supabase/migrations so the client and the database reject the same input.

const trimmed = (max: number) => z.string().trim().max(max)
const required = (max: number, message: string) => trimmed(max).min(1, message)
const dayKey = z.string().refine(isDayKey, 'Choose a valid date.')
const timeOfDay = z.string().refine(isTimeOfDay, 'Choose a valid time.')
const uuid = z.uuid()

export const profileInput = z.object({
  displayName: trimmed(40),
  countryCode: z.string().length(2).toUpperCase().default('NA'),
  timeZone: z.string().min(1).max(64).default('Africa/Windhoek'),
  currency: z.enum(['NAD', 'ZAR', 'USD', 'EUR', 'GBP']).default('NAD'),
})

export const moduleToggleInput = z.object({
  module: z.enum(moduleKeys),
  enabled: z.boolean(),
})

export const eventInput = z
  .object({
    title: required(100, 'Enter a title.'),
    kind: z.enum(['event', 'appointment', 'routine']),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }).nullable(),
    allDay: z.boolean().default(false),
    location: trimmed(120).default(''),
    notes: trimmed(2000).default(''),
  })
  .refine((v) => !v.endsAt || v.endsAt > v.startsAt, {
    message: 'End time must be after the start time.',
    path: ['endsAt'],
  })

export const taskInput = z.object({
  title: required(100, 'Enter a task name.'),
  dueOn: dayKey.nullable().default(null),
  dueTime: timeOfDay.nullable().default(null),
  notes: trimmed(2000).default(''),
})

export const journalEntryInput = z.object({
  title: trimmed(100).default(''),
  body: required(5000, 'Write a note before saving.'),
  entryDate: dayKey,
  mood: z.enum(['low', 'unsettled', 'okay', 'good', 'great']).nullable().default(null),
})

export const wardrobeCategories = ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'bags', 'accessories'] as const

export const wardrobeItemInput = z.object({
  name: required(80, 'Enter a name for this item.'),
  category: z.enum(wardrobeCategories),
  colour: trimmed(40).default(''),
  brand: trimmed(60).default(''),
  favourite: z.boolean().default(false),
  originalMediaId: uuid.nullable().default(null),
})

export const outfitInput = z.object({
  name: required(80, 'Enter a name for this look.'),
  itemIds: z.array(uuid).min(1, 'Choose at least one wardrobe item.').max(30),
})

export const outfitPlanInput = z.object({ outfitId: uuid, plannedOn: dayKey })

export const goalInput = z.object({
  kind: z.enum(['goal', 'trip', 'occasion']),
  title: required(100, 'Enter a name.'),
  targetOn: dayKey.nullable().default(null),
  place: trimmed(120).default(''),
  notes: trimmed(2500).default(''),
  milestones: z
    .array(z.object({ label: required(100, 'Name this step.'), done: z.boolean().default(false) }))
    .max(30)
    .default([]),
})

export const routineInput = z.object({
  name: required(80, 'Name this routine.'),
  timeOfDay: timeOfDay.nullable().default(null),
  steps: z.array(required(120, 'Describe this step.')).max(20).default([]),
})

export const beautyProductInput = z.object({
  name: required(100, 'Enter a product name.'),
  brand: trimmed(60).default(''),
  category: z.enum(['skin', 'hair', 'makeup', 'body', 'fragrance', 'nails', 'other']),
  openedOn: dayKey.nullable().default(null),
  expiresOn: dayKey.nullable().default(null),
})

export const hairLogInput = z.object({
  activity: z.enum(['wash', 'treatment', 'style', 'trim', 'colour', 'protective_style', 'other']),
  loggedOn: dayKey,
  notes: trimmed(1000).default(''),
})

export type ProfileInput = z.infer<typeof profileInput>
export type EventInput = z.infer<typeof eventInput>
export type TaskInput = z.infer<typeof taskInput>
export type JournalEntryInput = z.infer<typeof journalEntryInput>
export type WardrobeItemInput = z.infer<typeof wardrobeItemInput>
export type OutfitInput = z.infer<typeof outfitInput>
export type GoalInput = z.infer<typeof goalInput>
export type RoutineInput = z.infer<typeof routineInput>
export type BeautyProductInput = z.infer<typeof beautyProductInput>
export type HairLogInput = z.infer<typeof hairLogInput>

// First error message per field, for inline form errors.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form'
    out[key] ??= issue.message
  }
  return out
}
