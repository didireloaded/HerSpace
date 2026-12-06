// Her Space design tokens. Light values come from the approved Figma Make prototype;
// dark values follow the Product Bible's dark mode. Shared by mobile, admin and website.

export const lightColors = {
  canvas: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#15181C',
  muted: '#5E6570',
  accent: '#146451',
  accentPressed: '#0F5342',
  onAccent: '#FFFFFF',
  sage: '#E7F3EF',
  fill: '#F2F4F7',
  line: '#E0E3E8',
  danger: '#A23A3E',
  check: '#828A96',
  switchOff: '#939BA5',
  lilac: '#F1EFFA',
  lilacInk: '#635582',
  blue: '#EBF2FB',
  blueInk: '#405D82',
  scrim: 'rgba(25, 42, 37, 0.36)',
} as const

export type ColorTokens = { [K in keyof typeof lightColors]: string }

export const darkColors: ColorTokens = {
  canvas: '#172620',
  surface: '#22342C',
  ink: '#F3F5EF',
  muted: '#A9B5AE',
  accent: '#9ED4BF',
  accentPressed: '#86C2AB',
  onAccent: '#11241C',
  sage: '#2B4339',
  fill: '#2A3B33',
  line: '#34483F',
  danger: '#F09A9D',
  check: '#8C9A92',
  switchOff: '#4E6259',
  lilac: '#33304A',
  lilacInk: '#C9BFEA',
  blue: '#26364A',
  blueInk: '#B4C8E4',
  scrim: 'rgba(0, 0, 0, 0.5)',
}

export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, x3: 32, x4: 40 } as const
export const gutter = 20
export const radius = { field: 8, control: 12, media: 16, sheet: 24 } as const
export const touchTarget = 44

export const typeScale = {
  body: { fontSize: 16, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  rowTitle: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  section: { fontSize: 18, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  greeting: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.3 },
} as const

export const motion = { fast: 160, standard: 200, slow: 240 } as const
