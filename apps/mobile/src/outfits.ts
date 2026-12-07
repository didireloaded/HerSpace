import { addDays, isWearable, seasonOf, type Garment, type Occasion, type Outfit, type Wear } from './model'

export function outfitItems(outfit: Outfit, garments: Garment[]) {
  return outfit.items.flatMap((id) => garments.find((g) => g.id === id) ?? [])
}

export function unavailable(outfit: Outfit, garments: Garment[]) {
  return outfitItems(outfit, garments).filter((g) => !isWearable(g.status))
}

export type Suggestion = { outfit: Outfit; score: number; reasons: string[]; blocked: string[] }

// W11: a transparent, rule-based ranking. Every point comes from a rule shown to the person.
export function suggest(
  outfits: Outfit[],
  garments: Garment[],
  wears: Wear[],
  opts: { day: string; occasion: Occasion | ''; hemisphere: 'south' | 'north' },
): Suggestion[] {
  const season = seasonOf(opts.day, opts.hemisphere)
  const weekAgo = addDays(opts.day, -7)
  return outfits
    .filter((o) => !o.archived && o.items.length)
    .map((outfit) => {
      const items = outfitItems(outfit, garments)
      const blocked = items.filter((g) => !isWearable(g.status)).map((g) => g.name)
      const reasons: string[] = []
      let score = 0
      if (opts.occasion) {
        if (outfit.occasions.includes(opts.occasion) || items.some((g) => g.occasions.includes(opts.occasion as Occasion))) {
          score += 3
          reasons.push(`Tagged for ${opts.occasion.toLowerCase()}`)
        }
      }
      if (outfit.seasons.includes(season) || items.some((g) => g.seasons.includes(season))) {
        score += 2
        reasons.push(`Suits ${season.toLowerCase()}`)
      }
      const recent = wears.some((w) => w.date >= weekAgo && w.date <= opts.day && (w.outfitId === outfit.id || outfit.items.some((i) => w.itemIds.includes(i))))
      if (!recent) {
        score += 1
        reasons.push('Not worn in the last week')
      } else reasons.push('Worn in the last week')
      const favourites = items.filter((g) => g.favorite).length
      if (favourites) {
        score += 1
        reasons.push(`Includes ${favourites === 1 ? 'a favourite' : `${favourites} favourites`}`)
      }
      return { outfit, score: blocked.length ? -1 : score, reasons, blocked }
    })
    .sort((a, b) => b.score - a.score || a.outfit.name.localeCompare(b.outfit.name))
}
