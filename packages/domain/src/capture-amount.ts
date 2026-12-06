// Pulls one money amount out of OCR or speech-to-text output. Pure string work:
// no network calls, and the result is integer minor units, never a float.

import type { CurrencyCode } from './money.ts'

export type CaptureAmount = { amountMinor: number; currency: CurrencyCode }

// Grouped thousands (space, no-break space or comma) first, then a plain number.
// The decimal part is at most two digits and must not run into more digits.
const NUMBER = /(\d{1,3}(?:[  ,]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)/g

// A number counts as marked when a currency symbol or code sits right before or after it.
const MARKER_BEFORE = /(?:N\$|\b(?:NAD|ZAR|USD|EUR|GBP)|€|£|\$|(?:^|[^A-Za-z])R)\s*$/i
const CODE_AFTER = /^\s*(?:NAD|ZAR|USD|EUR|GBP)\b/i

// Order matters: N$ must be tested before $, and codes before the bare R.
const CURRENCY_MARKERS: Array<[RegExp, CurrencyCode]> = [
  [/N\$/i, 'NAD'],
  [/\bNAD\b/i, 'NAD'],
  [/\bZAR\b/i, 'ZAR'],
  [/\bUSD\b/i, 'USD'],
  [/\bEUR\b/i, 'EUR'],
  [/\bGBP\b/i, 'GBP'],
  [/€/, 'EUR'],
  [/£/, 'GBP'],
  [/\$/, 'USD'],
  [/(?:^|[^A-Za-z])R(?=\s?\d)/, 'ZAR'],
]

export function parseCaptureAmount(text: string, fallbackCurrency: CurrencyCode): CaptureAmount | null {
  const candidates = [...text.matchAll(NUMBER)]
  const marked = candidates.filter(
    (m) => MARKER_BEFORE.test(text.slice(0, m.index)) || CODE_AFTER.test(text.slice(m.index + m[0].length)),
  )
  const match = marked[0] ?? (candidates.length === 1 ? candidates[0] : undefined)
  if (!match) return null
  // A further decimal digit ("1.250", "1234.567") is unclear: refuse rather than truncate.
  if (/^[.,]\d/.test(text.slice(match.index + match[0].length))) return null
  const whole = Number((match[1] ?? '').replace(/[ \u00a0,]/g, ''))
  const fraction = Number((match[2] ?? '').padEnd(2, '0'))
  const amountMinor = whole * 100 + fraction
  if (!Number.isSafeInteger(amountMinor)) return null
  const currency = CURRENCY_MARKERS.find(([pattern]) => pattern.test(text))?.[1] ?? fallbackCurrency
  return { amountMinor, currency }
}
