import { daysBetween, isDateKey, type Item } from '@/model'

export const MILESTONE = 'milestone'

// Newest first, then by title so equal dates keep a steady order.
export function byNewest(a: Item, b: Item) {
  return b.date.localeCompare(a.date) || a.name.localeCompare(b.name)
}

export const yearOf = (date: string) => date.slice(0, 4)

// Whole years since the milestone, only when today is the same month and day. Otherwise null.
export function anniversaryYears(date: string, today: string) {
  if (!isDateKey(date) || !isDateKey(today)) return null
  if (date.slice(5) !== today.slice(5)) return null
  const years = Number(today.slice(0, 4)) - Number(date.slice(0, 4))
  return years >= 1 ? years : null
}

export const anniversaryText = (years: number) => `${years} ${years === 1 ? 'year' : 'years'} ago today`

export const isFuture = (date: string, today: string) => daysBetween(today, date) > 0
