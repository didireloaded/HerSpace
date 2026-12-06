// Splits a spoken note into purchase, task and diary drafts. Pure string work:
// no network calls. Unclear fields are null and flagged, never guessed.

import { parseCaptureAmount } from './capture-amount.ts'
import { parseCaptureDate } from './capture-date.ts'
import type { CurrencyCode } from './money.ts'
import type { DayKey } from './time.ts'

export type VoiceSegment =
  | { kind: 'purchase'; item: string; amount: { amountMinor: number; currency: CurrencyCode } | null; date: DayKey; flags: ('amount' | 'item')[] }
  | { kind: 'task'; text: string; date: DayKey | null }
  | { kind: 'diary'; text: string }

// Commas, " and ", "then" and full stops. A full stop only splits when followed
// by a space or the end, so "12.50" stays whole. A comma only splits before a space.
const SPLIT = /,\s+|\s+and\s+|\bthen\b|\.(?=\s|$)/i
const TASK_VERB = /\b(?:remind me|need to|have to)\b/i
const PURCHASE_VERB = /\b(?:bought|spent|paid|got)\b/i
// Number, with optional currency marker or code beside it, so the item text stays clean.
const AMOUNT_TEXT = /(?:N\$|[€£$]|\b(?:NAD|ZAR|USD|EUR|GBP)\b|\bR(?=\s?\d))?\s?\d+(?:[  ,]\d{3})*(?:[.,]\d{1,2})?(?:\s?(?:NAD|ZAR|USD|EUR|GBP)\b)?/gi
const DATE_WORDS = /\b(?:yesterday|today)\b/gi

function itemFrom(afterVerb: string): string {
  return afterVerb
    .replace(AMOUNT_TEXT, ' ')
    .replace(DATE_WORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:on|for|at)\s+/i, '')
    .replace(/\s+(?:on|for|at)$/i, '')
    .trim()
}

export function parseVoiceNote(transcript: string, today: DayKey, fallbackCurrency: CurrencyCode): VoiceSegment[] {
  const out: VoiceSegment[] = []
  for (const raw of transcript.split(SPLIT)) {
    const text = raw.trim()
    if (!text) continue
    if (TASK_VERB.test(text)) {
      out.push({ kind: 'task', text, date: parseCaptureDate(text, today) })
      continue
    }
    const verb = PURCHASE_VERB.exec(text)
    if (verb) {
      const amount = parseCaptureAmount(text, fallbackCurrency)
      const item = itemFrom(text.slice(verb.index + verb[0].length))
      const flags: ('amount' | 'item')[] = []
      if (!amount) flags.push('amount')
      if (!item) flags.push('item')
      out.push({ kind: 'purchase', item, amount, date: parseCaptureDate(text, today) ?? today, flags })
      continue
    }
    out.push({ kind: 'diary', text })
  }
  return out
}
