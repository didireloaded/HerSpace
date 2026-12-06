import type { Garment, WardrobeFilters, Wear } from './model'

export function activeFilterCount(f: WardrobeFilters) {
  return f.categories.length + f.seasons.length + f.occasions.length + f.statuses.length + (f.favourites ? 1 : 0)
}

// AND across groups, OR within a group. Items with no seasons or occasions set match no
// season or occasion filter, since there is nothing to match on.
export function applyFilters(items: Garment[], f: WardrobeFilters) {
  return items.filter(
    (g) =>
      (!f.categories.length || f.categories.includes(g.category)) &&
      (!f.seasons.length || g.seasons.some((s) => f.seasons.includes(s))) &&
      (!f.occasions.length || g.occasions.some((o) => f.occasions.includes(o))) &&
      (f.statuses.length ? f.statuses.includes(g.status) : g.status !== 'archived') &&
      (!f.favourites || g.favorite),
  )
}

export function wearStats(item: Garment, wears: Wear[]) {
  const logs = wears.filter((w) => w.itemIds.includes(item.id)).sort((a, b) => b.date.localeCompare(a.date))
  return { count: logs.length, last: logs[0]?.date ?? '' }
}
