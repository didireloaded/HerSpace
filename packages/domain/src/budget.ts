// Shopping budget, purchase ledger and deadline rules (SHOP-05, SHOP-06, SHOP-08, SHOP-11).
// Pure functions with no I/O. Amounts are integer minor units (see money.ts), dates are
// YYYY-MM-DD calendar days (see time.ts). Nothing here moves money: the app reports only.

import type { CurrencyCode } from './money.ts'
import { isDayKey } from './time.ts'

export type PurchaseLine = {
  id: string
  date: string
  amountMinor: number
  currency: string
  scope: 'personal' | 'business'
}

export type SpendResult =
  | { ok: true; totalMinor: number; currency: string | null; count: number }
  | { ok: false; reason: 'mixed_currency' | 'invalid_amount' | 'invalid_date' | 'invalid_currency' }

export type BudgetState = 'none' | 'under' | 'at' | 'over'

export type BudgetStatusResult =
  | { ok: true; remainingMinor: number; percentUsed: number; state: BudgetState }
  | { ok: false; reason: 'invalid_limit' | 'invalid_spent' | 'unsupported_currency' | 'currency_mismatch' }

export type DeadlineState = 'none' | 'open' | 'due_soon' | 'passed'

const supportedCurrencies: readonly CurrencyCode[] = ['NAD', 'ZAR', 'USD', 'EUR', 'GBP']
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/
const dueSoonDays = 7
const millisPerDay = 86_400_000
const maxPercentUsed = 999

export function isSupportedCurrency(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && (supportedCurrencies as readonly string[]).includes(value)
}

export function isMonthKey(value: unknown): value is string {
  return typeof value === 'string' && monthPattern.test(value)
}

function isMinorAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

// Sums the purchases in one calendar month and one scope. Every line is validated, so bad
// data is reported rather than skipped. Mixed currencies among the matching lines are an error.
export function spentInMonth(
  purchases: readonly PurchaseLine[],
  month: string,
  scope: PurchaseLine['scope'],
): SpendResult {
  if (!isMonthKey(month)) return { ok: false, reason: 'invalid_date' }
  let totalMinor = 0
  let currency: string | null = null
  let count = 0
  for (const line of purchases) {
    if (!isDayKey(line.date)) return { ok: false, reason: 'invalid_date' }
    if (!isMinorAmount(line.amountMinor)) return { ok: false, reason: 'invalid_amount' }
    if (!isSupportedCurrency(line.currency)) return { ok: false, reason: 'invalid_currency' }
    if (line.scope !== scope || !line.date.startsWith(`${month}-`)) continue
    if (currency !== null && currency !== line.currency) return { ok: false, reason: 'mixed_currency' }
    currency = line.currency
    totalMinor += line.amountMinor
    count += 1
  }
  if (!Number.isSafeInteger(totalMinor)) return { ok: false, reason: 'invalid_amount' }
  return { ok: true, totalMinor, currency, count }
}

// Compares spending with a budget limit. 'none' means nothing has been spent yet,
// 'under' means spent is above zero and below the limit, 'at' means exactly the limit.
// percentUsed is floor(spent * 100 / limit), capped at 999.
export function budgetStatus(
  limitMinor: number,
  currency: string,
  spent: { totalMinor: number; currency: string | null },
): BudgetStatusResult {
  if (!Number.isSafeInteger(limitMinor) || limitMinor <= 0) return { ok: false, reason: 'invalid_limit' }
  if (!isSupportedCurrency(currency)) return { ok: false, reason: 'unsupported_currency' }
  if (!isMinorAmount(spent.totalMinor)) return { ok: false, reason: 'invalid_spent' }
  if (spent.currency === null && spent.totalMinor !== 0) return { ok: false, reason: 'invalid_spent' }
  if (spent.currency !== null && spent.currency !== currency) return { ok: false, reason: 'currency_mismatch' }

  const spentMinor = spent.totalMinor
  const percentUsed = Math.min(
    maxPercentUsed,
    Number((BigInt(spentMinor) * 100n) / BigInt(limitMinor)),
  )
  const state: BudgetState =
    spentMinor === 0 ? 'none' : spentMinor < limitMinor ? 'under' : spentMinor === limitMinor ? 'at' : 'over'
  return { ok: true, remainingMinor: limitMinor - spentMinor, percentUsed, state }
}

// Whole calendar days from `today` to `date`. Negative when `date` is in the past.
// Both sides are UTC midnights, so daylight saving time cannot change the result.
export function daysUntil(date: string, today: string): number {
  const target = utcMidnight(requireDayKey(date, 'date'))
  const origin = utcMidnight(requireDayKey(today, 'today'))
  return Math.round((target - origin) / millisPerDay)
}

// Return window state. An empty string means no return deadline was recorded.
export function returnState(returnBy: string | '', today: string): DeadlineState {
  return deadlineState(returnBy, today, 'returnBy')
}

// Warranty state. An empty string means no warranty end date was recorded.
export function warrantyState(warrantyUntil: string | '', today: string): DeadlineState {
  return deadlineState(warrantyUntil, today, 'warrantyUntil')
}

function deadlineState(date: string, today: string, label: string): DeadlineState {
  requireDayKey(today, 'today')
  if (date === '') return 'none'
  const days = daysUntil(requireDayKey(date, label), today)
  if (days < 0) return 'passed'
  return days <= dueSoonDays ? 'due_soon' : 'open'
}

export type DeadlineKind = 'return' | 'warranty'

// The optional deadline dates on one purchase. An empty string means none was recorded.
export type DeadlineLine = { id: string; name: string; returnBy: string | ''; warrantyUntil: string | '' }

export type DeadlineItem = {
  id: string
  name: string
  kind: DeadlineKind
  date: string
  daysLeft: number
  state: Exclude<DeadlineState, 'none'>
}

// Every recorded return or warranty date of one kind, soonest first. Passed dates stay in the
// list so the user can see what expired. Purchases without that date are left out.
export function deadlineItems(lines: readonly DeadlineLine[], today: string, kind: DeadlineKind): DeadlineItem[] {
  const items: DeadlineItem[] = []
  for (const line of lines) {
    const date = kind === 'return' ? line.returnBy : line.warrantyUntil
    const state = kind === 'return' ? returnState(date, today) : warrantyState(date, today)
    if (state === 'none') continue
    items.push({ id: line.id, name: line.name, kind, date, daysLeft: daysUntil(date, today), state })
  }
  return items.sort(bySoonest)
}

// The Today list: return and warranty dates from today up to `withinDays` days ahead, both kinds
// together. Passed dates are excluded because they are no longer actionable.
export function upcomingDeadlines(
  lines: readonly DeadlineLine[],
  today: string,
  withinDays = dueSoonDays,
): DeadlineItem[] {
  return [...deadlineItems(lines, today, 'return'), ...deadlineItems(lines, today, 'warranty')]
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= withinDays)
    .sort(bySoonest)
}

function bySoonest(a: DeadlineItem, b: DeadlineItem): number {
  return a.daysLeft - b.daysLeft || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
}

function requireDayKey(value: string, label: string): string {
  if (!isDayKey(value)) {
    throw new TypeError(`${label} must be a YYYY-MM-DD calendar date, got "${String(value)}"`)
  }
  return value
}

function utcMidnight(day: string): number {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  const instant = new Date(0)
  instant.setUTCFullYear(year, month - 1, dayOfMonth)
  return instant.getTime()
}
