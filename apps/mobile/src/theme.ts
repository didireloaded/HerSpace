import { useColorScheme } from 'react-native'

import { darkColors, gutter, lightColors, radius, spacing, typeScale, type ColorTokens } from '@her-space/design-tokens'

const light: ColorTokens = lightColors
const dark: ColorTokens = darkColors

export type Palette = ColorTokens

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light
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
