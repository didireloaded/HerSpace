import { type Item } from '@/model'

// CAREER-01 and CAREER-13 helpers. Pure functions over what she typed: no scoring, ranking or rewriting.
export const achievementCollection = 'achievement'

export const whereOf = (i: Item) => i.fields.where?.trim() ?? ''
export const resultOf = (i: Item) => i.fields.result?.trim() ?? ''
export const yearOf = (i: Item) => i.date.slice(0, 4)

export function parseTags(text: string) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(',')) {
    const tag = raw.trim().replace(/\s+/g, ' ')
    const key = tag.toLowerCase()
    if (!tag || seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  return out
}

export const newestFirst = (a: Item, b: Item) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name)
export const oldestFirst = (a: Item, b: Item) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name)

// Every tag she has used, once each, in alphabetical order.
export function allTags(list: Item[]) {
  const map = new Map<string, string>()
  for (const i of list) for (const t of i.tags) if (!map.has(t.toLowerCase())) map.set(t.toLowerCase(), t)
  return [...map.values()].sort((a, b) => a.localeCompare(b))
}

export const hasTag = (i: Item, tag: string) => i.tags.some((t) => t.toLowerCase() === tag.toLowerCase())

export function allYears(list: Item[]) {
  return [...new Set(list.map(yearOf).filter(Boolean))].sort((a, b) => b.localeCompare(a))
}

export const inRange = (i: Item, from: string, to: string) => i.date >= from && i.date <= to

// Exact count of achievements carrying each tag, plus the ones with no tag.
export function tagCounts(list: Item[]) {
  const counts = new Map<string, { label: string; count: number }>()
  let untagged = 0
  for (const i of list) {
    if (!i.tags.length) untagged += 1
    for (const t of i.tags) {
      const entry = counts.get(t.toLowerCase())
      if (entry) entry.count += 1
      else counts.set(t.toLowerCase(), { label: t, count: 1 })
    }
  }
  return { tags: [...counts.values()].sort((a, b) => a.label.localeCompare(b.label)), untagged }
}

// Only https links are kept.
export const isHttpsLink = (value: string) => /^https:\/\/[^\s/$.?#][^\s]*$/i.test(value)
