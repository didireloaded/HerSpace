import { daysBetween, isDateKey, readDate, type Item, type Profile } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'

export const QUICK_INTERVALS = [
  { label: 'Daily', days: 1 },
  { label: 'Weekly', days: 7 },
  { label: 'Every 2 weeks', days: 14 },
  { label: 'Monthly', days: 30 },
]

export function everyText(days: number) {
  return days === 1 ? 'Every day' : `Every ${days} days`
}

export function dueText(until: string, today: string) {
  if (!isDateKey(until)) return 'No next date'
  const diff = daysBetween(today, until)
  if (diff === 0) return 'Due today'
  if (diff < 0) return `Due ${-diff} ${diff === -1 ? 'day' : 'days'} ago`
  return `In ${diff} ${diff === 1 ? 'day' : 'days'}`
}

export function roomsUsed(chores: Item[]) {
  const seen = new Map<string, string>()
  for (const c of chores) {
    const r = (c.fields.room ?? '').trim()
    if (r && !seen.has(r.toLowerCase())) seen.set(r.toLowerCase(), r)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

// One local notification at 09:00 on the next date. An empty date cancels it. Nothing is sent anywhere.
// Returns false when no reminder is scheduled (off, no permission, or the time has passed).
export async function scheduleChore(id: string, name: string, until: string, alerts: Profile['alerts']) {
  if (!until || !isDateKey(until)) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(until)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: 'Chore due', body: name ? `${name} is due today` : 'A chore is due today', when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}
