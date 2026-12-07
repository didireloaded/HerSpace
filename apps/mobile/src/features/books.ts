import type { Item } from '@/model'

// LEARN-01..03 shared helpers for the book screens. Everything shown comes from what she typed.
export const BOOK = 'book'
export const bookStatuses = ['want', 'reading', 'finished', 'stopped'] as const
export type BookStatus = (typeof bookStatuses)[number]
export const bookStatusLabels: Record<BookStatus, string> = {
  want: 'To read',
  reading: 'Reading',
  finished: 'Finished',
  stopped: 'Stopped',
}
export const bookFormats = ['Print', 'E-book', 'Audiobook'] as const
export type BookFormat = (typeof bookFormats)[number]

export const statusOf = (b: Item): BookStatus => (bookStatuses.find((s) => s === b.status) ?? 'want')

// A whole number of 0 or more, or null when the text is empty or not a whole number.
export function parseWhole(text: string): number | null {
  const t = text.trim()
  if (!/^\d{1,6}$/.test(t)) return null
  return Number(t)
}

export function totalPages(b: Item): number | null {
  return parseWhole(b.fields.pages ?? '')
}

export function pageText(b: Item): string {
  const total = totalPages(b)
  const page = b.quantity
  if (page === null && total === null) return ''
  if (page === null) return `${total} pages`
  return total === null ? `Page ${page}` : `Page ${page} of ${total}`
}

export function progressOf(b: Item): number | null {
  const total = totalPages(b)
  if (b.quantity === null || !total) return null
  return Math.min(1, b.quantity / total)
}
