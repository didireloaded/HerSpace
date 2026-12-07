import type { Item, Profile } from '@/model'
import { dateKey, daysBetween, isDateKey, longDate, readDate, relativeDay, todayKey } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'

// HOME-03 helpers. Every interval and date is typed in by her; nothing is suggested.
export const JOB = 'maintenance'
export const LOG = 'maintenance-log'

// A whole number of months from 1 to 60, or null.
export function parseMonths(text: string): number | null {
  const t = text.trim()
  if (!/^\d{1,2}$/.test(t)) return null
  const n = Number(t)
  return n >= 1 && n <= 60 ? n : null
}

// Adds calendar months and clamps to the last day of a shorter month (31 Jan + 1 month = 28 or 29 Feb).
export function addMonths(day: string, months: number): string {
  const d = readDate(day)
  const target = d.getMonth() + months
  const year = d.getFullYear() + Math.floor(target / 12)
  const month = ((target % 12) + 12) % 12
  const last = new Date(year, month + 1, 0).getDate()
  return dateKey(new Date(year, month, Math.min(d.getDate(), last), 12))
}

export const everyText = (months: number | null) =>
  months === null ? 'No interval set' : months === 1 ? 'Every month' : `Every ${months} months`

export function dueText(until: string, today = todayKey()): string {
  if (!isDateKey(until)) return 'No due date'
  if (daysBetween(today, until) < 0) return `Due date passed on ${longDate(until)}`
  return `Due ${relativeDay(until, today).toLowerCase()}`
}

export const byDue = (a: Item, b: Item) => {
  const da = isDateKey(a.until) ? a.until : '9999-12-31'
  const db = isDateKey(b.until) ? b.until : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

export const logsFor = (items: Item[], jobId: string) =>
  items.filter((i) => i.collection === LOG && i.refId === jobId).sort((a, b) => b.date.localeCompare(a.date))

// One local notification at 09:00 on the due date, or none. Returns whether one was scheduled.
export async function scheduleDue(id: string, name: string, until: string, remind: boolean, alerts: Profile['alerts']) {
  if (!remind || !isDateKey(until)) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(until)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: name, body: `Due on ${longDate(until)}`, when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}
