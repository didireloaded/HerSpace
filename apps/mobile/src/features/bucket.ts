import type { Item } from '@/model'

// LIFE-08 helpers: the theme is free text she typed; the list of themes is only the ones already used.
export const themeOf = (item: Item) => (item.fields.theme ?? '').trim()

export function usedThemes(items: Item[]) {
  const seen = new Map<string, string>()
  for (const item of items) {
    const theme = themeOf(item)
    if (theme && !seen.has(theme.toLowerCase())) seen.set(theme.toLowerCase(), theme)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

export const sameTheme = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
