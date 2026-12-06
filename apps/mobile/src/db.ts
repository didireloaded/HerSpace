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
  isMood,
  isOccasion,
  isPriority,
  isProductStatus,
  isProgressArea,
  isProjectKind,
  isRepeat,
  isRoutineTime,
  isSeason,
  isWidgetId,
  isWishPriority,
  type ConsentEvent,
  type Entry,
  type ExportRecord,
  type Garment,
  type HairLog,
  type HairStyle,
  type Layer,
  type MoodLog,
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
}

export const listKey = {
  plan: 'plans',
  task: 'tasks',
  entry: 'entries',
  mood: 'moods',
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
  }),
  mood: (d) => (isMood(d.mood) ? { date: str(d.date), mood: d.mood, note: str(d.note) } : null),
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
