import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'
import { router, type Href } from 'expo-router'
import { useCallback } from 'react'
import { todayKey, type Garment, type Outfit, type Task } from './model'
import { errorText, useStore } from './store'

// A light tap when something is ticked off. Phones only; the web preview has no haptics.
export function tick() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined)
}

// Checking off a one-off task flips `done`; a habit records the day, so each day is its own
// completion and history stays intact. Undo puts back exactly what was there.
export function useToggleTask(day = todayKey()) {
  const { save, notify } = useStore()
  return useCallback(
    (task: Task) => {
      const { id, revision: _r, createdAt: _c, updatedAt: _u, ...data } = task
      const next =
        task.repeat === 'none'
          ? { ...data, done: !task.done }
          : {
              ...data,
              doneDates: task.doneDates.includes(day)
                ? task.doneDates.filter((d) => d !== day)
                : [...task.doneDates, day],
            }
      const nowDone = task.repeat === 'none' ? next.done : next.doneDates.includes(day)
      tick()
      save('task', next, id)
        .then(() =>
          notify(nowDone ? `Done: ${task.title}` : `Not done: ${task.title}`, false, () =>
            void save('task', data, id).catch((cause) => notify(errorText(cause, 'Couldn’t undo. Try again.'), true)),
          ),
        )
        .catch((cause) => notify(errorText(cause, 'Couldn’t update the task. Try again.'), true))
    },
    [save, notify, day],
  )
}

export function useLogWear() {
  const { save, remove, notify } = useStore()
  return useCallback(
    async (items: Garment[], outfit?: Outfit, date = todayKey()) => {
      const wear = await save('wear', { date, itemIds: items.map((i) => i.id), outfitId: outfit?.id ?? '' })
      notify(`Logged as worn ${date === todayKey() ? 'today' : 'on that day'}`, false, () =>
        void remove('wear', wear.id).catch((cause) => notify(errorText(cause), true)),
      )
      return wear
    },
    [save, remove, notify],
  )
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/today'))

const tabRoots = ['/today', '/planner', '/life/journal', '/style', '/more']

// Leaves a sheet for another screen. Another sheet swaps in place. A tab screen opens after the
// sheet closes, so it lands in its own tab's history instead of stacking a second set of tabs.
export function leaveSheetFor(href: Href) {
  // Read as plain text: the generated route union is too large for the compiler to narrow.
  const path = typeof href === 'string' ? (href as string) : (href as { pathname: string }).pathname
  if (!tabRoots.some((root) => path === root || path.startsWith(`${root}/`))) {
    router.replace(href)
    return
  }
  goBack()
  router.push(href, { withAnchor: true })
}

export function stripMeta<T extends { id: string; revision: number; createdAt: string; updatedAt: string }>(item: T) {
  const { id: _i, revision: _r, createdAt: _c, updatedAt: _u, ...data } = item
  return data
}
