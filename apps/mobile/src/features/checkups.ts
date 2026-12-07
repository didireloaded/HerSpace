import type { Alerts, Item } from '@/model'
import { dateKey, isDateKey, readDate } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'

// HEALTH-07 and HEALTH-08 helpers. The interval is typed by her; nothing here suggests how often to go.
export const CHECKUP = 'checkup'
export const checkupKinds = ['Dental', 'Eye', 'Other'] as const
export type CheckupKind = (typeof checkupKinds)[number]

export const kindOf = (c: Item): CheckupKind => checkupKinds.find((k) => k === c.status) ?? 'Other'

// A whole number from 1 to 60, or null.
export function parseMonths(text: string): number | null {
  const t = text.trim()
  if (!/^\d{1,2}$/.test(t)) return null
  const n = Number(t)
  return n >= 1 && n <= 60 ? n : null
}

export const everyLabel = (months: number) => (months === 1 ? 'Every month' : `Every ${months} months`)

// Adds calendar months, clamping to the last day of a shorter month (31 Jan + 1 month = 28 or 29 Feb).
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const total = m - 1 + months
  const year = y + Math.floor(total / 12)
  const month = ((total % 12) + 12) % 12
  const last = new Date(year, month + 1, 0).getDate()
  return dateKey(new Date(year, month, Math.min(d, last), 12))
}

// One local notification at 09:00 on the next date. The text is fixed and says nothing about the visit,
// because notifications show on the lock screen. Returns false when nothing was scheduled.
export async function scheduleCheckup(id: string, remind: boolean, until: string, alerts: Alerts) {
  if (!remind || !isDateKey(until)) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(until)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: 'Health reminder', body: 'You have a reminder in Her Space', when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}
