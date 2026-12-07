import { addMoney, money, type CurrencyCode, type Money } from '@her-space/domain'
import type { Item } from '@/model'

export const expenseCollection = 'trip-expense'
export const expenseCategories = ['Transport', 'Stay', 'Food', 'Activities', 'Shopping', 'Other'] as const
export type ExpenseCategory = (typeof expenseCategories)[number]

export type CurrencyTotal = { currency: CurrencyCode; total: Money; byCategory: { category: string; total: Money }[] }

// Sums per currency, then per category inside each currency. Currencies are never combined.
export function totalsByCurrency(expenses: Item[]): CurrencyTotal[] {
  const out = new Map<CurrencyCode, { total: Money; cats: Map<string, Money> }>()
  for (const e of expenses) {
    if (e.amountMinor == null) continue
    const m = money(e.amountMinor, e.currency)
    const cat = e.status || 'Uncategorised'
    const cur = out.get(e.currency) ?? { total: money(0, e.currency), cats: new Map<string, Money>() }
    cur.total = addMoney(cur.total, m)
    cur.cats.set(cat, addMoney(cur.cats.get(cat) ?? money(0, e.currency), m))
    out.set(e.currency, cur)
  }
  return [...out.entries()].map(([currency, v]) => ({
    currency,
    total: v.total,
    byCategory: [...v.cats.entries()].map(([category, total]) => ({ category, total })),
  }))
}
