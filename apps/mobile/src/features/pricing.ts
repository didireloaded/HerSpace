// BIZ-14 pricing arithmetic. Integer minor units only. Rounding rule: round half up to the nearest minor unit.

export type PriceInput = {
  hoursHundredths: number
  rateMinor: number
  materialsMinor: number
  otherMinor: number
  markupPercent: number
}

export type PriceBreakdown = {
  labourMinor: number
  costsMinor: number
  subtotalMinor: number
  markupMinor: number
  totalMinor: number
}

export const roundingRule = 'Amounts are rounded half up to the nearest minor unit (for example the nearest cent).'

// Hours as typed, up to two decimals, to hundredths of an hour. Null when it is not a valid number.
export function parseHours(text: string): number | null {
  const t = text.trim().replace(',', '.')
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null
  const [whole, frac = ''] = t.split('.')
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2))
}

// A whole-number percentage. Empty means no markup. Null when invalid.
export function parsePercent(text: string): number | null {
  const t = text.trim()
  if (!t) return 0
  return /^\d{1,3}$/.test(t) ? Number(t) : null
}

// round(numerator / denominator) with halves rounded up, for non-negative integers.
export function divRoundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((numerator * 2 + denominator) / (denominator * 2))
}

export function computePrice(i: PriceInput): PriceBreakdown {
  const labourMinor = divRoundHalfUp(i.hoursHundredths * i.rateMinor, 100)
  const costsMinor = i.materialsMinor + i.otherMinor
  const subtotalMinor = labourMinor + costsMinor
  const markupMinor = divRoundHalfUp(subtotalMinor * i.markupPercent, 100)
  return { labourMinor, costsMinor, subtotalMinor, markupMinor, totalMinor: subtotalMinor + markupMinor }
}

export const hoursText = (hundredths: number) => (hundredths / 100).toFixed(2).replace(/\.?0+$/, '')
