// Timestamps are stored in UTC (timestamptz). Calendar days and wall-clock times are
// formatted in the user's own time zone, which defaults to Africa/Windhoek.

export const defaultTimeZone = 'Africa/Windhoek'

export type DayKey = `${number}-${number}-${number}`

const dayPattern = /^\d{4}-\d{2}-\d{2}$/

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string' || !dayPattern.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

// The calendar day an instant falls on in a given time zone.
export function dayKeyInZone(instant: Date, timeZone = defaultTimeZone): DayKey {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant)
  return parts as DayKey
}

export function isTimeOfDay(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}
