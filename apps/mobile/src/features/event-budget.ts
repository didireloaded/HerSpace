import type { CurrencyCode } from '@her-space/domain'
import { itemsIn, type Item } from '@/model'

// EVENT-08 pure helpers for the event budget planner. Totals are exact integer sums of what she typed.
export const COST = 'event-cost'
export const BUDGET = 'event-budget'
export const costCategories = ['Venue', 'Food and drink', 'Outfit', 'Decor', 'Music', 'Photos', 'Invitations', 'Transport', 'Gifts', 'Other'] as const
export type CostCategory = (typeof costCategories)[number]

export const categoryOf = (c: Item): CostCategory => costCategories.find((k) => k === c.status) ?? 'Other'

// Amount paid so far in minor units, or 0 when empty or not a whole number.
export function paidOf(c: Item): number {
  const t = (c.fields.paidMinor ?? '').trim()
  return /^\d{1,12}$/.test(t) ? Number(t) : 0
}

export const plannedOf = (c: Item): number => c.amountMinor ?? 0

export const costsFor = (items: Item[], occasionId: string) => itemsIn(items, COST).filter((c) => c.refId === occasionId)
export const budgetFor = (items: Item[], occasionId: string) => itemsIn(items, BUDGET).find((b) => b.refId === occasionId)

export type Totals = { currency: CurrencyCode; planned: number; paid: number }

// One total per currency, in order of first appearance. Currencies are never added together.
export function totalsByCurrency(costs: Item[]): Totals[] {
  const out = new Map<CurrencyCode, Totals>()
  for (const c of costs) {
    const t = out.get(c.currency) ?? { currency: c.currency, planned: 0, paid: 0 }
    t.planned += plannedOf(c)
    t.paid += paidOf(c)
    out.set(c.currency, t)
  }
  return [...out.values()]
}

// Budget minus planned, in the budget's currency only. Negative means over.
export function leftOfBudget(budgetMinor: number, planned: number) {
  return budgetMinor - planned
}

export function groupByCategory(costs: Item[]) {
  return costCategories
    .map((category) => ({ category, lines: costs.filter((c) => categoryOf(c) === category) }))
    .filter((g) => g.lines.length > 0)
}
