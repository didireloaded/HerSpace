// Turns OCR lines from a receipt into a purchase draft. Pure string work: no
// network calls. A field that is unclear stays null and is flagged for the user.

import { parseCaptureAmount } from './capture-amount.ts'
import { parseCaptureDate } from './capture-date.ts'
import type { CurrencyCode } from './money.ts'
import type { DayKey } from './time.ts'

export type ReceiptDraft = {
  merchant: string | null
  date: DayKey | null
  total: { amountMinor: number; currency: CurrencyCode } | null
  flags: ('merchant' | 'date' | 'total')[] // fields the user must check
}

// Word boundaries keep SUBTOTAL from counting as a total line.
const TOTAL_LINE = /\b(?:TOTAL|AMOUNT DUE|AMOUNT)\b/i

export function parseReceiptText(
  lines: readonly string[],
  today: DayKey,
  fallbackCurrency: CurrencyCode,
): ReceiptDraft {
  const merchant = lines.map((l) => l.trim()).find((l) => /\p{L}/u.test(l) && !/\d/.test(l)) ?? null

  let date: DayKey | null = null
  for (const line of lines) {
    date = parseCaptureDate(line, today)
    if (date) break
  }

  const totalLine = [...lines].reverse().find((l) => TOTAL_LINE.test(l))
  const total = totalLine ? parseCaptureAmount(totalLine, fallbackCurrency) : null

  const flags: ReceiptDraft['flags'] = []
  if (!merchant) flags.push('merchant')
  if (!date) flags.push('date')
  if (!total) flags.push('total')
  return { merchant, date, total, flags }
}
