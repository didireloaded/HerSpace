import type { Recipe, StockItem } from '@/model'

// FOOD-08, FOOD-13: compares ingredient names with stock names, nothing else.
// A name matches when both are equal after trimming, lower-casing and dropping one trailing "s".
// Amounts, freshness and allergens are not checked, and nothing is scored or looked up.
export function nameKey(name: string) {
  const text = name.trim().toLowerCase().replace(/\s+/g, ' ')
  return text.length > 1 && text.endsWith('s') ? text.slice(0, -1) : text
}

export type RecipeMatch = {
  recipe: Recipe
  have: string[]
  missing: string[]
  total: number
  // True when a matched ingredient is stock marked use soon.
  usesSoon: boolean
}

// Stock counts as "in" while its quantity is unknown (no amount typed) or above zero.
export function hasSome(item: StockItem) {
  return item.quantity === null || item.quantity > 0
}

export function matchRecipes(recipes: Recipe[], stock: StockItem[], isSoon: (item: StockItem) => boolean): RecipeMatch[] {
  const available = new Map<string, boolean>()
  for (const item of stock) {
    if (!hasSome(item)) continue
    const key = nameKey(item.name)
    if (!key) continue
    available.set(key, (available.get(key) ?? false) || isSoon(item))
  }
  return recipes.map((recipe) => {
    const have: string[] = []
    const missing: string[] = []
    let usesSoon = false
    for (const ingredient of recipe.ingredients) {
      const key = nameKey(ingredient.name)
      if (!key) continue
      if (available.has(key)) {
        have.push(ingredient.name.trim())
        if (available.get(key)) usesSoon = true
      } else missing.push(ingredient.name.trim())
    }
    return { recipe, have, missing, total: have.length + missing.length, usesSoon }
  })
}
