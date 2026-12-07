import type { Item } from '@/model'

export const PLACE = 'place'
export const placeKinds = ['destination', 'experience'] as const
export type PlaceKind = (typeof placeKinds)[number]
export const placeKindLabels: Record<PlaceKind, string> = { destination: 'Destination', experience: 'Experience' }

export const kindOf = (i: Item): PlaceKind => (i.status === 'experience' ? 'experience' : 'destination')

export function matchesSearch(i: Item, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return i.name.toLowerCase().includes(q) || (i.fields.area ?? '').toLowerCase().includes(q)
}
