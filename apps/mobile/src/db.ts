import type { SQLiteDatabase } from 'expo-sqlite'
import { unlockDatabase } from './db-key'
import {
  categories,
  defaultProfile,
  defaultWidgets,
  isAppearance,
  isAvailability,
  isCategory,
  isCondition,
  isConsentKey,
  isCurrency,
  isInterest,
  isDateKey,
  isEntryType,
  isFlow,
  isMood,
  isSymptom,
  isOccasion,
  isPriority,
  isProductStatus,
  isProgressArea,
  isProjectKind,
  isRepeat,
  isTaskCategory,
  isTime,
  isRoutineTime,
  isSeason,
  isWidgetId,
  isWishPriority,
  isPurchaseScope,
  isPurchaseSource,
  isRenewalLead,
  isAssetCategory,
  isBillingCycle,
  isSubscriptionStatus,
  type Asset,
  type Licence,
  type LifeWish,
  type Subscription,
  type Purchase,
  type ShoppingBudget,
  type ConsentEvent,
  type Entry,
  type ExportRecord,
  type Garment,
  type HairLog,
  type HairStyle,
  type Layer,
  type MoodLog,
  type Period,
  type Outfit,
  type OutfitPlan,
  type Plan,
  type Product,
  type Profile,
  type Progress,
  type Project,
  type Routine,
  type RoutineLog,
  type Task,
  type Wear,
  type Widget,
  type Wish,
  type Emptied,
  type FragranceWish,
  type Treatment,
  isMeal,
  isStockLocation,
  type GroceryItem,
  type MealSlot,
  type Recipe,
  type RecipeIngredient,
  type StockItem,
  isLevel,
  type Doc,
  type Item,
  type Person,
} from './model'

// One local table mirrors the prototype's SpaceRecords collection. Each row keeps the
// bible's sync fields (uuid id, revision, UTC timestamps) for a later server sync.
export const DATABASE_NAME = 'her-space.db'

// Opens the encrypted database, then brings its tables up to date.
export async function openDatabase(db: SQLiteDatabase) {
  await unlockDatabase(db)
  await migrate(db)
}

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      data TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS records_kind ON records (kind);
    CREATE TABLE IF NOT EXISTS profile (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `)
}

export type Library = {
  plans: Plan[]
  tasks: Task[]
  entries: Entry[]
  moods: MoodLog[]
  periods: Period[]
  garments: Garment[]
  outfits: Outfit[]
  outfitPlans: OutfitPlan[]
  wears: Wear[]
  wishes: Wish[]
  projects: Project[]
  routines: Routine[]
  routineLogs: RoutineLog[]
  products: Product[]
  progress: Progress[]
  hairLogs: HairLog[]
  hairStyles: HairStyle[]
  emptied: Emptied[]
  treatments: Treatment[]
  fragranceWishes: FragranceWish[]
  purchases: Purchase[]
  shoppingBudgets: ShoppingBudget[]
  licences: Licence[]
  lifeWishes: LifeWish[]
  assets: Asset[]
  subscriptions: Subscription[]
  recipes: Recipe[]
  mealSlots: MealSlot[]
  groceryItems: GroceryItem[]
  stockItems: StockItem[]
  items: Item[]
  people: Person[]
  docs: Doc[]
}

export const listKey = {
  plan: 'plans',
  task: 'tasks',
  entry: 'entries',
  mood: 'moods',
  period: 'periods',
  garment: 'garments',
  outfit: 'outfits',
  outfitPlan: 'outfitPlans',
  wear: 'wears',
  wish: 'wishes',
  project: 'projects',
  routine: 'routines',
  routineLog: 'routineLogs',
  product: 'products',
  progress: 'progress',
  hairLog: 'hairLogs',
  hairStyle: 'hairStyles',
  emptied: 'emptied',
  treatment: 'treatments',
  fragranceWish: 'fragranceWishes',
  purchase: 'purchases',
  shoppingBudget: 'shoppingBudgets',
  licence: 'licences',
  lifeWish: 'lifeWishes',
  asset: 'assets',
  subscription: 'subscriptions',
  recipe: 'recipes',
  mealSlot: 'mealSlots',
  groceryItem: 'groceryItems',
  stockItem: 'stockItems',
  item: 'items',
  person: 'people',
  doc: 'docs',
} as const satisfies Record<string, keyof Library>

export type RecordKind = keyof typeof listKey
export type ItemOf<K extends RecordKind> = Library[(typeof listKey)[K]][number]
export type DataOf<K extends RecordKind> = Omit<ItemOf<K>, 'id' | 'revision' | 'createdAt' | 'updatedAt'>

export function emptyLibrary(): Library {
  return {
    plans: [],
    tasks: [],
    entries: [],
    moods: [],
    periods: [],
    garments: [],
    outfits: [],
    outfitPlans: [],
    wears: [],
    wishes: [],
    projects: [],
    routines: [],
    routineLogs: [],
    products: [],
    progress: [],
    hairLogs: [],
    hairStyles: [],
    emptied: [],
    treatments: [],
    fragranceWishes: [],
    purchases: [],
    shoppingBudgets: [],
    licences: [],
    lifeWishes: [],
    assets: [],
    subscriptions: [],
    recipes: [],
    mealSlots: [],
    groceryItems: [],
    stockItems: [],
    items: [],
    people: [],
    docs: [],
  }
}

type Row = {
  id: string
  kind: string
  data: string
  revision: number
  created_at: string
  updated_at: string
}

type Raw = Record<string, unknown>
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)
const bool = (v: unknown) => v === true
const int = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null)
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const strings = (v: unknown) => list(v).filter((i): i is string => typeof i === 'string')
const only = <T>(v: unknown, guard: (x: unknown) => x is T) => list(v).filter(guard)
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {})
// Keeps only text values, so a feature's extra fields can never carry anything but strings.
const textMap = (v: unknown): Record<string, string> =>
  Object.fromEntries(Object.entries(obj(v)).filter((e): e is [string, string] => typeof e[1] === 'string'))

function parse(row: Row): Raw | null {
  try {
    const data = JSON.parse(row.data)
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

// Each parser accepts rows saved by earlier builds and fills new fields with safe defaults.
const parsers: { [K in RecordKind]: (d: Raw) => DataOf<K> | null } = {
  plan: (d) => ({
    title: str(d.title),
    date: str(d.date),
    time: str(d.time, '09:00'),
    end: str(d.end),
    location: str(d.location),
    kind: d.kind === 'appointment' || d.kind === 'routine' ? d.kind : 'event',
    notes: str(d.notes),
    outfitId: str(d.outfitId),
    remind: int(d.remind),
  }),
  task: (d) => ({
    title: str(d.title),
    done: bool(d.done),
    doneDates: strings(d.doneDates),
    due: str(d.due),
    time: isTime(str(d.time)) ? str(d.time) : '',
    category: isTaskCategory(d.category) ? d.category : '',
    repeat: isRepeat(d.repeat) ? d.repeat : 'none',
    priority: isPriority(d.priority) ? d.priority : 'normal',
    notes: str(d.notes),
    remind: str(d.remind),
    archived: bool(d.archived),
  }),
  entry: (d) => ({
    title: str(d.title),
    body: str(d.body),
    date: str(d.date),
    mood: isMood(d.mood) ? d.mood : '',
    tags: strings(d.tags),
    photos: strings(d.photos),
    audio: str(d.audio),
    prompt: str(d.prompt),
    type: isEntryType(d.type) ? d.type : 'note',
    deliverOn: str(d.deliverOn),
    openedAt: str(d.openedAt),
    refId: str(d.refId),
    protected: bool(d.protected),
  }),
  mood: (d) => {
    const picked = only(d.symptoms, isSymptom)
    const symptoms = picked.includes('none') ? (['none'] as const).slice() : picked
    const mood = isMood(d.mood) ? d.mood : ''
    const flow = isFlow(d.flow) ? d.flow : ''
    return mood || flow || symptoms.length || str(d.note)
      ? {
          date: str(d.date),
          mood,
          symptoms: [...symptoms],
          flow,
          note: str(d.note),
          energy: isLevel(d.energy) ? d.energy : '',
          social: isLevel(d.social) ? d.social : '',
        }
      : null
  },
  period: (d) => (isDateKey(str(d.start)) ? { start: str(d.start), end: isDateKey(str(d.end)) ? str(d.end) : '', note: str(d.note) } : null),
  garment: (d) => ({
    name: str(d.name),
    category: isCategory(d.category) ? d.category : categories[0],
    color: str(d.color),
    favorite: bool(d.favorite),
    photo: str(d.photo),
    original: str(d.original),
    seasons: only(d.seasons, isSeason),
    occasions: only(d.occasions, isOccasion),
    price: int(d.price),
    currency: isCurrency(d.currency) ? d.currency : 'NAD',
    condition: isCondition(d.condition) ? d.condition : '',
    status: isAvailability(d.status) ? d.status : 'available',
    lentTo: str(d.lentTo),
    returnBy: str(d.returnBy),
    care: str(d.care),
    brand: str(d.brand),
    size: str(d.size),
    notes: str(d.notes),
  }),
  outfit: (d) => ({
    name: str(d.name),
    items: strings(d.items),
    layout: list(d.layout).flatMap((raw): Layer[] => {
      const l = obj(raw)
      return typeof l.id === 'string'
        ? [{ id: l.id, x: num(l.x, 0), y: num(l.y, 0), scale: num(l.scale, 1), rotation: num(l.rotation, 0) }]
        : []
    }),
    occasions: only(d.occasions, isOccasion),
    seasons: only(d.seasons, isSeason),
    archived: bool(d.archived),
  }),
  outfitPlan: (d) =>
    typeof d.outfitId === 'string'
      ? { date: str(d.date), outfitId: d.outfitId, planId: str(d.planId), note: str(d.note) }
      : null,
  wear: (d) => ({ date: str(d.date), itemIds: strings(d.itemIds), outfitId: str(d.outfitId) }),
  wish: (d) => ({
    name: str(d.name),
    url: str(d.url),
    price: int(d.price),
    currency: isCurrency(d.currency) ? d.currency : 'NAD',
    priority: isWishPriority(d.priority) ? d.priority : 'medium',
    category: isCategory(d.category) ? d.category : '',
    notes: str(d.notes),
    bought: bool(d.bought),
    waitUntil: isDateKey(str(d.waitUntil)) ? str(d.waitUntil) : '',
    personId: str(d.personId),
  }),
  project: (d) =>
    isProjectKind(d.kind)
      ? {
          kind: d.kind,
          title: str(d.title),
          date: str(d.date),
          place: str(d.place),
          notes: str(d.notes),
          target: str(d.target),
          remind: str(d.remind),
          archived: bool(d.archived),
          checklist: list(d.checklist).flatMap((raw) => {
            const c = obj(raw)
            return typeof c.label === 'string' ? [{ label: c.label, done: c.done === true, date: str(c.date) }] : []
          }),
        }
      : null,
  routine: (d) => ({
    name: str(d.name),
    when: isRoutineTime(d.when) ? d.when : 'any',
    steps: list(d.steps).flatMap((raw) => {
      const s = obj(raw)
      return typeof s.id === 'string' && typeof s.label === 'string'
        ? [{ id: s.id, label: s.label, productId: str(s.productId) }]
        : []
    }),
    remind: str(d.remind),
  }),
  routineLog: (d) =>
    typeof d.routineId === 'string' ? { routineId: d.routineId, date: str(d.date), steps: strings(d.steps) } : null,
  product: (d) => ({
    name: str(d.name),
    brand: str(d.brand),
    kind: str(d.kind),
    shade: str(d.shade),
    finish: str(d.finish),
    opened: str(d.opened),
    expires: str(d.expires),
    notes: str(d.notes),
    photo: str(d.photo),
    status: isProductStatus(d.status) ? d.status : 'active',
  }),
  progress: (d) => ({
    date: str(d.date),
    area: isProgressArea(d.area) ? d.area : 'Other',
    photo: str(d.photo),
    note: str(d.note),
  }),
  hairLog: (d) => ({
    date: str(d.date),
    activity: str(d.activity, 'Wash day'),
    note: str(d.note),
    styleId: str(d.styleId),
    photo: str(d.photo),
  }),
  hairStyle: (d) => ({ name: str(d.name), photo: str(d.photo), link: str(d.link), notes: str(d.notes) }),
  recipe: (d) => ({
    title: str(d.title),
    servings: int(d.servings),
    ingredients: list(d.ingredients).flatMap((raw): RecipeIngredient[] => {
      const i = obj(raw)
      return typeof i.id === 'string' && typeof i.name === 'string'
        ? [{ id: i.id, name: i.name, quantity: typeof i.quantity === 'number' && Number.isFinite(i.quantity) ? i.quantity : null, unit: str(i.unit) }]
        : []
    }),
    method: str(d.method),
    sourceName: str(d.sourceName),
    sourceLink: str(d.sourceLink),
    favourite: bool(d.favourite),
    notes: str(d.notes),
  }),
  mealSlot: (d) =>
    isDateKey(str(d.date)) && isMeal(d.meal)
      ? { date: str(d.date), meal: d.meal, recipeId: str(d.recipeId), label: str(d.label), planId: str(d.planId) }
      : null,
  groceryItem: (d) => ({
    name: str(d.name),
    quantity: typeof d.quantity === 'number' && Number.isFinite(d.quantity) ? d.quantity : null,
    unit: str(d.unit),
    done: bool(d.done),
    notes: str(d.notes),
  }),
  stockItem: (d) => ({
    name: str(d.name),
    location: isStockLocation(d.location) ? d.location : 'pantry',
    quantity: typeof d.quantity === 'number' && Number.isFinite(d.quantity) ? d.quantity : null,
    unit: str(d.unit),
    useBy: isDateKey(str(d.useBy)) ? str(d.useBy) : '',
    notes: str(d.notes),
  }),
  emptied: (d) => (typeof d.productId === 'string' ? { productId: d.productId, date: str(d.date) } : null),
  treatment: (d) => ({ name: str(d.name), date: str(d.date), place: str(d.place), notes: str(d.notes) }),
  fragranceWish: (d) => ({ name: str(d.name), house: str(d.house), notes: str(d.notes), sampled: bool(d.sampled) }),
  licence: (d) => ({
    title: str(d.title),
    renewOn: str(d.renewOn),
    remindDays: isRenewalLead(d.remindDays) ? d.remindDays : null,
    notes: str(d.notes),
  }),
  lifeWish: (d) => ({
    name: str(d.name),
    list: str(d.list),
    link: str(d.link),
    priority: isWishPriority(d.priority) ? d.priority : 'medium',
    notes: str(d.notes),
    got: bool(d.got),
    refId: str(d.refId),
    personId: str(d.personId),
  }),
  asset: (d) => {
    const value = int(d.value)
    return {
      name: str(d.name),
      category: isAssetCategory(d.category) ? d.category : '',
      place: str(d.place),
      serial: str(d.serial),
      acquiredOn: str(d.acquiredOn),
      value: value !== null && value >= 0 ? value : null,
      currency: isCurrency(d.currency) ? d.currency : 'NAD',
      notes: str(d.notes),
    }
  },
  subscription: (d) => {
    const amount = int(d.amount)
    return {
      name: str(d.name),
      provider: str(d.provider),
      amount: amount !== null && amount >= 0 ? amount : null,
      currency: isCurrency(d.currency) ? d.currency : 'NAD',
      cycle: isBillingCycle(d.cycle) ? d.cycle : 'monthly',
      nextRenewal: str(d.nextRenewal),
      remindDays: isRenewalLead(d.remindDays) ? d.remindDays : null,
      status: isSubscriptionStatus(d.status) ? d.status : 'active',
      notes: str(d.notes),
    }
  },
  item: (d) => {
    const collection = str(d.collection)
    if (!collection) return null
    const amountMinor = int(d.amountMinor)
    return {
      collection,
      name: str(d.name),
      status: str(d.status),
      refId: str(d.refId),
      personId: str(d.personId),
      date: str(d.date),
      until: str(d.until),
      quantity: typeof d.quantity === 'number' && Number.isFinite(d.quantity) ? d.quantity : null,
      unit: str(d.unit),
      amountMinor: amountMinor !== null && amountMinor >= 0 ? amountMinor : null,
      currency: isCurrency(d.currency) ? d.currency : 'NAD',
      link: str(d.link),
      photo: str(d.photo),
      done: bool(d.done),
      tags: strings(d.tags),
      notes: str(d.notes),
      fields: textMap(d.fields),
    }
  },
  person: (d) => {
    const kind = str(d.kind)
    if (!kind) return null
    return {
      kind,
      name: str(d.name),
      relation: str(d.relation),
      birthday: str(d.birthday),
      tags: strings(d.tags),
      notes: str(d.notes),
      fields: textMap(d.fields),
    }
  },
  doc: (d) => {
    const area = str(d.area)
    if (!area) return null
    return {
      area,
      title: str(d.title),
      type: str(d.type),
      file: str(d.file),
      issuedOn: str(d.issuedOn),
      renewOn: str(d.renewOn),
      remindDays: isRenewalLead(d.remindDays) ? d.remindDays : null,
      refId: str(d.refId),
      personId: str(d.personId),
      tags: strings(d.tags),
      notes: str(d.notes),
      fields: textMap(d.fields),
    }
  },
  // A purchase without a valid date, amount or currency is skipped rather than guessed, so totals stay exact.
  purchase: (d) => {
    const amountMinor = int(d.amountMinor)
    const date = str(d.date)
    const returnBy = str(d.returnBy)
    const warrantyUntil = str(d.warrantyUntil)
    if (!isDateKey(date) || amountMinor === null || amountMinor < 0 || !isCurrency(d.currency)) return null
    return {
      item: str(d.item),
      merchant: str(d.merchant),
      date,
      amountMinor,
      currency: d.currency,
      scope: isPurchaseScope(d.scope) ? d.scope : 'personal',
      source: isPurchaseSource(d.source) ? d.source : 'manual',
      returnBy: isDateKey(returnBy) ? returnBy : '',
      warrantyUntil: isDateKey(warrantyUntil) ? warrantyUntil : '',
      notes: str(d.notes),
      category: str(d.category),
      refId: str(d.refId),
      receipt: str(d.receipt),
    }
  },
  shoppingBudget: (d) => {
    const limitMinor = int(d.limitMinor)
    if (!isPurchaseScope(d.scope) || !isCurrency(d.currency) || limitMinor === null || limitMinor <= 0) return null
    return { scope: d.scope, currency: d.currency, limitMinor }
  },
}

function isKind(kind: string): kind is RecordKind {
  return Object.hasOwn(listKey, kind)
}

export async function loadLibrary(db: SQLiteDatabase): Promise<Library> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM records ORDER BY created_at ASC')
  const lib = emptyLibrary()
  for (const row of rows) {
    if (!isKind(row.kind)) continue
    const raw = parse(row)
    if (!raw) continue
    const data = parsers[row.kind](raw)
    if (!data) continue
    const item = { ...data, id: row.id, revision: row.revision, createdAt: row.created_at, updatedAt: row.updated_at }
    ;(lib[listKey[row.kind]] as unknown[]).push(item)
  }
  return lib
}

export async function writeRecord(
  db: SQLiteDatabase,
  kind: RecordKind,
  id: string,
  data: object,
  existing?: { revision: number; createdAt: string },
) {
  const now = new Date().toISOString()
  const revision = existing ? existing.revision + 1 : 1
  const createdAt = existing?.createdAt ?? now
  await db.runAsync(
    `INSERT INTO records (id, kind, data, revision, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, revision = excluded.revision, updated_at = excluded.updated_at`,
    id,
    kind,
    JSON.stringify(data),
    revision,
    createdAt,
    now,
  )
  return { id, revision, createdAt, updatedAt: now }
}

export async function deleteRecord(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM records WHERE id = ?', id)
}

// secure_delete overwrites the freed pages; VACUUM rebuilds the file without them.
export async function eraseEverything(db: SQLiteDatabase) {
  await db.execAsync('DELETE FROM records; DELETE FROM profile;')
  await db.execAsync('VACUUM;')
}

export async function loadProfile(db: SQLiteDatabase): Promise<Profile> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM profile WHERE key = ?', 'profile')
  if (!row) return defaultProfile
  try {
    return readProfile(JSON.parse(row.value))
  } catch {
    return defaultProfile
  }
}

function readProfile(value: unknown): Profile {
  const v = obj(value)
  const spaces = obj(v.spaces)
  const alerts = obj(v.alerts)
  const filters = obj(v.filters)
  const d = defaultProfile
  const savedWidgets = list(v.widgets).flatMap((raw): Widget[] => {
    const w = obj(raw)
    return isWidgetId(w.id) ? [{ id: w.id, visible: w.visible !== false }] : []
  })
  // Widgets added in later builds join the end of the saved order.
  const widgets = [...savedWidgets, ...defaultWidgets.filter((w) => !savedWidgets.some((s) => s.id === w.id))]
  return {
    extras: textMap(v.extras),
    name: str(v.name),
    timeZone: str(v.timeZone, d.timeZone),
    hemisphere: v.hemisphere === 'north' ? 'north' : 'south',
    adult: bool(v.adult),
    // Profiles saved before onboarding existed belong to people already using the app.
    onboarded: v.onboarded === undefined ? true : bool(v.onboarded),
    spaces: {
      wardrobe: spaces.wardrobe !== false,
      journal: spaces.journal !== false,
      routines: spaces.routines !== false,
      hair: spaces.hair !== false,
      goals: spaces.goals !== false,
      cycle: spaces.cycle === true,
    },
    interests: only(v.interests, isInterest),
    widgets,
    appearance: isAppearance(v.appearance) ? v.appearance : 'system',
    consents: list(v.consents).flatMap((raw): ConsentEvent[] => {
      const c = obj(raw)
      return isConsentKey(c.key)
        ? [{ key: c.key, granted: bool(c.granted), version: num(c.version, 1), at: str(c.at) }]
        : []
    }),
    alerts: {
      tasks: bool(alerts.tasks),
      events: bool(alerts.events),
      routines: bool(alerts.routines),
      wardrobe: bool(alerts.wardrobe),
      quietStart: str(alerts.quietStart, d.alerts.quietStart),
      quietEnd: str(alerts.quietEnd, d.alerts.quietEnd),
    },
    appLock: bool(v.appLock),
    filters: {
      categories: only(filters.categories, isCategory),
      seasons: only(filters.seasons, isSeason),
      occasions: only(filters.occasions, isOccasion),
      statuses: only(filters.statuses, isAvailability),
      favourites: bool(filters.favourites),
    },
    readNotices: strings(v.readNotices),
    exports: list(v.exports).flatMap((raw): ExportRecord[] => {
      const e = obj(raw)
      const counts = Object.entries(obj(e.counts)).filter(
        (pair): pair is [string, number] => typeof pair[1] === 'number',
      )
      return typeof e.id === 'string'
        ? [{ id: e.id, at: str(e.at), file: str(e.file), counts: Object.fromEntries(counts) }]
        : []
    }),
  }
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile) {
  await db.runAsync(
    'INSERT INTO profile (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    'profile',
    JSON.stringify(profile),
  )
}
