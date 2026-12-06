import { randomUUID } from 'expo-crypto'
import * as Haptics from 'expo-haptics'
import { useSQLiteContext } from 'expo-sqlite'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Appearance, Platform } from 'react-native'
import {
  deleteRecord,
  emptyLibrary,
  eraseEverything,
  listKey,
  loadLibrary,
  loadProfile,
  saveProfile,
  writeRecord,
  type DataOf,
  type ItemOf,
  type Library,
  type RecordKind,
} from './db'
import { defaultProfile, upsert, type Profile } from './model'
import {
  cancelAllReminders,
  cancelReminder,
  goalReminder,
  planReminder,
  returnReminder,
  routineReminder,
  syncReminder,
  taskReminder,
} from './reminders'

type Status = { state: 'loading' } | { state: 'ready' } | { state: 'error'; message: string }

type Toast = { id: number; text: string; problem: boolean; visible: boolean; undo?: () => void } | null

type Store = Library & {
  status: Status
  profile: Profile
  toast: Toast
  reload: () => void
  save: <K extends RecordKind>(kind: K, data: DataOf<K>, id?: string) => Promise<ItemOf<K>>
  remove: (kind: RecordKind, id: string) => Promise<void>
  updateProfile: (next: Profile | ((current: Profile) => Profile)) => Promise<Profile>
  eraseAll: () => Promise<void>
  notify: (text: string, problem?: boolean, undo?: () => void) => void
  dismissToast: () => void
}

const StoreContext = createContext<Store | null>(null)

function haptic(type: Haptics.NotificationFeedbackType) {
  if (Platform.OS !== 'web') void Haptics.notificationAsync(type).catch(() => undefined)
}

function reminderFor(kind: RecordKind, item: unknown) {
  switch (kind) {
    case 'plan':
      return planReminder(item as ItemOf<'plan'>)
    case 'task':
      return taskReminder(item as ItemOf<'task'>)
    case 'routine':
      return routineReminder(item as ItemOf<'routine'>)
    case 'project':
      return goalReminder(item as ItemOf<'project'>)
    case 'garment':
      return returnReminder(item as ItemOf<'garment'>)
    default:
      return undefined
  }
}

function applyAppearance(mode: Profile['appearance']) {
  const set = (Appearance as { setColorScheme?: (v: 'light' | 'dark' | 'unspecified') => void }).setColorScheme
  if (typeof set === 'function') set(mode === 'system' ? 'unspecified' : mode)
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext()
  const [status, setStatus] = useState<Status>({ state: 'loading' })
  const [lib, setLib] = useState<Library>(emptyLibrary)
  const [profile, setProfile] = useState<Profile>(defaultProfile)
  const [toast, setToast] = useState<Toast>(null)
  const libRef = useRef(lib)
  const profileRef = useRef(profile)
  useLayoutEffect(() => {
    libRef.current = lib
    profileRef.current = profile
  }, [lib, profile])

  const load = useCallback(() => {
    Promise.all([loadLibrary(db), loadProfile(db)])
      .then(([library, prof]) => {
        setLib(library)
        setProfile(prof)
        setStatus({ state: 'ready' })
      })
      .catch((cause: unknown) =>
        setStatus({ state: 'error', message: cause instanceof Error ? cause.message : 'Unknown error' }),
      )
  }, [db])

  const reload = useCallback(() => {
    setStatus({ state: 'loading' })
    load()
  }, [load])

  useEffect(load, [load])

  useEffect(() => applyAppearance(profile.appearance), [profile.appearance])

  useEffect(() => {
    if (!toast?.visible) return
    const timer = setTimeout(() => setToast((t) => (t ? { ...t, visible: false } : t)), toast.undo ? 5000 : 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = useCallback((text: string, problem = false, undo?: () => void) => {
    haptic(problem ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success)
    setToast({ id: Date.now(), text, problem, visible: true, undo })
  }, [])

  const dismissToast = useCallback(() => setToast((t) => (t ? { ...t, visible: false } : t)), [])

  const save = useCallback(
    async <K extends RecordKind>(kind: K, data: DataOf<K>, id?: string) => {
      const key = listKey[kind]
      const list = libRef.current[key] as ItemOf<K>[]
      const existing = id ? list.find((item) => item.id === id) : undefined
      const meta = await writeRecord(db, kind, id ?? randomUUID(), data, existing)
      const item = { ...data, ...meta } as ItemOf<K>
      setLib((current) => ({ ...current, [key]: upsert(current[key] as ItemOf<K>[], item) }))
      const reminder = reminderFor(kind, item)
      if (reminder !== undefined) void syncReminder(item.id, reminder, profileRef.current.alerts).catch(() => undefined)
      return item
    },
    [db],
  )

  const remove = useCallback(
    async (kind: RecordKind, id: string) => {
      await deleteRecord(db, id)
      void cancelReminder(id)
      const key = listKey[kind]
      setLib((current) => ({
        ...current,
        [key]: (current[key] as { id: string }[]).filter((item) => item.id !== id),
      }))
    },
    [db],
  )

  const updateProfile = useCallback(
    async (next: Profile | ((current: Profile) => Profile)) => {
      const value = typeof next === 'function' ? next(profileRef.current) : next
      await saveProfile(db, value)
      profileRef.current = value
      setProfile(value)
      return value
    },
    [db],
  )

  const eraseAll = useCallback(async () => {
    await eraseEverything(db)
    await cancelAllReminders()
    setLib(emptyLibrary())
    setProfile(defaultProfile)
    profileRef.current = defaultProfile
  }, [db])

  const value = useMemo<Store>(
    () => ({ ...lib, status, profile, toast, reload, save, remove, updateProfile, eraseAll, notify, dismissToast }),
    [lib, status, profile, toast, reload, save, remove, updateProfile, eraseAll, notify, dismissToast],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}

// Re-schedules every reminder, used after notification settings change.
export function useResyncReminders() {
  const { plans, tasks, routines, projects, garments } = useStore()
  return useCallback(
    async (alerts: Profile['alerts']) => {
      const jobs: Promise<unknown>[] = [
        ...plans.map((p) => syncReminder(p.id, planReminder(p), alerts)),
        ...tasks.map((t) => syncReminder(t.id, taskReminder(t), alerts)),
        ...routines.map((r) => syncReminder(r.id, routineReminder(r), alerts)),
        ...projects.map((g) => syncReminder(g.id, goalReminder(g), alerts)),
        ...garments.map((g) => syncReminder(g.id, returnReminder(g), alerts)),
      ]
      await Promise.allSettled(jobs)
    },
    [plans, tasks, routines, projects, garments],
  )
}

export function errorText(cause: unknown, fallback = 'Couldn’t save. Try again.') {
  return cause instanceof Error && cause.message ? cause.message : fallback
}
