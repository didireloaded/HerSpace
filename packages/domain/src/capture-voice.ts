// Splits a spoken note into purchase, task and diary drafts. Pure string work:
// no network calls. Unclear fields are null and flagged, never guessed.

import { parseCaptureAmount } from './capture-amount.ts'
import { parseCaptureDate } from './capture-date.ts'
import type { CurrencyCode } from './money.ts'
import type { DayKey } from './time.ts'

export type VoiceSegment =
  | { kind: 'purchase'; item: string; amount: { amountMinor: number; currency: CurrencyCode } | null; date: DayKey | null; flags: ('amount' | 'item' | 'date')[] }
  | { kind: 'task'; text: string; date: DayKey | null }
  | { kind: 'diary'; text: string }

// Commas, " and ", "then" and full stops. A full stop only splits when followed
// by a space or the end, so "12.50" stays whole. A comma only splits before a space.
const SPLIT = /,\s+|\s+and\s+|\bthen\b|\.(?=\s|$)/i
const TASK_VERB = /\b(?:remind me|need to|have to)\b/i
const PURCHASE_VERB = /\b(?:bought|spent|paid|got)\b/i
// Number, with optional currency marker or code beside it, so the item text stays clean.
const AMOUNT_TEXT = /(?:N\$|[€£$]|\b(?:NAD|ZAR|USD|EUR|GBP)\b|\bR(?=\s?\d))?\s?\d+(?:[  ,]\d{3})*(?:[.,]\d{1,2})?(?:\s?(?:NAD|ZAR|USD|EUR|GBP)\b)?/gi
// Text that tries to name a date: a slash date, or a day number followed by a month name.
const EXPLICIT_DATE = /(?<![\d/])\d{1,2}\/\d{1,2}\/\d{2,4}|(?<!\d)\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i
const DATE_WORDS = /\b(?:yesterday|today)\b/gi
// Dates the parser cannot resolve yet ("last Friday", "on Monday", "3 days ago", ISO or dotted dates).
// If one is spoken, the purchase is flagged instead of being dated to today.
const UNREAD_DATE = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(?:last|next|this)\s+(?:week|month|year|\w+day)\b|\b\d+\s+days?\s+ago\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/i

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
      const flags: ('amount' | 'item' | 'date')[] = []
      if (!amount) flags.push('amount')
      if (!item) flags.push('item')
      let date = parseCaptureDate(text, today)
      if (!date) {
        if (EXPLICIT_DATE.test(text) || UNREAD_DATE.test(text)) flags.push('date')
        else date = today
      }
      out.push({ kind: 'purchase', item, amount, date, flags })
      continue
    }
    out.push({ kind: 'diary', text })
  }
  return out
}
