import { gutter, lightColors, radius, spacing, typeScale, type ColorTokens } from '@her-space/design-tokens'

const light: ColorTokens = lightColors

export type Palette = ColorTokens

export function usePalette(): Palette {
  // Light only, like the prototype. The dark palette was removed on 2026-12-06 at the owner's request.
  return light
}

export type Tone = 'sage' | 'stone' | 'lilac' | 'blue'

export function toneColors(p: Palette, tone: Tone) {
  switch (tone) {
    case 'stone':
      return { bg: p.fill, fg: p.muted }
    case 'lilac':
      return { bg: p.lilac, fg: p.lilacInk }
    case 'blue':
      return { bg: p.blue, fg: p.blueInk }
    default:
      return { bg: p.sage, fg: p.accent }
  }
}

export const space = spacing
export { gutter, radius }
export const type = typeScale
