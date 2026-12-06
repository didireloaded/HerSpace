// The 22 product modules from the Product Bible's screen index (page 031).
// `sensitive` modules are never enabled by default and never inferred from other data.

export type Phase = 1 | 2 | 3 | 4

export type ModuleDefinition = {
  code: string
  key: ModuleKey
  name: string
  phase: Phase
  screens: number
  sensitive: boolean
  optional: boolean
}

export const moduleKeys = [
  'account',
  'today',
  'life',
  'wardrobe',
  'beauty',
  'wellbeing',
  'fitness',
  'motherhood',
  'family',
  'relationships',
  'money',
  'social',
  'trips',
  'occasions',
  'discovery',
  'marketplace',
  'career',
  'business',
  'safety',
  'assistant',
  'settings',
  'operations',
] as const

export type ModuleKey = (typeof moduleKeys)[number]

export const modules: readonly ModuleDefinition[] = [
  { code: 'AUTH', key: 'account', name: 'Account and onboarding', phase: 1, screens: 14, sensitive: false, optional: false },
  { code: 'TOD', key: 'today', name: 'Today and organisation', phase: 1, screens: 11, sensitive: false, optional: false },
  { code: 'LIFE', key: 'life', name: 'My Life and journal', phase: 1, screens: 9, sensitive: false, optional: true },
  { code: 'STYLE', key: 'wardrobe', name: 'Wardrobe and outfits', phase: 1, screens: 15, sensitive: false, optional: true },
  { code: 'BEAUTY', key: 'beauty', name: 'Beauty and hair', phase: 1, screens: 12, sensitive: false, optional: true },
  { code: 'HEALTH', key: 'wellbeing', name: 'Wellbeing and health', phase: 2, screens: 15, sensitive: true, optional: true },
  { code: 'FIT', key: 'fitness', name: 'Movement and fitness', phase: 2, screens: 7, sensitive: false, optional: true },
  { code: 'MAT', key: 'motherhood', name: 'Pregnancy and motherhood', phase: 2, screens: 12, sensitive: true, optional: true },
  { code: 'FAMILY', key: 'family', name: 'Family and household', phase: 2, screens: 9, sensitive: false, optional: true },
  { code: 'REL', key: 'relationships', name: 'Relationships', phase: 2, screens: 8, sensitive: true, optional: true },
  { code: 'MONEY', key: 'money', name: 'Money and personal independence', phase: 2, screens: 12, sensitive: true, optional: true },
  { code: 'SOCIAL', key: 'social', name: 'Connect and female friendships', phase: 3, screens: 14, sensitive: false, optional: true },
  { code: 'TRIP', key: 'trips', name: 'Trips and travel planning', phase: 3, screens: 10, sensitive: false, optional: true },
  { code: 'EVENTS', key: 'occasions', name: 'Occasions and event planning', phase: 3, screens: 9, sensitive: false, optional: true },
  { code: 'EXPLORE', key: 'discovery', name: 'Discovery and beauty bookings', phase: 3, screens: 13, sensitive: false, optional: true },
  { code: 'MARKET', key: 'marketplace', name: 'Wardrobe resale, rentals and exchange', phase: 3, screens: 12, sensitive: false, optional: true },
  { code: 'CAREER', key: 'career', name: 'Professional network and career', phase: 3, screens: 6, sensitive: false, optional: true },
  { code: 'BUSINESS', key: 'business', name: 'Small business toolkit', phase: 4, screens: 15, sensitive: false, optional: true },
  { code: 'SAFETY', key: 'safety', name: 'Personal safety', phase: 2, screens: 12, sensitive: true, optional: true },
  { code: 'ASSIST', key: 'assistant', name: 'Optional personal assistant', phase: 4, screens: 4, sensitive: false, optional: true },
  { code: 'SETTINGS', key: 'settings', name: 'Account, privacy and shared states', phase: 1, screens: 23, sensitive: false, optional: false },
  { code: 'OPS', key: 'operations', name: 'Operations and moderation', phase: 4, screens: 9, sensitive: false, optional: false },
]

export function isModuleKey(value: unknown): value is ModuleKey {
  return typeof value === 'string' && (moduleKeys as readonly string[]).includes(value)
}

// Modules a new account starts with. Sensitive modules always start off.
export const defaultEnabledModules: readonly ModuleKey[] = ['today', 'life', 'wardrobe', 'beauty']
