// Her Space design tokens, from the UI Implementation Mandate rev 2.0 (6 December 2026).
// Peach, blush and lavender canvas; white surfaces; violet actions. Shared by mobile, admin and website.
// Older key names (accent, sage, fill, line…) stay so existing screens pick up the new palette.

export const lightColors = {
  // Canvas wash, drawn as a soft gradient behind every screen. `canvas` is the opaque fallback.
  canvasTop: '#F6DDD2',
  canvasBlush: '#F1D6E9',
  canvasBottom: '#E2DCF2',
  canvas: '#EFDFEA',
  surface: '#FFFFFF',
  ink: '#171717',
  muted: '#625D6B',
  // Violet. `brand` fills rings and selected dates; `accent` (brand.ink) carries text and primary buttons.
  brand: '#7955F5',
  accent: '#5B36CF',
  accentPressed: '#4A28B5',
  onAccent: '#FFFFFF',
  sage: '#EDE6FF',
  fill: '#F5F2F8',
  line: '#E6DFEB',
  lime: '#D1DE8C',
  danger: '#A52D43',
  dangerSoft: '#F9E1E5',
  success: '#246448',
  successSoft: '#E1F0E5',
  warning: '#8A531B',
  warningSoft: '#F8EAD8',
  check: '#8E8796',
  switchOff: '#B9B2C2',
  lilac: '#EDE6FF',
  lilacInk: '#5B36CF',
  blue: '#F5F2F8',
  blueInk: '#625D6B',
  scrim: 'rgba(23, 23, 23, 0.32)',
} as const

export type ColorTokens = { [K in keyof typeof lightColors]: string }

// Dark is a semantic variant, not an inversion. Not switched on in the app yet.
export const darkColors: ColorTokens = {
  canvasTop: '#2A2134',
  canvasBlush: '#2B1F31',
  canvasBottom: '#201A2B',
  canvas: '#201A2B',
  surface: '#30283C',
  ink: '#F7F4FC',
  muted: '#C5BBD2',
  brand: '#B6A0FF',
  accent: '#B6A0FF',
  accentPressed: '#A08AF0',
  onAccent: '#201A2B',
  sage: '#3B3247',
  fill: '#3B3247',
  line: '#4A4059',
  lime: '#C5D27E',
  danger: '#F2A1AF',
  dangerSoft: '#4A2A33',
  success: '#9BD3B2',
  successSoft: '#24372C',
  warning: '#E8B98A',
  warningSoft: '#3F3124',
  check: '#9E94AC',
  switchOff: '#5A506A',
  lilac: '#3B3247',
  lilacInk: '#B6A0FF',
  blue: '#3B3247',
  blueInk: '#C5BBD2',
  scrim: 'rgba(0, 0, 0, 0.5)',
}

export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, x3: 32, x4: 40 } as const
export const gutter = 20
// field: inputs; control: buttons and chips (fully rounded at 52–56 pt); media: cards; sheet: modals.
export const radius = { field: 24, control: 28, media: 24, compact: 20, sheet: 28 } as const
export const touchTarget = 44
export const controlHeight = 56
export const navHeight = 68

export const typeScale = {
  title: { fontSize: 34, lineHeight: 40, fontWeight: '400', letterSpacing: -0.4 },
  section: { fontSize: 21, lineHeight: 27, fontWeight: '600', letterSpacing: -0.2 },
  cardTitle: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22 },
  small: { fontSize: 14, lineHeight: 19 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  rowTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  greeting: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  nav: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
} as const

export const motion = { fast: 160, standard: 200, slow: 240 } as const
