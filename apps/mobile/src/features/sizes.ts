import type { Item } from '@/model'

export const garmentTypes = ['Tops', 'Bottoms', 'Dresses', 'Jackets', 'Shoes', 'Underwear', 'Other'] as const
export type GarmentType = (typeof garmentTypes)[number]

export const fitNotes = ['Fits well', 'Runs small', 'Runs large'] as const
export type FitNote = (typeof fitNotes)[number]

export const sizeCollection = 'size'

export type BrandGroup = { key: string; brand: string; entries: Item[] }

// Groups by brand ignoring case and spacing, keeping the first spelling she typed. Sorted A to Z.
export function groupByBrand(list: Item[]): BrandGroup[] {
  const map = new Map<string, BrandGroup>()
  for (const item of list) {
    const key = item.name.trim().toLowerCase()
    const group = map.get(key) ?? { key, brand: item.name.trim(), entries: [] }
    group.entries.push(item)
    map.set(key, group)
  }
  const groups = [...map.values()]
  for (const g of groups) g.entries.sort((a, b) => (a.status || '~').localeCompare(b.status || '~') || b.date.localeCompare(a.date))
  return groups.sort((a, b) => a.brand.localeCompare(b.brand))
}

// Brands she has already entered, one spelling each, A to Z.
export function knownBrands(list: Item[]): string[] {
  return groupByBrand(list).map((g) => g.brand)
}
