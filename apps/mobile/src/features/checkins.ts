import { addDays, readDate, type Item, type Profile } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'

// SOCIAL-04 helpers: pace choices and the single local reminder. Nothing is sent to anyone.
export const paces = [
  { days: 7, label: 'Weekly' },
  { days: 14, label: 'Every 2 weeks' },
  { days: 30, label: 'Monthly' },
  { days: 90, label: 'Every 3 months' },
] as const

export const paceLabel = (days: number | null) => paces.find((p) => p.days === days)?.label ?? 'Every 2 weeks'

export const nextDate = (last: string, days: number) => addDays(last, days)

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || 'them'

// One notification at 09:00 on the next date. The text never includes the private note.
// Returns false when no reminder is scheduled (off, no permission, or the time has passed).
export async function scheduleCheckin(id: string, next: string, remind: boolean, name: string, alerts: Profile['alerts']) {
  if (!remind) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(next)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: `Check in with ${firstName(name)}`, body: 'Your reminder for today', when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}

export type CheckinItem = Item
