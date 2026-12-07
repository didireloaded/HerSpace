import type { Item } from '@/model'

export const SHOTLIST = 'shotlist'
export const MAX_SHOTS = 60

export type Shot = { id: string; text: string; done: boolean }

// Reads fields.shots defensively: anything that is not a well-formed shot is dropped.
export function parseShots(item: Pick<Item, 'fields'> | undefined): Shot[] {
  const raw = item?.fields.shots
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    const out: Shot[] = []
    for (const entry of data) {
      if (!entry || typeof entry !== 'object') continue
      const { id, text, done } = entry as Record<string, unknown>
      if (typeof text !== 'string' || !text.trim()) continue
      out.push({ id: typeof id === 'string' && id ? id : newShotId(out.length), text, done: done === true })
    }
    return out
  } catch {
    return []
  }
}

export const serializeShots = (shots: Shot[]) => JSON.stringify(shots.map(({ id, text, done }) => ({ id, text, done })))

let counter = 0
export function newShotId(extra = 0) {
  counter += 1
  return `s${Date.now().toString(36)}${counter.toString(36)}${extra}`
}

export const doneCount = (shots: Shot[]) => shots.filter((s) => s.done).length

export const isFinished = (shots: Shot[]) => shots.length > 0 && doneCount(shots) === shots.length

export const progressText = (shots: Shot[]) =>
  shots.length ? `${doneCount(shots)} of ${shots.length} shot${shots.length === 1 ? '' : 's'} done` : 'No shots written yet'
