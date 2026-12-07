// LEARN-07 and LEARN-12 helpers: course statuses, kinds and typed-in progress. Nothing is fetched or scored.
import type { Item } from '@/model'

export const courseCollection = 'course'

export const courseStatuses = ['planned', 'active', 'finished', 'stopped'] as const
export type CourseStatus = (typeof courseStatuses)[number]
export const courseStatusLabels: Record<CourseStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  finished: 'Finished',
  stopped: 'Stopped',
}
export const isCourseStatus = (v: string): v is CourseStatus => (courseStatuses as readonly string[]).includes(v)

export const courseKinds = ['Online course', 'Workshop', 'Class'] as const
export type CourseKind = (typeof courseKinds)[number]
export const isCourseKind = (v: string): v is CourseKind => (courseKinds as readonly string[]).includes(v)
export const meetsInPerson = (kind: string) => kind === 'Workshop' || kind === 'Class'

export const statusOf = (i: Item): CourseStatus => (isCourseStatus(i.status) ? i.status : 'planned')

export function wholeNumber(text: string): number | null {
  const t = text.trim()
  return /^\d{1,4}$/.test(t) ? Number(t) : null
}

export const isHttpsLink = (text: string) => {
  if (!/^https:\/\/[^\s/$.?#][^\s]*$/i.test(text.trim())) return false
  try {
    return new URL(text.trim()).protocol === 'https:'
  } catch {
    return false
  }
}

export function lessonTotal(i: Item): number | null {
  const n = wholeNumber(i.fields.lessons ?? '')
  return n !== null && n > 0 ? n : null
}

// Progress only from the two numbers she typed. Returns null when no total is entered.
export function lessonProgress(i: Item): { done: number; total: number; fraction: number } | null {
  const total = lessonTotal(i)
  if (total === null) return null
  const done = Math.min(i.quantity ?? 0, total)
  return { done, total, fraction: done / total }
}
