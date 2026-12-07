import { addMoney, type CurrencyCode } from '@her-space/domain'
import type { Item } from '@/model'

// BIZ-07 and BIZ-12 shared helpers. Totals use only entries she recorded, in whole minor units, one currency at a time.
export const BIZ_ENTRY = 'biz-entry'
export const entryKinds = ['expense', 'income'] as const
export type EntryKind = (typeof entryKinds)[number]
export const entryKindLabels: Record<EntryKind, string> = { expense: 'Expense', income: 'Income' }

export const kindOf = (i: Item): EntryKind => (i.status === 'income' ? 'income' : 'expense')
export const categoryOf = (i: Item) => (i.fields.category ?? '').trim()

// Month keys look like 2026-12.
export const monthOfDay = (day: string) => day.slice(0, 7)

export function shiftMonth(month: string, by: number) {
  const [y = 0, m = 1] = month.split('-').map(Number)
  const index = y * 12 + (m - 1) + by
  const year = Math.floor(index / 12)
  return `${String(year).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`
}

export const isMonthKey = (v: string | undefined): v is string => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function monthLabel(month: string) {
  const [y, m = 1] = month.split('-')
  return `${monthNames[Number(m) - 1] ?? ''} ${y}`
}

export const entriesInMonth = (entries: Item[], month: string) => entries.filter((e) => monthOfDay(e.date) === month)

export const usedCategories = (entries: Item[]) =>
  [...new Set(entries.map(categoryOf).filter(Boolean))].sort((a, b) => a.localeCompare(b))

export type CurrencyTotals = {
  currency: CurrencyCode
  income: number
  expenses: number
  // Income minus expenses, exact.
  difference: number
  byCategory: { category: string; amountMinor: number }[]
}

// Entries without an amount are skipped. Categories are grouped by exact text, ignoring letter case.
export function monthTotals(entries: Item[]): CurrencyTotals[] {
  const map = new Map<CurrencyCode, { income: number; expenses: number; cats: Map<string, { label: string; amountMinor: number }> }>()
  for (const e of entries) {
    if (e.amountMinor === null) continue
    const row = map.get(e.currency) ?? { income: 0, expenses: 0, cats: new Map() }
    const amount = { amountMinor: e.amountMinor, currency: e.currency }
    if (kindOf(e) === 'income') {
      row.income = addMoney({ amountMinor: row.income, currency: e.currency }, amount).amountMinor
    } else {
      row.expenses = addMoney({ amountMinor: row.expenses, currency: e.currency }, amount).amountMinor
      const label = categoryOf(e) || 'No category'
      const key = label.toLowerCase()
      const cat = row.cats.get(key) ?? { label, amountMinor: 0 }
      cat.amountMinor = addMoney({ amountMinor: cat.amountMinor, currency: e.currency }, amount).amountMinor
      row.cats.set(key, cat)
    }
    map.set(e.currency, row)
  }
  return [...map].map(([currency, r]) => ({
    currency,
    income: r.income,
    expenses: r.expenses,
    difference: r.income - r.expenses,
    byCategory: [...r.cats.values()]
      .map((c) => ({ category: c.label, amountMinor: c.amountMinor }))
      .sort((a, b) => b.amountMinor - a.amountMinor || a.category.localeCompare(b.category)),
  }))
}
