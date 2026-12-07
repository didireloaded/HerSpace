import type { CurrencyCode } from '@her-space/domain'
import type { IconName } from './icons'
import type { Tone } from './theme'

// Every record carries the sync fields from the product bible so a Supabase
// backend with row-level security can be added later without reshaping data.
type Base = { id: string; revision: number; createdAt: string; updatedAt: string }

const oneOf =
  <T extends string>(list: readonly T[]) =>
  (value: unknown): value is T =>
    typeof value === 'string' && (list as readonly string[]).includes(value)

// Calendar

export type PlanKind = 'appointment' | 'event' | 'routine'
export const reminderOffsets = [0, 15, 60, 1440] as const
export type Plan = Base & {
  title: string
  date: string
  time: string
  end: string
  location: string
  kind: PlanKind
  notes: string
  outfitId: string
  // Minutes before the start; null when no reminder was asked for.
  remind: number | null
}

// Tasks and habits

export const repeats = ['none', 'daily', 'weekly', 'monthly'] as const
export type Repeat = (typeof repeats)[number]
export const isRepeat = oneOf(repeats)
export const priorities = ['low', 'normal', 'high'] as const
export type Priority = (typeof priorities)[number]
export const isPriority = oneOf(priorities)
export type Task = Base & {
  title: string
  // One-off tasks use `done`; habits record each completed day in `doneDates`.
  done: boolean
  doneDates: string[]
  due: string
  // Optional start time (HH:MM) on the due day; empty means any time that day.
  time: string
  category: TaskCategory | ''
  repeat: Repeat
  priority: Priority
  notes: string
  remind: string
  archived: boolean
}

// Journal and moods

export const taskCategories = ['personal', 'work', 'home', 'style', 'beauty', 'health', 'money', 'family'] as const
export type TaskCategory = (typeof taskCategories)[number]
export const isTaskCategory = oneOf(taskCategories)
export const taskCategoryLabels: Record<TaskCategory, string> = {
  personal: 'Personal',
  work: 'Work',
  home: 'Home',
  style: 'Style',
  beauty: 'Beauty',
  health: 'Health',
  money: 'Money',
  family: 'Family',
}

export const moods = ['great', 'good', 'okay', 'low', 'hard'] as const
export type Mood = (typeof moods)[number]
export const isMood = oneOf(moods)
export const moodLabels: Record<Mood, string> = {
  great: 'Great',
  good: 'Good',
  okay: 'Okay',
  low: 'Low',
  hard: 'Hard',
}
// Wellbeing kinds reuse the journal entry record. Missing type means a plain note.
export const entryTypes = [
  'note', 'unsent-letter', 'future-letter', 'achievement', 'rest-day',
  // Guided and themed entries added by the expansion. Each is still a private journal entry.
  'boundaries', 'confidence', 'affirmation', 'remembrance', 'detox', 'decision', 'annual-review',
  'reading-note', 'language', 'research', 'incident', 'trip', 'relationship', 'milestone', 'idea',
  'negotiation', 'meeting',
] as const
export type EntryType = (typeof entryTypes)[number]
export const isEntryType = oneOf(entryTypes)
export type Entry = Base & {
  title: string
  body: string
  date: string
  mood: Mood | ''
  tags: string[]
  photos: string[]
  audio: string
  prompt: string
  // Optional so existing journal screens keep saving entries without them.
  type?: EntryType
  // Future letters only: the day the letter opens (YYYY-MM-DD) and when the user opened it (ISO time).
  deliverOn?: string
  openedAt?: string
  // Links an entry to a parent record, such as a trip, a book or a person. Empty when unlinked.
  refId?: string
  // Opened only after the phone's own Face ID, Touch ID or passcode.
  protected?: boolean
}
// A daily check-in. Every part is optional, but a saved check-in records at least one thing.
// `none` means "no symptoms today" and never sits alongside another symptom.
export const symptoms = ['cramps', 'fatigue', 'bloating', 'headache', 'backPain', 'none'] as const
export type Symptom = (typeof symptoms)[number]
export const isSymptom = oneOf(symptoms)
export const symptomLabels: Record<Symptom, string> = {
  cramps: 'Cramps',
  fatigue: 'Fatigue',
  bloating: 'Bloating',
  headache: 'Headache',
  backPain: 'Back pain',
  none: 'None',
}
export const flows = ['light', 'medium', 'heavy'] as const
export type Flow = (typeof flows)[number]
export const isFlow = oneOf(flows)
export const flowLabels: Record<Flow, string> = { light: 'Light', medium: 'Medium', heavy: 'Heavy' }
export type MoodLog = Base & {
  date: string
  mood: Mood | ''
  symptoms: Symptom[]
  flow: Flow | ''
  note: string
  // Optional energy and social battery, low to high. Empty when not recorded.
  energy?: 'low' | 'medium' | 'high' | ''
  social?: 'low' | 'medium' | 'high' | ''
}

// One line describing what a check-in recorded, e.g. "Calm, Fatigue, Medium flow".
export function checkInSummary(m: MoodLog) {
  const parts = [
    m.mood ? moodLabels[m.mood] : '',
    ...m.symptoms.map((x) => (x === 'none' ? 'No symptoms' : symptomLabels[x])),
    m.flow ? `${flowLabels[m.flow]} flow` : '',
  ].filter(Boolean)
  return parts.join(', ') || 'Check-in'
}

// A recorded period. `end` stays empty while it is ongoing. Nothing here is a forecast.
export type Period = Base & { start: string; end: string; note: string }

// Day of the recorded cycle on `day`, counted from the latest logged start on or before it.
// Returns null without a logged start, or when the start is too old to be a believable current cycle.
export function cycleDay(periods: Period[], day: string): { day: number; start: string } | null {
  const start = periods
    .map((x) => x.start)
    .filter((s) => isDateKey(s) && s <= day)
    .sort()
    .at(-1)
  if (!start) return null
  const n = daysBetween(start, day) + 1
  return n <= 60 ? { day: n, start } : null
}

// Goals, trips and occasions

export const projectKinds = ['goal', 'trip', 'occasion'] as const
export type ProjectKind = (typeof projectKinds)[number]
export const isProjectKind = oneOf(projectKinds)
export type ChecklistItem = { label: string; done: boolean; date: string }
export type Project = Base & {
  kind: ProjectKind
  title: string
  date: string
  place: string
  notes: string
  target: string
  remind: string
  archived: boolean
  checklist: ChecklistItem[]
  // Which starter checklist it was made from (wedding, move, interview). Empty for a blank one.
  template?: string
  // 'business' keeps a project out of personal views. Empty means personal.
  scope?: string
}

// Wardrobe

export const categories = [
  'Tops',
  'Bottoms',
  'Dresses',
  'Outerwear',
  'Shoes',
  'Bags',
  'Accessories',
] as const
export type Category = (typeof categories)[number]
export const isCategory = oneOf(categories)
export const seasons = ['Summer', 'Autumn', 'Winter', 'Spring'] as const
export type Season = (typeof seasons)[number]
export const isSeason = oneOf(seasons)
export const occasions = ['Everyday', 'Work', 'Evening', 'Formal', 'Sport', 'Travel'] as const
export type Occasion = (typeof occasions)[number]
export const isOccasion = oneOf(occasions)
export const conditions = ['New', 'Good', 'Worn'] as const
export type Condition = (typeof conditions)[number]
export const isCondition = oneOf(conditions)
export const availabilities = ['available', 'laundry', 'repair', 'lent', 'borrowed', 'donate', 'archived'] as const
export type Availability = (typeof availabilities)[number]
export const isAvailability = oneOf(availabilities)
export const availabilityLabels: Record<Availability, string> = {
  available: 'Available',
  laundry: 'In the laundry',
  repair: 'With the tailor',
  lent: 'Lent out',
  borrowed: 'Borrowed',
  donate: 'To donate',
  archived: 'Archived',
}
// Borrowed items are in your wardrobe and can be worn. Everything else is set aside.
export function isWearable(status: Availability) {
  return status === 'available' || status === 'borrowed'
}
export const currencies: readonly CurrencyCode[] = ['NAD', 'ZAR', 'USD', 'EUR', 'GBP']
export const isCurrency = oneOf(currencies)

export type Garment = Base & {
  name: string
  category: Category
  color: string
  favorite: boolean
  photo: string
  original: string
  seasons: Season[]
  occasions: Occasion[]
  // Whole minor units (cents); null when no price was entered.
  price: number | null
  currency: CurrencyCode
  condition: Condition | ''
  status: Availability
  lentTo: string
  returnBy: string
  // Care instructions as printed on the label or written by you. Never checked by the app.
  care: string
  brand?: string
  size?: string
  notes: string
}
export type Layer = { id: string; x: number; y: number; scale: number; rotation: number }
export type Outfit = Base & {
  name: string
  items: string[]
  // Canvas position of each item, in back-to-front order. Missing items sit in a default grid.
  layout: Layer[]
  occasions: Occasion[]
  seasons: Season[]
  archived: boolean
}
export type OutfitPlan = Base & { date: string; outfitId: string; planId: string; note: string }
export type Wear = Base & { date: string; itemIds: string[]; outfitId: string }
export const wishPriorities = ['low', 'medium', 'high'] as const
export type WishPriority = (typeof wishPriorities)[number]
export const isWishPriority = oneOf(wishPriorities)
export type Wish = Base & {
  name: string
  url: string
  price: number | null
  currency: CurrencyCode
  priority: WishPriority
  category: Category | ''
  notes: string
  bought: boolean
  // Impulse waiting list: the day the wait ends (YYYY-MM-DD). Empty when not waiting.
  waitUntil?: string
  // A gift idea for someone the user saved. Empty when it is for herself.
  personId?: string
}

// Shopping ledger (SHOP-05, SHOP-06, SHOP-08, SHOP-11). Entered by hand. Nothing is debited or imported.
export const purchaseScopes = ['personal', 'business'] as const
export type PurchaseScope = (typeof purchaseScopes)[number]
export const isPurchaseScope = oneOf(purchaseScopes)
export const purchaseScopeLabels: Record<PurchaseScope, string> = { personal: 'Personal', business: 'Business' }
export const purchaseSources = ['manual', 'receipt', 'voice'] as const
export type PurchaseSource = (typeof purchaseSources)[number]
export const isPurchaseSource = oneOf(purchaseSources)
export type Purchase = Base & {
  item: string
  merchant: string
  date: string
  amountMinor: number
  currency: CurrencyCode
  scope: PurchaseScope
  // Where the purchase came from: typed by hand, read from a receipt photo, or dictated.
  source: PurchaseSource
  returnBy: string
  warrantyUntil: string
  notes: string
  // Free-text spending category such as beauty, groceries or health. Empty when uncategorised.
  category?: string
  // Links a purchase to a trip, an occasion or a campaign. Empty when unlinked.
  refId?: string
  // A photo of the receipt, kept on this phone.
  receipt?: string
}
// One budget per scope. The limit applies to each calendar month.
export type ShoppingBudget = Base & { scope: PurchaseScope; currency: CurrencyCode; limitMinor: number }

// Life admin (LIFE-02, LIFE-03, LIFE-10, LIFE-11). Every date and amount here is typed by the user.
// Nothing is inferred, priced or subscribed for them.

// Days before a renewal date that a reminder fires. 0 means on the day.
export const renewalLeads = [0, 7, 30, 60] as const
export type RenewalLead = (typeof renewalLeads)[number]
export const isRenewalLead = (value: unknown): value is RenewalLead =>
  typeof value === 'number' && (renewalLeads as readonly number[]).includes(value)
export const renewalLeadLabels: Record<RenewalLead, string> = {
  0: 'On the day',
  7: '1 week before',
  30: '1 month before',
  60: '2 months before',
}

// Driver's licence renewal: the date is the one you enter from your own licence.
// The licence number is deliberately not stored.
export type Licence = Base & { title: string; renewOn: string; remindDays: RenewalLead | null; notes: string }

// Personal wish lists: named lists of things you want, separate from the clothing wishlist.
export type LifeWish = Base & {
  name: string
  list: string
  link: string
  priority: WishPriority
  notes: string
  got: boolean
  refId?: string
  personId?: string
}

// Valuable belongings. Values are only what you enter; the app never estimates them.
export const assetCategories = ['Electronics', 'Jewellery', 'Furniture', 'Art', 'Vehicles', 'Tools', 'Other'] as const
export type AssetCategory = (typeof assetCategories)[number]
export const isAssetCategory = oneOf(assetCategories)
export type Asset = Base & {
  name: string
  category: AssetCategory | ''
  place: string
  serial: string
  acquiredOn: string
  // Whole minor units (cents) you entered; null when no value was entered.
  value: number | null
  currency: CurrencyCode
  notes: string
}

// Manual subscription records. Nothing is connected to a bank or provider, and nothing is cancelled for you.
export const billingCycles = ['weekly', 'monthly', 'quarterly', 'yearly'] as const
export type BillingCycle = (typeof billingCycles)[number]
export const isBillingCycle = oneOf(billingCycles)
export const billingLabels: Record<BillingCycle, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Every 3 months',
  yearly: 'Yearly',
}
export const subscriptionStatuses = ['active', 'cancelled'] as const
export type SubscriptionStatus = (typeof subscriptionStatuses)[number]
export const isSubscriptionStatus = oneOf(subscriptionStatuses)
export type Subscription = Base & {
  name: string
  provider: string
  // Whole minor units for one billing period; null when no amount was entered.
  amount: number | null
  currency: CurrencyCode
  cycle: BillingCycle
  nextRenewal: string
  remindDays: RenewalLead | null
  status: SubscriptionStatus
  notes: string
}

// The date a reminder fires for a renewal on `day`, `lead` days earlier.
export function reminderDay(day: string, lead: RenewalLead) {
  return addDays(day, -lead)
}

// The next renewal after `day` for one billing period. Month ends clamp, so 31 January becomes 28 February.
export function nextBillingDate(day: string, cycle: BillingCycle) {
  const d = readDate(day)
  if (cycle === 'weekly') {
    d.setDate(d.getDate() + 7)
    return dateKey(d)
  }
  const dayOfMonth = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + (cycle === 'yearly' ? 12 : cycle === 'quarterly' ? 3 : 1))
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(dayOfMonth, lastDay))
  return dateKey(d)
}

// Exact yearly cost of one billing period, in the same minor units. No rounding is applied.
const periodsPerYear: Record<BillingCycle, number> = { weekly: 52, monthly: 12, quarterly: 4, yearly: 1 }
export function yearlyAmount(amount: number, cycle: BillingCycle) {
  return amount * periodsPerYear[cycle]
}

// Beauty and hair

export const routineTimes = ['morning', 'evening', 'weekly', 'any'] as const
export type RoutineTime = (typeof routineTimes)[number]
export const isRoutineTime = oneOf(routineTimes)
export const routineTimeLabels: Record<RoutineTime, string> = {
  morning: 'Morning',
  evening: 'Evening',
  weekly: 'Weekly',
  any: 'Any time',
}
export type Step = { id: string; label: string; productId: string }
export type Routine = Base & { name: string; when: RoutineTime; steps: Step[]; remind: string }
export type RoutineLog = Base & { routineId: string; date: string; steps: string[] }
export const productStatuses = ['active', 'finished', 'archived'] as const
export type ProductStatus = (typeof productStatuses)[number]
export const isProductStatus = oneOf(productStatuses)
export type Product = Base & {
  name: string
  brand: string
  kind: string
  // Shade (foundation, lipstick) or scent name (fragrance), as you enter it.
  shade: string
  finish: string
  opened: string
  expires: string
  notes: string
  photo: string
  status: ProductStatus
}
// A dated note that a product was used up. The product's own status is still the source of truth for "finished".
export type Emptied = Base & { productId: string; date: string }
// A treatment you had. Always something you recorded, never a booking or an assumed completion.
export type Treatment = Base & { name: string; date: string; place: string; notes: string }
// A personal scent to try or remember. Not a shopping listing: no price, link or stock.
export type FragranceWish = Base & { name: string; house: string; notes: string; sampled: boolean }
export const progressAreas = ['Skin', 'Hair', 'Nails', 'Body', 'Other'] as const
export type ProgressArea = (typeof progressAreas)[number]
export const isProgressArea = oneOf(progressAreas)
export type Progress = Base & { date: string; area: ProgressArea; photo: string; note: string }
export const hairActivities = ['Wash day', 'Deep condition', 'Treatment', 'Style', 'Trim', 'Colour'] as const
export type HairLog = Base & {
  date: string
  activity: string
  note: string
  styleId: string
  photo: string
}
export type HairStyle = Base & { name: string; photo: string; link: string; notes: string }

// Profile and preferences

export type Spaces = {
  wardrobe: boolean
  journal: boolean
  routines: boolean
  hair: boolean
  goals: boolean
  // Health space: off until the user turns it on.
  cycle: boolean
}
export const widgetIds = ['agenda', 'tasks', 'look', 'routines', 'journal', 'goals', 'plans'] as const
export type WidgetId = (typeof widgetIds)[number]
export const isWidgetId = oneOf(widgetIds)
export type Widget = { id: WidgetId; visible: boolean }
export const interests = [
  'Plan my days',
  'Keep on top of tasks',
  'Plan outfits',
  'Look after my skin and hair',
  'Reflect and journal',
  'Work towards goals',
] as const
export type Interest = (typeof interests)[number]
export const isInterest = oneOf(interests)
export const appearances = ['system', 'light', 'dark'] as const
export type Appearance = (typeof appearances)[number]
export const isAppearance = oneOf(appearances)
export const consentKeys = ['analytics', 'crashReports', 'photoProcessing'] as const
export type ConsentKey = (typeof consentKeys)[number]
export const isConsentKey = oneOf(consentKeys)
export type ConsentEvent = { key: ConsentKey; granted: boolean; version: number; at: string }
export type Alerts = {
  tasks: boolean
  events: boolean
  routines: boolean
  wardrobe: boolean
  quietStart: string
  quietEnd: string
}
export type WardrobeFilters = {
  categories: Category[]
  seasons: Season[]
  occasions: Occasion[]
  statuses: Availability[]
  favourites: boolean
}
export type ExportRecord = { id: string; at: string; file: string; counts: Record<string, number> }

export type Profile = {
  name: string
  timeZone: string
  hemisphere: 'south' | 'north'
  adult: boolean
  onboarded: boolean
  spaces: Spaces
  interests: Interest[]
  widgets: Widget[]
  appearance: Appearance
  consents: ConsentEvent[]
  alerts: Alerts
  appLock: boolean
  filters: WardrobeFilters
  readNotices: string[]
  exports: ExportRecord[]
  // Small personal preferences added by the expansion (diet, colour palette, emergency card).
  // Keys are owned by the feature that writes them; values are plain text or JSON text.
  extras: Record<string, string>
}

export const defaultWidgets: Widget[] = widgetIds.map((id) => ({ id, visible: true }))
export const noFilters: WardrobeFilters = {
  categories: [],
  seasons: [],
  occasions: [],
  statuses: [],
  favourites: false,
}
export const defaultProfile: Profile = {
  name: '',
  timeZone: 'Africa/Windhoek',
  hemisphere: 'south',
  adult: false,
  onboarded: false,
  spaces: { wardrobe: true, journal: true, routines: true, hair: true, goals: true, cycle: false },
  interests: [],
  widgets: defaultWidgets,
  appearance: 'system',
  consents: [],
  alerts: {
    tasks: false,
    events: false,
    routines: false,
    wardrobe: false,
    quietStart: '22:00',
    quietEnd: '07:00',
  },
  appLock: false,
  filters: noFilters,
  readNotices: [],
  exports: [],
  extras: {},
}

export const consentInfo: Record<ConsentKey, { title: string; detail: string; version: number }> = {
  analytics: {
    title: 'Usage analytics',
    detail: 'Anonymous counts of which screens are used. No analytics service is connected yet, so nothing is sent.',
    version: 1,
  },
  crashReports: {
    title: 'Crash reports',
    detail: 'Technical details when the app crashes, without your notes or photos. Not connected yet.',
    version: 1,
  },
  photoProcessing: {
    title: 'Photo processing',
    detail: 'Lets a server remove backgrounds from clothing photos. Not available yet; photos stay on this phone.',
    version: 1,
  },
}

export function consentGranted(profile: Profile, key: ConsentKey) {
  return [...profile.consents].reverse().find((c) => c.key === key)?.granted ?? false
}

export const widgetInfo: Record<WidgetId, { title: string; detail: string; icon: IconName; space?: keyof Spaces }> = {
  agenda: { title: 'Agenda', detail: 'Today’s events and appointments', icon: 'calendar' },
  tasks: { title: 'Tasks and habits', detail: 'What’s due today', icon: 'tasks' },
  look: { title: 'Today’s look', detail: 'Your planned outfit', icon: 'shirt', space: 'wardrobe' },
  routines: { title: 'Routines', detail: 'Today’s beauty routine steps', icon: 'sparkle', space: 'routines' },
  journal: { title: 'Private journal', detail: 'A shortcut to write', icon: 'journal', space: 'journal' },
  goals: { title: 'Goals', detail: 'Progress on active goals', icon: 'target', space: 'goals' },
  plans: { title: 'Plan ahead', detail: 'Trips and occasions', icon: 'flag' },
}

export const planner = {
  goal: {
    page: 'Goals',
    single: 'goal',
    icon: 'target',
    detail: 'Break a goal into small steps',
    empty: 'Set a goal and work through it at your own pace.',
    date: 'Target date',
    list: 'Milestones',
    example: 'Build a reading habit',
  },
  trip: {
    page: 'Trips',
    single: 'trip',
    icon: 'bag',
    detail: 'Plan travel and packing',
    empty: 'Keep a destination, travel notes and a packing list together.',
    date: 'Departure date',
    list: 'Packing list',
    example: 'Weekend in Swakopmund',
  },
  occasion: {
    page: 'Occasions',
    single: 'occasion',
    icon: 'sparkle',
    detail: 'Organise celebrations and milestones',
    empty: 'Plan a date, venue and checklist for a special day.',
    date: 'Event date',
    list: 'Preparations',
    example: 'Birthday dinner',
  },
} satisfies Record<
  ProjectKind,
  {
    page: string
    single: string
    icon: IconName
    detail: string
    empty: string
    date: string
    list: string
    example: string
  }
>

export const planIcons: Record<PlanKind, IconName> = {
  appointment: 'scissors',
  event: 'calendar',
  routine: 'moon',
}
export const planTones: Record<PlanKind, Tone> = {
  appointment: 'sage',
  event: 'stone',
  routine: 'lilac',
}
export const categoryTones: Record<Category, Tone> = {
  Tops: 'sage',
  Bottoms: 'stone',
  Dresses: 'lilac',
  Outerwear: 'blue',
  Shoes: 'blue',
  Bags: 'lilac',
  Accessories: 'sage',
}

// Dates are stored as local calendar days (YYYY-MM-DD) and times as HH:MM.
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function todayKey() {
  return dateKey(new Date())
}

export function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(readDate(value).getTime())
}

export function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function readDate(value: string) {
  return new Date(`${value}T12:00:00`)
}

export function addDays(day: string, count: number) {
  const d = readDate(day)
  d.setDate(d.getDate() + count)
  return dateKey(d)
}

export function daysBetween(from: string, to: string) {
  return Math.round((readDate(to).getTime() - readDate(from).getTime()) / 86_400_000)
}

export function timeKey(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function readTime(value: string) {
  const [h, m] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(h || 0, m || 0, 0, 0)
  return date
}

export function dateLabel(
  value: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
) {
  const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(readDate(value))
  return parts
    .map((part, index) =>
      part.type === 'literal' && parts[index - 1]?.type === 'weekday' && part.value === ' '
        ? ', '
        : part.value,
    )
    .join('')
}

export const shortDate = (value: string) => dateLabel(value, { day: 'numeric', month: 'short' })
export const longDate = (value: string) =>
  dateLabel(value, { day: 'numeric', month: 'long', year: 'numeric' })

export function relativeDay(day: string, today = todayKey()) {
  const diff = daysBetween(today, day)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return shortDate(day)
}

// For "last worn …" style phrases: "today", "yesterday" or "on 3 March 2026".
export function sinceText(day: string, today = todayKey()) {
  const diff = daysBetween(today, day)
  if (diff === 0) return 'today'
  if (diff === -1) return 'yesterday'
  return `on ${longDate(day)}`
}

export function plansOn(plans: Plan[], date: string) {
  return plans.filter((plan) => plan.date === date).sort((a, b) => a.time.localeCompare(b.time))
}

// A habit is due on a day when its repeat pattern lands there, counting from its start date.
export function taskDueOn(task: Task, day: string) {
  if (task.archived) return false
  if (task.repeat === 'none') return task.due ? task.due === day : false
  const start = task.due || task.createdAt.slice(0, 10)
  if (day < start) return false
  if (task.repeat === 'daily') return true
  if (task.repeat === 'weekly') return daysBetween(start, day) % 7 === 0
  return readDate(start).getDate() === readDate(day).getDate()
}

export function taskDoneOn(task: Task, day: string) {
  return task.repeat === 'none' ? task.done : task.doneDates.includes(day)
}

export function seasonOf(day: string, hemisphere: 'south' | 'north'): Season {
  const month = readDate(day).getMonth()
  const north: Season[] = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Autumn', 'Autumn', 'Autumn', 'Winter']
  const season = north[month] ?? 'Summer'
  if (hemisphere === 'north') return season
  const flip: Record<Season, Season> = { Summer: 'Winter', Winter: 'Summer', Spring: 'Autumn', Autumn: 'Spring' }
  return flip[season]
}

export function expiryText(product: Pick<Product, 'expires'>, today = todayKey()) {
  if (!product.expires) return 'No expiry date entered'
  const days = daysBetween(today, product.expires)
  if (days < 0) return `Past the date you entered (${shortDate(product.expires)})`
  if (days === 0) return 'Reaches the date you entered today'
  if (days <= 30) return `${days} ${days === 1 ? 'day' : 'days'} until the date you entered`
  return `Use by ${longDate(product.expires)}`
}

// Kitchen: recipes you enter, meal slots, the grocery list and fridge and pantry stock.

export const meals = ['breakfast', 'lunch', 'dinner'] as const
export type Meal = (typeof meals)[number]
export const isMeal = oneOf(meals)
export const mealLabels: Record<Meal, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }
// Calendar time for each meal, HH MM like the other calendar records.
export const mealTimes: Record<Meal, string> = { breakfast: '08 00', lunch: '12 30', dinner: '18 30' }

export type RecipeIngredient = { id: string; name: string; quantity: number | null; unit: string }
// Typed or pasted by you. `sourceName` and `sourceLink` credit where you found it; the app never fetches recipe text.
export type Recipe = Base & {
  title: string
  servings: number | null
  ingredients: RecipeIngredient[]
  method: string
  sourceName: string
  sourceLink: string
  favourite: boolean
  notes: string
}
// A meal on one day. `planId` is the calendar event that carries it, so Tasks and the calendar show the same meal.
export type MealSlot = Base & { date: string; meal: Meal; recipeId: string; label: string; planId: string }
// Weights and volumes are stored in grams or millilitres so compatible amounts add up.
export type GroceryItem = Base & { name: string; quantity: number | null; unit: string; done: boolean; notes: string }
export const stockLocations = ['fridge', 'pantry'] as const
export type StockLocation = (typeof stockLocations)[number]
export const isStockLocation = oneOf(stockLocations)
export const stockLocationLabels: Record<StockLocation, string> = { fridge: 'Fridge', pantry: 'Pantry' }
// `useBy` is a date copied from the label by you. It is a prompt to check, not a food safety date.
export type StockItem = Base & {
  name: string
  location: StockLocation
  quantity: number | null
  unit: string
  useBy: string
  notes: string
}

export const ingredientUnits = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pcs', 'can', 'pack', 'pinch'] as const

const unitAliases: Record<string, string> = {
  gram: 'g',
  grams: 'g',
  kilogram: 'kg',
  kilograms: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  millilitre: 'ml',
  millilitres: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  litre: 'l',
  litres: 'l',
  liter: 'l',
  liters: 'l',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  cups: 'cup',
  piece: 'pcs',
  pieces: 'pcs',
  pc: 'pcs',
  tin: 'can',
  tins: 'can',
  packet: 'pack',
  packs: 'pack',
  pinches: 'pinch',
}

export function normalizeUnit(raw: string) {
  const unit = raw.trim().toLowerCase()
  return unitAliases[unit] ?? unit
}

// Base unit and the approximate size of one unit in it. Units missing here only merge with the same unit.
const unitBase: Record<string, { to: string; factor: number }> = {
  g: { to: 'g', factor: 1 },
  kg: { to: 'g', factor: 1000 },
  ml: { to: 'ml', factor: 1 },
  l: { to: 'ml', factor: 1000 },
  tsp: { to: 'ml', factor: 5 },
  tbsp: { to: 'ml', factor: 15 },
  cup: { to: 'ml', factor: 240 },
}

function roundAmount(value: number) {
  return Math.round(value * 100) / 100
}

export function toStockUnit(quantity: number | null, unit: string): { quantity: number | null; unit: string } {
  const normal = normalizeUnit(unit)
  const base = unitBase[normal]
  if (!base) return { quantity, unit: normal }
  return { quantity: quantity === null ? null : roundAmount(quantity * base.factor), unit: base.to }
}

export function addAmounts(a: number | null, b: number | null) {
  if (a === null) return b
  if (b === null) return a
  return roundAmount(a + b)
}

// Stored amounts in the unit people read: 1500 g shows as 1.5 kg. Empty when no quantity was entered.
export function amountText(quantity: number | null, unit: string) {
  if (quantity === null) return ''
  let value = quantity
  let label = unit
  if (unit === 'g' && value >= 1000) {
    value /= 1000
    label = 'kg'
  }
  if (unit === 'ml' && value >= 1000) {
    value /= 1000
    label = 'l'
  }
  const number = String(roundAmount(value))
  return label ? `${number} ${label}` : number
}

export type AmountLine = { name: string; quantity: number | null; unit: string }

export function sameThing(a: { name: string; unit: string }, b: { name: string; unit: string }) {
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && normalizeUnit(a.unit) === normalizeUnit(b.unit)
}

// Joins lines that name the same thing in a compatible unit: 2 tbsp oil and 30 ml oil become 60 ml oil.
export function mergeAmountLines(lines: readonly AmountLine[]): AmountLine[] {
  const merged: AmountLine[] = []
  for (const line of lines) {
    const name = line.name.trim()
    if (!name) continue
    const next = { name, ...toStockUnit(line.quantity, line.unit) }
    const hit = merged.find((item) => sameThing(item, next))
    if (hit) hit.quantity = addAmounts(hit.quantity, next.quantity)
    else merged.push(next)
  }
  return merged
}

// What a confirmed draft changes on the grocery list: amounts added to lines already there, and new lines for the rest.
export function groceryChanges(list: readonly Pick<GroceryItem, 'id' | 'name' | 'unit' | 'quantity'>[], draft: readonly AmountLine[]) {
  const updates: { id: string; quantity: number | null }[] = []
  const creates: AmountLine[] = []
  for (const line of mergeAmountLines(draft)) {
    const hit = list.find((item) => sameThing(item, line))
    if (hit) updates.push({ id: hit.id, quantity: addAmounts(hit.quantity, line.quantity) })
    else creates.push(line)
  }
  return { updates, creates }
}

// Stock left after the person confirms they used `amount`. Never below zero; unknown stays unknown.
export function quantityAfterUse(quantity: number | null, amount: number) {
  if (quantity === null) return null
  return Math.max(0, roundAmount(quantity - amount))
}

// Wording for a use-by date the person typed. Shows their date as a label only.
export function useByText(date: string, today = todayKey()) {
  if (!date) return 'No use-by date entered'
  const days = daysBetween(today, date)
  if (days < 0) return `Past the date you entered (${shortDate(date)})`
  if (days === 0) return 'The date you entered is today'
  if (days <= 3) return `${days === 1 ? '1 day' : `${days} days`} until the date you entered`
  return `Date you entered: ${shortDate(date)}`
}

export function isUseSoon(date: string, today = todayKey()) {
  return !!date && daysBetween(today, date) <= 3
}

export function upsert<T extends { id: string }>(all: T[], item: T) {
  return all.some((entry) => entry.id === item.id)
    ? all.map((entry) => (entry.id === item.id ? item : entry))
    : [...all, item]
}

export function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export function isHttpsUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.includes('.')
  } catch {
    return false
  }
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

// Shared records for the expansion. Three generic kinds carry most new features, so each
// feature adds screens rather than a new table. Every value is typed in by the user.

// Low, medium or high, for check-ins that record energy or social battery.
export const levels = ['low', 'medium', 'high'] as const
export type Level = (typeof levels)[number]
export const isLevel = oneOf(levels)
export const levelLabels: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High' }

// One thing in a named collection (gift cards, books, medication, guests, content pieces).
// `collection` says which list it belongs to and each feature owns exactly one collection.
// `refId` links it to a parent record such as a trip or an occasion; `fields` holds the
// feature's own extra text values.
export type Item = Base & {
  collection: string
  name: string
  status: string
  refId: string
  personId: string
  date: string
  until: string
  quantity: number | null
  unit: string
  // Whole minor units (cents); null when no amount was entered.
  amountMinor: number | null
  currency: CurrencyCode
  link: string
  photo: string
  done: boolean
  tags: string[]
  notes: string
  fields: Record<string, string>
}

// Someone the user chose to keep a note about. `kind` separates contacts, children,
// providers, guests and so on. Nothing here is shared, matched or looked up.
export type Person = Base & {
  kind: string
  name: string
  relation: string
  birthday: string
  tags: string[]
  notes: string
  fields: Record<string, string>
}

// A private file (photo or PDF) kept on this phone, with an optional renewal date.
// `area` says which part of the app filed it. Files are app-private and are not uploaded.
export type Doc = Base & {
  area: string
  title: string
  type: string
  file: string
  issuedOn: string
  renewOn: string
  remindDays: RenewalLead | null
  refId: string
  personId: string
  tags: string[]
  notes: string
  fields: Record<string, string>
}

export const itemsIn = (items: Item[], collection: string) => items.filter((i) => i.collection === collection)
export const peopleOf = (people: Person[], kind: string) => people.filter((p) => p.kind === kind)
export const docsIn = (docs: Doc[], area: string) => docs.filter((d) => d.area === area)

// A blank record of each generic kind, so a form only fills in what it uses.
export function blankItem(collection: string, currency: CurrencyCode = 'NAD'): Omit<Item, keyof Base> {
  return {
    collection, name: '', status: '', refId: '', personId: '', date: '', until: '', quantity: null, unit: '',
    amountMinor: null, currency, link: '', photo: '', done: false, tags: [], notes: '', fields: {},
  }
}
export function blankPerson(kind: string): Omit<Person, keyof Base> {
  return { kind, name: '', relation: '', birthday: '', tags: [], notes: '', fields: {} }
}
export function blankDoc(area: string): Omit<Doc, keyof Base> {
  return {
    area, title: '', type: '', file: '', issuedOn: '', renewOn: '', remindDays: null, refId: '', personId: '',
    tags: [], notes: '', fields: {},
  }
}
