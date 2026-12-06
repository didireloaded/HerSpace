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
  repeat: Repeat
  priority: Priority
  notes: string
  remind: string
  archived: boolean
}

// Journal and moods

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
export type Entry = Base & {
  title: string
  body: string
  date: string
  mood: Mood | ''
  tags: string[]
  photos: string[]
  audio: string
  prompt: string
}
export type MoodLog = Base & { date: string; mood: Mood; note: string }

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
export const availabilities = ['available', 'laundry', 'lent', 'archived'] as const
export type Availability = (typeof availabilities)[number]
export const isAvailability = oneOf(availabilities)
export const availabilityLabels: Record<Availability, string> = {
  available: 'Available',
  laundry: 'In the laundry',
  lent: 'Lent out',
  archived: 'Archived',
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
  opened: string
  expires: string
  notes: string
  photo: string
  status: ProductStatus
}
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
  spaces: { wardrobe: true, journal: true, routines: true, hair: true, goals: true },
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
