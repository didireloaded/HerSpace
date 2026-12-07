import { formatMoney, type CurrencyCode } from '@her-space/domain'
import { daysBetween, isDateKey, itemsIn, longDate, todayKey, type Item } from '@/model'

export const productCollection = 'price-product'
export const priceCollection = 'price'

export const pricesOf = (items: Item[], productId: string) => itemsIn(items, priceCollection).filter((i) => i.refId === productId)

// Lowest first, then the most recently seen, then shop name.
export function byLowest(a: Item, b: Item) {
  return (a.amountMinor ?? 0) - (b.amountMinor ?? 0) || b.date.localeCompare(a.date) || a.name.localeCompare(b.name)
}

// Prices grouped by currency, each group lowest first. Currencies are never mixed or compared.
export function groupByCurrency(prices: Item[]) {
  const groups = new Map<CurrencyCode, Item[]>()
  for (const p of prices) {
    if (p.amountMinor === null) continue
    groups.set(p.currency, [...(groups.get(p.currency) ?? []), p])
  }
  return [...groups].map(([currency, list]) => ({ currency, prices: list.slice().sort(byLowest) }))
}

export const priceText = (p: Item) => formatMoney({ amountMinor: p.amountMinor ?? 0, currency: p.currency })

export function seenText(date: string, today = todayKey()) {
  if (!isDateKey(date)) return 'No date entered'
  const days = daysBetween(date, today)
  const ago = days === 0 ? 'today' : days === 1 ? '1 day ago' : days > 1 ? `${days} days ago` : 'date is in the future'
  return `Seen ${longDate(date)}, ${ago}`
}

export const isHttps = (value: string) => /^https:\/\/[^\s/$.?#][^\s]*$/i.test(value)
