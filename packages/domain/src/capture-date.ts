import type { DayKey } from './time.ts'

const MONTHS: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
}

const SLASH_DATE = /(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/
const SLASH_LIKE = /(?<![\d/])\d{1,2}\/\d{1,2}\/\d{2,4}/
const NAMED_DATE = /(?<!\d)(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?(?:,?\s+(\d{4,}))?/gi

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0')
}

function toDayKey(year: number, month: number, day: number): DayKey | null {
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}` as DayKey
}

function splitDayKey(key: DayKey): [number, number, number] | null {
  const [year, month, day] = key.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return null
  return [year, month, day]
}

function shiftDays(key: DayKey, delta: number): DayKey | null {
  const parts = splitDayKey(key)
  if (!parts) return null
  const [year, month, day] = parts
  const shifted = new Date(Date.UTC(year, month - 1, day + delta))
  return toDayKey(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate())
}

/**
 * Reads a calendar day from receipt or voice text. Day comes before month in
 * numeric dates (DD/MM/YYYY). An explicit date beats today/yesterday; an
 * explicit date that does not exist returns null instead of falling back.
 * A year must be 19xx or 20xx. Returns null when the text has no readable date
 * or the date does not exist.
 */
export function parseCaptureDate(text: string, today: DayKey): DayKey | null {
  const slash = SLASH_DATE.exec(text)
  if (slash) return toDayKey(Number(slash[3]), Number(slash[2]), Number(slash[1]))

  const reference = splitDayKey(today)
  if (!reference) return null
  const [referenceYear] = reference
  for (const match of text.matchAll(NAMED_DATE)) {
    const monthName = match[2]
    if (monthName === undefined) continue
    const month = MONTHS[monthName.toLowerCase()]
    if (!month) continue
    const yearText = match[3]
    if (yearText !== undefined && !/^(?:19|20)\d\d$/.test(yearText)) return null
    return toDayKey(yearText ? Number(yearText) : referenceYear, month, Number(match[1]))
  }

  if (SLASH_LIKE.test(text)) return null

  const lower = text.toLowerCase()
  if (/\byesterday\b/.test(lower)) return shiftDays(today, -1)
  if (/\btoday\b/.test(lower)) return today
  return null
}
