import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import type { Alerts, Garment, Plan, Project, Routine, Task } from './model'
import { readDate } from './model'

// Reminders are local notifications scheduled on this phone. Nothing is sent to a server.
// Each reminder uses the record id as its identifier, so saving again replaces it.

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported'

export const remindersSupported = Platform.OS !== 'web'

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  })
}

export async function notificationPermission(): Promise<PermissionState> {
  if (!remindersSupported) return 'unsupported'
  try {
    const { status } = await Notifications.getPermissionsAsync()
    return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined'
  } catch {
    return 'unsupported'
  }
}

export async function askNotificationPermission(): Promise<PermissionState> {
  if (!remindersSupported) return 'unsupported'
  const { status } = await Notifications.requestPermissionsAsync()
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined'
}

type When =
  | { at: Date }
  | { daily: { hour: number; minute: number } }
  | { weekly: { weekday: number; hour: number; minute: number } }
  | { monthly: { day: number; hour: number; minute: number } }

type Reminder = { title: string; body: string; when: When; category: keyof Omit<Alerts, 'quietStart' | 'quietEnd'> }

const hm = (time: string) => {
  const [hour = 9, minute = 0] = time.split(':').map(Number)
  return { hour, minute }
}

function inQuiet(time: string, alerts: Alerts) {
  const { quietStart: s, quietEnd: e } = alerts
  if (!s || !e || s === e) return false
  return s < e ? time >= s && time < e : time >= s || time < e
}

// A reminder that would land in quiet hours moves to the end of quiet hours.
function respectQuiet(when: When, alerts: Alerts): When {
  const pad = (n: number) => String(n).padStart(2, '0')
  const end = hm(alerts.quietEnd)
  if ('at' in when) {
    const time = `${pad(when.at.getHours())}:${pad(when.at.getMinutes())}`
    if (!inQuiet(time, alerts)) return when
    const moved = new Date(when.at)
    if (time >= alerts.quietEnd) moved.setDate(moved.getDate() + 1)
    moved.setHours(end.hour, end.minute, 0, 0)
    return { at: moved }
  }
  const parts = 'daily' in when ? when.daily : 'weekly' in when ? when.weekly : when.monthly
  if (!inQuiet(`${pad(parts.hour)}:${pad(parts.minute)}`, alerts)) return when
  const shifted = { ...parts, hour: end.hour, minute: end.minute }
  return 'daily' in when ? { daily: shifted } : 'weekly' in when ? { weekly: shifted as typeof when.weekly } : { monthly: shifted as { day: number; hour: number; minute: number } }
}

function trigger(when: When): Notifications.NotificationTriggerInput {
  const T = Notifications.SchedulableTriggerInputTypes
  if ('at' in when) return { type: T.DATE, date: when.at }
  if ('daily' in when) return { type: T.DAILY, ...when.daily }
  if ('weekly' in when) return { type: T.WEEKLY, ...when.weekly }
  return { type: T.MONTHLY, ...when.monthly }
}

function at(day: string, time: string) {
  const d = readDate(day)
  const { hour, minute } = hm(time)
  d.setHours(hour, minute, 0, 0)
  return d
}

export function planReminder(plan: Plan): Reminder | null {
  if (plan.remind === null || !plan.date || plan.kind === 'routine') return null
  const start = at(plan.date, plan.time)
  start.setMinutes(start.getMinutes() - plan.remind)
  return {
    title: plan.title,
    body: plan.remind === 0 ? `Starting now${plan.location ? ` at ${plan.location}` : ''}` : `Starts at ${plan.time}`,
    when: { at: start },
    category: 'events',
  }
}

export function taskReminder(task: Task): Reminder | null {
  if (!task.remind || task.archived) return null
  const { hour, minute } = hm(task.remind)
  const body = 'From your Her Space tasks'
  if (task.repeat === 'daily') return { title: task.title, body, when: { daily: { hour, minute } }, category: 'tasks' }
  const start = task.due || task.createdAt.slice(0, 10)
  if (task.repeat === 'weekly')
    return { title: task.title, body, when: { weekly: { weekday: readDate(start).getDay() + 1, hour, minute } }, category: 'tasks' }
  if (task.repeat === 'monthly')
    return { title: task.title, body, when: { monthly: { day: readDate(start).getDate(), hour, minute } }, category: 'tasks' }
  if (!task.due || task.done) return null
  return { title: task.title, body, when: { at: at(task.due, task.remind) }, category: 'tasks' }
}

export function routineReminder(routine: Routine): Reminder | null {
  if (!routine.remind) return null
  return { title: routine.name, body: 'Time for your routine', when: { daily: hm(routine.remind) }, category: 'routines' }
}

export function goalReminder(goal: Project): Reminder | null {
  if (!goal.remind || goal.archived) return null
  return { title: goal.title, body: 'A moment to check in on your goal', when: { weekly: { weekday: 1, ...hm(goal.remind) } }, category: 'tasks' }
}

export function returnReminder(item: Garment): Reminder | null {
  if (item.status !== 'lent' || !item.returnBy) return null
  return {
    title: `${item.name} is due back`,
    body: item.lentTo ? `You lent it to ${item.lentTo}` : 'From your wardrobe',
    when: { at: at(item.returnBy, '09:00') },
    category: 'wardrobe',
  }
}

export async function cancelReminder(id: string) {
  if (!remindersSupported) return
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)
}

// Replaces the reminder for a record. Returns false when it couldn't be scheduled
// because the category is off, permission isn't granted, or the time has passed.
export async function syncReminder(id: string, reminder: Reminder | null, alerts: Alerts) {
  await cancelReminder(id)
  if (!reminder || !remindersSupported || !alerts[reminder.category]) return false
  if ((await notificationPermission()) !== 'granted') return false
  const when = respectQuiet(reminder.when, alerts)
  if ('at' in when && when.at.getTime() <= Date.now()) return false
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: reminder.title, body: reminder.body },
    trigger: trigger(when),
  })
  return true
}

export async function cancelAllReminders() {
  if (!remindersSupported) return
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined)
}
