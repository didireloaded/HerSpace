import type { Item } from '@/model'

export const collection = 'metric'

export const metrics = [
  { key: 'views', label: 'Views' },
  { key: 'likes', label: 'Likes' },
  { key: 'comments', label: 'Comments' },
  { key: 'shares', label: 'Shares' },
  { key: 'saves', label: 'Saves' },
  { key: 'followers', label: 'New followers' },
] as const
export type MetricKey = (typeof metrics)[number]['key']

export const isWholeNumber = (text: string) => /^\d{1,12}$/.test(text.trim())

// The whole number she typed for one field, or null when it is empty or not a whole number.
export function numberOf(item: Item, key: MetricKey): number | null {
  const text = (item.fields[key] ?? '').trim()
  return isWholeNumber(text) ? Number(text) : null
}

export const formatCount = (n: number) => n.toLocaleString('en-GB')

// Newest note first; ties fall back to when the record was created.
export const newestFirst = (a: Item, b: Item) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

// Her previous entry for the same post: the latest one dated on or before this entry, excluding itself.
export function previousEntry(entry: Item, all: Item[]): Item | undefined {
  if (!entry.refId) return undefined
  return all
    .filter((e) => e.refId === entry.refId && e.id !== entry.id && (e.date < entry.date || (e.date === entry.date && e.createdAt < entry.createdAt)))
    .sort(newestFirst)[0]
}

// Exact difference for each number she entered on both entries. No rates or scores.
export function changeSince(entry: Item, previous: Item): { label: string; text: string }[] {
  const out: { label: string; text: string }[] = []
  for (const m of metrics) {
    const now = numberOf(entry, m.key)
    const before = numberOf(previous, m.key)
    if (now === null || before === null) continue
    const d = now - before
    out.push({ label: m.label, text: d === 0 ? 'no change' : d > 0 ? `+${formatCount(d)}` : `-${formatCount(-d)}` })
  }
  return out
}
