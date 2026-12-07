// Money is always an integer count of minor units plus an ISO 4217 currency code.
// Never store or compute money as floating point.

export type CurrencyCode = 'NAD' | 'ZAR' | 'USD' | 'EUR' | 'GBP'

export type Money = { amountMinor: number; currency: CurrencyCode }

const minorDigits: Record<CurrencyCode, number> = { NAD: 2, ZAR: 2, USD: 2, EUR: 2, GBP: 2 }

export function money(amountMinor: number, currency: CurrencyCode): Money {
  if (!Number.isSafeInteger(amountMinor)) throw new RangeError('Money amounts must be whole minor units')
  return { amountMinor, currency }
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) throw new TypeError(`Cannot add ${a.currency} to ${b.currency}`)
  return money(a.amountMinor + b.amountMinor, a.currency)
}

// Splits an amount into `parts` shares that sum exactly to the original.
// The first `remainder` shares receive one extra minor unit.
export function splitEvenly(total: Money, parts: number): Money[] {
  if (!Number.isInteger(parts) || parts < 1) throw new RangeError('Split needs at least one part')
  const base = Math.trunc(total.amountMinor / parts)
  const remainder = total.amountMinor - base * parts
  return Array.from({ length: parts }, (_, i) =>
    money(base + (i < Math.abs(remainder) ? Math.sign(remainder) : 0), total.currency),
  )
}

// Parses user input such as "1 250.50" or "1250,5" into minor units. Returns null when invalid.
export function parseMoneyInput(input: string, currency: CurrencyCode): Money | null {
  const cleaned = input.replace(/[\s ]/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) return null
  const [whole = '0', fraction = ''] = cleaned.replace('-', '').split('.')
  const digits = minorDigits[currency]
  const minor = Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, '0') || 0)
  return money(cleaned.startsWith('-') ? -minor : minor, currency)
}

export function formatMoney(value: Money, locale = 'en-NA'): string {
  const digits = minorDigits[value.currency]
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    // Show the code (NAD 250.00) so currencies that share a "$" sign are never confused.
    currencyDisplay: 'code',
    currency: value.currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value.amountMinor / 10 ** digits)
}
