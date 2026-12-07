export const brandTypes = ['Logo', 'Product photo', 'Pattern', 'Template', 'Other'] as const
export type BrandType = (typeof brandTypes)[number]
export const isBrandType = (v: string): v is BrandType => (brandTypes as readonly string[]).includes(v)

export type Brand = { name: string; tagline: string; colours: string[]; fonts: string; voice: string }

export const emptyBrand: Brand = { name: '', tagline: '', colours: [], fonts: '', voice: '' }

export const HEX = /^#[0-9a-fA-F]{6}$/
export const isHex = (v: string) => HEX.test(v.trim())

// Reads the saved JSON defensively: anything missing or the wrong shape becomes empty.
export function parseBrand(raw: string | undefined): Brand {
  if (!raw) return emptyBrand
  try {
    const v: unknown = JSON.parse(raw)
    if (!v || typeof v !== 'object') return emptyBrand
    const o = v as Record<string, unknown>
    const str = (x: unknown) => (typeof x === 'string' ? x : '')
    const colours = Array.isArray(o.colours) ? o.colours.filter((c): c is string => typeof c === 'string' && isHex(c)).map((c) => c.trim().toUpperCase()) : []
    return { name: str(o.name), tagline: str(o.tagline), colours, fonts: str(o.fonts), voice: str(o.voice) }
  } catch {
    return emptyBrand
  }
}

export const brandIsEmpty = (b: Brand) => !b.name && !b.tagline && !b.colours.length && !b.fonts && !b.voice
