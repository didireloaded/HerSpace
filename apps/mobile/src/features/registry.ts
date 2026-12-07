import type { Item } from '@/model'

export const registryCollection = 'registry'

export const isHttpsLink = (v: string) => {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && u.hostname.includes('.')
  } catch {
    return false
  }
}

export const isThanked = (i: Item) => i.fields.thanked === 'yes'

// Whole number of 1 or more, or null when the text is not one.
export const parseCount = (v: string) => (/^\d{1,4}$/.test(v.trim()) && Number(v) >= 1 ? Number(v) : null)

export function registryCounts(list: Item[]) {
  const received = list.filter((i) => i.done)
  return { received: received.length, toThank: received.filter((i) => !isThanked(i)).length }
}
